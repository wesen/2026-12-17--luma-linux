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

## Step 2: The library moves in, and a gate stands in First Light

I carried out steps 1 to 3 of the guide on the branch `luma-018-book-library`. The walk runs on the book's library, and its first book model stands over the way.

### Prompt Context

- **User prompt (verbatim):** "yes"
- **Assistant interpretation:** the answer to the open question. The library may be committed, and the trial can start.
- **Inferred user intent:** book content in the walk, without losing speed.

### What I did

- 5bfa46f: the library as delivered. 9cad6f3: our changes, `groupOf`, and shader replacements that fail loudly. Then the gate, with corner colours in the weld.
- Removed the pointer lock from the new `theater.js`, as our copy and the importer do.

### Why

- Two commits keep an untouched base for the next merge.

### What worked

- The whole route, the note, the single-file page, and the unit, stereo and picture tests.

### What didn't work

- My first check for lost shader replacements ran in the constructor and failed at once: the pen is only built for the first picture. It now runs when each program is rewritten.
- The 11% slowdown from step 1 was wrong. Separate runs of one library differ too much. Taking turns in one browser, with a control, shows no difference.
- One pasture picture differed by 39 of 255. Three repeats for each library agreed exactly. That picture had been drawn while other tests ran.

### What I learned

- All grown things of the book keep their colours at the corners. Without `hue` the gate would have been plain slate.

### What was tricky to build

- Colours depend on the palette, so they are mixed in `inksOf` and not stored once in the weld.

### What warrants a second pair of eyes

- `glowAt` and `inksOf` in `worlds/luma/vast.js`.

### What should be done in the future

- Look at the gate in the glasses. Decide about pushing: the repository is public.

### Code review instructions

- `git show 9cad6f3 -- worlds/luma/eyes.js`, then the gate commit. Run `node test/journey.mjs web 0 1250` in `worlds/` after `pnpm build`.

### Technical details

- Results: `various/chip.txt`, `chip-gate.txt`, `trial-page.txt`, `trial-gate.txt`.


## Step 3: Pull request, rebuild and report

The branch is on GitHub as pull request 4, on top of pull request 3. Both sites were rebuilt, and a report went into the vault.

### Prompt Context

- **User prompts (verbatim):** "yes, PR. rebuild, what should I see now? did we do all the work?" and "dude it's fine, this is all mine"
- **Assistant interpretation:** publish the branch, rebuild what the running servers show, and say what is still missing. The library is the user's own work.
- **Inferred user intent:** to see the result and to know its real state.

### What I did

- `pnpm collection`, then all 23 pages of `test/collection.mjs` in three parallel parts.
- Removed the caveat about redistribution from `worlds/SOURCE.md` and the pull request.
- Wrote the vault report, with one newcomer review.

### Why

- The reader on port 8080 and the page on port 8251 serve built files, so they showed the old walk until then.

### What worked

- The gate stands in both served pages. All 23 pages passed.

### What didn't work

- `gh pr edit` failed with a message about classic projects. `gh api -X PATCH` changed the text.

### What I learned

- Ten older commits of `luma-010-web-page` had never been pushed. They are part of this pull request until that branch is pushed.

### What was tricky to build

- Nothing.

### What warrants a second pair of eyes

- The view in the glasses.

### What should be done in the future

- Steps 4 and 5 of the guide.

### Code review instructions

- See the text of the pull request.

### Technical details

- `various/rebuilt-visits.txt`, `sources/vault-report-v1.md`, `sources/vault-report-review.txt`.

## Step 4: The book visits move to the shared library

Pull requests 3 and 4 are merged into main. The visits to the book now load `worlds/lib`. The games keep their own libraries.

### Prompt Context

- **User prompt (verbatim):** "you did a good job. do 1. 2. chop chop, no need for testing, we'll test when doing 3. stop before doing 3."
- **Assistant interpretation:** merge the pull requests, move the book visits, and leave tests and LUMA-017 for later.
- **Inferred user intent:** one library, quickly.

### What I did

- `BookEyes` in `luma/visits.js` sets noise, motion, glow and shadow timing through methods of the shared stage. `Stage.halos()` is new.
- `build.mjs` copies `lib/` to `build/visits/lib/`. `import.py` no longer unpacks or patches the book's library.
- Rebuilt both sites.

### Why

- A fix or a model now reaches the walk and the book visits at once.

### What worked

- Both builds finish.

### What didn't work

- Nothing failed. No test was run, as asked.

### What I learned

- The shared stage renews shadows on a counter. The visits need `darkens()` to skip the second eye, or the eyes could get different shadows.

### What was tricky to build

- The library cannot be bundled for the visits: its workers and its sound are loaded by address.

### What warrants a second pair of eyes

- With `tune=noise`, only programs that pass through `tailor` use the table now. Petals and smoke still compute their noise.

### What should be done in the future

- The open test in `tasks.md`.

### Code review instructions

- `luma/visits.js`, then `build.mjs` and `collection/import.py`.

### Technical details

- Branch `luma-018-visits-shared-library`, from main at 25bfa7c.
