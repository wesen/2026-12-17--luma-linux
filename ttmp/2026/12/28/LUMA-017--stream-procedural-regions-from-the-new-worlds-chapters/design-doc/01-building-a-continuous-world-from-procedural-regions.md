---
Title: Building a continuous world from procedural regions
Ticket: LUMA-017
Status: active
Topics:
    - rendering
    - performance
    - webgl
    - stereoscopy
DocType: design-doc
Intent: long-term
Owners: []
RelatedFiles:
    - Path: repo://ttmp/2026/12/28/LUMA-017--stream-procedural-regions-from-the-new-worlds-chapters/scripts/regions.mjs
      Note: Chrome placement experiment
    - Path: repo://ttmp/2026/12/28/LUMA-017--stream-procedural-regions-from-the-new-worlds-chapters/scripts/sightlines.mjs
      Note: Terrain clearance experiment
    - Path: repo://worlds/luma/cast.js
      Note: Local kinds and habitat tables
    - Path: repo://worlds/luma/long.ts
      Note: Long walk scene and movement
    - Path: repo://worlds/luma/valley.js
      Note: Route and sampled heights
    - Path: repo://worlds/luma/vast.js
      Note: Scenery cells and ground mesh lifetime
    - Path: repo://worlds/luma/visits.js
      Note: Book camera conversion
    - Path: repo://worlds/luma/world.ts
      Note: Stereo scheduling and journal
ExternalSources: []
Summary: Design, measured experiments and implementation plan for authored vistas and streaming chapter content.
LastUpdated: 2026-12-28T12:02:52.241197193-05:00
WhatFor: ""
WhenToUse: ""
---

# Building a continuous world from procedural regions

## 1. What makes the valley legible

Imagine walking out of a narrow hollow. Between the trunks on the left you see the upper half of a tower across a low field. As you climb, the field falls below your line of sight and you can see the door. You can walk to a lookout opposite the door, look back and recognize the gap you came through. That sequence is the proposed acceptance scene for this ticket. The designer chooses the gap, the tower, and the relation between them. The generator may place thousands of plants without being allowed to close the gap.

This is a design for the existing 3,670 metre walk across twelve landscapes. At revision `0003015` you can already walk that distance continuously. You can also open a richly composed textbook scene. Today those actions use different world builders. We want the composition techniques of the book inside the continuous walk, with the same terrain, performance scheduler, glasses, controls and journal.

The proposed split is simple. At build time a designer selects sites from the book and positions them on the long route. At runtime the renderer loads nearby squares of scenery, called cells, and removes distant ones. The whole route retains a short list of protected views. Before accepting a generated plant, the renderer checks whether it would hide the intended subject, even across a cell boundary.

The short answer about manual work is **yes for composition, largely no for individual instances**. In one chapter 28 valley run, 45 of 5,234 positions came from explicit requests. The other 5,189 came from fill rules, which distribute objects over suitable terrain. That ratio measures positions only. A single authored ridge can determine the appearance of the entire background. The author also designs the shapes, palettes, light, density rules and exclusions. These counts cannot measure artistic effort or explain every chapter.

The rest of this guide distinguishes three things. Sections 2 and 3 describe code you can run. Section 4 reports experiments in this ticket. Sections 5 onward specify work still to do. Start in `worlds/` unless a path begins with `ttmp`. The two experiment scripts run from the repository root.

## 2. Read a view from the book

The collection is the imported textbook and games. To prepare a checkout, use Node 24 and Chrome as in `test/browser.mjs`. From `worlds/` run `pnpm install --frozen-lockfile` then `pnpm collection` with the pinned `~/Downloads/worlds-workspace.zip` available. Run `pnpm reader` to serve the collection on localhost port 8080. For source inspection alone, stop after the build.

Open `web/build/visits/book/scenes/valley28-4.js`. The scene calls `show(bare.valley().in(understorey))`. Most of the decisions are elsewhere. Follow these files under `web/build/visits/book/lib/`. They are generated copies for inspection. Do not edit them.

