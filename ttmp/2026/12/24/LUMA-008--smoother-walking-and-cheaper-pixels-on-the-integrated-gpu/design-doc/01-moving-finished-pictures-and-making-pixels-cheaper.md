---
Title: Moving finished pictures and making pixels cheaper
Ticket: LUMA-008
Status: active
Topics:
    - vr
    - performance
    - webgl
DocType: design-doc
Intent: long-term
Owners: []
RelatedFiles:
    - Path: repo://reverie/luma/pilot.ts
      Note: Where the head is and will be
    - Path: repo://worlds/lib/stage.js
      Note: All large shaders and the passes of one picture
    - Path: repo://worlds/luma/eyes.js
      Note: Draws both eyes, keeps the finished pair and moves it with the head
    - Path: repo://worlds/luma/world.ts
      Note: The loop of the page
    - Path: repo://worlds/test/parts.mjs
      Note: What a piece of a shader costs
    - Path: repo://worlds/test/shift.mjs
      Note: How far points are astray
ExternalSources: []
Summary: Why walking looks jerky and where the time of the graphics chip goes, how a finished pair of pictures is moved with the head, and how pixels become cheaper.
LastUpdated: 2026-12-24T10:57:29.103543058-05:00
WhatFor: Understanding and changing how the VR worlds are drawn and shown in time.
WhenToUse: Before changing worlds/luma/eyes.js, the shaders in worlds/lib/stage.js, or the budget.
---

# Moving finished pictures and making pixels cheaper

This guide explains why walking through the long world does not look smooth yet, where the time of the graphics chip goes, and what to change. It is written for somebody who has never seen this project. After reading it you should be able to say what happens between a key press and the light in the glasses, which file is responsible for each step, and how to check that a change made something better.

Chapters 1 to 4 explain the system as it is. Chapters 5 to 8 describe the two changes. Chapter 9 is the order of work, and chapter 10 tells how to measure.

## 1. The problem in numbers

The glasses are a pair of VITURE Luma Ultra. For the computer they are a display of 3840 x 1200 pixels that shows a new picture 60 times a second. The left half goes to the left eye, the right half to the right eye. Each half covers about 45 by 29 degrees, so one degree is about 43 pixels wide.

The computer is a laptop with an i7-1165G7. Its graphics chip, an Intel Iris Xe, sits in the same case as the processor and shares its memory, power and cooling. It needs 8 to 13 ms for the picture of *one* eye at half size. One refresh of the display lasts 16.7 ms. The world is therefore drawn in three steps on three refreshes: move everything, draw the left eye, draw the right eye. A new pair of pictures is ready about 20 times a second, and each pair is shown three times.

What happens in between decides how the world feels. When a pair is shown again, the program already turns it to where the head points by then. So turning the head looks smooth. But it does not account for the wearer having *moved*. At 1.4 m/s, somebody walks 2.3 cm in one refresh and 7 cm between two pairs. The ground two meters ahead stays where it was for three refreshes and then jumps.

How large is that jump? We drew the world from one place, and again 7 cm farther, and compared where the same points of the ground and of plants appear:

| The head moved by | half of all points nearer than 6 m are off by more than | 5% of them by more than |
|---|---:|---:|
| 2.3 cm forward (1 refresh) | 3.7 pixels | 5.5 pixels |
| 7 cm forward (3 refreshes) | 11.3 pixels | 16.7 pixels |
| 7 cm to the side | 30.9 pixels | 34.8 pixels |

Seventeen pixels are 0.4 degrees, almost the width of the full moon. This is repeated 20 times a second, and it is the stutter that this ticket wants to remove.

The second problem is sharpness. Because time is short, the picture is drawn with half the pixels of the glasses in each direction. If a pixel costs less, more of them can be drawn.

## 2. Words

- **Refresh**: one new picture on the display, every 16.7 ms.
- **Eye picture**: what one eye sees, drawn at 50 to 100% of the size of the display.
- **Pair**: the two eye pictures of the same moment of the world.
- **Moment**: one state of the world. All animals and plants stand still while its pair is drawn.
- **Pose**: where the head is (position, in meters) and where it points (a quaternion).
- **Pass**: one run of the graphics chip that fills one hidden picture.
- **Shader**: a small program that the graphics chip runs, for each corner of a triangle (vertex shader) or for each pixel (fragment shader).
- **Hidden picture**: a picture in the memory of the graphics chip that is never shown. In WebGL: a render target, or a texture.
- **near**: 1 divided by the distance. The sky has near = 0, something 2 m away has near = 0.5.
- **Look**: a style in which the world is printed, such as ink, paint or night.

