# The log of Ninety-Nine

What seems to be expensive, one line each. Nothing here has been worked on yet: first the valley has to look as it should, then all of these lines are looked at together (see AGENTS.md).

- **Until a night stands:** about 21 seconds on the desktop computer, with three browsers at once. Nobody has looked yet where they go.
- **The people are made while the night is loading**, one film for each kind: 0.1 to 0.3 seconds each, about 35 of them. A third of it is spent on `bodyOf` (throng.js). They could be made once and kept in a file.
  - the two who fish: about 2 s in all
  - ten kinds of villagers: about 2 s
  - three people with long necks: 0.5 to 0.7 s
  - the people of the house at the end of the steps: 0.75 to 1.5 s
  - three folded people on the Heap: 0.45 s
  - eight kinds of people in the line under the gates, with real faces: 3 s
- **`heaped()` runs for every point of the picture**, wherever one stands, also where the Heap cannot be seen.
- **The line under the gates** draws 26 people with real faces in their finest form for whoever stands beside it.
- **Around somebody the print looks at up to 16 more points** for every point of his outline, to see whether it is dark behind him (`behind_` in ninetynine.js).
- **In the last train sit thirteen people with real faces**, all of them within five metres, in their finest form. And everybody who has stayed is made while one rides through the tunnel, one in every third picture: about 0.2 seconds each. Nobody has looked yet whether one notices that in the glasses.
- **In the tunnel twelve more of them are drawn in the pane** (pane.js), also with real faces, about a metre in front of one. They are the same people once more, so nothing new has to be made for them. At the same time those for the white plain are made.
- **The hair in the corridor of the School** grows with every round, up to the floor, and all of it is drawn anew when it has grown.
- **The land has holes** in two places: on the slope behind the School, on every fourth night (`holes.js`), and where the last train goes into the mountain (`openedFor` in `farewell.js`). For the second one the picture of the land is asked anew while one rides.
- **Two hundred hairs in the Combed Wood** are bent by the program in ten steps each, for every one of their points: those on the slope, and those that close over the trail above it (`RISES` in hairs.js).
- `checks/atlas.mjs` belongs to an earlier valley (a spiral of three and a half turns, other places for the districts), and it has failed since the handoff. On 29 December every one of its expectations up to line 77 was run on the handoff version and on the present one: the same ones fail, except that 23 of the 35 straight stretches of way are gone. This valley needs a map check of its own before the game is published.
- **Every browser sees the same 99 valleys.** The last digits of `Math.sin`, `Math.hypot`, `a ** b` and their like are different in every browser, and over flat ground such a digit decides which of two equal ways it is. In Firefox 20 of the nights were other valleys than in Chrome, and nobody had ever judged them. So the game brings its own functions (`samemath.js`). It costs about 0.6 seconds for every valley, nearly all of them for `pow` in the spiral of the Heap. `studio/alike.mjs` measures it, also with last digits that are wrong by chance: none of the 99 changes any more.
- **The valley of every night is judged by a program** (`checks/valleys.mjs`): is the ground under the last train level, is the platform as high as it should be, is there a mountain for the rails, do enough red gates stand, does nobody walk through anything (`checks/inside.mjs`), and does somebody who follows the ways, there and back, get on everywhere (`checks/walker.mjs`)? A night that fails gets another shape of valley from the table in `valleys.js`. Whoever changes the layout, the station, the gates or anything solid has to run it again for all 99 nights, on uu: `studio/far.sh studio/judge.mjs ../tmp/<folder> 1 99 16`, some minutes. With `census` at the end it only walks, and writes down every place at which one gets stuck.
- **Every one of the Thousand is asked in every picture whether somebody sees it** (`seenAt`, about 400 of them). It has never been measured in the glasses.
- **A stair is no bush.** When things that stand still are poured together, a thick crowd of leaves gets a body in its middle (`heartOf` in pieces.js), and stairs got one, too: up to twelve metres long, white on white, for the whole time that this valley exists. Whatever is built is excepted now. The same rule is in `worlds/lib/pieces.js` for the other worlds: there it has not been changed.
