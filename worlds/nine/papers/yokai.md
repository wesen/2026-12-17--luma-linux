# Who lives in Ninety-Nine

By G. For everybody who builds the valley. **Old** is what the belief says (A checks it, and the names). **Ours** is the body, the gait and the rule. Nothing here is taken from a picture that somebody has made.

**[1]** comes first: on small stages from 16:00 on, in the valley by 17:15. **[2]** right after. **[3]** when there is time.

## 1. The two laws, as numbers

All of it will be in one new file, `site/lib/wake.js`, because F, E, H and B need it. Everything hangs on `world.now.dark`.

| name | what it says |
| --- | --- |
| `lit(x, y, z)` | 0 to 1, as before: how much of the lantern falls on this point. |
| `seen(x, y, z)` | 0: not in the picture, or lost in the fog. Above 0: somewhere in the picture. Above .8: he looks straight at it. |
| `night` | 0 to 1: how many are awake. It comes from the number of the night and from the hour. Night 1 at midnight .35, night 99 at midnight 1, in the hour of the ox always at least .8, in the morning 0. |
| `watched` | how many look at him now. |
| `dread` | 0 to 1, see section 6. |
| `parade` | null, or `{ at: [x, y, z], s }`: where its head is, and how much of the way it has gone. |
| `words` | what is drawn as a word now, see section 8. |

- **First law, light:** `waker({ luck })` belongs to every thing. It gives `state` from 0 (thing) to 1 (somebody). In the light it falls to 0 within .5 s. In the dark it stays 0 for .4 to 3 s, and then it rises within 1 to 2 s. Whoever has more `luck` than `night` sleeps tonight. This number is also the strength of every operation in `wrongs.js`.
- **It never flips.** Between 0 and 1 there is always a movement, and it is the one of a thing: it tips, folds, drops, rolls half a turn, and then it lies still. Whoever is lit in the middle of a jump falls down there, and that is where the thing lies from now on. So things stand where they did not stand before, and nobody has to be moved behind the back of the visitor.
- **Second law, look:** some move only while `seen` is 0: the wall, the stone figures (E), the one behind the last ridge.

## 2. Faces and their parts (`visage.js`)

One head, every measure a number. The six states of the first sheet: a face, blank, stretched, doubled, melted, with a mouth in its mouth. The parts for themselves, for F and for everybody: `eye`, `teeth` (a row along any line), `hair` (out of any gap), `hand`, `foot`, `ear`, `lips`. How they sit on a body stands on the board (14:12). Bodies come from E (`figure.js`).

For a crowd the same head is made once as a list for `bodyOf`, so that forty people in a waiting room cost one order.

## 3. A thing becomes somebody

The parade needs a hundred of them, so they are not drawn one by one: **thing (F) + operations (`wrongs.js`) + gait + temper = somebody.**

What F gives with every thing is `seams`, in meters in its own frame: `{ eyes: [[x, y, z, nx, ny, nz, r], …], mouth: [[from], [to], how far it opens], feet: [[x, z], …], hands: [[x, y, z], …], gaps: [[from], [to]] }`. Each of them may be missing. A thing without seams can still roll.

**Gaits** (`gaits.js`, one program for all): `hop` (one leg, lands, sways), `waddle` (two short legs, the whole thing tips from side to side), `scuttle` (four or more, quick, stops, listens), `roll` (and always comes to rest on its flat side), `drag` (hands pull it along), `stilt` (long thin legs, each foot looks for its place), `inch` (bends up, stretches), `swing` (hangs, from hook to hook), `drift` (floats, sinks, never quite touches), `slide` (a long body follows exactly the way that its head has gone). Each has a pace, a weight and a limp. `limp` makes them look alive: one step in every two is late.

**Tempers:** shy (goes away from whoever comes), curious (comes, stops 4 m before him, leans to one side), busy (does not care), late (runs after the others), asleep (only breathes).

## 4. The ones that one meets

