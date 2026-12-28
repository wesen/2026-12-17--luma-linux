---
Title: Optimizing Worlds visits on the Luma display - an implementation guide
Ticket: LUMA-015
Status: active
Topics:
    - performance
    - rendering
    - stereoscopy
    - webgl
DocType: design-doc
Intent: long-term
Owners: []
RelatedFiles:
    - Path: repo://worlds/collection/import.py
      Note: Generated stage edits
    - Path: repo://worlds/luma/binocular.js
      Note: Eye buffers and presentation
    - Path: repo://worlds/luma/eyes.js
      Note: Existing optimized local renderer
    - Path: repo://worlds/test/visit-cost.mjs
      Note: Fixed-work benchmark
ExternalSources: []
Summary: "A measured guide to shader, animation, postprocessing and right-eye costs in imported worlds."
LastUpdated: 2026-12-28T00:34:02.488180734-05:00
WhatFor: ""
WhenToUse: ""
---

# Optimizing Worlds visits on the Luma display - an implementation guide

**LUMA-015 · Engineering guide · 28 December 2026**

Open the Understorey walk and turn towards the entrance. A lamp moves with the visitor. The building stays in place. A foreground column hides a different strip of wall from each eye. Now imagine that we have already drawn the left eye and want to spend less time on the right. Which information can we reuse? What has to be recomputed, and what did the first camera never see?

This guide takes you from that question to a set of changes you can measure independently. Start at integrated commit `a535499`. Sections describing the four new switches are the design for this ticket. The initial measurements below came from the unchanged renderer. Implementation decisions and measured outcomes belong in the ticket diary and final report.

## 1. Establish what you are running

Worlds is a JavaScript system for generating and drawing places. The archive contains a textbook, *Programs that write worlds*, and two related games, Understorey and Ninety-Nine. The textbook’s examples are executable programs. A compiler expands the parts requested by a program into a graph of placed instances. Each instance has a transformation matrix that determines its position, orientation and scale. A session updates the rules associated with those instances. A stage holds the cameras and materials and turns the current graph into images.

The Linux project has its own earlier engine with a continuous landscape and six small lands. It added a viewer for VITURE Luma Ultra glasses. A local bridge supplies tracked head positions and orientations, collectively called poses. The viewer can also use a simulated head or run in a normal browser with a mouse and one camera.

There are two ways to open an imported game. The supplied browser release runs all its own game logic and interface. A **visit** loads its world into the Luma viewer for exploration. Visits support movement, a lamp and map where applicable, and Luma journal entries. They do not reproduce every story event. A fair before-and-after experiment must compare the same visit under the same conditions.

### Supported inputs

Work against the December 25 ZIP identified by SHA-256 in `worlds/SOURCE.md`. The installer accepts that trusted local input. The visit loader accepts the eleven installed textbook listings and the two games’ own floor and night descriptions. A night is a generated place in Ninety-Nine. A night number selects the world, while an hour selects the time within it. The new controls apply to visits in the project's WebGL 2 browser environment. Reusing a left image applies only to a stereo pair held at one simulated time. Mouse mode and the journal camera each need one normal view.

Keep the supplied releases, editor, journal formats and physical tracker protocol unchanged. Keep the local landscapes available as regression controls. Do not pass arbitrary URL text to the listing evaluator. The chapter table selects installed source. A tuning option should select a known algorithm, never supply shader or JavaScript source.

### Build a working copy

Run the following from the project root with Python 3, Node, pnpm, Chrome and the archive at `~/Downloads/worlds-workspace.zip`. Use separate tmux sessions for the reader and the benchmark server. Reuse a running session if it already serves this checkout.

```sh
cd worlds
pnpm install --frozen-lockfile
pnpm collection
tmux new-session -d -s worlds-reader 'pnpm reader'
tmux new-session -d -s luma-cost-web \
  'python3 -m http.server 8251 --bind 127.0.0.1 --directory web'
```

The installer command above is `pnpm collection`. Its first operation is `python3 collection/import.py ~/Downloads/worlds-workspace.zip`. It then builds both the web modules and the single local page and copies the mouse viewer. Confirm that `web/build/visits/book/chapters.json` and `collection/ready/index.html` exist. This is a source checkout build, so the ZIP is required even when working offline.

The reader is at `http://127.0.0.1:8080/`. Choose Mouse under experimental visits. For simulated glasses run `./luma.sh --sim --understorey` in its own tmux session. The launcher uses port 8000. The benchmark’s static server on 8251 supplies the same page without starting the tracker. A simulated head would introduce motion not controlled by the experiment. The static server has no journal service.

