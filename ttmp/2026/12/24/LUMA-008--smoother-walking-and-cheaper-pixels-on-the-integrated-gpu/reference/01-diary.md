---
Title: Diary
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
Summary: 'How finished pictures learned to move with the head and pixels became cheaper, step by step, with what went wrong.'
LastUpdated: 2026-12-24T10:57:29.497081963-05:00
WhatFor: 'Following the measurements and decisions behind the changes.'
WhenToUse: 'Before changing how pictures are shown, or when a measurement looks odd.'
---

# Diary

## Goal

Make walking through the VR worlds look smooth, and make each pixel cheaper, on a laptop without a separate graphics card.

## Step 1: Find out what is slow and what is wrong, and write the guide

Before changing anything I wanted two numbers: how far a point is from where it should be while somebody walks, and what each piece of the shaders costs. Both needed new tools, because the computer was busy with other work the whole time (load 20 to 32). The guide was written from these numbers and from a first version of the moving pictures.

### Prompt Context

**User prompt (verbatim):** "ok, create a new docmgr ticket to address performance. Create  a detailed analysis / design / implementation guide that is for a new intern, explaining all the parts of the system needed to understand what it is, with prose paragraphs and bullet point sand pseudocode and diagrams and api references and file references. It should be very clear and technical. Store in the ticket and the nupload to remarkable.

Then implement, ccommit at appropriate intervals and keep a detailed diary as you work (using the diary format from the skill)

Let me know when you need my personal feedback. 

w write a detailed project report for the obsidian vault as a deep dive technical analysis blog post using a textbook writing style (no analogies, see skill).      
 Commit and push the bsidian vault when done (go-go-parc vault).    when you are done"

**Assistant interpretation:** A ticket with guide and diary, then the two changes I had proposed before: smoother walking first, then cheaper pixels whose saving goes into sharpness. A report in the vault at the end.

**Inferred user intent:** Walking should feel good in the glasses, on this laptop.

### What I did

- `test/spot.js` stands anywhere in the long world and draws one eye, without the page. `test/parts.mjs` leaves out one piece of a shader after another. `test/shift.mjs` draws from A, shows from B, and compares with a real picture from B.
- A first version of the moving pictures in `luma/eyes.js`.
- The guide.

### Why

- Earlier (LUMA-007) I had been fooled twice by comparing whole runs. So all versions take turns in one browser now.

### What worked

- With one world and swapped programs, the times repeat to about 0.1 ms, even at a load of 28. At 520 m one eye takes 10.2 ms. Without `noise` it takes 7.0, without outlines, corners and strokes 8.1.
- The very first moved picture was right. Of the points nearer than 6 m, half were astray by 11.3 pixels after 7 cm of walking, and by 0.0 when moved.

### What didn't work

- `node test/parts.mjs` first built one whole world for each version. It ended with `page.evaluate: Target page, context or browser has been closed` after 110 s: my own time limit. Building one world takes 12 s at this load. Now there is one world, and `onBeforeCompile` with `customProgramCacheKey` changes the programs.
- The scene pass then seemed to take 48 ms. The chip ran out of work in the middle of a picture, and the waiting was counted. Keeping the next pictures queued brought it to 9.7 ms.
- At the first place that a tool visits, a picture still took 25 ms, whatever was left out. There were 3 million triangles in 842 orders, in place of 61,000 in 41. A place that is added puts its meshes into the scene in its first step, also when it sleeps. I feared the same in the real page and checked it (`scripts/01-is-anything-drawn-that-sleeps.mjs`): 38 places, none drawn while asleep. Only the tool was wrong.

### What I learned

- `noise()` alone is a third of the time. I had expected pen strokes to be the largest part.
- The difference of colors is a poor measure. After a pure turn, which was always correct, it is nearly as large as after a moved step, because fine strokes are drawn anew.

### What was tricky to build

- The third number of `gl_Position` for the sky. With an ordinary projection, near = 0 lies behind the far plane and is cut off. `w - 2 * .08 * near` is linear as well and never leaves the range.
- Floor against edge: both change their distance from one corner to the next. `near` changes evenly on a floor, so a limit on the jump of `near` tells them apart.

### What warrants a second pair of eyes

- The limit `.02 + .12 * here` in `nearest`. It was chosen by calculation, not by trying many values.

### What should be done in the future

- The dots in the shade on the ground stick to the display. See chapter 6 of the guide.

### Code review instructions

- `worlds/luma/eyes.js`: `carry()`, `this.warp`, `this.nearest`. Then `node test/shift.mjs out 520,860` in `worlds/`.

### Technical details

- Cost of `present()` for both eyes: 0.52 ms before, 1.01 ms now. Collecting the distances: 0.02 ms.

## Step 2: Move finished pictures with the head

