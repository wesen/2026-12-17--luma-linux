---
Title: The long world - map, engine, story, sound and tests
Ticket: LUMA-007
Status: active
Topics:
    - rendering
    - stereoscopy
DocType: design-doc
Intent: long-term
Owners: []
RelatedFiles:
    - Path: repo://worlds/luma/cast.js
      Note: Who and what lives where
    - Path: repo://worlds/luma/long.ts
      Note: The long world as a land of the page
    - Path: repo://worlds/luma/sound.ts
      Note: The sound
    - Path: repo://worlds/luma/story.ts
      Note: The rules of the story
    - Path: repo://worlds/luma/valley.js
      Note: The map
    - Path: repo://worlds/luma/vast.js
      Note: The engine
ExternalSources: []
Summary: How the long world is planned, grown, drawn, told, heard and tested, and where to change it.
LastUpdated: 2026-12-24T01:00:53.686293083-05:00
WhatFor: Continuing the long world of the VR game.
WhenToUse: Before changing worlds/luma/valley.js, vast.js, cast.js, story.ts, long.ts or sound.ts.
---

# The long world: map, engine, story, sound and tests

## 1. What was asked, and what this is

The request was: "ok, i want a huge planned out world then, with narrative, with emotion, with contrast, with interest, alive, breathing, fully awakened to the beauty of it all". An earlier message sets the limits: the wearer wants to "run around biomes and take photos and notes or so. not really solve puzzles".

The result is one continuous valley with a way of 3,670 m through twelve parts. A walk along it begins before dawn and ends at sunrise by the sea. At 1.4 m/s it takes 44 minutes without a stop. Nothing has to be solved, nothing can be lost, and one can turn around, leave the way, or start at any part. The six small lands of LUMA-006 are still there (`./luma.sh --six`, or the last row of the menu).

Read the guide of LUMA-006 first. It explains the glasses, the two eyes, the late turn of finished pictures, and the loop of the page. This document covers only what the long world adds.

## 2. The parts and their files

| File in `worlds/luma/` | What it decides | Draws? |
|---|---|---|
| `valley.js` | Where the way runs, how high the ground is, light, air and hour at every place | no |
| `cast.js` | Which plants grow where, the single things, the places with animals, the eleven notes | no |
| `vast.js` | How plants are welded into one surface, which land exists, what is drawn in which form | yes |
| `story.ts` | What happens, as rules with a clock | no |
| `long.ts` | Puts the four above together and offers them to the page as a `Land` | a little |
| `sound.ts` | What one hears | no |
| `lettering.ts` | Large letters over the way | yes |
| `realm.ts` | The interface between a world and the page (`Realm`, `Land`) | no |
| `six.ts`, `regions.js` | The six small lands behind the same interface | yes |
| `world.ts` | The page: keys, menu, camera, notes, journal, loop, loading | yes |

```mermaid
flowchart LR
  V[valley.js<br/>way, heights, sky] --> G[vast.js<br/>ground, plants, places]
  C[cast.js<br/>who and what lives where] --> G
  V --> S[story.ts<br/>rules]
  S --> L[long.ts<br/>one Land]
  G --> L
  L --> W[world.ts<br/>the page]
  L --> A[sound.ts]
  A --> W
```

Four of these files draw nothing. That is deliberate: the map, the cast and the story can be tested without a browser in about a second.

## 3. The map

### 3.1 The way

`CHAPTERS` in `valley.js` is a list of twelve parts. Each has a middle in meters, a width, the height of the valley's walls, the size of the hills, a palette, an hour, a sun, mist, and a value `loud` between 0 and 1. A smooth curve runs through the twelve middles and is stored as one point every 2 m. Two functions translate between the map and the way:

- `wayAt(meters)` gives `{x, z, turn, part}`. `part` is a number such as 2.4: four tenths of the way from the middle of part 2 to the middle of part 3.
- `toWay(x, z)` gives `{far, side, meters, part}` for the nearest point of the way. A list of candidates per square of 32 m keeps this fast.

