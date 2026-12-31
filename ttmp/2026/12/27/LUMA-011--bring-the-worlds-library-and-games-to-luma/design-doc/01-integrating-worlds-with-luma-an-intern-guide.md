---
Title: Integrating Worlds with Luma - An intern guide
Ticket: LUMA-011
Status: active
Topics:
    - rendering
    - stereoscopy
    - performance
    - webgl
    - web
DocType: design-doc
Intent: long-term
Owners: []
RelatedFiles:
    - Path: repo://worlds/build.mjs
      Note: Build and offline HTML
    - Path: repo://worlds/lib/stage.js
      Note: Renderer to reconcile
    - Path: repo://worlds/luma/eyes.js
      Note: Stereo cameras, reprojection and eye reuse
    - Path: repo://worlds/luma/realm.ts
      Note: World interface
    - Path: repo://worlds/luma/vast.js
      Note: Streaming and per-place simulation
    - Path: repo://worlds/luma/world.ts
      Note: Frame jobs, selected realm and input
ExternalSources: []
Summary: Measured comparison of three December 25 source trees with the Luma fork, including a staged plan for stereo scenes and games.
LastUpdated: 2026-12-27T22:12:08.873921792-05:00
WhatFor: Onboard a contributor to the procedural engine, the textbook and the glasses runtime.
WhenToUse: Before importing content, changing Stage or adding a new playable world.
---

# Integrating Worlds with Luma - An intern guide

**LUMA-011 · Engineering guide · 27 December 2026**

## 1. What we should build

Imagine reading chapter 28, changing the material of a chair, then walking around the valley containing that chair in the glasses. Now imagine taking the lift into an entire floor of Understorey. A reviewed copy of the edited scene would be prepared for that visit. The first trip needs a scene compiler, an artist's kit and a camera. The second also needs a world generator, collision rules, lights, memories, an audio listener and a way back. Both trips need the same two eyes.

**Keep the local display loop. Bring the book and both games over as intact browser experiences first. Then port their worlds to that loop, starting with one small valley.** A reader should still be able to use the editor, run exercises and play the original games while the stereo work proceeds. The first milestone that demonstrates the combination is a head-tracked `valley28-4`. It puts the book's Understorey kit in a small, reproducible scene. The full building is a separate milestone.

The most useful finding is that all four original scenes produced **exactly the same ordered names and placement matrices** in this checkout and in the new book. That gives us a bridge for testing a newer compiler. Swapping the whole library failed at link time on every candidate. Source inspection shows that the two sides also disagree on what it means for a picture to be ready, which camera owns the picture and when the world may change.

This is an investigation and an implementation plan. The numbered experiments in the ticket ran on the supplied files. Everything described as proposed, including new paths and interfaces, is work for the implementation branch. No product has been replaced.

### Scope and inputs

- The reference inputs are Git revision `9cc68f3`, the December 25 ZIP identified below, and the trusted programs shipped in it. The book keeps all 28 chapters, field guide, index, editable scenes, live instruments, media and the downloadable library. The standalone games keep their own controls, art direction and progression.
- Stereo targets the existing Linux VITURE Luma Ultra setup and its simulator. The window target uses the existing mouse and keyboard path. Preserve the local offline HTML for the long walk and six lands. Serve the larger products over HTTP with their module trees.
- Stereo launches address a curated scene by its shipped ID, or a game by its own floor or night settings. The first scenes use the prepared `show` programs listed below. The first walks use each game's default entry and a generated layout. Expand by testing the mechanics used by each additional scene. Reading a chapter or operating a chart remains a browser task.
- An edited program runs in the textbook's editor. The glasses launcher accepts reviewed content identifiers and game configuration, never executable source from a URL. Sending arbitrary live editor programs into the tracking and journal origin is outside this design.
- The experiments covered Node, build linkage, source generation, shader source checks and data. They did not establish rendering quality, frame time, device comfort, browser permissions or physical synchronization. The acceptance tests distinguish those questions.

### How to use this guide

On your first morning, reproduce the scene experiment in section 3. Read `worlds/luma/six.ts` beside `worlds/test/bench.js`. They both turn a program into a visible world, with different assumptions about the visitor. Then follow one update through sections 4 and 5. Use sections 6–9 when working on the book, games or shared engine. The implementation sequence and checks are in sections 10–12.

## 2. What is in the two workspaces

Paths starting with `worlds/`, `reverie/` and `viture-web3d/` are relative to the Git root. In this guide **B**, **U** and **N** mean the three directories under `worlds-workspace/source/` named `book`, `understorey` and `ninety-nine`. Thus `N/site/lib/stage.js` means the renderer in Ninety-Nine. Line numbers refer to these snapshots. Search by symbol after moving code.

`worlds/SOURCE.md` records an import on December 23 from a *different* archive. Commit `b84a28a` contains the unchanged library, vendor files and four scenes. Git provides a precise before-and-after for local work. The new ZIP has no Git history. Its briefs describe the line of descent but do not prove a particular merge base for the later forks.

```text
Earlier Programs that write worlds
  |
  +-- Dec 23 import b84a28a
  |     +-- local Stage edits and TwoEyes
  |     +-- six lands, Vast, long walk, offline page
  |
  +-- continuing book work
        +-- B   chapters 1-28, island, kits
        |
        +-- U   Understorey, a floor in a building
              |
              +-- N   Ninety-Nine, a night in a valley

Lines indicate provenance, not merge commits.
```

The repository has several generations of experiments. `viture-web3d/` owns tracking, display setup, optics and Starfall. `sensor-lab/` investigates the device. `reverie/` has an older world application and still supplies the pilot, budget and stopwatch used by Worlds. `worlds/lib/reverie.js` is a JavaScript re-export module inside the newer engine. Those two uses of “Reverie” are easy to confuse. Start new work in `worlds/`.

### Which copy answers which question?

| Question | Start here |
|---|---|
| What did a reader receive? | `ready/book/index.html` and its siblings |
| What did a player receive? | `ready/understorey/` and `ready/ninety-nine/` |
| Where is the editable program? | `source/`, built separately per product |
| What was attempted afterward? | `branches/`, `notes/handoff/`, end of `notes/state.md` |
| Which behavior is specific to this laptop? | `worlds/luma.sh`, `viture-web3d/` and root README |
| Why do the frame jobs run in this order? | `worlds/luma/turns.ts` and LUMA-008/009 |

Packed trees contain 492 files and 61,291,634 bytes for B, 36 files and 7,637,498 bytes for U, and 45 files and 8,030,440 bytes for N. These are uncompressed file sizes, not initial network transfers. Many modules are loaded only on demand. Keep `ready/` for reference. Editing a Rollup chunk there loses the change on the next build.

The last historical state entry names book `e7d55236`, Understorey v7 and Ninety-Nine v2. Treat them as labels from the author's notes. The source can be ahead of the packaged edition. For instance, the supplied Understorey patch fails forward and checks cleanly in reverse against U. Applying it a second time would be a mistake.

### File comparison

These counts include every regular file recursively under the two library roots. “Changed” means the same relative path with different bytes. “Only” counts names present on just one side.

| First / second | Same | Changed | Only first | Only second |
|---|---:|---:|---:|---:|
| Import / local | 88 | 2 | 0 | 0 |
| Import / B | 49 | 41 | 0 | 208 |
| Import / U | 46 | 44 | 0 | 259 |
| Import / N | 46 | 44 | 0 | 278 |
| B / U | 158 | 119 | 21 | 72 |
| U / N | 203 | 74 | 72 | 91 |
| B / N | 134 | 98 | 66 | 136 |

The ZIP libraries have 232 paths in common, 134 byte-identical. All vendor trees match the local copy, including Three.js r160 and compiler-toolkit. This makes vendor reuse straightforward. Equal bytes alone do not prove that a module can move unchanged. A relative import may resolve to a different implementation in another product. For instance `tables.js` matches across the ZIP, but `session.js` differs between B and the games.

Only `stage.js` and `press.js` were edited within the 90 local library files. The much larger local contribution lives in `worlds/luma/` and the test programs. Conversely, the most recent game tree lacks 66 paths present in the book. Selecting a winner by date would discard working features.

## 3. Reproduce the investigation

Use the repository root, Node 24 and the local `worlds` dependencies. The scripts are relative to the ticket, and their captured output is under `various/`. Script 01 verifies the input digest before comparing files. Keep the original ZIP. The ticket deliberately does not redistribute its contents. The source notes leave the book's license open, and the vendor notices cover specific dependencies.

