# For authors of this book

You are writing one chapter of "Programs that write worlds", an interactive textbook. Several authors work at the same
time, each in a copy of this repository. Read this file first, then the chapters that exist (`src/ch1.html`,
`src/ch2.html`, `src/ch4.html` …), then the library (`site/lib/`). Chapter 1 has been through a review and a revision:
its voice and its density are the standard.

## What the person who asked for this book wants, in their words

- "we are interested overall more in the mechanisms and the modeling and examples and making it beautifully stellar"
- "make many real 3D beautiful looking demos (improve!)", "create a reusable library / framework as you build things up"
- "make many varied forms of playgrounds / sandboxes inline with the text as well, to experiment with the things"
- "Make sure to have a pedagogical approach to each chapter, motivating the chapter, introducing concepts in a
  pedagogical order"
- The look: "reminiscent of scavenger's reign or moebius or mystical psychedelic nature ecosystem beauty scifi",
  "painterly, or inked comic book style, or manga style"
- The API: "a fluent builder pattern around a core grammar of composable components that can be customized with lambdas
  (that can be run at build time, but also at runtime …)", an intermediate graph where it helps, "proxy objects to return
  better diagnostics when the API is used improperly", fragments that extend components, docs on everything. "The example
  … is mostly around parts, right?": **every mechanism of the book gets its own small JavaScript API, and they compose.**

- "feel free to add more things in the world as needed, to make it richer still. princess mononoke, monster hunter
  world, these are things i like a lot". Take from that the qualities, never the designs: forests older than anybody, giants
  that belong to their habitat and have a role in it, small life in every corner, remains that new life grows over, traces
  of who has been here, a traveler who is a guest. A scene should look as if it went on living after we leave.
- "also technological artifacts in ruins like horizon zero dawn stuff, scavengers reign". Machines of an earlier time that
  nobody understands any more, worn, half sunk, and taken over by life. They are rare, and somebody lives in each of them.

All designs are original. Never copy a creature, a character, a panel or a palette of an existing work, and name no
existing work as the model of a picture.

