# The library behind "Programs that write worlds"

Plain JavaScript modules. Three.js r160 is the only dependency, in `../vendor`.

| File | What it does |
| --- | --- |
| `core.js` | Seeds, fields, parts, arrangements, params, and the graph that rebuilds only what changed. No drawing. |
| `shapes.js` | Functions that make surfaces: `stone`, `turned`, `tube`, `blade`, `coil`, `orb`, `pad`, `slab`. No drawing. |
| `forms.js` | More surfaces, for living things and what they leave behind: `melt`, `sheet`, `cloth`, `gutter`, `hoop`, `rope`. Also `pair`, `times` and `polar`. |
| `session.js` | The running world: copies that act, `spawn` and `remove`, and ready-made behaviors. |
| `habits.js` | Habits for `.act`: `eat`, `graze`, `stay`, `shy`, `sitOn`, `sail`, `roam`, and `habit` (the same few things over and over again, and what comes after that) and `trust`. Rules for `.keep`: `onLand`, `afloat`. |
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
| `systems.js` | A world as a page of lines that read each other: `atlas(title)` with `.param`, `.map`, `.things`, `.once`, `.change`, `.with`. `.make()` gives a `World`, which works out what somebody asks for, keeps every answer, and says why something is as it is. `downhill`, `farFrom` and `areas` are maps that see a whole other map. No drawing. |
| `melt.js` | The compiler for such pages: rules that only look at their own place are melted into each other and run in JavaScript, four places at a time in WebAssembly, on the graphics card (`world.card('kind')`), and with helpers (`await world.ready('kind')`). `world.plan` says what it has decided, and why it could not read a rule. |
| `elsewhere.js` | Lines that take long are worked out by helpers, on the other cores of the computer: `.once('trails', rule, { elsewhere: true })`. A helper has loaded the same page (`share('island', page, file)`), is told what is there already, and works out one line. `{ elsewhere: { parts, part, join } }` shares a line among several helpers, and `{ send, take }` is for answers with functions in them. `awake('island')` lets helpers load the page before somebody needs them. `helpers.js` knows who has time, and `worker.js` is the program of a helper |
| `ruleof.js` | A melted rule as text: `ruleOf(world, 'trees').text` is an ordinary rule again, and `rows` says from which line of the page each piece comes. |
| `past.js` | A history as a line of a page: `event`, whose rule reads the page and other events, and `saga`, which goes through the years, finds the reasons by asking the rules again, and says what is left (sceneof.js puts it into the picture). `settlers.js` is such a history for the islet. The histories of the large island are in `saga.js` with its rules in `sagarules.js`, `sagatruths.js` and `sagawords.js`; `land27.js` is its land in a small form (`tools/land27.mjs`). No drawing |
| `hangson.js` | At which value of a param does the answer to a question about a whole world change? |
| `names.js` | What places are called: `naming`, a line for a page, and `wear`, which makes a name shorter with the years |
| `pages.js` | Small pages (systems.js) that fit together because they share a few names: lands (`isle`, `ridge`, `crater`, `skerries`), causes (`chimney`, `river`, `fog`), `rain`, covers (`woods`, `moorland`, `fungi`) and inhabitants (`hut`, `village`, `herd`, `mill`). `islet.js` is the page of chapter 27. |
| `rules.js` | Ready-made rules for the lines of a page: `steep`, `undergrowth`, `footpath`. A list of things becomes rows for the card here as well. |
| `sceneof.js` | `sceneOf(world, place)`: a part and a place out of a world. Every line is drawn by what it gives. `scenesOf` is the same in small steps, and lets a new world grow out of the one before it (`soft` in the state of a place: `Planted.renew`, `Charted.renew`). |
| `paged.js`, `borders.js` | For instruments: a page in a view that changes while one looks and says what is under the finger, and the line on a map where a number is reached, as a tape in the scene. |
| `homestead.js` | What stands on the islet: chimney, hut, spring, jetty, and for other worlds stilthouse, mill and capling. |
| `ecology.js` | How many of whom can live on a land, who eats whom, and whether it lasts: `animal`, one of them by its body and its places, and `community`, a line for a page (`systems.js`). `islandlife.js` holds the food and the kinds of the large island, `fauna.js` the food and the animals of the islet. `nearby.js` makes whole animals out of the numbers: `everybody(life, 'lodger')`. No drawing. |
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
| `islets.js` | `kit.islet`: the small islands of chapter 18, with faults on purpose, so that a judge can find them. |
| `meaning.js` | The language itself, seen from outside: `meaning` (a scene on all its levels, one copy, the way of one value, what depends on a slider, and whether two ways to the same world agree) and `unfold`, a small interpreter for descriptions. No drawing. |
| `finder.js` | A click on a picture, and the copy under it is shown on every level, with the line of the program that has put it there. The attribute `trace` of a scene turns it on. |
| `veins.js` | Many thin tubes as one surface: `veins`, and `rootwork`, roots that lead from one point to many. |
| `read.js`, `kernel.js`, `four.js`, `skin-words.js`, `skin-bytes.js` | Kernels: a lambda is read as text, becomes a graph, is made smaller, and is written again for JavaScript, WebAssembly (four numbers at a time), the graphics card, and a calculator with ranges. The last two files hold the programs for the skins, made ahead of time by `tools/skins.mjs`. No drawing. |
| `world.js`, `tables.js` | Crowds as tables: the rules of one kind of animal are read as text and run as one program over all rows. Whoever cannot be read stays an object in the same world. No drawing. |
| `sound.js` | Sounds: lists of 48,000 numbers a second. `sound(({ t }) => …)`, and the models of a string, a body that rings, noise, bubbles, stones and a throat, with everything that can be done to a list. No drawing, and no loudspeaker. |
| `voices.js` | Ready-made sounds: `voices.bell`, `voices.wind`, `voices.brook`, `voices.call` and others, each from a few numbers that say how large something is and what it is made of. |
| `ears.js`, `sounder.js` | Two ears, and what happens to a sound on its way to them. The same program runs in the thread for the sound of a browser and in the checks. |
| `walls.js`, `air.js` | What stands between a sound and an ear, and what sends it back: with the rays of the true light and a formula. And the air as a grid of cells, slow and right, to compare. |
| `listen.js` | Who has a voice in a scene, where they are, and where the ears are. It makes the lists, asks the walls, and sends orders to the ears. `taped` writes a scene down for films and for tests. |
| `tongues.js` | What the ready-made things sound like, and what a place sounds like, when a program does not say it. |
| `stamps.js` | The small pictures of the shelf and of the field guide, many on one sheet. Written by `tools/stamps.py`. |
| `manual.js` | One line of documentation for every function. |
| `lab.js` | The live demos of the book: code that can be edited, sliders, and the graph view. It also decides who is awake: scenes wake up when they come near, and whoever leaves a chapter keeps what he has written into it, while worlds, copies, meshes and pictures are let go. |
| `pace.js` | How large a picture may be on this computer: `Pace` hears how long every picture has taken, and takes pixels away or gives them back. `lab.js` and `wander.js` use it through `tempo.quality`. |
| `held.js` | Things that have been made once are found by their name, as long as anybody still holds them: meshes (`shapes.js`), casts (`cast.js`), lands on which it has rained (`terrain.js`). |
| `theater.js` | One scene, as large as the window: walk, fly, follow a creature, take pictures, film, all of it also in true light. The game view (`wander.js`) is a `Visit`, too. |
| `clips.js` | A recorder for films, and writers for MP4 and WebM files. It knows nothing about the book, and works with any canvas. |
| `stats.js`, `watch.js` | The button Stats: numbers about the scene that moves, on the processor and on the graphics card, views of the inside, and a copy of everything as text. `lap('name')` in the stage, the session and the core says for what the time counts. |
| `printer.js` | The menu Print: all presses, their settings and their text, and a dice that writes presses from a grammar. |
| `exact.js` | Our own sines, powers, roots and logarithms, built from + − × ÷, so that every browser finds the same last digit: `exact()`. `powers` rewrites `a ** b` in a program. `even.js` switches it on for the page of the book. No drawing. |
| `wires.js` | What connects computers: `wire` (made up, as bad as you like), `tabs`, `room`, `server`, and `several` of them at once. |
| `share.js` | Two or more people in one world: `share`, with steps, deeds, a diary, a common clock, going back, copies for whoever comes later, and `friend`, a visitor who does not exist. No drawing. |
| `doubts.js` | Reads the text of every rule in a shared scene, and says which of them ask their own computer and not the world: `Math.random()`, the date, the window, a variable outside of the part, the sign `**`. |
| `company.js` | The bar below a shared scene: who is here, what a click does, and whether all computers have the same world. |
| `ways.js` | Walks: `walk` (a line with a speed: `at`, `when`, `spots`, `beside`, `over`, `sees`, `curves`), `felt`, `valley`, `floors` with `deck` and `onFloors`, and `going` for `.act`, which walks by itself. `wide`, `soft`, `trail` and `rhythm` take a number, a list, a lambda of `{ t, k, where }`, or one of these for each stretch (`along`). In a stretch, `t` and `k` begin anew. `place(…).ground(land).walk(way)` lays the ground along the walk (`laid`), sends the camera after whoever takes it, gives `walked` to all lambdas, and the large view (`theater.js`) begins there on foot. |
| `kits.js` | Parts for others. `asset(name, part or lambda)` measures itself (`high`, `wide`, `foot`, `round`, `triangles`, `spots`), mends itself (`.fits`, `.stands`, `.centered`, `.front`, `.paints`) and says which promises it keeps (`.check()`). `kit(name)` holds assets with common `.measures`, `.materials`, looks, roles, habits and a light; `.or(other)` borrows, `.find({ … })` searches. `among` and `winner`: the highest number wins, so whoever joins changes only his own spots. No drawing. |
| `bare.js`, `bareplaces.js` | Places that speak only of roles: `bare(title)` with `.asks(role, spots)`, `.fills(role, { … })`, `.inside({ … })`, `.in(kit)`. All spots are planned with the plain kit `blocks` before anybody knows who will stand there. `.who`, `.beside(other)`, `.costs()`, `.wish(name)` answer questions. `bare.valley()` and `bare.room()` are ready. |
| `reed.js`, `paperkit.js`, `tinkit.js` | Three kits: the parts of the book, everything pleated, a workshop. |
| `kitsheet.js`, `thumbnail.js` | A page with everything in a kit (`show(kit)`), and small pictures of parts, worked out without a graphics card (`thumbnail`). |
| `biotope.js`, `biotopes.js` | What grows where. `biotope(name)` is a list of rules from large to small, `growing(wood, land, …)` turns them into rows of numbers (the format is described above it), `place(…).grow(wood, { rhythm, views, keep, way, side })` lets them grow in a place, and `biotopes` has ready-made ones. A second way has to be named (`way`), or it grows over. Whoever stands beside the goal of a `vista` (`who`) is drawn from any distance, and nothing of the same size grows around them. It asks a grid of facts (slope, walls, water, way, trunks, shade), keeps the line between the following camera and the walker free, and draws nothing: `thicket.js` does. |
| `undergrowth.js` | The plants, stones and trees for it: each is written leaf by leaf (`Bed`), comes in variants and in four levels of detail. |
| `outlook.js` | What one sees and hears from a walk, second by second: rays through everything that is drawn (`trace.js`), for `way.curves`, `way.sees` and questions with `{ sees: 'hat' }`. A thing is a part of the kit, or any part with a surface. |
| `explore.js` | The game view: `open(code, turn)` and `close()`. It holds the desk (a map to change, sliders, starting points, the world as a program and as a short code, `encode` and `decode`), the way in and out, and all of its styles. The page loads it when somebody opens `#explore`. Everything about the world itself comes from the atlas. |
| `wander.js` | The walk of the game view: a visit like the one in `theater.js`, but one goes wherever feet can go (`feet.js`), finds things, and can be led, sit down, or follow lights. Also `Host`, which makes a world outside of the page step by step, and `MapSheet`, the drawn map with whatever lies on it. |
| `logbook.js` | The journal of the game view: pages with pictures for wonders, plants, animals and what was left behind. `pageOf(name)` gives title, words and group of a kind, `signOf(name)` its black shape, `thingOf(node)` the thing to which a copy belongs, `offPage(key)` the page of a small place beside the ways. |
| `lenses.js` | The lenses of the game view: `LENSES`, each a plain object with words, a chapter, and what it draws or changes. How to write one stands at the top of the file. |
| `lenskit.js`, `aiming.js` | What all lenses share: lines with a dark edge, plates, the outline of a thing, colors (`Kit`), and at whom the reader points (`pointed`, `landAt`, `pointAt`, and `crowdAt` for those whom the card draws). |
| `lensways.js`, `lensbreath.js`, `lensstory.js`, `lenswhy.js`, `lensland.js`, `lenslight.js`, `lenssound.js`, `lensdrawn.js`, `lenseats.js` | One lens in each file: ways and what calls from here; the breath and what falls where; what has happened on this island; the question why; heights and a drop of rain; the way of the sun; who sounds, and the last half minute as notes; how the picture is drawn; who eats whom, as arrows between those whom one sees. |
| `ownplan.js` | A program of one's own on the desk: `asked(text)` runs it and gives what it asks for, `{ given, plan, over }`: regions, their number and their order (`layout()`), and small pages laid over the island (`island({ … }).with(page)`). `islandOf(given)` makes that island, `withOption` and `withParam` write into the program what a slider says, `PLANS` are the programs to begin with. No link brings a program along. |
| `deskgraph.js` | The other side of the desk: what hangs on what. The lines of an island (`world.graph()`) in rows, each below all those that it reads. While the island is made, each lights up when it has been worked out, and after a change one sees which are made again and which could be kept. |
| `deskwhy.js`, `otherwise.js` | "Why?" on the map of the desk. And what follows from "Try it": the same island with one thing changed, in words (`difference`, `again`), the sheet that lies over the picture meanwhile, and the sign that leads back. |
| `chain.js`, `smallmap.js` | A chain of sentences, each the reason for the one before, with numbers in the world and on a map as large as a coin (`SmallMap`), and threads between them. "Story" and "Why?" use it. |
| `asking.js` | A thing at which somebody points becomes a question to the world, and the answer becomes sentences with places: `questionOf`, `answersTo`. It asks `world.why` if the world has one, and for animals the sums of who eats whom. |
| `foodweb.js`, `websheet.js`, `webpage.js`, `meals.js` | Who eats whom, for whoever walks there. Without a drawing: how everybody is called, the arrows of a region, where everybody is now, and what would happen without him (`WHO`, `arrowsOf`, `whereabouts`, `withoutThem`). The web as a drawing (`web`). Its page in the journal. And what the walker sees of it (`Meals`). |
| `whatwas.js`, `pastpage.js`, `chalkmarks.js` | What a visitor knows of the history that `saga.js` has made: `pastOf(world)`, `reasons` (from a trace to its event and on to the causes), a band of years, the page of the journal, and a hundred small drawings in chalk. Whoever stands in front of a trace for a moment reads its sentence, also without the lens (`reads` in wander.js). |
| `been.js`, `guide.js` | Where one has been (ways that are walked, footprints, kept for four islands), and somebody who goes ahead along other branches each time. |
| `gifts.js`, `drafts.js`, `orchard.js` | Four things that lie in secrets: a leaf that glides, a whistle, a stone that hums, a seed. The air over the island for whoever glides (`airOver`), and trees that one plants, each kept as a number and a place, `atlas({ trees })`. |
| `glance.js` | What does the picture show at this moment? `Glance` reads a small copy of the hidden picture back from the card without waiting for it: whose surface, and how far away. |
| `signs.js` | The black shapes of 107 things as paths, written by `tools/signs.mjs` from the parts themselves. |
| `feet.js` | How somebody on foot goes over rough land: `Feet` (steps, slopes that let one slide, edges, water in which one wades and swims, trunks, low rocks, a small jump, gliding, bending down, climbing where something holds on to a wall: `handholds`), `solids` (trunks and rocks out of what has grown), and `Net`, which finds a way to somewhere over land, bridges and ledges. No drawing. `node checks/feet.mjs` walks along every way of the large world, back again, to every wonder, and across the wild land. |
| `strips.js` | The strip under the picture of a walk: its seconds, some of its curves, its questions, and where the reader stood still. `strip="open felt questions"` in `{{demo}}`. The rows are `passes`, `first`, `open`, `felt`, `light`, `sky`, `questions`, `own` (lists that the program gives to `.walk(way, { curves })`), `sees:lamp` and `you`. `node tools/curves.mjs` measures the numbers of all printed programs. |
| `realm.js` | `realm`: locations and the ways between them as a graph, rules that rewrite it, a judge that goes everywhere with whatever is in the hands, and heights for all of it. |
| `story.js` | `story`: events with causes and traces, and the questions of a visitor. `chronicle`: a story by chance. `.age(years)` for every part. |
| `album.js` | `striking` and `stops` (what stands out in a picture), and `album` (a few pictures out of many, by a wish). |
| `cast.js`, `pieces.js`, `simpler.js` | Casts: `cast(part, { triangles })`, all copies of a part as one surface with all their colors, marks and wind, and simpler forms of it for far away. `pieces.js` takes a part apart and finds the crowds in it, such as the leaves of a tree, and `simpler.js` makes a surface of fewer triangles. A crown whose leaves are too small to be seen becomes a few clouds with the outline of the leaves in them, a chain of pieces stays together, and a surface that knows how to be simpler says so itself: `mesh.far` gives it again with fewer pairs of leaves (`undergrowth.js`). `node checks/closed.mjs` looks whether anything large gets a hole when it is far away. No drawing. |
| `thicket.js` | Which of a hundred thousand plants a camera needs, and in which form: cells, reach, `choose`, and what it costs (`sent`). It also knows whom a pixel shows (`whose`) and where trunks stand in the way (`aside`). No drawing. |
| `planted.js` | What `thicket.js` has chosen, on the card: programs, colors of all looks and regions, and the casts that stand in a part like any other shape. |
| `blocks.js` | `place(…).blocks(24)`: everything that stands still is poured into one surface for each square of the land, by helpers, while the picture goes on. Which copies belong to a block, and which thing a number means. No drawing. |
| `chart.js` | `chart(land, { side, cell })`: a land written down as tables, a field like any other. It decides which pieces of the land a camera needs, and how fine they are. No drawing. |
| `charted.js`, `soils.js` | The land of a chart on the card, straight from its tables, and what its ground looks like: twelve soils and four kinds of rock. |
| `regional.js` | `place(…).regions([…])`: palettes, night, ground and air of the regions of a place, and what holds where the eye is. No drawing. |
| `adrift.js` | `place(…).adrift({ petals: 1 })`: thousands of small things in the air, which only the card knows. |
| `wisps.js` | `place(…).wisps([{ smoke: [4, -8] }])`: small things in the air above certain points, as signs for whoever looks around: smoke, specks, midges, a glint, spray, a plume. |
| `crowd.js` | `place(…).crowd(points, forms, choose)`: many copies of one thing, and a lambda of the program that chooses for every picture who is drawn, and in which form. No drawing. |
| `same.js` | Does a program ask for the same as before? Then nothing has to grow again. A text for every value of the library, by how it was made. No drawing. |