Three source locations matter. Edit the tracked files, run `pnpm collection` and open a new document to test the newly generated modules. Editing an installed stage directly loses the edit on the next import.

```text
worlds-workspace.zip
  ready/* -----------> collection/ready/{book,games...}
  source/*/site/lib
         |
    collection/import.py  <--- pinned stage edits
         |
    web/build/visits/<product>/lib
         |                            tracked viewer code
         |                            luma/*.js and *.ts
         |                                    |
         |                                build.mjs
         +----------- web/build <-------------+
                         |
             +-----------+------------+
             |                        |
       web/visit.html       collection/ready/walk/
       glasses, test        mouse visit copy
```

The earlier LUMA-011 investigation found that the older local library could compile four original scenes but lacked bindings for later listings. In the other direction, the local optimized stage imports `hidden` and `torn`, which the products do not export. Replacing one library with another therefore fails before a benchmark begins. Instead the integration keeps three native libraries and supplies shared binocular operations. We will reuse the smaller routines whose assumptions hold in all four engines.

## 2. Read one frame from input to display

The most useful breakpoint is `refresh` in `worlds/luma/world.ts`. Each browser refresh receives new input. The pilot updates the visitor. `Turns` chooses which expensive job to perform. A simulation step calls `land.step` and `stage.tick`. This advances the world clock, guest, lamp and other rules. When drawing begins, `hold` records the pose and projection used by the pair. It must remain the same for the second eye even if another tracker sample arrives.

The viewer keeps a complete pair for presentation and another pair under construction. Each side has its own picture, a small inverse-depth grid, a lens and the pose used to draw it. Depth is distance forward along the eye’s viewing axis. Inverse depth is its reciprocal. The presentation shader uses that value to move nearby samples more than distant samples when the viewer moves.

```text
refresh       expensive job             presented
   1          advance state B           pair A at latest pose
   2          hold B and draw left      pair A at latest pose
   3          draw right, publish B     pair B at latest pose
   4          advance state C           pair B at latest pose
```

At 60 Hz the display offers about 16.67 milliseconds per refresh. The example produces 20 new pairs per second and can still show 60 adjusted views. `Turns.refresh` can combine a right draw with another step. `Budget.judge` can change render scale and the number of jobs per refresh. A timing for one entire pair therefore cannot be inverted to predict displayed frames per second.

The existing path already shares work. The importer directs the final print into a texture instead of copying the browser canvas. It tests main-scene visibility using a camera that contains both views. It skips second-eye lamp shadow and print meter passes and gates periodic sun work. A dirty shadow may still require work. Reprojection updates the last picture for recent movement. None of those operations means the incoming stage already borrows the left image to produce the right one.

### Where the time goes in one eye

A render target is a texture or group of textures that receives drawing commands. The stage first considers shadows, water and reflections. It then draws the visible scene into `B.main`, whose textures carry colour, surface information including depth, and hints for subsequent drawing. Bright areas contribute to glow through a series of blur passes. A pen program draws lines and shading. A paper program produces the final styled colour. The viewer extracts depth and retains the picture for later presentation.

```text
session and graph
       |
       v
visibility -> shadows, water -> main geometry
                                     |
                   +-----------------+----------------+
                   |                 |                |
                 colour        shapes and depth      hints
                   |                 |                |
                glow blur            |                |
                   +--------------- pen --------------+
                                     |
                               paper / print
                                     |
                              eye image + depth
                                     |
                        current pose -> presentation
                                     |
                              foreground boards
```

The postprocessing programs read pixels produced by earlier draws. Saving a blur pass reduces work over an image. Skipping a distant creature's transform saves processor work before drawing. Changing the second eye can save most of an entire draw. These savings need separate switches because they apply to different parts of the schedule.

## 3. Reproduce the starting measurement

From `worlds/` run `node test/visit-cost.mjs base` in tmux. The harness starts Chrome with the existing OpenGL flags. It waits for the first complete pair, suspends subsequent viewer refresh jobs and drives the stage itself. It fixes resolution and motion so the adaptive controller cannot spend an improvement on more pixels.

The viewport is 1,920 by 600, the same geometry used by the local eye test. Each displayed eye is 960 by 600. The internal scale is the existing initial 0.6. The actual render targets include an additional margin for head motion. Eye separation is 63 mm. The experiment rotates the camera by a sinusoid with amplitude 0.035 radians, using the turn from the LUMA-011 image experiment. It keeps the body at the arrival point.

