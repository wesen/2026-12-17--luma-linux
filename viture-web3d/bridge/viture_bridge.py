#!/usr/bin/env python3
"""
VITURE Luma Ultra -> browser pose bridge.

Reads 6DoF head pose from VITURE's Glasses SDK (libglasses.so) and streams
it to web pages over a WebSocket on 127.0.0.1. It also serves the web page
itself, so you can open http://127.0.0.1:8000 and everything just works.

    # real glasses
    LD_LIBRARY_PATH=/path/to/sdk/lib python3 viture_bridge.py --sdk /path/to/sdk/lib

    # no glasses: simulated head motion
    python3 viture_bridge.py --sim

Function names and argument types follow VITURE's public SDK docs
(viture_glasses_provider.h, viture_device_carina.h, viture_protocol_public.h).
If your SDK version differs, check the headers and adjust bind_sdk() below.
"""

import argparse
import asyncio
import ctypes
import glob
import json
import math
import os
import re
import signal
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

try:
    from websockets.asyncio.server import broadcast, serve
    from websockets.exceptions import ConnectionClosed
except ImportError:  # pragma: no cover
    sys.exit("This bridge needs the 'websockets' package (v13+): pip install websockets")


# --------------------------------------------------------------------------
# Constants from the VITURE docs
# --------------------------------------------------------------------------

VITURE_VENDOR_ID = 0x35CA
LUMA_ULTRA_PIDS = (0x1101, 0x1104)
XR_DEVICE_TYPE_VITURE_CARINA = 2
VITURE_GLASSES_SUCCESS = 0

# Standard display modes (value = what set_display_mode expects)
DISPLAY_MODES = {
    "2d60": 0x41,     # 1920x1200 @ 60 Hz
    "2d90": 0x43,     # 1920x1200 @ 90 Hz
    "2d120": 0x44,    # 1920x1200 @ 120 Hz
    "sbs60": 0x42,    # 3840x1200 @ 60 Hz, side-by-side 3D
    "sbs90": 0x45,    # 3840x1200 @ 90 Hz, side-by-side 3D
    "2d1080_60": 0x31,
    "2d1080_90": 0x33,
    "2d1080_120": 0x34,
    "sbs1080_60": 0x32,
    "sbs1080_90": 0x35,
}
MODE_NAMES = {v: k for k, v in DISPLAY_MODES.items()}


# --------------------------------------------------------------------------
# Small quaternion helpers (OpenGL frame: X right, Y up, -Z forward)
# --------------------------------------------------------------------------

def quat_from_yaw_pitch_roll(yaw, pitch, roll):
    """Yaw about +Y, then pitch about +X, then roll about +Z. Returns (w, x, y, z)."""
    cy, sy = math.cos(yaw / 2), math.sin(yaw / 2)
    cp, sp = math.cos(pitch / 2), math.sin(pitch / 2)
    cr, sr = math.cos(roll / 2), math.sin(roll / 2)
    # q = qy * qx * qz
    w = cy * cp * cr + sy * sp * sr
    x = cy * sp * cr + sy * cp * sr
    y = sy * cp * cr - cy * sp * sr
    z = cy * cp * sr - sy * sp * cr
    return (w, x, y, z)


# --------------------------------------------------------------------------
# Pose sources
# --------------------------------------------------------------------------

