---
Title: Import the Worlds reader and playable collection
Ticket: LUMA-012
Status: active
Topics:
    - webgl
    - rendering
    - stereoscopy
DocType: index
Intent: long-term
Owners: []
RelatedFiles:
    - Path: repo://worlds/collection/import.py
      Note: Pinned installer and chapter links
    - Path: repo://worlds/collection/index.html
      Note: Collection home
ExternalSources: []
Summary: "Build a local reader and playable library from the pinned archive."
LastUpdated: 2026-12-27T23:04:34.257964909-05:00
WhatFor: ""
WhenToUse: ""
---

# Import the Worlds reader and playable collection

Parent [LUMA-011](../LUMA-011--bring-the-worlds-library-and-games-to-luma/index.md) · [Tasks](tasks.md) · [Implementation diary](reference/01-diary.md)

Run `cd worlds && pnpm collection`, then `pnpm reader`. Open [the library](http://127.0.0.1:8080/). The reader and full games require no tracker. Launch a walk from the library or one of the eight linked chapters.

The build consumes the supplied ready releases. Repacking three networks of authoring dependencies would add another source of changes. The original archive remains the rebuild input and the three complete browser applications stay off the journal bridge. The games retain their own controls and saves.

## Later

- Exercise all editor instruments and compare source rebuilds with the shipped releases before publishing.
