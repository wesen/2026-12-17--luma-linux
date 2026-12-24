---
Title: Worlds on the Luma Ultra - intern guide
Ticket: LUMA-006
Status: active
Topics:
    - rendering
    - stereoscopy
DocType: design-doc
Intent: long-term
Owners: []
RelatedFiles:
    - Path: repo://worlds/lib/stage.js
      Note: The renderer, with the new drawing order
    - Path: repo://worlds/luma/eyes.js
      Note: Two eyes and the late turn
    - Path: repo://worlds/luma/regions.js
      Note: The six lands
    - Path: repo://worlds/luma/wander.ts
      Note: The rules of wandering
    - Path: repo://worlds/luma/input.ts
      Note: Wishes in place of keys
    - Path: repo://worlds/luma/looks.js
      Note: Looks for two eyes
    - Path: repo://worlds/luma/world.ts
      Note: The page and its loop
ExternalSources: []
Summary: "How the Programs that write worlds library, the Luma Ultra and the six lands work together: drawing order, two eyes, late rotation, the loop, input as wishes, looks, tests and next phases."
LastUpdated: 2026-12-23T21:38:36.433137544-05:00
WhatFor: "Onboarding an engineer who will continue the VR world."
WhenToUse: "Before changing worlds/luma or worlds/lib/stage.js."
---

# Worlds on the Luma Ultra

An intern guide to the system, the design and the work

## 1. What we are building

You put on a pair of VITURE Luma Ultra glasses, and you stand under an arch at the edge of a pasture. Large animals graze there, a wheel with houses in it turns between two trees, and a path leads towards it. You walk with the keyboard and look around with your head. When your gaze rests on something, its name appears, and E opens a page about it. P raises a camera, N writes a note that stays where you wrote it, and J opens the journal with your photos and notes. Six lands lie in a ring, and at the edge of each stand two arches that lead to its neighbors.

There is nothing to solve and nothing to win. The first version was a small game about six lamps on a night island. The owner of the project wore it and said what they wanted: "i kind of just want to run around biomes and take photos and notes or so. not really solve puzzles." So the lamps went, and everything below the rules stayed. Git still has the island at commit `59d4e14`.

The world is drawn by a library called *Programs that write worlds*. It is the successor of our earlier prototype Reverie. In this library a scene is a short program: "a trunk, with limbs, with lanterns hanging from the limbs". The library was written for a book that is read on a laptop, with one camera and one picture at a time. This ticket makes it work for two eyes and a moving head, at the speed the glasses need.

This guide is for somebody who can program but does not know this project, stereo displays or graphics programming. It explains the parts in the order in which you need them. Unless a passage says "proposed" or "later", it describes code that exists on the branch `luma-006-worlds-vr`. The owner has worn the night island (section 14). The six lands have been tested only with a simulated head so far.

![The six lands: the pasture, the forest, the shallows, the basin, the night and the tundra.](_assets/six-lands.jpg)

![A name, a page about an animal, a photo, and a note being written.](_assets/reading-photo-note.jpg)

### Six ideas you need first

1. **A camera is a position, a direction and a projection.** The projection says which direction lands on which pixel.
2. **Stereo means drawing twice**, from two points 63 mm apart. The brain reads distance from the difference between the two pictures. That difference is called *disparity*.
3. **A pose is the measured position and direction of the head.** The glasses send about 120 of them per second.
4. **A refresh is one new picture on the display.** At 90 refreshes per second there are 11.1 ms between two of them, at 60 there are 16.7 ms. If the work takes longer, the old picture is shown again, and the world appears to jerk when the head moves.
5. **The glasses add light to the room and cannot take any away.** A black pixel is transparent. A white page is a lamp in front of your eyes.
6. **The processor and the graphics chip work at the same time, on different things.** The processor runs our JavaScript and hands over lists of work. The graphics chip (GPU) runs *shaders*, small programs that compute where each corner of a triangle goes and what color each pixel gets.

## 2. The parts and how they are connected

~~~text
 glasses ---- USB ----> viture_bridge.py ---- WebSocket 8765 ----+
 (cameras, motion       (one process,         120 poses/s        |
  sensor)                also serves the                         v
                         page on port 8000)          +-----------------------+
 keyboard ------------------------------------------>|  worlds/luma/world.ts |
                                                     |  the page in Chrome   |
                                                     +-----------+-----------+
                                                                 |
      +--------------+--------------+--------------+-------------+-----+
      v              v              v              v                   v
  pilot.ts       input.ts       wander.ts      regions.js           eyes.js
  head and body  keys become    the rules      each land as         two pictures of
  in the world   wishes         journal.ts     a program            one moment
                                                   |                   |
                                                   v                   v
                                               worlds/lib: the library, on Three.js
                                                                       |
 glasses <------- DisplayPort, 3840 x 1200, left | right --------------+
~~~

