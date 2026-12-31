---
Title: Diary
Ticket: LUMA-019
Status: active
Topics:
    - rendering
    - stereoscopy
    - vr
    - performance
DocType: reference
Intent: long-term
Owners: []
RelatedFiles:
    - Path: repo://pathtraced/export.mjs
      Note: reads a place out of the running page
    - Path: repo://pathtraced/glasses.cpp
      Note: tracking, window and the two threads
    - Path: repo://pathtraced/light.glsl
      Note: how light moves
    - Path: repo://pathtraced/walk.hpp
      Note: draws one eye or two, step by step
    - Path: repo://pathtraced/warp.comp
      Note: shows a finished pair from another place
ExternalSources: []
Summary: 'From the first question to the first walk in the glasses: path tracing, DLSS, ink, two eyes.'
LastUpdated: 2026-12-30T16:41:33.237720284-05:00
WhatFor: ""
WhenToUse: ""
---

# Diary

Pictures are in `_assets/`. Times are local, 30 December 2026. The renderer lives in `pathtraced/` on the branch `luma-019-night-bloom-path-traced`. Steps 1 to 5 were written down after the fact, from the record of the session, when the ticket was made in step 6.

## Step 1: What can this laptop do? (15:37 to 15:57)

The question was whether NVIDIA's ray tracing can make the worlds look much better in the glasses, on an MSI Prestige N16 with an RTX Spark N1X under Linux ARM64. The answer is yes, outside of the browser: ray tracing in hardware and DLSS Ray Reconstruction both run here. The first numbers were bad, and the reason was a weak charger, not a fault of the driver.

### Prompt Context
**User prompt (verbatim):** "Analyze this repo and figure out how to make it run on the RTX spark laptop (us) and if we can use nvidia ray tracing or so to make it look fucking sick. If we have to move out of the browser, so be it. I don't know much about the things nvidia offers for game engine rendering, but I want this to look insane in my VR glasses."
**Follow-ups (verbatim):** "tell me what can be done once you have researched" · "the power throttling should be fixed by now, i think" · "charger plugged in" · "so it's still having that bug? i thought it was fixed? can you search online in a subagent maybe for what solutions exist?" · "ok try again, better charger"
**Assistant interpretation:** Research first, then say what is possible.
**Inferred user intent:** A look that the browser cannot give, in the glasses, with the world that already exists.

### What I did
- Read the renderer, and asked Vulkan and the driver what they offer.
- Measured DLSS Ray Reconstruction and ray queries with small test programs, and the clock of the chip under load with `nvidia-smi`.
- Compared with a recording of 28 December that was already on this machine.

### Why
- Unreal and other engines have no official editor for Linux ARM64. The worlds are programs that write geometry. So a small renderer of our own that reads this geometry is the shortest way.

### What worked
- With the 5 A charger, against the 3 A one:

| | 3 A | 5 A |
|---|---|---|
| Clock under load | 845, falling to 676 MHz | 2541, settling near 2490 MHz |
| Power of the chip | 5 to 8 W | 79 to 82 W |
| Compute at the end of the test | 3.7 TFLOPS | 19.4 TFLOPS |
| DLSS for both eyes | 23.1 ms | 5.1 ms |
| Rays through a test meadow, both eyes | 2.2 ms | 1.1 ms |

### What didn't work
- `nvsdk_ngx_vk.h:72:10: fatal error: nvsdk_ngx_defs_vk.h: No such file or directory`: the DLSS headers have to be fetched as a complete set.
- I first took the low clock for a known fault of the driver. The user remembered full speed, and was right.

### What I learned
- `cat /sys/class/power_supply/*/current_max` tells the charger: 5000000 is good, 3000000 is not. Check this before believing any time measured on this laptop.

### What was tricky to build
- Nothing was built for keeping in this step.

### What warrants a second pair of eyes
- The load test took 16 seconds. The two minutes at about 2450 MHz are from the recording of 28 December.

### What should be done in the future
- Measure again after half an hour in the glasses, when the laptop is warm.

### Code review instructions
- N/A. The test programs were in a temporary folder.

### Technical details
- Driver 620.85.02, Vulkan 1.4, DLSS Ray Reconstruction 310.9.16, 6144 shader cores, 120 GB shared memory.

## Step 2: Two places, path traced with their real plants and colors (15:58 to 16:13)

A test of the look with still pictures. The page itself builds the place, and a script reads the finished geometry out of it. A compute shader then follows light through it.

### Prompt Context
**User prompt (verbatim):** "perfect" (to the proposal of a look test) · "and show me in the browser so I can see" · "do you have renders already?"
**Commit (code):** 23dd4a0

### What I did
- `export.mjs` opens the long world in Chrome without the bridge and writes `scene.json` and `scene.bin`. `--survey` only takes photos, to choose the spot by eye.
- Chose the great flower (3018 m, turned by 25°) and a thicket (2872 m).
- `light.glsl`, `trace.comp`, `trace.cpp`: path tracing with ray queries. `develop.cpp`: glare and tone mapping.
- `shader.mjs` cuts the painting of surfaces and the sky out of `worlds/lib/stage.js`, so nothing is written twice.

![Places on the way, photographed to choose from](_assets/luma-019-00-survey.jpg)

![The flower as the page draws it today](_assets/luma-019-01-flower-page.jpg)

![The same flower, path traced](_assets/luma-019-02-flower-path-traced.jpg)

![The thicket today](_assets/luma-019-01-thicket-page.jpg)

![The thicket, path traced](_assets/luma-019-02-thicket-path-traced.jpg)

### Why
- Made-up test geometry would have said nothing about this world.

### What worked
- 415 forms, 248,965 copies, 40.9 million triangles for the flower, ready in about a second. 64 paths for each of 960 x 600 pixels took 0.9 s.

### What didn't work
- `page.evaluate: TypeError: h.position.clone is not a function`: the head comes back as plain lists.
- `ERROR: scenes/thicket/trace.comp:60: 'eye' : unknown swizzle selection`: names of my settings hid behind names in the borrowed shader. The settings are called `set_` now.
- Every surface had the same color. The colors of the plants are 16-bit numbers, and I read them as 8-bit ones, so they were 257 times too bright.

### What I learned
- Pure physics is not the palette of the painter. A lamp sheds a paler light than it shows, only real lamps shed much of it, and the moon is a little bluer than measured.

### What was tricky to build
- Large leaves show their corners once light grazes them. The export is rounded with curved triangles.

### What warrants a second pair of eyes
- The three art decisions above. They sit in `light.glsl`.

### What should be done in the future
- The shore near the lantern is jagged, and some big leaves are still coarse.

### Code review instructions
- `./picture.sh flower 250 try glow=3 moon=3 sky=2.1 mist=.008 -- exposure=1.4`, then look at `out/try.png`.

### Technical details
- 23 numbers for each corner, 25 for each copy. The settings block is shared between `light.glsl` and `struct Push` in `world.hpp`, and both must have the same order.

