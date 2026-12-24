---
Title: A VR world on Programs that write worlds
Ticket: LUMA-006
Status: active
Topics:
    - rendering
    - stereoscopy
DocType: index
Intent: long-term
Owners: []
RelatedFiles: []
ExternalSources: []
Summary: "A head-tracked, two-eye night island on the Programs that write worlds library: faster drawing order, looks for two eyes, a small game, guide and diary."
LastUpdated: 2026-12-23T21:38:36.348036681-05:00
WhatFor: ""
WhenToUse: ""
---

# A VR world on Programs that write worlds

## Overview

A small VR world for the VITURE Luma Ultra on the library "Programs that write worlds": a night island with strayed lights and dark lamps, drawn for two eyes, following the head, played with the keyboard. Start it with `worlds/luma.sh`, or `worlds/luma.sh --sim` without glasses.

It runs and is tested with a simulated head. It has not been tried on the glasses yet. The lantern theme is a proposal. A gamepad and hands are designed (sections 7 and 14 of the guide) and not built.

## Key Links

- [Intern guide](design-doc/01-worlds-on-the-luma-ultra-intern-guide.md): the system, the design and what comes next
- [Diary](reference/01-diary.md): how it came about, with failures and numbers
- **Related Files**: See frontmatter RelatedFiles field
- **External Sources**: See frontmatter ExternalSources field

## Status

Current status: **active**

## Topics

- rendering
- stereoscopy

## Tasks

See [tasks.md](./tasks.md) for the current task list.

## Changelog

See [changelog.md](./changelog.md) for recent changes and decisions.

## Structure

- design/ - Architecture and design documents
- reference/ - Prompt packs, API contracts, context summaries
- playbooks/ - Command sequences and test procedures
- scripts/ - Temporary code and tooling
- various/ - Working notes and research
- archive/ - Deprecated or reference-only artifacts