Everything that changes along the way is a function of `part`: `skyAt`, `landsAt`, `trailAt`, `wideAt`, `printsAt`. Each value stays constant for 30% of the distance after a middle, changes over the next 40%, and stays constant again. The hour follows the place and not a clock, so nobody has to hurry.

### 3.2 Heights

`planned(x, z)` is the plan: low ground, hills whose size depends on the part, a flat lane along the way, walls at the edge, and the sea behind the last part. `Heights` evaluates the plan on a grid of 1 m, in squares of 32 m, when somebody asks, and keeps at most 700 squares. The drawn ground, the feet, the plants, the animals and the sound all read the same grid, with the same two triangles per cell. If one of them used the plan directly, feet would stand a few centimeters above or below the drawn ground.

## 4. The engine

The renderer of the library draws a scene of at most a few hundred meters that exists as a whole. `Vast` in `vast.js` extends it so that only the surroundings exist.

### 4.1 Plants are welded once, in three forms

In the library a tree is a graph of parts, and each part is a surface that is drawn separately. `weld()` compiles the graph of one plant, copies all its surfaces into one buffer, and writes color, glow and sway into every corner. A plant is then one surface, and all plants of one kind and form on screen are one order to the graphics chip.

Each plant has three forms: near, far and distant. The far form is used beyond 1.1 r + 7 m (0.8 r + 7 m for the largest tree) and the distant one beyond 2.6 r + 18 m, where r is the plant's radius. The simple forms follow five rules, in this order:

1. The frame stays whole: stems, branches, whatever carries a piece of its own kind, and whatever is larger than 30% of the plant.
2. Pieces too small to be seen become fewer and larger. A piece that is `need` times too small survives with probability 1/need² and grows by `need`, so the covered area stays the same.
3. Corners that share a cell of a grid become one. The cell is about the size of one dot of the display at that distance. If a piece loses more than 40% of its area, its cell is made smaller, because thin leaves would vanish otherwise.
4. Over the limit of triangles, first the groups go that cover less than 5% of the plant, such as thorns. Then a share of the rest goes, and the others grow, but at least 35% stay. What shines keeps at least half.
5. Whatever sits on a removed piece goes with it.

`node test/forms.mjs folder kind…` draws the three forms side by side.

After welding, the graph of the plant must not be kept. Each piece refers to its neighbors, so a single stored piece holds the whole graph in memory, and every cleanup of the browser has to visit all of it. `weld()` therefore stores only the three color values of each piece (`from` in a body), which is all that `inksOf()` needs for another palette. `test/memory.mjs` fails if more than 100 MB of objects are kept.

### 4.2 Plants are placed by dice that always fall the same way

`Scenery.look()` lists the squares that should exist around the wearer: small plants up to 44 m, middle ones up to 95 m, large ones up to 190 m. `Scenery.plant()` fills one square. Its dice are seeded with the part, the row of the table and the square, so a place always looks the same, however one gets there. Work is done in slices of a few milliseconds in the time that is left after a picture.

### 4.3 The ground

Tiles of 32 m with cells of 1 m reach to 62 m, and tiles of 128 m with cells of 4 m to 250 m. The ground shader mixes the palettes of the two lands that meet, and draws the trail, old footprints, and the wearer's last steps, which glow in the dark.

### 4.4 Places sleep

Animals, landmarks and scenes are compiled graphs of the library and cost time in every step. Each of the 36 places in `PLACES` sleeps until the wearer is near enough to see it.

## 5. The story

`Story.step(now)` receives where the wearer is and returns what happens: `{tone, title, text, at}`. The page shows titles as letters over the way, and `Sound.play` plays the tone.

```mermaid
stateDiagram-v2
  [*] --> asleep
  asleep --> leads: somebody comes near, looks at it, or waits
  leads --> out: the tall one bends over the lamp (near 2,640 m)
  out --> again: 2,924 m
  again --> morning: 3,618 m
```

