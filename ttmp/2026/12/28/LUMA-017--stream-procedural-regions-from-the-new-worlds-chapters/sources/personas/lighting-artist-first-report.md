# Lighting report — Where the Large Ones Lay Down (`basin`)

## 1. The sentence, and what I made

> **The last sun of the day touches only the bones, and everything else is already blue.**

What I built: a deep, high-walled evening canyon between 2240 and 2400 m. Everything on the floor and walls is in blue shade; two long, narrow side gorges (rooms) are cut into the rock along the sun's direction, one through the great ribs at 2290 m on the left, one through the smaller ribs at 2368 m on the right. The low sun (about 9–10° high) reaches the bones and almost nothing else. The great ribs get a still pool in front of them (mirror on from 2262 to 2390) so the warm bones lie twice, once upright and once below them in the blue water. The sun turns from 66° at the entry to 68° at the great ribs, to 62° at the small ribs, back to 66° at the exit; the mood changes from `Basin Blue` → `lastsun` → `bluehour` → `Basin Blue`. At the entry the warm rim of the open basin is still visible; at the exit the blue basin opens again into the warm last light before The Dark.

Files and lines changed (all inside `worlds/`):

- `luma/compose.js`
  - lines 68–102: new `COMPOSED.basin` entry — floor (floor widths 14/8 at 2262 up to 25 left at 2290 and 27 right at 2368, walls 38–40), two `rooms` aligned with the sun (`at: [2290, -18], turn: 68, long: 360, r: 4.5` and `at: [2368, 21], turn: 62, long: 360, r: 3.5`), one pool `at: [[2283,-10.5],[2299,-11.5]], r: 3.4, deep: .8, bank: 4`, five groves, six views, `mirror` 2262–2390, sky from 2240 to 2400 and moods from `Basin Blue` to `lastsun` to `bluehour`.
  - lines 109–113: new palette `'Basin Blue'` in `COLORS`.
  - lines 122–129: two new moods `lastsun` and `bluehour` (`of: 'Basin Blue'`).
- `luma/valley.js`
  - line 30: basin chapter palette changed from `'Vermilion Basin'` to `'Basin Blue'`.
- `luma/planting.js`
  - lines 61–74: new `PLANTINGS.basin` rows (tuft, tussock, fernlet, trumpet, rosette, jugs, boulder, mossrock, ledgerock, pebble, crag, reedbed, blooms; dice 20–32).
- `luma/cast.js`
  - lines 169–170: five new `FIXED` stones (ledgerock at 2250, mossrock at 2266, boulders at 2357/2366, ledgerock at 2362) to give the approach and the small ribs a near/middle layer.

Pictures: every round is in `persona/pictures/` as `r1-…` to `r7-…`, plus the final around-strip `r8-around-2288.jpg` and the glasses-window pictures `window-*.jpg`. `pnpm test` passes (43/43).

## 2. Three best pictures

1. **`persona/pictures/r7-2278_-35.jpg`** (also `window-2278_-35.jpg`): the hero view — the great ribcage stands in warm last sun, the still pool holds its reflection and the camp, reeds stand in and out of the water, the wall and floor are blue.
   *Still weak:* the shaft lights a broad cream patch of wall directly behind the ribs, which in a squint is as bright as the bones and steals the "only the bones" read; the pool has a hard, almost geometric dark ink outline and a pointed right tip; the reeds read as black sticks against the reflection.
2. **`persona/pictures/r7-2326.jpg`**: the middle of the chapter — deep blue canyon, blue trail, the smaller ribcage warm on the right at middle distance, warm horizon glimpsed through the far opening.
   *Still weak:* a small cream strip of lit rim still shows on the upper right wall; the pale trail is the brightest ground shape and competes with the bones; the lit fewribs look salmon-painted rather than strongly sunstruck, because only the top of the model clears the shadow line.
3. **`persona/pictures/r7-2262_-25.jpg`**: the approach — the ribcage framed between the blue walls, the last light behind it, foreground plants and the pool at its foot.
   *Still weak:* the entry fade at 2240-2260 lets a large cream lit wall patch into the upper left; the pool is still a pale patch rather than clearly water from this distance; the left wall is still noticeably warmer than the right.

## 3. Stumbles (where the book was wrong, silent or unclear)

