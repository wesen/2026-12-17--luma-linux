# Ninety-Nine

The third world, made with the engine of the book. This file is the brief for everybody who builds it. It is a fork of Understorey (branch `nine`, from `under-rc`), so files may be changed in place; Understorey and the book stay as they are.

The user's own words: "I want you to create a third 'world kit' which is for horror manga style atmospheres and yokai and all that." He also said about Understorey: "atmosphere is great", and: "don't worry too much about the strangers and story at this point." So: **atmosphere first.** Look, places, creatures, sound. No plot. And all along he has wished for: dense, varied, composed; wonders worth the way; little secrets off the way; animals, ecosystems, swarms; everything derived from systems that can be composed; beautiful, inked, like a manga.

## 1. What it is

**After a hundred years a thing gets a soul. So people throw it away in the ninety-ninth.** That is an old Japanese belief (tsukumogami). This is the valley where they threw it.

A village in the mountains, in the rain, at night. Nobody lives there any more, and in many houses there is light. One arrives on the last train. The number is the night (`Night 1`), and the night is the seed. One does not go on to another place, one *stays another night*, and in every night the valley is laid out in another way. In the first night few are awake, in the ninety-ninth all of them.

**The user has sent nine pictures as a direction** (after the first version of this brief): two masters of Japanese horror manga, and a contemporary comic in black, bone and flat red. So it is to be **stronger** than a quiet folk tale: faces, eyes, teeth, hair, bodies and houses that have grown into one another, grotesque, surreal, beautifully drawn. We take what belongs to nobody, their techniques, and leave what belongs to them, their figures and motifs (section 6).

It is slow, and it does not jump into one's face. One is looked at. Things stand where they did not stand before. There is one too many. What was a stair is a row of teeth. There is no blood in it: no wounds, no corpses, nobody is hurt or killed, nothing that looks like somebody hanged. Now and then something is funny or kind, and that makes the rest worse.

### The idea that carries the kit: a horror is an ordinary thing and one operation

Umbrella, chest, door, stair, tree, lamp, piano, house, face: ordinary things, well drawn. And a small set of **operations** that can be applied to every one of them, each with a strength from 0 to 1:

| operation | what it does |
| --- | --- |
| `eyed` | eyes open in it: in knots of wood, in petals, in paper, in a row of buttons. Irises are rings. They follow one |
| `toothed` | an edge becomes a row of teeth: a step, a lid, a keyboard, a fence, a platform |
| `haired` | hair grows out of a gap, long, black, heavy, wet; or a thing is made of braids |
| `melted` | it sags and runs, slowly, like wax; two that stand close grow together |
| `stretched` | one part is far too long: a neck, an arm, a corridor, a shadow |
| `nested` | it has itself inside: a doll in a doll, a mouth in a mouth, a room with the same room as small as a box |
| `sliced` | it is cut into straight slices, neat as drawers, each a hand further to the side, and between them one sees what is in it: another thing |
| `handed` | hands, feet or legs where none belong: under a chest, on a clock, along a wall |
| `faced` | the whole of it is a face, but only from one place |

They can be composed (`haired(sliced(chest))`), they work on every asset of the kit, and they are the same functions everywhere, with lambdas for where and how much. The strength follows the light: **in the light of the lantern it is 0, an ordinary thing; in the dark it grows.** Every night draws other pairs. So nobody has to invent four hundred monsters: thirty things and nine operations are enough, and the visitor soon understands the rule and is afraid of every umbrella.

F and G build them together in one file (`wrongs.js`): F for whatever stands, G for whatever moves.

## 2. The laws of the look

