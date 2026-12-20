---
Title: Reverie on the Luma Ultra intern guide
Ticket: LUMA-005
Status: active
Topics:
    - rendering
    - stereoscopy
DocType: design-doc
Intent: long-term
Owners: []
RelatedFiles:
    - Path: repo://reverie/luma/pilot.ts
      Note: Head pose and walking
    - Path: repo://reverie/luma/schedule.ts
      Note: Order and size of drawing
    - Path: repo://reverie/luma/world.ts
      Note: Page in the glasses
    - Path: repo://reverie/src/body.js
      Note: Skinning and markings
    - Path: repo://reverie/src/eyes.js
      Note: Two-eye drawing and late rotation
    - Path: repo://reverie/src/scene.js
      Note: Engine, shaders, tiles and the order of one frame
    - Path: repo://reverie/src/tail.js
      Note: Engine end, where the eye code is included
    - Path: repo://viture-web3d/bridge/viture_bridge.py
      Note: Tracking process and page server
    - Path: repo://viture-web3d/layout.sh
      Note: Finds the glasses display
    - Path: repo://viture-web3d/web/xr.js
      Note: Alignment controls and pose client
ExternalSources: []
Summary: How Reverie and the Luma Ultra work, what prevents them from working together, and the design and test plan for a two-eye, head-tracked port.
LastUpdated: 2026-12-20T11:54:44.340532081-05:00
WhatFor: Onboarding an engineer who will build or maintain the port.
WhenToUse: Before changing reverie/src/eyes.js or reverie/luma.
---

# Reverie on the Luma Ultra

An intern guide to the system, the design and the work

## 1. What we are building

Open `Reverie-Living-Worlds.html` on a laptop and you see a drawn forest. Stones stand in a clearing, ink lines follow their edges, and a few soft animals float or walk between them. You can press W and walk. The forest continues in every direction, because the program makes new ground as you approach it. The same number, called a *seed*, always produces the same forest.

This ticket puts you inside that forest. You wear a pair of VITURE Luma Ultra glasses connected to the laptop. When you turn your head, the view turns with it. When you lean to the side, a near stone moves in front of a far one. Each eye receives its own picture, so the stone has depth. The animals already react to the position of the viewer, and now that position is your head.

The guide is for someone who can program but has not worked with this project, with stereo displays or with WebGL. It explains the existing parts first, then what prevents them from working together, and then the design. Section 14 lists the work in order. Statements about current behavior come from reading the source or from measurements, and the measurements are given in section 5. Sections 6 to 13 describe the design as it was built. The first version of this guide was written before the code, and section 16 notes what changed.

![The original program on a laptop. One camera, 43 degrees tall, drawn at 1920 by 1080.](_assets/luma-005-original.jpg)

### The five ideas you need first

1. **A camera in a graphics program is a position, an orientation and a projection.** The projection states which directions fall on which pixels. Changing it changes what is visible and how large it appears.
2. **Stereo means rendering twice.** The two cameras are separated by the distance between the wearer's pupils. The difference between an object's position in the two pictures is called its *disparity*, and it is what the visual system uses to judge depth.
3. **A pose is a measured position and orientation of the head.** The glasses produce about 120 poses a second.
4. **A frame is one refresh of the display.** At 60 refreshes a second, all the work for one frame must fit into 16.7 milliseconds. If it does not, the previous picture is shown again.
5. **The glasses add light to the room.** They cannot darken it. A black pixel is transparent, and a bright pixel covers what is behind it.

## 2. The glasses and how this repository talks to them

### Two connections over one cable

The glasses use one USB-C cable for two independent purposes. The first is a monitor connection. To Linux, the glasses are an external display. In their 3D modes this display is 3840 pixels wide, the left 1920 columns go to the left eye and the right 1920 columns go to the right eye. Nothing else marks the picture as stereo. A web page covering that display produces depth by drawing two pictures next to each other.

The second connection carries tracking data. VITURE's library `libglasses.so` combines two cameras and a motion sensor into a position and an orientation. Only one process may hold this connection. In this repository that process is the *bridge*, `viture-web3d/bridge/viture_bridge.py`. It reads a pose 120 times a second and sends it to web pages.

