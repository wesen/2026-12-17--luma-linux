# The long walk, path traced

A test of the look. Two places of the long world, with their real plants, animals and colours, lit by light that is followed through the scene. There are three versions of each: as the page draws it today, path traced, and a comic whose strokes answer to the traced light.

```
./setup.sh                                     once: fetches a shader compiler, Vulkan headers and Chrome into .deps/. Installs nothing
node export.mjs --name flower --at 3018 --turn 25 --wide 62      writes down what stands around a place, and photographs it as it is today
./picture.sh flower 900 flower
./picture.sh thicket 900 thicket sun=9 glow=2.6 sky=2.4 mist=.012 exposure=1.3      (export: --name thicket --at 2872 --wide 62)
node show.mjs                                  shows them at http://127.0.0.1:8950/, and at /live one walks through the flower. node show.mjs 8950 lan: for other devices as well
./glasses.sh                                   the whole walk in the glasses, for both eyes. ./glasses.sh sim=1 window=1 needs no glasses. ./glasses.sh flower: only one place
```

- `export.mjs` reads the geometry out of the running page. `shader.mjs` takes the painting of surfaces, the sky and the pen out of `worlds/lib/stage.js`, so they are not written twice.
- `light.glsl` is how light moves, for both programs. `world.hpp` puts the scene on the graphics chip, for both programs.
- Pictures: `trace.comp` with `trace.cpp`, and `develop.cpp` makes a picture of the light.
- Walking: `live.comp` with `live.cpp`. One path for each pixel at half the size, DLSS Ray Reconstruction makes a clean and large picture of it, and then the pen draws on it. `show.mjs` carries the pictures to the browser and the steps of the visitor back. It runs only while somebody looks.
- Glasses: `walk.hpp` draws one eye or two, for `live.cpp` and `glasses.cpp`. `warp.comp` shows the newest pair at every refresh as it looks from where the head is by then.
- New here, and not in the page: grass, drifting spores, damp ground, mist, rounder leaves. `grass=0 motes=0 round=1` leaves the first two and the last one out.
- The wind is the one of the page: every copy leans as a whole, 0.7 ms for 250,000 of them. Water, clouds, spores and medusas move with the same clock. `wind=0` stops all but the water and the sky. In the glasses it ran for the first time on 30 December 2026. One can walk 32 meters from the start; beyond that the plants of the export are too simple.

## The light of a chapter

`./chapters.sh export` fetches one place from each of the twelve chapters. `./chapters.sh all out/all.png` draws them all next to the pictures of the page, and `./glasses.sh gorge` shows one in the glasses. There, N goes to the next chapter and B to the one before.

`chapters.txt` has one line of numbers for each chapter: how strong the sun is, how much light the sky sheds, how thick the mist is, and so on. The first lines of the file explain them. Change a number, draw that chapter again, and compare: `./chapters.sh gorge out/gorge.png`. Any number can also be tried without changing the file: `./chapters.sh gorge out/gorge.png 96 960 sun=9`. Where two chapters meet, their numbers are mixed, just as the page mixes their colours.

What the sky, the sun and the haze look like is taken from the page:

- The sky one sees is exactly the painted one. The light that it sheds is less colourful, because the painter's colours for the shade already have its hue.
- Sunlight shows the colours for the light, and everything else shows the colours for the shade.
- The haze in the distance is the page's own.
- In the forest, the page says where the sun comes through the crowns. The mist asks the same question, so shafts of light stand over the bright spots.
- A sun that stands lower than nine degrees lights the land from nine. Otherwise a hill on the horizon hides it.

## Walking from end to end

`./glasses.sh` walks through all twelve chapters, 3,670 meters, from the Hollow before dawn to the sunrise at the sea. `at=2900` begins at another place, `at=bloom` in a chapter, and `stroll=1.3` walks by itself. N and B jump to the next chapter and to the one before. Until everything there has been loaded, one sees the old place.

**Recorded: what never changes.** `node record.mjs` opens the page in eight browsers at once and writes every plant, thing, wall and piece of land into `scenes/walk/` (1.5 GB, about a minute). It goes along the trail in steps of 8 meters, and beside it in lines 55 meters apart, as far as one may walk. The page plants with the same dice each time, so a square is the same no matter who comes by. `sender.js` says what the messages in these files look like. When the page has changed, run it again. `--only limit` does only the quick part: the light along the trail, and where one may walk.