Four initial draws exercise the product’s four-picture periodic shadow interval. Each of the next 24 samples advances simulated time by 1/20 second, the rate of the basic 60 Hz schedule. Twenty-four steps span two complete cycles of the earlier renderer’s 1, 2, 4 and 6 step animation intervals. These short trials expose gross differences. They cannot characterize sustained thermals or rare stalls.

| Visit | Live nodes | Acting nodes | Step ms | Whole sample ms |
|---|---:|---:|---:|---:|
| valley28-4 | 143 | 7 | 1.2 | 27.4 |
| garden-3 | 68 | 2 | 5.7 | 42.3 |
| Floor 1 | 335 | 85 | 10.0 | 57.7 |
| Night 1 | 211 | 73 | 4.4 | 24.1 |

These are upper medians, the element at zero-based index 12 after sorting 24 samples. The step field times JavaScript around the land and stage update. The whole sample includes that work, drawing, presentation and a blocking read of one pixel. The read requires the graphics processor to finish drawing the result. It deliberately changes normal overlap between processor and graphics work. The hardware reported by Chrome was Intel Iris Xe through ANGLE and Mesa. Raw observations are in `various/untuned.txt`.

Notice that the garden had fewer live nodes than the valley and still cost more. Counting animated objects cannot explain the difference. A node may have many descendants, and an expensive surface may cover much of the screen. Night 1 also contains an individual sample above 200 ms. Keep raw samples alongside the median.

### A comparison that can fail

Use `base` to disable all new choices. Use `noise`, `motion`, `post` and `reuse` separately, followed by the combined `fast` option. Each run loads a fresh page because shader source is constructed at module load. Repeat in the opposite order. Compare per-scene upper medians and report a negative result when the tuned value is higher. A candidate earns its default through measured cost and a rendering check. Keep the original available for diagnosis.

```text
for each arrival and profile
    open a clean document and verify the chosen profile
    wait for a complete pair, then hold the display loop
    warm the stage
    for each angle in the fixed trace
        start timer
        advance session exactly once
        hold the pose and complete a pair
        present the pair, wait for output
        record elapsed time and any WebGL errors
    compare with the same arrival using base
```

Run each comparison in both orders, the minimum needed to put each variant first once. Treat overlapping ranges of the per-run medians as inconclusive. If they are disjoint report the direction observed in these runs, without claiming statistical confidence. A warm GPU, changing clocks and browser tasks can still bias the result. The 24 steps span two periods of 12, the least common multiple of the inherited animation intervals. The untuned visits lack that cadence. They already include periodic sun work.

For an original time B and changed time C, the percentage reduction is `100 × (B − C) / B`. A decrease from 40 to 30 ms is 25 percent less elapsed time. It does not imply that a 60 Hz display now refreshes at 80 Hz.

## 4. Implement each change at its existing boundary

Keep one selection per document. A new module in `worlds/luma/` can expose the chosen options to the stage and the viewer. Use the same module URL for every import of that selection. Select only known names from `URLSearchParams`. Preserve the selection in visit navigation so that opening the next floor does not silently change the experiment. The installer should keep its exact-match checks. A substitution that no longer matches should identify its missing source at installation.

Use the key `tune`, for example `visit.html?scene=valley28-4&tune=post`. The selection exposes boolean fields noise, motion, post and reuse. The initial profile is fixed for a document. Navigation loads another document. Pair ownership remains explicit even if future controls allow live switching.

### 4.1 Replace repeated noise arithmetic with a filtered lookup

Procedural materials need smoothly changing values. The product's GLSL `noise(vec2 p)` computes the integer cell containing p, hashes its four corners and interpolates their values. A shader can repeat this operation at several scales for every visible pixel. The local renderer stores the corner hashes in a single-channel texture and lets texture filtering interpolate.

Reuse the table construction in `worlds/luma/eyes.js`. Move it into a shared module so the local stage and the visit shader use the same implementation. The existing table contains 256 by 256 half-precision values, or 128 KiB before driver overhead. Its period is inherited from the earlier renderer. It trades precision and repetition for less arithmetic. There is no assumption that this period is ideal for a new material.

```text
cell = floor(p)
f = fractional part of p
smooth = f * f * (3 - 2 * f)
uv = (cell + smooth + 0.5) / tableWidth
return sampleLevelZero(table, uv).red
```

The half texel places integer lattice points at texel centres. Repeat wrapping connects the last cell to the first. Use the product stage's uniform set before it is copied for water and derived materials. Replace only the known helper. Other random functions may be used to discard fragments or decide which parts appear. A wholesale text replacement would make those changes hard to attribute. Check materials which use the same source with different uniform maps, including the games' dark shaders. An inactive sampler or a sampler count beyond the device limit can invalidate the experiment.

