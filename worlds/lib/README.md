# The library behind "Programs that write worlds"

Plain JavaScript modules. Three.js r160 is the only dependency, in `../vendor`.

| File | What it does |
| --- | --- |
| `core.js` | Seeds, fields, parts, arrangements, params, and the graph that rebuilds only what changed. No drawing. |
| `shapes.js` | Functions that make surfaces: `stone`, `turned`, `tube`, `blade`, `coil`, `orb`, `pad`, `slab`. No drawing. |
| `forms.js` | More surfaces, for living things and what they leave behind: `melt`, `sheet`, `cloth`, `gutter`, `hoop`, `rope`. Also `pair`, `times` and `polar`. |
| `session.js` | The running world: copies that act, `spawn` and `remove`, and ready-made behaviors. |
| `habits.js` | Habits for `.act`: `eat`, `graze`, `stay`, `shy`, `sitOn`, `sail`, `roam`. Rules for `.keep`: `onLand`, `afloat`. |
| `pose.js` | How much every joint is bent, at every moment: `pose`, a value that can be added, mixed and delayed. No drawing. |
| `circuit.js` | Behavior as a value: `circuit` with senses (`.feels`), urges (`.wants`) and deeds (`.does`), which can be added (`.plus`), run alone (`.trace`) and asked (`.why`). Directions for urges: `wayOf`, `middleOf`, `past`, `uphill`, `feelers`, `home`, `onward`, `hover`. And `rolling`, a way of going on two wheels. |
| `scent.js` | `scent`: a field that animals write into while the world runs, and that fades. |
| `hand.js` | Changes by hand in a running world: `world.hand.put`, `take`, `move`, `undo`, `redo`, and `print`, which writes them as lines of the program. |
| `limbs.js` | Bones and legs: `chain` (a part that can be posed, reach for a goal or trail), `gait`, `limbs` (feet that stay where they were put), and what they are made of: `forwards`, `triangle`, `knee`, `pull`, `arch`, `plane`. No drawing. |
| `palettes.js` | Eleven palettes of 29 named colors. |
| `stage.js` | The renderer: light, shadow, water, air. It keeps the hidden pictures of a scene, and prints them with a press. |
| `light.js` | Light, air, water and sky as lambdas over pictures, written as functions for the graphics card. Also `trial`, which runs one of them in JavaScript, and the course of a day: `timetable`, `usualSun`. No drawing. |
| `press.js` | Prints: `press`, with paper, a pen and plates. Its lambdas are recorded as graphs and written as programs for the graphics card. No drawing. |
| `prints.js` | Twenty-one ready-made prints, each with its idea in a comment: `prints.manga`, `prints.woodcut`, `prints.watercolor` … |
| `proofs.js` | Looking into a print: `readings` for one pixel, `swatch` for a small piece. |
| `kit.js` | Ready-made parts, written with the library and nothing else. |
| `grow.js` | Grammars: `rules`, which grow a tree of pieces and are parts themselves, with `along`, `joint` and `light`. No drawing. |
| `rail.js` | Smooth lines through points, with a frame at every place: `rail`, `crawl`, `heightOf`. No drawing. |
| `sweep.js` | Surfaces around lines, and one skin for a whole tree: `sweep`, `skin`, `shingles`, `strands`, `leonardo`. No drawing. |
| `lump.js` | Bodies that are given by their depth at every point of space: `lump`, with `together` (two bodies grown into one) and `net` (the skin, found in a grid). No drawing. |
| `wrap.js` | One skin around pieces that move: `wrap`, and `perch` for whoever sits on it. No drawing. |
| `soft.js` | Those who have such a skin, as part of the kit: `ponderling`, `napper`, `stranger`, their `ponderhead` and `gill`, and the machine that warms their pond, `warmer`. |
| `coils.js` | `kit.coiler`: a long animal with scales on any rail. |
| `needle.js` | `kit.needle`: an old blade of stone whose shadow tells the hour. |
| `organs.js` | Parts for things that grow by rules: stems, thick leaves, crowns, blossoms, bells, sacs, thorns. The kit passes them on. |
| `flora.js` | Eight plants and an old tree, made with `rules`, ready to be planted, changed and crossed. |
| `wilds.js` | The specimens of the field guide, as part of the kit: old growth, giants, small life, remains and old machines. |
| `dwellers.js` | The animals of the chapter on behavior, as part of the kit: `fanneck`, `cart`, `dart`, `gleaner`, `wick`, `snuffer`, what they live on (`nightcup`, `granary`, `oldlamp`), and whole surroundings for its scenes (`glade`, `oldyard`, `supper`, `undergrowth`, `pondside`, `winter`, `clearing`). They come without behavior, and show what stands on `self`. |
| `wayfarers.js` | Those who walk through the chapter on joints, as part of the kit: `tidewalker`, `porter`, `ferry`, `gourdmother`, their legs, and `tracks`, which marks the ground wherever a foot touches it. |
| `notes.js` | The pages of the field guide: what each specimen eats, who lives on it, and how to show it. Only the guide loads it. |
| `joints.js` | Modules with sockets and plugs: `module`, `between`, `snap`, `undo`, and the test for room behind `.solid()`. No drawing. |
| `ruin.js` | What time does to things that were built: `support`, `standing`, and where everything falls. No drawing. |
| `forge.js` | Surfaces for made things: `lathe`, `box`, `bars`, `weld`, `lattice`, `vessel` and others. |
| `gear.js` | The 32 modules that fit together, and cables, pipes and beams that lead from one to another. |
| `places.js` | Landmarks: `landmark`, a part with a name, ground of its own, a slow clock and guests, with `nave`, `stair`, `slowly` and `makeRoom`. How they look from outside: `silhouette`, `sight`, `seenFrom`, `firstLook`. And `pilgrim`, who walks from one to the next. No drawing. |
| `wonders.js` | Ten landmarks, ready to be put into a world. |
| `asker.js` | The panel that lets a reader ask an animal what it feels and wants, and change the world by hand. The attributes `ask` and `hands` of a scene turn it on. |
| `journal.js` | The journal of a journey: a page with a picture for every landmark that somebody has reached. |
| `habitat.js` | What a plant finds where it grows, and what plants do to their place: `sunlight`, `skylight`, `forest`, `scrub`. |
| `longshade.js` | One species of tree in five forms, for the trees of a `forest`: `near`, `far`, `young`, `fallen`, `toy`. |
| `exchange.js` | Amounts that go from one to another: `web`, whose members hold stocks and have rules, `foodWeb`, which writes a web out of a list of who eats whom, and `pour`, the same for two copies in a running world. No drawing. |
| `keepers.js` | Parts whose amounts are options from 0 to 1, as part of the kit: a tree with water in its trunk, moss, midges, jars, a flower that hangs its head. |
| `curves.js` | Curves over the days, for the instruments of the chapter on exchange. Only they load it. |
| `species.js` | Programs that write grammars: `species`, `breed`, and the list of `GENES`. |
| `tune.js` | A search for numbers: `tune`, with three methods (chance, `climb`, `evolve`) and the land of its scores. It knows nothing about what the numbers mean. No drawing. |
| `movers.js` | Bodies that nobody pushes: `swing` (six numbers for all joints), `measure` (what a body does with them, without drawing it), `walking` (a wish for `tune`) and `mover` (the body in the world). |
| `foundlings.js` | Bodies that nobody has seen, as part of the kit: `foundling`, its `hood`, `shank` and `fin`, and `rings` for a test. |
| `works.js` | From a purpose to a machine: `plan` and `machine`. |
| `judge.js` | Looking at many seeds: `scene` (what `show` puts on the page, as a value: what is in it, how much of a thing can be seen and what hides the rest, and how it is `.after(seconds)`), `judge` with promises, measures and looks, `smaller` (the smallest case of a fault), `farthest`, `atMost`, and `sketch`, a picture of 16 by 10 squares. No drawing. |
| `trace.js` | True light, the part without a card: `expose` and `film` (what a program says about a picture), a scene as lists of triangles, copies and lamps, boxes inside of boxes, the search in JavaScript, `dice`, and sun, air and water in numbers. |
| `paths.js` | True light, the paths: one text in the language of the graphics card, which follows a path through matter, mist, water and wax. `test/trace.mjs` compiles the same text as C++ for finished prints and films. |
| `lightbox.js` | True light on the card: textures, the search through the lists, one path after another, the filter, the way from light to paper, and `Darkroom`, which looks after one picture of the page. `programsFor` gives every scene programs of its own. It is loaded only when somebody asks for true light. |
| `shrink.js` | A smaller program that does the same: it reads the part of the language of the graphics card that `paths.js` is written in, finds out which values are possible when a scene has said what it contains (`factsOf` in `trace.js`), leaves out what can never happen and what nobody needs, works out once what is the same for a whole picture, and writes the program again, for the card or as JavaScript. It refuses words that it does not know, with their line. `test/fitted.mjs` proves for many scenes that nothing alive has been left out. |
| `islets.js` | `kit.islet`: the small islands of the last chapter, with faults on purpose, so that a judge can find them. |
| `meaning.js` | The language itself, seen from outside: `meaning` (a scene on all its levels, one copy, the way of one value, what depends on a slider, and whether two ways to the same world agree) and `unfold`, a small interpreter for descriptions. No drawing. |
| `finder.js` | A click on a picture, and the copy under it is shown on every level, with the line of the program that has put it there. The attribute `trace` of a scene turns it on. |
| `veins.js` | Many thin tubes as one surface: `veins`, and `rootwork`, roots that lead from one point to many. |
| `manual.js` | One line of documentation for every function. |
| `lab.js` | The live demos of the book: code that can be edited, sliders, and the graph view. |
| `theater.js` | One scene, as large as the window: walk, fly, follow a creature, take pictures, film, all of it also in true light. |
| `clips.js` | A recorder for films, and writers for MP4 and WebM files. It knows nothing about the book, and works with any canvas. |
| `stats.js`, `watch.js` | The button Stats: numbers about the scene that moves, on the processor and on the graphics card, views of the inside, and a copy of everything as text. `lap('name')` in the stage, the session and the core says for what the time counts. |
| `printer.js` | The menu Print: all presses, their settings and their text, and a dice that writes presses from a grammar. |
| `exact.js` | Our own sines, powers, roots and logarithms, built from + − × ÷, so that every browser finds the same last digit: `exact()`. `powers` rewrites `a ** b` in a program. `even.js` switches it on for the page of the book. No drawing. |
| `wires.js` | What connects computers: `wire` (made up, as bad as you like), `tabs`, `room`, `server`, and `several` of them at once. |
| `share.js` | Two or more people in one world: `share`, with steps, deeds, a diary, a common clock, going back, copies for whoever comes later, and `friend`, a visitor who does not exist. No drawing. |
| `company.js` | The bar below a shared scene: who is here, what a click does, and whether all computers have the same world. |

