# B: the look of Ninety-Nine, and its speed (Fri 2026-12-25)

**Branches** (worktree /home/claude/n-b): `n-b` f6d08647 runs (first night in Node, all four hours). `n-b-wip` = n-b + a newer nine-rc + the shorter ride, NOT tested.

**Done in n-b:** white contour for whoever is somebody (crowds by themselves, figure, limb, visage, somebody(); others with contoured() of ninetynine.js); white hands and blank faces; red edges on all gates in the red hour; no lantern and no yellow in the morning; the Heap pale in the morning; far edges without dots; light on the Heap seen from everywhere (beacon); smaller lantern; hand: false for the storeroom; white parting; shadow behind lit paper; programs 65,600 -> 38,600 letters, processor time 9.5 -> 6.9 s; no glow passes; each program draws once before the first picture (stage.js, warm).

**In n-b-wip, untested in Node and page:** time marks (nine ..., ride ...); no new station once the programs are there (tell('soon')); the valley stands still behind the arriving train (walk.still); parade bodies made meanwhile (meanwhile.js, parade.js, explore.js later()); .echo(false), so no walls for sound.

**First on Sunday:** 1. n-b-wip: merge nine-rc, names.mjs, nodnine.mjs, then ride9.mjs in the page; if good, merge into n-b. 2. Measure one picture on a software card (cost.mjs is still for Understorey: give it island({seed:1}) and darkened of shift.js, then try without mirror, shadows, plants), then cut. 3. Fog behind figures, only if the booth pictures still need it. 4. Panels and dread with D.

**Measured on a machine with 10 to 14 jobs on 2 cores, so only shares count:** Firefox, software card (before n-b-wip): 102 s from click to standing there, longest pause 22.9 s right after the warm-up, cause NOT found; about 2.6 pictures a second at 576 x 360, 2.3 GB. So the warm-up did not remove the long pause, although I had told the coordinator that it was that pause. Chromium: 87 s, 33 of them after everything was ready; while walking 13.7 of 16 s waiting for the card, 156,000 triangles, 214 orders. An earlier 0.7 pictures a second was a fault of my test (a brake of 0.9 s).

**Known faults / not seen:** contour, beacon, pale Heap and the light circle of the lantern at night were not seen in the real valley with the final n-b (contour only on the small stage; there the three seated ones of a crowd did not appear, reason unknown). checks/gloom.mjs not run since the marks were cut. frames9.mjs does not start (shift.js needs HTMLElement in Node).

**Scripts, /home/claude/scratchE:** nodnine.mjs (DUMP= writes the programs), compile9.mjs, sizes.py, ff9.mjs (Firefox; ROOT=, runF.sh), ride9.mjs (profile; runR.sh), plan.mjs (SCRIPT for page.mjs, PLAN="17:arrival+"), marks9b.mjs, wonders.mjs, frozen.sh; logs ride9.log, ff9c.log. In the repository: test/nineproof.mjs (scene dark).
