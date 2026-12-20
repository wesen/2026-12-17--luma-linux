---
Title: Luma Ultra Sensor Lab intern guide
Ticket: LUMA-004
Status: active
Topics:
    - websocket
    - stereoscopy
DocType: design-doc
Intent: long-term
Owners: []
RelatedFiles:
    - Path: repo://ttmp/2026/12/19/LUMA-004--luma-ultra-sensor-lab/scripts/01-check-recording.py
      Note: Full SBS recording probe
    - Path: repo://ttmp/2026/12/19/LUMA-004--luma-ultra-sensor-lab/scripts/02-frame-abi.cpp
      Note: Native camera frame layout
    - Path: repo://viture-web3d/bridge/test_bridge.py
      Note: Baseline for SDK mocks
    - Path: repo://viture-web3d/bridge/viture_bridge.py
      Note: Provider lifecycle and transport
    - Path: repo://viture-web3d/game/main.tsx
      Note: Pose transform and renderer
    - Path: repo://viture-web3d/package.json
      Note: Build entry points
    - Path: repo://viture-web3d/web/xr.js
      Note: Browser pose and display controls
ExternalSources: []
Summary: "Intern guide to building a local sensor console, hand tracking experiment and stereo recorder for the Luma Ultra."
LastUpdated: 2026-12-19T20:10:01.001011798-05:00
WhatFor: ""
WhenToUse: ""
---

# Luma Ultra Sensor Lab

## 1. The experiment we want to run

Stand in front of a desk wearing the Luma Ultra. Start Starfall on the glasses and leave the laptop open. Turn your head, move sideways and raise a hand. On the laptop, a small model of the glasses should follow the motion. The camera preview should show the hand. A skeleton should follow the fingers, and a timeline should show which images actually contributed to the skeleton. Record a short session and inspect the instant when the hand closed. Did the camera miss the movement, did inference finish late, or did the game draw an old result?

**Sensor Lab** is a proposed local instrument for answering questions like these. It has two audiences. A wearer needs an uncluttered scene that responds promptly to movement. An operator needs enough evidence to determine which measurements arrived, what they mean and where time was spent. The wearer and operator may be the same person. The laptop is the control surface. The glasses remain an independent display.

This is an implementation guide for a new contributor. It describes the checkout at `64a9cc1` and the proposed additions separately. The lab is a design. Only the existing applications, the baseline checks and the two small experiments in this ticket are available today. Start with a simulated pose, then add one physical sensor at a time. A camera that fails to open should leave you with a useful pose instrument.

### The first useful demonstration

Open the proposed `/lab.html` on the laptop. Select the simulated source at bridge startup. A moving head model, a time trace and a readable explanation of the active coordinate system should appear without USB hardware. Disconnect the source. The trace should stop with a visible gap. Reconnect. The console should start a fresh segment. Finally load a saved trace and inspect a sample without sending commands to the physical device.

The first hardware demonstration repeats that sequence with real head tracking. The next experiment enables the color camera while monitoring tracking quality. Only after those two sources work concurrently should an intern spend time optimizing a hand model.

### What a recording contains

Three products share the word video. Define them before designing the record button.

- **Display recording** preserves the pixels sent to a desktop output. A full side-by-side recording contains both virtual eye images, including browser overlays.
- **Camera recording** preserves images of the room from the outward camera. Its viewpoint differs from either eye. It does not contain virtual objects drawn by Chrome.
- **Mixed reality** requires a new rendering from a calibrated camera viewpoint, composited with a corresponding room image. A desktop screenshot alone cannot reproduce what reaches the wearer through transparent optics.

A fourth product, a timestamped **sensor session**, is a set of numerical observations that can be replayed through the console. Video can show that a pointer jumped. The associated session can reveal a reset of the coordinate origin or a long delay between image arrival and landmark output. Keep the products separately selectable.

## 2. Learn the existing system by following one pose

All paths in the text are relative to `viture-web3d/` unless explicitly marked as ticket paths. The project runs on Linux x86-64 with a local Python process, an X11 desktop and a browser. The installed SDK is VITURE 2.4.3. Its public headers and shared libraries live under the ignored `sdk/` directory. A new checkout needs the vendor distribution described in `README.md`. The simulator needs no vendor binaries.

~~~text
                  Existing system

  Glasses -- USB --> libglasses.so
                         |
                   Python provider
                         |
       simulator ------> | poll on one worker
                         v
                 WebSocket on 8765
                    /          \
             browser demo     Starfall
                    \          /
                    WebGL + DOM
                         |
               X11 output over DP
                         |
                  glasses display
~~~

*Figure 1. The image and sensor paths have different owners. A display can keep showing a static frame after USB tracking has stopped.*

### Step through the provider

Read `bridge/viture_bridge.py` from `run` to `serve_source`. The former chooses `SimulatedGlasses` or `VitureGlasses`, then creates a single-worker executor. The latter serves the web directory, accepts WebSocket clients and polls the source. `run` drains that worker before closing the provider. Preserve this ordering. Closing the native handle while a function still uses it can invalidate memory inside the SDK.

For real hardware, `bind_sdk` tells Python how to call functions in a compiled C library. These signatures are the application binary interface, or ABI. A pointer-sized handle must reach C as a pointer. The default integer return type of an undeclared foreign function can truncate a pointer on this host.

`VitureGlasses.__init__` loads the library, checks for the Carina device family, chooses the tracking mode, initializes the handle and starts the provider. Carina is the SDK name for this Ultra. The function `xr_device_provider_set_dof_type_carina` must run after create and before initialize. Keep the current single provider when adding sensors. A second process opening the same USB tracking interface would make failures and reset behavior difficult to interpret.

Three degrees of freedom describe orientation. Six include translation. The SDK combines camera and inertial observations to estimate motion in six-degree mode, a process called visual-inertial odometry. The current bridge deliberately sends zero position in three-degree mode. A zero position in this mode means that translation is unavailable. A stationary six-degree pose at the origin can have the same numbers.

### Read a pose packet

The following is a constructed example matching the existing JSON transport. A quaternion represents rotation using one scalar and three vector components.