- **The bridge** (`viture-web3d/bridge/viture_bridge.py`) is the only process that may talk to the glasses. It sends each pose to the page as JSON. With `--sim` it invents a slowly moving head, so you can work without glasses. With `--keep FOLDER` it also keeps files that the page sends, such as photos.
- **The page** is one web page in Chrome, in full screen on the display of the glasses. To Linux the glasses are an ordinary monitor that is 3840 pixels wide. The left half goes to the left eye.
- **The library** lives in `worlds/lib`. We changed one of its files, `stage.js`. `worlds/SOURCE.md` says where it came from, and `git diff b84a28a -- worlds/lib` shows every change.
- **Three.js** (`worlds/vendor/three.module.min.js`) is a common library that wraps WebGL, the browser's interface to the graphics chip.

One pose looks like this. `p` is in meters, with x to the right, y up and z backward. `q` is a rotation in the order w, x, y, z. Three.js wants x, y, z, w, and `Pilot.observe` reorders it. `s` is 1 while the tracking is unsteady. If no pose arrives for half a second, the page shows the note "No head tracking" and goes on with the last one.

~~~json
{"type": "pose", "t": 8123.4417, "p": [0.012, -0.004, 0.031],
 "q": [0.9981, 0.0021, 0.0613, 0.0008], "s": 0}
~~~

### Try it now

~~~sh
cd worlds
pnpm install --frozen-lockfile
./luma.sh --sim          # a laptop window and a simulated head
./luma.sh                # the glasses
~~~

WASD walks, Shift runs, the left and right arrow keys turn you by 30 degrees, E tells about what you look at, P raises the camera, N writes a note, J opens the journal, M the menu, L changes the look, R makes the present direction "forward", and Shift+R also takes away a sideways tilt of the glasses. C opens the alignment of the two pictures, which is shared with our other programs for the glasses.

## 3. How the library describes a world

### Parts

A *part* is a description of a thing: a shape, how it is colored, and which other parts grow on it. Nothing is drawn when you write a part. This is a complete scene:

~~~js
import { part, points, place, compile, tube, tip, kit, Stage } from './lib/reverie.js'

const post = part('post')
  .shape(tube([[0, 0, 0], [0, 1.7, 0]], .05))   // a pole, 1.7 m tall
  .tint('moss')                                 // a color of the palette
  .emit(kit.lantern(), tip())                   // one lantern at its tip

const scene = part('scene').emit(post, points([[0, 0], [3, 1], [-2, 4]]))
const where = place('Lantern Marsh').ground(0).sun(-64, 20)

const stage = new Stage(where)
stage.show(compile(scene, { ground: where.state.ground }))
~~~

`.emit(what, where)` is the central operation. It says "put copies of this part at these places on me". `points`, `scatter`, `ring`, `over` and `tip` are such lists of places. `over('Limb', 20, { face: 'down' })` means twenty places on the undersides of the parts named Limb. That is how the lanterns get onto the tree.

Every method returns a new part and leaves the old one alone. So `kit.lantern().size(1.4)` does not change anybody else's lantern.

### Compiling: from a description to copies

`compile(part, { seed, ground })` walks through the description and makes a tree of *nodes*. A node is one copy: its place in the world as a 4 by 4 matrix (`node.matrix`), its colors (`node.paint`) and the part it came from. The pasture has about 24,600 nodes, and the picture with the most to draw needs 97 orders. The library draws all copies of one shape with a single order to the graphics chip. This is called *instancing*, and it is why thousands of leaves are cheap. The cost for the processor follows the number of orders, not the number of leaves.

The same seed always gives the same land.

### Settings that move

A setting can be a function. An ordinary function is asked once, while the world is built. A function wrapped in `live` is asked again at every step of time:

~~~js
part('light').shape(orb({ size: .17 }))
  .size(({ rng }) => rng(.8, 1.2))                    // once: a random size
  .glow(live(({ t, i }) => .6 + .1 * Math.sin(t + i)))  // always: it breathes
  .follow(live(({ i }) => told.pins[i] ?? [0, -60, 0]))  // copy number i stands where note number i was written
~~~

Here `told` is an object of ours that the page fills. This is the only connection from the rules to the picture: the land asks where the notes are, and the rules know nothing about the library.

Things can also *act*. `.act(graze({ range: 7 }))` gives a copy a `self` with a place and a speed, and a rule that pushes it at every step. The library's `Session` runs these rules. An animal with `shy('traveler')` keeps away from any part named `traveler`. The page puts an invisible part of that name where the wearer stands, and that is all it takes for the small ones to run from you.

### Place and print

A `place` holds what surrounds the scene: palette, ground, water, sun, mist. A `press` describes how the finished picture is printed. The library first draws the scene into hidden pictures, and then prints from them, with lines and paper and ink. So one scene can look like a painting or a comic without any change to the scene. Section 9 is about these looks.

## 4. How one picture is made

`Stage.draw` in `worlds/lib/stage.js` makes a picture in *passes*. Each pass reads what the earlier ones wrote.

