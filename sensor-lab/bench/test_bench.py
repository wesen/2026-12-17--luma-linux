"""Runs the whole bench against the fake library. Never opens real glasses."""
import asyncio
import json
import os
import re
import signal
import socket
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).parent))
import hands
import server
import worker
from sdk_table import FUNCTIONS, GROUP_OF, ROWS, TABLE
from websockets.asyncio.client import connect

HEADERS = server.ROOT.parent / "viture-web3d/sdk/include"
D = "xr_device_provider_"


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class Bench:
    """A running lab on spare ports, with its record kept in a temporary folder."""

    def __init__(self, *flags, env=None):
        self.flags, self.env = flags, env or {}

    async def __aenter__(self):
        self.http, self.ws = free_port(), free_port()
        self.folder = tempfile.TemporaryDirectory()
        code = (f"import sys; sys.path.insert(0, {str(Path(__file__).parent)!r}); import server; "
                f"server.PATIENCE = 1.5; server.main()")
        self.process = await asyncio.create_subprocess_exec(
            sys.executable, "-c", code, "--fake", "--runs", self.folder.name, "--http-port", str(self.http), "--ws-port", str(self.ws), *self.flags,
            env={**os.environ, **self.env}, stdout=asyncio.subprocess.PIPE, start_new_session=True)
        await asyncio.wait_for(self.process.stdout.readline(), 20)
        self.page = await connect(f"ws://127.0.0.1:{self.ws}", origin=f"http://127.0.0.1:{self.http}")
        self.seen = []
        self.hello = await self.until(lambda m: m["type"] == "hello")
        return self

    async def __aexit__(self, *error):
        await self.page.close()
        if self.process.returncode is None:
            self.process.terminate()
        self.code = await asyncio.wait_for(self.process.wait(), 15)
        self.folder.cleanup()

    async def until(self, test, seconds=10):
        async with asyncio.timeout(seconds):
            while True:
                message = json.loads(await self.page.recv())
                if message["type"] != "pose":
                    self.seen.append(message)
                if test(message):
                    return message

    async def ready(self):
        if not self.hello["baseline"]:
            await self.until(lambda m: m["type"] == "baseline")

    async def ask(self, **message):
        await self.page.send(json.dumps(message))

    async def result(self, name, *args):
        await self.ask(cmd="call", fn=name, args=list(args))
        return await self.until(lambda m: m["type"] == "call" and m["fn"] == name)


