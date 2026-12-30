# What the DeepSeek review changed

Reviewer: `lunaroute/deepseek-4.1-flash`, one round, with only the draft and no files of the project. Draft: `long-walk-v2.md`. Review: `long-walk-review-deepseek.md`. The result is the document in `design-doc/`.

| Point of the review | Checked against the code | Change |
|---|---|---|
| 1, 2: form, plant, material and distance are mixed up | right | Table of words. "Level" for near, far and distant |
| 2: where do the two distances come from? | `sift()` in `vast.js`: 1.1 r + 7 and 2.6 r + 18 m | Part of `PLANT` |
| 3: what if no head messages come? | not designed | Two more failures described |
| 4: no shared clock | right. The bridge uses `time.monotonic()` | Paragraph "Times". `BODY` has a time |
| 5: restart, and forms that never shrink | right. **The draft was wrong about the journal**: the place is in `worlds.long` | `HELLO`, checksums as ids |
| 6: when is a square ready? | right | Said in step 5 |
| 7: C++ cannot read a JavaScript file | right | `pathtraced/chapters.txt` |
| 8: 32 and 370 m | the export stands at 3,018 m | Said at the beginning |
| 9: "three pairs later" is not safe | right | A fence |
| 10: what does `GOT` mean? | not designed | Paragraph "Flow" |
| 11: late squares, or none? | small plants are only drawn within 44 m, so "within 40 m" was a weak check | Goal and exception kept apart, better check |
| 12: shading of the page, although it does not draw | badly worded | The native program would compute it |
| 13: tests that must not notice | `pnpm test` does not draw, the `.mjs` checks do | Said which is which |
| "third column" | it is the fourth | Column named |
| Same picture byte for byte | too strict for a changed program | Average difference |
| Basis of the figures | right | Section "Which numbers are measured", and a column for the copies with grass |

Found while checking, and not in the review:

- The grass is planted once, by its distance to the start. It would stay behind when one walks on.
- Copies change their level in almost every pair while one walks, so the large tree has to be built anew then: 3.2 ms and not .7.