~~~text
 sun      the scene from the sun, depths only -----------> shadow map, 2048 x 2048
 mirror   (only if the water asks for a reflection) -----> reflection
 scene    1. depths of everything                          colors
          2. colors, only where a surface is nearest ----> shapes: direction, id, distance
          3. the sky, only where nothing else is           hints: marks, tones
 glow     what is bright, blurred; beams of light -------> bloom, shafts
 lines    compares neighbors in "shapes" and draws ink --> colors with lines
 print    paper, plates, spot colors --------------------> the finished picture
~~~

The *scene* pass writes three pictures at once, and each has a reader. *Colors* is what you would expect, and goes to the glow and the print. *Shapes* holds, for every pixel, which way the surface faces, which copy it belongs to and how far away it is. The *lines* pass reads it: where the copy or the distance jumps between two neighboring pixels, there is an edge, and it gets ink. No line is stored anywhere. *Hints* says what kind of surface it is, so that the print can put rings on stone and strokes on bark.

### What was slow, and why

Before this ticket, the scene pass drew the sky first and then all shapes in no particular order. A graphics chip computes the color of a pixel at the moment when a triangle covers it. If a trunk is drawn over a leaf that was drawn over the sky, the chip has computed three colors and thrown two away. In this library that is expensive, because one color includes shadows, twelve lamps, mist and pen strokes.

We changed the order in two steps:

1. **Depths first.** `Stage.depths()` draws everything once with a tiny shader that writes only the distance. Then the color shader runs, and the chip skips each pixel whose surface is not the nearest.
2. **Sky last.** The sky lies at the far end of the depth range, so it is computed only where nothing stands in front of it.

Three kinds of things are left out of the first step: glass and light beams, because they hide nothing, and sheets with holes, because only the color shader knows where the holes are.

| Night forest from the book, one eye, GPU time of the scene pass | 1920 x 1200 | 1152 x 720 (60%) |
|---|---:|---:|
| Old order | 38.9 ms | 17.7 ms |
| Depths first, sky last | 16.7 ms | 8.2 ms |

No pixel changed. `test/pixels.mjs` compares both orders, and a comparison of all 492 scenes of the book with the original library found 474 identical. 17 could not be compared: 12 are intentional mistakes of the book, and 5 refuse to run beside a second copy of the library. One endless land, `flight`, came out different. It builds as much as fits into a few milliseconds, and on the busy computer the original library also differed from itself there.

### Would better compilation help?

This question comes up at once, so here is the answer with numbers.

- **The shaders are compiled already.** The graphics driver turns them into machine code for the chip. We also tried a separate, smaller shader for each kind of surface, which is what a smarter compiler would produce. In the old order it saved about 10%. In the new order it saved nothing (17.2 against 16.9 ms).
- **A native program would run the same shaders on the same chip.** Its advantage would be elsewhere: it could interrupt a long drawing job to show a fresh head position. A web page cannot do that, and section 6 shows how we live with it.
- **WebAssembly can speed up the processor's share.** That share is real: about 40% of processor time in the forest was Three.js and its calls, and the rest was the library's movement and drawing code. The library already contains a compiler for this, `vendor/ctk.min.js`, used through `lib/kernel.js` for skins, crowds and moving ground. On the small night island the processor needed only 0.2 ms per step. In the large lands moving the animals became a cost of its own, and section 10 shows what we did about it.
- **What helps the chip is fewer pixels and less work per pixel.** That means the drawing order (done), a smaller picture (automatic, section 6), cheaper pen strokes, and shadows drawn less often (every second moment).

## 5. Two eyes

`worlds/luma/eyes.js` defines `TwoEyes`, a subclass of the library's `Stage`. It draws one moment of the world for both eyes and then shows it.

### Two cameras that the library understands

In the glasses the two halves of the display are not symmetric. They are shifted so that a thing four meters away appears at the same place for both eyes. Our earlier port gave each eye a shifted camera. This library computes positions from the depth picture and assumes a symmetric camera in several places. So each eye gets an ordinary symmetric camera that sees slightly more than needed, and the shift is applied in the last step:

~~~text
  what the camera draws (12% wider than shown)
 +------------------------------------------+
 |    +--------------------------------+    |
 |    |  what the display shows:       |    |   the inner frame is moved by the shift
 |    |  shifted, and turned to the    |    |   of the eye, the wearer's alignment,
 |    |  newest direction of the head  |    |   and the turn since the drawing began
 |    +--------------------------------+    |
 +------------------------------------------+
~~~

The disparity is a formula you can check by hand. For a thing at distance `z`, half the eye distance `e = 0.0315 m` and a focal length `f` in pixels, each eye sees it moved by `f * e * (1/z - 1/4)`. For an eye of 1920 by 1200 pixels, `f` is 2,321 pixels. A lamp one meter away is therefore moved by 2,321 * 0.0315 * 0.75 = 55 pixels, to the right for the left eye and to the left for the right eye. At four meters the result is zero, and beyond that the direction is reversed. `test/eyes.mjs` draws a small ball at 1, 2, 4 and 60 m and finds it within 0.05 pixels of that value.

### Showing an old picture at a new angle