class TableTest(unittest.TestCase):
    def test_controls_match_signatures(self):
        for fn in TABLE:
            wanted = sum(t in ("i", "f", "b", "d") for t in worker.tokens(fn.sig))
            self.assertIn(fn.row, GROUP_OF)
            if fn.how == "call":
                self.assertEqual(wanted, len(fn.args), fn.name)
            if fn.reads:
                self.assertEqual(FUNCTIONS[fn.reads].setting, fn.setting)
        self.assertEqual({fn.row for fn in TABLE}, {row[0] for row in ROWS})

    @unittest.skipUnless(HEADERS.exists(), "vendor headers not installed")
    def test_bindings_match_vendor_headers(self):
        text = "\n".join(re.sub(r"/\*.*?\*/|//[^\n]*", "", p.read_text(), flags=re.S) for p in HEADERS.glob("*.h")
                         if "macros" not in p.name)
        text = re.sub(r"#ifdef __ANDROID__.*?#else", "", text, flags=re.S)
        declared = dict((name, (ret.strip(), args)) for ret, name, args in
                        re.findall(r"VITURE_API\s+([\w\s*]+?)\s*(\w+)\s*\(([^)]*)\)", text))
        self.assertEqual(set(declared), set(FUNCTIONS))
        plain = {"int": "c_int", "float": "c_float", "double": "c_double", "uint8_t": "c_ubyte"}

        def spell(arg):
            arg = re.sub(r"\[[^\]]*\]", "*", arg.replace("const", ""))
            base, stars = re.findall(r"\w+", arg)[0], arg.count("*")
            if "Handle" in base:
                return "c_void_p"
            if base == "void":
                return "c_void_p"
            if base == "char":
                return "c_char_p"
            if base not in plain:
                return "callback"
            return f"LP_{plain[base]}" if stars else plain[base]

        for fn in TABLE:
            if fn.how == "never":
                continue
            ret, args = declared[fn.name]
            mine = [t.__name__ for token in worker.tokens(fn.sig) for t in worker.C_TYPES[token]]
            mine = ["callback" if t.startswith("CFunc") else t for t in mine]
            theirs = [spell(a) for a in args.split(",") if a.strip() not in ("", "void")]
            self.assertEqual(mine, theirs, fn.name)
            kind = "handle" if "Handle" in ret else "text" if "char" in ret else "void" if ret == "void" else "int"
            self.assertEqual({"code": "int", "value": "int", "flag": "int"}.get(fn.ret, fn.ret), kind, fn.name)

    def test_refuses_values_outside_the_table(self):
        bright, tint = FUNCTIONS[D + "set_brightness_level"], FUNCTIONS[D + "set_film_mode"]
        mode = FUNCTIONS[D + "set_display_mode"]
        for values in ([9], [-1], [2.5], ["5"], [True], [float("nan")], [], [5, 5], None):
            self.assertFalse(server.valid_args(bright, values), values)
        self.assertTrue(server.valid_args(bright, [8]))
        self.assertTrue(server.valid_args(tint, [0.5]))
        self.assertFalse(server.valid_args(mode, [0x99]))

    def test_desktop_follows_a_mode_change(self):
        switch, dimension = FUNCTIONS[D + "set_display_mode"], FUNCTIONS[D + "switch_dimension"]
        self.assertEqual(server.picture_of(switch, 0x45), ("3840x1200", 90))
        self.assertEqual(server.picture_of(dimension, 1), ("3840x1080", 60))
        offers = iter([{}, {"DP-3": ["1920x1200"]}, {"DP-3": ["3840x1080"]}])     # gone, old, new
        with (patch.object(server, "glasses_outputs", side_effect=lambda: next(offers)), patch.object(server.time, "sleep"),
              patch.object(server.subprocess, "run", return_value=Mock(returncode=0)) as run):
            self.assertEqual(server.match_desktop("3840x1080", 60), "")
        self.assertEqual(run.call_args.args[0], ["xrandr", "--output", "DP-3", "--mode", "3840x1080", "--rate", "60", "--right-of", "eDP-1"])
        with patch.object(server, "glasses_outputs", return_value={"DP-3": ["1920x1080"]}), patch.object(server.time, "sleep"):
            self.assertIn("They offer 1920x1080", server.match_desktop("3840x1200", 90, patience=0.01))

    def test_permission_advice_names_both_devices(self):
        nodes = {(0x35CA, 0x1104): "/dev/bus/usb/003/022", (0x0C45, 0x636B): "/dev/bus/usb/003/023"}
        with patch.object(server, "usb_devices", return_value=nodes), patch.object(server.os, "access", return_value=False):
            pid, advice = server.find_glasses()
        self.assertIsNone(pid)
        self.assertIn("/dev/bus/usb/003/022 /dev/bus/usb/003/023", advice)
        with patch.object(server, "usb_devices", return_value={}):
            self.assertIn("Plug in", server.find_glasses()[1])


class PinchTest(unittest.TestCase):
    def test_holds_between_the_limits_and_lets_go_when_the_hand_leaves(self):
        pinch = hands.Pinch()
        self.assertEqual([pinch.update({"left": gap})["left"] for gap in (5, 2.5, 1.5, 2.5, 3.5, 2.5)], [False, False, True, True, False, False])
        pinch.update({"left": 1, "right": 4})
        self.assertEqual(pinch.update({"right": 1}), {"left": False, "right": True})


class OfflineTest(unittest.TestCase):
    def test_the_hand_finder_cannot_reach_any_network(self):
        with socket.create_server(("127.0.0.1", 0)) as door:
            knock = f"import socket; socket.create_connection(('127.0.0.1', {door.getsockname()[1]}), 2); print('reached')"
            for leave, reached in (("", True), ("import hands; hands.go_offline(); ", False)):
                tried = subprocess.run([sys.executable, "-c", leave + knock], cwd=Path(hands.__file__).parent, capture_output=True, text=True)
                self.assertEqual("reached" in tried.stdout, reached, tried.stderr)
            self.assertIn("unreachable", tried.stderr)          # it was the network that refused