## Step 3: The pen draws on the traced light (16:14 to 16:20)

The comic look and the traced light together: the strokes of the page stay, but where they are dense is decided by the light that arrives.

### Prompt Context
**User prompt (verbatim):** "do you think you can kind of mix the comic book one with the raytracing somehow?" · "open in browser when done too" · "this is not going to be real time, right?" · "are there ways to take the realtime render up a notch too?"
**Commit (code):** 23dd4a0

### What I did
- A pen pass after the light: outlines from surface and depth, strokes along each plant, taken from the page's own marks.
- `show.mjs` and `web/index.html`: a page with a line to drag between two versions.

![The flower with ink on traced light](_assets/luma-019-03-flower-comic.jpg)

![The thicket with ink on traced light](_assets/luma-019-03-thicket-comic.jpg)

![The page that compares them](_assets/luma-019-04-compare-page.jpg)

### What worked
- 900 paths at 1920 x 1200: 27.7 s (flower) and 35.6 s (thicket), and the pen .5 s and .8 s.

### What didn't work
- `NVVM compilation failed: 3`, then `Segmentation fault (core dumped)` or `Trace/breakpoint trap (core dumped)`, after the picture was finished. The programs ended while the driver was still compiling in the background. They close everything in order now, and it has not happened since.
- My estimate for walking, 45 to 60 ms for both eyes, was too pessimistic. See step 4.

### Why
- The user liked the comic. Losing it for realism would have been the wrong trade.

### What I learned
- Ink and traced light do not fight. The light gives the masses, and the pen gives the forms.

### What was tricky to build
- The strokes in the page depend on the place on the screen in some spots. They are bound to the surface here, or they would swim when one moves.

### What warrants a second pair of eyes
- `WORDS` in `worlds/lib/stage.js` is cut at fixed words by `shader.mjs`. If somebody renames these, the build stops.

### What should be done in the future
- N/A, both looks are kept: `style=0` and `style=1`.

### Code review instructions
- `node show.mjs`, then http://127.0.0.1:8950/.

### Technical details
- See `pathtraced/README.md` for the settings of both pictures.

## Step 4: Walking through it, in the browser (16:21 to 16:30)

One path for each pixel at half the size, and DLSS makes a clean and large picture of it. The program draws natively. The browser only plays the pictures and sends back where the visitor looks and walks.

### Prompt Context
**User prompt (verbatim):** "ok" (to the proposal of a live view) · "also expose the server so I can access it from another device on this network." · "so the browser renderer supports DLSS? or do we need to do that in chrome or in a binary?"
**Commit (code):** 23dd4a0

### What I did
- `live.comp`, `live.cpp`, `/live` in `show.mjs`, `web/live.html`.
- `node show.mjs 8950 lan` listens on the address of the local network only, and hands out the two pages and their pictures and nothing else.

![The live page](_assets/luma-019-06-live-page.jpg)

![While walking](_assets/luma-019-07-live-walking.jpg)

### What worked
- In a test browser: 87 pictures in a second standing still, 83 while walking (light 6.1, DLSS 2.9, ink 2.2 ms). One eye, 1920 x 1200.
- After the split of the shader the still pictures were the same byte for byte (`cmp`).

### What didn't work
- `Vulkan says -4 in line 39`: the chip was gone. With `CAREFUL=1` it stopped in step 2, the pen, and the kernel said `NVRM: Xid (PCI:000f:01:00): 13 … MMU Fault`. The number of the water, 16777215, plus a half is 16777216 in a 32-bit float, and that is a triangle that does not exist. No half is added anymore.
- DLSS took the ripples and the stars for noise. The ripples are told to it as part of the surface now, with their own motion. The stars are drawn after it, at full size.

### Why
- The user had asked twice to see things in the browser, and it can be shown to others.

### What I learned
- The offset of the pixel has to be handed to DLSS with the opposite sign of the one in the ray. The wrong sign gives double edges:

![Both signs, for two places](_assets/luma-019-05-jitter-sign.jpg)

### What was tricky to build
- DLSS needs to know where everything was in the picture before, also what is seen in the water. `follow()` in `light.glsl` does this.

### What warrants a second pair of eyes
- Flicker while moving was only judged from single pictures.
- The network address was only tried from this laptop.

### What should be done in the future
- Wind, animals and moving water. At the moment nothing moves.

### Code review instructions
- `walk.hpp` from `draw()` on, next to `live.comp`.

### Technical details
- One picture is 8 strips of JPEG through a WebSocket. The program ends 8 seconds after the last visitor has left. That this happens was not watched.

## Step 5: Two eyes, and a program without a browser (16:33 to 16:39)

The renderer was moved into `walk.hpp` so that one eye or two can be drawn, and `glasses.cpp` shows them on the display of the glasses. A pair takes longer than one refresh, so a second thread shows the newest pair at every refresh as it looks from where the head is by then.

### Prompt Context
**User prompt (verbatim):** "AWESOME" (to the live view and the question whether to start on the glasses)
**Commit (code):** 23dd4a0

### What I did
- `walk.hpp`: every eye has its own hidden pictures and its own DLSS history. Both eyes meet at 4 m, as in `worlds/luma/binocular.js`.
- `warp.comp`: for each pixel of the display, guess how far it is, look there in the finished pair, and guess again, five times.
- Fetched VITURE's library for ARM64 from the repository of XRLinuxDriver (dd0d592). It has every function that the existing bridge uses.

![Both eyes](_assets/luma-019-08-two-eyes.jpg)

![Upper left: drawn from here. Upper right: the same picture, shown from another place. Lower left: really drawn from there. Lower right: the difference, three times as strong](_assets/luma-019-09-shown-from-elsewhere.jpg)

![In a window, with a head that sways](_assets/luma-019-10-window-simulated-head.jpg)

### Why
- Without the second thread, the world would hang on the head for as long as a pair takes. This is what makes people ill.

### What worked
- One eye gives the same picture as before the move, byte for byte.
- The far shore is 34 pixels further right for the right eye. At endless distance it would be 37.
- Shown from the same place, the difference is 0. Shown from 6 cm to the side, 5 cm forward and turned by 4.6°, the mean difference to the truth falls from 23.2 to 3.4 of 255.
- In a window: 114 to 120 refreshes in a second, 17 to 18 pairs in a second. The live page was open at the same time and took a large part of the chip.

### What didn't work
- In the test the edge became black where nothing had been drawn. The pair is drawn 12% wider than shown now.

### What I learned
- The drawing got a queue with less weight than the one for showing. With both on one queue, showing would wait for a whole eye.

### What was tricky to build
- Three pairs are needed: one is shown, one is ready, one is being drawn.

### What warrants a second pair of eyes
- `newest`, `showing` and `stands` in `glasses.cpp`, which both threads touch under one lock.
- What the ink does while it is shifted. It is part of the picture, so it moves with the surface.

### What should be done in the future
- Measure pairs in a second with the live page closed.

