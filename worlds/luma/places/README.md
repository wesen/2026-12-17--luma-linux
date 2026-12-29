# One file for each part of the way

Everything that an artist says about a chapter stands in one file: its land, its light, its plants, and the things in it. `basin.js` belongs to Where the Large Ones Lay Down, and so on. You need no other file. What you leave out follows from a few numbers that every chapter has.

[The art director's guidebook](../../../docs/art-directors-guidebook.md) says how to compose a place, and why. This page only explains the words. **All commands on it run in the folder `worlds/`.**

Before you take pictures, let a program look for mistakes. It also lists everything that stands in your chapter already:

```sh
node studio/check.mjs basin 2240 2400
```

## Two numbers for every place

`[meters along the way, meters to the right of it]`. The left side is below 0, so `[2290, -18]` lies 18 meters to the left. Directions are degrees on the map. For the sun, for `views` and for `rooms`, 0 is straight up on the map, and right is positive.

## A whole file

```js
export default {
  land: {
    from: 440, to: 560, fade: 25, ledges: 2, thick: .4,
    //        m   left right rise wall  low rough
    floor: [[ 440, 60,  60,  25,  10,  2,   1.5],
            [ 500,  6,   6,   8,  14,  1.2, .4],
            [ 560, 60,  60,  25,  10,  2,   1.5]],
    rooms:  [{ at: [500, 12], r: 14 }],
    pools:  [{ at: [[494, 14], [504, 16]], r: 4, deep: .9, bank: 4 }],
    mounds: [{ at: [530, -32], r: 36, flat: 14, high: 6 }],
    groves: [{ at: [480, -9], r: 5, deep: 1 }],
    open:   [{ at: [520, 0], r: 12, high: .5 }],
    views:  [{ from: [470, 0], to: [530, -32], wide: 5, high: .8 }],
  },
  light: {
    //      m    turn high power mist
    sky:   [[440, 'usual'], [500, -20, 12, 1, .8], [560, 'usual']],
    moods: [[440, 'usual'], [480, 'evening'], [520, 'evening'], [560, 'usual']],
    mirror: [[484, 0], [494, 1], [506, 1], [516, 0]],
  },
  moods: {
    evening: { of: 'Spore Reach', colors: { sky: '6f93cc', haze: 'ffb387' }, sunlight: [1.12, .86, .6], shade: [.72, .8, 1.02], dusk: ['8a86bf', .9], halo: [0, -.1], leafy: 1, hills: 1 },
  },
  plants: ({ book, kit, by, front, finds }) => book.meadow
    .bushes(...front())
    .herbs(kit.blooms(), { apart: .75, patches: 8, share: .25, name: 'blooms' }),
  things: [['oldbell', [512, 6, 30], { faces: 'way', size: 1.2, seen: 90, room: 1 }]],
  models: { oldbell: ({ kit }) => kit.oldbell({ size: .9 }) },
}
```

## `land`

| Word | What it means | Values that work | If it is too large |
| --- | --- | --- | --- |
| `from`, `to`, `fade` | Where your land begins and ends, and within how many meters it takes over | `fade` 15 to 30 | It never fully arrives |
| `floor` | A line for each important place. Between two lines the land goes over smoothly. | | |
| … `left`, `right` | How far the floor reaches | narrow 3 to 5, wide 12 to 20, in a forest 20 to 30 | It feels empty |
| … `rise` | Within how many meters the side goes up | wall 8, slope 20 | It is no longer a wall |
| … `wall` | How high the side goes. If it is less than half of `rise`, the side is a hill, and grass grows on it. | 13 to 25 | Nothing of the sky is left |
| … `low` | How high the floor lies above the water, which is at 0 everywhere. Below 0 the whole floor is flooded, the trail as well, and one wades through a mirror (`light.mirror`). | .6 to 1.5, on a crest 5 to 14, to wade -.15 to -.3 | Pools become deep holes |
| … `rough` | How high its bumps are | .3 to .8 | The horizon jumps while one walks |
| `ledges` | Steps in the rock. 3 if you do not say anything | 1 to 3 | It looks like stairs |
| `terraces` | The steps of `ledges` look as if somebody had dug them: this share of each step is flat, and the edges run straight | .5 to .7, with `ledges` 3 or 4 and a `wall` of 3 to 4 meters for each step | The walls between them get too steep for plants |
| `walls` | `true`: a wall of dry stone stands along the front of each step, from its foot to its upper edge, and hides the rock behind it. `.hanging(…, { on: 'rim' })` then hangs over its top stones, and nothing else grows on it | `true`, with `terraces` and `ledges` | It stands in front of the land where there are no steps |
| `thick` | How thick plants stand *between* the groups. In a grove it is always 1. | .3 if you do not say it. A meadow has 1. | There are no gaps |
| `rooms` | Room beside the way: `at`, `r`. With `turn` and `long`, a side gorge that leads in one direction. This `turn` is a direction on the map and not an angle to the trail: `node studio/sky.mjs 2612` says that the trail goes towards -81 there, so -140 leads away to the left, and -20 to the right. The same holds for `views` and `mounds`. | `r` 6 to 23 | The walls no longer hold the place |
| `pools` | Still water from one place to another: `at` two places, `r` to each side, `deep`, and `bank`, the width of the shore | `r` 3 to 8, `deep` .8 to 1.3, `bank` 4 | There is more shore than water |
| `mounds` | Round hills: `at`, `r`, `high`, and `flat`, how wide the top is. With `turn` and `long` it is a long one that lies in this direction, such as a drift of snow or a dune | `high` a sixth of `r` | It looks like a heap |
| `groves` | Here there has to be a group of plants. `deep: 1`: tall ones may stand in its middle. | `r` 3 to 7 | It becomes a wall of plants |
| `open` | A clearing: nothing that grows here is taller than `high`, and the sun reaches the ground whole | `r` 8 to 18 | It looks forgotten |
| `views` | Free lines of sight: `from`, then `to` or `turn` and `long`. Within `wide` meters of it, nothing is taller than `high`. | `wide` 2 to 9, `high` .3 to 1 | The place becomes bare |
| `boards` | Here the trail is a walk of boards: `[[3444, 3559, .9]]` is from where, to where, and how many of them are still there. Sand drifts over them. Good on dunes and in a marsh. For a path of stones, see `chapter.paved` | share .7 to .95 | |
| `grows` | What grows where, if the chapters do not say it: `[[2798, 'dark'], [2811, 'bloom']]` | 10 to 30 meters between two names | Both mix for a long time |

## `light`

| Word | What it means | Values that work |
| --- | --- | --- |
| `sky` | Lines of `[meters, turn, high, power, mist]` | |
| … `turn` | From where the sun shines. `'ahead'`: above the end of the trail, also where it bends. `[1552, 0]`: above this place, so that somebody who walks there sees the sun behind it. A number is a direction on the map. `node studio/sky.mjs 1540` prints it, together with the direction of the trail, and says on which side of the visitor the sun stands. | `'ahead'`, or your landmark. At most 1.4 degrees for each meter between two lines |
| … `high` | How high it stands, in degrees | sunrise 5, morning 15, noon 40 |
| … `power` | How strong it is | night .1 to .3, day 1 |
| … `mist` | How thick the air is | very clear .2, clear .5, morning .9, thick 1.5 |
| `moods` | Lines of `[meters, name]`. From one line to the next, one mood goes over into the other. The name is one of your `moods`, or one of another chapter (`'gorge/basin'`), or `'usual'`. It may also be a palette of `lib/palettes.js`, such as `'Lantern Marsh'`. Then its colors stay as they are, in white light. | say a name twice to let it stay |
| `mirror` | How much still water mirrors | 0 or 1, with 10 meters between. Leave it out if there is no still water. |
| `lowmist` | Low mist over still water in the morning: a bright bank along the far end of a pool, and thin strokes in front of it. A list along the way, like `mirror`. It lies only over `pools` that are at least 3.5 meters wide to each side. | .4 to .7, with 6 meters to go over |

**`'usual'`** is the light that would be there if you had said nothing. Write it into the first and the last line of `sky` and of `moods`, so that nothing jumps where your light begins and ends. If the chapter beside yours has a light of its own there, use its numbers, and its mood as `'gorge/basin'`.

## `moods`

A mood paints everything that stands where it holds, and it colors the light. A name belongs to your file, so others may have the same.

| Word | What it means | Values that work |
| --- | --- | --- |
| `of` | The palette that it starts from. `node studio/sky.mjs 2290` prints the usual one. | |
| `colors` | What is different from it, as six digits. The names are those of `lib/palettes.js`. The trail is painted with `wood`, and in the shade with `stone`. | change few |
| `sunlight`, `shade` | `[red, green, blue]`, multiplied with every color in the sun, and out of it | .4 to 1.3 |
| `dusk` | The horizon on the side away from the sun: `[color, how much]` | .5 to .9 |
| `halo` | More or less light around the sun: `[far from it, close to it]` | -.2 to 0 |
| `leafy` | How much sun shines through crowns | 0 or 1 |
| `hills` | 1 if rock and hills far away throw shade. For a low sun you always want this. | 0 or 1 |
| `clouds` | How dark the shade of passing clouds is. It drifts over the land in large patches and gives depth to a wide view. | 0, or .5 to .8 |
| `starry` | A clear night. The drawn clouds in the sky step back, and one sees many more stars, down to the horizon and in still water. It does nothing by day. Without it, the pale clouds make each night grey. | 0, or .7 to 1 |
| `still` | Water that nobody has ever touched. No ripple, no line of foam along its edge, and one sees the sky in it even right below. Needs `mirror`. Without it, the engine draws fine foam wherever water is about 5, 17 or 33 centimeters deep, and a flooded floor is covered with pale spots. | 0, or 1 |
| `canopy` | How much of the sunlight the crowns of a forest take. What is left comes through in small, slow flecks. In a clearing (`open` in `land`), the sun comes in completely. Give the mood a dark shade as well, about `[.42, .55, .52]`, or the forest stays bright. | .7 to .95, and 12 meters to go over |

**Which name paints what?** Most models say it themselves (`node studio/catalogue.mjs --colors lily`). For the land you have to know it:

| Name | What it paints |
| --- | --- |
| `lawn` | the ground |
| `turf` | large patches on it |
| `under` | small spots on it, and the edge of the trail |
| `wood` | the trail in the light |
| `stone` | the trail in the shade, and rock |
| `sky`, `haze`, `sun` | the sky above, the air at the horizon and in the distance, and the sun or the moon |
| `light` | what glows: lamps, windows, the lamp of the small one that runs ahead of the visitor. Keep it warm. |

What glows also lights what is around it, up to four meters away. For a fire this is too little. `.reach(2)` on the part that burns lets its light go eight meters, gives it the color of the flame, and lets it flicker: `kit.fireplace().edit('flame', flame => flame.reach(2))`. One sees it at dusk and at night.

A name holds for everything that stands in this mood. If a stretch needs another ground, such as a beach before a meadow, give it a mood of its own, and let it go over into the next one where nobody sees the ground.

A mood cannot make shade where there is none. First the sun has to stand low, or something has to stand in its way.

## `plants`

A function that gives a biotope: a list of layers, from the largest to the smallest. `book` holds those of the book: `forest`, `gorge`, `meadow`, `shore`, `moor`, `marsh`, `steppe`, `night`, `hanging`, `stacks`, `cliffs` and `edge`. `biotope('My name')` begins with nothing at all, and you add every layer yourself. `kit` and `flora` hold the models. `node studio/catalogue.mjs --names fern` lists them. Look at a model before you use it, because names can mislead: `kit.grass` has leaves as broad as cabbage, and what you may be looking for is `kit.tussock` or `grass`.

- `.giants`, `.rocks`, `.trees`, `.bushes`, `.herbs`, `.hanging` and `.cover` add a layer: `.trees(kit.pagoda({ height: 4 }), { apart: 6, … })`
- `.change('name', { … })` changes one, `.without('name')` takes it out, and `.with(book.cliffs)` adds all layers of another one.
- `.floor({ moss: .3 })` paints patches on the ground, as a number or as a rule.

| Word of a layer | What it means | Usual |
| --- | --- | --- |
| `apart` | meters from one to the next | giants 12 to 35, trees 3 to 9, bushes 1 to 3, herbs .7 to 2, cover .6 to 1 |
| `size` | the smallest and the largest, as a share of the model. Many models are wider than they are high, so look at one in the catalogue first. | `[.75, 1.25]` |
| `dense` | how much it wants to be there: a number from 0 to 1, or a rule | 1 |
| `patches`, `share` | it grows in patches of so many meters, on such a share of the land | everywhere |
| `around`, `within` | it grows around another layer, not farther away than so many meters | |
| `on` | `'top'` or `'front'` of the layer in `around`, or `'wall'`, `'rim'`, `'water'` | the ground |
| `clear` | how far it stays away from the edge of the trail. Below 0 it may hang over it. | bushes .45 |
| `reach` | from how far away one sees it | bushes 75, herbs 42, cover 25 |
| `thick` | how much it follows `land.thick` and the groups. 0: it grows everywhere in the same way. | bushes .85 |
| `lean`, `flat` | how much it leans with the ground, from 0 to 1. `flat: true`: it lies on a wall like a drawing | bushes .35 |
| `solid` | how close one can walk to its middle, in meters. 0: one walks through it | trunks and rocks as thick as they are |
| `shadow`, `triangles` | `false`: it throws no shadow. How detailed it is at most, for what grows in thousands. | |
| `name` | its name, for `around`, `change` and `without`, and for chance: another name throws this layer again | the model |

| What a rule can ask | What it is |
| --- | --- |
| `way`, `meters`, `aside` | how far the trail is, and where on the way this is |
| `foot`, `rim`, `wall` | how far it is to the foot of a wall, to the edge above one, and to any wall |
| `water`, `deep`, `high` | how far to the water, how deep it is here, and how high this lies above it |
| `trunk`, `shade` | how far to the next trunk, and how much of the sky the crowns cover, from 0 to 1 |
| `slope`, `group` | how steep it is, and how deep inside of a group, both from 0 to 1 |
| `noise(8)` | a number from 0 to 1 that changes in patches of eight meters |
| `away` | only in `.floor()`: 1 for ground that is seen from more than 60 meters away. No small plants are drawn there, so it can carry their color. |

`by(far, reach)` is 1 right at something and 0 so many meters away. `ease(a, b, x)` goes from 0 at `a` to 1 at `b`. `front()` are large leaves right beside the trail. It is a ready layer, so write `.bushes(...front())`, and change it with the words of a layer: `...front({ size: [.7, 1.3], share: .3 })`. `finds(…)` puts one small thing beside it every thirty steps.

## `things`, `models`, `living`, `shows`, `landmarks`

`things` are single things that you place yourself: `[kind, [meters, aside, turn], how]`. For things, and only for them, a larger `turn` turns to the *left*, seen from above. You rarely need it, because of `faces`.

These kinds exist already: `nest`, `cairn`, `offering`, `rootspan`, `dish`, `print`, `husk`, `nurselog`, `shaft`, `napper`, `jar`, `mast`, `pacer`, `capsule`, `hull`, `ribs`, `fewribs`, `pipes`, `oldlamp`, `stilthouse`, `jetty`, `spring`, `bench`, `cablegate`, `greattree`, `crossing`, `ivy`. For all others, write a model.

| Word | What it means |
| --- | --- |
| `faces: 'way'` | It looks at the trail. `turn` then turns it from there. |
| `size` | How large, 1 is the size of the model |
| `seen` | From how far away one sees it, in meters |
| `room` | Nothing grows so many meters around it |
| `up`, `lean` | So many meters above the ground, or below 0 into it, and leaning by so many degrees. If one thing should lie on another, make one model of both ([recipe 9](../../../docs/art-directors-guidebook.md#recipe-9-a-thing-made-of-several-models)) |
| `rim` | It hangs over the first edge of the rock that is higher than so many meters |

If there is no kind of that name yet, add it to `models`. A model is a function that gets `kit`, `flora`, `part` and `points`: `oldbell: ({ kit }) => kit.oldbell({ size: .9 })`. Several models become one thing with `part` ([recipe 9 of the guidebook](../../../docs/art-directors-guidebook.md#recipe-9-a-thing-made-of-several-models)). With other colors: `hat: { make: ({ kit }) => kit.hat({ ribbon: 'red' }), swap: { straw: 'petal' } }`. People cannot walk through it, unless you say `walls: false`.

`things` stand still, also the animals among them. Whoever should breathe, look at the visitor or walk about belongs into `living`:

```js
living: {
  'the reader': { at: [1478, 9], faces: 'way', make: ({ kit }) => kit.neighbor({ tint: 'flower' }) },
  'three that graze': { at: [1420, -20], radius: 14, make: ({ kit, points, graze }) => kit.tidewalker().act(graze({ range: 8 })) },
},
```

| Word | What it means |
| --- | --- |
| `at`, `faces` | As for a thing |
| `make` | Gives what is there, as in `models`. Besides `kit`, `flora`, `part` and `points` it gets what the library knows about moving: `graze`, `shy`, `seek`, `roam`, `wander`, `away`, `stay` |
| `radius` | How much room it takes with everything it does, in meters. 5 if you do not say it |
| `see` | From how far away one sees it |
| `room` | Nothing grows so many meters around it |
| `tells` | What one reads about somebody there: `tells: { neighbor: { title: 'The reader', text: '…' } }` |
| `hush` | It cannot bear light. So many meters before and after, the small one with the lamp turns its light down |

`shows` is what the small one with the lamp has found. It runs ahead of every visitor and looks back at them. Here it stops, and looks at something, until the visitor has seen it as well. This is the gentlest way to say "look over there", so use it once or twice in a chapter, and not more often.

```js
shows: [{ from: 1356, to: 1377, at: [1376.6, 3.3], looks: [1377.2, 1.75] }],          // it stands beside the shoes
```

| Word | What it means |
| --- | --- |
| `from`, `to` | While the visitor is between these meters |
| `at` | There it stands: `[meters, aside]`. Beside the thing, as seen from the trail, and not in front of it |
| `looks` | It looks at this place, or `'ahead'`: along the trail |
| `light` | How bright its lamp is there. 1 is as usual, .1 is out |

`node studio/look.mjs <folder> --friend 3258:-20:6` takes pictures with the small one in them. It runs ahead of every visitor, so look at each of your places with it at least once.

`landmarks` moves what a programmer has built, such as the wheel or the ship: `landmarks: { village: { at: [530, -32], turn: 20, size: 1.45, see: 400 } }`. `check.mjs` lists their names.

## `sounds`

What stands somewhere and can be heard before one sees it. Each sound has a place, and gets quieter with distance from there.

```js
sounds: [
  { at: [2290, -18], what: 'fire' },
  { at: [1944, -1.1], what: 'tea', near: .5 },
],
```

| Word | What it means |
| --- | --- |
| `at` | `[meters along the way, meters to the right]`, as everywhere |
| `what` | One of `fire`, `fall` (falling water), `lap` (water that laps against something), `drops` (drops from high crowns into stillness), `tea` (a cup that is still hot), or `voices` (people behind a closed door) |
| `near` | The distance in meters at which it is as loud as it is; farther away it gets quieter, as in the real world |
| `loud` | How loud it is at `near`, when the usual is not right for an exception |

A sound with a tone in it is tuned to the chord that sounds at its place. Two sounds never stand on top of each other. In the snow there is nothing but wind and steps, and then, very close, the tea. In the Dark there is nothing.

## The rest

| Word | What it means |
| --- | --- |
| `notes` | What those who went ahead have left behind: `[meters, aside, text]` |
| `chapter` | `horizon: [hills, plants]`, what stands on the horizon, each from 0 to 1. `trail`: half the width of the trail, or `false`: there is none, only the footprints. `prints`: how well the ground keeps footprints. `paved: .92`: somebody has laid a path of flat stones here, and 92 of 100 are still there. It keeps no footprints. |
| `dress` | For a model, by its own name: `feathergrass: { soft: true }`. The ink of many thin blades then fades from ten meters on. |
| `colors` | Palettes of your own, each with a name and all 29 colors: `colors: { 'My valley': { sky: '7fb0e2', … } }`. A mood begins with it if you write `of: 'My valley'`. To change only a few colors, use the `colors` of a mood. |
