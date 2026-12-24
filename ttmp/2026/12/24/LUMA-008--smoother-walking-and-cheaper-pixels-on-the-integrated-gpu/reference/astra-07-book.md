---
Title: Checking the book pictures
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
Summary: 'Of 492 scenes, 480 matched including follow-up checks and 12 produced the same errors. The timed flight scene differed until the terrain was held equal.'
LastUpdated: 2026-12-24T10:57:29.497081963-05:00
WhatFor: 'Following the measurements and decisions behind the changes.'
WhenToUse: 'Before changing how pictures are shown, or when a measurement looks odd.'
---

# Checking the book pictures

In the commands, `$OLD` is a folder with `lib/` and `vendor/` of the original library, and `$BOOK` is `src/demos` of the book. Neither is part of this repository.

**The ordinary batch test returned failure.** It found 474 matches, one difference and 17 skips in 492 scenes. The difference was flight.js. With equally complete terrain it matched both baselines byte for byte. Five skipped shared scenes matched in a separate check and 12 invalid examples had identical errors. This accounts for all 492 scenes. The raw results are in [astra-runs.log](../scripts/astra-runs.log).

Did the two changes to `worlds/lib/stage.js` change a book picture? I ran the existing pixel test under the lock. The ticket script `scripts/astra-book.sh` checks groups of 32, releasing the lock for each group. At about 18 minutes for two halves in sequence, 32 scenes take about 70 seconds, leaving room inside the two-minute limit. A group that hits the 110 s timeout is split. I repeated the first group because it began before the stage edits.

```sh
cd worlds
bash ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-book.sh
flock /tmp/worlds-gpu.lock timeout 110s node test/pixels.mjs --old $OLD scenes/*.js
flock /tmp/worlds-gpu.lock timeout 110s bash -c 'files=($BOOK/*.js); exec node test/pixels.mjs --old $OLD "${files[@]:0:32}"'
```

The quick set gave three matches and one skipped shared scene both times. The first group gave 29 matches and three invalid examples both times. The normal test counts a pixel when any color channel differs by more than two levels and allows 0.002% of the picture to differ.

### What went wrong with flight.js

This endless terrain builds as much as fits into a time budget. The initial comparison differed. I used the existing SELF mode, repeated the cross-version test, then used `scripts/astra-tiles.mjs` to let both copies finish the requested tiles. It changes only the test page's tile time budget. Both versions finished 360 tiles and had zero waiting. `--base` serves the unedited stage from 2963983 with the current draw order. The other run uses the older book and the usual comparison order.

| Test | Before | After | Difference |
|---|---|---|---:|
| Ordinary, first | Old book | Edited | 3.6167% |
| Ordinary, control | Old book | Old book | 6.3561% |
| Ordinary, repeat | Old book | Edited | Pass |
| Ordinary, repeated 32-scene batch | Old book | Edited | 0.6102% |
| All tiles | 2963983 | Edited | 0 changed bytes |
| All tiles | Old book | Edited | 0 changed bytes |


```sh
cd worlds
flock /tmp/worlds-gpu.lock timeout 110s env SELF=1 node test/pixels.mjs --old $OLD $BOOK/flight.js
flock /tmp/worlds-gpu.lock timeout 110s node test/pixels.mjs --old $OLD $BOOK/flight.js
flock /tmp/worlds-gpu.lock timeout 110s bash -c 'files=($BOOK/*.js); exec node test/pixels.mjs --old $OLD "${files[@]:128:32}"'
flock /tmp/worlds-gpu.lock timeout 110s node ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-tiles.mjs --base $BOOK/flight.js
flock /tmp/worlds-gpu.lock timeout 110s node ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-tiles.mjs $OLD $BOOK/flight.js
```

### Shared scenes

The two copies of `lib/exact.js` have identical source but distinct function identities. A probe showed that calling one copy's `exact()` makes only its own `isExact()` true. For the five shared programs I prefixed temporary copies with `exact()` so each library installs its own functions before building. All five matched. The local garden23-1 file is identical to the book example. No demo or library math was edited.

```sh
cd worlds
mkdir -p ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-shared
for scene in $BOOK/*23*.js; do
  { printf 'exact()\n'; cat "$scene"; } > "../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-shared/$(basename "$scene")"
done
flock /tmp/worlds-gpu.lock timeout 110s node test/pixels.mjs --old $OLD ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-shared/*.js
```


### Scenes with errors

The 12 programs named bench, broken, fault and mistake, each numbered 1 to 3, produced the same errors with the old library alone. I compared the skipped lines verbatim. There is no image for any of them.

```sh
cd worlds
flock /tmp/worlds-gpu.lock timeout 110s env SELF=1 node test/pixels.mjs --old $OLD $BOOK/{bench,broken,fault,mistake}-{1,2,3}.js
```