### Code review instructions
- `./glasses.sh sim=1 window=1 seconds=10`, and `./glasses scenes/flower shot=out/test` for the comparison above.

### Technical details
- 52° from corner to corner for each eye, 63 mm between the eyes (`ipd=`), 20 ms ahead (`ahead=`).

## Step 6: First walk in the glasses (16:39 to 16:46)

The user plugged the glasses in. Two things stood in the way: Linux did not let us talk to them, and I talked to their microphone. Then the flower stood in the glasses, in 3D, and followed the head.

### Prompt Context
**User prompt (verbatim):** "keep screenshots for our diary, create a new ticket btw and keep a detailed diary (see skill)" · "commit at appropriate intervals btw" · "what permission do you need / what should I set up?" · "tlol i don't see the commands" · "done" · "wrong display or so?" · "they SHOUDL be back"
**Assistant interpretation:** Get it onto the glasses, and write down everything on the way.
**Commit (code):** ba326bb

### What I did
- `allow-glasses.sh` writes the udev rule. The user ran it.
- `scripts/01-mode-watch.py` switches the mode, draws nothing, and writes down what happens to USB, the display and the pose. Its output is in `various/01-mode-watch-0x42.txt`.
- The program takes the USB device that the library knows, ends when the display of the glasses is gone, and keeps a picture with P or `kill -USR1`.

![The first picture kept from inside the glasses](_assets/luma-019-11-first-in-the-glasses.jpg)

### Why
- The bridge asks the library which device is the right one. I had not copied that part.

### What worked
- Mode 0x42 gives 3840 x 1200 at 60 Hz after about two seconds. GNOME takes the new size by itself.
- Without drawing it held for 15 seconds, with a pose each time I asked except the first.
- While walking: 59 to 60 refreshes in a second, 17 to 19 pairs in a second (light 19 to 28, DLSS 14, ink 12 to 17 ms for both eyes). The live page was still open in a browser.

### What didn't work
- `The library does not know these glasses: 1102`. The glasses are several USB devices, and 1102 is the microphone. The right one is 1104.
- On the first run that did start, the picture was in the glasses for a few seconds. Then the kernel said `usb 3-1: USB disconnect, device number 2`, the glasses came back in 2D, and the window went on on the screen of the laptop ("wrong display or so?"). It did not happen again in the watch or in the next run. The cable or a replug is likely. **The cause is not known.**
- My messages in the middle of the work did not reach the user, so the commands for the permission were not seen. A script with one short line, at the end of an answer, was what helped.
- `docmgr` is not on this laptop. I built it from source into a temporary folder.

### What I learned
- The kernel writes `WARNING: drivers/gpu/drm/drm_sysfs.c:497` whenever the display of the glasses changes its size. It comes from `nvidia_drm`, and the switch works all the same.

### What was tricky to build
- The first pose after the start fails with -3. The last good one is used until then.

### What warrants a second pair of eyes
- If the glasses drop out again: `journalctl -k | grep "usb 3-1"`, and whether it happens under load only.

### What should be done in the future
- What the wearer says: sharpness, size of the world, height of the eyes, comfort. **Not known yet.**
- Pairs in a second with the live page closed. Then decide whether the light of the second eye can borrow from the first one.
- The still pictures have not been made again since the ripples became a function of their own (step 4).

### Code review instructions
- `struct Tracker` in `glasses.cpp`, next to `VitureGlasses` in `viture-web3d/bridge/viture_bridge.py`.

### Technical details
- The pose is x y z, then w x y z. The rule is `SUBSYSTEM=="usb", ATTR{idVendor}=="35ca", TAG+="uaccess"`.

## Step 7: The world jumped in fast turns (16:47 to 16:55)

The wearer saw jitter when the head moved fast. The cause was a wrong idea of when a pair is seen. The program follows the beat of the display now, and the error went from 35 to 51 ms down to less than half a millisecond.

### Prompt Context
**User prompt (verbatim):** "it jitters a bit when i move my head rapidly" · "is the live steam to the browser also running still?" · "where should the key input happen / key focus?"
**Commit (code):** e828d03

### What I did
- Every pair has a number now (`VK_KHR_present_id`), and a thread waits until the display shows it (`VK_KHR_present_wait`). From that comes the beat of the display. The head is guessed for the middle of the next refresh, about 6 ms before it begins.
- Walking is moved on at every refresh, not only with a new pair.
- The edge of the picture goes on for a while in a fast turn, instead of a black border.
- A small window on the laptop shows the left eye and takes the keys. The arrows turn by 30°, as in the page.
- The program measures itself: `pace=0` is the old timing.

![Kept from the glasses with the new timing](_assets/luma-019-12-after-the-beat.jpg)

### Why
- In a turn of 150 degrees in a second, 40 ms are 6 degrees. If the error were always the same, the world would only lag. It changed by 6 to 18 ms, and that is what one sees as jitter.

### What worked
- In the glasses, one after the other (`various/02-timing-before-and-after.txt`):

| | Old timing | New timing |
|---|---|---|
| Seen later than the head was guessed for | 34.6 to 51.2 ms | 0.1 to 0.3 ms |
| Spread of this error | 6 to 18 ms | 1.5 to 2.2 ms |
| Late refreshes in two seconds | all | 1 or 2 |

  The first two seconds after the start are left out for the new timing (1.4 ms, spread 6).
- While the head turned with up to 275 degrees in a second, the library's guess of the pose was wrong by .05 to .18 degrees.
- With the live page closed: 41 to 49 pairs in a second, instead of 17 to 19.

### What didn't work
- My first idea was that the correction has to wait behind the drawing on the chip. It does not: it takes 1.7 ms and at most 3.1. A lane with a higher priority is refused by the driver without root anyway (-1000174001).

### What I learned
- 20 ms was a number I had made up in step 5. Measure when a picture is seen before guessing where the head will be.

### What was tricky to build
- The number of a pair belongs to a chain of pages. When the chain is made anew, nobody may still wait for a number of the old one: `chainLock`.
- A turn by a key must not be shown before a pair exists that looks in that direction. Each pair remembers its own turn.

### What warrants a second pair of eyes
- `watcher` in `glasses.cpp`, and what happens to the beat after a late refresh.

### What should be done in the future
- One or two refreshes in two seconds are still late. Try `guard=6`, which begins earlier.
- Whether the wearer still sees jitter. **Not known yet.**

### Code review instructions
- `./glasses scenes/flower pace=0 seconds=8`, then the same with `pace=1`, and compare the lines.

### Technical details
- aim = beginning of the next refresh + half a refresh + `ahead` (0 ms, keys [ and ]).

## Step 8: Fewer late refreshes

The wearer was content with the new timing. While the glasses were lying down, the late refreshes that were left got a short test. The correction begins about 12 ms before the refresh now, instead of 6 to 7.

### Prompt Context
**User prompt (verbatim):** "very good."
**Assistant interpretation:** The jitter is no longer a problem. Size of the world, height of the eyes and comfort were asked about, and not answered.
**Commit (code):** 2160431