~~~text
 Luma Ultra                         Laptop
+-------------+   USB data   +------------------+  WebSocket   +--------------+
| cameras,    |------------->| viture_bridge.py |------------->| web page in  |
| IMU         |              | (one process)    |  120 poses/s | Chrome       |
|             |              +------------------+              |              |
| two displays|<----------------- 3840 x 1200 picture ---------| full screen  |
+-------------+   DisplayPort over the same cable              +--------------+
~~~

### One pose message

This is a complete message as the page receives it on `ws://127.0.0.1:8765`:

~~~json
{"type": "pose", "t": 8123.4417,
 "p": [0.012, -0.004, 0.031],
 "q": [0.9981, 0.0021, 0.0613, 0.0008],
 "s": 0}
~~~

- `p` is the position in metres. X points right, Y points up and Z points backward, which is the convention Three.js uses.
- `q` is the orientation as a quaternion in the order **w, x, y, z**. Three.js expects x, y, z, w, so the page must reorder it. Forgetting this is the most common mistake here.
- `s` is 0 while tracking is stable and 1 while it is not.
- The bridge asks the library to predict the pose 16 ms ahead, because the picture will reach the eye later than the measurement.

The page can send `{"cmd": "recenter"}`, `{"cmd": "reset_tracking"}` and `{"cmd": "display_mode", "mode": "sbs60"}`. The bridge also serves web pages on port 8000 from the folder given with `--web`, and `--sim` replaces the glasses with a simulated head movement. The simulation is how most of this work can be done without hardware.

### What is already solved

`viture-web3d/web/xr.js` contains the stereo code used by the earlier demo and by the game Starfall. Three of its parts matter here.

- `createView` renders a scene twice with two offset cameras. Reverie cannot use it directly, because Reverie does not render its scene straight to the screen.
- `stereoControls` stores the wearer's alignment: a shift of the two pictures in pixels, the pupil distance and the strength of the depth effect. It saves them in the browser under the key `luma.optics`.
- `BridgeGlasses` opens the WebSocket and keeps the latest pose.

Browser storage belongs to one address and one Chrome profile. If Reverie is served from `http://127.0.0.1:8000` in the profile `viture-web3d/.chrome`, the alignment saved in Starfall applies without any import step. This is a requirement of the design.

## 3. How Reverie works today

### One program assembled from fragments

`reverie/src` contains about 8,800 lines in 24 files, including styles, text, study data and a copy of Three.js release 160. `build.mjs` joins them into a single HTML file with no bundler and no network access. The JavaScript files are *fragments*: they are not modules, and some begin in the middle of a function that another file opened. `scene.js` opens the function `createReverieEngine` and, inside it, the function `populate`. The next five files define functions within `populate`, and `tail.js` closes both.

~~~text
build.mjs joins, in this order

 guide.js  (opens the outer block; contains base.js: colors and math)
 world.js      ten landmarks, default settings
 geography.js  height and biome at any (x, z)
 genes.js      growth rules and nervous system of one animal
 skin.js       a continuous surface around its skeleton
 lifeplan.js   which animals live in a tile
 scene.js      createReverieEngine(  ... populate(
   haven.js gait.js body.js experiment.js     meshes and behavior
 tail.js       ... ) ... )        closes populate and the engine
 app.js        (the page: buttons, keys, map, journal; closes the outer block)
~~~

You cannot run or type-check a fragment on its own. Edit it, run `node build.mjs`, and test the result.

### From a seed to a place

Nothing about the landscape is stored. `geography(seed, spec)` returns an object whose function `at(x, z)` computes the height, the biome weights and the water level for any coordinate. Two calls with the same arguments give the same answer. One unit is one metre, and the viewer's eye is 1.89 metres above the ground.

The world is divided into square *tiles* with 16-metre sides. When the viewer has moved 2.25 metres, `schedule` in `scene.js` lists the missing tiles within 108 metres and sorts them by distance. `ensure` then builds them by calling `addCell`. Building a tile means computing every vertex in JavaScript and creating Three.js meshes. Tiles that are far behind the viewer are deleted.

### Animals

