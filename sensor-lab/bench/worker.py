"""Holds the SDK. Runs as a child process, so a crash in native code ends only this.

Talks to server.py in JSON lines over an inherited socket. The library prints to
stdout, which the server collects separately.
"""
import argparse
import ctypes as ct
import json
import math
import signal
import socket
import struct
import threading
import time
from collections import deque

from sdk_table import FUNCTIONS

D = "xr_device_provider_"
C = "xr_camera_provider_"
POLL_HZ = 120


class CameraFrame(ct.Structure):
    _fields_ = [("data", ct.c_void_p), ("size", ct.c_uint32), ("width", ct.c_uint32), ("height", ct.c_uint32),
                ("format", ct.c_int), ("timestamp", ct.c_uint64), ("sequence", ct.c_uint32)]


CALLBACKS = {
    "@color": ct.CFUNCTYPE(None, ct.POINTER(CameraFrame), ct.c_void_p),
    "@state": ct.CFUNCTYPE(None, ct.c_int, ct.c_int),
    "@log": ct.CFUNCTYPE(None, ct.c_int, ct.c_char_p, ct.c_char_p),
    "@pose": ct.CFUNCTYPE(None, ct.POINTER(ct.c_float), ct.c_double),
    "@vsync": ct.CFUNCTYPE(None, ct.c_double),
    "@imu": ct.CFUNCTYPE(None, ct.POINTER(ct.c_float), ct.c_double),
    "@stereo": ct.CFUNCTYPE(None, ct.c_void_p, ct.c_void_p, ct.c_void_p, ct.c_void_p, ct.c_double, ct.c_int, ct.c_int),
    "@old_raw": ct.CFUNCTYPE(None, ct.POINTER(ct.c_float), ct.c_uint64, ct.c_uint64),
    "@old_pose": ct.CFUNCTYPE(None, ct.POINTER(ct.c_float), ct.c_uint64),
}
FLOATS, INTS = ct.POINTER(ct.c_float), ct.POINTER(ct.c_int)
C_TYPES = {
    "h": [ct.c_void_p], "c": [ct.c_void_p], "u": [ct.c_void_p], "p": [ct.c_int], "i": [ct.c_int], "f": [ct.c_float], "b": [ct.c_uint8], "d": [ct.c_double],
    "z": [ct.c_char_p], "T": [ct.c_char_p, INTS], "H": [ct.POINTER(ct.c_uint8)], "I4": [INTS],
    "F*": [FLOATS], "B*": [ct.POINTER(ct.c_uint8)], "I*": [INTS], "P": [FLOATS], "S": [INTS], "P0": [FLOATS],
    **{token: [kind] for token, kind in CALLBACKS.items()},
}
RETURNS = {"code": ct.c_int, "value": ct.c_int, "flag": ct.c_int, "text": ct.c_char_p, "handle": ct.c_void_p, "void": None}
STATE_NAMES = {0: "brightness", 1: "volume", 2: "mode", 3: "film", 4: "native tracking", 5: "worn", 6: "distance", 7: "size"}
# Tracking must not be read while these rebuild or release it.
PAUSE_POSES = {D + n for n in ("stop", "shutdown", "destroy", "reset_origin_carina", "reset_pose_carina")}


def tokens(sig):
    return sig.split(",") if sig else []


def bind(lib):
    """Give every function its C types. Returns the names this library lacks."""
    missing = []
    for fn in FUNCTIONS.values():
        if fn.how == "never":
            continue
        try:
            native = getattr(lib, fn.name)
        except AttributeError:
            missing.append(fn.name)
            continue
        native.argtypes = [kind for token in tokens(fn.sig) for kind in C_TYPES[token]]
        native.restype = RETURNS[fn.ret]
    return missing


