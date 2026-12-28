---
Title: Can moving parts use fewer temporary objects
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
Summary: 'At 520 m the median tick fell from 5.5 to 4.3 ms with the existing multiply and attribute writers.'
LastUpdated: 2026-12-24T10:57:29.497081963-05:00
WhatFor: 'Following the measurements and decisions behind the changes.'
WhenToUse: 'Before changing how pictures are shown, or when a measurement looks odd.'
---

# Can moving parts use fewer temporary objects

Does placing each child of a moving animal need two Three.js matrices and three temporary row arrays? I changed `worlds/lib/stage.js`. The existing `multiply` in `lib/core.js` uses the same four products in the same order. The attributes created in `Stage.instance` are unnormalized Float32 arrays. Their existing `setXYZW` writes the same four values at the same instance index. Direct probes matched 12 successive matrix products and a write to a nonzero index.

The ticket script `scripts/astra-rows.mjs` swaps the original and changed tick and rewrite methods separately, in one world. Each turn lasts 12 steps to cover the 1, 2, 4 and 6 step motion periods. Two warmup cycles precede eight measured cycles. These are complete `Vast.tick` processor ms, median / 95th percentile, including the animals near the test stops. This test omits the page, shadows and presentation.

```sh
cd worlds
flock /tmp/worlds-gpu.lock timeout 110s node ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-rows.mjs 520 1322 860 2326
```

| m | Before | Multiply only | Write only | Both |
|---:|---:|---:|---:|---:|
| 520 | 5.5 / 17.2 | 4.7 / 11.0 | 5.1 / 13.0 | 4.3 / 14.7 |
| 1322 | 1.2 / 4.5 | 1.3 / 4.5 | 1.4 / 5.6 | 1.4 / 5.5 |
| 860 | 0.8 / 4.0 | 0.8 / 2.9 | 0.8 / 1.9 | 0.7 / 1.6 |
| 2326 | 0.2 / 0.8 | 0.2 / 3.3 | 0.2 / 3.3 | 0.2 / 0.9 |

At 520 m, the median time in the placement loop itself went from 2.9 to 2.0 ms. The simpler write alone did less than changing the multiply. There is no consistent improvement in the slowest steps at the other stops. I recommend both for the busy animal groups, with the book comparison and the page walk as checks. I left the initial placement and the inverse for finding a child's local coordinates alone. They are paid once.

### Check on the walking page

I built the baseline at 2963983 and the second bundle with only the stage edits. Four two-second turns per build, alternating which goes first, gave the following results.

```sh
cd worlds
node build.mjs ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-base
# With the two edits to lib/stage.js
node build.mjs ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-movements
flock /tmp/worlds-gpu.lock timeout 110s node ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-walk.mjs ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-base,../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-movements 520 1322
```

| m | Step callback before, median / p95 ms | After | Late callbacks before | After |
|---:|---:|---:|---:|---:|
| 520 | 18.9 / 38.5 | 18.0 / 31.5 | 72 / 332 | 83 / 335 |
| 1322 | 11.9 / 20.6 | 10.3 / 27.2 | 92 / 316 | 101 / 316 |

At 520 m the median placement time fell from 5.0 to 3.6 ms. Fewer steps were followed by gaps over 25 ms, but more eye draws were. This change alone did not give fewer late refreshes overall.