```text
bareplaces.js      route, floor, water, positions, cameras
       |
       v
bare.js            plan of spots (role, position, turn, id)
       ^                |
       |                v
biotope.js         dressing with a kit from kits.js
view windows            |
and spacing             v
                   concrete parts in a complete scene
```

**Shape the ground.** Read `bareplaces.js` lines 9–66. The valley has an eleven-point path, a brook alongside it, a pond depression and terraces on the sides. Changing the height of a bank changes which objects are visible from the path. A generic noise field with identical tree density would lose those spatial relationships.

**Give the space a subject.** The author requests a landmark at horizontal coordinates (0.5, −55), a bridge at (−1.6, 9.6) turned 39 degrees and a gate at (−5.9, −9.5) turned eight degrees. Lamps and dwellings establish smaller scales. Positions here are local to the valley. Horizontal coordinates use x and z. Height is y. The third number in a placement triple is an angle, whereas the middle coordinate of a camera triple is height.

**Specify how the subject will be seen.** There are six named cameras, start, pond, seat, gate, end and above. The start camera is at (−4.6, 10.2, 72), looks at (0.2, 4.2, 0) and specifies lens 42. Its aim and the landmark position differ. This matters when composing a subject off centre. The overhead camera opts out of automatic clearance with `free: false`.

**Protect space before filling it.** In `bare.js`, follow `planning`, `planOf` and `.spots`. The planner incorporates explicit sites, free areas and eligible camera windows while distributing trees, rocks, bushes, herbs and cover. A view becomes `vista(v.from, v.look, {wide: v.lens * 1.25})`. In `biotope.js` find `window_` and `shuts`. The rule treats low cover specially, tests how high foreground objects reach into the view, and also limits tall growth behind the subject. For a concrete density example, the valley's tree rule gives zero weight within five metres of the path or three of the water. On high ground it then gives weight 0.75. Those are the author's choices in `bareplaces.js`, not general spacing recommendations. The library supports additional framing controls. Check each call before assuming which were used. A rule that only removes trunks from the path would leave crowns blocking the subject.

**Choose the actual objects.** A role is a requirement for a site. For example `roles.js` gives a landmark a height range of 18 to 40. A kit supplies objects that can play roles. The dressing code in `bare.js` asks `kit.who(role, id, factsAt)` for a choice. See `winner` in `kits.js` for the weighted choice by address and name. The game scenes `game28-1.js` and `game28-2.js` also add requests and rules. A game has additional behaviour that an object list alone cannot reproduce.

### Why opening a scene does not reproduce the printed composition

In `luma/visits.js` trace `viewOf`. It retains x and z and computes yaw with `atan2(x-a, z-b)` for look coordinates a,b. It discards the original eye elevation, pitch and lens. A walker stands at terrain height plus `EYES`, normally 1.65 m. The browser and glasses also have different fields of view. Compare the 85 degree diagonal in `luma/window.ts` with 52 in `luma/binocular.js`. A subject close to a page edge can disappear in the glasses. Recompose at actual walking height and inspect both displays. Leave the user in control of gaze.

## 3. Trace the two runtimes

```text
book visit                         long walk
scene + its own libraries          long.ts builds one Vast
      |                                  |
compile and sessionFor              valley.js supplies terrain
      |                                  |
islandOf, prepare, Host.make        Ground and Scenery stream
      |                                  |
complete local floor                same coordinates throughout
      |                                  |
next visit loads a document         cross a chapter on foot
```

Follow the book loader in `luma/visits.js` through its compiler and optional later modules, then distinguish the direct `sessionFor` path from the `ownplan.islandOf`, `world.prepare` and `wander.Host.make` path. It can prepare a whole scene with its own floor and session. Opening the next visit is a navigation operation. Linking visits would be the simplest way to see more examples. It cannot supply a continuous horizon, a shared slope underfoot or a view back across the boundary.

