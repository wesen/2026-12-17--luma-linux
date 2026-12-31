---
Title: Diary
Ticket: LUMA-011
Status: active
Topics:
    - rendering
    - stereoscopy
    - performance
    - webgl
    - web
DocType: reference
Intent: long-term
Owners: []
RelatedFiles: []
ExternalSources: []
Summary: "Evidence, decisions and delivery for the research guide."
LastUpdated: 2026-12-27T22:12:08.962509618-05:00
WhatFor: ""
WhenToUse: ""
---

# Diary

## December 27, 2026 · Establishing provenance

I found a clean checkout at 9cc68f3 and the import recorded by worlds/SOURCE.md at b84a28a. I extracted the December 25 archive in a fresh temporary folder. The archive contains no Git history. I used the import as a comparison base and checked relative filenames and exact file bytes, without assuming the archive had a single latest engine.

I kept the scripts and evidence here. The large original snapshot remains external because the terminal state note leaves the book license unresolved and the guide is reproducible from the original ZIP.

## Experiments and decisions

The four unchanged scenes gave identical placement fingerprints. Five later programs demonstrated additional APIs. I probed the actual esbuild entry with each substituted tree and found the same two missing exports. Inspection revealed separate runtime collisions for pair readiness, exposure and lamps. This made a deliberate renderer port preferable to copying the newest folder.

I tried importing the game URL parser under Node. It pulled in lab.js and needed matchMedia. For the generation comparison I used the two explicit settings from floorOf and retained browser URL tests in the plan. The games returned different geography for authored and generated layouts. Patch direction and a scratch sequence exposed a source-ahead Understorey and three overlapping work-in-progress changes.

## Checks and limits

The local TypeScript and Node tests passed. The book source build, term order, chapter 28 assertions and both game shader source checks passed. The chapter check printed `chapter 28 holds`. No full Rollup package, GPU comparison, hardware playtest or engine migration was attempted. The guide distinguishes earlier LUMA-009 measurements from the new probes.

The next engineering checkpoint is a reproducible private import and a stock browser baseline followed by the chapter valley in two eyes.

## Delivery

Uploaded the design document as a bundle with a two-level table of contents. The cloud receipt confirms upload. Physical device synchronization was not checked.

```text
OK: uploaded LUMA-011 Integrating Worlds with Luma.pdf -> /ai/2026/12/27/LUMA-011
```

## Project report, 27 December

The first guide predates implementation. I traced the delivered visit and compared it with the guide, especially the difference between a role-based valley and a generated floor. The earlier eye test used the local renderer. I added scripts/06-reproject.mjs and ran it in Chrome through the loopback reader. It measures the effect of changing the presentation pose on three imported scenes in one synchronous evaluation per scene. A repeated fresh draw yielded zero difference. The experiment does not compare frame times. See various/reproject.txt.

## Newcomer review, 28 December

Automatic approval initially blocked sending the report to an external reviewer. After explicit user authorization the first Pi command left no output. Retrying from the repository root produced one substantive simulated reading by lunaroute/deepseek-4.1-flash. See sources/worlds-v1.md and sources/worlds-v1-review.txt. No repository context or tools were supplied. Pi reported an unrelated duplicate extension registration.

The reader recovered the two failed replacement experiments and the meaning of the RGB comparison. They also described a two-eye draw in a mouse trace. Move the single-camera distinction earlier and state which branches are active. Answer the map question in the opening, define the products and night codes there, and distinguish preparing a graph from drawing pixels. Explain the presentation contract, role of the print and inverse depth, the ready naming collision, and why layers do not count GPU calls. The reviewer saw diagram definitions only. Check them locally and provide a representative real rendering to accompany the error figures.

Technical check before editing: the smoke test checks variation in the left target and differences between targets, not independent variation in each. Pickup checks only require a taken trace after placement. Tighten these statements. Distinguish the simulated tracker test from the offline image comparison.

## Publication, 28 December

Revised the opening, control paths, stage lifecycle, optics and evidence limits. The second run of the image experiment saved a left-eye comparison and gave a byte-identical measurement log. Inspected the PNG and rendered the two diagrams with the vault publisher’s local Mermaid package. Verified three vault links, metadata and table calculations via scripts/09-vault.py. The full report and PNG were committed alone in go-go-parc commit c844f633b3f340a6c6539bd202e5f1a1c56197f4. The remote main reference matched. No physical headset or matched speed benchmark was part of this report.
