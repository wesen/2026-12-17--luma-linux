---
Title: Diary
Ticket: LUMA-005
Status: active
Topics:
    - rendering
    - stereoscopy
DocType: reference
Intent: long-term
Owners: []
RelatedFiles: []
ExternalSources: []
Summary: "Chronological record of porting Reverie to the Luma Ultra."
LastUpdated: 2026-12-20T11:54:44.414332284-05:00
WhatFor: ""
WhenToUse: ""
---

# Diary: Reverie on the Luma Ultra

## Step 1: Study the source and measure the risky part first

The request began as a question: how would this be ported? Reading the source answered most of it, but not whether an integrated graphics chip can draw this world twice. I patched a throwaway copy with the simplest possible two-eye renderer and timed it. It can, at a reduced size, and only if the picture follows the head independently of the world's own rate. That result became the center of the design.

### Prompt Context

**User prompt (verbatim):** "Study ~/Downloads/Reverie-Source.zip and ~/Downloads/Reverie-Living-Worlds.html (which might just be the comopiled version of the source in the zip, honestly), and tell me how you would port this to the luma glasses?"

**Assistant interpretation:** Explain a concrete port, grounded in the source and in the hardware already documented in this repository.

**Inferred user intent:** Walk through Reverie with head tracking and depth.

**Commit (code):** 3b1849f, "Import the Reverie source, without its films, stills and build output"

### What I did

- Compared SHA-256 sums. The HTML in Downloads is identical to the two compiled copies inside the zip.
- Read `scene.js`, `tail.js`, `world.js`, `base.js`, `body.js` and the camera and frame loop in `app.js`.
- Wrote `scripts/01-two-eye-spike.patch` and timed it with `scripts/02-measure-two-eyes.mjs` and `scripts/03-cost-and-distances.mjs`. Both run the page in headless Chrome on the real graphics chip with all outside requests blocked.

### Why

- The design depends on a number. If both eyes fit into one refresh, nothing beyond a second camera is needed.

### What worked

- Both eyes at 1920×1200 took 23 to 29 ms, at 1440×900 16 to 21 ms, and at 960×600 14 to 16 ms, with the machine otherwise idle. The original single picture took 13 to 16 ms.
- The print step alone took 2.6 to 5.3 ms for both eyes.
- Building tiles while walking exceeded 8 ms in 13 of 720 frames, with a maximum of 15 to 19 ms.

![Both eyes from the throwaway patch](../design-doc/_assets/luma-005-spike-stereo.jpg)

### What didn't work

- The first stereo capture had a black left half. Drawing the second eye cleared the whole canvas, because `autoClear` ignores the viewport. A scissor rectangle limits it. `viture-web3d/web/xr.js` already does this, and I had not copied it.
- The test that hid distant tiles reported 0 triangles, because `renderer.info` describes only the last call, which was the print rectangle. The times are valid, and they showed no measurable gain from hiding tiles beyond 84 or 48 metres.

### What I learned

- The animals sense the distance to the viewer. Passing the head position makes them react to leaning without new code.
- The engine does not depend on `app.js`. The page can be replaced.

### What was tricky to build

- `gl.readPixels` forces the graphics chip to finish, so each measurement is the sum of processor and graphics time. In the real page the two overlap. The numbers are an upper limit for throughput and a fair comparison between sizes.

### What warrants a second pair of eyes

- The measurements exclude the tracking process, which uses one and a half to two cores.

### What should be done in the future

- Repeat them with the bridge running on real glasses.

### Code review instructions

- Apply the patch to a copy of `reverie/src` at 3b1849f, run `node build.mjs`, serve `site/walk` on port 8131 and run script 02.

## Step 2: Pin markings to moving creatures

While I was measuring, the user reported that stripes do not follow the animals. The shader computed them from world coordinates. Each animal already keeps a copy of its resting vertex positions for skinning, so attaching the pattern was simpler than removing it.

### Prompt Context

**User prompt (verbatim):** "also the world projected coordinate textures doesn't work so well for animals (stripes and such, because they don't follow the animal. either remove them entirely or if it's easy to fix, make them mesh local"

**Assistant interpretation:** Fix it in mesh coordinates if that is simple, for every moving thing with the fault.

**Inferred user intent:** Animals that look solid when they move.

**Commit (code):** 2412506, "Pin markings to the creatures that wear them instead of to the world"

### What I did

- Added the vertex attribute `pattern` and the function `pinPattern` in `scene.js`, and used it in `body.js`, `haven.js` and the bells and gliders.
- Wrote `scripts/04-markings.mjs` and `scripts/05-shadow-and-movers.mjs`. They render one creature alone at two places with the camera moving along.

### Why

- If the pattern belongs to the creature, the two pictures are equal.

### What worked

- The share of changed pixels fell from 27.8, 16.3, 13.8 and 20.3 percent to 0.0, 0.1, 0.0 and 0.0 for four animals.

![Before, above. After, below. Each animal is shown at two places.](../design-doc/_assets/luma-005-markings.jpg)

### What didn't work