## Use it in a page of your own

```html
<canvas id="picture" width="1200" height="750"></canvas>
<script type="module">
import { part, ring, compile, place, Stage, kit } from './lib/reverie.js'

const circle = part('circle').emit(kit.trumpet(), ring(9, { radius: 4 }))
const where = place('Opal Shallows').ground(0)

const stage = new Stage(where)
stage.show(compile(circle, { ground: where.state.ground }))

const canvas = document.getElementById('picture')
const frame = now => {
  stage.tick(now / 1000, 1 / 60, { at: { x: 99, y: 0, z: 99 } })
  stage.draw(canvas, canvas.width, canvas.height)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
</script>
```

`core.js`, `shapes.js`, `press.js` and `light.js` also run in Node, so descriptions can be tested without a browser.

## A body that learns to walk

```js
const body = kit.foundling({ seed: 23 })          // or any grammar: the first name is the body, all others are arms
const search = tune(swing.limits).tries(240).wish(walking(body)).evolve()
const learner = mover(body, search)               // it lies still until its search is done, and then gets up
```

`search.values` are the numbers of the gait, and `measure(body, search.values)` says what the body does with them. The same body finds the same
gait on every machine.

## Light, air, water and sky of your own

```js
const where = place('Opal Shallows').ground(land).sun(-30, 20)
  .light(({ facing, sunlit, tint, shade }) => facing.band(0, 0.1).times(sunlit).mix(shade, tint))
  .air(({ far }) => far.times(-0.03).exp().flip(), 'haze')
  .water(0, ({ mirror, bottom, aslant }) => aslant.power(3).mix(bottom(), mirror()))
  .sky(({ height }) => height.band(0, 60).mix('haze', 'sky'))
```

