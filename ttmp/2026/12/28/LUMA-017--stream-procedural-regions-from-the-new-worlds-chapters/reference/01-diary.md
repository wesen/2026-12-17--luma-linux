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
Summary: "Research, composition of First Light, and the guidebook with its readers."
LastUpdated: 2026-12-28T15:09:26-05:00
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

## Step 3: Compose First Light

The chapter went from a green corridor to a gorge with a gate for the sun, a basin and a way out. The full record is the workshop journal in the vault, with 22 entries and their pictures. This step only keeps what a programmer has to know.

### Prompt Context
- "Cool, I set you on effort max because I know it makes you do really nice artistic results." Then: keep screenshots, write a verbose vault report at every adjustment, publish and push it. Later: "remember there's a whole world out there", and "we can do optimization once it looks good".

### What I did
- `luma/compose.js` holds land, light and lines of sight as lists. `luma/planting.js` gives every kind of plant a place. `luma/ridge.js` lets far hills throw shade. `luma/valley.js` blends composed and usual land.
- The library got uniforms for colored light, crowns that let the sun through, and ink that fades on thin blades. All of them are 0 or off elsewhere.

### What didn't work
- The coarse ground (4 m) was drawn below the fine one (1 m) and stuck out of it at steep walls. I first repaired the symptom with a number for the shader and took that out again later.
- Rows of a planting table drew their random numbers by position. A new row moved all plants below it. Rows can now carry a number of their own.
- `toWay().side` is +1 on the left. I had used it the other way round in one rule.

### What was tricky to build
- Heights inside a living place count from the ground of the point 0, 0. A waterfall hung 1.17 m above its pool until I subtracted that.
- The mirror of the water draws the world again. It now asks whether still water is in view and near.

### What warrants a second pair of eyes
- `Ground.show()` rebuilds the index of coarse squares when fine ones arrive. `constrain()` in `long.ts` uses two different rules, one for composed land and one for the rest.

### What should be done in the future
- A look in the glasses. Then speed.

### Code review instructions
- Start with `luma/compose.js`, then `skyAt()` and `shaped()` in `luma/valley.js`. Check with `pnpm test` and `node studio/stroll.mjs`.

## Step 4: The guidebook and its readers

### Prompt Context
- "also write up a 'art director's guidebook' as you go", with code and many pictures, reviewed by DeepSeek, in `docs/`. Then: let about three personas build features with it and revise it afterwards.

### What I did
- Wrote the guide, sent the text to one DeepSeek call and ten pictures to another, and revised it. Both answers are in `sources/`, together with versions 1 and 2.

### What didn't work
- `pi -p` waits for stdin. In a background job stdin stayed open, and three reviews came back empty after five minutes each. `< /dev/null` helps. The shared skill explains it now.
- `--no-extensions` removes the provider `lunaroute`.

### What I learned
- About half of the findings were faults of the tools. Turning the camera by a positive number went to the left, and turning the sun went to the right.


## Step 5: Fill the world

### Prompt Context
- "this world feels so empty right now, but you know how to fill it, ecosystem, rules, vegetation, interest, etc... it's all there"
- "lush, interesting, really follow the awesome work from the book"

### What I did
- Ported the biotope engine of the book (`lib/biotope.js`) into the endless walk: squares of 64 m that grow while somebody walks, with dice that belong to the place and to the name of the layer.
- Gave each chapter a biotope, finds and ground of its own. Then composed the Dark and drafted the pasture.

### What didn't work
- I committed the Dark although the test "light changes slowly" had failed. The mist jumped from .5 to 1.26 at 2850 m, where my list ended. Fixed and amended. The test names the meter now, and `'usual'` makes such a jump impossible.
- The first shadow map of a session contained all grass. Fixed in `sift()`.

### What I learned
- The share of bare ground tells more about a picture than anything else that one can count. Full places have 21 to 29 percent.
- Beyond 44 m no small plants are drawn. The ground has to carry their color there (`away` in `.floor()`).

## Step 6: From painting to directing

### Prompt Context
- "start experimenting with the individual tasks / drafts / tools / starting points you are giving them, not just the guidebook, since then you can start working as an art director and have them do the brunt of the work"
- "start a separate guidebook for yourself on how to assign and prompt persona agents to do design work"