class SimulatedGlasses:
    """Fake Luma Ultra: smooth, human-like head motion with no hardware.

    Matches the real source's interface and pose format:
    position in meters, quaternion (w, x, y, z), status 0 = stable, 1 = unstable.
    """

    name = "sim"

    def __init__(self, predict_ms=16.0, dof6=True, display_mode=""):
        self.predict_s = predict_ms / 1000.0
        self.dof6 = dof6
        self.display_mode = display_mode or "2d60"
        self.t0 = time.monotonic()
        self.origin_yaw = 0.0
        self.origin_pos = (0.0, 0.0, 0.0)
        self.unstable_until = self.t0 + 1.5  # like VIO warming up

    def _raw(self, t):
        tau = 2 * math.pi
        yaw = math.radians(30) * math.sin(tau * t / 11.0) + math.radians(8) * math.sin(tau * t / 3.7)
        pitch = math.radians(8) * math.sin(tau * t / 7.3) + math.radians(3) * math.sin(tau * t / 2.9)
        roll = math.radians(2) * math.sin(tau * t / 5.1)
        if self.dof6:
            pos = (0.06 * math.sin(tau * t / 6.1),
                   0.02 * math.sin(tau * t / 4.3),
                   0.04 * math.sin(tau * t / 9.7))
        else:
            pos = (0.0, 0.0, 0.0)
        return yaw, pitch, roll, pos

    def poll(self):
        now = time.monotonic()
        yaw, pitch, roll, (px, py, pz) = self._raw(now - self.t0 + self.predict_s)
        # Apply origin (same semantics as reset_origin_carina: position + yaw only)
        ox, oy, oz = self.origin_pos
        dx, dy, dz = px - ox, py - oy, pz - oz
        c, s = math.cos(-self.origin_yaw), math.sin(-self.origin_yaw)
        rx = c * dx + s * dz
        rz = -s * dx + c * dz
        q = quat_from_yaw_pitch_roll(yaw - self.origin_yaw, pitch, roll)
        status = 1 if now < self.unstable_until else 0
        return (rx, dy, rz), q, status

    def recenter(self):
        yaw, _, _, pos = self._raw(time.monotonic() - self.t0 + self.predict_s)
        self.origin_yaw, self.origin_pos = yaw, pos
        return True

    def reset_tracking(self):
        self.recenter()
        self.unstable_until = time.monotonic() + 1.5
        return True

    def set_display_mode(self, mode_name):
        if mode_name not in DISPLAY_MODES:
            return False
        self.display_mode = mode_name
        return True

    def get_display_mode(self):
        return self.display_mode

    def close(self):
        pass


def _find_library(sdk):
    """Accept a path to libglasses.so or to a folder that contains it."""
    if sdk and os.path.isfile(sdk):
        return sdk
    folders = [sdk] if sdk else []
    folders += [os.path.join(sdk, "lib")] if sdk else []
    folders.append(os.path.join(os.path.dirname(__file__), "..", "sdk", "x86_64"))
    for folder in folders:
        if not folder:
            continue
        hits = sorted(glob.glob(os.path.join(folder, "libglasses.so*")))
        if hits:
            return hits[0]
    return "libglasses.so"  # let the dynamic loader search


def _preload_vio(lib_path):
    """The SDK dlopen()s libcarina_vio at runtime for 6DoF. Loading it first,
    with global symbols, lets that work even without LD_LIBRARY_PATH."""
    folder = os.path.dirname(os.path.abspath(lib_path))
    for candidate in sorted(glob.glob(os.path.join(folder, "libcarina_vio*.so*"))):
        try:
            ctypes.CDLL(candidate, mode=ctypes.RTLD_GLOBAL)
            return candidate
        except OSError as exc:
            print(f"[bridge] warning: could not preload {candidate}: {exc}\n"
                  "         6DoF may be unavailable (it needs OpenCV 4.2 libraries).")
    return None


def bind_sdk(lib):
    """Declare argument and return types for the SDK calls this bridge uses."""
    H = ctypes.c_void_p
    I = ctypes.c_int
    sigs = {
        "xr_device_provider_is_product_id_valid": ([I], I),
        "xr_device_provider_create": ([I], H),
        "xr_device_provider_get_device_type": ([H], I),
        "xr_device_provider_set_dof_type_carina": ([H, I], I),
        "xr_device_provider_initialize": ([H, ctypes.c_void_p, ctypes.c_void_p], I),
        "xr_device_provider_start": ([H], I),
        "xr_device_provider_stop": ([H], I),
        "xr_device_provider_shutdown": ([H], I),
        "xr_device_provider_destroy": ([H], None),
        "xr_device_provider_get_gl_pose_carina": (
            [H, ctypes.POINTER(ctypes.c_float), ctypes.c_double, ctypes.POINTER(I)], I),
        "xr_device_provider_reset_origin_carina": ([H, ctypes.POINTER(ctypes.c_float)], I),
        "xr_device_provider_reset_pose_carina": ([H], I),
        "xr_device_provider_set_display_mode": ([H, I], I),
        "xr_device_provider_get_display_mode": ([H], I),
    }
    missing = []
    for name, (args, res) in sigs.items():
        fn = getattr(lib, name, None)
        if fn is None:
            missing.append(name)
            continue
        fn.argtypes = args
        fn.restype = res
    if missing:
        raise RuntimeError("libglasses is missing these functions (check your SDK "
                           "version's headers): " + ", ".join(missing))


