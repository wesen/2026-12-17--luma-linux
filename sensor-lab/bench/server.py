#!/usr/bin/env python3
"""Sensor Lab: serves the page, supervises the SDK process and keeps the record.

    ./lab.sh           real glasses
    ./lab.sh --fake    no hardware, same controls
"""
import argparse
import asyncio
import glob
import json
import math
import os
import re
import secrets
import signal
import socket
import struct
import subprocess
import sys
import threading
import time
from collections import deque
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

try:
    from websockets.asyncio.server import broadcast, serve
    from websockets.exceptions import ConnectionClosed
except ImportError:
    sys.exit("Sensor Lab needs the 'websockets' package (v13+): pip install websockets")

from sdk_table import FUNCTIONS, RESULTS, describe, picture_of

ROOT = Path(__file__).resolve().parent.parent
VENDOR, ULTRA_PIDS, CAMERA = 0x35CA, (0x1101, 0x1104), (0x0C45, 0x636B)
D = "xr_device_provider_"
LAPTOP = "eDP-1"       # the glasses sit to its right, as in viture-web3d/layout.sh
PATIENCE = 12          # seconds before a call counts as stuck


def build_fake():
    source, target = ROOT / "bench/fake_glasses.c", ROOT / ".build/libfakeglasses.so"
    if not target.exists() or target.stat().st_mtime < source.stat().st_mtime:
        target.parent.mkdir(exist_ok=True)
        scratch = target.with_suffix(f".{os.getpid()}")
        headers = ROOT.parent / "viture-web3d/sdk/include"
        subprocess.run(["cc", "-shared", "-fPIC", "-O1", f"-I{headers}", str(source), "-o", str(scratch), "-pthread", "-lm"], check=True)
        scratch.replace(target)
    return target


def build_pictures():
    """A second of moving test pattern, which the fake camera plays in a loop."""
    target = ROOT / ".build/pictures.mjpeg"
    if not target.exists():
        scratch = target.with_suffix(f".{os.getpid()}")
        made = subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "testsrc2=s=1920x1080:r=30:d=1", "-q:v", "8",
                               "-f", "mjpeg", str(scratch)], check=False)
        if made.returncode == 0:
            scratch.replace(target)
    return target


def usb_devices():
    found = {}
    for folder in map(Path, glob.glob("/sys/bus/usb/devices/*")):
        try:
            ids = tuple(int((folder / n).read_text(), 16) for n in ("idVendor", "idProduct"))
            bus, dev = (int((folder / n).read_text()) for n in ("busnum", "devnum"))
        except (OSError, ValueError):
            continue
        found[ids] = f"/dev/bus/usb/{bus:03}/{dev:03}"
    return found


def find_glasses():
    """Product ID of the connected Ultra, or an explanation the wearer can act on."""
    devices = usb_devices()
    for pid in ULTRA_PIDS:
        node = devices.get((VENDOR, pid))
        if not node:
            continue
        closed = [n for n in (node, devices.get(CAMERA)) if n and not os.access(n, os.W_OK)]
        if closed:
            return None, f"The glasses are plugged in, but you may not open them yet. Run this, then start again:\nsudo setfacl -m u:$USER:rw {' '.join(closed)}"
        return pid, ""
    return None, "No Luma Ultra on USB. Plug in the glasses, then start again."


def glasses_outputs():
    """Display outputs with the glasses on them, by the name X11 uses."""
    found = {}
    for edid in glob.glob("/sys/class/drm/card*-*/edid"):
        try:
            if b"VITURE" in Path(edid).read_bytes():
                found[Path(edid).parent.name.split("-", 1)[1]] = (Path(edid).parent / "modes").read_text().split()
        except OSError:
            pass
    return found


def match_desktop(size, rate, patience=12):
    """Give the glasses the picture they now expect. Returns a problem, or nothing.

    After a mode change the glasses reconnect and offer new sizes. X11 keeps
    sending the old one until it is told, and the wearer sees nothing useful.
    """
    time.sleep(1.5)                                  # let the old connection drop
    limit, offered = time.monotonic() + patience, []
    while time.monotonic() < limit:
        for output, offered in glasses_outputs().items():
            if size in offered:
                done = subprocess.run(["xrandr", "--output", output, "--mode", size, "--rate", str(rate), "--right-of", LAPTOP], capture_output=True, text=True, timeout=10)
                return "" if done.returncode == 0 else f"The desktop refused {size} at {rate} Hz: {done.stderr.strip()}"
        time.sleep(0.4)
    if not offered:
        return "The glasses did not come back as a display. Check the cable."
    return f"The glasses did not offer {size}. They offer {', '.join(dict.fromkeys(offered))}."