The shared helper should export `numbers()` for the lazy texture and `tableNoise(text)` for shader source. The stage module constructs its noise source before assembling shared shader text. Bind the same sampler name in the constructor's U object before creating surface materials. Water copies U with a spread expression, and derived game materials can select their own uniform map. Inspect final shader compile and link errors in both games. In particular, successful compilation of the book cannot validate the dark game programs.

The simple alternative is to leave the hashes in arithmetic instructions. Texture reads can cost more on a memory-constrained processor. Measure the profile before choosing it. Inspect torn leaf edges as well as broad ground fills, since a small random change near a discard threshold can affect coverage.

### 4.2 Reduce visual update frequency without slowing the game

The stage keeps acting nodes with state and moving nodes with values evaluated over time. The session decides what has happened. Later code resolves visual properties, transforms descendants and rewrites geometry. A distant visual update can be deferred. A collision or a pickup must still be evaluated at the usual simulated time.

Use the fork's existing `rests(node)` policy in one shared implementation. It identifies an owner near the top of each graph branch. All descendants of that owner should agree within a step. The owner has a phase so that unrelated branches do not wake together. Near and visible branches get the shortest interval. More distant and rear branches get longer intervals. The inherited policy uses a 9 m all-direction region, 14 and 26 m distance transitions and a forward dot-product test corresponding to a 60 degree half-angle. These are existing comparison settings from `TwoEyes.rests`. Retain them initially to isolate the cost of porting that policy. Their visual suitability for a new place must be tested.

```text
advance the session, including guest and tables
if this is the first update, allow all visual work
otherwise reuse a branch decision within the step
for acting nodes still requiring a visual update
    include the node only on its selected step
for moving nodes
    skip deferred evaluations
    use the current absolute clock on the next evaluation
refresh changed branches, skins and lights as usual
```

The original method gives each newly encountered owner the next integer phase. Keep the owner and phase when a branch changes distance bands. Recompute the interval, then allow the update when (step + phase) modulo interval equals zero. The interval is one inside the near band, two in the middle and four beyond it for visible objects. An object outside the forward cone beyond the all-direction region waits six steps between updates.

An alternative would run the whole simulation less often. That changes input response, authored timing and collisions. Avoid it. The actual savings may be small if a product uses table-driven animation or spends most of its time on terrain. Count deferred evaluations and test a pickup and a map. Geometry attached to an actor can lag the actor’s authoritative state, so check moving light sources and abrupt turns.

### 4.3 Simplify the glow filter

The native bright pass extracts contributions into `B.a`. The stage alternates horizontal and vertical blur through `B.b`, using radii based on 1 and 2.2 times the authored spread. A single horizontal pass alone would leave a directional blur. Retain a complete horizontal and vertical pair, with the existing larger radius to preserve a broad halo. This removes two fullscreen draws at the bloom target size when glow is enabled.

The current target order is bright into A, horizontal 1 into B, vertical 1 back into A, horizontal 2.2 into B and vertical 2.2 back into A. Remove only the first horizontal and vertical draws. Both chains finish in A, so the later pen reads from the same target.

Disabling the entire glow stage is simpler but would remove a visual cue in dark places. Keep the game’s ray conditions, lamp, surface print and exposure measurement. Check bright points against a dark background. Less blur can make their centres stronger even when the elapsed time barely changes.

### 4.4 Reuse the left image for a new right-eye viewpoint

The local landscape renderer has a specialized path called lending. It can retain intermediate colour and depth, draw uncovered geometry and treat transparent materials separately. Its assumptions include a particular arrangement of multiple render targets and generated shaders. The incoming engines lack several of those operations. Importing the local class unchanged already failed in LUMA-011.

For the experimental visits use the existing depth-aware presentation grid. A completed left picture has a stored eye position, orientation, projection and depth grid. The renderer already knows how to move that source to the current eye. For the right destination use the true right camera offset and lens, even when selecting the left source. Keep the normal independent-eye path as the comparison and for quality-sensitive use. This simpler algorithm has a specific cost. It cannot reconstruct geometry never visible from the left.

Let r be the source ray with forward depth one and z the depth of a visible point. Its source position is z times r. Let Q rotate from source to destination coordinates and t translate the origin. Perspective division gives the same projected point for `Q(z r) + t` and `Q r + t / z`. The latter uses the inverse depth already sampled on the grid. For a horizontal baseline the apparent shift before lens adjustment is proportional to focal length times eye separation divided by depth. A flat duplicate of the left image would lack that variation.

