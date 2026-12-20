# Sensor Lab

A test bench for every function in the VITURE SDK, for the Luma Ultra on Linux. Pick a function, call it, and see what came back. The model on the stage follows your head and shows the real settings: lens glow is brightness, lens darkness is tint, arcs are volume, and two lens colors mean 3D. The hills are the motion sensor, with acceleration on the left and turning on the right.

## Run it

```sh
./lab.sh --fake     # no hardware
./lab.sh            # real glasses
./glasses.sh        # in a second terminal: the test scene on the glasses
```

Then open http://127.0.0.1:8000/. It needs Python with `websockets`, pnpm, Chrome and, for `--fake`, a C compiler. The real library is expected in `../viture-web3d/sdk/x86_64` (or pass `--sdk`).

Only one program can hold the glasses. The lab uses the same ports as the Starfall bridge, so stop one before you start the other.

**USB access.** The glasses are two USB devices, `35ca:1104` for tracking and `0c45:636b` for the color camera. If either is closed to you, the page shows the exact `setfacl` command. Replugging changes the device numbers and drops the access.

**Keys.** Up and Down choose a function, Enter presses the focused button, R recenters. On the glasses page, V toggles 3D and C opens the alignment controls from `viture-web3d`.

## What gets called

| Group | Functions |
|---|---|
| Usable on the Ultra, going by the headers | 46 |
| Meant for other models | 21, called only when you ask |
| Usage reports to VITURE's servers | 2, never called |

**Run the quiet checks** reads everything and writes each setting back to its current value, so nothing visible should change. **Put my settings back** restores what the glasses reported when the lab first started. The lab does not do this by itself when it closes.

**The camera** opens only when you press **Open camera**. Nothing it sees is saved, and it closes a few seconds after you leave its panel or close the page. While it is open, Linux loses `/dev/video0`, because the SDK takes the device over.

**Finding hands.** Run `./setup-hands.sh` once. It installs Google's MediaPipe in its own folder (about 600 MB) and its hand model (8 MB). Then open the camera and choose **one hand** or **both hands**. The page draws 21 points per hand over the picture, says which hand it is, and reports a pinch when thumb tip and index tip come closer than 1.8 cm, until they are 3 cm apart. These limits are a first guess. Everything runs on this computer. MediaPipe would contact Google's logging service while it works, so the lab runs it without any network access and refuses to start it otherwise.

Some results only you can judge, such as whether the lenses got darker. The page asks, and keeps your answer. Results are stored in `runs/`, separately for fake and real glasses.

## How it fits together

- `bench/sdk_table.py` describes each function once. The bindings, controls and coverage all come from it.
- `bench/worker.py` is a child process that holds the SDK. If native code crashes or hangs, only this process goes, and the page names the function and offers Start.
- `bench/hands.py` finds hands in its own process, with its own Python environment. The server sends it the newest picture and passes each picture on together with the hands found in it, so a skeleton always matches its picture.
- `bench/server.py` serves the pages, starts the worker and checks every value against the table before it reaches native code.
- `bench/fake_glasses.c` is a fake `libglasses.so`, compiled against the vendor's headers when they are present.
- `ui/` holds the laptop page (`lab.tsx`, `stage.ts`, `twin.ts`) and the glasses page (`view.ts`), which shares its stereo renderer with `../viture-web3d`.

## Tests

`pnpm build` type-checks and bundles. `pnpm test` runs everything against the fake library: each binding compared with the vendor headers, every callable function, crash and hang recovery, and both pages in Chrome. It never opens real glasses.

`FAKE_CRASH=<function>` or `FAKE_HANG=<function>` with `--fake` makes that call misbehave.

## Measured on real glasses

The motion sensor delivers 1000 samples a second, the tracking cameras 25 frames a second at 640×480, and display sync fires 60 times a second at 60 Hz, but stays silent when the glasses are not receiving a picture. Setting brightness or volume freezes head tracking for about 100 ms, and duty cycle for about 30 ms, so avoid changing them in the middle of a game. Tracking takes 1.5 to 5 seconds to settle and jumps on the way. The display mode it reports is the picture it receives, so after a mode change it stays at the old value until the desktop follows. The lab changes both.

Hands are found outside the browser because it is faster there. On this laptop, busy with other work, the browser version took 100 to 250 ms per picture and the native one 30 to 60 ms.