class Outbox:
    """Lets SDK threads hand over messages without ever waiting on the socket."""

    def __init__(self, sock):
        self.sock, self.queue, self.pose = sock, deque(maxlen=4000), None
        self.ready = threading.Condition()
        self.closed = self.sending = False
        self.thread = threading.Thread(target=self.run, daemon=True)
        self.thread.start()

    def put(self, message):
        with self.ready:
            self.queue.append(message)
            self.ready.notify_all()

    def put_pose(self, message):
        with self.ready:
            self.pose = message      # an unsent older pose is worthless
            self.ready.notify_all()

    def run(self):
        while True:
            with self.ready:
                self.ready.wait_for(lambda: self.queue or self.pose or self.closed)
                batch, self.pose = list(self.queue) + ([self.pose] if self.pose else []), None
                self.queue.clear()
                if not batch:
                    return
                self.sending = True
            try:
                self.sock.sendall("".join(json.dumps(m) + "\n" for m in batch).encode())
            except OSError:
                return
            with self.ready:
                self.sending = False
                self.ready.notify_all()

    def flush(self):
        """Wait until everything is out, so a crash cannot swallow the last words."""
        with self.ready:
            self.ready.wait_for(lambda: not self.queue and not self.sending, timeout=0.5)

    def close(self):
        with self.ready:
            self.closed = True
            self.ready.notify_all()
        self.thread.join(2)


class FramePipe:
    """Hands over the newest camera picture. An unsent older one is dropped."""

    def __init__(self, sock):
        self.sock, self.frame, self.ready = sock, None, threading.Condition()
        threading.Thread(target=self.run, daemon=True).start()

    def put(self, sequence, jpeg):
        with self.ready:
            self.frame = (sequence, jpeg)
            self.ready.notify()

    def run(self):
        while True:
            with self.ready:
                self.ready.wait_for(lambda: self.frame)
                (sequence, jpeg), self.frame = self.frame, None
            try:
                self.sock.sendall(struct.pack("!II", sequence, len(jpeg)) + jpeg)
            except OSError:
                return