def find_glasses_pids(lib):
    """Scan sysfs for VITURE devices. The Luma Ultra's control interface is
    USB bulk, not HID, so hidapi may not list it; sysfs always does."""
    pids = []
    for vid_file in glob.glob("/sys/bus/usb/devices/*/idVendor"):
        try:
            with open(vid_file) as f:
                if int(f.read().strip(), 16) != VITURE_VENDOR_ID:
                    continue
            with open(os.path.join(os.path.dirname(vid_file), "idProduct")) as f:
                pid = int(f.read().strip(), 16)
        except (OSError, ValueError):
            continue
        if pid in LUMA_ULTRA_PIDS and pid not in pids and lib.xr_device_provider_is_product_id_valid(pid):
            pids.append(pid)
    return pids


class VitureGlasses:
    """Real Luma Ultra through VITURE's Glasses SDK (Carina pose polling)."""

    name = "viture"

    def __init__(self, sdk=None, pid=None, predict_ms=16.0, dof6=True, display_mode=""):
        lib_path = _find_library(sdk)
        vio = _preload_vio(lib_path) if dof6 else None
        try:
            self.lib = ctypes.CDLL(lib_path)
        except OSError as exc:
            raise RuntimeError(f"Could not load {lib_path}: {exc}\n"
                               "Pass --sdk /path/to/sdk/lib or set LD_LIBRARY_PATH.") from exc
        bind_sdk(self.lib)
        print(f"[bridge] loaded {lib_path}" + (f" (+ {os.path.basename(vio)})" if vio else ""))

        if pid is None:
            pids = find_glasses_pids(self.lib)
            if not pids:
                raise RuntimeError("No VITURE glasses found (vendor 35ca). Is the cable "
                                   "plugged in, and is the udev rule installed?")
            pid = pids[0]
        print(f"[bridge] using glasses PID 0x{pid:04X}")

        self.handle = None
        self._started = False
        self.dof6 = dof6
        self.predict_s = predict_ms / 1000.0
        self._pose = (ctypes.c_float * 7)()
        self._status = ctypes.c_int(0)
        self._lock = threading.Lock()

        L = self.lib
        self.handle = L.xr_device_provider_create(pid)
        if not self.handle:
            raise RuntimeError(f"xr_device_provider_create(0x{pid:04X}) failed. Most "
                               "common causes: missing udev rule, wrong PID, glasses unplugged.")
        dtype = L.xr_device_provider_get_device_type(self.handle)
        if dtype != XR_DEVICE_TYPE_VITURE_CARINA:
            self.close()
            raise RuntimeError(f"Device type {dtype} is not Luma Ultra (Carina = 2). This "
                               "bridge uses the Carina polling API only.")

        # Must happen after create() and before initialize()
        self._check(L.xr_device_provider_set_dof_type_carina(self.handle, 1 if dof6 else 0),
                    "set_dof_type_carina")
        self._check(L.xr_device_provider_initialize(self.handle, None, None), "initialize")
        self._check(L.xr_device_provider_start(self.handle), "start")
        self._started = True
        print(f"[bridge] glasses started in {'6DoF' if dof6 else '3DoF'}")

        if display_mode:
            if self.set_display_mode(display_mode):
                print(f"[bridge] display mode -> {display_mode}")
            else:
                print(f"[bridge] warning: could not set display mode {display_mode}")

    def _check(self, rc, what):
        if rc != VITURE_GLASSES_SUCCESS:
            self.close()
            raise RuntimeError(f"xr_device_provider_{what} failed with code {rc}")

    def poll(self):
        with self._lock:
            rc = self.lib.xr_device_provider_get_gl_pose_carina(
                self.handle, self._pose, self.predict_s, ctypes.byref(self._status))
            if rc != VITURE_GLASSES_SUCCESS:
                return None
            p = self._pose
            position = tuple(p[:3]) if self.dof6 else (0.0, 0.0, 0.0)
            return position, (p[3], p[4], p[5], p[6]), int(self._status.value)

    def recenter(self):
        """Lightweight: resets position and yaw to the current pose."""
        with self._lock:
            cur = (ctypes.c_float * 7)()
            st = ctypes.c_int(0)
            if self.lib.xr_device_provider_get_gl_pose_carina(self.handle, cur, 0.0,
                                                               ctypes.byref(st)) != 0:
                return False
            return self.lib.xr_device_provider_reset_origin_carina(self.handle, cur) == 0

    def reset_tracking(self):
        """Heavyweight: full VIO re-init. Only for lost tracking."""
        with self._lock:
            return self.lib.xr_device_provider_reset_pose_carina(self.handle) == 0

    def set_display_mode(self, mode_name):
        value = DISPLAY_MODES.get(mode_name)
        if value is None:
            return False
        with self._lock:
            return self.lib.xr_device_provider_set_display_mode(self.handle, value) == 0

    def get_display_mode(self):
        with self._lock:
            value = self.lib.xr_device_provider_get_display_mode(self.handle)
        return MODE_NAMES.get(value, f"0x{value:02X}" if value >= 0 else "unknown")

    def close(self):
        if not self.handle:
            return
        L = self.lib
        if self._started:
            L.xr_device_provider_stop(self.handle)
            self._started = False
        L.xr_device_provider_shutdown(self.handle)
        L.xr_device_provider_destroy(self.handle)
        self.handle = None
        print("[bridge] glasses closed")