Drawing one moment takes longer than one refresh. Meanwhile the head turns. If we showed the picture as it was drawn, the world would stick to the head and then jump. So at every refresh, `present()` takes the last finished pair and turns it to the newest head direction. For a pure rotation this is exact: each display pixel corresponds to a direction, and that direction corresponds to one pixel of the drawn picture. Written as code:

~~~text
for each display pixel (x, y):
    d = direction of (x, y) as the display shows it now
    d = inverse(head when drawn) * (head now) * d
    color = drawn picture at the place where its camera sees d
~~~

The function `turned(out, display, drawn, then, now)` puts these three steps into one 3 by 3 matrix. The test draws for one direction and shows for another, about 3 degrees away. The result differs from a freshly drawn picture by 2.0 of 255 steps on average, and by 22.9 without the turn.

This corrects rotation only. If you step sideways, near things move correctly only when the next pair is ready.

### What both eyes share

| Shared | How | Why |
|---|---|---|
| The moment | `hold()` fixes head and time, then both eyes are drawn | If something moved between the eyes, it would appear at a wrong depth |
| What is visible | one check with the camera `both`, a little behind the head | Saves processor time. The test shows that nothing is missing |
| Shadows | `sun()` is a job of its own | The map of shadows is the same for both eyes |
| Brightness | measured in the left eye, used for both | Some prints adapt to the brightness of the picture. Two measurements could differ |

## 6. The loop: what happens at each refresh

A refresh never waits for the world. It does one job, shows the last finished pair, and ends.

~~~text
 refresh      1        2        3        4        5        6        7
 job        step 2   left 2   right 2   step 3   left 3   right 3   step 4
 shown      pair 1   pair 1   pair 2    pair 2   pair 2   pair 3    pair 3
 head       newest direction, at every single refresh
~~~

In pseudocode, simplified from `worlds/luma/world.ts`:

~~~text
refresh(now):
    pilot.observe(newest pose)
    act(input.acts())                  # menu, turn, use, recenter
    if menu is closed: pilot.walk(dt, input.walk(), ground)
    repeat budget.jobs times:          # one job, or two if there is time
        job = turns.next()
        step:   game.step() for each sixtieth of a second that has passed
                stage.tick()           # live settings, copies that move
                every second time: stage.sun()
        left:   stage.hold(head in two refreshes); stage.world(0)
        right:  stage.world(1)         # this finishes the pair
    arrange the menu, the note and the ring
    stage.present(newest head)
~~~

Two small classes make the decisions, and both can be tested without a browser.

- **`Turns`** (`luma/turns.ts`) says which job comes next.
- **`Budget`** (`reverie/luma/schedule.ts`, shared with Reverie) receives the measured times once per second. If an eye takes more than 80% of a refresh, it makes the picture smaller, down to 50%. If there is plenty of room, it makes it larger, or does two jobs per refresh.

The head has to be predicted. Look at pair 2 in the diagram: the left eye fixes the moment in refresh 2, and the pair is on the display from refresh 3 to refresh 5. In the middle of that time, two refreshes have passed. The time that the display itself needs does not count here, because the late turn uses the difference between two directions that were measured in the same way. `Pilot.head(ahead)` takes the turning speed of the last 40 ms and continues it for that long, by at most ten degrees. The prediction need not be perfect, because the late turn corrects what is left. But the picture is only 2.4 degrees wider than the display on each side, so a wrong middle shows its edge in a quick turn. Until 2026-12-24 the program predicted three refreshes, which was enough only up to 72 degrees per second. The constant is `AHEAD` in `luma/turns.ts`, and `test/input.test.ts` checks it.

If a job takes longer than a refresh in spite of all this, the display repeats its last picture, and a turning wearer sees the world jerk once. `Budget` reacts within a second or two by drawing smaller pictures. The world becomes softer, and the motion smooth again.

### Measured on the night island

The page test runs the page at 3840 by 1200 with a simulated head, on this laptop (Intel Iris Xe) and a display with 60 refreshes per second.

| Look | Refreshes shown | One eye | Size chosen | Step | Showing a pair | Moments of the world |
|---|---:|---:|---:|---:|---:|---:|
| ink | 60 of 60 | 6.9 to 7.7 ms | 50 to 60% | 3 ms | 0.5 ms | 20 to 21 per second |
| paint | 59 to 60 of 60 | 7.5 to 8.1 ms | 50% | 4 ms | 0.4 to 0.8 ms | 20 per second |
| night | 59 to 60 of 60 | 7.4 to 10.1 ms | 60% | 4 ms | 0.5 ms | 20 to 21 per second |

The first number in a range is standing, the second is walking. A single refresh was missed now and then: the longest gap in each run was two refreshes long.

`./luma.sh` runs the glasses in their mode with 60 refreshes per second, which we confirmed while they were worn. They can also do 90. Then a refresh has only 11.1 ms, and by these numbers ink and paint would just fit at 50% size. That has not been tried.

In the six lands the page test shows 56 to 61 refreshes per second, with an eye at 7.0 to 9.5 ms and 50 to 60% size. The 99th percentile of the time between two refreshes is 16.8 to 33.4 ms, so in some lands a refresh is missed now and then. Another program kept the computer busy during that run (load 3.4).