### What I did
- Summed up the first long walk with `scripts/02-beat.py` (`various/03-first-long-walk.txt`), then tried `guard=6` and `guard=9` for 12 seconds each, and made 9 the default.

### Why
- The desktop has to get the pair some time before the refresh. 3.5 ms were cut too fine.

### What worked

| `guard` | Late refreshes in two seconds | Watched for |
|---|---|---|
| 3.5 | 1.79 on average, at most 14 | 1.9 minutes, mostly worn |
| 6 | 0.50 | 8 seconds, lying still |
| 9 | 0.00 | 8 seconds, lying still |
| 9, as the default | 0.30, at most 1 | 40 seconds, lying still |

### What didn't work
- 8 seconds without a late refresh were luck. Over 40 seconds there is about one in 7 seconds. The runs are short, and nobody wore the glasses in the last three.

### What I learned
- The rate of pairs did not fall in two minutes (43 in the first quarter, 52 in the last one, which was partly without ink). The chip was at 81 °C.

### What was tricky to build
- N/A, one number.

### What warrants a second pair of eyes
- The head is guessed about 20 ms ahead now instead of 14. In very fast turns the guess gets a little worse for it.

### What should be done in the future
- Find out what the remaining late ones have in common, if anybody sees them.

### Code review instructions
- `python3 scripts/02-beat.py <log>` for any log of `./glasses`.

### Technical details
- Begins before the refresh: the longest correction of the last seconds, plus `guard`.

## Step 9: Wind, water, spores and medusas

The world stood still. Now every plant leans in the wind of the page, the water and the clouds move, spores drift, and the medusas beat and float around their places. It costs .7 ms for each pair.

### Prompt Context
**User prompt (verbatim):** "yes" (to "Shall I start with the moving water and wind?") · "it looks great, merges comfortably" (about the glasses)
**Commit (code):** a08dcac

### What I did
- `export.mjs` reads how far the wind moves each corner (`iSway`) and lays one line through all corners of a form: *still + lean × height*.
- `standing()` in `light.glsl` says where a copy is at a moment, with the formula of the page (`breeze()` in `stage.js`) and slow gusts on top. PASS 7 in `live.comp` writes this for all 248,965 copies, and the tree over them is stretched to fit.
- DLSS is told where each spot was in the picture before, with the wind of then.
- `time` in the borrowed painting is the clock now, and no longer a fixed number.

![Two moments, two thirds of a second apart, enlarged](_assets/luma-019-13-wind-two-moments.jpg)

### Why
- A new tree for each form and each phase of the wind would be exact, but far more work. One lean for a whole copy is nearly the same for reeds, stems and grass.

### What worked
- .7 ms to move all copies, 3.2 ms if the tree is built anew each time. The light took as long either way (13.6 and 13.4 ms, with the glasses in use at the same time).
- In the glasses: 42 to 43 pairs in a second with wind.

### What didn't work
- I had told the user that the medusas drift and pulse in the page. In this place they do not: they are plants there, and only their threads sway. Their beating is new.

### What I learned
- The marks on a plant have to be painted where it stands without wind. Otherwise they crawl over it.

### What was tricky to build
- The wind of a form that floats, such as a medusa, has a part that does not depend on the height. For everything that stands on the ground this part has to be 0, or its feet slide.

### What warrants a second pair of eyes
- Mirror images in the water are told to DLSS without the wind of what is mirrored.

### What should be done in the future
- Single leaves do not flutter. Flowers that wake up near one's feet are still asleep.
- The still pictures should be compared with step 3 again. The new export differs from the old one in some bytes, so a comparison byte for byte needs the old export with the new program.

### Code review instructions
- `./live scenes/flower shots=60 shot=a.ppm`, the same with `shots=100`, and with `wind=0`.

### Technical details
- `moves` in `struct Form`: 0 stands, 1 plant, 2 spore, 3 medusa, 4 grass.

## Step 10: Can it draw the rest of the walk? A design

The user asked whether the long walk can be played this way, and then for a design document. Before writing it, four other chapters were exported and drawn. All shapes arrive. The light is wrong for the day.

### Prompt Context
**User prompt (verbatim):** "yes will we be able to play the long walk once you are done? what's the plan?" · "ok, create a design doc (see skill) and upload to remarkable after one deepseek review round" · "ok then just store it in git" · "you can answer here" · "no need for notifications"

### What I did
- `scripts/03-chapters.sh`: export and still pictures at 142, 838, 1552 and 2200 m. Output in `various/04-chapters.txt`.
- Wrote `design-doc/01-the-long-walk-in-the-glasses-with-traced-light.md`. First draft and review notes are in `sources/`.

![Left the page, right the native program, with one setting for all](_assets/luma-019-14-four-chapters.jpg)

### Why
- A plan for the whole walk is worth little if the other chapters cannot be drawn.

### What worked
- 273 to 726 forms for each place, 140 MB for five places together, .8 to 2.2 s to load one of them.

### What didn't work
- The review by DeepSeek. `minimax/DeepSeek-Flash`: `402 … insufficient balance (1008)`. `lunaroute/deepseek-4.1-flash`: `Error: Model "lunaroute/deepseek-4.1-flash" not found.` **It has not been done.** I read the draft critically myself instead, which found one wrong claim about the code.
- `remarquee`, `pandoc` and a login for the reMarkable are missing on this laptop. The user decided to keep the document in git only.

### What I learned
- The page builds and draws in one class, `Vast`. A sender has to extend it.

### What was tricky to build
- N/A, no code of the program changed.

### What warrants a second pair of eyes
- Decision D1 in the document: two programs that share one world.

### What should be done in the future
- Phase 1 of the plan: daylight.

### Code review instructions
- Read the document from "Evidence" on, next to the picture above.

### Technical details
- Settings for the four pictures: `glow=1.5 moon=1.5 sky=1 mist=.003`, 160 paths, exposure 1.

## Step 11: The review by DeepSeek, after all

The user suspected that the list of models was old, and was right. After a refresh the usual DeepSeek model was there. Its review found real gaps in the design, and checking them against the code found more.

### Prompt Context
**User prompt (verbatim):** "what does lunaroute offer? maybe you need to refresh models?"

### What I did
- Refreshed the list, ran one review of the draft without any other files, and revised the document. What came of each point is in `sources/long-walk-revision-notes.md`.

### Why
- The user had asked for one round with DeepSeek. My own reading in step 10 was only a stand-in.

### What worked
- Pi, started normally, with `/lunaroute models-refresh`: `LunaRoute models reloaded — 12 available`. The list is stored, so `pi -p --model lunaroute/deepseek-4.1-flash` works from then on.

### What didn't work
- `pi update --models` said `Model catalogs refreshed`, but the list of lunaroute stayed empty.
- `pi -p "/lunaroute models-refresh"` did not end within 45 seconds.

