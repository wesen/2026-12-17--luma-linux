# Review of the first draft by its author

Not the DeepSeek round that was asked for. That one could not run on this laptop on 30 December 2026: `minimax/DeepSeek-Flash` answered `402 insufficient balance (1008)`, and `lunaroute/deepseek-4.1-flash` was `not found`. The first draft is `long-walk-v1.md`. The review by DeepSeek was done later on the same day, see `long-walk-review-deepseek.md`.

| Passage in the draft | What was wrong | Now |
|---|---|---|
| "a new class `Sender` takes over. It has the same three entry points" | `world.ts` calls `hold`, `world` and `present`, and the class that draws is also the one that builds | `Sender` extends `Vast` and replaces these three |
| "some of them occur twice" | 726 forms in First Light, and only 458 different ones | "many" |
| The two reeds | Read like measured numbers | Marked as made up |
| "It hardly needs the graphics chip" | Nobody has measured it | Said so |
| Headings such as "Who decides what" | One could not find a mechanism by them | Named after the subject |
| Hills at the horizon | Not mentioned, although the export drops textures | Part of phase 1 |

Checked and right: 190 + 8 meters in `look()`, 52 bytes for a copy, less than 2 MB for 30,716 of them, 140 MB as the sum of the new forms, 2.2 meters in a second (`WALK` times `FASTER`), 28 minutes for 3.7 km.