## 7. Input: from devices to wishes

The game never sees a key. It knows only *wishes*, and any device can express them. This is the decision that keeps the door open for a gamepad and for hands.

~~~text
 Keyboard  --+
 Gamepad   --+-->  Input  -->  walk(): { ahead, aside, rise, fast }   asked at every refresh
 (later)     |            -->  acts(): ['use', 'left', 'menu', ...]   what was asked since then
 Hands     --+
 (later)

 head pose  ----------------->  gaze: { eye, way, turn }              what the wearer points at
~~~

~~~ts
type Act = 'use' | 'left' | 'right' | 'up' | 'down' | 'menu' | 'back'
         | 'recenter' | 'level' | 'look' | 'camera' | 'note' | 'journal'
interface Device {
  walk(): Walk       // where to walk at this moment
  acts(): Act[]      // what was asked for since the last time, in order
}
~~~

| Wish | Keyboard now | Gamepad, proposed | Hands, proposed |
|---|---|---|---|
| walk | WASD, Shift | left stick | stays on keys or stick |
| left, right | arrow keys | right stick, once per push | stays on keys or stick |
| up, down (menu) | arrow keys | D-pad | point with the head |
| point | head | head | head first, hand later |
| use | E, Enter | A | pinch |
| menu, back | M, Esc | Menu, B | look at a button, pinch |
| recenter | R | Y | look at a button, pinch |

What a wish does depends on the *mode*: walking, menu, camera, writing or journal. While you walk, `left` turns your body. In the menu it changes a value, and in the journal it turns a page. The function `act` in `world.ts` decides.

Writing is special, because then the keys are letters. The keyboard first offers every key to the note, before anybody else sees it. That order matters: the alignment of the two pictures listens for the letter C by itself, and in the first test it opened in the middle of the word "calf".

### Rules for pointing

- **A small thing is a large target.** Anything within 5 degrees of the middle of the view can be meant, and large things as far as they reach.
- **A small thing wins against a large one behind it.** `lookedAt()` compares how far the gaze is from the middle of each thing, measured by its size, and adds a little for large things. So you can point at a shell in front of a tree.
- **You know large things from afar.** A thing with the radius `r` has a name up to `5 + 11 r` meters away.
- **The name comes after a third of a second**, or names would flicker while you look around.

## 8. Wandering

`luma/wander.ts` contains the rules and nothing else: no graphics, no keys, no clock. So they are tested in milliseconds with plain Node.

~~~ts
lookedAt(gaze, things): Thing | null          // what the gaze rests on
inFrame(gaze, wide, things): string[]         // who is in a photo, the most important first
through(doors, from, to): number              // the arch that this step leads through, or -1
beyond(order, here, door): { region, door }   // where that arch leads, and through which one you come out
footing(high, solid, reach, water): Ground    // where one can stand
~~~

**Things** come from the scene itself. `things(graph, boundsOf)` in `luma/guide.js` goes through all copies and keeps those whose name has a page: 31 specimens with the library's own field notes, the six landmarks, and seven more that we described. A new animal in a land needs no other entry anywhere. Its name is enough.

**A photo** is not a copy of the display. `TwoEyes.photo()` draws the world once more, with one camera, the lens you chose, 1280 by 800 pixels, and the library's own print, with paper and canvas. What disturbs in a world you look around in is right for a still picture. This takes about 150 ms, and the display stands still for that long.

**The journal** (`luma/journal.ts`) sends each photo to the bridge as a file and rewrites `journal.json`. The bridge puts them into `worlds/journal/`, where any program can open them. It accepts them only from its own page, only with plain names, and it writes beside the old file first and then moves the new one over it. If the page was started without such a bridge, the journal says that it is not saved. If `journal.json` cannot be read, nothing is written over it.

## 9. The looks

Every look is a program called a *press*. It has a paper, a pen for the lines, and plates, which are layers of ink. The functions in it do not compute with numbers. They receive *pictures*, such as `edge` (where lines are) or `sky` (1 where nothing stands), and combine them. The library records these operations and writes a shader from them.

~~~js
press('Night manga')
  .paper('#000000', { tooth: 0, corners: 0 })          // black: the room shows through
  .plate('#e9f0f4', ({ measured, tone, sky, edge }) =>
    tone(measured.ramp(-.6, 3).times(.6)).times(sky.flip()).over(edge.times(.9)))
  .spot('flower')                                      // whatever has this color is printed in it
~~~

We drew all 21 prints of the library on a night scene and eight of them on a day scene.

![The prints of the library on the night forest. These are made for one sheet of paper.](_assets/looks-library-night.jpg)

Two things decide whether a look is good in the glasses.

**Do both eyes see the same marks?** Dots, paper grain and dark corners sit at a fixed place *on the paper*. Two eyes look at two papers, so a dot that lies on a stone for the left eye lies beside it for the right eye. Strokes and rings are computed from the surface and stay on the stone. `test/looks.mjs` measures this: it follows every visible point from the left picture into the right one and compares the brightness.