## 3. From the head to the light

```
 VITURE Luma Ultra                         laptop
 +---------------+   USB    +-----------------------------------+
 | motion sensor |--------->| viture_bridge.py                  |
 |               |          |  pose, 120 times a second         |
 |               |          +----------------+------------------+
 |               |                 WebSocket | 127.0.0.1:8765
 |               |          +----------------v------------------+
 |               |          | Chrome: worlds/luma/world.ts      |
 |               |          |                                   |
 |               |          |  Pilot     body + head -> pose    |
 |               |          |  Turns     which job comes next   |
 |               |          |  Vast      the land around you    |
 |               |          |  TwoEyes   hold / world / present |
 |  2 displays   | DP 3840  |  Budget    how large to draw      |
 |  1920 x 1200  |<---------|                                   |
 +---------------+  x 1200  +-----------------------------------+
```

The files that matter here:

| File | What it does |
|---|---|
| `viture-web3d/bridge/viture_bridge.py` | Reads the pose from the glasses and serves the page. |
| `reverie/luma/pilot.ts` | `Pilot`: the body walks with the keys, the head moves on top of it. |
| `worlds/luma/world.ts` | The page: one loop, called by the browser at each refresh. |
| `worlds/luma/turns.ts` | `Turns`: step, left, right, step, left, right. |
| `worlds/luma/eyes.js` | `TwoEyes`: draws each eye, keeps the finished pair, shows it. |
| `worlds/luma/vast.js` | `Vast`: ground, plants and places around the wearer. |
| `worlds/lib/stage.js` | `Stage`: the library's drawing. All large shaders are here. |
| `worlds/lib/press.js` | `Press`: how a look turns the scene into a print. |
| `worlds/luma/looks.js` | The eight looks for two eyes. |
| `reverie/luma/schedule.ts` | `Budget`: chooses the size of the pictures once a second. |

### 3.1 The loop

`refresh(now)` in `world.ts` runs once per refresh. In short:

```
refresh(now):
    pilot.observe(newest pose from the bridge)
    pilot.walk(seconds, keys, ground)          # moves the body
    repeat budget.jobs times:                  # 1, or 2 when there is time
        job = turns.next()
        step : land.step, stage.tick           # animals, wind, light
        left : stage.hold(pose for this pair)  # fixes the moment
               stage.world(0)                  # draws the left eye
        right: stage.world(1)                  # draws the right eye; the pair is ready
    stage.present(pose of now)                 # shows the last finished pair
    land.spare(1.6 ms)                         # grows a little more land
```

Seen on a line of time, with `S`, `L` and `R` for the three jobs:

```
refresh      0    1    2    3    4    5    6    7    8
job          S1   L1   R1   S2   L2   R2   S3   L3   R3
shown        -    -    P1   P1   P1   P2   P2   P2   P3
                       ^    ^    ^
                       |    |    +-- 3 refreshes after L1 fixed the pose
                       |    +------- 2 refreshes
                       +------------ 1 refresh
```

The pose of a pair is fixed when the left eye is drawn. The pair is shown one, two and three refreshes later. `AHEAD = 2` in `turns.ts` therefore asks the pilot where the head will *point* in two refreshes, the middle of that time. The remaining error is at most one refresh, and `present()` corrects it by turning the picture.

### 3.2 What turning can correct, and what it cannot

Turning works without knowing what is in the picture. If only the direction of the head changes, every ray of light still goes through the same point, the eye. Each pixel of the old picture only appears in another direction.

Moving the eye is different. A point 2 m away shifts by a large angle, a mountain by none. To shift a pixel correctly we have to know how far away it is:

```
            old eye          new eye
               o---- move ----o
              /  \           / |
             /     \        /  |
            /        \     /   |
     near thing: large     far thing: almost
     change of direction   the same direction
```

The distance is known. The library writes it for each pixel into a hidden picture, because the outlines need it. Until now it is thrown away when the next eye is drawn.

## 4. How one eye picture is made

`Stage.draw()` in `lib/stage.js` runs these passes, and the arrows are hidden pictures:

