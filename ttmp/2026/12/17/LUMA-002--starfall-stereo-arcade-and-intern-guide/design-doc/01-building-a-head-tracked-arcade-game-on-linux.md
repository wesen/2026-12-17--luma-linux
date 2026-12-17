---
Title: Building a head-tracked arcade game on Linux
Ticket: LUMA-002
Status: active
Topics:
    - backend
    - websocket
DocType: design-doc
Intent: long-term
Owners: []
RelatedFiles:
    - Path: repo://viture-web3d/bridge/viture_bridge.py
      Note: Native polling and protocol
    - Path: repo://viture-web3d/game-smoke.mjs
      Note: Browser checks
    - Path: repo://viture-web3d/game/art.ts
      Note: Models and geometry
    - Path: repo://viture-web3d/game/hud.tsx
      Note: Game state and binocular HUD
    - Path: repo://viture-web3d/game/main.tsx
      Note: Pose, round and collision logic
    - Path: repo://viture-web3d/web/xr.js
      Note: Shared display and bridge client
ExternalSources: []
Summary: Trace a pose, shot and dodge through the Ultra SDK, Python bridge, TypeScript game and stereo display.
LastUpdated: 2026-12-17T10:19:10.231574047-05:00
WhatFor: Onboard a developer to Starfall and the Luma Ultra host.
WhenToUse: Before running, debugging or extending either browser application.
---

# Building a head-tracked arcade game on Linux

Starfall is a five-wave arcade game that uses the position and orientation of a VITURE Luma Ultra as player input. Look at a ship and the weapon fires. When the ship fires back, its shot travels toward the place where your head was at launch. Move sideways before impact to dodge. A player seated at a desktop can perform the same actions with a mouse and the A and D keys.

This guide is for an intern who can read TypeScript and Python and has never programmed a tracked display. The goal is to make two changes predictable. If you change the radius of a target, you should know which shots will connect. If you change the separation of the cameras, you should know why that must leave the score unchanged.

The code references use revision ef10e82. Paths start at the repository's viture-web3d directory. The target is this Linux x86_64 X11 desktop, its i3 window manager, Chrome and one Luma Ultra on DP-2. The desktop test path uses the same game in one view. You can complete the first exercise before connecting any glasses.

## 1. Run a controlled first experiment

A frame is the image produced by one iteration of the browser's animation loop. The game computes one state for a frame and can then draw it from two viewpoints. Begin with one view. That removes the need to diagnose a hardware layout while learning how to score.

### Work from the correct directory

The git repository is /home/manuel/code/wesen/2026-12-17--luma-linux. The localhost links in this guide refer to Chrome on that computer. When reading on a tablet, enter those URLs on the Linux host. Its viture-web3d subdirectory contains package.json, the bridge, the browser assets and the launch scripts. The neighboring ttmp directory contains the engineering records. LUMA-001 covers the physical integration and projection experiment. LUMA-002 owns the game and this guide.

Use a Python environment with the bridge requirements installed. Install the locked web dependencies, compile the game, then start the simulated bridge in tmux if a bridge is not already serving port 8000. A running hardware bridge can serve the mouse exercise directly.

```sh
cd viture-web3d
python3 -m pip install -r bridge/requirements.txt
pnpm install --frozen-lockfile
pnpm run build
tmux new-session -d -s luma-web \
  'python3 -u bridge/viture_bridge.py --sim -v'
tmux capture-pane -pt luma-web
```

The package installation copies the pinned Three.js module and its core dependency under web/three. The build first asks the TypeScript compiler to check the source. esbuild then bundles game/main.tsx and its imports into web/starfall.js. The build marks three as external. A browser import map resolves that name to the same local Three.js used by the demo. Run the build again after changing TypeScript or the shared JavaScript imported by the game. Editing the generated bundle loses changes at the next build.