```sh
T=$(echo ttmp/2026/12/27/LUMA-011--*)
S=$(realpath "$T/scripts")
Z=~/Downloads/worlds-workspace.zip
python3 "$S/01-compare.py" "$Z"
work=$(mktemp -d)
unzip -q "$Z" -d "$work"
W="$work/worlds-workspace"
B="$W/source/book"
U="$W/source/understorey"
N="$W/source/ninety-nine"
```

The SHA-256 of the December 25 archive, split for print, is

```text
29489895a0b9585bcc1b345e596b4656
85578a0c4e78c1c9312dc4921455b960
```

Join the two lines with no space. Run these commands against a trusted extraction. Script 02 executes demo code using the book's own evaluation pattern. Like the chapter checks, it is not a sandbox.

```sh
(cd worlds && pnpm install --frozen-lockfile)
(cd worlds && pnpm test)
node "$S/02-scenes.mjs" "$B" local
node "$S/02-scenes.mjs" "$B" book
(cd "$U" && node "$S/03-games.mjs")
(cd "$N" && node "$S/03-games.mjs")
node "$S/04-link.mjs" "$W"
python3 "$S/05-patches.py" "$W"
```

01 reads pinned Git objects. 02 and 04 use the working copy so you can rerun them as you port the engine. The recorded results are for `9cc68f3`. Start in a full clone with those commits available. Make a fresh extraction for experiments that rewrite source. Script 05 applies patches only inside its own temporary copy.

### Experiment A. How far can we get with the original engine?

I selected the entire local scene set plus one example each for sound, a scripted walk, stacked floors, role assignment and the Understorey kit. The selection isolates features. It is not a statistical sample of chapter compatibility. For each run, load `even.js`, import the public API, resolve available late modules, capture `show`, call `partAndPlace` and `compile`, then hash each copy's name and matrix in traversal order.

| Book demo | Local result | Book copies |
|---|---|---:|
| `basin-4` | same digest | 1,962 |
| `garden-3` | same digest | 16,283 |
| `garden23-1` | same digest | 1,316 |
| `valley` | same digest | 6,634 |
| `brook24-1` | missing `.voice` | 1,009 |
| `first25-1` | `visit is not a function` | 135 |
| `storey26-1` | missing `deck` | 2,460 |
| `chair28-1` | missing `reed` | 503 |
| `valley28-4` | missing `bare` | 417 |

The export counts are 290 local and 371 in B, before late imports. `first25-1` is especially useful. The older `walk` traverses copies. The newer `ways.js` also builds a route from coordinates. Seeing the name in both APIs does not establish the call contract. The hashes in `various/scenes.txt` test placement before simulation. They say nothing about triangle data, material choice, session dynamics, sound or final pixels.

### Experiment B. Can we swap the library directory?

Script 04 builds the actual `world.ts` entry with esbuild in a temporary tree. It replaces only `worlds/lib` between runs. Local output was 2,942,514 bytes of JavaScript, with an existing duplicate `ease` key warning in `manual.js`. Each substitution failed on the same two imports, `hidden` and `torn` from `stage.js`. The script prints expected link errors so all four cases can be observed. Read the output, not just the exit status.

I also tried a textual three-way merge using `git merge-file -p` with the original local import as a reference base. `press.js` had no text conflicts. `stage.js` had 9 for B and 17 each for U and N. See `various/comparison.txt` for nearby source. A clean merge in the brush code still needs visual tests. The games generate their own pens.

### Experiment C. Do two seeds meaningfully change the games?

Script 03 reads the lazy results of `atlas(options)` in fresh processes per game. Seed 1 uses the authored layout. Seed 2 uses `shape: "any"`, as each `floorOf` does for subsequent seeds. These exercise the two layout paths. Importing `floorcode.js` in Node reached `lab.js` and failed on browser-only `matchMedia`. The probe uses the two explicit input objects. Test URL parsing in the browser.

| World | Ways | Wonders | Finds | Growth layers |
|---|---:|---:|---:|---:|
| U floor 1 | 48 | 33 | 32 | 404 |
| U floor 2 | 21 | 20 | 23 | 295 |
| N night 1 | 12 | 18 | 31 | 108 |
| N night 2 | 5 | 12 | 28 | 73 |

The first wonder keys were `hull` in U and `train` in N. These are cheap generation checks compared with drawing a floor. They do not count visible meshes or establish walkability. A wrong product import can still return a perfectly good `atlas`. Check the key and counts together.

### Experiment D. What should come in from branches?

Every N patch checked cleanly on its own. On a scratch copy in order A, D, E, I, J, then B, C, F, G, the first five and B applied. C conflicted at `hillface.js`, F at `wake.js` and G at `parade.js`. The script skips failed patches. This is one measured order, not a statement about every possible ordering. Four filenames carry `-wip`, including G despite the shorthand in the notes. No patched result was played. Keep these changes separate from the import and stereo port. See `various/patches.txt`.

## 4. How a description becomes a world

This is a procedural engine. A program specifies what to make and where to put it. A small number of rules can produce thousands of copies. A copy is an occurrence in the scene graph. A mesh is a rendering resource. One mesh can draw many copies in one graphics command through instancing. Counting copies, triangles and draw calls answers three different questions.

```text
chapter listing, land recipe or game world
              |
       part + arrangement       place
              |                   |
              +--- partAndPlace --+
                       |
                  compile(...)
                       |
                 graph of copies
                  /           \
       sessionFor(...)       Stage.show(...)
         agents, rules       meshes, materials
                  \           /
                  Stage.tick(...)
                       |
             camera and draw passes
                       |
              print, then display
```

### Follow a chair

Open `B/src/demos/chair28-1.js`. A seat and a back are boxes. A leg is a tube emitted at four points. The author defines the chair once. The arrangement determines how many legs appear and their transforms. The chair becomes an asset of a kit, takes the role `seat`, and a valley places that role beside its pond. Most of the 503 copies you measured belong to the rest of the valley.

- A **part** describes form, tint, children and possibly behavior. `core.js` owns the description and graph. `shapes.js`, `forms.js`, `forge.js` and `skin.js` supply different ways to construct surfaces.
- An **arrangement** supplies placements for an emission. Read `points` for explicit locations, then `scatter` and `ring`. A field samples something such as ground height at a position. Always carry the scene seed, ground and habitat into compilation.
- A **place** in `stage.js` describes the surroundings and drawing choices. It can specify terrain, water, a sun, palette, camera, print and, in later libraries, growth or a walk. The normalized place may differ from the one in the listing.
- An **agent** has changing state. A session advances rules and positions. `sessionFor` in `tables.js` selects an ordinary session or the table implementation from the normalized input. Feeding it only a graph can silently lose the table request.
- A **print** is a program for combining the rendered buffers into the final appearance. `press.js` builds the shader, `prints.js` supplies choices and `luma/looks.js` supplies looks designed for two eyes.

Read `B/site/lib/judge.js` at `partAndPlace` and `walkable`. A scene can be a higher-level object, such as a region or page. Normalization can add a trail and growth before compilation. `B/site/lib/later.js` loads `island` and `understorey` when needed. The compact Node experiment follows `B/checks/run.mjs`. The browser needs a session and renderer as well.

```text
Illustrative browser flow, one prepared listing

load even.js before evaluating the scene
await compiler()
await fetched(...missing(listing))
capture the listing's show arguments
shown = partAndPlace(thing, where)
s = shown.where.state
land = s.ground ?? s.base ?? 0
graph = compile(shown.part, {
    seed: s.seed, ground: s.ground ?? s.base,
    habitat: s.habitat, ...explicitSceneOptions
})
stage = new TwoEyes(shown.where)
stage.session = sessionFor(shown, graph, {
    height: reader(land), land,
    water: s.water ?? -Infinity,
    onChange: requestGraphRefresh
})
stage.show(graph)
attach the foreground scene
warm the session and shaders during loading
publish after the first complete pair
```

In the proposed stereo host, `requestGraphRefresh` marks a pending update. Rebuild the display lists at a moment boundary. A callback between the two eyes must not replace the scene. The browser's full editor also supports outputs that are not single walkable scenes. Keep those in `lab.js`. Use `worlds/test/bench.js:build` as an example of building a trusted scene. Production launches should import a prepared module rather than evaluate text received from the browser.

### What the local two worlds teach us

**Six lands.** `worlds/luma/regions.js` contains the recipes. `six.ts:build` compiles one, attaches a session, warms it, calls `stage.show` and derives solids and readable objects from the meshes. `guide.js` supplies descriptions. The traveler's position is written back so creatures respond. `six(front).open` keeps a bounded cache and disposes old stages. `wander.ts:through` checks a crossing of an arch plane, `beyond` chooses the neighbor and `inside` places the visitor. Start with this lifecycle for a self-contained chapter scene.

