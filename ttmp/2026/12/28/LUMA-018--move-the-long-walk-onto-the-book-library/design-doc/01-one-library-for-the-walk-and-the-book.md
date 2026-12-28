---
Title: One library for the walk and the book
Ticket: LUMA-018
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
    - Path: repo://ttmp/2026/12/28/LUMA-018--move-the-long-walk-onto-the-book-library/scripts/01-merge.py
      Note: Reproducible merge
    - Path: repo://worlds/collection/import.py
      Note: Archive import
    - Path: repo://worlds/lib/core.js
      Note: Private keys and compile
    - Path: repo://worlds/lib/stage.js
      Note: Renderer to merge
    - Path: repo://worlds/luma/binocular.js
      Note: Pairs and presentation
    - Path: repo://worlds/luma/cast.js
      Note: Kinds
    - Path: repo://worlds/luma/eyes.js
      Note: Lending and shader rewriting
    - Path: repo://worlds/luma/vast.js
      Note: Welding and cells
ExternalSources: []
Summary: Evidence, design and a one-chapter trial for running the long walk on the newer book library.
LastUpdated: 2026-12-28T12:48:34.029213653-05:00
WhatFor: Intern guide to the library, the stereo renderer and their merge.
WhenToUse: Before changing worlds/lib or bringing book models into the walk.
---

# One library for the walk and the book

> **State on 28 December, after steps 1 to 3 of section 7.** The branch `luma-018-book-library` runs the walk on the book's library, and the cable gate stands in First Light. Sections 1 to 6 are the plan as it was written before. Section 11 tells what the trial found and which statements it corrects. The view in the glasses is still missing.

## 1. What we want to be able to do

Put on the glasses and start the long walk. You leave a narrow hollow and come into a chapter called First Light, whose middle lies about 186 metres along the way. Today that chapter is drawn with plants and stones that were made for the walk. We would like a gate of two cable trees to stand there, the one from chapter 28 of the textbook *Programs that write worlds*, without rebuilding it by hand and without making the walk slower.

That does not work today. The walk and the textbook each carry their own copy of the same JavaScript library, two days apart in age. A tree made by one copy cannot be read by the other. The older copy is tuned for two eyes and a 3.7 km route. The newer copy can do much more. This ticket proposes to **move the walk onto the newer library and carry the tuning over**, and to prove it in First Light before anything else changes.

Three kinds of statement appear below, and the difference matters:

- **Today** describes code in the repository at commit `b73603d`.
- **Measured** describes a throwaway copy built by the scripts of this ticket. In that copy the whole walk already runs on the newer library. Nobody has worn the glasses with it.
- **Proposed** describes work that is still to be done. No application code has changed.

You need JavaScript and a rough idea of what a shader is, a small program that runs on the graphics chip. You need no knowledge of the earlier tickets.

## 2. From a description to a picture

The library is a set of JavaScript modules in `worlds/lib/`, without a build step of its own. It turns a description of a thing into pictures. Four words carry most of the meaning.

- A **part** is a description, such as "a pole with a hood on top". `kit.lamp({height: 1.7})` returns a part. Nothing has been built yet.
- **Compiling** a part gives a **graph**: every piece the description asks for, each with a place, an angle and a size. `compile(part, {seed, ground})` in `worlds/lib/core.js:624` does this. The seed is a number that fixes all chance decisions, so the same seed gives the same tree.
- A **session** advances whatever moves or decides. `sessionFor` is in `worlds/lib/tables.js`.
- A **stage** holds the camera, the light and the shaders, and draws the graph. The class `Stage` is in `worlds/lib/stage.js`. It is the largest file we have to deal with.

```text
part  --compile-->  graph  --session-->  graph at this moment
                                               |
                                             Stage
                                               |
     shadows -> depths -> colours -> glow -> pen -> paper -> picture
```

The last steps give the drawn look. The *pen* adds outlines and strokes. The *paper* prints the result.

One picture needs the scene several times: from the sun for shadows, from below for the mirror in the water, and from the eye. Each of these is a **pass**, and each has a name: `sun`, `mirror`, `eye`. Before a pass, the method `sift` works out which copies its camera can see. What it finds is kept under the name of the pass, so that the next pass does not overwrite it. The book's plant renderer keeps a **group** of ready-made meshes for each of these three names.

### Two eyes

