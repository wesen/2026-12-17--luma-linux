# Report: the word `veil` — a low morning mist over still water

## 1. The place, and what I made

**The sentence of my place** (the pond of First Light, 165–215 m; it serves the chapter's sentence *"…across a pond an old tree already stands in the sun, while we are still in the shade"*):

> Across the pond the house and the old tree stand in the morning sun, and a low veil of mist lies on the water: thickest where the water is, gone on the shore, drifting slowly, so that the world in the reflection goes soft and pale while the world above it stays clear.

**What I made.** A new word for artists, `veil`, written in `compose.js`. It can be written in three ways, and each one works:

```js
// 1. a list along the way: 0 (none) to 1 (a thick morning), like `mirror`
veil: [[160, 0], [168, .45], [184, .78], [196, .92], [208, .84], [215, 0]],

// 2. one number for the whole chapter: mist over all its pools
veil: 1,

// 3. one number in a pool: that pool's own share of the chapter's mist
pools: [{ at: [[189, 12], [203, 15]], r: 7.5, deep: 1.3, bank: 4, veil: 1 },
        { at: [[181.5, -10.9], [186, -10.5]], r: 2.9, deep: .8, bank: 3.4, veil: .45 }],
```

What the word does: a low layer of mist over each pool of the chapter. It is thickest at the water (height 0) and fades out at a billowing top of 0.42–1.17 m (a knee to a hip). Horizontally it is 1 inside the pool's radius `r` and falls to 0 over its `bank`. Its wisps are two noises in world space that drift at about 0.3 m/s, with a finer noise drifting the other way. It is integrated along the view ray through the layer (8 steps, exponential extinction), so it is a volume of the world and not a screen effect; it uses the `eye` uniform, so each eye and the mirrored eye for the water get their own correct amount. It is added on top of the usual air, never instead of it: `air()` mixes the usual haze first, then mixes the veil colour over it. The veil colour is the palest of the palette (haze and foam) warmed towards `sun` where the view looks at the sun. The mist softens the water's reflection there (the reflection is drawn through `air()` as well), hides the foot of the far bank, and leaves everything taller than about a metre standing clear of it. With `veil` 0 the code takes the old branch and nothing changes.

### Files and lines changed

All under `worlds/` except where noted:

| File | Lines | What |
| --- | --- | --- |
| `luma/compose.js` | 40, 42 | `veil: 1` on the big pond, `veil: .45` on the small pool at 181–186 |
| `luma/compose.js` | 43–44 | the comment for artists and the list `veil` along the way |
| `luma/valley.js` | 12, 13 | `veil: 0` in `PLAIN` and in `AIRS` (so nobody else has it) |
| `luma/valley.js` | 100 | `skyAt()`: `sky.air.veil = c.veilParts ? keyed(c.veilParts, part, 1) : (c.veilNum ?? 0)` |
| `luma/valley.js` | 122 | `LIT`: the list is turned from metres into parts once (`wayAt(m).part`), and `veilNum` is read for the number forms |
| `luma/valley.js` | 126 | `VEIL_POOLS` (beside `POOLS`): the line, radius, bank, own share and chapter of every pool |
| `luma/vast.js` | 14, 433–435 | `weather()`: `U.veil.value = air.veil`, the up-to-8 suitable pools into `U.veilPools`/`U.veilShape`, and `U.veilN` |
| `lib/stage.js` | 154 | `uniform float veil,veilN; uniform vec4 veilPools[8],veilShape[8];` in `SHARED` |
| `lib/stage.js` | 174–209 | `veilMask()`, `veilAmount()` (the integral), `veilColor()` |
| `lib/stage.js` | 211–218 | `airAmount()` and `air()` add the veil; both are the old code when `veil < .001` |
| `lib/stage.js` | 789 | `veil`, `veilN`, `veilPools`, `veilShape` in `Stage.U` |
| `docs/art-directors-guidebook.md` | 739–753 | new **Recipe 12. A low mist over water** |
| `docs/art-directors-guidebook.md` | 794 | new row `veil` in part 5, *compose.js: the land* |

Pictures of every round are in `persona/pictures/` (`r0` baseline, `r1` first try, `r2` first implementation, `r3` bank views, `r4` density trials, `r5`/`r6` tuning, `r7` the around strip at 190, `r8` bank views, the small pool and the glasses view). The around strip is `r7-around-190.jpg`.

### Rounds (what I changed and why)

- **r0** baseline of the pond (188:55 and others) — no mist. `r0-188_55-base.jpg` is the pond with the word forced off.
- **r1** tried `veil` only in `compose.js` with `--try`, to see whether a list is enough. No, it does nothing until the word reaches the chip.
- **r2** first working version in `stage.js` (coefficient .085, top .55–1.30, uniform noise). Looked like a distance haze: the near half of the pond was clear, only the far end was pale.
- **r3** looked from closer, at the bank (190:75:-2:2, 196:90:-2:3, 200:80:-2:5): same verdict, the mist did not read as a layer.
- **r4** density trials at 188:55 with coefficient .25/.40/.55. .40 was already a sheet, .55 turned the pond into white paper. Density alone was not the answer.
- **r5** density .20, contrast in the wisps, slower drift, top .50–1.40. Too heavy and still flat.
- **r6** lower and thinner (top .42–1.17, coefficient .13, holes in the wisps through a smoothstep so there are clearer patches). Chosen. The pond still reflects, the far bank's foot dissolves, tall things stand out.
- **r7** around strip at 190 m: no side is empty by accident; the pond looks misted in the right-hand quarters.
- **r8** bank views (186, 196, 202), the small pool seen from the left (184:-70), and the 52° glasses view at 188:55.

### Checks

- `pnpm test` → 43 of 43 pass.
- `pnpm test:eyes` → "What each eye gets is right."
- Neutrality: rendered 130, 260, 30, 350 and 188:55 with the word forced to 0 through `--try`, and compared with `compare -metric AE`: 0 differing pixels at 130, 260, 30, 350 (inside and outside the composed chapter); 485203 at 188:55. Also tried the pool-only form (list removed: still works) and the chapter-number form (`veil: 1`: moves the mist to the small pool at 136 too, as expected).

## 2. Three best pictures

- **`r8-glasses-188_55.jpg`** — from the trail at 188 m, turned 55° right, through the 52° window of the glasses (`--glasses`). The morning sun is on the water, the house and the reeds stand in it, the pond is pale and the far bank's foot is gone. **Still weak:** the nearest water (bottom of the picture) is almost clear — a steep view ray crosses the layer in a few metres — so the veil reads as a band in the far third rather than as a sheet over the whole pond. The ink outlines of the far-bank plants cut through the mist at full strength: the pen does not fade with this mist, so the mist looks slightly *behind* the lines instead of in front of them.
- **`r6-194_75_-2_3.jpg`** — 194 m, 3 m to the right of the way, looking at the pond filling the frame. The strongest view of the mist as a volume: the reflections of the bank and the house soften and fade away under it. **Still weak:** the mist is a fairly even pale wash — the patchiness of the wisps is averaged away along the long view path across the water, so it can be read as "the water is pale" rather than as a layer. Nothing pokes out of the mist's top in this framing, so the knee/hip height cannot be seen here.
- **`r8-202_60_-2_3.jpg`** — 202 m, 3 m right, the big tree's root in the foreground and the pond beside it. Good foreground/middle/far, the reeds stand in the mist. **Still weak:** the left edge of the mist is a rather straight soft line following the pool edge; the reeds in the water keep their hard ink outlines; the mist on the water right at the bottom-left corner is too weak to notice.

The around strip near these views is **`r7-around-190.jpg`**.

## 3. Stumbles

1. **"where all words of a kind are listed" does not exist.**
   Book, part 6, step 1: *"**Say what it does,** in the comment above `Scenery` in `vast.js`, where all words of a kind are listed."*
   I looked at the comment above `Scenery` in `vast.js` (lines 2–6): it is a four-line summary of `Scenery`, `Ground` and `Places`, and it lists *no* words. I searched for "all words" and found nothing. What was true: the words of a place are described in the one-line comments above each list in `compose.js` (`pools: …`, `rooms: …`), which is where artists read them. I put my description there. The book should say *where* for a word of a place: the comment above the list in `compose.js`, and part 5.

2. **The book stops at "a word for a place begins in COMPOSED".**
   Book, part 6: *"A word for a **place**, such as `groves` or `mirror`, begins in `COMPOSED`. If it is a list along the way, `keyed(list, metres, column)` gives the value between two lines."*
   And that is all. The only worked path to the chip is a **mood number** (`leafy`, a seven-row table) and the only other example is `soft`, a property of a *model*. Neither is a place word that has to become shader state. I looked for: how `mirror` gets from `COMPOSED` to the graphics chip. What I believed: that adding a key to `COMPOSED` and to `PLAIN` would be enough. What was true: I had to reverse-engineer `mirror` end to end — `LIT` in `valley.js` converts the list from metres to parts, `skyAt(part)` calls `keyed` on it and puts it on `sky.air`, `vast.js` `weather()` copies it to a uniform, and `stage.js` declares it in `SHARED` and uses it. I invented the same pipe for `veil`, and also had to invent a second export (`VEIL_POOLS`) beside `POOLS` for the pool geometry.

3. **`skyAt(part)` takes a part, but every artist list is in metres, and the conversion is buried in `LIT`.**
   Book, part 6 table: *"`wayAt(metres)` — `{ x, z, turn, part }`"*, and *"`keyed(list, metres, column)` gives the value between two lines."*
   Those two sentences read as if you call `keyed` with metres. What was true: `skyAt(part)` interpolates in **part** space, and the lists `sky`, `moods`, `mirror` are converted once at load time in `LIT` (`l?.map(([m, …v]) => [wayAt(m).part, …v])`), with the entries sorted by part. My first attempt to check the value at 188 m had to go through that. The book should say that `skyAt` is called with a part and that `keyed` needs the same space as the list.

4. **`sky.air = PLAIN` is one object shared by all non-composed chapters.**
   Book, part 6, `leafy` table: *"It is 0 for everybody else — `valley.js` — `const PLAIN = { …, leafy: 0, … }`"* — true, but `skyAt()` begins `sky.air = PLAIN`, and only a composed chapter replaces it with a fresh `Object.fromEntries(...)`. I only noticed because writing `sky.air.veil` outside the composed branch would have written into `PLAIN` for every chapter. Nothing in the book says the air object is shared by reference.

5. **The word `veil` was already taken.**
   `stage.js` line 61/95/1466: `veil: (s, on = true) => ({ veil: on })`, described as *"In thick mist nobody sees farther than some trunks. With `.veil()`, what the usual air hides completely is left out…"*. That is a **stage setting** about culling far things, nothing to do with a low mist (there is also `this.veil` in `lib/listen.js` for sound and a canvas `this.veil` in `lib/wander.js`). I believed the name was free; it is free only because settings and compose words live in different namespaces. I kept the artist-facing word `veil` (the task asked for it) and named the uniforms `veil, veilN, veilPools, veilShape` too, so a reader can easily think `.veil()` and `veil:` are the same thing. The book should tell programmers to look through `Stage`'s settings names first (or say which namespace a new word lives in).

6. **"All other chapters must look exactly as before" — but no way to check it.**
   Part 6, *What must stay true*: *"A new word is neutral if nobody uses it. All other chapters must look exactly as before."* The tools section has `pair.sh`, `squint.sh`, `sheet.sh`; none compares two pictures numerically and nothing describes how to prove a word is neutral. What I did: rendered a set of poses with the word and with the word forced to 0 via `--try`, then `compare -metric AE`. A small paragraph under "What must stay true" with those two lines would have saved guessing.

7. **The `//AIR … //END` region is never mentioned.**
   `Stage.rework()` in `stage.js` replaces the text between `//AIR` and `//END` with a world's own air (`own.air`). The book's `leafy` table says only: *"It does something — `stage.js` — the line with `leafy` in `SURFACE`."* What I believed: adding my code to `SHARED` before `airAmount` was all that mattered. What was true: code **inside** `//AIR … //END` is dropped for a world that brings its own air, code before it (like `usualHaze`) is kept. I put the three veil functions before the marker (following `usualHaze`, harmless when unused) and the change to `airAmount`/`air` inside the region. The book should describe the region, and that an air word should be per-eye (see next).

8. **The stereo fact I had to look up.**
   Book, *What must stay true*: *"Nothing sticks to the display. … If they are fixed to the screen, both eyes see them at the same place, and they float like dirt on the glasses."* Good for a screen-space texture, but not enough for air: it does not say that `air()` is *already* called once per eye, and once more with the **mirrored** eye for the water (`stage.js`, `draw()`: `u.eye.value.copy(c.position)` and `u.eye.value.copy(m.position)`). To be stereo-true an air word must be a function of the world point and of the `eye` uniform — I found that by reading `draw()`. The book should say it in one sentence; it is the whole reason my mist stays in the world.

9. **"As high as a knee or a hip" comes with no numbers.**
   The only heights the book gives are *"Eyes are 1.65 metres above the ground"* (part 1) and `wall` 13–25, `low` .6–1.5 (part 5). I chose the layer top as 0.42–1.17 m and the total height limit of the integral as 1.35 m. A line in the recipe ("`veil` lies from the water to about 1 m; a person sees over it") would help.

10. **`POOLS` is not in the book.**
    Part 6's table of `valley.js` lists `wayAt`, `spotOf`, `toWay`, `planned`, `groundAt`, `beyond`, `skyAt`. It does not mention `POOLS` (still water in view) nor `LIT`/`SHAPED`. To send pool geometry to the chip I had to find `POOLS` by reading `valley.js` and copy its shape. Add it to the table.

11. **No pixel comparison tool.**
    The tools table lists `pair.sh`, `squint.sh`, `sheet.sh`. The fault table speaks of `--try` and *"not exactly once"*, but comparing two renders needed `compare -metric AE` from ImageMagick, which the book never names (it is installed, and the book names ImageMagick only as "for the comparison sheets"). Small, but I had to guess the command.

12. **`--try` old text.** The fault row is right (*"Take a longer piece of the line"*), but I lost a run by quoting `;-veil*.085*` with the semicolon that is not in the source. Not the book's fault, but the error message could say *found 0 times* / *found 2 times*.

13. **The book has no rule about a mist at all.** Rule 12 is about *still water shows everything twice*, and the word `mist` in the light table is *"How thick the air is — clear .5, morning .9, thick 1.5"*, a scalar for all the air. Nothing in part 2 (Light) or part 3 (Recipes) says where a low mist belongs or what it looks like. `veil` is the first word of its kind; the recipe I wrote in part 4 is the only guidance.

## 4. What I would add to the book (finished text)

### In part 3, after Recipe 11 (already added to the book, lines 739–757)

> ### Recipe 12. A low mist over water
>
> ```js
> pools: [{ at: [[189, 12], [203, 15]], r: 7.5, deep: 1.3, bank: 4, veil: 1 }],
> veil:  [[160, 0], [168, .45], [184, .78], [196, .92], [208, .84], [215, 0]],
> ```
>
> `veil` is a thin morning mist that lies low over the still water of the pools of one chapter. It is as high as a knee or a hip, thickest over the water, fades out over the `bank`, and drifts slowly. The sun shines through it a little. It does not need `mirror`, but it looks best where the water reflects: the reflection fades as the mist grows thick.
>
> - `veil` as a list along the way goes from 0 (no mist) to 1 (a thick morning). Give it a line of 0 at both ends, as `mirror` has, so that nobody outside sees it.
> - `veil: 1` as a number in the chapter: mist over all of its pools, the whole way.
> - `veil: .45` inside a pool: that pool's own share of the chapter's mist. The large pool can stand in full mist while a small one beside it keeps only a little.
> - Past 1 it is no longer thin. Stop at 1.
>
> Look at it from the trail from the side, where the light falls across the water, for example `188:55` at the pond of First Light. Look at it through the small window of the glasses (`--glasses`) as well: the mist must sit still while the head turns.

### In part 5, *compose.js: the land*

> | `veil` | Low mist over the pools: a list along the way `[[metres, how thick], …]`, or one number for the whole chapter, or one number in a pool | 0 to 1; 1 is a thick morning | It hides the water and its reflection |

### In part 6, after the `leafy` table, replace the "place word" sentence with this

> A word for a **place** that the graphics chip has to know takes a longer path as well. `mirror` is the model; `veil` took the same path:
>
> | Step | File | What it is |
> | --- | --- | --- |
> | Artists write it | `compose.js` | `mirror: [[100, 0], …]` or `veil: [[160, 0], …]` in `COMPOSED`; or a field of one `pools` entry (`veil: 1`) |
> | It is 0 for everybody else | `valley.js` | a key in `PLAIN` (and in `AIRS`, with 0), so `skyAt()` mixes it between moods like every number of the air |
> | It is read from the chapter | `valley.js` | in `LIT`: a list becomes pairs of `[wayAt(m).part, value]` once; every other chapter gets 0 (or 1, if only a pool asked for it) |
> | It is read for this part | `valley.js` | in `skyAt(part)`: `sky.air.veil = c.veilParts ? keyed(c.veilParts, part, 1) : (c.veilNum ?? 0)` |
> | It is sent for each picture | `vast.js` | `U.veil.value = air.veil` in `weather()` |
> | It exists on the chip | `stage.js` | `veil: uni(0)` in `Stage.U`, and `uniform float veil;` in `SHARED` |
> | It does something | `stage.js` | inside the `//AIR … //END` region: `airAmount()` and `air()` |
>
> - `skyAt` is called with a **part** and `keyed` needs the list in the same space; the conversion from metres is done once in `LIT`. Never call `keyed` with metres on a converted list.
> - `sky.air` is one object (`PLAIN`) shared by every chapter that is not composed. Only a composed chapter gets a fresh one. Do not write into `sky.air` outside the composed branch.
> - Everything between `//AIR` and `//END` is thrown away for a world that brings its own air (`own.air`); what is before the marker (such as `usualHaze`) stays. Put the code that *uses* an air word inside the region, and the helpers that read like `usualHaze` before it.
> - Write an air word from the world point `p` and the `eye` uniform, never from the screen: `air()` is called once for each eye and once more with the mirrored eye for the water. Then the mist is in the world in both pictures, and it is reflected too.
> - If the word needs more than a number (a pool's line, radius and shore), export a small list from `valley.js` beside `POOLS` (see `VEIL_POOLS`) and send the pieces in `weather()`. Count them: `U.veilPools` and `U.veilShape` are two `vec4[8]`, `U.veilN` says how many are in use, and the shader loop breaks at `veilN`.
> - Before you name a word, look at `Stage`'s settings in `stage.js`: the name may already be a setting with another meaning (`veil` is one: it culls far things in thick mist).
>
> **To check that the rest of the world did not change,** force your word to 0 with `--try` in `valley.js` and compare the pictures pixel by pixel. Outside the places that ask for the word the difference must be 0:
>
> ```sh
> node studio/look.mjs /tmp/a 30 130 188:55 260 350
> node studio/look.mjs /tmp/b --try luma/valley.js "<the line that sets your word>" "sky.air.veil = 0" 30 130 188:55 260 350
> for p in 30 130 188_55 260 350; do echo -n "$p "; compare -metric AE /tmp/a/$p.jpg /tmp/b/$p.jpg null:; echo; done
> ```

## 5. Which rules helped, which I ignored, and why

**Helped most**

- **Rule 20 / "making it fast"** ("First make it look good, then make it fast", and the task's "do not measure speed"): I never measured, which left me free to write an 8-step integral. The book's own perf section ("Nothing is worked out for what nobody sees") pushed me to keep the `if (veil < .001)` early exits and to only send pools when the word is on.
- **Rule 12, still water shows everything twice**: it chose the place (the pond in Recipe 3, 189–203 m) and told me what the mist is for — the reflection is the thing that must fade. It also gave the best poses: standing on the trail, looking sideways across the water (`188:55`).
- **"What must stay true"** — neutral word, nothing on the display: this shaped the whole design (world-space noise, the `eye` uniform, the `veil < .001` branch) and the zero-diff check.
- **The tool table and the fault table**: `--try` with `compare` is what let me trial densities side by side in one sheet, and `sheet.sh`/`pair.sh` let me see 3–4 pictures at once. After the first session's 16-picture limit, the sheets are the only way to keep the rounds going.
- **Part 1's pose syntax** (metres:turn:tilt:aside:up) and "right is positive": without them every pose would have been a guess.
- **Part 7 checklist**: it made me take the around strip (`r7-around-190.jpg`) and the glasses view (`r8-glasses-188_55.jpg`), and the glasses view turned out to be the best picture.

**Ignored**

- **Rule 1's "build only that"**, in the sense of rewriting the chapter sentence: I did not touch First Light's sentence; I wrote a sentence for the pond fragment and left the chapter's own sentence alone. The word serves "across a pond" and nothing else, but the book should perhaps say who owns the sentence when a word is added to somebody else's place.
- **Rule 19, "do not repair what you cannot explain"**: my main tuning step (r4→r6: lower the top, raise the contrast, punch holes in the wisps) came from *looking*, not from an explanation. I still cannot prove why the near water stays clear — the best explanation is that steep rays cross the layer in a few metres — so I changed the shape rather than the cause. That is honest but it is not the rule.
- **Most of the part 7 checklist**: no `stroll.mjs` walk, no `--glasses` through all the main places (only the pond), no `test:page` (the full page test needs the bridge tool and I did not run it), and "no view stutters" is untestable under "do not measure speed". `pnpm test` and `pnpm test:eyes` I did run.
- **The rule that a new word should get a picture in the book** (part 6 step 5 / part 8 "add a picture that shows why"): I could not write a new picture of the glass-wearing visitor into `docs/pictures/guidebook/` (it would be a render I would have to look at, and I had 10 pictures for the whole session), so Recipe 12 refers to a pose (`188:55`) instead of a picture.
- **Speed**: not measured at all, as asked.