```text
left job
    draw and retain left colour, grid, pose and lens
    mark the pending pair with its source choice
right job
    if independent, draw the right view as before
    otherwise complete the pair using the stored left source
presentation for destination i
    select source from the published pair
    compute motion from the source pose to current eye i
    project using lens i
    draw foreground boards from eye i
```

A menu may change between drawing and presentation. Store the decision on the pair rather than consulting a changing switch while displaying an old buffer. Keep the same publication order for the first implementation. Leaving the right job in the schedule preserves the rule that no simulation step can intervene. Measure the residual scheduling cost before changing the scheduler.

Completion and presentation are separate. The right job publishes the buffers before the display reads them. The jobs can span refreshes. Even a cheap right job may occupy a scheduler slot that could otherwise start a new step. The warp is charged to presentation on every refresh, including refreshes that draw no scene geometry.

The closest column in the opening example is the difficult case. The other eye can see a strip of wall that is missing from the left texture. The warp may stretch the column or background there. Glass can have a different colour or reflection in each eye. The native treatment of transparencies cannot be recovered from a final colour alone. Keep this mode explicit. A test that examines an unused right target would test the wrong thing. Read the presented right half, compare it to an independently drawn right view of the same moment and compare both with a flat left duplicate. Test zero IPD separately with unchanged source and destination poses. Check that a foreground board still gets its right-eye transform.

## 5. API and file reference

Read the files in execution order. The sources for a product’s stage are generated under `worlds/web/build/visits/<product>/lib`. Record the importer change that generates them. The corresponding archive path begins with `source/<product>/site/lib`.

| File or API | Contract to inspect |
|---|---|
| `worlds/collection/import.py`, `stage(data)` | Performs checked substitutions before writing each generated stage. |
| `worlds/build.mjs` | Emits the modular viewer and shares the Three.js module. The standalone local page has a separate build mode. |
| `worlds/luma/visits.js`, `visit(params, pilot)` | Selects the engine, compiles or generates a scene, constructs the stage, returns a land and services. |
| `worlds/luma/world.ts`, `refresh` and `toil` | Selects a job, keeps input live and presents the last complete result. |
| `worlds/luma/turns.ts`, `Turns.judge` | Uses CPU and GPU costs to decide whether another step fits beside a right draw. |
| `reverie/luma/schedule.ts`, `Budget.judge` | Chooses scale and job count. A CPU bottleneck does not automatically justify fewer pixels. |
| `worlds/luma/binocular.js`, `hold(head,view,scale,turn)` | Records the pose, scale, separation and camera for visibility testing. |
| `world(i)` and `present(head,view,both,dim)` | Complete one eye and publish a pair, then display the published data with current optics. |
| `worlds/luma/eyes.js`, `TwoEyes` | Earlier optimized implementation. Read its shader helper, cadence and local geometry reuse separately. |
| `worlds/test/visit-cost.mjs` | Fixed-work measurement. Arguments specify comma-separated modes followed by scene or product names. |
| `worlds/test/collection.mjs` | Chrome exercise for entrances, RGB differences, movement, maps, pickups and mouse photography. |

## 6. Review and delivery

Start with the simple valley and test the generated games before deciding a result generalizes. Run `pnpm collection` after source changes. The known duplicate `ease` key warning comes from the existing manual. It is distinct from a WebGL shader link error. Watch page exceptions and shader diagnostics rather than checking only the title.

- Run `pnpm test` for the TypeScript and input contracts. Add tests for the profile selection and any newly shared policy.
- Run `pnpm test:eyes` for the local ball and reflection checks. The local drawing path must still produce two independent views when requested.
- Run `pnpm test:collection` and `node test/visit-journal.mjs`. A stored visit should reconstruct its world and position. Verify profile persistence separately.
- Measure each new switch against `base`. Recheck the combined setting and inspect image errors. A result below the variation of repeat runs should be called inconclusive.
- Run the product using the mouse and the simulated tracker. Only call a mode comfortable after a wearer has tested it on the intended hardware.

If a scene disappears, first verify its generated source, linked uniforms and the first pair's ready state. If the right view appears frozen, inspect which source the published pair references. If a creature stops participating in a rule, trace session updates before touching the animation cadence. If a speed gain appears only with automatic resolution, report the changed pixel count alongside the timing.

## Later

- Measure head motion to physical display latency with a wearer and appropriate instrumentation. Browser timings end before physical presentation.
- Port geometry-based hole filling if the right-eye comparison shows that missing surfaces limit usability. It requires product-specific depth and transparency handling.
- Evaluate new distance thresholds only after recording motion and error by distance. The initial comparison deliberately reuses the earlier policy.
- Compare complete browser games separately if equivalent simulation workloads become available. Their interface and progression make them different workloads today.
