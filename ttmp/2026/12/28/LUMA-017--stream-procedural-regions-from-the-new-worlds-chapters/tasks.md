# Tasks

## Research and delivery

- [x] Trace authored composition and procedural fill through both runtimes.
- [x] Probe placement, local asset compilation and cell reclamation.
- [x] Compare terrain clearance across all eligible route midpoints.
- [x] Write an intern guide with API references and reproducible experiments.
- [x] Reconcile one DeepSeek review and validate the ticket.
- [x] Deliver the revised guide to reMarkable.

## Proposed implementation

- [x] Capture baseline poses and timing. Twelve poses in `various/stages/00-before`, timing with `worlds/studio/cost.mjs`. The display of the glasses itself is still open.
- [x] Port the first silhouette and protect its views in First Light. It became more than that: see below.
- [ ] Check the blocked Hollow view, reverse traversal and journal jumps.
- [ ] Extend the compositions across the walk and compare performance.
- Not needed so far: a checked edition from role assignments. Lists that are written by hand (`compose.js`, `planting.js`, `cast.js`) turned out to be enough, and artists can read them.
- Not needed so far: publishing ground and scenery at simulation boundaries. The land is still a function of the place, and the cells grow as before.

## First Light, composed (branch luma-017-first-light, not pushed)

- [x] The land: narrow part, gate, basin, side gorge for the sun, three pools, way out.
- [x] The light: course of the sun, three moods, colored light and shade, far hills that throw shade.
- [x] Plants by rules: groups, places, free lines of sight, a meadow.
- [x] Single things and inhabitants: great tree, house, jetty, somebody who looks at the sun, falls, spring, bench.
- [x] Everything can be reached on foot (`studio/stroll.mjs`).
- [x] The wheel of the next chapter is visible from the way out.
- [ ] `pnpm test:page`, `test:eyes` and `test:collection` with the final state.
- [ ] A look in the glasses, in both directions.
- [ ] Make it fast, once it looks right. Suspects are in `various/stages/log.md`.

## The art director's guidebook (`docs/art-directors-guidebook.md`)

- [x] First version, two DeepSeek readings (text and pictures), second version.
- [x] Three personas build with it: an environment artist, a lighting artist, a graphics programmer (`sources/personas`).
- [x] Review their work, repair the book, and repeat it with three others and the same tasks. Version 4.
- [ ] A reader who has never seen the project reads version 4, with the page of all words.

## Directing (`docs/art-director-playbook.md`, briefs in `docs/briefs/`)

- [x] One file for each chapter, a checker, a sandbox for artists, a wall for their pictures.
- [x] First experiments: four programmers with four kinds of briefs.
- [ ] Mist: notes with a drawing (running).
- [ ] The shade below crowns, then a stage designer for the clearing (running).
- [ ] The evening among the large bones (running).
- [ ] The Open Pasture (running).
- [ ] The Hanging Gardens, Thirty Doors, the Shallows, the Shore, the Hollow. The Long White comes last. See `docs/world-plan.md`.
- [ ] A visitor who builds nothing and only judges.