`designColony` decides from the seed whether a tile contains a colony and which species it has. Each animal is a tree of body segments produced by growth rules. A simulated network connects its senses to its movements. Once per frame the function `tick` in `experiment.js` advances each visible colony, and `pose` in `body.js` moves every vertex of every nearby animal on the processor.

One of the senses is the distance to the viewer. `tick(t, eye)` receives a position named `eye`. In the original it is the camera. In this port it will be the wearer's head, so leaning toward an animal can change what it does without any new code.

### One frame in the original

`draw` in `scene.js` performs the following sequence. Follow it once in the source, because the design changes its order.

~~~text
draw(settings, time, pose, width, height)
  1 ensure      create or delete tiles near the viewer
  2 castSun     redraw the shadow map, only after moving 11 m
  3 movers      advance animals, flowers and gliders to this time
  4 lake        if water is visible: render the world from a camera below
                the surface into a small texture (the reflection)
  5 main        render the world into a texture: color and depth
  6 print       draw one rectangle over the canvas; for every pixel, read
                the color and depth textures and add the ink
~~~

Steps 4 and 5 write to *render targets*. A render target is a texture that receives a picture instead of the screen. Step 6 is the only one that writes to the screen.

### How the ink is made

The ink is not part of the models. It is computed in step 6 from two facts about each pixel and its four neighbors. The depth texture says how far away each pixel is. The alpha channel of the color texture contains an identifying number for the object. A line is drawn where a neighbor is much farther away, or where it belongs to a different object. The same step adds paper grain, a fine halftone pattern and darker corners.

## 4. Why the original cannot simply be shown on the glasses

If you dragged the original window onto the glasses, the left eye would see the left half of the forest and the right eye the right half. The following table lists what has to change. Each row is explained in the section named in the last column.

| In the original | On the glasses | Section |
|---|---|---|
| One camera | Two cameras, separated by the pupil distance | 7 |
| The view is 43 to 65 degrees tall and can zoom | The display covers 29 degrees, and the projection must match it exactly | 7 |
| The camera turns with the mouse and never tilts sideways | The head also rolls, and the reflection must follow | 7 |
| Grain and halftone are fixed to screen pixels | Each eye sees a different grain, or the grain forms a surface at a wrong depth | 8 |
| A new picture about 30 times a second is acceptable | A late picture makes the world lag behind the head | 9 |
| A tile may take 15 ms to build | The picture stops during that time | 10 |
| Walking bobs the camera and moves at 3.1 m/s | Motion the body does not feel causes discomfort | 11 |
| Markings on animals are fixed to the world | Markings slide across a moving animal | 12 |
| The sky fills the background | The sky hides the room | 13 |
| Buttons are placed around a single picture | A button drawn once is visible to one eye only | 6 |

The halftone row deserves an explanation, since it would look correct in a screenshot. The pattern depends on the pixel's coordinate on the canvas. The right eye's picture begins at column 1920, so the pattern there has a different phase. The two eyes receive unrelated dots at the same direction. The visual system cannot combine them, and the surface appears to shimmer. Even if the phases matched, the dots would sit at one fixed depth in front of everything.

## 5. What we measured before designing

A temporary patch, `scripts/01-two-eye-spike.patch`, added a direct two-eye renderer to a copy of the source. It was timed on the project laptop, which has an Intel i7-1165G7 processor with Iris Xe graphics, in headless Chrome with nothing else running. Each number is the median of 30 frames and includes the processor and the graphics chip working one after the other.

| Picture | The Silent Choir | The Blue Hour | The Inland Reef |
|---|---:|---:|---:|
| Original, one eye, 1920×1080 | 15.8 ms | 13.2 ms | 14.4 ms |
| Both eyes, 1920×1200 each | 28.6 ms | 23.0 ms | 23.5 ms |
| Both eyes, 1440×900 each | 20.6 ms | 17.0 ms | 15.9 ms |
| Both eyes, 960×600 each | 13.6 ms | 16.1 ms | 13.8 ms |

More measurements from the same setup:

- The print step alone took 2.6 to 5.3 ms for both eyes at full size.
- Preparing the drawing commands and moving the animals took 4 to 8 ms of processor time.
- Walking 37 metres built tiles in 13 of 720 frames. Those frames spent up to 15 to 19 ms building.
- From the starting points, the nearest surface in view was 4.7 to 9.9 metres away.
- Hiding everything beyond 84 or 48 metres did not make the frame measurably faster.

