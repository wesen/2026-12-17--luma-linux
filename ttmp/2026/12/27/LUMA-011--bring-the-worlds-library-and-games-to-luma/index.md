---
Title: Bring the Worlds library and games to Luma
Ticket: LUMA-011
Status: active
Topics:
    - rendering
    - stereoscopy
    - performance
    - webgl
    - web
DocType: index
Intent: long-term
Owners: []
RelatedFiles:
    - Path: repo://ttmp/2026/12/27/LUMA-011--bring-the-worlds-library-and-games-to-luma/scripts/01-compare.py
      Note: Pinned comparison against the December 25 archive
    - Path: repo://ttmp/2026/12/27/LUMA-011--bring-the-worlds-library-and-games-to-luma/scripts/02-scenes.mjs
      Note: Graph fingerprint experiment
    - Path: repo://worlds/SOURCE.md
      Note: Original library provenance
ExternalSources: []
Summary: "A measured plan for combining the local stereo renderer with the December 25 book and games."
LastUpdated: 2026-12-27T22:12:08.785180639-05:00
WhatFor: ""
WhenToUse: ""
---

# Bring the Worlds library and games to Luma

## Start here

Read [Integrating Worlds with Luma](design-doc/01-integrating-worlds-with-luma-an-intern-guide.md) for the code tour, experiments, architecture, implementation milestones and verification plan. Keep the local frame loop and use chapter 28's Understorey valley as the first stereo example. The full floor and night generators need their own gameplay work.

## Evidence

The source snapshot is `~/Downloads/worlds-workspace.zip`. The guide records its digest and extraction commands. No application sources were overwritten.

| Investigation | Probe | Recorded result |
|---|---|---|
| File inventory and dry merges | [01](scripts/01-compare.py) | [Comparison](various/comparison.txt) |
| Scene placement across engines | [02](scripts/02-scenes.mjs) | [Hashes](various/scenes.txt) |
| Generated floors and nights | [03](scripts/03-games.mjs) | [Counts](various/games.txt) |
| Browser entry link experiment | [04](scripts/04-link.mjs) | [Diagnostics](various/link.txt) |
| Branch patch order | [05](scripts/05-patches.py) | [Conflicts](various/patches.txt) |

See the [short checks](various/checks.txt), [diary](reference/01-diary.md), [tasks](tasks.md) and [changelog](changelog.md). The guide records the original design. The implementation shares the binocular renderer and keeps each product’s native compiler and materials. The tickets below track the delivered subset and remaining work.

## Implementation tickets

- [LUMA-012](../LUMA-012--import-the-worlds-reader-and-playable-collection/index.md) — Build a local reader and playable library from the pinned archive.
- [LUMA-013](../LUMA-013--render-textbook-scenes-through-luma-stereo/index.md) — Run eleven textbook programs through the shared Luma optics.
- [LUMA-014](../LUMA-014--explore-understorey-and-ninety-nine-in-luma/index.md) — Explore generated floors and nights using Luma movement, maps and notes.

## Delivery

The guide is in reMarkable Cloud under `/ai/2026/12/27/LUMA-011/LUMA-011 Integrating Worlds with Luma.pdf`.

## Project report

[How Worlds renders a textbook scene for two eyes](design-doc/02-how-worlds-renders-a-textbook-scene-for-two-eyes.md) covers the implementation and rotation experiment. Published in go-go-parc at commit c844f63.
