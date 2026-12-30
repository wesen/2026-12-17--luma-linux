# Ninety-Nine: how to build in the valley

This page is for whoever changes something in the finished valley: a district, somebody who lives there, a sound, the ending. [`README.md`](README.md) says how to draw for it, [the art guidebook](../../docs/ninety-nine-guidebook.md) says what looks right and why, and [`plan.md`](plan.md) says what every district is about. This page says how to look at the valley, which rules one breaks without noticing, and what to run before you say "done".

All commands are run from `worlds/`. What needs a browser runs on another computer: `studio/far.sh` mirrors this folder there, runs the tool, and brings the pictures back when it is finished. Its first argument is the tool, and the second one is a new folder below `../tmp`.

## See your change

The game is packed into a library before a browser can show it. So after every change:

```sh
python3 collection/import.py --nine
studio/far.sh studio/night.mjs ../tmp/try 1 --hour 22 4,168:0 38.67,144.6:0
```

`1` is the night. `4,168:0` is a place: 4 meters to the east, 168 to the south, and one looks to the north. 90 is west, 180 south, -90 east. The two places here are the platform and the free ring in the rice field.

| You want to | Use |
| --- | --- |
| see a place as with the glasses, but with one eye | `studio/night.mjs`. Hour 22 is the white night. For faces take `--wide 2200` |
| see something that moves | `--film 8:2` takes eight pictures, two seconds apart |
| not wait for something | `--now stayed=1` puts somebody into every free place. `last=1` brings the last train back, and `ride=64` is one who has sat in it for 64 seconds. `earlier=40` fills forty other nights with people, for the white plain, and `earlier=each` puts one of every kind there. Nothing of this is stored. Several of them: `--now 'last=1;stayed=1;ride=64'` |
| look out of the last train, at a moment that you choose | `studio/seat.mjs`. `night5:earlier=4,stands=9.5` is the plain in night 5, nine and a half seconds after the train has stopped. Time stands still in it, so two pictures of the same moment are the same point by point. After a change that nobody should see, compare them: `compare -metric AE before.png after.png null:` says 0 |
| know a number while you look | `--tell 'now.ride?.glide'` writes it next to every picture |
| see the page as a player without glasses does | `studio/play.mjs`. `--keys KeyW:4` walks, `--size 0` is the lowest quality |
| know which object one sees at a point | `studio/whatis.mjs ../tmp/what 1 23.8,-1.4:20 720,450`. The last two numbers are a point of the picture, which is 1440 wide and 900 high |
| hear a place | `studio/hear-nine.mjs`, and `studio/heard.py` draws what came out. With `--now tells=1` the one wrong sound of the district comes at once |
| walk in it with the glasses | `./luma.sh --ninety-nine=night-1` |
| have the page as files, for any web server | `nine/ship.sh <empty folder>` |

## The rules that one breaks without noticing

### Whoever stays

1. **Nobody may be seen coming.** Somebody who appears, or who is suddenly nearer, asks `unseen(x, y, z, r)` first (`wake.js`). `seenAt` is not enough: it ends at 95 meters, where the fog of the old black valley ended. On white paper somebody is a black stroke at the other end of the valley.
2. **Every district tells the ending who can stay in it.** `staysAt` does it by itself. If a district has rules of its own, it calls `knows(world, key, …)` (`stays.js`): `size`, `thing` and `measure` for somebody who stands or sits, `own` for whoever is something else, and `at` and `facing` for the place itself. Without this call he is missing on the plain, and no message says so. How he looks (`measure`, `pose`, `size`, `thing`, `own`) is said only once, with `looksLike(key, …)`, because he also stands on the plain in nights in which his district does not exist.
3. **A night remembers only its own.** The list lies in the browser under `ninety-nine-stays`, one entry for each night. In one place they all meet: on the white plain, farther out, stand those from all the other nights (`earlier.js`). Each of them has his spot for good, a column for his night and a row for his district. So nobody may change `APART` or the order of `ROWS` later, and a new district gets the row behind the last one.

