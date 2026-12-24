---
Title: Diary
Ticket: LUMA-007
Status: active
Topics:
    - rendering
    - stereoscopy
DocType: reference
Intent: long-term
Owners: []
RelatedFiles: []
ExternalSources: []
Summary: "How the long world was planned, built, told, heard and made fast, step by step, with what went wrong."
LastUpdated: 2026-12-24T01:00:53.851790906-05:00
WhatFor: "Following the decisions and failures behind the long world."
WhenToUse: "Before changing the long world, or when something in it looks odd."
---

# Diary

## Goal

Replace the six small lands as the main world of the VR game by one large, planned world that tells something, while the six lands stay reachable.

## Step 1: Plan a valley and build an engine that only keeps the surroundings

The library can grow a land around the wearer, but earlier measurements (LUMA-006, script 02) showed single steps of up to 101 ms. I therefore planned the whole valley as functions of place, and wrote an engine in which plants are prepared once and only the squares near the wearer exist.

### Prompt Context

**User prompt (verbatim):** "ok, i want a huge planned out world then, with narrative, with emotion, with contrast, with interest, alive, breathing, fully awakened to the beauty of it all"

**Assistant interpretation:** One continuous world with a planned order of places and a story, instead of six separate lands or random ones.

**Inferred user intent:** To be moved by walking through it. The earlier limits still hold: wander, take photos, write notes, no puzzles.

**Commits (code):** e1ba546, dfcaa1d, 12448df, 42a37cf

### What I did

- `worlds/luma/valley.js`: twelve parts, a smooth way of 3,670 m, heights on a grid of 1 m, and light, mist and hour as functions of the place.
- `worlds/luma/vast.js`: `weld()`, `Scenery`, `Ground`, `Vast`. Plants are one surface each, in three forms. Squares of land and plants are made in small pieces after a picture is out.
- `worlds/test/vast.mjs` draws places of the way and measures one step and one picture.

### Why

- A planned way allows contrast: quiet parts, one dark part, and the bright one after it.
- Welding turns hundreds of orders to the graphics chip into one per kind and form.

### What worked

- The longest piece of new land takes 5 ms instead of 27 ms after the work was cut into smaller slices and all colors were prepared at the start.

### What didn't work

- My list of all plants failed for every kind with `part() has no .space`. The library's parts answer unknown names with an error, so a size has to be measured from the welded surface instead.
- One kind came out empty, and the error did not say which: `TypeError: Cannot read properties of undefined (reading 'triangles')`. It was the water lily. It grows only where there is water, and I had prepared it on dry ground. It is now prepared over water, and an empty kind is named in the error.
- `TypeError: Cannot read properties of undefined (reading 'elements')`: my field `held` was already a field of the library's stage. The names that are taken are listed in the guide.
- The first version drew 4.2 million triangles in the forest. Firm limits for each form (dfcaa1d) brought that to 835,000.

### What I learned

- The renderer looks at every direct child of `stage.copies`. A group in there is an error, so all meshes are children of that one group.

### What was tricky to build

- Feet, drawn ground and plants must agree on the height. All of them read the same grid with the same two triangles per cell.

### What warrants a second pair of eyes

- `planned()` in `valley.js`: the lane along the way must never be under water, and the walls must not cross the way at the bends.

### What should be done in the future

- Leave the plan open for side valleys. Today there is one way.

### Code review instructions

- Start with `CHAPTERS` and `planned()`, then `Scenery.plant()` and `Scenery.sift()`. Run `node --test test/valley.test.ts`.

### Technical details

- Layers: small plants up to 44 m, middle 95 m, large 190 m. Ground: cells of 1 m up to 62 m, cells of 4 m up to 250 m.

## Step 2: Write the story as rules, and fill the world

The story is a class without graphics or sound, so that whole journeys can be walked in a test at two speeds. After that the world got its places, single things, notes of those who went ahead, old footprints, a horizon that changes, 900 small lights, and a giant that is a hill on the horizon.

### Prompt Context

**User prompt (verbatim):** See Step 1.

**Commits (code):** 40ac7ae, d4468d7

### What I did

- `worlds/luma/story.ts`: the phases asleep, leads, out, again and morning.
- `worlds/luma/cast.js`: 58 kinds, 51 single things, 36 places, eleven notes under cairns.
- `Swarm` and `Hill` in `vast.js`, footprints in the ground shader.

### Why

- One companion, one loss, one return. Everything else is there to be found or passed by.

### What worked

- Tests walk the whole way at 1.4 and 4.2 m/s and check that everything happens once and in order.

### What didn't work

- Four of six tests of the story passed at first. The small one did not notice a wearer at exactly 2.6 m, and in one place it fell 30 m behind.
- `SyntaxError: Unexpected identifier 'rows'` in `test/vast.mjs`: a missing semicolon.
- The edge of the trail looked ragged. Its bumps were 43 cm wide, and at a flat angle that became a saw. The long world now uses longer and softer ones.

### What was tricky to build

- The change to the ground shader must not touch the book's scenes. It is active only where the long world sends a value above 50, and `test/pixels.mjs` compared 16 scenes: 16 the same, 0 different.