**The long walk.** `valley.js` maps a distance along the route to world coordinates and back. `cast.js` defines scenery and landmarks. `long.ts:long` builds one `Vast`, uses a generator to prepare the landscape in slices and drives `story.ts`. The chapter names in its menu are geographical regions identified by `way/…`. They are independent of the numbered textbook chapters.

`Vast extends TwoEyes extends Stage`. Read `worlds/luma/vast.js` at `Scenery.prepare`, `grow`, `sift`, `Ground` and `Vast.tick`. A plant's geometry is built in a few variants and welded, so a distant tree is placed as one object. Cells grow around the visitor. Ground tiles are finer nearby. Named places keep their own graph and simulation state. The stage swaps that state with `pack/open` and calls `Stage.prototype.tick` for awake places. `Hill` and `Swarm` implement special story effects. `long.ts:spare` feeds the loader after display submission.

This explains two decisions. First, preserve `Vast` and its assumptions about mesh attributes and per-place state when updating `Stage`. Second, start the games with their own terrain and population systems. Converting a generated floor to long-walk scenery would lose its multi-level paths, discovery state and reasons for placing each object. Port a specific optimization only after identifying which pass is expensive.

## 5. How the glasses see the world

### From a pose to a ray

```text
Luma Ultra via USB            simulated source
         \                         /
          viture_bridge.py  (Python)
             |                 |
   WebSocket 8765         HTTP 8000
       pose stream        web + /kept/
             |                 |
       BridgeGlasses       world.ts
             |                 |
             +---- Pilot ------+
                    |
          predicted central head
            /                \
       left camera       right camera
            \                /
             completed pair
                    |
        latest pose + calibration
                    |
        side-by-side display + UI
```

`worlds/luma.sh` chooses `web/long.html` or `web/index.html`, builds when needed, and starts the simulator or `viture-web3d/track.sh` in `sbs60`. Hardware launch also depends on the vendor SDK, display modes, X11 and window placement. See the root README before connecting hardware. The device supplies motion through the bridge. It displays a wide desktop surface over the video connection. The page owns both projections.

1. `viture-web3d/bridge/viture_bridge.py` streams pose fields `t,p,q,s`. The timestamp is in seconds. `q` on the wire is scalar first. `viture-web3d/web/xr.js:BridgeGlasses` retains the latest sample. `reverie/luma/pilot.ts:observe` rearranges it from `[w,x,y,z]` to `[x,y,z,w]`. A second reorder makes an upright head appear rotated.
2. `Pilot.head(ahead, turn)` combines the tracked offset from the recenter origin, body translation, body yaw and roll trim. Prediction uses recent samples and walking velocity. `recenter` changes the reference frame. Preserve real head tilt when looking around. The world uses meters, Y up and forward along negative Z at identity.
3. `world.ts:view` converts dimensions and alignment to device pixels. The width is for one eye. `stereoControls` supplies effective separation in meters, including the user's depth setting. Pass this once. The page detects a wide stereo surface by aspect ratio. A normal simulator window can exercise the bridge without exercising two separated projections.
4. `eyes.js:hold` saves a predicted central pose and constructs a wider symmetric rendering frustum. `aim` positions each eye at its rotated horizontal offset. A camera covering both eyes is available for visibility tests. `lens` shifts the displayed projections for calibration and convergence. Existing constants describe a 52-degree diagonal and a four-meter plane of zero disparity. Use these existing optics. Pointing the cameras inward would add vertical disagreement away from the center.

For a simple diagnostic, let `f` be horizontal focal length in pixels, `b` be separation in meters, and `z` be forward distance. With user alignment zero, the magnitude of left-minus-right horizontal disparity is `abs(f * b * (1/z - 1/4))`. At four meters it vanishes. It changes sign across that plane. Render a centered marker nearer, on and beyond the plane. Check the sign reversal and equal heights before debugging a stylized scene.

### Three clocks, one simulation

A display refresh is an opportunity to put something on screen. A world moment is one advance of simulation. A completed pair contains two views of the **same** moment. At 60 Hz the nominal refresh allowance is 1000/60, about 16.67 ms. The scheduler can display a new head pose every refresh even when it cannot simulate and draw two new views that often.

```text
Ordinary two-eye order, after first pair

refresh           A         B         C         D
expensive job   step 8    left 8    right 8   step 9
pair shown         7         7         8         8
current pose       A         B         C         D

When the budget permits joining jobs

refresh           A         B         C         D
jobs            left 8    right 8   left 9    right 9
                          step 9              step 10
pair shown         7         8         8         9
```

Read `world.ts:refresh`, `toil`, `step`, `aim`, `show`, `tell` in that order. Each refresh observes input and moves the pilot. A `step` advances `land.clock`, runs `land.step`, ticks the stage and plans shadows. The left job aims again, fixing the actual pose for the pair. The right job uses that same held state. In the one-eye window the left job completes the picture. `TwoEyes.world` swaps the two pair slots only on completion. `present` always reads the last finished slot and uses its stored body turn across a snap turn.

```text
Proposed integration into the existing refresh loop

observe head, collect actions, advance body once
if loading: show progress and yield
for job in the existing scheduler's jobs:
    step:
        accept pending assets and game changes
        advance land clock once
        publish traveler, lamp and game events
        stage.tick(clock, dt, pointer)
        update listener from central head
        plan shadows if due
    left:
        hold pose and render settings for this pair
        stage.world(0)
    right:
        stage.world(1)
present last complete pair at latest head pose
spend remaining streaming allowance, collect times
```

Do not add a separate timer for `Wander.drive`. `Stage.tick` already calls `session.tick` and adopts updates. Calling `Host.advance` alongside it doubles simulation and draws an extra view. A step joined to a right eye belongs to the **next** moment. Commit worker results, new exposure and changes of style at the next safe boundary. A screen resize, jump to another location or world switch invalidates the old pair. Restart the job order and reset elapsed time after loading.

### Where the time goes

`worlds/luma/turns.ts` owns job order. Level 0 separates jobs, level 1 joins the right eye to a step without a shadow refresh, and level 2 can join either step. `Turns.shadows` alternates by moment. `Turns.judge` uses both missed refreshes and CPU/GPU load. `reverie/luma/schedule.ts:Budget` chooses internal resolution and whether two jobs fit. `budget.jobs === 2` executes consecutive jobs in `world.ts` independently of the join heuristic. `Guess` supplies a window estimate when GPU timing is unavailable.

`reverie/luma/stopwatch.ts` and `window.worlds.status` separate these measurements. Read `fps` for refreshes, `worlds` for completed pictures or pairs, `scale` for internal sharpness and `busy` for page-side job timings. The GPU can work while the CPU prepares the next command. Adding CPU time to GPU time would charge that overlap twice. A busy CPU spending time generating a forest gains little from a smaller image.

The historical LUMA-009 diary, step 4, reports a real tradeoff at sharpness 0.5. At 1,322 m the level-2 trial went from 19.4 to 28.9 moments/s with late refreshes from 2.4% to 3.5%. At 520 m it went from 19.6 to 26.5 with late refreshes from 2.7% to 11.6%. These are earlier runs under different load, not targets for either new game. They explain why the scheduler backs off. Report late refreshes and pair cadence together.

### What is inside a rendered eye?

```text
geometry and light
  -> shadow / lamp maps when due
  -> water bottom and reflected view when needed
  -> visibility selection
  -> depth of suitable opaque objects
  -> color, shape including depth, material hints
  -> glow and light shafts where enabled
  -> pen / outline -> paper -> saved eye texture
  -> depth grid + latest head -> screen viewport
  -> foreground boards at this eye's current pose
```

`worlds/lib/stage.js:colored` draws depth first for eligible surfaces. Expensive color shading then runs mostly on visible pixels. A torn leaf has holes decided by the fragment shader. A solid depth pass would occlude the scenery through the holes. `torn`, the beam and transparent material checks prevent this. `mirrored` reflects the complete camera transform, including a sideways head tilt. Preserve it for water.

`TwoEyes.tailor` edits shader source to fix strokes to surfaces, replace repeated noise arithmetic with a texture and use smaller depth samples for dark corners. `press.js:brush` makes paper roughness suppressible. `looks.js` removes screen-anchored grain. Such grain looks plausible in one still but can move across the world during a head turn. The dark looks also exploit the fact that black on the see-through display lets the room show through.

There are **two different kinds of reuse**.