- The bells still changed by 5 to 8 percent. With wind set to zero the change is 0.2 percent, so the remainder is their tentacles, whose sway depends on position.
- The gliders still change by 9 percent without wind. Their wing beat uses their x position as a phase. The test moved them along x. A test along z is still to be done.

### What I learned

- Three.js applies `material.defaultAttributeValues` when a mesh lacks an attribute, so scenery needs no extra data.

### What was tricky to build

- Every body segment starts at its own origin, so all segments would show the same piece of pattern. Each one gets an offset from its index.

### What warrants a second pair of eyes

- The attribute adds 16 bytes per vertex of each animal.

### What should be done in the future

- N/A

### Code review instructions

- Start with `pinPattern` in `scene.js` and its call in `growBody`.

## Step 3: Write and deliver the guide

The guide explains both systems to someone new to the project, then the design. A second reading found two wrong numbers and one weak assumption about fast head turns.

### Prompt Context

**User prompt (verbatim):** "Then create a ticket, and Create  a detailed analysis / design / implementation guide that is for a new intern, explaining all the parts of the system needed to understand what it is, with prose paragraphs and bullet point sand pseudocode and diagrams and api references and file references. It should be very clear and technical. Store in the ticket and the nupload to remarkable.

Then implement, commit at appropriate intervals and keep a detailed diary as you work (using the diary format from the skill). Take screenshots for the diary and ultimate reort.

Let me know when I can test things."

**Assistant interpretation:** Ticket, guide and upload first. Then build it, with commits, diary and screenshots, and say when it is ready to try.

**Inferred user intent:** A documented, working port that can be tried soon.

**Commit (docs):** recorded in Step 4.

### What I did

- Created LUMA-005, wrote `design-doc/01`, related six source files, and uploaded it. Result: `OK: uploaded LUMA-005_Reverie_on_the_Luma_Ultra_intern_guide.pdf -> /ai/2026/12/20/LUMA-005`.

### Why

- The design had to be settled before the code, because the frame schedule determines the interfaces.

### What worked

- Recomputing the projection in Python confirmed 2321 pixels of focal length and the disparity table.

### What didn't work

- The first draft claimed 19 files and a margin of 1.8 degrees. The correct values are 24 and, for 8 percent, 1.6.

### What I learned

- A picture is up to four refreshes old when it is shown. At 100 degrees a second the head turns 6.7 degrees in that time. No affordable margin covers this, so the design predicts the turn and keeps a 12 percent margin for the rest.

### What was tricky to build

- N/A

### What warrants a second pair of eyes

- The upload proves delivery to the cloud, not to the device.

### What should be done in the future

- Update section 9 of the guide if measurements on the glasses change the schedule.

### Code review instructions

- Read sections 7 to 9 of the guide.

## Step 4: Draw for two eyes and turn finished pictures

I wrote the renderer as a fragment of the engine, because it needs the engine's private materials and targets. While writing it I changed the guide's design in one respect: the ink is now applied to each eye's picture before it is turned, instead of while it is turned. The step that runs on every refresh became a single texture read.

### Prompt Context

**User prompt (verbatim):** See Step 3.

**Assistant interpretation:** Phases 1 and 2 of the guide.

**Inferred user intent:** A stable world around the head, even on this laptop.

**Commit (code):** 49e74cb, "Draw Reverie for two eyes and follow the head between drawings"

### What I did

- Added `src/eyes.js` and included it in `tail.js`. Moved the line computation into `inkLines` so the laptop version and the eye version share it.
- Added the `room` uniform and a `gentle` mode in which the engine never builds more than one tile at a time.
- Wrote `luma/test/eyes.mjs`, which reads pixels back from the real graphics chip.

### Why

- Depth and late rotation can be wrong in ways that still look plausible in a screenshot, so they are compared with computed values and with a freshly drawn picture.

### What worked

- A ball at 1, 2, 4 and 60 metres appeared at ±27.4, ±9.2, 0.0 and ∓8.5 pixels per eye at half size. The expected values are 27.4, 9.1, 0.0 and 8.5.
- A picture turned by 2.3 degrees differs from a fresh one by 3.8 of 255 levels on average. Without turning it differs by 39.6.

![Above: freshly drawn. Below: drawn for another direction and turned.](../design-doc/_assets/luma-005-late-rotation.jpg)

### What didn't work

- The first ball test reported -191.6 instead of 27.4. I had hidden the scenery with `visible = false`, and the engine makes its sky visible again while drawing shadows. The test now removes the scenery.
- A scripted edit of the shader stopped with `ValueError: substring not found`, because it searched from a position that an earlier replacement had moved. I finished the edit with exact text.

### What I learned

- The guide had the wrong sign for the term that puts zero disparity at 4 metres. Deriving it for the code exposed the error, and the guide is corrected.
- Turning takes about 1 ms for both eyes at 3840×1200.

### What was tricky to build

- The matrix that turns a picture has three parts: pixel to direction now, rotation from now to then, and direction to pixel then. The projections differ, because the finished picture has a 12 percent margin. Both must include the wearer's shift, or alignment changes would appear one picture late.