### What warrants a second pair of eyes

- `clear()` in `cast.js`. A place without a `room` gets plants inside of it.

### Code review instructions

- `node --test test/story.test.ts`, then read `PLACES` from top to bottom. It is in the order of the way.

## Step 3: Put it into the page

The page knew only six lands. It now works with a `Realm` and a `Land` (`realm.ts`), and both worlds implement them. The html decides which one is shown.

### Prompt Context

**User prompt (verbatim):** "hello?" (after an interruption; the request of Step 1 went on)

**Commit (code):** f9de267

### What I did

- `realm.ts`, `six.ts`, `long.ts`, `lettering.ts`, and a generalized `world.ts`.
- The world is prepared in slices of 24 ms per refresh behind a title, so the head stays tracked meanwhile.
- The place is remembered. The menu goes to every part and to the other world.

### What worked

- Opening takes 11 to 15 seconds on this computer.

### What didn't work

- The first drawn picture contained every plant once, 3.4 to 3.8 million triangles, because all surfaces have to reach the graphics chip. It happens in the dark before the title fades.

### What warrants a second pair of eyes

- `status.busy` and the slices in `spare()`: they decide how smooth walking is.

## Step 4: Sound, speed, and the scenes as a wearer meets them

Walking was too slow in the forest and the basin (37 to 43 pictures a second in the first measurement, which Step 6 shows to be misleading). Most of the time went into plants that carried far more detail than the display can show. While looking at the story's scenes for the first time I also found two that a wearer would have missed.

### Prompt Context

**User prompt (verbatim):** See Step 1.

**Commit (code):** 9206a46

### What I did

- `worlds/luma/sound.ts` with everything made from tones and noise, and `test/sound.mjs`, which renders the journey into a file.
- `aim()` in `Vast`: three.js no longer asks every mesh for its place before each picture. Nothing here moves by the matrix of its mesh.
- `weld()` rewritten: frames stay whole, small pieces become fewer and larger, corners that share a dot are merged.
- `test/forms.mjs`, `test/costs.mjs`, and walking with pictures on cue in `test/visit.mjs`.
- The giant moved to the water's edge ahead of the way, beside the sun. The dark scene goes on for whoever stands still. "You were never alone." waits for the thousand.

### Why

- Three trees near the wearer had about 123,000 triangles each, out of 767,000 in the picture. The profiler showed 6 to 7.5% of all time in three.js' `updateMatrixWorld`.

### What worked

- At 860 m the graphics chip went from 14.8 to 11.0 ms per eye. These two were measured at different times. Step 6 repeats the comparison in turn: 11.8 and 10.6 ms.

### What didn't work

- `fine(kit.elder(…), .3 * d)` with a lower value for the near form changed nothing: 370,000 triangles before and after. Leaves in clusters (`melt`) ignore the detail setting.
- Merging corners on a grid alone destroyed thin leaves and twigs. Ferns and candle plants lost nearly everything between two cells. A piece now has to keep 60% of its area.
- Thinning at random left floating branches, bare distant trees that grew leaves when one came near, and flowers without petals.
- My first pictures of the comparison were empty. A new stage draws nothing in its first picture.
- The first render of the sound failed its own test: the dark was as loud as the rest (−17.9 dB). Step notes, harp, choir and sea were turned down.
- Starting at 2,624 m skipped the dark scene, because `Story.place()` counts that place as "after". The scene itself needs a start before 2,620 m.
- Two new tests failed because of the tests themselves: a wrong index for the bloom, and an event that had already happened.

### What I learned

- Each form has to be looked at next to the others. Numbers of triangles did not show any of these faults.

### What was tricky to build

- Which pieces may go? Names help only a little. The rule that works: whatever carries a piece of its own kind is a frame, and what sits on a removed piece goes with it.

### What warrants a second pair of eyes

- The five rules in `weld()` and their constants. They were set by looking at 21 kinds.
- The sound. Levels were measured, nobody has listened.

### What should be done in the future

- The basin at 2,326 m is the slowest place left (51 pictures a second in one run).

### Code review instructions

- `node test/forms.mjs /tmp/forms fern candles fan elder oldtree`, then look at the pictures.
- `STILL=1 node test/visit.mjs web /tmp/dark 2612:w8.5,4,!a,3,!b,4,!c`.

## Step 5: Install it, and walk the whole way in the page

The long world is now what `./luma.sh` opens. The six lands are behind `--six`.

### Prompt Context

**User prompt (verbatim):** "At important milestones,  write a detailed project report for the obsidian vault as a deep dive technical analysis blog post using a textbook writing style (no analogies, see skill). Commit and push the bsidian vault when done (go-go-parc vault)." and "backfill if necessary"

**Assistant interpretation:** From now on a report at each important milestone, and reports for the earlier milestones that have none: LUMA-002 (Starfall) and LUMA-005 (the first Reverie port).

**Commit (code):** 299e8f3

### What I did

- `web/long.html`, `web/index.html`, and `luma.sh` with `--six`, `--sim`, and sound without a first key press.
- `test/journey.mjs`: the whole way in the page, in three parts that run at the same time, and a separate run for notes and the remembered place.