### Black, white and gray

4. **Whatever is black far away is somebody.** Things fade to gray with the distance, and people never do. So a black thing far away is a lie. The only exception is the Heap, which is black at every distance.
5. **The print knows the ground by its number.** Everything that is drawn has a number between 0 and 1, and an outline is drawn where two numbers meet. The ground is .021 and the water .013. A thing that gets one of these is printed like ground or like water: it loses its outline and its white. Plants draw `.05 + .9 * chance`. Whatever has become smaller than a line gets .021 on purpose (`unlined` in `planted.js`).
6. **A crowd has one color.** Leaves that belong together (`together` in `pieces.js`) may leave one by one when they are far away, and the others grow. If two colors are in one crowd, the wrong color grows. A thick crowd of leaves also gets a smooth body in its middle. Whatever is built must not have one, or a flight of stairs becomes a wall.
7. **`along` is also the wind.** The number that says how far along a leaf or a stem a corner is also says how much the wind bends it there. Whoever uses it for a pattern bends the stem.
8. **During the last ride red is printed as yellow** (`dark.gilded`). A red thing on the plain is a yellow one. That is why the gate there is black.
9. **A stroke in a face is never thinner than the pen.** If it would be, it is left out. So the same face has fewer lines from far away, and never gray ones.

### People

10. **One measure, and very wrong.** Everything else about somebody is ordinary: the coat is buttoned, and the shoes stand side by side.
11. **Nobody may look dead.** No line around a throat, no neck that ends under the chin, nobody who hangs. A long neck starts without the short piece of neck that every head brings along (`stump: 0`), or there is a band under the chin that looks like a cut.
12. **A tube that turns needs a direction that never lies along it.** A long neck goes up, over and down again. If it takes the same "sideways" for all of it, there is a crease where the two directions meet (`wayOn` in `climb.js`).
13. **Hide something with its size,** `live(() => .0001)`, and not by turning it away. Both sides of everything are drawn.

### The plan of a night

14. **Every browser has to see the same valley.** Whatever takes part in the planning writes `Math.pow(a, b)` and never `a ** b`, except for a square. The game replaces the functions of `Math` with its own (`samemath.js`), and nobody can replace `**`.
15. **Whoever changes the layout, the station, the gates or anything solid judges all nights again.** Otherwise somebody stands in a wall in night 58. `studio/far.sh studio/judge.mjs ../tmp/judged 1 99 16` takes some minutes. A night that is not good gets another shape in `valleys.js`.
16. **Not every district is in every night.** The Heap, the Combed Wood, the Last Stop and the School always are. The Throat is only in the first one, and the others are in 64 to 87 of the 99.

### Sound

17. **One thing at a time, and then nothing but rain for a while.** Every district has one ordinary sound, and only its time is wrong (`onewrong.js`). Nobody screams, and there is no music that says what to feel.

## When something looks wrong

| You see | It is probably | Look at |
| --- | --- | --- |
| a thing without an outline, or a gray puddle | its number is that of the ground | rule 5 |
| a white slope or a black lump where stairs should be | a smooth body in a crowd of boards | rule 6 |
| flowers that do not sit on their stems | `along` was used for a pattern | rule 7 |
| a row of short black strokes on a bent neck, like teeth | the lines of the skin belong to a neck that is straight. Take `marks: 'plain'` for a long one, and `stump: 0` for its head | `necks.js` |
| something of night 1 is missing in another night, or it stands on a cliff there | it has a fixed spot, and in that night the ground there is different. Look for the nearest spot that is level and dry, as `endOf` does it, and leave the spot of night 1 as it is | `combed.js`, `village.js` |
| the whole picture is black for one step | your eyes have gone through a girder, a leg of a footbridge or a wall. `node checks/inside.mjs 3 3 more` names it for night 3 | `span` and `trestle` in `footways.js` leave out what stands in the way |
| nobody, where somebody should stand | he waits until you look away, or `--now stayed=1` is missing | rule 1 |
| your change does not show | the library is old | `python3 collection/import.py --nine` |
| three guesses, and all of them wrong | stop guessing. Let `whatis.mjs` name the object. Or change the last line of the print in `ninetynine.js` for one run, so that it shows its own numbers instead of the color, and put it back afterwards | |

