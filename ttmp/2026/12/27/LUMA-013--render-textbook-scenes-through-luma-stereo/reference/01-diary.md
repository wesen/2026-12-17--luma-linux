---
Title: Diary
Ticket: LUMA-013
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
Summary: "Run eleven textbook programs through the shared Luma optics."
LastUpdated: 2026-12-27T23:14:32.869183369-05:00
WhatFor: ""
WhenToUse: ""
---

# LUMA-013 implementation diary

## 2026-12-27

I factored the eye targets, pose hold, depth reduction, reprojection, camera and foreground into binocular.js. The fork still owns the fast materials and right-eye reuse. pairReady names the finished pair because the new Stage.ready is a warmup method. The shared Three module prevents two renderer class identities. The install step takes the fork’s mirrored camera implementation and uses both eyes’ visibility volume for the main draw.

The [optics test](../various/eyes.txt) measured 1.324 mean error after late rotation against 22.342 without it. The [six lands](../various/page.txt) completed their loop but skipped performance judgment under load. The [original journal](../various/journal.txt) went between long and six. In [the visit test](../various/visit-journal.txt), a note survived a round trip from valley28-4 through game28-1 with steady simulator poses. The logged samples include shader startup and do not measure sustained frame rate. Run `node test/visit-journal.mjs` from worlds to repeat. I used the page test’s retry for bridge startup after an initial refused connection.