In `luma/world.ts` the long branch calls `long(front)` in `luma/long.ts`. A realm provides destinations and a land with movement, simulation and drawing state. Follow `build`, `arrive`, `step` and `spare`. The stage is `Vast`, a subclass of `TwoEyes`. The latter renders a scene from the eye cameras. `Vast` adds the changing neighbourhood around the walker. Its constructor takes a place and options including `kinds`, `table`, `fixed`, `clear` and `heights`. The existing long walk already solves most of the runtime problem.

### Coordinates and ownership

- `luma/valley.js` exports `wayAt(metres)` for route to world coordinates. `toWay(x,z)` projects back to the path. Use `meters` for progress, `far` for lateral distance, `side` for side information and `part` for landscape selection. `chapterAt` names the chapter. `landsAt` and `skyAt` allow transitions in landscape and sky.
- `Heights.at(x,z)` interpolates the triangles of the fine ground. Its cache uses 32 metre squares with 33 by 33 samples including shared edges. Old tiles are removed at the existing 700 tile limit. A vertex height and the ground between vertices are distinct queries.
- `luma/vast.js` builds ground on two scales. The near tiles have side 32 m and pitch 1 m with range 62 m. The outer tiles have side 128 m and pitch 4 m with range 250 m. Pitch means spacing between samples. The visible distant ridge can differ from the fine height query.
- `luma/cast.js` supplies `KINDS` for reusable models, `TABLE` for densities per thousand square metres and site filters, `FIXED` for permanent placements and `PLACES` for authored content. `home` in `long.ts` adds a persistent graph of connected parts, meshes and behaviours, for example the companion. Hiding or suspending a graph leaves it allocated. Reserve that mechanism for the bounded story cast.

A scenery cell owns the instances whose centres lie in its square. The layer selects the square size and draw range. These are current `LAYERS` values, not new tuning targets.

| Layer | Side in metres | Range in metres |
| --- | ---: | ---: |
| small | 16 | 44 |
| middle | 32 | 95 |
| large | 64 | 190 |

`Scenery.prepare` prepares reusable variants (different shapes of the same kind) at different detail levels. `look` schedules squares within range plus eight metres and drops them beyond that distance plus one cell side. The extra retention avoids repeated removal and insertion when turning around at an edge. `grow` advances the `plant` generator. Today `put` immediately appends an instance to a render list and records ownership. `plant` registers the cell and increments `news`, the visibility change counter, at completion. `drop` removes owned entries by moving each list's final entry into the vacated slot and repairing its slot number. `sift` uses the camera and `news` to decide when to recompute visibility. A slot is never a stable identity.

`solid(x,z)` searches only middle and large cells and their immediate neighbours, with a strict six metre per-axis centre test. `ground.constrain` in `long.ts` also considers homes, route width and water. A large visible structure needs an explicit collision decision. A small decorative layer cannot silently acquire collision by setting a radius.

## 4. Two experiments you can repeat

The browser experiment requires the collection from section 2. `collection/import.py` checks the pinned archive. The test harness starts its own server. The terrain experiment only imports local geometry code. Run from the repository root.

```sh
ticket=$(echo ttmp/2026/12/28/LUMA-017--*)
node "$ticket/scripts/sightlines.mjs"
node "$ticket/scripts/regions.mjs"
```

### Can the renderer reuse the book's objects?

Read `various/lamps.txt` alongside `scripts/regions.mjs`. The Chrome page loads two independent compilers. The donor is the book's `web/build/visits/book/lib/reverie.js`. The local implementation is `lib/reverie.js` used by the walk. For seed 7 the first access to the valley plan took 231.5 ms including construction. With that plan cached, reading the dressed rows took 66.5 ms for Tin combined with Reed and 100.1 ms for Understorey. These are individual observations, unsuitable for estimating typical frame times. Even this single construction would exceed the existing walking allowance of 1.6 ms many times over. Do it during content production.

