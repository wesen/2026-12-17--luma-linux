---
Title: Diary
Ticket: LUMA-015
Status: active
Topics:
    - performance
    - rendering
    - stereoscopy
    - webgl
DocType: reference
Intent: long-term
Owners: []
RelatedFiles: []
ExternalSources: []
Summary: "Investigation, implementation and validation record for LUMA-015."
LastUpdated: 2026-12-28T00:34:02.581391284-05:00
WhatFor: ""
WhenToUse: ""
---

# Diary

## Step 1: Establish the comparison point

I found the previous visits integration in the working tree on top of 9cc68f3. A measurement against that older commit would have no imported worlds to run. I isolated the delivered code in its own commit before modifying any rendering logic. The previous ticket directories remain outside the new commits.

### Prompt Context

**User prompt (verbatim):**

Then create a docmgr ticket for:

I've ported several existing optimizations, but I haven't done a dedicated performance optimization pass on the new worlds yet.

| Optimization | New worlds |
|---|---|
| Adaptive rendering resolution | ✅ |
| Head-motion reprojection | ✅ |
| Frame scheduling | ✅ |
| Shared shadow and exposure calculations | ✅ |
| Stereo-aware visibility culling | ✅ |
| Right-eye rendering reuse | ❌ |
| Optimized noise shaders | ❌ |
| Distance-based animation throttling | ❌ |
| Simplified postprocessing | ❌ |

---

Create  a detailed analysis / design / implementation guide that is for a new intern, explaining all the parts of the system needed to understand what it is, with prose paragraphs and bullet point sand pseudocode and diagrams and api references and file references. It should be very clear and technical. Store in the ticket and the nupload to remarkable.


Then implement, commit at appropriate intervals and keep a detailed diary as you work (using the diary format from the skill)

When done,  write a detailed project report for the obsidian vault as a deep dive technical analysis blog post using a textbook writing style (no analogies, see skill).
 Commit and push the bsidian vault when done (go-go-parc vault).

**Assistant interpretation:** Measure and optimize the integrated visits, deliver the guide first, publish findings afterwards.
**Inferred user intent:** Know how much actual improvement came from each change and learn to reproduce it.
**Commit (code):** a535499 — Integrate the Worlds reader and native visits with the Luma display

### What I did
- Inspected the generated stages and the fork, ran pnpm test and used Chrome to run test/visit-cost.mjs against a loopback site in tmux.

### Why
- Comparing a complete game to a visit would combine different simulation and interface costs.

### What worked
- Type checking and four test files passed. The new benchmark reports Intel Iris Xe and reads the final target at 1920 by 600. See various/untuned.txt.

### What didn't work
- The initial git add failed with “Unable to create '/home/manuel/code/wesen/2026-12-17--luma-linux/.git/index.lock': Read-only file system”. Retried with scoped authorization.

### What I learned
- The native game stages already suppress some rays. They do not implement the local colored and depths methods. The stage tick separates session work from live visual updates.

### What was tricky to build
- The browser must complete its first pair before the benchmark takes control. Holding the viewer's refresh callback afterwards avoids two writers to the same target. The final pixel read deliberately synchronizes the measurement.

### What warrants a second pair of eyes
- A synchronized pair includes waiting. Do not infer refresh rate or wearable latency from this measurement.

### What should be done in the future
- Compare orders of execution and check the delivered image against an independently drawn right eye.

### Code review instructions
- Start with worlds/test/visit-cost.mjs. Inspect the actual viewport, heading, readback and sampled work before interpreting the medians.

### Technical details
- The benchmark draws four warm pairs, then 24 timed ones. At 20 simulated steps per second that is 1.2 seconds of simulation. The measured wall time varies.

## Step 2: Write and review the guide

I wrote the design against the baseline before implementing it. The user authorized the two separate manuscript reviews. Pi returned a substantive newcomer reading of the guide with tools and project context disabled.

### Prompt Context
See Step 1. The goal here is to make the change order and the experiment reproducible.

### What I did
- Checked the proposed work against the native stage tick, shader construction and blur calls and submitted the complete draft through lunaroute/deepseek-4.1-flash. See sources/guide-review.txt.

### Why
- A reader tracing the right eye must distinguish publication of a completed buffer from projection at presentation time.

### What worked
- The reader correctly predicted the missing-wall failure and separated measured baseline from proposed changes.

### What didn't work
- The reader could not identify the installer. The draft already named pnpm collection, but it did not spell out that this script invokes Python. The simulated reader also placed publication after presentation.

### What I learned
- The installer command, material creation order and scheduling boundary need explicit wording.

### What was tricky to build
- Timing decisions require a reference spread. Use the two test orders to identify overlapping ranges instead of inventing a percentage threshold.

### What warrants a second pair of eyes
- The guide proposes a new approximate stereo mode. The later tests must quantify image differences and validate real output.