The first version from step 1 went into the page, with a switch in the menu ("Smooth walking"), so that the wearer can compare. Pairs are now also drawn for the place where the head will be, and a turn of the body by 30 degrees no longer stretches the old picture.

### Prompt Context

**User prompt (verbatim):** see Step 1
**Assistant interpretation:** Chapter 5 of the guide.
**Inferred user intent:** Walking without stutter.
**Commit (code):** 62e19bf — "Move finished pictures with the head while walking, draw them for where it will be, and keep the old view until a turn is drawn"

### What I did

- `worlds/luma/eyes.js`: `carry()`, the grid, `nearest`, a pair that remembers eye, lens, distances and the direction of the body.
- `reverie/luma/pilot.ts`: `head(ahead, turn)` foresees the position from the real movement of the body (`going`) and of the head.
- `worlds/luma/world.ts`: `show()` presents the pair with the direction of the body it was drawn for.
- `test/shift.mjs` checks how far points are astray.

### Why

- `going` is measured from the positions before and after a step. The wanted speed would be wrong at a wall: the keys still say forward.

### What worked

- 19 combinations of place and movement: half of all points are astray by less than 0.1 pixels, and 95% of those nearer than 6 m by less than 1.

### What didn't work

- My first limit in the test (95% of all points within 2.5 pixels) failed: `520 m, aside 7 cm: points are astray by 2.9 pixels`. Those points are background right beside an edge. They are stretched on purpose. The limit is now 6 for all points and 1.5 for near ones.
- `error TS2451: Cannot redeclare block-scoped variable 'STILL'`. The page had one already.

### What I learned

- After a turn of the body the old picture was turned by 30 degrees, and most of the display showed its stretched edge for up to five refreshes. Nobody had complained, but it was easy to avoid: the old pair stays as it is until the new one is there.

### What was tricky to build

- While a menu is open, the page did not call `walk()`, so the last speed would have stayed in the prediction. Now it always calls `walk()`, with empty wishes if need be, and the body comes to a stop as usual.

### What warrants a second pair of eyes

- Whether 80 ms between the key and the turned view feels late. Before, something appeared at once, but it was mostly a stretched edge.

### What should be done in the future

- N/A

### Code review instructions

- `node test/shift.mjs`, `node test/eyes.mjs` in `worlds/`; `node --test 'test/*.test.ts'` in `reverie/luma/`.

### Technical details

- The body moves 2.3 cm per refresh at 1.4 m/s. The prediction is limited to 6 cm of head movement and ten degrees.

## Step 3: Marks that belong to the world, and cheaper pixels

The difference pictures of step 1 had shown dots that stick to the display. While removing them I looked for work in the shaders whose result nobody sees. One eye took 7.2 ms instead of 10.2 at 520 m, and 7.0 instead of 10.0 at 1322 m, before the last change (see the correction below the table).

### Prompt Context

**User prompt (verbatim):** see Step 1
**Assistant interpretation:** Chapters 6 and 7 of the guide.
**Inferred user intent:** A sharper picture on the same computer.

### What I did

- Library (`worlds/lib/stage.js`), same picture: no outline questions in the sky; hills, clouds, rock, trail, turning strokes, crossed strokes and lamps only where they can be seen.
- Two eyes only (`tailor()` in `worlds/luma/eyes.js`): noise from a table of 256 x 256 numbers; dark corners from a half-size picture of distances; lines, strokes and dots without `gl_FragCoord`.
- `Budget` has steps of 5%, and only the time of the graphics chip makes the picture smaller.

### Why

- `noise()` took 3.0 of 10.2 ms. A table lets the chip do the blending that the program did before.

### What worked

- `test/eyes.mjs` measures what slides over the world when the head turns (of 255): ink 0.90 to 0.62, manga 15.9 to 8.8, night 6.0 to 2.7, woodcut 13.3 to 5.0.
- The table saves 1.1 to 1.6 ms, the small picture of distances 0.3 ms.

### What didn't work

- A comment at the end of a replaced piece of code swallowed the rest of its line: `// after this many, all lamps are out this.pixel.value = ...`. Nothing failed, but `gap` and `perPixel` kept old values. I noticed it when I read the line. The pictures of that run were thrown away.
- I started the comparison of the book's 492 scenes twice by mistake. `ps -C node | grep pixels.mjs` found nothing, and I concluded that the first two runs had died. They were running: Node names its main thread `MainThread`, so `ps -C node` never finds it. For some minutes four runs shared two output files, and I had replaced the library folder below the first two. I stopped those two (by process id, after checking arguments and folder) and kept the clean pair. `pgrep -f` finds them. No result of the stopped runs was used.
- Leaving strokes out in the distance, my first idea for this ticket, is not worth it any more: with the table and without the second direction, finding strokes costs 0.0 to 0.4 ms in all.

### What I learned

