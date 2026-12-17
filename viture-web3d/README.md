# VITURE Web 3D on this Linux desktop

The supplied Three.js scene runs in Chrome on the Luma Ultra. The Python bridge serves the page on [localhost](http://127.0.0.1:8000/) and sends poses over a loopback WebSocket. DisplayPort carries the image. USB carries head tracking.

## Launch with simulated motion

From this directory, use Python with websockets installed, pnpm, Chrome and the host's X11/i3 tools. On this computer the dependencies are already installed. For a fresh checkout run `python3 -m pip install -r bridge/requirements.txt` in a virtual environment and `pnpm install --frozen-lockfile`. The install copies the two pinned modules into web/three for offline use.

```sh
tmux new-session -d -s luma-web 'python3 -u bridge/viture_bridge.py --sim -v'
tmux capture-pane -pt luma-web
tmux new-session -d -s luma-display './show.sh'
```

Wait for the page URL in the bridge pane before launching Chrome. Run one display session at a time. The launcher checks the VITURE EDID, enables DP-2 to the right of eDP-1 if needed, then moves its own Chrome window there. The simulated source moves automatically. Choose **Simulated** in the page for mouse drag and WASD controls. F hides the HUD and preserves the current view. V toggles the renderer only. R recenters.

Close the app window and run `tmux send-keys -t luma-web C-c` to stop. To restore the original laptop-only layout run `xrandr --output DP-2 --off`.

## Switch to real tracking

1. Obtain the Linux x86_64 XR Glasses SDK from [VITURE](https://www.viture.com/developer). Put the architecture folder at `sdk/x86_64/` with libglasses.so inside, or pass `--sdk /absolute/path/to/libglasses.so`. The tested Linux x86_64 SDK 2.4.3 ships its own OpenCV, libusb and VIO. Extract the whole x86_64 directory to sdk with the libraries together.
2. Check `lsusb -d 35ca:1104`. For temporary access, substitute its current bus and device numbers into `sudo setfacl -m u:manuel:rw /dev/bus/usb/003/017`. Replugging changes the device number. For persistent access use a local udev rule for this product only, e.g. `SUBSYSTEM=="usb", ENV{DEVTYPE}=="usb_device", ATTR{idVendor}=="35ca", ATTR{idProduct}=="1104", TAG+="uaccess"` in /etc/udev/rules.d/70-viture.rules, reload the rules and reconnect.
3. Stop the simulator with the tmux command above. Keep the page open. Start `tmux new-session -d -s luma-web './track.sh --dof3'`. The bridge page reconnects. Check for **Luma Ultra**, turn your head and press R. For 6DoF use `./track.sh` without --dof3. It sets the loader path for this process. Status 1 means unstable tracking even when the pose count is high.
4. Start in 2D. For stereo use the display switch in the page. After the timing changes run `./layout.sh` and check `xrandr --listmonitors` for 3840×1200. The SDK can still report 2d60 in SBS. Check the actual geometry and press V if necessary. Rerun `./layout.sh` after switching back. Return to 2D after testing. The simulated display controls only change rendering.

## Checks

Run `python3 -m unittest discover -s bridge` for mocked SDK calls. With the simulator running, use `pnpm test` to exercise headless Chrome, recenter, fullscreen and both render modes. The test changes the simulator's display mode and restores mono. Check placement with `xdotool search --onlyvisible --name '^VITURE Web 3D$' getwindowgeometry`.

## Building your own scene

Edit the *Scene* section of `web/index.html`. The `camera` is your head:

- Add an object to `scene` to pin it in the room (world-locked).
- Add it to `camera` to keep it in front of your eyes (head-locked), like the green reticle.

The reticle turns amber when the SDK reports tracking as unstable.

## Bridge options

| Option | Default | What it does |
|---|---|---|
| `--sim` | off | Simulated glasses, no hardware needed |
| `--sdk PATH` | sdk/x86_64 or system loader | `libglasses.so`, or the folder that contains it |
| `--pid 0x1104` | auto | Glasses product ID. Found automatically through sysfs |
| `--dof3` | 6DoF | Rotation only |
| `--display-mode` | unchanged | `2d60` `2d90` `2d120` `sbs60` `sbs90` (plus 1080p variants), or `''` to leave the mode alone |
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

## Starfall

Run `pnpm run build` after changing game sources. With the bridge serving, close the demo window and run `tmux new-session -d -s luma-display './show.sh game'` from this directory. For a regular desktop use [Starfall with mouse](http://127.0.0.1:8000/starfall.html?mouse). Add `&ipd=63` with your pupil distance in millimetres for stereo. Run `node game-smoke.mjs` against port 8000 for gameplay and simulated tracking checks.

- Face forward and press Space or click to launch. The center reticle automatically fires. Clear five approaching formations before they breach your position.
- Move sideways by 10 cm or use A/D before incoming fire arrives. A dodge earns 50 points. A hit breaks your multiplier. Three hits end the run.
- R sets a local reference pose. M switches between tracking and mouse. If tracking becomes unstable, the game holds the simulation until recovery or manual input selection. A simulator bridge uses mouse controls.
- P pauses and resumes. V toggles stereo rendering. F toggles browser fullscreen. The hardware mode and desktop timing must already match the desired layout.

The i3 launcher focuses the app after moving it fullscreen. To return to an existing game from any terminal, run `i3-msg '[title="^Starfall$"] focus'`. Press P to resume if changing focus paused the game.

## Live stereo controls on either page

Focus the Chrome app and press **C**. The stationary cross is independent of head tracking and the game holds play. Start with alignment, then press **T** for the depth preview. These controls only change the browser image.

| Key | Effect |
| --- | --- |
| `,` / `.` | Decrease / increase X by one CSS pixel per eye, up to ±96. Hold to repeat or tap with Shift for 10 pixels at a time. Positive X moves the left image right and the right image left. |
| Up / Down in C | Increase / decrease Y by one pixel per eye, up to ±10. Positive Y moves the left image up and the right image down. |
| `-` / `+` or `=` | Decrease / increase depth by five percentage points, from 0% (identical perspectives) to 100% (full camera baseline). |
| `[` / `]` | Decrease / increase IPD by 1 mm within 54–74 mm. |
| T in C | Toggle 2 m and 8 m reference markers around the fixed 4 m cross. |
| Enter in C | Save alignment, depth, IPD and text mode for both pages on this browser profile and origin. A URL ipd parameter takes precedence on load. |
| 0 | Set depth to 0% and keep X, Y and IPD. |
| G | Toggle dim gray calibration text and HUD without the Starfall title and score shadows. |
| Shift+0 | Reset X and Y to zero, depth to 100% and IPD to the launch parameter or 63 mm. Press Enter in C to save the reset. |
| C | Close the target and continue with the current settings. |

Depth controls the relative separation of near and far objects. Press T in calibration and change depth with minus or plus. The central cross stays put and the two reference markers move horizontally. At zero depth the markers line up with the cross in each eye. X and Y move all three together.

The old infinity setting corresponded to X about +18 pixels per eye at 63 mm on the 3840×1200 display. This is a numerical comparison, not a recommended adjustment. The two halves stay separate in flat mode, so the headset should remain in SBS. The settings do not change the optics or firmware. Stop if you see double or feel discomfort.
