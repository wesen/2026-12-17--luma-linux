# Small places, hidden places, gifts

E, 25 December, 14:55. For A (names and words), D (journal, hints), G (behavior), I (where they stand). Every small place is **one thing and one wrong detail**, with nothing around it for ten meters. The key is what the code calls it. *By lamp* is what the lantern shows, *dark* what it is without a light. E: what the key E does. No other color than the one that is named.

**A rule for all of them:** in every row in the valley one is not like the others, and **the odd one looks towards the next hidden place**. Nobody says so. Whoever has understood it has a signpost everywhere (rows.js).

## Fifteen small places

| key | one thing | by lamp: the wrong detail | dark | E | where |
| --- | --- | --- | --- | --- | --- |
| `umbrella` | an open umbrella on the way | beside it stand two clogs, dry | it is held, at the height of a hand, by nobody. It moves only while nobody looks, always a little nearer. Whoever stands still without a light has it above him, and the rain stops | – | Last Stop |
| `case` | a suitcase | a sleeve is caught in the lid | the lid is up by a hand, and somebody looks out | Open: somebody lies in it, folded, eyes open. Close: thank you | Last Stop |
| `desk` | a school desk in a flooded field | it is dry in the rain, and the last line in the book says what one is doing just now | a hand, and nothing behind the hand, writes on | Read | Black Fields |
| `post` | a pillar box, red | its slot is wet | the slot has teeth | Post something. A letter comes out, for tomorrow | Black Fields (the only red there) |
| `string` | a stone with a string around it | the string goes up into the fog, tight | its other end is at the moon | Pull: the moon comes down by the width of a hand. Let go | open land |
| `ladder` | a ladder that leans against nothing | the rungs are wet, all of them | somebody in a coat sits on top and looks over the land. When one looks again, he looks down | – | Dry River |
| `well` | a well with a lid | the lid is tied down from inside | the lid is up. The water is right below the rim, and it is an eye. The rain makes it blink | Untie | Village |
| `shoes` | nine pairs of shoes in front of a wall, toes to the wall | there is no door | nine shadows stand on the wall, and nobody in front of it. One of them turns its head | Stand in line: there are ten | Village |
| `pillow` | a bed on the ground of the wood, made, dry | there is a second pillow, six meters away | somebody sleeps in the bed. The head lies on the other pillow | – | Combed Wood |
| `seesaw` | a seesaw | the end on which nobody sits is down | it breathes | Sit down: one goes up, slowly, and stays there | School |
| `camera` | a camera on three legs, under a black cloth | under the cloth are two shoes | somebody bends over it | Stand still: one flash, and in the flash all of them stand around one. A picture lies at one's feet: one from behind | School |
| `arms` | a signpost with four boards | the boards end in hands | four arms in black sleeves point. One of them points the wrong way, and that is the right one | – | where ways cross |
| `wardrobe` | a wardrobe in the grass | its door is closed from outside, by a hand as flat as paper | somebody flat as paper leans behind it, with one arm around the corner | Open: it is empty, and deeper than it is | Heap |
| `sewing` | a sewing machine | it has no cloth, and it sews | red stitches follow one, step by step, for the last sixty meters. So one finds back | Cut the thread | The Thousand (red) |
| `queue` | five posts in a row, each a hand higher than the one before | the last one is warm | five people with umbrellas wait, each longer than the one in front. There is nothing to wait for | Stand behind them: they take one step | Gates |

In reserve: `puddle` (one looks into it, and somebody very large bends over one; above there is nobody), `fish` (red fish in a tub, together they are one eye), `shell` (the empty shell of a cicada on a post, as large as a man, split along the back).

## Nine hidden places, one in each district but the Thousand

- `lost` (Last Stop, behind the waiting room): lost property. Shelves with a tag on everything, date and place. One shelf is empty, and its tag has the number of this night.
- `below` (Black Fields): a low door in an earth wall. One stands under the field: the ceiling is water, and it rains on it from above. Roots hang down, combed.
- `net` (Combed Wood): a mosquito net between four trees, large as a room. In it a summer night: stars, frogs, warm. Whoever is inside sees shadows walk around it, and hands that are laid on the net. They do not come in.
- `quilt` (Village, yellow): a hut with a low table under a quilt, and light under the quilt. One lifts it: below is a small hut with a low table, and somebody who lifts a quilt. In the same moment the roof above one goes up by a hand, and light falls in.
- `hers` (Throat, behind the fall; needs the comb): the one to whom all the hair of the valley belongs. She sits with her back to one, as large as a house, and never turns. Whoever combs her hears her hum, and for a minute everything in the valley sleeps.
- `least` (Gates, red): between the ninety-ninth gate and the hundredth there is a gap. Behind it the gates go on, each smaller than the last, down to the size of a fingernail. At the end of them somebody looks back.
- `lesson` (School): a class room in which things sit at the desks, a kettle, a broom, a clock. On the board: how one walks, how one blinks, how many of everything a face has. "Do not move when somebody looks."
- `drawers` (Heap): a chest with ninety-nine drawers, each with a label. Rain in one, a moth in another, a tooth, a small light, a voice. The last one is as long as the hill is deep.
- `cards` (Dry River): a bicycle with a small theater of paper cards. Each card is a place where one has been tonight. The last one shows one from behind, right here. The next one, too, from nearer.

The Thousand has no hidden place. One place in its rows is empty, and beside it stands the one who looks elsewhere.

## Four gifts, each for a small deed

| key | what | how one gets it | what it does, for everybody |
| --- | --- | --- | --- |
| `bell` | a small bell on a cord | from the thousand: put the cap that lies on the ground back on the head it belongs to, look away, look again | everybody stands still and listens for eight seconds. Whatever is hidden near by rings back |
| `mirror` | a hand mirror | in `lost`: say that it is yours | shows what is behind one. They do not know that one can see them in it, so there one sees them move |
| `comb` | a wooden comb | under the oldest tree. It lies on the ground: step on it first, then pick it up | hair lies down and lets one through, everywhere. Whoever has long hair sits down |
| `slips` | strips of paper | from the hall behind the gates, nine of them | whatever has one on it is a thing, also in the dark, also in the red hour |

Shared state for them (`world.now.dark`): `rung: { at, t }`, `behind: true`, `combed: { at, t }`, `bound: [[x, y, z, r], …]`. For G, F, H, B: `bound` and `rung` belong into `awake()`, so that nobody has to ask for them.
