---
Title: Diary
Ticket: LUMA-010
Status: active
Topics:
    - vr
    - webgl
    - web
DocType: reference
Intent: long-term
Owners: []
RelatedFiles: []
ExternalSources: []
Summary: 'How the page for the glasses also became a single web page, from the same program.'
LastUpdated: 2026-12-24T15:26:17.637240957-05:00
WhatFor: 'Following what differs between the two pages, and why.'
WhenToUse: 'Before changing input, the journal, or how the page is built.'
---

# Diary

## Goal

One program with two builds: the page for the glasses, and a single HTML file that anybody can play in a browser.

## Step 1: The mouse as a head, one picture, and a journal in the browser

The page already ran in a window with a simulated head. What it lacked was a mouse, one picture in place of two, a place to keep photos without the tracking bridge, and a build that is one file. Everything below the page stayed as it was.

### Prompt Context

**User prompt (verbatim):** "if we don't support the glasses, can we make a self contained HTML JS version using the same code? Like I want to have the VR version, but also share a normal web version for people to play with?" and "like it would be ideal if we could just bundle one up as a webpage and use the same code for the VR version, pretty much"

**Assistant interpretation:** One code base and two builds. Not a copy.

**Inferred user intent:** To show the worlds to people who have no such glasses.

**Commit (code):** 88db9b7 "Build the worlds as one web page for a mouse and a keyboard, from the same program"

### What I did

- `worlds/luma/window.ts`: `Mouse` (a head that only turns, as poses like those of the tracker), `Gate` (title and pause), `opened` and `openNext` (which world comes after a reload).
- `worlds/luma/journal.ts`: a `Shelf` keeps the files. `Files` asks the bridge, `Browser` uses IndexedDB.
- `worlds/luma/eyes.js`: `single` finishes a pair after one eye, and a view can have its own `diagonal`. `Turns(1)`: step, picture, step, picture.
- `Guess` in `worlds/luma/turns.ts`: sharpness by late pictures, for browsers that do not tell the time of the graphics chip.
- `node build.mjs --page` writes `dist/the-long-waking.html`.

### Why

- The html says which page it is (`data-for="window"`), so both builds contain the same script.

### What worked

- `test/window.mjs` plays the file from the disk: look, walk, pause, read, photo, note, open again, six lands, back to the note. No request to a network.
- 60 pictures and 30 moments a second at 1440 x 900 with 50 to 60 % sharpness in the first valley, with load 5 to 7.
- Firefox 161, headless (`scripts/02-in-firefox.py`): 60 pictures a second. The sharpness rose from .6 to .8 by itself within 24 s.
- The glasses page again: six lands, notes, 0 to 500 m, both eyes, nothing left behind.

### What didn't work

- The six lands hung in an endless loop. A land draws until its first pair is ready, and `single` was only set when a pair was shown, which comes later. Now `aim()` sets it, before anything is drawn.
- Cards leaned to one side when one looked steeply down. The glasses need boards that stand upright in the world. A window now holds them flat (`Board.face`).
- The Firefox test was not muted, and the user heard it. Playwright mutes Chrome by itself, geckodriver mutes nothing.

### What I learned

- Nothing in the drawing knew about glasses except two numbers: the angle of view and the distance between the eyes.

### What was tricky to build

- The library reads the text of functions, so the script cannot be minified. Inside a page, `</script` and `<!--` in that text must be escaped.
- An address with a query cannot be used everywhere a single file may be shown. The next world is kept in `sessionStorage`.
- Esc gives the mouse back without telling the page about the key. The page listens for `pointerlockchange`. For about a second afterwards the browser refuses to give the mouse again.

### What warrants a second pair of eyes

- `Guess`: its times are not real ones, but values that make `Budget` go up or down.

### What should be done in the future

- Try it on other graphics chips, on Windows and macOS, and in Safari.
- Touch controls, if phones should work.

### Code review instructions

- Search for `WINDOW` in `worlds/luma/world.ts`: these are all differences.
- From `worlds/`: `pnpm test && pnpm run build:page && node test/window.mjs`

### Technical details

- 3.2 MB, or .97 MB when a server compresses it.

## Step 2: Put the page online

The page is on GitHub Pages. The branch `gh-pages` contains only the finished file, so nothing has to be built on GitHub, and what is online is exactly what was tested.

### Prompt Context

**User prompt (verbatim):** "yes." (to pushing both branches, opening a pull request, and putting the web version online for everyone with GitHub Pages)

**Assistant interpretation:** All three.

**Inferred user intent:** A link to give to other people.

### What I did

- `worlds/pages.sh` builds the page and pushes it as a commit of its own, without touching the working copy.
- `test/window.mjs` also accepts an address.

### Why

- A workflow on GitHub would have to install everything and build again. The tests need a graphics chip, which GitHub's computers do not have.

### What worked

- https://wesen.github.io/2026-12-17--luma-linux/ answers with 3.19 MB, or .98 MB compressed.

### What didn't work

- The call that turned Pages on ended with "unexpected end of JSON input". It had worked all the same, as a second request showed.

### What I learned

- N/A

### What was tricky to build

- N/A

### What warrants a second pair of eyes

- The page online does not follow the code by itself. After a change, somebody has to run `worlds/pages.sh`.

### What should be done in the future

- Try it on other computers.

### Code review instructions

- From `worlds/`: `node test/window.mjs https://wesen.github.io/2026-12-17--luma-linux/`

### Technical details

- Pages shows the branch `gh-pages`, folder `/`.
