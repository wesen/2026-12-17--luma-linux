# Reverie · Living Worlds

Open **Reverie-Living-Worlds.html** directly in a recent browser with WebGL 2. It includes Three.js, shaders, artwork, fonts, ten seeded worlds and 48 experiments. It works offline. The Gallery link in a standalone file points to the public gallery.

## Walk inside it with the Luma Ultra

```sh
./luma.sh          # glasses connected
./luma.sh --sim    # without glasses, in laptop windows
```

This opens the world in the glasses and a remote on the laptop. The same keys work in both: W A S D to walk where you look, the left and right arrows to turn your body, R to recenter, L to go to the closest animals, N and B for the next and previous world, X to let your room through, M for the menu, and C to align the two pictures. The alignment saved in Starfall applies here too.

M opens a menu in the glasses with the drawing style, line weight, wind, plants, walking speed and more. The arrow keys work it. The remote has the same settings. Your taste is remembered, and what belongs to a world, such as its hills, returns to that world's own value on the next visit.

The world is drawn at the size this computer can keep up with, about 30 times a second. The picture is turned to follow your head at every refresh. `src/eyes.js` draws for two eyes. `luma/` holds the two pages and their tests:

```sh
cd luma
pnpm run build
pnpm test                          # walking, schedule, depth and late rotation
node test/pages.mjs shots          # both pages at full size, with timing and screenshots
```

The design is explained in `ttmp/2026/12/20/LUMA-005--reverie-living-worlds-on-the-luma-ultra`. The films and stills mentioned below are not in this repository.

## Run the entire site

