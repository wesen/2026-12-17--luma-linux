# The art director's guidebook

*How to compose a place in Worlds that people want to stay in*

![The gate of First Light at 130 metres, with the sun inside it](pictures/guidebook/cover.jpg)

Worlds is a hand-drawn world that you walk through in stereo glasses. The way is 3.7 kilometres long and has twelve chapters. Nobody can win or lose here. People come to wander, to look, to take a photograph and to leave a note.

This book explains how to compose a place in this world. Everything in it was tried out on one chapter, *First Light*, which was rebuilt in December 2026. Each rule comes with a picture, the reason for it, the lines that make it happen, and a way to check it.

| If you | read |
| --- | --- |
| decide how a place should look | parts 1 and 2 |
| build places | parts 1 to 5, and part 7 before you hand something in |
| write the programs behind them | parts 1, 2 and 6 |

**Contents**

1. [The world in ten minutes](#1-the-world-in-ten-minutes)
2. [Twenty rules](#2-twenty-rules)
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

### Every place has two numbers

One line runs through the whole world, and we call it **the way**. The visible trail lies on it. A place is described by two numbers:

```js
[214, 15]      // 214 metres along the way, and 15 metres to the right of it
[191, -8.6]    // 191 metres along the way, and 8.6 metres to the LEFT
```

![The plan of First Light, with metres along the way](pictures/guidebook/plan.jpg)

*The plan of First Light. The white line is the way, with its metres. Violet is high rock, green is the floor, blue is water. Red squares are single things.*

Heights are in metres too. All water in the world lies at height 0. Eyes are 1.65 metres above the ground.

### Three files are yours

All of them are in the folder `worlds/luma/`.

| File | What you say in it |
| --- | --- |
| `compose.js` | How wide the floor is and how steep the rock. Where rooms and water are. How the sun moves, and which colours the light has. Which lines of sight stay free. |
| `planting.js` | Which plant may grow where, and how many of them. |
| `cast.js` | Which models exist, where single things stand, and who lives there. |

They contain lists of numbers, with a comment above each list. You change a number, take a picture, and look. You do not have to build anything in between.

### Your first picture

You need Node 24, `pnpm`, Google Chrome, and ImageMagick for the comparison sheets.

```sh
cd worlds                                              # all commands in this book run here
pnpm install --frozen-lockfile                         # only once
node studio/look.mjs /tmp/mine 130 172:-20:4           # two pictures, in about six seconds
```

The pictures are in `/tmp/mine`. A **pose** says where the camera stands and where it looks:

```text
metres : turn : tilt : aside : up
172    : -20  : 4                    172 m, turned 20 degrees to the right, tilted 4 degrees up
187    : 90   : 0    : -5            187 m, looking left, from 5 metres to the left of the way
```

Turning to the *left* is positive here. Everything after the metres can be left out.

### Your tools

| Command | What it gives you |
| --- | --- |
| `node studio/look.mjs <folder> <pose> …` | Pictures at eye height. `--glasses` takes them through the small window of the glasses. |
| `node studio/around.mjs <folder> <metres>[:<aside>] …` | A strip of *everything* around a place. Its middle is straight ahead, both ends are behind you. |
| `node studio/plan.mjs <out.svg> <from> <to> [@<metres>]` | The plan from above. With `@190` it shows what lies in the sun for somebody who stands at 190 metres. |
| `node studio/groups.mjs <out.svg> <from> <to>` | A map of all plants, their groups and the free lines of sight. |
| `node studio/catalogue.mjs --names [text]` | The names of all 238 models, with their options. |
| `node studio/catalogue.mjs <folder> 'First Light' 0/1 <name> …` | One picture of each model, in the colours of a chapter. |
| `studio/pair.sh <out.jpg> "word" <picture> "word" <picture>` | Two or more pictures next to each other, with a word below each. |
| `studio/squint.sh <out.jpg> <picture> …` | What is left of a picture when you squint. |
| `studio/sheet.sh <folder> [columns] [width]` | All pictures of a folder on one sheet. |
| `node studio/stroll.mjs` | Whether one can really walk to the places. |
| `node studio/cost.mjs <pose> …` | How long the graphics chip needs. For the end of the work, see [rule 20](#rule-20-first-make-it-look-good-then-make-it-fast). |

### How work goes

Every change to First Light went through the same five steps.

1. **Look.** Take the same pictures from the same places as last time.
2. **Say in one sentence what is wrong.** "Everything is equally bright." "There is nothing close to me." If you cannot say it, look longer.
3. **Change one thing.** Two changes at once hide each other.
4. **Take the same pictures again,** and put them next to the old ones.
5. **Write down** what you did and what came of it, also when it did not work.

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

*Both pictures show the same place in the same direction. About twenty rounds lie between them.*

---

## 2. Twenty rules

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

![120 metres, with a floor of 24 and of 8 metres](pictures/guidebook/narrow.jpg)

**Why.** Nothing is wide in itself. The basin of First Light is 34 metres wide, which is not much. It feels large because the way to it is only 8 metres wide. The narrow part also decides what people see first. On the right, the wall hides half of the gate, so one wants to know the rest.

**How.** The list `floor` in `compose.js` has one line for each important place. Between two lines the land goes over smoothly.

```js
//        m   left right rise wall  low rough
floor: [[ 112,  3.4,  5,   8,  23,  .6, .3],     // narrow: 8.4 metres, with walls of 23 metres
        [ 143,  4.5,  5,   8,  25,  .6, .3],     // still narrow
        [ 156, 12,   13,   9,  25,  .8, .4],     // within 13 metres it opens
        [ 200, 14,   20,  11,  24, 1.0, .6]],    // wide
```

![What the words of the floor mean](pictures/guidebook/words-floor.jpg)

**Check.** Draw the plan with `node studio/plan.mjs /tmp/plan.svg 90 280`. The narrow part should be less than half as wide as the room behind it.

#### Rule 3. Put something at every distance, and something overhead

![The pond, once with plants by chance and once with groups](pictures/guidebook/groups.jpg)

*Left, everything stands at a middle distance. Right, there are three layers: dark ferns close to us, quiet water behind them, and then the light.*

**Why.** Your two eyes see near things from two different places, and this is where the feeling of depth comes from. It works well up to about ten metres. It is strongest when something near slides over something far while you walk. A view without a front is flat, even in glasses.

Think of things overhead as well. Before the gate of First Light, a fallen tree lies across the narrow part. You walk under it, and roots hang down from it.

![A fallen tree across the narrow part](pictures/guidebook/overhead.jpg)

**How.** Plants give you the front ([recipe 7](#recipe-7-a-group-that-has-to-be-there)). A single thing can hang in the air:

```js
['crossing', 107, beside(107, -.8, 4), { up: 7.5, lean: -6 }]    // 7.5 metres up. It leans, so it has fallen and nobody has built it
```

**Check.** In each picture, name one thing in front, one in the middle and one far away.

#### Rule 4. Keep the lines of sight free

![The map of plants, groups and lines of sight](pictures/guidebook/groups-map.jpg)

*Yellow: free lines of sight. Green: groups of plants. Every dot is a plant that really stands there.*

**Why.** You place a tree, a house and a sun with great care. Then chance puts a tall flower in front of them.

**How.** List the lines that matter. Within `wide` metres of a line, nothing grows taller than `high` metres.

```js
views: [{ from: [168, 0], to: [214, 15], wide: 5, high: .8 },                  // from the gate to the tree
        { from: [126, 0], turn: 11, long: 115, wide: 3.4, high: .8 },          // from the bend to the sun
        { from: [228, 0], to: [164, 0], wide: 4, high: .8 }],                  // and back to the gate
```

**Check.** `node studio/groups.mjs /tmp/groups.svg 100 270`. This map also shows you what no picture can. In our first version, 1,663 plants stood on top of the rock, where nobody can ever see them.

#### Rule 5. Put somebody next to what should look large

![Somebody on the jetty, the house, and the tree](pictures/guidebook/somebody.jpg)

**Why.** Nobody can tell how large a tree is in a world that they have never seen. It might be a bush. Everybody knows how large a person is. When we put the small figure on the jetty, what changed was the *tree*.

**How.** See [recipe 10](#recipe-10-somebody-who-lives-there). From far away a person is thirty dots high, so nobody recognises their shape. Give them one spot of colour that nothing around them has. We compared three cloaks:

![Three colours for the cloak, from three places](pictures/guidebook/cloak.jpg)

*Mint disappears in front of the grass, and gold in front of the house. Coral stands out everywhere, and it is the colour of the tree.*

Let them do something quiet. Whoever waves wants something from you. Somebody who only stands there lets you stand there too.

#### Rule 6. Compose the place, and not the picture

![Everything around the gate](pictures/guidebook/around-gate.jpg)

*164 metres, all the way round.*

**Why.** Remember the small window. A visitor turns their head within the first ten seconds. If you have only worked on what lies ahead, they find a bare wall on the left, and wonder if the world ends there.

**How.** Give each side a role. In the basin, the right side is warm, wide and far. The left side is cool, still and near. It has a thin waterfall, a spring with a cup, and a bench.

![The view from the bench, all the way round](pictures/guidebook/around-bench.jpg)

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

#### Rule 8. The rock is the lamp

**Why.** A low sun behind high walls only gets in where the rock lets it in. So you do not place lights in this world. You place *gaps*. A gap decides what is in the sun, and it can be different for each step that the visitor takes.

![Which ground is in the sun, for a visitor at five places](pictures/guidebook/light-plans.jpg)

*Yellow and light green are in the sun. The visitor stands at 172, 186, 204, 226 and 236 metres. Until 204 metres they are in the shade and look into the light. At about 220 metres the light crosses the trail, and they step into it.*

**How.** The sun has a list of its own. Its direction is a number of degrees on the map:

![What the numbers of the sun mean](pictures/guidebook/words-sun.jpg)

```js
//        m   turn high power mist
sky:   [[ 164,  11,   5, .95,  .9],      // low, exactly behind the gate
        [ 184, -14,  10, 1,    .9],
        [ 230, -36,  15, 1,    .85]],    // it has moved to the left, where a side gorge waits for it
```

The side gorge is a room with a direction. It exists only to let the light in, and it points to where the sun stands at 230 metres:

```js
rooms: [{ at: [236, -8], turn: -35, long: 88, r: 6.5 }]
```

**Check.** `node studio/plan.mjs /tmp/light.svg 110 280 @190` shows the light for somebody who stands at 190 metres. A plan takes less than a second, so move the rock there, and take pictures afterwards.

**A limit.** The sun may turn by at most 2.2 degrees for each metre of the way. If it turns faster, the shadows slide while people walk, and that makes them feel ill. A test checks this for the whole world (`pnpm test`).

#### Rule 9. Give the light a colour, and the shade another one

![The gate in four steps](pictures/guidebook/light-steps.jpg)

*The same place four times. First only the new ground. Then with colours of its own. Then with coloured light and shade. Then with the shade of far hills.*

**Why.** Morning is not a matter of brightness. The sun is orange, and what it does not reach gets its light from the blue sky. A picture with white light and grey shade has no time of day.

**How.** A **mood** says by how much each colour is multiplied, as `[red, green, blue]`:

```js
gate: { of: 'First Light',
        colors:   { sky: '6f93cc', haze: 'ffb387', sun: 'fff0c8' },     // what is different from the palette of the chapter
        sunlight: [1.12, .86, .6],                                       // in the sun: more red, much less blue
        shade:    [.72, .8, 1.02],                                       // in the shade: less red, a little more blue
        … },
```

The list `moods` says where each of them holds. From one line to the next, the first goes over into the second:

```js
moods: [[94, 'cold'], [128, 'cold'], [150, 'gate'], [168, 'gate'], [190, 'basin']],
```

**Check.** Look at something white in the sun and at the same thing in the shade. You should see two colours, and not only two degrees of brightness.

#### Rule 10. A dark frame makes a bright picture

![The gate before and after, and what is left when one squints](pictures/guidebook/squint.jpg)

*Upper half: a gate in its usual colours. Lower half: the same gate in darker ones. Under each picture you see what is left when one squints.*

**Why.** The display cannot get any brighter than white, and the sun is white already. So the only way to make it shine is to make everything around it darker. Bright is not a colour. It is a relation between two of them.

**How.** Change the thing, and not the light. If you make all shade darker, everything moves together and nothing stands out. Give the *thing* other colours instead. `swap` replaces names of colours in a finished model:

```js
const OLDWOOD = { slate: 'ridge', ridge: 'dark', stone: 'stain', stain: 'bark', far: 'stain', foam: 'slate' }
cablegate: { …, swap: OLDWOOD, … }
```

Each colour moves one or two steps towards ink. None of them is black. These are the names that you can use:

![All colours of First Light with their names, and the three moods](pictures/guidebook/colors.jpg)

![The gate at 142 metres](pictures/guidebook/gate.jpg)

**Check.** `studio/squint.sh /tmp/squint.jpg <picture>`. There should be black, grey and white, and the white should be where you want people to look.

#### Rule 11. Put thin things between the eye and the sun

![A crown with light only on its leaves, and with light through them](pictures/guidebook/leafy.jpg)

**Why.** Hold a leaf against the sun. It is brighter than from the front, and its green turns into yellow. Things that glow like this look alive. A crown that only gets light from the outside looks like a painted stone, since we often see it from its shaded side.

**How.** For crowns, set `leafy: 1` in the mood. For the ground, use tall thin grass, and let it begin exactly where the visitor steps out of the shade. The light of the first sun then falls on something that can catch it.

![The meadow at 232 metres](pictures/guidebook/meadow.jpg)

**Check.** Stand so that the plants are between you and the sun. They should be brighter than from the other side.

#### Rule 12. Still water shows everything twice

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

#### Rule 13. Plants stand in groups, each kind where it belongs, with empty places between them

**Why.** An even carpet has no shape. In nature, seeds fall near their mother, and stones lie below the wall from which they fell. So there are crowded places and empty ones. The empty ones matter just as much, because the eye rests there.

**How.** In `planting.js`, each kind has one line. It says how many are *tried* on 1000 square metres, and then a small rule says how large the plant is at this place, or 0 for not at all:

```js
['fernlet', 300, { dice: 1, off: 2, size: [.8, 1.4], where: place(.7, g =>
    floor(g) && g.group > .22 ? .8 + .5 * g.group     // on the floor, inside of a group. The deeper inside, the larger
  : foot(g) > .4 ? 1                                  // or along the foot of the rock
  : 0) }],                                            // and nowhere else
```

`g.group` is the important word. It is 0 in the open and 1 in the middle of a group, and *all kinds ask the same map*. So the tall ones stand in the middle, ferns stand around them, and grass takes the edge, although none of them knows of the others.

**Check.** In the map of `groups.mjs`, more than half of the floor should be empty.

#### Rule 14. Take fewer, and make them rich

![Twelve small curtains of ivy, and five large ones](pictures/guidebook/ivy.jpg)

**Why.** If a detail looks poor, one wants to add more of it. Then there is much of something poor. What you really want is not "twelve ivies", but "a few places where the wall is overgrown".

**How.** Halve the number, double the size, and more than double the number of leaves or strands. The bare wall between them is worth as much as the ivy.

**Check.** Take one of them away. If nobody notices, you still have too many.

#### Rule 15. Decide what is drawn and what is painted

![Grass with ink and grass whose ink fades](pictures/guidebook/ink.jpg)

*Left: every blade with its outline. Right: the outline fades with the distance.*

**Why.** Every thing in this world gets a dark outline of ink. A line is about two dots of the picture wide. A blade of grass that is twenty metres away is *one* dot wide. So nothing is left of it but its outline, and a golden meadow turns brown.

**How.** For masses of thin things, set `soft: true` in `cast.js`. Close by, they keep their ink. From three to ten metres it fades. Leave the ink on everything that should be a dark mass, such as ferns at the foot of a wall.

```js
goldgrass: { layer: 'small', variants: 3, soft: true,
             make: (i, d) => fine(kit.feathergrass({ height: .9 + .12 * i, stalks: 9 }), .7 * d) },
```

**Check.** Look at the plant from 2 metres and from 20 metres. Is it still the same colour?

#### Rule 16. You write the rules, chance makes suggestions, and you choose

![Four throws of the palms](pictures/guidebook/dice.jpg)

*Each row is another throw of the palms, and everything else is the same. We kept the first one, for the palm in the second picture. The sun shines through its lower leaves.*

**Why.** Placing each plant by hand takes days and looks placed. Pure chance looks like chance. The best places come from rules that leave some room.

**How.** Every row in `planting.js` has a number called `dice`. Another number throws this kind again and leaves all others where they are. Try some with `--try`:

```sh
node studio/look.mjs /tmp/d21 --try luma/planting.js "['fernpalm', 26, { dice: 7," "['fernpalm', 26, { dice: 21," 130 144
```

Give each new row a number that no other row of the same chapter has.

#### Rule 17. Where two things touch, something has to happen

![Water, stones, ferns and foam](pictures/guidebook/shade.jpg)

**Why.** Our fallen tree goes six metres deep into the rock. From a distance it still looked as if it was floating, because nothing marked the place where wood and rock meet. We calculated it before we believed it.

**How.** Put something over the joint: ivy, moss, stones, a fern, foam or a shadow. At the waterfall, two stones hide where the water begins, and foam hides where it ends.

**Check.** Follow the outline of each large thing with your eyes. Wherever it meets the ground or the rock, there should be something small.

### Craft

#### Rule 18. If you change a colour and nothing changes, it is not about the colour

![Six colours for the crown, from two places](pictures/guidebook/crowns.jpg)

*Straw, mint, foam, haze, moss and lawn. It is nearly the same dark tree six times.*

**Why.** This happened to us twice. The crown was dark because we saw it from its shaded side. The meadow was brown because of its ink. In both cases we had first tried other colours.

**How.** Change the value to something absurd. Paint it bright red. If the picture hardly changes, look for the real reason: is it in the shade, is it covered by an outline, is it hidden by something, is it a simpler form for far away?

#### Rule 19. Do not repair what you cannot explain

![126 metres, with a wedge of rock and without it](pictures/guidebook/net-126.jpg)

*Upper left: a sharp wedge of rock beside the trail. Upper right: it is gone, and a bank of ferns has appeared that had always been there.*

**Why.** We had seen pale triangles at the foot of a wall, and we had found a number that made them disappear. We stopped looking. Later a wedge of rock stood beside the trail, at a place where the ground is flat. Both were the same fault: a second, coarse ground was hidden below the fine one and stuck out of it. Our repair had only painted it in the colour of stone.

**How.** Before you hide something, say in one sentence why it is there. If you cannot, ask a programmer. When the real reason is found, take the old repair out again.

#### Rule 20. First make it look good, then make it fast

**Why.** Speed can be repaired later, and a boring place cannot. If you think about the graphics chip with every plant that you set, you will build small and careful places. Nearly everything that was slow in First Light became fast later without anyone seeing a difference.

**How.** While you compose, do not measure, and do not give up an idea because it might be expensive. If something seems slow to you, write one line about it in your log and go on. When the place looks as it should, a programmer goes through all of these lines at once ([part 6](#when-it-looks-good-making-it-fast)).

**The exception.** If a view stutters while you walk, or a picture suddenly takes several times as long as before, say so right away.


---

## 3. Recipes

Copy a recipe, change its numbers, and take a picture.

### Recipe 1. Turn a piece of the way into a composed one

![Four lines of numbers turned the open pasture into a gorge](pictures/guidebook/four-lines.jpg)

*The Open Pasture, between 440 and 560 metres, with nothing but the lines below.*

Add an entry to `COMPOSED` in `compose.js`. Its name is the name of the chapter in `CHAPTERS` (`valley.js`). Only the first five words are needed:

```js
pasture: {
  from: 440, to: 560, fade: 25,        // at both ends the old land goes over into the new one within 25 metres
  ledges: 2,
  //        m   left right rise wall  low rough
  floor: [[ 440, 60,  60,  25,  10,  2,   1.5],
          [ 480,  6,   6,   8,  14,  1.2, .4],
          [ 520,  6,   6,   8,  14,  1.2, .4],
          [ 560, 60,  60,  25,  10,  2,   1.5]],
},
```

The plants and the light stay as they were, until you say something about them.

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

A room should overlap the floor, or nobody gets in. Here the middle of the round room is 16 metres from the way, and it reaches 23 metres far. People can walk wherever the floor is. Check with `node studio/stroll.mjs`, and add your own walk to the list in that file.

### Recipe 3. Water

```js
pools: [{ at: [[189, 12], [203, 15]], r: 7.5, deep: 1.3, bank: 4 }],
```

The pool lies along a line between two places. `r` is how far it reaches on each side of this line. Keep 1.5 metres between the water and the trail. If the water should reflect, add `mirror` ([rule 12](#rule-12-still-water-shows-everything-twice)).

### Recipe 4. The course of the sun

1. Decide where the visitor should look into the sun, for example through a gate at 164 metres from the bend at 130.
2. Find that direction in degrees on the map. The command `node studio/plan.mjs /tmp/p.svg 90 280 11` draws a line in the direction 11 through 164 metres, so you can try a number and look.
3. Write a line into `sky` for this place, and one before it and one after it.
4. Run `pnpm test`. It fails if the sun turns by more than 2.2 degrees for a metre.

The list has to begin and end with values that fit the chapters around it. Take them from their lines in `CHAPTERS`.

### Recipe 5. A mood

Copy the mood `basin` in `MOODS`, give it a name, and change one line at a time. This order works best:

1. `colors.haze` and `colors.sky`. They decide the time of day.
2. `sunlight`, and then `shade` as its opposite. If the sunlight has little blue, the shade gets a little more of it.
3. `dusk`, the colour of the horizon on the side away from the sun.
4. `halo`, last of all, if the sun is too large or too small.

Then add the mood to the list `moods` with the metres where it begins and where it ends.

### Recipe 6. A kind of plant, and its place

First the model, in `KINDS` in `cast.js`:

```js
fernlet: { layer: 'small', variants: 3, make: (i, d) => fine(kit.fernlet({ height: .6 + .15 * i }), .8 * d) },
```

- `layer` says from how far away it is seen: `small` 44 metres, `middle` 95, `large` 190.
- `variants: 3` makes three different ones. `i` is 0, 1 or 2, so each can have another height.
- `d` is how many details it has. It is 1 close by and less for the simple forms that are used far away. Pass it on with `fine(model, .8 * d)`.
- `kit.…` are the models of the library. `node studio/catalogue.mjs --names fern` lists all that have "fern" in their name.

Then its place, in `PLANTINGS` in `planting.js`:

```js
['fernlet', 300, { dice: 1, off: 2, size: [.8, 1.4], where: place(.7, g => foot(g) > .4 ? 1 : 0) }],
```

The first number of `place` is how tall the kind is in metres, so that it can keep out of the lines of sight. These are the questions that a rule can ask:

| Question | Answer |
| --- | --- |
| `g.group` | 0 in the open, 1 in the middle of a group |
| `g.meters`, `g.off` | where it is: along the way, and to the right of it (left is below 0) |
| `g.shore` | how far the nearest water is, in metres. Below 0 it is in the water. |
| `g.steep` | 0 on flat ground, nearly 1 at a wall |
| `floor(g)` | is it on the open floor? |
| `foot(g)` | 1 right at the foot of the rock, 0 on the open floor |
| `ledge(g)` | is it on a ledge, or at the upper edge of the rock? |

`place` and these questions only work where the land is composed.

### Recipe 7. A group that has to be there

```js
groves: [{ at: [190.5, -13], r: 5.5, deep: 1 }],
```

Chance decides where most groups are. Here there *has* to be one, 5.5 metres to each side. With `deep: 1` the tall kinds may stand in its middle. With `deep: .5` only ferns and grass come.

### Recipe 8. A single thing

Add a line to `FIXED` in `cast.js`: the kind, its metres, its place, and some options.

```js
['greattree', 214, beside(214, 15),  { seen: 230, room: 4 }],
['bench',     187, facing(187, -6.4), { size: 1.15, seen: 80, room: .9 }],
```

- `beside(metres, aside, turn)` puts it there. `facing(metres, aside)` also turns it towards the way.
- `seen` is the distance from which it is drawn, in metres.
- `room` keeps plants away, in metres around it.
- `up` lifts it into the air, and `lean` tilts it, in degrees.

The kind must exist in `KINDS`. Set `walls: true` there if people should not walk through it.

### Recipe 9. A thing made of several models

```js
crossing: { layer: 'fixed', variants: 1, swap: OLDWOOD, make: (i, d) => part('crossing')
  .emit(fine(cablelog({ long: 26, thick: 1.15 }), Math.max(.5, d)))
  .emit(fine(kit.hangroot({ long: 3.4, strands: 7 }), d).lift(.5), points([[-5.2, .3, 20], [-1.1, -.3, 100], [1.9, .3, 250]]))
  .emit(fine(kit.climber({ wide: 3.2, long: 3.4 }), Math.max(LEAFY, .7 * d)).lift(1.3), points([[-3.2, 1, 0], [3.4, -1, 180]])) },
```

`part(name)` is an empty thing, and each `emit` adds a model to it. The second argument says where, as a list of `[x, z, turn]` in metres. `lift` raises it.

### Recipe 10. Somebody who lives there

What moves is not in `FIXED`. It gets a place of its own, further down in `cast.js`:

```js
{ const bank = beside(195, 23), c = beside(195, 19.6), high = planned(...bank) + .44 - planned(...c)
  live_('early one', 195, c, 3,
    () => part('early one place').emit(kit.neighbor({ tint: 'flower' }).as('early one').size(1.35).lift(high), points([[c[0], c[1], 198]])),
    { see: 140, tells: { 'early one': { title: 'The early one', group: 'Neighbours', lives: 'In the house on stilts.', text: 'They are up before everybody else …' } } }) }
```

The four values after `live_` are its name, its metres, its place, and how far it reaches. `tells` is what the journal says when somebody looks at it for a while.

### Recipe 11. Falling water

```js
{ const c = beside(183.5, -13), zero = planned(0, 0)
  const on = (off, m, high) => { const [x, z] = spotOf(m, off); return [x, (high ?? planned(x, z) - .06) - zero, z] }
  live_('two falls', 183.5, c, 8, () => part('two falls place')
    .emit(kit.fall(on(-14.8, 183.6), on(-12.2, 183.8, .02), { wide: 1.6, strokes: 20 }), points([[0, 0]])), { see: 150 }) }
```

`kit.fall` takes two points, from where and to where, each with its height. Look for a ledge first. The upper point lies on its edge, and the lower one in a pool. Subtract `zero`, because the whole thing stands on the ground of the point 0, 0, which is not at height 0.

---

## 4. When something looks wrong

![Six typical faults](pictures/guidebook/faults.jpg)

| What you see | Why | What to do |
| --- | --- | --- |
| **1.** A wedge or a triangle of rock where the ground should be flat | The coarse ground for far away sticks out of the fine one | This is repaired. If you see it again, tell a programmer the pose. |
| **2.** Grass or reeds look burnt from a distance | Their outlines cover them | `soft: true` ([rule 15](#rule-15-decide-what-is-drawn-and-what-is-painted)) |
| **3.** Leaves turn into flat strips from a distance | The simple form has lost its leaves | Give it more details: `Math.max(LEAFY, .7 * d)` |
| **4.** A crown or a bush is nearly black from below | The model comes from a dark place and paints its lower sides `deep` | `swap: { deep: 'flower' }`, and `leafy: 1` in the mood |
| **5.** Something ends in the air above the water | Its height was counted from another ground | Compare it with its reflection, and see [recipe 11](#recipe-11-falling-water) |
| **6.** The reflection is torn | The waves of an open bay | Water in a composed chapter is still. If it is not, `mirror` is 0 there. |
| Something seems to float, but the numbers are right | Nothing marks the place where it touches | [Rule 17](#rule-17-where-two-things-touch-something-has-to-happen) |
| A plant that you want does not appear at all | A rule forbids it. Often it is taller than a line of sight allows. | Give `place` a third number. With `.4` it may shrink to two fifths of its size. |
| After a small change, plants have moved somewhere else | A row has no `dice`, so it depends on the rows above it | Give each row its own number |
| Everything is equally bright | There is no dark thing | [Rule 10](#rule-10-a-dark-frame-makes-a-bright-picture) |
| `--try` says "not exactly once" | The old text occurs twice, or not at all | Take a longer piece of the line |

---

## 5. All words and their numbers

### `compose.js`: the land

| Word | What it means | Values that work | If it is too large |
| --- | --- | --- | --- |
| `from`, `to`, `fade` | Where the composed land begins and ends, and how fast it takes over | `fade` 15 to 30 | The new land never fully arrives |
| `left`, `right` | How far the floor reaches | narrow 3 to 5, wide 12 to 20 | It feels empty |
| `rise` | Within how many metres the side goes up | wall 8, slope 20 | It is no longer a wall |
| `wall` | How high the side goes | 13 to 25 | Nothing of the sky is left |
| `low` | How high the floor lies above the water | .6 to 1.5 | Pools become deep holes |
| `rough` | How high its bumps are | .3 to .7 | The horizon jumps while one walks |
| `ledges` | Steps in the rock | 2 or 3 | It looks like stairs |
| `rooms` | `at`, `r`, and with `turn` and `long` a side gorge | `r` 6 to 23 | The walls no longer hold the place |
| `pools` | `at` two places, `r`, `deep`, `bank` | `bank` 1.5 to 4 | There is more shore than water |
| `groves` | `at`, `r`, `deep` | `r` 3 to 6 | It becomes a wall of plants |
| `views` | `from`, then `to` or `turn` and `long`, then `wide` and `high` | `wide` 2 to 9 | The place becomes bare |

### `compose.js`: the light

| Word | What it means | Values that work |
| --- | --- | --- |
| `turn` | From where the sun shines, in degrees on the map | at most 2.2 degrees for each metre |
| `high` | How high it stands, in degrees | sunrise 5, morning 15, noon 40 |
| `power` | How strong it is | night .1 to .3, day 1 |
| `mist` | How thick the air is | clear .5, morning .9, thick 1.5 |
| `mirror` | How much still water reflects | 0 or 1, with 10 metres between |
| `sunlight`, `shade` | `[red, green, blue]`, multiplied with every colour | .5 to 1.15 |
| `dusk` | The horizon away from the sun, and how much of it there is | .7 to .9 |
| `halo` | More or less light around the sun: far from it, close to it | -.2 to 0 |
| `leafy` | How much sun shines through crowns | 0 or 1 |
| `hills` | 1 if far hills throw shade | 1 for a low sun |

### `cast.js`: a kind

| Word | What it means |
| --- | --- |
| `layer` | `small`, `middle`, `large`, or `fixed` for single things |
| `variants` | How many different ones there are |
| `solid` | The radius that nobody can walk through, in metres |
| `walls: true` | For single things: people walk around them, and into them if they have a door |
| `seed` | Another number grows another shape of the same model |
| `swap` | Other colours, such as `{ deep: 'stain' }` |
| `soft: true` | The ink fades from three to ten metres |

### `planting.js`: a row

| Word | What it means |
| --- | --- |
| the first number | How many are *tried* on 1000 square metres. Most tries fail, because the places are few. |
| `dice` | The number of this throw |
| `off` | How far it stays away from the middle of the trail. Take 1.2 metres or more. Things closer to the eyes are unpleasant in glasses. |
| `size` | From the smallest to the largest |
| `where` | The rule |
| `wet` | For plants in water: from which height to which, such as `[-.7, 2]` |

---

## 6. For programmers

### How a list becomes a picture

```mermaid
flowchart LR
  compose["<b>compose.js</b><br>land, light, lines of sight"] --> valley["<b>valley.js</b><br>height and sky<br>for every place"]
  compose --> planting["<b>planting.js</b><br>what may grow where"]
  valley --> planting --> cast["<b>cast.js</b><br>models, single things,<br>who lives there"]
  cast --> vast["<b>vast.js</b><br>places them, makes simple<br>forms, sorts them"]
  valley --> vast
  ridge["<b>ridge.js</b><br>shade of far hills"] --> vast
  vast --> stage["<b>../lib/stage.js</b><br>programs of the<br>graphics chip"]
```

| Function in `valley.js` | What it answers |
| --- | --- |
| `spotOf(metres, aside)` | the point `[x, z]` on the map |
| `toWay(x, z)` | the way back: `{ meters, far, side, part }`. **Here `side` is +1 on the left.** |
| `planned(x, z)` | the height of the land |
| `groundAt(x, z)` | everything that a rule of planting can ask, or `null` where nothing is composed |
| `beyond(x, z, sides)` | how far outside of the walkable floor a point is |
| `skyAt(part)` | sun, mist, colours, and `air`, the numbers of the mood |

The height of the land is a plain function. The ground is built from it in squares of 32 metres while somebody walks, with a point for each metre close by and one for each four metres far away.

### How to add a new word for artists

Artists asked for grass that does not look burnt. This is all that `soft` needed:

1. **Say what it does,** in the comment above the list where it can be used (`Scenery` in `vast.js`).
2. **Carry it to the graphics chip.** Every corner of a thing already has a number that tells things apart. A soft one gets a special number:
   ```js
   out.iData.set([soft ? SOFT : d.id, …])          // SOFT = .033, in weld() of vast.js
   ```
3. **Use it there.** This is the step of `INK` in `stage.js` that draws the outlines. `z` is the distance in metres, and `w` is how strong the line is:
   ```glsl
   if (abs(s.z - .033) < .004) w *= 1. - .9 * smoothstep(3., 10., z);
   ```
4. **Try it in one place,** and compare it with the old picture.
5. **Write it into this book:** a rule or a recipe, and a line in part 5.

A number that belongs to a *mood*, such as `leafy`, takes a different path: `MOODS` in `compose.js`, then `PLAIN` and `AIRS` in `valley.js`, then `weather()` in `vast.js`, and then a uniform in `stage.js`.

### What must stay true

- **A new word is neutral if nobody uses it.** All other chapters must look exactly as before. That is why each of these numbers is 0 by default.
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
| Water that mirrors draws the whole world a second time. A pond that was hardly visible once took 40 ms. | From 20 to 30 metres away the reflection fades out. Small plants are left out of it, and the others take a simpler form. |
| 1,663 plants stood on top of the rock, where nobody sees them. | Plants up there end 14 metres behind the edge. |
| The coarse ground for far away was also drawn below the fine one. | It is cut away there. |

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
- [ ] There is something near, something in the middle and something far away.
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

This is the first version, from 28 December 2026. It grows with the work. Each rule in it was paid for with at least one mistake, and the long story of all of them is told in the workshop journal of First Light.

From time to time, people who have never seen this project get this book and a task, and nothing else. We watch where they get stuck, and then we repair the book.

If a rule turns out to be wrong, change it here, and add a picture that shows why.
