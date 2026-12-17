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

## Step 2: Teach the full path and deliver the guide

I followed one centered shot from the provider to the score and one incoming projectile from its stored endpoint to impact. The finished guide includes the code map, native and WebSocket interfaces, timing calculations, diagrams, tests and a starter exercise. I uploaded the guide with a two-level table of contents.

### Prompt Context
See Step 1 for the original game and writing requests.

**Assistant interpretation:** Teach an intern how to reproduce, modify and verify the running application.

**Inferred user intent:** Read the technical guide on reMarkable and keep the project report in the vault.

**Commit (code):** ef10e82 — "Add Starfall with shared stereo rendering, head aiming and lateral dodges"

### What I did
Checked function locations with grep, read the SDK declarations and compared the examples with the game equations. Added definitions for the HUD, pose, tracking modes and full-screen layout. Verified the local file references, balanced fenced blocks and docmgr metadata.

### Why
The shot depends on direction and target bounds. The dodge depends on a stored position and flight time. Treating them separately explains why an eye offset cannot affect the score.

### What worked
The host rerun of python3 -m unittest discover -s bridge passed one test. pnpm run build passed. tmux capture-pane -pt luma-web showed 120–122 poses/s, zero failed and status=0 with one page. XRandR showed 3840×1200 at 90 Hz. The vault's origin/main reported 0c6e695.

### What didn't work
An earlier sandbox python3 -m unittest discover -s bridge remained in ep_poll without a result. I stopped that test process with SIGTERM after rerunning the same command successfully on the host. The underlying sandbox hang was not isolated.

### What I learned
The physical device eventually returned sbs90 and stable samples. The delayed mode change and delayed tracking acquisition have independent timing.

### What was tricky to build
The reader needs to distinguish SDK recenter from a game-local reference change and device mode from X11 timing. The second pass names the owner of each operation and explains the initial coordinate system before using the aiming formula.

### What warrants a second pair of eyes
Cloud delivery does not establish tablet synchronization. Human optical fusion and a full five-wave playthrough remain unverified.

### What should be done in the future
Use the wearer acceptance sequence at the end of the guide.

### Code review instructions
Open design-doc/01 and compare sections 5 and 6 with game/main.tsx at ef10e82. Run docmgr doctor --ticket LUMA-002.

### Technical details
The upload command used remarquee upload bundle with --toc-depth 2 --non-interactive. The tool reported the following result.

```text
OK: uploaded LUMA-002 Starfall Intern Guide.pdf -> /ai/2026/12/17/LUMA-002
```

## Step 3: Give the game keyboard focus

The game occupied the correct display but the active window ID differed from the game ID. I focused the existing container without restarting the game and added focus to the launch sequence.

### Prompt Context
**User prompt (verbatim):** "› can i adjust vergence on the glasses while this is running ?"

**User prompt (verbatim):** "luma ultra. i think it's triple click L1 but it doesn't seem to work (one click to switch brightness volume
  works, and two clicks cllor mode too). For some reason I can't bring my eyes to properly overlap"

**User prompt (verbatim):** "how can I run this so it actually gets keyboard focus"

**Assistant interpretation:** Distinguish optical adjustment from browser controls and restore input.

**Inferred user intent:** Use the keyboard on DP-2 while troubleshooting overlap.