The `site` folder is already built. From the unzipped project root, run this command and open [the local gallery](http://127.0.0.1:8080/).

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

On Windows, use `py -m http.server 8080 --bind 127.0.0.1 --directory site`. A static server with directory index support also works. The films and stills are local. You can deploy the contents of `site` to a static host. Change the social sharing URL in `src/gallery.html` and the file-mode Gallery destination in `src/ui.js` if you use a different host.

## Walk

- On a phone, the hosted Walk page opens in first person. Move with the left stick and drag elsewhere to look. Use two fingers to zoom. Hold the right arrows for flight and tap the landing icon to walk again. Exit walk restores the scene toolbar. Rotate freely.
- On a computer, use WASD and drag or choose Walk to capture the pointer. Escape releases it. Hold Shift to run, V to switch flight, E and Q for altitude, and 0 to go home. Space pauses time. P saves a frame.
- Open **Worlds** or press G. Pick a starting point, choose **Surprise me** or open **Create a world**. Terrain and life have separate seeds. **New life only** preserves the topography. The dice button reseeds the terrain.
- Open **Tune** to slow body movement, change roaming, switch the ink pass or copy the current camera and settings. Links reproduce a view and its starting conditions. The live simulation clock, active transfers and journal are local.
- The map (M) shows other biomes in walking distance. Follow a marker or wander. The journal (J) sketches nearby colonies and records observed transfers. A partner can become the subject of a body or ecology experiment.
- In **Bodies**, drag to orbit the organism. In **Ecology**, watch the group, its activities and its transfers. Use **Walk here** to leave the study on foot. Study edits last while that populated tile stays loaded.
- Useful links on the local server include [the world chooser](http://127.0.0.1:8080/walk/?tab=worlds), [the growth scene](http://127.0.0.1:8080/walk/?realm=1), [a colony](http://127.0.0.1:8080/walk/?realm=4&colony=37) and [the first body study](http://127.0.0.1:8080/walk/?study=1).

## Edit and rebuild

```sh
node build.mjs
```

Node 20 or newer is sufficient for the build. No package installation or network connection is needed. The script writes the standalone HTML and both site pages, leaving the captured media untouched. Refresh the page after building. The JS files are ordered source fragments sharing a closure. `scene.js` opens the scene and cell scopes, `haven.js` through `experiment.js` define functions in those scopes and `tail.js` closes them. `guide.js` opens the outer block and `app.js` closes it. Edit the fragments, then rebuild before checking syntax or using the app.

| To change | Start in |
| --- | --- |
| Places, palettes, seeds and camera defaults | `src/world.js`, `src/base.js` |
| Terrain, biome blending, points of interest | `src/geography.js` |
| Streaming, contour shader, light, water and vegetation | `src/scene.js`, `src/haven.js`, `src/tail.js` |
| Growth rules, motor selection and metabolism | `src/genes.js` |
| Colony membership and exchange graphs | `src/lifeplan.js` |
| Surface nets, tissue, foot placement and knee solving | `src/skin.js`, `src/body.js`, `src/gait.js` |
| Sensory feedback, foraging, rest and contact | `src/experiment.js` |
| View controls, map, journal, generator and laboratory | `src/app.js`, `src/ui.js` |
| Viewer template, drawings and styles | `src/shell.html`, `src/guide.js`, `src/atlas.css`, `src/walk.css` |
| Example text, slider ranges and specimen addresses | `src/lessons.js`, `src/studies.json`, `art` |
| Gallery presentation and metadata | `src/gallery.html`, `src/gallery.json` |
| Original-resolution media and web previews | `site/plates`, `site/films`, `site/small` |

### Browser console

```js
Reverie.worlds
Reverie.visit('Flowering Tide')
Reverie.generate(32409, 'The Blue Hour')
Reverie.set({ strain: 876, travel: 1.2, tempo: 0.24 })
Reverie.nearby.map(g => [g.key, g.visits, g.members.map(m => m.activity)])
Reverie.studies
Reverie.study(1, 6)
Reverie.specimen
Reverie.walkHere()
Reverie.toCode()
```

Use `Reverie.invent(seed, worldName)` for settings without travelling. `Reverie.lifeAt(x,z)` returns a colony plan for the corresponding tile, which may be empty. `Reverie.study(id, value, { x, z, member })` targets a resident by home tile. Members are zero based. `Reverie.scene` and `Reverie.camera` expose the Three.js objects. The drawings under Grammar are standalone examples. The Walk scene uses actual 3D meshes and a perspective camera.

### How life works

A seed generates a bounded set of recursive bud productions with repeat counts, child types, angles and tissue properties. The runtime develops the graph, generates a recurrent sensor-to-motor circuit and tests candidates against contact and drag. It also builds per-species resource programs and directed exchange links. Finite growth and simulation budgets keep the world streamable. These are generated combinations of designed operations. Animals do not evolve between sessions.

The skin joins a central mantle and nearby limbs with an implicit field, a surface net and weighted deformation. Ground species receive mirrored supports with a generated stride, duty cycle and phase offsets. A stance foot holds a world-space point. The swing aims ahead and a two-link solver bends the limb. A continuous action weight blends travel, grazing and rest before solving contact. The phase is retained on a change of action. The renderer refreshes the water view less often when the camera barely moves, while continuing to animate the ripples.

Each group samples local habitat, obstacles and demand, then steers toward a reachable patch. Rosettes, fungi and water flowers offer food. Low shelves let animals settle. Contact gates gifts between partners. The map is regenerated from coordinates in 16-metre tiles. Memory is bounded by releasing distant tiles, so revisiting a site restarts the resident simulation. The journal uses local browser storage when available.

## Optional rendering and tests

The **capture** directory contains the offline rendering and test harness. These extra tools were exercised on Linux x86-64 with Node 24, Mesa EGL and GLES 3, FFmpeg including libx264 and ffprobe, and ImageMagick with `convert` and `identify`. They are independent of the viewer build. Run them from the capture directory.

```sh
cd capture
npm install
npm run setup
npm test
node travel.cjs metrics
node view.cjs '{"realm":0,"w":1280,"h":720,"poses":[{"yaw":0.12,"tilt":0.04}]}' renders/glade
```

The tests exercise the compiled pages with a simulated DOM and a real GLES renderer. They cover streaming, navigation, journal actions, study endpoints, link routing, simulated multi-touch and both screen orientations. Device-specific touch feel and frame rates still depend on the phone. The motion survey runs 30 simulated seconds per colony, measuring lead-animal movement and observing resource transfers, grazing and resting.

To regenerate the media locally, run the following from **capture**. The last step replaces the local gallery media, previews and metadata. The build uses the existing study artwork and cover until you replace the corresponding files in `art`.

```sh
node getShots.cjs
node best.cjs
node take2.cjs still
node take2.cjs film
node extra2.cjs
node refresh-media.cjs
cd ..
node build.mjs
```

`routes.json` holds six camera paths. `extra2.cjs` follows a colony and frames four isolated specimens. `best.cjs` captures alternate views of the dune group, with view 2 selected in `refresh-media.cjs`. The eight MP4 files are silent 1280 × 720 H.264 at 24 fps. The 24 stills are 1920 × 1080 JPEGs.

## Credits

Built on the supplied Reverie prototype. Three.js r160 and the embedded fonts retain their license notices in the viewer. `skin.js` adapts the surface-net and skin-weight routines from the supplied Alien Creature Lab. The support rig and transitions draw on that lab's two-link solver and Kine's ideas about world-space contacts, synchronized phase and composition of action weights. Kine is a design reference. There is no separate motion runtime or imported character clip library.