~~~json
{
  "type": "pose",
  "t": 1234.5678,
  "p": [0.12, 0, -0.30],
  "q": [1, 0, 0, 0],
  "s": 0
}
~~~

The device origin is twelve centimetres to the right and thirty centimetres forward of the current tracking origin. The orientation is identity. In this OpenGL convention positive X points right, positive Y points up and forward is negative Z. The source places the scalar first. Three.js takes it last. Read `game/main.tsx`, function `pose`, for the exact conversion.

~~~text
p = packet.p
w, x, y, z = packet.q
head.position.set(p[0], p[1], p[2])
head.quaternion.set(x, y, z, w).normalize()
~~~

The game subtracts a saved home position and rotates into its starting view. The proposed lab should initially show the original pose. In the lab, the model moves under a stationary inspection camera. In Starfall the wearer moves the camera through the game. Applying the game’s home transform before plotting would hide a change that the instrument should reveal.

`s = 0` means stable and `s = 1` means unstable. A failed poll returns `None` and increments a counter. The current handler emits no pose for that poll. A stream can be fast and unstable at the same time. Keep a rate counter, a status display and a last-arrival age independently visible.

### Four clocks that must stay distinct

The bridge typically requests 120 polls per second. It asks the SDK for a predicted pose using a default horizon of 16 milliseconds. The value `t` is the host monotonic reading taken when building the outgoing message, rounded to four decimal places. It does not identify the exposure of a camera frame. The separate Carina pose callback is documented at the camera cadence of 25 Hz. Replacing polling with this callback would change both the sample rate and the meaning of each sample.

The browser measures arrival using `performance.now()`. Its zero differs from Python's monotonic zero. A monitor refreshing at 90 Hz scans out independently. A one-second interval might contain 120 successful pose polls, 90 display refreshes, 30 color images and fewer hand results. There is no correspondence by array index.

Read `web/xr.js`, class `BridgeGlasses`. It connects to the loopback socket, decodes `hello`, `pose` and `ack` messages, keeps the latest pose and retries after disconnect. A game can use the latest pose on each draw. A plot that reads only this latest value at draw time loses intermediate observations. The lab therefore needs an observation hook at message arrival.

### Baseline checks before editing

From the application directory run the following in a normal host shell. Use the existing bridge if it already owns the two ports. Do not start a separate bridge for the lab.

~~~sh
python3 -m unittest discover -s bridge -v
pnpm build
tmux new-session -d -s luma-sim \
  'python3 -u bridge/viture_bridge.py --sim -v'
tmux capture-pane -pt luma-sim
pnpm test
tmux send-keys -t luma-sim C-c
~~~

The first test mocks the SDK and checks three-degree translation, thread identity and the predicted and unpredicted reads used for polling and recentering. It passed on the host during this investigation. The other commands describe the existing build and simulator workflow. Run the browser smoke test against the simulator because it exercises display-mode changes. For hardware use `./track.sh` in a separate tmux session after stopping the simulator. Follow the existing USB access procedure in `README.md`. The display output and camera may have separate device permissions.

## 3. Design the laptop console

A useful console answers three questions at a glance. Which source is active? Is the current observation trustworthy? What will be saved if Record is pressed? Keep these answers in a persistent header. Place the most important view in the center and the selected sample’s numerical detail beside it.

~~~text
 LUMA   SENSOR LAB     LIVE   6DOF   CAM OFF
 Source  Real       Stable        [Record...]

 [Motion]  Vision    Hands    Depth    Review
 +---------------------------+---------------+
 |                           | SELECTED POSE |
 |       Y                   | X   +0.12 m   |
 |       |   headset         | Y    0.00 m   |
 |       +--- X              | Z   -0.30 m   |
 |      /     . . trail      | Status stable |
 |     Z                     | Age   7 ms    |
 +---------------------------+---------------+
 | acceleration    x ---  y ...  z -.-       |
 | rotation rate          unavailable        |
 +-------------------------------------------+
 | t - 5 s     | recenter    | gap    | live |
 [Pause view]  [Recenter]     [Fit selection]
~~~

*Figure 2. Proposed desktop arrangement with illustrative values. The header remains visible while the selected instrument changes. A paused view can coexist with a running recorder.*

Use a dark graphite background, pale text, cyan for live measurements, amber for uncertain data and a labeled red recording indicator. Pair colors with line styles, icons and text. Reserve the brightest area for the camera image or head model. Align numerical columns with tabular figures. Keep axes and units visible when a graph is expanded. A compact laptop viewport should stack the inspector below the main view before reducing the camera image to an unusable size.

### The instrument pages

- **Motion** shows a grid in metres, a headset model with a forward arrow, an optional trail and three synchronized plots for position, acceleration and angular rate. Use symmetric scales for signed values. Draw a gap whenever sequence continuity is lost. Keep the last stable model faintly visible during loss and label it with its age.
- **Vision** starts with a closed-camera state. Show individual controls for the color feed and tracking pair. Each preview shows the delivered dimensions, format, sequence and arrival rate. Until the stereo format is established, its inspector shows callback metadata only. Expose Carina exposure controls here once their effect has been tested.
- **Hands** combines the unmirrored color image with landmark dots and finger connections. A selector toggles raw image, overlay and skeleton alone. List the camera sequence for the result, the inference duration and the number of input frames skipped. Distinguish no detected hand from no recent result.
- **Depth** begins with a checklist for verified pixel layout, synchronized pair and calibration identity. Once those conditions are met, provide rectified left and right images with horizontal guides, disparity and distance. Show invalid regions with hatching and a legend. A selected pixel exposes the numbers used in the depth equation.
- **Review** opens a session, lists recorded tracks and supplies play, step, seek and export controls. A cursor selects the corresponding pose, image and detection. A stripe on the timeline marks missing data. A session without images can still drive the pose inspector.

### Interactions worth specifying in advance