The site `lamp 6.6 42.5` retained its position and 40 degree turn. Its selected object changed from lamp to lamppost. For both kits, the 45 non-fill rows had unique IDs. A JSON projection containing id, role, x, y, z, turn, name and from occupied 5,466 and 5,824 bytes respectively. Translating them to the middle of the route, then resampling y, gave finite heights in nine middle cells. Sorting by ID gave identical rows when reading the cells backwards. That checks partitioning only.

The donor compiler accepted each sampled lamp. The local compiler raised `Cannot read properties of undefined (reading 'name')` on both donor objects. This establishes a concrete interoperability problem for those objects. It does not identify the failing internal dependency. Use the book to select and describe sites. Build the chosen art with local factories.

For a separate test I prepared the **local lamp** and used `Scenery.put` directly for all nine lamp sites. The probe exhausted `scenery.prepare()`, called `settle()`, then passed `put(cell, variant, palette, matrix, radius, rise, solid)` a prepared variant and the existing lamp collision radius. Four cells owned them, all nine were found by `solid`, and dropping the cells left count and list lengths at zero. Reverse insertion reproduced the sorted site IDs and matrices. This bypassed `plant` and did not draw an image. It proves neither artistic fidelity nor smooth streaming.

### Does the same composition survive a new floor?

`scripts/sightlines.mjs` takes the horizontal distance from start to landmark, √(5.1² + 127²) ≈ 127.10 m. At each chapter midpoint with enough route remaining, it places an eye 1.65 m above ground and tests a hypothetical vertical subject 18 m tall, the lower end of the role. It compares copying the (5.1, −127) displacement with advancing that distance **along the route**. On bends the second horizontal chord is shorter. The comparison tests two practical placement policies, not direction in isolation. Eleven starts fit. The last chapter has insufficient distance ahead.

```text
side view                        unit square in plan
                  ridge            (0,1)----(1,1)
                   /\                |  \     |
E *---------------/--\---* T         |    \   |
  |              /    \  |         (0,0)----(1,0)
__|_____________/      \_|         diagonal x+z=1

clearance(t) = rayHeight(t) - ground(x(t),z(t))
```

The right diagram shows the split used by `Ground.lay`. Moving the square by integer grid offsets changes the diagonal's sum by an integer. For each ray use its own straight segment from E to T. On a fine triangle the ground and ray are affine functions of the segment parameter. Their difference has a minimum at an endpoint. Test both segment endpoints and all crossings of integer x, z and x+z, the three families of triangle edges. Positive minimum means the ray clears this surface. Zero is contact. The sketch is schematic. See `various/sightlines.txt` for every measurement.

| Independent counts out of 11 | Copy | Follow route |
| --- | ---: | ---: |
| Inside local half-width | 6 | 11 |
| Clear to top | 10 | 11 |
| Clear to midpoint | 8 | 10 |

At First Light (`gorge`, 186 m), switching from copy to follow-route changed midpoint clearance from −2.44 to +1.65 m. At Hollow (0 m) it changed from +1.65 to **−1.41 m**. The top still cleared. A designer might use that partial view on approach and move the intended reveal uphill. The script has not verified a later reveal. Width alone says nothing about dry footing or collision. A centreline tower would block the trail. Neither candidate is a shipping placement. No foliage, far mesh, haze, shadows, actual silhouette or stereo projection entered these counts.

## 5. Design the walk before generating plants

### Supported inputs and deliverable

Produce one finite, curated edition of the current long walk, using its existing route, story and named chapters. The input is trusted, versioned project content. Start with the chapter 28 valley at seed 7 and the Understorey dressing. Support explicitly selected, stationary, ground-rooted sites with upright orientation, yaw in degrees, positive uniform scale and a reviewed local model. Use the current terrain and chapter palettes. A view is a named walking pose and a visible portion of a named subject. There can be different numbers of views per chapter. Start at First Light and use Hollow as a counterexample before extending the composition across the route.