- Measuring first changed the plan. I had promised cheaper strokes. The time was in the noise.

### What was tricky to build

- A derivative (`fwidth`) inside a branch is undefined, so `fwidth(vP.y * 3.)` is taken before the branch of the turf.
- The half-size picture keeps every second pixel. The place that is asked has to be moved to the middle of the pixel that was kept, or every slope would darken itself.

### What warrants a second pair of eyes

- The table repeats after 256 steps. For the finest pattern of the turf that is 20 m in one direction. I could not see it, but a wearer may.

### What should be done in the future

- At 860 m, triangles are now the largest part: 5.5 of 7.5 ms of the scene.

### Code review instructions

- `git diff` of `worlds/lib/stage.js`: each change must leave the picture as it was. `node test/pixels.mjs --old DIR …` compares.
- `TIES`, `CORNERS` and `NOISE` in `worlds/luma/eyes.js`.

### Technical details

| one eye, 1093 x 672, ms | 520 m | 860 m | 1322 m |
|---|---:|---:|---:|
| before | 10.2 | 13.2 | 10.0 |
| sky, hills, clouds | 9.7 | 13.5 | 9.0 |
| + table of noise, tied marks | 8.2 | 10.9 | 7.6 |
| + rock, trail, crossed strokes | 7.2 | 11.2 | 7.0 |
| + dark corners from half size | (6.9) | (10.9) | (7.1) |

**Correction.** The last row does not count. The run that gave it already contained the swallowed line described above, so `gap`, `perPixel` and `usual` were not set. The same holds for "0.3 ms" for the small picture of distances and "0.0 to 0.4 ms" for the strokes. They are measured again in step 4.

## Step 4: Measure every change by itself, in turns

I repeated the timing because the last row of the table in step 3 was invalid. Old and new now ran in turns, and the gain was much smaller than I had written: 7.8 to 6.7 ms at 520 m, not 10.2 to 6.9. The old number came from a time when the computer was busier. Switching each piece on and off then showed that two of my changes cost time and four did nothing. After repairing that, one eye takes 5.6 ms instead of 8.0.

### Prompt Context

**User prompt (verbatim):** "feel free to launch a codex agent with astra 6.3 xhigh to help you with performance work. they are pretty good at optimizing and figuring out things. Have them write reports as they go"
**Assistant interpretation:** Finish and commit this state, then start the second agent in a copy of its own, with a lock for everything that draws.
**Inferred user intent:** More speed than one agent alone finds.

### What I did

- `test/parts.mjs`: pieces that undo each skip (`rock_`, `trail_`, `hills_`, `ruled_`, `sky_`), `whole` (corners from the full picture) and `blind` (no distances are collected).
- `worlds/luma/eyes.js`: the grid of distances reads the small picture of distances.
- `worlds/lib/stage.js`: the loop over the lamps, the turf, the clouds and the turning strokes are the original again.

### What worked

Three rounds, old and new in turns, one eye at 1093 x 672, ms of the graphics chip:

| | old | new |
|---|---|---|
| 520 m | 8.4, 8.0, 7.6 | 5.6, 5.4, 5.8 |
| 860 m | 11.5, 10.6, 10.8 | 8.7, 8.8, 8.5 |
| 1322 m | 8.8, 7.7, 8.2 | 5.2, 5.7, 5.7 |
| 2326 m | 8.6, 7.9, 8.4 | 6.0, 5.5, 5.7 |

What each piece is worth, also in turns:

| Piece | saves |
|---|---:|
| Distances for the grid from the small picture | 0.7 to 1.0 |
| Noise from a table | 0.5 to 0.9 |
| The original loop over lamps instead of an early exit | 0.5 to 0.6 |
| Dark corners from the small picture (without the cost of making it) | 0.2 |
| Hills | 0.1 to 0.2 |
| Rock, trail, outlines in the sky | 0.1 each |
| Crossed strokes | 0.05 |

- All 492 scenes of the book, before this step: 475 the same, 0 different, 17 cannot be compared.

### What didn't work

- `if(float(i)>=burning)break;` in the loop over lamps. Up to 12 lamps burn there, and the exit seems to keep the compiler from unrolling the loop.
- Skipping turf (0.03 ms slower), near marks, turning strokes and clouds (no difference).
- "Collecting the distances takes 0.02 ms", as I wrote in step 1 and in the guide, was wrong. It took 0.7 to 1.0 ms. 49 questions for each corner went to a picture with 16 bytes for each pixel.

### What I learned

- A rule that I had written down myself (let versions take turns) is easy to break when each version is a new state of the files. A number from an hour ago is not a baseline.
- The time of single passes adds up to less than the whole. The difference was the hint.

### What was tricky to build

- The small picture holds every second pixel. Pixel m of it has its middle at 2m + 0.5 in the large one, so the place of a grid corner is shifted by a quarter before it is rounded.