```
 depths of all things
        |
 mirror (only where water is in sight)
        |
 scene ----> colors  (16 bits per number)
        |--> shapes  (direction of the surface, a number for the thing, distance; 32 bits)
        |--> hints   (which strokes, how strong; 8 bits)
        |
 glow  ----> what shines, blurred; beams of the sun (1/4 size)
        |
 lines ----> outlines, dark corners, strokes in the shade, final light
        |
 print ----> the look: paper, plates, tones ----> side.page
```

The scene pass runs the program SURFACE for each visible pixel of the ground, of plants and of animals. It works out the pattern of the material (turf, bark, leaf and so on), the light, the shadow, twelve lamps, the air, and where a pen would draw strokes. The program SKY draws clouds, stars, a planet and three rows of hills. The program INK in the lines pass looks at the neighbors of each pixel to find edges.

Two decisions of earlier tickets keep this affordable. Depths are drawn first, so SURFACE runs only once for each pixel. And the sky is drawn last, only where nothing else is.

### 4.1 Where the time goes now

`test/parts.mjs` draws the same place with one piece of a shader left out, and lets all versions take turns in one browser. Milliseconds for one eye, 1093 x 672 pixels:

| | 520 m | 860 m | 1322 m |
|---|---:|---:|---:|
| **everything** | **10.2** | **13.2** | **10.0** |
| scene pass | 7.1 | 9.8 | 6.9 |
| lines pass | 2.4 | 2.5 | 2.2 |
| glow | 0.3 | 0.4 | 0.5 |
| print | 0.4 | 0.4 | 0.4 |
| *saved without the function `noise`* | 3.0 | 2.3 | 3.3 |
| *saved without outlines, corners and strokes* | 2.0 | 2.2 | 1.9 |
| *saved without hills and clouds* | 0.9 | 0.3 | 1.9 |
| *saved without working out where strokes go* | 0.6 | 0.7 | 1.1 |
| *saved without shadows of the sun* | 0.3 | 0.3 | 0.6 |
| *saved without all of SURFACE's work* | 4.1 | 4.0 | 4.2 |

The rows overlap, since hills and strokes also use noise. Three things stand out:

- **Noise is the largest single cost.** `noise(p)` gives a smooth random number for a place. It works out four random numbers, one for each corner of a square, and blends them. The programs call it 10 to 40 times for one pixel.
- **The lines pass costs the same everywhere.** It asks 20 neighbors for each pixel, also in the empty sky.
- **Triangles cost less than half.** What remains without any surface work is 2.8 to 6.1 ms. More simplification of plants would not help much.

## 5. Change one: the pair moves with the head

### 5.1 The idea

Keep three things together with each finished eye picture: where that eye was, how it was turned, and how near things are. When the pair is shown, carry each part of the picture to where the eye of *now* sees it.

There are two usual ways to do that. One searches: each pixel of the display walks over the old picture until it finds the point that lands on it. That takes several look-ups for each of 4.6 million pixels, 60 times a second. The other one carries: the picture is glued to a grid of triangles, and only the corners are moved. The graphics chip fills the triangles, which it does very fast. We carry, with a grid of 160 x 100 cells for each eye.

### 5.2 The mathematics

Take a pixel of the old picture. Together with the lens it gives a direction `d = (x, y, -1)` in the space of the old eye. What one sees there lies at `d / near`. Let `turn` be the rotation from the old eye to the new one, and `move` the old eye's position seen from the new one. The point is now at

```
        turn * (d / near) + move
```

Multiplying a position by a number does not change in which direction it lies. So we may multiply by `near` and avoid the division, which also makes the sky (near = 0) an ordinary case:

```
        p = turn * d  +  near * move
```

This form has a second advantage. On a flat surface, `near` changes evenly over the picture: twice as many pixels, twice the change. (`1/distance` of a plane is a linear function of x and y in a picture.) The direction `d` is linear as well, and so is `p`. The graphics chip interpolates linearly inside a triangle. So for each triangle that shows a piece of a plane, *every* pixel inside comes to exactly the right place, and not only the corners. The ground needs no fine grid.

In the program this is the whole vertex shader:

```glsl
xy = position.xy;                                    // the place in the old picture, 0 to 1
float n = texelFetch(near, corner, 0).r;             // 1 / distance
vec3 p = turn * vec3((xy*2. - 1. + drawn.zw) / drawn.xy, -1.) + n * move;
gl_Position = vec4(p.xy * lens.xy + p.z * lens.zw,  -p.z - .16*n,  -p.z);
```

