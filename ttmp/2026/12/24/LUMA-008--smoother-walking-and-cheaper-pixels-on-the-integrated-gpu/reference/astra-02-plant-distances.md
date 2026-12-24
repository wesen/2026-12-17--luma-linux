---
Title: Which plant checks cost time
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
Summary: 'Computing the two horizontal components directly saves up to 0.7 ms in the median selection.'
LastUpdated: 2026-12-24T10:57:29.497081963-05:00
WhatFor: 'Following the measurements and decisions behind the changes.'
WhenToUse: 'Before changing how pictures are shown, or when a measurement looks odd.'
---

# Which plant checks cost time

Can the long world choose exactly the same plants with less work? In `worlds/luma/vast.js` I used the two horizontal components directly in `Scenery.sift`. The page replaces Math.hypot with a general function in `lib/exact.js` that collects and sums its arguments. At valley distances its result is the same square root. I also tried testing the camera planes first, leaving the distance calculation alone.

The ticket script `scripts/astra-sift.mjs` swaps just that method in one browser. Each version sees the same 32 poses, 7 cm apart as in a normal step at 20 pairs/s, with alternating order. It checks every visible group, count and instance value against the other versions. No differences appeared. Collision already looks in the adjacent cells only, so I left it alone.

```sh
cd worlds
flock /tmp/worlds-gpu.lock timeout 110s node ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-sift.mjs 520 860 1322 2326
```

Median ms on the processor for plant selection, then the complete left eye including submission, at half size.

| m | Plants tested | Before | Planes first | Direct distance | Whole before | Whole direct |
|---:|---:|---:|---:|---:|---:|---:|
| 520 | 3937 | 1.1 | 1.0 | 1.0 | 8.7 | 9.0 |
| 860 | 4134 | 1.7 | 1.3 | 1.0 | 11.2 | 12.9 |
| 1322 | 2832 | 1.0 | 0.8 | 0.6 | 9.5 | 8.8 |
| 2326 | 999 | 0.5 | 0.4 | 0.4 | 8.2 | 6.8 |

Planes first was less consistent in the selection itself. I recommend the single direct distance calculation over a new index. Whole-eye times were noisy and got worse at two stops. There is no reliable whole-eye gain from this alone. The test also tried avoiding uploads, covered separately.