| `breath.js` | The breath of the large island, one event for everybody who lives there: `breathOf(world)` with `since(x, z, t)`, `drift(x, z)`, `strength`, `answer`, `out`, `next` and `call`. No drawing. `plume.js` draws it: the lights in the holes of the shell, and specks and streams whose way is one text for the card and for JavaScript. |
| `stride.js` | A walk as a function of the time: `loop(points)` is a closed way, `pace()` says how far somebody has gone, with rests, and `strider({ way, feet, stride })` where every foot is, now or in an hour. All prints are known before the walk begins. Also `bent` and `bow`, bones between a hip and a foot. No drawing. |
| `giants.js` | Large animals that walk by the clock, each in a few casts: `raincarrier`, `gourdmother`, `garland`, `coneback`, `coiler`, `drowser`. All of them come from `puppet(name, { pieces, moment })`, which places the pieces, but only for whoever is in the picture. |
| `answers.js` | Who answers to the breath: `cups` (flowers) and `medusas`. `pool(name, { who, pieces })`: what stands everywhere on a land, but is only there near the visitor. |
| `throng.js` | Crowds that belong to the picture: `new Throng(stage, { bodies, many, motion })`. A body is made of shapes (`bodyOf`), and the motion is a text for the card that says where each of them is at any time. They are drawn with the same ink, light and shadows as everything else, each kind with one or two orders. `test/cardless.mjs` reads such a motion with `shrink.js` and runs it in JavaScript: so one can draw a crowd with `test/peek.mjs`, and a check can ask where everybody is, without a card. |
| `flock.js` | The flock of the gorge through a whole day: the ring in the Throat (on an island without a gorge it is around the crown of the shell), the flight into the plume, and at dusk the way around the crown of the shell to the fen, where it dives into the clouds of midges, and home at dawn. `flock(world).at(phase, t, sky)` says where somebody is, `Shifts` says when they leave (`sky`), and the same stands there once more for the card (`SLIPS`). `course()` and `timed()` make smooth ways through the air, with a table of equal steps of the time. |
| `swarms.js`, `herd.js` | Who else goes about in crowds on the large island: marchers, sailers, moths, and the herd that looks like grass. Where the herd has been, the grass is short for some minutes (`pastureOf`, and `grown.grazed` in `planted.js`). `Crowds` holds all of them for one stage, writes `world.now.heard`, and says for every animal which body it wears at its distance. |
| `stalker.js` | The hunter of the moor. `hunts(world, herd)` knows for every moment of the night where it is and what it does there (`goal(t)`), whom it wants (`prize(night, k)`) and who lies dead (`kills(t)`), all of it as functions of the time. `stalker(…)` adds what it thinks of a visitor, and says what the herd can notice of it. At night the herd has a clock of its own (`Evening` in `herd.js`), so that everybody finds it asleep at the same place |
| `remains.js` | Those who clear away: small black ones who come from all sides, carry a dead one off and bury him, and the ring of mushrooms that stands there afterwards. `cleared({ at, turn, since })` says where he is after so many seconds, and the numbers in `CLEARS` say what happens when |
| `lastcarrier.js` | The place where a rain carrier lay down, as a scene like those of the finds (`found.js`), and `layDown(…)`, which looks for still water that suits it. `rounds.js` holds the ways of the living giants, which bend around it |
| `sands.js` | The long animal of the sands and its hunt: `hunt(world)` is a closed way on which it dives, comes up twice in the lane of the marchers, and goes home, and `splitsOf` and `bitesOf` say where the lane opens for it and who is missing afterwards. |
| `shore.js`, `marcher.js` | The edge of the sea: `beachOf(world)` finds the line, `extent(s, t)` says how far a wave reaches there, and the card, the tiny ones that hide from it and the gliders that pick those up ask the same function. In the night the sea lays medusas ashore (`stranded`, `lies(hour)`), and marchers carry them away before noon. `marcher.js` has their body and their steps. |
| `moths.js` | Moths in the light of the day and around the lamps at night, `visits(meadow)`: pale ones that go from cup to cup in the dark, as long as the breath keeps the cups open, and `lampsFor(world, spots)`: the lamps to which some of the flock come to catch them. |
| `nursery.js` | The garden of the coneback: `garden(world, cow)`. She drops a seed every 53 seconds, and eight rounds later she eats the young tree. How high each of them is follows from the time. |
| `cries.js` | What the crowds sound like: `tone()` of the breath, `flight()`, `hum()`, `peeps()` for many small throats. `mouths()` are points without a shape that go to wherever most of a crowd is, so that one hears it, also from behind. |
| `folk.js` | The people of the turning village: `folk(world, breath)`. They leave their houses and go home while the wheel has them on the ground, fish, mend, cook, look out, hold up their cloths when the breath arrives, and sit around the fire in the evening. Also the fire. |
| `rounds.js` | Where the giants go, as points in the measures of their region, and `fitted(points, bad)`: a round that was planned for one island finds its way on another one. Where it lies well it stays, and every other point goes to the nearest place that suits. |
| `leavings.js` | What is left of the hunter's meals: `leavings(world, bed)` puts wings, ribs and plates beside the place where it sleeps, so one can read there what it lives on. |
| `sightings.js` | Where one can watch each arrow of the food web: its region, its hours, and a sentence for whoever is looking for it. `checks/arrows.mjs` goes there and sees all of them. |
| `choirs.js` | Who sings in the evening without ever being seen: `choirs(world)` has places in the fen, on the moor and in the forest, says how many sing at which hour, and lets it become quiet around whoever walks up to them. |
| `encounters.js` | Whom one meets only once, one kind in every region: `lanterns`, `strangers`, `echo`, `delvers`, `scribe`. `Visitor` is what they know about whoever comes: where he is, what he is looking at, and for how long he has kept still. No drawing. |
| `island.js` | The large island as a page of lines (`systems.js`): `island({ water: 1 })`. Each step says in its brackets what it has to know, and what has been made before is kept. See "The large island" below. No drawing; `world-scene.js` makes the picture. |
| `because.js` | `world.why('plant', [x, z])`: why something is as it is. Rules are asked again with one fact changed, and every reason that names a choice brings its own test along. |
| `atlas.js`, `trails.js`, `net.js`, `streams.js`, `relief.js` | The steps themselves: where the regions lie, how high the land is, how a way finds its line (`net.js` is the table of all ways), where the spring runs, how rock breaks. |
| `world-growth.js` | What grows on the island. Every region is a piece of its own with a stamp, and only pieces whose stamp is new grow again. `stamp.js` makes a short text out of long tables. |
| `world-life.js` | Everything that lives on the large island, put into its scene: `inhabited(world, all, place)`. `giantsOf(world)` gives the giants and where they are at any time, `ROUNDS` their ways. |
| `finds.js` | Thirty small places that no way leads to, and the rule that puts them into a wild land: `finds` (title, a sentence, a clue, a chapter, where it fits), `placeFinds({ seed, height, region, wet, ways, wonders })`, and `calls({ at, … })`, which says what one notices from a point. No drawing. |
| `found.js` | How finds come into a world: `foundIn(list, land, { about, hour, breath })` for the things, `grownAround` for their plants, and `roomsOf`, `viewsOf`, `groundsOf`, `decksOf` and `wispsOf` for whoever makes the land. `findScene('door', { view, hour })` shows one of them by itself. |
| `oddities.js`, `traces.js`, `nooks.js` | The scenes of the finds. How one is written stands at the top of `oddities.js`. `findkit.js` has what they are made with. |
| `secrets.js` | Sixteen places that nobody sees from any way, and the rule that hides them: `secrets` (title, a sentence, a hint, a reason, what lies there), `placeSecrets({ seed, height, region, streams, ways, … })`, and `secretsOf(world)` for a view. No drawing. |
| `hideouts.js`, `dens.js`, `lairs.js`, `roomkit.js` | The scenes of the secrets. Most of them have rooms, and `roomkit.js` makes those: walls with round windows and arched doors, floors, stairs, and what the feet need for them. |
| `chalk.js` | A writing without words: `chalk(sentence)` puts signs together to a drawing, in the hand of the people that draws it, and `reads(sentence, { tongue })` says it in words. A sentence is a list, `[['giant', 'asleep'], 'below', ['shell', 'breath']]`. No drawing. |
| `chalkrock.js` | Where such a drawing goes: `chalkrock` (a rock made for it), `chalksheet`, `chalksvg` for a page, `chalkcanvas`, where it can write itself, and `onRock`, which gives the rock and the lines as two parts. |
| `relics.js` | What a history (`saga.js`) leaves behind, as scenes like those of the finds. Each gets its trace: whose sign it bears, how many, how old. `sceneOf(trace)` says which scene shows it, `drawingOf(trace)` is the drawing of a trace of the kind 'chalk'. |
| `remnants.js`, `dwelt.js`, `toils.js`, `atshell.js` | The scenes themselves, about ninety of them: small things that somebody has lost or put down, how people have lived, what they have worked and agreed on, and everything at the foot of the shell. `relickit.js` has what they are made with: wood, clay, iron and wool of any age, signs, vessels, tools, huts, prints. |
| `guests.js` | Whoever plants a tree feeds somebody: `guestsAt(trees, { region, height })` gives a row for `foundIn()` for each planted tree, and `roundOf(number)` is the round of the one who lives below it, as a function of the time. |
| `laid.js` | Where the traces of a history lie on an island: `placeRelics({ past, height, region, … })` finds a place that suits each of them, at the wall, at the shore, on a hill or in the grass. `pastOn(past, relics)` is the history with these places. No drawing. |
| `reasons.js` | Why is it here? `factsAt(world, [x, z])` says what is around a point: water, an edge, a wall, a way, how much of the drift falls there. `reasonsOf(world)` gives the answer of every find and every secret, with numbers that are true on this island. No drawing. |
| `belongings.js` | What people have made, used and left behind: `kit.hat`, `cup`, `bench`, `boat`, `neighbor`, `harp`, `halfbridge`, `lift`, `terraces` and others. |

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