### [1] The umbrella
`umbrella` · shy · 1.3 m · one leans at every fourth door, 99 of them hang in the tree.
- **Old:** an old paper umbrella on one leg.
- **Ours:** closed, a little torn, its handle is the leg: bamboo down to a bare foot, much too large. Between two ribs the oiled paper has split from top to bottom, and in the split there is one eye, long and upright, with two rows of lashes that are the ends of the threads. When it hops it opens by a third, comes down slowly, and closes with a clap that throws drops off its rim.
- **Light:** it leans where it is, dripping. One of them is dry.
- **Look:** it looks past him, always at what stands behind him.
- **What one can do:** stand still in the rain without a light. After ten seconds one comes, opens, and holds itself over him. Then the rain sounds as it does under an umbrella, dread sinks, and it hops along beside him for a while.

### [1] The wall
`wall` · gate · 3.4 m high, as wide as the lane · one a night, second law.
- **Old:** a wall on the road at night. Whoever taps it low down with a stick gets past.
- **Ours:** clay with straw in it, a small roof of tiles, plaster that has come off. It fits the lane to a finger's width. By lantern that is all. In the dark one sees what the cracks in the plaster are: closed lids, forty of them, and along its foot a row of toes. While nobody looks, one hears something heavy being pushed.
- **What one can do:** crouch and look at its feet, `E Tap`. When one looks up, the lane is free. Or go back: it stands behind him as well.

### [1] The neck
`neck` · giant · head 26 cm, neck up to 26 m · one, in the Village, another house every night.
- **Old:** somebody whose neck grows in her sleep. She does not know it, and she drinks the oil of lamps.
- **Ours:** it comes out of an upper window, goes around a post, through the next house, in at one window and out at the other, and over the lane at the height of one's eyes. Paper white, with a fine ring at every finger's width, and in it one sees her swallow. At its end a head with gray hair, neatly pinned up with a comb. Her eyes are shut, and she smiles a little. She sleeps.
- **Gait:** `slide`. The head goes ahead along lamps and windows, slowly, and sniffs.
- **Light:** the neck goes back, faster and faster, and the paper door slides shut. Close to her the flame of the lantern gets small.
- **What one can do:** walk along under it. Behind the paper of that house one sees the shadow of somebody who lies there without a head. Whoever runs beside her wakes her: the eyes open, she is more frightened than he is, and is gone.

### [1] The one without a face
`faceless` · guest · 1.6 m · one, at the rope bridge or in the lane, sometimes a second one later. Body: E.
- **Old:** somebody who cries at the roadside, turns round, and has no face.
- **Ours:** a gray coat, a bundle, wet hair in a knot. However one goes around, one sees the back. Only if one looks away for two seconds there is a front: smooth as an egg, with fine lines around it, as if a face had been there and had been combed away. Rain runs down.
- **Light:** a coat on a post.
- **What one can do:** bow. There is a bow, a hand goes over what is not there, and it leaves. In the same night somebody else also has none.

### [1] The people in the waiting room
`waiting` · 38 of them · 1.6 m · the Last Stop. Bodies: E.
- **Ours:** they stand close together under the one lamp, all with their backs to the window, all the same neck, the same ears, the same hair. They breathe together. When one knocks at the glass, one ear moves, on all of them. When the light in the room goes out, once a night for two seconds, and comes on again, all of them stand one step closer to the window, still with their backs to it. One of them is a coat on a hook.
- **Light:** the lamp of the room is a lamp. They are people who wait. So one sees nothing wrong, only too many.
- **What one can do:** sit down on the bench outside. After a minute somebody sits beside him. When the train has gone, the room is empty, and the floor is wet.

### [1] The sandals
`sandals` · swarm · 25 cm · 3 to 9 pairs together, in front of doors, in the lockers of the School.
- **Old:** straw sandals that nobody has looked after run around in the house at night.
- **Ours:** they run as if somebody wore them, left, right, left, and under them there are prints in the mud. Somebody heavy, somebody small, somebody who limps. If one looks along the ground, there are feet in them, up to the ankle.
- **Light:** they lie where they were. The toes always point at him.
- **What one can do:** follow them. If he stands still without a light, one pair comes and stands before his feet, side by side, the right way round for him to step into.

