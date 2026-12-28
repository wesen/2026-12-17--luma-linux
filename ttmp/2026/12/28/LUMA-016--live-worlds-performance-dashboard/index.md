---
Title: Live Worlds performance dashboard
Ticket: LUMA-016
Status: complete
Topics:
    - performance
    - rendering
    - stereoscopy
    - webgl
DocType: index
Intent: long-term
Owners: []
RelatedFiles: []
ExternalSources: []
Summary: Instrument the active viewer and explain its scheduling decisions.
LastUpdated: 2026-12-28T01:15:41.801033759-05:00
WhatFor: ""
WhenToUse: ""
---

# Live Worlds performance dashboard

## Overview

Press **F3** to toggle diagnostics or **Shift+F3** to hold the readout. Open a visit with `perf=1` to measure from startup. Inspect `worlds.dashboard.latest` for numeric results.

Read [How Worlds schedules a stereo frame](design-doc/01-how-worlds-schedules-a-stereo-frame.md) for the architecture, measurements, formulae and reproduction procedure.

## Checks

- [Deterministic trace](scripts/trace.mjs) and [output](various/trace.txt). Run the script with Node 24 from the repository root.
- [Browser run](various/dashboard.txt) and [first run](various/first-dashboard.txt). Run `node test/dashboard.mjs` from worlds against web/ on loopback port 8251. An optional directory argument saves panel captures.
- [Regression output](various/regression.txt) for the existing eye and collection suites.
- [Review](sources/scheduler-review.txt) and [changelog](changelog.md).

## Scope

The current profile measures the active viewer. The standalone textbook editor and browser games retain their own display loops. Timers add overhead, the target is inferred from callbacks and no physical headset was measured.
