# The clearing in the Moss Cathedral

## 1. What I made

**The sentence:** *The forest closes in, then it opens for a moment, and in the middle of the clearing lies something that somebody has left behind.*

**What it is:** a sun hat. Somebody sat down in the sun in the middle of the clearing and went on without it. The clearing is a wide, bright opening in the Moss Cathedral between 832 and 868 metres, entered through a dark, mossy corridor (about 11 metres wide) between 796 and 828 metres, where the trunks of large elders stand on the rock ledges and arch over the way. The light is low enough in the corridor (sun height 30°) that the high banks throw the floor into shadow, and high enough in the clearing (40°) that the whole opening is in warm sun. The hat is at 847 metres, 2.3 metres right of the trail, in its own pool of sunlight, with room kept around it (1.6 m), and is seen from the entrance at 832 as a bright small shape in the middle of the green.

**Plants given a place of their own (at least two):**
- `fernlet` and `mossrock` at the foot of the rock in the corridor (`foot(g) > .3`), never in the open clearing;
- `broadleaf` only in the shaded narrow part (`g.meters < 834 && g.group > .32`);
- `parasol` and `blooms` only at the sunny rim of the clearing (`832 < g.meters < 866`, edge of a group);
- `elder`, `treefern` and `fernpalm` only in the corridor, on the ledges and at the wall foot (`ledge(g)`, `foot(g)`), and `elder` also rings the clearing at the outer edge of the floor (`g.group > .3`);
- `tussock`, `toadstool`, `fungus`, `curl`, `pebble` low and inside groups.

**One line of sight kept free:** the trail and the reveal from the corridor into the clearing (views from 788→826 wide 1.5, 812→852 wide 3, 846→890 wide 1.5, plus 90° left and right from 847 wide 5), so nothing taller than 0.8 m grows in the middle of the clearing.

**Single thing from the library:** `kit.hat` (size 1.25, ribbon `flower`), placed at 847, aside 2.3, scaled 1.4, `room: 1.6`. I also dressed the corridor walls with `kit.climber` as the `ivy` kind at the rim of the banks.

**Files and lines changed** (all in `worlds/luma/`):
- `compose.js`
  - **lines 15–46**: new `COMPOSED.cathedral` entry (floor, ledges, groves, views, sky, moods). No `rooms`, no `pools`, no `mirror`.
  - **line 110**: new `COLORS['Moss Cathedral']` (a full 29-colour copy of the chapter palette with `stone` and `slate` moved to mossier greens; `stone: '9dbb88'`, `slate: '6e8c64'`).
  - **line 122**: new mood `moss` in `MOODS` (`of: 'Moss Cathedral'`, warm sun, dark cool shade `[.42, .55, .6]`, `leafy: 1`, `hills: 1`).
- `planting.js`
  - **lines 60–79**: new `PLANTINGS.cathedral` rows (14 kinds, each with its own `dice` 0–13).
- `cast.js`
  - **line 74**: new kind `hat` in `KINDS` (`layer: 'fixed'`, `kit.hat({ size: 1.25, ribbon: 'flower' })`).
  - **line 168**: the hat in `FIXED`.
  - **line 169**: eight `ivy` entries in `FIXED`, placed with the existing `rim()` helper on the corridor banks (801–823 and 872–891).

Nothing was committed or pushed. `pnpm test` passes (43 tests, 0 failures); `stroll.mjs` walks the whole clearing (largest step 10 cm, steepest 12%).

## 2. My three best pictures, and what is still weak in each

1. **`final-832.jpg`** — from the corridor mouth looking into the clearing: foreground ferns and a curl, the trail, the hat in the middle of the lawn, palms and a huge root-flared trunk on the right, a big trunk framing the left, light shafts ahead.
   *Weak:* the left and right banks are still large surfaces whose "beds" stripes look a little like fabric; the hat is small at this distance and its light bands merge with the sunlit grass; the middle distance between the foreground ferns and the tree line is somewhat empty.
2. **`final-840.jpg`** — the reveal: hat at right-middle in full sun, flowers and ferns in the left foreground, trees closing the far end, palms on the right bank.
   *Weak:* the hat sits at the far right of the 52° glasses window, not the centre; the trail is the brightest thing in a squint, not the hat; the far corridor walls are still visible as smooth pale-green striped slabs behind the palms.