### What I learned
- "Not found" meant that the list on this laptop was empty. I had reported it as if the model were not offered.
- A reader who knows only the document finds other things than the author: no clock, no restart, and a C++ program that reads JavaScript.

### What was tricky to build
- N/A, no code of the program changed.

### What warrants a second pair of eyes
- The new parts have had no second review: `HELLO`, times, flow, and the grass that thins out with the distance.

### What should be done in the future
- Find out why many forms occur twice in an export.

### Code review instructions
- Read `sources/long-walk-revision-notes.md` next to the document.

### Technical details
- One round, 2,789 words.

## Step 12: Daylight for all twelve chapters

The first phase of the design. In step 10 every day looked like a dull evening. Now each chapter has its own light, and all twelve can be visited in the glasses, one after the other.

### Prompt Context
**User prompt (verbatim):** "Go ahead, do all chapters" · "how long until done?" · "can i play a demo of the current status?" · "how do I move? I pressed escape by misake" · "restart" · "n seems to have crashed it?" · "will the chapters be animated (creatures too?)" · "it's ok let me play for a minute"
**Commit (code):** acef369

### What I did
- `chapters.txt`: one line of numbers for each chapter. Where two chapters meet, they are mixed.
- `light.glsl`: the painted sky ends up on the display as the page shows it. Sunlight takes the painter's colour for the light, and all other light his colour for the shade. The haze is the page's own. Below the crowns of the forest, `canopySun()` of the page says where the sun comes through.
- `chapters.sh`: exports the twelve places, and draws them next to the pictures of the page.
- `glasses.sh gorge` starts in a chapter. N and B go to the next one and back.

![All twelve, drawn by the live program](_assets/luma-019-15-twelve-chapters.jpg)

![Left the page, right the live program](_assets/luma-019-16-page-and-traced.jpg)

### Why
- The page paints its light, and the native program works it out. So the colours have to be handed over in the right places, or one of them is counted twice.

### What worked
- To draw the sun alone. It showed at once that the sunlight was right and that the light of the sky drowned it.

![The pasture, lit by nothing but the sun](_assets/luma-019-17-sun-alone.jpg)

- The Night Bloom has stayed as it was. Stills by the old and the new program differ by .00000026 on average, at an average light of .147. This was measured before the last two changes, which leave out the night by their formula (`waves=1`, and the neutral light of the sky only by day).

### What didn't work
- The shade became too colourful (red rocks, violet shore): the hue of the sky was in the sky and in the painter's shade as well. The light of the sky is more neutral now.
- The shore at 3,500 m got the numbers of the chapter before, as it lies exactly between two. That is why they are mixed now.
- **N got stuck when the user pressed it:** `two pictures side by side: the glasses say -3`. The old program had just put the glasses back into their usual mode, and the new one asked too early. Now they keep their mode between chapters, and are asked again for up to ten seconds.
- My first repair ended the program altogether. A comment in the middle of a line had switched off the rest of that line, with `return` in it.
- With the pen, the rocks and the shade of the snow got too dark, as too many strokes were drawn. `light=2` and `light=1.8` help.

![Rocks and snow after that, left the page](_assets/luma-019-18-basin-and-white.jpg)

### What I learned
- The page shows bands of yellow and red at 3,580, 3,610 and 3,655 m of the shore, in the picture that the export takes. Not looked into. The page itself was not opened there.

### What was tricky to build
- A shaft of light has to stand on its bright spot. The page asks for the place straight below, so every point of the mist is moved along the sun to the ground first.

### What warrants a second pair of eyes
- `lit()` makes flat ground bright in a low sun, as the page does. It is not how light behaves.

### What should be done in the future
- The forest has no visible shaft of light where the page paints one.
- The stars of Thirty Doors are hardly to be seen, and Wick's lamp glows less than in the page.
- Animals stand still. The page moves them, and that is phase 5.
- A change of chapter takes 10 to 12 seconds. Phase 2 keeps the program running.

### Code review instructions
- `./chapters.sh all out/all.png`, and then `./glasses.sh gorge` with N.

### Technical details
- Milliseconds for one eye, with the glasses in use at the same time: light 3.0 (snow) to 22.3 (Hollow), DLSS 5.9 to 7.5, pen 3.9 to 10.6.
- In the glasses, right after the start: gorge 32 to 34 pairs in a second, pasture 40, forest 32. Four or five refreshes are late in the first two seconds, and then hardly any.
- N was tested with `kill -USR2`, which does the same, through eleven chapters. All of them came up.

## Step 13: One program for all chapters, and a gallery

N no longer starts the program again. All twelve chapters lie in memory, and the picture goes over to the next one at once, with the tracking of the head left alone. After that the user asked for pictures to show to friends, and seventeen places now hang in a gallery on the local web server.

### Prompt Context
**User prompt (verbatim):** "the head tracking is off how do i reset it?" · "ok we''re goood, continue your job" · "publish a set of stills of stunning locations and put them on the server so I can show them to my friends"
**Commit (code):** e14b5c7, and the commit of this step for the gallery

### What I did
- `shader.mjs` writes one program for all scenes. The values that differ, such as colours and sun, lie in `numbers.bin` for each scene, and `take()` copies them to where the painting of the page expects them.
- `glasses.cpp`: a loader thread with a queue of its own fetches the other chapters while somebody already walks. The first eight pairs of a new place are drawn without being shown, as they are full of noise.
- When `chapters.txt` changes, the light in the glasses follows within half a second.
- `export.mjs --survey` photographed 27 places in three directions. `gallery.json`, `gallery.mjs` and `web/gallery.html` make the gallery of it.
- The sun is as bright as a sun by day, so it has a glare. Before, it was a flat disc.

### Why
- Starting again took 10 to 12 seconds, and the head had to be still in that moment, or "ahead" was wrong afterwards.

### What worked
- Stills before and after the change differ by .0000005 on average (gorge, average light .39) and by .00013 (shallows, 1.3).
- Twice around the walk: the memory stays the same, 13.6 GB for the program and 8.5 GB on the chip.
- In the glasses: 22 (forest) to 45 pairs in a second (shallows), hardly any late refresh. While the others load, 18 to 20 pairs for 30 seconds.

### What didn't work
- The first gallery had invented times of day. They come from `skyAt()` now.
- White trumpets (2,742 m) and the ferns (760 m) are too dark with traced light. They are not in the gallery.

### What I learned
- The page has far better places than the twelve that I had chosen for the tests.

### What was tricky to build
- `C` and `Q`, the list of commands and the queue, belong to one thread each now. The painter takes over those of the main thread.

### What warrants a second pair of eyes
- `Renderer::enter()` changes what the chip looks through. It relies on `draw()` waiting for its own end.

### What should be done in the future
- 22 GB for twelve places is a lot. Much of it lies in memory that the processor can reach as well, and need not.
- The lists of the plants in one place are not shared with other places yet.

### Code review instructions
- `./glasses.sh gorge sim=1 window=1`, then N, and change a number in `chapters.txt`.
- `http://127.0.0.1:8950/gallery`