0. **Empty first.** This world is sparse. A page of this kind is mostly blank paper or mostly black, and in it stands one thing that one looks at. In every view: at least half of the picture without a single line (fog, sky, water, snow-white wall, solid black), **at most three things** worth looking at, and only one of them near. Fine lines are precious: they lie where the shadow lies, on a face, on hair, in the one thing that matters, and thin out into nothing beside it; nothing is hatched all over. A field is flat black water with one post in it. A lane is two black roofs and a strip of fog. Where another world would put twenty things, put one, and make it right. Density is an event here: the Heap, the gates, the thousand figures, the parade are the only places where there is much, and they hit one because everything before them was empty. So: large quiet shapes, long ways between things, silence.
1. **Ink on paper, and the ink follows the form.** White paper (`#f8f8f6`, not beige: the user, 15:10), black ink. Lines run around a cheek, in rings around an eye, along a neck, close and thin, thicker into the shadow, so that everything looks round, wet and touched. Where shadow is deep, it is not gray but **fine vertical scratches**, close together, like rain or an old film: that is the ground tone of the whole world. Hair is a black mass with cut-out lights in it.
2. **Black first.** Large black shapes with clean edges, light cut out of them. Rain is white scratches in the black, and black lines before what is light.
3. **Hardly any color, and then one of two** (the user, 14:27: "only red color if at all, or yellow. and more sparse"). Black, white paper, and plain grays between them, without a tint: no slate, no blue, no brown, no green, nowhere. **Most views have no color at all.** Where there is one, it is either a **flat red** (`#d8231a`: lilies, gates, bibs, a tongue, a disc in the sky) or a **dull flat yellow** (`#d9a92e`: a lit window, a lantern, an eye), never shaded, never glowing, like a second printing; and **never both in one view**. By district: the halt, the Village and the School have yellow windows; the Gates, the Thousand and the Dry River have red; the Black Fields, the Combed Wood, the Throat and the Heap have none, except for one single thing. In the hour of the ox **the paper itself turns red** (section 3), and then there is no yellow.
4. **The light of one's lantern makes a thing of it. Where it does not shine, it is somebody.** One carries a paper lantern (F, or a tap): a small circle, 5 to 7 m, with a soft edge that sways. An umbrella leans on a wall. One puts the light out, and it opens its eye. This is the law that everybody builds on. A few follow a second law: **it moves only while nobody looks** (stone figures, the wall, the one at the end of the path).
5. **Nothing is quite straight.** What people have built leans, sags and is tired: posts one to three degrees, roofs hang through, worn steps, no two windows alike. As if drawn by somebody whose hand is not steady.
6. **Many, and one too many.** Rows, hosts, repetition: ninety-nine umbrellas, a thousand small stone figures, two hundred gates, a row of shoes, a waiting room full of people with the same face. And always one that is not like the others. (A rule for the generator: `oneTooMany`.)
7. **Much too large.** In every view something very large that one takes for landscape at first: a hill, a field, a roof. Then something of the size of a person, and something small and very exact. Fog in layers, ridges behind ridges, each a flat shape, a step lighter than the one before it.
8. **Dread** is a number between 0 and 1 (`world.now.dark.dread`). It goes up when somebody looks at one, in the hour of the ox, close to the large ones, and in the dark; it goes down near stone figures with bibs, and when one stands still with a lit lantern. The picture shows it: strokes run from the border to the middle, hatching gets denser, the hand that draws gets less steady, verticals bend a little, tones sink into black; the sound goes away until one hears only rain and one's own steps. At 1 nothing bad happens. The page turns black, there is one eye in it, and then one stands at the station again.
9. **Panels.** A manga cuts to a close-up, and so does this page: when something important happens beside the picture's middle (an eye opens, a door slides, somebody turns his head), a small panel cuts in for about a second, a circle or a slanted strip with a clean white edge, and shows it from near. Rarely, at most once a minute, and never twice for the same thing. Title, train, journal and the way from one night to the next are laid out as pages of this kind.
10. **Sounds are drawn.** In a manga one sees what one hears. So a sound that matters stands in the picture as a word, drawn by hand, large, slanted, shaky, where it comes from: the rain on a tin roof, a door, a wooden clapper far away, something wet that moves behind one. It grows with the sound, shakes, and is gone with it. Black with a white edge, in the red hour white. Few, and large. Own words, made for this world, short (`ZAAA`, `KII`, `TOK`, `HYUU`, `SHH`), a dozen in all. With the sound off they are the sound.
11. **Skins.** Three surfaces that every asset can wear, as marks: **eyes** (a field of lids, close together, each a little different; they open one after the other, and all look at the same point), **blisters** (small half round bumps, each with its own light and shadow line), **folds** (wax or cloth that runs down in layers and drops). They are drawn by the program of the surface, so that they cost nothing in triangles.

## 3. Time: a night

As in Understorey a round lasts twelve minutes (24 hours of the engine, an hour is 30 seconds), and `passing(hour)` stays as the place for the bright part.