class BenchTest(unittest.IsolatedAsyncioTestCase):
    async def test_every_callable_function_answers(self):
        async with Bench() as b:
            await b.ready()
            await b.ask(cmd="sweep")
            await b.until(lambda m: m["type"] == "done")
            await b.ask(cmd="others")
            await b.until(lambda m: m["type"] == "done")
            for name, args in ((D + "set_display_mode", [0x45]), (D + "switch_dimension", [1]), (D + "reset_origin_carina", []),
                               (D + "set_manual_exposure_carina", [4, 4]), (D + "reset_pose_carina", [])):
                self.assertTrue((await b.result(name, *args))["ok"], name)
            await b.until(lambda m: m["type"] == "rates" and m["pose"] > 60 and m["imu"] > 500)
            await b.ask(cmd="camera", on=True)
            await b.until(lambda m: m["type"] == "camera" and m["on"])
            self.assertEqual((await b.result("xr_camera_provider_is_streaming"))["value"], "yes")
            await b.ask(cmd="stop")                     # with the camera still open
            await b.until(lambda m: m["type"] == "phase" and m["phase"] == "stopped")
            order = [m["fn"].removeprefix("xr_") for m in b.seen if m["type"] == "call"][-5:]
            self.assertEqual(order, ["camera_provider_stop", "camera_provider_destroy", "device_provider_stop",
                                     "device_provider_shutdown", "device_provider_destroy"])
            covered = {**b.hello["coverage"], **{m["fn"]: m["entry"] for m in b.seen if m["type"] == "coverage"}}
            expected = {fn.name for fn in TABLE if fn.how != "never"}
            self.assertEqual(expected - set(covered), set())
            self.assertEqual({n for n, e in covered.items() if e["state"] == "failed"}, set())
            refused = {n for n, e in covered.items() if e["state"] == "unsupported"}
            self.assertTrue(all(GROUP_OF[FUNCTIONS[n].row] == "Other models" for n in refused))
            self.assertEqual(len(refused), 17)
        self.assertEqual(b.code, 0)

    async def test_setting_is_read_back_and_restored(self):
        async with Bench() as b:
            await b.ready()
            await b.ask(cmd="call", fn=D + "set_brightness_level", args=[2])
            sent = await b.until(lambda m: m["type"] == "call" and m["by"] == "you")
            back = await b.until(lambda m: m["type"] == "call" and m["by"] == "readback")
            self.assertEqual((sent["args"], sent["rc"], back["value"]), ([2], 0, 2))
            self.assertGreater(sent["gap_ms"], 90)      # the pause outlasts the call
            self.assertLess(back["gap_ms"], 90)
            self.assertIn({"type": "state", "name": "brightness", "value": 2}, b.seen)
            await b.ask(cmd="call", fn=D + "set_film_mode", args=[1])
            await b.until(lambda m: m["type"] == "state" and m["name"] == "film")
            # The event alone updates the page, as when the wearer uses the button.
            self.assertEqual([m for m in b.seen if m["type"] == "setting"][-1], {"type": "setting", "name": "film", "value": 1.0})
            await b.until(lambda m: m["type"] == "call" and m["by"] == "readback" and "film" in m["fn"])
            await b.ask(cmd="restore")
            await b.until(lambda m: m["type"] == "done")
            self.assertEqual([m["value"] for m in b.seen if m["type"] == "setting" and m["name"] == "brightness"][-1], 5)
            await b.ask(cmd="call", fn=D + "set_brightness_level", args=[99])
            self.assertIn("range", (await b.until(lambda m: m["type"] == "notice"))["text"])
            for name in ("xr_stat_reporter_init", D + "destroy"):
                await b.ask(cmd="call", fn=name, args=[])
                await b.until(lambda m: m["type"] == "notice")

    async def test_camera_shows_only_whole_fresh_pictures_and_closes_itself(self):
        async with Bench() as b:
            await b.ready()
            await b.ask(cmd="camera", on=True)
            await b.until(lambda m: m["type"] == "camera" and m["on"])
            numbers = []
            async with connect(f"ws://127.0.0.1:{b.ws}/camera", origin=f"http://127.0.0.1:{b.http}", max_size=None) as view:
                for pause in (0, 0, 0, 1):              # the last request comes late
                    await asyncio.sleep(pause)
                    await view.send("next")
                    picture = await asyncio.wait_for(view.recv(), 5)
                    numbers.append(int.from_bytes(picture[:4], "big"))
                    self.assertEqual((picture[4:10], picture[-2:]), (b"\0\0\0\0\xff\xd8", b"\xff\xd9"))   # no hands asked for
            self.assertEqual(numbers, sorted(set(numbers)))
            self.assertGreater(numbers[-1] - numbers[-2], 15)
            await b.until(lambda m: m["type"] == "camera" and not m["on"])

    async def test_each_picture_travels_with_its_own_hands(self):
        # Stands in for the model. It answers with the picture's own number, then gives up.
        finder = ("import json,struct,sys\nfor n in range(6):\n a,c,s=struct.unpack('!III',sys.stdin.buffer.read(12)); sys.stdin.buffer.read(s)\n"
                  " print(json.dumps({'number':a,'ms':1,'hands':[{'side':'left'}]*c}),flush=True)\n")
        with tempfile.NamedTemporaryFile("w", suffix=".py") as script:
            script.write(finder)
            script.flush()
            async with Bench(env={"LAB_FINDER": f"{sys.executable} {script.name}"}) as b:
                await b.ready()
                await b.ask(cmd="hands", count=1)           # ignored while the camera is closed
                await b.ask(cmd="camera", on=True)
                await b.until(lambda m: m["type"] == "camera" and m["on"])
                await b.ask(cmd="hands", count=2)
                await b.until(lambda m: m["type"] == "finder" and m["state"] == "ready")
                async with connect(f"ws://127.0.0.1:{b.ws}/camera", origin=f"http://127.0.0.1:{b.http}", max_size=None) as view:
                    with_hands = 0
                    for _ in range(12):
                        await view.send("next")
                        picture = await asyncio.wait_for(view.recv(), 5)
                        number, size = int.from_bytes(picture[:4], "big"), int.from_bytes(picture[4:8], "big")
                        self.assertEqual(picture[8 + size:10 + size], b"\xff\xd8")
                        if size:
                            answer = json.loads(picture[8:8 + size])
                            self.assertEqual((answer["number"], len(answer["hands"])), (number, 2))
                            with_hands += 1
                    self.assertGreaterEqual(with_hands, 1)
                # The pictures carried on without hands after the finder ended.
                self.assertEqual([m["state"] for m in b.seen if m["type"] == "finder"][:3], ["off", "loading", "ready"])
                await b.until(lambda m: m["type"] == "finder" and m["state"] == "failed")

    async def test_crash_is_named_and_recoverable(self):
        crash = D + "get_thread_id"
        async with Bench(env={"FAKE_CRASH": crash}) as b:
            await b.ready()
            await b.ask(cmd="call", fn=crash, args=[])
            down = await b.until(lambda m: m["type"] == "phase" and m["phase"] == "crashed")
            self.assertIn(crash, down["detail"])
            self.assertIn("SIGABRT", down["detail"])
            await b.ask(cmd="start")
            await b.until(lambda m: m["type"] == "phase" and m["phase"] == "running")

    async def test_hang_is_named_and_recoverable(self):
        hang = D + "set_duty_cycle"
        async with Bench(env={"FAKE_HANG": hang}) as b:
            await b.ready()
            await b.ask(cmd="call", fn=hang, args=[30])
            stuck = await b.until(lambda m: m["type"] == "phase" and m["phase"] == "stuck")
            self.assertIn(hang, stuck["detail"])
            await b.ask(cmd="start")
            await b.until(lambda m: m["type"] == "phase" and m["phase"] == "running")

    async def test_glasses_are_released_when_the_terminal_closes(self):
        for sig in (signal.SIGHUP, signal.SIGINT):
            async with Bench() as b:
                await b.ready()
                os.killpg(b.process.pid, sig)
                self.assertEqual(await asyncio.wait_for(b.process.wait(), 10), 0)
                record = next(Path(b.folder.name).glob("*.jsonl")).read_text().splitlines()
                self.assertEqual([json.loads(line)["fn"].removeprefix(D) for line in record[-3:]], ["stop", "shutdown", "destroy"])

    async def test_other_websites_cannot_connect(self):
        async with Bench("--idle") as b:
            with self.assertRaises(Exception):
                await connect(f"ws://127.0.0.1:{b.ws}", origin="http://evil.example")


if __name__ == "__main__":
    unittest.main()