### Technical details
- The gallery is only reachable in the local network. Nothing has been sent to the internet.
- The first round has 200 paths for each pixel at 1920 x 1200. A second one with 700 paths at 2560 x 1600 replaced it picture by picture, in about 105 s for the shell house and 27 s for the lamps. While it ran, the glasses showed 10 pairs in a second instead of 22 to 45, as both share the chip.
- All 34 pictures were fetched over the network address and are whole. The page shows no errors in the size of a computer and of a phone.

![The seventeen places of the gallery](_assets/luma-019-19-gallery.jpg)

## Step 14: The Night Bloom, from end to end

One can walk 530 meters now: out of the canyon of the Dark, through the thicket of mushrooms, past the great flower, and on towards Thirty Doors. Plants, land and grass come and go around the walker, and the light changes with every step.

### Prompt Context
**User prompt:** see Step 13 ("ok we''re goood, continue your job"). While this was made, the user also asked "what's the last image? Lamps before sunrise?" and "are you running stuff in the background? there's a lot of glasses processes open?". It was one process with 54 threads.

### What I did
- `sender.js` and `record.mjs`: the page says in messages what stands in the world, and they go into a file.
- `stream.hpp`: a loader for this file. `live.comp`: `choose()` picks the form of every copy on the chip.
- `chapters.txt` can say where one light goes over into the next (`between`).
- `./glasses.sh walk`.

### Why
- The design wanted the page to run beside the native program and send all this live. A recording is simpler: no browser takes time from the chip, and nothing can come too late from there. The page is only needed for what has a will of its own: animals, story and sound. The messages are the same, so sending live can come later.

### What worked
- The recording against the known scene at the flower: of 16,744 copies that are farther than 60 meters away, one is missing, of 13,930 nearer ones 84. Most of the missing ones move: 51 sparks, 19 seeds, and the parts of Wick.
- At 9 meters in a second, nearly twice as fast as a runner, nothing came too late: every square was there before one could see it.
- 24 to 27 pairs in a second in most places, 18 in the thicket of mushrooms. This was in a window on the laptop and not in the glasses.

### What didn't work
- The first start crashed: I asked for a function of the chip before the chip was open.
- Without grass: how much of it grows was read once, at the start in the Dark, where there is none. Every patch asks for its own place now.
- A bright fog at the mouth of the canyon. The settings make the moon of the Dark 13 times as strong as that of the bloom, and the page makes its own moon seven times as strong within 60 meters there. What is mixed now is the light, and not the factor.
- The table of 700,000 rows was full, because patches of grass were sown again in many small steps and left holes. Four steps, patches of 4 instead of 8 meters, and the smallest hole that fits: 360,000 to 480,000 rows are in use.
- One of my changes did not go in, as the text that it looked for was wrong. I noticed it only from the numbers of the next run.

### What was tricky to build
- A form may only be thrown away when no picture uses it any more. `apply()` keeps a list for that, and empties it one picture later.

### What warrants a second pair of eyes
- `cut()` in `stream.hpp` repeats `Ground.show()` of the page.
- `Stream.apply()`: how much it puts into the table at once (60,000 rows) decides how long one picture can take.

### What should be done in the future
- A walk in the glasses. Nobody has seen this in them yet.
- The tree for the rays is grown again for every pair, which takes 2.4 to 4.9 milliseconds. *(for later: may be cheaper when one stands still)*
- White trumpets in the Dark are too dark.
- Wick and the animals should move.

### Code review instructions
- `./glasses.sh walk sim=1 window=1 stroll=4.8`, and read the numbers at the end of each line.

![Four places on the walk: the mouth of the canyon, the thicket, the meadow, and towards Thirty Doors](_assets/luma-019-20-walk.jpg)

## Step 15: A report for the vault

The whole afternoon is written up in one long report now, for somebody who knows neither this project nor ray tracing. It has 45 pictures. DeepSeek read the draft once, and found fourteen places where a newcomer has to guess.

### Prompt Context
**User prompt (verbatim):** "first, write a detailed vault report in the go-go-parc vault in ~/code/wesen/go-go-golems/go-go-parc, do a deepseek review, about all the work you did in high detail, reading old diaries and design docs and lots lots of screenshots. Then do the animals and moving away from the paths and all 12 levels. Keep a detailed diary as you work and commit."

### What I did
- Read this diary, the design document and the reports about LUMA-007 and LUMA-008 again.
- `stages=1` in `glasses.cpp`: together with `shot=` it keeps what every step of one picture leaves behind. The pictures of the steps in the report come from it.
- A map of the surroundings at 2,940 meters, computed from `walk.bin`, and a chart of the timing before and after, from `various/02-timing-before-and-after.txt`.
- The report: `Projects/2026/12/30/PROJECT REPORT - LUMA-019 - Following light through a drawn world.md` in the vault, commit `a624aa06`, pushed.

### Why
- The report is a retrospective: what I believed, what turned out, and where the result differs from the design.

### What worked
- Rendering the note in a browser before the push: 45 pictures, none missing, nine tables, and the diagram is drawn.

### What didn't work
- The first push was refused, as seven newer commits were on the server. My commit only adds files, so it was put on top of them.
- One fault stood under the wrong heading in the draft: a number that is too large for a float has nothing to do with motion. DeepSeek noticed it.

### What was tricky to build
- Nothing in the code. In the text: two sentences about the large tree seemed to contradict each other, because a single place stretches it and the walk builds it anew. Both are true, and now both places say when.

### What warrants a second pair of eyes
- The five sentences in section 13 of the report that claim to hold for longer than this project.

### What should be done in the future
- The report says that animals stand still and that only 530 meters can be walked. When this changes, a new note should say so. The old one stays as it is.

### Code review instructions
- `sources/vault-report-v1.md` is the draft, `sources/vault-report-review-deepseek.txt` the review, `sources/vault-report-revision-notes.md` what changed.

## Step 16: The animals live

The herd grazes, birds fly over it, the porter carries its lamp through the forest, and Wick walks along and looks at the visitor. All of this is the page itself: it runs beside the walk, draws nothing, and says 30 times in a second which parts are somewhere else now.

### Prompt Context
**User prompt:** see Step 15 ("… Then do the animals and moving away from the paths and all 12 levels. Keep a detailed diary as you work and commit.")

### What I did
- Measured in the page what really moves (`moves.mjs`, 17 places, 2.5 seconds each): at most about 5,000 copies at once, near the sleeper at the shore. No form ever changes its shape, no part appears or disappears.
- `living.mjs` and `life.js`: the page without drawing. Its own loop is stopped, and `land.step()` and `stage.tick()` are called 30 times in a second with the place of the visitor. One step takes 2 to 4 ms of the processor.
- `living.hpp` listens. `live()` in `stream.hpp` moves every part evenly between two messages, 50 ms behind the page. A row of the table that belongs to an animal also keeps where it was in the picture before, since DLSS has to know this (`spotAt()` in `light.glsl`).
- `sender.js`: every part of a place has a name now, place and mesh and row, so that both sides mean the same one. All 43 places are recorded, also those that are hidden at first.
- Sparks and the hill on the horizon belong to no square. They have rows of their own that only the living page fills.

