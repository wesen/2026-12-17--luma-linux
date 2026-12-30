---
Title: The long walk in the glasses with traced light
Ticket: LUMA-019
Status: active
Topics:
    - rendering
    - stereoscopy
    - vr
    - performance
DocType: design-doc
Intent: long-term
Owners: []
RelatedFiles:
    - Path: repo://pathtraced/export.mjs
      Note: gather() is the beginning of the sender
    - Path: repo://pathtraced/light.glsl
      Note: the light that needs numbers for each chapter
    - Path: repo://worlds/luma/vast.js
      Note: builds and drops plants and land around the visitor
    - Path: repo://worlds/luma/world.ts
      Note: the loop that gets its clock from the head messages
ExternalSources: []
Summary: The page builds the world and tells the story, the native program draws it. Light first, then one chapter, then all twelve, then the game.
LastUpdated: 2026-12-30T17:05:50.942784712-05:00
WhatFor: ""
WhenToUse: ""
---

# The long walk in the glasses with traced light

## Purpose and scope

The Long Waking is a walk of 3.7 kilometers through twelve chapters, from the last hour of a night to the next sunrise. It runs in a web browser: programs written in JavaScript make every plant, animal and hill while one walks, and the browser draws them for the two eyes of a pair of VITURE Luma Ultra glasses, with ink lines like a comic.

Since 30 December 2026 there is a second way to draw it. A native program, `pathtraced/glasses`, follows light through the scene with the ray tracing hardware of an NVIDIA RTX Spark laptop. It looks much richer: lamps light what stands around them, water mirrors everything, and there is mist. But it only knows one spot, a pond with a giant flower in the tenth chapter, and one can walk 32 meters from its middle.

This document plans how the whole walk gets into the native program, so that one can play it from the first chapter to the last. It covers how the world reaches the native program while one walks, how the light of each chapter is made, and how the story, the sound and the menus come along. It does not plan new content, and it does not change the browser version, which stays as it is.

**The plan in four sentences.** The page keeps running, but it no longer draws. It builds the world, moves the animals, tells the story and plays the sound, as today, and it sends what it has built to the native program. The native program tells the page where the head is, and draws. Work begins with the light of the day chapters, because everything else can be tested with pictures that already look right.

![What the glasses are sent today: one picture for each eye](_assets/two-eyes.jpg)

## System overview: what runs today

### The page

The page is `worlds/web/long.html`, and its main program is `worlds/luma/world.ts`. These are the parts that matter here:

| Part | File | What it does |
|---|---|---|
| Map | `luma/valley.js` | Says for every place how high the ground is, which chapter it belongs to, what time it is, and where the sun stands |
| Scenery | `luma/vast.js`, class `Scenery` | Makes each kind of plant a few times, and then places copies of it in squares around the visitor |
| Ground | `luma/vast.js` | Makes squares of land, fine nearby and coarse far away |
| Places | `luma/long.ts`, `luma/cast.js` | Landmarks and animals, which sleep until somebody comes near |
| Story | `luma/story.ts` | The companion Wick, a small beetle with a lamp, and what happens on the way |
| Pilot | `reverie/luma/pilot.ts` | Adds the head of the wearer to the body that walks |
| Signs | `luma/board.ts`, `luma/menu.ts`, `luma/journal.ts` | Names, menu, letters, photo album: flat boards that stand in the world |
| Stage | `lib/stage.js` | Draws everything with WebGL |

Three facts about the page make this plan possible:

- **A plant is made once and placed often.** `Scenery` keeps a *form* (corners and triangles) for each variant of a plant, and a short row of numbers for each *copy*: where it stands, how it is turned, how large it is. Near the flower there are 411 forms and 30,716 copies.
- **Copies come and go in squares.** Small plants live in squares of 16 meters and are kept within 44 meters. Middle ones have 32 meters and 95, large ones 64 and 190 (`LAYERS` in `vast.js`). When the visitor walks on, `look()` asks for new squares, `grow()` fills them a few milliseconds at a time, and `drop()` removes old ones.
- **The page gets the head from outside.** It connects to a small Python program, the *bridge*, through a WebSocket (a lasting connection between two programs, here on the same computer), and receives the pose of the glasses as `{t, p, q, s}`: time, place, turn, and how good the tracking is.

### The native program

`pathtraced/glasses.cpp` has two threads that matter:

