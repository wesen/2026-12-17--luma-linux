---
Title: Diary
Ticket: LUMA-006
Status: active
Topics:
    - rendering
    - stereoscopy
DocType: reference
Intent: long-term
Owners: []
RelatedFiles:
    - Path: repo://worlds/test/eyes.mjs
      Note: Proof of depth and late turn
    - Path: repo://worlds/test/page.mjs
      Note: Plays the evening with a simulated head
    - Path: repo://worlds/test/pixels.mjs
      Note: Proof that no pixel changed
    - Path: repo://worlds/test/profile.mjs
      Note: Time of every pass
ExternalSources: []
Summary: Chronological record of building a VR world for the Luma Ultra on the Programs that write worlds library.
LastUpdated: 2026-12-23T21:38:36.516886483-05:00
WhatFor: ""
WhenToUse: ""
---

# Diary: a VR world on Programs that write worlds

## Step 1: Measure the library before promising anything

The request started as two questions: how to build a VR game on the new library, and why it is slow although parts of it are compiled. I answered both with measurements on throwaway scripts, before this ticket existed. The result was a surprise. Shader compilation was not the problem. The renderer computed the color of most pixels and then painted something else over them.

The answer to that second question became the plan for this ticket: fix the drawing order, draw for two eyes, and only then build a world to walk in.

### Prompt Context

**User prompt (verbatim):** "ok, do it. create a new docmgr ticket. Create  a detailed analysis / design / implementation guide that is for a new intern, explaining all the parts of the system needed to understand what it is, with prose paragraphs and bullet point sand pseudocode and diagrams and api references and file references. It should be very clear and technical. Store in the ticket and the nupload to remarkable.

Also try some of the different rendering looks (paint, manga, etc...).

Then implement, commit at appropriate intervals and keep a detailed diary as you work (using the diary format from the skill)"

**Assistant interpretation:** Import the library, fix the drawing order with a profiler and a pixel test beside it, try the looks, build the two-eye page, and document all of it for a newcomer.

**Inferred user intent:** A VR game on this library that runs well on this laptop and glasses, in a state somebody else can continue.

**Commit (code):** b84a28a, "Import the Programs that write worlds library unchanged"

### What I did

- Timed single passes and shader variants with `scripts/03-shader-variants-on-a-loaded-chip.mjs`, walking in endless worlds with `scripts/02-endless-walking-hitches.mjs`, and whole scenes with `scripts/01-first-scene-timings.mjs`. They ran against the extracted zip file, before this ticket.
- Copied `site/lib`, `site/vendor`, the Three.js license and four demo scenes into `worlds/`, byte for byte, and committed that alone. `worlds/SOURCE.md` holds the checksum of the zip file.

### Why

- An unchanged first commit makes every later change to the library visible with `git diff b84a28a -- worlds/lib`.

### What worked

- Main pass of the night forest, 1920x1200, one eye: 39.1 ms as it was, 16.9 ms with depths first and the sky last. A separate shader for each material, which is what a compiler could write, gave 35.2 ms alone and nothing on top of the other two (17.2 ms).

### What didn't work

- My first profile let the graphics chip rest between samples. It lowered its clock to 400 to 800 of 1300 MHz, and everything looked slower than it was. Queued pictures without pauses fixed that.
- Endless worlds hitch while walking: in `journey-4`, 348 of 813 steps took over 16 ms, the worst 101 ms.

### What I learned

- The compiler toolkit already handles skins, crowds and moving ground. The one shader that costs the time is written by hand and shared by all materials, and it does not get faster by being split up.
- Worlds for the glasses should be finite, so that everything is built before the first picture.

### What was tricky to build

- Nothing was built in this step.

### What warrants a second pair of eyes

- The claim that specialized shaders do not help was measured on one chip (Iris Xe) with one driver.

### What should be done in the future

- N/A

### Code review instructions

- `git show --stat b84a28a`, then compare `worlds/lib` with the zip file.

## Step 2: Depths first, sky last

