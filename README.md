# Worlds to walk through, for VITURE Luma Ultra glasses on Linux

![A wide view of the long world](docs/pictures/hero.jpg)

A hand-drawn world with its own weather, plants and animals, all around you. You wander through it, look at what lives there, take photos and leave notes. There is nothing to win and nothing to solve.

Everything runs in a browser on an ordinary laptop. The glasses show one picture to each eye and tell the computer where your head is. **You can also try it without glasses.** There are no 3D models or textures to download: every plant, animal and mountain is made by a program while you walk.

**[Play it in your browser](https://wesen.github.io/2026-12-17--luma-linux/)** · [As one web page](#as-one-web-page) · [Try it](#try-it-without-glasses) · [With the glasses](#with-the-glasses) · [Keys](#keys) · [If something does not work](#if-something-does-not-work) · [For developers](#for-developers)

## Live performance dashboard

Press **F3** in the Worlds viewer to show or hide the overlay. **Shift+F3** freezes the readout while the world runs. Resume to start a fresh history. You can also [open a mouse visit with telemetry](http://127.0.0.1:8080/walk/visit.html?mouse=1&perf=1) after starting the reader below. For a stereo visit add `&perf=1` to the visit URL or press F3 in the glasses. The panel appears in both eyes.

- **Refresh**, **Steps** and **Pairs** count browser callbacks, simulated steps and completed stereo pairs per second. **Age** measures time since the displayed source's left job in callback timestamps. A mouse window reports completed views.
- **S L R** means step, left and right. A plus joins work in the same callback. **Jobs** is the budget setting. **Join** is the scheduler level and only controls grouping in one-job stereo mode.
- The bars cover up to 120 callback intervals. Orange indicates estimated missed periods relative to the learned callback cadence. P50/P95/P99 cover up to 60 reporting intervals. Scale history shows each interval's final render scale.
- CPU medians include visual animation as a subset of the step. GPU pass medians pool eye jobs where the pass ran. Draw counts and triangles include all passes of each eye job. Visible objects count distinct left scene render objects, including an instanced batch as one. These measurements add overhead. Missing GPU queries show as unavailable.
- Inspect `worlds.dashboard.latest` in the console for numeric samples. In `worlds/`, run `pnpm test` and serve `web/` on loopback port 8251 for `node test/dashboard.mjs`.

## Local textbook and games

With the December 25 archive at `~/Downloads/worlds-workspace.zip`, build the collection once. Run these commands from the repository root.

```sh
cd worlds
pnpm install --frozen-lockfile
pnpm collection
pnpm reader
```

Open [the library](http://127.0.0.1:8080/) for all 28 chapters, the full browser games **Understorey** and **Ninety-Nine**, and the local long walk and six lands. Choose **Mouse** for an experimental walk without a tracker. Eight chapters also have direct links to their walks. The editor stays in the book.

For glasses, run one of the following from `worlds/` after building the collection. Add `--sim` to use the simulated head. The launcher starts the bridge on port 8000. The reader runs independently on 8080.

```sh
./luma.sh --book
./luma.sh --book=game28-1
./luma.sh --understorey=floor-2
./luma.sh --ninety-nine=night-2
```

In **Experimental visits**, choose **Rendering** before opening a Mouse or Glasses link. The default visits draw independent eyes. Try the [tuned mouse visit](http://127.0.0.1:8080/walk/visit.html?scene=valley28-4&mouse=1&tune=fast) or run `./luma.sh --understorey --tune=fast --sim`. The `fast` preset uses a repeating noise texture, less frequent distant animation and a shorter glow filter. In stereo it also projects the left picture into the right eye. This can stretch edges and miss details behind nearby objects. Return to `base` for full quality. Use `noise`, `motion`, `post` or `reuse` to isolate one change. These options apply to walks in the viewer. Rebuild with `pnpm collection` after updating.

Use **WASD** to walk. In **M**, choose **Next visit** or change **Visit** with the arrows and confirm with **E**. **P** opens the camera, **N** writes a note, and **J** opens the journal. The two chapter 28 collecting examples pick up objects as you approach. On floors and nights use **L** for the lamp, **Space** to jump and **G** for the map.

The glasses visits support exploration and the Luma journal. Use the full browser games for their complete story, progression and game-specific tools. The walks use adaptive resolution and head reprojection. They draw both eyes independently to preserve the new materials. The existing local landscapes keep their right-eye reuse option. See [source and build notes](worlds/SOURCE.md) for provenance and tests.

## What you can see

| | | |
|---|---|---|
| ![](docs/pictures/place-1.jpg) | ![](docs/pictures/place-2.jpg) | ![](docs/pictures/place-3.jpg) |
| ![](docs/pictures/place-4.jpg) | ![](docs/pictures/place-5.jpg) | ![](docs/pictures/place-6.jpg) |

**The long world** is one path of 3.7 km, from before dawn to the next morning. It leads through twelve kinds of land, and a walk from end to end takes about 45 minutes. Somebody small with a lamp comes along. You can stop anywhere, and next time you go on from there.

**The six small lands** are separate places of 90 m across, joined by arches: a pasture, a forest, shallows, a red basin, a night garden and a tundra.

Look at something and press **E** to read about it. **P** takes a photo, **N** leaves a note at the place where you stand, and **J** opens your journal, which also takes you back to where a photo or a note was made.

| Read about it | Take a photo | Leaf through your journal |
|---|---|---|
| ![](docs/pictures/card.jpg) | ![](docs/pictures/camera.jpg) | ![](docs/pictures/journal.jpg) |

**The same place in eight looks.** Press **L** to change it. Black is transparent in the glasses, so *night*, *neon* and *gold* let your own room show through.

![Ink, paint, manga, night, neon, gold, woodcut and papercut](docs/pictures/looks.jpg)

*Top: ink, paint, manga, night. Bottom: neon, gold, woodcut, papercut.*

## As one web page

**[Play it here](https://wesen.github.io/2026-12-17--luma-linux/)**, on a computer with a keyboard and a mouse. The page has sound.

The same program can be built as a single HTML file of about 5 MB. It needs no glasses, no server and no network, so you can open it from the disk, send it to somebody, or put it on any web space:

```sh
cd worlds
pnpm install --frozen-lockfile
pnpm run build:page       # writes dist/the-long-waking.html
```

Drag with the left mouse button or use the arrow keys to look around. **W A S D** walks, **Shift** runs, and **Space** takes you to another place on the way. A click or **E** tells about what you look at. **Esc** goes back or opens the pause screen. The cursor stays visible and free. Photos and notes stay in your browser. It needs a computer with a keyboard and WebGL 2, and it was tried in Chrome and Firefox on Linux. Phones are not supported.

`worlds/pages.sh` builds the page and puts it online. It needs the right to push to this repository.

## Try it without glasses

This is the version for the glasses, in a window and with a simulated head.


You need Linux, a graphics chip that Chrome can use for WebGL 2, and these programs:

- Google Chrome
- [Node.js](https://nodejs.org) (tested with version 24) and [pnpm](https://pnpm.io/installation)
- Python 3 with the package `websockets`
- `curl`

```sh
git clone https://github.com/wesen/2026-12-17--luma-linux.git
cd 2026-12-17--luma-linux
python3 -m venv .venv && . .venv/bin/activate
pip install -r viture-web3d/bridge/requirements.txt

cd worlds
./luma.sh --sim          # the long world
./luma.sh --sim --six    # the six small lands
```

The first start installs the packages and builds the page. Then a window opens, with a simulated head that looks around by itself. Click into the window, so that it gets the keys. **Ctrl+C** in the terminal closes everything.

## With the glasses

![What the glasses are sent: one picture for each eye](docs/pictures/two-eyes.jpg)

The launcher was written for one computer: X11 with the i3 window manager, a laptop screen called `eDP-1`, and Luma Ultra glasses on a USB-C port that can carry a picture. It also needs `xrandr`, `xdotool` and `i3-msg`. With another window manager, use `--sim` or adapt the last lines of [`worlds/luma.sh`](worlds/luma.sh).

1. **Get the driver library.** VITURE's SDK for Linux (x86_64) is not part of this repository. Get it from [VITURE](https://www.viture.com/developer) and put its whole `x86_64` folder at `viture-web3d/sdk/x86_64/`. Tested with version 2.4.3.
2. **Allow access to the glasses.** Create `/etc/udev/rules.d/70-viture.rules` with this line:

   ```
   SUBSYSTEM=="usb", ENV{DEVTYPE}=="usb_device", ATTR{idVendor}=="35ca", ATTR{idProduct}=="1104", TAG+="uaccess"
   ```

   Then run `sudo udevadm control --reload` and plug the glasses in again.
3. **Start.** Plug in the glasses, put them on, and run:

   ```sh
   cd worlds
   ./luma.sh            # or ./luma.sh --six
   ```

**In the first minute:** look straight ahead and press **R**. If the horizon is tilted although your head is level, press **Shift+R**. If the two pictures do not merge comfortably, press **C**, move them with `,` and `.` until the cross is single, and press **Enter** to save. Stop if you see double or feel unwell.

## Keys

| Key | What it does |
|---|---|
| W A S D | walk, in the direction you look |
| Shift | run |
| Space | jump to another place on the way, by chance |
| ← → | turn by 30° (the menu can change that) |
| E | read about what you look at |
| P | camera: E takes the photo, ↑ ↓ zoom, P puts it away |
| N | write a note, Enter keeps it, Esc throws it away |
| J | journal: ← → turn the pages, E goes to that place |
| M | menu: places to go to, look, sharpness, walking speed, sound |
| L | next look |
| R, Shift+R | this is straight ahead, and also: this is level |
| C | align the two pictures |

Photos and notes stay on your computer, in `worlds/journal/`. Git ignores that folder.

## If something does not work

| What you see | What helps |
|---|---|
| The glasses stay dark, and the launcher says there is no picture connection | Unplug them, plug them in again, and put them on. The launcher waits and goes on by itself. Some USB-C ports carry no picture. |
| "Something already uses the glasses" | Only one of the programs can run at a time. Close the other one with Ctrl+C in its terminal. |
| Keys do nothing | Click into the window. Only the window in front gets the keys. |
| "No head tracking" | Check the cable and the access rule in step 2. The tracker writes its message into the terminal. |
| The picture stutters | Close other programs, above all other browser windows. Lower the sharpness in the menu. |
| The two pictures suddenly look wrong | Some alignment keys also work while you walk. Reload the page with Ctrl+R to get your saved alignment back. |

## The other programs

All of them use the same bridge to the glasses, so only one can run at a time.

| Folder | What it is | Start |
|---|---|---|
| [`worlds/`](worlds) | The long world and the six lands. The newest part, described above | `./luma.sh` |
| [`reverie/`](reverie/README.md) | Ten living worlds, on an older version of the same library. Also a single HTML file that works offline | `./luma.sh` |
| [`viture-web3d/`](viture-web3d/README.md) | The bridge between glasses and browser, a small demo scene, and *Starfall*, an arcade game | see its README |
| [`sensor-lab/`](sensor-lab/README.md) | A test bench for every function of the VITURE SDK, with camera and hand tracking | `./lab.sh` |

---

# For developers

## How a movement of the head becomes a picture

```mermaid
flowchart TD
  G["Glasses"] -- "USB: 120 poses a second" --> B["Bridge: viture_bridge.py"]
  B -- "WebSocket, port 8765" --> P["Pilot: where are body and head?"]
  K["Keys"] --> P
  P --> M
  subgraph M["One moment of the world: three refreshes"]
    direction LR
    S["Move the world"] --> L["Draw the left eye"] --> R["Draw the right eye"]
  end
  M --> F["Finished pair of pictures"]
  P -- "newest pose" --> F
  F -- "at every refresh, turned to where the head points now" --> D["Display: 3840 x 1200, 60 Hz"]
```

Drawing a moment of the world for both eyes takes longer than the display waits. So one moment is spread over three refreshes, about 20 times a second, and in between the last finished pair is turned to follow the head. That is the most important idea in this code: **the world may be slow, but the answer to a movement of the head may not.**

Four rules follow from it, and most of the code is easier to understand with them in mind:

- **No long pieces of work.** Anything that takes more than a few milliseconds is cut into pieces that fit between two pictures.
- **Nothing sticks to the display.** Paper grain, dots or dark corners look good on a page. In glasses they float in front of the world.
- **Both eyes see the same moment**, with the same shadows and the same list of what is visible.
- **The game never sees a key.** It only knows wishes such as *use* or *turn left*, so that a gamepad or hands can be added.

## Where things are

```
viture-web3d/bridge/   Python: poses from the SDK to a WebSocket, serves the page, keeps the journal
viture-web3d/web/      xr.js: the browser's side of the bridge, and the alignment of the two pictures
reverie/luma/          pilot.ts: body and head · schedule.ts: how large the pictures may be
worlds/lib/            the library: programs that write plants, animals, land and light (its README lists every file)
worlds/luma/           the game
  world.ts             the page: loop, keys, camera, journal, menu
  eyes.js              two eyes: what is visible, late rotation of finished pictures
  turns.ts             which job runs at which refresh
  input.ts             devices → wishes
  valley.js            the long world as functions of one number: how far along the way
  cast.js              who stands where on the way
  vast.js              only the surroundings of the wearer exist
  story.ts             the story as rules, without any graphics
  regions.js, six.ts   the six small lands
  looks.js             the eight looks
  window.ts            what is different without glasses: the mouse, the title, one picture
  sound.ts             all sound, made from tones and noise
worlds/test/           tests and measuring tools (each file says at its top what it is for)
ttmp/                  design documents and diaries, one folder for each piece of work
```

## Build and test

In `worlds/`:

```sh
pnpm install --frozen-lockfile
pnpm run build                    # into web/build, for the glasses
pnpm run build:page               # one file for a browser, dist/the-long-waking.html
pnpm test                         # types and rules, a few seconds, no browser
```

These open Chrome and draw on the real graphics chip:

```sh
node test/eyes.mjs                # does each eye get the right picture?
node test/release.mjs             # is graphics memory given back?
node test/pixels.mjs              # does a change to the library leave its pictures as they were?
node test/page.mjs                # play through the six lands
node test/journey.mjs web 0 600   # walk a part of the long way, in meters
node test/lend.mjs 520            # the right eye taken from the left one: still right, and how much faster?
node test/window.mjs              # play the single web page, from the disk
```

There are no automatic checks on GitHub yet, so please run them before you open a pull request.

**When you measure speed**, let the old and the new version take turns (`test/versus.mjs`). Two measurements one after the other differ by more than most changes.

## Things to try first

**A new look.** A look is a few lines in [`worlds/luma/looks.js`](worlds/luma/looks.js): paper, pen and plates. This is *night*, white ink on nothing:

```js
night: press('Night manga').gap(5).tones(TIED)
  .paper('#000000', { tooth: 0, corners: 0 })
  .pen(pen(1.5, .8))
  .plate('#e9f0f4', ({ measured, tone, sky, edge }) => tone(measured.ramp(-.6, 3).times(.6)).times(sky.flip()).over(edge.times(.9)))
  .spot('flower'),
```

**A new device.** Implement two functions and add the device to the list in `world.ts`:

```ts
interface Device {
  walk():Walk          // where to go at this moment: ahead, aside, fast
  acts():Act[]         // what was asked for since the last time: 'use', 'left', 'menu' …
}
```

**Something new along the way.** `PLACES` in [`worlds/luma/cast.js`](worlds/luma/cast.js) lists what stands where, in meters along the way. What one can read about it is in `guide.js`.

**A scene of your own.** The library also works without the game. A scene is a program:

```js
show(part('valley')
  .emit(kit.arch({ span: 17, height: 9.5 }), points([[0.6, -9, 6]]))
  .emit(kit.lantern({ drop: [1, 3] }), over('arch', 18, { face: 'down', above: 5.5 }))
  .emit(kit.fiddlehead().where(({ at }) => Math.hypot(at.x, at.z) > 3), scatter(160, { radius: 14, apart: 0.7 })))
```

`worlds/scenes/` holds four complete ones.

**New pictures for this page.** `node test/pictures.mjs web ../docs/pictures` takes all of them again, and a name at the end takes only that one.

## Read more

Each piece of work has a guide that explains it from the beginning, and a diary that also tells what went wrong.

| Guide | About |
|---|---|
| [From USB head pose to stereo pixels](ttmp/2026/12/17/LUMA-001--run-web-3d-on-luma-ultra-under-linux/design-doc/02-from-usb-head-pose-to-stereo-pixels-on-linux.md) | the bridge and the SDK |
| [Worlds on the Luma Ultra](ttmp/2026/12/23/LUMA-006--a-vr-world-on-programs-that-write-worlds/design-doc/01-worlds-on-the-luma-ultra-intern-guide.md) | the library, two eyes, and speed |
| [The long world](ttmp/2026/12/23/LUMA-007--one-long-world-a-planned-journey-with-a-story/design-doc/01-the-long-world-map-engine-story-sound-and-tests.md) | map, story, sound and tests. **It gives the story away, so walk first** |

## Good to know

- **State:** a personal project that runs on one laptop (Intel i7-1165G7 with Iris Xe graphics) with one pair of glasses. Expect rough edges elsewhere.
- **Missing so far:** gamepad and hands in the game, Wayland, other models of glasses.
- **Not affiliated with VITURE.** Their SDK has its own license and is not included.
- **License:** [MIT](LICENSE). Parts of others keep their own: Three.js (MIT, [notice](worlds/licenses/three.txt)), compiler-toolkit (MIT, see [`worlds/SOURCE.md`](worlds/SOURCE.md)), and the fonts DM Sans and DM Mono inside [`reverie/`](reverie) (SIL Open Font License, in `reverie/src/shell.html`).