Three conclusions follow. Rendering both eyes at full size for every frame is not possible at 60 refreshes a second, and not close to possible at 90. Reducing the number of pixels helps, but with diminishing returns, because part of the cost is independent of the picture size. A step that only processes a finished picture is cheap enough to run on every refresh. The frame design in section 9 is built on that last fact.

These numbers were taken without the bridge running. VITURE's tracking uses about one and a half to two processor cores, so the final application will have less time than the table suggests.

![Both eyes from the temporary patch. Compare the position of the near mushrooms with the sun behind the stones: the near objects shift between the eyes and the distant ones keep their spacing.](_assets/luma-005-spike-stereo.jpg)

## 6. The design in one picture

![What the glasses receive in The Blue Hour, 3840 by 1200 pixels](_assets/luma-005-blue-hour.jpg)

~~~text
        Chrome, profile viture-web3d/.chrome, http://127.0.0.1:8000
 +-------------------------------+        +---------------------------------+
 | remote  (laptop display)      |        | world  (glasses display)        |
 | index.html, remote.ts         |        | world.html, world.ts            |
 |                               |        |                                 |
 |  choose a world, new seed     | Broad- |  pilot.ts     head + walking    |
 |  let the room through         | cast   |  schedule.ts  what to do now    |
 |  speed, recenter, calibrate   |------->|  engine       Reverie + eyes.js |
 |  forwards its key presses     |Channel |                                 |
 |  shows frame rate, tracking   |<-------|  once a second: status          |
 +-------------------------------+        +----------------^----------------+
                                                           | poses
                                          +----------------+----------------+
                                          | viture_bridge.py                |
                                          +---------------------------------+
~~~

![The remote on the laptop](_assets/luma-005-remote.jpg)

There are two pages. The *world* page fills the glasses. It has no buttons, only a menu worked with the arrow keys. The *remote* page stays on the laptop. They exchange messages through `BroadcastChannel`, a browser feature that delivers a message to every page with the same address in the same profile. The bridge does not need to know about it.

The world page reuses Reverie's engine and replaces `app.js`. That file is the original page: its buttons, map, journal and mouse camera all assume one picture on one screen. The engine does not depend on it.

New files are placed in `reverie/luma`, with one exception. Code that needs the engine's private variables, such as its materials and render targets, has to be a fragment. It goes into `reverie/src/eyes.js`, which `tail.js` includes in the same way that `app.js` already includes `ui.js`.

| File | Responsibility |
|---|---|
| `reverie/src/eyes.js` | Render and ink one eye, show both eyes, build one tile |
| `reverie/luma/pilot.ts` | Combine walking with the head pose. No graphics. |
| `reverie/luma/schedule.ts` | Choose the next piece of work and the picture size. No graphics. |
| `reverie/luma/world.ts` | The page in the glasses |
| `reverie/luma/remote.ts` | The page on the laptop |
| `reverie/luma/talk.ts` | The messages between the two pages |
| `reverie/luma/tune.ts` | Every setting, described once for both pages |
| `reverie/luma/menu.ts` | The menu in the glasses |
| `reverie/luma/build.mjs` | Turn the engine into a module, then bundle with esbuild |
| `reverie/luma.sh` | Start the bridge if needed and open both windows |

## 7. Two eyes

### The projection must match the glass

The display covers 52 degrees along its diagonal. For a picture that is 1920 pixels wide and 1200 tall, this determines the rest:

~~~text
aspect    = 1920 / 1200 = 1.6
tall      = tan(52 deg / 2) / sqrt(aspect^2 + 1) = 0.2585    half height at 1 m
wide      = tall * aspect                        = 0.4136    half width  at 1 m
vertical  = 2 * atan(tall)                       = 29.0 deg
focal     = 960 / wide                           = 2321 pixels
~~~

When the head turns by one degree, the real room moves by one degree across the glass, which is 40.5 pixels. The drawn world must move by the same amount. This holds only if the projection uses these numbers. The original's wider view and its zoom are therefore unavailable. The wearer sees a smaller part of the forest at once and looks around to see the rest.