## A dense world

Everything that stands in a part is a JavaScript object. That is good for some thousand copies. What grows in a world is a list of numbers instead, ten for each plant: `x, y, z`, how far it is turned (in radians), which way it leans (`x` and `z` of the
unit vector that points up), its scale, which form of its layer, its tone from -1 to 1, and its region.

```js
const grown = { layers: [
  { name: 'fern', size: 'bush', forms: [kit.spray(), kit.treefern()], seeds: [1, 2], rows: new Float32Array(rows), solid: 0, reach: 75 },
] }
const where = place('Moss Cathedral').ground(land).grow(grown)
```

`size` is one of giant, tree, rock, bush, hanging, herb and cover. It says how many triangles the best form gets (or `triangles: 800` in the layer), and how far away it still throws a shadow. `reach` is the distance at which it ends: small things rise out of the ground there.
`.grow()` also takes a biotope, and makes the rows by itself (`biotope.js`).

- `cast(part, { triangles: 600 })` makes one surface out of any part. `part('bush').shape(cast(kit.berrybush(), { triangles: 600 }))` is a shape like any other. Nothing is lost: colors stay names, so one cast can stand in every palette. `cast(…).left(80)` says how many of its triangles are left at 80 meters.
- `.marks('crown').grain(2.6)` paints foliage on a smooth body, so many leaves on a meter. A cast plants a few real leaves on its edges.
- `chart(land, { side: 200, cell: 0.5, trail, wet, region })` writes a land into tables. `place(…).ground(chart(…))` draws it from them, fine near the eye and coarse far away.
- `.blocks(24)` is for places with many things that never move: walls, steps, bridges, stones. In every square of 24 meters they become one surface, with simpler forms for far away, and sixteen squares together get another one. Whoever moves, acts, has a self, or waits for a click stays as he is, and so do tiles, light, glass, and casts. Without helpers nothing changes. If somebody leaves a block, the others stand for themselves again. `node test/blocks.mjs` compares the pictures.
- `.regions([{ palette: 'Moss Cathedral', night: 'Night Bloom', mist: 1.2, ground: { soil: 'litter', patch: 'moss', share: 0.5, size: 8, rock: 'beds', way: 'wood' }, air: { spores: 1 } }, …])`: one entry for each number in the table `region`. Soils and rocks are listed in `soils.js`, what can be in the air in `adrift.js`.
- `.wisps([{ smoke: [4, -8] }, { midges: [1, 1.6, 2], size: 1.4 }, { plume: [0, 40, 0], every: 180, lasts: 25 }])` puts signs into the air. `[x, z]` lies on the ground, `[x, y, z]` at a height of its own. There are `smoke` (nine meters high), `specks` that rise from a crack, `midges`, `glint`, `spray` and `plume`. Each may have `size`, `much` (from 0 to 1, or a lambda), `tint`, and a rhythm: `every` so many seconds, for `lasts` seconds, `from` a certain second on. All of them together are two orders.
- What grows is worked out in small steps by the page, and kept while rules, land, way and seed stay the same (`ahead` in `judge.js`, `same.js`). `growingSlowly(rules, land, how)` gives these steps to whoever grows something himself, and `growing()` does all of them at once.
- `.crowd([[x, z, size], …], [near, middle, far], ({ eye, sees }) => [[0, 7], [3, 4], []])` lets the program choose: one list of numbers for each form. `sees([x, y, z], radius)` says whether anything of a ball is in the picture.
- `.view(lambda)` takes the camera of the picture from a lambda, `({ p, t, walked }) => ({ from, look, lens })`. `.sieve(lambda)` takes the same: then the picture is seen from `.from()`, but who is drawn, and in which form, is decided for the camera of the sieve. `high` is how many pixels high its picture is.
- `stage.lens = 'forms'`, `'cells'`, `'layers'`, `'regions'` or `'net'` (the triangles of a chart) shows how it works, and so does `.reveal('forms')` on a place, `stage.layer('fern', false)` leaves a layer out, `stage.grown.bush = 0.4` lets a size grow, and `stage.whose(number)` tells which plant a pixel of the hidden picture shows.
- `Stage.fine` says how fine all of this is drawn: 1 is usual, 0.5 is for a slow computer. The pages of the book choose it together with the number of pixels (`lab.js`), and so does the walk (`wander.js`).
- `stage.ready(canvas, w, h, rest, told)` makes all programs of a picture before it is drawn. `stage.programs(canvas, w, h)` only asks for them and gives the list: which thing, which material, which program.
- Count, do not time: `node checks/dense.mjs`, or in a program of your own `const t = new Thicket(grown); t.choose({ planes, eye }); t.sent.eye`.