### What warrants a second pair of eyes

- Why the loop with the early exit is slower. I did not look at what the compiler makes of it.

### What should be done in the future

- Lamps still cost 0.4 ms. They reach 4 m, so most of the picture does not need them.

### Code review instructions

- `ROUNDS=30 node test/parts.mjs whole,blind,rock_,trail_,hills_,ruled_,sky_ 2326 520 860 1322` in `worlds/`.

### Technical details

- Checks of this state: tsc clean, 30 and 19 unit tests, `eyes.mjs`, `shift.mjs "" 520,860,1500`, `pixels.mjs` with four scenes (3 the same, 1 cannot be compared).

## Step 5: The whole page, a second agent, two faults found in review, and a README

The savings for one eye had to show on the whole page, so I let the old and the new page walk in turns through the forest. Late refreshes went down, but less than the graphics chip had promised, because the processor is now the limit there. At the user's request a second agent (Codex with GPT-6.3-Astra) works on that part in its own copy of the project.

In between, two faults that a review of pull request 1 had found were fixed on `main`, and the project got a README with pictures.

### Prompt Context

**User prompt (verbatim):** "feel free to launch a codex agent with astra 6.3 xhigh to help you with performance work. they are pretty good at optimizing and figuring out things. Have them write reports as they go"

**User prompt (verbatim):** "address code review issues in https://github.com/wesen/2026-12-17--luma-linux/pull/1"

**User prompt (verbatim):** "(and push them straight to main, I just merged the PR)"

**User prompt (verbatim):** "add great nice README for new users nd developers"

**User prompt (verbatim):** "with screenshots and such"

**User prompt (verbatim):** "push the README to main once done"

**Assistant interpretation:** Let the second agent measure and propose, and check its changes here before they are taken over. Fix both findings with a test for each. Write one README that serves people who want to walk and people who want to change the code.

**Inferred user intent:** Smoother walking, and a project that others can find their way into.

### What I did

- Compared the whole page before and after at 860 m with `test/versus.mjs`, ten turns.
- Wrote a brief for the second agent, and a lock (`flock`) through which everything goes that draws or is timed.
- `TwoEyes.dispose()` gives back all pictures, shapes and materials of both eyes. On this branch it also covers the additional buffers of the moving pairs (93d6c2c).
- The journal can lead to a place in the other world: the address carries the goal, and is cleaned up after arriving.
- New tests: `test/release.mjs`, a trip through the journal in `test/journey.mjs note`, and a unit test in `wander.test.ts`.
- Wrote `README.md` and `test/pictures.mjs`, which takes its pictures.

### What worked

Both pages were open on a busy computer, 860 m:

| | Before | After |
|---|---:|---:|
| Late refreshes | 74.8 % | 64.4 % |
| Work of the page for each refresh | 19.4 ms | 18.6 ms |
| Longest gap | 75 ms | 68 ms |

- The release test failed on the old code (2 pictures and 1 shape more in each round) and passes now.
- The steps of the README for building and testing work in a fresh copy.

### What didn't work

- The walk through the first two thirds of the way ran into its limit of 50 s on the busy computer, at 903 m and at 2360 m. It has to be repeated in smaller parts.
- `test/page.mjs` failed once with the new version, because a photo was not saved within 5 s. A separate test saved photos after 1.0 to 1.5 s with the old and with the new page, so I found no fault in the new version. `page.mjs` itself has to pass before this version is installed.
- I started pictures for the README with a time limit that also counted the waiting for the lock. It ran out before the first picture.

### What I learned

- 16.7 ms is the time of a refresh, and the page alone works for longer than that in the forest. Making pixels cheaper cannot help further there.

### What was tricky to build

- A list of what has to be given back is easily incomplete. The test therefore counts what the renderer still holds after each round, instead of trusting the list.

### What warrants a second pair of eyes

- The second agent's change in `Scenery.sift`: rows of plants are only sent when the list has changed. That is right only as long as nothing except the hill and the swarm moves in place.

### What should be done in the future

- Check and take over the second agent's changes one by one. Then the journey in smaller parts, `page.mjs`, `memory.mjs`, and the installation.

### Code review instructions

- `node test/release.mjs` and `node test/journey.mjs web note` in `worlds/`.

### Technical details

- Fixes on `main`: 874a19c.

## Step 6: Take over the second agent's changes, and compare the whole page on a quiet computer

The second agent finished with eight reports and four small changes to two files. I read each change, looked for cases in which it would be wrong, took them over in two commits, and measured again myself.

With nothing else running, the effect of all performance work together became visible on the whole page: late refreshes went from 39.4 to 6.8 % in the meadow and from 43.5 to 13.8 % in the forest.

### Prompt Context

**User prompt (verbatim):** see step 5 (the second agent)