### Why
- The alternative was to record the motion for some seconds and to repeat it. That would have been simpler to run, but nobody would look at the visitor, Wick could not walk along, and the story would stand still. The measurement decided it: so little moves that sending it live is easy.

### What worked
- It ran at the first start. 30 steps in a second, 300 to 1,000 copies in each at the herd, and no browser is left when the program ends.
- `check.mjs`: compared with the 27 places that had been exported one by one, no plant and no landmark is missing in the recording. What stands somewhere else is what moves: Wick (14 parts), sparks, animals, the cabins of the big wheel, the strokes of the upper waterfall, and the ferry, which walks with a blossoming tree on its deck. I had first written "only animals" here. Then I looked at where every one of these parts stands (`lost.mjs`), since blossoms and branches do not sound like animals.

### What didn't work
- The page stopped at the first step without drawing: it wants to know the direction in which the visitor looks, and I had only given it a place. My script hid the message at first.
- At the shore, one stood **inside a hat**. This was the old question about the bands of color from 3,580 meters on. The page keeps an invisible traveler where the visitor is, so that animals notice somebody. The three people who sit at the sea are made of the same part, so the page moved them there as well, right into the visitor's head. This is a fault of the page and not of the export, and one can see it in the browser too. Repaired in `worlds/luma/long.ts` (6dc5407): only a traveler without a body goes along. All 47 tests of the page pass.

### What I learned
- One place showed the fault, 42 did not. A list of who is moved made it obvious at once, after two attempts to guess it from pictures.

### What was tricky to build
- The table of the native program changes in between two pictures, and the page speaks when it wants. So every part has three places: where it was in the last message, where it is in the newest one, and where it was drawn last. A part that jumps more than three meters is not moved evenly.

### What warrants a second pair of eyes
- `Stream::live()` and `Stream::put()`: the order in which rows are freed, filled and moved.
- `BEHIND` (50 ms) is chosen and not measured. If the page is late by more, an animal stops for a moment.

### What should be done in the future
- Sound, and the words of the story over the trail. The page has both, and it runs already.
- The page takes about ten seconds to wake up. Until then the animals stand still, and Wick is missing.

### Code review instructions
- `LIVING_SAY=1 ./glasses.sh at=pasture sim=1 window=1`: the page says every four seconds where Wick is and who is awake.

![The herd, the porter, a strider, the pasture, the gourd mother, and Wick at the pond](_assets/luma-019-21-animals.jpg)

![Wick in the forest](_assets/luma-019-22-wick-in-the-forest.jpg)

![Inside of the hat, and the same place in the page after the repair](_assets/luma-019-23-the-hat.jpg)

## Step 17: Away from the paths

One may leave the trail now, up to a hundred meters. Trees, rocks, walls, animals, steep slopes and deep water stop the visitor, and nothing else does.

### Prompt Context
**User prompt:** see Step 15.

### What I did
- `record.mjs` is new. Eight browsers record the whole trail at the same time, and beside it in lines that are 55 meters apart. 3.7 kilometers take 62 seconds and 1.5 GB: 1,100,171 copies, 6,336 forms.
- The recording also has: how wide trunks are, what of a landmark one cannot walk through, walls of dry stone, and a map with one number for every square meter that says whether one may stand there (66.7 hectares).
- `keep()` in `stream.hpp` pushes the visitor out of trunks and lets them slide along slopes.

### Why
- The page lets one walk 8 to 96 meters to each side, as its places are composed. In some spots this is less than the 26 meters that I had allowed before, for example 14 to 18 in the Night Bloom. So its rule holds, and in addition one may go up every slope that is not steeper than 40 degrees.

### What worked
- Five walkers were sent straight away from the trail. One was stopped by the wall in the gardens after 9 meters, one by a slope in the forest after 14. The others were still walking after 26 to 34 meters when the test ended. Nothing came too late.
- After the repairs below, six more: a giant tree, the herd, the porter and the herd at the shore each stopped the walker, one walked around the roots of a tree, and one ended at a slope.
- The program now tries the whole trail when it starts: at 9 of 7,340 spots something pushes, by 46 centimeters at most (32 m). It says so if it is ever more than 80.

### What didn't work
- **Walls of dry stone had never been exported.** They stand in the gardens. The page has them in a list of their own, and I found it only when I looked for everything that one cannot walk through.
- At first one could go up to a wall until it was a hand away from the eyes. Now half a meter stays free.
- **One could walk into the trees.** The first five walks had met no large tree, and I had already written here that trees stop the visitor. A sixth walk, at 964 m, gave two black pictures. The page gives the giant trees a radius of 7 to 8 meters, and the recording has it. But `stop()` cut every radius to 3.8, because the search looked only into neighboring cells of 4 meters. Now a circle goes into every cell that it touches. The same fault held for large rocks.
- Roots reach up to 3.4 meters farther than the circle of the page. `roots()` cuts the bark one meter above the ground and puts small circles along the cut.
- **One could walk into the head of an animal.** The page has one circle of 1.7 meters for a coneback, and a coneback is 11 meters long and 4 wide (`reach.mjs`). `life.js` now measures conebacks and porters once, and gives them a row of circles from head to tail. Waders and the gourd mother keep the circle of the page, since one walks between their legs.

### What warrants a second pair of eyes
- Until the page is awake, about ten seconds after the start, animals stop nobody.
- The 40 degrees and the 100 meters are chosen. Is it too much freedom somewhere, so that one sees the back of the scenery?

### Code review instructions
- `./glasses.sh sim=1 window=1 at=pasture turn=-90 forward=2`, and `m beside the trail` in the lines of the terminal.

![Beside the trail in the pasture, in the Night Bloom and in the shallows, and a wall](_assets/luma-019-26-off-the-trail.jpg)

![A tree that stops the walker, the way around the roots, and the herd](_assets/luma-019-28-trees-and-animals-stop.jpg)

## Step 18: All twelve chapters

The walk goes from the Hollow before dawn to the sunrise at the sea now, 3,670 meters in one piece. N and B jump from chapter to chapter. The light of four chapters is closer to the page than before.

### Prompt Context
**User prompt:** see Step 15.

### What I did
- Compared 61 places along the trail with the page, side by side, and then changed the light. Forest: more light from the sky, so that ferns are no longer black. Snow: the blue that the painter chose for shade (`shade=1`). The Dark: the pale cups shine through, like lampshades (`cups=.9`). Dusk at 2,400 to 2,540 m: blue instead of black.
- `between` lines for two more borders, where the light of the next chapter came too early: pasture to forest, and Night Bloom to Thirty Doors.
- Footsteps wake the small white flowers in the Dark, as in the page, and stay for a while in the snow.
- N and B. Until everything at the new place has been loaded, one sees the old one, for six seconds at most. In the test, the old place was still there half a second after the key, and the new one was there five seconds later.
- `./glasses.sh` without a word is the whole walk now. `at=bloom` begins in a chapter.

