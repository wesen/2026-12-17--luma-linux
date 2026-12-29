# Handoff: Ninety-Nine, the horror world

> **This page is how it began, on 28 December 2026.** Since then the valley has become white, all ten districts are composed, and the night has an end. Sections 3 and 6 describe what had to be done at that time. Whoever goes on from here reads [`worlds/nine/VALLEY.md`](../worlds/nine/VALLEY.md) (how to build in the valley, and what to check), [`plan.md`](../worlds/nine/plan.md) (what every district is about) and [`log.md`](../worlds/nine/log.md) (what we have learned).

*For the coding agent who takes it over. Written on 28 December 2026. Everything here has been tried out, unless it says otherwise.*

**Your job:** make this world look like the picture below, everywhere, so that one can walk through it with the glasses. You are its art director. Small language models with professions do most of the building, each in a copy of their own. You write briefs, look at their pictures, decide, and build only what they cannot.

## 1. The picture

![Eight people in ordinary clothes, black on white, and with most of them one measure is very wrong](../worlds/nine/pictures/favourites.jpg)

The owner of this world has said about it, word for word:

- "This is my favourite aesthetic", about exactly these eight figures.
- "but the white should be whiter, i don't like beige"
- "just distorted figures, people with very long limbs, etc..."
- "only red color if at all, or yellow. and more sparse"
- "oh i like the minimalist look too"
- "you can use spirals in other ways too, and tentacular creatures, and just the oddness of plants and trees and animals like birds or so"
- "don't worry too much about the strangers and story at this point"
- "not the blue text, it's not fitting", about the signs in the glasses. They are black on white strips now (`PRINTED` in `worlds/luma/board.ts`).

What follows from this stands in ten short laws at the top of [`worlds/nine/README.md`](../worlds/nine/README.md). Read that page completely. The most important ones: at least half of every picture is empty, the paper is #ffffff, a figure is one black shape, and **one measure is wrong, and it is very wrong.** Nobody attacks, screams or bleeds.

## 2. What is there

After a hundred years a thing gets a soul, so people throw it away in the ninety-ninth. This is the valley where they threw it: a mountain village at night, in the rain. Each night is a number, and grows from it.

- **A body whose every measure is a number** (`figure.js`): arms with six elbows, legs as high as a house, somebody folded into a suitcase.
- **79 things, plants and houses, and nine operations** that make somebody of them: `haired(chest())`. All of them are drawn in `worlds/nine/pictures/`.
- **35 small places,** each one thing with one wrong detail:

![All 35 small places of the game](pictures/ninety-nine/small-places.jpg)

- **Ten districts** (`site/lib/regions/`): The Last Stop, Black Fields, Combed Wood, the Village, the Throat, the Red Gates, the Heap in the middle, the School, the Thousand Who Wait, and Dry River.

**What does not work yet.** The two who fish and the one at the upper window (`longones.js`), two of the eight favourites, are used nowhere in the valley. What should happen inside the School does not run. The glasses have walking, lamp, map and journal, but not the train, the parade in the red hour, or anything else that the game's own page tells. The makers' own lists of what is unfinished are in `nine/papers/A.md` to `J.md`.

## 3. First of all: the valley is black. Make it white

At night, almost everything in the valley is black with white outlines. That is the opposite of the picture. It is worse in the glasses: there, black is transparent, so one sees one's own room.

Two lines change it. The first one tells the look that the paper is always white. The second one keeps it from telling everybody that it is day, because then they all fall asleep. They are in `worlds/nine/white.patch`:

![Above: the queue, the wardrobe and the ladder at night, as the game is today. Below: the same places with the patch](pictures/ninety-nine/black-and-white.jpg)

**What you have to decide after that.** Until now the rule was: by lamplight it is a thing, and in the dark it is somebody. In a white night, the lantern has nothing to do. One idea is that things are things while one looks at them, and somebody as soon as one looks away. The far hills are flat grey (`near: '#d8d8d7'` in `ninetynine.js`), and perhaps one thin line is enough for them. I have only seen this on a screen, not with the glasses. Black figures will be holes there, through which one sees the real room. In a dark room that should be right. Ask the owner to look.

## 4. Set it up

You need Node 24, `pnpm`, Chrome, ImageMagick, `bwrap`, Python 3, the archive `worlds-workspace.zip` (ask the owner), and `pi` with a model that can see pictures. Do not put the copy below `/tmp`: the artists get a `/tmp` of their own, and yours would vanish.

```sh
git switch -c ninety-nine
cd worlds && pnpm install
nine/unpack.sh ~/Downloads/worlds-workspace.zip              # the game goes to nine/game, and its paper becomes white
git -C .. apply worlds/nine/white.patch                      # the white night, see above
git add nine/game nine/papers && git commit -m "The game Ninety-Nine, on white paper"      # artists only get what is committed
node studio/desk.mjs import nine/studio.json                 # six personas, four projects, eight tasks
node studio/desk.mjs serve 8300 --plan nine/plan.md          # your page: pictures, people, briefs, verdicts, tasks. Leave it running. 8299 is the first studio
```