### What I did
Checked the [VITURE button instructions](https://www.viture.com/en-US/academy/xr-glasses/luma-series), compared X11 IDs, focused the game with i3 and updated show.sh and README.

### Why
Moving a container fullscreen leaves keyboard focus independent. L1 is a physical glasses control.

### What worked
i3-msg '[title="^Starfall$"] focus' succeeded. Both xdotool getwindowfocus and getactivewindow returned 73400323. sh -n viture-web3d/show.sh passed.

### What didn't work
Before explicit focus, xdotool getactivewindow returned 37748739 while Starfall was 73400323. The cause of the reported L1 behavior remains unconfirmed.

### What I learned
The manual specifies triple L1 followed by L+ or L- for visual axis. The software projection has its own focus distance.

### What was tricky to build
Focus has to follow placement. The game pauses on blur, so restoring focus may still require P.

### What warrants a second pair of eyes
No physical alignment or firmware behavior was verified.

### What should be done in the future
Check the glasses' own menu in 2D if comfortable. Avoid forcing image fusion.

### Code review instructions
Read the last i3-msg command in show.sh. Verify with xdotool getwindowfocus.

### Technical details
The existing window remained open. The focus command was tested live without relaunching.

## Step 4: Adjust convergence while viewing both eyes

I added shared controls to web/xr.js. C displays one target per view and holds Starfall's simulation. A change to camera.focus shifts the two projections while leaving the central aiming ray unchanged.

### Prompt Context
**User prompt (verbatim):** "how can i adjust vergence in 3d mode / in our app?"

**User prompt (verbatim):** "can you add keyboard controls for these settings"

**User prompt (verbatim):** "let me know when i can try it"

**Assistant interpretation:** Make the adjustments live on both pages and notify the user after an interactive check.

**Inferred user intent:** Find a comfortable horizontal overlap without restarting the hardware.

**Commit (code):** aaea8ce — "Focus the i3 game window after fullscreen placement"

### What I did
Added comma, period, brackets, 0 and C. Shared the keyboard handling, introduced a binocular overlay and shifted Starfall's HUD with the four-metre reticle. Kept the limits of the existing IPD slider. Added browser checks for both applications.

### Why
The scene projection and DOM text use different coordinate systems. Applying a camera adjustment only to WebGL would leave the score and menus behind. An equal step in reciprocal distance yields consistent pixel motion.

### What worked
A Three.js projection probe at 63 mm IPD and 1920×1200 per eye measured offsets of zero at 4 m, ±0.914 pixels at 3.81 m and the opposite at 4.21 m. pnpm run build succeeded. The separate Chrome key probe showed two targets, 63 to 62 to 63 mm, and reset to 4.00 m. I notified the user immediately after that check.

### What didn't work
The first node game-smoke.mjs run timed out at game-smoke.mjs:40 with "page.waitForFunction: Timeout 30000ms exceeded." It waited for transient body text. I changed the test to open the persistent calibration view, inspect the two output elements and check opposite CSS shifts directly.

### What I learned
IPD has no effect on the default four-metre target at exactly four metres of convergence. A depth control is needed to adjust its horizontal alignment.

### What was tricky to build
The stereo helper knows canvas size in CSS pixels. Using the physical drawing buffer instead would misalign the text on a scaled display. The renderer updates the CSS shift whenever sizing or stereo settings change.

### What warrants a second pair of eyes
The readout reports software parameters. Vertical mismatch and physical eye-axis controls are outside this adjustment. Alignment remains a wearer check.

### What should be done in the future
Collect feedback on horizontal fusion and whether the range suits the wearer.

### Code review instructions
Review stereoControls in web/xr.js and the calibration hold in game/main.tsx. Use node game-smoke.mjs against the running server and smoke.mjs on an isolated simulator.

### Technical details
The default inverse distance is 0.25 per metre. Each discrete keypress changes it by 0.0125, bounded to half the baseline on either side. 0 restores the launch IPD and four metres. Reloading resets the page.

## Step 5: Extend the far endpoint to infinity

The wearer found the previous 8 m limit insufficient. I extended only the far side of the shared convergence control. It reaches zero inverse distance after twenty period taps from the default.

### Prompt Context
**User prompt (verbatim):** "can you go even further than 8m? the further the value the easier it is for me to overlap them but i'm still not fully there"

**Assistant interpretation:** Allow finer adjustment beyond the old stop on both pages.

**Inferred user intent:** Try more horizontal alignment without changing IPD.

**Commit (code):** f27debb — "Adjust stereo convergence and eye separation live on both Ultra pages"

### What I did
Probed Three.js in Node, separated the near and far limits in stereoControls, displayed infinity explicitly, rebuilt Starfall and added browser assertions.

### Why
Zero inverse distance gives zero projection offset at infinity. The change retains the existing pixel increment all the way to the endpoint.

### What worked
At 63 mm and 1920×1200 per eye the Node probe showed finite projection matrices at 8 m, 8.89 m, 80 m and infinity. The four-metre target moved from ±9.139 to ±18.279 pixels across that range. Reset restored centered projections. pnpm run build succeeded.

### What didn't work
The prior symmetric clamp stopped at 8 m. The wearer reported incomplete overlap there.

### What I learned
The extra ten taps give about nine more pixels of travel per eye. A large change in displayed metres near infinity still moves the target by a single increment.

### What was tricky to build
The far endpoint has zero inverse distance. Pass Infinity explicitly to the Three.js camera and continue to compute the overlay from the finite step count.

### What warrants a second pair of eyes
Only the wearer can judge fusion. This adjustment changes horizontal disparity only.

### What should be done in the future
Check the wearer's result before changing other calibration parameters.

### Code review instructions
Check web/xr.js and run node game-smoke.mjs with the local page server running.

### Technical details
The upper limit in distance corresponds to adjustment −20. One comma tap from infinity returns to 80 m.

## Step 6: Separate registration from depth and explain the observation

I replaced the distance readout with horizontal and vertical offsets per eye and a separate depth fraction. A fixed target and two optional markers demonstrate the difference. I also wrote a standalone vault article connecting the geometry to the reported perception and distinguishing the evidence available from the headset from clinical measurements.

### Prompt Context
**User prompt (verbatim):** "explain how , . works? basically when it increases the cross to me grows closer, and when at infinity, it looks like the cross is about 3-4 m from me, what does that mean? I can focus super closely (say my computer screen) very well, very small font, but see double in the distance, and I think I always struggled with seeing those 3D images in books where you have to overlap the images, but can do very well with the \"inverted\" ones where you have to cross your eyes"

**User prompt (verbatim):** "ok,do both."

**User prompt (verbatim):** "also, write what you just said up as a detailed article for the go-go-parc vault"

**Assistant interpretation:** Implement independent alignment and depth, a stationary target and saved settings. Write the explanation as a separate technical article.

**Inferred user intent:** Understand the old label and adjust relative image position independently of the effect of scene depth.

**Commit (code):** 1f24014 — "Separate per-eye alignment from stereo depth and save calibration locally"

### What I did
Updated createView and stereoControls, the HUD and shared CSS. Extended both browser tests. Created reference/02 and copied the complete article with vault frontmatter and a vault-local link. Published go-go-parc main at 9a11ed7.

### Why
The old focus distance changed a constant in the disparity equation. Direct viewport translations expose that constant without changing the baseline. Scaling Three.js eye separation controls the depth-dependent term. Explicit Enter saves settings on the active profile and origin.

### What worked
An isolated Chrome probe accepted viewport (-3,2,180,100) with GL error 0 and round-tripped local storage. pnpm run build passed. The simulator smoke test measured [+2,-1] and [-2,+1] canvas centroid changes. At zero depth the 2 m point returned to the registered 4 m coordinates. node game-smoke.mjs passed with the 3840×1200 fixture including preview, local persistence and opposite HUD translations. Verified seven old offsets, balanced formulas and the link to LUMA-001. Git confirmed 0c6e695..9a11ed7 on vault main.

### What didn't work
The initial node game-smoke.mjs at 1280×800 reported "page.waitForSelector: Timeout 45000ms exceeded." at line 24 while waiting for defeat. Halved the gameplay width and height to quarter its headless pixel count. The calibration phase retained 3840×1200 and passed. A local article validation script first returned AssertionError because its pattern included an extra word in the link label. Matching the path and checking the destination corrected it.

### What I learned
The former infinity setting shifted the four-metre reference by 18.28 pixels per eye at the default geometry. At 0% depth there is still a full image in each eye. The offset persists.

### What was tricky to build
The CSS and WebGL vertical axes have opposite signs. Viewport origins move while scissor rectangles stay fixed. The target needs no pose updates. The optional markers follow depth without moving the central cross.

### What warrants a second pair of eyes
The checks establish pixel placement. They do not measure optical alignment, eye movements or comfort. Saved offsets use CSS pixels and can require review after a display or zoom change.

### What should be done in the future
Check the result through the optics if comfortable. The earlier reMarkable guide describes the pre-calibration revision and remains intact.

### Code review instructions
Read reference/02, inspect web/xr.js and compare smoke.mjs with game-smoke.mjs. The isolated simulator command is in Step 1.

### Technical details
X and Y refer to the left image, with opposite movement in the right. Enter writes luma.optics. The saved profile contains integer x, y, depth and ipd. The application clamps each field on read.

## Step 7: Make alignment faster and isolate text styling

I increased horizontal travel, added coarse steps and held-key repeat, and separated zero depth from resetting alignment. The G comparison mode dims calibration and HUD text and removes game text shadows.

### Prompt Context
**User prompt (verbatim):** "can we go further than 40px? but this is  progress. also what is depth for? nd depth seems to reset the px values, and it takes 40 presses then . also, is there some text glow effect around or is that just another effect of my vision"

**Assistant interpretation:** Extend X, preserve offsets during depth adjustments, explain the depth control and check for actual text effects.

**Inferred user intent:** Compare settings quickly and distinguish styling from other causes of apparent glow.

**Commit (code):** 1f24014 — "Separate per-eye alignment from stereo depth and save calibration locally"

### What I did
Checked web/xr.js and both stylesheets. The old 0 key reset every optical setting. Minus and plus changed only the depth fraction. Moved the calibration reset to Shift+0 and changed 0 to flat depth. Added G and saved the text preference with Enter.

### Why
The Ultra has 1920 columns per eye. A 96 pixel offset uses the existing HUD's 5% side margin. Ten-pixel jumps restore 40 in four taps. One-pixel steps remain available by holding or tapping.

### What worked
An isolated Chrome probe returned > for Shift+Period, < for Shift+Comma and ) for Shift+Digit0, with the corresponding physical key codes. A second keydown reported repeat=true. The build passed. The WebGL centroid test preserved the [+2,-1] and [-2,+1] shifts at zero depth.