`drawn` and `lens` hold the four numbers that matter of the old lens and of the display's lens. The third number of `gl_Position` decides which triangle is in front where the grid folds over itself. It is chosen so that the sky lies exactly at the far end.

### 5.3 Edges

Something near in front of something far has no flat surface between them. There, a cell of the grid connects both, and it is stretched or squeezed. Which of the two should keep its form? The nearer one: its edge is what the eye follows.

So a small pass (`this.nearest`, 161 x 101 pixels) looks around each corner of the grid. If something much nearer is within one cell, the corner takes *that* distance. Everything close to the edge then moves with the near thing, and the stretching happens in the background next to it.

```
  corner without the rule:   |near|~~~stretched~~~|far|      the edge itself bends
  corner with the rule:      |near + 1 cell|~stretched~|far|  the edge keeps its form
```

"Much nearer" must not include a floor seen at a flat angle. The limit is `most - here > .02 + .12 * here`: floor and walls change less than that from one corner to the next.

What was hidden before cannot be shown now. In our tests that is 1 to 4% of the points after 7 cm. The stretched background covers them.

### 5.4 The pose for drawing

The correction works best when it is small. So the pair should be drawn for the *place* where the head will be in the middle of its time on the display, and not only for the direction. `Pilot.head(ahead)` gets the walking speed, which it knows exactly, and adds `speed * ahead` to the position. The tracked head movement is predicted in the same way, from the last 40 ms.

### 5.5 What this does not do

- It does not move animals. They still take a new step 20 times a second.
- It does not correct reflections and shiny surfaces, which look different from each place.
- Menus and letters are drawn anew at each refresh with the newest pose (`this.front`). They were right before.

### 5.6 The interface

```ts
class TwoEyes extends Stage {
  moves: boolean                       // false: only turn, as before (for comparisons and tests)
  hold(head, view, scale): void        // fixes pose and size of the next pair
  world(eye: 0 | 1): void              // draws one eye; now also keeps `near` and the eye's pose
  present(head, view, both, dim): void // shows the last pair as seen from `head`
}
carry(turn, move, then, now)           // the two numbers of 5.2 out of two poses
```

One finished pair:

```
pairs[0] = { ready,
             sides: [ { page,          # the printed picture
                        near,          # 161 x 101 numbers: 1 / distance
                        lens,          # projection it was drawn with
                        eye: { position, quaternion } },
                      { ... } ] }
```

### 5.7 What the first try shows

![A sidestep of 7 cm. Above: really drawn from the new place, and the older picture moved there. Below: the difference to the real picture, three times as bright, when the old picture is only turned (left) and when it is moved (right).](_assets/moved-and-real.jpg)

| The head moved by | nearer than 6 m, before | after |
|---|---:|---:|
| 7 cm forward, half of the points / 95% | 11.3 / 16.7 pixels | 0.0 / 0.4 pixels |
| 7 cm to the side | 30.9 / 34.8 | 0.0 / 0.9 |
| 15 cm forward (running) | 23.8 / 35.4 | 0.0 / 0.8 |

Showing a pair takes 1.0 ms at each refresh, instead of 0.5. Collecting the distances first took 0.7 to 1.0 ms for each eye, because 49 questions for each corner went to a picture with 16 bytes for each pixel. They now go to the small picture of 7.3, and the cost can no longer be measured.

## 6. Change two: marks belong to the world

The picture above shows something that nobody had noticed. The dots in the shade on the ground remain in the difference. They are drawn by `loose(gl_FragCoord.xy, ...)`, which means: at places of the *display*. The ground moves under them. Each new pair puts them somewhere else on the ground, and each eye sees them at another place.

A rule of this project says that nothing may stick to the display. A search for `gl_FragCoord` in `lib/stage.js` finds what breaks it:

| Where | What it does | Change for two eyes |
|---|---|---|
| INK, `loose(...)` | dots in the shade on the ground | strokes that follow the ground, as in the other looks |
| INK, `wob` and `thick` | outlines tremble and change their width | even lines |
| SURFACE, `ruled()` | strokes are not quite straight | bound to the stroke itself |
| INK and `sunlit()`, `hash(...)` | fine grain that hides the few samples of corners and shadows | stays: it is one pixel large, and without it one sees bands |