### What worked
- One walk from 3 to 3,365 meters in one go, at 13 meters a second, which is ten times as fast as somebody walks: 5.5 minutes, no fault, four times something came late. The chip had 82 degrees at most.
- Single places, still pictures and the walk in the browser still work with the changed shader.

Pairs in a second at the twelve places where N stops, in a window on the laptop, with animals. Each line is the last of about three, two seconds apart:

| Chapter | Pairs/s | Light, ms | Pen, ms | Copies |
|---|---|---|---|---|
| Hollow | 19 | 26.7 | 11.8 | 395,000 |
| Gorge | 22 | 23.9 | 10.5 | 329,000 |
| Pasture | 28 | 14.8 | 8.9 | 450,000 |
| Forest | 12 | 29.5 | 11.9 | 421,000 |
| Gardens | 14 | 21.9 | 11.0 | 433,000 |
| Shallows | 35 | 13.5 | 6.8 | 29,000 |
| White | 50 | 4.6 | 6.4 | 11,000 |
| Basin | 11 | 16.9 | 8.2 | 232,000 |
| Dark | 25 | 17.7 | 9.0 | 20,000 |
| Night Bloom | 17 | 32.8 | 12.5 | 443,000 |
| Thirty Doors | 11 | 13.1 | 9.1 | 385,000 |
| Shore | 47 | 6.2 | 5.8 | 27,000 |

Basin and Thirty Doors have few pairs although their light is quick. Their lines may still contain the loading after the jump. This has to be measured again, standing still.

### What didn't work
- **The memory grows.** Pieces of land are given back when they are far behind, but forms of plants and things are not. On the long walk the graphics memory went from 2.1 to 12.9 GB. It ends when all 6,336 forms are there, and the laptop has 120 GB, so nothing breaks. It is on the list.
- `check.mjs` first said that thousands of plants were missing. The page lets small plants sink into the ground at the edge of what one sees, so their height differs. Now only the place counts.
- The first guess for the white cups was that their leaves glow too little, and the second that footsteps wake them. Both were wrong. Their material has no glow at all. In the page, the nearest lamps light them.

### What warrants a second pair of eyes
- The light was compared by eye, with one picture every 60 meters.
- The window on the laptop counts about 27 late refreshes in two seconds, but it wants 120 in a second, and the glasses want 60. What the glasses do with 11 to 20 pairs in a second has to be seen in the glasses.

### What should be done in the future
- Speed. Suspected to be expensive: the giant trees and the thicket in the light pass, and the pen where many thin leaves overlap.
- Walk through it in the glasses.

### Code review instructions
- `./glasses.sh sim=1 window=1`, then N eleven times.
- `node check.mjs` compares the recording with the places that were exported one by one.

![The whole walk, a picture every 60 meters](_assets/luma-019-24-all-twelve.jpg)

![Steps wake the flowers in the Dark](_assets/luma-019-25-flowers-wake.jpg)

![The forest: the page on the left, and two tries with more light from the sky](_assets/luma-019-27-forest-light.jpg)

## Step 19: Speed again, a pull request, and a second report for the vault

Two numbers in the table of Step 18 looked wrong, and they were. After a jump, the program loads for up to eight seconds, and six seconds were too short to measure.

### Prompt Context
**User prompt (verbatim):** "Create a PR. I pushed it already. And yes, write a detailed follow-up vault report to the vault and push it"

### What I did
- Measured all twelve stops again, ten seconds each, with nothing else on the chip, and took the middle one of the last three lines. This table replaces the one in Step 18:

| Chapter | Pairs/s | Wind and tree, ms | Light, ms | DLSS, ms | Pen, ms | Copies |
|---|---|---|---|---|---|---|
| Hollow | 20 | 3.5 | 27.1 | 6.1 | 11.3 | 395,000 |
| Gorge | 22 | 3.2 | 23.9 | 6.2 | 10.8 | 329,000 |
| Pasture | 29 | 4.2 | 13.7 | 6.1 | 8.3 | 451,000 |
| Forest | 19 | 3.8 | 29.1 | 6.3 | 11.6 | 421,000 |
| Gardens | 22 | 3.8 | 21.7 | 6.3 | 10.4 | 433,000 |
| Shallows | 34 | 1.7 | 12.9 | 6.4 | 6.6 | 29,000 |
| White | 49 | .5 | 5.1 | 6.2 | 6.8 | 11,000 |
| Basin | 28 | 2.3 | 17.8 | 6.1 | 8.3 | 232,000 |
| Dark | 28 | 1.0 | 17.6 | 6.3 | 8.3 | 20,000 |
| Night Bloom | 18 | 4.0 | 29.7 | 6.4 | 11.9 | 445,000 |
| Thirty Doors | 30 | 3.6 | 11.5 | 6.4 | 8.0 | 384,000 |
| Shore | 47 | .9 | 6.4 | 6.1 | 6.0 | 27,000 |

- Pull request 7: https://github.com/wesen/2026-12-17--luma-linux/pull/7. `main` has 89 commits that the branch does not have. The merged version was built in a copy: 47 of 47 page tests pass, and 300 meters were recorded and walked.

### What worked
- The number of copies says little about the speed. The Dark has 20,000 copies and needs 17.6 ms for its light, Thirty Doors has 384,000 and needs 11.5.

### What didn't work
- The laptop was started again in the afternoon, and `/tmp` is in memory. All helper scripts and all pictures in full size were gone. The scripts came back out of the transcript of this session, and the pictures were taken again. Whatever a report needs should lie in the ticket.
- **An animal can still be walked through in the first ten seconds.** I tried the commands of the report before publishing it. With `forward=4` at 456 m the walker reached the herd one second before the page was awake, and came out on the other side. With `forward=2` the animal stops them for almost 20 seconds, until it walks away. The recording knows where the animals stand at the start, so it could stop the visitor until the page takes over.
- Some names in my draft came from looking at pictures and were wrong. `wonders.js` and `guide.js` say what the things are.

### What I did for the report
- `Projects/2026/12/31/PROJECT REPORT - LUMA-019 - A recorded world with a living page beside it.md` in the vault, with 28 pictures, pushed. The first report stays as it is.
- Two figures are computed from the recording (`map.mjs`): where one may walk, and the trees at 964 m before and after the repair.
- One review by DeepSeek. `sources/vault-followup-revision-notes.md` says what it changed.
- Tried the very first start in a copy without any recording: it is made in 62 seconds, and the walk opens.

### What warrants a second pair of eyes
- Section 10 of the report, the five sentences that claim to hold for longer than this project.

### What should be done in the future
- Stop the visitor at animals from the first second on.
- Wear the whole walk.

### Code review instructions
- Section 12 of the report has three checks with the numbers to expect.