Open [the mouse exercise](http://127.0.0.1:8000/starfall.html?mouse). Keep the pointer near the center and press Space. The middle row includes a ship worth 200 points. At launch the center ray passes through that row. With the pointer centered you should see a gap in the formation and a score of 000200. The automated test observed this result. If your pointer moved during launch, the first target can differ.

- Press P. The score and approaching formation should stop changing. Press P again to continue.
- Let one shot approach without moving. A hull segment should disappear. On the next warning, hold A or D until the projectile arrives. A successful dodge earns 50 points.
- Press V to inspect two views. Both should display the same score. On a normal monitor press V again to restore one view.
- Allow the hull to reach zero and press Space again. The score resets, the best score remains and a new formation appears.

These observations separate game logic from head tracking. The mouse changes camera direction, the keys change the camera's horizontal position and the weapon uses the same camera in either case.

### Choose the page that answers your question

The [calibration demo](http://127.0.0.1:8000/) shows live telemetry, display controls and objects at known distances. Use it to investigate USB acquisition, coordinate conventions and viewing mode. [Starfall](http://127.0.0.1:8000/starfall.html) consumes the same pose stream and displays only the information needed during play. It does not require the demo page to remain open.

## 2. Identify the owner of each value

A position sample arrives independently of the browser's animation schedule. The application needs a rule for which sample to use and a single place where a hit changes the score. Separating acquisition, simulation and drawing makes those rules explicit.

```text
  Ultra tracking hardware
          |
          | USB control and sensor data
          v
  libglasses.so  +  libcarina_vio.so
          |
          | get_gl_pose_carina
          v
  Python source -> asyncio WebSocket server
                         |
                         | JSON pose
                         v
                 BridgeGlasses.last
                         |
                         v
                 pose(now, dt)
                         |
                   center camera
                         |
                         v
                  advance(dt) ------> HUD store
                         |                |
                    one scene          React
                     /     \           /   \
                   left   right    left   right
                     \     /           \   /
                   WebGL canvas      HTML overlay
                         \              /
                         Chrome window
                               |
                           X11 DP-2
```

The center camera represents the midpoint between the eyes. A mesh combines a 3D shape with the material used to draw it. The heads-up display (HUD) contains the score, hull and controls over the scene. The arrows after the center camera are important. A render call has no authority to destroy a ship. The simulation removes the ship once. Both eye renders then traverse a scene in which it is absent. The two React sections read one score from the store. Duplicating the game loop for stereo would change the rate of movement and the number of opportunities to score.

### Source map

Start with the top-level call in each file. The line numbers identify the revision used for this guide. Function names are better search keys after edits.

- **bridge/viture_bridge.py, lines 155–352.** The library finder, VIO preloader, bind_sdk, USB discovery and VitureGlasses own the native interface. The alternate SimulatedGlasses begins at line 88.
- **bridge/viture_bridge.py, lines 353–495.** The HTTP server loads files. run owns the source lifetime. serve_source owns the WebSocket clients, command routing, sample scheduling and shutdown signal.
- **web/xr.js, lines 8–66.** ultraStereo identifies the measured full-screen shapes. createView constructs the renderer, scene, center camera and stereo cameras. Its render closure reads the current view settings.
- **web/xr.js, line 68 onward.** BridgeGlasses owns the socket, last sample, local receipt time, source identification and command methods. Both pages import this class.
- **web/index.html.** The diagnostic scene, in-page simulator, controls and test surface are specific to calibration. In particular, the demo can request a physical mode change.
- **game/main.tsx, lines 1–107.** Startup, audio, spawning, round state changes and input handlers establish the conditions for play.
- **game/main.tsx, lines 108–239.** pose selects an input, fire resolves a hit, attack creates a projectile, advance runs the simulation and the animation callback calls render.
- **game/art.ts.** The fleet templates, shot, reticle, planet, grid and particles define appearance and geometry. The exported radius also participates in collision detection.
- **game/hud.tsx and web/starfall.css.** A Redux Toolkit slice stores the displayed game state. React renders one or two matching overlays. CSS keeps the layout relative to each eye's container.
- **show.sh, layout.sh and track.sh.** These are host operations. They select an output, start the correct page and initialize the vendor library search path.
- **bridge/test_bridge.py, smoke.mjs and game-smoke.mjs.** These test native call arguments, diagnostic rendering and gameplay respectively.

Three.js owns mutable scene objects such as camera matrices and meshes. React owns the text and layout. Keeping per-frame vectors out of Redux avoids scheduling a React update for each pose. The existing WebSocket client already handles the continuous stream. A second HTTP request layer would duplicate the producer and leave two competing definitions of the current pose.

## 3. Start a real tracking session

A pose describes position and orientation. Three degrees of freedom (3DoF) track orientation. Six degrees of freedom (6DoF) add position. The Ultra uses visual-inertial odometry (VIO) to estimate motion from camera and inertial observations.

The glasses carry video and tracking data through separate Linux interfaces. The kernel can report an attached display while denying write access to its USB control device. Check both before diagnosing the browser.

### Identify the device and process dependencies

Use lsusb to find the bus and device numbers of 35ca:1104. In the measured session the numbers were 003 and 017. The other VITURE product, 35ca:1102, was the microphone. The following ACL command is specific to the example device instance. Substitute the numbers from the current enumeration and the intended account. The temporary access entry must be granted by a user with administrative authority.

```sh
lsusb -d 35ca:1104
getfacl /dev/bus/usb/003/017
sudo setfacl -m u:manuel:rw /dev/bus/usb/003/017
xrandr --listmonitors
```

Extract the x86_64 directory from the authorized VITURE Linux SDK download into sdk. The tested archive is VITURE_XR_Glasses_SDK_for_Linux_x86_64.zip. Its include/viture_version.h reports 2.4.3. The architecture directory contains libglasses.so, libcarina_vio.so, libusb and OpenCV 4.2. Keep these files together. Loaders must resolve dependencies that are opened after the main library is loaded. The track.sh script sets LD_LIBRARY_PATH in the bridge process before starting Python. The SDK and the Chrome user profile are ignored by Git.

Use one bridge at a time for this device. To switch from the simulator, stop its luma-web process, wait for it to exit and start the real session. If the display page is already open it attempts to reconnect. Otherwise open the game with show.sh game. Close an existing app window before reusing its profile and session name.

```sh
tmux send-keys -t luma-web C-c
tmux new-session -d -s luma-web './track.sh'
tmux capture-pane -pt luma-web
tmux new-session -d -s luma-display './show.sh game'
```

For a rotation-only diagnostic use ./track.sh --dof3 in place of ./track.sh. A rotation-only session still supports head aiming. Use A and D for the lateral dodge. The native source deliberately returns zero translation in this mode. During our first test its raw buffer contained 87 distinct position triples in 120 samples despite rotation-only selection.

### Understand the native calls

The SDK creates a device provider, an opaque pointer representing one device session. Python owns the pointer until shutdown. The native code supplies measurements in caller-owned memory. The bridge reads those values and copies them into ordinary tuples before the next poll can overwrite the buffer.

```text
handle = create(product_id)
verify get_device_type(handle) is Carina
set_dof_type_carina(handle, use_position)
initialize(handle, null, null)
start(handle)

while serving
    poll on the dedicated worker

finish the worker's current call
stop(handle)
shutdown(handle)
destroy(handle)
```

All the names in this pseudocode have the native prefix xr_device_provider_. The declarations in bind_sdk specify the ctypes argument and return types. The pointer-sized handle, the seven-float buffer and the separate integer status output are three different objects. In particular, zero as a return code means the call succeeded. Zero in the status output means the returned pose is stable. Those conclusions come from different fields.

The prediction time is a C double in seconds. The bridge accepts milliseconds from the command line. A prediction of 16 ms must cross the interface as 0.016. Recenter reads a current pose with 0.0. Both calls run on the single polling worker. The status and pose are copied before the lock is released. A cancelled asyncio task can leave native code running, so the executor finishes work before the provider is destroyed.

## 4. Read the protocol and diagnose interrupted input

A connection to the loopback HTTP page starts a separate WebSocket connection to port 8765. The Python server checks the browser Origin header against permitted page origins. Connect from the page it serves. A command-line client for diagnostics must also specify an accepted origin. This protects the local browser workflow from unrelated page origins. It does not authenticate other processes belonging to the desktop user.

### Message reference

The following formatted examples show the three message shapes. The pose is an illustrative identity rotation, selected so that you can compute the expected camera transform by hand.

```json
{
  "type": "hello", "source": "viture", "dof": 6,
  "display_mode": "sbs90", "rate": 120,
  "predict_ms": 16
}
```

A hello describes the selected source and requested polling frequency. BridgeGlasses stores the source in remote and the number of degrees of freedom in dof. A simulator identifies itself as sim. Starfall uses the mouse for that source so simulated wandering cannot steer the weapon.

```json
{
  "type": "pose", "t": 42.125,
  "p": [0.05, 0, 0], "q": [1, 0, 0, 0], "s": 0
}
```

The three position values are metres. The quaternion consists of scalar w followed by vector x, y and z. The sender's monotonic timestamp t is in seconds. The receiver separately records lastAt with performance.now() in milliseconds. Use the browser clock for sample age. Direct subtraction across those clocks yields a meaningless delay.

```json
{
  "type": "ack", "cmd": "recenter",
  "ok": true, "display_mode": "sbs90"
}
```

The diagnostic page can send the following commands. Each command has a distinct scope.

- `{"cmd":"recenter"}` reads an unpredicted pose and makes it the SDK origin for position and yaw. This affects every consumer of the provider.
- `{"cmd":"reset_tracking"}` restarts tracking. Use it when the device remains unstable. Expect a period of acquisition and verify status afterward.
- `{"cmd":"display_mode","mode":"sbs90"}` requests a hardware timing. Successful mode acknowledgements are broadcast because all clients share that device. The reply can still contain the previous mode.

The game uses R to change its local coordinate system. It does not send the first command. If an intern is testing with two pages connected, pressing R in the game will leave the diagnostic page's reference unchanged. Pressing recenter in the diagnostic page changes the underlying stream for both clients.

### Separate validity from freshness

The bridge usually publishes about 120 messages per second. At that rate a gap of 500 ms spans around 60 expected samples. Starfall inherits the demo's half-second stale threshold as a tolerance for brief delays. It is a gameplay hold policy, not a measurement of acceptable tracking latency. An explicit unstable status or closed connection blocks play immediately on the next frame.

```text
if using hardware
    if disconnected, missing, unstable or stale
        show the tracking warning
        require a new local origin
        skip this frame's game update
    otherwise
        decode the latest pose
        capture the new origin if required
else
    derive a direction from the pointer

apply the keyboard offset
advance only if the phase is active
draw the scene
```

Rendering continues during the hold. The last accepted camera and world remain visible. The frame timestamp advances even when the game state does not. The first valid sample after recovery establishes the new neutral view. This prevents a large position discontinuity from becoming a dodge. If a user wants to keep playing during a hold, M selects manual input.

During bring-up, a real session emitted 120 poses per second for several seconds with status 1. A later sample had all 120 poses marked stable. A separate tracking reset produced 42 stable values in the first 120 messages and subsequently showed status 0 in the bridge. A rate counter by itself would have hidden this distinction.

## 5. Convert the pose into an aiming direction

The tracking device reports coordinates in a reference system established by its SDK. The game needs a second reference system in which the player starts at the origin, facing the formation. The wearer may already be looking away from the device's reference direction when pressing Space. Starfall records the first valid pose of the round as its local origin.

### Translation and rotation

Call the measured position p and the orientation q. Let p0 and q0 be the reference values. The game stores p0 in home and the inverse of q0 in facing. Subtracting p0 removes the original translation. Applying facing rotates the result into the player's initial axes. Applying the same inverse on the left of the current quaternion gives the orientation relative to the starting view.

```text
relative position    = inverse(q0) rotate (p - p0)
relative orientation = inverse(q0) multiply q
forward              = relative orientation
                       rotate (0, 0, -1)
```

Three.js Quaternion.set takes x, y, z, w. BridgeGlasses retains the wire order w, x, y, z. The conversion occurs once in pose. A wire identity of [1, 0, 0, 0] becomes (0, 0, 0, 1) in Three.js. If you pass the wire numbers in unchanged, the unit-length check will still succeed, but the camera will be rotated by half a turn about X.

Suppose the initial position is (0.20, 0, 0) and the initial orientation is identity. A later position of (0.25, 0, 0) becomes (0.05, 0, 0). With a rotated starting orientation, subtraction alone gives the displacement in the SDK's axes. The inverse rotation is what makes a physical movement to the player's right correspond to positive game X.

### One shot, worked numerically

In game coordinates, a ray is a starting position and a unit direction. Take the player at (0.05, 0, 0), facing down negative Z. Put a ship at (0.18, 0, −5). Its displacement from the head is (0.13, 0, −5). The dot product with the forward direction is 5. The closest point on the ray is therefore (0.05, 0, −5). The ship center misses this line by 0.13 metre.

The normal ship has a hit radius of 0.16 metre. The visual model's wing centers reach about 0.145 metre to either side. The bounding sphere approximates the visible silhouette and keeps aim consistent as the ship banks. In this example 0.13 is inside the sphere. If the player had stayed at the origin, the miss would have been 0.18 and the shot would have missed.

```text
top view, distances in metres

z =  0        eye at x=.05
                    |
                    | forward ray
                    |
z = -5              +--------o ship at x=.18
                    |  .13
                    |
```

The code uses Ray.distanceToPoint, which considers the forward half-line. When multiple targets qualify, advance keeps the smallest squared distance from the camera to a center. Squaring preserves the order for nonnegative distances and avoids computing a square root for ranking. This rule chooses the closest qualifying center, which can differ from the first surface intersection of shapes with different radii. It is sufficient for the separated formation. The final flagship doubles the visual scale and the test radius together.

```text
best = none
for ship in formation
    place ship for this simulation time
    if ship has reached the breach depth
        end the round
    if distance from aim ray < radius * scale
        retain the closest qualifying center

if best exists and the weapon has cooled down
    fire once at best
```

### From a lock to a score change

The yellow ring identifies a selected target. A lock fires automatically when the cooldown has elapsed. The cooldown is 0.15 seconds, permitting at most about 6.7 firing events per simulated second. At 90 display frames per second this covers roughly 13.5 frames. It limits the weapon independently of the refresh rate. The beam is visible for 0.075 seconds, half the interval, so consecutive shots can be distinguished.

The weapon resolves damage at the moment of firing. The beam drawn from the lower-right gun position is visual feedback. Collision uses the head direction rather than the gun mesh. If a surviving target has more health, only its health and the feedback change. On destruction the game removes the mesh from the scene and its entry from foes, adds a burst of sparks and increments the score multiplier up to five.

A first middle-row kill earns 200. A second consecutive kill in the top row earns 300 times two, taking the total to 800. A hit to the player resets the multiplier to zero. A successful dodge adds 50 without increasing it. These are game balance values, not properties of the tracking hardware.

## 6. Simulate the incoming shot and the round

Enemy fire needs an explicit time of commitment. If the endpoint followed the current camera at every update, leaning away would move the endpoint by the same amount. The player could never escape. The attack function therefore clones both the firing ship's position and the camera's position. These clones retain their values even as the two original objects move.

### One dodge, worked numerically

Suppose the camera's X coordinate is 0.05 metre at launch. The shot travels toward that stored endpoint for 1.6 simulated seconds. At the halfway point its visible position is the midpoint of start and target. At arrival the game compares the current camera X to 0.05. Moving to 0.17 gives a difference of 0.12 metre and earns a dodge. Moving to 0.11 gives 0.06 metre and costs one hull point.

```text
launch        halfway             arrival
t = 0         t = 0.8             t = 1.6
enemy o
       \
        \     shot o
                    \
                     \           X  original target
                                 |------| current head
                                  .12 m
```

The rule uses lateral movement only. A head turn changes aim but does not count as displacement. The 0.10 m threshold defines the width of the threatened region on either side of the stored target. Equality counts as a dodge. A and D approach offsets of −0.22 and +0.22 m respectively. From neutral, each leaves more than twice the required distance once held. Holding a key throughout the next attack makes that displaced position the new target, so the player must change position again.

The implementation advances a normalized progress value by dt divided by 1.6. It resolves the shot on the first frame with progress at least one. Crossing that boundary in a slow frame still produces a result. The shot is removed immediately. Iterating the array from the end prevents a removal from skipping an adjacent shot. This is a timed lateral test. It does not compute an intersection between a moving sphere and the wearer's body.

The dodge warning begins after 28 percent of the flight if the player remains in the threatened region. This leaves about 1.15 seconds before arrival. The warning disappears after moving out of danger. At wave five the launch spacing is 1.35 seconds, shorter than the flight time. Keeping an array of shots allows more than one target location to remain active.

### Formation and end conditions

Each wave begins with seven columns and three rows. Each column is 0.49 m from its neighbor, leaving separation between ordinary hit spheres of diameter 0.32 m. The row centers are separated by 0.38 m and start at slightly different depths. The shared horizontal sinusoid preserves the column spacing. Small vertical oscillations and banking change individual silhouettes. The formation continually approaches the player.

A lower-row ship starts at approximately −5.396 m. The breach depth is −1.7 m, so that ship has about 3.696 m to travel. The first wave advances at 0.106 m/s, giving about 34.9 simulated seconds to remove it. Wave five advances at 0.21 m/s, reducing that interval to 17.6 seconds. The player can extend a wave by destroying the closest row first. Clearing the last foe removes remaining incoming fire before the next wave.

The upper row takes two hits after wave one. Wave five adds an eight-hit flagship worth 2,000 base points. The firing rate gives a useful feasibility check. In wave five the regular ships require 28 hits and the flagship requires eight. Even with perfect aim, 36 hits at 0.15 s spacing require at least 5.25 seconds between the first and last hit. The available time also has to cover aiming and dodging. This calculation establishes a lower bound. A complete human playthrough is still needed to tune difficulty.

```text
ready -- Space or click --> active
                              |
          +-------------------+------------------+
          |                   |                  |
      P or blur         zero hull or       last ship of
          |             formation breach   wave 5 gone
          v                   v                  v
        paused              lost               clear
          |                   |                  |
          P                   +---- Space -------+
          |                            |
          +--> active              new round
```

The active phase can coexist with an input hold. P changes the explicit phase. An unstable sample leaves the phase unchanged and suppresses advance. Resuming from a manual pause therefore still needs usable input. Losing window focus pauses an active game to avoid an unattended loss. A new round removes the old arrays' scene objects, resets timers and hull, and starts wave one. The best score is saved in localStorage when a round ends. Different browser profiles or page origins have separate records.

### Time and visual effects

The callback computes elapsed time from consecutive animation timestamps and clamps it to 0 through 0.05 seconds. This caps a single update at one thirty-second of the 1.6-second flight and one third of the weapon cooldown. A stall therefore slows game time instead of advancing the whole missed interval at once. Consistently drawing below 20 frames per second will make real-time rounds longer. Measure the frame rate before adjusting gameplay speed.

Art templates reuse geometry and materials. Cloning a group gives each ship a distinct position and rotation while retaining common mesh resources. Removing one destroyed ship from the scene must not dispose of geometry still shared by the others. Temporary beams and sparks have individual remaining lifetimes. The audio code creates a short oscillator and gain envelope per event. The first click or Space creates or resumes the browser audio context.

## 7. Project one state into two views

The scene contains objects that stay in the world and objects attached to the center camera. Ships and the planet use world coordinates. The reticle is a child of the camera four metres ahead. Rotating the head moves the reticle with the view, while the enemies move across it. This gives the player a stable reference for the ray calculation.

### Geometry of the two cameras

The renderer assumes a 52-degree diagonal field of view and a four-metre zero-disparity distance. The optional ipd query value is the distance between the eyes in millimetres. Its default is 63. The renderer converts this to metres before setting StereoCamera.eyeSep. These are software parameters from the starter. They have not been calibrated to a particular wearer.

The desktop sends a single 3840×1200 image in side-by-side (SBS) mode. Each half is 1920×1200. The eye aspect ratio is therefore 1.6. The vertical field angle is twice the arctangent of tan(26 degrees) divided by the square root of 1 plus the squared aspect ratio. This gives approximately 28.99 degrees.

```text
one simulation snapshot
          |
  center camera at head
     /              \
 left camera       right camera
 -31.5 mm          +31.5 mm
     |                  |
 x=0 to 1919       x=1920 to 3839
     |                  |
   same time, two projections
```

The renderer sets the per-eye aspect before updating the stereo camera. It uses a viewport for each projection and a scissor rectangle to confine drawing and clearing to the chosen half. The HUD uses a separate HTML section for each eye. Both subscribe to one Redux state. A plain overlay spanning the entire desktop would place the score in one eye and the hull in the other.

With the default settings, a point two metres straight ahead projects to approximately x=978.28 in the left eye and x=941.72 in the right eye's local coordinates. At four metres the coordinates are both 960. The numerical experiment in the companion LUMA-001 ticket, scripts/01-project.mjs, calls updateMatrixWorld on each eye before projecting. Omitting this step outside WebGLRenderer caused our first test to return the same disparity at every depth.

### Display selection on this machine

The display controller can acknowledge a mode change before Linux activates a new timing. In the hardware test a successful sbs90 reply still contained 2d60. XRandR offered 3840×1200 at 90 Hz but continued driving a 1920×1200 rectangle. Applying the advertised timing changed the active output. The provider later reported sbs90.

Use the demo's hardware control to request the mode. After the new timing appears, run the following commands. The launcher calls layout.sh as well. It checks for the VITURE EDID on this computer's card1-DP-2 and selects the tested full-height timing.

```sh
./layout.sh
xrandr --listmonitors
xdotool search --onlyvisible --name '^Starfall$' \
  getwindowgeometry
```

The verified game window measured 3840×1200 at desktop position 2880,0. Chrome's own position option and a generic wmctrl move had previously left the app on eDP-1. The launcher's EDID check reads the monitor identification supplied by the connected display. The launcher waits for a visible title owned by its Chrome PID, then uses i3 to move that container to DP-2 and enable fullscreen.

The shared ultraStereo helper recognizes CSS viewport dimensions of 3840×1200 and 1920×1200. Starfall starts in mono for other sizes and V overrides the rendering choice. Browser zoom, desktop scaling and a different monitor layout can change CSS dimensions. The helper is specific to the tested full-screen configurations. It does not inspect the physical device. V changes the number of rendered views, while layout.sh changes X11 timing. Both need to agree with the glasses.

## 8. Test a change and interpret the evidence

A passing test is useful when you can state what would make it fail. For each change, start at the nearest boundary and then follow it to a visible result. Changes to native conversion and changes to the shape of a ship need different first tests.

### Regression checks

Run the following from viture-web3d. The first two commands have no display dependency. The game test uses a running server on port 8000 and an installed Chrome.

```sh
python3 -m unittest discover -s bridge
pnpm run build
node game-smoke.mjs
```

The Python test supplies a fake native library and records getter calls. It checks zero translation in rotation-only mode, the quaternion order, the two prediction arguments, the recenter call and absence of a forced display change. The test constructs a worker itself. It cannot prove the production scheduler uses that worker or validate the real binary's ABI.

The game test launches a separate headless Chrome. It waits for a score change, pauses, switches to stereo, resumes, loses the round and retries. It then intercepts the WebSocket in that test page. The fixture deliberately pairs a 2d60 hello with a 3840×1200 viewport. Two HUD sections must appear. An unstable pose blocks scoring. Stable identity samples allow a hit. Stopping those samples produces a tracking warning. M switches to mouse control.

The smoke test for the calibration page changes the simulated mode. If the physical bridge is already running on 8000, isolate the simulator on a second pair of ports. Wait for the server to announce its URL before launching the test.

```sh
tmux new-session -d -s luma-test \
  'python3 bridge/viture_bridge.py --sim \
   --http-port 8001 --ws-port 8766'
tmux capture-pane -pt luma-test
node smoke.mjs \
  'http://127.0.0.1:8001/?test&ws=ws://127.0.0.1:8766'
tmux send-keys -t luma-test C-c
```

This test requires a simulated hello before sending commands. It checks that entering fullscreen preserves mono, invokes the renderAt test hook and looks for nonempty pixels in both halves. It also checks recenter and display acknowledgements. The observed run counted 95,409 and 94,092 green samples in the two halves. A duplicated image could also pass that check. Use the projection experiment for disparity and a wearer for optical verification.

### Troubleshooting by observation

Start with the most local observation that distinguishes two possible causes. A black page and an unstable tracking warning require different investigations.

- **No page loads.** Check tmux capture-pane for the page URL, then request the page with curl. An HTTP failure precedes all game input logic.
- **HTML loads but the scene is absent.** Check for web/starfall.js, web/three/three.core.js and web/three/three.module.js. Rebuild and inspect Chrome's first module or WebGL error.
- **The browser works in mouse mode only.** Read the hello source, dof and the latest status. Check the device ACL after a replug. A simulated source intentionally selects mouse controls.
- **The tracker reports 120 poses/s but game time is frozen.** Inspect status. One means unstable. Check whether the app lost focus and paused. Use M to separate tracking from game logic. If instability persists, the demo's tracking reset restarts acquisition.
- **One huge image spans both eyes.** Compare the active XRandR mode with the CSS viewport. Confirm stereo in the game footer. If the device is in SBS but the game is in mono, use V after checking geometry.
- **A new window never moves.** Inspect the named tmux pane, the title and window owner. An already running Chrome profile can forward a request to an older process. Close the existing app and launch one display session at a time.

### A first implementation exercise

Add a fourth regular enemy silhouette without changing the scoring rule. Begin by drawing the shape as a new template in game/art.ts. Give it an identifiable outline and a center at the group's origin. Use the existing radius as a visual reference. If the whole model grows, scale the root uniformly so the current collision calculation scales with it.

Next, select that template for one existing spawn position in game/main.tsx. Keep the row's current value and health. Because the row still owns scoring, the first middle-row hit should continue to earn 200. A separate new scoring tier would require changing that contract and the exercise would no longer isolate a rendering change.

Rebuild, run game-smoke.mjs and compare a centered view in mono and stereo. Aim just inside the visible edge and then just outside it. If the ship's apparent bounds disagree with the lock, inspect the center and root scale before changing the global radius. Finally, verify that destroying one instance leaves other clones intact.

## 9. Acceptance and remaining work

The hardware experiment established native reads, successful recenter, a stable 120-sample 6DoF interval, a confirmed 90 Hz stereo output and an i3 full-screen game window. The gameplay test established the first hit, pause, death, restart, layout handling and loss of input. These results have different scopes. Neither test measures a player's comfort or the accuracy of measured displacement.

For a wearer test, face a stationary target and press R. Turn left and right, then return to the initial direction. The reticle should meet the original target again. Move sideways while keeping your head facing forward and observe the change in apparent direction. Check that each eye sees its own complete score and hull display. Verify that the two reticles coincide when viewing normally. Finally, compare one stationary impact with a lateral dodge. Record the mode, the reported status and the game outcome together.

### Later

- Run a complete five-wave wearer session to assess motion range, optical fusion and balance.
- Measure motion-to-display latency with an external time reference before tuning prediction.
- Generalize output discovery only when a second computer or connector requires it.
- Test hotplug recovery separately because device permissions, the provider handle and the desktop layout can all change on reconnection.

### Reference material

The [VITURE provider documentation](https://www.viture.com/developer/glasses-sdk/glasses) explains the native lifecycle. The local SDK headers viture_glasses_provider.h, viture_device_carina.h and viture_protocol_public.h specify the installed declarations and display constants. The [vendor download page](https://www.viture.com/developer) supplies the SDK under its own terms.

In the installed Three.js package, inspect src/cameras/StereoCamera.js for the per-eye projection and src/renderers/WebGLRenderer.js for camera matrix updates. The companion LUMA-001 design document titled *From USB head pose to stereo pixels on Linux* derives the projection and records the original hardware measurements. The implementation diary in this ticket identifies the tested revisions and delivery evidence.