1. **Mood colours do not colour the ground.** Rule 9 says: *"A mood changes the colours of the air, and multiplies every other colour in the world, as `[red, green, blue]`."* I believed that putting blue `lawn`, `under`, `stone` etc. into the mood's `colors` would turn the whole place blue. The sky and the objects turned blue; the ground stayed pink-orange/mauve for two rounds. The truth is in the code: the terrain mesh's vertex colours are computed from the **chapter palette** in `valley.js` (`CHAPTERS[].palette`, here `'Vermilion Basin'` from `lib/palettes.js`), in `vast.js` around line 374 (`landsAt(w.part)`), while `MOODS[name].colors` only feeds `sky.a/sky.b`, the air and palette-stamped things. `stage.js` defaults the ground tint to `['lawn', 'under', 'stone']` taken from that chapter palette. I found it by grepping the shader and `vast.js` after Rule 18's *"If you change a colour and nothing changes, it is not about the colour"* made me suspicious. It cost rounds 1–2 and led to the palette addition in `COLORS` plus the edit in `valley.js`. This should be in Rule 9 or Recipe 5.
2. **A gap for a low sun has to be extremely long, and its axis has to pass through the thing you want lit.** Recipe 4's side gorge is `{ at: [236, -8], turn: -35, long: 88, r: 6.5 }` at a sun 15° high; the book never states the geometry. I believed placing a `rooms` corridor near the way with `turn` equal to the sun would let light spill across to the ribs 18 m left of the way. In truth a room is a straight tube parallel to the sun's rays: it only lights the parallel strip of width `2r` centred on its own axis, so a point off the axis sees only the wall (rounds 2–3). Even after I put the axis through the ribs (`at: [2290, -18]`), the ribs stayed dark: the ray toward the sun runs parallel to the corridor and is stopped by the corridor's **end wall**, and by the chapter's default land beyond `from`/`to` (the usual basin has `wide: 112, wall: 19`, which starts rising at 112 m from the way). At 4.5° high the ray needs more than `24 / tan(4.5°) ≈ 300 m` to clear it. I solved it with `long: 360` and by raising the sun back to 9–10° (a ray needs about `(H_end − y_bone) / tan(high)`), verifying numerically with `ridge.light()` and with `plan.mjs @m`. This belongs in Rule 8 / Recipe 4, with the formula and the warning about the usual rim outside the composed `from`/`to`.
3. **The plan does not show what the picture shows.** The book says `plan.mjs … @190` *"shows the light for somebody who stands at 190 metres"* and *"A plan takes a second, so move the rock there, and take pictures afterwards."* A plan uses `ridge.js` over a 256 m fine lattice and 512 m coarse lattice, sampling the ground only; the picture also has a local shadow map whose reach in the long walk is `extent(24)` (`long.ts`), and object vertices are lit by their **height** above the ground shadow line. So `plan.mjs @2290` showed the whole floor dark and the upper walls cream, while in the picture the 8 m ribs looked warm and the ground blue — because the ribs' upper halves rise into the light plane, not because the ground under them was lit. I lost a round assuming "lit ribs = lit ground at ribs". A line in Rule 8 or "When something looks wrong" would save this.
4. **The book tells you to edit the chapter's palette line but not how to find it.** Recipe 1 says *"A chapter keeps its palette. If it needs a new one, add it to `COLORS`, and let a programmer write its name into the line of the chapter in `valley.js`."* Since I had nobody to ask, I had to discover that the line is `CHAPTERS` in `luma/valley.js` line 30, and that the existing `'Vermilion Basin'` palette lives in `lib/palettes.js` (not in `COLORS`), so merely adding a `MOODS` entry with the same name does not touch the ground. The book should name the file, the export (`CHAPTERS`) and the field (`palette`), and say that `COLORS` palettes and `lib/palettes.js` palettes are two different registries.
5. **`sky` range and land fade are independent, and outside the `sky` range the old palette returns.** Recipe 4 says *"Copy these lines as the first and the last line of your lists, so that nothing jumps at the ends"*, and Recipe 4 step 1 says *"a name that is not in MOODS is a palette, with white light"*. It does not say that the first and last `sky` metre define the entire active interval (`skyAt()` checks `part > c.from && part < c.to`), that the `moods` entries are keyed by `part` through `wayAt(m).part` (not raw metres in the same way as `floor` metres — they are close but not equal), or that a composed land's `fade` and the sky's end metres are separate. I also had to reason from `MIDDLES` that 2240–2400 is entirely inside the basin chapter (parts 6.79–7.22), so changing the chapter palette to `'Basin Blue'` makes the land outside the composed range blue too; otherwise there would have been an orange box around the blue place.
6. **A composed chapter with no `PLANTINGS` rows is completely bare.** Recipe 1 says *"As soon as `PLANTINGS` has rows for `pasture`, they hold between `from` and `to`, and the old plants only grow outside of it."* The reverse (if you add no rows, the old `TABLE` rows are suppressed inside `from`/`to` by `composedAt()` and you get bare ground) is only implicit. It is easy to miss if you compose first.
7. **`catalogue.mjs --colors` does not know the `FIXED` kind names.** `node studio/catalogue.mjs --colors fewribs` printed *"there is no such model"*, even though `fewribs` is a valid kind in `KINDS` in `cast.js` (it wraps `kit.ribs`). I believed the model did not exist and spent time grepping `cast.js`; I found it at `KINDS.fewribs`. The tool sections should say that `--names`/`--colors` list library models, and that kind names in `cast.js` may alias them (look in `KINDS`).
8. **Objects in `FIXED` keep the chapter palette, not the mood colour.** For fixed things the palette is `chapterOf(meters).palette` (`cast.js`). So before I changed the chapter palette, the ribs were still rendered from `'Vermilion Basin'` colours even though the mood was blue. The book says *"The metres in the second place decide the colours"* (Recipe 8) but does not link this to the fact that it is the chapter palette `valley.js` supplies, and that `MOODS.colors` will not recolour single things. Related to sting 1.
9. **Water shape and ink.** Rule 12: *"Water that one should see needs a shore that opens towards the visitor. Take a large `bank`, twice as wide as the pool is deep or more. Otherwise eyes at the height of a person look right over it."* My first pool with `bank: 3` and depth `.8` was a hard-edged grey oval; only after reading `valley.js` (`toLine` minus `p.r`, `p.bank` smoothstep) and raising `bank` to 4 did the shore open enough for the reflection. The book's "twice as wide as deep" is too small at this scale; and it does not mention that the water polygon has an ink rim that makes a small pool look like a decal. A picture of a bad pool would help.
10. **"Only the bones" is hard with a shared `stone` colour.** `kit.ribs` uses `stone` and `flower`; `stone` is also the rock colour. The book does not discuss this conflict: to get blue rock walls and warm bones I made `stone` cool (`c9cbdc`) and relied on `sunlight` to warm it in direct sun (`[1.3, .9, .52]`), leaving `shade` very blue (`[.4, .58, 1.14]`). Before that, cream stone * blue shade gave lavender walls and cream lit patches. The lesson — that a shared palette name has to be resolved through the light multipliers, not through the colour alone — would fit Rule 9 or Rule 10.
11. **Minor:** `studio/around.mjs` printed nothing except `0 strips []` when I ran it without output checks; the book doesn't say its output is a single wide JPEG per metre and doesn't mention its optional second metre argument. `studio/squint.sh` worked but the squint sheet has no labels, so the order of the inputs must be remembered.