def desktop_mode():
    """What X11 sends the glasses."""
    outputs = glasses_outputs()
    if not outputs:
        return None
    try:
        text = subprocess.run(["xrandr", "--current"], capture_output=True, text=True, timeout=3).stdout
    except (OSError, subprocess.TimeoutExpired):
        return None
    for output in outputs:
        block = re.search(rf"^{re.escape(output)} .*?(?=^\S|\Z)", text, re.M | re.S)
        mode = block and re.search(r"^\s+(\d+x\d+)\s.*?([\d.]+)\*", block.group(), re.M)
        if mode:
            return {"output": output, "size": mode.group(1).replace("x", "×"), "hz": round(float(mode.group(2)))}
        return {"output": output, "size": None, "hz": None}
    return None


def valid_args(fn, values):
    """Only numbers the table allows ever reach native code."""
    if not isinstance(values, list) or len(values) != len(fn.args):
        return False
    for arg, value in zip(fn.args, values):
        if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
            return False
        if arg.choices:
            if value not in [v for v, _ in arg.choices]:
                return False
        elif not arg.low <= value <= arg.high or (arg.whole and value != int(value)):
            return False
    return True


class Lab:
    def __init__(self, args):
        self.args = args
        self.kind = "fake" if args.fake else "real"
        self.clients = set()
        self.child = self.writer = None
        self.phase, self.detail = "offline", ""
        self.settings, self.maxes, self.baseline, self.info = {}, {}, {}, {}
        self.rates, self.desktop, self.focus = {}, None, "brightness"
        self.in_flight, self.waiting = None, {}
        self.camera, self.watching = False, set()
        self.picture, self.pictured = None, asyncio.Condition()      # what viewers get, with its hands
        self.newest, self.arrived = None, asyncio.Event()            # what the hand finder takes next
        self.hands, self.finder, self.finding = 0, "off", None
        self.six = not args.dof3
        self.runs = Path(args.runs)
        self.runs.mkdir(exist_ok=True)
        self.saved = self.runs / f"coverage-{self.kind}.json"
        self.log = (self.runs / f"{time.strftime('%Y-%m-%d')}-{self.kind}.jsonl").open("a", buffering=1)
        try:
            self.coverage = json.loads(self.saved.read_text())
        except (OSError, ValueError):
            self.coverage = {}
        self.lock, self.queued = asyncio.Lock(), 0
        self.recent = deque(maxlen=60)               # for pages that open later

    # -- to the pages -----------------------------------------------------
    def tell(self, message):
        if self.clients:
            broadcast(self.clients, json.dumps(message))

    def snapshot(self):
        return {"type": "hello", "source": "viture" if self.kind == "real" else "fake", "phase": self.phase, "detail": self.detail,
                "settings": self.settings, "baseline": self.baseline, "maxes": self.maxes, "info": self.info, "rates": self.rates,
                "coverage": self.coverage, "desktop": self.desktop, "camera": self.camera, "hands": self.hands, "finder": self.finder, "focus": self.focus, "six": self.six,
                "results": RESULTS, "build": (ROOT / "web/build/lab.js").stat().st_mtime, "recent": list(self.recent), **describe()}

    def set_phase(self, phase, detail=""):
        self.phase, self.detail = phase, detail
        if phase != "running":
            self.rates = {}
            self.set_camera(False)
        self.tell({"type": "phase", "phase": phase, "detail": detail})

    def set_camera(self, on):
        if on != self.camera:
            self.camera, self.picture, self.newest = on, None, None
            if not on:
                self.look_for(0)
            self.tell({"type": "camera", "on": on})
            if on:
                asyncio.get_running_loop().call_later(5, self.close_unwatched)

    def close_unwatched(self):
        if self.camera and not self.watching and self.alive():
            self.send({"cmd": "camera", "on": False})

    def cover(self, name, state, **more):
        entry = {**self.coverage.get(name, {}), "state": state, **more}
        if entry != self.coverage.get(name):
            self.coverage[name] = entry
            scratch = self.saved.with_suffix(".tmp")
            scratch.write_text(json.dumps(self.coverage, indent=1))
            scratch.replace(self.saved)
            self.tell({"type": "coverage", "fn": name, "entry": entry})

    # -- the SDK process --------------------------------------------------
    async def spawn(self):
        preload, env = [], dict(os.environ)
        if self.kind == "fake":
            lib, pid = await asyncio.to_thread(build_fake), 0x1104
            if "FAKE_PICTURES" not in env:
                env["FAKE_PICTURES"] = str(await asyncio.to_thread(build_pictures))
        else:
            pid, problem = find_glasses()
            if problem:
                self.set_phase("blocked", problem)
                return False
            folder = Path(self.args.sdk).resolve()
            lib = folder / "libglasses.so"
            if not lib.exists():
                self.set_phase("blocked", f"No libglasses.so in {folder}. Pass --sdk with the folder that holds it.")
                return False
            env["LD_LIBRARY_PATH"] = str(folder)
            preload = [a for path in sorted(folder.glob("libcarina_vio*.so*")) for a in ("--preload", str(path))]
        ours, theirs = socket.socketpair()
        screen, lens = socket.socketpair()           # pictures travel apart, so they never hold up a pose
        self.child = await asyncio.create_subprocess_exec(
            sys.executable, "-u", str(ROOT / "bench/worker.py"), "--fd", str(theirs.fileno()),
            "--pictures-fd", str(lens.fileno()), "--lib", str(lib), "--pid", hex(pid), *preload,
            pass_fds=(theirs.fileno(), lens.fileno()), stdin=asyncio.subprocess.DEVNULL, stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.STDOUT, env=env)
        theirs.close()
        lens.close()
        pictures, self.screen = await asyncio.open_connection(sock=screen, limit=1 << 22)
        reader, self.writer = await asyncio.open_connection(sock=ours, limit=1 << 20)
        self.relays = [asyncio.create_task(self.relay(reader, self.child)), asyncio.create_task(self.collect(self.child)),
                       asyncio.create_task(self.receive_pictures(pictures))]
        return True

    def send(self, message):
        self.writer.write((json.dumps(message) + "\n").encode())

    def alive(self):
        return self.child is not None and self.child.returncode is None

    async def relay(self, reader, child):
        try:
            async for line in reader:
                self.receive(json.loads(line))
        except (OSError, ValueError) as error:
            self.tell({"type": "log", "level": 1, "text": f"Lost the SDK process: {error}"})
        code = await child.wait()
        if child is not self.child:
            return
        self.child, flying = None, self.in_flight
        self.in_flight = None
        for future in self.waiting.values():
            if not future.done():
                future.set_result(None)
        if code:
            why = signal.Signals(-code).name if code < 0 else f"exit code {code}"
            if flying and not self.detail.startswith("stuck"):
                self.cover(flying, "crashed", rc=None)
                self.record({"type": "crash", "fn": flying, "why": why, "at": time.time()})
            self.set_phase("crashed", f"The SDK process ended ({why})" + (f" inside {flying}." if flying else "."))
        elif self.phase != "failed":
            self.set_phase("offline")

    async def receive_pictures(self, reader):
        try:
            while True:
                sequence, size = struct.unpack("!II", await reader.readexactly(8))
                jpeg = await reader.readexactly(size)
                self.newest = (sequence, jpeg)
                self.arrived.set()
                if self.finder != "ready":
                    await self.publish(sequence, jpeg)
        except (OSError, asyncio.IncompleteReadError):
            pass

    async def publish(self, sequence, jpeg, hands=b""):
        async with self.pictured:
            self.picture = (sequence, struct.pack("!II", sequence, len(hands)) + hands + jpeg)
            self.pictured.notify_all()

    def set_finder(self, state, why=""):
        self.finder = state
        self.tell({"type": "finder", "state": state, "hands": self.hands, "why": why})

    def look_for(self, count):
        """Find this many hands from now on, or none."""
        self.hands = count if self.camera else 0
        if self.hands and not self.finding:
            self.finding = asyncio.create_task(self.find_hands())
        elif self.hands:
            self.set_finder(self.finder)
        elif self.finding:
            self.finding.cancel()
        else:
            self.set_finder("off")

    async def find_hands(self):
        """Each picture goes out together with the hands found in that same picture."""
        python, model = ROOT / ".venv/bin/python", ROOT / "models/hand_landmarker.task"
        command = os.environ.get("LAB_FINDER", "").split() or [str(python), str(ROOT / "bench/hands.py"), str(model)]
        child, state, why = None, "off", ""
        try:
            if not Path(command[0]).exists() or (command[0] == str(python) and not model.exists()):
                state, why = "failed", "It is not installed yet. Run ./setup-hands.sh in sensor-lab once, then try again."
                return
            self.set_finder("loading")
            child = await asyncio.create_subprocess_exec(*command, stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE,
                                                         stderr=asyncio.subprocess.DEVNULL, limit=1 << 20)
            while True:
                self.arrived.clear()
                if not self.newest:
                    await self.arrived.wait()
                (sequence, jpeg), self.newest = self.newest, None
                child.stdin.write(struct.pack("!III", sequence, self.hands, len(jpeg)) + jpeg)
                await child.stdin.drain()
                answer = await asyncio.wait_for(child.stdout.readline(), 5 if self.finder == "ready" else 30)
                if not answer:
                    raise OSError("the process ended")
                if b'"error"' in answer:
                    raise OSError(json.loads(answer)["error"])
                if self.finder != "ready":
                    self.set_finder("ready")
                await self.publish(sequence, jpeg, answer.strip())
                self.tell({"type": "hands", **json.loads(answer)})
        except (OSError, ValueError, asyncio.TimeoutError) as error:
            state, why = "failed", f"It stopped: {error or 'no answer'}."
        finally:
            self.hands, self.finding = 0, None
            if child and child.returncode is None:
                child.kill()
            self.set_finder(state, why)

    async def watch_camera(self, ws):
        """Sends one picture for each request, always the newest, so a slow page only skips."""
        self.watching.add(ws)
        shown = None
        try:
            async for _ in ws:
                async with self.pictured:
                    await self.pictured.wait_for(lambda: self.picture and self.picture[0] != shown)
                    shown, message = self.picture
                await ws.send(message)
        except ConnectionClosed:
            pass
        finally:
            self.watching.discard(ws)
            asyncio.get_running_loop().call_later(2, self.close_unwatched)

    async def collect(self, child):
        """The library prints to stdout. Show it, but never let it flood the page."""
        budget, window = 40, time.monotonic()
        async for raw in child.stdout:
            if time.monotonic() - window > 5:
                budget, window = 40, time.monotonic()
            budget -= 1
            text = re.sub(r"^\[CARINA\]\[TIME\]:\d+\s*\[PID:\d+\]\[TID:\d+\]\s*", "", raw.decode("utf-8", "replace").strip())
            if text and budget > 0:
                self.tell({"type": "log", "level": 3, "text": text[:300]})

    def receive(self, m):
        kind = m["type"]
        if kind == "pose":
            return self.tell(m)
        if kind == "calling":
            self.in_flight = m["fn"]
            return None
        if kind == "phase":
            return self.set_phase(m["phase"], m["detail"])
        if kind == "camera":
            return self.set_camera(m["on"])
        if kind == "call":
            return self.receive_call(m)
        if kind == "setting":
            self.settings[m["name"]] = m["value"]
        elif kind == "max":
            self.maxes[m["name"]] = m["value"]
        elif kind == "baseline":
            if not self.baseline:
                self.baseline = dict(self.settings)
            m["settings"] = self.baseline
        elif kind == "rates":
            self.rates = m
            if m["pose"]:
                self.cover(D + "get_gl_pose_carina", "ok", rc=0)
        elif kind == "state":
            # A button on the glasses and a call from here both land on this path.
            if m["name"] in ("brightness", "volume", "mode", "film"):
                # Events count tint in levels. The getter and setter use 0 to 1.
                value = m["value"] / (self.maxes.get("film") or 1) if m["name"] == "film" else m["value"]
                self.settings[m["name"]] = value
                self.tell({"type": "setting", "name": m["name"], "value": value})
            self.record(m)
        self.tell(m)

    def receive_call(self, m):
        self.in_flight = None
        fn = FUNCTIONS[m["fn"]]
        if "refused" not in m:
            state = "ok" if m["ok"] else "unsupported" if m["rc"] == -4 else "failed"
            self.cover(fn.name, state, rc=m["rc"])
            if m["ok"] and fn.row == "identity" and m["value"] is not None:
                self.info[fn.name] = m["value"]
                self.tell({"type": "info", "info": self.info})
            self.record(m)
        self.recent.append(m)
        self.tell(m)
        done = self.waiting.get(m.get("id"))
        if done and not done.done() and (m["by"] == "readback" or not m["ok"] or not fn.reads or fn.picture):
            done.set_result(m)

    def record(self, m):
        self.log.write(json.dumps({**m, "at": m.get("at", time.time())}) + "\n")

    async def call(self, name, values, by="you"):
        """One call, waited for. A call that never returns is named and offered up."""
        ident = secrets.token_hex(4)
        future = self.waiting[ident] = asyncio.get_running_loop().create_future()
        self.send({"cmd": "call", "fn": name, "args": values, "id": ident, "by": by})
        try:
            return await asyncio.wait_for(future, PATIENCE)
        except asyncio.TimeoutError:
            self.cover(self.in_flight or name, "stuck", rc=None)
            self.set_phase("stuck", f"{self.in_flight or name} has not returned after {PATIENCE} seconds. Start again to replace the SDK process.")
            return None
        finally:
            del self.waiting[ident]

    async def apply(self, name, values, by="you"):
        """A call from the page. Picture changes also need the desktop to follow."""
        fn, result = FUNCTIONS[name], await self.call(name, values, by)
        if not fn.picture or not result or not result["ok"] or self.kind == "fake":
            if fn.picture and result and result["ok"]:
                await self.call(fn.reads, [], "readback")
            return result
        self.tell({"type": "settling", "on": True})
        problem = await asyncio.to_thread(match_desktop, *picture_of(fn, values[0]))
        if not problem:
            await asyncio.sleep(2)                   # the glasses report what they receive
            await self.call(fn.reads, [], "readback")
        self.tell({"type": "settling", "on": False})
        if problem:
            self.tell({"type": "notice", "text": problem})
        return result

    # -- what the page may ask for ----------------------------------------
    async def start(self, six=None):
        if six is not None:
            self.six = six
        if self.phase in ("stuck", "starting") and self.alive():
            self.detail = "stuck"
            self.child.kill()
            await self.child.wait()
            await asyncio.gather(*self.relays, return_exceptions=True)
        if not self.alive() and not await self.spawn():
            return
        self.phase = "starting"
        self.send({"cmd": "start", "six": self.six})

    async def sweep(self, others):
        """Every call that should change nothing the wearer can see."""
        for fn in FUNCTIONS.values():
            other = next(r for r in describe()["rows"] if r["key"] == fn.row)["group"] == "Other models"
            if fn.how != "call" or (not other if others else (other or not fn.quiet)):
                continue
            values = [a.default if not a.choices or a.default in [v for v, _ in a.choices] else a.choices[0][0] for a in fn.args]
            if fn.reads:                       # write back what is already set
                if fn.setting not in self.settings:
                    continue
                values = [self.settings[fn.setting]]
                if not valid_args(fn, values):
                    continue
            if await self.call(fn.name, values, "check") is None:
                return
        self.tell({"type": "done", "what": "others" if others else "quiet"})

    async def restore(self):
        for fn in FUNCTIONS.values():
            want = self.baseline.get(fn.setting)
            if fn.reads and fn.name != D + "switch_dimension" and want is not None and valid_args(fn, [want]) and self.settings.get(fn.setting) != want:
                if await self.apply(fn.name, [want], "restore") is None:
                    return
        self.tell({"type": "done", "what": "restore"})

    async def handle(self, m):
        cmd = m.get("cmd")
        if cmd == "focus" and any(m.get("row") == r["key"] for r in describe()["rows"]):
            self.focus = m["row"]
            return self.tell({"type": "focus", "row": self.focus})
        if cmd == "seen" and m.get("fn") in FUNCTIONS and isinstance(m.get("ok"), bool):
            name = m["fn"]
            self.record({"type": "seen", "fn": name, "ok": m["ok"]})
            return self.cover(name, self.coverage.get(name, {}).get("state", "ok"), seen=m["ok"])
        if cmd == "start":
            return await self.start(m["six"] if isinstance(m.get("six"), bool) else None)
        if cmd not in ("stop", "call", "sweep", "others", "restore", "camera", "hands"):
            return None
        if self.queued >= 4:
            return self.tell({"type": "notice", "text": "Still waiting for the last calls."})
        self.queued += 1
        try:
            async with self.lock:
                return await self.obey(cmd, m)
        finally:
            self.queued -= 1

    async def obey(self, cmd, m):
        if not self.alive() or self.phase not in ("running", "stopped", "failed"):
            return self.tell({"type": "notice", "text": "Start the glasses first."})
        if cmd == "stop":
            self.send({"cmd": "stop"})
        elif cmd == "camera":
            if self.phase == "running":
                self.send({"cmd": "camera", "on": m.get("on") is True})
        elif cmd == "hands":
            if m.get("count") in (0, 1, 2):
                self.look_for(int(m["count"]))
        elif cmd == "sweep":
            await self.sweep(False)
        elif cmd == "others":
            await self.sweep(True)
        elif cmd == "restore":
            await self.restore()
        else:
            fn = FUNCTIONS.get(m.get("fn"))
            if fn and fn.how == "call" and valid_args(fn, m.get("args")):
                await self.apply(fn.name, m["args"])
            else:
                self.tell({"type": "notice", "text": "That value is outside the allowed range."})
        return None

    async def page(self, ws):
        if ws.request.path == "/camera":
            return await self.watch_camera(ws)
        self.clients.add(ws)
        jobs = set()
        try:
            await ws.send(json.dumps(self.snapshot()))
            async for raw in ws:
                try:
                    message = json.loads(raw)
                except ValueError:
                    continue
                if isinstance(message, dict):
                    job = asyncio.create_task(self.handle(message))
                    jobs.add(job)
                    job.add_done_callback(jobs.discard)
        except ConnectionClosed:
            pass
        finally:
            self.clients.discard(ws)

    async def watch_desktop(self):
        while True:
            seen = await asyncio.to_thread(desktop_mode)
            if seen != self.desktop:
                self.desktop = seen
                self.tell({"type": "desktop", "desktop": seen})
            await asyncio.sleep(3)

    async def close(self):
        self.look_for(0)
        if not self.alive():
            return
        child = self.child
        self.send({"cmd": "quit"})
        try:
            await asyncio.wait_for(child.wait(), 10)
        except asyncio.TimeoutError:
            child.kill()
        await asyncio.gather(*self.relays, return_exceptions=True)