- **Across eyes**, `TwoEyes.buffers/colored` and the `TAKE` shader save left-eye information. For parallel eye cameras a point shifts horizontally by approximately focal length times separation divided by depth, before the final lens shift. The right view uses near depth to check correspondence. It shades disoccluded near surfaces and handles transparency separately. Far gaps are approximated. The current reach defaults to 40 m. Thin railings, luminous edges and moving hair are particularly revealing tests. `lends = false` is the existing way to draw both eyes fully.
- **Across refreshes**, `carry` computes the old eye's pose in the new eye's coordinates. `present` moves a depth grid using a transformed ray plus translation scaled by inverse depth. Distant points hardly move under translation. Newly exposed surfaces cannot be recovered from that picture. The wider view helps at edges. `moves = false` retains rotation and removes translation. Inspect both settings independently of `lends`.

`front` is rendered after that transformation with the current eye camera. It keeps text sharp while the world is being reused. This is where a lamp indicator, a short clue or a game map belongs. A single flat HTML overlay across the side-by-side framebuffer would place different content in front of each eye.

## 6. Keep the book alive

The textbook is also a test suite for the engine. A paragraph can quote a source region verbatim. A number in the prose can be checked by running the example. A change to a function name, generated asset count or comment marking the end of an excerpt can break the lesson even if the scene still renders.

### A reading path for a graphics programmer

| Chapters | What to learn | Read beside the text in B |
|---|---|---|
| 1–5 | Emission, terrain, sites, walking and streaming | `core.js`, `terrain.js`, `sites.js`, `tiles.js` |
| 6–8 | Growth grammars, sockets, landmarks | `grow.js`, `joints.js`, `wonders.js` |
| 9–15 | Habitat, limbs, skin, gait and decisions | `habitat.js`, `skin.js`, `session.js`, `circuit.js` |
| 16–18 | Lighting, printmaking and evaluating a generator | `light.js`, `press.js`, `judge.js` |
| 19–21 | Program generation, data tables and meaning | `kernel.js`, `tables.js`, `meaning.js` |
| 22–24 | Offline light, shared worlds, spatial sound | `lightbox.js`, `share.js`, `listen.js` |
| 25–26 | Designed walks, routes and stacked surfaces | `ways.js`, `feet.js`, `island.js` |
| 27–28 | A world as a dependency graph, interchangeable kits | `systems.js`, `kits.js`, `bare.js` |

Filenames in this table are under `B/site/lib/`. For the stereo port read 1, 4, 16, 17, 19, 24, 26 and 28 first. Those cover the scene, walker, render passes, startup, ears, surfaces and art substitution you will touch directly. Chapter 22's expensive light calculation can continue as a textbook instrument. It does not belong in a refresh job.

### From manuscript to site

```text
src/masters + src/steps*.mjs -> generated demo tabs
src/chN.html + src/demos + src/guide.html
    + site/lib source regions + posters and strips
                    |
                 build.mjs
                    |
      site/index.html and test inventories
                    |
       pack.mjs + site/plays + runtime files
                    |
   dist/    chapters, media, chunks, worlds.js
```

`B/build.mjs` runs the step files, reads the public API and expands marked regions of source. Edit the master or step generator when it owns a tab. It writes `test/used.json`, `test/plays.json` and `test/terms.json`. In this extraction the build reported **605 scenes, 349 playgrounds, 268 terms and 259,703 words**. The glossary ordering check passed for all 268. There are 607 JavaScript files under `src/demos` and 373 under `site/plays`. Files on disk and items reported by the build are different populations. Use the generated inventories for navigation.

`B/site/lib/lab.js` owns the interactive reader, program execution, editing and scheduling of visible demos. `later.js` recognizes large optional names. `theater.js` gives a scene a larger view. `explore.js` is the desk and walking experience for the generated island. `B/pack.mjs` groups instruments by chapter, writes the standalone `worlds.js`, handles runtime-loaded files and transforms exponentiation for consistent math. Copying the generated HTML alone drops the instruments and their dependencies.

Use the supplied packed book as a baseline while preparing the source build. In a disposable B tree the following checks ran here without installing new packages.

```sh
cd "$B"
node build.mjs
node checks/terms.mjs
node checks/ch28.mjs
```

The last check printed `chapter 28 holds`. It exercises the role system, kit assets, listings and exercises. When packaging, install the pinned dependencies first. Keep the archived npm lock as provenance. For a pnpm workspace import each package lock using `pnpm import` in its own package root, compare the resolved Rollup, Three and font versions, then freeze the resulting lock. That conversion and the three Rollup packs remain implementation work.

### Reuse the book's mechanism for variety

`B/site/lib/kit.js` provides ready-made parts. `kits.js` creates a callable `kit(name)` with the ready-made functions attached. `asset` associates a factory with facts about the result. `roles.js` describes requirements for a role. `bare.js` declares the layout and behavior of a place in terms of those roles. A kit supplies the actual objects.

Read `valley28-4.js` in full. Its central expression is `show(bare.valley().in(understorey))`. Compare `game28-1.js` and `game28-2.js`. The guest can pick up nearby traces. Their state determines how they stack above the guest. One uses paper and the other combines tin and reed. Rules reference `guest` and `trace`, so changing the art does not require a second game loop.

This gives an inexpensive way to make many worlds. Keep a scene's layout and rules stable, change its kit, and test that each role still fulfills its job. For the pickup game, direct the same guest along the same route. Record the order of `taken` values with both kits. Distinct silhouettes with identical pickup order demonstrate a useful separation. The original example uses a click and follow camera. In glasses, use gaze to pick the point and forward the action to the same guest. Keep the wearer's view independent of the automatic follow camera.

`B/site/lib/understorey.js` exports an actual kit with a white-ink print. It does not generate U's building. The note proposing a Ninety-Nine kit is unfinished work. `N/site/lib/ninetynine.js` is a rendering treatment. It is not an implementation of `kit("Ninety-Nine")`. To add that choice later, use `kit`, declare the role bindings and register the late import. A list of shader names cannot provide the geometry a valley requests.

## 7. How the standalone games work

### Two products with related machinery

Understorey begins in a freight lift inside an immense building. Floor number determines the layout. The walker can discover routes, stop at landmarks and examine a world that keeps growing. The scale comes from the hall and districts, and the light comes partly from living things. Read `U/UNDER.md` for intent, then `U/site/lib/under.js`, `lift.js`, `regions/index.js`, `vault.js`, `gloom.js` and `tenants.js` for behavior. Test dark spans next to lights, the planks, low ceilings and a vertical route.

Ninety-Nine begins at a train in a mountain village. A night chooses the arrangement and kinds of transformations. The world uses sparse accents, strange objects, creatures and visual cues about things the visitor hears. Read `N/NINE.md`, `SCORE.md` and `ROUND2.md` as design notes. Inspect `nine.js`, `train.js`, `nights.js`, `yokai.js`, `figure.js`, `ninetynine.js`, `nightsound.js` and `seenheard.js` for the delivered version. Distinguish a planned encounter in the score from one observed in the application. Use the game's normal next-night logic and unlock state. Selecting a seed directly is useful for repeatable tests but does not exercise progression.

### Trace the first walk

The following paths are relative to the respective game's `site/lib/`. Nearly identical names hide real product differences.

```text
under.js or nine.js      floorcode.js
       |                      |
       +------ explore.js ----+
                  |
        ownplan.js / islandOf
                  |
           atlas / island.js
                  |
     systems.World -- elsewhere -- workers
                  |
        prepare, sceneSlowly
                  |
       furnished + darkened
                  |
         wander.js Host.make
        /         |          \
     graph     session       stage
        \         |          /
           Wander / Visit
   feet, guest, lamp, clues, sound, map
```

