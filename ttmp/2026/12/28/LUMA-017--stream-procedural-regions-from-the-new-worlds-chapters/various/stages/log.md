---
Title: Log of the rounds
Ticket: LUMA-017
Status: active
Topics:
    - webgl
DocType: reference
Intent: long-term
Owners: []
RelatedFiles: []
ExternalSources: []
Summary: "One paragraph of numbers for every round of work on First Light."
LastUpdated: 2026-12-28T15:09:35-05:00
WhatFor: ""
WhenToUse: ""
---

# Composing First Light: the log of the pictures

Every round has a folder here. The same viewpoints are photographed each time (`scripts/03-walk.mjs`), so that one spot can be compared through all rounds.
A name such as `186_180` means: at 186 m, turned by 180 degrees. All pictures are 1280 x 800, one eye, 85 degrees, as in the window.

## 00 Before (branch luma-018-visits-shared-library, a2708f8)

What I see, before changing anything:

- The gate at 164 m stands in plain sight from 96 m on. Nothing is hidden, so nothing is revealed.
- Plants and stones are spread evenly over the floor and the walls. No groups, no empty ground on purpose, nothing close to the eye.
- The rock is lit evenly. The chapter is called First Light, and its words are "The stone is still cold. The light is not."
- From 210 m to 310 m there is nothing to walk towards.
- There is no water, and no sign that anybody lives here.

## Reference: the scenes of the book

Each has one subject, a frame around it, plants in groups with empty ground between them, and light that points somewhere.

## 01 A floor of half the width (try-out, taken back)

Question: is the gate hidden at 96 m if the gorge is only half as wide? `wide: 8` -> `4`, nothing else.

- No. Half of the gate still shows at 96 m, and all of it at 120 m.
- The walls need `10 + .7 * wall` = 26.8 m to rise by 24 m (`planned()` in valley.js). With a narrow floor this becomes a half-pipe. Turf climbs up the sides, and the trail lies at the bottom of a trough.
- The trunks of the gate sink into the sides. The place of a model and the ground below it belong together.
- What I need: a second number, for how abruptly the side begins. And a gorge that is narrow in one place and wide in another, not one width for 240 m.

## 02 A composed ground, and the sun in the gate

- New file `luma/compose.js`: lists for floor, rooms, pools and light. `valley.js` shapes the land from them between 82 and 306 m. 4438 sample points elsewhere are identical.
- At 96 m there is a canyon. At 120 m the gate shows half of itself behind the rock. Good.
- The sun stands in the gate, but it is white on white. The sky of this palette is too light for anything to be brighter.
- The crown of the gate shows above the rock at 96 m. Leave it: a hint is not an answer.
- The cairn at 132 m stands in the strip of water. Move the water.
- Beyond 200 m the floor is empty, and shadows of plants are the best thing in it.

## 03 Colours of its own, coloured light, and hills that throw shade

- `lib/stage.js`: sunHue, shadeHue, dusk, halo, ridge, ridgeAt. All 0 by default, so nothing changes elsewhere.
- `luma/ridge.js`: the map of far shade, 128 x 128 cells of 2 m, one sweep. First time about 50 ms, afterwards 3 to 4 ms in Node for each 2 m of walking. To be measured in the browser.
- `luma/compose.js`: palette `First Light` and the moods cold, gate, basin.
- The sun may turn by 2.2 degrees for each meter at most (test). The first version had 2.88 between 56 and 96 m. Now it starts to turn at 20 m, where it is still dark.
- Works: the light on the rock at 96 and 120 m, the sun in the gate at 144 m.
- Does not work yet: the arch stands before the sun at 144 m. Shade is middle grey everywhere, nothing is dark. Large parts of the floor are empty.
- 226 m: far shade changes hardly anything there.

## 04 The basin: a pond, a tree, and a second gorge for the sun

- `07-plan.mjs @172` draws where the light falls for somebody who stands at 172 m. Geometry of the light can be tried without a picture.
- The side gorge begins at 236 m, points at -35 degrees (the sun of 226 to 236 m), 88 m long, 6.5 m wide on each side. First try pointed west: its end was given in meters along the bending way.
- Tree at 214 m, 15 m to the right. House at 196/28, jetty at 195/23. The arch goes from 208 to 256 m.
- Six colors for the crown: hardly any difference, because one sees its side away from the sun. New number `leafy`: the sun shines through crowns.
- 25 m was too high (cut off from everywhere), 19 m too small, 21 m it is. Seed 15 of six.
- `swap` for a kind: other names for colors at the corners of a model. The jungle's `deep` under every cloud of leaves becomes `flower`.
- To check: the crown changes from far to near form at about 30 m. Does it pop?

## 05 The pond mirrors

- `mirror: [[150, 0], [168, 1], [236, 1], [250, 0]]`, only while a pool is in view. Waves and streaks x 0.2 where it mirrors.
- Cost for both eyes at 1920 x 1200, in ms (yesterday / today): 96 m 32.8 / 35.9, 144 m 32.8 / 34.2, 180 m 31.5 / 40.5 (35.4 without the mirror), 200 m 31.8 / 40.4 (31.8), 226 m 28.8 / 38.5, 310 m 27.3 / 29.8.
- 226 m has to be looked into: the arch (78,600 triangles) now stands ahead there.
- The crown of the tree is not in the pond, seen from the way: it would have to appear 2 to 5 m before one's feet.

## 06 Planting by rules