The glasses need two pictures of the same moment, from two points 63 mm apart. Two classes in `worlds/luma/` add this. They are not part of the library.

`binocular(Stage)` in `worlds/luma/binocular.js:44` takes any stage class and returns one that can `hold` a head position, draw one eye with `world(0)` and the other with `world(1)`, and show the finished pair with `present`. The visits, which open a single textbook scene in the glasses, use it with the book's stage.

`TwoEyes` in `worlds/luma/eyes.js:62` goes further, and only the walk uses it. Drawing colours is expensive, and both eyes see nearly the same. So the right eye takes most of its colours from the left picture, moved sideways by an amount that depends on distance. It draws only what is nearer than 40 metres and what the left eye could not see. The code calls this *lending*.

```text
left eye :  draw everything -----------------> left picture
                                                    |
right eye:  depths up to 40 m -> take colours  <----+
                              -> draw the gaps  ----> right picture
```

`TwoEyes` also rewrites shader text before the shaders are built, in a method called `tailor`.

```text
raw text in stage.js --tailor--> surface shader --copied by--> plants, terrain
        |
        +--------- used directly by petals and smoke (not rewritten)
```

One reason is speed: random values come from a small table and are no longer computed for each pixel. The other is comfort. On paper, a wobbly outline may depend on the position in the picture. In the glasses such a pattern would stay fixed to the display and slide over the world when the head turns. Nothing may do that. It is a fixed requirement of this project, and every new shader has to meet it.

### A long walk

`Vast` in `worlds/luma/vast.js:367` extends `TwoEyes` and adds the changing surroundings. A tree may consist of hundreds of pieces, far too many to place while somebody is walking. So before the walk begins, `Scenery.prepare` (line 143) *welds* each kind of plant into one surface. It does this for three distances: near, far and distant. Afterwards a plant is a single copy with a position. Square cells of plants are filled as the walker approaches and emptied behind them.

The walk is also published as a single HTML file that runs without a server. Everything it imports ends up in that file, so the size of the library matters.

The table `KINDS` in `worlds/luma/cast.js` lists these plants. An entry looks like this:

```js
lamp: { layer: 'middle', variants: 1, solid: .12,
        make: (i, d) => fine(kit.lamp({ height: 1.7 }), .5 * d) }
```

`make` returns a part. `d` says how much detail is wanted: 1 for near, 0.3 for far, 0.12 for distant. `fine` passes that wish to the part. Remember `d`. It returns in section 5 as the cause of a visible fault.

**Which class owns what:**

| Layer | File | Belongs to | Job |
| --- | --- | --- | --- |
| `Stage` | `lib/stage.js` | library, patched by us | draws one picture |
| `binocular` | `luma/binocular.js` | this project | holds a moment, shows a pair |
| `TwoEyes` | `luma/eyes.js` | this project | lending, shader rewriting |
| `Vast` | `luma/vast.js` | this project | welding, cells, ground |

## 3. Why there are two libraries

On 23 December the library was copied into `worlds/lib/` and committed unchanged as `b84a28a`. We call this version the **base**. Since then we have changed three of its files: `stage.js`, `press.js` and `theater.js`. Everything else that makes the walk fast lives in `worlds/luma/`.

Meanwhile the book moved on. An archive from 25 December holds the newer version. `worlds/collection/import.py` unpacks it into `worlds/web/build/visits/book/lib/`, a generated folder that Git ignores.

```text
              base, 23 Dec (commit b84a28a)
              /                          \
   our 3 changed files             the book's own work
            /                              \
     worlds/lib  "walk"            archive, 25 Dec  "book"
     89 files, 23,000 lines        285 files, 52,000 lines
```

All 89 files of the walk also exist in the book. 49 are identical and 40 differ. The other 196 files are new. They bring, among other things:

- **Composition**: places that ask for roles such as "gate" or "landmark" (`bare.js`), sets of parts that can play them (`kits.js`), and planting rules that keep views open (`biotope.js`).
- **Life and history**: food webs (`ecology.js`), encounters, traces of past events, and chains of reasons for why something stands where it does (`asking.js`).
- **Sound** that belongs to things (`sound.js`, `listen.js`).
- **Drawing at scale**: plants with a form for every distance (`thicket.js`, `planted.js`), terrain drawn from tables (`charted.js`), and still objects merged by area (`blocks.js`).

### Why a tree cannot cross over

The obvious wish is to take a finished tree from the book's copy and hand it to the walk's copy. It fails at once:

```text
Cannot read properties of undefined (reading 'name')
    at grow (lib/core.js:843)
```

A part keeps its description under a private key made by `Symbol('state')` in `core.js:65`. Every call of `Symbol` gives a new, unique key. A module runs once for each address it is loaded from, so two copies of `core.js` own two different keys, even if the files are identical. The walk's `compile` looks for the description under its own key, finds nothing, and fails when it reads the name. The book's `compile` rejects a lamp of the walk in the same way.

**Measured:** when both copies were made to share their three private keys (`state`, `kind` and `copy`), all 31 models that chapter 28 requests for two of its kits compiled and welded in the walk. So the models are compatible, and only the double loading stands in the way. We could ship that small change. We would then send two libraries to every reader and still lack the book's renderer. Loading one library removes the cause.

## 4. Can the libraries be merged?

This is a three-way merge. We know the base and both descendants, so Git can combine all changes that do not touch the same lines. Only `stage.js` matters: `press.js` merges without conflict. We did not carry over our change to `theater.js`, which has one conflict. It serves the book's full-screen view, and the walk does not use it.

`stage.js` has nine conflicts. Each is a place where both sides added something, and none asks us to choose between two behaviours:

| # | Place | Resolution |
| --- | --- | --- |
| 1 | surface shader inputs | keep both sets |
| 2 | stroke shader | the book's wider strokes far away, then our version, which skips the stroke direction that a surface does not use |
| 3 | static fields | keep both |
| 4 | shared shader values | the book's list plus our footprints (`steps`, `tread`) |
| 5 | sky and water | ours, plus the book's `landAt` |
| 6 | shadow map | our `depths` call, then the book's extra shadow scenes |
| 7 | start of `draw` | our `buffers`, the book's material updates, our canvas guard |
| 8 | shadow timing | the book's material updates, then our `darkens()` |
| 9 | water mirror | the book's visibility switches around our mirror pass |

`scripts/01-merge.py` performs exactly this merge into a new folder. It stops if the number of conflicts or any expected line has changed.

### What the merged copy does

**Question:** does the walk look the same and cost the same on the merged library? Only `lib/` was exchanged. Everything ran in Chrome on this computer's Intel Iris Xe graphics.

- **Same picture.** One left-eye picture from the middle of each of the twelve chapters. The largest difference in any colour channel was 7 of 255, in saved JPEG files. Plant, triangle and draw call counts were equal.
- **Same stereo.** `test/eyes.mjs`, which checks eye positions, head tilt and sliding patterns on two older scenes, printed identical numbers for both libraries.
- **Same rules.** All 43 unit tests passed.
- **The page works.** `test/page.mjs` wanders through the six small lands with a simulated head, takes a photo and writes a note. It passed and showed 60 pictures per second. It does not enter the long walk.
- **Larger page.** The single-file version grew from 3.2 to 4.5 MB.

The time per eye on the graphics chip needs more care. Each number is the median of 14 pictures, and the runs alternated between the libraries:

| Chapter | Walk, ms | Merged, ms | Reading |
| --- | --- | --- | --- |
| Night Bloom | 7.37, 7.37, 7.55, 7.79 | 8.08, 8.23, 8.45, 8.75 | slower, about 11% |
| Moss Cathedral | 7.86, 9.80, 9.88, 9.96 | 8.50, 9.59, 10.39, 10.72 | ranges overlap, undecided |

**Correction:** this difference is not real. It did not appear again when Night Bloom was timed alone, nor when both libraries took turns within one browser. Section 11 has the numbers.

## 5. Three faults that appear once book content is used

The pictures above contain only the walk's own plants. New content takes new paths through the code. We tried it and found three problems.

**The right eye asks for an unknown pass.** Before drawing, `sift` chooses what a camera can see and files the answer under a pass name. The book's plant groups know `eye`, `mirror` and `sun`. When the right eye borrows from the left, `TwoEyes.closer` (`eyes.js:117`) calls the pass `gaps`. The book looks up a group of that name, finds none and crashes. The merge script maps `gaps` to `eye` in three places.

**Measured** with that mapping, in one view each of two book scenes with grown plants:

| Scene | Rows of plants | Left eye | Right eye, pixels off by more than 8 of 255 |
| --- | ---: | --- | ---: |
| `first25-1`, forest | 13,042 | unchanged | 0.85% |
| `valley28-4`, valley | 5,189 | unchanged | 3.58% |

