---
Title: Diary
Ticket: LUMA-014
Status: active
Topics:
    - webgl
    - rendering
    - stereoscopy
DocType: reference
Intent: long-term
Owners: []
RelatedFiles: []
ExternalSources: []
Summary: "Explore generated floors and nights using Luma movement, maps and notes."
LastUpdated: 2026-12-27T23:14:33.011312595-05:00
WhatFor: ""
WhenToUse: ""
---

# LUMA-014 implementation diary

## 2026-12-27

I kept each product’s islandOf, Host.make, Feet, Net, Been and MapSheet. Pilot supplies velocities, Feet integrates them once, and the map is painted onto the existing journal board on demand. The actor follows the wearer via session.guest. Night visits use the school corridor displacement. The map and steps persist locally by product code. The original game saves and the Luma journal remain separate.

Run `pnpm test:collection` from worlds. [The full smoke run](../various/complete.txt) covers release startup, eleven stereo scenes, movement, two pickups, the mouse journal and the first floor and night. [The second seeds](../various/pair.txt) cover maps on both games after the shadow and reflection changes. [Navigation](../various/navigation.txt) rechecks the mouse photo and chapter cases. Earlier visits and maps logs include the initial mock journal 404 and broken cover path. Both were addressed in the subsequent runs.

The test compares RGB data in each eye buffer and measures camera separation. It cannot establish perceptual comfort. Only the named seeds and examples were exercised.
