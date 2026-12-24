---
Title: Diary
Ticket: LUMA-009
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
Summary: 'How the right eye learned to take its picture from the left one: a first version that saved nothing, why, and the one that halves its time.'
LastUpdated: 2026-12-24T14:58:33.832715222-05:00
WhatFor: 'Following the decisions behind the reuse, and what was measured under which conditions.'
WhenToUse: 'Before changing how an eye is drawn, or when the right eye looks wrong.'
---

# Diary

## Goal

Draw the right eye mostly from the left eye's finished picture, and use the time that this saves.

## Step 1: A first version that is right and saves almost nothing

The surface shader looked its own point up in the left picture and stopped there if it found it. The picture was excellent. The time was not: the scene fell from 5.4 to 3.8 ms for the right eye, and the left eye became 1 ms slower.

### Prompt Context

**User prompt (verbatim):** "so wait how would we reuse that? is that pixels n the distance that are the same?" and, after the explanation and the question whether to build it on a new branch: "yes"

**Assistant interpretation:** Build the reuse of the left eye's picture for the right eye on a new branch, with a switch in the menu.

**Inferred user intent:** Free graphics time, for a sharper or smoother picture.

### What I did

- Branch `luma-009-right-eye-from-left`, on top of `luma-008-performance`.
- `TwoEyes.tailor()` put a lookup at the start of the surface shader and moved all derivatives before it.
- `worlds/test/lend.mjs`: compares the right eye with a truly drawn one, checks that the left eye is unchanged to the bit, and times both in turns.

### Why

The shader knows the exact place of its pixel in the world, so no extra pass seemed necessary.

### What worked

- 0.37 % (520 m) and 0.39 % (860 m) of the right eye's pixels clearly different (more than 12 of 255). Control, the left picture in its place: 17.7 % and 26.6 %.

### What didn't work

- My estimate in LUMA-008 step 11, "1.0 to 2.1 ms at best", was wrong. It counted everything except the first round of distances as coloring.
- My first explanation was wrong as well. I thought that pixels are shaded in groups, and one gap makes the whole group slow. With a lookup that always succeeds, the scene took the same time (6.4 against 6.6 ms).

### What I learned

- `scripts/01-what-is-in-an-eye.mjs`, 520 m, solid things of the right eye: all worked out 4.0 ms, lookup 3.35, one plain color 3.1, every pixel rejected 2.5. Most of it is triangles. Outlines take another 2.3 ms, and this version did not touch them.

### What was tricky to build

- After an early `return`, derivatives of the neighboring pixels are undefined. `dFdx` and `fwidth` had to come first.

### What warrants a second pair of eyes

- Nothing remains of this version.

### What should be done in the future

- N/A

### Code review instructions

- N/A, it was replaced in step 2.

### Technical details

- Shift in drawn pixels: `ipd * h / (2 * tall) / z`, 87.7 / z at 1312 x 806. It is always along the row, because both cameras point in the same direction.

## Step 2: One pass over the whole picture, and no distant geometry

The left picture is now taken after its outlines are drawn, by one pass over the whole picture. What is taken gets a depth a little in front of its surface, so the chip leaves the surface out. That alone was still not enough, because all triangles went through the chip twice. So the right eye now draws only what stands within 40 m. Farther away the shift is 2.2 pixels or less, and the left picture is enough.

### Prompt Context

**User prompt (verbatim):** "what's this patching about? this LEFT TAKES TAKEN etc...? or what does it do? (n eyes.js)" (while this was being built)

**Assistant interpretation:** Explain the text replacements in the shader.

**Inferred user intent:** To understand and judge the code.

### What I did

- `worlds/luma/eyes.js`: `TAKE` (the pass), `buffers()`, `colored()`, `only()`, `copy()`, `closer()`. The patches of the surface shader are gone. One line in the shader of the pen remains (`TAKEN`).
- `worlds/lib/stage.js`: `hidden()` makes a hidden picture, `buffers(w, h)` can be overridden, `lent` leaves out the glow. The book's pictures are not affected by these three.
- `worlds/luma/vast.js`: plants also end at the camera of `closer()`.
- Menu: "Right eye: from the left / drawn alone".

### What worked

| Same run, 1312 x 806, ink | 520 m | 860 m | 1322 m |
|---|---:|---:|---:|
| Right eye, drawn alone | 10.62 ms | 31.55 ms | 12.95 ms |
| Right eye, from the left | 5.00 ms | 12.47 ms | 7.16 ms |
| Left eye, drawn alone / keeping its colors | 11.65 / 10.96 | 31.90 / 29.83 | 12.47 / 12.83 |
| Pixels of the right eye clearly different | 1.80 % | 2.54 % | 1.33 % |

- The computer was busy (load 10 to 13), and the chip ran at about half its speed at 860 m. Compare within a column only.
- `test/eyes.mjs` passes: balls at 1, 2, 4 and 60 m are where they should be, also with a tilted head over water. `test/release.mjs`: 0 of 19 own things left after a stage is thrown away.
- 2300 m: ink 0.33 %, paint 0.09 %, manga 2.65 %, woodcut 6.72 %, night 11.54 %. In the last two only the fine grain differs, which I checked by eye.

### What didn't work

- At first nothing was taken: Three.js multiplies the clear color by its alpha, and I had asked for gray with alpha 0. The marker picture was black, which meant "light everywhere".
- The pass alone did not shorten the scene (4.44 to 4.31 ms). `scripts/02-steps-of-the-right-eye.mjs` at 860 m: distances 2.3, taking 1.7, solid things 4.4, or 2.75 if no pixel may pass.
- My search for distant things began at the background and stopped at the first match. A thin bush at about 40 m lost its branches. Now every possible shift is asked, the nearest thing first.
- The first limit of 40 m had no effect on plants, because `vast.js` chooses them itself.