The library drew the sky first and then everything else in no particular order, so a leaf behind a trunk was fully lit and colored before the trunk covered it. Now a first round finds only the depths, which is cheap, and the second round computes a color only for the nearest surface. No pixel changes.

### Prompt Context

**User prompt (verbatim):** see Step 1
**Assistant interpretation:** Make the change I had proposed, and prove that pictures stay the same.
**Inferred user intent:** Speed without losing the look.
**Commit (code):** 126b1b3, "Draw depths first and the sky last, and check that no pixel changes"

### What I did

- `worlds/lib/stage.js`: new `Stage.depths()` and `Stage.colored()`, used by the main pass, the mirror and the map of shadows. The sky has `renderOrder` 10 and lies at the far end of the depth range. `Stage.ordered = false` brings the old order back for comparisons.
- `Stage.mirrored()` builds the camera below the water by turning the real one over, in place of a second look-at. That also holds for a tilted head, which the glasses need.
- `worlds/test/`: `browser.mjs` and `bench.js` (scenes on the real chip), `pixels.mjs` (comparison), `profile.mjs` (time per pass).

### Why

- Considered: sorting copies from front to back. It is only roughly right, and costs processor time for every eye. A round for the depths is exact.

### What worked

- `node test/pixels.mjs`: 16 of 16 pictures identical (4 scenes, 4 prints).
- All 492 demo scenes of the book against the untouched library: 475 identical, 0 different, 17 skipped. Of these, 12 are the book's intentional mistakes and 5 use `share()`, which refuses to start beside a second copy of the library. One of the five is among my own four test scenes.
- With every depth shifted a little on purpose, 56.7% of the pixels differ (`scripts/04-can-the-comparison-fail.mjs`), so the test can fail.
- Night forest at a 29 degree lens, main pass before and after: 38.9 and 16.7 ms at 1920x1200, 17.7 and 8.2 ms at 1152x720.

### What didn't work

- The first timings after the change were useless: 63 ms where I had measured 39 ms. Another session was running tests (load average 17) and the processor was at 89 °C. `profile.mjs` now warns when the load is above 3. The numbers above were taken at a load of 3.1 to 3.4, so they are slightly too high.

### What I learned

- The extra round costs the processor 1.5 to 2 ms per picture for 329 drawing orders.

### What was tricky to build

- Three kinds of things must not take part in the first round. Glass and light beams hide nothing. Torn sheets have holes that only the color shader knows, so they are left out (`torn()`). And below the water, the depth shader has to cut off at the surface exactly as the color shader does (`depthAbove`).

### What warrants a second pair of eyes

- Both shaders must compute exactly the same position. They use the same expression, and on this chip the result is identical. GLSL only guarantees it with `invariant gl_Position`, which is not set.

### What should be done in the future

- Try the change on another graphics chip.

### Code review instructions

- Start at `depths()` in `worlds/lib/stage.js`. Run `node test/pixels.mjs` and `node test/profile.mjs garden-3 29` in `worlds/`.

## Step 3: Try the looks, and make eight for two eyes

I drew all 21 ready-made prints of the library on the night forest and eight on the day garden. They are beautiful on a screen, but many of them belong to one sheet of paper: dots, grain and dark corners sit at a place on the paper, and the two eyes look at two papers. So I measured the disagreement, and made versions whose marks belong to the surfaces.

### Prompt Context

**User prompt (verbatim):** see Step 1
**Assistant interpretation:** Try paint, manga and others, and find out which suit the glasses.
**Inferred user intent:** Choose a style for the game.
**Commit (code):** 81d32c9, "Try every print on two scenes and make eight looks for two eyes"

### What I did

- `worlds/test/looks.mjs` draws a left and a right picture, follows each visible point from one into the other through the depth picture, and reports the mean difference in brightness. It also reports time, light, and the share of the view that stays see-through.
- `worlds/luma/looks.js`: ink, paint, manga, night, neon, gold, woodcut, papercut.

### Why

- Black is transparent in these glasses. White paper lights up the whole view, and black paper shows the room.

### What worked