class Glasses:
    def __init__(self, lib, pid, out, pictures):
        self.lib, self.pid, self.out, self.pictures = lib, pid, out, pictures
        self.handle = self.camera = self.opened = None
        self.sequence = None
        self.running = False
        self.six = True
        self.gate = threading.Lock()
        self.polling = None
        self.counts = dict.fromkeys(("pose", "failed", "imu", "stereo", "posecb", "vsync", "color", "missed"), 0)
        self.gap = 0.0            # longest wait between poses since last read
        self.gap_in_call = 0.0
        self.poses = 0
        self.imu = deque(maxlen=400)
        self.keep = {}            # callbacks must outlive every native call
        self.missing = bind(lib)

    # Callbacks arrive on the SDK's own threads. They count, copy and return.
    def callback(self, token):
        if token not in self.keep:
            self.keep[token] = CALLBACKS[token](getattr(self, "on_" + token[1:]))
        return self.keep[token]

    def on_state(self, key, value):
        self.out.put({"type": "state", "name": STATE_NAMES.get(key, str(key)), "value": value})

    def on_log(self, level, tag, text):
        self.out.put({"type": "log", "level": level, "text": (text or b"").decode("utf-8", "replace").strip()})

    def on_pose(self, pose, stamp):
        self.counts["posecb"] += 1

    def on_vsync(self, stamp):
        self.counts["vsync"] += 1

    def on_imu(self, v, stamp):
        self.counts["imu"] += 1
        self.imu.append((v[0], v[1], v[2], v[3], v[4], v[5]))

    def on_stereo(self, left0, right0, left1, right1, stamp, width, height):
        self.counts["stereo"] += 1

    def on_color(self, frame, user):
        f = frame.contents
        if not f.data or not 4 <= f.size <= 8 << 20:
            self.counts["missed"] += 1
            return
        # The picture belongs to the SDK and is only valid until this returns.
        self.pictures.put(f.sequence, ct.string_at(f.data, f.size))
        self.counts["color"] += 1
        if self.sequence is not None and f.sequence > self.sequence + 1:
            self.counts["missed"] += f.sequence - self.sequence - 1
        self.sequence = f.sequence

    def on_old_raw(self, data, stamp, vsync):
        pass

    def on_old_pose(self, data, stamp):
        pass

    def call(self, name, values=(), by="you", ident=None):
        """Make one SDK call and report exactly what came back."""
        fn = FUNCTIONS[name]
        values = list(values)
        report = {"type": "call", "id": ident, "fn": name, "args": values[:], "by": by, "at": time.time()}
        if name in self.missing:
            return self.refuse(report, "This library version does not have the function.")
        needs = tokens(fn.sig)
        if "h" in needs and not self.handle:
            return self.refuse(report, "Start the glasses first.")
        if "c" in needs and not self.camera:
            return self.refuse(report, "Open the camera first.")
        args, outs = [], {}
        for token in needs:
            if token == "h":
                args.append(self.handle)
            elif token == "c":
                args.append(self.camera)
            elif token == "u":
                args.append(None)
            elif token == "p":
                args.append(self.pid)
            elif token in ("i", "b"):
                args.append(int(values.pop(0)))
            elif token == "f":
                args.append(float(values.pop(0)))
            elif token == "d":
                args.append(float(values.pop(0)) / 1000)
            elif token == "z":
                args.append(None)
            elif token == "T":
                outs["T"] = ct.create_string_buffer(256)
                args += [outs["T"], ct.byref(ct.c_int(256))]
            elif token == "P0":
                pose = (ct.c_float * 7)()
                if self.lib.xr_device_provider_get_gl_pose_carina(self.handle, pose, 0.0, None) != 0:
                    return self.refuse(report, "No head pose yet, so there is nothing to recenter on.")
                args.append(pose)
            elif token[0] == "@":
                args.append(self.callback(token))
            else:
                kind, size = {"H": (ct.c_uint8, 32), "I4": (ct.c_int, 4), "F*": (ct.c_float, 1), "B*": (ct.c_uint8, 1),
                              "I*": (ct.c_int, 1), "P": (ct.c_float, 7), "S": (ct.c_int, 1)}[token]
                outs[token] = (kind * size)()
                args.append(outs[token])
        self.out.put({"type": "calling", "fn": name, "id": ident})
        self.out.flush()
        self.gap_in_call = 0.0
        pause = name in PAUSE_POSES
        if pause:
            self.gate.acquire()
        began = time.perf_counter()
        try:
            raw = getattr(self.lib, name)(*args)
        finally:
            took = (time.perf_counter() - began) * 1000
            if pause:
                self.gate.release()
        if fn.ret == "handle":
            self.opened = raw
        report["ms"] = round(took, 2)
        report["gap_ms"] = self.pause_during_call() if self.running and not pause else None
        self.fill(report, fn, raw, outs)
        self.out.put(report)
        if fn.setting and report["ok"] and report.get("value") is not None:
            self.out.put({"type": "setting", "name": fn.setting, "value": report["value"]})
        if report["ok"] and fn.reads and not fn.picture:     # the server reads pictures back later
            self.call(fn.reads, by="readback", ident=ident)
        return report

    def pause_during_call(self):
        """A call can hold up tracking until it returns, so wait for the next pose."""
        seen, limit = self.poses, time.monotonic() + 0.25
        while self.poses == seen and time.monotonic() < limit:
            time.sleep(0.001)
        return round(self.gap_in_call, 1) if self.poses != seen else 250.0

    @staticmethod
    def fill(report, fn, raw, outs):
        rc, value = raw, None
        if fn.ret == "text":
            rc, value = None, raw.decode("utf-8", "replace") if raw else ""
        elif fn.ret in ("void", "handle"):
            rc, value = None, None if fn.ret == "void" else ("opened" if raw else None)
        elif fn.ret == "flag":
            rc, value = None, "yes" if raw == 1 else "no" if raw == 0 else raw
        elif fn.ret == "value" and raw >= 0:
            value = raw
        if fn.ret in ("code", "flag", "value") and raw < 0:
            rc = raw
        ok = raw is not None and raw >= 0 if fn.ret in ("code", "value", "flag") else fn.ret == "void" or bool(raw)
        if ok and fn.ret == "code":
            if "T" in outs:
                value = outs["T"].value.decode("utf-8", "replace")
            elif "H" in outs:
                value = bytes(outs["H"])[:4].hex() + "…"
            elif "I4" in outs:
                value = ", ".join(str(i) for i in outs["I4"] if i != -1)
            elif "P" in outs:
                p = outs["P"]
                value = {"p": [round(x, 4) for x in p[:3]], "q": [round(x, 4) for x in p[3:]], "s": outs["S"][0]}
            else:
                for token in ("F*", "B*", "I*"):
                    if token in outs:
                        value = round(outs[token][0], 4)
        report.update(ok=ok, rc=rc, value=value)

    def refuse(self, report, why):
        report.update(ok=False, refused=why)
        self.out.put(report)
        return report

    def phase(self, name, detail=""):
        self.out.put({"type": "phase", "phase": name, "detail": detail})

    def start(self, six=True):
        """The vendor demo's order. VIO captures the feed callbacks at start."""
        if self.handle:
            self.stop()
        self.six = six
        self.phase("starting")
        self.call(D + "set_log_hook", by="lab")
        self.call(D + "set_log_level", [1], by="lab")
        self.call("GetVersionString", by="lab")
        self.handle = self.opened if self.call(D + "create", by="lab")["ok"] else None
        steps = [("set_dof_type_carina", [int(six)]), ("initialize", []), ("register_state_callback", []),
                 ("register_callbacks_carina", []), ("start", [])]
        for step, values in steps if self.handle else ():
            report = self.call(D + step, values, by="lab")
            if not report["ok"]:
                self.release(started=False)
                return self.phase("failed", step)
        if not self.handle:
            return self.phase("failed", "create")
        self.running = True
        self.polling = threading.Thread(target=self.poll, daemon=True)
        self.polling.start()
        self.phase("running", "6DoF" if six else "3DoF")
        for ident, name in enumerate(("brightness", "volume", "film")):
            report = self.call(D + "get_value_max", [ident], by="lab")
            if report["ok"]:
                self.out.put({"type": "max", "name": name, "value": report["value"]})
        for name in ("get_market_name", "get_device_type", "get_glasses_version", "get_brightness_level",
                     "get_volume_level", "get_duty_cycle", "get_film_mode", "get_display_mode"):
            self.call(D + name, by="lab")
        self.out.put({"type": "baseline"})

    def open_camera(self):
        if self.camera:
            return
        self.sequence = None
        ids = [self.call(C + n, by="lab").get("value") for n in ("get_camera_vid", "get_camera_pid")]
        if all(ids) and self.call(C + "create", ids, by="lab")["ok"]:
            self.camera = self.opened
            if not self.call(C + "start", by="lab")["ok"]:
                self.call(C + "destroy", by="lab")
                self.camera = None
        self.out.put({"type": "camera", "on": bool(self.camera)})

    def close_camera(self):
        if not self.camera:
            return
        self.call(C + "stop", by="lab")              # no callback runs after this returns
        self.call(C + "destroy", by="lab")
        self.camera = None
        self.out.put({"type": "camera", "on": False})

    def release(self, started=True):
        if started:
            self.call(D + "stop", by="lab")
        self.call(D + "shutdown", by="lab")
        self.call(D + "destroy", by="lab")
        self.handle = None

    def stop(self):
        if not self.handle:
            return
        self.phase("stopping")
        self.close_camera()
        self.running = False
        if self.polling:
            self.polling.join()
        self.release()
        self.phase("stopped")

    def poll(self):
        pose, status = (ct.c_float * 7)(), ct.c_int(1)
        read = self.lib.xr_device_provider_get_gl_pose_carina
        period, due, last, count = 1 / POLL_HZ, time.monotonic(), None, 0
        while self.running:
            with self.gate:
                rc = read(self.handle, pose, 0.016, ct.byref(status))
            at = time.monotonic()
            values = list(pose)
            if rc == 0 and all(map(math.isfinite, values)):
                count += 1
                self.counts["pose"] += 1
                if last is not None:
                    self.gap = max(self.gap, (at - last) * 1000)
                    self.gap_in_call = max(self.gap_in_call, (at - last) * 1000)
                last = at
                self.poses += 1
                self.out.put_pose({"type": "pose", "n": count, "t": round(at, 4), "p": [round(v, 5) for v in values[:3]],
                                   "q": [round(v, 6) for v in values[3:]], "s": status.value})
            else:
                self.counts["failed"] += 1
            due += period
            time.sleep(max(0, due - time.monotonic()))
            if time.monotonic() - due > 0.25:
                due = time.monotonic()

    def report_feeds(self):
        """Ten slices of motion data a second, and the true rates once a second."""
        beat, since = 0, time.monotonic()
        while True:
            time.sleep(0.1)
            samples = [self.imu.popleft() for _ in range(len(self.imu))]
            if samples and self.running:
                step = max(1, len(samples) // 16)
                self.out.put({"type": "imu", "v": [[round(x, 3) for x in s] for s in samples[::step][:16]]})
            beat += 1
            if beat % 10 == 0:
                span, since = time.monotonic() - since, time.monotonic()
                rates = {k: round(v / span, 1) for k, v in self.counts.items()}
                self.counts.update(dict.fromkeys(self.counts, 0))
                if self.running:
                    self.out.put({"type": "rates", **rates, "gap_ms": round(self.gap, 1)})
                self.gap = 0.0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fd", type=int, required=True)
    ap.add_argument("--pictures-fd", type=int, required=True)
    ap.add_argument("--lib", required=True)
    ap.add_argument("--preload", action="append", default=[])
    ap.add_argument("--pid", type=lambda s: int(s, 0), required=True)
    args = ap.parse_args()
    for sig in (signal.SIGINT, signal.SIGHUP):       # closing the terminal reaches this process too,
        signal.signal(sig, signal.SIG_IGN)           # but only the server decides when to let go
    sock = socket.socket(fileno=args.fd)
    out = Outbox(sock)
    try:
        for path in args.preload:
            ct.CDLL(path, mode=ct.RTLD_GLOBAL)
        glasses = Glasses(ct.CDLL(args.lib), args.pid, out, FramePipe(socket.socket(fileno=args.pictures_fd)))
    except OSError as error:
        out.put({"type": "phase", "phase": "failed", "detail": f"could not load the library: {error}"})
        out.close()
        return
    if glasses.missing:
        out.put({"type": "log", "level": 1, "text": "Missing from this library: " + ", ".join(glasses.missing)})
    threading.Thread(target=glasses.report_feeds, daemon=True).start()
    out.put({"type": "phase", "phase": "stopped", "detail": ""})
    for line in sock.makefile("r", encoding="utf-8"):
        message = json.loads(line)
        if message["cmd"] == "start":
            glasses.start(message.get("six", True))
        elif message["cmd"] == "stop":
            glasses.stop()
        elif message["cmd"] == "camera":
            glasses.open_camera() if message["on"] else glasses.close_camera()
        elif message["cmd"] == "call":
            glasses.call(message["fn"], message["args"], message.get("by", "you"), message.get("id"))
        elif message["cmd"] == "quit":
            break
    glasses.stop()                                   # also when the server vanishes
    out.close()


if __name__ == "__main__":
    main()
