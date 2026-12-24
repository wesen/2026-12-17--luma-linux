---
Title: Can a single test exclude all lamps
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
Summary: 'The extra bound made whole eyes slower at three of four stops so the shader is unchanged.'
LastUpdated: 2026-12-24T10:57:29.497081963-05:00
WhatFor: 'Following the measurements and decisions behind the changes.'
WhenToUse: 'Before changing how pictures are shown, or when a measurement looks odd.'
---

# Can a single test exclude all lamps

The light from a lamp ends at 4 m. Would one test around the whole loop help more than checking each lamp separately? I tried a horizontal rectangle around all live lamps, then a separate version comparing the squared distance to 16. The rectangle extends 4 m plus 1 mm for rounding the coordinates to floats. Below 4096 m a float step is at most 0.25 mm. Neither shader change is in the page.

The ticket script `scripts/astra-lamps.mjs` changes the surface material in one browser, alternating order over 24 rounds. It draws two eyes before each timed right eye as in `test/parts.mjs`. These are GPU ms at 1093 × 672, 20th percentile. The last column turns off all lamp contributions for diagnosis.

```sh
cd worlds
flock /tmp/worlds-gpu.lock timeout 110s node ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-lamps.mjs 520 860 1322 2326
```

| m | Lit | Whole before | Rectangle | Squared | Scene before → rectangle | Whole without lamps |
|---:|---:|---:|---:|---:|---:|---:|
| 520 | 12 | 6.95 | 7.37 | 7.42 | 4.45 → 4.31 | 6.97 |
| 860 | 9 | 10.88 | 11.09 | 11.46 | 7.93 → 8.02 | 10.93 |
| 1322 | 12 | 6.65 | 6.46 | 6.60 | 3.95 → 3.79 | 6.34 |
| 2326 | 7 | 7.42 | 7.67 | 7.49 | 4.44 → 4.27 | 7.03 |

Even the small scene savings at 520 and 2326 m did not carry through to the whole eye. Neither change helps consistently. Leave the loop alone. All four ordinary views read back identically even with the lamps disabled, so I checked with one bright lamp placed in view.

### Positive control

I reran the same command after adding an untimed check with one bright lamp two meters ahead. The numbers below are from this second run only. Each version still took turns with the original.

| m | Whole before, ms | Rectangle, ms | Changed color bytes with rectangle, control | Changed without lamps, control |
|---:|---:|---:|---:|---:|
| 520 | 6.55 | 6.44 | 0 | 299918 |
| 860 | 10.33 | 10.23 | 0 | 214150 |
| 1322 | 6.21 | 6.06 | 0 | 124559 |
| 2326 | 7.35 | 6.75 | 0 | 160873 |

The control confirms that the program changed and the readback can see it. The speed result changed sign at three stops. This is weak evidence for adding another uniform and updating it while lamps move.