### What worked

- All parts pass. Phases: asleep, leads, out, again, morning. Titles from "The Hollow" to "You thought it was a hill." in order. The ground was never missing at 3 m per step.
- `test/page.mjs` for the six lands and `test/eyes.mjs` pass with the generalized page.

### What didn't work

- The first version of the journey test ran out of time in all three parts: 1.5 m per step was too slow with three pages at once, and the last part had no end.

### What warrants a second pair of eyes

- Nobody has worn the long world. Everything here was seen on a screen, with a simulated head.

## Step 6: Check the claims, and find what still interrupts the pictures

While writing the report I ran the old and the new version in turn, because the gain in speed was the main claim. It turned out to be mostly wrong. The search for what really interrupts the pictures then led to the browser's memory cleanups, and the reports on the older milestones led to a fault in the prediction of the head.

### Prompt Context

**User prompt (verbatim):** See Step 5.

**Commit (code):** 15eb0f2

### What I did

- Ran the old (f9de267) and the new version in turn: twice in the page at four places, three times with `test/costs.mjs`, and twice with a profile of the processor.
- `test/hitches.mjs`: walks at any places and names the functions behind every long stretch without a break.
- `test/memory.mjs`: what is kept after loading, how long the cleanups take, and a limit of 100 MB.
- `weld()` stores three color values for each piece instead of the piece. The caches for simplified pieces are emptied after loading.
- `AHEAD = 2` in `luma/turns.ts`, with a test. Before, the head was predicted three refreshes ahead.
- Moved the palette of the dark part from `vast.js` to `valley.js`, where `test/map.mjs` finds it too.

### Why

- A cleanup visits every object that is in use. During that time no picture can follow the head.
- A pair of pictures is shown one, two and three refreshes after its left half was begun, so two is the middle.

### What worked

- Time of the graphics chip for one eye, median of three rounds in turn: 9.4 to 6.7 ms at 520 m, 11.8 to 10.6 ms at 860 m. At 1,130 m and 2,326 m the difference is smaller than the spread.
- Objects kept after loading: 201 MB before, 74 MB after. A complete cleanup that the test asks for: 773 ms before, 347 ms after.
- `test/hitches.mjs` at fifteen places at a run: the longest gap between two pictures went from 383 to 67 ms. Before, five places had a long cleanup, now two.
- A checksum of all 330 surfaces and their colors in all palettes is the same before and after the change.
- The new test of the prediction fails with the old value, and `test/memory.mjs` fails with the old version (199.5 MB).
- Before the commit: 30 unit tests, the types, both eyes, the whole way in three parts, the saved note, and the six small lands.

### What didn't work

- The claim that simpler plants had almost doubled the pictures per second. The old version also shows 60 when it runs alone. The first tour had run in two halves at the same time, so two pages shared the graphics chip.
- `test/hitches.mjs` first called `pilot.walk` with `side` instead of `aside`, so nobody would have walked. I noticed it before the first run.
- After the change of `weld()`, more single pictures came late in three pairs of runs, up to 83 of 207 instead of 10 of 292. I first blamed other programs, then my change, and then other programs again. The count of a whole run is useless for this question: both versions reach from almost none to nearly half. `test/versus.mjs` opens both versions and lets them walk in alternation. It gives 26.5% and 26.3%, with an uncertainty of 3.6 points, so there is no difference.
- I suspected that a change of the picture size costs a jerk, because new buffers are made for each size. Measured: 50 ms the first time and 33 ms later, on a busy computer. That is one picture, so I left it as it is.
- `test/map.mjs` failed after the dark part got a palette of its own, because that palette was made in the engine and not in the plan.
- The three parts of `test/journey.mjs` ran into my own limit of 58 seconds on a busy computer. With 200 seconds all three passed.
- My first comparison of the cleanups ran for 32 seconds. In the old version there was no full cleanup in that time, because it has more memory before it needs one. Its cleanups are rarer and longer.

### What I learned

- The longest interruptions were cleanups: 383 ms without a new picture where the giant wakes up, 133 ms at the edge of the forest.
- Pictures per second say little about speed, because they end at 60.

### What was tricky to build

- What keeps an object alive is not visible in the code that made it. The profile of the memory names the function that asked for it. That was the library's `expand`, and the reference that kept it was one line in `weld()`.

### What warrants a second pair of eyes

- `inksOf()` calls `stage.dress()` with an object that has only `paint`, `key`, `bend` and `paintSway`. If the library's `dress()` ever reads more of a node, this breaks.

### What should be done in the future

- Running makes 56 MB of short-lived objects per second, most of them in `sift`, in new ground tiles and in `toWay`. It does no harm now, but it is the next thing to reduce.
- `reverie/luma/world.ts`, the older program, still predicts three refreshes.

### Code review instructions

- `node test/memory.mjs web 30`, then the same with `WHERE=1`.
- The reports are in the vault, in `Projects/2026/12/24/`.
- `node test/hitches.mjs web 660 1490 3604:6` with `PACE=4.2`.