3. **`final-850-140.jpg`** — looking into the clearing's side: the hat in the foreground, a huge moss-covered trunk behind it, the trail sliding off to the right.
   *Weak:* the middle-left background is a broad, almost bare bank face with only a few ivy stems; there is nothing small at the base of the left trunk (Rule 17 only partly satisfied); the shadow of the trunk on the hat is missing, so the hat reads slightly pasted on.

Also kept: **`final-847-around.jpg`** (the strip at 847 — all sides have a role: trunks right, low bank and parasol left, corridor both ends), **`final-840-glasses.jpg`**, **`final-squint-832.jpg`**, and the full round-by-round set `r1-844.jpg` … `r13-892.jpg`.

## 3. Stumbles

Every place where the book was wrong, silent or unclear, with what I believed, what was true, and how I found out.

1. **`mirror: []` crashes the whole world.** (Part 5, `compose.js`: *"mirror | How much still water reflects | 0 or 1, with 10 metres between"*; Rule 12 shows only a filled list; Recipe 1 never mentions it.) I believed an empty list means "no mirror". True: `valley.js` does `c.mirror ? keyed(c.mirror, part, 1) : 0`, so an empty array is truthy and `keyed([])` throws `Cannot read properties of undefined (reading '0')`, breaking every tool for the chapter. Found out by the stack trace from `look.mjs`. The book should say: *"Leave `mirror` out if there is no water."*

2. **A mood's `colors` do not paint the ground or the rock.** (Rule 9: *"A mood changes the colours of the air, and multiplies every other colour in the world."* Its example changes `sky`, `haze`, `sun`, and its picture `light-steps.jpg` shows the cliff changing; Recipe 5 says to change `colors.haze`, `colors.sky`, etc.) I believed putting `stone` and `slate` into my `moss` mood would turn the pale rock green. True: nothing changed — I then painted `stone` red with `--try` and still nothing changed. Reading `luma/vast.js:374` shows the ground inks come from `landsAt(part).a.palette` / `b.palette`, i.e. the CHAPTER palette names, never the mood names. Only `sunlight`, `shade`, `dusk`, `halo`, `leafy`, `hills` and the air/sky colours of a mood take effect. To change rock I had to add `COLORS['Moss Cathedral']` (Recipe 1's "A chapter keeps its palette…"). Found out by Rule 18's own test (paint it red) and then reading `vast.js`.

