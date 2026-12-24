---
Title: Draw the right eye from the left one
Ticket: LUMA-009
Status: active
Topics:
    - vr
    - performance
    - webgl
DocType: index
Intent: long-term
Owners: []
RelatedFiles: []
ExternalSources: []
Summary: 'The right eye is made from the left one, and the world moves more often.'
LastUpdated: 2026-12-24T14:29:21.004041855-05:00
WhatFor: ""
WhenToUse: ""
---

# Draw the right eye from the left one

## Overview

The right eye takes most of its picture from the finished left one. Only gaps and things within 40 m are drawn for it. In the same run it takes about half as long on the graphics chip. The time is used to move the world more often where that fits.

- Diary: [reference/01-diary.md](./reference/01-diary.md)
- Code: `worlds/luma/eyes.js`, `worlds/luma/turns.ts`, `worlds/luma/world.ts`
- Tests: `worlds/test/lend.mjs`, `worlds/test/versus.mjs`

Open: nobody has seen it in the glasses, and it is not measured on a quiet computer.

## Key Links

- **Related Files**: See frontmatter RelatedFiles field
- **External Sources**: See frontmatter ExternalSources field

## Status

Current status: **active**

## Topics

- vr
- performance
- webgl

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