A click on Pause view stops the inspector cursor. Capture continues, and Live returns to the newest observation. The Record dialog shows the exact selected desktop rectangle and a separate opt-in for room images. It lists expected outputs before recording begins. Record and Stop must remain available from every page. Closing a preview must not mislead the operator into thinking an active camera recording has stopped.

Keep keyboard shortcuts scoped to the focused laptop application. Space pauses the inspection cursor, left and right step observations while paused, and Escape closes the active dialog. Text inputs and buttons keep their normal keyboard behavior. Display a focus indicator. Do not reuse the glasses client’s global calibration key handler on this page. In particular, the operator should be able to type without altering a saved per-eye offset.

The physical display mode is shared by all clients. Treat it as observed state on the laptop. The laptop viewport dimensions describe the laptop alone. Check the actual glasses output when preparing a recording. The existing project has observed the SDK returning a 2D mode while X11 reported a full stereo desktop.

## 4. Software boundaries and file plan

~~~text
              One Python bridge process
 +--------------------------------------------+
 | tracking handle       color camera handle  |
 |   poll | callbacks       MJPEG callback    |
 |        v      v                 v          |
 |     poses   IMU/pair       owned bytes     |
 |        |      |                 |          |
 |        +------+-------+---------+          |
 |                       |                    |
 |             session writer -> local files  |
 |                       |                    |
 |       pose WS     optional lab WS          |
 +----------|-------------|-------------------+
            |             |
       +----+------+      |
       |           |      |
    Starfall     Lab browser ---- hand worker
       |           |                  |
    DP output    plots <--------- landmarks
       |
    FFmpeg --------------------> display video
~~~

*Figure 3. Each vertical connection crosses an ownership boundary. The camera callbacks return before inference, network transmission or video encoding begins.*

### Keep the existing source of motion

A second daemon with its own polling loop would be easy to sketch and difficult to reconcile with the existing hardware owner. Extend the existing bridge. Share the current pose broadcast between Starfall and the lab. Add an opt-in lab service for large camera messages, asynchronous diagnostics and recording control. Isolating images keeps a large frame from delaying the next pose on the same ordered socket.

A single multiplexed socket would use fewer connections. Its ordering means a queued image has to be delivered before subsequent pose bytes. With the existing `broadcast` path a slow consumer also risks accumulating unbounded work. Use a separate lab connection with explicit frame credit and measure pose intervals with and without camera load. CPU, memory and USB remain shared even with separate sockets.

### Proposed files and their responsibilities

**Python**

- `bridge/viture_bridge.py` stays the provider owner. Add opt-in lab startup, pass successful poses and command events to the recorder and coordinate shutdown. Keep the current source selection.
- `bridge/lab_sensors.py` holds native camera structures, callback references, owned frame slots and per-stream counters. Reuse `bind_sdk` conventions. Resolve optional symbols only when that sensor is requested so the existing pose path still works with its present requirements.
- `bridge/lab_service.py` serves control messages, metadata and bounded previews. Dispatch hardware changes through the provider owner. Never start another tracking provider in the request handler.
- `bridge/lab_session.py` owns session paths, structured logs, FFmpeg lifetime, track indexes and finalization. Use an operator-selected output root outside `web/`. Never serve that directory through the static HTTP handler.

**Browser**

- Add `web/lab.html` and `web/lab.css`. Copy the import-map arrangement in `web/starfall.html` so that the bundle and existing Three.js imports resolve to the same module.
- Add `lab/main.tsx` for the React root and layout, `lab/store.ts` for serializable UI state, `lab/motion.ts` for the inspection scene, `lab/streams.ts` for indexed sample buffers and `lab/hands.worker.ts` for inference.
- Extend `web/xr.js` at `BridgeGlasses.onmessage`, the handler assigned inside `connect`. Offer an optional observation callback after parsing, preserving the current latest-pose behavior. Both the lab plots and a future latency trace in Starfall can use the same parsed observation. Avoid another implementation of hello, recenter and reconnect.
- In `package.json` add lab and worker esbuild entries to the existing build. Keep Three.js external as in the game. Include `lab` in `tsconfig.json` alongside `game`. Use the existing pnpm lockfile, React, TypeScript and Redux Toolkit. Add `@mediapipe/tasks-vision` and version-matched local model and WebAssembly assets for the Hands phase. Record the exact model identifier in each session.

The store should contain the active page, selected record, capability status, camera consent and recording state. Use RTK Query for session-list and manifest reads from the local service. Keep continuous streams in WebSocket handlers. A video frame, a WebGL texture and a native socket are poor Redux values. Their lifetimes are tied to decoder, renderer and connection resources. Keep those objects in the owning component or worker and dispose of them on teardown.

Reuse the project's Three.js import, coordinate conversion and browser protocol. For the laptop motion inspector use an ordinary perspective camera with independent orbit controls. `createView` in `web/xr.js` constructs a full-window stereo renderer and installs global optics controls. Mounting it inside a console panel would give it ownership of the wrong viewport. The existing full-window renderer remains appropriate for the glasses.

## 5. Native interfaces and hardware experiments

### Begin with evidence about the installed SDK

The local headers describe the contracts below. The Linux library exports the color camera create, start, stop and destroy functions and the Carina callback registration symbol. Exported symbols establish that the functions can be resolved. They say nothing about whether the current USB configuration can sustain both cameras with stable tracking. No camera was opened for this design.

Use these starting references in `sdk/include/`.

- `viture_glasses_provider.h` defines provider lifetime, device type queries, state callbacks and logging.
- `viture_device_carina.h` defines the Ultra-specific poll, reset, callback and exposure APIs.
- `viture_camera_provider.h` defines the independent color camera, frame structure and start/stop contract.
- `viture_protocol_public.h` lists display modes, brightness, audio level and electrochromic film operations. A native display-distance control in this shared header is insufficient evidence of support on the Ultra.
- `viture_result.h` supplies result constants. Use symbolic names from the installed headers beside numerical results in the lab log.

The source archive `sdk/demo-source/glasses-demo-src.zip` contains `glasses-demo/main.cpp`. It demonstrates provider initialization. Searching that file did not establish a working stereo image layout. Treat the header and the hardware experiment as separate forms of evidence.