## Small places in a wild land

Most of a large land has no way. `finds.js` knows thirty small places for it, each with a clue that one notices from afar, and puts them where they fit: away from the ways, away from each other, facing whoever comes.

```js
import { placeFinds, roomsOf, viewsOf, wispsOf, foundIn, grownAround } from './finds.js'
const list = placeFinds({ seed: 7, height: (x, z) => …, region: (x, z) => 'moor', wet: 0, ways, wonders })   // [{ key, at: [x, z], turn, room, front, … }]
const grown = growing(rules, land, { way, keep: roomsOf(list), views: viewsOf(list, land) })                 // the plants of the land leave room, and the view stays open
const what = part('world').emit(kit.traveler(), points([[0, 0]])).emit(foundIn(list, land), aloft([[0, 0, 0]]))
show(what, place('Silver Heath').ground(field).grow({ ...grown, layers: [...grown.layers, ...grownAround(list, land)] }).wisps(wispsOf(list, land)))
```

- A scene is an object with functions that get `{ seed, high, on, way, pool, hour, answer, … }`: `still` (cast into one surface), `floor` (patches of ground), `moves`, `lives`, and the lists `around` (plants), `solid` (what one cannot walk through, and with a height, what one can stand on), `heard` (sounds), `wisps` and `decks`.
- Whoever comes sees it at once: in a window of 60 degrees towards `front` nothing is higher than a knee.
- Some of them answer slowly. `rests(context, meters)` counts for how many seconds a visitor has been standing still. After twenty of them somebody comes back, a fire begins to burn, or a picture comes together.
- `node checks/finds.mjs` makes all of them, measures and counts them, and places them in 200 lands.

