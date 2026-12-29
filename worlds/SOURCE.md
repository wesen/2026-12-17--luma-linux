# Where this comes from

`lib/` is the book's library of 2026-12-25, `source/book/site/lib` of the archive named under "December 25 collection" below. One commit holds it unchanged ("Replace worlds/lib with the book library"), and it is the base for merging the next release. The commits after it bring the changes for two eyes. `git log worlds/lib` lists them. Until 2026-12-28 `lib/` was the older copy described next.

`vendor/`, `licenses/`, `scenes/` and the first `lib/` were copied on 2026-12-23 from `programs-that-write-worlds-workspace.zip`
(SHA-256 `4fa313ceae08c39d079fd9eff5f99e7be9726d6e700908f73fa168444394fcc5`): `site/lib`, `site/vendor`, `licenses/three.txt` and four files of `src/demos`.
The commit that added this file holds them unchanged. `git log worlds/lib` lists what has been changed since.

- `vendor/three.module.min.js`: Three.js r160, MIT.
- `vendor/ctk.min.js`: compiler-toolkit 0.3.0, MIT.

## December 25 collection

`pnpm collection` uses `collection/import.py` to check the SHA-256 of the local archive
`~/Downloads/worlds-workspace.zip` against
`29489895a0b9585bcc1b345e596b465685578a0c4e78c1c9312dc4921455b960`.
Keep this input locally. The generated releases and imported source trees are ignored by Git. The library, the book and the games in it are the repository owner's own work. Parts by others, such as Three.js and the fonts, keep their own licenses, which the archive holds.

- `ready/` becomes `collection/ready/`. The importer adds chapter links to the built reader. It keeps the games as supplied and adds the library, offline local walk and mouse visits.
- The `site/lib/` trees of the two games and their compiler files go under `web/build/visits/`. The importer patches their stages for offscreen eye output, shared light measurements, the walk's water camera and binocular visibility. Each game host constructs the selected stage. The visits to the book use `worlds/lib` instead, which `build.mjs` copies to `web/build/visits/lib/`; `luma/visits.js` adapts its stage. All visits use the same Three module as the local page.
- `source/book/src/demos/` supplies only the named walks in the importer's chapter table. The loader binds these trusted programs like the book checks do. Never put editor input or URL-provided JavaScript into that evaluator.
- Run `pnpm collection` again after changing the visits or importer to refresh both sites. The original `pnpm build` and `pnpm build:page` work without the archive.

Run `pnpm test`, then with Chrome installed run `pnpm test:collection`, `pnpm test:eyes` and `pnpm test:page`. A specific case can be run with `node test/collection.mjs 'visit.html?product=ninety-nine&code=night-2'`. Use the ticket logs for the coverage and limits of the December run.
