I read this only as a draft; I did not run the code. So “ran” below means “the draft says was run,” not something I verified.

## What problem it solves

The browser version already builds the whole walk: terrain, plants, animals, Wick, story, sound, menus. But it draws through WebGL, and the native ray tracer looks much richer. The native program currently knows only one exported still-life of the flower pond, with lighting tuned for one moonlit night, and can move only about 32 m from its middle.

Rewriting the world in C++ would create two worlds that drift apart. Exporting one fixed scene to disk would lose Wick, the story, sound, and live walking. So the plan keeps the page as the **author and simulator**, but stops it drawing. The page sends the world to the native program, which becomes the **renderer and head tracker**. The native program owns everything that must follow the head immediately; the page owns everything that needs game logic and world knowledge. Light is handled by adding a small set of per-chapter parameters to the native renderer, rather than by porting the page’s painted lighting.

In one sentence: the page keeps building and acting; the native program receives the pieces, lights them physically, and draws them.

## Normal use, traced

At 2,850 m the visitor presses W in the normal browser window.

1. The page receives the key, moves the body at 2.2 m/s, keeps it out of walls and water, and sends `BODY` with place, direction, and speed.
2. The native display thread receives `BODY`, extrapolates the body forward by `speed × time since message`, adds the head pose read from the glasses, and reprojects the newest finished pair at the next 60 Hz refresh.
3. After the visitor has moved some distance, the page notices a large-plant square coming within 198 m. It grows the square and sends any new `FORM`s, then a `SQUARE` containing the copies.
4. The loader thread builds the small ray-tracing trees for those forms. When they are ready, the painter installs the copies into its table and rebuilds the large tree.
5. The square appears far away, in mist; the visitor does not see it arrive.
6. A square behind the visitor is dropped. Its copy slots are reused after three pairs, when, by assumption, no in-flight picture can still reference them.

The clever parts—knowing what exists, which square is needed, collision, story, animals—stay in JavaScript. The latency-sensitive parts—head pose, reprojection, wind, LOD choice, drawing—stay native.

## Failure, traced

- **The page stalls.** The native program keeps moving the body forward, but only for at most 200 ms; then it slows to a stop. The head stays free. When the page returns, it sends a new `BODY`, and the native body glides to the correct place within about a quarter second.
- **The page ends.** The native program keeps the world it has. The visitor can look around but cannot walk. On restart, the page sends everything again from the last journal position.
- **A square is late because someone runs.** It rises out of the ground using the same `iRise` idea as the page today.

Those are the intended behaviours. The draft does not yet specify the heartbeat, clock mapping, or restart/reset protocol that would make them reliable; see below.

## What actually ran, what is still proposed

**Reported as run or measured:**

- The existing browser world and WebGL renderer.
- The existing native flower scene and its export/shader extraction path.
- Four additional places exported and drawn as **stills** with the same quick settings: First Light, the Moss Cathedral, the Opal Shallows, and Where the Large Ones Lay Down.
- Counts of forms, new forms, copies, and load times in the evidence table.
- Wind/TLAS timings: about 0.7 ms to change the large tree and 3.2 ms to rebuild it, measured with one eye while the glasses were in use.
- The observation that the four stills have shapes and colours but grey, evening-like light, and that one First Light sheet lacks per-corner colour.
- The report of 81 °C after two minutes at the flower.

**Still proposed, not demonstrated:**

- Any tuned daylight lighting.
- One program and one numbers buffer for all chapters.
- Three-form LOD selected by the wind pass.
- Multi-scene running without restart.
- `Sender`, the recorder, live WebSocket streaming, loader queue, and live `BODY`/head playback.
- Walking any chapter end to end.
- `MOVED` interpolation, signs, photos, and the game.
- The full 28-minute walk and thermal behaviour.
- The “flower with `night: 1` is byte-for-byte identical” check.
- The “40 pairs per second everywhere” target while walking.

**What I would try first:** Phase 1 on one daylight chapter only, probably First Light or the Moss Cathedral. Parameterize `light.glsl` with `night` and the `traced` values, render one still, and compare it with the page. That tests the largest risk—whether traced daylight looks acceptable at all—before any streaming protocol exists. In parallel, a very small non-invasive spike could dump one existing export’s forms and copies in the proposed binary layout and replay them into a stub loader, just to settle framing and ordering. But the first visual experiment should be lighting, as the plan says.

## Where I first had to guess or jump ahead

### 1. What a “form”, “plant”, “copy”, and “material” actually are

> “A plant is made once and placed often.”

> “Forms counts what the export wrote, and many of them occur twice in one place. The third column of numbers counts each different form once.”