## Who lives there

```js
const moorling = animal('moorling', { weighs: 16 }).lives(({ kind }) => kind === 'heath').awake('day').eats('plants')
const stalker  = animal('stalker', { weighs: 81 }).roams().awake('dusk', 'night')          // no .eats(): it follows from the body
const page = islet.with(pages.food()).once('life', community([moorling, stalker]))
const life = page.make().get('life')
```

What a kind eats is a name: another kind, or a line of the page that says how many kilograms grow on a square meter in a year (without water). `'dead'` and `'litter'` are always there. Three sums do the rest: a body of M kilograms
needs 25 · M<sup>0.75</sup> kg in a year, a twelfth of it if it is `cold`; a tenth of what it eats becomes young (`passes`); and whoever looks for food finds `food · wanted / (food + wanted)` of it. The heavier one eats first.

- `life.count()`, `life.count('heath')`, `life.count('heath', { hour: 19 })`: how many of each. On a page, any word of a map that a kind reads is a place. `life.count([12, 4], { within: 60, hour: 19 })`: how many are within 60 meters of a point. Fewer than half an animal is nobody. `life.room('stalker')` says for how many there would be food.
- `life.where('moorling', 19)` is a map (a `Table`): how many of them there are on a square meter at this hour. `life.best('moorling')` is the place with most of them. Whoever puts animals into a picture takes this.
- `life.arrows`: `[{ from, to, kg, at, hours: [17, 5] }]`, the thickest first. `life.grown()`: what grows.
- `life.years`: 201 rows with good and bad years, `life.of('stalker')` one kind as a list of numbers. `life.gone` says who is lost and when, `life.lasts` whether nobody is. `life.books` and `life.balance`: nothing appears out of nothing.
- `life.without('midge')`, `life.with(animal(…))`, `life.begin((kind, area) => number)`: another life on the same land, whose years begin with the numbers of today.
- `life.why('stalker')`, and as sentences `life.says('stalker')`. On a page, `world.why('life', { of: 'stalker' })` goes on into the land.
- Several areas, each with a life of its own: `community(kinds, { places: 'region' })` with a map of words or a line made by `areas()`, or without a page `community(kinds).over([{ name: 'moor', size: 14000, grass: 1.2, touches: ['sands'] }])`.
  `.roams()` makes one band for all of them. Where a kind is lost and lives next door, somebody comes over now and then (`.crosses(0.1)`).