**How much light is there?** White paper covers the whole view with light. Black paper shows your room behind the drawing.

`luma/looks.js` therefore contains eight versions for two eyes. They use only marks that belong to surfaces.

| Look | Eyes disagree | In the library's version | Light | See-through | Impression on a screen |
|---|---:|---:|---:|---:|---|
| ink | 0.6% | 1.4% | 45% | 0% | color with fine lines, the default |
| paint | 1.3% | 1.3% | 44% | 0% | brush strokes, the softest; costs two to three times as much as ink |
| manga | 6.2% | 11.4% | 76% | 16% | white paper, very bright |
| night | 2.2% | new | 11% | 85% | white lines, orange lanterns, the room behind |
| neon | 1.7% | 1.7% | 14% | 64% | colored lines that shine |
| gold | 2.0% | 2.9% | 7% | 87% | gold leaf on black |
| woodcut | 4.7% | 5.4% | 61% | 0% | strong, restless |
| papercut | 0.7% | 1.4% | 63% | 0% | calm sheets of color |

The numbers belong to the night forest. My recommendation is **ink** or **paint** if you want to be somewhere else, and **night** if you want the island to stand in your own room. L goes through all of them while you play. These are judgments from a screen, and the glasses decide.

![The looks for two eyes, on the forest and on the garden.](_assets/looks-for-two-eyes.jpg)

![The island: dark, in paint, awake, and in night.](_assets/island-dark-paint-lit-night.jpg)

## 10. The lands

`luma/regions.js` describes the six lands. The function `region()` does what they share, and each land adds its own `life`:

~~~text
region(told, { palette, land, water, wonder, at, gates, light, life }):
    land   = heights, sinking to 0 at the edge, with a flat place for the landmark
    paths  = from each arch towards the landmark
    free   = not on a path, not in an arch, not in the landmark, not in deep water
    part   = landmark + two arches + places for notes + the invisible traveler
             + life({ free, shore, high, ... })        # the plants and animals of this land
~~~

- **A land is finite and complete before you see it.** The library can also grow an endless land around a walker. We measured it: 348 of 813 steps took longer than 16 ms, and the worst took 101 ms. A finite land has no such steps. Each is 90 m across, about a minute's walk.
- **You go from land to land through a dark moment.** When a step leads through an arch, the view goes dark, the next land is built, and you come out of its arch. That takes about a second on an idle computer. The land you came from is kept, so going back takes no time.
- **The water has no reflection.** A reflection is the whole land drawn once more, for each eye.
- **Trunks are solid.** `solids()` marks every square of 30 cm in which a corner of a trunk, a rib or a wreck lies between knee and head. It needs no list of obstacles, and it knows the legs of an arch.

### Two savings that made the lands possible

The first pasture sent 889,000 triangles to each eye, and one step of its animals took longer than a refresh. Two rules in `eyes.js` changed that.

**What looks very small is not drawn.** The visibility check `sift()` already looks at every copy. Now it also compares the copy's size with its distance, and leaves it out if the radius of the sphere around it appears smaller than 0.011 radians. That is 1.3 degrees or about 50 display pixels from side to side, so the loss is visible if you look for it, and plants appear while you walk towards them. Every copy has a limit of its own between 60% and 140% of that. So a meadow grows thinner with the distance and has no visible edge.

**Animals that are far away or behind you move less often.** Moving an animal means placing each of its hundreds of parts anew. `rests(node)` lets it wait: near and in view it moves at every step, farther away at every second or fourth, and behind the wearer at every sixth. They take turns, so the work is spread evenly.

| Measured one after the other, load about 6 | Pasture, before | after | Forest, before | after |
|---|---:|---:|---:|---:|
| Triangles, seen from the arch | 889,000 | 292,000 | 998,000 | 587,000 |
| One eye on the graphics chip, at 55% size | 12.0 ms | 5.4 ms | 17.1 ms | 6.3 ms |
| One step of the world, processor | 22.5 ms | 4.4 ms | 5.8 ms | 3.0 ms |
| Handing over one eye, processor | 15.1 ms | 6.9 ms | 13.4 ms | 9.5 ms |

## 11. Menus and notes

The view of the glasses is only about 45 by 29 degrees, and text at the edge of it is tiring. So there is no fixed frame of numbers and buttons. Whatever has to be read stands *in the world*, at its true distance.

- **The menu and the journal** are boards, 2.4 and 2.6 m away. They appear where you look, and then stay there. A row of the menu is 10.8 cm tall, which is 2.6 degrees.
- **The page about a thing** stands 1.9 m away until you press E again or walk 3 m.
- **A name** stands in front of its thing and keeps its size for the eye.
- **The frame of the camera** follows the head a little later, as if it were held in the hands.
- **A message** is a small sheet below the middle of the view. It stays in place while you look around a little, and follows when you turn away.

They are drawn by `present()` at every refresh, after the world, with the newest head pose. So they are always sharp and steady, even when the world is drawn at half size.