- New file `luma/planting.js`: 13 kinds, each with a place of its own. `grove(x, z)` is how deep in a group a place lies, `limit(x, z)` how tall something may be there, `groundAt` (valley.js) what the ground is like.
- `views` in compose.js: 8 free lines of sight.
- `where` may answer with a number: how large the plant is at this place.
- `11-groups.mjs` draws the map with every plant that really stands there. It showed 1,663 plants on top of the rock that nobody sees. Ledges only up to 14 m behind the edge: 7,000 things become 5,337.
- `crisp`: a steep triangle is rock down to its lowest corner. No more green pyramids at the foot of the wall.
- Reeds: 0 at first, since the whole pond is a line of sight. Now they may be smaller there (`least` .4).

## 07 The narrow part

- `toWay().side` is +1 on the LEFT. `groundAt().off` had the wrong sign, so "the shaded side" was the sunny one.
- Single things can have `up` (meters above the ground) and `lean` (degrees). Kind `crossing`: cablelog 21 m, five hanging roots, three climbers. At 107 m, up 7.4, lean -7.
- `rim(m, side, high)` in cast.js finds the first edge of the wall above a height. Ivy: 12 small ones looked like scraps, 5 large ones (5.4 x 7 m, 24 strands) look like ivy.
- Pool at 136.5 to 147 m, 3 m to the left: r 1.5, bank 1.5 (was .8, its edge looked cut out). All pools mirror now, from 112 m on.
- 126 m: the sun in the gate and in the pool.
- Open: a sharp wedge of rock at the lower left of 126 m.

## 08 The dark gate, and the hidden net

- `OLDWOOD` in cast.js: slate>ridge, ridge>dark, stone>stain, stain>bark, far>stain, foam>slate, for the gate and the fallen tree. Compared with a darker `shade` for the whole mood: that one dims the walls too, and the trunks hardly change.
- The wedge at 126 m and the green pyramids of round 06 were the same fault: the coarse ground (4 m cells, .5 m lower) was drawn under the fine one (1 m) and stuck out of it at steep walls. `Ground.show()` now cuts it away, except for one cell at the border.
- `crisp` is gone again. It had only painted the fault in the color of stone.
- Left over: a few small green triangles at more than 62 m, for example at 226 m on the right.

## 09 The meadow

- `meadow(g)` in planting.js: 208 to 254 m, uneven edge, some holes. Kind `goldgrass` = feathergrass, 1300 on 1000 m2.
- `soft` for a kind: from 3 to 10 m the ink fades to a tenth (number .033 in the pass INK of lib/stage.js). Thin blades are thinner than their outlines; before that the meadow was brown.
- The look back from 240 m cost 85 ms for both eyes: the pond, 40 m away, drew everything twice. Now the mirror fades out from 20 to 30 m, leaves out small plants and takes simpler forms: 45 ms. At 200 m the mirror fell from 5.2 to 2.6 ms.
- `dice` for a row of the table. Before, a new row threw everything below it again.
- Cost now, both eyes, ms: 126 m 42.6, 180 m 41.6, 200 m 41.9, 226 m 38.7, 240 m back 45.2. Before the chapter: 29 to 33.

## 10 Somebody lives here

- `constrain` in long.ts: in composed land one goes back to the nearest edge of the floor (`beyond`), and everywhere else exactly as before. `12-stroll.mjs`: pond, house, tree and side gorge can be reached, walls still stop.
- `early one`: kit.neighbor, size 1.35, coral, at 195 m, 19.6 m to the right, on the jetty, looks at the sun (198 degrees). At 18.3 m the sail hid them from the gate.

## 11 All the way round

- `look.mjs --glasses` (52 degrees) and `around.mjs` (a strip of eight pictures of 45 degrees). The tools of this ticket are now in `worlds/studio/`.
- The crossing: 26 m long. Its left end is in the rock from 7.7 m on; it only looked as if it floated. Ivy over the joint. Ivy keeps its leaves (`LEAFY` .31).
- 190 m: the whole left half is empty. Next.

## 12 The shaded side

- `groves` in compose.js: where a group of plants has to be. [177.5, -12.5], [190.5, -13], [178.8, -8.4].
- Third pool at [181.5, -10.9] to [186, -10.5], r 2.9, bank 3.4. With r 2 and bank 1.7 the lawn hid it from the way.
- `two falls`: kit.fall from the ledge at 18 m to the one at 9 m, and from there into the pool. A thing with heights of its own at points([[0, 0]]) stands on the ground of (0, 0), which is 1.17 m high; subtract it.
- Spring with a red cup at 191 m, -8.6. Bench at 187 m, -6.4: it looks across to the tree.

## 13 The guidebook, and what we stop doing

- `docs/art-directors-guidebook.md`, first version: 19 rules, 11 recipes, a table of faults, all words. Pictures in `docs/pictures/guidebook/`.
- Speed is no topic until the place looks as it should (`AGENTS.md`). To look at later: the mirror at 126 m, the falls, the meadow.
- `planting.js` can now hold several chapters (`PLANTINGS`). Tried: four lines of `floor` turn the pasture between 440 and 560 m into a gorge.

## 14 The way out

- `sky` has a new line at 264 m: turn -39, high 20, mist .35. Before, the mist of the pond (.85) lasted until 403 m, and the exit lay in the shade.
- The wheel of the pasture (`village`, 530 m) is drawn from 400 m on, before from 151. It stands 23 degrees to the right on the map, where the rock opens behind the arch. The trail bends towards it.

## 15 to 20, in short

The long version with pictures is in the vault, `Workshop journal 2`, entries 5 to 12.

- 15 The first pass of three personas. 16 A number for emptiness. 17 From the beginning once more: biotopes along the whole walk. 18 The Dark. 19 The pasture gets a crest. 20 The second pass, and one file for each chapter.
- **Suspected to be slow, for later:** growing the squares takes most of the time of a picture (`weld()` a quarter of it, `toWay()` a tenth). Clouds ask for one more `fbm` for each lit dot. The mist asks for up to eight ponds for each dot. Loading time for visitors was never measured.