`everybody(life, 'lodger')` (`nearby.js`) makes whole animals out of these numbers, for whoever puts them into a picture: `.near([x, z], 14, hour)` gives `[{ k, x, z, awake }]`, who is near the eye now, and `k` stays the same for the same animal. `.at(k, hour)` is his place as a function of the hour. `.left(k, [x, z], hour)`: he is out of sight there, and goes home by himself, half of the way in a quarter of an hour. `.taken(k)`: he has been eaten. `.account([x, z], 14, hour)` always comes out even: `{ all: 24, near: 5, far: 18, taken: 1 }`. For midges, `{ per: 2000 }` lets one stand for so many.

On the large island these lines are part of its page (`dwellers()` in `islandlife.js`): `island({ growth: 0.5 }).get('life').count('moor', { hour: 19 })`. They read the maps of the island itself (region, height, drift, wet) and the params growth, swarms and giants, and they bring the param `breath`, so whatever changes the land or the wind changes who lives there: `island().change({ breath: 0 })` is an island whose shell does not breathe. `island().why('life', { of: 'flock' })` says why there are so many of them. `lifeOn({ moor: { size: 7000 } }, { growth: 0.5, without: ['midge'] })` says nearly the same from ten rows of numbers, in some milliseconds and without an island. The rows are measured on the usual one, number 7. `sharesOf(life)` compares with it: `{ flock: 1, stalker: 0, … }`, for whoever puts swarms into a picture. `node checks/ecology.mjs` holds all of it (it makes two large islands, so it goes through the queue for heavy jobs).

## Secrets

Sixteen places that nobody sees from any way. `secrets.js` says what they are and where they lie, and their scenes stand in `hideouts.js`, `dens.js` and `lairs.js`. They are made like the small places above, and have some more: `inside` (what one sees only from inside), walls and floors for the feet, `spot` (where one has found it) and `gift`.

```js
import { placeSecrets, secretsOf } from './secrets.js'
const list = placeSecrets({ seed: 7, height, region, streams, ways, finds, wonders })          // [{ key, at: [x, z], turn, room, level, … }], every one with its door away from the nearest way
foundIn([...finds, ...list], land, { hour: () => 22 })                                // the same functions as for the small places: groundsOf, decksOf, grownAround, roomsOf
world.secrets                                                                         // for a view: [{ key, title, says, at: [x, y, z], room, gift, thing: [x, y, z, turn] }]
```

- `roomkit.js` builds rooms: `netOf({ rows, openings })` and `wall(net, at)` for a wall with round windows and arched doors, `jamb` and `frame` for their edges, `disc` for floors and ceilings. For the feet: `ring` and `fence` (walls), `winding` (a stair), `cake` (a round floor).
- A wall for the feet is a circle `[x, z, radius, top, base]`. With a base one goes through below it, so a door can lie under a wall.
- A surface counts from 0 to 5 across. More than that means a torn sheet, and the picture has holes.
- `node checks/secrets.mjs` walks into every secret and out again, with the feet of the game, on four islands. It also tries what happens in them.
- Some of them know the island they are on. `model` puts the whole land on a table (`land` in what a scene is told, with `land.region` and `land.secrets`), and a light on it goes where the visitor goes. `seen` writes what the shell is on nine trunks: the drawing of `chalk()` is cut into pieces, and each piece lies on the first trunk that the eye meets, so it is whole only from one stone. The row of a secret brings the answer along as its `trace`, from the history of the island.
- In a closed forest, a room keeps trunks out and lets crowns in: `roomsOf` gives `[x, z, r, trunks]`, and large trees keep only the fourth number away. Otherwise every secret would let the sky in. Between a secret and the way stands one large tree (`watch trees` in `regions/forest.js`). A row of `stands` with `first: true` finds its spots with a lambda, before anything else grows.

Every find and every secret also has `why`: a lambda that gets the facts of its spot and gives one or two sentences. A fact that nobody knows is left out, so it has to make sense without any.

## What a history leaves behind

A history (`saga.js`) ends with a list of traces, and each of them has a sentence that says what one sees there. For every sentence there is a scene that shows it, with the signs of those who made it, in their colors, as many as the sentence counts, and as old as it is.

```js
import { saga } from './saga.js'
import { findScene } from './found.js'
import { sceneOf } from './relics.js'
const { traces } = saga(land, { seed: 7 }), trace = traces.find(t => t.key === 'barrier')
show(...findScene(sceneOf(trace), { trace }))                                         // one of them by itself. land: land27.js has one, without an island
island({ seed: 7 }).relics                                                            // all of them at their places: [{ key, trace, at: [x, z], turn, room, … }]
island({ seed: 7 }).past                                                              // the history, and every event and every trace of it knows where on the island it is
```

- A scene of a trace stands in the same table as those of the finds, under `'past '` and the kind of the trace: `const [table, scene] = album()`, `scene('spoon', { room, still: c => … })` (`relickit.js`). Nearly everything in it may be a function of `c`, and `c.trace` is the trace. `leans: true` is for whatever stands with its back to the wall of the shell, `faces: 'sea'`, `'shell'`, `'wind'`, `'land'` for whatever looks somewhere, and nothing for all others, which look at whoever comes.
- Some traces are places that the island has already, a table for two or a jar with a leaf in it. They get no second scene: `findFor(trace)` says which place it is, and then this place belongs to the history.
- What a sentence counts bears its name in the scene ('jar', 'door', 'pole'), and a sign is called what the sentence calls it ('A comb'). `node checks/relics.mjs` reads the sentences of 120 histories and looks for both. With an island it also asks where everything lies. `FAST=1` takes less.

```js
why: ({ delay }) => `From up there one sees at once that the shell breathes. Down here one knows it only ${delay ? `${delay} seconds` : 'much'} later.`
world.reasons                                                                         // [{ key, kind: 'find' or 'secret', title, at: [x, y, z], region, why, event }]
reasonsOf(world, { events: { camp: event } })                                         // the trace of an event (saga.js) is here because of the event, and says so
```

## The large island

```js
import { island, atlas } from './island.js'
const world = island({ seed: 7, water: 0.5, regions: { moor: 'sands', sands: 'moor' }, wonders: { harp: [-40, 100], ship: false } })
show(...world.scene())
```