The comparison is a right eye drawn completely, without borrowing. Lending is an approximation, so some difference is expected. Whether 3.58% is visible has to be judged in the glasses.

**Reduced forms tear the trees.** With the usual `make`, the far form is built from a part at 30% detail. The book's trees lose most of their crowns that way. If `make` ignores `d`, so that welding alone does the simplifying, the crowns are whole.

![The cable gate in the walk: with reduced distant forms above, with full ones below](_assets/crowns.jpg)

Both pictures use the merged library, so the library is not the cause. For the gate, whole forms mean 18,157 triangles in place of 1,905 at the far distance, and 9,439 in place of 1,806 at the distant one. The near form has 28,484 either way. What that costs in time has not been measured. A stray number beside the lamp post appears in both pictures and is still unexplained.

**Some shaders skip the rewriting.** The book's plants and terrain start from the stage's finished surface shader, so they inherit `tailor`. We checked their final text (`scripts/04-ties.mjs`). Drifting petals (`adrift.js`) and smoke (`wisps.js`) build their own shaders from the raw text and do not inherit it. They must not be used in the walk until they pass through `tailor` and the sliding test.

## 6. Proposed design

```text
 before                                   after

 walk ----> worlds/lib (old, tuned)       walk ----+
                                                   +--> worlds/lib
 visits --> generated book/lib            book     |    (book + tuning)
            (new, patched as text)        visits --+

 games ---> generated game libs           games ---> generated game libs
```

The two games, Understorey and Ninety-Nine, have libraries of their own with further changes. They stay as they are.

### Decision 1: the book's library becomes the base

*Alternatives.* Copy single features from the book into the old library, or share the private keys and load both. Copying means following a chain of imports for every feature, and it repeats with each release. Sharing keys solves only the exchange of parts.

*Decision.* Replace `worlds/lib/` with the book's files and reapply our changes. *Consequence:* the walk takes on code it does not use, and the page grows by 1.3 MB. *Status:* proposed, supported by section 4.

### Decision 2: two commits, so that the next merge is as easy

The merge worked because `b84a28a` holds an untouched original. Keep that property: one commit with the book's files exactly as delivered, a second one with our changes. The next release can then be merged with the first commit as its base.

*Open question, blocks the first commit:* `worlds/SOURCE.md` says that the repository licence does not establish redistribution rights for the 25 December collection. Manuel has to decide whether these files may be committed. If not, `import.py` has to generate the merged library locally from the archive, as it does for the visits.

### Decision 3: our hooks stay small and named

Our changes to `Stage` are mostly places where a subclass can step in. Keep them as a documented contract:

| Hook in `Stage` | Used by | Purpose |
| --- | --- | --- |
| `tailor(text)` | `TwoEyes` | rewrite a shader before it is built |
| `buffers(w, h)` | `TwoEyes` | give the right eye its own targets |
| `colored(camera, material)` | `TwoEyes` | draw depths first, or lend |
| `depths(camera, material, leave)` | both | distances only |
| `darkens()`, `castShadow()` | `TwoEyes` | shadows as a separate job |
| `rests(node)` | `TwoEyes` | let distant things move less often |
| `paper`, `both`, `metered`, `tiny` | `binocular`, `TwoEyes` | output target, shared visibility, shared exposure, smallest size |
| exports `hidden`, `torn` | `eyes.js` | make a target, recognise surfaces with holes |

The pass name needs a proper place in this contract. Proposed: one function in `Stage` that says which group serves a pass, in place of three scattered comparisons.

```js
// Which prepared group draws this pass? A stage may add passes.
groupOf(pass) { return pass }                                // Stage
groupOf(pass) { return pass === 'gaps' ? 'eye' : pass }      // TwoEyes
```

### Decision 4: book models enter as kinds, for now

There are two ways to show a book tree in the walk. It can be a *kind*: welded beforehand, placed by `Vast`, loaded and dropped with its cell. Or the book's own plant renderer can draw it. That renderer expects a finished planting plan, a list with the position and form of every plant in the whole place, and a stage holds one such plan at a time. The walk fills and empties cells continually.

*Decision.* Use kinds in the trial. The streaming, collision and scheduling code then stays as it is. Making the book's plant renderer work with cells is a later project. *Consequence:* the trial brings the book's models into the walk, and not yet its planting rules.