### Placing the cameras

Let `head` be the matrix of the head in the world and `ipd` the distance between the pupils, for example 0.063 metres. The left camera is 0.0315 metres to the left of the head's center and the right camera is the same distance to the right. Both point in the same direction.

Parallel cameras alone would put objects at infinity at the same pixel in both pictures and everything else in front of them. Earlier work in this repository chose 4 metres as the distance with zero disparity. The shift is added to the projection, so the cameras remain parallel:

~~~text
for side in (-1 left, +1 right):
    camera = head * translate(side * ipd / 2, 0, 0)
    P      = perspective(tall, wide, near = 0.3, far = 230)
    P[8]  -= side * (ipd / 2) / 4 / wide          zero disparity at 4 m
    P[8]  += side * 2 * x / width                 the wearer's saved shift
    P[9]  += side * 2 * y / height
~~~

`P[8]` and `P[9]` are the elements of the projection matrix that move the whole picture sideways and vertically. The distance between the two images of a point at distance `z` is then `focal * ipd * (1/z - 1/4)`, half of it in each eye.

| Distance | Shift in each eye |
|---:|---:|
| 1 m | 54.8 pixels toward the nose |
| 2 m | 18.3 pixels toward the nose |
| 4 m | 0 |
| infinity | 18.3 pixels outward |

In Reverie almost everything is farther than 4 metres, so this table's last rows matter most. A wearer who has difficulty combining distant images should adjust X, which changes all distances equally, or reduce the depth setting, which scales the whole column.

The near limit rises from 0.044 to 0.3 metres. A leaf at 10 centimetres would need a shift of hundreds of pixels, which cannot be combined into one image.

### Reflections with a tilted head

The original computes the reflection with a camera below the water whose pitch is negated. That is correct only if the head never rolls. The general rule uses the matrix `S`, which negates Y:

~~~text
mirrored camera = S * camera * S
~~~

Multiplying on both sides keeps the result a rotation and handles yaw, pitch and roll together. The reflection is rendered for each eye. A shared reflection would be cheaper, but it would appear painted on the water's surface instead of below it.

## 8. Ink for two eyes

The original adds the ink while drawing to the screen. The eye version adds it to the finished picture of each eye, in a texture, before anything reaches the screen. Section 9 explains why this order matters.

The line computation moved from the original shader text into a shared constant named `inkLines`, so both versions use the same definition of a line. The eye version uses it together with the color grading and leaves out the three effects that are fixed to the screen: grain, halftone and dark corners. Each pixel of the ink picture reads exactly one pixel of the world picture and its four neighbors, so object numbers are never blended. The shader converts depth to metres with the limits of the eye cameras, 0.3 and 230, instead of the original's 0.044 and 230.

## 9. Keeping up with the head

### What goes wrong at 30 pictures a second

Suppose the head turns at 100 degrees a second, an ordinary glance. In 16.7 ms it turns 1.7 degrees, and the correct picture moves by 68 pixels. If the program shows the previous picture again, the forest is dragged 68 pixels along with the head and then jumps back. The wearer sees a world that shakes.

Rendering both eyes takes longer than one refresh. The design therefore separates two things that the original does together: *rendering the world*, which is slow, and *placing the picture in front of the eye*, which is fast.

### Turning a finished picture

A picture rendered a moment ago is still almost correct after the head has turned. It only needs to appear in a different direction. For a rotation, the new position of every pixel can be computed without knowing the scene:

~~~text
for each pixel of the display, as a direction d in the current eye:
    world direction = R_now * d
    old direction   = transpose(R_then) * world direction
    read the old picture where the old projection shows old direction
~~~

`R_then` is the orientation used to render the picture and `R_now` is the newest one. All of this is a single 3×3 matrix per eye. The last step of every refresh, named `show`, applies it: for each pixel of the display it computes the place in the finished picture and reads one color. It took about 1 ms for both eyes at full size. This technique is commonly called *late rotation* or *timewarp*.

The old picture must extend beyond the edges of the display, or a turned head would reveal missing pixels. Two measures provide for this.