Keep this edition additive. New scenic copies have no collision, interaction or saved state. Place them outside accessible space or use shapes that tolerate walking through them, such as grass. Keep solid-looking architecture beyond the walkable edge. Test that restriction against the footprint and the actual `ground.constrain` including its side allowance. The tower door is a visual destination seen from the trail at its nearest approach. No passage through the building is required. Keep all current story objects and playable routes. This choice avoids moving a saved walker into a new wall. A separate world would require additional navigation and save identities without improving the view.

### Author the sequence

For each intended reveal, draw a plan in route metres and signed lateral offset. The positive sideways direction is `(cos(w.turn), -sin(w.turn))` in x,z for `w = wayAt(metres)`. This is the perpendicular used for swarm placement in `long.ts`. The route angle is in radians. On a bend, project the result back with `toWay` to inspect the actual separation. Do not transform an entire rigid structure by bending each vertex independently.

```text
                       tower (outside walking strip)
                         / |
             protected  /  |  background kept distinct
             sightline /   |
trees      gap        /    |         bank
---------- A -------- B -------- C ---------> travel
approach   partial    reveal     nearest view
                                 look back toward A
```

- At A choose what may remain hidden. A blocked base can explain the rise in the path. Specify which part must already be visible.
- At B record the silhouette to protect, its position in the frame and the intended contrast against the current sky. Use a dark crown against bright sky or a light face against a dark bank. Check the actual exposure after stepping into the opening.
- At C inspect the base against the slope, the reverse view through the gap and the transition to the next subject. Use lamps or shrubs for near scale. Keep distinct edges at different depths so movement separates them.
- Vary the sequence. A basin can open sideways across water. A narrow gorge can withhold the horizon until a turn. Preserve quiet stretches. Repeating a tower at every midpoint would reproduce the sampling experiment, not the composition.

A designer should review paired images with and without fill from these same poses. If the unfilled image fails, change the site, pose or shape. If only the filled image fails, inspect the exclusion volumes. If geometry is clear but the subject merges with the sky, adjust its palette or background before adding more detail.

### Data and build API

Add `collection/compose.mjs` and a checked-in author file `collection/vistas.json`. Use the existing `test/browser.mjs` harness at content build time, as the lamp probe did. Add `pnpm compose` to `worlds/package.json` after collection generation. Write a sorted `luma/vistas.generated.json` and import it statically in `long.ts` through the current web bundler. Verify the packaged single-file build offline. The ordinary app build should consume the checked-in result without opening Chrome. A local in-memory esbuild probe imported `package.json` and found the package name in the bundle. This verifies JSON bundling only. Check TypeScript resolution with `pnpm test` and enable `resolveJsonModule` in `tsconfig.json` if needed. No new service, renderer or runtime package is needed. Rebuilding whole scenes on entry would retain their foreign objects and repeat the expensive planning step.

Proposed records below use metres and degrees. Each site deliberately separates a book address used during authoring from a stable route ID. Book addresses include rounded coordinates and can recur in another copy of a valley.

```text
AuthorSite
  id, chapter, donorSpot, expectedRole, expectedKit, expectedName
  metres, offset, yawDeg, scale, kind, variant, palette
AuthorView
  id, eyeMetres, eyeOffset, yawDeg, pitchDeg
  subjectId, visiblePatch, framingNotes
Site (generated)
  id, x, z, yawDeg, scale, kind, variant, palette
Edition
  revision, seed, sites[], views[]
```

`visiblePatch` is a rectangle of model-local points on the feature to preserve, for example the front of the crown. Store its four corners. Rotate and scale them with the model, translate by the terrain-rooted base, and retain the resulting world corners for the view. Derive the viewer's y from terrain plus eye height. Keep pitch and yaw as capture instructions only. Use a designer-assigned ID such as `gorge/east-crown`. A model name is never an identity.

```text
compose(author, dressedRows):
    for site in author.sites:
        row = findUnique(dressedRows, site.donorSpot)
        check role and reviewed asset choice against row
        w = wayAt(site.metres)
        x = w.x + site.offset * cos(w.turn)
        z = w.z - site.offset * sin(w.turn)
        emit site with x,z and authored world yaw
    resolve view subjects and transform patch corners
    write edition ordered by stable IDs
```