class Files(SimpleHTTPRequestHandler):
    ws_port = 8765

    def do_GET(self):
        if self.path != "/port":
            return super().do_GET()
        body = str(self.ws_port).encode()
        self.send_response(200)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)
        return None

    def log_message(self, *args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


async def run(args):
    lab = Lab(args)
    Files.ws_port = args.ws_port
    origins = [f"http://{host}:{args.http_port}" for host in ("127.0.0.1", "localhost")]
    try:
        httpd = ThreadingHTTPServer(("127.0.0.1", args.http_port), partial(Files, directory=str(ROOT / "web")))
        server = await serve(lab.page, "127.0.0.1", args.ws_port, origins=origins)
    except OSError as error:
        sys.exit(f"Port in use ({error.strerror}). Is the Starfall bridge or another lab running? Only one can hold the glasses.")
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print(f"Sensor Lab ({lab.kind} glasses): http://127.0.0.1:{args.http_port}/   Ctrl+C to close", flush=True)
    stop = asyncio.Event()
    for sig in (signal.SIGINT, signal.SIGTERM, signal.SIGHUP):
        asyncio.get_running_loop().add_signal_handler(sig, stop.set)
    watcher = asyncio.create_task(lab.watch_desktop())
    try:
        if not args.idle:
            await lab.start()
        await stop.wait()
    finally:
        watcher.cancel()
        await lab.close()
        server.close()
        httpd.shutdown()


def main():
    ap = argparse.ArgumentParser(description="A test bench for every function in the VITURE SDK.")
    ap.add_argument("--fake", action="store_true", help="use the built-in fake glasses")
    ap.add_argument("--sdk", default=str(ROOT.parent / "viture-web3d/sdk/x86_64"), help="folder that holds libglasses.so")
    ap.add_argument("--dof3", action="store_true", help="track rotation only")
    ap.add_argument("--idle", action="store_true", help="wait for Start in the page")
    ap.add_argument("--runs", default=str(ROOT / "runs"), help="folder for results")
    ap.add_argument("--http-port", type=int, default=8000)
    ap.add_argument("--ws-port", type=int, default=8765)
    asyncio.run(run(ap.parse_args()))


if __name__ == "__main__":
    main()
