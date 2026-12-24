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
    - Path: repo://worlds/luma/game.ts
      Note: The rules
    - Path: repo://worlds/luma/input.ts
      Note: Wishes in place of keys
    - Path: repo://worlds/luma/island.js
      Note: The scene
    - Path: repo://worlds/luma/looks.js
      Note: Looks for two eyes
    - Path: repo://worlds/luma/world.ts
      Note: The page and its loop
ExternalSources: []
Summary: "How the Programs that write worlds library, the Luma Ultra and the night island work together: drawing order, two eyes, late rotation, the loop, input as wishes, looks, tests and next phases."
LastUpdated: 2026-12-23T21:38:36.433137544-05:00
WhatFor: "Onboarding an engineer who will continue the VR world."
WhenToUse: "Before changing worlds/luma or worlds/lib/stage.js."
---

# Worlds on the Luma Ultra

An intern guide to the system, the design and the work

## 1. What we are building

You put on a pair of VITURE Luma Ultra glasses, and you stand on a small island at night. An old tree rises in front of you, with dark lanterns hanging from its branches. Six small lights have strayed over the island, and six lamps beside the shore are dark. You walk with the keyboard and look around with your head. When you look at a light and press E, it comes along with you and lights the ground at your feet. When you look at a dark lamp and press E, the light flies to it and the lamp burns. When all six burn, the lanterns in the tree wake up.

That is the whole game for now. It is a first small loop that proves the parts work together. The lantern idea is a proposal, not a requirement: the owner of the project asked for "a new VR game" on this library and has not chosen a theme. Everything below the rules of the game is independent of it.

The world is drawn by a library called *Programs that write worlds*. It is the successor of our earlier prototype Reverie. In this library a scene is a short program: "a trunk, with limbs, with lanterns hanging from the limbs". The library was written for a book that is read on a laptop, with one camera and one picture at a time. This ticket makes it work for two eyes and a moving head, at the speed the glasses need.

This guide is for somebody who can program but does not know this project, stereo displays or graphics programming. It explains the parts in the order in which you need them. Unless a passage says "proposed" or "later", it describes code that exists on the branch `luma-006-worlds-vr`. Nobody has worn the glasses with this version yet. All tests so far used a simulated head.

![The page as it is sent to the glasses, left eye and right eye. From top: the start, a light with the ring around it, a lamp with a note, the tree awake, and the menu in the look called paint.](_assets/the-page-start-light-lamp-awake-menu.jpg)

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
  pilot.ts       input.ts       game.ts        island.js            eyes.js
  head and body  keys become    the rules      the scene as         two pictures of
  in the world   wishes                        a program            one moment
                                                   |                   |
                                                   v                   v
                                               worlds/lib: the library, on Three.js
                                                                       |
 glasses <------- DisplayPort, 3840 x 1200, left | right --------------+
~~~

- **The bridge** (`viture-web3d/bridge/viture_bridge.py`) is the only process that may talk to the glasses. It sends each pose to the page as JSON. With `--sim` it invents a slowly moving head, so you can work without glasses.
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

WASD walks, Shift runs, the left and right arrow keys turn you by 30 degrees, E uses what you look at, M opens the menu, L changes the look, R makes the present direction "forward", and Shift+R also makes it "level". C opens the alignment of the two pictures, which is shared with our other programs for the glasses.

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

`compile(part, { seed, ground })` walks through the description and makes a tree of *nodes*. A node is one copy: its place in the world as a 4 by 4 matrix (`node.matrix`), its colors (`node.paint`) and the part it came from. Our island has about 6,000 nodes, but only 225 different shapes. The library draws all copies of one shape with a single order to the graphics chip. This is called *instancing*, and it is why thousands of leaves are cheap. The cost for the processor follows the number of orders, not the number of leaves.

The same seed always gives the same island.

### Settings that move

A setting can be a function. An ordinary function is asked once, while the world is built. A function wrapped in `live` is asked again at every step of time:

~~~js
part('light').shape(orb({ size: .17 }))
  .size(({ rng }) => rng(.8, 1.2))                    // once: a random size
  .glow(live(({ i }) => told().glowOf(i)))            // always: copy number i asks the game
  .follow(live(({ i }) => told().lights[i].at))       // (simplified: island.js subtracts the ground height)
~~~

Here `told` is a function of ours that returns the present game. This is the only connection from the game to the picture: the island asks, and the game knows nothing about the library. Beginning the evening again just means putting a new `Game` behind `told`.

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
- **WebAssembly can speed up the processor's share.** That share is real: about 40% of processor time in the forest was Three.js and its calls, and the rest was the library's movement and drawing code. The library already contains a compiler for this, `vendor/ctk.min.js`, used through `lib/kernel.js` for skins, crowds and moving ground. For our island the processor needs only 0.2 ms per step and about 4 ms per eye, so this is not the next problem to solve.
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
        left:   stage.hold(predicted head); stage.world(0)
        right:  stage.world(1)         # this finishes the pair
    arrange the menu, the note and the ring
    stage.present(newest head)
~~~

Two small classes make the decisions, and both can be tested without a browser.

- **`Turns`** (`luma/turns.ts`) says which job comes next.
- **`Budget`** (`reverie/luma/schedule.ts`, shared with Reverie) receives the measured times once per second. If an eye takes more than 80% of a refresh, it makes the picture smaller, down to 50%. If there is plenty of room, it makes it larger, or does two jobs per refresh.

The head has to be predicted. Look at pair 2 in the diagram: the left eye fixes the moment in refresh 2, and the pair is on the display from refresh 3 to refresh 5. In the middle of that time, plus the time that the display itself needs, about three refreshes have passed. `Pilot.head(ahead)` takes the turning speed of the last 40 ms and continues it for that long, by at most ten degrees. The prediction need not be perfect, because the late turn corrects what is left.

If a job takes longer than a refresh in spite of all this, the display repeats its last picture, and a turning wearer sees the world jerk once. `Budget` reacts within a second or two by drawing smaller pictures. The world becomes softer, and the motion smooth again.

### Measured

The page test runs the page at 3840 by 1200 with a simulated head, on this laptop (Intel Iris Xe) and a display with 60 refreshes per second.

| Look | Refreshes shown | One eye | Size chosen | Step | Showing a pair | Moments of the world |
|---|---:|---:|---:|---:|---:|---:|
| ink | 60 of 60 | 6.9 to 7.7 ms | 50 to 60% | 3 ms | 0.5 ms | 20 to 21 per second |
| paint | 59 to 60 of 60 | 7.5 to 8.1 ms | 50% | 4 ms | 0.4 to 0.8 ms | 20 per second |
| night | 59 to 60 of 60 | 7.4 to 10.1 ms | 60% | 4 ms | 0.5 ms | 20 to 21 per second |

The first number in a range is standing, the second is walking. A single refresh was missed now and then: the longest gap in each run was two refreshes long.

The glasses can do 90 refreshes per second. Then a refresh has only 11.1 ms, and the budget allows 8.9 ms of it for one eye and the showing. By these numbers ink and paint just fit at 50% size. That is an estimate. It has to be measured with the glasses.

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
type Act = 'use' | 'left' | 'right' | 'up' | 'down' | 'menu' | 'back' | 'recenter' | 'level' | 'look'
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

`left` turns the body in the world and changes a value in the menu. The page decides which one, in the function `act`: the menu is asked first, and what it does not use goes to the world.

### Rules for pointing

- **A target is large.** Anything within 6 degrees of the middle of the view, or within 30 cm, can be meant. The nearest to the middle wins.
- **A target answers.** What you look at glows more and gets a ring around it, at its true distance.
- **A wish waits.** After E, the game waits a quarter of a second for a target, because a gaze slips off small things for a moment. The page test with its nodding head showed that this is needed.
- **Nothing is taken through the trunk.** `sees(eye, at)` in `island.js` checks for the tree.

