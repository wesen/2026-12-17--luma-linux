---
Title: Measure and optimize the Worlds visits renderer
Ticket: LUMA-015
Status: active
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
LastUpdated: 2026-12-28T00:34:02.391165555-05:00
WhatFor: ""
WhenToUse: ""
---

# Measure and optimize the Worlds visits renderer

## Overview

LUMA-015 follows the LUMA-011 through LUMA-014 integration. Start with the [intern guide](design-doc/01-optimizing-worlds-visits-on-the-luma-display-an-implementation-guide.md), [investigation diary](reference/01-diary.md), [tasks](tasks.md) and [changelog](changelog.md). The comparison point is the integrated visit path at a535499. The original browser titles and the existing local landscapes are controls.

The main question is which changes reduce work while preserving useful stereo imagery. Keep the timing data separate from display cadence, image quality and startup.