The library's book shows still pictures on paper, and there these marks are right. So the change is made only for `TwoEyes`: the library passes the text of each program through `tailor(text)`, which returns it unchanged, and `TwoEyes` overrides that method.

`test/eyes.mjs` turns the head by 2 degrees and measures how much a carried picture differs from a real one after both are blurred. Marks that stick to the display show up in this number (mean difference, of 255):

| Look | before | after |
|---|---:|---:|
| ink | 0.90 | 0.62 |
| night | 6.0 | 2.7 |
| manga | 15.9 | 8.8 |
| woodcut | 13.3 | 5.0 |

## 7. Change three: cheaper pixels

The rule for this chapter: the pictures of the library's book must not change. What gives exactly the same picture goes into the library. What gives another picture belongs to `TwoEyes`.

### 7.1 Do not ask where the answer is known (same picture)

- **Outlines in the sky.** A line is drawn on the nearer side of an edge. The sky is never on the nearer side. So INK can skip its 8 questions for each pixel of the sky.
- **Hills high in the sky.** Three rows of hills with giant plants on them reach up to some height. Above the highest possible top, the loop can be skipped.
- **The ground.** Layers of rock are needed only where it is steep, the colors of a trail only near a trail, and the second direction of strokes only for crossed strokes.

Each skip was tested by itself. Four others were taken out again: turf, near marks, turning strokes and clouds saved nothing. An early exit in the loop over lamps even cost 0.5 ms, probably because the compiler could no longer unroll the loop. A condition is not free, so measure it.

One trap: a derivative such as `fwidth()` is undefined inside a branch that the neighboring pixel may not take. Take it before the branch.

### 7.2 A table of noise (two eyes only)

`noise(p)` needs random numbers at whole places, always the same ones. They can be worked out once and kept in a hidden picture of 256 x 256 numbers. The graphics chip has a part that reads four neighbors and blends them in one go:

```glsl
// before: 4 hashes, each about 12 operations, and 3 blends
// after:
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3. - 2.*f);                                // the same soft blend as before
  return textureLod(table, (i + f + .5) / 256., 0.).r;
}
```

The table holds the values of the old function at the places 0 to 255, so the pattern has the same character. It repeats after 256 steps. For turf, where one step is about 1 m, that is far beyond what one can see at once.

### 7.3 Dark corners from a small picture (two eyes only)

INK asks 12 scattered places around each pixel for their distance, to darken corners where surfaces meet. The picture it asks has 16 bytes for each pixel. `TwoEyes.outline()` first makes a copy of half the size with 2 bytes for each pixel, and INK asks that one. The copy keeps every second pixel and does not average. So the place that is asked must be moved to the middle of the pixel that was kept, or every slope would find itself above its own surface and darken.

### 7.4 Strokes only where one sees them (not done)

`ruled()` finds the strokes on a surface, twice for each pixel. Strokes fade with the air (`1 - smoothstep(0, .7, a)`). Where they have faded, nothing needs to be worked out. For the looks of two eyes, strokes could also end at a distance. This was the first idea for this ticket. After 7.1 and 7.2 there was too little left to save, so it was dropped.

### 7.5 Spending the time

What is saved goes into sharpness. `Budget` (`reverie/luma/schedule.ts`) used to choose among the sizes .5, .6, .7 and so on. A step from .5 to .6 costs 44% more pixels. It now goes in steps of .05 up to .8. It also judges the size by the time of the graphics chip alone, `judge(world, show, period, chip)`, because a smaller picture does not help a busy processor.

### 7.6 What it gave

Old and new version in turns, three rounds, one eye at 1093 x 672, ms:

| | 520 m | 860 m | 1322 m | 2326 m |
|---|---:|---:|---:|---:|
| before | 8.0 | 11.0 | 8.2 | 8.3 |
| after | 5.6 | 8.7 | 5.5 | 5.8 |

These numbers cannot be compared with the table in 4.1, which was measured while the computer was busier.

### 7.7 What the whole page gains

The state of LUMA-007 against the present one, in turns, ten turns each, on a quiet computer:

| | 520 m | 860 m |
|---|---:|---:|
| late refreshes, before | 39.4 % | 43.5 % |
| late refreshes, after | 6.8 % | 13.8 % |
| work of the page per refresh | 10.7 → 9.5 ms | 7.6 → 7.4 ms |