## 5. Three ways to look

| What | How | Takes |
| --- | --- | --- |
| **A drawing,** without a browser. This is where nearly all work happens. | `node studio/ink.mjs ../tmp/try nine/scenes/favourites.js`, or `--thing "eyed(lantern())"`, `--place pillow`, `--list` | 1 to 2 seconds a picture |
| **The valley,** in a real browser | once `node build.mjs`, after each change `python3 collection/import.py --nine`, then `node studio/night.mjs ../tmp/night 2 --hour 22 queue:9 wardrobe:5`. `--names` lists all places | 15 seconds, and 5 for each picture |
| **The valley, on another computer** | once `studio/far.sh setup`, then the same call behind `studio/far.sh`: `studio/far.sh studio/night.mjs ../tmp/night 2 --hour 22 queue:9`. Several can run at once, and this computer stays cool | 11 pictures in 40 seconds, in four groups |
| **The glasses** | `pnpm collection` once, then `./luma.sh --ninety-nine=night-2`, with `--sim` for a simulated head (see the main README) | |

## 6. Direct

```sh
MODEL=provider/model:medium studio/crew.sh start tailor ../docs/briefs/nine-tailor.md      # in the background. It ends with a report
studio/crew.sh state                                          # who is at work
studio/crew.sh notes tailor my-notes.md                       # the same one goes on, with your directions
node studio/desk.mjs say tailor 3 --verdict "..." --next "..."        # your verdict about a round, for the page
studio/crew.sh take tailor                                    # their work comes into your copy
node studio/desk.mjs decide tailor taken "..."
```

Four briefs are ready, for four people who know how to look: a **tailor** who sees at once which measure is wrong, a **watchman** in a closed school, a **photographer** of groups, and somebody who **clears the houses** of the dead (`docs/briefs/nine-*.md`). I started three of them for a few minutes, to test all this, and then stopped them. The photographer (deepseek-4.1-flash, low thinking) had one round:

![Rows of people in uniform on white paper. One turns the head](pictures/ninety-nine/first-round.jpg)

The watchman (glm-5.3-flash, high thinking) had a corridor with five satchels, "and the sixth thing is not a satchel":

![A corridor of a few lines, and a head with long hair that hangs between satchels](pictures/ninety-nine/school.jpg)

Go on from both: `nine/scenes/thousand.js` and `nine/scenes/school.js`. In the second one, the picture at the clock is empty, and the doors look like noise.

**What I have learned about directing them** (all of it, with the experiments, in [`art-director-playbook.md`](art-director-playbook.md)):

1. Look at the pictures before you read the report. Some models describe what they wanted, not what is there.
2. Give somebody a life, not a style. Whoever has counted satchels for eleven years knows what to draw.
3. Say what one should feel, and what must not happen. Leave out cameras, angles and percentages. One artist got lost in them for half an hour.
4. A brief must be possible. Try the hardest sentence in it yourself first.
5. If two of them make the same mistake, the page or the tool is wrong, not they.
6. Low or medium thinking is enough. More made them slower, not better.

## 7. From a drawing into the valley

I have read how this works, but I have not done it yet. A scene is made of the same parts as the game, so `make` can move as it is.

1. A new file in `nine/game/site/lib/`, in the form of `lone.js`: `{ still: () => part, moves: c => part, room, high, views }`. `still` is always there. `moves` is what happens when somebody is awake: `wake(c, [x, y, z]) > .5`.
2. Add it to `SCENES` in `found.js`.
3. Say in `PLACE` in `finds.js` in which districts it stands, and how much room it needs.
4. Give it a name and two sentences in `smallwords.js`.

Begin with the two who fish, in Dry River. They are one of the favourites, and they are missing.

## 8. Rules of the house

- **Every picture on the page gets words:** what it shows, why it was made, who made it, your verdict, and what follows from it.
- **Nothing may stick to the display.** Scratches, the grain of the paper, the darkness that closes in from the edges, panels and drawn sounds are fixed to the picture in the game. In the glasses they stick to one's eyes. Each of them gets a place in the world, or goes.
- **Looks first, speed later** (`AGENTS.md`).
- **At most three artists at once,** with `nice -n 10`. This computer has switched itself off from heat once.
- **Commit often, and push only when the owner asks.** Save what you change in their words, and show it to them early.
- The guidebook for artists (`docs/art-directors-guidebook.md`) belongs to the other world, which is lush and full of colour. Its rules about looking hold here too. Its rules about filling a place do not.

## 9. Begin like this

1. Set it up, and look at the valley at `--hour 22`, before and after the patch.
2. Show the owner the white valley with the glasses, and settle section 3.
3. Bring the two who fish into Dry River yourself. Then you know the way that every drawing has to take.
4. Let the tailor and the watchman work. Judge them by the picture on top.
5. Take one district after the other. A district is done when you can say in one sentence what one remembers of it.