- **asleep, leads:** a small animal with a lamp wakes up and comes along. It runs ahead, waits, looks back, and follows whoever leaves the way.
- **out:** in the dark it runs up to a tall figure that cannot bear lights. The lamp goes out. All music stops, the ground glows under each step, and every step plays the next note of the theme.
- **again:** it is there again, and 900 others rise out of the grass. The title "You were never alone." waits until that has happened.
- **morning:** the round hill that has been on the horizon since the morning opens its eyes. Until then its label says "A round hill".

`Story.place(meters)` puts the story into the state that belongs to a place, so one can start anywhere. The scene in the dark goes on by itself for whoever stands still and watches.

## 6. Sound

`Sound` makes everything from tones and noise with the Web Audio interface. There are no recordings. Each part has a row in `MOODS`: two chords and the strength of pads, single notes, wind, water, crickets and birds. Voices of animals and landmarks come from their direction. One theme (sol, la, do, mi) goes through the journey. The class accepts any audio context, so `test/sound.mjs` renders the whole journey into a file and checks the levels.

## 7. How to change things

- **Another plant:** add a kind to `KINDS` in `cast.js`, a row to `TABLE`, and a page to `guide.js`. Look at it with `test/forms.mjs`.
- **Another scene:** add a place to `PLACES` with `add` or `live_`. Give it a `room`, or plants will grow in it.
- **Another event:** add a mark to `MARKS` and a rule to `Story`, then a test to `test/story.test.ts`.
- **Another part of the way:** add it to `CHAPTERS`. Marks are tied to the names of parts, places to `M.<part>` or to meters, so check both.

Two traps. The renderer looks at every direct child of `stage.copies`, so no groups may be put there. And the names `held`, `ground`, `steps`, `held_`, `eyes`, `both` and `tiny` on the stage belong to the library.

## 8. Tests

| Command in `worlds/` | What it checks |
|---|---|
| `node --test test/*.test.ts` | Way, heights, story, rules of wandering, input. No browser |
| `node test/journey.mjs web 0 1250` | A part of the way in the page: land keeps up, story in order. Three parts can run at once |
| `node test/journey.mjs web note` | A note and the remembered place after the page is opened again |
| `node test/visit.mjs web folder 2612:w8,!a` | Goes to a place, walks, takes pictures, shows the speed. `STILL=1` holds the head still |
| `node test/costs.mjs 860 520` | Time of the graphics chip per pass at places of the way |
| `node test/hitches.mjs web 1490 660` | Names the functions behind every pause while somebody walks. `PACE=4.2` runs |
| `node test/versus.mjs old new 1322` | Which of two versions is faster. Both are open and walk in alternation, so other programs slow down both |
| `node test/memory.mjs web 30` | What is kept in memory, and how long the browser's cleanups stop everything. `WHERE=1` shows by whom |
| `node test/forms.mjs folder elder fern` | The three forms of a plant |
| `node test/sound.mjs folder` | Renders the sound into a file and checks its levels |
| `node test/page.mjs folder ink web` | The six small lands |
| `node test/pixels.mjs` | The book's scenes still look the same with the changed library |

To compare the speed of two versions, build the old one into another folder and use `versus.mjs`. Two things do not work. The pictures per second cannot exceed 60, so they hide what is gained. And whole runs one after the other differ more by what else the computer does than by most changes: at 990 m the share of late pictures was between 1% and 48% in one version, and between 5% and 54% in the other. For the graphics chip alone, compare the times of `costs.mjs`.

## 9. What is open

- Nobody has worn the long world, and nobody has heard it. Everything was checked with a simulated head and by measuring sound levels.
- The page takes 11 to 16 seconds to prepare the world. A title is shown during that time.
- All speeds were measured without the tracking software, which needs one and a half to two processor cores.
- Gamepad and hands are designed in LUMA-006 and not built.