A kind needs a way to say that its part must not be reduced:

```js
// proposed: whole keeps the part intact, welding alone simplifies it
cablegate: { layer: 'large', variants: 1, whole: true,
             palettes: ['Opal Shallows'], make: () => understorey.cablegate() }

detail(kind, i, d):
    return kind.make(i, kind.whole ? 1 : d)
```

`understorey` is a kit, exported by the book's `understorey.js`. Calling one of its things by name returns a part. `prepare` would call `detail` for its three forms. `palettes` lists the colour sets to prepare in advance. The names are those in `lib/palettes.js`, and each chapter in `luma/valley.js` names its own. First Light uses `Opal Shallows`.

`scripts/07-kind.mjs` prepares this kind on the merged library, with and without `whole`. That is where the triangle counts of section 5 come from.

## 7. The trial, step by step

Each step ends with something you can check. Stop at the first one that fails.

**Step 0. Reproduce the evidence.** You need Node 24, Chrome, the packages of `worlds/` and the archive in `~/Downloads`. Run from the repository root:

```sh
T=$(echo $PWD/ttmp/2026/12/28/LUMA-018--*)
P=/tmp/luma018                       # must not exist yet
python3 -I "$T/scripts/01-merge.py" . ~/Downloads/worlds-workspace.zip $P
(cd $P/worlds && node test/vast.mjs /tmp/pics-merged)
(cd worlds && node test/vast.mjs /tmp/pics-walk)
python3 "$T/scripts/05-compare.py" /tmp/pics-walk /tmp/pics-merged
```

*Check:* no chapter differs by more than a few steps of 255. `05-compare.py` needs the Python package Pillow. Scripts 02 and 04 also need the generated visits from `pnpm collection`.

**Step 1. Bring in the library on a branch.** Settle the question in Decision 2, then make the two commits. Put `groupOf` in place of the mapping in the script. *Check:* the unit tests, `pnpm test:eyes`, `pnpm test:page` and both builds pass, and the pictures match as in step 0.

**Step 2. Explain the slower chapter.** Repeat the measurement alone on the graphics chip:

```sh
sh "$T/scripts/06-timing.sh" $P/worlds "bloom" walk book book walk walk book book walk
```

Then remove the unused foliage branch from the surface shader in `TwoEyes.tailor` and measure again. If the difference stays, take out the other shader additions one at a time. *Check:* the ranges overlap again, or Manuel accepts the measured cost.

**Step 3. Put one gate into First Light.** Add the kind from Decision 4 and one entry to `FIXED` in `cast.js`, which holds single things with a fixed place. Stand it where the walker passes beside it and not through it. Its posts are not an obstacle until you give them one. *Check:* whole crowns at every distance on the approach, no sudden change of form, the same picture in both eyes, and a way that is still free. Record triangles and time per eye with and without the gate.

**Step 4. Look at it in the glasses.** Walk the approach in both directions. Turn the head beside the gate and watch for patterns that stay with the display and for smeared edges in the right eye. *Check:* Manuel's judgement. Pictures from a computer cannot replace it.

**Step 5. Decide.** Go on if steps 1 to 4 hold. Then move the book visits to the shared library, and remove the text replacements for the book from `import.py`. Its rules for the games stay.

To give up, delete the branch. Before step 5 nothing outside `worlds/lib`, `cast.js` and small parts of `vast.js` and `eyes.js` has changed, and journals and saved places are untouched.

## 8. When something goes wrong

- **`reading 'name'` in `core.js`**: two copies of the library are loaded. Look for two addresses of `core.js` in the browser's network list.
- **`reading 'children'` or `'add'` in `planted.js`**: a pass name without a group. Look at `groupOf`.
- **"the program of the pen has changed"**: `tailor` no longer finds the shader text it replaces. Most other replacements in `tailor` fail *silently*. Step 1 should make each of them report a missing match.
- **A crown is thin or torn at a distance**: the kind is not marked `whole`.
- **A pattern follows the head**: a shader was built without `tailor`. Run `04-ties.mjs` and extend its list.
- **Timings contradict each other**: the chip changes its clock speed. In our first round one walk run of the Moss Cathedral took 7.4 ms and the next 9.3 ms. Alternate the runs, and compare ranges.

## 9. Reference

**Calls you will meet**