1. The **painter** draws a pair of pictures, one for each eye, as fast as it can: 41 to 49 pairs in a second. For each pixel it follows one path of light at half the resolution. DLSS Ray Reconstruction, a neural network from NVIDIA, turns this noisy small picture into a clean large one. A last step draws the ink.
2. The **display thread** answers every refresh of the glasses, 60 times in a second. It takes the newest finished pair and shifts it to where the head is by then (`warp.comp`). So the world stands still while the head turns, even when the painter is late.

The scene comes from a file. `export.mjs` opens the page in Chrome, walks to one spot, reads all forms and copies out of memory, and writes them down. `shader.mjs` cuts the rules for painting surfaces, such as the bark of a tree or the marks on a leaf, out of `stage.js`, so both versions paint alike.

To find what a ray of light hits, the chip needs a search tree. There are two levels. Each form has a small tree over its triangles (NVIDIA calls it a BLAS), which is built once. One large tree over all copies (the TLAS) says where every copy stands. When the wind leans the plants, only the large tree changes.

## Evidence: four other chapters, drawn by the native program

The question was whether the native program can draw the other chapters at all. On 30 December the export ran for four more places, and each one was drawn as a still picture with the same settings, chosen quickly and the same for all. Nothing was changed for them.

![Left: the page. Right: the same view with traced light, without any work on the light. From top to bottom: First Light, the Moss Cathedral, the Opal Shallows, Where the Large Ones Lay Down](_assets/four-chapters.jpg)

**The shapes work.** Trees made of cables, a forest, flowers standing in water, walls of bone and stone, and Wick with his lamp: all of it arrived, with its colors. One small thing is missing: a surface that has colors of its own at each corner (one sheet in First Light).

**The light does not work yet.** All four look like a dull evening. In the forest, the page has bright patches of sun on the ground and a shaft of light between the trees, and the traced picture has neither. The sky is grey. The reason is known: `light.glsl` was tuned for one moonlit night. The function `heaven()` darkens the whole sky to between 10 and 42 percent, and `moonColor()` pushes the color of the sun towards blue.

**The amounts are small enough:**

| Place | Meters | Forms | New forms, if visited in this order | Copies | Time to load |
|---|---|---|---|---|---|
| First Light | 142 | 726 | 458 (25 MB) | 23,278 | 2.2 s |
| The Moss Cathedral | 838 | 606 | 457 (55 MB) | 11,590 | 2.0 s |
| The Opal Shallows | 1552 | 273 | 226 (14 MB) | 19,168 | .8 s |
| Where the Large Ones Lay Down | 2200 | 529 | 475 (29 MB) | 25,966 | 1.7 s |
| The Night Bloom | 3018 | 411 | 395 (16 MB) | 30,716 | .6 to 3 s |

*Forms* counts what the export wrote, and many of them occur twice in one place. The third column of numbers counts each different form once. The five places together need 140 MB. The laptop has 120 GB that processor and graphics chip share, so nothing ever has to be thrown away because of space. *Time to load* is for reading the file, rounding coarse leaves, planting grass and building all trees, while the glasses were in use on the same chip.

**Moving things is cheap.** For the wind, all copies near the flower get a new position for every pair. With the grass that the native program plants by itself these are 248,965. Changing the large tree takes .7 ms. Building it anew takes 3.2 ms, and that is needed when copies come or go.

The two times were measured with one eye, while the glasses were in use on the same chip.

What the tests do **not** say: how fast the other chapters are while one walks, as they were only drawn as stills. The forest has more copies than the flower, 311,892 with grass, and may be slower.

## The design: the page builds, the native program draws

```
   Chrome on the laptop: the page               native program: glasses
  ┌───────────────────────────────┐            ┌─────────────────────────────┐
  │ map, scenery, ground, places  │   world    │ loader thread               │
  │ story, animals, sound         ├───────────>│   forms → small trees       │
  │ menu, journal, keys           │            │   copies → table            │
  │                               │            ├─────────────────────────────┤
  │ pilot: body + head            │<───────────┤ painter: light, DLSS, ink   │
  │                               │    head    ├─────────────────────────────┤
  │ stage: draws nothing          │            │ display thread: 60 / second │
  └───────────────────────────────┘            └──────────────┬──────────────┘
                                                              │
                                                          glasses
```

### Which program owns which fact

Two programs share one world, so every fact has exactly one owner:

| Fact | Owner | The other side |
|---|---|---|
| Where the head is, relative to the body | native: it reads the glasses | the page gets it 60 times in a second, for the gaze and the sound |
| Where the body stands | page: it knows walls, water and slopes (`constrain()`, `floorY()`) | native carries on in the same direction between two messages |
| What exists, and where | page | native keeps what it was sent until it is told to drop it |
| Which of three forms a plant takes at a distance | native | the page sends all three |
| Wind, ripples, clouds | native, from the shared clock | the page sends the strength of the wind |
| Animals, Wick, everything with a will of its own | page | native draws them between the last two places it was told |
| Hour, colors, sun | page (`skyAt()`) | native adds the settings for traced light |

The rule behind this table: **what has to follow the head at once lives in the native program, and what has to be clever lives in the page.** If the page needs 100 ms to grow a tree, the head stays free. Today, in the browser, both compete for the same time.

### Walking forward, step by step

Somebody stands at 2,850 meters and presses W.

1. The key arrives in the page. It has a normal window on the laptop, which replaces the small window of today. So typing a note and using the menu work as they do now.
2. The page moves the body by 2.2 meters in a second, keeps it out of walls, and sends `BODY`: the place, the direction, and the speed.
3. The display thread adds speed times the time since that message, and the head on top. The wearer sees the step at the next refresh.
4. After some meters, `look()` notices that a square of large plants has come within 198 meters. `grow()` fills it. The page sends a `FORM` for each form that the native program has never seen, and then one `SQUARE` with the copies.
5. The loader thread builds the small trees. Only when all of them are finished does it hand over the square.
6. Before the next pair, the painter puts the copies into its table and builds the large tree anew. The plants stand 190 meters away, in mist, and nobody sees them arrive.
7. Behind the visitor, a square is dropped. The painter takes its copies out. Their memory is used again three pairs later, when no picture that is still being drawn can need it.

**When something goes wrong:**

- *The page stops for a moment.* The body walks on for at most 200 ms and then slows down to a stop. The head stays free. When the page is back, the body glides to the right place within a quarter of a second.
- *The page ends.* The native program keeps the world that it has. One can look around, but not walk. The page is started again and sends everything anew, beginning at the last place in the journal.
- *A square comes too late,* because somebody runs. It rises out of the ground, as it does in the page today (`iRise`).

### Messages

All messages go through one WebSocket on `127.0.0.1`. The native program is the server and takes the place of the bridge. It speaks the bridge's format for the head, so `BridgeGlasses` in `viture-web3d/web/xr.js` does not have to change.

From the page, as binary data: a number for the kind, a length, and then the content.

| Message | Content | When |
|---|---|---|
| `FORM` | id, material, corners, triangles, how far the wind bends it | once for each form |
| `PLANT` | id, and three lists of forms: near, far, distant | once for each variant and palette |
| `SQUARE` | key, and for each copy: plant, 12 numbers for its place, turn and size | when a square is full |
| `LAND` | key, corners, triangles | when a square of ground is made |
| `DROP` | key | when a square or a piece of land goes |
| `MOVED` | time, and for each moving thing: id, 12 numbers, how much it glows | with every step of the page |
| `NUMBERS` | the numbers that the stage gives to its shaders: colors, sun, mist, hour | when they change |
| `BODY` | place, direction, speed | with every step of the page |
| `SIGN` | id, and a picture with transparency | when a board is drawn anew |
| `SIGNS` | for each board that can be seen: id, place, turn, size | with every step of the page |

A small example, with numbers that are made up. Two reeds of one variant stand in a square:

```
FORM   141  surface  corners: 1204  triangles: 1610  lean: .036
FORM   142  surface  corners:  310  triangles:  402  lean: .036
PLANT   57  near: [141]  far: [142]  distant: [142]
SQUARE "small,26,-107"
         plant 57   .92 0 .31 431.2   0 .97 0 1.35   -.31 0 .92 -1711.8
         plant 57   ...
```

The form crosses the connection once. Each further reed costs about 52 bytes. A full surrounding, as at the flower, is 16 MB of forms and less than 2 MB of copies.

The native program answers with `GOT`, the number of bytes it has worked through. The page never has more than 32 MB on the way. So a fast page cannot flood a busy program.

### The clock of the page, and the sender

Without drawing, the page needs another clock. A browser slows down the timers of a window that is covered, so `requestAnimationFrame` is no good. The head messages arrive 60 times in a second, and each one makes the page take one step: read the keys, move the body, advance story and animals, call `grow()` for up to 8 ms, and send what is new.

In the page, one class both builds and draws: `Vast` in `vast.js`. The main loop, `refresh()` in `world.ts`, first lets it build (`tick`, `spare`), and then lets it draw through three methods: `hold(head)` begins a pair, `world(0)` and `world(1)` draw the two eyes, and `present(head)` shows the pair. A new class `Sender` extends `Vast`. It keeps everything that builds, and replaces these three:

```js
class Sender extends Vast {
  hold(head) { this.forms(); this.squares(); this.moved(); this.numbers() }      // sends what is new, instead of beginning a pair
  world(eye) {}                                                                  // the native program does this
  present(head) {}                                                               // and this
}
```

`world.ts` also asks a stage for a few other things, such as `pairReady`, `pairs`, `forget` and `photo`. `Sender` has to answer them in a sensible way. Taking a photo becomes a request to the native program.

`forms()` uses the code that `export.mjs` already has in `gather()`. It moves into a module, `worlds/luma/sender.js`, and the export becomes a user of it.

### What the native program keeps

```cpp
struct Plant  { uint32_t form[3][4]; float reach[2]; };      // up to four materials for each distance
struct Copy   { float at[12]; uint32_t plant, square; };     // 56 bytes
std::vector<Form> forms;          // grows, and never shrinks
Table copies;                     // room for 600,000, with a list of free places
```

Today every copy has a fixed form. Now the wind step, which visits all copies on the chip anyway, also compares the distance and picks one of three forms. This needs no work from the processor. A plant keeps its form until it is 10 percent beyond the border, so that it does not flicker between two of them.

The grass of the native program is planted for each piece of land when that arrives, with dice that depend on its key. So it is the same whenever one comes back.

### Colors and sun in a buffer

Today `shader.mjs` writes the colors and the sun into the program as fixed numbers, and a new place needs a new program. Of the 79 values that the stage hands to its shaders, 52 differ between the five places. They move into a small buffer that `NUMBERS` fills. Then one program is enough for the whole walk, and the colors can go over from one chapter into the next, as they do in the page.

## Light for twelve chapters

The page gives every chapter an hour, a sun and a palette. For traced light this is not enough, since the page paints light with colors, and the native program works it out. Each chapter gets a few more numbers, in its own file, next to what artists already set there:

```js
// worlds/luma/places/cathedral.js
traced: { sun: 9, disc: .6, sky: 1.4, mist: .02, glow: 1.2, exposure: .8, night: 0 }
```

| Number | Meaning |
|---|---|
| `sun` | how strong the sun or the moon is |
| `disc` | how large it is in degrees. Large means soft shadows |
| `sky` | how much light the sky sheds |
| `mist` | how thick the air is. Together with a strong sun this gives shafts of light |
| `glow` | how strong lamps and mushrooms are |
| `exposure` | how bright the picture gets |
| `night` | from 0 to 1: how much of the moon treatment of today is used (blue light, dark sky, bright stars) |

Between two chapters the numbers are mixed along the way, with the same function that mixes the sun today.

The forest shows why this should work. The page has to paint its shaft of light as a pale beam between the trees. In the native program, mist already scatters moonlight, and every step through it asks whether the moon is hidden. With a strong sun and gaps between the crowns, the shaft appears where it belongs, and moves when one walks around it. The painted beams are left out.

These numbers are found by eye. The native program reads them again when the file changes, so one can wear the glasses while somebody else, or Claude, turns the knobs.

## Decisions

### D1: The page stays the author of the world

- **Choices:** (a) keep the page running and send the world, (b) write the whole world to disk once and only play it back, (c) write the builders again in C++.
- **Decision:** (a), with (b) as a by-product.
- **Why:** The builders are several thousand lines that change every day. With (c) there would be two worlds that drift apart. With (b) the land would come along, but not Wick, the story or the sound. The messages can be written to a file as they are, so (b) is there for tests and for demonstrations without Chrome.
- **Price:** Two programs have to run. Chrome needs memory and some of the 20 processor cores. It should hardly need the graphics chip, as it draws nothing. This has not been measured.

### D2: Light first, streaming second

- **Choices:** begin with the connection, or with the light of the chapters.
- **Decision:** light first.
- **Why:** Stills of all chapters are possible today. If the day cannot be made beautiful with traced light, that should be known before the connection is built. The project's own rule is "looks first, speed later".

### D3: The native program picks the form

- **Choices:** the page picks near, far or distant, as today, or the native program does.
- **Decision:** the native program.
- **Why:** The chip visits every copy for the wind anyway. If the page did it, it would have to send thousands of changes while one walks.

### D4: The boards of the page are sent as pictures