Record the reviewed donor kit and name alongside the expected role in the author file. During composition report a stale choice as `site <id> needs review for <donorSpot>`. Check unique route IDs, local kinds, variants, palettes and view references here. Keep one explicit curation step. Blindly importing all 45 sites would put bridges across unrelated ground. For each selected model inspect the donor's parts and proportions, implement its silhouette in `luma/cast.js` using the existing local part library, and compare near and distant forms. The lamp proxy is useful for integration only. Author local `TABLE` rules for chapter-specific plant groups using existing wetness, clumping, density and `where` controls. Reusing the original fill coordinates would carry the old pond and slope assumptions into the new valley.

## 6. Make the view survive streaming

### Separate the area a view protects from the cell that owns its subject

A tree in one chapter can obscure a tower in the next. Pass the edition from `long.ts` through the existing `Vast` options to `Scenery` and supply the capture profile during setup. Build a read-only index of all edition sites once at startup. Assign each centre to exactly one key, even when its branches cross a boundary. Use the same key string as `Scenery`. For example x = −0.5 and z = 42.5 in middle belong to `middle,-1,1`. Truncation toward zero would put the object on the wrong side.

```text
indexEdition(edition, kinds):
    for site in edition.sites:
        layer = kinds[site.kind].layer
        side = LAYERS[layer].side
        key = join(",", layer, floor(site.x / side),
                             floor(site.z / side))
        byCell[key].append(site)
    return byCell
```

Use `world.ts` and `binocular.js:eyeOf` for the eye poses. Mono means a single eye at the head centre. Stereo offsets each eye by half the active eye separation along head-local x, negative on the left. The default input is 63 mm. Use the actual `view.ipd` in metres for the capture profile and keep the profile fixed for a run. Use `lens` for the separate on-screen framing check.

```text
section through one pyramid
                     /| top of patch
                   /  |
                 /  v | inward is positive
              eye     | protected interior
                 \  ^ |
                   \  |
                     \| bottom of patch
```

For each protected view form a pyramid with the eye as apex and the four world patch corners as base. Use one pyramid per eye at the configured separation and include the mono view. Build these at startup from the same optics used to capture the views. For each plane orient its unit normal inward. A bounding sphere is certainly outside when signed distance to any plane is less than minus its radius. Otherwise conservatively treat the sphere as overlapping. This may remove more foliage than necessary. Test the finite list of views directly until measurement justifies a spatial index. A centre ray is cheaper but misses branches crossing the edge of the feature.

Apply the test to existing and new procedural fill after its normal placement tests. Use the actual transformed model bound, including growth or motion where present. Exempt the intended subject. Keep random draws in the same order even for rejected candidates. Check fixed scenery, actors and other authored sites separately in capture review. Never delete story objects to protect a vista. If two requirements conflict, move the proposed view or asset. For the initial edition keep existing collision-bearing vegetation intact and pick an opening that avoids it. Restrict automated suppression to non-solid fill. Exclude new fill from the footprint of authored sites using the same global site list. Whole-route data avoids dependence on which neighbouring cell happened to load first.

The 127 m example exceeds the middle layer's nominal 95 m. Choose large for the skyline model and inspect the far form within its 190 m range. A gap cannot reveal an unloaded object. Verify the full approach against the actual `sift` range, fade and terrain tests. If the model appears late, move the reveal or model within range before increasing a global distance. Doubling a range increases the covered area approximately fourfold on open ground.

### Publish each change at a simulation boundary

`Vast.grow` refreshes the requested area after four metres of movement, advances soil first and gives scenery at least 0.2 ms. `world.ts` calls `land.spare` after presenting, with 1.6 ms while walking or 0.8 otherwise when a period is available. They are cooperative allowances. A generator runs to its next yield before returning control. A stereo pair can span callbacks, so work after a presentation can still occur between the two eye renders.

