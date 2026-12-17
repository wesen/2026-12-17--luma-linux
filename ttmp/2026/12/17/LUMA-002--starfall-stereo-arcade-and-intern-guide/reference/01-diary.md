---
Title: Diary
Ticket: LUMA-002
Status: active
Topics:
    - backend
    - websocket
DocType: reference
Intent: long-term
Owners: []
RelatedFiles: []
ExternalSources: []
Summary: ""
LastUpdated: 2026-12-17T10:19:10.350084014-05:00
WhatFor: ""
WhenToUse: ""
---

# Diary

## Step 1: Publish the project report and build Starfall

I wrote and pushed the requested project report before implementing the second page. I then extracted the existing camera and bridge client, built a five-wave shooter and placed it on the attached stereo output. The original demo remains available.

### Prompt Context
**User prompt (verbatim):** "make a second one with a sick space invaders game leveraging the capapbilities of the glasses"

**User prompt (verbatim):** "create a docmgr + Create  a detailed analysis / design / implementation guide that is for a new intern, explaining all the parts of the system needed to understand what it is, with prose paragraphs and bullet point sand pseudocode and diagrams and api references and file references. It should be very clear and technical. Store in the ticket and the nupload to remarkable.


but first,  write a detailed project report for the obsidian vault as a deep dive technical analysis blog post using a textbook writing style (no analogies, see skill).
 Commit and push the bsidian vault when done (go-go-parc vault)."

**Assistant interpretation:** Write the hardware deep dive first, add an original head-tracked arcade page, then teach the system and deliver the guide.

**Inferred user intent:** A playable second application and an intern's practical entry point.

**Commit (code):** b856cc1 — "Run SDK 2.4.3 locally and document measured tracking and stereo timing"

### What I did
Published the LUMA-001 report as go-go-parc 0c6e695 with only the new Projects note staged. Created LUMA-002. Added TypeScript gameplay, a Redux Toolkit and React HUD, shared web/xr.js, procedural ships and audio, browser tests and a game option for show.sh.

### Why
One pose and one simulation update govern both eyes. Sending each frame through React would needlessly repeat HUD work. The WebSocket already provides the pose stream, so there is no extra HTTP data query.

### What worked
The JSX bundler probe printed 19.3.1 and function for React and createSlice. pnpm run build passed. node smoke.mjs 'http://127.0.0.1:8001/?test&ws=ws://127.0.0.1:8766' on the isolated simulator measured 95409 and 94092 green samples in the stereo halves. node game-smoke.mjs scored 200, exercised pause, defeat and retry, and verified stale-mode geometry, tracking holds, recovery and M. I inspected title, action and stereo captures.

### What didn't work
pnpm view @types/three@0.187.0 version --fetch-retries=0 returned "getaddrinfo ENOTFOUND registry.npmjs.org" in the sandbox. Host pnpm resolved the package. The first immediate window replacement left "can't find pane: luma-display" on capture. A fresh tmux launch with sh -x ./show.sh game produced two i3 successes. The first failure's exact cause remains unknown.

### What I learned
The real SDK eventually reported sbs90. An immediate reply to a mode change is still insufficient evidence. The initial running game had status=1 at 120 poses/s. A reset_tracking request was acknowledged and 42 of the next 120 samples were stable.

### What was tricky to build
The Chrome viewport can change after the page receives hello. Both pages listen for resize and use the measured Ultra layouts. The game preserves the last rendered camera when input is invalid and establishes a local origin again on recovery.

### What warrants a second pair of eyes
Tests verify code and geometry. A wearer still needs to check perceived alignment and comfort across a full campaign. The synthetic test does not complete all five waves.

### What should be done in the future
Write and deliver the guide, record the final tracking status and check the repository.

### Code review instructions
Start at game/main.tsx, game/art.ts, game/hud.tsx and web/xr.js. Run pnpm run build then node game-smoke.mjs with the page server up.

### Technical details
Window 73400323 measured 3840×1200 at 2880,0. The game uses the local origin for R so other clients keep their own reference poses.