### What I learned

- Triangles are the largest cost of an eye now, not pixels.

### What was tricky to build

- A depth cannot be read and written in the same pass. So the first round of distances goes into a picture of its own (`touched`), and `TAKE` writes the depths into the real one.
- Light, glass and motes float in front of what is behind them. Where they are in either picture, the color from before they were drawn is taken, and the right eye draws its own over it.
- A strip that something near hides from the left eye has no source if it shows something farther away than 40 m. It is filled with its neighborhood, turned over, so that no streaks appear.

### What warrants a second pair of eyes

- The strips beside things that are very near, with distant land behind them. Only the right eye sees them.
- Opal and film change with the direction of view. They are now the same for both eyes.

### What should be done in the future

- Look at it in the glasses.
- The left eye is the longest job now. Its triangles are drawn twice.

### Code review instructions

- Start at the comment above `TAKE` in `worlds/luma/eyes.js`, then `colored()`.
- From `worlds/`: `node test/lend.mjs --pictures /tmp/lend 520`

### Technical details

- Additional memory at this size: about 55 MB of pictures (52 bytes for each pixel).

## Step 3: Use the time that was saved

A faster right eye does not help by itself. Each refresh does one job, and the left eye is still the longest one: 78.9 % late refreshes before and after, on a very busy computer. So the next moment of the world is now moved in the same refresh as the right eye, where both fit. A moment then takes two refreshes in place of three.

### Prompt Context

**User prompt (verbatim):** See step 1.

**Assistant interpretation:** The saved time should be something the wearer notices.

**Inferred user intent:** A smoother world.

### What I did

- `worlds/luma/turns.ts`: `refresh()` gives all jobs of a refresh, `judge()` decides once a second, `ahead` is 1.5 refreshes in place of 2 for a quick pair.
- `worlds/luma/world.ts`: the two eyes have separate stopwatches. The average of both would have made the automatic sharpness too high for the left one.
- `reverie/luma/stopwatch.ts`: `slow`, the time that a fifth of all runs exceed, since steps with and without shadows differ a lot.
- `test/versus.mjs` counts moments per second, and `QUICK=1` forces the quick schedule.

### What worked

- 33 unit tests pass. New: no moment is skipped or drawn twice, a failed try leads to a longer wait, and a quick pair is wrong by half a refresh at most.
- 1322 m at load 12 to 17, forced: 9.9 to 13.7 moments per second, but 71 to 79 % late refreshes.

### What didn't work

- The computer has not been quiet since. How often the quick schedule fits on a quiet one is not measured.

### What I learned

- Time that is saved in one job is only worth something if the schedule can use it.

### What was tricky to build

- Changing the schedule in the middle of a moment. `refresh()` only ever adds a step after a right eye, so the order of jobs never changes.

### What warrants a second pair of eyes

- The limits in `judge()`: on below 80 % of a refresh, off above 95 % or when more than 8 % of the refreshes are missed.

### What should be done in the future

- Measure on a quiet computer and with real head tracking.

### Code review instructions

- From `worlds/`: `pnpm test`

### Technical details

- Quick: `left`, `right+step`, `left`, … Slow: `step`, `left`, `right`, …

## Step 4: Three levels in place of two, and what the page gains

Forcing the next moment into every refresh of the right eye made the meadow worse: steps with new shadows are too long for it. So there is now a level in between, where only steps without shadows join the right eye.

### Prompt Context

**User prompt (verbatim):** See step 1.

**Assistant interpretation:** The time saved should help everywhere, not only where the world is light.

**Inferred user intent:** A smoother world without more late pictures.

### What I did

- `Turns.level`: 0 never, 1 only without new shadows, 2 always. `judge()` goes up or down by one level at a time.
- `scripts/04-does-it-choose-well.mjs` prints what the page chooses by itself.
- Ran the whole way (3 parts), the page of the six lands, and the test of notes and journal.

### What worked

| Old page / new page, in turns, sharpness .5 | Load | Late refreshes | Moments per second |
|---|---:|---:|---:|
| 1322 m, level 2 | 19 | 2.4 / 3.5 % (+1.1 ± 3.1) | 19.4 / 28.9 |
| 520 m, level 2 | 12 | 2.7 / 11.6 % (+9.0 ± 2.7) | 19.6 / 26.5 |
| 860 m, level 2 | 14 | 67.6 / 77.6 % (+10.0 ± 10.2) | 10.1 / 13.6 |
| 520 m, level 1 | 5 | 62.2 / 52.3 % (-9.9 ± 4.7) | 11.9 / 15.5 |

- Processor, middle of 15 runs: right eye 2.2 in place of 1.9 ms (520 m) and 2.2 in place of 2.6 ms (860 m). The second selection of plants costs about .3 ms.
- All page tests passed with the state before the three levels. The levels themselves are covered by unit tests (34 pass) and by the runs of script 04.

### What didn't work

- **Left to itself, the page never left level 0** in 30 s at 1322 m and 26 s at 520 m. It asks for 96 % of the refreshes in time, and it got 75 to 95 %. The computer was shared with other programs, and I could not test it on a quiet one.

### What I learned

- The numbers in the four rows come from different minutes with different load. Compare within a row only.

### What was tricky to build

- `ahead` has to be known when the left eye is drawn, before the step that follows. It depends on whether the next moment has shadows.

### What warrants a second pair of eyes

- Whether 96 % is too strict. A page that is late for other reasons never gets to try.

### What should be done in the future

- Run script 04 on a quiet computer and with the glasses.

### Code review instructions

- `worlds/luma/turns.ts`, then the two tests about turns in `worlds/test/input.test.ts`.

### Technical details

- From `worlds/`: `QUICK=1 node test/versus.mjs old new 520 7`