### Tracking callbacks

`xr_device_provider_register_callbacks_carina` accepts the provider followed by pose, vertical synchronization, IMU and stereo-camera callbacks. An IMU, or inertial measurement unit, reports acceleration and angular velocity. The callback supplies six floats in the order `ax ay az gx gy gz` and a timestamp. Copy all six while inside the callback. The header does not establish the units, sign conventions relative to the headset model or filtering for every value. Use native-unit labels until verified.

When stationary on a table, record the device orientation and the six channels. Rotate the unit around a single known axis while keeping the others as still as possible. Compare the changing gyro component and the observed orientation change. Repeat in the reverse direction. This tests ordering and sign. An inferred unit from one motion is provisional. Document the reference value and repeatability before displaying SI units.

A VSync notification marks a display timing event. It can help estimate the display period. It does not contain a browser frame ID. Correlating a notification with a particular drawn scene requires more instrumentation than matching nearby array indexes.

The exact registration point and whether unused callback pointers may be null should be verified on this SDK. Begin with valid, strongly referenced callbacks for all four slots, registering on a created Carina handle before streaming in an isolated test. Capture the registration return value, the first arrival of each channel and the effect on polling. Compare with the unmodified provider lifecycle. Only adopt an ordering that works through repeated startup and teardown. Keep prediction and polling independent of the callback pose.

### Color camera

On Linux the standalone provider uses this sequence of calls. All names below have the prefix `xr_camera_provider_`.

1. Pass the **glasses** product ID to `get_camera_vid` and `get_camera_pid`. The header lists camera VID 0x0C45 and PID 0x636B for the Ultra. The tracking interface seen by this project is 35ca:1104. Permission for one interface may leave the other unavailable.
2. Check `is_valid_camera(vid, pid)` and call `create(vid, pid)`. The Linux signature has two integers. The Android file-descriptor overload does not apply.
3. Retain the callback and context as long-lived fields. Call `start(handle, callback, user_data)`. Expect a dedicated callback thread. The declared stream is 1920 by 1080 at 30 frames per second in Motion JPEG. Each delivered payload is compressed.
4. In the callback read the descriptor and copy exactly `size` bytes while the pointer is valid. Preserve the sequence and original timestamp. Transfer ownership of the copy to downstream processing.
5. Stop the provider, wait until callbacks have returned and destroy the camera handle. The header explicitly states that after successful stop the camera will deliver no further frames. Release Python callback references only once native code can no longer call them.

The local ABI probe compiled against the installed headers. It measured a 40-byte structure aligned to eight bytes. Use these offsets to test a future `ctypes.Structure` on this target.

~~~text
Field       C representation      Byte offset
data        uint8_t pointer            0
size        uint32_t                   8
width       uint32_t                  12
height      uint32_t                  16
format      XRCameraFormat            20
timestamp   uint64_t                  24
sequence    uint32_t                  32
~~~

The camera frame callback receives a pointer to that structure plus a user pointer. Its timestamp is in nanoseconds. The camera buffer is guaranteed only for the callback duration. A Python object that wraps a pointer is still borrowing native memory. A deep byte copy is necessary before the callback returns. In a mock test, overwrite the producer’s buffer immediately after callback return and verify that the consumer still sees the original pattern.

~~~text
on_color(frame_ptr, context):
    arrival = monotonic_ns()
    check negotiated format and dimensions
    check pointer and size against allocation budget
    owned = copy_bytes(frame_ptr.data, frame_ptr.size)
    sample = (sequence, timestamp, arrival, owned)
    publish_latest(sample)
    if camera_recording:
        offer_to_writer_without_waiting(sample)
    signal_consumer_once()
    return
~~~

