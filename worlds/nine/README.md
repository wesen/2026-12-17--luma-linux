# Ninety-Nine: how to draw here

This page is for everybody who draws in the horror world. The first part says what a drawing has to look like. The second part lists the words that you can write. All examples have been tried out, so you can copy them.

Why a drawing has to look like that, with a picture for every rule, is in [the art guidebook](../../docs/ninety-nine-guidebook.md). If you want to change something in the finished valley, read [`VALLEY.md`](VALLEY.md).

![Eight drawings: somebody in a coat, somebody under an umbrella, somebody in a kimono on a bench, two who fish with legs and arms as high as a house, one who looks into an upper window from the street, an arm with six elbows, somebody in a suitcase, and somebody flat around the corner of a wardrobe](pictures/favourites.jpg)

*These eight are the measure for everything. The code is in `scenes/favourites.js`. Look at them for a minute before you read on.*

## What a drawing has to look like

1. **Empty first.** At least half of the picture is blank paper. One thing is near, one thing is far away, and one of them is somebody. If a drawing does not work, take something out before you put something in.
2. **Black first.** A figure is one solid black shape. One recognises it by its outline alone. Fine lines lie on hands and faces, and a few white ones in the black.
3. **The paper is white.** It is pure white, #ffffff. It is never cream, and it never looks old.
4. **One measure is wrong, and it is very wrong.** An arm that is a little too long looks like a mistake. An arm that comes around the corner is somebody. Everything else about this person stays as it should be: the coat is buttoned, the shoes stand side by side, and the face is calm.
5. **They are ordinary people.** They wait, they sit, they fish, they look for something. Nobody attacks, nobody screams, and nobody bleeds. It is worse when they are polite.
6. **No colour.** If a drawing really needs one, it is one flat red or one flat yellow, in one place, and never both.
7. **A room is two or three lines.** A wall is blank paper with a thin edge. Do not furnish it.
8. **Nothing is explained.** Nothing points at it. Somebody who walks past too fast misses it, and that is fine.
9. **By light it is a thing. In the dark it is somebody.** The same chest stands there both times. Think of both.
10. **One will walk through it.** Later, people stand in your drawing with glasses on, as large as they are. So everything stands somewhere on the ground, or hangs on something. No frames, no speed lines, no letters across the picture.

## A scene

Write your scenes into one file. `node studio/ink.mjs <folder> <file>` draws all of them.

```js
export const scenes = [
  { name: 'desk', says: 'A school desk stands alone, and its lid is open a little. Somebody stands behind it.',
    from: [1.8, 1.5, 4.2], look: [0, .5, 0], lens: 30,
    make: ({ floor, put, desk, someone }) => [
      floor(),
      put(desk({ open: 25 }), [0, 0, 0], 200),
      put(someone({ wear: 'uniform', arms: 3 }), [-1.6, 0, -3], 20),
    ] },
]
```

- **`[x, y, z]`** is a place in metres. x goes to the right, y goes up, and z comes towards you. The ground is at y = 0.
- **`from`** is where your eye is. Grown-ups see from 1.5 metres. **`look`** is the point in the middle of the picture. **`lens`** says how many degrees of height one sees: 18 to 25 for one figure, 30 to 50 for a room.
- **`make`** gets all words, and gives back a list of things. Name the words that you need between the curly brackets.
- **`dark`** is 1 if you say nothing. With `dark: 0`, every operation sleeps, and only the ordinary things are left. Draw the same place twice, once with 0 and once with 1.
- **`sky: 'ink'`** makes the sky black and leaves the ground white. **`sky: 'red'`** is for the one hour of the night in which everything is red.

One comes to a place from far away. So draw it several times: from twenty metres, from eight, and from two. Write the place once, and give it to several scenes:

```js
const corridor = ({ floor, box, put, someone }) => [
  floor(20), box('wall', [-1.6, -1.4], [0, 2.7], [-14, 5]), box('wall', [1.4, 1.6], [0, 2.7], [-14, 5]), box('wall', [-1.6, 1.6], [2.7, 2.8], [-14, 5]),
  put(someone({ wear: 'uniform', high: 2.6 }), [0, 0, -11], 180),
]
export const scenes = [
  { name: 'far', says: 'At the end of the corridor somebody stands with their back to us.', from: [.3, 1.5, 4.5], look: [0, 1.4, -8], lens: 40, make: corridor },
  { name: 'near', says: 'From close by, one sees that the head touches the ceiling.', from: [.3, 1.5, -7], look: [0, 1.6, -11], lens: 45, make: corridor },
]
```

## Places, walls and lines

| Write | and you get |
| --- | --- |
| `put(thing, [x, y, z], turn, size)` | A thing at a place. Turn is in degrees: with 0 it looks at you, with 90 to the right, and with 180 it turns its back on you. Size is a factor. Instead of one thing you can give a list, which stays together. |
| `floor()`, `floor(30)` | Blank ground with a horizon. The number is how far away it is. |
| `box('wall', [x0, x1], [y0, y1], [z0, z1])` | A wall, a step, a table top. `'wall'` is blank with a thin line around it, and `'black'` is solid. There are also `'red'` and `'yellow'`. |
| `rod('black', [[x, y, z], [x, y, z], …], .02)` | A pole, a rope, a rail, a wire, a ring on the water. The number is half as thick as the rod. A thin one on the ground that runs through somebody's feet, `rod('black', [[-9, 0, 9], [9, 0, -9]], .005)`, gives them a place to stand. |
| `pen(p => { p.box(…); p.rod(…); p.disc('black', [x, y, z], .2); p.turned('black', [x, y, z], [[.2, 0], [.3, .1], [0, .3]]) })` | Things that nobody has made yet. `turned` is a body around an upright axis: pairs of a radius and a height. All strokes are in `game/site/lib/inked.js`. |