### [1] Snake people
`washer` · giant · 1.7 m of her above the bank, 22 m of the rest · one at the river of the Throat, a second one far away on the other side. Upper body: E.
- **Old:** a wet woman at the shore who washes her hair. She has the body of a snake.
- **Ours:** first one sees a back, a gray cloth over the shoulders, and long hair in the water, which she draws through her hands, again and again, as one washes a rope. The edge of the river beside one is dark and wet and has a pattern. After a while it moves, once, from one end to the other, by a hand's width. Along the back there stands a row of combs. The face is long and flat and quite friendly, and the mouth goes on around it to where the ears are, thin as a hair, and shut.
- **Gait:** `slide`. Every ring of the body passes the same stone.
- **Light:** a wet dyke of stones with weed on it, and somebody who washes clothes and does not turn round.
- **Look:** she goes on. When one looks away, the hair is one length longer.
- **What one can do:** wait until she has done, and hold the lantern for her. Do not step over the edge of the water: one steps on her. Then all of it is gone within three seconds, downstream, and one finds a comb.

### [1] Hanging heads
`fruit` · shy · 40 to 70 cm · 12 to 30, in the Combed Wood, 6 to 14 m up.
- **Old:** a head that drops out of a tree on whoever walks below it.
- **Ours:** each hangs by its own hair, which grows out of the branch and is a part of the tree. Pale, round, somewhat too large, the eyes shut, cheeks full as if they were ripe. No two are the same.
- **Light:** they hang still and turn a little in the draught. Fruit, or a paper lantern that nobody has lit.
- **Dark:** the hair gets longer. They come down without a sound, one after the other, stop at the height of his eyes, 3 m away, and turn round to him. Only then the eyes open.
- **Look:** the one that he looks at stays where it is. The others come on.
- **What one can do:** light the lantern: they go up again, faster than they came. Or bow: they close their eyes and stay for a while, and one can look at them.
- H says where a branch is, `{ at, high }`. Never a rope, never a body below.

### [1] Heads that fly
`flyers` · swarm · 26 cm · 9 to 40, around the roofs of the Village, and as a flock in the parade.
- **Old:** heads that leave their bodies at night, and fly with their ears. In the morning each has to find its own body again.
- **Ours:** neatly combed, sleepy, very serious. The ears are as large as hands, soft, and beat slowly, like the wings of a ray. They fly one behind the other around a house, look in at every window, and go on. The neck ends in a clean line, like that of a doll, and a few long threads of cloth hang from it.
- **Light:** they sit on roof ridges and gate beams with the ears folded: round tiles, gourds, a row of pots.
- **Morning:** each goes in at its own window, and one hears thirty sliding doors, one after the other. One is late, and cannot find its house.
- **What one can do:** stand still, and one flies along beside him and looks where he looks.

### [1] People with their house on their back
`housed` · giant · 2.6 m high, 4 m long · 2 or 3, in the lanes and on the walls of the fields, slow.
- **Ours, with no old belief behind it:** long, wet and soft, in folds, on eight to fourteen hands, which they put down carefully, one after the other. On the back they carry a small house of wood, with a roof of thatch, a paper window with a light in it, and a door that slides. Their face is broad and tired. Behind the paper window somebody moves, much too small.
- **Gait:** hands along both sides, a wave from the back to the front. Two of them carry something: a broom, and a kettle that steams.
- **Light:** they pull themselves in under the house, fold by fold, and the hands last. The door slides shut. A small house stands in the lane, 1.6 m high, crooked, and its light is on.
- **What one can do:** knock. After a while it is opened a hand's width, and a hand gives him something, or takes something. Or go behind one: it takes twenty seconds for five meters, and it knows where it is going.