- The world is rendered 12 percent wider and taller than the display. That adds 2.4 degrees on the left and right.
- The orientation used for rendering is a prediction. A pair is shown from two to four refreshes after its work began, which is 33 to 67 ms. At 100 degrees a second the head turns 3.3 to 6.7 degrees in that time, more than the margin. The program therefore takes the current turning rate and renders for the orientation expected three refreshes later. The remaining error at a constant rate is then at most 1.7 degrees.

Where the margin is still exceeded, `show` repeats the outermost pixels. A black strip would let the bright room flash at the edge.

Late rotation does not correct head *movement*, the parallax between near and far objects. Objects in Reverie are usually several metres away, so a delay of one or two refreshes in position is small. It also does not move the animals. They advance when the world is rendered.

The following figure tests the idea. The upper picture was drawn for the direction in which it is shown. The lower one was drawn for a direction 2.3 degrees away, with the head upright, and then turned by `show`.

![Above: drawn for this direction. Below: drawn for another direction and turned. The mean difference is 3.8 of 255 levels. Without turning it is 39.6.](_assets/luma-005-late-rotation.jpg)

### The schedule

The work for one new world picture is divided into jobs. `show` runs on every refresh and always uses the newest pose.

~~~text
refresh     1          2          3          4          5
           +----------+----------+----------+----------+----------+
job        | life,    | right    | life,    | right    | one tile |
           | left eye | eye      | left eye | eye      |          |
show       | pair 0   | pair 0   | pair 1   | pair 1   | pair 2   |
           +----------+----------+----------+----------+----------+
              pose a                pose b
~~~

Both eyes of a pair must use the same moment. If the left eye showed an animal at one time and the right eye at a later time, the difference would be read as depth and the animal would appear at a wrong distance. The schedule enforces three rules:

1. The time, the animals, the walking position and the head pose are copied when the left eye starts, and the right eye uses the copy.
2. A pair is shown only when both eyes are finished. The program keeps two pairs of render targets: one is shown while the other is drawn.
3. A tile is built as a separate job, in place of an eye. The picture then updates one refresh later, but `show` still follows the head.

In pseudocode:

~~~text
every refresh:
    head = newest pose
    for i in 1 .. jobsPerRefresh:
        if left eye is next:
            if a tile is waiting and the last job was not a tile: build one
            else:
                snapshot = (time, body, head predicted 3 refreshes ahead)
                advance life; render left
        else:
            render right with snapshot; show this pair from now on
    show both eyes of the finished pair, turned to head
~~~

### Choosing the picture size

The graphics chip reports how long each job took through the extension `EXT_disjoint_timer_query_webgl2`, which is available on this laptop. The schedule compares the time of one job plus `show` with the refresh interval.

- If they use more than 80 percent of the interval, the world is rendered at the next smaller size.
- If the next larger size is expected to fit into 65 percent, and this has been true for four seconds, that size is used.
- If two jobs and `show` fit into 70 percent, both eyes are rendered in every refresh.

A smaller world picture also has thicker ink lines, because a line is one pixel of that picture wide. At 60 refreshes the interval is 16.7 ms and at 90 it is 11.1 ms. The design assumes 60, the bridge's `sbs60` mode.

## 10. Streaming without interruptions

The original's `ensure` builds every tile closer than a limit immediately, and then continues for 5 ms. A single tile can take longer than a refresh, and several may be built in a row. The eye version separates the decision from the work. `eyes.plan(settings, body)` updates the list of missing tiles, and `eyes.tile(settings)` builds exactly one.

Immediately after changing worlds there is nothing to show. The page then builds tiles without the one-per-job limit, shows the name of the world, and reveals the picture when the tiles within 75 percent of their range exist. This is the same limit the original uses.

## 11. Walking

Two movements are combined. The *body* moves when keys are pressed. The *head* moves when the wearer moves.

~~~text
around             = rotateY(body.turn - facing)
camera position    = body position + around * (head.p - home)
camera orientation = around * head.q
~~~

`home` and `facing` are the head's position and horizontal direction when the wearer last recentered. `R` stores them. It must not store pitch or roll. If it did, looking slightly down while pressing the key would tilt the whole forest. Starfall stores the complete orientation, which is acceptable there because its playfield has no horizon.