Declare callback types with `ctypes.CFUNCTYPE` and hold strong references. The [Python callback documentation](https://docs.python.org/3/library/ctypes.html#callback-functions) describes the lifetime issue and behavior on foreign threads. Keep Python exceptions inside the callback boundary. Store enough context for the operator to diagnose a rejected frame. Do not decode JPEG, send WebSocket data, infer landmarks, write files or wait for the polling executor inside the callback.

A single latest-frame slot allows a newly arrived preview to replace an older unread one. Count replacements. Schedule at most one outstanding notification per slot using the event loop's thread-safe scheduling mechanism. Otherwise the event loop can accumulate a queue of notifications even when only one image is retained. Protect both the slot and notification flag during consumer handoff. Never hold the lock while performing a send.

The recorder has a different requirement. It must preserve ordered data or record an explicit discontinuity. Measure the largest compressed frames and the write stalls on the target drive. Size a byte-limited queue from peak input bytes per second times the stall duration that the measurement plan requires it to absorb, plus space for the in-flight frame. Enforce a configured process memory budget before copying arbitrarily sized data. If the recorder cannot keep up, mark that track incomplete, record its missing sequence range and tell the operator. The game should continue receiving poses.

### Stereo cameras and exposure

The Carina stereo callback has the following shape.

~~~text
image_left0, image_right0,
image_left1, image_right1,
timestamp, width, height
~~~

Four pointers and one dimension pair do not specify row stride, bytes per pixel, lifetime beyond the callback, the relation of pair zero to pair one or which timestamp belongs to each exposure. The first safe probe counts arrivals and logs sizes, pointer presence and timing without reading image memory. Establish these missing contracts from vendor documentation or a supported example before copying a buffer. A guessed `width * height` length can read past the allocation. Unknown pixel encoding also makes a plausible-looking depth map meaningless.

After confirming the layout, verify eye order with an asymmetric scene. Place a foreground object in front of a textured background and check which side is hidden in each view. Inspect a moving target to test whether the pair is simultaneous enough for the intended measurement. Save fixture descriptions and calibration IDs with the result.

`xr_device_provider_set_auto_exposure_carina` and `xr_device_provider_set_manual_exposure_carina` belong to the tracking provider. The documented manual ranges are 0.01 through 8 milliseconds and gain 0 through 15. Do not label them as controls for the independent color camera. Begin in automatic mode and inspect how a deliberate change affects tracking stability. Restore the operator’s original configuration after the experiment where it is known.

### Concurrent operation test

Use a stable scene, the same instructed head movements and equal observation windows. Run in this order and return to the first condition at the end.

~~~text
A  Existing six-degree pose polling alone
B  A plus IMU and VSync callbacks
C  B plus color capture, no decoding
D  C plus preview decode and hand inference
E  D plus validated stereo capture
F  E plus desktop recording
A  Original configuration after teardown
~~~

In each run record the SDK return codes, intervals between successful polls, longest gap, proportion of unstable statuses, camera sequence gaps, preview replacements, processor load and writer backlog. Compare the distribution of intervals with the baseline. At 120 polls per second the nominal period is 8.33 ms. At 90 Hz a display interval is 11.11 ms. Counting gaps longer than a display interval quantifies how often there could be a refresh with no fresh pose. It cannot establish the actual number of missed presentations without known timing alignment.

If C alone disrupts A, investigate USB contention and provider support before changing MediaPipe. If D introduces the regression, compare the same input with inference disabled and examine the decoder and worker. If only F fails, measure encoder throughput and disk pressure. Record unsupported combinations in the capability display. The supported subset determines which controls can be enabled together.

## 6. Protocol, timing and resource ownership

### Existing protocol

The bridge serves files on `http://127.0.0.1:8000` and the pose service on `ws://127.0.0.1:8765` by default. The current `hello` advertises source, degrees of freedom, display mode, rate and prediction horizon. The pose message was decoded in section 2. Existing requests carry `cmd` equal to `recenter`, `reset_tracking` or `display_mode`. The latter includes `mode`. An acknowledgement carries command, success and display mode. A successful display-mode change is broadcast to all clients.

The current handler routes recenter through the worker, while reset and display commands are called directly. When adding lab controls, serialize changes that affect a shared tracking handle with polling, and measure how long each change suspends sampling. A camera callback must never acquire a lock that the stopping thread holds while waiting for callbacks to finish.

### Proposed service contract

Add an explicit `--lab` bridge option. Start a second loopback WebSocket listener using the existing Python websockets package. Make the port configurable and publish its endpoint in the lab bootstrap response. Serve the read-only session catalog under the existing HTTP handler for the local lab UI. Keep standard game startup free of camera activity. The contract below is a proposed first version for a single local operator, one provider and completed sessions generated by this application.

- `GET /lab/config` returns the protocol version, lab WebSocket URL, connection identity and advertised capabilities. Separate declared, probed and currently streaming states.
- `GET /lab/sessions` returns IDs, start times, duration and available tracks. `GET /lab/sessions/{id}/manifest` gives the versioned metadata. `GET /lab/sessions/{id}/tracks/{name}` reads a manifest-listed track using byte ranges for large assets. Resolve IDs through a server catalog. Never concatenate client paths into the filesystem.
- `subscribe` specifies the preview streams a client wants. Starting hardware requires an explicit enable operation. `sensor.set` identifies a sensor and its desired enabled state. A request carries an ID, and the reply echoes it with the actual resulting state.
- `record.start` names selected tracks and an operator-confirmed output selected from server-discovered displays. `record.stop` targets the active session ID. Publish state changes to connected inspectors. Do not accept shell strings, arbitrary file paths or desktop offsets from the browser.
- `preview.ready` grants credit for the next frame of a named stream. After consuming or discarding that frame the receiver grants another credit. A stalled viewer holds at most one transmitted preview in this protocol. The server retains only the most recent candidate for its next credit.
- `hands.result` returns optional derived landmarks with their source frame identity and model version for a session that has enabled this track. A result cannot be matched by arrival order.

Use JSON for control and low-bandwidth telemetry. For an image send a single binary message containing a four-byte unsigned big-endian header length, a UTF-8 JSON header of that length and the payload. The length separates variable metadata from arbitrary image bytes without scanning compressed content. Validate the envelope before allocating or decoding it. For the color stream the payload is the exact compressed JPEG. Stereo payloads remain disabled until a format contract is available.

~~~json
{
  "v": 1,
  "stream": "rgb",
  "epoch": 3,
  "seq": 418,
  "format": "mjpeg",
  "w": 1920,
  "h": 1080,
  "deviceNs": "8417000000123",
  "arrivalNs": "6211012345000"
}
~~~

These example clock readings are unrelated. Use decimal strings for full nanosecond counters in JSON because JavaScript numbers cannot represent every 64-bit integer. Convert to integer differences before converting to plotting seconds. Start a new stream epoch after a reconnect or counter restart. The identity of a measurement is the session, stream, epoch and sequence together.

Build on the existing origin restrictions. Restrict sensitive camera and recording endpoints to the local operator application even if a developer enables an extra pose origin. Validate the request host and browser origin, use a per-run local capability for privileged commands and prevent other pages from silently turning on capture. Bind only to loopback. Keep camera data off external services and do not log raw frames or access tokens. The room preview and saving room images require distinct explicit choices.

### A worked timing example

~~~text
Host monotonic time, elapsed milliseconds

  0        8       16       24       32       40
  P0-------P1-------P2-------P3-------P4-------P5
       C418 arrives                         C419
       |----- decode -----|---- infer -----|
                                         H418
~~~

*Figure 4. A late hand result must still reference C418. The time axis is illustrative. Device exposure could have preceded the host callback substantially.*

Stamp host arrival at the start of every callback. Preserve the original SDK timestamp and its documented unit alongside it. For poses store poll start, completion, configured prediction and the existing broadcast timestamp. A predicted pose may represent a future motion estimate. Comparing it directly to a past camera exposure compounds two sources of error.

For a first replay place all observations on the host arrival timeline, explicitly labeled as arrival time. If calibrated capture times are needed, estimate a relation of the form `host = scale * device + offset` over paired measurements within each uninterrupted epoch. Plot residuals over time and repeat after reconnect. Variable transfer time produces scatter and a constant transfer delay biases the offset. A fit alone cannot identify that fixed delay. Validate with an independent event visible to both instruments before claiming capture synchronization.

Record decoding and inference duration using a single clock inside the browser worker. Compute end-to-end return time on the host by subtracting a saved callback arrival from the receipt of the corresponding result. This includes transfer and scheduling in both directions. Subtracting a browser timestamp directly from a Python timestamp has no useful interpretation.

### Connection and shutdown behavior

Disconnecting a lab tab should stop its preview credits. Shut down an unneeded camera when no consumer remains. If a recording is active, keep its visible state in the bridge and show it again on reconnect. Provide a local terminal stop path. In replay mode disable device commands and disconnect live subscriptions before selecting a session.

On bridge shutdown, refuse new capture requests, stop the display recorder cleanly, stop acquisition, finish in-flight callbacks and polling, drain the writer, finalize indexes and release handles. Keep native callbacks strongly referenced through provider teardown. The separate color provider has its own stop/destroy sequence. The existing tracking path uses stop, shutdown and destroy. Rehearse shutdown with a callback deliberately in flight using a mock before connecting the device.

## 7. From a color image to a hand interaction

The first hand experiment should answer a modest question. Can the user point at a region of the camera preview and close a pinch reliably while the glasses continue to track head motion? The color camera supplies a two-dimensional image. The proposed detector supplies labeled keypoints. Neither alone establishes where a fingertip sits in the room.

Use the [MediaPipe Hand Landmarker for Web](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js). It reports 21 landmarks per detected hand, a handedness estimate and hand-relative three-dimensional information. The installed Linux SDK headers contain no comparable hand-skeleton callback. This is an application feature dependent on camera access.

### Frame processing

Load the model once in the dedicated worker using `FilesetResolver.forVisionTasks` and `HandLandmarker.createFromOptions` in VIDEO mode. Use `detectForVideo` with a monotonically increasing timestamp in milliseconds for that inference stream. Check the exact accepted image type against the pinned package. The web detection call is synchronous, so running it inside React's render path can freeze controls. Test the worker with local assets and a fixture before connecting the native camera.

~~~text
on preview delivered:
    retain frame ID and compressed bytes
    decode into an owned browser image
    draw the image in camera coordinates
    if inference worker can accept a frame:
        transfer its own image with ID and time
    else:
        count a skipped inference input
    return preview credit

in the worker:
    start = local_clock()
    hands = detectForVideo(image, video_time_ms)
    release image
    return ID, hands, local_clock() - start

on result:
    attach to the matching frame in review data
    display only over a matching preview image
    clear stale selections on loss of detection
~~~

An image transferred to a worker cannot also be treated as a retained drawing resource on the main thread. Draw before transferring or supply an independent image. For the live Hands page, display the latest completed image and skeleton together, with the measured age. The Vision page can show newer frames independently. Disable results from previous epochs after a restart.

### A reproducible pinch measurement

The model numbers the wrist 0, thumb tip 4, index tip 8 and middle-finger base 9. Convert normalized coordinates to source pixels before measuring distances. With a rectangular image a normalized vertical unit and horizontal unit represent different lengths. Use the same unmapped image for all landmarks.

~~~text
point(i) = (x[i] * image_width, y[i] * image_height)
gap      = distance(point(4), point(8))
palm     = distance(point(0), point(9))
ratio    = gap / palm
~~~

For example, a gap of 18 pixels and palm length of 120 pixels gives 0.15. Moving closer might make the two lengths 36 and 240 pixels. The ratio remains 0.15. Rotation out of the image plane can still shorten one length more than the other. This example illustrates scale normalization. It does not establish a universal pinch threshold.

Collect labeled open and pinched samples at the intended working distances and orientations. Plot the ratio distributions. Choose closing and opening boundaries from separated regions and evaluate false triggers on held-out gestures. Requiring a smaller ratio to enter the closed state than to leave it reduces toggling near a boundary. When the distributions overlap substantially, display the continuous measurement and defer automatic selection. Cancel an active selection when the tracked hand disappears.

If the preview is mirrored, mirror the displayed landmark positions exactly once using the same image transformation. Letterboxing also matters. For an image scaled by `s` into a panel with offsets `ox, oy`, draw a landmark at `(ox + s*x, oy + s*y)` in panel coordinates. Verify a corner and the center after every resize. A correctly detected fingertip can look systematically displaced when the overlay ignores padding.

### Why room interaction needs calibration

A point in a camera image defines a ray after the camera lens distortion and intrinsics are known. Intrinsics describe the pixel scale, image center and lens behavior. An extrinsic transform describes where the camera sits and which way it points relative to the tracked head. A ray has infinitely many possible points along it. Even a well-shaped local hand model has no automatically established origin in the head-tracking world.

~~~text
color pixel -> undistorted camera ray
                       |
             measured depth or surface
                       v
              point in camera axes
                       |
              fixed head-from-camera
                       v
               point in head axes
                       |
             world-from-head at capture
                       v
                 world point
~~~

*Figure 5. Each transform has a direction. Use known motion and known targets to check both the direction and the units of every transform.*

Use a screen-space pointer first. For a real desk, an independently measured plane permits ray-plane intersection when the ray meets it in front of the camera. This is simpler than dense depth but constrains the hand to that working surface. A free-space grab needs an independent range estimate and time-aligned hand-to-head registration. The forward camera is displaced from the eyes, so copying a normalized fingertip position directly into the stereo display produces viewpoint-dependent errors.

## 8. Stereo depth as a measured experiment

Three separations appear in this project. Physical camera separation controls the triangulation of room objects. The wearer’s pupil separation affects the relation between viewing angles and perceived range. Virtual camera separation controls the disparity produced by Three.js. Only the first belongs in the following camera equation. Never insert the game’s IPD setting or the wearer’s preferred +72 pixel shift into a physical stereo camera calibration.

After establishing buffer layout, collect overlapping views of a target whose geometry and dimensions are known. Observe it near the center and edges at varied orientations. Estimate each camera’s intrinsic parameters and distortion, then the rotation and translation between cameras. Save calibration identity, acquisition mode, dimensions, measurement units and error on independent views. Keep these files distinct from `luma.optics`, which stores browser rendering preferences.

Use the [OpenCV calibration and reconstruction reference](https://docs.opencv.org/4.x/d9/d0c/group__calib3d.html) for `stereoCalibrate`, `stereoRectify` and `reprojectImageTo3D`. Rectification remaps both images so a correspondence search can proceed along a row. Inspect vertical residuals on independent correspondences before using a dense matcher. The SDK ships native OpenCV libraries for its own tracking stack. Those files do not install Python's `cv2` package. Run calibration and stereo matching in an isolated offline process with a pinned OpenCV dependency before considering a live worker. This avoids loading another OpenCV version into the tracking process.

For an ideal rectified pair with equal principal points, let `f` be the rectified focal length in pixels, `B` the physical baseline in metres and `d` the horizontal disparity in pixels, left coordinate minus right coordinate. Similar triangles give

~~~text
Z = f * B / d
approximate range error = f * B * disparity_error / d^2
~~~

For illustration only, set `f = 500 px` and `B = 0.06 m`. A disparity of 30 pixels gives 1 m. At 6 pixels it gives 5 m. A one-pixel disparity uncertainty contributes about 0.033 m in the first case and 0.83 m in the second. That is a reason to report range uncertainty and mask unreliable matches. It is also why a distant smooth wall is a poor first demonstration. Use a textured target at known distances and compare predicted range with a tape measurement. For the actual rig use the rectification matrices and account for any principal-point offset and matcher disparity scaling.

Report both **accuracy** and **coverage**. A matcher that rejects nearly every pixel can achieve small errors on the few that remain. Log the fraction of valid samples, the signed error and absolute error by distance. Do not fill missing measurements with zero range. If the two cameras cannot be accessed simultaneously or their timing is unsuitable, keep the page available for reviewing validated fixtures and show the live limitation.

## 9. Record a stereo session and inspect it later

### Choose a capture boundary

The existing application draws a WebGL canvas and separately positioned HTML. The optics cross in `web/optics.css` and the React HUD in `game/hud.tsx` are outside the WebGL drawing buffer. A capture of the canvas alone can omit the very overlays we want to inspect. The first display recorder should capture the actual X11 output rectangle with FFmpeg. This also works when the scene is a different local browser application.

Read `layout.sh` and `show.sh`. The tested full stereo arrangement is 3840 by 1200, split into two 1920 by 1200 views. A previous arrangement placed DP-2 to the right of a 2880-pixel laptop display. That offset is historical. Read the active output rectangle from `xrandr --listmonitors` at capture time. Confirm output identity and bounds with the operator, show the selected rectangle and stop capture if the output moves, disappears or changes mode. Never silently fall back to the entire desktop.

The following example assumes that the operator has confirmed X display `:0.0` and rectangle `3840x1200+2880+0`. Start it in a dedicated tmux pane in a new session directory. FFmpeg's interactive `q` stops capture and writes the MP4 trailer. The application should start FFmpeg using a fixed argument vector and a writable stdin, track its process and request a clean stop.

~~~sh
ffmpeg -n -f x11grab -framerate 30 \
  -video_size 3840x1200 -i :0.0+2880,0 \
  -c:v libx264 -preset veryfast -crf 18 \
  -pix_fmt yuv420p display-sbs.mp4

ffmpeg -n -i display-sbs.mp4 \
  -vf crop=1920:1200:0:0 \
  -c:v libx264 -pix_fmt yuv420p left.mp4
~~~

The capture rate of 30 frames per second matches the declared color camera rate and selects one sample per three refresh intervals on the tested 90 Hz output in the ideal case. The clocks are independent. A short event can occur between captured frames. The encoder settings above reproduce the baseline experiment's master settings. They are starting parameters, with quality and CPU cost to be evaluated on actual content. At full width, 30 frames per second means 138,240,000 pixels per second before encoding. This is a substantial workload. See [FFmpeg X11 capture](https://ffmpeg.org/ffmpeg-devices.html#x11grab) and the [crop filter](https://ffmpeg.org/ffmpeg-filters.html#crop).

Play the full-width master in a full side-by-side capable viewer with correct eye order and aspect ratio. Each half already includes the software alignment used during capture. Applying the saved shift again during video playback would double it. For conventional sharing, export the left half. A centered spectator view requires a separate render from the scene. Cropping cannot synthesize a midpoint perspective.

### What we measured

The ticket's `scripts/01-check-recording.py` used FFmpeg 6.1.1 to encode one synthetic second with a red left half and blue right half. It generated a left-eye export, inspected the streams using ffprobe and decoded color samples at the centers. It used no physical camera or desktop contents.

~~~text
Asset         Size        Frames    Rate
Master        3840x1200     30      30/1
Left export   1920x1200     30      30/1

Master x=960       RGB 253, 0, 0
Master x=2880      RGB 0, 0, 254
Left export x=960  RGB 253, 0, 0
~~~

This validates the chosen container, dimensions, crop and eye order on an easily checked input. Flat colors are much easier to encode than a moving scene. The experiment measured neither real-time desktop throughput nor USB concurrency. The next benchmark should compare game pose gaps, output frame timestamps and encoder speed during the same scripted motion with the recorder off and on.

### Session files

The proposed disk format keeps the data needed for inspection small and explicit. The bridge creates the session directory. The browser selects tracks by name.

~~~text
session-id/
  manifest.json
  poses.jsonl
  events.jsonl
  imu.jsonl
  hands.jsonl
  rgb.mjpg
  rgb-index.jsonl
  display-sbs.mp4
  display-timing.jsonl
  calibration/
~~~

Every numerical observation is one JSON object per line. A session can omit unselected tracks. The manifest records schema version, application revision, SDK and model versions, real or simulated source, display geometry, clock conventions, prediction horizon, capture settings, calibration IDs, per-track counts and completion state. Record the application optics values from the actual rendering client at start and on change. A laptop page opened under a different browser origin may have a different local-storage profile.

For the optional room camera, concatenate owned JPEG payloads and index each by byte offset, length, stream identity, sequence and timestamps. This preserves the supplied image and permits seeking without scanning for JPEG delimiters. If a sequence is missing, write a gap. At review time verify that the indexed extent fits the file before decoding. Since these images can contain private information, make room recording off by default and give a separate export choice that omits images and derived hand data.

For desktop video, record subprocess start and stop times, the actual stream time base and available presentation timestamps. A presentation timestamp specifies when a video frame should appear relative to its stream clock. An encoder launch time is only a coarse anchor. For a stronger alignment experiment, inject a visible numbered marker into the glasses client and log its draw event. Locate it in decoded video, repeat near the end and inspect drift. Until measured, label the association approximate.

~~~text
Idle -> Preparing -> Recording -> Finalizing -> Ready
           |              |           |
           +--------------+-----------+--> Incomplete
~~~

*Figure 6. The state is owned by the bridge. The browser reflects the most recent acknowledged state. A partial session remains identifiable after an interrupted write.*

Write an initial incomplete manifest before acquisition. On Stop, cease new writes, flush pending observations, close the video cleanly and inspect requested tracks. Replace the manifest with a final version only after checking files and counters. Preserve partial files for diagnosis. A disk-full test should leave the operator with an explicit incomplete session and a responsive pose view. The recorder should never replace an existing recording.

### Replay algorithm

~~~text
load manifest and available tracks
build time indexes for the selected session
on seek(t):
    find observations on either side of t
    if same epoch and continuous stable poses:
        interpolate translation linearly
        interpolate rotation by quaternion slerp
    else:
        show gap or nearest labeled observation
    find image by indexed time
    join hands on image ID
    seek movie by calibrated presentation time
    draw inspector and time cursor
~~~

Spherical linear interpolation, or slerp, follows a rotation between two orientations without interpolating Euler angles independently. Recenter changes the coordinate origin, so start a fresh segment at each recenter even if the packet sequence is continuous. A hand result belongs to the image that produced it. Treating it as a sample from the closest pose would hide inference delay.

Sensor replay reconstructs measured motion. Reproducing an entire game additionally requires deterministic simulation steps, the original random state, all game inputs, assets and a compatible game build. The display recording remains the direct evidence of the actual game image.

## 10. Implementation order and review checklist

Each stage ends with something an intern can demonstrate. Work through the first stages without requiring a camera or SDK distribution. Keep measurement results alongside the ticket and leave personal media outside version control.

### Stage A. Simulated motion console

1. Add the browser entry, build targets and styles. Leave Starfall and the existing demo runnable.
2. Add the observation callback to the shared client. Show source, pose, status and arrival age. Build the motion model and time cursor with a configurable history window.
3. Allocate the visible history from the requested duration and stream rate. For example, the five seconds drawn in Figure 2 at 120 Hz contain about 600 poses. Keep the full recording independently on disk.

**Review** — Feed identity and a known quarter-turn quaternion, then test a rightward translation. Check the forward arrow and the X trace. Force a missed sample, a tracking warning and a reconnect. Confirm that a pause does not stop capture. Use the existing Playwright pattern in `smoke.mjs` and `game-smoke.mjs` to add `lab-smoke.mjs`. Assert visible labels and state transitions as well as pixels.

### Stage B. Capture and replay without the glasses

Implement session creation, the writer, playback and FFmpeg control. Use the synthetic red/blue test and a simulated trace containing a recenter. Add a mock output discovery result for the expected desktop rectangle. Test an output disappearing mid-recording. Verify incomplete status on encoder failure and a clean stop on normal completion.

**Review** — Compare the captured sample count, sequence gaps and selected pose against the fixture. Confirm that no interpolation crosses the recenter. Verify both eye colors in the master and only the selected color in the export. Start the old demo after the tests to ensure the host protocol remains usable.

### Stage C. Real sensors

Implement optional native bindings and mocked callback tests in `bridge/test_lab_sensors.py`. Check the descriptor layout against the ABI probe. Then test the provider lifecycle, IMU, VSync and color stream on the actual device. Begin the concurrency experiment in section 5. Keep camera data local and ask the operator to opt in before any live image is retained.

**Review** — Start and stop while simulated callbacks are active. Reuse a producer buffer and confirm old observations remain intact. Pause one preview consumer and verify that the slot replacement count grows without unbounded memory growth. Compare pose timing with the baseline. An unavailable camera must have a visible reason and a working motion tab.

### Stage D. Hands and depth

Use a recorded fixture to test overlay geometry and model initialization. Enable live inference after the preview does not disrupt poses. Add per-frame identity, measured delay and an explicit no-hand state. Proceed to depth only when byte layout, timing and rectification are established.

**Review** — Exercise hand entry, exit, occlusion and a delayed result after reconnect. Evaluate pinch decisions using held-out labeled movements. For depth compare distance and valid coverage at independent known targets. Archive the dataset description and uncertainty alongside results.

### Running the two ticket experiments

From the repository root, substitute the ticket directory below. The C++ program inspects structure layout without linking the device library. The video probe requires Python 3, FFmpeg with libx264 and ffprobe.

~~~sh
ticket=ttmp/2026/12/19/LUMA-004--luma-ultra-sensor-lab
python3 "$ticket/scripts/01-check-recording.py"
c++ -Iviture-web3d/sdk/include \
  "$ticket/scripts/02-frame-abi.cpp" \
  -o /tmp/luma004-abi
/tmp/luma004-abi
~~~

### Later

- **Mixed-reality compositing** needs calibrated camera intrinsics, camera-to-head pose and timing validation before an overlay can claim physical registration.
- **Room-scale hand interaction** needs independently validated range and a common coordinate frame for fingertips and game objects.
- **Centered spectator rendering** needs a second virtual viewpoint and a measured rendering budget on this laptop.
- **Deterministic Starfall replay** needs game state and input capture beyond the sensor session.
- **Audio recording** needs explicit input selection and independent timing and privacy controls.

The first successful lab session should answer a narrow, useful question. When the user moved, which observations arrived, which ones were displayed and which ones were preserved? Establishing that chain makes the later hand and depth experiments interpretable.