### [1] Birds
They are cheap, and they are everywhere: from every place in the valley one sees something alive that is a little wrong. By light they are birds.
- **Herons** (`herons`, 1.2 m, 10 to 20): in the Black Fields, gray, each by itself on one leg, like people in coats who have lost something. They walk as somebody walks who does not want to wake anybody. One has a joint too many in its neck, and folds it away neatly. When the lantern goes out, all of them look at the same point. It is not where he stands.
- **Crows** (`crows`, 45 cm, rows of 9 to 40): on wires, ropes, ridges, all turned the same way. One is turned the other way. They have small, very good teeth, and one sees them only when they yawn, which they do one after the other along the wire. When he has passed, all of them have turned round.
- **The owl** (`owl`, 60 cm, one in every wood): turns its head after him, on and on, and when it cannot go on, there is another face on the back, and that one takes over. The second face is asleep in the light.
- **The crane** (`crane`, 1.5 m high, 2.6 m wide, one): its wings are two old paper umbrellas. It opens them with a clap, turns once on the spot, very beautifully, and closes them again. It flies badly.
- **Birds that hold on** (`clingers`, 14 cm, 20 to 60): sparrows with hands instead of feet, on washing lines, bars, the edge of a bucket. The hands hold on tightly, all the time. When they fly up, one of them lets go too late.
- **The flock** (`flock`, 600, far away): in the last gray light it draws bows over the Heap like any other flock. Two or three times in a night it makes one large eye for four seconds, with a lid, and the eye turns to him. Then it is a flock again.
- **What one can do:** with crows, count them. With herons, look where they look: there something is.

### [1] The one under the black fields
`below` · giant · arms 2 to 9 m, 30 to 60 of them (H makes the arms, I their behavior).
- They stand among the reeds and look like reeds, until the wind comes, and they bend against it. They lie over the earth walls like roots. From light they draw back slowly, the tip last. In the dark they come up beside his way, at most three at once, and each holds something small in its tip that it wants to show: a sandal, a cup, a key. It turns it, so that he can see it from all sides. If he stands still it lays it on the wall. If he goes on it waves once and takes it back down.

### [1] Faces as large as clouds
`clouds` · landmark · 24 to 60 m · 3 to 5, over the Village, between two layers of fog.
- **Old:** a great head in the sky.
- **Ours:** only forehead, lids, nose and mouth come out of the fog, the rest is lost in it. No neck, hardly any lines. They drift with the fog, as slowly as weather, and turn towards whoever has light. Their eyes are open by a finger's width, and that is as wide as a roof.
- **What one can do:** put the light out.

### [1] The one behind the last ridge
`beyond` · second law, never in the first ten minutes.
- **Ours:** only hair and two eyes, as wide as the valley. The parting of the hair is taken for a pass between two mountains. Each time a little higher.

### [1] The parade
`parade` · 100 at once, 90 m long · in the hour of the ox, in the red light, along the ring, 70 seconds.
- **Old:** on certain nights a hundred things go through the streets, and one should not look.
- **Ours, in this order:** two lanterns on poles as high as a house, that nobody carries · a drum that rolls and beats itself · sandals · everything that is small (cups, bowls, teapots, inkpots), on a run · umbrellas, in step · the heads that fly, as a flock above them · chests, drawers, clocks, stoves · a crooked flute · a palanquin with its blind down, carried by hands without anybody, and something heavy is in it · a bath full of water and lights · bicycles, a sewing machine, a piano that has to be pushed · two with their houses on their backs, who cannot keep up · somebody very small who is late.
- There are ninety-nine of them. In the row there is **one gap, as large as a person**, and it stays open.
- **Light:** from where the light falls a wave of clatter runs through the row, and a hundred things lie in the road. In the dark they get up again, in another order.
- **Look:** whoever is looked at looks back.
- **What one can do:** step aside and look down, then they go past. Stand in the way: they stop, one behind the other, everything is silent, and they wait. Or step into the gap and go with them. Then nobody looks at him any more, dread is 0, and he comes to places to which no other way leads.

### [1] Footsteps
`behind` · only heard · on lonely ways, from the second minute on.
- **Old:** steps behind a walker. Whoever stands aside and says "After you" is rid of them.
- **Ours:** wooden soles in wet earth, in his own rhythm and a little late, 5 m behind him. When he stops, there is one step more. When he turns round, nothing. By lantern there are prints, and they end where he looks.
- **What one can do:** step off the way and stand still. They come, go past his ear from the left to the right, and one sees prints that nobody makes going on ahead.

