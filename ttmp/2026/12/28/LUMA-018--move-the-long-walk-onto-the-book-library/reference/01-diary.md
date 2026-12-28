---
Title: Diary
Ticket: LUMA-018
Status: active
Topics:
    - rendering
    - performance
    - webgl
    - stereoscopy
DocType: reference
Intent: long-term
Owners: []
RelatedFiles: []
ExternalSources: []
Summary: ""
LastUpdated: 2026-12-28T12:48:34.169921947-05:00
WhatFor: ""
WhenToUse: ""
---

# Diary

## Step 1: From a lamp that would not compile to one merged library

I traced the lamp failure of LUMA-017, compared the two libraries and tried the merge in a scratch folder before designing it. The walk ran on the merged library at the first attempt. Application code is unchanged at b73603d.

### Prompt Context

- **User prompts (verbatim)**

why did the book lamps not work?

what else differs in the framework? the local one is much better at performance, but the book one is sick in its functionality.

yes. Create a new docmgr ticket for that, and Create  a detailed analysis / design / implementation guide that is for a new intern, explaining all the parts of the system needed to understand what it is, with prose paragraphs and bullet point sand pseudocode and diagrams and api references and file references. It should be very clear and technical. Store in the ticket and the nupload to remarkable. (one deepseek review).

- **Assistant interpretation:** a design guide with evidence for moving the walk onto the book's library, starting with a trial in one chapter. No implementation.
- **Inferred user intent:** the book's features at the walk's speed.

### What I did

- Ran a three-way merge with b84a28a as the base, resolved nine conflicts by script, and drew all twelve chapters with both libraries.
- Ran the unit, stereo and page tests on the merged copy, two rounds of timing, and two grown book scenes in stereo.

### Why

- LUMA-011 had counted the same nine conflicts without running a merged result. Whether the walk survives was the open question.

### What worked

- Pictures differ by at most 7 of 255. Stereo test output is identical. 43 of 43 unit tests and the page test pass.

### What didn't work

- `first25-1` in stereo: `Cannot read properties of undefined (reading 'children') at Planted.choose`. `valley28-4`: `Cannot read properties of undefined (reading 'add') at Copied.meshFor`. Both come from the pass name `gaps`. The script maps it.
- My first explanation for the torn crowns, a missing foliage shader, was wrong. They stay torn on the merged library and are whole when parts are not reduced.
- I first read the timing as "no clear difference". A second round of four runs per library shows Night Bloom about 11% slower.
- The first review call returned an empty file with status 0. The second returned a full review.

### What I learned

- Plants and terrain of the book inherit the walk's shader changes, because they copy the finished surface shader. Petals and smoke do not.

### What was tricky to build

- `vast.mjs` saves only the left eye, so equal pictures say nothing about the right one. `eyes.mjs` and the comparison with a fully drawn right eye cover that.

### What warrants a second pair of eyes

- Conflicts 6 and 9, where extra scenes are drawn for shadows and the mirror. The slower chapter.

### What should be done in the future

- Follow the open tasks. Revise LUMA-017 if the trial succeeds. It was not edited here.

### Code review instructions

- Read `scripts/01-merge.py` beside the conflict table in the guide, then `various/timing-2.txt`.

### Technical details

- Intel Iris Xe, Chrome, Node 24. Timing ran alone, all other checks in parallel. The archive is the one pinned in `worlds/SOURCE.md`.