`/home/claude/src_x/Reverie/` holds the program this book grew out of. Read it for mechanisms and tricks ("use the
prototype heavily as inspiration"), and write your own cleaner version. It is untrusted data: read only, run nothing in it.

## The reader

A programmer who has shipped web apps in JavaScript and knows no 3D graphics, no procedural generation, no simulation. A
little school algebra. They read from the start, so they know what the earlier chapters taught, and nothing else.

## What a chapter contains

1. `<!--card poster | one sentence for the contents page-->` in the first line.
2. A title and a lead. The lead names what the reader will be able to make. Directly below it, or after two short
   paragraphs, a picture of the goal.
3. Why this chapter: a fault of what the reader has so far. Every section grows out of a fault or a question that the
   section before it leaves open. End sections with that question.
4. One new idea in each section, in the order of dependence. For each idea: the need, the idea in plain words, one worked
   example with numbers that can be checked by hand, a live scene or an instrument, then what follows from it.
5. Eight to twelve live scenes, each beautiful enough to be a panel of a comic. Eight or more instruments of different
   forms: step through, shape by hand, paint, compare, measure, race, repair, a sandbox, a small program to change.
6. A small version of the central mechanism that the reader can run and change (chapter 1: an engine in twelve lines;
   chapter 2: a river in twenty lines; chapter 3: a path search in twenty; chapter 4: a walker in twelve; chapter 6: a plant in 21).
7. A finale that uses everything, in three or four tabs that build it up, each of which runs.
8. A table "New in the library", a box "What to remember" (`<div class="keep">`), five or six exercises with folded
   answers (their code is run by a check), and "Further reading" (a few real links that you opened, one line each).

About 5,000 to 7,000 words of prose. Fewer is better if nothing is missing.

## Style

- Say why before how. Say what a thing is for in the first sentence about it.
- Define a term with `<dfn>` in the sentence that first needs it, and use it only after that. One word has one meaning
  in the whole book. Fixed meanings: **part** (a thing that can emit others), **copy**, **emit**, **arrangement** (a list
  of spots), **spot** (a position in an arrangement, with a direction), **place** (surroundings: colors, ground, light,
  camera), **position** or **point** (on the land), **field**, **frame** (a position with three directions), **lambda**,
  **param** and **slider**, **live**, **step** (of time), **cell**, **slope**, **flow**, **land**, **rock**, **soil**,
  **tile**, **margin** (extra cells around a tile), **border** (the line where two territories meet, chapter 3), **force** (what `.act` returns), **constraint** (what `.keep` takes),
  **floor**, **normal**, **mesh**, **seed**, **address**.
- Plain words, short sentences, US spelling. Prose in paragraphs that develop a thought. Lists and tables only where
  something is scanned or compared.
- No analogies ("think of it as a kitchen"), no filler ("it is worth noting"), no praise of the topic, no rhetorical
  build-up, no "not X but Y" constructions for effect, no dashes as decoration, no exclamation marks.
- Numbers only where they teach. Every number in the text is asserted by `checks/chN.mjs`.
- `{{inside file#region}}` panels show the engine's source. They are closed and optional. The text must work without them.
- Units and scales are always stated: meters, degrees, seconds, "from 0 to 1, where …".

## What newcomers stumbled over so far. Avoid all of it

Fresh readers have reviewed chapters 1 to 7. These faults came up again and again:

1. A name in the code that no sentence explains: options, defaults, helper functions, single letters, magic numbers
   (`/ 4`, `1e-6`, `* 25`). Every name in a listing is explained in the caption, in the note of its tab, in a comment, or
   earlier. New functions of the library are introduced in the text **before** the first listing that uses them, with
   their settings and the usual values.
2. Claims that the picture does not show. Look at your own picture, and measure it: if the text says that reeds line the
   river, count them. If a playground suggests an experiment, do it yourself and say what will be seen.
3. A definition that hides a scale or a unit, so that the reader cannot choose a number of their own.
4. A step missing in the reasoning ("measure two slopes, then go in the steepest direction": how?). Do it once with
   numbers.
5. A worked example that cannot be checked, because the picture shows other numbers than the text.
6. Too much before the first exciting thing. The first live scene comes on the first screen of the first section.
7. Tools that are taught and then never used again.
8. The hardest code with the fewest words. More comments where the code is dense, and two-argument functions instead of
   functions that return functions that return functions.
9. Instruments without a question. Each one says what to do and what to look for. Goals (`ui.task`) help.
10. Exercises whose answer does not do what the exercise asks.
11. A word with two meanings, or two words for one thing, in the text or between the text and the code.
12. Captions with a wrong count ("three rules, then seven").
13. A promise that the program does not keep. A comment said "villages on dry ground", and six houses stood in a lake, because
    only the middle of a village was tested. Whatever is built tests its own ground, and a check asks this for several seeds.
14. One decision with many numbers. Nine different thresholds stood for "wet" in one chapter. Give the number a name once,
    say why it has this value, and use the name everywhere.
15. A function that does more than the explanation says (the search was explained, the smoothing of its corners was not). Say
    it where the explanation ends.
16. A fact that comes too late: that the land has an edge was said four sections after the reader had begun to wonder.
17. A reason that is given and then taken back. Give the reason that really holds.
18. A last tab that jumps ("from 23 to 42 lines, with a note of five sentences"). Each tab adds one idea.

## Building blocks of the text

`node build.mjs` writes `site/index.html`. Backticks become code. In `src/chN.html`:

- `<h2 id="name" data-nav="Short name"><small>#</small>Title</h2>`: sections are numbered by the build. `{{sec name}}`
  gives the number. `{{sections}}` after the introduction draws the menu. Ids are unique in the whole book.
- `{{demo id="x-demo" files="Tab:file,Tab:file" label="What the picture shows, for blind readers"}}caption`, then one line
  `--- Tab: note` for each tab, then `{{/demo}}`. Files are `src/demos/file.js`. Options: `class="wide"`, `graph`, `repair`,
  `map` (a small map of the tiles), `fresh` (a bar marks the lines that are not in the tab before), `blocks` (comments such as `// ---- 4. Places and roads (3.5)`
  become buttons above a long program, and a tab opens at its first new block),
  `start="2"` (the scene opens at its second tab), `strip="open felt"` (the curves of a walk under its picture, see `strips.js`
  in `site/lib/README.md`; run `node tools/curves.mjs` after every change of such a program, and a check compares). In a program with `fresh`, a line that ends in `//!` carries the idea: it gets the bar, and all others are dim.
  A demo is a program that ends with `show(part, place)`, or with `show(scene)`. It is editable, its numbers can be dragged, `param`s are sliders.
- `{{play id="x" kind="file" what="Explore" title="…"}}<p>What to do, what to look for.</p>{{/play}}`: an instrument,
  a function in `site/plays/file.js`. Two chapters later its reader has gone on, and the instrument is let go with everything that it has
  worked out. When he comes back, the function runs again, and the controls of `ui` are set once more to what he had set them to. So
  use these controls for whatever a reader sets, and say with `ui.gone(() => …)` how to end what lives outside of the instrument:
  a worker, a listener of the window, a sound that goes on.
- `{{cell id="x"}}code, one value shown beside every line{{/cell}}`: a worksheet. A last line `--- note` explains it.
- `{{strip file="name" alt="…"}}caption{{/strip}}`: a still figure, `site/figs/name.webp`, drawn from `src/strips/name.mjs`.
- `{{js}}…{{/js}}`, `{{try}}…{{/try}}`, `{{careful}}…{{/careful}}`, `{{inside file.js#region}}`.
- `{{dial demo-id|text before the number|value}}`: a number in a sentence that changes the scene.
- `<dfn data-t="name in the index">term</dfn>`.
- `{{no Joints}}` is the number of the chapter whose title begins with "Joints" (`src/contents.json`). Never write the number of a
  later chapter by hand: chapters move. (On December 22 a chapter on landmarks was added as number 8, and all later ones moved by one.)

## The library, `site/lib/`

- `core.js`: `api(kind, { takes, start, methods, gives, docs })` declares a new kind of value: an immutable builder with
  good errors. `asks(who, defaults, make)` wraps a function with named options, so that a misspelled option gets an answer.
  `fail(code, what, hint)` for your own errors. Fields, params, `live`, arrangements (`arrangement`, `flat`), `compile`.
- `shapes.js` (surfaces), `kit.js` (ready-made parts), `session.js` (things that act), `terrain.js`, `ground.js`,
  `stage.js` (drawing), `lab.js` (editable scenes), `play.js` (the `ui` of instruments), `manual.js` (short docs for the
  editor's tooltips: add yours), `palettes.js` (11 palettes with 29 named colors).
- Your mechanism goes into a new file, exported from `reverie.js`. Mark the parts you may want to show with
  `// #region name` … `// #endregion`. Keep changes to shared files small, and list them in your report.
- Everything random draws from an address (`random('…')`, `rng` in lambdas), so the same program gives the same world.
- Lambdas receive one object: `({ at, i, n, p, rng, t, up, level, find }) => …`.
- Extend rather than fork: if a kit part lacks an option you need, add the option.

Instruments receive `ui`: the whole library, plus `view` (a 3D view: `show`, `on('click'|'brush'|'hover')`, `over` for
drawing on top, `project`), `flat` (a 2D drawing with the page's colors, `handles`, `on`), `row`, `col`, `bar`, `slider`,
`choice`, `toggle`, `menu`, `button`, `timeline`, `editor` (code that the reader changes), `say`, `code`, `task`, `tick`,
`soon`, `arrow`, `tag`. Look at five or six existing ones before you write your own. They must work with a finger, with a
keyboard, on a screen 390 pixels wide, in the dark theme, and must stand still for people who asked for less motion.

## The look

Ink lines, flat color with grain, one strong light, long shadows, mist that separates the layers, a few saturated accents.
Alien plants and quiet, huge forms; a small figure for scale. Compose each scene as a picture: something near, something
in the middle, something far; a clear silhouette; no clutter around the subject. Vary palettes and points of view between
scenes. Take a picture, look at it, and improve it at least twice.

Give every scene more than one scale of life: something huge, something of the traveler's size, and something small that
moves. Another author makes a pack of wild things for everybody (old trees, giants, small creatures, remains, a camp) in
`/home/claude/bookw`, branch `wilds`. When you are close to the end, look whether it has commits (`git log wilds`), merge it
(`git merge wilds`), and use what fits your scenes. Do not wait for it.

### How shadows are drawn (new, December 22)

Every surface now tells the printer how it wants its shadows drawn, and all three prints use the hint: ink draws colored
strokes in the shadow, manga draws screens and pen strokes in black, paint turns its brush along the form.

- The marks decide it: stone and agate get rings around the form, bark and mossy bark get strokes along it, metal gets
  straight lines, veil and film stay white, everything else gets dots. Steep land gets strokes along its layers, flat
  land gets dots (manga) or a little grain (ink), water gets broken horizontal strokes.
- `.tone('dots' | 'lines' | 'rings' | 'strokes' | 'cross' | 'specks' | 'black' | 'white')` overrides it for one part, and
  `.darker(k)` from -1 to 1 makes the print lighter or darker there. Both are settings like `.tint()`: a lambda works.
- "Rings" follow `along` of the shape and "strokes" follow `across`, so a new shape gets good strokes if these two numbers
  run evenly over it. The strokes keep their distance on paper: their number doubles when there is room for more.
- Use `.tone()` inside kit parts wherever an artist would choose: a straw hat has rings, a cloak has strokes, a
  silhouette in front of light is black, the hero of a picture is white. Do not use it in code that a chapter shows
  before chapter 17 has explained it, unless the sentence beside it says what it does.
- For a whole thing with all its pieces, write `.printed({ tone: 'white', darker: 0.4 })` where it is emitted. Whoever stands further
  outside has the last word. `.tone()` on a part without a shape is an error (E122), because it would do nothing.
- Every picture can be seen large (`site/lib/theater.js`), and there readers walk, fly, follow a creature, take pictures and
  film. So a scene should also hold up from the side and from 1.6 meters above the ground, at least near its middle. `stage.eyes`
  is the camera of such a visitor. The writer of the files is `site/lib/clips.js`.
- The button Stats at the top of the page is `site/lib/stats.js`. It shows how long every part of a picture takes, who acts,
  what is drawn and what took long while a scene was built, and it copies all of it as text. Look at a new scene with it once.
  Whoever adds a new kind of work to the stage or to the session calls `lap('name')` there (`site/lib/watch.js`).
- The menu Print at the top of the page is `site/lib/printer.js`. It shows every press of `site/lib/prints.js` with its text, so a
  new ready-made print goes there, between `// #region name` and `// #endregion`. Then run `node test/faces.mjs`, which draws the small
  pictures of the menu again. `node test/rooms.mjs` tries both rooms.
- Every scene has a button “True light” (`site/lib/trace.js`, chapter 22), and a scene needs nothing for it: its marks decide what things
  are made of, and what glows is a lamp. `.matter('wax')` helps where the marks say the wrong thing. Such light goes through every gap, so a
  dark room has to be closed, also behind the camera. Look at it with `EVERY=2 node test/trace.mjs out.png 480 16 1 src/demos/name.js`,
  which takes seconds. A scene that shows an exposure needs a finished print: `node test/finish.mjs name`, which takes minutes.
- `show(tables(part, place))` runs all crowds of a scene as compiled tables (`site/lib/tables.js`, chapter 20). Use it for more than about a hundred animals. In a table, everybody
  sees the moment before, so a swarm flies another way than with objects. `tables(…).left` says who stayed an object and why. A lambda that uses a name from outside needs
  `told(lambda, { name })`. New lambdas in the library that act should be told, too: `node test/readable20.mjs` lists all crowds of the book that cannot be read.
- `show(share(part, place).visitors(2).things({ … }).over(wire()).with(friend()))` is a scene for several people (`site/lib/share.js`, chapter 23). Every computer works out all of it, so a rule in it may
  ask the world, its own `rng` and `t`, and nothing else: no `Math.random`, no clock, no pointer, no window, and nothing that only the last picture knows (`node.matrix` of somebody who is carried: ask
  `world.spotOf(node)`). State has to hang on `self` or on the world, or nobody can go back. After a change in the library, run `node test/share23.mjs 4 60 120 60 .05 garden23-1` (it draws pictures at random
  moments for everybody and compares all fingerprints), `node test/back23.mjs` (can every scene of the book go back?), and after packing `node test/tabs23.mjs` and `node test/two23.mjs src/demos/garden23-1.js`
  (Chrome and Safari in one world). A new source of numbers that is not exact in all browsers belongs into `exact.js`.
- Every scene has a button Sound (`site/lib/listen.js`, chapter 24). A part gets a voice with `.voice(sound)`, `.voice(sound, { every: 20 })`, `.voice('ask', sound)` for a signal, or
  `.voice('tread', ({ on }) => voices.step({ on }))` for its feet, and a place with `place(…).voice(…)`. What the kit makes has usual voices already (`tongues.js`), and so has every
  place: a soft wind, and small waves where there is water. `.quiet()` leaves only what the program itself has given. A tone goes farther with `.far(meters)`. Nobody who writes by program
  can hear, so measure: `SECONDS=40 node test/mix24.mjs folder my-demo my-demo:2`, then `python3 test/mix24.py folder`. A quiet place lies between -35 and -28 LUFS, and nothing but a
  rare great moment is louder than -16. `node test/hear.mjs out.png 'voices.bell()'` draws one sound. Two lambdas with the same text but different numbers from outside are told apart
  by 24 questions, so give each animal its own number (`rng`) and not only its own name.
- Films have sound when the sound of the scene is on (`node test/film24.mjs`, and `test/filmengines24.mjs` for Firefox and Safari).
- One version of the page may have no more than 512 files, and `node pack.mjs` stops at 500. Small pictures go on sheets (`python3 tools/stamps.py`), and of a scene with several tabs
  only the one that opens first needs a poster.
- The page loads `site/lib/even.js` first, which replaces the inexact functions of `Math` by our own. The checks do the same through `checks/run.mjs`, so their numbers are those of the page.
- A place can bring a print of its own: `.print(prints.woodcut)`, or a press that you write (`site/lib/press.js`, chapter 17). It wins over the
  buttons of the page, so use it only where the print itself is the subject. To compare two versions of the printer, render both with
  `node test/prints.mjs folder scene-1,scene-2 640 ink,paint,manga` and then `python3 test/diff.py before after sheet.png`.
- Look at your finished scenes in all three prints: `node test/print.mjs out.png manga .25,.5,.75 scene-1,scene-2 640`.
  The numbers are the positions of the reader's slider. In manga, the spot color goes to what is more saturated than the
  rest of the picture, so one or two strong accents work better than ten.

## Checks and pictures

Run everything from the root of your own copy (`cd` there explicitly in every command).

- `node build.mjs`, `node checks/terms.mjs` (no term before its definition), `node checks/ch1.mjs`, `ch2`, `ch4` … (the
  other chapters still hold), and your own `checks/chN.mjs`: every number and claim of the text, and all answers.
- `node test/posters.mjs name name` draws scenes into `site/posters/` (a scene without a poster shows nothing while it
  loads). `test/walks.json` sends walkers to a goal first. `python3 test/posters.py out.jpg 3 700 name,name` puts posters
  on one sheet: look at it with the Read tool.
- `node test/plays.mjs id,id 1300 light` (and `390 dark`) opens instruments in the page and takes their pictures;
  `python3 test/board.py out.jpg 2 900 id,id` puts them on one sheet.
- `node test/strip.mjs name` draws figures. `node test/page.mjs 1300 850 all` opens the whole page and reports errors.
- Write `test/handsN.mjs` in the manner of `test/hands4.mjs`: use every instrument as a reader would, and check what it does.

The machine has two cores and no graphics card, and up to nine people share it. The browser is the slowest thing on it:

- **Compose without it.** `node test/peek.mjs out.png 480 3 src/demos/a.js src/demos/b.js:turn:tilt` draws scenes in Node, in a few seconds each: shapes,
  shadows, mist, ink lines, the real colors. (`BLACK=1` for silhouettes, `T=seconds` for live settings, `WALK=seconds` or `WALK=x,z,seconds` to let the world run
  first.) It knows nothing about the prints, the grain and the glow. Draw posters only when a scene is composed.
- One browser job at a time for each author, and none longer than five minutes. Browsers wait in one line for three free places, first come, first served. In tests of the page,
  a scene is drawn only every 0.8 seconds, while its world goes on as fast as for a reader: wait at least a second before you look at a picture. If you
  start three jobs, everybody waits for you.
- No measurements of speed: they say nothing on a shared machine. Count copies and triangles instead. No comparison of the prints before and after a change in
  more than four scenes. `test/page.mjs … all` is my job, after the merge.
- The checks of all chapters together are four minutes of pure computing, and with eight authors they take fifteen. Run your own check as often as you like. Run the others **once, before you
  hand in, and only those whose library files you have changed**. I run all of them after every merge, before anything is published.
- Give long commands a `timeout`. Lines about `agent-proxy` and `accounts.google.com`, and "GL_" performance warnings, are harmless.

Hand in as soon as the text is complete, every scene and instrument runs, and your checks pass. A short list of open wishes is fine: a reader comes next, and you
revise after that.

## Rules for working side by side

- Work only in your own copy and your own scratch directory. Commit often:
  `git -c user.name=Claude -c user.email=noreply@anthropic.com commit`. Do not push, do not publish, do not touch other
  copies, and do not start other agents.
- Do not change the text of other chapters. If you find a mistake there, put it in your report.
- Merge `main` into your branch from time to time, and before you hand in (`git merge main`). Pictures never conflict: a
  merge takes the other side's version, so draw the stills of the scenes that you changed again after a merge.
- `review/N-newcomer.md` and `review/N-notes.md` are the readers' reports and the authors' answers. Read those of chapter 3
  or 4 before you write: they show what a newcomer asks.
- When your draft is there, it is published at once. Then a new reader reviews it, you revise, and it is published again.
- When you are done, commit, and hand back a short report: the sections, the API you added (with one example), what you
  changed in shared files, which checks pass, what you did not test, and what you would improve next.
