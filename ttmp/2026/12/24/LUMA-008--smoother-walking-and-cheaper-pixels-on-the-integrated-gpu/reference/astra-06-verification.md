---
Title: Walking with the changes together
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
Summary: 'The GPU timer fell by 0.44 to 1.19 ms per left eye. Missed refreshes varied too much for a firm conclusion.'
LastUpdated: 2026-12-24T10:57:29.497081963-05:00
WhatFor: 'Following the measurements and decisions behind the changes.'
WhenToUse: 'Before changing how pictures are shown, or when a measurement looks odd.'
---

# Walking with the changes together

[Raw results for all runs](../scripts/astra-runs.log) · [Book checks](astra-07-book.md)

Do the savings reach the whole page? **The left eye got cheaper. Neither walk showed a reliable decrease in missed refreshes.** At 3840 × 1200, scale .5, one job per refresh and no tracking, `scripts/astra-walk.mjs` alternated two builds for four two-second turns each. I built the first at 2963983 and the second after editing `worlds/lib/stage.js` and `worlds/luma/vast.js`.

```sh
cd worlds
node build.mjs ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-base
# With the final source edits
node build.mjs ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-final
flock /tmp/worlds-gpu.lock timeout 110s node ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-walk.mjs ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-base,../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-final 520 860
```

| m | Late before | Late after | Mean CPU ms per refresh, before → after | Step median, ms | Step p95, ms |
|---:|---:|---:|---:|---:|---:|
| 520 | 73/337 (21.7%) | 58/368 (15.8%) | 14.31 → 12.23 | 18.6 → 15.9 | 36.1 → 30.8 |
| 860 | 138/270 (51.1%) | 127/278 (45.7%) | 12.97 → 11.42 | 10.2 → 8.3 | 21.1 → 19.5 |

“Late” means a gap above 25 ms after a callback. A gap spanning three refreshes only counts once here. The 520 m shadow step still took 19.9 ms at the median. There is no evidence yet that these savings can cover head tracking. The page still needs a wearer test.

### Per eye

At each pose the script drew both eyes to upload animal data, then alternated plant methods with the same stage code. Each left eye selected plants anew. All submitted rows matched. Uploads and CPU times are medians. GPU times are the 20th percentile of whole-eye queries at 1093 × 672, including any waits for work.

```sh
cd worlds
flock /tmp/worlds-gpu.lock timeout 110s node ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-sift.mjs --pair 520 860 1322 2326
```

| m | Uploads before → after | CPU before → after | GPU before → after | GPU saved |
|---:|---:|---:|---:|---:|
| 520 | 172 → 12 | 8.9 → 8.2 | 7.13 → 6.52 | 0.61 |
| 860 | 244 → 8 | 13.0 → 9.5 | 11.30 → 10.11 | 1.19 |
| 1322 | 152 → 4 | 9.2 → 8.4 | 6.71 → 6.27 | 0.44 |
| 2326 | 100 → 0 | 6.1 → 6.0 | 7.71 → 7.00 | 0.71 |

Take the placement edits first and then the scenery edits. Keep the size policy, model detail, animation rates and lamp code.

### Counting missed intervals without internal timers

I repeated the walk with only a timer around the whole page callback. For each gap I rounded its duration to the nearest number of 60 Hz intervals, then counted all but the first as missed. This estimates missing callbacks. The browser cannot tell this test which pictures the glasses showed.

```sh
cd worlds
flock /tmp/worlds-gpu.lock timeout 110s node ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-walk.mjs --bare ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-base,../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-final 520 860
```

| m | Missed / total before | After | Mean callback ms before → after | 95th percentile before → after |
|---:|---:|---:|---:|---:|
| 520 | 122/423 (28.8%) | 106/426 (24.9%) | 15.86 → 14.51 | 35.0 → 30.7 |
| 860 | 151/410 (36.8%) | 159/414 (38.4%) | 13.02 → 12.53 | 21.8 → 22.8 |

I reversed both the build and stop order on a quieter run.

```sh
cd worlds
flock /tmp/worlds-gpu.lock timeout 110s node ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-walk.mjs --bare ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-final,../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-base 860 520
```

| m | Missed / total before | After | Mean callback ms before → after | 95th percentile before → after |
|---:|---:|---:|---:|---:|
| 860 | 63/437 (14.4%) | 26/433 (6.0%) | 7.73 → 6.59 | 15.2 → 10.9 |
| 520 | 55/429 (12.8%) | 74/424 (17.5%) | 10.64 → 10.86 | 21.5 → 23.7 |

Across eight paired turns per stop, the change in missed fraction averaged **+0.24 ± 3.84 percentage points at 520 m** and **−3.39 ± 5.22 at 860 m**. The ranges use twice the standard error of paired differences as in `versus.mjs`. Both include zero. Four of eight turns improved at 520 m and five of eight at 860 m.

### Checks

Both TypeScript checks passed, along with 30 world tests and 19 pilot and scheduler tests. With the default isolation the runner here printed counts of test files. Disabling isolation for a second run gave individual counts. Both stereo tests passed. At 520 m, the 95th percentile error for points within 6 m was 0.4 pixels after walking 7 cm forward and 0.9 after a 7 cm sidestep.

```sh
cd worlds
npx tsc --noEmit
node --test 'test/*.test.ts'
node --test --test-isolation=none 'test/*.test.ts'
flock /tmp/worlds-gpu.lock timeout 110s node test/eyes.mjs && flock /tmp/worlds-gpu.lock timeout 110s node test/shift.mjs
cd ../reverie/luma
npx tsc --noEmit
node --test 'test/*.test.ts'
node --test --test-isolation=none 'test/*.test.ts'
```

The page build still warns about the existing duplicate `ease` key in `lib/manual.js`. The changes leave that file alone.