While other programs were busy, the same comparison at 860 m gave only 74.8 → 64.4 %. The page then needed 19 ms of processor time per refresh. Judge the graphics chip on a quiet computer, and the processor on a busy one.

### 7.8 Less repeated work for the processor

Found and measured by a second agent, reports `reference/astra-00` to `astra-07`. No pixel changes.

- **Rows of plants** (`Scenery.sift` in `luma/vast.js`). Each mesh keeps the list `placed` that it sent last. If the same plants come in the same order, nothing is sent: 244 transfers per left eye become 8 at 860 m. The rule behind it: **a placed thing never changes its row.** The swarm and the hill do, so they are always sent. Whoever adds something that moves in place has to give it `rise[2] = 0` and no `fixed`, or it will stand still.
- **Moving parts** (`Stage.tick`, `Stage.rewrite` in `lib/stage.js`). `multiply` from `core.js` instead of two temporary matrices, `setXYZW` instead of a temporary array.
- **Distance to a plant.** `Math.hypot` is replaced by a general and slower function in `lib/exact.js`. In loops over thousands of things, write `Math.sqrt(dx * dx + dz * dz)`.

Per eye this saves 0.4 to 1.2 ms on the graphics chip. By itself it has no measurable effect on late refreshes (+2.4 ± 7.4 percentage points at 860 m).

## 8. Decisions and alternatives

| Question | Decision | Why not the other way |
|---|---|---|
| Carry a grid, or search in each pixel? | Grid. | Searching reads the distance several times for each of 4.6 million pixels, and needs the full picture of distances for each eye. |
| How fine is the grid? | 160 x 100 cells, 12 pixels of the display each. | Flat things are exact at any size. Only edges gain from more cells. |
| Draw new pictures at 60 Hz instead? | No. | Two eyes need 20 to 26 ms at half size. |
| Fewer triangles? | Not now. | They cause less than half of the time. |
| WebAssembly, or a native program? | No. | The time goes into programs of the graphics chip, which its driver compiles already. |
| Change the library for everybody? | Only where no picture changes. | 492 scenes of the book are checked against it. |

## 9. Order of work

1. **Measuring.** `test/spot.js`, `test/parts.mjs`, `test/shift.mjs`. Everything below is judged by them.
2. **Moving pairs.** `luma/eyes.js`: `carry`, `nearest`, the grid, `present`. A switch in the menu, so that the wearer can compare.
3. **The right place.** `reverie/luma/pilot.ts`: `head(ahead)` also foresees the position. Unit test.
4. **Marks of the world.** Chapter 6. Look at all eight looks before and after.
5. **Same picture, less work.** Chapter 7.1 in `lib/stage.js`. Check with `test/pixels.mjs` against the old library.
6. **Noise from a table, strokes by distance.** Chapters 7.2 and 7.3.
7. **Finer sizes** in `Budget`. Then compare the whole page, before and after, with `test/versus.mjs`.
8. **With the glasses on.** Real head tracking needs 1.5 to 2 processor cores that no test here includes. Only the wearer can say whether walking feels smooth.

## 10. How to measure

All commands run in `worlds/`. They need Chrome, and nothing else should draw at the same time.

| Command | Question it answers |
|---|---|
| `node test/shift.mjs [pictures] 520,860` | By how many pixels is a point astray when a pair is shown from another place? |
| `node test/parts.mjs noise,hills 520 860` | What does this piece of a shader cost? |
| `node test/costs.mjs 520 860` | What do plants, animals, ground, sky and water cost? |
| `node test/versus.mjs pageA pageB 860` | Which of two versions of the page misses fewer refreshes? |
| `node test/pixels.mjs --old DIR scenes/*.js` | Does the library still draw the same pictures? |
| `node test/eyes.mjs` | Does each eye get the right picture? |

Three rules, each learned from a wrong conclusion:

- **Let versions take turns.** This computer is shared with other work. Two runs one after the other differ by more than most changes. In one browser, turn by turn, the results repeat to 0.1 ms.
- **Keep the chip busy.** Time queries measure from the first to the last piece of work of a pass. If the chip waits for the processor in between, the waiting counts. `spot.js` therefore always queues the next picture before it asks for a time.
- **Measure places, not colors.** Fine strokes are drawn a little differently each time, so the difference of colors never reaches zero. How far a point is from where it should be is a number that one can trust.