**Assistant interpretation:** Its results are proposals. Check them, then use them.

**Inferred user intent:** The fastest version that is still correct.

### What I did

- be78399: moving parts without temporary matrices and rows. 4b0064e: rows of plants only when the list has changed, and a cheaper distance. 2fc6ac6: its reports, scripts and raw results.
- Looked for everything that writes into a placed thing. Only `Swarm` and the hill do (`one.m.splice`), and both are excluded.
- `versus.mjs`, ten turns each: LUMA-007 against now at 860 m and 520 m, and only the second agent's part at 860 m.

### What worked

| Late refreshes | before | after | difference |
|---|---:|---:|---:|
| LUMA-007 → now, 860 m | 43.5 % | 13.8 % | -29.7 ± 5.5 |
| LUMA-007 → now, 520 m | 39.4 % | 6.8 % | -32.6 ± 6.3 |
| Second agent's part, 860 m | 22.9 % | 25.4 % | +2.4 ± 7.4 |

### What didn't work

- I had passed on the agent's first walking test (22 → 16 % and 51 → 46 % late) as a gain. Its own repetition and my test show that this is within the error. Corrected towards the user.
- The first build of the new page went into the wrong folder. The test pages need `web/*.html` and the build beside it, in `build/`.

### What I learned

- The state of the computer decides which part is the limit. The same comparison gave 75 → 64 % on the busy and 44 → 14 % on the quiet computer.
- The agent explained the 17 scenes of the book that I had only called "not comparable": 12 are meant to fail and fail with the same message, and 5 need `exact()` in both copies and then match.

### What was tricky to build

- Nothing new was built here. The risk is in the rule "a placed thing never changes its row". The guide now says so in chapter 7.8.

### What warrants a second pair of eyes

- `Scenery.sift` in `worlds/luma/vast.js`, the condition before the rows are written.

### What should be done in the future

- Measure with real head tracking.

### Code review instructions

- `git show be78399 4b0064e`, then `node ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/astra-copies.mjs` in `worlds/`.

### Technical details

- Types clean, 31 and 19 unit tests.
- The whole way in six parts (0 to 3750 m, two at a time), `journey.mjs note`, `release.mjs`, `page.mjs`: all pass. The six lands now choose 60 to 75 % sharpness by themselves.
- `memory.mjs`, 20 s of running, old and new in turns, while another program used about four of eight processor threads:

| | late, round 1 | late, round 2 | longest gap |
|---|---:|---:|---:|
| LUMA-007 | 272 of 908 | 311 of 866 | 83, 83 ms |
| now | 81 of 1115 | 205 of 976 | 50, 100 ms |

Fewer refreshes are late. The longest gap is not proven to be shorter.
- Installed with `node build.mjs` in `worlds/`.

## Step 7: Who needs how much of a moment, the processor or the graphics chip?

> **Correction:** the numbers of this step were measured while another program used about half of the processor. Step 9 has the numbers of a quiet computer, and other conclusions.

The user asked whether shadows are work for the processor, and how the time is divided now. There was no tool that answered this for the real page, so I wrote `worlds/test/split.mjs`. The answer: both are busy for half to three quarters of a moment, but in different refreshes, and each of them alone can make a refresh late.

### Prompt Context

**User prompt (verbatim):** "and yes to PR and MIT. and shadows are CPU side? what is the curernt split time budget CPU vs GPU"

**Assistant interpretation:** Push the branch, open the pull request, add the MIT license to main. Measure the present split.

**Inferred user intent:** To know what to improve next.

### What I did

- MIT license on `main` (724af0c), pull request 2.
- `node test/split.mjs PAGE 520 860 1322` at size .6, walking, 3840 x 1200, with a simulated head.

### What worked

Mean ms for one moment of the world, which has three refreshes and may take 50 ms:

| | processor | graphics chip |
|---|---:|---:|
| 520 m, load 8 to 12 | 36.0 | 26.5 |
| 520 m, load up to 30 | 51.0 | 32.4 |
| 860 m, load up to 15 | 33.3 | 36.5 |
| 1322 m, load up to 27 | 37.5 | 23.9 |

Mean ms for each refresh, of 16.7 (520 m is the first row above):

| | step | step + shadow | left eye | right eye |
|---|---:|---:|---:|---:|
| 520 m, processor | 11.1 | 18.4 | 12.0 | 9.2 |
| 520 m, graphics chip | 1.5 | 3.7 | 12.1 | 11.8 |
| 860 m, processor | 5.4 | 12.4 | 13.1 | 11.3 |
| 860 m, graphics chip | 1.5 | 4.6 | 17.6 | 15.9 |
| 1322 m, processor | 8.1 | 14.1 | 15.0 | 11.3 |
| 1322 m, graphics chip | 1.6 | 4.0 | 11.4 | 9.7 |

