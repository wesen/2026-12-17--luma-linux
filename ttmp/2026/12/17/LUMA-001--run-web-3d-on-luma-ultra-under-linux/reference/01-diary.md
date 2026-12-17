---
Title: Diary
Ticket: LUMA-001
Status: active
Topics:
    - websocket
    - backend
DocType: reference
Intent: long-term
Owners: []
RelatedFiles:
    - Path: repo://viture-web3d/README.md
      Note: Host setup and hardware handoff
    - Path: repo://viture-web3d/bridge/test_bridge.py
      Note: Mock SDK coverage
    - Path: repo://viture-web3d/smoke.mjs
      Note: Browser acceptance checks
ExternalSources: []
Summary: ""
LastUpdated: 2026-12-17T09:51:34.981261571-05:00
WhatFor: ""
WhenToUse: ""
---

# Diary

## Step 1: Identify the two independent connections

I compared the downloads and checked which device and display could actually carry the demo. The screen was attached but disabled. Enabling it produced a second monitor while the USB control node still needed access.

### Prompt Context
**User prompt (verbatim):** "Look at ~/Downloads/viture-web3d.zip and ~/Downloads/index(1).html and create a docmgr ticket and design doc to make it work on tis computer with the attached viture."

**User prompt (verbatim):** "then implement and commit at appropriate intervals and keep a detailed diary as you work (using the diary format from the skill)"

**Assistant interpretation:** Design, run and document this starter locally.

**Inferred user intent:** See the demo on the glasses and use their motion.

### What I did
Compared both pages with diff and sha256sum. Used lsusb, sysfs EDID, xrandr and ctypes to separate video from tracking.

### Why
An illuminated display alone says nothing about pose support.

### What worked
Both pages hash to ce665918e66f8a8c9c10c82053eaf7224999f65c8dc69f2bce7471212c9a3ad0. Python imported websockets 16.0. npm resolved three@0.187.0.

### What didn't work
Sandbox lsusb returned "unable to initialize libusb: -99". Host lsusb succeeded. Host sudo -n true reported "sudo: a password is required". python3 -c 'import ctypes; ctypes.CDLL("libglasses.so")' reaches "OSError: libglasses.so: cannot open shared object file: No such file or directory". Python import playwright gave "ModuleNotFoundError: No module named 'playwright'".

### What I learned
USB 003/017 was root:root 0664. The SDK is separate from the archive.

### What was tricky to build
DP-2 showed connected without an active geometry. Running xrandr --output DP-2 --mode 1920x1200 --rate 60 --right-of eDP-1 changed the active monitor count from one to two.

### What warrants a second pair of eyes
Check SDK version and prediction units against the installed headers.

### What should be done in the future
Verify browser rendering and obtain a real pose trace.

### Code review instructions
Compare bridge/viture_bridge.py poll and web/index.html enterGlassesMode with the design. Run xrandr --listmonitors.

### Technical details
Chrome 138.0.7204.168, pnpm 10.15.1. The current mode uses one full-width image.

## Step 2: Serve a local scene and isolate polling

The starter's remote renderer and forced stereo complicated a first run. I installed its exact renderer locally and kept the current display mode. The simulator now drives a real Chrome window on the glasses.

### Prompt Context
See Step 1 for both prompts.

**Assistant interpretation:** Implement the design and verify visible output.

**Inferred user intent:** A repeatable launch on this machine.

**Commit (code):** 5040b6a — "Import supplied Web 3D starter and document Luma Ultra integration"

### What I did
Installed Three.js through pnpm, changed the import map, and tested the existing window.app hook with playwright-core. Moved polling and recenter into the same executor and converted 16 ms to 0.016 s. Limited automatic USB discovery to the two supplied Ultra IDs.

### Why
The vendor requires a dedicated polling thread. A single worker keeps both pose reads serialized and the executor context drains before closing the device. The existing static page already owns the scene and controls.

### What worked
ThreadPoolExecutor(1) returned a different thread ID from the caller. The pnpm postinstall copied both modules. Running node smoke.mjs counted nonzero green samples in both halves of a stereo frame (99234 and 97161) and verified both command replies. tmux capture-pane -pt luma-web showed 120 poses/s, 0 failed and one client.

### What didn't work
git add initially reported "Unable to create .../.git/index.lock: Read-only file system". Host Git succeeded. A delayed search also ran the doc creation commands again. Moved the empty 02 templates out of the ticket. python3 bridge/viture_bridge.py --dof3 reported "Could not load libglasses.so: libglasses.so: cannot open shared object file: No such file or directory". The browser logged "Failed to load resource: the server responded with a status of 404 (File not found)" so I supplied an empty favicon.

### What I learned
Chrome --window-position=2880,0 --start-fullscreen opened at 0,0 on eDP-1. wmctrl -i -r 79691779 -e 0,2880,0,1920,1200 also left the window at 0,0. wmctrl -m identified i3.

### What was tricky to build
xdotool search --onlyvisible --all --classname '^127\.0\.0\.1$' --name '^VITURE Web 3D$' returned "xdotool: Unknown command: --name". Match by process and title instead. The host reported the same PID for the Chrome pane and window. i3-msg '[id=79691779] move container to output DP-2, fullscreen enable' returned two successes and xdotool measured 1920×1200 at 2880,0.

### What warrants a second pair of eyes
Browser rendering and the simulated protocol pass independently of the native SDK. The optical result still needs the wearer.

