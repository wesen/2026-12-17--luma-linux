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

**Draw what you want to see.** This takes five minutes, and it tests the brief before an artist does. While we painted the light for the clearing, we noticed that the engine cannot do it. Without the drawing, somebody would have lost an hour.

**Ask of each task:**
- Is it one place, with one thing to remember? About a hundred meters of the way is right.
- Can it be done in one file?
- Can it be done with the words that there are? If not, a programmer goes first.
- How will I judge it? If you cannot name the pictures, the brief is not ready.

**Artists and programmers get different tasks.** An artist who has to change the engine loses the place out of sight. A programmer who has to compose a place makes something correct.

## 4. The persona

A persona is five or six sentences. It says what somebody has done for years, how they look at things, and what they do not know.

> You are a landscape gardener. For twenty years you have laid out parks and meadows for people who walk through them. You know what a path can do: it can hide something, and it can give it away. You think in seasons, in masses of one kind, and in what one sees from a bench. You have never made a game.

- **Choose the profession for the problem.** An evening needs somebody who lights films. A meadow that opens needs somebody who builds parks.
- **Say how they look.** "You squint at everything" is worth more than "you are an expert".
- **Say what they hate.** "Light that comes from nowhere, and shadows that are only black." It keeps faults away that we would otherwise have to list.
- **Say what they do not know.** Then they read the instructions, and tell us where these are unclear.

*We have not tested yet how much the persona matters. It may be less than we think.*

## 5. The brief

A brief fits on one page. Its order is always the same, and all of ours lie in [`briefs/`](briefs/).

| Part | What it says |
| --- | --- |
| **Who you are** | the persona |
| **The place** | the chapter, the meters, what comes before and after, what stands there |
| **Its sentence** | one sentence that says what a visitor should feel. It decides everything that the brief forgot. |
| **Where we are** | what exists, what is right about it, and what has to stay |
| **What I want** | five to eight points, the most important one first |
| **What I do not want** | with a picture, if somebody has made it before |
| **The pictures** | the same five to seven in every round. They are how you will judge it. |
| **What you decide yourself** | without this, they ask nobody and do nothing |

![A paint-over of the pasture](pictures/playbook/paint-over-pasture.jpg)

*A paint-over: a picture of today, and on it what we want to see. The numbers belong to the points of the brief.*

- **Say what it should look like, and not which number to change.** "It lies in long, thin bands with gaps" and not "set the noise to .3".
- **Give the reason.** "The tufts hide the lower half of the picture." Then they also find the tufts that you have not mentioned.
- **Order the points by weight.** They work from top to bottom, and the last ones may not get done.
- **A sentence about a failure is worth three about success.** "The mist of the second one was like spilled milk."

## 6. The starting point

- **One file for one artist.** Before, a chapter was spread over four files. Now everything stands in `luma/places/<chapter>.js`, without imports, as plain data. Two artists never write into the same file, and taking over their work means copying it.
- **A page with all words** lies next to it (`luma/places/README.md`). It is shorter than the guidebook, and it begins with a whole example.
- **A draft is allowed to be ugly, but its idea has to be right.** Say which part of it has to stay.
- **Pictures come first** in the list of what to read.

## 7. The tools

An agent sees the world only through its tools. What a tool does not say, does not exist for them.

- **Say it in words.** `check.mjs` reads the file and answers in sentences: "'ship' stands at [874, -21] and needs 12.9 meters around it, but the ground there differs by 5.7 meters. Let the floor reach at least 34 meters to the left there." An error message is the cheapest teacher that we have.
- **Measure what they cannot see.** `look.mjs` counts bare ground, near and far, and the colors of a picture. For single things there is `--find`.
- **One command for one round.** Each step between "I have changed something" and "I see it" costs rounds.
- **Pictures are rare.** Our provider allows 16 in one session. So they look at sheets with several pictures, and the most important sheet is this round next to the one before.

## 8. Looking at the work

**Look before you read.** Open the sheet, and write down what you see. Then read what they say about it. The other way round, you see what they believe.

**Look at it in its full size before you say that something is not there.** We wrote that the hat was not in the picture, and we told it to others. It was there. We had looked at a sheet on which each picture was as large as a matchbox. A sheet is for comparing, and a single picture is for judging.

Ask in this order, and stop at the first *no*:
1. Do I feel the sentence of the place?
2. Where does my eye go first? Is it the right thing?
3. If I squint, is there dark, middle and light?
4. Is something close to me, in the middle, and far away?
5. Is there one thing that I have not seen before?
6. Would I hang it on the wall?

Then turn around in it (`around.mjs`), and walk through it. A place that only works from one point is a picture and no place.

## 9. Notes

*This part is thin, because we have only begun to send notes. It will grow.*

- Say first what is good and has to stay. Otherwise it gets lost while they repair the rest.
- At most five notes for a round, the most important one first.
- Each note says what you see, why it is wrong, and how you will know that it is right. It does not say how to do it.

## 10. Taking the work over

1. `studio/crew.sh diff <name>`: read everything that they have changed.
2. `studio/crew.sh take <name>` brings it in, where it fits.
3. `pnpm test`, `npx tsc --noEmit`, `node studio/check.mjs <chapter>`.
4. Take the pictures of the brief yourself, and a strip. Do not trust theirs.
5. For programmers: `studio/same.sh` shows that all other places stay as they are.
6. Commit it, and write into the commit who has made it.

## 11. Running them

```sh
studio/crew.sh start evening ../docs/briefs/evening.md      # a copy of the last commit, in a sandbox. Run it in the background
studio/crew.sh state                                        # who has done how much
studio/crew.sh sheet evening                                # the pictures of their last round on one sheet
studio/crew.sh notes evening notes.md                       # they go on with their own work
studio/crew.sh take evening                                 # their changes come into this project. Nothing is committed
```

- **Commit first.** They get the last commit, and not what you are working on.
- Everybody can write only into their own copy, and sees neither this project nor the others. For an honest experiment this is important. The copies of the second pass could still read the old reports. They did not do it. We looked at all of their steps to be sure.
- Four at a time are the most that our computer carries, because each of them opens a browser for its pictures.
- When a session is full after 16 pictures, `crew.sh` begins a new one with a summary of what they have said and done. Nothing is lost by it, except their patience for details.
- In this setup, always say `< /dev/null`. Without it, the program waits for input that never comes.

## 12. The experiments

| | What we changed | What came of it |
| --- | --- | --- |
| 1 | Three personas with the first guidebook that was complete | Good ideas, shy and empty pictures, 33 stumbles |
| 2 | The same three tasks. New: six pictures to aim for, numbers for fullness, plants that grow by themselves | Two of three much better. Two faults of the first pass went into their opposite. |
| 3 | Four programmers, each with another kind of brief: one very short, one with notes in words, one with the same notes *and* a piece of code, one with commands that we will run | running |

## 13. What we do not know

- How much does the persona matter? The same brief with two of them would show it.
- Does a paint-over help more than words?
- Is a page with all words enough, or do they need the whole guidebook?
- Can a critic, who builds nothing and only looks, replace the first look of the director?
- After how many rounds of notes does it stop getting better?