- **The hour of meeting** (hour 14 to 16; the walk begins here): the last gray light. One can still see everything, and cannot be sure who it is.
- **Night** (16 to 3): the moon behind fog, rain. Things wake up, more and more of them.
- **The hour of the ox** (3 to 5, about six and a half minutes after one arrives). One stroke of a bell, and **everything turns red**: sky, fog and water are one flat red, whatever stands before it is black, only eyes, teeth and paper stay white. It lasts about 70 seconds, and nothing else in the world looks like it. In this light comes **the parade**: the hundred things come out of the Heap with their lanterns, drums and a crooked flute, and go once through the valley along the ring, about 70 seconds. One sees them from far away as a red chain of lights on the slope, then one hears them, then they are there. Whoever stands in the way should step aside. If one shines on them, a hundred things lie in the road.
- **Night** (5 to 10.5): quieter, the rain gets thinner.
- **Morning** (10.5 to 13.5, 90 seconds): a cock crows. Fog. **Black lines on white paper**, nearly empty, soft, very beautiful. Everything is a thing now and lies where it stood last. One finds what one was afraid of. Then the light goes, and it begins again.

The band at the top right shows the old hours: dog, boar, rat, ox, tiger, hare.

## 4. The valley

Ten districts, with the old keys, so that plan, ways, finds and journal go on working. In the middle the Heap, where the Stem was. Real land this time: slopes, terraces, water, a gorge, a sky.

- **landing → The Last Stop.** A railway halt between flooded fields: a short platform, a timetable with one train too many, a signal that is an eye. A lit waiting room, full of people who all face the wall, and all have the same neck, the same ears, the same hair. The train with its single car stands there for a minute, with light in all windows, and goes without anybody. A level crossing whose bell rings although nothing comes.
- **fen → The Black Fields.** Terraces of rice, flooded, black mirrors with walls of earth between them, planks. What grows there in rows is hair. Scarecrows with faces of paper. Frogs that all stop at once. And one field, the largest one, **is a face**, pale, just below the surface, as wide as the field, with open eyes; the rain makes rings on it. One sees it only from the wall above.
- **forest → The Combed Wood.** Trees as thick as houses, whose bark is hair, combed, parted and braided up into the dark; wooden combs as large as doors stick in it; the oldest one has a rope of straw and white paper around it. A stair of stone steps, small figures at its sides, one on every step. Somebody large sits high up, black before black.
- **terraces → The Village.** Thirty houses on ledges, thatch and tiles, alleys with steps. Houses here are nearly somebody: windows are lids, thatch is hair, a veranda has teeth, a door breathes. Light behind paper doors, and behind the light a shadow that does what one does, a moment later.
- **throat → The Throat.** A cut whose walls are ribbed and wet, with a river at its bottom, a rope bridge, a waterfall that is hair from near. Threads across it, as thick as a finger, and in them umbrellas, a bicycle, a door. Somebody washes beans down there. One never finds him.
- **hollow → The Red Gates.** Two hundred gates, one close behind the other, up a hill, so that they make a tunnel, and every one is a little lower than the one before it. At its end a hall with paper doors twelve meters high, lit from behind, and behind the paper a shadow as large as the doors, that breathes, and turns over.
- **spire → The Heap.** Everything that was ever thrown away here, a hill of it, as high as the Stem was: chests, umbrellas, boats, bicycles, doors, whole houses, a railway car, pots, clocks, dolls, bells. A way winds up around it. On top a very small shrine with a light. At night it has thousands of eyes, and one hears it settle. From one place in the valley, and only from there, **the whole hill is a face**. In the hour of the ox a part of it gets up.
- **yard → The School.** A long wooden school with one corridor and too many windows; the corridor comes back to where it began. Shoe lockers, desks that stand outside in the rain in rows, portraits, a stair with one step more at night. A clock that always shows the hour of the ox. A piano with one octave of teeth.
- **moor → The Thousand Who Wait.** A hillside with a thousand small stone figures in red bibs, kind faces, all looking towards the Heap. They turn while nobody looks. Here dread goes down: they are on one's side. The only place without an operation.
- **sands → The Dry River.** A wide bed of pale stones, between them red pinwheels that turn without wind. Here somebody has taken everything apart and laid it out in rows, by size, very neatly: a bicycle, a clock, a piano, a boat in slices, a house in slices with all its rooms, a fish. And one empty place in the row, as long as the visitor.