- `stream.hpp` reads the files. A thread of its own loads what comes near and drops what lies far behind. The painter only puts finished pieces into its table, between two pictures.
- `choose()` in `live.comp` picks one of three sizes for every plant by how far away it is, lets plants sink into the ground at the edge of what one sees, and thins the grass with the distance.
- `between` in `chapters.txt` says where the light goes from one chapter into the next.

**Alive: animals, Wick, sparks, and the story.** The page runs beside the walk in a browser that nobody sees (`living.mjs`, `life.js`). It draws nothing. 30 times in a second it moves everybody, and says which parts are somewhere else now. In return it hears where the visitor is. So Wick walks along, and the animals look at whoever comes. `living.hpp` listens, and `live()` in `stream.hpp` moves every part evenly between two messages, a twentieth of a second later than the page. Ten seconds after the start they wake up. `living=0` goes without, and then everything stands where the recording has it.

**Where one may walk.** `keep()` in `stream.hpp`. Trunks, roots, rocks, walls and animals push the visitor aside. Beyond the edge that the page has, one may go on as long as the ground is not steeper than 40 degrees and the trail not farther than 100 meters away. Deep water stops everybody.

**Footsteps** wake the small white flowers in the Dark, and stay for a while in snow and sand (`step()` in `stream.hpp`).

For tests: `still=1` holds the simulated head still, `turn=90` looks to the left, `aside=10` begins ten meters to the right of the trail, `forward=2` walks straight ahead, and `tour=60` jumps along the trail and keeps a picture at every stop, up to `to=`. With `LIVING_SAY=1` in front, the page says what it thinks.

## The gallery

`node gallery.mjs` draws the places in `gallery.json` into `out/gallery/`, each with and without ink. `node gallery.mjs 700 2560` does it finer, and `node gallery.mjs 700 2560 heart` only for one. `node show.mjs 8950 lan` shows them at `/gallery`, also to other devices on the same network. A new place has to be fetched first, for example `node export.mjs --name heart --at 1500 --pitch 6 --wide 64`.

## In the glasses

VITURE Luma Ultra on a USB-C port of the laptop. Linux gives their USB connection to root only, and without it there is no head tracking and no picture for each eye. Once, in a terminal:

```
sudo sh allow-glasses.sh
```

If `./glasses.sh` still says that it may not open them, unplug them and plug them in again. The script says how to take it back.

The keys go to a small window on the laptop that shows what the left eye sees: click it once. W A S D walk in the direction one looks, Shift is faster, the arrows left and right turn by 30°, R makes this direction straight ahead, I turns the ink off and on, P keeps a picture in `out/`, Esc ends. If the world lags behind a fast turn, press ] a few times, and [ if it runs ahead.

Every two seconds the program writes a line. *late*: refreshes that came too late, each one is a small jerk. *Shown … from the aim*: how far the moment in which a pair is seen is from the moment for which the head was guessed. It should be below 1 ms. The library in `.deps/viture` belongs to VITURE, has its own licence, and is not part of this repository.

## How fast

30 December 2026, on the RTX Spark laptop with the 5 A charger, one eye, 1920 x 1200, the flower, while walking: light 6.1 ms, DLSS 2.9 ms, pen and glare 2.2 ms. The browser received 83 pictures in a second.

Both eyes in the glasses, with nothing else on the chip: 41 to 49 pairs in a second (light 8 to 11, DLSS 6, pen and glare 5 to 7 ms). The display is answered at each of its 60 refreshes.

Suspected to be expensive: the pictures work out their noise anew for every bounce (walking takes it from a table, as the page does), and the mist is searched in 14 steps for each path that ends in it.

The whole walk with its animals, in a window on the laptop: 18 to 49 pairs in a second when one stands still, slowest in the Night Bloom, the forest and the Hollow. The memory grows on a long walk, since forms of plants are never dropped: 13 GB on the graphics chip after 3.4 kilometers.
