---
Title: Do the same plants need another upload
Ticket: LUMA-008
Status: active
Topics:
    - vr
    - performance
    - webgl
DocType: reference
Intent: long-term
Owners: []
RelatedFiles: []
ExternalSources: []
Summary: 'Keeping identical instance lists cut median left-eye buffer uploads from 245 to 13 at 860 m.'
LastUpdated: 2026-12-24T10:57:29.497081963-05:00
WhatFor: 'Following the measurements and decisions behind the changes.'
WhenToUse: 'Before changing how pictures are shown, or when a measurement looks odd.'
---

# Do the same plants need another upload

Does moving the head require rewriting all four arrays of every visible group? In `worlds/luma/vast.js`, each mesh now remembers the ordered list it sent. The mesh already belongs to one camera pass, form, material and palette. Only planted copies and fixed landmarks can reuse their rows. The hill and swarm move without changing object identity, so their rows are always written. Wind, light and the rise near the horizon still run on the GPU.

I tested this alone against the original selection, with the same command and instance comparison as in report 02. The script increments the scenery revision for each left eye, draws the right eye too and counts WebGL bufferSubData calls. The table gives median calls and processor ms, then the 20th percentile of whole left-eye GPU queries as in `test/parts.mjs`.

```sh
cd worlds
flock /tmp/worlds-gpu.lock timeout 110s node ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-sift.mjs 520 860 1322 2326
```

| m | Calls before | After | CPU before | After | GPU before | After |
|---:|---:|---:|---:|---:|---:|---:|
| 520 | 172 | 12 | 8.7 | 7.4 | 7.42 | 6.57 |
| 860 | 245 | 13 | 11.2 | 10.8 | 11.16 | 10.26 |
| 1322 | 310 | 162 | 9.5 | 8.7 | 7.85 | 6.33 |
| 2326 | 100 | 0 | 8.2 | 6.2 | 7.71 | 7.31 |

The reduction in calls is clear. The absolute GPU saving is uncertain. A timer around submission can include the chip waiting on the processor, and the first version at a pose can also pay for changed animal buffers. At 1322 m the 95th percentile of GPU time got worse, 23.75 to 34.96 ms. I recommend keeping the reuse and checking the full page. Combining the four buffers would still send the same data every time and require changing the layout. No plant was removed.

The small test in the ticket also passed for unchanged, reordered, hidden, reappearing and moving copies, with separate shadow and eye buffers. From `worlds/` I ran `node ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-copies.mjs`.