1. `floorOf(seed)` chooses the usual options. `floorCode(given)` and `readFloor(text)` encode and read addresses such as `floor-2` and `night-2`, including changes to the layout. Keep the product identity as well as the serialized settings. Seed alone does not identify a customized world.
2. `explore.js` prepares the selected world and owns transitions. `ownplan.js:islandOf` handles authored plans. `atlas.js` re-exports the world constructor from `island.js`. `atlas({...})` returns a world. The page-building form of `atlas` is also used to author rules. The controller should pass an options object.
3. `island.js:worldOf` builds a `systems.js:World` from a page of named calculations. A line can ask for another line, such as a trail depending on terrain. The result is cached. `world.get` asks for a named value, `world.follows` describes dependencies and `world.why` explains selected placements. `world.change` can reuse unchanged calculations. Reading everything just to populate a loading UI defeats the lazy design.
4. `world.prepare(tell,pause,wanted)` resolves the required data with progress, yield and cancellation callbacks. `elsewhere.js` registers the named page and knows which inputs can travel to workers. `helpers.js` chooses `worker.js` or `evenworker.js`. Worker code needs access to the same recipe. A closure containing the world cannot simply be sent to another thread.
5. `Host.make` consumes `world.sceneSlowly()`. Capture the generator's final return value. A plain `for...of` discards it. `gifts.js:furnished` adds game objects. `shift.js:darkened` selects the game's drawing and time rules. `partAndPlace` then gives the input to `compile`. Retain the original conditional `first` for budgeted scenes. It allows work to continue after the first group.
6. The game sets `stage.patient`, shows the graph, overlaps `stage.compiled()` with `Host.begin`, compiles again after actors have bodies, ticks at zero delta and awaits `stage.ready(...)`. `Stage.waiting` and `lateAt` describe pending geometry. A ready shader does not imply the nearby staircase has arrived.
7. `Wander extends Visit`. In the flat game `picture_`, `move` and `notice` coordinate actions and feedback. `Host.advance` handles clock, stage tick, intermediate work, rendering and listener. Extract these responsibilities at their existing boundaries. Reuse the game rules for both views. Allow exactly one owner of input and frame timing per view.

### A difference that affects walking

Imagine a bridge crossing a path. The two positions have the same X and Z. `floorY(x,z)` alone cannot say which floor you stand on. Both games have a `Feet` object that remembers height, jumping, hoisting and other motion. `solids`, `waysOver`, `handholds`, `wayOut`, holes and roofs tell it what is nearby. `Net` is used for route finding. Inspect `Wander.get feet` and `move` for the actual configuration per game. Preserve N's post-movement check in `school.js:again`.

`Pilot.walk` currently derives planar speed from gaze, smooths it, subdivides displacement and constrains each segment to a simple ground. Keep that for the original lands. Factor the calculation that publishes body position, eye height and prediction velocity into `Pilot` so the games can publish the result of `Feet.go(dt,east,south)` instead. Those arguments are velocities. Multiplying them by time before the call would apply time twice. Run the solver even with zero speed while falling. Do not call both solvers.

```text
forward = rotate(head.q, [0, 0, -1])
gameTurn = atan2(forward.x, forward.z)
gameTilt = asin(clamp(forward.y, -1, 1))
intent = movement from held keys and head direction
feet.go(dt, intent.east, intent.south)
update eye height using game clearance and foot state
pilot publishes resolved body and prediction velocity
write guest position, heading and world.now.at
```

The angle conversion follows `Wander.gaze`, whose forward vector starts at positive Z. `Pilot.yawOf` uses negative Z. At identity the game heading should point along negative Z, an angle of pi modulo a turn. Use the last valid heading when looking straight up. Verify that turning in place moves the gaze and lamp without moving the visitor through a wall. Write the body location to `session.guest`. Add tracking offsets only to the view. Otherwise leaning over the edge of a platform moves the simulated feet.

### Preserve what the visitor does

An intern can get a convincing screenshot while losing the game. Walk a short route twice. A discovered object should still be known, a lamp should change what can be seen, and the map should show a continuous trail.

- **Actions and overlays.** Keep `notice`, offers, gifts, discoveries and the game's event rules. Extract state changes from DOM-writing branches before using them in Luma. Draw the active offer or page through `Board` and `Lettering`. Use `MapSheet`'s canvas as a foreground texture. Show N's cut-ins and sound words at the same apparent depth to both eyes. Keep world-space pointer anchors separate from reading panels.
- **Time.** Preserve the shift, lamp and cue updates, idle behavior and intentional pauses. The game host clamps its simulation step to 0.05 s while local `world.ts` allows 0.1 s. Keep the game's clock and its tick on the same elapsed interval. Decide this once in the host using the existing per-product rule. A faster headset must not accelerate the train.
- **Sound.** `Listening` in `listen.js` owns activation, voices and spatialization. Its `head` getter already calls `host.head()` if supplied. Return `{at,right,up,front}` from the central tracked pose by rotating the local axes. Otherwise it reads the last rendered eye camera. Begin audio after a gesture, call `walked` for steps and `step` once per simulated interval. Stop the listener when leaving. Keep `worlds/luma/sound.ts` for the local story. Do not play both systems for one event.
- **Progress.** `Been` owns visited paths. `Logbook` owns discoveries and their illustrations. `shelf.js` uses the `pictures` store in separately named IndexedDB databases. Preserve those names within each browser origin. The local `Journal` owns the wearer's notes and photos. `Files` talks to `/kept/` and `Browser` keeps the offline collection. Reuse the journal for personal records. A photograph in the game may also have a discovery score, and adding a JPEG to the journal does not satisfy that rule.

## 8. Proposed layout and decisions

```text
Read / play origin              Glasses origin
ordinary HTTP                   bridge HTTP + WS
   |                               |
   +-- book/                       +-- long.html
   +-- understorey/                +-- index.html (six)
   +-- ninety-nine/                +-- visit.html (proposed)
   |                               |     |
   +-- link with content id ------>+     +-- chapter scene
                                         +-- floor
                                         +-- night
                                          |
                                  same world.ts loop
                                  same TwoEyes / Stage

Offline HTML continues to contain long + six.
No module or live graph crosses origins.
```

### Keep the browser applications whole

Use `ready/` as a local, read-only reference. Build editable applications from `source/`. A simple static directory index with ordinary links suffices for the collection. The user can compare the original to the port side by side. An iframe around the game would be quicker to embed, but it would still animate a monocular canvas with its own input, camera and clock. Splitting that canvas across a display supplies no depth.

Serve the reader and original games separately from the bridge. The book intentionally runs editable JavaScript, and the game desks can run user plans. `KeepingHandler` and the WebSocket server in `viture_bridge.py` give the local page privileges. Keep their existing origin checks. The visit URL carries only a reviewed ID or options parsed by the selected game's code. Never append source text, `own` plans or a user-selected import path. The existing bridge needs no endpoint for scene programs. Links to the local bridge make sense only in the local launcher.

**Proposed repository ownership**

- `worlds/SOURCE.md` records the new digest, source roots, original import and any accepted patches. Add a private, ignored extraction directory at `worlds/research/dec25/` with a reproducible materialization command based on script 01. Keep a durable private copy of the ZIP with the project. Do not depend on a developer's Downloads folder for builds.
- `worlds/lib/` remains the engine for Luma. Take B's newer API as the basis for the upgrade. Resolve the renderer there once. `worlds/luma/` keeps the display, local worlds and TypeScript control code. Keep `worlds/scenes/` as stable comparisons.
- Put product-specific world recipes under proposed `worlds/content/book/`, `worlds/content/understorey/` and `worlds/content/ninety-nine/`. Use explicit imports of the shared engine. Keep divergent `regions/`, `island.js`, `world-scene.js`, `world-life.js`, `shift.js` and rules in their product directories. A game module named `cast.js` must never resolve to `worlds/luma/cast.js`.
- Keep the complete authoring trees as upstream references during the port. The supported flat releases use their own packers. Reuse game logic from those sources by moving the extracted rules to one owned module and pointing both active builds at it when the flat source is brought under maintenance. Change the rule at its source and regenerate the outputs. Keep chapter source references and checks valid when moving a quoted region.
- `worlds/test/` owns integration tests. Put the first generation assertions there using the counts and hashes in this ticket. Retain chapter checks beside the manuscript. A separate service or generic extension registry would add another place to debug module resolution. Three explicit imports and existing `Realm` are enough.

### Merge dependencies by responsibility

The simplest possible import is to overlay the three `site/lib` directories. The counts in section 2 and the failed build rule it out. Instead, resolve each changed import from each product entry. Follow static imports, `import()`, source fetches, worker URLs and worklet URLs. Preserve the relative path of a fetched file even if ordinary imports could have been bundled.

1. Start with B's `core`, `judge`, `session`, `tables`, `ways`, `shapes`, `reverie` and their actual dependencies. Update local type declarations for the new callable `kit` with attached parts. Exercise `kit.traveler()` and `kit("Tin")`. Keep one registry of kinds and a single Three instance in each running application.
2. Move B's optional island-specific files as a group when introducing the first product namespace. Keep B's late-loader names pointed at the book implementation. Game U and N have different modules exporting `island` and register a page named `island` with workers. Load **one product per visit document**, with its corresponding worker entry. A full document navigation on product change releases the module singletons. It is simpler than inventing a global registry or trying to unregister a shared page.
3. For U and N, compare `core`, `session`, `palettes`, `press`, `planted`, `charted` and `stage` against B before importing a game. Move required capabilities to the shared engine. Keep actual color tables, material recipes and look programs with their product. For example, a common `Stage` can call a configured gloom program, but choosing a night and its red accents belongs to N. Both U and N need the lamp and populated terrain passes, justifying shared support.
4. Update imported file paths at their callers. Avoid aliasing an entire old engine behind the new public API. A graph assembled by one set of modules can depend on its type registry, property identities and cached objects. Passing it to a stage from a second engine risks failures that no type declaration will detect.