### What should be done in the future
- Add exact pass order, phase assignment, option contract and comparison rule before delivery.

### Code review instructions
- Compare sources/guide-v1.md to the corrected design document. Check stage.js declarations for U and waterU and the local rests method.

### Technical details
- Phase is allocated once per owner, while the modulus changes with the interval. Product uniforms are copied into derived materials during construction.

Guide delivery verified with remarquee cloud ls at /ai/2026/12/28/LUMA-015 as LUMA-015 Optimizing Worlds Visits after revising the draft. The upload output was truncated, so I used the independent directory listing.

## Step 3: Introduce independent switches for three kinds of work

Guide and baseline commit ca4307a precedes this change. The shared helpers first served the local TwoEyes class. Pulling them into detail.js keeps the numerical choices identical in the new visit modules.

### Prompt Context
- See Step 1. Implement the requested work in reviewable increments after guide delivery.

### What I did
- Moved table lookup and branch scheduling into detail.js. Added a separate esbuild entry. Patched all three pinned stages during collection and carried tune through the viewer URL.

### Why
- A sampler must exist before U is copied to waterU. Replacing noise after material construction would miss compiled variants.

### What worked
- Node v24.18 loaded options and returned all four flags for fast. pnpm collection regenerated three stages. Chrome ran the three individual switches on valley28-4. See various/probe15.txt.

### What didn't work
- Node reported ERR_MODULE_NOT_FOUND for package 'three' in the new test. I switched to the bundled vendor import used in detail.js. All five test files then passed. The known duplicate ease warning remains.

### What I learned
- The first noise trial took 30.9 ms. Shader compilation and warm state vary between reloads.

### What was tricky to build
- The moving and acting loops must both honor a single decision. Increment the step once before building the moved set. Keep the full fresh tick.

### What warrants a second pair of eyes
- The shared phase cache assumes stable graph ownership. Visual sampling may lag an actor.

### What should be done in the future
- Run the ordered matrix with true independent right draws as control.

### Code review instructions
- Read collection/import.py stage(), then luma/detail.js and test/detail.test.ts. Run pnpm collection and pnpm test from worlds.

### Technical details
- The table has 65,536 half-floats. The retained glow pass runs horizontally then vertically at the native outer radius.

## Step 4: Give the right display its own projection of the left source

Commit 6cb9d40 provided the three visual switches. This step changes how many scene draws a visit submits. I left the local landscape's existing intermediate texture path intact.

### Prompt Context
- See Step 1. The requested right-eye reuse is approximate because the products expose final colour and a depth grid.

### What I did
- Changed binocular.world and present. Added --tune to the launcher. Started the matrix in luma-matrix and queued luma-checks to keep the GPU trials separate.

### Why
- The existing warp already handles a change of camera. Pair-local ownership keeps the display from using an obsolete right target.

### What worked
- sh -n luma.sh passed. Both book arrivals completed the two orders, with 24 draws for reuse compared with 48 for base. The control medians in garden-3 differed by 16.6 ms.

### What didn't work
- The ordinary collection check reads right target pixels. That assumption fails for a reused pair, so the new branch reads the displayed halves. Its full regression run is pending.

### What I learned
- The step can remain expensive. In garden-3 the step alone took 9.4 and 12.5 ms at the control medians for this measure.

### What was tricky to build
- An option for suppressing translation would wipe out eye spacing. I retained -view.ipd for the borrowed right when moves is false.

### What warrants a second pair of eyes
- Compare the presented halves with an independently drawn reference and with a flat duplicate. Check a zero baseline and the front camera.

### What should be done in the future
- Finish the game trials and verify the queued checks before interpreting the results.

### Code review instructions
- Inspect git diff for binocular.js, luma.sh, test/visit-cost.mjs, collection.mjs and visit-journal.mjs. Read the separate publication and display branches in that order.

### Technical details
- The timing process loaded its JavaScript before I added the post-trial quality check. The queued run invokes that check separately with reuse. Its timings stay out of the matrix.

## Step 5: Measure two orders and isolate viewport error

The matrix ran successfully with the four individual settings, control and combination, in both orders. The first quality assertion was too strict. I kept that failed log to document why the test changed.

### Prompt Context
- See Step 1. The practical question is how much work is saved and what changes on screen.

### What I did
- Recorded 48 trials in various/matrix.txt. Added the library selector and a browser check for profile links. Ran the journal test against the simulated bridge in base and fast modes.

### Why
- Mouse and glasses users need an explicit quality choice. Navigation must retain that choice when the viewer loads another document.

### What worked
- Five test files passed. Both journal runs preserved location, tracking and tuning. Local eye tests passed. The library test changed each of the 26 links repeatedly without appending duplicate tune values.

### What didn't work
- The initial zero separation comparison returned AssertionError [ERR_ASSERTION]: Expected values to be strictly equal. The valley difference was 0.00020775462962962962 rather than 0. See various/zero-exact.txt.