- Shadows, medians at 520, 860 and 1322 m: 6.5, 6.4 and 6.8 ms on the processor, 2.0, 3.0 and 1.8 ms on the graphics chip, in every second step. Asking for the shadow in each pixel comes on top and is part of the eyes.
- Cores in use: the page 0.6 to 0.8, Chrome's process for the graphics chip 0.4 to 0.5, which no timer inside the page shows.
- The graphics chip slept for 40 to 68 % of the time and ran at 850 to 900 MHz of 1300. No reason for throttling was reported.

### What didn't work

- The first run wanted all three places in one go and was cut off by its time limit after the first one.
- Its clock reading (482 MHz) was wrong, because the chip reports 0 while it sleeps. Now only readings above 0 count.

### What I learned

- A step leaves the graphics chip nearly idle, and an eye fills it. The work of a moment would fit, but it is spread unevenly over its three refreshes.

### What was tricky to build

- Timers of the graphics chip cannot be nested, and the page has its own. The tool switches those off, and alternates between timing the parts and timing whole refreshes.

### What warrants a second pair of eyes

- Times of the graphics chip include waiting for a late processor. On a quiet computer they are shorter.

### What should be done in the future

- Shadows of things that stand still could stay in the map between two updates. Animals could be drawn on top.
- Begin the left eye during the step, when the graphics chip has nothing to do.

### Code review instructions

- `node test/split.mjs web 860` in `worlds/`.

### Technical details

- Another program used about four of eight processor threads during all runs. The size .6 was fixed. The page chooses between .5 and .75 by itself.

## Step 8: What is a map of shadows made of, and could a compiler help?

> **Correction:** the numbers of this step were measured while another program used about half of the processor. Step 9 has the numbers of a quiet computer, and other conclusions.

The user asked whether the shadows could be optimized by compiling again while one walks. Before answering, I took the shadow step apart. Half of it is choosing what throws a shadow, and most of what is sent stands still. So there is something to compile, but it is the scene and not the shader.

### Prompt Context

**User prompt (verbatim):** "can the shadow computation somehow be optimized through the compiler, potentially using the compiler to recompile things dynamically as one moves through the world, based on what the best heuristics might be?"

**Assistant interpretation:** A question. Answer it with measurements, build nothing yet.

**Inferred user intent:** To find out whether the compiler toolkit can carry more of the work.

### What I did

- `scripts/02-what-a-shadow-costs-the-processor.mjs`: times choosing and sending for a map of shadows, with everything, only what stands still, only what moves, and nothing, in turns. Also counts the draw calls of an eye.

### What worked

Medians in ms on the processor, without the rest of the page:

| | choose | send all | send what stands still | send what moves | calls | triangles, all and moving |
|---|---:|---:|---:|---:|---:|---:|
| 520 m | 1.9 | 1.4 | 1.1 | 0.5 | 69 | 348k, 118k |
| 860 m | 1.8 | 1.6 | 1.6 | 0.3 | 88 | 491k, 0k |
| 1322 m | 1.5 | 1.3 | 1.2 | 0.2 | 72 | 188k, 0k |

- The left eye: 4.6 to 6.1 ms and 129 to 198 calls, of which choosing takes 1.1 to 1.5 ms.
- The sun stands still along 58 % of the way. Elsewhere it turns by at most 0.6 degrees per meter.
- Chrome offers `WEBGL_multi_draw` with `gl_DrawID` here, and `KHR_parallel_shader_compile`.

### What didn't work

- These times are about half of the 6.4 to 6.8 ms of step 7. There the page was walking with everything else going on. I have not found out where the other half comes from.

### What I learned

- All things that throw shadows share one program, which has nothing left to specialize.
- A kernel can already say whether it needs the time (`needs()`, used for the ground in `stage.js`). The same question decides which shadows can stay.

### What was tricky to build

- Animals are only sent again after they have moved, so the world has to take a step before each measurement.

### What warrants a second pair of eyes

- "Moves" means that a shape was written again within 14 steps. An animal that rests for longer counts as still.

### What should be done in the future

- Keep the map of still things, and draw the moving ones on top of a copy. The shadows of plants would then stop swaying, or sway in steps.
- Bundle the calls of the eyes with `WEBGL_multi_draw`.

### Code review instructions

- From `worlds/`: `node ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/02-what-a-shadow-costs-the-processor.mjs 520 860 1322`

### Technical details

- Load of the computer: 9 to 12, from another program.

## Step 9: Objects or flat arrays, and all numbers again on a quiet computer

The user asked whether a struct of arrays or an entity component system would help with the shadows. I tried it on the real plants. Flat arrays make the test itself 1.5 to 2 times as fast, but the test is only a small part of a shadow update.

The more important result was an accident. The other program had ended, and everything on the processor took a half to a third of the time measured before. Steps 7 and 8 had measured the load of the computer as much as our program.