### Package two output shapes

The existing `worlds/build.mjs` uses esbuild for `luma/world.ts`, aliases `three` to the vendor file and deliberately avoids minification. Programs inspect function text and names. `--page` inlines script, CSS, a cover and license notices. Adding a dynamic import inside that entry is insufficient isolation because this build can bundle the imported code into the page.

For the proposed `visit.html`, factor shared boot code into a function with an explicit world selection. Have the original entry import long and six, and the new entry select a named chapter or game module. The offline build must have no imports of the new entry. Verify this with the esbuild input list and the disk-only test.

Build visits as a directory of ES modules with the existing esbuild API for TypeScript. Preserve the imported engine and content JS module paths where `import.meta.url` is significant. One direct approach is to transpile the controller modules, rewrite their explicit `.ts` specifiers to emitted `.js` paths and resolve bare `three` through the same vendor URL. Keep the directory relationships used by `../../reverie` and `../../viture-web3d` inside the served output. Apply the existing `exact.js:powers` transform to the same JS scope as the product packer, skipping `exact.js` itself. Do not minify. Use a single emitted URL for each engine module within a visit.

A single bundled visit file would need additional logic for worker imports, fetched source and code identity. Keeping module paths costs requests, which can be measured after correctness. In particular, ensure these load with JavaScript MIME types on the built site.

- `helpers.js` resolves `worker.js` and `evenworker.js`. `elsewhere.js` registers a page by file URL. Verify the worker loads the current product's recipe.
- `listen.js` loads `sounder.js` through `audioWorklet.addModule`. `sounder.js` imports `ears.js`. The audio thread needs its own complete import chain.
- `printer.js` can fetch the text of `prints.js`. A chunk containing that code does not provide the requested URL. `B/pack.mjs` and the two game packers already distinguish these cases.

The current launcher checks selected source directories against `web/build/world.js`. Include the new visit entry, shared dependencies and content in rebuild detection, or call the visit build explicitly on a visit launch. Keep `worlds/pages.sh` out of development runs. It publishes, and its current job is the offline page.

## 9. The renderer merge, in review order

Use `git diff b84a28a 9cc68f3 -- worlds/lib` as a list of responsibilities. Take the later B implementation of each changed function, then reintroduce the local behavior deliberately. Use the historical unmodified import to explain a change. Never resolve `Stage.draw` by taking one entire side. This chapter lists changes in the order a reviewer can test them.

### 9.1 Fix actual API collisions first

| Name | Existing meanings | Proposed resolution |
|---|---|---|
| `hidden` | Local allocation for the multi-attachment target. Absent as an export in B/U/N | Factor out the target allocation in the updated stage and use it for both eyes |
| `torn` | Local geometry classification for the depth prepass | Retain the test with the matching geometry attributes and cutout shader |
| `ready` | Local completed-pair getter. Incoming async warmup method | Rename the getter `pairReady` and update all consumers |
| `seer` | Luma foreground camera. U/N read-only exposure getter | Rename the Luma camera `frontCamera` |
| `lent` | Luma boolean for eye reuse. U/N array of lights | Rename stereo flag `reusedLeft` and preserve game lights |
| `paces` | Local definition in stage. Incoming implementation in shapes | Use the incoming re-export and test welded scenery |

`eyes.js:146` assigns `this.seer`. The U/N getter in `stage.js:1435` supplies exposure targets and has no setter. Assignment during construction would throw. The `lent` conflict is more subtle. `Stage.shine` in the games ranks lights supplied by other objects. Setting that list to a boolean can lose the lights or break array operations. Test a populated dark scene with eye reuse both on and off.

Change `eyes.d.ts` together with `eyes.js` and `world.ts`. Search all tests for `stage.ready`, and distinguish it from individual `pair.ready` bits and `gate.ready(progress)`. Do not leave the old getter as an alias. Verify that `typeof stage.ready` is `function` and `pairReady` stays false after the first stereo left job. A window completes on that first job.

### 9.2 Preserve the render targets and both camera paths

Read local `stage.js:593–628`, `1204–1285` and `1308–1327` alongside B's `draw` near 1343 and N's near 1392.

- **Allocation.** The subclass needs a second main target and print target without overwriting the left image. Keep `buffers(w,h)` overridable. Preserve color format, filtering, attachment order, shape depth in channel W and the hints expected by the pen. `TwoEyes.buffers` uses the held pose's object identity to decide whether the saved left data belongs to this pair.
- **Destination.** When `paper` is set, direct the finished print to the selected render target. Do not resize the display canvas or call the flat canvas copy operation. Preserve the ordinary canvas path for the built-in reader, stills and comparison tests. `world(i)` calls `draw(null,w,h)` and relies on this distinction.
- **Visibility.** Keep `sift` and `whole` paired so temporary visibility changes are undone. Respect both-eye visibility, generous edge coverage and each game's special groups. Keep `upsideDown` for mirror layers and the Luma matrix reflection for roll. U/N also adjust clipping and far depth through `deepened`. Test the waterline with a tilted head and a nearby object at the outer edge of one eye.
- **Depth.** Route opaque draws through `colored` and `depths`. Cover standard copies first. A custom instanced vertex shader for a plant, terrain patch or crowd may move vertices differently than the generic depth material. Omit such groups from early depth until the prepass produces the same surface. Keep transparent beams, glass and holes visible in the color pass.
- **Pair ownership.** Do not recycle a target referenced by the pending right job. Capture photos only outside a partial pair. `TwoEyes.photo` temporarily changes camera, print, dimensions and lending. Restore them even when a readback fails. `Stage.forget(w,h,canvas)` releases size-dependent buffers. Instance `forget()` invalidates a pair. `dispose()` releases the stage. These are different operations.

### 9.3 Reconcile motion, shadow time and warmup

`TwoEyes.darkens` suppresses per-eye sun work. `sun()` schedules it explicitly. U/N also call `castLamp`, sometimes skip a reflection, adapt exposure and turn off sun work in darkness. Split decisions that depend on a world moment from view-dependent rendering. Freeze the lamp pose, material parameters, time, exposure and quality for both eyes. Measure exposure once and apply the result to the next pair. Derive a shared lamp map from the lamp, never from whichever eye rendered last. A reflection is view-dependent. Start with both views drawn and turn off the game's alternate-draw reuse for stereo.

Keep the game's warmup logic. B collects programs through `Stage.programs`. U/N also use `compiled`. N has a further `warm` pass with small draws and fences. Warmup temporarily intercepts the shared renderer's `render` call. Run it in isolation while loading. Supply an initial held pose before calling any path that reaches `TwoEyes.aim`. Use a scratch destination, keep the user's displayed pair invalid until real eye draws finish, and restore the renderer before rendering the UI. Include the copy, depth grid, warp and foreground shaders in a first-pair rehearsal. Ordinary `Stage.ready` only encounters what its own draw path visits.

The current `refresh` drives jobs in a synchronous loop until the first picture is ready. Do not place an asynchronous world generator inside that loop. Await data and programs first. Continue yielding to the browser with a loading view. On cancellation, discard late results from that visit, release its workers and audio, and prevent it from publishing over the next world.

### 9.4 Audit generated shaders, then enable reuse

`TwoEyes.tailor` currently recognizes GLSL text patterns named `NOISE`, `TIES`, `CORNERS` and `TAKEN`. Inspect the strings **after** the product has generated the material. N transforms shared shader text in `ninetynine.js`, U does so in `gloom.js`, and `planted.js` and `charted.js` specialize it for geometry. A successful build cannot show that a pattern still matched.

Begin with full rendering of both eyes and the native print. Apply the stereo changes at the stage's existing shader construction points. For each intended transformation test the resulting text and uniforms, then draw it. The pen must recognize reused pixels before enabling lending. Verify that `outline` still makes the half-resolution depth image that `world` reads even with a custom pen. In a dark flat print, preserve the game's decision to omit glow. Leave lending off for any look whose depth or pen interpretation has not passed. This uses an existing option, not a second renderer.

Keep `TwoEyes.rests` for eligible visual updates and retain `Vast.pack/open` semantics. The local optimization can defer work on distant articulated copies. It must never skip a gameplay rule, a discovery, audio event or collision update. Check a creature behind you that makes a sound, then turn toward it.

