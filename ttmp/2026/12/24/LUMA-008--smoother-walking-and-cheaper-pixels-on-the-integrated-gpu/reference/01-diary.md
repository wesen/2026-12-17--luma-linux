---
Title: Diary
Ticket: LUMA-008
Status: active
Topics:
    - vr
    - performance
    - webgl
DocType: reference
Intent: long-term
Owners: []
RelatedFiles: []
ExternalSources: []
Summary: 'How finished pictures learned to move with the head and pixels became cheaper, step by step, with what went wrong.'
LastUpdated: 2026-12-24T10:57:29.497081963-05:00
WhatFor: 'Following the measurements and decisions behind the changes.'
WhenToUse: 'Before changing how pictures are shown, or when a measurement looks odd.'
---

# Diary

## Goal

Make walking through the VR worlds look smooth, and make each pixel cheaper, on a laptop without a separate graphics card.

## Step 1: Find out what is slow and what is wrong, and write the guide

Before changing anything I wanted two numbers: how far a point is from where it should be while somebody walks, and what each piece of the shaders costs. Both needed new tools, because the computer was busy with other work the whole time (load 20 to 32). The guide was written from these numbers and from a first version of the moving pictures.

### Prompt Context

**User prompt (verbatim):** "ok, create a new docmgr ticket to address performance. Create  a detailed analysis / design / implementation guide that is for a new intern, explaining all the parts of the system needed to understand what it is, with prose paragraphs and bullet point sand pseudocode and diagrams and api references and file references. It should be very clear and technical. Store in the ticket and the nupload to remarkable.

Then implement, ccommit at appropriate intervals and keep a detailed diary as you work (using the diary format from the skill)

Let me know when you need my personal feedback. 

w write a detailed project report for the obsidian vault as a deep dive technical analysis blog post using a textbook writing style (no analogies, see skill).      
 Commit and push the bsidian vault when done (go-go-parc vault).    when you are done"

**Assistant interpretation:** A ticket with guide and diary, then the two changes I had proposed before: smoother walking first, then cheaper pixels whose saving goes into sharpness. A report in the vault at the end.

**Inferred user intent:** Walking should feel good in the glasses, on this laptop.

### What I did

- `test/spot.js` stands anywhere in the long world and draws one eye, without the page. `test/parts.mjs` leaves out one piece of a shader after another. `test/shift.mjs` draws from A, shows from B, and compares with a real picture from B.
- A first version of the moving pictures in `luma/eyes.js`.
- The guide.

### Why

- Earlier (LUMA-007) I had been fooled twice by comparing whole runs. So all versions take turns in one browser now.

### What worked

- With one world and swapped programs, the times repeat to about 0.1 ms, even at a load of 28. At 520 m one eye takes 10.2 ms. Without `noise` it takes 7.0, without outlines, corners and strokes 8.1.
- The very first moved picture was right. Of the points nearer than 6 m, half were astray by 11.3 pixels after 7 cm of walking, and by 0.0 when moved.

### What didn't work

- `node test/parts.mjs` first built one whole world for each version. It ended with `page.evaluate: Target page, context or browser has been closed` after 110 s: my own time limit. Building one world takes 12 s at this load. Now there is one world, and `onBeforeCompile` with `customProgramCacheKey` changes the programs.
- The scene pass then seemed to take 48 ms. The chip ran out of work in the middle of a picture, and the waiting was counted. Keeping the next pictures queued brought it to 9.7 ms.
- At the first place that a tool visits, a picture still took 25 ms, whatever was left out. There were 3 million triangles in 842 orders, in place of 61,000 in 41. A place that is added puts its meshes into the scene in its first step, also when it sleeps. I feared the same in the real page and checked it (`scripts/01-is-anything-drawn-that-sleeps.mjs`): 38 places, none drawn while asleep. Only the tool was wrong.

### What I learned

- `noise()` alone is a third of the time. I had expected pen strokes to be the largest part.
- The difference of colors is a poor measure. After a pure turn, which was always correct, it is nearly as large as after a moved step, because fine strokes are drawn anew.

### What was tricky to build

- The third number of `gl_Position` for the sky. With an ordinary projection, near = 0 lies behind the far plane and is cut off. `w - 2 * .08 * near` is linear as well and never leaves the range.
- Floor against edge: both change their distance from one corner to the next. `near` changes evenly on a floor, so a limit on the jump of `near` tells them apart.

### What warrants a second pair of eyes

- The limit `.02 + .12 * here` in `nearest`. It was chosen by calculation, not by trying many values.

### What should be done in the future

- The dots in the shade on the ground stick to the display. See chapter 6 of the guide.

### Code review instructions

- `worlds/luma/eyes.js`: `carry()`, `this.warp`, `this.nearest`. Then `node test/shift.mjs out 520,860` in `worlds/`.

### Technical details

- Cost of `present()` for both eyes: 0.52 ms before, 1.01 ms now. Collecting the distances: 0.02 ms.