`island()` answers at once. Whatever takes time is made when somebody asks for it, or in small steps with `await world.prepare(tell)`. `island.ranges` says how far each option goes. `atlas({ … })` is the old name of `island({ … })`, and `atlas('Name')` is an empty page.

- **What it knows:** `world.regions`, `wonders`, `finds`, `secrets`, `ways`, `ring` (a walk), `forks`, `vistas`, `promises`, `tables` (`height`, `wet`, `trail`, `region`, half a meter from corner to corner, each with `.at(x, z)`), `region(x, z)`, `land` (with all floors, for feet), `grown.layers`, `reasons`.
- **After a change** only what hangs on it is made again: `world.change({ years: 300 })`, or simply a new `island({ … })`, because all islands share one store. `world.lines.made` says what this one has had to make, `world.follows('water')` what hangs on an option, with the milliseconds that it took the last time. Regions grow one by one, so whoever carries away a wonder lets only the woods around it grow again. `island.forget()` empties the store.
- **Why?** `world.why('plant', [x, z])`, also for `'land'`, `'water'`, `'soil'`, `'way'`, `'wonder'`, `'find'` and `'region'`, with a point or a key, or only `world.why([x, z])`. The answer is the first link of a chain: `{ name, kind, says, small, where, because: [next, …] }`. `says` is a sentence, `small` one more about the border at which it would be different, `where` a point to look at. If a link has `change`, one can try it out: `link.then(world.change(link.change))` says whether it has come true. `chainOf(link)` in `because.js` gives all sentences.
- **The page itself:** `world.graph()` gives every line with what it reads (`from`), its `level`, its `part` (land, ways, places, grows, lives, or yours), what it is for (`says`), how long it took (`ms`) and how many there are (`many`).
- **A page of your own over it:**

```js
const cairns = atlas('Cairns')
  .param('line', 22, { min: 0, max: 60 })
  .things('cairns', kit.cairn({ stones: 5 }), ({ height, slope, way, line }) =>
    height > line && slope < .4 && way > 2 && way < 5 ? .25 : 0, { apart: 4 })
const mine = island({}).with(cairns)
show(...mine.scene())
mine.why('cairns', [x, z])
```

  Its rules may read `height`, `slope`, `shore` and `brook` (meters to the water), `water` (as in the small pages: how much rain runs through), `wet`, `drift`, `lee`, `region`, `soil`, `kind`, `way` (meters to the next way), `trodden`, `trunk`, `shade` and `trees`, and every other line. So the hut of the islet finds a place here as well: `.with(hut().without('path'))` (`pages.js`).
- **Sockets.** Three maps say nothing until somebody else does: `raise` (meters more land), `grazed` (how much of the grass has been eaten, from 0 to 1) and `thick` (1 is usual). `.with(atlas().map('grazed', ({ region }) => region === 'moor' ? .6 : 0))`: only the moor and its neighbors grow again.
- `world.without('finds')`, also `springs`, `hideouts`, `crossings`, `murmurs`, `plants`: the island without this line.
- **The ways of the other islands** (`trails.js`). The net of ways (`net.js`) has been drawn for our island. On every other one its ways go along with their regions, and none of them has been repaired by hand. A way comes into being only if it is sound: it begins and ends where it says, does not lead through the shell or far over the open sea, and is no detour around half of the island. Then all ways agree about their heights: nothing is steeper than a stair, and between two ways that run side by side there is no wall. If two of them cannot agree, the smaller one goes, and the others try again. The ring comes into every region. Whatever has no way any more gets a trail. Two things are looked after by name: a stair leads to the crack in the shell, as long as it has to be, because the inside of the shell is the greatest secret of every island, and the basket hangs where the shell faces the beach.
  `node checks/isles.mjs 2-160` walks along all of them, `node checks/feet.mjs '{ "seed": 12, "shape": "any" }' more` sends the feet of the game view, and `globalThis.WAYLOG = console.log` tells why a way has not come into being.
- `node checks/island.mjs` tries all of it, also whether the reasons come true.

## A writing without words

```js
const said = chalk([['giant', 'asleep', '+pillow'], 'below', ['shell', 'breath']]).by('ring').also('comb').aged(90)
show(chalkrock(said, { seed: 3 }), place('Silver Heath').from(0, 1.6, 6).look(0, 1.3, 0))
said.lines                                                                            // [{ points: [[x, y, width], …], own, term, pale, dot }], one after the other. 1 is as high as a person
said.signs                                                                            // every term as a drawing of its own
said.says                                                                             // 'Somebody enormous lies on the side with closed eyes and has a pillow. Above, the shell breathes.'
```

- A term is a list: a word, and marks that belong to it. Every word says which marks it takes (`words` in `chalk.js`). A word or a mark with a + has been added by the others, in their color.
- Between two terms stands a relation: beside, and, then, facing, below, above, on, around, under, touch, gives, refuses. `[x, 'is', a, 'or', b]` draws x beside each of them.
- A word of your own is a lambda that gets a pen: `.knows({ comet: p => p.ring(0, .5, .2).line([[.2, .5], [.9, .8]]) })`.
- `reads(sentence, { tongue: 'ours' })` and `'theirs'` are two books of words for the same signs. The others also read from right to left. `key: true`: both know the rock on which the thing itself hangs beside its sign.
- `node checks/chalk.mjs` draws every word, every relation and the sentences of real histories, and looks whether all of the chalk stays on its rock.

## How an island is laid out

```js
const family = layout()
  .rules({ island: ['landing', 'pair', 'pair'], pair: ({ i }) => i === 1 ? ['forest', 'fen'] : ['yard', 'moor'] })
  .wants('forest', { lee: 1, coast: -0.3 })          // from -1 to 1: lee, near, coast, calm, high, wet. Or a lambda: ({ lee, high }) => number
  .borders('fen', 'yard', false)                     // they must not touch. true: they have to
  .shape(isles.crescent({ opens: 'south' }))         // or 'ring', several of them, or a lambda ({ n }) => [[x, z, radius], …]
  .wind(250).heart(isles.shell({ turns: 4, hand: 'left' })).landmarks(8)
const plan = family.at(7)          // layout({ seed: 7, wind: 250, shape: 'ring' }) is short for one island of the usual family
```

A name with a rule is replaced until only regions are left. The shape gives plots, the wind and the shell decide what each of them offers, regions change places until no exchange helps any more, and a judge takes the best of six such islands.
Whatever nobody says is chosen by the number: seven shapes in seven numbers, a wind, from five to seven regions, one of them that becomes large. Number 1 is the island that was made by hand. Every other number is the island on which one walks with `island({ seed: 7, shape: 'any' })`: the shell is the one that has been built, and the gorge and the hollow come only on number 1.
What an island is made of hangs on the number alone. Another wind moves its regions to other places, and leaves its land as it is wherever that is possible. `drawnPlan(plan, { drift: .5 })` lays a pale shade over the map where the drift falls. Directions are those of the compass, 0 is north and 90 east, or words such as `'southwest'`.