- W walks in the direction of the gaze, projected onto the ground. Speed is 1.4 metres a second, or 3 with Shift. The original's 3.1 is a run.
- The left and right arrows turn the body by 30 degrees at once. A smooth artificial turn is a common cause of discomfort.
- The camera does not bob. The height follows the ground with a short smoothing.
- `constrain` keeps the body out of stones and trunks, as in the original. It is not applied to the real head, because pushing the view away when the wearer leans would contradict what they feel.

The same keys work on the remote, which forwards them. Keyboard focus can therefore be on either display.

## 12. Markings that belong to the animal

The stripes and flecks on surfaces are computed in the fragment shader from the position of each pixel *in the world*. For a stone this is correct: it never moves. An animal that swims forward passes through the pattern, and its stripes slide along its body.

The correction gives every moving mesh a second set of coordinates, the vertex attribute `pattern`. It contains the position of each vertex in the animal's resting shape. The shader uses it when it exists and the world position when it does not:

~~~glsl
vMark = mix(worldPosition, pattern.xyz, pattern.w);   // w is 1 for animals, 0 by default
~~~

`mat.defaultAttributeValues.pattern = [0,0,0,0]` supplies the default for meshes without the attribute. The value is taken before the wind bends a plant, so its markings also sway with it.

This change is already in `reverie/src`. `scripts/04-markings.mjs` renders one creature alone, moves it by half a metre together with the camera, and counts the pixels that differ. For four animals the share fell from 14–28 percent to at most 0.1 percent. The floating bells, gliders and unfurling tendrils had the same fault and received the same correction.

![The same two animals before the correction, above, and after it, below. Each is shown at two places. The dark stripes change above and stay in place below.](_assets/luma-005-markings.jpg)

## 13. Letting the room through

Because black is transparent, removing the sky reveals the room. One number, the uniform `room`, controls this. At 0 the world looks as designed. At 1 the sky is black, and objects fade to black between 7 and 18 metres. Near animals and plants then stand in the actual room, and the far landscape disappears.

The haze is computed in one function shared by all materials, so the change is small.

![The same marsh with the room let through. Black is transparent on the glasses.](_assets/luma-005-room.jpg)

 Ink lines become transparent lines in this mode, which keeps shapes readable against a dark wall and less so against a bright window. The electrochromic lenses can be darkened with the button on the glasses.

## 14. The work, in order

Each phase ends with something you can run.

**Phase 1. Make the engine usable by a second page.** Move the line computation into `inkLines`, add the `room` uniform, include `eyes.js` in `tail.js`, and confirm that the original page still builds and looks the same.

**Phase 2. Two eyes.** Write `eyes.world(i, frame)` and `eyes.show(head)`. Check the disparity against the table in section 7, and check late rotation as described in section 15.

**Phase 3. The world page.** Write `pilot.ts` and `schedule.ts` with their tests, then `world.ts`. Run it with `viture_bridge.py --sim`.

**Phase 4. The remote.** Choose worlds, forward keys, show status. Write `luma.sh`.

**Phase 5. On the glasses.** Measure frame times with tracking active, choose the starting size, and adjust speed, depth and recentering with the wearer.

## 15. How to test it

| Question | Test |
|---|---|
| Is the left picture in the left half? | Render an object at 1 metre. It must be farther right in the left half than in the right half. |
| Is the depth correct? | Project points at 1, 2, 4 and 1000 metres and compare with the table in section 7. |
| Does late rotation work? | `luma/test/eyes.mjs` renders with orientation A and shows with orientation B. Compare with a picture rendered at B. They must agree except for small resampling differences. |
| Do both eyes show one moment? | Run the schedule with a recording stand-in for the engine. Every right eye must use the snapshot of the preceding left eye. |
| Does recentering keep the horizon? | Recenter while looking down. A vertical line must remain vertical. |
| Do markings stay in place? | `scripts/04-markings.mjs` |
| Does the original still work? | Build it and compare a picture with the unmodified version. |
| Is it fast enough? | Read the status message while walking with the bridge running. |

A screenshot cannot show discomfort, lag or a wrong depth scale. Those need a person wearing the glasses, and phase 5 exists for that reason.