| Night forest | Eyes disagree, library | for two eyes | Light | See-through | Lines + print |
|---|---:|---:|---:|---:|---:|
| ink | 1.4% | 0.6% | 45% | 0% | 4.9 ms |
| paint | 1.3% | 1.3% | 44% | 0% | 11.7 ms |
| manga | 11.4% | 6.2% | 76% | 16% | 6.4 ms |
| night (manga turned over) | | 2.2% | 11% | 85% | 7.0 ms |
| neon | 1.7% | 1.7% | 14% | 64% | 7.8 ms |
| gold | 2.9% | 2.0% | 7% | 87% | 7.5 ms |
| woodcut | 5.4% | 4.7% | 61% | 0% | 6.9 ms |
| papercut | 1.4% | 0.7% | 63% | 0% | 7.5 ms |

Of the library's own prints, newspaper (30.2%), two plates (23.0%), four colors (16.2%), blueprint (13.1%) and chalk (10.9%) are the least suitable. The times were taken while the load average was still falling from 9 to 5, so compare them with each other only.

![The library's prints on the night forest](../design-doc/_assets/looks-library-night.jpg)

![The looks for two eyes](../design-doc/_assets/looks-for-two-eyes.jpg)

### What didn't work

- `the print 'Night manga' asks for 'glow', and no picture has that name`: a print cannot read how much a surface glows. The spot color finds the lanterns instead.
- `.tones()` alone left dots in the manga sky, because the sky is not a surface with marks. The plates now leave the sky out.

### What I learned

- Paint takes two to three times as long as ink, because it reads 56 neighbors for every pixel.

### What was tricky to build

- The prints for one sheet and the prints for two eyes differ in what a pattern is tied to, not in style. `TIED` gives every surface strokes or rings, whose position comes from the surface.

### What warrants a second pair of eyes

- The percentages compare looks with each other. Whether 2% is comfortable is something only the wearer can say.

### What should be done in the future

- Look at all eight in the glasses.

### Code review instructions

- `node test/looks.mjs --glasses garden-3 29 /tmp/looks` in `worlds/`.

## Step 4: Two eyes

The stage now draws one moment for two eyes. Each eye is an ordinary, symmetric camera, so nothing inside the library had to learn about shifted views. The shift of the two halves, the wearer's alignment and the late turn of the head all happen in one last step, when a finished pair is shown.

### Prompt Context

**User prompt (verbatim):** see Step 1
**Assistant interpretation:** Bring the two-eye drawing of the Reverie port to the new library.
**Inferred user intent:** Correct depth and a steady world.
**Commit (code):** eaa27b0, "Draw the stage for two eyes, with the head's tilt and late rotation"

### What I did

- `worlds/luma/eyes.js`: `TwoEyes extends Stage` with `hold`, `sun`, `world(i)` and `present`.
- `worlds/lib/stage.js`: four small openings for it: `paper` (print into a buffer), `both` (one visibility check for two eyes), `metered` (measure the light once) and `darkens()` (who decides about shadows).
- `worlds/test/eyes.mjs`.

### Why

- Reverie's port gave each eye an asymmetric camera. This library computes positions from the depth picture and two tangents, which assumes a symmetric one. A slightly wider symmetric picture costs about 2% more pixels and leaves all of that alone.

### What worked

- A small ball at 1, 2, 4 and 60 m appears within 0.05 pixels of the computed place in both eyes.
- Drawn for one direction and shown for another: 2.0 of 255 mean difference to a fresh picture, against 22.9 without the turn.
- The reflection under a tilted head: 2.5 against 19.2.
- The shared visibility check removes nothing that either eye sees: difference 0.

![Forest, night manga, and the garden with a tilted head](../design-doc/_assets/two-eyes-forest-night-tilted.jpg)

### What didn't work

- `ReferenceError: blob is not defined`, then `AssertionError: 1 m is at the wrong place`. The ball was `orb`, it stands on the ground and not around its center, and at 9 pixels wide its center was 0.3 to 0.5 pixels off. A larger ball and a weighted center gave the numbers above.

### What I learned

- `Stage` already uses the names `glass` and `show`. A subclass can overwrite them without any warning.

### What was tricky to build

- The light meter reads the picture of one eye. If each eye were measured separately, prints such as gold would have two brightnesses.

### What warrants a second pair of eyes

- `hold()` places the shared camera a little behind the head. The proof is the comparison with `Stage.sieves = false`, for one position.

### What should be done in the future

- N/A

### Code review instructions

- Read `worlds/luma/eyes.js` from top to bottom, then run `node test/eyes.mjs`.

## Step 5: Wishes, rules and an island

The game needed three things that know nothing of each other: what the wearer wants, what follows from it, and what the world looks like. I wrote the first two so that they run without a browser, and the third as a scene of the library. The first island was a steep hill with a trunk five meters wide. The second one is a place.

While I worked on this, the user also asked whether better compilation could help. The answer is in section 4 of the guide, with the numbers from Steps 1 and 2.

### Prompt Context

**User prompt (verbatim):** "so most of the costs are coming from the gpu shaders? there's no like WASM / native / better compilation we could do, or so?" (asked during the work. The request itself is in Step 1)

**Assistant interpretation:** Explain where the time goes and whether compiling differently would change it, and go on building.

**Inferred user intent:** Be sure that the effort goes into the thing that matters.

**Commit (code):** 4df019b, "Add the night island, its rules, and wishes in place of keys"

### What I did

- `reverie/luma/pilot.ts`: `walk` takes `{ahead, aside, rise, fast}` in place of a set of keys, and `walkOf(keys)` makes one from the other. The height of the eyes is now an option. `Stopwatch` moved out of `world.ts` into a file of its own, so both pages use it.
- `worlds/luma/game.ts`, `input.ts`, `turns.ts`, `island.js`, with `test/game.test.ts` and `test/island.mjs`.

### Why

- A gamepad and hands will come later. If the game never sees a key, they are one new class each.
- The theme with the lights and lamps is my own proposal. The user has not chosen one.

### What worked

- The island draws with about 200 orders and 3 to 4 ms of processor time per eye. Its step takes 0.2 ms, because only the lights and lamps are live.
- After the change in `pilot.ts`, the 16 tests of the Reverie port and its test of both eyes still pass.

### What didn't work

- `SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]: TypeScript parameter property is not supported in strip-only mode`. Node only removes types. `worlds/tsconfig.json` now has `erasableSyntaxOnly`, so the type check finds this first.
- `.water() asks for 'mix', and no picture has that name`, and `Cannot read properties of undefined (reading 'filter')`: I had guessed names of the library (`graph.nodes` does not exist, `graph.find(name)` does).
- The dark lamps were bright orange. A lamp without a glow still has the color of a flower. Now the color changes too when it is lit.

### What I learned

- A `.water()` function that does not ask for `mirror` switches off the whole pass that draws the reflection.

### What was tricky to build

- The shader has room for twelve lamps. Six lights and six bells fill it exactly. If a light fell out of the list and another came in, the ground would flicker. So dark lamps keep a very small glow, which keeps the list the same all evening.

### What warrants a second pair of eyes

- `constrain()` in `island.js` pushes the walker uphill in steps of 5 cm until the ground is dry. It has been walked only by the test.

### What should be done in the future

- Sounds for the news that the game returns.

### Code review instructions

- `pnpm test` in `worlds/`, then `node test/island.mjs /tmp/island paint night`.

## Step 6: The page in the glasses

Everything comes together in one page: the pose of the head, the loop that does one job per refresh, the menu on a board in the world, and a ring around whatever E would use. A test opens the real page with a simulated head and plays the whole evening with the keyboard. It found four mistakes that I had not seen.

### Prompt Context

**User prompt (verbatim):** see Step 1
**Assistant interpretation:** Make it a thing that starts with one command.
**Inferred user intent:** Put the glasses on and play.
**Commit (code):** dcdc0dd, "Add the page in the glasses, with a menu in the world and a launcher"

### What I did

- `worlds/luma/world.ts`, `menu.ts`, `board.ts`, `web/index.html`, `build.mjs`, `luma.sh`, `test/page.mjs`.

### Why

- The menu of the Reverie port was a layer over the picture. It could contradict the depth of a plant beside it. A board at its true distance cannot.

### What worked

- With a simulated head and the computer mostly idle: 60 refreshes per second standing and walking, on a display that has 60. The longest gap was 16.8 ms. An eye took 8.1 to 9.2 ms at 60% size, a step 3 ms, and showing a pair 0.5 ms.
- All twelve deeds of the evening work with the keyboard, the tree wakes, the menu changes looks, and beginning again works.
- The launcher starts and closes cleanly. I tried it with a stand-in for Chrome, so that no window opened on the user's screen.

### What didn't work

- `Cannot read properties of undefined (reading 'awake')`: parts ask their live settings while they are built, before there was a game.
- One gap of 1,549.9 ms while standing. It was the screenshot that the test itself had just taken.
- The ring was 30 cm above the lamp. A bell hangs from a bent stalk, and its own "up" points down.
- The choice in the menu jumped away from the row that the arrow keys had chosen, because the head is never still. Now the head has to move by two rows before it counts again.
- E did nothing if the nodding head had just left the target. Now a wish waits for a quarter of a second.
- Notes ran off the right edge of the view. They now stay within 6 degrees of its middle.

### What I learned

- The text on the boards was too dark: the renderer of the library writes colors without a conversion, so a texture must not ask for one.

### What was tricky to build

- The late turn needs the newest head, the drawing needs a predicted one, and pointing needs the present one. Mixing them up is not visible in a still picture.

### What warrants a second pair of eyes

- The order inside of `refresh()` in `world.ts`, and `aim()`, which predicts the head three refreshes ahead.

### What should be done in the future

- Try it with the glasses. Nothing here has been seen by a wearer.

### Code review instructions

- `node build.mjs && node test/page.mjs /tmp/page`, then look at the five pictures.

## Step 7: Prove it again, measure it, and write it down

The renderer had changed since the big comparison, so I repeated it. One scene differed, and it took a control experiment to see that the scene differs from itself. Then the computer became quiet enough to measure the page, and the guide got its numbers.

### Prompt Context

**User prompt (verbatim):** see Step 1
**Assistant interpretation:** Deliver a guide whose claims have been checked.
**Inferred user intent:** Somebody new can continue from here.
**Commit (code):** 562322f, "Write the intern guide, measure the page, and compare every scene again"

### What I did

- Compared all 492 scenes of the book with the original library again: 474 the same, 17 skipped, 1 different.
- Added `SELF=1` to `test/pixels.mjs`, which compares the original with itself.
- Measured the page in ink, paint and night, and wrote the intern guide in two passes.

### Why

- The openings for two eyes touch `draw()`, which every scene uses.

### What worked

- Page at 3840x1200 with a simulated head, load 2 to 3: 59 to 60 of 60 refreshes in all three looks. An eye takes 6.9 to 10.1 ms at 50 to 60% size.
- The tests of the Reverie port (types, menu, both pages) pass after the shared changes.

### What didn't work

- `DIFFERENT flight: 0.6102% of the pixels, by 72 at most`. Repeated: 0.37%, 3.6%, 5.3%. The original against itself: 8.6%, 0.26%, 0.37%. The scene is an endless land with `.budget(4)`, which builds as much as fits into 4 ms. In Step 2 it had been identical, on a quieter computer.

### What I learned

- A test that depends on time needs a control that compares a thing with itself.

### What was tricky to build

- The simulated head swings further than a person's while reading a menu. It took the choice away from the test, although two rows of movement are required. Watch for this when wearing the glasses.

### What warrants a second pair of eyes

- The estimate for 90 refreshes per second in section 6 of the guide.

### What should be done in the future

- Wear it: section 14 of the guide lists what to check first.

### Code review instructions

- Read the guide, sections 4 to 6, beside `worlds/luma/eyes.js` and `world.ts`.

### Technical details

- `OK: uploaded LUMA-006 Worlds on the Luma Ultra.pdf -> /ai/2026/12/23/LUMA-006`

## Step 8: The first wearing, and a horizon that tilts

The user connected the glasses and saw nothing. Two separate things were wrong: the laptop had accepted only a 640x480 picture connection, and no program was drawing to the glasses. After a replug and a start of `./luma.sh`, tracking and stereo worked at once.

The user then reported a tilting horizon and a canvas that floated in front of everything. Both were errors in my code. One of my own tests had asserted the wrong behavior for the horizon, which is why it had passed.

### Prompt Context

**User prompts (verbatim):** "I connected the glasses but I don't see anything appear" / "i replugged it" / "cool it works. what are the keys?" / "ok, so when i turn  my head the horizon tilts, even though my head is level." / "in paint mode, can we remove that "fake canvas texture" that is in front of everything and follows the glasses? makes it unrealistic since it seems to float over things. that only works for stills."

**Assistant interpretation:** Find out why the glasses are dark, start the game, then fix the two faults the wearer sees.

**Inferred user intent:** A world that stays still and looks solid, whatever the head does.

**Commit (code):** 59d4e14 — "Keep the horizon level after leveling, and take the canvas out of the paint look"

### What I did

- `reverie/luma/pilot.ts`: Shift+R stores `trim`, a rotation around the viewing direction, and multiplies it on the right of the head's rotation. The world itself is no longer rotated.
- `reverie/luma/test/pilot.test.ts`: the horizon is level in all directions after leveling with the head pitched down.
- `worlds/lib/press.js`: hairs, canvas and tremble of the brush are scaled by `grain`, which clean papers set to 0.
- `worlds/luma/looks.js`: woodcut and papercut no longer have skies that depend on the place on the display.
- `worlds/test/eyes.mjs` prints for each look what slides over the world when the head turns.

### Why

- Pitch and roll of the tracker come from gravity. Only position and yaw have an arbitrary origin. A correction of the world's tilt can therefore only do harm.

### What worked

- The fault was reproduced in numbers: leveling at 10 degrees of pitch gave 10 degrees of tilt after a turn of 90 degrees, and 25 gave 25. Afterwards both give 0.
- Difference between a turned and a fresh picture in paint: 2.72 before, 0.50 after (of 255).

### What didn't work

- The first video connection offered only 640x480, and the kernel marked the link as "Bad". Unplugging and plugging in again fixed it.
- The window was one pixel short of full screen on every edge. The launcher now asks for full screen a second time after two seconds.

### What I learned

- A test written by the person who made the mistake can contain the same mistake. The numbers of the wearer were the better test.

### What was tricky to build

- `R` and `Shift+R` share one path. `R` changes yaw and position only. `trim` has to survive `R`, or the tilt of the glasses on the nose comes back.

### What warrants a second pair of eyes

- `trim` assumes that the glasses sit on the head at a constant angle.

### What should be done in the future

- Manga, night and woodcut still change when the head moves (12.1, 6.4 and 12.8 of 255), because the distance between strokes is measured on the display.

### Code review instructions

- Read `recenter` and `head` in `reverie/luma/pilot.ts`, then run its unit tests.

### Technical details

- The glasses run at 3840x1200 with 60 refreshes per second (`sbs60`), and tracking gives 120 poses per second.

## Step 9: Six lands in place of six lamps

After wearing it, the user described the game they want: wandering through varied nature, seeing landmarks and animals, taking photos and notes. I removed the puzzle and built six finite lands joined by arches, a field guide, a camera, notes and a journal that is kept as files.

The large lands were too slow at first. The cost had moved: moving the animals and handing over the drawing orders now took more time than the shaders. Two savings, leaving out what looks very small and moving distant animals less often, brought it back into a refresh.

### Prompt Context

**User prompts (verbatim):** "also, in the game, i kind of just want to run around biomes and take photos and notes or so. not really solve puzzles. I want to see landmarks and interesting places and wander through varied interesting nature and animals, see interesting things." / "restart it when done, and  write a detailed project report for the obsidian vault as a deep dive technical analysis blog post using a textbook writing style (no analogies, see skill).       Commit and push the bsidian vault when done (go-go-parc vault)." / "is it still shader time? we don't have a gpu, do we?" / "also is it running in chrome or in firefox?"

**Assistant interpretation:** Replace the game, keep the engine, restart it on the glasses, then write and push a report.

**Inferred user intent:** A calm place to explore, with something to bring back from it.

**Commit (code):** e5c7d40 — "Turn the night island into six lands to wander through, with a camera, notes and a journal"

### What I did

- `worlds/luma/regions.js`: pasture, forest, bay, basin, night, tundra. Each has its own land, light, plants, animals and landmark, and two arches.
- `worlds/luma/guide.js`, `wander.ts`, `journal.ts`, `text.ts`, and a rewritten `world.ts` with the modes walk, menu, camera, write and journal.
- `viture-web3d/bridge/viture_bridge.py`: `--keep FOLDER` stores photos and `journal.json`, only from its own page and only under plain names.
- `worlds/lib/stage.js`: `tiny` and the hook `rests`. Both do nothing unless a subclass sets them.
- Removed `game.ts`, `island.js` and their tests. They remain in git at 59d4e14.
- `worlds/luma.sh` waits until the laptop has a usable picture connection.

### Why

- Finite lands, because growing land during a walk cost single steps of up to 101 ms.
- A photo is a new drawing with one camera and the paper print, because paper belongs to a still picture.

### What worked

- `test/page.mjs` with a simulated head: reading, photo, note, all six arches, and the journal after a new start. 56 to 61 refreshes per second, 99th percentile 16.8 to 33.4 ms, with a load of 3.4.
- `test/pixels.mjs`: 16 the same, 0 different. `test/eyes.mjs` passes. 12 of 12 unit tests.
- With and without the two savings, one after the other: pasture from the arch 889k and 292k triangles, one step 22.5 and 4.4 ms, one eye 12.0 and 5.4 ms.

### What didn't work

- `makeRoom()` wants `[x, z]` and got three numbers.
- Typing "c" in a note opened the alignment of the pictures, because that code listens to the keyboard by itself. Notes now take the keys first, in a capturing listener.
- `AssertionError: the sieve took away something that one eye sees`, `1.768 !== 0`. The new limit for small things leaves things out on purpose. The test now switches it off for this comparison and reports its effect separately.
- `No VITURE display found.` at the restart: USB worked, but none of the DisplayPort outputs reported a display. That is why the launcher now waits.
- The menu and the journal were as tall as the view. They now stand 2.4 and 2.6 m away.

### What I learned

- The bottleneck moves. In the book's forest it was the main shader. In these lands it is just as much the processor.

### What was tricky to build

- Small things must not all vanish at one distance, or a visible edge crosses the meadow. Each copy has its own limit between 60% and 140% of the common one.

### What warrants a second pair of eyes

- The file keeping in the bridge: names, size, origin, and the header it asks for.
- The limit for small things. I first described it as 20 pixels and invisible. It is a radius, so things up to about 50 pixels across are left out, and plants can appear while one walks towards them.
- Animals that rest move in larger steps. Whether that is visible at the edge of the view is for the wearer to say.

### What should be done in the future

- Wear it. The six lands have been seen only on a screen.
- Build the next land ahead of time, so that an arch does not need a second of darkness.

### Code review instructions

- Start with `region()` in `worlds/luma/regions.js`, then `act` and `refresh` in `worlds/luma/world.ts`.
- `pnpm test`, `node test/regions.mjs /tmp/lands`, `node build.mjs && node test/page.mjs /tmp/page` in `worlds/`.

### Technical details

- Graphics chip: Intel Iris Xe in the i7-1165G7, at most 1300 MHz, sharing memory and power with the processor. Browser: Chrome in an app window with its own profile.
- `PLAIN=1 TIME=1 node test/regions.mjs folder pasture forest` measures without the two savings.
