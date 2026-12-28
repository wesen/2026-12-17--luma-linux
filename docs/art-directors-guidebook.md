# The art director's guidebook

*How to compose a place in Worlds that people want to stay in*

![The gate of First Light at 130 metres, with the sun inside it](pictures/guidebook/cover.jpg)

Worlds is a hand-drawn world that you walk through in stereo glasses. The way is 3.7 kilometres long and has twelve chapters. Nobody can win or lose here. People come to wander, to look, to take a photograph and to leave a note.

This book explains how to compose a place in this world. Everything in it was tried out on one chapter, *First Light*, and then on all twelve, in December 2026. Each rule comes with a picture, the reason for it, the lines that make it happen, and a way to check it.

| If you | read |
| --- | --- |
| decide how a place should look | parts 1 and 2 |
| build places | parts 1 to 5, and part 7 before you hand something in |
| write the programs behind them | parts 1, 2 and 6 |

**Contents**

1. [The world in ten minutes](#1-the-world-in-ten-minutes)
2. [Twenty-four rules](#2-twenty-four-rules)
3. [Recipes](#3-recipes)
4. [When something looks wrong](#4-when-something-looks-wrong)
5. [All words and their numbers](#5-all-words-and-their-numbers)
6. [For programmers](#6-for-programmers)
7. [Before you say "done"](#7-before-you-say-done)
8. [How this book stays true](#8-how-this-book-stays-true)

---

## 1. The world in ten minutes

### What visitors have

Visitors have a pair of glasses that show one picture to each eye, and a head that they can turn. The window of the glasses is 52 degrees wide from corner to corner. That is as much as a 25-inch monitor at arm's length. But when the head turns, the window turns with it, and the world goes on in every direction.

So nobody ever sees "the picture" that you have composed. They stand in the middle of a place and see one piece of it at a time. Keep this in mind for everything that follows.

### What we are after

![Six full places of the walk](pictures/guidebook/full.jpg)

This is how a place should feel: you stand *in* it, and not in front of it. Look at the six pictures for a minute before you read on. They have five things in common:

1. **Something is so close that you could touch it.** A leaf, a flower, a fern. It covers a part of what is behind it.
2. **Between here and the horizon there is no gap.** Behind the near things stand others, and behind those come trees.
3. **One sees little bare ground.** It is about a quarter of the picture, and most of that is the trail.
4. **One colour rules, and a second one answers it.** Violet and turquoise in the Night Bloom, orange and blue sky where the large ones lay down. A third one, such as the pink of the flowers, only appears in small spots.
5. **The eye knows where to go.** To the sun, to the wheel, to the giant flower. Nothing else there is as bright, as large or of the same colour.

`look.mjs` measures the first four, and prints a line below each picture:

```text
2998         bare ground 21  rock  0  water  0 | near 16  middle 19  far 14 | sky 30 %   violet 41, blue 33, turquoise 17, pink 5
```

`near` is everything closer than 4 metres. `middle` goes up to 16. These are the numbers of the six pictures above:

| | The six pictures | If your number is |
| --- | --- | --- |
| bare ground | 21 to 29 | above 32, it looks like a lawn with things on it |
| near | 5 to 16 | below 5, one looks *at* the place, as at a picture on a wall |
| middle | 12 to 22 | below 9, everything far away looks cut out |
| the first colour | 39 to 65 | above 70, there is no second colour |

These numbers are no law. The Long White has 56 percent of bare ground, because emptiness is what it is about. But if you leave them, do it on purpose, and be able to say why.

The world comes from a book of scenes. This is the level that we want to reach:

![Scenes from the book](pictures/guidebook/book.jpg)

### Every place has two numbers

One line runs through the whole world, and we call it **the way**. The visible trail lies on it. A place is described by two numbers:

```js
[214, 15]      // 214 metres along the way, and 15 metres to the right of it
[191, -8.6]    // 191 metres along the way, and 8.6 metres to the LEFT
```

![The plan of First Light, with metres along the way](pictures/guidebook/plan.jpg)

*The plan of First Light. The white line is the way, with its metres. Green is the floor, blue is water, violet is high rock. The very light and very dark bands beside the floor are the steep walls. Red squares are single things.*

Heights are in metres too. All water in the world lies at height 0. Eyes are 1.65 metres above the ground.

### Right is positive

This holds for places and for all directions:

| What turns | Where 0 is | Example |
| --- | --- | --- |
| the camera, in `look.mjs` | straight ahead along the way | `172:20` looks 20 degrees to the right |
| the sun, side gorges and lines of sight, in `compose.js` | the upper edge of the plan | `turn: -36` is 36 degrees to the left of that |

There is one exception. If you turn a *thing* that stands somewhere, a larger number turns it to the left, seen from above. You rarely need that number, since `facing` turns things towards the way ([recipe 8](#recipe-8-a-single-thing)).

### Four files are yours

All of them are in the folder `worlds/luma/`. They contain lists of numbers and words, with a comment above each list. You change a number, take a picture, and look. You do not have to build anything in between.

| File | List | What you say in it |
| --- | --- | --- |
| `compose.js` | `COMPOSED` | For one chapter: the floor, the rock, rooms, water, lines of sight, groups of plants, and the course of the sun |
| | `MOODS` | What the light does to all colours |
| | `COLORS` | The palette of a chapter: 29 colours with names |
| `ecology.js` | `BIOTOPES` | What grows in a chapter: layers from giants down to moss, and who grows next to whom |
| `cast.js` | `KINDS` | All plants, stones and buildings that exist |
| | `FIXED` | Single things, each at its own place |
| | the lines with `live_` and `fall` | What moves: people, animals, falling water |

A stretch of the way that has an entry in `COMPOSED` is **composed**. Its land follows your numbers. All other land follows from one line for each chapter. Plants grow on both.

(There is a fifth file, `planting.js`. It is older than `ecology.js`, and only First Light uses its rows. You do not need it.)

### Your first picture

You need Node 24, `pnpm`, Google Chrome, and ImageMagick for the comparison sheets.

```sh
cd worlds                                              # all commands in this book run here
pnpm install --frozen-lockfile                         # only once
node studio/look.mjs /tmp/mine 130 172:20:4            # two pictures, in about six seconds
```

The pictures are in `/tmp/mine`. A **pose** says where the camera stands and where it looks:

```text
metres : turn : tilt : aside : up
172    : 20   : 4                    172 m, turned 20 degrees to the right, tilted 4 degrees up
187    : -90  : 0    : -5            looking to the left, from 5 metres to the left of the way
```

Everything after the metres can be left out.

### Your tools

| Command | What it gives you |
| --- | --- |
| `node studio/look.mjs <folder> <pose> …` | Pictures at eye height, and below each of them a line that says what is in it. `--glasses` takes them through the small window of the glasses. |
| `node studio/around.mjs <folder> <metres>[:<aside>] …` | A strip of *everything* around a place. Its middle is straight ahead, both ends are behind you. |
| `node studio/plan.mjs plan.png <from> <to>` | The plan from above. With `@190` at the end, it shows what lies in the sun for somebody who stands at 190 metres. With `11@164`, it draws a line in the direction 11 through the place at 164 metres. |
| `node studio/cut.mjs <metres>` | A cut across the way, with the height of each metre. It finds ledges for you. |
| `node studio/groups.mjs map.png <from> <to>` | A map of everything that grows, with a legend that counts all kinds. On composed land you also see groups and free lines of sight. |
| `node studio/sky.mjs <metres> …` | The usual light at a place, as lines that you can copy. |
| `node studio/catalogue.mjs --names [text]` | The names of all 238 models, with their options. |
| `node studio/catalogue.mjs --colors <name> …` | Which colours a model uses. |
| `node studio/catalogue.mjs <folder> 'First Light' <name> …` | A picture of each model. Instead of `'First Light'` you can write any palette, such as `'Moss Cathedral'`. |
| `studio/pair.sh out.jpg "word" <picture> "word" <picture>` | Two or more pictures next to each other, with a word below each. |
| `studio/squint.sh out.jpg <picture> …` | What is left of a picture when you squint. |
| `studio/sheet.sh <folder> [columns] [width]` | All pictures of a folder on one sheet. |
| `studio/same.sh <folder> <other folder>` | How many points differ between two sets of pictures. For programmers: all other places must stay as they are. |
| `node studio/stroll.mjs "172,0 180,24 194,27"` | Whether one can really walk from place to place. |

![Models of the library in the colours of First Light](pictures/guidebook/models.jpg)

*Nine models in the colours of First Light, made with `catalogue.mjs`. Looking at pictures of them takes less time than thinking about them.*

### How work goes

Every change to First Light went through the same five steps.

1. **Look.** Take the same pictures from the same places as last time.
2. **Say in one sentence what is wrong.** "Everything is equally bright." "There is nothing close to me." If you cannot say it, look longer.
3. **Change one thing.** Two changes at once hide each other.
4. **Take the same pictures again,** and put them next to the old ones.
5. **Put your best picture next to one of the six above,** with `pair.sh`. Which one would you hang on your wall? Write down three reasons, and repair the first one.
6. **Write down** what you did and what came of it, also when it did not work. A text file next to your pictures is enough. We call it the log.

A place without faults is not yet a good place. So do not stop when nothing is wrong any more. Our places took ten to twenty rounds.

One round takes less than a minute, so you can afford to be wrong often. You can also try several values *at the same time*, without changing a file:

```sh
F=luma/compose.js; was='shade: [.72, .8, 1.02]'
node studio/look.mjs /tmp/a 142 &
node studio/look.mjs /tmp/b --try $F "$was" 'shade: [.5, .56, .8]' 142 &
node studio/look.mjs /tmp/c --try $F "$was" 'shade: [.9, .95, 1.1]' 142 & wait
studio/pair.sh /tmp/three.jpg "now" /tmp/a/142.jpg "darker" /tmp/b/142.jpg "lighter" /tmp/c/142.jpg
```

`--try <file> <old text> <new text>` means: what if this text were another one? The old text must occur exactly once in the file.

![The gate before and after the work](pictures/guidebook/before-after-gate.jpg)

*144 metres, before the work and after about twenty rounds.*

---

## 2. Twenty-four rules

### Space

#### Rule 1. Say in one sentence what the visitor should feel, and build only that

The sentence of First Light is this one:

> Behind the gate it opens, and across a pond an old tree already stands in the sun, while we are still in the shade.

![The first view from behind the gate](pictures/guidebook/basin.jpg)

**Why.** The sentence makes the decisions for you. It asks for a gate, for something narrow before it, for a pond and a tree. It asks for light that reaches the tree and not us. And it tells you what to leave out. A second tree would be pretty, but the sentence says *an* old tree.

**How.** Write the sentence down first. Then go through it word by word:

| The sentence says | So we need | Where it is |
| --- | --- | --- |
| *it opens* | a narrow part, then a wide one | `floor` in `compose.js` |
| *the gate* | something dark, with light in it | `FIXED` in `cast.js`, `sky` in `compose.js` |
| *across a pond* | water between us and the tree | `pools` in `compose.js` |
| *already in the sun* | a gap in the rock on that side | `rooms` and `sky` in `compose.js` |

**Check.** For each thing that you add, name the word that it serves. If you cannot, leave it out.

#### Rule 2. Make it narrow before you make it wide

![The same place with a floor of 24 and of 8 metres](pictures/guidebook/narrow.jpg)

*The same place, 120 metres along the way. Left, the floor is 24 metres wide, and right, it is 8.*

**Why.** Nothing is wide in itself. The basin of First Light is 34 metres wide, which is not much. It feels large because the way to it is only 8 metres wide. The narrow part also decides what people see first. In the right picture, the wall hides half of the gate, so one wants to know the rest.

**How.** The list `floor` of a chapter in `COMPOSED` has one line for each important place. Between two lines the land goes over smoothly.

```js
//        m   left right rise wall  low rough
floor: [[ 112,  3.4,  5,   8,  23,  .6, .3],     // narrow: 8.4 metres, with walls of 23 metres
        [ 143,  4.5,  5,   8,  25,  .6, .3],     // still narrow
        [ 156, 12,   13,   9,  25,  .8, .4],     // within 13 metres it opens
        [ 200, 14,   20,  11,  24, 1.0, .6]],    // wide
```

![What the words of the floor mean](pictures/guidebook/words-floor.jpg)

`left` and `right` are the two halves of the floor. `rise` says within how many metres the side goes up, so a small number is a steep wall, and `wall` says how high. `low` is the height of the floor above the water, and `rough` is the height of its bumps.

![From the gap onto the sill, and out over the Night Bloom](pictures/guidebook/step-out.jpg)

*The end of the Dark. In the gap, on the sill, a few steps later, and from the sill to the left.*

**What makes the step out strong.** Here one comes from a gap of 6.6 metres into the widest night of the walk. Our first version was a disappointment, because one stood on an empty lawn. Four things changed that:

1. **A bend right before it.** The narrowest place lies in the bend, so the rock hides everything until the last step.
2. **A sill.** `low` climbs from 1.1 to 5.6, and behind the gap it sinks to 1.6 again. So one does not stand in front of the land. One looks out over it.
3. **Clear air.** `mist` goes down from .9 to .22 within 22 metres.
4. **It begins at once.** Groups of plants stand right behind the gap (`groves`), and the plants of the next chapter begin there, about 35 metres earlier than they would have (`grows`).

**Check.** Draw the plan with `node studio/plan.mjs /tmp/plan.png 90 280`. The narrow part should be less than half as wide as the room behind it.

#### Rule 3. Put something at every distance, and something overhead

![The pond, once with plants by chance and once with groups](pictures/guidebook/groups.jpg)

*Left, everything stands at a middle distance. Right, there are three layers: dark ferns close to us, quiet water behind them, and then the light.*

**Why.** Your two eyes see near things from two different places, and this is where the feeling of depth comes from. It works well up to about ten metres. It is strongest when something near slides over something far while you walk. A view without a front is flat, even in glasses.

Think of things overhead as well. Before the gate of First Light, a fallen tree lies across the narrow part. You walk under it, and roots hang down from it.

![A fallen tree across the narrow part](pictures/guidebook/overhead.jpg)

**How.** For the front, let large leaves grow right beside the trail: `.bushes(...front())` in the biotope of your chapter ([recipe 6](#recipe-6-a-biotope)). For something overhead, put a line into `FIXED` ([recipe 8](#recipe-8-a-single-thing)):

```js
['crossing', 107, beside(107, -.8, 4), { seen: 110, up: 7.5, lean: -6 }]    // at 107 metres, 7.5 metres above the ground. It leans, so it has fallen, and nobody has built it
```

**Check.** In each picture, name one thing in front, one in the middle and one far away. The numbers `near` and `middle` should not be below 5 and 9.

#### Rule 4. Keep the lines of sight free

![The map of plants, groups and lines of sight](pictures/guidebook/groups-map.jpg)

*Left the whole chapter, right the pond, enlarged. Yellow: free lines of sight. Green: groups of plants, the darker the deeper inside. Every dot is a plant that really stands there. Black dots are palms, red ones are flowers, violet ones are stones.*

**Why.** You place a tree, a house and a sun with great care. Then chance puts a tall flower in front of them.

**How.** List the lines that matter in `views`. Each begins at a place, and goes either *to* another place or in a direction:

```js
views: [{ from: [168, 0], to: [214, 15], wide: 5, high: .8 },              // from the gate to the tree
        { from: [126, 0], turn: 11, long: 115, wide: 3.4, high: .8 }],     // from the bend 115 metres towards the sun, in the direction 11 on the plan
```

Within `wide` metres to each side of the line, nothing grows taller than `high` metres. Eyes are 1.65 metres high, so .8 is safe. Farther to the side, plants may be taller, by 6 metres for each metre.

**Check.** `node studio/groups.mjs /tmp/map.png 100 270`. This map also shows you what no picture can, such as plants on top of the rock that nobody can ever see.

#### Rule 5. Put somebody next to what should look large

![Somebody on the jetty, the house, and the tree](pictures/guidebook/somebody.jpg)

**Why.** Nobody can tell how large a tree is in a world that they have never seen. It might be a bush. Everybody knows how large a person is. When we put the small figure on the jetty, what changed was the *tree*.

**How.** [Recipe 10](#recipe-10-somebody-who-lives-there) puts somebody there. From far away a person is thirty dots high, so nobody recognises their shape. Give them one spot of colour that nothing around them has. We compared three cloaks:

![Three colours for the cloak, from three places](pictures/guidebook/cloak.jpg)

*From left to right: seen from the gate, from 182 and from 192 metres. Mint disappears in front of the grass, and gold in front of the house. Coral stands out everywhere, and it is the colour of the tree.*

Let them do something quiet. Whoever waves wants something from you. Somebody who only stands there lets you stand there too.

#### Rule 6. Compose the place, and not the picture

![Everything around the gate](pictures/guidebook/around-gate.jpg)

*164 metres, all the way round.*

**Why.** Remember the small window. A visitor turns their head within the first ten seconds. If you have only worked on what lies ahead, they find a bare wall on the left, and wonder if the world ends there.

**How.** Give each side a role. In the basin, the right side is warm, wide and far. The left side is cool, still and near. It has a thin waterfall, a spring with a cup, and a bench.

![The view from the bench, all the way round](pictures/guidebook/around-bench.jpg)

A place that was built to be looked *at* may turn out to be a good place to stand *on*. We had made the jetty for a picture from the other side of the pond:

![The view from the jetty, all the way round](pictures/guidebook/around-jetty.jpg)

The quiet side must not be as strong as the loud one. If two things call at the same time, nobody knows where to look. If you do not know what to put somewhere, ask who comes by, and what they need. Here somebody drinks tea, so they need water, and a place to sit down.

And **turn around** at every place that has become good. This is what one sees when one looks back from the meadow. We had never planned it:

![A look back from the meadow to the tree and the gate](pictures/guidebook/look-back.jpg)

**Check.** `node studio/around.mjs /tmp/around 164 187:-5` for the surroundings. Then `node studio/look.mjs /tmp/window --glasses …` for the small window.

![Ten places through the window of the glasses](pictures/guidebook/window.jpg)

#### Rule 7. Let every place show a piece of the next one

![The way out of First Light, with the wheel of the next chapter on the horizon](pictures/guidebook/wheel.jpg)

**Why.** A chapter should not end. It should hand the visitor on. If one can already see something of what comes next, the walk goes on by itself. It does not have to be large, but it has to be clear.

**How.** Find out what stands in the next chapter, and from where one could see it. Then do three things:

- Let it be drawn from far enough away. Living places have `see`, and single things have `seen`, both in metres. `{ see: 400 }` is the most that makes sense, since the world ends for the eye at 460 metres.
- Clear the air. In `sky`, give the exit a line of its own with little `mist`. We went from .85 to .35 within 34 metres.
- Let the rock open in that direction.

**Check.** Take a picture from the exit. Without knowing it, would you walk there?

### Light

#### Rule 8. Shape the rock so that it lets the light in

**Why.** A low sun behind high walls only gets in where the rock lets it in. So you do not place lights in this world. You place *gaps*. A gap decides what is in the sun, and it can be different for each step that the visitor takes.

![Which ground is in the sun, for a visitor at five places](pictures/guidebook/light-plans.jpg)

*Five plans of the basin. The red ring is the visitor, and the orange line leads from there to the sun. Yellow and light green lie in the sun. From 176 to 210 metres the visitor is in the shade and looks into the light. At about 215 metres they step into it.*

**How.** The sun has a list of its own. Its direction is a number of degrees on the map:

![What the numbers of the sun mean](pictures/guidebook/words-sun.jpg)

```js
//        m   turn high power mist
sky:   [[ 164,  11,   5, .95,  .9],      // low, exactly behind the gate
        [ 184, -14,  10, 1,    .9],
        [ 230, -36,  15, 1,    .85]],    // it has moved to the left, where a side gorge waits for it
```

The side gorge is a room with a direction. It exists only to let the light in. It points to where the sun stands at 230 metres, so both have nearly the same `turn`:

```js
rooms: [{ at: [236, -8], turn: -35, long: 88, r: 6.5 }]
```

This is what the last two numbers do:

![Three strengths of mist and three strengths of the sun](pictures/guidebook/air.jpg)

**Check.** `node studio/plan.mjs /tmp/light.png 110 280 @190` shows the light for somebody who stands at 190 metres. A plan takes a second, so move the rock there, and take pictures afterwards.

**A limit.** The sun may turn by at most 2.2 degrees for each metre of the way. If it turns faster, the shadows slide while people walk, and that makes them feel ill. A test checks this for the whole world (`pnpm test`).

#### Rule 9. Give the light a colour, and the shade another one

![The gate in four steps](pictures/guidebook/light-steps.jpg)

*The same place four times. First only the new ground. Then with colours of its own. Then with coloured light and shade. Then with the shade of far hills.*

**Why.** Morning is not a matter of brightness. The sun is orange, and what it does not reach gets its light from the blue sky. A picture with white light and grey shade has no time of day.

**How.** A **mood** does two things. Its `colors` are paint, and they hold for *everything* that stands there: the air, the ground, the plants and the things. Whatever you do not write stays as in the palette. Its `sunlight` and `shade` are light, and they multiply all of these colours, as `[red, green, blue]`. This is a whole mood, from `MOODS`:

```js
gate: { of: 'First Light',                                               // the palette that it starts from
        colors: { sky: '6f93cc', haze: 'ffb387', sun: 'fff0c8' },        // these three are different here: red, green and blue, as on the web
        sunlight: [1.12, .86, .6],                                       // in the sun: more red, much less blue
        shade:    [.72, .8, 1.02],                                       // in the shade: less red, a little more blue
        dusk: ['8a86bf', .9],                                            // the horizon away from the sun: its colour, and how much of it there is
        halo: [-.02, -.16],                                              // light around the sun: far from it, and close to it. Below 0 it is less than usual
        leafy: 1, hills: 1 },                                            // the sun shines through crowns, and far hills throw shade
```

The list `moods` says where each of them holds. From one line to the next, the first goes over into the second:

```js
moods: [[94, 'cold'], [128, 'cold'], [150, 'gate'], [168, 'gate'], [190, 'basin']],
```

**Check.** Look at something white in the sun and at the same thing in the shade. You should see two colours, and not only two degrees of brightness.

#### Rule 10. A dark frame makes a bright picture

![The gate before and after, and what is left when one squints](pictures/guidebook/squint.jpg)

*Three places on the way to the gate. In the lower rows only three tones are left: black is dark, grey is in between, white is light.*

**Why.** The display cannot get any brighter than white, and the sun is white already. So the only way to make it shine is to make everything around it darker. Bright is not a colour. It is a relation between two of them.

**How.** Change the thing, and not the light. If you make all shade darker, everything moves together and nothing stands out. Give the *thing* other colours instead. Every model is painted with the 29 names of the palette, and `swap` replaces some of them:

```js
const OLDWOOD = { slate: 'ridge', ridge: 'dark', stone: 'stain', stain: 'bark', far: 'stain', foam: 'slate' }
cablegate: { …, swap: OLDWOOD, … }
```

Each colour moves one or two steps towards ink. None of them is black. `node studio/catalogue.mjs --colors cabletree` tells you which names a model uses. These are all that you can choose from:

![All colours of First Light with their names, and the three moods](pictures/guidebook/colors.jpg)

| | |
| --- | --- |
| light | `sun` `foam` `mint` `straw` `light` `stone` `haze` |
| green and blue | `lawn` `moss` `turf` `under` `deep` `water` `sky` |
| violet | `far` `cliff` `slate` `range` `barkHi` `stain` |
| warm | `wood` `petal` `flower` `red` `wine` |
| dark | `ridge` `bark` `dark` `ink` |

![The gate at 142 metres](pictures/guidebook/gate.jpg)

**Check.** `studio/squint.sh /tmp/squint.jpg <picture>`. There should be black, grey and white, and the white should be where you want people to look.

#### Rule 11. In the dark, make the air lighter, and not the things

![The Dark, before and after](pictures/guidebook/dark.jpg)

*The same gorge, before and after. It has also become narrower, and plants grow there now. But what lets you see all of this is the haze.*

**Why.** In the dark, one does not see things. One sees their outlines, in front of something that is a little lighter. If you make everything equally dark, there is nothing left to see. If you make the things lighter, it is no longer dark. So the lightest thing should be the air. What is near stays black, and with every metre it sinks deeper into the haze and gets paler. That also tells the eye how far away it is.

**How.** Write a mood whose `haze` is clearly lighter than ground, rock and plants, and give it a `mist` of 1.5 or more. Then put things with a clear outline in front of it: a fern, a curl, a fallen trunk across the gorge, somebody with long legs.

```js
gloom: { of: 'The Dark', colors: { sky: '262452', haze: '5a5698', sun: '8f8ad0', wood: '57507a' }, sunlight: [.8, .86, 1.15], shade: [.72, .78, 1.15], … },
```

In such a place `look.mjs` says that nearly everything is blue. That is right here. The second colour comes when one steps out.

**Check.** Make the picture as small as a stamp. Can you still tell what stands there? And count three steps: black in front, dark in the middle, pale at the end.

#### Rule 12. Let a second colour answer the first

**Why.** A place in one colour looks like a picture through coloured glass. After a few seconds the eye has got used to it, and then it sees grey. A second colour, far away from the first one, keeps it awake. The orange mushrooms make the blue of the Hollow deeper than any blue paint could.

**How.** Give the first colour about two thirds of the picture, the second one a quarter, and a third one only a few spots. The first colour comes from the light and the ground. The second one comes from *plants*, because they are everywhere. The third one belongs to the one thing that matters, and to nobody else there.

| Chapter | rules | answers | only in spots |
| --- | --- | --- | --- |
| The Hollow | blue | orange mushrooms | yellow lights |
| The Night Bloom | violet | turquoise leaves | pink flowers |
| First Light | violet rock | the orange trail and the sun | coral: the old tree, and the one who lives there |

An artist once laid a yellow straw hat on a yellow-green lawn, in the middle of a clearing. It was the heart of the place, and one could hardly find it.

**Check.** The colours at the end of the line that `look.mjs` prints. Then cover the most important thing with your thumb. Does anything else in the picture have its colour?

#### Rule 13. Put thin things between the eye and the sun

![The same crown without and with light through its leaves](pictures/guidebook/leafy.jpg)

*Everything else is the same in both pictures. Look at the edges of the crown.*

**Why.** Hold a leaf against the sun. It is brighter than from the front, and its green turns into yellow. Things that glow like this look alive. A crown that only gets light from the outside looks like a painted stone, since we often see it from its shaded side.

**How.** For crowns, set `leafy: 1` in the mood. On the ground, let tall thin grass grow, and let it begin exactly where the visitor steps out of the shade. In First Light that is at 215 metres. The rule `meadow` in `planting.js` does this.

![The meadow at 232 metres](pictures/guidebook/meadow.jpg)

**Check.** Stand so that the plants are between you and the sun. They should be brighter than from the other side.

#### Rule 14. Still water shows everything twice

![The sun in the gate, and again in a small pool](pictures/guidebook/sun-twice.jpg)

*126 metres. The sun stays in the water for about three metres of the way. Whoever walks fast will miss it.*

**Why.** Water makes a second picture out of the first one, and it is always a little darker and softer. It also gives you a bright place *below* the horizon, where there is usually only ground.

**How.** A pool is a line with a width. `mirror` says where along the way water may reflect:

```js
pools:  [{ at: [[136.5, -3.1], [147, -3.6]], r: 1.5, deep: .7, bank: 1.5 }],
mirror: [[100, 0], [112, 1], [236, 1], [250, 0]],
```

- Water that one should see needs a shore that opens towards the visitor. Take a large `bank`, twice as wide as the pool is deep or more. Otherwise eyes at the height of a person look right over it.
- Whatever stands 30 degrees above the horizon appears 30 degrees *below* it. That is close to your feet. So low things such as a sun, a house or a boat appear in a pond, and high ones such as the crown of a tree usually do not.
- In the morning, water lies still. We took away four fifths of the waves:

![Waves of a bay, and still water](pictures/guidebook/still.jpg)

**Check.** Do heights agree? A reflection shows at once if something does not stand where it seems to stand (see [fault 5](#4-when-something-looks-wrong)).

### Plants and things

#### Rule 15. Fill the place from large to small

![A wood, layer by layer](pictures/guidebook/layers.jpg)

*The same place six times. Each picture has one more layer. The largest step is the fourth one: the bushes, everything between the knee and the head.*

**Why.** If you begin with grass and flowers, you get a lawn with things on it. A wood begins with its largest trees. They say how large everything is, they give shade, and they leave gaps. Then comes what stands between them.

**How.** Each chapter has a **biotope** in `ecology.js`, which is a list of layers. The large ones take their place first, and the small ones get what is left.

| Layer | What it is | How far apart |
| --- | --- | --- |
| `.giants` | what stands above everything else | 12 to 35 metres |
| `.rocks` | stones, and small finds beside the trail | 3 to 17 |
| `.trees` | somewhat higher than you | 3 to 9 |
| `.bushes` | between the knee and the head | 1 to 3 |
| `.herbs` | flowers, mushrooms, high grass | .7 to 2 |
| `.hanging` | ivy and roots, over every edge | 1.5 to 3 |
| `.cover` | grass, moss and pebbles | .6 to 1 |

**Do not forget the bushes.** They were missing in every weak picture that we have seen so far, also in our own. Put some of them right beside the trail.

**Give each chapter a grass of its own.** Our first version had the same brown oats in six chapters. What one meets everywhere, nobody sees any more.

**Check.** `near` and `middle` in the line of `look.mjs`.

#### Rule 16. Plants have neighbours

![The same three places before and after the biotopes](pictures/guidebook/grown.jpg)

*Before, each kind was scattered on its own. Now the small ones seek the large ones. Land, light and colours are the same.*

**Why.** In nature nothing stands just anywhere. Mushrooms sit at the foot of old trees, ferns like the shade, reeds have their feet in the water, and stones lie below the wall from which they fell. If every plant knows its neighbours, a place looks right, although nobody has placed anything by hand. And if you move a tree, its mushrooms go with it.

**How.** Write relations, and not only numbers. `dense` says how much a plant wants to be at a place, from 0 to 1, and it may ask what is there:

```js
.herbs(kit.toadstool(), { around: 'elder', within: 3.4, apart: 1.5 })             // at the foot of the old trees
.trees(kit.fernpalm(),  { apart: 3.6, dense: ({ shade }) => .15 + .8 * shade })   // likes the shade
.bushes(kit.fernlet(),  { apart: 1, dense: ({ foot }) => by(foot, 3) })           // along the foot of the rock
.bushes(kit.fernlet(),  { around: 'step', on: 'top', apart: 1.1 })                // on top of the ledges
.herbs(kit.blooms(),    { apart: .75, patches: 7, share: .2 })                    // in patches of seven metres, on a fifth of the land
```

`patches` gives what an even carpet never has: crowded places and empty ones. The empty ones matter just as much, because the eye rests there.

**Check.** Choose five plants in your picture, and say for each of them why it stands there. "By chance" is allowed once.

#### Rule 17. Take fewer, and make them rich

![Twelve small curtains of ivy, and five large ones](pictures/guidebook/ivy.jpg)

**Why.** If a detail looks poor, one wants to add more of it. Then there is much of something poor. What you really want is not "twelve ivies", but "a few places where the wall is overgrown".

**How.** Halve the number, double the size, and more than double the number of leaves or strands. For our ivy, that was:

```js
kit.climber({ wide: 3.4, long: 3.6, strands: 11 })      // twelve of these looked like forgotten threads
kit.climber({ wide: 5.4, long: 7,   strands: 24 })      // five of these look like ivy
```

The bare wall between them is worth as much as the ivy.

**Check.** Take one of them away. If nobody notices, you still have too many.

#### Rule 18. Decide what is drawn and what is painted

![Grass with ink and grass whose ink fades](pictures/guidebook/ink.jpg)

*Upper row oats, lower row feather grass. Left with all of its ink, right with ink that fades with the distance.*

**Why.** Every thing in this world gets a dark outline of ink. A line is about two dots of the picture wide. A blade of grass that is twenty metres away is *one* dot wide. So nothing is left of it but its outline, and a golden meadow turns brown.

**How.** For masses of thin things, write `soft: true` into the list `DRESS` in `ecology.js`. Close by, they keep their ink. From three to ten metres it fades. Leave the ink on everything that should be a dark mass, such as ferns at the foot of a wall.

```js
const DRESS = { oats: { soft: true, swap: { stain: 'wood', lawn: 'straw' } }, feathergrass: { soft: true }, … }
```

**Check.** Look at the plant from 2 metres and from 20 metres. Is it still the same colour?

#### Rule 19. You write the rules, chance makes suggestions, and you choose

![Four throws of the palms](pictures/guidebook/dice.jpg)

*Four throws of the palms, from top to bottom. Everything else is the same. From left to right: 130, 144 and 164 metres, and the pond. We kept the first throw, for the palm in the second picture. The sun shines through its lower leaves.*

**Why.** Placing each plant by hand takes days and looks placed. Pure chance looks like chance. The best places come from rules that leave some room.

**How.** The dice of a layer belong to its `name`. Another name throws this layer again and leaves all others where they are. Try some with `--try`:

```sh
node studio/look.mjs /tmp/b --try luma/ecology.js "name: 'parasol' }" "name: 'parasol b' }" 20 34
```

If something grows `around` this layer, it has to ask for the new name.

#### Rule 20. Where two things touch, something has to happen

![Water, stones, ferns and foam](pictures/guidebook/shade.jpg)

**Why.** Our fallen tree goes six metres deep into the rock. From a distance it still looked as if it was floating, because nothing marked the place where wood and rock meet. We calculated it before we believed it.

**How.** Put something over the joint: ivy, moss, stones, a fern or foam. Lines in `FIXED` are enough ([recipe 8](#recipe-8-a-single-thing)). `node studio/cut.mjs 107` tells you at which height the rock begins on each side. At the waterfall, two stones hide where the water begins, and foam hides where it ends.

**Check.** Follow the outline of each large thing with your eyes. Wherever it meets the ground or the rock, there should be something small.

### Craft

#### Rule 21. If you change a colour and nothing changes, it is not about the colour

![Six colours for the crown, from two places](pictures/guidebook/crowns.jpg)

*Straw, mint, foam, haze, moss and lawn, each from two places. It is nearly the same dark tree six times.*

**Why.** This happened to us twice. The crown was dark because we saw it from its shaded side. The meadow was brown because of its ink. In both cases we had first tried other colours.

**How.** Paint it red, with `swap: { deep: 'red', moss: 'red' }` or whatever names the model uses. If the picture hardly changes, look for the real reason. Is it in the shade? Is it covered by its outline? Does something else stand in front of it? Is it the simple form for far away?

#### Rule 22. Do not repair what you cannot explain

![126 metres, with a wedge of rock and without it](pictures/guidebook/net-126.jpg)

*Upper left: a sharp wedge of rock beside the trail. Upper right: it is gone, and a bank of ferns has appeared that had always been there.*

**Why.** We had seen pale triangles at the foot of a wall, and we had found a number that made them disappear. We stopped looking. Later a wedge of rock stood beside the trail, at a place where the ground is flat. Both were the same fault. The program draws the ground twice, finely for what is near and coarsely for what is far. The coarse one lay hidden below the fine one, and at steep walls it stuck out. Our repair had only painted it in the colour of stone.

![How the coarse ground sticks out of the fine one](pictures/guidebook/net.jpg)

**How.** Before you hide something, say in one sentence why it is there. If you cannot, ask a programmer. When the real reason is found, take the old repair out again.

#### Rule 23. Make it too strong first, then take half of it back

**Why.** While you work on something, you see it everywhere, because you know where to look. Others do not. A mist that is correct and that nobody notices is no mist.

**How.** Go to twice what seems right, and take a picture. Now it is surely too much. Then go back in halves until it is good. If you come from the other side, from too little, you stop at the first sign of it, and that is too early.

**Check.** Show somebody the picture before and the picture after, and do not say what you have changed. If they have to search, it is too weak. If you are alone, make both pictures as small as a stamp. Can you still tell them apart?

#### Rule 24. First make it look good, then make it fast

**Why.** Speed can be repaired later, and a boring place cannot. If you think about the graphics chip with every plant that you set, you will build small and careful places. Nearly everything that was slow in First Light became fast later without anyone seeing a difference.

**How.** While you compose, do not measure, and do not give up an idea because it might be expensive. If something seems slow to you, write one line about it in your log and go on. When the place looks as it should, a programmer goes through all of these lines at once ([part 6](#when-it-looks-good-making-it-fast)).

**The exception.** If a view stutters while you walk, or a picture suddenly takes several times as long as before, say so right away.


---

## 3. Recipes

Copy a recipe, change its numbers, and take a picture.

### Recipe 1. Turn a piece of the way into a composed one

![Four lines of numbers turned the open pasture into a gorge](pictures/guidebook/four-lines.jpg)

*The Open Pasture, between 440 and 560 metres, with nothing but the lines below.*

Add an entry to `COMPOSED` in `compose.js`. Its name must be one of the names in the table below, since the program looks for your chapter by this name. Five words are enough to begin:

```js
pasture: {
  from: 440, to: 560, fade: 25,        // your land begins and ends here. At both ends it mixes with the old land for 25 metres
  ledges: 2,
  //        m   left right rise wall  low rough
  floor: [[ 440, 60,  60,  25,  10,  2,   1.5],       // the first line stands at `from`
          [ 480,  6,   6,   8,  14,  1.2, .4],
          [ 520,  6,   6,   8,  14,  1.2, .4],
          [ 560, 60,  60,  25,  10,  2,   1.5]],      // and the last one at `to`
},
```

Everything else stays as it was, until you say something about it:

- **Plants.** The biotope of the chapter grows on your land as well. It knows your walls, ledges and pools. In `groves` it is thick, and between them it is thinner. In `views` nothing rises above `high`, and in a clearing (`open`) only low herbs grow ([recipe 7](#recipe-7-groups-and-clearings)). If the plants of the next chapter should begin earlier or later, say so with `grows`: `[[2798, 'dark'], [2811, 'bloom']]`.
- **Light.** Add `sky` and `moods` ([recipe 4](#recipe-4-the-course-of-the-sun)).
- **Colours.** If your place needs other colours, write them into the `colors` of a mood ([recipe 5](#recipe-5-a-mood)). They hold for the ground, the plants and the things between the metres of this mood.

| Chapter | Its name | Its middle |
| --- | --- | --- |
| The Hollow | `hollow` | 0 m |
| First Light | `gorge` | 186 m |
| The Open Pasture | `pasture` | 496 m |
| The Moss Cathedral | `cathedral` | 844 m |
| The Hanging Gardens | `gardens` | 1152 m |
| The Opal Shallows | `shallows` | 1510 m |
| The Long White | `white` | 1914 m |
| Where the Large Ones Lay Down | `basin` | 2326 m |
| The Dark | `dark` | 2674 m |
| The Night Bloom | `bloom` | 2998 m |
| Thirty Doors | `ladder` | 3336 m |
| The Shore | `shore` | 3670 m |

### Recipe 2. A room beside the way

```js
rooms: [{ at: [198, 16], r: 23 },                               // round: 23 metres to each side of its middle
        { at: [236, -8], turn: -35, long: 88, r: 6.5 }],        // long: a gorge that leads 88 metres in one direction
```

A room must overlap the floor, or nobody gets in. Here the middle of the round room is 16 metres from the way, and it reaches 23 metres far. People can walk wherever the floor is. `node studio/stroll.mjs "172,0 180,24 194,27"` walks from place to place and says whether it arrives.

### Recipe 3. Water

```js
pools: [{ at: [[189, 12], [203, 15]], r: 7.5, deep: 1.3, bank: 4 }],
```

The pool lies along a line between two places. `r` is how far it reaches on each side of this line. Keep 1.5 metres between the water and the trail. If the water should reflect, add `mirror` ([rule 14](#rule-14-still-water-shows-everything-twice)).

### Recipe 4. The course of the sun

1. **Begin with what is there.** `node studio/sky.mjs 440 560` prints the usual light at these places. Copy these lines as the first and the last line of your lists, so that nothing jumps at the ends:
   ```js
   sky:   [[440, -46, 28, 1, .5],
           [560, -46, 28, 1, .5]],
   moods: [[440, 'Spore Reach'], [560, 'Spore Reach']],      // a name that is not in MOODS is a palette, with white light
   ```
2. **Decide where the visitor should look into the sun,** for example from the bend at 130 metres through a gate at 164.
3. **Find that direction on the plan.** `node studio/plan.mjs /tmp/p.png 90 280 11@164` draws a line in the direction 11 through the place at 164 metres. Try numbers until it lies right.
4. **Write a line for this place,** and one before it and one after it.
5. **Run `pnpm test`.** It fails if the sun turns by more than 2.2 degrees within one metre, or if the mist changes by more than .06, and it names the metre.

Look at both *ends* of your list. Behind them, the usual light comes back. Once we ended a list at 2850 metres with a mist of .5, where the usual mist is 1.26. It would have jumped up in a single step, and no picture showed it, because we had taken none there.

If something feels wrong along a whole stretch, look for the places where you have *not* written a line. There, the lines before and after decide for you.

`sky.mjs` usually prints the name of a palette as the mood. A palette has white light, and its crowns do not glow. So write a mood of your own soon.

**A side gorge for a low sun** lights only a strip: as wide as itself, along its own middle line. So this line has to go *through the thing* that you want to light. Take the place of that thing for `at`, and the direction of the sun for `turn`. The gorge also has to be long, because a low ray meets the rock at its far end:

```text
long  ≥  (height of the rock at the far end − height of the thing) / tan(high)
```

With rock of 20 metres, a thing of 8 metres and the sun at 9 degrees, that makes 76 metres. At 4.5 degrees it is 152. And where your land ends, the usual land goes on, with walls of its own. The plan with `@metres` shows the light on the *ground*. A tall thing may stand in the sun although its feet are in the shade.

### Recipe 5. A mood

Copy the mood `gate` in `MOODS` ([rule 9](#rule-9-give-the-light-a-colour-and-the-shade-another-one) shows all of it). Give it a name, write the palette of your chapter behind `of` (`sky.mjs` prints it), and change one line at a time. This order works best:

1. `colors.haze` and `colors.sky`. They decide the time of day.
2. `sunlight`, and then `shade` as its opposite. If the sunlight has little blue, the shade gets a little more of it.
3. `dusk`, the colour of the horizon on the side away from the sun.
4. `halo`, last of all, if the sun is too large or too small.
5. If the ground, the rock or the plants need other colours: `lawn`, `under` and `turf` for the grass, `stone`, `slate` and `wood` for the rock. Change few of them. Many models share these names.

Then add it to the list `moods` twice, with the metres where it begins and where it ends. Between two different names, one goes over into the other.

### Recipe 6. A biotope

`BIOTOPES` in `ecology.js` has one for each chapter. It could look like this:

```js
ladder: book.moor                                                                       // begin with one of the book
  .change('reedbed', { dense: ({ water }) => .9 * by(water, 1.2) })                     // change a layer
  .without('bramble')                                                                   // leave one out
  .trees(kit.pagoda({ height: 4.4 }), { apart: 6, size: [.7, 1.4], patches: 18, share: .3, name: 'pagoda' })      // add one
  .bushes(...front())                                                                   // large leaves beside the trail
  .rocks(...finds(kit.ringstone(), kit.waymark({ high: 3 }), kit.oldlamp())),           // a small find every thirty steps
```

The book has twelve that you can begin with: `forest`, `gorge`, `meadow`, `shore`, `moor`, `marsh`, `steppe`, `night`, `hanging`, `stacks`, `cliffs` and `edge`. All of their layers stand in `lib/biotopes.js`. Do not change that file, change your copy of it.

`kit.pagoda` is a model of the library. `node studio/catalogue.mjs --names fern` lists all that have "fern" in their name, with their options.

**What you can say about a layer:**

| Word | What it means | Usual |
| --- | --- | --- |
| `apart` | metres from one to the next | see [rule 15](#rule-15-fill-the-place-from-large-to-small) |
| `size` | the smallest and the largest, as a share of the model | `[.75, 1.25]` |
| `dense` | how much it wants to be there: a number from 0 to 1, or a rule | 1 |
| `patches`, `share` | it grows in patches of so many metres, on such a share of the land | everywhere |
| `around`, `within` | it only grows around another layer, not farther away than so many metres | |
| `on` | `'top'` or `'front'` of the layer in `around`, or `'wall'`, `'rim'`, `'water'` | the ground |
| `clear` | how far it stays away from the edge of the trail. Below 0 it may hang over it. | bushes .45 |
| `reach` | from how far away one sees it | bushes 75, herbs 42, cover 25 |
| `thick` | how much it follows the thick and open places along the way, from 0 to 1 | bushes .85 |
| `name` | its name, for `around`, `change` and `without`, and for the dice | the model |

**What a rule in `dense` can ask:**

| Fact | What it is |
| --- | --- |
| `way` | how far the trail is, in metres |
| `meters`, `aside` | where it is: along the way, and to the right of it |
| `foot`, `rim`, `wall` | how far it is to the foot of a wall, to the edge above one, and to any wall |
| `water`, `deep`, `high` | how far to the water, how deep the water is here, and how high it lies above it |
| `trunk`, `shade` | how far to the next trunk, and how much of the sky the crowns cover, from 0 to 1 |
| `slope` | 0 on flat ground, 1 at 45 degrees |
| `group` | how deep inside of a group it lies, from 0 to 1, on composed land |
| `noise(8)` | a number from 0 to 1 that changes in patches of eight metres |

Two small helpers make most rules short. `by(far, reach)` is 1 right at something and 0 so many metres away. `ease(a, b, x)` goes from 0 at `a` to 1 at `b`.

![What grows between 810 and 880 metres](pictures/guidebook/plants-map.jpg)

*The map of `groups.mjs`. The large circles are crowns, and the legend counts everything.*

### Recipe 7. Groups and clearings

Both are words of `COMPOSED`, so they only work on composed land:

```js
groves: [{ at: [190.5, -13], r: 5.5, deep: 1 }],      // here there HAS to be a group: 13 metres to the left, 5.5 metres to each side
open:   [{ at: [520, -6], r: 14, high: .5 }],         // a clearing: nothing higher than half a metre, 14 metres to each side
```

A clearing needs an edge. Put groups around it, or it looks like a place where something has been forgotten. And put one thing into it, but only one.

### Recipe 8. A single thing

Add a line to `FIXED` in `cast.js`: the kind, its metres, its place, and some options.

```js
['greattree', 214, beside(214, 15),  { seen: 230, room: 4 }],
['bench',     187, facing(187, -6.4), { size: 1.15, seen: 80, room: .9 }],
```

- `beside(metres, aside)` is a place. `facing(metres, aside)` is the same place, turned towards the way.
- `size` makes it larger or smaller.
- `seen` is the distance from which it is drawn, in metres.
- `room` keeps plants away, in metres around it.
- `up` lifts it above the ground, in metres. `lean` tilts it, in degrees, so that its right end is higher.

The metres in the second place decide the colours. Usually they are the same as in the place.

The kind must exist in `KINDS`. Kinds that only stand alone, such as a house, have `layer: 'fixed'`. With `walls: true`, people cannot walk through them.

If the model that you want is not in `KINDS`, add it. Three words are enough. `d` is how many details are wanted:

```js
oldbell: { layer: 'fixed', variants: 1, make: (i, d) => fine(kit.oldbell({ size: .9 }), .55 * d) },
```

### Recipe 9. A thing made of several models

```js
crossing: { layer: 'fixed', variants: 1, swap: OLDWOOD, make: (i, d) => part('crossing')
  .emit(fine(cablelog({ long: 26, thick: 1.15 }), Math.max(.5, d)))
  .emit(fine(kit.hangroot({ long: 3.4, strands: 7 }), d).lift(.5), points([[-5.2, .3, 20], [-1.1, -.3, 100], [1.9, .3, 250]]))
  .emit(fine(kit.climber({ wide: 3.2, long: 3.4 }), Math.max(LEAFY, .7 * d)).lift(1.3), points([[-3.2, 1, 0], [3.4, -1, 180]])) },
```

`part(name)` is an empty thing, and each `emit` adds a model to it. `points` says where, as a list of `[x, z, turn]`. These are metres inside of the thing: `x` is to its right, `z` is to its front, and 0, 0 is its middle on the ground. Three points make three copies. `lift` raises a model. `LEAFY` is the smallest number of details with which ivy keeps its leaves.

### Recipe 10. Somebody who lives there

What moves is not in `FIXED`. It gets a place of its own, further down in `cast.js`:

```js
{ const bank = beside(195, 23), c = beside(195, 19.6), high = planned(...bank) + .44 - planned(...c)
  live_('early one', 195, c, 3,
    () => part('early one place').emit(kit.neighbor({ tint: 'flower' }).as('early one').size(1.35).lift(high), points([[c[0], c[1], 198]])),
    { see: 140, tells: { 'early one': { title: 'The early one', group: 'Neighbours', lives: 'In the house on stilts.', text: 'They are up before everybody else …' } } }) }
```

Read it from the inside to the outside:

- `kit.neighbor({ tint: 'flower' })` is the model, with a coral cloak. `.as('early one')` gives it a name, and `.size(1.35)` makes it larger.
- `points([[c[0], c[1], 198]])` puts it on the map. Here the numbers are not metres along the way, but a point that `beside` has worked out.
- `.lift(high)` raises it onto the boards of the jetty. `planned(x, z)` is the height of the ground. The jetty begins on the bank and has the height of the bank plus .44. The person stands farther out, above lower ground, so `high` is the difference.
- `live_(name, metres, place, radius, …)` makes a living place. `radius` is how large it is, so that it wakes up in time. `see` is the distance from which it is drawn.
- `tells` is what the journal of the visitor says about it, if they look at it for a while.

On flat ground you need neither `bank` nor `high`.

### Recipe 11. Falling water

```js
fall('lower fall', [183.6, -14.8], [183.8, -12.2], { wide: 1.6, strokes: 20, seed: 5 })
```

It falls from the first place to the second. Both are `[metres, aside]`, and it finds their heights by itself. Look for a ledge first. `node studio/cut.mjs 183` prints the height of every metre across the way:

```text
 -20   18.5 m  ##################################### <- a ledge
 -16    8.9 m  ##################
 -13   -0.4 m   ~ water
```

The upper place lies on the edge of the ledge, and the lower one in a pool, two or three metres in front of the wall. Put stones and ferns next to both ends ([rule 20](#rule-20-where-two-things-touch-something-has-to-happen)).

---

## 4. When something looks wrong

![Six typical faults, each with its repaired version](pictures/guidebook/faults.jpg)

| What you see | Why | What to do |
| --- | --- | --- |
| **1.** A wedge or a triangle of rock where the ground should be flat | The coarse ground sticks out of the fine one ([rule 22](#rule-22-do-not-repair-what-you-cannot-explain)) | This is repaired. If you see it again, tell a programmer the pose. |
| **2.** Grass or reeds look burnt from a distance | Their outlines cover them | `soft: true` ([rule 18](#rule-18-decide-what-is-drawn-and-what-is-painted)) |
| **3.** Leaves turn into flat strips from a distance | The simple form has lost its leaves | Give it more details: `Math.max(LEAFY, .7 * d)` |
| **4.** A crown or a bush is nearly black from below | The model comes from a dark place and paints its lower sides `deep` | `swap: { deep: 'flower' }`, and `leafy: 1` in the mood |
| **5.** Something ends in the air above the water | Its height was counted from another ground | Compare it with its reflection. Look at `high` in [recipe 10](#recipe-10-somebody-who-lives-there). |
| **6.** The reflection is torn, or there is none | Water only lies still and reflects where `mirror` says so | Add `mirror` to your chapter ([rule 14](#rule-14-still-water-shows-everything-twice)) |
| Something seems to float, but the numbers are right | Nothing marks the place where it touches | [Rule 20](#rule-20-where-two-things-touch-something-has-to-happen) |
| A plant that you want does not appear at all | A rule forbids it. Often it is taller than a line of sight allows. | Look at the legend of `groups.mjs`. If it is not there, ask for `dense: 1` once. If it comes now, your rule is too strict. If not, look for `views`, `open`, `clear` or a landmark that keeps its room. |
| It looks like a lawn with things on it | There are no bushes, and nothing stands close to the trail | [Rule 15](#rule-15-fill-the-place-from-large-to-small) |
| It looks like a picture through coloured glass | There is no second colour | [Rule 12](#rule-12-let-a-second-colour-answer-the-first) |
| The rock looks as if it had a rash | Many small things are spread evenly over it | A few lush places, and calm between them: `patches: 15, share: .2` |
| You see your effect, and nobody else does | You know where to look | [Rule 23](#rule-23-make-it-too-strong-first-then-take-half-of-it-back) |
| A trunk hangs in the air in front of a wall | A single thing stands on steep ground | Take a place from `cut.mjs` that is flat for as many metres as the trunk is wide |
| A small pool looks like a grey plate | Its shore is too steep, and nothing stands at its edge | `bank` 4 to 5, less `deep`, and a layer with `dense: ({ water }) => by(water, 2)` |
| After a small change, plants have moved somewhere else | A layer has got another name, or something larger takes the place | [Rule 19](#rule-19-you-write-the-rules-chance-makes-suggestions-and-you-choose) |
| `kit.something is not a function` | The model is not part of `kit` | `catalogue.mjs --names` prints from which file to import it |
| Everything is equally bright | There is no dark thing | [Rule 10](#rule-10-a-dark-frame-makes-a-bright-picture) |
| `--try` says that a text stands 0 or 2 times in a file | It has to stand there exactly once | Copy it from the file, and take a longer piece of the line |

---

## 5. All words and their numbers

### `compose.js`: the land

| Word | What it means | Values that work | If it is too large |
| --- | --- | --- | --- |
| `from`, `to`, `fade` | Where the composed land begins and ends, and how fast it takes over | `fade` 15 to 30 | The new land never fully arrives |
| `left`, `right` | How far the floor reaches | narrow 3 to 5, wide 12 to 20. In a forest 20 to 30, since trunks are its walls. | It feels empty |
| `rise` | Within how many metres the side goes up | wall 8, slope 20 | It is no longer a wall |
| `wall` | How high the side goes | 13 to 25 | Nothing of the sky is left |
| `low` | How high the floor lies above the water | .6 to 1.5 | Pools become deep holes |
| `rough` | How high its bumps are | .3 to .7 | The horizon jumps while one walks |
| `ledges` | Steps in the rock | 2 or 3 | It looks like stairs |
| `rooms` | `at`, `r`, and with `turn` and `long` a side gorge | `r` 6 to 23 | The walls no longer hold the place |
| `pools` | `at` two places, `r`, `deep`, `bank` | `bank` 1.5 to 4 | There is more shore than water |
| `groves` | `at`, `r`, `deep` | `r` 3 to 6 | It becomes a wall of plants |
| `views` | `from`, then `to` or `turn` and `long`, then `wide` and `high` | `wide` 2 to 9 | The place becomes bare |
| `open` | a clearing: `at`, `r`, and `high`, the tallest that may grow in it | `r` 8 to 18 | It looks forgotten |
| `grows` | what grows where, if the chapters do not say it: `[metres, name of a chapter]` | 10 to 30 metres between two different names | Both mix in patches for a long time, and neither is clear |

### `compose.js`: the light

| Word | What it means | Values that work |
| --- | --- | --- |
| `turn` | From where the sun shines, in degrees on the map | at most 2.2 degrees for each metre |
| `high` | How high it stands, in degrees | sunrise 5, morning 15, noon 40 |
| `power` | How strong it is | night .1 to .3, day 1 |
| `mist` | How thick the air is | very clear .2, clear .5, morning .9, thick 1.5 |
| `mirror` | How much still water reflects | 0 or 1, with 10 metres between. Leave it out if there is no still water. |
| `sunlight`, `shade` | `[red, green, blue]`, multiplied with every colour | .5 to 1.15 |
| `dusk` | The horizon away from the sun: `[colour, how much]` | how much: .7 to .9 |
| `halo` | More or less light around the sun: `[far from it, close to it]` | each -.2 to 0 |
| `leafy` | How much sun shines through crowns | 0 or 1 |
| `hills` | 1 if far hills throw shade | 1 for a low sun |

### `cast.js`: a kind

| Word | What it means |
| --- | --- |
| `layer` | `small`, `middle`, `large`, or `fixed` for single things |
| `variants` | How many different ones there are |
| `solid` | The radius that nobody can walk through, in metres |
| `walls: true` | For single things: people cannot walk through them. They can walk below or into them, where there is an opening. |
| `seed` | Another number grows another shape of the same model |
| `swap` | Other colours, such as `{ deep: 'stain' }` |
| `soft: true` | The ink fades from three to ten metres |

### `ecology.js`: a layer

All of its words stand in [recipe 6](#recipe-6-a-biotope).

---

## 6. For programmers

### How a list becomes a picture

```mermaid
flowchart LR
  compose["<b>compose.js</b><br>land, light, lines of sight"] --> valley["<b>valley.js</b><br>height and sky<br>for every place"]
  compose --> planting["<b>ecology.js</b><br>what grows where"]
  valley --> planting --> cast["<b>cast.js</b><br>models, single things,<br>who lives there"]
  cast --> vast["<b>vast.js</b><br>places them, makes simple<br>forms, sorts them"]
  valley --> vast
  ridge["<b>ridge.js</b><br>shade of far hills"] --> vast
  vast --> stage["<b>../lib/stage.js</b><br>programs of the<br>graphics chip"]
```

| Function in `valley.js` | What it gives |
| --- | --- |
| `wayAt(metres)` | `{ x, z, turn, part }`: a point of the way. `turn` is its direction in radians. `part` counts chapters, so 1 is the middle of First Light and 1.5 the border behind it. |
| `spotOf(metres, aside)` | `[x, z]`: any place on the map |
| `toWay(x, z)` | the way back: `{ meters, far, side, part }`. `far` is the distance from the way in metres. **`side` is +1 on the LEFT and -1 on the right.** |
| `planned(x, z)` | the height of the land in metres |
| `groundAt(x, z)` | `{ meters, off, beyond, shore, steep }`, what a rule of planting can ask, or `null` where nothing is composed |
| `beyond(x, z, sides)` | how many metres outside of the walkable floor a point is, below 0 on it. `sides` is how far one gets up the sides of land that is not composed. |
| `skyAt(part)` | `{ sun, mist, a, b, t, air, … }`: palette `a` goes over into `b` by the share `t`, and `air` has the numbers of the mood |

The height of the land is a plain function. The ground is built from it in squares of 32 metres while somebody walks, with a point for each metre close by and one for each four metres far away.

### How to add a new word for artists

Artists wanted grass that does not look burnt from a distance. This is all that `soft` needed.

1. **Say what it does,** in the comment above `Scenery` in `vast.js`, where all words of a kind are listed.
2. **Carry it to the graphics chip.** `weld()` in `vast.js` makes one mesh out of a model. Every corner carries the number of the piece that it belongs to, and the pen draws a line where this number changes. Soft pieces get a number that means "soft":
   ```js
   const SOFT = .033
   out.iData.set([soft ? SOFT : d.id, d.grain, glow, d.look], 4 * (v + i))
   ```
3. **Use it there.** `INK` in `stage.js` is the step that draws the outlines. It reads that number as `s.z`. `z` is the distance in metres, and `w` is how strong the line is:
   ```glsl
   if (abs(s.z - .033) < .004) w *= 1. - .9 * smoothstep(3., 10., z);
   ```
4. **Try it in one place,** and compare it with the old picture.
5. **Write it into this book:** a rule or a recipe, and a line in part 5.

A number of a **mood** takes a longer path. This is the one of `leafy`:

| Step | File | Line |
| --- | --- | --- |
| Artists write it | `compose.js` | `gate: { …, leafy: 1 }` in `MOODS` |
| It is 0 for everybody else | `valley.js` | `const PLAIN = { …, leafy: 0, … }` |
| It is read from the mood | `valley.js` | `AIRS[name] = { …, leafy: m.leafy ?? 0, … }` |
| It goes over from mood to mood | `valley.js` | `skyAt()` does this for every word in `PLAIN` |
| It is sent for each picture | `vast.js` | `U.leafy.value = air.leafy` in `weather()` |
| It exists on the graphics chip | `stage.js` | `leafy: uni(0)` in the list of uniforms, and `uniform float leafy;` in `SHARED` |
| It does something | `stage.js` | the line with `leafy` in `SURFACE` |

A word for a **place** begins in `COMPOSED`, and it may need its own way to the graphics chip. This is the one of `mirror`:

| Step | File | Line |
| --- | --- | --- |
| Artists write it, in metres | `compose.js` | `mirror: [[100, 0], [112, 1], …]` |
| Metres become parts, once, at the beginning | `valley.js` | `LIT`: `[wayAt(m).part, …]` for each line |
| It is 0 for everybody else | `valley.js` | `mirror: 0` in `PLAIN` |
| It is read for a part of the way | `valley.js` | `sky.air.mirror = keyed(c.mirror, part, 1)` in `skyAt()` |
| It is sent for each picture | `vast.js` | in `weather()` or, as here, in `draw()` |

Five things cost others an hour each:

- `skyAt()` asks for a *part*, and artists write *metres*. `keyed(list, x, column)` needs a list in the same measure as `x`.
- `PLAIN` is one object for all places that are not composed. Never write into `sky.air` outside of the composed branch, or you change every chapter.
- In `stage.js`, everything between `//AIR` and `//END` is replaced for scenes that bring their own air. Helpers belong before `//AIR`.
- `air()` runs once for each eye, and once more for the mirror of the water. So work from the point in the world and from `eye`, never from the screen. Then your air is right for both eyes, and it is reflected too.
- Look for your word in `stage.js` before you take it. Many short words are already the name of a setting.

The places of the pools are in `POOLS` in `valley.js`.

### How plants grow while somebody walks

`Growth` in `ecology.js` cuts the land into squares of 64 metres. `squareOf()` in `lib/biotope.js` lets one of them grow, with a margin of 18 metres around it. The dice of a plant belong to its place and to the name of its layer, so two neighbours find the same plants in their common margin. It is a `function*` that pauses often, and the large layers come first. The scenery asks for the giants of a square from 190 metres away, and for its moss only from 44.

### What must stay true

- **A new word is neutral if nobody uses it.** All other chapters must look exactly as before. A number is 0 then, and a switch is off. Prove it: take the same five pictures before and after your change, and let `studio/same.sh` compare them.
- **Nothing sticks to the display.** Grain, paper, dots and strokes must be fixed to things in the world. If they are fixed to the screen, both eyes see them at the same place, and they float like dirt on the glasses.
- **Nothing is worked out for what nobody sees.** The mirror asks whether water is in view. Plants on top of the rock end 14 metres behind its edge.
- **Chance is always the same.** The same numbers give the same world, today and on another computer. Never use `Math.random()`.

### When it looks good: making it fast

The walk draws two pictures, one for each eye. If they take too long, it draws them less sharply. `node studio/cost.mjs 126 200:-60` says how many milliseconds the graphics chip needs for both, and which step takes the longest.

- Measure the old state, the new one, and the old one again. A single measurement can be wrong by 15 percent.
- Do not run anything else that draws at the same time.

What we found in First Light, and what helped:

| What was slow | What helped |
| --- | --- |
| Water that mirrors draws the whole world a second time. A pond that was hardly visible once took 40 ms. | From 20 to 30 metres away the reflection fades out (`poolInView()` in `vast.js`). Small plants are left out of it, and the others take a simpler form (`sift()` in `vast.js`). |
| 1,663 plants stood on top of the rock, where nobody sees them. | Plants up there end 14 metres behind the edge (`ledge` in `planting.js`). |
| The coarse ground was also drawn below the fine one. | It is cut away there (`Ground.show()` in `vast.js`). |

### Tests

| Command | What it checks |
| --- | --- |
| `pnpm test` | Types, the course of the sun, the land and the way |
| `pnpm test:page` | Builds the page, starts it and walks through all regions |
| `pnpm test:eyes` | That both eyes see the same world |
| `pnpm test:collection` | All visits of the book |

---

## 7. Before you say "done"

- [ ] I can say in one sentence what this place is about.
- [ ] From the main places, I have a picture through the small window (`look.mjs --glasses`).
- [ ] I have turned around once at each of these places (`around.mjs`). No side is empty by accident.
- [ ] When I squint, there is dark, middle and light, and the light is where people should look.
- [ ] `look.mjs` prints no line with `->` below my main pictures. Where it does, I can say why that is right here.
- [ ] A second colour answers the first, and the most important thing has a colour that nobody else has.
- [ ] I have put my best picture next to one of the six in part 1, and I would hang mine on the wall as well.
- [ ] Every large thing has something small where it touches the ground.
- [ ] There is a place where nothing happens.
- [ ] I have walked to everything that looks as if one could walk to it (`stroll.mjs`).
- [ ] No view stutters. What seemed slow to me is in the log.
- [ ] `pnpm test` passes.
- [ ] The chapters before and after mine look as they did.
- [ ] I have written down what I tried, also what did not work.

![The whole chapter](pictures/guidebook/whole-chapter.jpg)

---

## 8. How this book stays true

This is the third version, from 28 December 2026. The first one was read by two critical readers. The second one was given to three people who had never seen this project: an environment artist, a lighting artist and a programmer. Each of them had a task and nobody to ask. This is what they built:

![What three people built with the second version of this book](pictures/guidebook/first-pass.jpg)

They noted 33 places where the book or a tool let them down. Most of them were repaired in the tools. And we compared their pictures with ours. Their ideas were as good as ours, and some were better. What was missing in them was missing in the book: a picture to aim for, something close to the eye, a second colour, and the courage to do too much. Parts of our own work had the same faults.

It grows with the work. Each rule in it was paid for with at least one mistake, and the long story of all of them is told in the workshop journal of First Light.

From time to time, people who have never seen this project get this book and a task, and nothing else. We watch where they get stuck, and then we repair the book.

If a rule turns out to be wrong, change it here, and add a picture that shows why.
