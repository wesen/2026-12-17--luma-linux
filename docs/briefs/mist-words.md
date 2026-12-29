<!-- frame: programmer -->
<!-- who: a programmer who has written the water and the fog of a sailing game -->
<!-- chapter: gorge -->
<!-- why: It is twelve minutes past six at the pond of First Light, and thin mist should lie over the water. This one has got a brief in words only. -->
# Low mist over still water

**Who you are.** You have written the water and the fog of a sailing game. You know JavaScript, WebGL and shaders well. When you were a child you went fishing before sunrise, so you know exactly what this looks like.

**What is there.** The pond of First Light, between 165 and 215 metres. It lies still, and mirrors the old tree, the rock, and a house on stilts. This mirror is the best thing about the place.

**What I want.** It is twelve minutes past six. Thin mist lies over the water, and the first sun shines into it. Artists ask for it with a word of their own in `compose.js`, as a list along the way such as `[[165, 0], [171, .6], [209, .6], [215, 0]]`. Choose the word. `mist`, `veil` and `breath` are taken.

**What two others have made before you.** The mist of the first one was correct, and nobody could see it. The mist of the second one was like spilled milk: a white sheet with an edge, as large as the pond, and the mirror was gone. Look at `tmp/brief/milk.jpg`. This is what I do *not* want.

**What it should look like:**
1. **It has a height,** from the water up to the hip, and it is thickest at the ankle. One sees through it and over it. Reeds and roots stand in it, and come out of it.
2. **It lies in long, thin bands with gaps.** In the gaps, the mirror is as clear as it is today.
3. **Even at its thickest place,** one still sees half of what is behind it.
4. **It has no edge.** It reaches three to four metres over the shore, and ends between the plants.
5. **It has two colours.** Where the low sun shines through it, it is warm and bright. Everywhere else it has the blue of the shade.
6. **It drifts,** so slowly that one is not sure.

**What the others have learned:**
- What `skyAt()` gives is asked for the place where the *visitor* stands, so it is the same for the whole picture. A mist that stays over a pond has to know where the pond is. `SHAPED` in `valley.js` turns the pools of an artist into lines on the map, and up to eight of them fit into a small uniform array.
- The pen draws its lines after the air. The program `INK` in `stage.js` asks `airAmount()` with a distance and not with a real point, so black lines stay sharp inside of the mist. That gives it away at once.
- The numbers of `look.mjs` cannot see mist. Trust the pictures.

**How I will judge it.** By pictures at `172:20:2`, `186:24:-2` and `195:50:-1`, one of them with `--glasses`, next to the pictures of today, and by a strip with `around.mjs` at 186 metres.