| Call | Where | Remember |
| --- | --- | --- |
| `compile(part, {seed, ground})` | `lib/core.js:624` | only accepts parts of the same library copy |
| `stage.hold(head, view, scale, turn)` | `luma/binocular.js:89` | fixes the moment for both eyes |
| `stage.sun()` | `luma/eyes.js` | shadows, once per moment |
| `stage.world(i)` | `luma/binocular.js:119` | 0 is left and comes first |
| `stage.present(head, view)` | `luma/binocular.js:148` | shows the last complete pair |
| `scenery.prepare()` | `luma/vast.js:143` | a generator, run it to the end before `settle()` |
| `stage.grow(ms, x, z)` | `luma/vast.js` | returns true when the surroundings are complete |

**Files to read, in this order**

1. `worlds/luma/cast.js`: what grows where. The easiest entry.
2. `worlds/luma/vast.js`: `weld`, `prepare`, then the class `Vast`.
3. `worlds/luma/binocular.js` and `worlds/luma/eyes.js`: two eyes.
4. `git diff b84a28a HEAD -- worlds/lib/stage.js`: everything that has to survive.
5. `worlds/collection/import.py`: how the archive is unpacked and patched.
6. In the generated `web/build/visits/book/lib/`: `bare.js`, `kits.js` and `planted.js`.

**Evidence in this ticket**, all under `various/`: `pictures.txt`, `eyes-walk.txt`, `eyes-book.txt`, `unit.txt`, `timing.txt`, `timing-2.txt`, `grown.txt`, `ties.txt`, `kind.txt`, `page-merged.txt`, `shared-key.txt` and `bundle.txt`.

**Earlier work.** LUMA-011 found the same nine conflicts and chose to keep the libraries apart until the book scenes could be shown in the glasses at all. That has since been done. LUMA-017 plans composed views along the walk. It assumes that book models must be rebuilt by hand. Section 3 shows that they need not be, and its plan should be revised if this trial succeeds.

## 10. Not known yet

- Comfort and appearance in the glasses.
- Frame rate during the long walk. The timings above are single passes at fixed places.
- The time that whole distant forms cost, and the effect of many different book models at once.
- Whether the book's sound can live beside the walk's own sound in `luma/sound.ts`.
- Features that start background programs or fetch files by address, such as the book's sound and its helpers. They need a check in the single-file page, which has no server.

## 11. What the trial found

**The library is in place.** Commit `5bfa46f` holds the book's files as delivered, and `9cad6f3` brings our changes back. All tests of section 4 passed again. In addition, `test/journey.mjs` went the whole 3.7 km in the real page without an error, and the single-file page works without a server. The shader replacements that keep marks in the world now stop with an error if the library changes one of their lines.

**There is no measurable slowdown.** `scripts/08-chip.mjs` opens both versions in one browser and lets them take turns, picture by picture. The control compares the old library with itself.

| Place | New minus old, ms | Control, ms |
| --- | ---: | ---: |
| Night Bloom | 0.02 | 0.08 |
| Moss Cathedral | 0.07 | -0.24 |
| First Light | 0.38 | 0.04 |

Each number is the middle of 40 differences for the left eye. In First Light the new library was slower in 24 of 40 pairs, which is close to chance. Removing the unused foliage code gained nothing, so it stays. If a book model with the mark `crown` comes into the walk, look at that code first: it sizes its leaves by the depth in the view, so they would change when the head turns.

**The gate stands over the way**, 164 metres from the start, and not beside it as planned. Its opening frames the root arch behind it, and its outline can be seen from the first step of the walk.

![First Light with the gate: from 125 metres, and both eyes from 140 metres](_assets/gate-in-first-light.jpg)

Two things differ from the design in section 6:

- **No `whole` switch.** The gate brings its own middle form. Asking for at least half of the details, `cablegate().detail(Math.max(.5, d))`, gives whole crowns with 8,816 and 5,545 triangles.
- **Welding had to learn corner colours.** The book's grown things store a colour, and sometimes a glow, at every corner (`hue`). `weld` dropped them. Now `inksOf` in `vast.js` mixes them in for each palette.

**Checks with the gate:** ten walks through the opening, up to 1.5 m beside the middle and in both directions, came through. The posts pushed them aside by 5 cm at most. The borrowed right eye differs clearly from a fully drawn one in 1.7 to 2.6% of its pixels. The gate costs at most about 0.2 ms per eye.

**Still open:** step 4, the view in the glasses, and step 5, the decision about the visits.