Other nights are laid out by the plan, each in its own way (`shape: 'any'`, six to ten districts).

**Landmarks** (J), each with a silhouette that one knows again in black: the signal; the waiting room; the scarecrow as high as a tree; the oldest of the combed trees, with a rope of straw around it and a comb as large as a door in it; the house that leans over the lane; the bell without a rope; the rope bridge; the doors of paper; the shrine on the Heap; the school clock; the tree full of umbrellas; the boat in the dry river; a telephone box with light in it, that rings.

**Very far away**: behind the last ridge somebody stands. Only hair and two eyes, as wide as the valley. When one looks again, he is a little higher. And low above the roofs of the Village, between the fog, **faces as large as clouds** (old folklore knows a great head in the sky), pale, without necks, slow, that turn towards whoever has light.

## 5. Who lives here

All of them come from old folklore, and their bodies are our own designs. `/home/claude/work/nine/folklore.md` (A) says what is true about each, and what one does when one meets it: these rules are what a visitor can do (put the light out, light it, stand still, step aside, look down, bow, not answer). Nobody attacks.

Small and many: sandals that run in pairs; cups with legs; paper dolls as a flock; ghost lights over the fields; frogs; moths; eyes in paper; strips of paper that crawl. Of the size of a person: the umbrella, the lantern with a mouth, the jar, the straw coat with nobody in it, the one without a face, somebody small under a straw hat with a single eye, who carries something on a tray and offers it, the conductor (a uniform), the neck from the window, the flying cloth. **Snake people, hanging heads, people with their house on their back** (the user wishes for them, 14:09): at the river of the Throat somebody stands and washes long hair, and what one took for the edge of the water is the rest of them, twenty meters of scales that move once. In the Combed Wood heads hang high up **by their own hair**, eyes shut, among combs and braids, so that one takes them for fruit; when one's lantern goes out they come down without a sound, and turn. Others leave their bodies at night and circle the houses of the Village, one after the other, with an ear that is a little too large (they fly with it); in the morning each goes in at its own window. And in the lanes and on the walls of the fields: long, wet, slow ones with many hands, who carry a whole small house on their back, with a paper window and a light in it; when light falls on them they pull themselves in, and one hears the door slide shut. Large: the wall, the spider in the gorge, the ones who sit high up in the combed trees, the one at the end of the path who grows as long as one looks up at him, the walker made of thrown-away things that goes along the ridge in the fog. Only heard: footsteps behind one that stop when one stops ("After you", and they pass); beans being washed; a flute.

**Tentacles, odd birds, odd plants, and spirals where things really have them** (also a wish of the user, 14:09):
- *Tentacles.* Under the black fields lives somebody whose arms one takes for roots, then for reeds, until all of them bend the same way, against the wind; they lie over the earth walls, draw back slowly from light, and hold small things (a sandal, a cup, an umbrella) that they want to show. Large in the lake below the gorge, small in a stove, in a bath tub, in the ink well of the School. Smooth, black, with one thin line of light, suckers like buttons on the inner side.
- *Birds.* Herons stand in the fields like people in coats; one of them has a joint too many in its neck. Crows with small, very good teeth, in rows on wires, all turned the same way. An owl that turns its head further than it should, and there is another face on the back. A crane whose wings are paper umbrellas. Birds with hands instead of feet, holding on. Flocks that make one large eye in the sky for a moment.
- *Trees and plants.* A tree that bears faces as flowers (old folklore): they laugh when somebody does something funny, and those that laugh too much fall off. Bamboo with knuckles. An old pine with far too many supports, some of which are arms. Mushrooms with eyelids. Lotus leaves that hold their breath. Pumpkins and gourds that have been waiting. Roots that have crossed their legs. Persimmons, one red, in a black tree without leaves.
- *Spirals*, never as a curse or a theme of its own, but where a thing really has one: fern shoots that uncurl like fingers when one passes, a whirlpool that opens in a flooded field, a mosquito coil that glows on a veranda, the rings of a sawn tree, coiled ropes, a sleeping snake, the lines of a finger as large as a house.