3. **Recipe 1 says the palette needs a programmer, but it does not.** (Recipe 1, Colours: *"A chapter keeps its palette. If it needs a new one, add it to `COLORS`, and let a programmer write its name into the line of the chapter in `valley.js`."*) I believed changing the existing chapter palette required editing `valley.js`. True: `valley.js` already does `Object.assign(palettes, COLORS)` before the chapter table, and the chapter already names `'Moss Cathedral'`, so adding `COLORS['Moss Cathedral']` with the same name overrides it with no programmer and no edit to `valley.js`. Also the book calls `COLORS` in `compose.js` "the palette of a chapter: 29 colours with names", but at the start it held only `'First Light'`; all other chapter palettes (including Moss Cathedral's) live in `lib/palettes.js`, which the artist is not pointed to.

4. **`place` silently refuses steep ground, and the book never says so.** (Recipe 6's table lists `g.steep` — *"0 on flat ground, nearly 1 at a wall"* — and says *"A rule can ask these questions… you can add your own there"*. The "When something looks wrong" table only mentions the line-of-sight limit and the third number `least`.) I wrote rules asking for trees on ledges and at wall feet, and they simply did not appear. True: `planting.js` starts `place` with `if (g.none || g.steep > .42) return 0`, before the rule is even asked. I found out by importing `groundAt`, printing `steep` along a cut, and reading `planting.js`. A line belongs in part 5 under `where`: *"A plant is never placed where `g.steep > .42`, whatever the rule says."*

5. **`groups.mjs` shows only thirteen kinds.** (The tool table: *"A map of all plants, their groups and the free lines of sight"*; Rule 4's check: *"Every dot is a plant that really stands there."*) I believed my treeferns, elders, parasols, toadstools and curls were not being planted, because the legend showed 0 for some names and omitted others entirely. True: `studio/groups.mjs` has a hard-coded `DOT` map of the thirteen First Light kinds and only counts keys containing those names; my other kinds existed all along (I verified by calling the row rules over a grid in node). I lost a round to this. Either the tool should count all kinds, or the book should say it only knows First Light's kinds.

6. **The width numbers of part 5 are for a gorge, not for a forest chapter.** (Part 5, `compose.js: the land`: *"left, right | How far the floor reaches | narrow 3 to 5, wide 12 to 20 | If too large: it feels empty"*.) At 12–17 m each side the "clearing" looked like a rock box canyon: the walls were 15–20 m high and 17 m away, and the chapter's rock is pale. It took 26–27 m each side, a lower wall (10 m), a gentler rise (18 m) and trees ringing the edge for it to read as a clearing of *forest*. The chapter's own uncomposed `wide` is 78 m. The book could note that the numbers were tuned on First Light's stone walls and that in a forest the enclosure usually has to be made by trunks, not rock.

7. **The catalogue offers models that cannot be placed as single things without adding a kind.** (Recipe 8: *"The kind must exist in `KINDS`."* Recipe 6 explains making a plant kind, with `layer: 'small' | 'middle' | 'large'`, `variants`, `make`, but not a `layer: 'fixed'` kind; and the list of fixed kinds in `cast.js` is a subset of the catalogue.) I wanted `kit.hat` from `catalogue.mjs --names`; it is not in `KINDS`, so `FIXED` could not use it. True: I had to add my own line to `KINDS` with `layer: 'fixed'` and `variants: 1` (and `fine(..., .55 * d)`). It worked, but the book never shows how to write a fixed kind.

8. **`sky.mjs` prints a mood name that is not in `MOODS`.** (`node studio/sky.mjs 790 890` printed `moods: [790, 'Moss Cathedral']`. Recipe 4 step 1 says *"a name that is not in MOODS is a palette, with white light"*.) That is documentedly true, but it means copying the "usual light" gives white light and `leafy: 0`, so the crowns do not glow and Rule 11 cannot work until you write a mood of your own. It cost me a round before I noticed. Recipe 4 should warn that the printed mood is a palette name, and that to get the chapter's usual coloured mood you must add one to `MOODS` and list it in `moods`.

9. **Small thing, but a real time sink: `catalogue.mjs` chapter argument.** The book's example is `node studio/catalogue.mjs <folder> 'First Light' <name>`, and the table says `catalogue.mjs <folder> 'First Light' <name> …` "in the colours of a chapter". It works with `'Moss Cathedral'` too, although the chapter's palette is not in `COLORS` — I only found that out by trying it. A sentence "any chapter title from the table in Recipe 1 works" would remove the doubt.

## 4. What I would add to the book

### A. In part 5, under `compose.js: the land`

| Word | What it means | Values that work |
| --- | --- | --- |
| `mirror` | **Leave it out if there is no still water.** An empty list throws an error. | a list with 10 metres between, or nothing at all |

### B. In part 5, under `planting.js: a row`

> **A limit that applies to every rule.** `place` answers 0 wherever `g.steep > .42`, whatever your rule says. A plant that is missing on a wall, however you asked for it, is often missing for this reason. Ask `node studio/cut.mjs <metres>` and keep your rule on a ledge or on the floor.

### C. In Rule 9, after "A mood changes the colours of the air, and multiplies every other colour in the world"

> **What a mood's `colors` do not change.** The ground and the single things are painted from the *chapter's* palette (`COLORS`, or `lib/palettes.js`), not from the mood. Changing `stone` or `slate` in a mood will not change a wall. If you want other rock, add the chapter to `COLORS` in `compose.js` (and know that this changes the whole chapter), or cover the rock with plants and ivy.

### D. In Recipe 1, Colours — replace the last sentence

> **Colours.** A chapter keeps its palette from `lib/palettes.js`. To change one, add an entry to `COLORS` in `compose.js` with the same name as the chapter's palette and all 29 colours; `valley.js` copies `COLORS` over the palettes, so no other file has to be changed. Changing the palette changes the whole chapter, not only your composed part.

### E. A new recipe, "A single thing that is not yet a kind"

```js
// in KINDS, cast.js — near greattree:
hat: { layer: 'fixed', variants: 1, make: (i, d) => fine(kit.hat({ size: 1.25, ribbon: 'flower' }), Math.max(.55, d)) },

// and then in FIXED:
['hat', 847, facing(847, 2.3, 20), { size: 1.4, seen: 120, room: 1.6 }],
```

> `layer: 'fixed'`, `variants: 1` and `fine(model, .55 * d)` are all a fixed kind needs. The model need not be in the list of single things in `cast.js` — that list is only the ones that already exist. Check with `catalogue.mjs --names <word>` whether the model is in `kit`.

### F. In the tool table, for `groups.mjs`

> The dots and the legend know only the thirteen kinds of First Light. Other kinds are not drawn and are not counted. To see whether your own rule places anything, ask its `where` in node over a grid, or take a picture.

### G. In Recipe 4, step 1

> `sky.mjs` prints the chapter's palette name as the mood. A name that is not in `MOODS` gives white light and `leafy: 0`. If the chapter has no mood, write one in `MOODS` (Recipe 5) and use its name in `moods`.

### H. In Rule 2 or part 5 (the floor numbers)

> The values `narrow 3 to 5, wide 12 to 20` were measured in First Light, where the walls are bare stone. In a forest chapter the walls are lower, the floor is wider (the chapter's usual `wide` may be 78), and the enclosure comes from trunks on the ledges. A clearing of 26 metres to each side with a 10-metre wall can feel right where 16 metres felt like a box.

## 5. Which rules helped most, which I ignored, and why

**Helped most:**
- **Rule 1 (one sentence).** It decided everything: a corridor (narrow), a clearing (open), one small thing in the middle. I tried to add a second thing to the clearing and could not name the word it served, so I left it out.
- **Rule 2 (narrow before wide).** The 11 m corridor against the 53 m clearing is the whole effect; without it the clearing would not feel like an opening.
- **Rule 8 (shape the rock so it lets the light in).** Lowering the sun to 30° in the corridor and raising it to 40° in the clearing (keeping 46° at the ends) was the single change that produced the dark frame and the bright middle.
- **Rule 9 (coloured light and shade).** The `moss` mood with cool shade and warm sun and `leafy: 1` made the difference between "grey-green soup" and morning.
- **Rule 10 (a dark frame).** The squint test told me honestly that the path, not the hat, is the brightest thing — a real weakness I could not fully fix.
- **Rule 13 (groups) and the forced `groves`.** Groups made the clearing's rim read as forest and kept the middle empty.
- **Rule 16 (dice).** One number per row meant I could retune one kind without moving the rest.
- **Rule 17 (something where things touch).** Ferns and moss rocks at the wall feet and ivy at the banks made the corridor feel grown, not cut.
- **"Work in rounds" and `--try`.** Looking at the same picture each time, and testing colours with `--try` before committing, is exactly what caught the "red stone does nothing" problem.

**Ignored, and why:**
- **Rule 5 (put somebody next to what should look large).** I did not add a neighbour to the clearing. The hat is the person's absence, and a figure would have pulled the eye off it. I used the hat's size and the trail instead; this is a real omission if one wanted the trunks to feel even larger.
- **Rule 7 (show a piece of the next chapter).** I did not open the exit towards the Hanging Gardens; the exit at 892 returns to the ordinary Moss Cathedral forest. The sentence says "the forest closes in, then it opens for a moment" and I let it close again rather than hand on.
- **Rule 20 / "do not measure speed".** I did not run `cost.mjs`, as instructed. The composed stretch has fewer things than the uncomposed one (about 5,800 against 8,500 in the same stretch), so I do not expect trouble, but I have not measured it.
- **Part 5 floor values "wide 12 to 20".** I used 26–27 m each side because 16–17 m looked like a canyon (see stumble 6).
- **Rule 15 (`soft: true`).** Not needed: the Moss Cathedral's plants are ferns, mushrooms and trees, not masses of thin grass; I used the existing `soft` kinds only where they already existed.