```text
callback         simulation    left      right
                     |          |          |
published cells      +----------A----------+
spare work                      build B    finish B
next simulation      publish B, then use B for both eyes
```

Publication means making completed work visible to drawing and collision queries together. The current `put` is immediate. Delaying only `news++` leaves lists and collision ownership out of sync. Refactor the existing `Scenery.plant` path for all streamed rows, including old fill. Do not add a second scenery renderer. Stage plain placement arguments until the cell is ready. Defer drops as well. Use the same publication point for pending ground mesh changes in `Ground` so the ridge and its subjects agree across eyes.

A live streamed cell is its own sole owner record. Its `own` array and a render list reference the same copies. The render list groups by variant and palette across many cells. Removing lamp A below moves B to slot zero, so B's slot must change even though its cell stayed live.

```text
staged args -> put -> shared look.list [A, B]
                                        ^  ^
                     cell 1 own --------+  |
                     cell 2 own -----------+
```

```text
look(position):
    compute desired keys and retained keys as today
    discard queued or partial work outside desired keys
    mark live keys outside retained keys for removal

plant(cell):                         # generator
    fill needed height tiles
    for site in byCell[cell.key]:
        stage arguments for this site's prepared variant
        yield
    for candidate in existing seeded generation:
        keep existing yields and tests
        if allowed by sites and views: stage arguments
    ready[cell.key] = staged

publish():                           # no yield inside a cell
    discard obsolete requests against latest look
    perform pending ground changes
    for expired live cell: drop(key, cell)
    for ready cell still wanted and absent from live:
        create owner with empty own list
        for args in staged: put(owner, ...args)
        cells.set(key, owner)
        news += 1
        remove ready entry
```

Make `look` skip live, ready and currently building keys when rebuilding the queue. Recompute expired keys on each look to cancel stale drops. Active work, ready records and live cells are then limited to the current requested and retained neighbourhoods. The immutable edition and prepared art remain resident and grow with authored diversity. Count them separately. The number of kilometres already walked should have no effect on the live list once the same neighbourhood has settled.

Add `Vast.publish()` and call it at the beginning of the scheduled simulation step in `world.ts` through the long land, before the next pair reads scene state. Extend the land type alongside `spare` in `luma/realm.ts`. In `Ground.lay` stage the completed mesh instead of adding it immediately. At publication apply removals and additions before `Ground.show` reevaluates coarse coverage. Dispose removed or cancelled geometry once, retaining the shared surface material. At `long.ts:arrive` drain production and publish before placement and the first picture. Have `grow` report production complete independently of pending publication so the arrival loop terminates. Invalidate stale work on jumps. In pseudocode the order is `while !stage.grow(50,x,z): continue`, then `stage.publish()`, then return from `arrive` to place the pilot. The 50 ms slice comes from the existing arrival loop. Keep the current synchronous arrival initially and time it. Measure publication cost separately because a batch of completed cells can still delay a frame.

### Assemble one instance correctly

Add each used palette to the kind's `palettes` when it is absent from the density table and fixed list. `prepare` uses those declarations to prepare colours before walking. Use `scenery.prepared.get(kind)[variant]` for the welded local variant v. For upright sites with base at local zero, y is `heights.at(x,z)`. The following matches the existing row-major transform in `plant`. `v.radius` bounds the variant about its origin and `v.high` is its maximum local y. The renderer passes `rise` to `iRise` as centre x, centre z, distance and vertical extent. The final zero is the collision radius for a purely scenic site. The constants in rise are the renderer's current range and height margins.

```text
angle = yawDeg * PI / 180
c = scale * cos(angle)
s = scale * sin(angle)
matrix = [ c, 0,     s, x,
           0, scale, 0, y,
          -s, 0,     c, z ]
rise = [x, z, LAYERS[layer].far + 6, v.high*scale + .3]
args = [v, palette, matrix, v.radius*scale, rise, 0]
```