# --------------------------------------------------------------------------
# Servers
# --------------------------------------------------------------------------

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


class KeepingHandler(QuietHandler):
    """Also keeps what a page sends: PUT /kept/<name>, and GET to read it back. Only the page that this server serves may write."""
    MOST = 20_000_000

    def __init__(self, *args, keep, **more):
        self.keep = keep
        super().__init__(*args, **more)

    def kept_path(self):
        name = self.path.split("?")[0].removeprefix("/kept/")
        return os.path.join(self.keep, name) if re.fullmatch(r"[a-z0-9][a-z0-9-]{0,80}\.(jpg|json)", name) else None

    def translate_path(self, path):
        if path.startswith("/kept/"):
            return self.kept_path() or os.path.join(self.keep, "none")
        return super().translate_path(path)

    def end_headers(self):
        self.send_header("X-Keeps", "yes")
        super().end_headers()

    def do_PUT(self):
        port = self.server.server_address[1]
        path = self.kept_path() if self.path.startswith("/kept/") else None
        size = int(self.headers.get("Content-Length") or -1)
        if self.headers.get("Origin") not in (f"http://127.0.0.1:{port}", f"http://localhost:{port}"):
            return self.send_error(403)
        if path is None or not 0 <= size <= self.MOST:
            return self.send_error(400)
        body = self.rfile.read(size)
        if len(body) != size:
            return self.send_error(400)
        os.makedirs(self.keep, exist_ok=True)
        # First beside it and then over it, so that a file is never half written.
        with open(path + ".new", "wb") as f:
            f.write(body)
        os.replace(path + ".new", path)
        self.send_response(204)
        self.end_headers()


def start_http(web_dir, port, keep=None):
    handler = partial(KeepingHandler, keep=os.path.abspath(keep)) if keep else QuietHandler
    httpd = ThreadingHTTPServer(("127.0.0.1", port), partial(handler, directory=web_dir))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


async def run(args):
    if args.sim:
        source = SimulatedGlasses(args.predict_ms, not args.dof3, args.display_mode)
        print("[bridge] SIMULATED glasses (no hardware)")
    else:
        source = VitureGlasses(args.sdk, args.pid, args.predict_ms, not args.dof3, args.display_mode)

    try:
        # Carina requires a dedicated polling thread. Drain it before closing USB.
        with ThreadPoolExecutor(max_workers=1) as worker:
            await serve_source(args, source, worker)
    finally:
        source.close()