Keys and head share one choice in the menu (`luma/menu.ts`). The first test showed the trap in this: a head is never quite still, so the row chosen with the keys was lost again at once. Now, after the keys have chosen, the head has to move by two rows before it counts again.

## 12. Decisions

**D1. A web page, not a native program.**
Considered: Unity or Godot, or our own Vulkan program. The library, the tracking bridge, the alignment and the walking code already exist for the browser. A native program would need the whole library again. The price is that a long drawing job cannot be interrupted, so every job must fit into one refresh. *Status: accepted. To be questioned if 90 refreshes cannot be held.*

**D2. The library is copied into this repository, and changed as little as possible.**
Considered: a package that we depend on. We need changes in the middle of its renderer. The first commit is an exact copy. Our changes are the drawing order and four small openings (`paper`, `both`, `metered`, `darkens()`). *Status: accepted. The drawing order would also help the book and should be offered to it.*

**D3. Finite lands joined by arches, not one endless land.** See section 10. *Status: accepted.*

**D4. Symmetric cameras, and the shift at the end.** See section 5. It costs about 2% more pixels. *Status: accepted, tested.*

**D5. The game knows wishes and never devices.** See section 7. *Status: accepted. Gamepad and hands are the test of it.*

**D6. Three jobs per pair, one per refresh.** Considered: both eyes in one refresh. At 90 refreshes per second there is not enough time on this chip. `Budget` does two jobs per refresh where there is. *Status: accepted.*

## 13. How to work on it

| Command, in `worlds/` | What it proves |
|---|---|
| `pnpm test` | types, and the rules, the menu, the input, the journal and the order of jobs, without a browser |
| `node test/pixels.mjs` | the drawing order changes no pixel (4 scenes, 4 prints) |
| `node test/pixels.mjs --old DIR a.js ...` | the same against the original library, for any scene of the book |
| `node test/eyes.mjs [folder]` | disparity, late rotation, tilted head, nothing missing, the wearer's shift, and for each look what slides over the world when the head turns |
| `node build.mjs && node test/page.mjs [folder] [look]` | the real page with a simulated head: reading, a photo, a note, all six arches, and the journal after a new start |
| `node test/regions.mjs folder [land...]` | pictures of each land from four places, triangles, orders, times (`TIME=1`), and all that without the two savings (`PLAIN=1`) |
| `node test/poses.mjs [seconds] [file]` | what the tracker really says about pitch and roll in each direction, while the glasses are worn |
| `node test/profile.mjs [scene] [lens] [w] [h] [print]` | time of every pass on the graphics chip |
| `node test/looks.mjs [--glasses] scene lens folder [print...]` | pictures and numbers for looks |

All of them except the first need Chrome and the real graphics chip.

Five traps cost us time, and will cost you time too:

- **The chip slows down when it rests.** If you time one picture and then wait, the chip lowers its clock, and the next one seems to take twice as long. `profile.mjs` keeps it busy.
- **Other programs count.** With a load above 3, all times are too high. The scripts print a warning. Repeat the measurement later.
- **Endless lands never look the same twice on a busy computer.** They build as much as fits into a few milliseconds. If `pixels.mjs` reports a difference in such a scene, run it with `SELF=1`, which compares the original library with itself.
- **Do not minify.** The library reads the *text* of functions to turn them into shaders. A bundler that shortens names breaks it. See `build.mjs`.
- **A subclass can overwrite the library's fields without a warning.** `Stage` uses short names such as `glass`, `show` and `held`. Search `stage.js` before you name something.

### Your first change

Add a look. Open `luma/looks.js`, copy `gold`, give it a new name and other colors, and run `node test/looks.mjs --glasses garden-3 29 /tmp/looks yourname`. Look at the picture and at the disagreement of the eyes. Then run `./luma.sh --sim` and press L until you see it.

## 14. What comes next

**Phase 1: wear it.** This has begun. The owner wore the night island on 23 December 2026. Tracking and stereo worked at once. What they reported changed three things:

- *"when i turn my head the horizon tilts, even though my head is level."* Shift+R used to rotate the world until the present view was level. Pressed while looking 25 degrees down, that tilted the horizon by 25 degrees after a quarter turn. The tracker knows from gravity where up is, so the world must never be leaned. Shift+R now takes away only the sideways tilt of the glasses on the head, by a rotation around the direction of the gaze (`trim` in `pilot.ts`, multiplied on the right).
- *"can we remove that fake canvas texture"*. The paint shader had a canvas of its own inside the brush, which our clean versions did not switch off. The rule is now written at the top of `looks.js`: nothing may depend on the place on the paper. `test/eyes.mjs` measures it for every look.
- *"i kind of just want to run around biomes"*. That is this version.

Still open: is walking comfortable, are the boards readable, which look is best, and are the six lands as smooth in the glasses as in the test.

If the glasses stay dark, the laptop often gets no usable picture connection: `/sys/class/drm/card*-DP-*/modes` is empty or offers only 640x480. Unplug them and plug them in again. `./luma.sh` waits for that.

