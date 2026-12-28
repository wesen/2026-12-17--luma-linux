---
Title: Measure and optimize the Worlds visits renderer
Ticket: LUMA-015
Status: complete
Topics:
    - performance
    - rendering
    - stereoscopy
    - webgl
DocType: index
Intent: long-term
Owners: []
RelatedFiles:
    - Path: repo://ttmp/2026/12/28/LUMA-015--measure-and-optimize-the-worlds-visits-renderer/various/untuned.txt
      Note: Integrated baseline samples
    - Path: repo://worlds/test/visit-cost.mjs
      Note: Fixed-work trial
ExternalSources: []
Summary: Measure visit rendering costs and implement four independently testable changes.
LastUpdated: 2026-12-28T00:59:10.498782021-05:00
WhatFor: ""
WhenToUse: ""
---

# Measure and optimize the Worlds visits renderer

## Overview

LUMA-015 follows the LUMA-011 through LUMA-014 integration. Start with the [intern guide](design-doc/01-optimizing-worlds-visits-on-the-luma-display-an-implementation-guide.md), [investigation diary](reference/01-diary.md), [tasks](tasks.md) and [changelog](changelog.md). The comparison point is the integrated visit path at a535499. The original browser titles and the existing local landscapes are controls.

The main question is which changes reduce work while preserving useful stereo imagery. Keep the timing data separate from display cadence, image quality and startup.

## Implementation and evidence

Read the [project report](design-doc/02-what-one-eye-can-tell-us-about-the-other.md) for the results. Use the [trial analysis](scripts/results.py) to check the raw [timings](various/matrix.txt) and [image comparisons](various/quality.txt).

The guide is in the reMarkable folder `/ai/2026/12/28/LUMA-015` as **LUMA-015 Optimizing Worlds Visits**.

Run `pnpm collection` in `worlds`, serve `web` on loopback port 8251 and run the following from that directory for the cost comparison.

```sh
node test/visit-cost.mjs base,noise,motion,post,reuse,fast,fast,reuse,post,motion,noise,base
node test/visit-cost.mjs reuse
pnpm test
pnpm test:eyes
node test/visit-journal.mjs
node test/visit-journal.mjs fast
pnpm test:collection
```

The first invocation now also checks images after timing each reuse profile. The captured matrix predates that addition. The separate reuse run supplies the recorded image results.