async def serve_source(args, source, worker):
    loop = asyncio.get_running_loop()
    clients = set()
    stats = {"frames": 0, "fails": 0, "status": 0}

    def hello():
        return json.dumps({"type": "hello", "source": source.name,
                           "dof": 3 if args.dof3 else 6,
                           "display_mode": source.get_display_mode(),
                           "rate": args.rate, "predict_ms": args.predict_ms})

    async def handler(ws):
        clients.add(ws)
        print(f"[bridge] page connected ({len(clients)} open)")
        try:
            await ws.send(hello())
            async for raw in ws:
                try:
                    msg = json.loads(raw)
                except (TypeError, ValueError):
                    continue
                if not isinstance(msg, dict):
                    continue
                cmd = msg.get("cmd")
                if cmd == "recenter":
                    ok = await loop.run_in_executor(worker, source.recenter)
                elif cmd == "reset_tracking":
                    ok = source.reset_tracking()
                elif cmd == "display_mode":
                    ok = source.set_display_mode(str(msg.get("mode", "")))
                else:
                    ok = False
                reply = json.dumps({"type": "ack", "cmd": cmd, "ok": bool(ok),
                                    "display_mode": source.get_display_mode()})
                if ok and cmd == "display_mode":
                    # Every renderer shares one physical display mode.
                    broadcast(clients, reply)
                else:
                    await ws.send(reply)
                print(f"[bridge] {cmd}: {'ok' if ok else 'failed'}")
        except ConnectionClosed:
            pass
        finally:
            clients.discard(ws)
            print(f"[bridge] page disconnected ({len(clients)} open)")

    async def stream():
        period = 1.0 / args.rate
        next_t = time.monotonic()
        last_report = next_t
        while True:
            pose = await loop.run_in_executor(worker, source.poll)
            if pose is None:
                stats["fails"] += 1
            else:
                (px, py, pz), (qw, qx, qy, qz), status = pose
                stats["frames"] += 1
                stats["status"] = status
                if clients:
                    broadcast(clients, json.dumps({
                        "type": "pose", "t": round(time.monotonic(), 4),
                        "p": [round(px, 5), round(py, 5), round(pz, 5)],
                        "q": [round(qw, 6), round(qx, 6), round(qy, 6), round(qz, 6)],
                        "s": status}))
            now = time.monotonic()
            if args.verbose and now - last_report >= 1.0:
                print(f"[bridge] {stats['frames']} poses/s, {stats['fails']} failed, "
                      f"status={stats['status']}, pages={len(clients)}")
                stats["frames"] = stats["fails"] = 0
                last_report = now
            next_t += period
            await asyncio.sleep(max(0.0, next_t - time.monotonic()))
            if time.monotonic() - next_t > 0.25:  # fell far behind; resync
                next_t = time.monotonic()

    # Only pages served by this bridge may connect (blocks other websites
    # open in your browser from reading head pose off localhost).
    origins = [f"http://127.0.0.1:{args.http_port}", f"http://localhost:{args.http_port}"]
    origins += args.allow_origin or []

    httpd = None
    if not args.no_http:
        web_dir = os.path.abspath(args.web)
        httpd = start_http(web_dir, args.http_port, args.keep)
        print(f"[bridge] page:      http://127.0.0.1:{args.http_port}/   (serving {web_dir})")

    stop = asyncio.Event()
    for sig in (signal.SIGINT, signal.SIGTERM, signal.SIGHUP):
        try:
            loop.add_signal_handler(sig, stop.set)
        except NotImplementedError:  # Windows
            pass

    try:
        async with serve(handler, "127.0.0.1", args.ws_port, origins=origins):
            print(f"[bridge] websocket: ws://127.0.0.1:{args.ws_port}   (Ctrl+C to quit)")
            task = asyncio.create_task(stream())
            stopping = asyncio.create_task(stop.wait())
            try:
                await asyncio.wait((task, stopping), return_when=asyncio.FIRST_COMPLETED)
            finally:
                stopping.cancel()
                task.cancel()
                await asyncio.gather(stopping, return_exceptions=True)
                try:
                    await task
                except asyncio.CancelledError:
                    pass
    finally:
        if httpd:
            httpd.shutdown()


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    ap = argparse.ArgumentParser(description="Stream VITURE Luma Ultra head pose to the browser.")
    ap.add_argument("--sim", action="store_true", help="simulated glasses, no hardware needed")
    ap.add_argument("--sdk", help="path to libglasses.so or the SDK's lib folder")
    ap.add_argument("--pid", type=lambda s: int(s, 0), help="glasses product ID, e.g. 0x1101")
    ap.add_argument("--dof3", action="store_true", help="rotation only (default is 6DoF)")
    ap.add_argument("--display-mode", default="",
                    help="mode to set at startup: " + ", ".join(DISPLAY_MODES) + ", or '' to leave as is")
    ap.add_argument("--rate", type=float, default=120.0, help="poses sent per second (default 120)")
    ap.add_argument("--predict-ms", type=float, default=16.0, help="pose prediction lookahead (default 16)")
    ap.add_argument("--ws-port", type=int, default=8765)
    ap.add_argument("--http-port", type=int, default=8000)
    ap.add_argument("--web", default=os.path.join(here, "..", "web"), help="folder to serve")
    ap.add_argument("--keep", metavar="FOLDER", help="let the page keep files here, such as photos (PUT /kept/<name>)")
    ap.add_argument("--no-http", action="store_true", help="don't serve the page")
    ap.add_argument("--allow-origin", action="append", help="extra page origin allowed to connect")
    ap.add_argument("-v", "--verbose", action="store_true", help="print stats every second")
    args = ap.parse_args()
    if args.display_mode and args.display_mode not in DISPLAY_MODES:
        ap.error(f"unknown --display-mode {args.display_mode}")
    try:
        asyncio.run(run(args))
    except RuntimeError as exc:
        sys.exit(f"[bridge] error: {exc}")


if __name__ == "__main__":
    main()