### What didn't work
The old 0 shortcut discarded unsaved offsets and the handler ignored all repeat events. The old calibration target already had no text shadow. Starfall applied a blue title drop shadow and dark HUD text shadows.

### What I learned
Depth changes the difference in disparity between objects. It leaves the central reference independent of scene depth. Changing the intensity of text gives an additional comparison without altering geometry.

### What was tricky to build
Shift changes the printable character. Normalize only the affected physical keys, and allow repeat only for fine horizontal changes. Keep the demo slider synchronized with a Shift+0 reset.

### What warrants a second pair of eyes
CSS inspection cannot determine the cause of perceived halos. The new offset limit is a cropping budget, not a recommended setting.

### What should be done in the future
Ask for the exact key sequence if the pixel readout still changes during depth adjustments.

### Code review instructions
Inspect stereoControls, web/optics.css and game-smoke.mjs. Use the isolated demo simulator and game test described above.

### Technical details
The save key remains Enter in C. Shift+0 resets the optical parameters and G independently toggles the text style.

**Follow-up user prompt (verbatim):** "at what distance is the cross supposed to be at? 72 px is a comfortable distance for me and seems to be about 1m away which allows me to shift pretty quickly from lqptop to glasses"

The game suite passed the 42 pixel retention check, 96 pixel clamp, text style comparison, save, reload, reset, recovery and gameplay. XRandR confirmed 3840×1200. With the 52° diagonal model, 63 mm baseline and hypothetical parallel rays at the viewport centers, X = +72 gives 3.55346° total angular change and a 1.01548 m equivalent distance. This is a calculation from assumed geometry. The wearer reported about one metre independently.