### What I did
- Moved everything that belongs to a chapter into one file, and proved with `.studio/samedata.mjs` and three pictures that nothing has changed.
- Wrote `check.mjs`, `round.sh` and `crew.sh`, and briefs with paint-overs. Seven agents so far: tools, clouds, mist (two), evening, pasture, canopy.
- `studio/wall.mjs` shows their pictures in the browser (`http://localhost:8299`). It is `studio/desk.mjs` since step 7.

### What didn't work
- `crew.sh take` forgot new files. It uses `git add -AN` before the diff now.
- The brief for the mist showed only what I did not want. Both programmers became too careful.
- I wrote that a hat was not in a picture. It was there, but I had only looked at a small sheet. I corrected it in three documents before publishing. Some numbers in the vault were wrong as well (lines moved, distance of small plants, a shortened quote). They are corrected and published again.
- Two pictures of drifting clouds made me change numbers that were right.

### What warrants a second pair of eyes
- `cloudShade()` in `lib/stage.js` and `.studio/clouds.mjs` do not agree at single places. The share of shade over a large area is what I rely on.

### What should be done in the future
- `test:page`, `test:eyes` and `test:collection` pass at 638735c. Run them again when the work of the next artists is in the world.

### Code review instructions
- Start with `worlds/luma/places/README.md` and `places/gorge.js`, then `compose.js`. Check with `pnpm test`, `npx tsc --noEmit` and `node studio/check.mjs gorge`.

## Step 7: A desk for the studio, five visitors, and two old faults

### Prompt Context
- "in the screenshot publishing app, always publish a screenshot with a little paragraph explaining what it shows / the context the image is taken and for what purpose, and who created it", then: consequences, persona and model, brief and directions, SQLite, tasks and projects, "add your verdict as well"
- "ok start varying indeed, and start pulling in glm-5.3-flash as well"

### What I did
- The wall became a desk (`studio/desk.mjs`, d66d559, f9b3032): pictures with purpose, maker, verdict and consequence, tasks, projects and personas, in `.studio/studio.db`.
- Took over the light in the forest (2164626), the evening (953aaec), the mist (5d39f50), the Open Pasture (3d302de) and the Long White (520f234). Drafted the terraces of the Hanging Gardens (74a3cdf).
- `crew.sh tell` and `crew.sh mend`: say something to somebody who is at work, and give them a repaired file (4eaffb6).
- Two visits: three people with twelve pictures, five people with ten pictures and better questions.

### What worked
- Three different ideas first, when I do not know what I want. Both photographers of the Long White came to a narrow white gorge by themselves, and its beginning is in the world now.
- One message in the middle of the work has replaced a second session.

### What didn't work
- The Long White had a river in bands across the plain. A corner of the land carries wetness in other worlds, and here the width of the trail, turned around. "No trail" was written as -.6. Repaired in the shader (6ea5092), and `trail: false` is a word now.
- Three places were built at the spot of a fourth one, because they read a variable that was used again (b3a170c). `test/valley.test.ts` checks now that everybody is where the plan says (503d082). I put the old mistake back in, and the test finds it.
- I had drawn animals with long necks, and written the name of a turtle. The artist could only fail.
- My first version of the check for places read the wrong list, and printed "Everybody is at home" for 40 empty places. Look at what a check has counted before you believe it.

### What I learned
- When a visitor describes something that cannot be there, first look whether it is there. "The tracks simply stop in the water" was an exact report of a fault.
- A picture has no before. At the misty pond, one of five visitors said that it is morning.

### What warrants a second pair of eyes
- `wet=vAt.x>50.?0.:…` in `lib/stage.js` changes the ground beyond both ends of the walk as well. It looks better there, but the Shore had a wet look before that somebody may miss.

### What should be done in the future
- `test:page`, `test:eyes` and `test:collection` again, once the terraces and the clearing are in the world.
- Compare drywall-deepseek with drywall-glm, and clearing-low with clearing-high.

### Code review instructions
- `git log 47cbd36..503d082`. Start with `luma/places/pasture.js` and `white.js`, then the two repairs above. `pnpm test` has 44 tests.
