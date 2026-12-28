---
Title: Diary
Ticket: LUMA-017
Status: active
Topics:
    - rendering
    - performance
    - webgl
    - stereoscopy
DocType: reference
Intent: long-term
Owners: []
RelatedFiles: []
ExternalSources: []
Summary: "Research and delivery record for the streaming region design."
LastUpdated: 2026-12-28T12:02:52.338756455-05:00
WhatFor: ""
WhenToUse: ""
---

# Diary

## Step 1: Separate composition from placement

I traced the imported chapter 28 listing and the local long walk at 0003015. The scope is a guide and verification of a candidate boundary. No production change was requested.

### Prompt Context
- **User prompt (verbatim)**

Cool, creat ea new ticket, and Create  a detailed analysis / design / implementation guide that is for a new intern, explaining all the parts of the system needed to understand what it is, with prose paragraphs and bullet point sand pseudocode and diagrams and api references and file references. It should be very clear and technical. Store in the ticket and the nupload to remarkable.

(do one deepseek review)

**Follow-up (verbatim)**

we want striking vistas and such, the examples in the book are usually really striking, is that because a lot of things are done "manually" ?

**Assistant interpretation** Design a continuous generated walk with deliberate visual composition.

**Inferred user intent** Preserve the visual character of the examples over long distances.

### What I did
- Used Node 24 and the existing browser harness with the generated book library. Compared seed 7 under two casts and exercised the local renderer’s lamp storage. Compared two target placements across the available route.

### Why
- A spot address is a candidate for reuse. A foreign compiled part depends on a different library. The influence of the terrain needs a separate test.

### What worked
- The book planned 5,234 unique spots. The second probe added a native compile control and a nine-lamp round trip. Both scripts exit successfully. See various/lamps.txt and various/sightlines.txt.

### What didn't work
- Both local.compile(donor) attempts in scripts/regions.mjs reported Cannot read properties of undefined (reading 'name'). The scripts deliberately capture that diagnostic. The route-relative midpoint also failed at Hollow.

### What I learned
- An explicit location can matter more than hundreds of filler placements. The book actively excludes tall vegetation from certain views.

### What was tricky to build
- Separate address identity from render slots, and separate high-resolution terrain visibility from what distant tiles actually draw.

### What warrants a second pair of eyes
- Validate the visual hierarchy and collision envelope of real local asset ports. A proxy lamp is only a lifecycle check.

### What should be done in the future
- Start with the Gorge approach. Preserve Hollow as a negative fixture.

### Code review instructions
- Read bareplaces.js and biotope.js before vast.js. Compare the first scripts/regions.mjs run in various/regions.txt with the final extended run in various/lamps.txt.

### Technical details
- Teaching plan for a TypeScript intern new to the repository. Start with entering the valley, explain view and role declarations, then ownership and scheduling, followed by measured failures, proposed data flow, implementation checkpoints and checks. Use the lamp and the blocked landmark throughout.

## Step 2: Review, revise and deliver

The single newcomer review informed the final guide. Application code is unchanged.

### Prompt Context
- Same user request as Step 1, including one DeepSeek review and reMarkable delivery.

### What I did
- Sent the guide body alone via Pi to lunaroute/deepseek-4.1-flash with tools and context files disabled. Saved the first draft, feedback and revision notes in sources/.

### Why
- Check whether an intern can distinguish book planning, local rendering and proposed changes.

### What worked
- Review status 0. The in-memory esbuild JSON import probe found the package name. docmgr doctor passed. The receipt in various/upload.txt confirms cloud delivery.

### What didn't work
- The reviewer inferred multiple owners for one cell. The draft also made the doorway sound reachable. After delivery bwrap failed to remount /newroot/mnt/pico with No such device. Retried the ticket bookkeeping outside the sandbox.

### What I learned
- Lamp removal explains shared lists. Explicit eye offsets and a triangle diagram make the geometry reproducible.

### What was tricky to build
- Separate generation completion from publishing before arrival and keep the camera under user control.

### What warrants a second pair of eyes
- Review the outside-trail footprint and silhouettes once implemented.

### What should be done in the future
- Use the open implementation checklist in tasks.md.

### Code review instructions
- Compare sources/regions-v1.md and the guide against sources/revision-notes.md. Read both experiment scripts before interpreting results.

### Technical details
- Source revision 0003015. Delivery is /ai/2026/12/28/LUMA-017/LUMA-017 Composing and Streaming Worlds.pdf. Hardware sync and visual acceptance remain unverified.