## 4. What I would add to the book

### Add to Rule 9 (after the `gate` example) — the ground has its own palette

> **The ground does not take the mood's colours.** `MOODS[name].colors` colours the air, the sky and the pens of things whose palette is that mood. The ground mesh is painted from the **chapter palette** before any mood is applied (`CHAPTERS[i].palette` in `valley.js`; its colours arrive as `lawn`, `under` and `stone`). If the ground must change colour, add a palette to `COLORS` and write its name into the chapter line:
>
> ```js
> // compose.js
> export const COLORS = {
>   'Basin Blue': { sky: '6f9fc8', …, lawn: '7f8fb8', under: '34457a', stone: 'c9cbdc', … },
> }
> // valley.js, in CHAPTERS
> { id: 'basin', …, palette: 'Basin Blue', … },
> ```
>
> Then put `of: 'Basin Blue'` in the moods. A mood can still multiply this palette warm in the sun and blue in the shade. Remember that single things in `FIXED` also take the chapter palette (`cast.js`, `chapterOf(meters).palette`), not the mood.

### Add to Rule 8 / Recipe 4 — a gap for a low sun

> A `rooms` entry with `turn` aligned to the sun is a straight tube parallel to the sun's rays. It lights only the strip of width `2r` centred on its **axis**, extending both ways along that axis. To light a thing at `(metres, aside)`, put the room's `at` on that thing (or within `r` of its axis), with `turn` equal to the sun's turn. Also make it long enough that the ray clears whatever closes the far end:
>
> ```
> needed long  ≥  (H_end − height_of_the_thing) / tan(high)
> ```
>
> where `H_end` is the wall at the far end of the tube. Do not forget the default land outside your `from`/`to`: in the basin it is `wide: 112, wall: 19`, and that rim will close a short tube. At 9° one needs roughly `(19..26 − 9) / tan 9° ≈ 65–110 m` beyond the wall foot; at 4.5° it is more than 300 m. Verify with `plan.mjs out @metres` and, if you care about an object, with `ridge.light(x, ground + h, z)` at the object's height.
>
> A last-sun remark: an 8 m object in a 30 m canyon is lit only above a height where the ray clears the near rim. If only the bones should catch the light, they must be tall enough, or the rock in front must have a hole; the ground can stay blue on purpose.

