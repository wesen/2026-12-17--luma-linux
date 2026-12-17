---
Title: Local Luma Ultra display and tracking
Ticket: LUMA-001
Status: active
Topics:
    - websocket
    - backend
DocType: design-doc
Intent: long-term
Owners: []
RelatedFiles:
    - Path: repo://viture-web3d/bridge/viture_bridge.py
      Note: USB polling and WebSocket service
    - Path: repo://viture-web3d/show.sh
      Note: i3 and DP-2 placement
    - Path: repo://viture-web3d/web/index.html
      Note: Renderer and controls
ExternalSources: []
Summary: ""
LastUpdated: 2026-12-17T09:51:34.895463275-05:00
WhatFor: ""
WhenToUse: ""
---

# Local Luma Ultra display and tracking

## Target and evidence

Support this Linux X11 desktop, one Luma Ultra (USB 35ca:1104, VITURE EDID on DP-2), Google Chrome, and the supplied Web 3D project. The standalone HTML has the same SHA-256 as web/index.html. Keep one copy. The repo previously contained only docmgr scaffolding.

The first xrandr query listed just eDP-1 at 2880×1920. Enabling DP-2 to its right at 1920×1200 at 60 Hz produced a second active monitor at +2880+0. This is the lowest advertised refresh at the panel's 1200-line resolution. No 3840-wide timing appeared. The two VITURE hidraw nodes belong to 1102 (microphone). Use the SDK on the control device, not either HID node.

## Decisions

1. Retain the supplied Python bridge and static Three.js page. Opening the file directly gives no local bridge origin and depends on a CDN. Install the pinned Three.js with pnpm and serve its modules locally. No new application shell or state store is needed for the existing canvas.
2. Start in the current display mode. A forced SBS switch could remove the active output. Fullscreen must preserve mono until the glasses and desktop are both ready for stereo. Use Chrome on the measured extended desktop. A mirrored screen would also show the laptop on the glasses.
3. Keep simulation explicit. Real mode needs read/write access to the control node and the vendor's Linux SDK. Start with rotation only to isolate USB from camera and OpenCV dependencies. For positional tracking supply the matching VIO library and dependencies. Leave native libraries outside Git.
4. Keep the bridge's localhost HTTP and origin-checked WebSocket. Run SDK pose reads including recenter on one worker. Main-loop polling conflicts with the [vendor polling contract](https://www.viture.com/developer/glasses-sdk/glasses). Convert milliseconds to seconds at the SDK boundary. Forward metres and scalar-first quaternions to the existing browser conversion. Drain the worker before destroying the handle.

## Acceptance

Serve locally and exercise hello, poses, recenter and mode acknowledgements. Render mono and stereo via the existing test hook. Check actual window geometry against DP-2. For hardware, require a viture hello and changing valid poses during head turns. Face forward and recenter. Check translation separately in 6DoF. Request SBS, confirm 3840×1200 on DP-2 and one fused image, then return to 2D. Simulated frames cannot qualify hardware.

## Later

- Automatic hotplug recovery would require handling display re-enumeration beyond this single-session launcher.
- Other models need separate SDK paths and optical calibration.

## Placement experiment

Chrome's position flag and wmctrl kept the scene at 0,0. On this i3 session the reliable operation is to wait for the new Chrome PID and page title, then move that container to DP-2 before enabling fullscreen. A fresh launch measured 1920×1200 at 2880,0. The simulator reported 120 poses/s and one page. The monitor test establishes X11 placement only.
