# The art director's playbook

*How to let persona agents do design work, and how to direct them*

This book is for whoever directs. The artists have [a guidebook of their own](art-directors-guidebook.md), and they never see this one. It holds what we have tried with them, what came of it, and what we do now because of it. Where something is only a guess, it says so.

**Contents:** [1. What this is about](#1-what-this-is-about) · [2. What we know so far](#2-what-we-know-so-far) · [3. Before anybody starts](#3-before-anybody-starts) · [4. The persona](#4-the-persona) · [5. The brief](#5-the-brief) · [6. The starting point](#6-the-starting-point) · [7. The tools](#7-the-tools) · [8. Looking at the work](#8-looking-at-the-work) · [9. Notes](#9-notes) · [10. Taking the work over](#10-taking-the-work-over) · [11. Running them](#11-running-them) · [12. The experiments](#12-the-experiments) · [13. What we do not know](#13-what-we-do-not-know)

---

## 1. What this is about

The artists are language models that can look at pictures. Each of them gets a profession, a brief, tools, and a copy of the project. They work alone for ten to forty minutes, and then they hand in changed files, pictures and a report.

The director does five things, and leaves everything else to them:

1. Say what a place should feel like, and what one should remember of it.
2. Prepare the start: a brief, a picture to aim for, a draft, and tools that answer quickly.
3. Look at the pictures, and say what is wrong with them.
4. Decide what goes into the world.
5. Change the brief, the tools or the guidebook, so that the same fault does not come back.

The fifth one is the most important. **If two artists make the same mistake, it is ours.**

## 2. What we know so far

Three personas worked on three tasks. Then three new ones got the same tasks, word for word, with a better guidebook, better tools, and a world in which plants grow by themselves.

![The first pass](pictures/playbook/first-pass.jpg)

*The first pass. From top to bottom: a clearing in the forest, an evening among large bones, mist on a pond.*

![The second pass](pictures/playbook/second-pass.jpg)

*The second pass, with the same three tasks.*

| | First pass | Second pass |
| --- | --- | --- |
| Evening | bare blue ground | glowing ribs behind dark leaves, mirrored in a pool |
| Clearing | trunks that hang in the air, a bare lawn | a deep, lush forest, but everything is equally bright |
| Mist | nobody could see it | a white sheet with an edge |

What we learn from it:

- **They are good at craft and at following a rule.** Everything that we could say as a rule with a number, they did.
- **They need something to aim for.** In the first pass they had rules only, and they stopped as soon as nothing was wrong. In the second pass they had six pictures of full places, and they went on.
- **They find what they have put there, and forget that nobody else will.** One wrote that a hat was "visible small at the trail's left edge". That was true. It was a flat disc in the color of the grass, 50 points wide, and whoever does not know about it walks past. They noted this weakness themselves, and handed it in all the same.
- **They are honest about weaknesses when we ask for them.** "The lit back wall takes a big share of the frame, so the eye goes to stone, not bones." This was exactly right. So their report is a good list for the next round. It is no reason for them to begin one.
- **They cannot invent what the engine lacks.** The clearing stayed bright because there was no word for the shade below crowns. No brief could have changed that.

We changed several things at once between the two passes, so we do not know which of them helped most. That is why we now change one thing at a time ([part 12](#12-the-experiments)).

## 3. Before anybody starts

**Try the sentence on the bare land.** Take the sentence of the place literally, change one or two numbers of the land, and take one picture. This takes ten minutes, and it can save a whole team. We had written a brief for "Thirty Doors" that asked for another night. Three nights came, and none of them helped, because the tower stood in front of cliffs. Then we took the cliffs away. After that we looked at the Opal Shallows, "Knee-deep to the horizon", which was a meadow, and set its floor under water. Both times the best picture of the chapter was there before any artist had begun.

![Left before, right after](pictures/guidebook/land-says-it.jpg)

**Read everything that has already been written about the place.** Before you invent something, look at what is there: the notes along the way, the texts of the guide, the names of the chapters. The best ideas of the last days were not new. Our own first note says "Come after us", another one says "as if somebody was missing", and the text of the camp speaks of four blankets, "three of them have been slept in". Nobody had put a blanket there. We only had to read all three in one go to know how the walk ends. It was the same with the tall one that puts out the lamp. The guide had always said: "It cannot bear lights. It does not hate them. They hurt it." Now it stands before a house full of light, and one understands it.

**If you do not know what you want, ask for sketches.** Three rough ideas, as different as possible, one of them too much on purpose, and no finished place. This took ten minutes. Then put them next to each other, with the same views above each other. You will see which one you like. But look for something else as well: *what is the same in all three?* That is what nobody has questioned, neither the artist nor you.

![Three nights for the same place](pictures/playbook/three-nights.jpg)

*Green, ember and ink. In all three, pale cliffs are the largest thing. Our brief had asked for another light, so nobody touched the land.*

**Draw what you want to see.** This takes five minutes, and it tests the brief before an artist does. While we painted the light for the clearing, we noticed that the engine cannot do it. Without the drawing, somebody would have lost an hour.

![The clearing, as we want it](pictures/playbook/paint-over-clearing.jpg)

*Our drawing of the clearing: dark at the sides, and one thing in the light. When we had painted it, we knew that a programmer has to go first.*

**Then look at your own drawing, because it gets built with all of its faults.** Our first drawing of the mist floated more than a meter above the pond. We saw that in time. In the second one, the strokes on the water were as straight as a ruler. We did not mind, and so the programmer built them as straight as a ruler. The first drawing of the terraces had walls that floated in front of the flowers. We threw it away and looked for a better place to draw on.

![The terraces, as we want them](pictures/playbook/paint-over-terraces.jpg)

*A drawing is good if one understands it in two seconds. This one also told us again that something is missing: there are no walls of dry stone in our library.*

**Ask of each task:**
- Is it one place, with one thing to remember? About a hundred meters of the way is right.
- Can it be done in one file?
- Can it be done with the words that there are? If not, a programmer goes first.
- How will I judge it? If you cannot name the pictures, the brief is not ready.

**Which model for what?** This is what we have seen so far, from three pairs and some single tasks:

| | deepseek-4.1-flash | glm-5.3-flash |
| --- | --- | --- |
| Rough ideas | sound, close to each other | bold, far apart, with a story in each |
| Finishing a place | strong: it throws things away | gets lost in the details of one idea |
| Building something that one has to see | reliable. It notices when nothing is there. | not to be trusted. It describes what it wanted to build. |
| Colour | careful | brave |
| Looking at its own pictures | mostly right | it sees what it has built, and not what is there. This has happened twice. |

So glm draws, and deepseek builds. For building, medium thinking has been enough so far. And whatever anybody says about their own picture, look at it yourself ([part 8](#8-looking-at-the-work)).

**Artists and programmers get different tasks.** An artist who has to change the engine loses the place out of sight. A programmer who has to compose a place makes something correct.

**Look at the model before you draw it.** We drew a herd with long necks on the pasture, and called it by the name of an animal from our library. That animal is a mossy turtle. The artist put it exactly where our drawing showed it, and from the hill it looked like a row of stones. Five minutes in the catalogue would have shown us the right one.

**Search for a thing before you order it.** In a [brief](briefs/sounds.md) we wrote about "six sounds that do not exist yet", a fire, falling water, drops. An hour later we stumbled over them. The library had a file with a fire, a brook, drops, a shore and rain, built like the real things, with bubbles that close under water. By then the artist had made all six of them anew, out of noise, in eight rounds. Nobody who builds asks whether it exists already. They believe the brief. So before a brief goes out, search the project for each noun in it. It takes a minute.

**Somebody has to order the places in between.** Every artist gets a chapter, and thinks about its middle. Nobody gets the hundred metres between two of them, so they stay bare, and the artists cannot know it, because it is not theirs. Take a picture every 75 metres through the whole walk, and look at all of them at once. We found three bare places like that. One was good as it was, one we could mend ourselves, and one got an artist of its own (experiment 28).

## 4. The persona

A persona is five or six sentences. It says what somebody has done for years, how they look at things, and what they do not know.

> You are a landscape gardener. For twenty years you have laid out parks and meadows for people who walk through them. You know what a path can do: it can hide something, and it can give it away. You think in seasons, in masses of one kind, and in what one sees from a bench. You have never made a game.

- **Choose the profession for the problem.** An evening needs somebody who lights films. A meadow that opens needs somebody who builds parks.
- **Say how they look.** "You squint at everything" is worth more than "you are an expert".
- **Say what they hate.** "Light that comes from nowhere, and shadows that are only black." It keeps faults away that we would otherwise have to list.
- **Say what they do not know.** Then they read the instructions, and tell us where these are unclear.

**What a persona changes, as far as we know:** three visitors looked at the same twelve pictures ([part 8](#8-looking-at-the-work)). One was a botanist, one a child of ten, and one was nobody in particular. Their verdicts were nearly the same. What they *noticed* was not. The botanist said that every plant stands at the same comfortable height, and that nothing wilts. The child said that the path never ends, and that one cannot climb out of the gorge. So choose a persona for what it should notice, and do not expect that it makes somebody better.

**Model and thinking are part of the persona.** Until we looked it up, all of our artists worked at the thinking level "low". We had never chosen that, it was simply the default. `MODEL=lunaroute/deepseek-4.1-flash:high studio/crew.sh start …` chooses both, and the dashboard shows what was really used.

## 5. The brief

A brief fits on one page. Its order is always the same, and all of ours lie in [`briefs/`](briefs/).

| Part | What it says |
| --- | --- |
| **Who you are** | the persona |
| **The place** | the chapter, the meters, what comes before and after, what stands there |
| **Its sentence** | one sentence that says what a visitor should feel. It decides everything that the brief forgot. |
| **Where we are** | what exists, what is right about it, and what has to stay |
| **What I want** | five to eight points, the most important one first |
| **What I do not want** | in one sentence. If you show a picture of it, show one of what you *want* as well. |
| **The pictures** | the same five to eight in every round. They are how you will judge it. If the persona does not work with cameras, they stand in a comment that only the machine reads. |
| **What you decide yourself** | without this, they ask nobody and do nothing |

![A paint-over of the pasture](pictures/playbook/paint-over-pasture.jpg)

*A paint-over: a picture of today, and on it what we want to see. The numbers belong to the points of the brief.*

- **Say what it should look like, and not which number to change.** "It lies in long, thin bands with gaps" and not "set the noise to .3".
- **Give the reason.** "The tufts hide the lower half of the picture." Then they also find the tufts that you have not mentioned.
- **Order the points by weight.** They work from top to bottom, and the last ones may not get done.
- **Show what you want, and not only what you fear.** The only picture in our brief for the mist showed how the one before had failed. Three of its six points were limits: the mirror stays clear, one still sees half of what is behind it, no edge. Two programmers kept all of these limits, and nobody would call their pictures mist. (Before that, this book said that a sentence about a failure is worth three about success. We do not believe this any more.)

**Check whether your brief can be met at all.** A night nurse was to put eleven finds on a beach. Our brief said that a snail shell should fit into a hand, and that it should cover three percent of a picture from two metres away. A shell of this size covers .4 percent. It named eleven places and nine pictures, and four of the places were not in any of these pictures from closer than twelve metres. It asked for waves in the sand, and it forbade touching the land. Somebody else might have shrugged and begun. This model tried to satisfy everything: 170 steps, 374,000 characters of thought, and not one thing on the beach. So before you send a brief off, take each number in it and try it once yourself. And write into every brief that they may contradict you.

**Leave the camera out of it, unless you talk to somebody who works with cameras.** The brief for the moor had 18 poses and went well: it was a cue sheet for a lighting designer, and a list of positions is what this profession works with. The night nurse got eleven, and became a surveyor. A quarter of the thinking went into angles and percentages, and not a sentence of it was about what somebody would pick up after a long night. In the second brief there is no pose and no percentage. The walk stands in a line that only the machine reads (`<!-- poses: … -->`), `round.sh` takes it by itself, and `bend.mjs <name>` bends down to a thing. After five minutes the first four finds lay there. One of them is a lump from the snow: "it has not melted yet".

![The two briefs](pictures/playbook/two-briefs.jpg)

*Above, what the beach looked like after the first brief: as before. Below, the first walk of the same person on the same model, with the second one.*

**Do not ration the looking.** "In one session you can look at no more than 16 pictures" is true, but it is our problem. Whoever reads it begins to save: "I have 13 image views left. Viewing a zoomed label strip would cost 1." Then they calculate what they could have seen. The new frame says: look as often as you like, and a new session begins by itself.

**Write below each picture what it shows.** Our picture of the beach had no caption, and the numbers below it were not those of the brief. The user asked what it was, and the artist had tried to read the numbers with a program for text recognition. Now `crew.sh start` does not begin if a picture has no caption.

**If you do not know what you want, do not draw it. Ask for three different answers.** For the Long White, we only knew that its emptiness should look like a decision. So the [brief](briefs/white.md) asked for three ideas, "each so different from the others that one could tell them apart as small as a stamp", each built roughly in one round. Then the artist decides, and builds one of them.

![Three ideas, and what became of them](pictures/playbook/three-ideas.jpg)

*Top: the three ideas of one photographer. Bottom: the chapter as it is now. The beginning of the second idea and the plain of the third one.*

Two photographers got this brief. Both had the idea of a narrow white gorge, and both dropped it, because as a whole chapter it was wrong. Only when all the ideas lie next to each other, one sees that the beginning of one and the rest of another belong together. That is the work of the director, and nobody else can do it.

## 6. The starting point

- **One file for one artist.** Before, a chapter was spread over four files. Now everything stands in `luma/places/<chapter>.js`, without imports, as plain data. Two artists never write into the same file, and taking over their work means copying it.
- **A page with all words** lies next to it (`luma/places/README.md`). It is shorter than the guidebook, and it begins with a whole example.
- **A draft is allowed to be ugly, but its idea has to be right.** Say which part of it has to stay.
- **Pictures come first** in the list of what to read.
- **Draw what the task is about.** For a view, paint over a picture. For a *rhythm* that does not help, because no single view contains it. For the Opal Shallows we have drawn a score: from left to right the way, how much there is to see at each place, and which colours.

![A score for 400 meters](pictures/playbook/score.jpg)

- **Describe the difficulty, and leave the solution to them.** One of two programmers got a piece of code from us as a beginning, the other one only the words. Both needed about fifteen minutes, and their pictures are equally good. Both found out why our idea was difficult, and each solved it in their own way. This was one pair and one task, so it proves little.

![Today, words only, words and code](pictures/playbook/mist-words-and-code.jpg)

*The pond from three places. Top: before. Middle: the brief with words only. Bottom: the same brief with code.*

## 7. The tools

An agent sees the world only through its tools. What a tool does not say, does not exist for them.

- **Say it in words.** `check.mjs` reads the file and answers in sentences: "'ship' stands at [874, -21] and needs 12.9 meters around it, but the ground there differs by 5.7 meters. Let the floor reach at least 34 meters to the left there." An error message is the cheapest teacher that we have.
- **Measure what they cannot see.** `look.mjs` counts bare ground, near and far, and the colors of a picture. For single things there is `--find`.
- **Order a tool by its commands.** One brief said only which commands we were going to run, and what they should answer. After nine minutes there were three tools, and all of them were right at the first try.
- **One command for one round.** Each step between "I have changed something" and "I see it" costs rounds.
- **Pictures are rare.** Our provider allows 16 in one session. So they look at sheets with several pictures, and the most important sheet is this round next to the one before.

## 8. Looking at the work

**Look before you read.** Open the sheet, and write down what you see. Then read what they say about it. The other way round, you see what they believe. We have broken this rule already. We read about "strong clear reflection patches and visible blue ribbons", and then we saw a pond that was slightly bluer than before.

**Look at it in its full size before you say that something is not there.** We wrote that the hat was not in the picture, and we told it to others. It was there. We had looked at a sheet on which each picture was as large as a matchbox. A sheet is for comparing, and a single picture is for judging.

**Measure what somebody says that they see.** A set builder on glm-5.3-flash wrote: "The leaves now overlap into one ceiling." In the next round: "The covered lane at 28 and 60 works." In the picture there was no ceiling. We measured it with `--find`: thirteen leaves, eleven meters long, covered .1 to .5 percent of the pictures. One saw them from their edge, as thin lines. Now `round.sh` prints such a table after each round without being asked:

```
How much of each picture do your things cover, in percent?
                                  3205:2 3258:-20 3322:-30  3398:42     3470
the one who puts out the lamps       0.1      3.1        .        .        .
oldlamp                                .      0.1      0.7      0.2        .
```

The main thing of a picture covers three percent or more. What stays below a half everywhere does not exist, unless it glows.

**Look at what they have thrown away.** In round 2, the same artist had put a snail shell as large as a house beside the path, and then rejected it: "the shell looks like a boulder half-sunk in the left wall". It was the best idea of all eight rounds. So look at all rounds before you judge, and not only at the last one.

![What was said, what was thrown away, and what became of it](pictures/playbook/said-and-seen.jpg)

*Left: "The leaves now overlap into one ceiling." Middle: the shell that was rejected. Right: our sketch, after we had seen it. One walks below an ordinary toadstool, seven times as large.*

**Ask what the visitor sees that your cameras do not.** A small animal with a lamp runs ahead of every visitor, for the whole walk. It is made by the page, and not by the land. So it was in none of the more than nine hundred pictures that our artists had taken, and nobody had ever composed a view with it. Now `round.sh` puts it into all of them.

**What moves needs more than two pictures.** We looked at the shade of clouds at two moments, saw nothing but shade, and changed numbers that were right. Both moments had caught a cloud. Eight pictures on one sheet showed it at once.

Ask in this order, and stop at the first *no*:
1. Do I feel the sentence of the place?
2. Where does my eye go first? Is it the right thing?
3. If I squint, is there dark, middle and light?
4. Is something close to me, in the middle, and far away?
5. Is there one thing that I have not seen before?
6. Would I hang it on the wall?

Then turn around in it (`around.mjs`), and walk through it. A place that only works from one point is a picture and no place.

**Then ask somebody who knows nothing.** `studio/visitors.sh <folder>` shows up to 16 pictures to three visitors who have never heard of this world. They have no tools and get no explanation. It takes about two minutes. Write down your own verdict *before* you read theirs.

![Twelve pictures as the visitors got them](pictures/playbook/visitors.jpg)

*What three visitors got: twelve places in walking order, and no word about them.*

| | What I had written down before | What the three visitors said |
| --- | --- | --- |
| Mist in 1 and 2 | There is none. | None of them mentions any. |
| 3 | A field of cabbage | "Cultivated field", "cabbage-like", "giant cabbage-looking plants" |
| The least finished ones | 12 and 6 | 7 (all three), 12 (two of them), 6 (one) |
| 6, which is meant to be half past one | *I had not noticed anything.* | "Late afternoon or sunset", "late afternoon", "evening" |
| The lit houses | *I had not noticed anything.* | "A welcome that nobody is giving" |

So they cannot replace the first look of the director, because they do not know what we want. The Dark came last with all three of them, and there it belongs, since nobody should *like* to be there. But they see what one no longer sees after a week.

**And check that they have seen anything at all.** In our second visit through the whole walk, one of six described a cloaked figure who sits by a fire. The picture showed a forest at noon. All sixteen of their answers were like that: well written, and about pictures that do not exist. Whoever only reads the last lines ("wall", "unfinished", "story") does not notice it. So compare two or three answers with their pictures before you believe the rest, and leave somebody out if they do not fit.

**Send the same people through again.** After the first visit we changed the cup, the hat and the seams between the chapters. An evening later the same people walked through it again, and we could count: the cup from nobody to all five, the hat from one to all five, the snow from "unfinished" by three to "unfinished" by one. And because the loudest complaint was gone, one could hear the next one: the fire that gives no warmth, and the tall one that looks like a cutout. Write down your bets before. Of four, we lost two.

**When a visitor describes something that cannot be there, first look whether it is there.** A botanist wrote about our snow: "the way the tracks simply stop in the water". We took it for a remark about the colors. It was a river, made by a wrong sign in the engine, and it had been there for four days. Then four of five visitors asked what floats above the pasture. We wanted to move it to the side. It did not belong there at all, and in its real place there was nobody. Both times we had first looked for a matter of taste.

**If a thing carries the story, ask what it is.** In the snow of the Long White stands a cup of tea that somebody has left for you, and the whole story hangs on it. Of our first five visitors, nobody recognised it. We had never noticed, because we knew what it was. Since then there is `studio/ask.sh`: strangers look at one picture and answer one question.

```sh
studio/ask.sh picture.jpg "What is the small object that stands in the snow, left of the middle? At most five words." 5
```

| | What strangers said |
| --- | --- |
| A bowl with stripes, without a handle | spinning top (3), pot (3), bowl (3) |
| The cup of the second potter, in the snow and on a bench at night | "a steaming striped mug", and all thirteen who answered said something like it |
| A pointed hat, flat on the grass | hat (3), hut (2), a pile of stones |
| The same hat, leaning against a stone. *That was my idea, and I liked it.* | snail shell (5), mushroom (5) |
| A straw hat with a round crown and a red ribbon | straw hat, all eight |

Three rules for the question:

- **Ask what it is, and not whether they see it.** Whoever is asked for a cup will find one.
- **Ask before you change anything.** Then you know whether you have made it better. My second hat was worse than the first one, and without asking I would have kept it.
- **Take two different models.** They make different mistakes.

**Let the artist ask, and not only yourself.** We wrote the question into the brief, and with it the sentence "You do not ask me, and you do not ask yourself. You ask strangers." The first potter made fifteen cups in thirty minutes, and each of them answers what the strangers had said about the one before.

![Fifteen cups by the same potter](pictures/playbook/fifteen-cups.jpg)

*What the potter wrote between them: "four of five strangers called round 1 a striped pot: it was too round and too striped". Later: "the red loop of the ear is the lifebuoy". And then: "The honey-dark glaze made it worse: tin can, metal mug, bucket on a sled." From round 12 on, it stands on our blanket.*

**And then say when it is enough.** Look at the last cup. In the snow, four of five spoke of a mug at last, but on the bench only two did. So the potter gave it a second ear, so that one sees an ear from every side. It worked, and it was a pot. A test like this is a floor. Whoever goes on to please the last stranger as well makes the thing uglier with every round. When the word comes, stop asking, and look again with your own eyes.

**If all of them make the same mistake, look at what is around the thing.** Stranger after stranger said "bucket" and "barrel", and the potter changed the cup again and again. But I had made it half as large again in the snow, so that one finds it: 57 centimetres wide, beside footprints. That *was* a bucket. We made it smaller, turned its handle towards the trail, and put it on a folded blanket. "A cup of tea on a blanket", said the next one. None of that stood in the file that the potter was allowed to change.

**Look out for your own questions.** At first we asked "what disturbs you?", and got something disturbing in nearly every picture. And "where would you like to stay?" measures comfort and not quality. Now we ask "if you could change one thing in this picture, what would it be?", and "which picture would you hang on your wall?" With these, we get wishes instead of complaints, and four of five put the same picture first.

**If several of them ask for the same thing without knowing of each other, build it.** Four of six called the still water in the Dark unfinished, the picture that its artist had put first. "I'd hang a lantern on that bridge so it doesn't look so empty", wrote one. "I would add one point of warm light", wrote another, and a third one: "I'd put a light on that bridge so it looks used." We hung one up. Afterwards two of six called it unfinished, and two hung it first on their wall.

![The still water before and after](pictures/playbook/one-light.jpg)

What they want to have *changed* is usually not worth much, since everybody wants something else. What three of them want is.

**Write down what you expect before you read them.** In our last visit, four of six bets were wrong. We had bet that the garden is among everybody's favourites (it was nobody's), and that people find the beach unfinished (nobody did). Without the bets we would have read the answers and thought that we had known it all along.

**Pictures stand still, and visitors walk.** All our tools take a picture from a place where somebody stands. The first visitor online walked, and saw at once that the trees tore apart between two pictures. Neither an artist nor a stranger nor we had seen it before, because nobody had moved. So somebody has to walk through it, in the real page, before you call anything done.

**A picture has no before.** We had bet that at least half of the visitors would take the misty pond for a morning. One of five did. Whoever walks there comes out of the night, and then it is a morning. So show them the place that comes before as well.

## 9. Notes

**Send notes if the idea is right and the picture is not.** If the idea is wrong, begin again with another brief. If you can repair it in five minutes yourself, do it: the shade of the clouds was well built, but it covered three fifths of the land. We changed three numbers, and that took four minutes.

Our notes have five parts. These are the ones for the mist ([the whole text](briefs/mist-notes.md)):

| Part | In our notes |
| --- | --- |
| **What is good and has to stay** | "The mirror is clear in the gaps. Nothing has an edge." Otherwise it gets lost while they repair the rest. |
| **What I see** | "I see a slightly blue reflection. Nobody would say 'mist'." One sentence, and no reasons. |
| **What I have done wrong** | "My rule that one always sees half of what is behind it was wrong for this place." If a limit of yours stands in the way, take it back, or they will keep it. |
| **At most five notes,** the most important one first | "A bank of mist lies along the far shore. Mist shows itself by what it hides." Each note says what one should see, and why. It does not say how to do it. |
| **How you will know that it is right** | "Make your picture and my painting as small as a stamp, and put them next to each other. In both, one sees at once that there is mist." |

**And a drawing on their own picture.** It is the shortest way to say where, how much and how bright.

![What is there, and what we want](pictures/playbook/paint-over-mist.jpg)

*On the left are their pictures. On the right we have painted mist on them.*

**Say it while they are still at work.** Look at their pictures after the first three rounds. If you see something then, do not wait for the report: `studio/crew.sh tell <name> "…" picture.jpg` stops their next round until they have read and answered your message, and `studio/crew.sh mend <name>` gives them everything that you have repaired in the meantime. The photographer of the Long White got one message in the middle of the work: the river is repaired, the strings throw shadows, and what if one came through a short piece of your second idea first? Two rounds later the chapter was finished. As notes after the report, this would have been a second session.

But only interrupt somebody for something that they cannot see themselves, and say it once.

**A message has only arrived when somebody has answered it.** A potter had made nineteen cups, and four times we had written to them. "Stop asking the strangers now." They asked the strangers again. "Go back to the cup with one handle." The next one had two. We were about to write down that this model does not listen. Then we searched their record for our words, and not one of the four messages was in it.

This is what had happened. `round.sh` printed our message in the middle of its other output, and marked it as read. But hardly anybody reads all of that output. In 171 of 224 rounds, the artist had put `| tail -3` or something like it behind the command, to save themselves the reading, and had cut our words away before they saw them. Of 23 messages, six never arrived, and of one only a part did. We had not noticed, because the other sixteen worked so well.

Now a message stops the next round. It stands in one single line, it is the last one, and nothing goes on until the artist has said what they make of it:

```
THE ART DIRECTOR HAS WRITTEN TO YOU, and this command was not carried out. At 22:38: "Stop asking the strangers now. ..."
-> First answer: studio/round.sh --heard "what I make of it, and what I will do now". Then go on.
```

The answer appears below our message on the desk. If it says something else than what we meant, we know it after a minute, and not after the report.

So if somebody does not do what you have said, first look whether they have heard it. This is true for every channel between you and them: a note, a picture, a file that you have repaired. `sessions/` holds everything that an artist has ever seen. Search it for your own words before you judge.

**Whatever you hand over in the middle of the work has to work there.** We gave two artists a better camera while they were working. It needed a function that was missing in their copies, so it failed. One of them helped themselves. The other one believed that a drop of water was to blame, which they had just built, and searched for ten minutes. Now `crew.sh mend <name>` brings everything that belongs together, and tries out the camera before it says that it is done.

**If your own note was wrong, say so at once.** We told an artist to take the model `whorl` for the snail shell, because its description fitted. Then we looked at it. It lies flat on the ground, and nobody recognizes it. The artist had already built it. So try out a hint before you give it, even if it takes three minutes. And if it was wrong, write "this was my mistake", or they will try to save it.

**If somebody has tried something twice and it does not work, look into the files that they may not open.** In the Night Bloom, nothing tall wanted to grow on one side of the trail. The artist tried it with taller trees, and with trees that may stand on steeper ground. It could not work: a line of sight from another chapter went through there, and I had drawn it myself. An artist sees one file. You see all of them, so this search is your work. When I had found it, I raised the line, `crew.sh mend` brought it to them, and in the next round the roof was closed. (Both maps now show every line that passes, so that nobody has to search for this again.)

**Read every sentence of your note once more, as somebody who does not know what you mean.** I had written about a thicket: "And then, at 2898, it is over." I meant its roof. The artist took away the glowing meadow behind it as well, which had been the best part of the work before. Name the thing, and not "it". And write down what has to stay, also when it lies next to what you are talking about.

![Four of the ten rounds in the Night Bloom](pictures/playbook/four-rounds.jpg)

*From top to bottom: the last round before the notes, the first one after them, the one after two short messages, and the last one. From left to right: 2866, 2878, 2890 and 2900 metres.*

**Send your note together with a sketch from the engine.** It is worth more than a drawing, because it is certain that it can be done. Two lines in your own copy of the file, one picture, and the file goes back to what it was.

**Give notes to the same artist.** They know their own code and what they have tried. `crew.sh notes` lets the same one go on, with all that they remember. A folder with the name of the notes comes along, with your drawings in it.

## 10. Taking the work over

1. `studio/crew.sh diff <name>`: read everything that they have changed.
2. `studio/crew.sh take <name>` brings it in, where it fits.
3. `pnpm test`, `npx tsc --noEmit`, `node studio/check.mjs <chapter>`.
4. Take the pictures of the brief yourself, and a strip. Do not trust theirs.
5. For programmers: `studio/same.sh` shows that all other places stay as they are.
6. Commit it, and write into the commit who has made it.

While somebody works, the project moves on. If you have moved a file in the meantime, their change does not fit any more, and you have to carry it over by hand. So do large changes of the project while nobody is at work.

## 11. Running them

```sh
studio/crew.sh start evening ../docs/briefs/evening.md      # a copy of the last commit, in a sandbox. Run it in the background
studio/crew.sh state                                        # who has done how much
studio/crew.sh sheet evening                                # the pictures of their last round on one sheet
studio/crew.sh notes evening notes.md                       # they go on with their own work
studio/crew.sh take evening                                 # their changes come into this project. Nothing is committed
```

**Hang their pictures on a wall.** `node studio/desk.mjs serve` shows everything that comes in on one page in the browser (`http://localhost:8299`), with the newest round on top. One sees early if somebody walks in the wrong direction.

![The wall](pictures/playbook/wall.jpg)

- **Commit first.** They get the last commit, and not what you are working on.
- **Look after two rounds, and say what they cannot see.** `studio/crew.sh tell evening "…" picture.jpg` puts a message in front of their next round. A good message says what is right and has to stay, names one or two things, and shows them in a picture. It takes us three minutes, and it has replaced a whole second session.
- **If the ground under them changes, bring it to them.** `studio/crew.sh mend evening <file>` puts our newest version of a file into their copy. A tower has to be built where it will stand.
- **Read the frame and the brief as one text, as they do.** Our brief said "after three rounds you are done", and the frame around it said "at least eight rounds". The artist noticed it, and did both. We had already begun to write down that this model does not listen.
- Everybody can write only into their own copy, and sees neither this project nor the others. For an honest experiment this is important. The copies of the second pass could still read the old reports. They did not do it. We looked at all of their steps to be sure.
- Four at a time are the most that our computer carries, because each of them opens a browser for its pictures.
- When a session is full after 16 pictures, `crew.sh` begins a new one with a summary of what they have said and done. Nothing is lost by it, except their patience for details.
- In this setup, always say `< /dev/null`. Without it, the program waits for input that never comes.

## 12. The experiments

| | What we changed | What came of it |
| --- | --- | --- |
| 1 | Three personas with the first guidebook that was complete | Good ideas, shy and empty pictures, 33 stumbles |
| 2 | The same three tasks. New: six pictures to aim for, numbers for fullness, plants that grow by themselves | Two of three much better. Two faults of the first pass went into their opposite. |
| 3a | A programmer gets a list of commands that we will run | Nine minutes, three tools, all right at the first try |
| 3b | A programmer gets 200 words about the shade of clouds, and the name of a similar function | Eleven minutes. Clean code, but far too much shade. We changed three numbers. |
| 3c | Two programmers get the same notes about mist. One of them also gets code. | About fifteen minutes each. Equally good, and both too careful |
| 4 | The one without code gets notes with a drawing | Now it is mist. Fourteen minutes, and as small as a stamp it looks like the drawing. |
| 5 | A lighting artist gets a picture of what somebody else has made there before, and the solution of its most difficult part | The best work so far. 26 minutes, twelve rounds. The evening comes slowly now, which was the main fault of the one before. |
| 6 | A landscape gardener gets our own draft, a drawing, and a list of its faults | The land behind the crest is wonderful. On the crest, a model with the wrong name turned short turf into cabbage. With notes and a drawing, turf, flowers and the one on the crest became right in seven rounds. The animals did not, because we had drawn one and named another. |
| 7 | A programmer who builds light for the stage gets the drawing of the clearing, and the name of a similar function | Right at the first try, in 16 minutes. Two faults that no picture shows: the word began with a jump, and nothing in the clearing threw a shadow. |
| 8 | Three visitors look at twelve pictures without any explanation | They found all that we had found, and three things that we had missed. |
| 9 | The same brief for a stage designer on deepseek-4.1-flash, once with little and once with much thinking | 28 minutes and 10 million tokens, against 63 minutes and 45 million. With little thinking it was *clear*: a gate of two trunks, a bright path, the hat where the eye arrives. With much thinking it was *deep*: an old, dark, overgrown forest. But fifteen rounds of details had cost the light. We took the deep one, and its light from the clear one. |
| 10 | The same brief for a programmer on deepseek-4.1-flash and on glm-5.3-flash | deepseek built walls that are in the world now, in 54 minutes. glm took the natural rock for its own walls, and described courses and joints that nobody else could see. After 56 minutes we sent a message with two pictures side by side: there is no wall in any of them. It found that its stones had never been drawn, repaired that, and went on calculating how rows begin and end. We had told it to colour the stones red. It never did. After 100 minutes there was still no wall in any picture, and we stopped it. |
| 11 | Two photographers, deepseek-4.1-flash and glm-5.3-flash, both with much thinking, show three ideas first | The ideas of glm were farther apart, and one of them is the boldest of all six. The finished work of deepseek is much stronger: it threw nearly everything away, and found the cup of tea. deepseek also found a fault of the engine by reading it. 33 and 40 minutes. *Added later: this comparison was not fair. Both got a message from us in the middle of the work, and only the one for deepseek arrived. The other one had been cut away, with the idea about the shadows of the harp in it.* |
| 12 | A message in the middle of the work | It was read, understood and used within two rounds. It has replaced a second session. |
| 13 | Five visitors with better questions, one of them on glm-5.3-flash | Four of five agree on the best picture. Two remarks about odd things led to two old faults of the engine. |
| 14 | An illustrator on glm-5.3-flash sketches three nights, we choose, and deepseek builds | Three sketches in ten minutes. They showed us that the land was wrong. The best small ideas of the place are also from them: a tall one that has put out a lamp and still stands over it, and a cup that is still full. Somebody has yet to build it. |
| 15 | An architect gets a message after five of nine rounds | 14 minutes for the whole garden. Of our two notes, the one about the land was carried out at once. The one about the light was understood, but the artist could not find out by which name one paints the path. A note is only as good as the words that they have. |
| 16 | The same brief, with a score instead of a painting, for deepseek with medium thinking and for glm with much | deepseek: three rounds and 36 minutes, with two messages from us. It is the clearest rhythm that anybody has built here, and it is in the world now. glm: seven rounds in 21 minutes. The best sky, and a low sun above the arches that we have taken over. But the shore stayed half green, and somebody "far out" is in none of its pictures. Both kept the long empty stretch empty, as the score had asked for. |
| 17 | A toolmaker gets three commands and the answers that we already know | 20 minutes, right at every point that we could check, and no change to the engine |
| 18 | The moor of Thirty Doors for somebody who lights theatre on a lake, as a cue sheet, the form in which their profession works. deepseek, medium thinking | Six rounds in 21 minutes, one message, and it is in the world. Four rounds went into a bench that stood twelve metres away from the path. After the message ("on your stage you would not have put the chair at the back wall") it was right at once. The cue sheet came back with a new column, and it was stricter than we would have been: "still too bare", "read as scattered dots, not a ring". A list with a state for each line is easy to work on and easy to check. |
| 19 | The Hollow for a set builder of a puppet theatre: one question instead of a list, and three answers before anything is built. glm, medium thinking | Eleven rounds in 34 minutes. The question brought the best idea of the evening, a snail shell as large as a house. The artist rejected it, and then built a roof for three rounds that was not there. What it can do is carry out a sketch: after our picture, one walked below the toadstool in the next round. So for this model, ask for ideas and look at all of them yourself, and let somebody else build. |
| 20 | What grows below the toadstools, for the same persona on deepseek with little thinking, with a strong draft and a list with states | Six rounds in 25 minutes, and a power cut in the middle that cost nothing. It is in the world. The large grass is better than anything that we had in mind. At the end there was too much of everything close to the eye, and the surprise (an acorn cup with rain in it) looked like a striped bowl. The artist said so in the list: "though it reads partly as a striped bowl". We thinned it out in ten minutes and built a feather instead. With a strong draft, little thinking is enough. |
| 21 | The Shore for somebody who has never drawn: a night nurse who walks home at sunrise. deepseek, medium thinking. The brief had nine camera poses, a target in percent, eleven things at given metres, and a budget of 16 pictures | Stopped after 15 minutes (a power cut in between). 170 steps, 374,000 characters of thought, and not one thing on the beach. The brief could not be met: a snail shell that fits into a hand covers .4 percent of a picture from two metres away, and we had asked for three. Four of the eleven spots were not to be seen in any of the nine pictures from closer than 12 metres. The artist saw that things would be "out of frame", found one more contradiction (give the beach its waves, but do not touch the land), had nobody to ask, and tried to calculate a way out. |
| 22 | The same person, model and thinking, and a brief without a camera: the walk is taken by the tool, `bend.mjs` looks at things from close, two finds lie there already, and they may contradict us | Six rounds in 21 minutes, and all nine finds are in the world. 224,000 characters of thought instead of 380,000, and the word "camera" occurs four times in them instead of 105. The artist found the last fault of the brief as well: "The finds lie one per five and a half metres, the count the brief asks me not to make." We had said "one per place, left and right", and that is exactly what we got. We moved them ourselves in five minutes: two together, and then nothing for ten metres. |
| 23 | The Night Bloom for a retired postman who counts fireflies: how does one come out of the light into the dark? deepseek, little thinking, no camera in the brief | Five rounds in 20 minutes. The most difficult part was right after two of them: within twenty metres one walks out of a sea of light into real darkness. In round 4 they hung small lights everywhere, and in round 5 they took them away again, because they would have given away what comes next. The thicket itself was not good: leaves in one's face, and everything in one pink. The report said both before we did. Then the second part, with notes, two pictures of a try, and medium thinking: five more rounds in ten minutes. They made three rooms of it, gold, pink and mint, which was only a sentence in our notes. Three short messages reached them between the rounds. Two of them were about mistakes of ours. It is in the world, and we have moved a single bush. |
| 24 | A second world with opposite laws, black figures on empty white paper. A camera that draws in two seconds without a browser, one page with all words, and three artists at once for a few minutes: deepseek with little and with medium thinking, glm with much | We stopped them after eight minutes, because only the instructions had to be tested. deepseek with little thinking had a whole round by then, and it was good. glm had written a corridor with a very good idea ("Five satchels. The sixth thing is not a satchel.") and had not looked at it once. deepseek with medium thinking was still reading. A fast camera and a page of examples that have all been tried out are worth more than thinking. |
| 25 | One thing instead of a place: a cup, for a potter who has made nothing else for forty years. The same brief for deepseek and for glm, both with medium thinking. Not the artist and not the director decides whether it is good, but strangers after each round | deepseek thought for twenty minutes, and then its first cup was right. Six rounds, and in the end all thirteen strangers saw a mug. glm made twenty-six cups in the same time, and wrote after each of them what the strangers had taught it. From close, its cup is the more beautiful one. Our four messages had not reached it, and it circled around the last stranger for ten rounds. Both cups are in the world: one is for the visitor, and the three who go ahead drink from the other. |
| 26 | Sounds that stand somewhere, for somebody who has recorded forests at night for thirty years and has learned to program for it. deepseek, much thinking | 17 rounds in 66 minutes. Eight places have a sound of their own now. The artist cannot hear, and neither can we. So a tool drew each walk as a picture, time to the right and high tones at the top, and they measured where a sound rises above the others. Six of the sounds existed already in the library. That was our fault. |
| 27 | The Dark for somebody who has led people through a cave for forty years, and switches off the light at its deepest point. glm, medium thinking | 16 rounds in 53 minutes. "One walks between two nights" is their sentence, and it is what one sees. Fourteen rounds went into a gap in the wall, because our handbook did not say what the turn of a room is measured from. |
| 28 | Between the water and the snow, for somebody who has measured the ice on a lake for twenty-six winters. deepseek, medium thinking | 11 rounds in 30 minutes. The ice is the best water that an artist has built here. On land it stayed a painting, because there was no word for snow that lies somewhere. All six strangers saw ice. |

## 13. What we do not know

- How much does the persona matter for somebody who *builds*? For somebody who only looks, we know a little ([part 4](#4-the-persona)).
- Does a paint-over help more than words? A score has helped with a rhythm. Would it help with anything else?
- Why does one model believe in a wall, and later in a roof, that is not there? Does it look at its pictures at all? And does it help if our tools print how much of each thing one sees?
- Is a page with all words enough, or do they need the whole guidebook?
- After how many rounds of notes does it stop getting better?