### What warrants a second pair of eyes

- `turned` and `lens` in `src/eyes.js`.
- Only rotation is corrected between drawings. Walking still advances at the rate of the world, about 30 times a second.

### What should be done in the future

- If walking looks uneven on the glasses, use the depth texture to correct position as well.

### Code review instructions

- `cd reverie/luma && pnpm install && pnpm run build && node test/eyes.mjs shots`

## Step 5: Head, walking, schedule and two pages

The logic that decides where the head is and what to draw next contains no graphics, so it has ordinary unit tests. The page in the glasses connects it to the engine, and the remote on the laptop sends commands through the browser.

### Prompt Context

**User prompt (verbatim):** See Step 3.

**Assistant interpretation:** Phases 3 and 4 of the guide.

**Inferred user intent:** Start it with one command and steer it without taking the glasses off.

**Commit (code):** 49e74cb and the following commit, "Test both Reverie pages together and stand in clear view of the animals"

### What I did

- Wrote `pilot.ts`, `schedule.ts`, `world.ts`, `remote.ts`, `talk.ts` and `luma.sh`, with 11 unit tests and `test/pages.mjs`.
- Reused `stereoControls` and `BridgeGlasses` from Starfall. The only change there is an added `export`.
- Compared the original laptop page before and after all changes on four worlds, with moving creatures removed. No value differed by more than 2 of 255.

### Why

- Both pages share one address and one Chrome profile with Starfall, so a saved alignment applies without further steps.

### What worked

- At 3840×1200 with simulated head movement and nothing else running, the page showed 52 to 60 refreshes a second. The world was redrawn 24 to 30 times a second at 60 to 90 percent size.

![The Blue Hour as the glasses receive it](../design-doc/_assets/luma-005-blue-hour.jpg)

![Flowering Tide](_assets/luma-005-flowering-tide.jpg)

![The remote](../design-doc/_assets/luma-005-remote.jpg)

### What didn't work

- The first run of `pages.mjs` ended with `page.waitForFunction: Timeout 25000ms exceeded`. The remote had opened as a second tab in front of the world, and Chrome does not draw covered tabs. The test now opens a separate window, as in real use.
- The remote's header picture returned 404, because the address was resolved relative to the stylesheet.
- "Go to the animals" first placed the viewer behind a boulder, then behind a flower stem. It now tries ten places around the group and takes the first with a clear line of sight.

### What I learned

- The bridge did not release the glasses when its terminal was closed. It now treats that signal like Ctrl+C.

### What was tricky to build

- Recentering must store only the horizontal direction. A test recenters while looking down and tilted, and checks that up remains up.

### What warrants a second pair of eyes

- `Budget.judge` changes the picture size once a second. The numbers come from headless Chrome without the tracking process.

### What should be done in the future

- Try it on the glasses: picture size with tracking active, comfort, walking speed, and whether the horizon is level.

### Code review instructions

- Start with `refresh` in `world.ts`, then `Schedule.next`.
- `cd reverie/luma && pnpm test && node test/pages.mjs shots`

## Step 6: A menu in the glasses

The wearer asked for a menu to change settings such as the drawing style. One list describes every setting. The menu in the glasses and the controls on the laptop are both made from it, so they cannot disagree.

### Prompt Context

**User prompt (verbatim):** "can you add a menu overlay where I can then tweak settings (like rendering ink/soft, etc...)?"

**Assistant interpretation:** An overlay visible to both eyes, worked by keys, with changes visible in the world behind it. The same settings on the laptop.

**Inferred user intent:** Adjust the look while wearing the glasses.

**Commit (code):** "Add a menu in the glasses and the same settings on the laptop"

### What I did

- `tune.ts` lists 15 settings with their limits and words. `menu.ts` draws them once per eye. `world.ts` applies and stores them.
- Added a line weight, which the original does not have, and a fixed picture size.
- Wrote `test/tune.test.ts` and `test/menu.mjs`. The second presses real keys in both pages.

### Why

- Settings of taste, such as ink or soft, are kept from world to world. Hills, plants, water and wind belong to a world, so each visit brings that world's own values.

### What worked

- Changes to the look appear immediately. Plants, hills and water wait 0.7 seconds and then build the land again around the same place.

![The menu in both eyes](_assets/luma-005-menu.jpg)

### What didn't work

- The name of the world was drawn across the open menu. Messages now move to the right of it.

### What I learned

- Line weight must be a whole number of picture points. Depth is read without smoothing, so 1.6 points look the same as 2, or as 1 at a smaller picture size.

### What was tricky to build

- The two eyes of a pair are drawn in different refreshes. A change between them would give one eye ink and the other none. Every change therefore creates a new settings object, and the pair in progress keeps the old one.

### What warrants a second pair of eyes

- The menu appears 2.5 metres away, but it is drawn over everything. Where a near plant is behind it, the two depths contradict each other.

### What should be done in the future

- Check its text size and position on the glasses.

### Code review instructions

- Start with `ROWS` in `tune.ts` and `change` in `world.ts`. Run `node test/menu.mjs shots`.