## 8. The game

`luma/game.ts` contains the rules and nothing else: no graphics, no keys, no clock. `step(gaze, use)` moves everything by exactly 1/60 s. The same steps with the same gazes always give the same evening, so the rules are tested in milliseconds with plain Node.

~~~text
 a light:   free --(look, use)--> carried --(look at a dark lamp, use)--> flying --> given
                                                                                      |
 a lamp:    dark -------------------------------- promised --------------------> burning
                                                                                      |
 the tree:  asleep -------------------- when all six lamps burn, over 8 seconds --> awake
~~~

`step` returns *news*, a list such as `['taken']` or `['lit']`. The page turns news into notes, and could turn it into sounds. A lamp is `promised` as soon as a light flies to it. Without that state, two lights could be sent to one lamp.

~~~ts
class Game {
  constructor(lights: Vec[], lamps: Vec[], floor: (x, z) => number, sees?: (eye, at) => boolean)
  lights: Light[]      // { home, at, state, lamp, seen }
  lamps: Lamp[]        // { at, promised, lit, seen }
  awake: number        // 0 to 1
  target: Target | null
  step(gaze: Gaze, use: boolean): News[]
  glowOf(i): number
}
~~~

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

## 10. The island

`luma/island.js` describes the scene in about 60 lines. It follows a few rules that come from measurements.

- **Everything is built before the first picture.** The library can also grow an endless land around a walker. We measured it: 348 of 813 steps took longer than 16 ms, and the worst took 101 ms. A finite island has no such steps, and it opens in under two seconds.
- **The water has no reflection.** A reflection is the whole island drawn once more, for each eye. A `.water()` function that does not ask for `mirror` switches that pass off.
- **Few shapes, many copies.** The island needs about 200 orders per picture, and the forest from the book needs 329.
- **Twelve lights, no more.** The shader knows twelve lamps. Six strayed lights and six lamps are exactly twelve, and `.lamps('light', 'bell')` makes sure that nothing else takes a place. The lanterns in the tree glow, but do not light the ground.
- **Large plants keep away from the lamps**, or a fern hides what you are looking for.

The file also exports what the rest needs to know: `ground` (its height, and `constrain`, which keeps you on dry land and out of the trunk), `bells(graph)` (where the lamps ended up) and `START`.

## 11. Menus and notes

The view of the glasses is only about 45 by 29 degrees, and text at the edge of it is tiring. So there is no fixed frame of numbers and buttons. Whatever has to be read stands *in the world*, at its true distance.

- **The menu** is a board, 1.3 m wide and 2 m away. It appears where you look, and then stays there. Each row is 10.8 cm tall, which is 3 degrees.
- **A note** is a small sheet below the middle of the view. It stays in place while you look around a little, and follows when you turn away.
- **The ring** shows what E would use.

They are drawn by `present()` at every refresh, after the world, with the newest head pose. So they are always sharp and steady, even when the world is drawn at half size.

Keys and head share one choice in the menu (`luma/menu.ts`). The first test showed the trap in this: a head is never quite still, so the row chosen with the keys was lost again at once. Now, after the keys have chosen, the head has to move by two rows before it counts again.

## 12. Decisions

**D1. A web page, not a native program.**
Considered: Unity or Godot, or our own Vulkan program. The library, the tracking bridge, the alignment and the walking code already exist for the browser. A native program would need the whole library again. The price is that a long drawing job cannot be interrupted, so every job must fit into one refresh. *Status: accepted. To be questioned if 90 refreshes cannot be held.*

**D2. The library is copied into this repository, and changed as little as possible.**
Considered: a package that we depend on. We need changes in the middle of its renderer. The first commit is an exact copy. Our changes are the drawing order and four small openings (`paper`, `both`, `metered`, `darkens()`). *Status: accepted. The drawing order would also help the book and should be offered to it.*