### Prompt Context

**User prompt (verbatim):** "does ECS / struct of arrays / arrays of structs transformations help potentially for the shadow stuff?"

**Assistant interpretation:** A question. Answer it with an experiment on real data.

**Inferred user intent:** To find the change that is worth making.

### What I did

- `scripts/03-objects-or-arrays.mjs`: the choice of casters with lists of objects, with flat arrays, and with flat arrays ordered by squares of 12 m. All three choose the same plants. Also the matrix products of the animals' parts.
- Repeated script 02, now with choosing apart from switching to the map and clearing it, and repeated `split.mjs`.

### What worked

The test alone, mean ms, all plants once:

| | plants | objects | flat arrays | arrays in squares |
|---|---:|---:|---:|---:|
| 520 m | 3937 | 0.066 | 0.045 | 0.038 |
| 860 m | 4134 | 0.065 | 0.039 | 0.031 |
| 1322 m | 2832 | 0.040 | 0.027 | 0.022 |

One map of shadows on the processor, medians in ms, quiet computer (load 1):

| | choose | switch and clear | send all | send what moves |
|---|---:|---:|---:|---:|
| 520 m | 0.5 | 0.2 | 0.4 | 0.2 |
| 860 m | 0.5 | 0.2 | 0.6 | 0.1 |
| 1322 m | 0.5 | 0.2 | 0.5 | 0.1 |

One moment of the world in the walking page, size .6, mean ms of 50:

| | processor | graphics chip | late |
|---|---:|---:|---:|
| 520 m | 21.7 | 25.1 | 6 % |
| 860 m | 12.9 | 29.3 | 0 % |
| 1322 m | 16.6 | 25.9 | 1 % |

### What didn't work

- In step 8, "choosing" also contained switching to the map and clearing it, and the load of the computer. "Half of the work is choosing, 1.9 ms" was wrong. It is 0.5 ms.
- One flat array for the matrix products of animals was slower in my simple version (0.065 against 0.042 ms for 651 parts). Both are far below the time of a step, so the layout of matrices is not what makes animals expensive.

### What I learned

- On a quiet computer the graphics chip is the limit, and the processor has half of its time or more left. On a busy one it is the other way round.
- Write down the load beside each number, and do not plan work for the processor from numbers of a busy computer.

### What was tricky to build

- Nothing.

### What warrants a second pair of eyes

- In the walking page a map of shadows still takes 2.8 to 4.7 ms, not 1.1 to 1.3. The page also sends moved animals then, but I have not measured whether that explains it.

### What should be done in the future

- Keeping the map of still things would save about 0.3 to 0.5 ms of sending on the processor in every second step, and part of 1.7 to 2.3 ms on the graphics chip. That is less urgent than step 8 suggests.
- Flat arrays become worthwhile when choosing moves to another core, because arrays can be shared and objects cannot.

### Code review instructions

- From `worlds/`: `node ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/03-objects-or-arrays.mjs 520 860 1322`

### Technical details

- The clock of the browser has steps of 0.1 ms. The test alone was repeated five times per reading.

## Step 10: Collect everything about shadows in a report, and close the gaps

The user asked for a report about the shadows. Writing it showed which statements had no measurement behind them, so I measured those first. The report is in the vault: `Projects/2026/12/24/PROJECT REPORT - LUMA-008 - What the shadows of a walkable world cost.md`.

### Prompt Context

**User prompt (verbatim):** "ok,  write a detailed project report for the obsidian vault as a deep dive technical analysis blog post using a textbook writing style (no analogies, see skill).      
 Commit and push the bsidian vault when done (go-go-parc vault) about all the shadow stuff, so we can keep the value of all our hardwork, and use diagrams / screenshots appropriately ."

**Assistant interpretation:** One report about how shadows work, what they cost, and which ideas were tested, with pictures.

**Inferred user intent:** That nobody has to find all this out again.

### What I did

- `scripts/04-why-shadows-take-longer-in-the-game.mjs`: the same map without pauses, at the pace of the game, with the processor kept awake, and with eyes drawn between. Also the time of still and moving things on the graphics chip.
- `scripts/05-pictures-of-shadows.mjs`, `scripts/06-figures-about-shadows.py`: the figures.
- `scripts/07-does-flat-ground-shade-itself.mjs`: the tolerance under a low sun.

### What worked

One map on the processor, medians in ms, first and second run:

| | 520 m | 860 m | 1322 m |
|---|---:|---:|---:|
| without a pause | 1.2, 1.2 | 1.2, 1.1 | 1.0, 1.1 |
| at the pace of the game | 2.5, 2.3 | 2.1, 2.1 | 2.2, 1.5 |
| the same, processor kept awake | 1.1, 1.1 | 1.1, 1.0 | 1.0, 1.1 |
| with eyes and showing between | 1.8, 2.7 | 2.3, 1.9 | 2.3, 2.0 |