## Before you say "done"

These need no browser. Run those that belong to what you have changed, from `worlds/nine/game`:

| Program | What it asks | Takes about |
| --- | --- | --- |
| `node checks/ninetynine.mjs` | Would the graphics card take the programs of the print? | 1 s |
| `node checks/wares.mjs` | Is every thing well made, with every operation? | 11 s |
| `node checks/corridor.mjs` | Does the corridor of the School still do what it should, and does nothing change before one's eyes? | 7 s |
| `node checks/thousand.mjs` | Do the small ones always stand between you and the tall one? | 14 s |
| `node checks/feet.mjs` | Can one walk everywhere? | 19 s |
| `node checks/earlier.mjs` | Do those from the other nights stand on the white plain, each always in the same spot? Do their heads turn round once, before the last light goes out? And does a broken storage give nobody? | 4 s |
| `node checks/sounds.mjs 1 3` | Does every district have its sound, and can one hear it from the ways? | 3 s for each night |
| `node checks/inside.mjs 1 12 more` | Is one's eye ever inside of something? It asks every 20 centimeters along all ways. With `high=1.1` it asks the same for the chest | 12 s for each night |
| `node checks/shapes.mjs 29 95` | Which shapes of valley are good for these nights, by all of these questions at once? | 2 min for each night |
| `node checks/samemath.mjs` | Do the game's own functions still say what those of Node say? | 2 s |

And these open the finished page, as a player does. From `worlds/`:

| Program | What it does |
| --- | --- |
| `studio/far.sh nine/game/checks/page.mjs ../tmp/page` | opens it in Chrome and Firefox, takes the train, and walks |
| `studio/far.sh nine/game/checks/phone.mjs ../tmp/phone android` | opens it on a phone, walks with the ring, looks around, opens the map and the settings, and turns the phone on its side. `iphone` does the same in WebKit, which is what Safari is made of. `slow=4` is a phone with a slow processor |
| `studio/far.sh nine/game/checks/stays.mjs ../tmp/stays` | stays in the ring in the rice field, comes back on another day, and looks into the next night |
| `studio/far.sh nine/game/checks/everyplace.mjs ../tmp/every` | walks to the free place of every district, stays there, and then takes the last train past all of them. With a name at the end, such as `1 fen`, only this one. About three and a half minutes |

You see one night, and there are 99 of them. When something has moved that is solid, or that stands on the ground, ask all of them. From `worlds/`, about two minutes each:

| Program | What it asks |
| --- | --- |
| `studio/far.sh nine/game/checks/freeplaces.mjs ../tmp/free 1 99` | Is there a free place in every district, does one get there on foot, and does the ending know who stays there? |
| `studio/far.sh studio/judge.mjs ../tmp/judged 1 99 14` | Is the station good, and can one walk along all ways, there and back? |

`checks/atlas.mjs` belongs to an older valley and fails. That is known, and it says nothing about your change.

A program finds only what somebody has asked it. So at the end look at the place yourself, from far away, from a few steps and from close by. Then write one line into [`log.md`](log.md): what was wrong, and how one can tell.

## Put it online

The page has a folder of its own on GitHub Pages, `ninety-nine/`, next to the first game. Only the owner of the project decides when something goes there. From `worlds/`:

| Command | What it does |
| --- | --- |
| `nine/ship.sh ../tmp/<new folder>` | makes the page. Any web server on this computer can show it |
| `nine/online.sh` | makes the page and says what would change online. Nothing leaves the computer |
| `nine/online.sh --push` | does the same, and then puts it online |

`share.jpg` is the picture that people see beside a link to it. `pages.sh` in the folder above publishes the first game, and it leaves this folder alone.