I first read “form” as unique geometry and “plant” as the thing placed. Then the table says forms occur twice in one place, and `PLANT` has three distance lists while `Plant` has `form[3][4]` and the comment “up to four materials for each distance.” So a “plant” appears to be a variant/palette that can contain several material forms at each of three distance levels. I had to guess that “form” means a geometry/material batch, not a whole plant. The draft needs an explicit data-model paragraph and definitions before the evidence table.

### 2. “Three forms” versus “four materials”

> “PLANT | id, and three lists of forms: near, far, distant”

> `Plant { uint32_t form[3][4]; float reach[2]; }; // up to four materials for each distance`

> “the wind step ... picks one of three forms.”

I think the wind step picks one of three **distance levels**, and each level may contain up to four form IDs, one per material. If so, “one of three forms” is misleading. Also, `reach[2]` implies two distance thresholds, but `PLANT` does not send them. Are they fixed in native, derived from `LAYERS`, or sent somewhere? Distance from what—head, body, each eye? I needed this before I could evaluate whether the LOD idea is implementable.

### 3. The page’s clock is the head stream

> “The head messages arrive 60 times in a second, and each one makes the page take one step”

This solves the covered-window timer problem, but makes page simulation depend on the glasses sending poses. What happens if tracking is lost, the glasses are removed, or the native program is busy? Does the page freeze, or continue on a fallback timer? The head-quality field `s` is mentioned, but not used here. I needed a stated fallback.

### 4. There is no defined shared clock

> “Wind, ripples, clouds | native, from the shared clock”

The message table has no clock message. `MOVED` carries “time”, `BODY` carries no time, and the head message carries `t`. I guessed that all timestamps share the same machine clock and units, but that is not stated. It matters for body extrapolation, `MOVED` interpolation, wind, ripples, and sound.

### 5. Restart versus “forms never shrink”

> “The page is started again and sends everything anew, beginning at the last place in the journal.”

> `std::vector<Form> forms; // grows, and never shrinks`

> “the memory does not grow when one goes around twice.”

These can coexist only if form IDs are stable and the native program deduplicates by ID, or if a restart clears some state. But the page has no inventory of what native already has, and `GOT` is only a byte count. If the page restarts with new IDs, forms duplicate. If it resends old IDs, native must ignore them. I had to guess the session/reset semantics; the draft needs them.

### 6. When a square is safe to install

> “The loader thread builds the small trees. Only when all of them are finished does it hand over the square.”

This assumes the loader knows which forms that square depends on and waits for their BLAS builds. `FORM` and `SQUARE` are separate messages, and `GOT` does not say “form 141’s tree is built.” I guessed there is a form-id-to-ready map and that `SQUARE` is not handed over until all referenced forms are ready. That needs to be explicit, including what happens if a form was already built for an earlier square.

### 7. The native program “reads” a JavaScript file

> “These numbers are found by eye. The native program reads them again when the file changes…”

The example is:

> `// worlds/luma/places/cathedral.js`  
> `traced: { sun: 9, ... }`

A C++ program cannot read that JavaScript object directly unless there is a generation step, a JSON sidecar, or the page sends the values. During Phase 1 there is no streaming yet. I guessed that `shader.mjs` or the export converts `traced` into a config file. That should be stated earlier, because it affects the Phase 1 workflow.

### 8. The 32 m and 370 m figures

> “it only knows one spot, a pond with a giant flower in the tenth chapter, and one can walk 32 meters from its middle.”

> “Play back a recorded walk from 2,800 to 3,170 meters.”

I interpreted 32 m as the current radius around the flower and 370 m as the chapter’s path length. That is plausible, but the relation is not stated. If the flower is not near the middle of the 370 m stretch, Phase 3 is a much larger extension than it sounds. I needed a sentence saying where the flower sits relative to the chapter and what “32 meters from its middle” bounds.

### 9. Freeing copies after “three pairs”

> “Their memory is used again three pairs later, when no picture that is still being drawn can need it.”

I guessed the pipeline has at most three frames in flight. That is a strong GPU-synchronization assumption, especially with DLSS Ray Reconstruction and a display thread. It needs either an explicit fence/query mechanism or a stated maximum in-flight depth. “Three pairs” is not self-evidently safe.

### 10. What `GOT` actually guarantees

> “The native program answers with `GOT`, the number of bytes it has worked through. The page never has more than 32 MB on the way. So a fast page cannot flood a busy program.”

I guessed that “worked through” means consumed by the loader/painter, and that the page checks WebSocket buffering against `GOT`. If `GOT` only means received into a socket buffer, it does not stop the native queue from growing. The draft needs the flow-control rule: cumulative or absolute, what counts as “worked through,” and whether the page checks `bufferedAmount` as well as `GOT`.