**Distorted figures** (a wish of the user, 14:10: "just distorted figures, people with very long limbs, etc..."). They get a tool of their own, `site/lib/figure.js` (E): **a body in which every measure is a number**, with lambdas: length of every limb, number of its joints, which way each one bends, width, flatness (down to paper), height (down to a cup, up to a house), how it hangs together (folded, rolled up, in slices, two that share a coat); and always decently dressed: coat, uniform, kimono, straw coat, apron, school cloth of a teacher. The head comes from G's `visage.js`. A pose is given by what the hands and feet touch, and the limbs find their way there, however many elbows they need. With it:
- the two who fish together: one has legs as high as a house, and on his shoulders sits the other, whose arms reach down to the water (old folklore);
- the tall one in the street of the Village who looks in at a window of the upper floor;
- the waiting room, where everybody sits properly, only the knees bend the wrong way;
- an arm that comes around the corner of the School's corridor, then an elbow, then another elbow, and another;
- somebody as flat as paper behind the wardrobe; somebody folded neatly in a suitcase, who asks to be closed again; somebody who lies under the whole length of a veranda;
- a queue in which everybody is a little longer than the one before.
Strangeness needs a body that is right: weight on the feet, cloth that hangs, hands with bones. Only one measure is wrong, and it is very wrong.

An ecology of its own, small and exact: things live on being used, looked at, remembered; lights live on breath; moss eats names.

## 6. What we stay away from

- **No existing work.** No manga, comic, film, game or their figures, places, words, emblems, compositions; and none is named, anywhere, not even in comments. The user's pictures are a direction for technique (contour lines, black masses, vertical scratches, flat red, large circles in the layout, grotesque scale), never a template: nobody rebuilds one of them. Old folklore belongs to everybody, but many pictures that one has of it belong to somebody. So, among others: no spiral as a curse, in eyes or in faces (spirals that things really have are fine, section 5), no holes in the shape of people or in skin, no beautiful girl with a mole who comes back, no boy with candles or nails, no face that is cut open to show cars or machines, no barn or house on a human neck, no man with a smile and no eyes, no splinters in jars, no heads like balloons that look for the person with the same face, no pupils with a shell of a snail; no bath house full of spirits, no black figure with a white mask, no large furry animal at a stop in the rain, no black balls of soot with eyes, no small white wood spirits that rattle, no woman with long hair out of a well or a screen, no girl in a school toilet, no boy with one eye covered by hair, no giant skeleton. If in doubt, invent.
- **Not bloody.** No blood, no wounds, no organs, no corpses, no weapons used on anybody, no rope around a neck and nothing that looks like somebody hanged (heads hang by their own hair, without a body below them, from the branch they grew on), no needles or nails in bodies. Ink may run, wax may melt, hair may grow. No harm to children, nothing sexual, nobody undressed. People without a name are grown up.
- **Respect.** Shrines, stone figures and graves are not jokes. No real temple, shrine or deity by name. Japanese words only where A has checked them.

## 7. Who builds what

Worktrees `/home/claude/n-a` … `n-j` (branches `n-a` …). I join into `/home/claude/rcn` (branch `nine-rc`) every half hour, take the joint pictures, and publish.