## 10. Implementation sequence

Make each change on a research branch. Keep a runnable baseline at `9cc68f3` and the three original packed sites available throughout. The following milestones describe independently reviewable results. The renderer work stays off the default release until both existing worlds pass. Rolling back means selecting the last passing build and its matching assets. Keep journals outside the build tree.

### A. Establish the library shelf

1. Verify the digest, materialize the archive privately and record each source path. Include the authoring inputs, fonts, licenses, chapter checks and test scripts. Keep `branches` separate. The archive contains older copies of manuscript files inside the games. Use only B as the editable book.
2. Serve the supplied `ready` directory on loopback for a first comparison. Use an unused local port, for example 8080. Start at the extraction root in tmux.

```sh
cd "$W"
tmux new-session -d -s worlds-reader \
  'python3 -m http.server 8080 --bind 127.0.0.1 -d ready'
tmux capture-pane -pt worlds-reader
# Open /book/, /understorey/ and /ninety-nine/
# at http://127.0.0.1:8080
tmux kill-session -t worlds-reader
```

3. After dependency installation, reproduce the three builds in disposable source roots. Their packers clear their own output directories. Keep command working directories exact.

```sh
(cd "$B" && node build.mjs && node pack.mjs)
(cd "$U" && node pack-under.mjs)
(cd "$N" && node pack-nine.mjs)
```

The outputs are `B/dist`, `U/dist-under` and `N/dist-nine`. Compare them to the matching `ready` applications by behavior. Record any source-ahead differences separately. In particular, compare the Understorey route affected by the supplied patch.

**Exit when** the book loads a chapter, an instrument and the field guide, each game reaches its first walk and its next generated world, and no executable, worker, font or worklet URL is missing. The game packers use their own HTML templates, cover styles, words and licenses. Running their inherited `pack.mjs` would build the wrong product.

### B. Make the four old scenes protect the upgrade

Use `02-scenes.mjs` to add deterministic placement assertions for the original four programs. Add the five later cases with their B digests as each API lands. Keep the initial comparison before session warmup. Separately verify a moving agent and a table-driven session after a fixed input sequence.

Rename the three colliding members from section 9 in the existing local tree first. Run the local tests after the rename, then bring in B and reconstruct the renderer hooks. Keep changes to `Stage` reviewable by pass. Test `Stage.show`, `sessionFor`, `Vast.pack/open`, the merged brush and the loading path before adding new menu entries.

**Exit when** all nine graph checks match B, local window and stereo builds still work, and the original scene pixel, eye, journey and journal tests pass without skipped scenes. If the long walk breaks, inspect the geometry attributes and per-place fields in `Vast` before changing the valley generator.

### C. Deliver one real stereo chapter

Start with `B/src/demos/valley28-4.js`. Resolve the late kit and use the original source to generate a reviewed module with explicit bindings. The original line is short enough to inspect in a review. The general editor stays in B. Use `B/checks/run.mjs` as the list of bindings for subsequent listings. Some examples declare local variables with names also exported by the engine. Keep the example in its own lexical block.

Extend the existing selection in `world.ts`. The `LONG` boolean currently chooses a realm, audio, saved position, titles, loading text, notes and the destination of `leave`. Replacing only the dynamic import sends a game through six-land assumptions. Use an explicit selection at boot.

```ts
// Proposed types. Use the selected game's floorcode
// reader to reconstruct its options.
type Visit =
  | { kind: 'long' }
  | { kind: 'six' }
  | { kind: 'book', scene: string }
  | { kind: 'understorey', code: string }
  | { kind: 'ninety-nine', code: string }
```

Create a chapter realm beside `six.ts`. Resolve asynchronous content before handing back a synchronous `Realm.open`. `Land.load(ms)` is appropriate for bounded generator work. A promise is not a numeric progress fraction. Use the selected scene's ground and spawn, a free head, no artificial arches, and the original print as the starting treatment. Preserve the art when `world.ts:step` would otherwise assign `LOOKS[mine.look]` every moment. A new scene may opt into the local look menu after verification.

**Exit when** the 417-copy scene can be opened from a local chapter link, viewed in a window and in two eyes, explored, photographed and revisited. Return to the same chapter anchor. Then add `brook24-1` for hearing, `storey26-1` for height and the two `game28` variants for interaction. For `first25-1` let the authored traveler walk while the viewer can look freely. A scripted camera should never steer the wearer's head.

### D. Bring up a floor, then a night

Start U with a walkable view of `hull` and the floor-1 approach. Use the U controller's existing entry pose and `Feet.put`. The first wonder is a diagnostic key, not necessarily a safe spawn. Keep its generation, gloom and game logic together. Route the shared host lifecycle through the current scheduler.

```text
enter a visit
    stop accepting actions from the old visit
    invalidate its partial pair and pending work
    choose product and canonical options
    await world.prepare(tell, pause, stillWanted)
    step sceneSlowly until done, keep final value
    furnish, darken, normalize and compile
    show graph, begin session, await programs
    initialize feet and central pose
    warm the stage with a valid held view
    if still current, publish on a complete pair
    otherwise dispose this visit's resources
```

Refactor the existing `Host.make/begin` logic into the game construction code. Keep the original flat DOM creation in the flat page. Pull the game update out of `Host.advance` so it can run before a Luma eye job. Retain the intervening callback, pending worker adoption and listener update. Use `Explore.prepare`'s existing token for cancellation. Derive the loaded message from the selected world. The current `wait` prints the name of the long walk.

Add U's actions, map, logbook, personal journal, lamp and floor transition. Follow with N's train arrival, darkness, cues, encounters and next-night transition. Use `N/site/lib/ninestage.js:proof` to isolate art problems before drawing the full valley. Check red accents and thin dark lines with each eye separately. N's flat paper has a different brightness profile from U's dark adaptation.

**Exit when** the two default and two generated cases from section 3 have the expected landmarks, paths are traversable, visits save and reopen, and the stereo player can complete each transition using the intended game action. Close a visit during preparation, then open another. A late arrival from the first visit must not change the second.

### E. Finish the travel and save path

Keep the existing local region strings. Use an explicit destination for new visits that includes product, scene ID or serialized game settings, region, X, Z, supporting height and yaw. `worlds/luma/wander.ts:Goal` currently has only region, X, Z and turn. That cannot identify a raised walkway or a seed. Extend the new visit records and `world.ts:here`, `pinNotes` and journal selection together. Restore the world and supporting surface before placing the body. Store turn in radians, distinct from the degree-valued arch direction in `Door`.

Filter personal records by the complete visit identity. Keep `worlds.long` exclusively for long-walk resume. `Journal.met(id)` currently compares only the text ID. Qualify new discoveries by visit, or retain them entirely in the game's logbook. A direct jump into a generated floor must not be routed by the existing two-world toggle in `window.ts:openNext`. On disk keep the two original destinations. In a served visit use the explicit URL and return link. Browser storage belongs to its origin, so the reference reader and bridge do not automatically share saves.

Queue a camera request at a pair boundary. Use `TwoEyes.photo` for a central viewpoint with the intended horizontal field in radians. Keep native game picture ranking and the world's print when storing a discovery. Record personal photos through `Journal.photo`. A game key containing slashes is not an acceptable bridge filename. Keep the current filename generator and file limits. Release object URLs, listeners, input handlers, pending jobs and per-stage GPU resources when leaving. Keep the shared renderer alive for lands in the same page.

## 11. Validation and performance

### What passed during this investigation

- Node 24.18.0, pnpm 10.15.1 and esbuild 0.28.2 were available. A minimal in-memory esbuild probe emitted an ES module. A minimal Git merge probe reproduced the selected input byte for byte. A direct Node import of the current public API exposed 290 names. See the script results for the larger cases.
- `cd worlds && pnpm test` passed TypeScript checking and the four test files for input, story, valley and wandering. B's source build, term ordering and chapter 28 checks passed.
- `U/checks/gloom.mjs` checked 20 programs. `N/checks/ninetynine.mjs` checked 10. These use the projects' own `test/glsl.mjs` source checker. No GPU was involved. `various/checks.txt` records the short checks. The scene, game, patch and build probes each have their own output file.

### What to run on the implementation branch

Run browser and device work in tmux, one graphics workload at a time. The following are commands for the respective sessions, from `worlds/`. The two launchers are interactive alternatives. Stop one before starting another.

```sh
pnpm test
pnpm run build
pnpm run build:page
pnpm run test:pixels
pnpm run test:eyes
pnpm run test:page
node test/window.mjs
node test/journey.mjs web note
node test/lend.mjs 520 860 1322
node test/split.mjs web 520 860 1322
```

