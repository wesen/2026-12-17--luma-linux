---
Title: Diary
Ticket: LUMA-004
Status: active
Topics:
    - websocket
    - stereoscopy
DocType: reference
Intent: long-term
Owners: []
RelatedFiles: []
ExternalSources: []
Summary: ""
LastUpdated: 2026-12-19T20:10:01.1403268-05:00
WhatFor: ""
WhenToUse: ""
---

# Sensor Lab investigation diary

## Step 1. Establish what the bridge exposes and what remains unknown

The requested lab combines live diagnostics and recording. I traced how the existing browser applications share the tracker, then isolated two claims I could check without accessing live cameras. The resulting probes exercise the C layout and the full side-by-side image boundary.

### Prompt Context

**User prompt (verbatim)**

> Yes, make it a nice lab application. Create a new docmgr ticket, Create  a detailed analysis / design / implementation guide that is for a new intern, explaining all the parts of the system needed to understand what it is, with prose paragraphs and bullet point sand pseudocode and diagrams and api references and file references. It should be very clear and technical. Store in the ticket and the nupload to remarkable.

**Scope clarification (verbatim)**

> Design and guide only for now

**Assistant interpretation** — Deliver a design document and experiments that a new contributor can reproduce.

**Inferred user intent** — Understand how to develop hand tracking, diagnostics and recordings on the Linux machine before implementing the lab.

**Commit (code)** — 64a9cc1, the inspected project revision. No runtime changes.

### What I did

- Used docmgr to create LUMA-004, the design document, tasks and diary. Related the relevant source files and probes.
- Traced Python provider construction, predicted poll, recenter and termination. Compared BridgeGlasses, Starfall’s pose transform, TypeScript build and SDK callbacks.
- Checked native exports with nm. Built scripts/02-frame-abi.cpp against the local headers. Ran scripts/01-check-recording.py using FFmpeg and ffprobe 6.1.1.

### Why

- The lab can share the existing tracking handle. The source defines a provider lifecycle with a dedicated polling worker that the new service must preserve.
- Checking two distinct eye colors detects an accidental right-eye crop even if the output dimensions look correct.

### What worked

- Compiling with c++ and the vendor headers yielded a 40-byte frame descriptor with alignment 8. Data starts at byte zero, the timestamp at 24 and sequence at 32.
- One synthetic second at 30 Hz yielded 30 full-width frames and 30 left-eye frames. Center RGB values were [253,0,0] on the left and [0,0,254] on the right. The export retained red.
- The bounded host rerun of the mocked test completed one test in 0.008 seconds with OK.

### What didn't work

- In the sandbox, python3 -m unittest discover -s bridge remained running. A bounded rerun with timeout 4s and -v stopped at “test_pose_and_recenter (test_bridge.CarinaTest.test_pose_and_recenter) ...” with status 124. I stopped the original stalled process and ran the same mock outside the sandbox successfully. This comparison does not identify the cause.

### What I learned

- Carina's callback pose and the existing predicted poll operate at different cadences. Color and tracking cameras have different provider APIs. Four stereo pointers do not define the layout needed to copy imagery.

### What was tricky to build

- A display recording includes the DOM while a WebGL canvas capture omits the cross and HUD. A room camera is a separate viewpoint. The guide assigns each track its own provenance and time base.

### What warrants a second pair of eyes

- The registration order for callbacks and simultaneous USB streaming require real-device tests. The C++ probe measures the color descriptor only.

### What should be done in the future

- Start with the first simulation milestone in section 10 when implementation is authorized.

### Code review instructions

- Follow section 2 against viture_bridge.py and web/xr.js. Run both commands in section 10 and compare their output with sections 5 and 9.

### Technical details

- Full side-by-side width is 3840. Eye-local centers 960 and 960 correspond to canvas x values 960 and 2880 before software offsets. The synthetic test deliberately has no offsets.

## Step 2. Deliver the intern guide

I organized the guide from a single end-to-end pose to the five console views, then described the implementation boundaries and tests. The published bundle contains the guide alone. The working diary and both probes remain in the ticket.

### Prompt Context

See Step 1 for the user prompt and scope clarification. The deliverable is a design for an intern with a reMarkable copy. The inspected code remains at 64a9cc1.

### What I did

- Validated the six text diagrams, fenced blocks, file references and ticket metadata. Used the official Python, MediaPipe, FFmpeg and OpenCV references for the planned integrations.
- Ran remarquee upload bundle with a two-level table of contents and non-interactive delivery.

### Why

- The design must distinguish a source that has been observed from a proposed sensor capability. The guide separates the two tested probes from the physical concurrency experiment.

### What worked

- docmgr doctor --ticket LUMA-004 --stale-after 30 passed.
- The uploader exited successfully and returned the following receipt.

~~~text
OK: uploaded LUMA-004 Luma Ultra Sensor Lab Intern Guide.pdf -> /ai/2026/12/19/LUMA-004
~~~

### What didn't work

No upload errors occurred.

### What I learned

- The synthetic recording establishes geometry and eye order. Its low image complexity makes it unsuitable for benchmarking sustained encoding.

### What was tricky to build

- I separated the instantaneous browser view, camera images and time-indexed session so the replay section could specify a testable contract for each.

### What warrants a second pair of eyes

- The receipt covers the reMarkable cloud. Physical tablet sync remains unobserved.

### What should be done in the future

- Validate the design with the staged hardware matrix when building the lab.

### Code review instructions

- Inspect the proposed file plan in section 4 and the acceptance checks in section 10 alongside the two scripts.

### Technical details

- One Markdown input, 10 numbered sections, six fixed-width figures. No hardware or display settings were changed.
