# VITURE Web 3D starter

A web page that renders 3D to VITURE Luma Ultra glasses, using head tracking from VITURE's Linux SDK. Simulated glasses are included, so you can build and test without the hardware.

```
viture-web3d/
├── bridge/
│   ├── viture_bridge.py   reads the pose (real or simulated), streams it over WebSocket, serves the page
│   └── requirements.txt
└── web/
    └── index.html         Three.js scene, side-by-side stereo, built-in simulator
```

How the pieces connect:

```
Luma Ultra ──USB──> libglasses.so ──> viture_bridge.py ──ws://127.0.0.1:8765──> index.html ──DisplayPort──> glasses
                    (VITURE SDK)       (or --sim)           ~120 poses/s          (3840×1200 SBS)
```

Browsers can't read the Luma Ultra's tracking directly, because VITURE's WebHID SDK doesn't support this model. The bridge does that part. To the browser, the glasses are just a 3840×1200 monitor.

---

## 1. Try it without glasses

```bash
pip install -r bridge/requirements.txt        # just "websockets"
python3 bridge/viture_bridge.py --sim
```

Open **http://127.0.0.1:8000**. The status should say *Bridge · simulated · 120/s*. The bridge generates smooth head motion and handles recenter and display-mode commands as the real glasses would.

The page also has its own **Simulated** source, which needs no bridge at all. Click *Simulated* in the panel, or add `?source=sim` to the URL. Controls:

- **Look around:** drag, or use the arrow keys.
- **Move:** <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> to walk, <kbd>Q</kbd>/<kbd>E</kbd> to go down/up, or the mouse wheel to go forward and back.
- **Wander:** after a few seconds without input, the view drifts on its own like a moving head. <kbd>Space</kbd> turns this on or off.

## 2. Run it on the Luma Ultra

1. **Get the SDK.** Download *VITURE XR Glasses SDK* for Linux from viture.com/developer and unpack it. You need `libglasses.so`. For 6DoF you also need `libcarina_vio.so` and OpenCV 4.2. Without them the SDK still loads, but 6DoF is unavailable.
2. **Allow USB access without root.** Create `/etc/udev/rules.d/70-viture.rules` containing:
   ```
   SUBSYSTEM=="usb", ACTION=="add", ATTRS{idVendor}=="35ca", MODE="0660", TAG+="uaccess"
   SUBSYSTEM=="hidraw", KERNEL=="hidraw[0-9]*", ATTRS{idVendor}=="35ca", MODE="0660", TAG+="uaccess"
   ```
   Then run `sudo udevadm control --reload-rules && sudo udevadm trigger` and replug the glasses.
3. **Plug the glasses into a USB-C port with video (DisplayPort Alt Mode).** `lsusb | grep 35ca` should list them.
4. **Start the bridge:**
   ```bash
   python3 bridge/viture_bridge.py --sdk /path/to/sdk/lib
   ```
   If the loader complains, prefix the command with `LD_LIBRARY_PATH=/path/to/sdk/lib`. On startup the bridge switches the glasses to 3840×1200 side-by-side at 90 Hz.
5. **Put the page on the glasses.** Open http://127.0.0.1:8000, drag the window onto the glasses' display, and press **Glasses mode** (or <kbd>F</kbd>). You can also launch it straight there:
   ```bash
   google-chrome --app=http://127.0.0.1:8000 --window-position=1920,0 --start-fullscreen
   ```
   Replace `1920` with the width of your main monitor (check with `xrandr`).
6. **Recenter.** Look straight ahead and press <kbd>R</kbd>.

## Things worth knowing

- **Black is see-through.** The glasses add light; they can't darken. The background is black on purpose, and dark panels look faint.
- **True scale.** Each eye renders with the Luma Ultra's 52° diagonal FOV, so 1 m on screen is 1 m in the room. Zero parallax sits at 4 m, about where the glasses' virtual screen is, so nearer objects come forward. The 1 m / 2 m / 4 m cubes in the demo scene let you check this.
- **IPD.** Set the slider (or press <kbd>[</kbd> <kbd>]</kbd>) to your eye distance. If 3D looks doubled or strained, this is the first thing to adjust.
- **Refresh rate.** Side-by-side 3D tops out at 90 Hz. For head-tracked 2D, switch the display to *2D 120Hz*; the page then renders in mono.
- **Lag when turning.** If content lags as you turn, raise `--predict-ms` (default 16) a few ms at a time.
- **Security.** The bridge listens only on 127.0.0.1 and only accepts the page it serves, so other websites open in your browser can't read your head movements. To use your own dev server, add `--allow-origin http://localhost:5173`.

## Building your own scene

Edit the *Scene* section of `web/index.html`. The `camera` is your head:

- Add an object to `scene` to pin it in the room (world-locked).
- Add it to `camera` to keep it in front of your eyes (head-locked), like the green reticle.

The reticle turns amber when the SDK reports tracking as unstable.

## Bridge options

| Option | Default | What it does |
|---|---|---|
| `--sim` | off | Simulated glasses, no hardware needed |
| `--sdk PATH` | `LD_LIBRARY_PATH` | `libglasses.so`, or the folder that contains it |
| `--pid 0x1101` | auto | Glasses product ID. Found automatically through sysfs |
| `--dof3` | 6DoF | Rotation only |
| `--display-mode` | `sbs90` | `2d60` `2d90` `2d120` `sbs60` `sbs90` (plus 1080p variants), or `''` to leave the mode alone |
| `--rate` | 120 | Poses sent per second |
| `--predict-ms` | 16 | How far ahead to predict the pose |
| `--ws-port` / `--http-port` | 8765 / 8000 | Ports, both on 127.0.0.1 only |
| `--allow-origin URL` | — | Let another page origin connect |
| `-v` | off | Print poses/s once per second |

## WebSocket protocol

From the bridge:

```json
{"type":"hello","source":"viture","dof":6,"display_mode":"sbs90","rate":120,"predict_ms":16}
{"type":"pose","t":1234.5678,"p":[x,y,z],"q":[w,x,y,z],"s":0}
{"type":"ack","cmd":"recenter","ok":true,"display_mode":"sbs90"}
```

`p` is in meters and `q` is a quaternion, both in OpenGL axes (X right, Y up, −Z forward), the same frame as Three.js. Note the order: the bridge sends w first, and Three.js wants it last. `s` is 0 when tracking is stable and 1 when it isn't.

From the page:

```json
{"cmd":"recenter"}
{"cmd":"reset_tracking"}
{"cmd":"display_mode","mode":"sbs90"}
```

`recenter` is the light reset: position and yaw only. `reset_tracking` restarts VIO completely; use it only if tracking is lost.

## Limitations

- The SDK function signatures come from VITURE's public docs. The bridge was tested against a stand-in library built from those signatures, not against real glasses. If a call fails on your SDK version, compare `bind_sdk()` in `viture_bridge.py` with the SDK's headers.
- This targets the Luma Ultra (VITURE's "Carina" device type) only. Other VITURE models use a callback API that the bridge doesn't implement.
- There's no hand tracking. VITURE doesn't expose it in the desktop SDK.
