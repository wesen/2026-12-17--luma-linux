---
Title: Which steps take longest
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
Summary: 'Alternating shadow and ordinary steps expose two different costs along the way.'
LastUpdated: 2026-12-24T10:57:29.497081963-05:00
WhatFor: 'Following the measurements and decisions behind the changes.'
WhenToUse: 'Before changing how pictures are shown, or when a measurement looks odd.'
---

# Which steps take longest

What can occupy a whole refresh while walking? I added `scripts/astra-walk.mjs` to the ticket. It measures the actual page callback, including presentation and spare work, at 3840 × 1200 and scale .5. The renderer probe returned Intel Iris Xe and a working timer extension. I used the page at 2963983 with no tracking, four two-second walks per stop, forward then backward. I dropped the first 12 callbacks of each turn as in `test/versus.mjs`.

```sh
cd worlds
node build.mjs ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-base
flock /tmp/worlds-gpu.lock timeout 110s node ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-walk.mjs ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-base 520 860 1322 2326
```

The page itself alternates steps with and without shadow updates. These are before and after the extra job, in ms of processor wall time, median / 95th percentile. The two steps can animate different animals. The separate timer on the shadow call is more useful than subtracting the columns.

| m | Ordinary step | With shadows | Shadow call alone | Late callbacks, all jobs |
|---:|---:|---:|---:|---:|
| 520 | 9.5 / 17.4 | 14.5 / 21.7 | 5.3 / 8.3 | 1 / 437 |
| 860 | 3.4 / 7.4 | 8.9 / 15.1 | 5.3 / 9.6 | 92 / 339 |
| 1322 | 3.6 / 8.0 | 10.0 / 18.8 | 4.9 / 10.5 | 9 / 429 |
| 2326 | 2.1 / 3.5 | 4.4 / 9.4 | 2.6 / 4.6 | 0 / 438 |

At 520 m, placing moving parts (`rows`) alone took 3.7 ms on an ordinary step and 8.6 ms at the 95th percentile. Story work took 0.2 ms. At 860 m, 49 late callbacks followed a left eye and 6 followed a right eye. Selecting plants for the left eye took 1.3 ms against less than 0.1 for the right. Shadow selection also took 1.3 ms for plants.

A gap over 25 ms uses the same halfway point between one and two refreshes as `versus.mjs`. Gaps alone missed many long callbacks at 520 m. They also include time waiting on graphics and scheduling. I recommend measuring the placement code and plant selection separately, then checking the whole page. There is no change to ship from this comparison.