Each of these lambdas is called once, with pictures in place of numbers, and runs on the graphics card for every pixel. What they can ask for is listed in `KNOWS` (`light.js`).
`.without('air')` leaves a layer out, `.day(18.5)` sets sun, colors and air for an hour, and `trial('light', lambda, { facing: 0.5, sunlit: 1 })` answers for one pixel (a position is `at: { y: 8 }`). `.shadows({ tolerance: 0.14, soft: 0.03 })` counts in meters.
In such a lambda write `sunlit.mix(shade, tint)`, not `sunlit ? tint : shade`: a picture used as a condition is an error (E250), unless the same picture is used elsewhere as well.

True light, for any part and place. The picture gets better while one looks at it:

```js
show(expose(world, where).paths(256).bounces(6).lens({ open: 0.02, focus: 'traveler' }).light({ lamps: 2 }).print(prints.ink))
show(film(expose(world, where)).seconds(12).rate(12).camera(({ t, k }) => ({ from: [0, 2, 9 - 4 * k], look: [0, 1, 0], lens: 40 })))
```

What a surface is made of follows from its marks. `.matter('wax')` of a part overrides it, for this part and everything on it: `matte`, `leaf`, `metal`, `pane`, `glass`, `wax`, `lacquer`.

## A print of your own

```js
const mine = press('Two inks')
  .paper('#f7efe0')
  .plate('red', ({ gray }) => gray.below(0.75))
  .plate('ink', ({ dark, edge, tone }) => tone(dark.clamp().times(0.8)).over(edge))

const where = place('Opal Shallows').ground(0).print(mine)
```

A plate is an ink and a lambda that says how much of it goes where. The lambda receives pictures and not numbers, so it combines them with
methods: `gray.below(0.75)`, not `gray < 0.75`. It is called once, and `record(lambda).shader()` shows what the card gets. Parts say how they want
to be drawn with `.tone('strokes')` and `.darker(0.3)`, and a whole thing with `.printed({ tone: 'white' })`. `tone(…)` in a press follows what they ask for.