| who | what |
| --- | --- |
| **B** | The look (sections 2 and 3): press "Ninety-Nine" with contour lines and vertical scratches, the red hour, panels that cut in (with D), rain in three depths with rings on water and drips from eaves, fog in layers and ridges behind ridges in the place of the hall (vault.js), moon, paper lantern with sway, windows and shadows behind paper, dread, morning. Palette: ink `#0b0a0a`, paper `#f8f8f6`, red `#d8231a` (flat), yellow `#d9a92e` (flat), grays without a tint; nothing else. The first proof first. |
| **I** | The land: valley, terraces with water, gorge, river bed, hill of gates, slopes; the ten districts in the plan and their records; the views; the arrival; other nights |
| **C** | The Heap with its way and everything one walks on: stone steps, planks, earth walls between fields, rope bridge, gates over the way, railway line and tunnel; feet |
| **J** | The landmarks, and the houses of the Village (four kinds, with thatch or tiles, paper doors, eaves, everything leaning) |
| **F** | The things, and with G the operations (`wrongs.js`): at least thirty ordinary things, well drawn, each of which takes every operation (umbrella, lantern, sandals, jar, cup, clock, chest, bicycle, cart, sewing machine, radio, telephone, doll, mask, drum, koto, broom, bucket, futon, screen, mirror, kettle, abacus, stove, bath, suitcase, piano, train car …); the School and the Dry River |
| **G** | **Faces** (`visage.js`: a head with brow, lids, eyes with ringed irises, nose, lips, teeth, ears, hair as a mass with strands; every measure a number, so that it can be blank, stretched, doubled, melted, as small as a cup or as large as a field) and hands; yokai: bodies, gaits, behavior by light and look, the parade; and all sound (rain on roofs, leaves, water and one's own umbrella; frogs; wooden clappers far away; wind bell; bell; paper doors; the parade) |
| **H** | What grows: trees of braided hair with combs, rows of hair in the fields, red lilies, bamboo, ferns, moss, mushrooms, lotus, pines, vines on houses; the Black Fields and the Combed Wood; the small ecology |
| **E** | The figures (`figure.js`), first; Small places, secrets, gifts; the Thousand Who Wait |
| **D** | The page: panels that cut in and drawn sounds (with B and G); title, the last train as the way in, journal as an encyclopedia on old paper, plan as an old map, settings, hints, phone; packing (`pack-nine.mjs`, `dist-nine/`) |
| **A** | Folklore, all names and words, signs, timetables, the pages of the encyclopedia |

**Shared state**, as before `world.now.dark = { lamp, flare, calm, noise, eyes, lit(x, y, z), awake(), … }`, and new: `dread` (0 to 1), `night` (0 to 1: how many are awake, from the number and the hour), `parade` (null, or `{ at: [x, y, z], s: 0…1 }`), `watched` (how many look at one now), `seen(x, y, z)` (1: he looks at this point now). G writes them, B and D read them. Before that, all of them are 0.

**What is a thing, and what is somebody:** every asset of F and G has `state: 0 … 1` (0 thing, 1 somebody). It follows `1 - lit()`, with a delay of its own (0.4 to 3 seconds), and it never flips in the middle of a picture without a movement that explains it.

**The storeroom.** The kit itself lies open to a visitor, as a second way in on the title page. A dark room with shelves; one takes something from a shelf (a thing, a plant, a figure, a head, a house, a creature) and it stands on the table under the lantern. Beside it the nine operations, each with its strength, in the order in which one puts them on, so that one can combine whatever one likes; the lantern on and off; the number that draws its own variant; and the few lines of the program that make exactly this, which one can change by hand, lambdas and all: `haired(sliced(chest({ drawers: 5 }), { cuts: 4 }), { from: s => s.gap, long: ({ dark }) => 1.2 * dark })`. A picture of it can be kept. F makes it (after the first version to walk in), with the dress of D and everything that the others have made; so every asset needs a name, one sentence, and a few numbers that one may turn.

## 8. How we work

- Everything of Understorey that does not fit goes: names, machines, hall, mint light, numbers on pillars. What stays is the machinery below: plan, ways, feet, journal, finds, labels, notes, theater, camera, settings, `ready()` and `compiled()`. Work that is good for both worlds goes into `under-rc` first.
- **It is a kit.** Chapter 28 of the book (`/home/claude/book28`, `kits.js`) has roles for a valley: every plant, thing, house, lamp, landmark and creature that you make gets a role there, so that at the end `kit('Ninety-Nine')` can dress that valley as well. So: no asset that works only in one place.
- New files, one theme each. Old ones that nobody needs any more are deleted by whoever replaces them.
- Look at pictures. Sketches without a browser as before (`ink.mjs`, `plainview`, `quick.mjs`, `peek.mjs`); the browser is for B and D, first lane, one page at a time. The joint set comes from me.
- The machine has two cores and 8 GB. One heavy job each, through `heavy.sh`. Two worlds in two browsers are too much.
- Speed matters: a busy laptop without a graphics card. Few triangles far away, few orders, fog hides a lot.
- Words that a visitor reads: short, plain, exact. No jokes, no explanations of the mood. One detail that does not fit is worth more than three adjectives.
- `node checks/names.mjs` before every hand-in.

## 9. When

- 15:20 B: first proof of the look, on a small stage (a house with paper windows, a gate, a tree, wet ground, somebody with an umbrella), in all three states: night, red, morning.
- 16:00 the land stands and can be walked, with old plants; first things, first houses, first yokai on small stages.
- 17:15 **first version to walk in**, all ten districts recognizable, train, lantern, six yokai, the parade. I put it out as its own private page.
- After that: exactness, silence, sound, secrets, encyclopedia, other nights.
