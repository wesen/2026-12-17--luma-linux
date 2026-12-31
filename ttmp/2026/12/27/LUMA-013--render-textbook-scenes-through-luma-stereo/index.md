---
Title: Render textbook scenes through Luma stereo
Ticket: LUMA-013
Status: active
Topics:
    - webgl
    - rendering
    - stereoscopy
DocType: index
Intent: long-term
Owners: []
RelatedFiles:
    - Path: repo://worlds/build.mjs
      Note: Shared Three module
    - Path: repo://worlds/luma/binocular.js
      Note: Shared optics and reprojection
    - Path: repo://worlds/luma/world.ts
      Note: Display scheduler and journal
ExternalSources: []
Summary: "Run eleven textbook programs through the shared Luma optics."
LastUpdated: 2026-12-27T23:04:34.358757762-05:00
WhatFor: ""
WhenToUse: ""
---

# Render textbook scenes through Luma stereo

Parent [LUMA-011](../LUMA-011--bring-the-worlds-library-and-games-to-luma/index.md) · [Tasks](tasks.md) · [Implementation diary](reference/01-diary.md)

Start with `cd worlds && ./luma.sh --sim --book`. Use `--book=game28-1` for a collecting example. The generated book chapter table is the allowlist. Every program uses its own compiler bindings and native print. A full page navigation replaces the engine when changing visits.

The original engines disagree on exported helpers and stage methods. Sharing the binocular calculations lets us use the existing scheduler and leave the fork’s shader optimizations intact. The cost is a separate engine download per product and two full eye draws on visits. This differs from the proposed wholesale engine merge in the original guide.

## Later

- Measure sustained performance and check tilted water, depth comfort and alignment on physical Luma glasses.
- Evaluate right-eye reuse for each new shader family against independent rendering.