### Add to "When something looks wrong"

> | What you see | Why | What to do |
> | --- | --- | --- |
> | The sky and plants turned blue but the ground is still warm/pink | The ground is painted from the chapter palette in `valley.js`, not from `MOODS.colors` | Add a palette in `COLORS` and change `CHAPTERS[id].palette`; see Rule 9 |
> | `plan.mjs @m` says the ground is dark, but the bones look warm in the picture | The plan only samples ground through `ridge.js`; a model is lit at its own height, and the walk's local shadow map reaches only `extent` (24 m) | Check `ridge.light()` at the model's height, or take the picture |
> | `catalogue.mjs --colors <kind>` says "there is no such model" | `--names`/`--colors` list library models, not `KINDS` aliases in `cast.js` | Grep `KINDS` in `cast.js`, then ask about the `kit.*` name printed there |
> | A small pool is a hard grey oval that does not reflect | The shore is too steep (`bank` small) and the water has an ink rim | Raise `bank` to 3–5 for a pool of `r` 3–4, lower `deep`, and check with a picture |

### Add to Recipe 1 — the empty composed chapter

> If you add a `COMPOSED` entry and no `PLANTINGS` rows, the floor will be **completely bare**: the rows of `TABLE` are turned off inside `from`/`to` by `composedAt()`. Add at least a few rows (with distinct `dice` numbers) in the same change.

## 5. Rules that helped most, and rules I ignored

Helped most:
- **Rule 1** — the sentence decided everything: two gaps, two rib groups, one pool, blue everywhere else; it also told me to leave the small ribs mostly in shade.
- **Rule 8** — "you place gaps, not lights" was literally true; this was the whole job.
- **Rule 9** — two colours in sun and shade made the time of day; once the ground palette was fixed, the blue `shade` and warm `sunlight` did the story.
- **Rule 10** — the dark blue frame is what makes the orange ribs read as bright; without the blue walls, orange on orange had no light (round 1).
- **Rule 12** — the pool + `mirror` gave the memorable moment: the bones are shown twice.
- **Rule 6** — the `around.mjs` strip showed that the back of the place was not empty and made me add the exit view; it also caught that the pool/ribs only worked from the left.
- **Rule 13 and 16** — groups and `dice` kept plants in bunches with empty blue between instead of a carpet; the `dice` strength saved me when I added rows.
- **Rule 18 and 19** — Rule 18 pushed me to stop changing colours and look into why the ground was pink; Rule 19 reminded me not to hide the odd bright patches with colour swaps.

Ignored or bent:
- **Rule 20 (speed)** — ignored as instructed (I did not measure speed at all), except one line in my log: the long `rooms` (360 m) and the mirror extending 128 m might be worth a programmer's look, especially the mirror drawing the world twice in the 2262–2390 stretch.
- **Rule 14 (fewer, richer)** and **Rule 15 (`soft` ink)** — not used; the basin's plants are low grass and stones, and no plant was a mass of thin stalks at distance.
- **Rule 5 (a person next to what should look large)** — not added; there are already the camp, the old one, and the eye-tree; I did not want to add another focal call, and the ribs are known from the existing world (the `coneback` and the camp give scale).
- **Recipe 4's advice to copy the `sky.mjs` lines exactly** — bent at the ends: the last mood is `'Basin Blue'` (a palette) with white light, and the sun lines at 2240/2400 do match `sky.mjs` (66, 9, .95, .6), but the middle holds the sun low at 9–10° and turns it 62–68°, so the chapter reads as an evening even before and after the composed stretch.
