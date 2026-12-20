---
Title: Luma Ultra Sensor Lab
Ticket: LUMA-004
Status: active
Topics:
    - websocket
    - stereoscopy
DocType: index
Intent: long-term
Owners: []
RelatedFiles: []
ExternalSources: []
Summary: ""
LastUpdated: 2026-12-19T20:10:00.843424768-05:00
WhatFor: ""
WhenToUse: ""
---

# Luma Ultra Sensor Lab

This design-only ticket describes a laptop instrument for measuring motion, camera delivery, hand inference and recording while the glasses run an independent application.

Read the [intern guide](design-doc/01-luma-ultra-sensor-lab-intern-guide.md) first. Sections 1–4 explain the system and interface. Sections 5–9 specify the hardware probes, data contracts, geometry and replay. Section 10 gives a staged implementation and acceptance plan.

- [Synthetic full-width video and crop experiment](scripts/01-check-recording.py)
- [Camera descriptor layout experiment](scripts/02-frame-abi.cpp)
- [Investigation diary](reference/01-diary.md)
- [Tasks](tasks.md) and [change history](changelog.md)

The guide proposes a lab. Live sensor concurrency and tracking camera memory layout remain hardware research questions.