### 11. “No square within 40 m” versus late squares rising

> “A square comes too late, because somebody runs. It rises out of the ground…”

> “while running at 4.8 meters in a second ... no square appears within 40 meters.”

I read the 40 m condition as a target for the normal maximum running speed, and `iRise` as the fallback when the target fails. But as written, the two statements look like a guarantee and a possible violation. They need to be separated.

### 12. The daylight fallback conflicts with “the page draws nothing”

> “The page keeps running, but it no longer draws.”

> Risk response: “More weight on the ink, or the page’s shading for the day and traced light for the night.”

If the page draws nothing, how can the native program use “the page’s shading for the day”? Is that shading baked into vertex colours, sent through `NUMBERS`, or does the page occasionally render to a texture? I needed that fallback explained, because it sounds like a return to browser drawing.

### 13. Tests “must not notice”

> “The tests of the page ... have to pass as before, because it must not notice that somebody else draws.”

`Sender` replaces `hold`, `world`, and `present` with no-ops, and `pairReady`, `pairs`, `forget`, and `photo` must now mean something different. Tests that inspect drawing, pairs, or stage state probably will notice. Without knowing which tests exist, I cannot accept “as before”; I would expect some test adaptation or an explicit statement that the tests only cover world building.

## Technical contradictions and numbers that do not agree

1. **“Third column” is wrong.** The table columns are Place, Meters, Forms, New forms, Copies, Time. The column that counts each different form once is the **fourth** (“New forms”), not the third. “Forms” is the third.

2. **“Forms occur twice” versus “a plant is made once”.** These are reconcilable only with the material/LOD model above; the draft never states that model cleanly. As written, they contradict the simple “one form per kind of plant” impression.

3. **Three forms versus four materials.** `form[3][4]` and “up to four materials for each distance” do not match “picks one of three forms” unless “form” and “distance level” are being used interchangeably.

4. **198 m versus 190 m.** Earlier: large plants are kept within 190 m, in squares of 64 m. Later: `look()` notices a large square “within 198 meters.” I assume 198 is a grow/keep hysteresis margin, and that “within” means the square’s nearest edge or centre in a particular way. Not stated. The same issue applies to “no square within 40 m” versus small plants kept within 44 m.

5. **32 m versus 370 m.** Probably current radius versus chapter length, but not stated; see above.

6. **“Forms never shrink” versus “memory does not grow around twice”.** True only with stable IDs and deduplication. The restart paragraph makes this more urgent, not less.

7. **Byte-for-byte identity for `night: 1`.** A stochastic path tracer plus DLSS, a recompiled shader, and GPU/driver nondeterminism make byte-for-byte equality an unrealistic check unless seeds, driver, GPU, and frame count are pinned. A tolerance comparison, or a preserved reference binary, is more credible.

8. **“52 bytes” and “56 bytes” are not a contradiction, but easy to misread.** Twelve floats = 48 bytes plus a plant ID = 52 bytes on the wire; the stored `Copy` also has a square ID, making 56 bytes. The draft should say that explicitly.

9. **140 MB adds up only to rounding.** 25 + 55 + 14 + 29 + 16 = 139 MB. It is described as the “five places together,” not the whole twelve, and it counts raw new form data, not BLAS/TLAS memory, textures, signs, or pictures. So “nothing ever has to be thrown away because of 120 GB” is plausible for raw forms but not a memory budget.

## Figures I cannot see the basis for

- **248,965 and 311,892 copies “with grass.”** The table gives 30,716 and 11,590 copies without native grass. The difference is attributed to grass planted by the native program, but the grass counts themselves are not in the table.
- **81 °C after two minutes at the flower.** No ambient temperature, fan/power setting, or baseline is given.
- **4.8 m/s running speed** and the **40 pairs/s everywhere** target. The current 41–49 pairs/s figure is for the flower, not for walking, and the draft admits walking speed is unmeasured.
- **0.7 ms and 3.2 ms TLAS times.** Measured with one eye while the glasses were in use; no two-eye or walking measurement.
- **The 79 shader values / 52 differing values.** No list or source is shown.
- **198 m, 40 m, 32 MB, 200 ms, quarter second, three pairs, 10% hysteresis, 600,000 copy slots.** These are design constants or assumptions, not measurements.
- **“Nothing ever has to be thrown away.”** This does not cover all twelve chapters or derived GPU memory.

Overall, the architecture is clear and the evidence supports the riskiest shape question: the native renderer can receive and draw the other chapters. The weakest parts of the draft are the data model vocabulary, the clock and flow-control protocol, the restart/deduplication rules, and the gap between “the page draws nothing” and the proposed lighting fallback. Those are the places I would want settled before trusting the later phases.