Mark scenic copies on insertion so `long.ts:survey` skips them before `thingOf` creates a page. Confirm any other proximity queries ignore them. Keep `world.ts:here`, `pinNotes`, `Journal` in `luma/journal.ts` and `way/<chapter.id>` unchanged. Notes record a location and heading in the same coordinate system, not a cell index. Browser storage and the file bridge should both return to the same ground. A later art revision may change the picture at a saved location.

## 7. Implementation and acceptance

Work in independently reviewable commits. Each step ends with evidence that the next step can use.

1. **Record a baseline.** Run the two scripts. Capture the existing First Light and Hollow approaches in mono and stereo with fixed poses, sky state, settings and motion. Record the build revision, device and display timing. Follow `test/eyes.mjs` and `test/profile.mjs` for the harness. Keep the browser cursor visible and do not request pointer lock during capture or walking.
2. **Build the authoring path.** Add the proposed compose command, author data and generated import. Regenerate twice and compare bytes. Test negative cell coordinates, exact shared edges, reused donor addresses under distinct route IDs and a changed donor choice. Inspect the generated row against its source.
3. **Establish ownership.** Refactor staging and publication before adding new art. Exercise a suspended generator, jump away, return, and assert no stale insertion. With a stationary camera confirm `news` invalidates visibility after insert and drop. Log the same publication number at both eyes of a pair. Compare settled transforms by ID across traversal orders and verify slot repair with two owners sharing a list.
4. **Compose First Light.** Add one native large silhouette and its framing vegetation. Check actual ground contact, the far mesh and the distant simplified shape. Use the Hollow failure to demonstrate the difference between a partial approach and a clear reveal. Test a foreground blocker in a different cell. Review the same poses with fill off and on, including the walk back.
5. **Extend across chapters.** Author the next sequence only after the first is convincing. Review seams in both directions, story encounters, water, journal jumps, notes and the end of the route. Compare baseline and revised paths with identical movement. Verify the door remains outside reachable space and no walkable surface is hidden by false architecture.

From `worlds/` run `pnpm test`, `pnpm test:page`, `pnpm test:eyes` and `pnpm test:collection` with regenerated assets. Also check `pnpm build:page` offline and inspect the glasses directly. These are proposed integration checks. The results here cover the two ticket experiments and the JSON bundling probe.

### What to measure when something goes wrong

Use the existing F3 performance dashboard for frame timing. Add queue length, active and ready counts, published cell and instance counts, rejected fill by view, longest generator slice, publication time and arrival time to the existing diagnostics. Record CPU and GPU time, missed display deadlines, image age and adaptive resolution together. Resolution can fall while presentation cadence stays constant. Compare repeated identical walks on the same hardware with and without the change. Report the observed distribution and the display period used. Do not infer a frame-rate improvement from placement counts.

- **Empty skyline despite a clear terrain ray.** Inspect the owner key, preparation, publication, chosen detail level and `sift` before changing the terrain. Compare with the coarse ground visible in the capture.
- **One eye loses the crown.** Compare publication numbers first, then projected patch corners and eye-specific occluders. A matching publication number does not prove matching visibility.
- **Memory grows after returning.** Compare live keys and list lengths at the same settled pose after the same approach. Separate retained edge cells, the height cache, prepared variants and permanent homes from abandoned staged rows.
- **The image is technically clear but uninteresting.** Inspect the foreground gap, the subject outline against the sky, the change in overlap during motion and whether the reverse view explains where the walker came from. Ask a reviewer to identify the subject and the next reachable point without the author notes. Save the paired images and the review beside the measurements.

## Later

- Additional book environments need their own role and terrain review before inclusion.
- Walkable bridges and interiors need explicit floor, water and collision design.
- Streamed game actors need lifecycle and persistence rules for objectives spanning cells.
- Unbounded worlds need a different route and save model beyond this finite walk.
- Worker generation and larger draw distances should follow evidence of a specific timing or visibility problem.