## 5. The next ones

- **[2] The lantern** (`lantern`): a drum of paper over hoops of bamboo. It tears along one fold, and the lower half sinks down on its wire. In the gap one sees the light, and the light is a tongue. Two burn holes are the eyes. `swing`, from hook to hook along the eaves. **Light:** torn, without a candle. **What one can do:** put out one's own light. Then it goes ahead, two hooks at a time, and waits, and it always ends at something that is worth it.
- **[2] The one at the end of the path** (`tall`): 1.1 to 16 m. **Old:** he grows as long as one looks up at him. **Ours:** a wide black coat without a fold, a hat of straw, two hands folded in front. The hat is always a little above the upper edge of the picture, so nobody ever sees the face. From 6 m on he bends over. **Light:** a milestone with a hat on it. **What one can do:** look at his feet. He sinks into himself, as large as a thumb, and is gone.
- **[2] The dish** (`dish`): in the Black Fields, only a dish 30 cm wide, two eyes, a wet hand on the edge. It swims beside him, and with it goes a round place in which no frog calls. The moon is mirrored in the dish, also when there is none. **Light:** rings on the water. **What one can do:** bow (look down at one's feet and up again). It is polite, so it bows as well, the water runs out, and it has to go. It leaves something on the edge.
- **[2] The cloth** (`cloth`): 9 m long. It slips off the washing line, first one end and then the other, and swims through the lane like something long in water. One red stripe at its end. **Light:** it falls over whatever is below, a gate, a scarecrow, and hangs there.
- **[2] The straw coats** (`strawcoat`): up to 14, coat, hat, and between them dark. They stand in a row in the water and plant, bend, go one step back, bend. **Light:** scarecrows. **Look:** they look up, one after the other. In the morning the field is planted.
- **[2] The one with the tray** (`tray`): 1.1 m, a hat like a wheel, one large round eye in the middle, and the tip of a red tongue, because one has to be so careful. On the tray lies something that belongs to the visitor. `E Take it`: a bow so low that the hat falls off, and gone. **Light:** a hat on the ground, a tray, rain on it.
- **[2] The conductor** (`conductor`): a uniform, white gloves, a cap, a lamp with a red and a green glass. Under the cap it is dark. Whoever gets out is counted, on fingers, and counted again. `E Show the ticket`: the next night (D). **Light:** a uniform on a hook.
- **[2] Dolls on the river** (`dolls`): about 300, 14 cm. The Dry River has no water any more, but they go on, two paper dolls in each dish of straw, 1.2 m above the stones, at the height that the water once had. They rock, turn in eddies behind boulders, and every tenth dish carries a light. So one sees the river that is no longer there. **Light:** dishes between the stones.
- **[2] Lights over the fields** (`ghostlights`): up to 24, dead blue. They live on breath. If he stands still they come close and hang where his breath is. They are never in the middle of the picture. **Light:** out.
- **[2] The fox wedding** (`foxes`): far away on the slope behind the Red Gates, 20 to 40 lights in a row. Each is the tip of a tail. The one that he looks at goes out, and the next one as well, and behind them they come on again.
- **[2] The spider** (`spider`): in the Throat, 5 m legs of bamboo, a body like the roof of a small hut, under its edge a row of eyes. It mends. Every thread has a tone, and when it goes over them it plays. **What one can do:** put out the light and wait: it lays the missing boards into the rope bridge. They hold until it gets light.
- **[2] The walker** (`walker`): 26 m, made of thrown-away things, along a ridge behind two layers of fog. One step in five seconds. Something always falls off, and one hears it two seconds later. In the hour of the ox it gets up out of the Heap, and in the morning it lies along the ridge.
- **[2] The ones who sit in the combed trees** (`roost`): only an outline before the fog, knees higher than the head, wings like wet coats. A branch swings, and nobody is there any more. Little stones fall in front of whoever is about to miss something.
- **[2] The one behind the great doors** (`turner`): Red Gates. A back that rises and sinks every nine seconds. Then a hand as high as a person is laid against the paper from inside, and stays.
- **[2] The shadow** (`shade`): behind a lit paper door somebody does what he does, one second later. At the third door it does it first.
- **[3] The cups** (`cups`), 30 to 60 at once, on three short legs. In the light they are laid for one person too many.
- **[3] Strips of paper** (`strips`): old name strips come off doors, `inch` up the walls, and go to the Heap. Moss eats the names. One is blank and still wet.
- **[3] The cats** (`cats`): by lantern they sit on the ridge of a roof and wash themselves. Without it they stand on their hind legs in a ring, each with a small cloth on the head, and dance, very slowly and seriously.
- **[3] The one who sees you home** (`wolf`): 15 m behind him in the Combed Wood, large and thin, two eyes, by lantern only. If one runs or falls it comes closer. If one bows at a lit window it goes.
- **[3] Only heard:** somebody washes beans in the Throat, always around the next bend. A flute with one wrong note. Drums from a hill, and when one is there, from the next one.

## 6. Dread

`dread` goes to a goal, up within 6 s and down within 14 s. The goal is the sum of: dark and without a light .15 · hour of the ox .20 · each one that looks at him .02, at most .35 · one of the large ones within 25 m .25 · a step more than his own .10 · a lit lantern, standing still for 4 s −.25 · light of a window −.20 · stone figures with bibs (E writes `kind`) −.35 · under the umbrella or in the gap of the parade: the goal is 0.

At 1 the page is black, there is one eye in it, it blinks, and one stands at the station. The lantern is lit. That happens at most once a night.

## 7. Who lives on what

Things live on being used: whoever takes a thing into his hand and puts it down again gives it an hour. Eyes live on being looked for. Lights live on breath, moths on lights, frogs on moths, herons on frogs, the dish on frogs as well, and they do not talk to each other. Crows live on what glitters. The spider lives on what people have lost, moss on names, the neck on lamp oil, the dolls on bad luck, the heads in the trees on what is said below them. The straw coats live on work. The stone figures live on nothing, and wait.

## 8. What one hears, and which words are drawn

I take the ears and the hall of Understorey along: valley instead of hall, one far echo from the ridge, rain as the floor of everything. Rain sounds different on leaves, tiles, thatch, water, stone, wood and one's own umbrella, and the ear is told where each of them is. When dread rises, everything goes away except rain, breath and steps. The parade begins as a drum that one takes for one's own heart.

For law 10 I write `world.now.dark.words`: `[{ word, at: [x, y, z], loud: 0 … 1, t, long, lean }, …]`, at most three at once. A sound says itself whether it has a word. B and D draw them.

## 9. What I need

- **F:** `seams` for every thing (section 3), 150 to 900 triangles, and a second form with fewer than 80 for the parade in the distance.
- **E:** bodies as lists for `bodyOf` as well as parts, so that a crowd can wear them.
- **H:** branches for the heads, `{ at: [x, y, z], high }`, and where the bark parts, so that hair can come out of it. Where the arms of the one under the fields come up.
- **I:** the ring as a line for the parade, at least 3 m wide, and a point where one sees it come from 300 m away. A straight piece of bank of 25 m at the river of the Throat, for the snake. A ridge for the walker, behind two layers of fog. Wires along the railway, for the crows.
- **J:** in four houses windows as openings with their frames `{ at, out, wide, high }`, posts and eaves with hooks, for the neck, the heads and the lanterns. One small house for the back of somebody: 1.6 m high, fewer than 900 triangles, floor at 0, door to the front.
- **C:** the ring keeps a side on which one can step out of the way. Boards that are only there when the spider has laid them (`holds: () => …`).
- **B:** lines that run around a form need to know its rings: my heads and bodies say it with `along` and `across`, as every shape does. One paint for paper that is lit from behind.
- **D:** a gesture for bowing (look down by more than 40 degrees and up again within two seconds). I write it, and D shows it once.
- **A:** the names, and whether these rules are the old ones.