### What I learned
- The same left viewport was unchanged. Two viewport origins can produce tiny raster differences. Geometry and final RGB should be checked separately. The underlying driver cause remains unproven.

### What was tricky to build
- I compared the actual lens, rotation and translation uniforms for both destinations exactly. I also required the mean difference to be below one representable 8-bit code value. This limits average error only.

### What warrants a second pair of eyes
- Inspect the small area of high error near occlusion edges. The quality probe uses reuse alone so shader and blur differences cannot be mistaken for projection error.

### What should be done in the future
- Finish the new image run and the complete collection test. Keep the default independent until real headset use is evaluated.

### Code review instructions
- Run scripts/results.py. For the denominator use the mean of two base medians for the same scene. Inspect raw step medians before attributing an improvement to a shader.

### Technical details
- The combined trial means of medians were 16.45, 40.85, 38.55 and 22.25 ms. Noise, motion and post each had overlapping ranges with the control in at least one scene.

The corrected run passed all four views. The largest zero baseline error was 0.000208 codes on average. Every pair reported equal geometry inputs and unchanged left pixels. Projected errors were lower than flat duplicates across all four arrivals. The image trials overlapped browser regressions, so their timing fields are excluded.

## Step 6: Review the report with a newcomer

Implementation and measurement commit e59e726 includes the image evidence and library selection. The full collection run now passes 23 destinations. The report draft still said it was running when I sent it for the authorized review.

### Prompt Context
- Step 1 and explicit authorization for both drafts via Pi using lunaroute/deepseek-4.1-flash with tools and repository context disabled.

### What I did
- Sent only the article body, saved sources/report-review.txt and compared the reader's account to matrix.txt and the completed regression logs.

### Why
- The reader must distinguish drawing, projecting and updating a simulated moment before interpreting the headline result.

### What worked
- The review identified the missing-wall failure, both controls and the limits of the measurements. Pi returned status=0. The flowchart rendered with Mermaid 11.15.0 at 695.5 by 1108.3125.

### What didn't work
- The draft made it possible to read the headline as three separate speedups. The reader expected per-pixel depth and could not see where the image differences occurred.

### What I learned
- The overview should introduce the 160 by 100 grid and the timed operation before the results.

### What was tricky to build
- A mean error cannot locate a failure. I will add a reproducible figure from the existing image probe.

### What warrants a second pair of eyes
- Look at the captured image and check which regions actually differ before writing a caption.

### What should be done in the future
- Move the publication explanation ahead of the diagram, define branch owner, describe the table period in shader space, explain rounding before the test criterion and update regression status.

### Code review instructions
- Read sources/report-review.txt from the first question through the evidence comments. Check the article against the recorded samples and the figures against the original pixels.

### Technical details
- This was one newcomer review for the report. It was separate from the earlier guide review. I will check publication formatting and links locally.

## Step 7: Publish the measured comparison

The final article is in design-doc/02 and the matching Obsidian note is in Projects/2026/12/28. Vault commit 78037ed953c964d1014f6af6d171be8b74fcad16 is verified on origin/main.

### Prompt Context
- See Step 1. Publish the reviewed textbook report to go-go-parc while preserving unrelated edits.

### What I did
- Revised the explanations identified in Step 6. Added --figure to the cost test, captured the independent views, projected view and absolute error. Checked the picture visually and included the same PNG next to the vault article.

### Why
- The reader needs a direct view of localized error. A pixel correspondence test gives a quantitative comparison without assuming visual comfort.

### What worked
- The base64 probe decoded hi using Buffer and the capture reproduced an error of 4.38648. The rendered chart, relative image path, matching PNG bytes, YAML and article body all checked out. Git ls-remote confirmed 78037ed.

### What didn't work
- The review saw Mermaid source only. I verified the rendered figure locally. The copy tool warned that cp -n is non-portable. Targets were checked for absence before copying and byte-compared afterward.

### What I learned
- The valley difference image shows thin branches and the hanging structure clearly even though large areas have little error.

### What was tricky to build
- I kept editorial evidence in this ticket. Only the final article and figure went to the vault. Unrelated F12 and research files remain untouched.

### What warrants a second pair of eyes
- A physical display and wearer are still needed for a comfort judgment. Frame pacing under normal tracking remains unmeasured.

### What should be done in the future
- Later, compare moving-edge behaviour and thermal stability in a headset session before considering a new default.

### Code review instructions
- Run docmgr doctor --ticket LUMA-015. Inspect various/collection.txt for exit=0 and various/figure.txt for the reproduced image metric. The source branch stays local.

### Technical details
- From worlds run node test/visit-cost.mjs reuse valley28-4 --figure=/tmp against port 8251. Test code reads WebGL rows bottom first and writes each destination tile top first.