The graphics chip, second run: everything 1.34, 1.89, 1.29 ms. Only moving things 0.29, 0.10, 0.11 ms.

### What didn't work

- The first version of script 07 changed `settings.shadows`, which is not read again. All tolerances gave the same numbers. Now it sets the number of the shader, and a tolerance of 0 serves as a control.
- I suspected that the test had missed moving animals in the desert, because the drifting ones were marked as still. They are planted like flowers and only sway. The marks were right. The scripts now also check for swarms. There were none at the three places.

### What I learned

- Step 9 assumed that the page takes longer because it also sends moved animals. The loop sends them too. The pauses explain about half of the difference.
- The largest moving shadow in the meadow belongs to the wheel of the village, not to an animal.
- With the sun at 7 degrees, open ground gets about 1 of 255 levels too dark, since the tolerance was worked out for a smaller map and a higher sun.
- With the sun below 28.6 degrees, the near plane of its camera cuts off the edge of the map.

### What was tricky to build

- An empty map and a very distant surface look the same in a picture. Moving the near plane back told them apart.

### What warrants a second pair of eyes

- "The processor rests" is an explanation that fits. The clock was not recorded.

### What should be done in the future

- Look at sunrise with a tolerance of 0.28 m, also behind thin things.
- Find the rest of the difference between the loop and the game.

### Code review instructions

- From `worlds/`: `node ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/04-why-shadows-take-longer-in-the-game.mjs 520 860 1322`

### Technical details

- Load of the computer: 1 to 2.6. Driver `intel_pstate`, governor `powersave`, 0.4 to 4.7 GHz.

## Step 11: What else could be saved? Most of the right eye

The user asked what else could be done for the performance. I tested two ideas before answering. The left eye's picture already contains 96 to 98 % of what the right eye shows. Compiled tables for the animals (chapter 20 of the book) would reach at most a third of their step.

### Prompt Context

**User prompt (verbatim):** "this is the book repository. what else for performance?"

**Assistant interpretation:** Name the next steps for the performance, with evidence.

**Inferred user intent:** To decide what to build next.

### What I did

- `scripts/08-what-else-could-be-saved.mjs`: moves each pixel of the right eye to where the left eye sees the same point (by `ipd / distance`), and compares distances and finished colors. Also times an eye and its first round of distances, and divides a step of the animals.

### What worked

| Ink look, 1312 x 806 | 520 m | 860 m | 1322 m |
|---|---:|---:|---:|
| Pixels of the right eye that the left one has (distances within 1 %) | 97.5 % | 95.8 % | 98.4 % |
| Their colors, moved: mean difference of 255 | 1.7 | 2.1 | 0.9 |
| Clearly different (more than 12) | 2.5 % | 3.7 % | 1.9 % |
| Control, not moved: clearly different | 11.8 % | 19.9 % | 9.1 % |
| Control, moved the wrong way: clearly different | 16.2 % | 27.8 % | 12.3 % |
| One eye, graphics chip | 7.6 ms | 10.4 ms | 6.9 ms |
| Its first round of distances | 0.8 ms | 1.7 ms | 1.0 ms |
| Lower limit if only missing pixels are colored | 1.0 ms | 2.1 ms | 1.1 ms |

A step at 520 m in a loop, 2.36 ms: placing parts 0.99, rules of the animals about 0.8, live settings 0.29.

### What didn't work

- The second run was made while another program was busy (load up to 13). Its colors count, its times do not. The times above are from the first run.

### What I learned

- Coloring the right eye again is mostly repeated work. This is the largest saving that is left.
- Tables speed up rules, not the placing of parts. For this world they help less than I had suggested.

### What was tricky to build

- Equal distances alone prove little: flat ground and sky pass that test without being moved. Hence the comparison of colors, with two controls.

### What warrants a second pair of eyes

- The lower limit leaves out moving the pixels, finding the gaps, and all passes that work on whole pictures.

### What should be done in the future

- Build it behind a switch, and compare both eyes with truly drawn ones in all looks. Glass and light beams do not write distances and need care.

### Code review instructions

- From `worlds/`: `node ../ttmp/2026/12/24/LUMA-008--smoother-walking-and-cheaper-pixels-on-the-integrated-gpu/scripts/08-what-else-could-be-saved.mjs 520 860 1322`

### Technical details

- Eye distance 63 mm. At 10 m a point is about 0.36 degrees apart in the two pictures.

**Correction, LUMA-009:** the lower limit of 1.0 / 2.1 / 1.1 ms for a reused right eye in step 11 is wrong. It counted everything except the first round of distances as coloring, but triangles and outlines are a large part of it. Built and measured, the right eye takes 40 to 55 % of its time, not 13 to 20 %.