### What should be done in the future
Exercise a clean launch and test the SDK call boundary without claiming hardware qualification.

### Code review instructions
Review serve_source, show.sh and smoke.mjs. Run the test only on a separate simulator session because it changes display modes.

### Technical details
The browser test checks the hello source before sending commands. Checkout 5040b6a for the unmodified starter.

## Step 3: Verify restart and record the native blocker

I closed only the demo window and launched show.sh from a fresh tmux session. Both i3 operations succeeded. The new window landed on the glasses without manual movement. I also checked what it takes to replace simulated poses with real ones.

### Prompt Context
See Step 1 for both prompts.

**Assistant interpretation:** Verify the implementation on this host and document remaining dependencies.

**Inferred user intent:** Resume with real tracking as soon as the SDK is available.

**Commit (code):** 0104942 — "Serve Three.js locally, poll Carina on a worker and launch fullscreen on i3"

### What I did
Added bridge/test_bridge.py and rewrote startup instructions. Rechecked the product validator signature against the vendor's int return type. Opened the XR Glasses SDK download form at https://www.viture.com/developer without submitting it.

### Why
The mocked calls isolate units, pose order and startup mode. Only the vendor library with USB access can qualify the hardware.

### What worked
python3 -m unittest discover -s bridge passed one test. pnpm test measured 94856 and 93458 nonzero green samples in the SBS halves. The bridge logged recenter and both mode changes as ok. Window 85983235 measured 1920×1200 at 2880,0. docmgr doctor --ticket LUMA-001 passed.

### What didn't work
The first Download click reported "intercepts pointer events" from the cookie dialog. Rejecting optional cookies exposed the form. It requires applicant details and assent to SDK terms. The host command python3 bridge/viture_bridge.py --dof3 exited 1 with "Could not load libglasses.so: libglasses.so: cannot open shared object file: No such file or directory". USB 003/017 remained root:root 0664.

### What I learned
Real-mode startup fails before opening USB. Access alone will not supply the library.

### What was tricky to build
Chrome app placement depends on waiting for the page title before matching the new PID. A clean relaunch validated the ordering. The simulated mode replies affect only the requesting page.

### What warrants a second pair of eyes
The test supplies the worker itself and mocks the vendor functions. Native ABI, device mode transitions and optical fusion are unverified.

### What should be done in the future
Complete the hardware task after obtaining the SDK and USB access. Verify 3DoF first, then VIO and stereo.

### Code review instructions
Read viture-web3d/README.md and bridge/test_bridge.py. Inspect tmux capture-pane -pt luma-web and xrandr --listmonitors before changing sessions.

### Technical details
Left luma-web and luma-display running with the simulated source. The page reconnects when the bridge is replaced.

## Step 4: Run the 2.4.3 SDK and measure the two eye projections

I unpacked the Linux x86_64 archive in the ignored sdk directory. Native rotation and positional tracking both reached stable samples. The display request exposed a separate mismatch between the SDK reply and the desktop.

### Prompt Context
See Step 1. **User prompt (verbatim):** "ok they are all in ~/DOwnloads"

**User prompt (verbatim):** "also ran facl"

**Assistant interpretation:** Use the new downloads and verify access.

**Inferred user intent:** Replace the simulator with the real Ultra.

### What I did
Verified the ACL with getfacl /dev/bus/usb/003/017, inspected viture_device_carina.h and loaded both libraries with the bundled OpenCV. Tested 3DoF on port 8766, then replaced the simulator with a 6DoF bridge on 8765. Measured display timing and projection. Pushed the requested project report to go-go-parc main as 0c6e695.

### Why
A sensor sample, a mode reply, an active desktop and a projected coordinate require separate tests.

### What worked
Of 120 native samples, 120 were stable in the rotation run, zero during early positional acquisition and 120 in a later 6DoF run with 119 distinct positions. Recenter succeeded. xrandr --output DP-2 --mode 3840x1200 --rate 90 --right-of eDP-1 produced a matching full-screen Chrome window. Python unit tests passed on the host.

### What didn't work
The first 3DoF start logged "CarinaDeviceProvider get GL pose failed: -1" twice. The call succeeded subsequently. The SDK returned {"type":"ack","cmd":"display_mode","ok":true,"display_mode":"2d60"} for sbs90. XRandR still drove 1920×1200 while advertising 3840×1200. After restart, status=1 recurred.

### What I learned
There were 87 distinct positions in the rotation-only sample. Suppress translation explicitly. For SBS trust the confirmed Ultra timing over the stale mode field. Broadcast display replies so an external controller can notify the rendering page.

### What was tricky to build
The first Node projection returned the same 941.72 and 978.28 coordinates at all depths. StereoCamera writes local matrices. Calling eye.updateMatrixWorld() before projecting reproduces the renderer's missing step in the test.

### What warrants a second pair of eyes
Physical fusion, tracking drift and long-run acquisition quality need a wearer. No SDK binary is staged.

### What should be done in the future
Check alignment through the optics and assess real movement against a known trajectory. Continue the game and guide under LUMA-002.

### Code review instructions
Read design-doc/02, track.sh and layout.sh. From viture-web3d run node --input-type=module with scripts/01-project.mjs on standard input.

### Technical details
With a 63 mm IPD and 4 m focus the two-metre target landed at eye-local x=978.28 and 941.72. The 4 m target projected to x=960 in each eye.