**Phase 2: a gamepad.** Write `class Gamepad implements Device` in `luma/input.ts`. The browser offers `navigator.getGamepads()`, which must be asked at every refresh:

~~~text
walk():  pad = first connected gamepad
         stick below 0.15 -> 0
         return { ahead: -axis 1, aside: axis 0, rise: 0, fast: left trigger pressed }
acts():  for each button that is down now and was up before: its Act
         right stick beyond 0.6, and it was below 0.3 since the last turn: 'left' or 'right'
~~~

Add it to the list in `new Input([...])`. Nothing else has to change. Test it with a made-up gamepad object, as `input.test.ts` does for keys.

**Phase 3: hands.** Our Sensor Lab program finds hands in the camera pictures of the glasses, 25 pictures per second, 30 to 60 ms per picture. That is good enough for a pinch and too slow for throwing. Start with one wish: a pinch becomes `use`, and the head still points. The open work is to run the detection beside the tracking on this laptop, and to line up the hand's position with the display before the hand itself may point.

**Phase 4: more world.** Sounds for each land. The four landmarks of the library that no land uses yet. Weather, and hours of the day. A page for the laptop that shows the journal.

### Open questions

- In manga, night and woodcut, strokes and black areas change when the head moves, because the distance between strokes is measured on the display. Can they be tied to the surface alone?
- Building a land blocks the page for about a second. Could it happen beforehand, while one walks towards an arch?
- Both shaders of the scene pass must compute exactly the same depth. They do on this chip. Another chip might need `invariant gl_Position`.
- Is moving by stick or keys comfortable while the head is tracked? If not, try a darker edge of the view while walking.

## 15. Reference

### Files

| File | Responsibility |
|---|---|
| `worlds/luma/world.ts` | the page: builds the lands, runs the loop, modes, boards, photos |
| `worlds/luma/eyes.js` | `TwoEyes`: `hold`, `sun`, `world`, `present`, `photo`, `rests` |
| `worlds/luma/regions.js` | the six lands, and `solids` |
| `worlds/luma/guide.js` | the pages about things, and `things` |
| `worlds/luma/wander.ts` | the rules |
| `worlds/luma/journal.ts` | photos and notes |
| `worlds/luma/input.ts` | wishes, and the keyboard |
| `worlds/luma/menu.ts`, `board.ts` | what the menu offers, and sheets that stand in the world |
| `worlds/luma/turns.ts` | the order of jobs |
| `worlds/luma/looks.js` | eight looks for two eyes |
| `worlds/lib/stage.js` | the renderer: `draw`, `depths`, `colored`, `mirrored`, `castShadow`, `sift`, `tick` |
| `worlds/lib/press.js`, `prints.js` | how prints are written, and the 21 of the library |
| `worlds/lib/core.js`, `kit.js`, `flora.js` | parts and compile, ready-made things, plants |
| `worlds/lib/README.md` | what every file of the library does |
| `reverie/luma/pilot.ts` | head and body: `observe`, `head`, `recenter`, `place`, `walk` |
| `reverie/luma/schedule.ts`, `stopwatch.ts` | `Budget`, and timing on both processors |
| `viture-web3d/web/xr.js` | `BridgeGlasses` (poses), `stereoControls` (alignment, saved as `luma.optics`) |
| `worlds/luma.sh` | starts the bridge and opens the page on the glasses |

### TwoEyes

~~~ts
class TwoEyes extends Stage {
  hold(head: { position, quaternion }, view: View, scale: number): void
      // fixes the moment for both eyes. scale 1: one drawn pixel per display pixel
  sun(): void                       // a new map of shadows
  world(eye: 0 | 1): void           // draws one eye. 0 comes first, 1 finishes the pair
  present(head, view, both = true): void   // shows the last pair, turned to this head
  readonly ready: boolean           // is there a finished pair?
  photo(head, wide, w, h, style): HTMLCanvasElement   // one still picture, `wide` radians across
  tiny: number                      // copies whose radius looks smaller than this, in radians, are left out
  front: THREE.Scene                // things drawn over the world at every refresh
}
type View = { width, height,        // of one eye, in pixels
              ipd,                  // distance of the eyes in meters
              x, y }                // the wearer's alignment, in pixels
~~~

### Pilot

~~~ts
class Pilot {
  body: { x, z, turn, lift }                      // where the wearer stands in the world
  observe(pose): void                             // a message of the bridge
  head(ahead = 0): { position, quaternion }       // seconds into the future
  recenter(level = false): void
  place(x, z, turn, ground): void
  walk(dt, { ahead, aside, rise, fast }, ground, pace = 1): void
}
type Ground = { floorY(x, z): number, constrain(x, z, eye): [x, z] }
~~~

### Related documents

- `ttmp/2026/12/20/LUMA-005.../design-doc/01-reverie-on-the-luma-ultra-intern-guide.md` explains the glasses, the bridge and the first port in more detail.
- `reference/01-diary.md` in this ticket tells how each part came about, with failures and exact numbers.