- `plan.places`: `[{ key, title, at, radius, out, why, … }]`. `plan.necks` join them, `plan.wonders` are the landmarks, `plan.loop` is a round trip, `plan.way` its points, `plan.spring` the course of the spring, `plan.start` where one arrives, `plan.shell` everything about the shell.
- `plan.edge(x, z)`: meters to the shore, above 0 on land. `plan.region(x, z)`: the key of a region, or `'sea'`. `plan.fed(x, z)`: how much of the drift falls there, from 0 to 1. `plan.high(x, z)`: about how high it is.
- `plan.why('moor')`, `plan.why('needle')`, `plan.why([x, z])`: a sentence. `plan.says`: the island in one or two. `plan.steps`: how it came to be, step by step.
- `.region(region('Glass Flats').radius(50))` adds a region (see below), `.without('hollow')` leaves one out, `.often('forest', 2)` lets it come twice, `one.cross(other, 'shape', 'thick')` takes something from another family, `.text()` says everything again as a program.
- `drawnPlan(plan, { width: 480, way: true })` draws a map as pixels, `mapOfPlan(canvas, plan)` on a canvas. As a line of a page: `.once('plan', layout().shape('ring'))`. It reads `wind`, in degrees, and the number of the world.
- `placesOf(plan)` in `settled.js` puts the regions of the large island there: the same list as `layOut()` in `atlas.js`.

`node checks/layout.mjs` holds a hundred islands to their promises (1 to 2 minutes), `node test/islands.mjs out.png` draws the first 24 on one sheet.

## A region of your own

```js
const glass = region('Glass Flats')                  // all rules know it as 'glass', the first word. region('Glass Flats', 'flats') has another name
  .wants({ coast: 1, lee: -0.5 }).beside('moor', 0.3).radius(40)          // for the plan. .wants can be a lambda ({ coast, lee }) => number
  .rise(({ cell }) => { const { edge, luck } = cell(13); return -0.5 + (1 + 2 * luck) * ease(0, 1.6, edge) })          // meters above the sea
  .ground({ soil: 'shell', patch: 'sand' }).paint('#8fd0d6', '#d9f4ee').light('Glass Tundra', 'Night Bloom')
  .grows(biotope('Flats').rocks(kit.monolith({ height: 5 }), { apart: 7 }))          // or (place) => biotope
  .landmark(({ i }) => kit.needle({ height: 20 - 2 * i }), { at: [0, 4], turn: 'shell' })
  .lives(kit.medusa({ size: 2 }), { many: 3, high: 6 })

show(glass)                                            // the region by itself, after about a second
show(island({ seed: 7, plan: layout().region(glass) }))          // on an island, among the usual ones
```

`show(glass)` makes an islet of it (`alone.js`): its land, what grows and lives there, its landmark, and a way past it. The traveler stands on the way and looks at the landmark, about twice as far away as it is high, and the picture reaches from his feet to its top.
In the haze behind it stands the shell, 130 meters away. `show(glass, place().view({ from: [0, 3, 21], look: [0, 9, 0], lens: 50 }))` is a view of your own, in meters from the middle, with the shell towards -z. What is made of a usual region (`region.from`) needs an island.

One description, two readers: the plan (`layout.js`) and the large island (`settled.js`, `atlas.js`) read the same land. `region()` only writes down what has been said, as the same kind of record as the files in `regions/`.
Whatever is missing follows from the rest: a palette and a soil from `.paint`, how open or thick it is from what grows, a way past every landmark, and the place from which one sees it best.

- `.rise` is told `u` and `v` (meters along the coast and towards the sea, from the middle), `far`, `wind` and `across` (meters downwind and to its side), `noise(size, which)`, `cell(size, which)` → `{ edge, far, slant, luck }`, `luck(name)` and `i`.
- A region may come as often as the rules give it. Each one has random numbers of its own, and lambdas (`.rise`, `.landmark`, `.lives`, `.grows`) are told `i`, the how many-th of its kind it is: 0, 1, 2 …
- Also: `.rock(0…1)`, `.shore(meters)`, `.mist`, `.air`, `.rhythm`, `.stands(part, [[u, v, turn]])`, `.way([u, v], …)`, `.view([u, v], { to: 'needle' })`, `.free([u, v, radius])`, `.thick`, `.tall`, `.hides`, `.wild`, `.thirst` in place of the numbers that would follow.
- `region.from('moor')` begins as one of the ten usual ones, `region.from('moor', 'Red Moor')` as another one like it. In its `.grows(({ usual }) => usual.without('heath'))`, `usual` is what grew there before. `layout().region('moor', { radius: 80 })` is short for a small change.
- `glass.at(4, -12)`: how high is it there? `glass.record`, `glass.plan`: what the island and the plan read. `node checks/region.mjs` holds all of this.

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

## A world as a page

```js
const page = atlas('Islet').size(80, 128).seed(142)
  .param('wind', 250, { min: 0, max: 360 })
  .map('height', ({ x, z, noise }) => 14 * noise(26) - 5)
  .map('drift', ({ x, z, wind, noise }) => …)
  .map('kind', ({ height, drift }) => height < 0 ? 'sea' : drift > 0.45 ? 'wood' : 'heath')
  .things('trees', kit.umbrella(), ({ kind }) => kind === 'wood', { apart: 2.8 })

const world = page.make()                       // nothing is worked out yet
world.get('trees')                              // only what the trees need
world.change({ wind: 90 }).get('trees')         // only what hangs on the wind
inWords(world.why('trees', [1.1, -10.4]))       // why does one stand here?
```

What a rule reads stands in its brackets. `page.change('drift', ({ drift, breath }) => drift * breath)` gives a line that is there already another rule: under its own name, the rule finds what the line has said so far, and whatever reads the line follows. It works for `.map` and `.things` with a lambda, and for a page that is joined with `.with()` later.

The compiler works by itself. `page.make({}, { by: 'written' })` runs every rule as it is written, `'js'` melts them in JavaScript, and `'four'` is the usual way.
A rule that is melted into its readers has no table and no entry in `world.log` any more (the entry of its reader says `melted`). A rule keeps its own table if it draws numbers with `rng()`, or uses a name from outside
without `told(rule, { name })`, or asks a list for more than `.near(meters)` and `.far`.

The ground of a place can ask such a rule for every pixel: `chart({ height: world.get('height') }, { region: world.card('kind') })`. `card.follow(otherWorld)` sends the params of a changed world, and
`world.card('kind', { wind: ({ t }) => 9 * t })` lets one of them change with time.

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

## A kit of your own

```js
const mine = kit('Mine')
  .measures({ span: 1.4, storey: 2.8 })
  .materials({ card: { tint: 'foam', shade: 'slate' } })
  .things({ post: ({ thick = 0.12 }, { storey }) => part('post').shape(box({ width: thick, height: storey, depth: thick })).matter('card') })
  .about({ post: { says: 'It stands where two walls meet.', tags: ['piece'], front: null } })
  .role('tree', 'post')

show(mine)                                       // a page with everything in it
mine.check().text                                // which promises are not kept, and by whom
show(bare.valley().in(mine.or(reed)))            // a world. Reed plays whatever is missing
```

A thing is made by a lambda. Its first brackets are its options with their usual values (they are read from its text, so write them there), the second ones the measures of the kit. With its usual options, an asset is made,
measured and cast only once, so `Math.random()` in it is a mistake, and `.check()` says so. Any part can wear the looks `worn`, `leaned`, `sunk`, `broken`, `overgrown` and `lit`; `.look(name, (part, amount, measures) => part)` adds one.

A habit gives a number for a spot. Where a place has said how many and not where (`.asks('cup', 3)`), each thing throws eighty darts and takes the best one. Where the spots are fixed, the number is a weight for the choice.
Errors have the codes E660 to E678.