- **Choices:** write the menu, the journal and the names again, or send them.
- **Decision:** send them. `Board` in the page draws on a canvas, and only when its content changes. The native program shows these pictures as flat things in the world, after the ink, so text stays sharp.
- **Price:** They are not lit by the lamps around them. In the page they are not either.

## Implementation plan

Each phase ends with something one can look at, and with a check.

### Phase 1: Daylight

1. Give `light.glsl` the numbers of `traced`, and `night` for what is special about today's moonlight.
2. Tune the four test places until they stand next to the page's pictures without shame. Then do the other seven chapters.
3. Export colors at single corners. Compare the hills at the horizon as well: the page keeps them in a texture, and the export leaves textures out.

*One sees:* a page with two pictures for each chapter. *Check:* the flower with `night: 1` is the same picture as before, byte for byte.

### Phase 2: One program for all places

1. Numbers in a buffer instead of in the program.
2. `Plant` with three forms, picked by the wind step. The table of copies with free places.
3. Several scenes one after the other in one run, without starting again.

*One sees:* a key in the glasses that jumps from chapter to chapter. *Check:* each place looks as it did in phase 1, and the memory does not grow when one goes around twice.

### Phase 3: The Night Bloom, from end to end

1. `sender.js`, and a recorder that writes its messages to a file.
2. The loader thread, with trees built on a queue of its own, so that the painter does not wait.
3. Play back a recorded walk from 2,800 to 3,170 meters. Then do it live, with `BODY` and the head.

*One sees:* the first chapter that can be walked from its beginning to its end. *Check:* while running at 4.8 meters in a second, not more refreshes are late than while standing still, and no square appears within 40 meters.

### Phase 4: All twelve chapters

1. Mix the light between chapters.
2. Walk the whole way, and list what is missing: painted effects such as rain, wisps and light on water.
3. Speed, now that everything is there. The forest and the shallows are the suspects.

*One sees:* the whole walk, from the Hollow to the Shore. *Check:* at least 40 pairs in a second everywhere, or a list of the places where it is less.

### Phase 5: The game

1. `MOVED`: Wick, the animals, the thousand sparks, the giant. Two places are kept for each, and it is drawn between them.
2. Flowers that wake up near one's feet, and footprints.
3. `SIGN` and `SIGNS`: names, menu, letters, journal, photo album. Photos are taken by the native program.
4. Sound stays in the page and follows the head.

*One sees:* the game. *Check:* the story can be played from its first event to its last one.

### Phase 6: Half an hour in the glasses

Walk the whole way without a break, about 28 minutes at the usual pace. Write down temperature, pairs in a second, and how the wearer feels. After two minutes at the flower the chip was at 81 °C, and nobody knows yet where it settles.

## How to test without the glasses

- `./glasses scenes/flower sim=1 window=1` runs in a window, with a head that sways.
- A recorded walk is the same every time. Pictures from it can be compared before and after a change.
- `scripts/02-beat.py` in this ticket sums up what the program writes about late refreshes.
- `scripts/03-chapters.sh` exports and draws the four test places again.
- The tests of the page (`pnpm test` in `worlds/`) have to pass as before, because it must not notice that somebody else draws.

## Risks and open questions

| What | How we will know | What then |
|---|---|---|
| Daylight looks flat or false with traced light | end of phase 1 | More weight on the ink, or the page's shading for the day and traced light for the night |
| The forest is too slow | phase 4 | Fewer turns of a path, light of one eye reused for the other, a smaller first picture |
| Building trees disturbs the painter | phase 3 | Smaller steps: at most a fixed number of triangles between two pairs |
| Plants visibly change their form | phase 3 | Keep the near form farther out. There is enough memory |
| Chrome stops for longer than 200 ms | phase 3 | Grow farther ahead, as nothing else needs its time |
| The laptop gets too hot in half an hour | phase 6 | A smaller first picture in the quiet chapters |

**To be decided by the owner of the project:**

1. Should the bright chapters keep the ink as strong as the night has it? This can wait until the pictures of phase 1.
2. After the Night Bloom, which chapter should be next? This plan suggests First Light, since its sunrise is the largest contrast to the night.

## Where to start reading

1. `pathtraced/README.md`, and run the walk in a window.
2. `pathtraced/walk.hpp`, function `draw()`: all steps of a pair, in order.
3. `gather()` in `pathtraced/export.mjs`: what a form and a copy consist of.
4. `Scenery` in `worlds/luma/vast.js`: `look()`, `grow()`, `plant()`, `drop()`.
5. `worlds/luma/world.ts`, from `refresh` on: the loop that will take its step from the head messages.