## Somebody

`figure({ how somebody is built }, { what somebody does })`. Whatever you do not mention is ordinary.

![24 bodies and faces, and below each one the words that make it](pictures/measures.jpg)

*Below each drawing is the code. The whole file is `scenes/measures.js`.*

**How somebody is built,** in metres. An ordinary person is 1.7 high.

| Word | Ordinary | What it is |
| --- | --- | --- |
| `wear` | `'coat'` | also `'uniform'`, `'kimono'`, `'work'` (a short jacket, for fields and water), `'apron'`, `'straw'` (a coat of straw) |
| `hat` | none | `'cap'` or `'straw'` |
| `arm`, `leg`, `neck`, `trunk` | .54, .82, .12, .56 | the long measures |
| `elbows`, `knees`, `necks` | 1, 1, 1 | how many joints there are. `bends: { arm: ({ i }) => i % 2 ? 1 : -1 }` lets them bend to both sides in turn |
| `head`, `shoulders`, `high` | .24, .35, 1.7 | with `high`, everything grows |
| `fingers`, `wide`, `flat` | 1, 1, 1 | factors: how long the fingers are, how thick somebody is, and how deep |
| `arms` | 2 | how many. `head: null` is nobody |
| `face` | calm | `{ open: 0 }` closes the eyes. `gape`, `eyes`, `blank`, `melt`, `nest` and `double` go from 0 upwards |
| `seed` | 1 | another number is another person |

If you want one arm longer than the other, write `arm: ({ side, usual }) => side > 0 ? 3 : usual`. `side` is 1 for the left arm and -1 for the right one.

**What somebody does.** All places are measured from the ground between the feet, and somebody looks towards you. The left hand is on the right side of your picture, where x is positive.

| Word | What it does |
| --- | --- |
| `hands: [left, right]` | Where the hands are: `[x, y, z]`, or `{ at: [x, y, z], points: [0, 0, 1], back: [0, 1, 0], curl: .2 }`. `points` is where the fingers go, `back` is where the back of the hand looks, and `curl: 1` is a fist. `null` lets the arm hang. |
| `hips: [x, y, z]` | For whoever sits: `[0, .56, -.14]` on a bench of .43 metres. |
| `feet: [left, right]` | `[x, y, z, turn]`. |
| `lean: [forwards, sideways]`, `stoop` | in degrees. |
| `look: [left, down, tilted]` | where the head turns to, in degrees. `{ at: [x, y, z] }` looks at a point. |
| `weight` | From 0 to 1: on which foot somebody stands. `.8` looks more alive than `.5`. |

This is somebody who sits on a bench, with the hands on the knees:

```js
make: ({ floor, box, figure }) => [floor(), box('wall', [-.6, .6], [0, .43], [-.5, -.02]),
  figure({ wear: 'coat' }, { hips: [0, .56, -.14], feet: [[.1, 0, .36, 6], [-.1, 0, .34, -6]], hands: [[.14, .66, .2], [-.14, .66, .2]] })]
```

`someone({ wear: 'coat', arms: 3, legs: 1, neck: 1, high: 1.7 })` is the quick way. There, arms, legs and neck are factors. `limb([[x, y, z], …], { wear: 'uniform', hand: { points: [1, 0, 0] } })` is an arm that belongs to nobody one can see. The first point is where it begins, the last one is the wrist, and those between are elbows. `head({ open: .8, gape: 0 })` is a head alone.

## The storeroom

![79 things and houses with their names](pictures/things.jpg)

`node studio/ink.mjs --list` prints all of them with the numbers that you can turn, and `--list hair` only those in which this word occurs. You write the name with brackets behind it: `chest()`, `lantern({ lit: 1 })`, `tallhouse({ floors: 4 })`. Letters on paper, on signs and on stones cannot be seen in these drawings yet. In the game they are there.

## The nine operations

A horror is an ordinary thing and one operation.

![Nine operations, each on a chest and on another thing](pictures/operations.jpg)

You put them around a thing: `haired(chest())`. In most cases `many` says how often it happens. `node studio/ink.mjs --list operations` shows all numbers. Two operations on one thing are usually one too many.

## Look at it

```sh
node studio/ink.mjs ../tmp/try nine/scenes/mine.js              # all scenes in the file, as ../tmp/try/<name>.jpg
node studio/ink.mjs ../tmp/try nine/scenes/mine.js far near     # only these two
node studio/ink.mjs ../tmp/try --thing "eyed(lantern())"        # one thing on blank paper
node studio/ink.mjs ../tmp/try --place pillow                   # one of the 35 small places that are in the game already
```

A drawing takes less than a second, so draw often. The tool says how much of the picture is quiet, how much is black, and how much is red or yellow.

## When something is odd

- **There is nothing in the picture.** Your eye is inside a wall or behind it, or `look` points to the wrong side.
- **A hand lies alone on the ground.** The arm is too short to reach it. Make the arm longer, or bring the hand closer.
- **Somebody sinks into the ground.** Hands and feet are measured from the ground between the feet, not from the shoulders.
- **An arm goes through the coat.** Give the hand a place farther to the side: x at least .3.
- **There is a grey wall of lines.** Too many small things overlap. Take most of them away.
- **A door in a wall is a strip of noise.** Two walls that nearly touch cannot be drawn. A door, a window or a picture on a wall is a line around it: `rod('black', [[-1.29, 0, -3], [-1.29, 2, -3], [-1.29, 2, -4], [-1.29, 0, -4]], .012)`, one centimetre in front of the wall.
- **Somebody stands in water.** Put them lower, `{ at: [0, -.3, 0] }`, and the blank floor hides their feet. A ring around the legs says that it is water. `scenes/field.js` does it.