```sh
tmux new-session -s luma-sim './luma.sh --sim --six'
tmux new-session -s luma-device './luma.sh'
```

The existing `test/browser.mjs` uses Playwright Core with Chrome. `test/pixels.mjs --old DIR` accepts a second tree containing `lib/` and `vendor/` plus explicit scene paths. Review skipped cases. A missing import can turn a comparison into a skip. Verify the original ordered-depth path against unordered drawing and compare like-for-like prints at the same simulation time. Where geometry is streamed, wait for the same visible items. Use a repeat of the unmodified baseline to characterize variance before attributing changes to the port.

The ZIP browser tests need a portability edit. `B/test/shot.mjs` imports Playwright from `/opt/npm-tools`, and helper scripts refer to `/home/claude`. Use the repository's installed browser dependency and launch conventions, and make the site root relative to the selected build. Serve `.mjs`, scripts, fonts, figures and video with the appropriate types. `B/test/dist.mjs` exercises the packed chapters, `test/take.mjs` the downloadable examples and `test/explore.mjs` the island. Check source and packed visits. Exercise the games' `checks/feet.mjs` and inspect failures along every way. For N compare against its own walk rules and `school.js`.

### A repeatable measurement run

First compare the same build to itself. Then alternate baseline and candidate at the same eye dimensions, scene, seed, hour, pose trace and pinned scale. Use 520, 860 and 1,322 meters for the existing long walk because the earlier scheduler study reported those positions. For U compare the entry, a bright lamp against dark structures and an elevated path. For N compare train, water and hair silhouettes. Record actual positions, settings and a screenshot pair with the timing log.

1. Split cold world preparation, program warmup, first complete pair and time until nearby geometry settles. A faster first picture with an absent floor is a regression.
2. Record refresh intervals, late share relative to the measured display period, pairs per second, CPU step and upload time, GPU pass timings, internal scale and joins. Report median and upper tail with sample count. Keep browser throttling and cold loading out of steady-state measurements.
3. Compare full eyes against lending with the same held pose. Compare a fresh draw at the new pose against a carried picture, once with translation and once without. `test/eyes.mjs`, `test/lend.mjs` and `test/shift.mjs` supply those methods. Inspect disocclusions locally. A mean over the full screen can conceal a missing railing.
4. Enable one change at a time. Keep it when its benefit exceeds observed run-to-run variation, it preserves play and image checks, and it does not worsen missed refreshes beyond baseline variation. If the result is ambiguous, keep full rendering for that look and record the uncertainty. Profile again using adaptive quality for the actual experience.
5. On hardware verify eye order, the calibration cross, recentering, level correction, snap turn, roll over water, readable boards and a head turn during a load. Use `R`, `Shift+R` and `C` as in the README. Stop the session if the images do not fuse comfortably. Software checks cannot certify this part.

### When something goes wrong

| Symptom | First place to look |
|---|---|
| Flat page works, stereo starts black | Held pose, `pairReady`, offscreen `paper` and swap after right |
| Left eye shows a different animal pose | A second tick, or a worker commit between eyes |
| Floor disappears behind leaves | Depth material filled cutout holes or used a different vertex transform |
| Water tilts with your head | Mirror camera rebuilt from a level look vector |
| Moving lamps disappear | `lent` collision or wrong lamp uniforms in the product print |
| Sound follows the right eye | Missing central `host.head()` |
| World builds twice or wrong floor appears | Competing `island` registrations, stale token or wrong worker URL |
| Photo returns below a walkway | Save omitted supporting height or restored the wrong options |
| Chapter excerpt disappears | The source region markers changed, or the generator overwrote a tab |

## 12. Review checklist and handoff

Ask the intern to demonstrate one continuous trip. Open the book's chapter 28 valley, identify the kit and its late import, launch the approved example, point out the exact moment the second eye makes the pair visible, and take a photo. Next open an actual Understorey floor and show why it needs `Feet`. Finish at the train in Ninety-Nine and identify which light and story updates must happen once per moment. Reopen the photo and verify that it returns to the valley. That demonstration exercises the integration more convincingly than a directory diff.

Before merging, the reviewer should be able to find the following evidence.

- A provenance record, reproducible builds, preserved notices and an explicit decision about redistribution before publishing imported materials.
- All original local tests and all selected chapter assertions, including placement hashes, plus browser results for the book, games and offline file.
- Matched full-eye and reused-eye pictures, frame measurements and device observations for every look enabled by default.
- A walk on both sides of a multi-level crossing, a lamp action, a saved discovery, a sound cue and a successful world transition in each applicable game.
- A clean cancellation during loading and no accumulation of old stages, workers, audio or foreground objects after revisits.

### API reference at the boundaries

These signatures describe existing calls. The proposed renames in section 9 apply when the corresponding engine changes land. Read the declarations in `worlds/luma/realm.ts` and `eyes.d.ts` beside the implementations. The declaration file intentionally exposes only part of the JavaScript renderer.

**Content and world lifecycle**

- `partAndPlace(thing, where)` in B's `judge.js:118` returns the normalized scene. Preserve extra fields such as `tables`. `compile(root, options)` in `core.js:648` returns the graph. Options include seed, ground, habitat, values, budget, first and only. Inspect with `graph.each(callback)` or `graph.find(name)`.
- `sessionFor(shown, graph, options)` in B's `tables.js:505` creates the simulation. Assign it to `stage.session`. The normal update path is `stage.tick(time, dt, pointer)`, with seconds and a pointer containing `at` and `on`.
- `Realm.open(name) -> Land` obtains a land. `Realm.start(name, door) -> Spot` supplies the initial X, Z and turn. `names` and `titles` drive navigation. `Land.region(x,z)` identifies the saved location, `high(x,z)` anchors notes and `pin(notes)` updates their display.
- `Land.load(ms) -> number` reports progress from zero to one. `arrive(spot)` initializes a location. `step(dt, position, turn, way)` runs before stage tick. `spare(ms,x,z)` spends time after display submission. Load, arrive and spare are optional. Positions and heading vectors here are numeric triples.
- `world.prepare(tell,pause,wanted)` in a game's `island.js` returns a promise. `world.sceneSlowly()` returns an iterator whose final value is consumed by the game. `Host.make(world,tell)` is the original browser orchestration in `wander.js`.

**Viewer and interaction**

- `Pilot.head(ahead,turn)` returns numeric position and quaternion arrays. `world.ts:asHead` converts to Three's Vector3 and Quaternion. `TwoEyes.hold(head,view,scale,turn)` fixes the pose. The view fields are per-eye width, height, separation `ipd`, two pixel shifts and optional diagonal in radians.
- `sun()` updates the shadow map. `world(0)` draws left, `world(1)` draws right. `present(head,view,both,dim)` uses a fresh head. `photo(head,wide,w,h,style)` returns a canvas. The width angle is in radians, while the size arguments are pixel counts.
- `lookedAt(gaze,things)` in `worlds/luma/wander.ts` selects a readable object or null. `inFrame(gaze,wide,things,most)` ranks subjects for a photo. The gaze contains `eye` and `way`. A thing contains a page, position, radius and optional distance limit.
- `Feet.put(x,z,feet)` initializes the solver near the desired support. `go(dt,east,south)` changes its position. `Listening.start()`, `step(dt)` and `stop()` control one listener. Keep the original game's discovery bookkeeping separate from `Journal.add(entry)` and `Journal.photo(entry,blob)`.

### Earlier work worth reading

Search `ttmp/2026/12/` by the ticket prefix. LUMA-001 and LUMA-003 explain pose and calibration. LUMA-006 describes the original port. LUMA-007 explains the route, story and streaming. LUMA-008 covers pixel cost and moving a finished picture. LUMA-009 records eye reuse and scheduling measurements. LUMA-010 describes the offline build. In this ticket the five numbered scripts and `various/` outputs allow the next developer to reproduce the evidence without relying on the historical notes.

### Later

- General live editor-to-headset execution needs isolation and a separate trust design. Launch reviewed examples first.
- Stereo presentation of the prose editor and every instrument would require a reading interface. The full browser reader remains available.
- A Ninety-Nine chapter kit needs authored role assignments and artwork checks. The standalone game remains the reference.
- Extra branches and unfinished encounters require their own merge and play tests after the unpatched games work.
- Networked visits and deployment are separate work. The supplied room examples and local book server can be studied without changing the tracking bridge.
- A single downloadable file for the full collection would require embedding workers, media and runtime source fetches. Keep the existing local offline edition small.