**D3. A finite island, not an endless land.** See section 10. *Status: accepted.*

**D4. Symmetric cameras, and the shift at the end.** See section 5. It costs about 2% more pixels. *Status: accepted, tested.*

**D5. The game knows wishes and never devices.** See section 7. *Status: accepted. Gamepad and hands are the test of it.*

**D6. Three jobs per pair, one per refresh.** Considered: both eyes in one refresh. At 90 refreshes per second there is not enough time on this chip. `Budget` does two jobs per refresh where there is. *Status: accepted.*

## 13. How to work on it

| Command, in `worlds/` | What it proves |
|---|---|
| `pnpm test` | types, and the rules, the menu, the input and the order of jobs, without a browser |
| `node test/pixels.mjs` | the drawing order changes no pixel (4 scenes, 4 prints) |
| `node test/pixels.mjs --old DIR a.js ...` | the same against the original library, for any scene of the book |
| `node test/eyes.mjs [folder]` | disparity, late rotation, tilted head, nothing missing, the wearer's shift |
| `node build.mjs && node test/page.mjs [folder] [look]` | the real page with a simulated head: speed, and the whole evening played with the keyboard |
| `node test/island.mjs folder [look...]` | pictures of the island, number of orders, processor time |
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

Add a look. Open `luma/looks.js`, copy `gold`, give it a new name and other colors, and run `node test/looks.mjs --glasses garden-3 29 /tmp/looks yourname`. Look at the picture and at the disagreement of the eyes. Then run `./luma.sh --sim` and press L until you see it on the island.

## 14. What comes next

**Phase 1: wear it.** Nothing here has been judged with the glasses. Check, in this order: does the world stand still when you turn your head, is walking comfortable, is the menu readable, which look is best, and how many pictures per second does the menu show at 90 refreshes. Adjust sizes and brightness before adding anything.

**Phase 2: a gamepad.** Write `class Gamepad implements Device` in `luma/input.ts`. The browser offers `navigator.getGamepads()`, which must be asked at every refresh:

~~~text
walk():  pad = first connected gamepad
         stick below 0.15 -> 0
         return { ahead: -axis 1, aside: axis 0, rise: 0, fast: left trigger pressed }
acts():  for each button that is down now and was up before: its Act
         right stick beyond 0.6, and it was below 0.3 since the last turn: 'left' or 'right'
~~~

Add it to the list in `new Input([...])`. Nothing else has to change. Test it with a made-up gamepad object, as `game.test.ts` does for keys.

**Phase 3: hands.** Our Sensor Lab program finds hands in the camera pictures of the glasses, 25 pictures per second, 30 to 60 ms per picture. That is good enough for a pinch and too slow for throwing. Start with one wish: a pinch becomes `use`, and the head still points. The open work is to run the detection beside the tracking on this laptop, and to line up the hand's position with the display before the hand itself may point.

**Phase 4: more world.** Sounds for the news. More islands, one loaded at a time while the view is dark. Another game, if the lanterns are not the one.

### Open questions

- Which refresh rate do the glasses run at with `./luma.sh`, and does one eye fit into it at a pleasant size?
- Is the moon too bright? It stands to the side of the start for that reason.
- Both shaders of the scene pass must compute exactly the same depth. They do on this chip. Another chip might need `invariant gl_Position`.
- Is moving by stick or keys comfortable while the head is tracked? If not, try a darker edge of the view while walking.

## 15. Reference

### Files

| File | Responsibility |
|---|---|
| `worlds/luma/world.ts` | the page: builds everything, runs the loop, menu rows, notes, status |
| `worlds/luma/eyes.js` | `TwoEyes`: `hold`, `sun`, `world`, `present` |
| `worlds/luma/island.js` | the scene, the ground to walk on |
| `worlds/luma/game.ts` | the rules |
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