## 16. Decisions

| Decision | Alternative | Reason |
|---|---|---|
| Reuse the engine and replace the page | Add a glasses mode to `app.js` | The page assumes one picture, and its 880 lines would need conditions throughout. |
| Predict the turn and render a 12 percent margin | A margin wide enough for fast turns | 20 percent would add 44 percent more pixels, for the sake of brief movements. |
| Ink the picture first, then turn it | Compute the ink while turning, as first planned | The ink needs ten texture reads per pixel and exact pixel positions. Turning a finished picture needs one read and smooths the lines. |
| Late rotation | Lower the picture size until both eyes fit | Even 960×600 took 14 to 16 ms, and the bridge needs processor time as well. |
| Both eyes of a pair from one moment | Alternate eyes with the newest time | Moving animals and walking would produce a false depth. |
| `BroadcastChannel` between pages | Relay messages through the bridge | No change to the process that owns the tracking connection. |
| Keep Three.js release 160 | Move to the release used elsewhere in the repository | Reverie's colors and shaders were tuned with it. Newer releases changed color handling. |
| 60 refreshes a second | 90 | One job and `show` need more than 11 ms at a useful size. |

## 17. Open questions

- **Is the tracker's vertical direction exact?** Recentering assumes that the library's Y axis points up. If the forest appears tilted on real glasses, a second command that stores the full orientation is needed. This does not block the work.
- **How much time does tracking take from rendering?** The measurements in section 5 were made without it.
- **Is the depth comfortable?** Most of the scene is beyond 4 metres, where this wearer has found images harder to combine.
- **Does the bright daylight of most worlds work on a display that only adds light?** The Blue Hour, a night scene, is the first one to try.

## 18. Reference

### Engine functions

| Function | Purpose |
|---|---|
| `createReverieEngine(T, canvas, context)` | Creates the renderer and returns the engine |
| `engine.draw(s, t, pose, w, h)` | The original single picture |
| `engine.floorY(x, z)` | Height of the ground, including steps and shelves |
| `engine.constrain(x, z, eye)` | The nearest position outside solid objects |
| `engine.sightings` | Colonies near the viewer |
| `engine.eyes.plan(s, body)`, `engine.eyes.tile(s)` | List missing tiles; build one |
| `engine.eyes.world(i, frame)` | Render and ink eye `i` of a pair |
| `engine.eyes.show(orientation, view)` | Show the finished pair, turned to this orientation |
| `recipe(realm, seed, patch)` | Settings for one of the ten landmarks |
| `invent(seed, realm)` | Settings for a generated world |

### Messages between the two pages

| From | Message | Meaning |
|---|---|---|
| remote | `{do: "visit", realm, seed}` | Go to a landmark, or to a new seed of it |
| remote | `{do: "set", key, value}` | Change one setting. The world checks it against `tune.ts`. |
| remote | `{do: "recenter"}`, `{do: "animals"}`, `{do: "pause"}`, `{do: "invent"}` | The buttons of the same names |
| remote | `{do: "key", key, code, down, shift}` | A key was pressed or released on the laptop |
| world | `{at: "status", name, seed, fps, worlds, scale, cost, tracking, nearby, ...}` | Sent once a second |

### Where to look in the source

| Subject | Place |
|---|---|
| The order of one frame | `reverie/src/scene.js`, function `draw` |
| Ink | `reverie/src/scene.js`, material `printMat` |
| Surface patterns | `reverie/src/scene.js`, constants `vertex` and `fragment` |
| Tiles | `reverie/src/scene.js`, functions `schedule`, `ensure`, `addCell` |
| Animal behavior | `reverie/src/experiment.js`, function `tick` |
| Skinning and markings | `reverie/src/body.js`, functions `growBody` and `pose` |
| Alignment keys | `viture-web3d/web/xr.js`, function `stereoControls` |
| Pose messages | `viture-web3d/bridge/viture_bridge.py`, function `stream` |
| Finding the glasses' display | `viture-web3d/layout.sh` |

Start by running `node build.mjs` in `reverie`, opening the result in Chrome, and typing `Reverie.visit('The Blue Hour')` in the console. Then read `draw`.
