---
Title: Explore Understorey and Ninety-Nine in Luma
Ticket: LUMA-014
Status: active
Topics:
    - webgl
    - rendering
    - stereoscopy
DocType: index
Intent: long-term
Owners: []
RelatedFiles:
    - Path: repo://reverie/luma/pilot.ts
      Note: Feet movement
    - Path: repo://worlds/luma/visits.js
      Note: Game and chapter lifecycle
    - Path: repo://worlds/test/collection.mjs
      Note: Chrome regression tests
ExternalSources: []
Summary: "Explore generated floors and nights using Luma movement, maps and notes."
LastUpdated: 2026-12-27T23:04:34.468251996-05:00
WhatFor: ""
WhenToUse: ""
---

# Explore Understorey and Ninety-Nine in Luma

Parent [LUMA-011](../LUMA-011--bring-the-worlds-library-and-games-to-luma/index.md) · [Tasks](tasks.md) · [Implementation diary](reference/01-diary.md)

Run `./luma.sh --sim --understorey=floor-2` or `./luma.sh --sim --ninety-nine=night-2` from worlds after `pnpm collection`. Walk with WASD, toggle the lamp with L, jump with Space and use G for the map. M offers the next world and a choice of product. E reads nearby points and J opens the Luma journal.

The source games provide generation, scene construction and navigation. The visits share a display loop with the fork. The full browser titles remain the place to play their story, encounters and progression. A visit records the product, seed code, horizontal coordinates, floor elevation and heading. This is a location bookmark and does not serialize the simulation.

## Later

- Bring game-specific progression and encounters into stereo and test a complete run of each game.
- Verify saved trails on reload and return to multiple decks at the same coordinates.
