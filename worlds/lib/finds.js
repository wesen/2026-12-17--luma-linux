// Finds: small places that no way leads to. Somebody has been there, and something has gone on since. This file says what they are, where in a wild land each of them belongs,
// and which of them one notices from a point (rule 6 of the wilderness: something always calls). What they look like stands in found.js. Nothing in here draws.
import { asks, fail, reader, kindOf, hash, nearest as nearestName, clamp } from './core.js'
import { still, floorOf, moving, lively, SCENES } from './found.js'
export { foundIn, grownAround, aroundSlowly, findScene, groundAt, groundsOf, viewsOf, decksOf, wispsOf } from './found.js'

const FAR = 99, TURN = 180 / Math.PI
// A land may be a function of (x, z), such as a table answers, a field, a lambda that gets { at }, or a number.
const asked = v => typeof v === 'function' && kindOf(v) === 'function' && v.length > 1 ? v : reader(v)
// 0 up to a, 1 from b on, and soft in between. With a larger than b it goes the other way.
const soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }

// ---------------------------------------------------------------- clues

// #region clues
// What one notices first. reach: from so many meters away. high: so high above the ground it can still be seen. ear: one hears it, so no hill is in the way.
export const CLUES = {
  smoke: { reach: 70, high: 9 }, specks: { reach: 42, high: 5 }, midges: { reach: 30, high: 2.4 }, glint: { reach: 38, high: 1.2 }, sound: { reach: 30, high: 1, ear: true }, shape: { reach: 45, high: 0 },
}
// #endregion

// ---------------------------------------------------------------- the table

// Where is it level? Where is it open? Three rules that many finds share.
const level = ({ slope }, most = .16) => soft(2 * most, .6 * most, slope), open = ({ wall, trunk }) => soft(3, 9, Math.min(wall, trunk + 3)), knoll = ({ hill }) => soft(-1.2, 1, hill)
// At the foot of a wall. A find that brings a rock of its own can also stand somewhere else.
const under = ({ foot }, own = .4) => own + (1 - own) * soft(9, 3.5, foot)

// #region finds
// title, says: a name, and one sentence for the journal: what one sees, not what it means. clue: what one notices from afar. regions: where it belongs. room: its radius in meters. high: how high it stands up.
// level: so many meters around its middle should be level ground (0: it takes the land as it is). faces: where its front looks: 'way' to where one probably comes from, 'middle' to the shell, 'along' to where one comes from, with the shell at its left or right side, 'sea' out to the sea, 'rim' over an edge, 'open' away from the wall.
// needs: how well a spot suits it, from 0 to 1. The facts of a spot are those of a biotope: slope, wall, foot, rim, water, trunk, way (meters, 99 for none), height above the sea, and hill: how much higher it lies than the land around.
// chapter: the one that explains its mechanism. tells: it belongs to the story that nobody tells. looks: from there one has to see the shell.
// why: the reason that it is here, in one or two sentences, from the facts of the spot (reasons.js). A fact that nobody has worked out is missing, so each of them also has to make sense without any.
export const finds = {
  door: {
    title: 'A Lone Door', says: 'A door stands ajar in the high grass, and only behind it the ground is trodden.', chapter: 3, regions: ['moor', 'landing', 'sands', 'forest'], room: 4.5, high: 2.7, level: 2, faces: 'way',
    clue: { kind: 'shape', says: 'An upright frame in the grass, with nothing around it.' }, needs: s => level(s, .14) * open(s),
    why: ({ way }) => `${way ? `The next way is ${way} meters off` : 'No way comes by here'}, so nobody looks in. Whoever lives here needs no walls, only a door on which one can knock.`,
  },
  ring: {
    title: 'The Eighth Stone', says: 'Seven stones with scarves stand in a ring, the eighth lies beside it without one, and somebody small leans against it and pushes.', chapter: 15, regions: ['moor', 'forest', 'whorl', 'sands'], room: 6.5, high: 2.1, level: 6, faces: 'way',
    clue: { kind: 'sound', says: 'Something scrapes, rests, and scrapes again.' }, needs: s => level(s, .13) * open(s),
    why: () => 'On ground as level as this, even somebody small can push a stone, one step every day. Seven have got here.',
  },
  hand: {
    title: 'The Open Hand', says: 'An arm of iron comes out of the ground, a tree has grown around it, and in the open hand lies one fruit.', chapter: 11, regions: ['yard', 'sands', 'whorl'], room: 4.5, high: 7.4, level: 0, faces: 'way',
    clue: { kind: 'shape', says: 'Five fingers above the bushes.' }, needs: s => level(s, .3) * open(s),
    why: ({ drift = 1 }) => drift < .25 ? 'It was to catch what the wind carries, but the wind carries it to the other side. It has reached out until it stood still.' : 'It was to catch what the wind carries, and has reached out until it stood still. The tree has got farther.',
  },
  balance: {
    title: 'Stone and Nothing', says: 'On one side of the beam lies a stone, on the other side nothing, and both hang at the same height.', chapter: 15, regions: ['moor', 'sands', 'landing', 'yard'], room: 4.5, high: 4.2, level: 1.5, faces: 'way',
    clue: { kind: 'shape', says: 'A post with a beam across it, and it does not move in the wind.' }, needs: s => level(s, .16) * open(s) * (.6 + .4 * knoll(s)),
    why: () => 'Nothing stands near enough to lean on the beam. Here one can weigh even somebody whom nobody sees.',
  },
  nest: {
    title: 'One Feather', says: 'A nest as wide as a house, woven from whole trees, and in it lies a single feather.', chapter: 7, regions: ['throat', 'terraces', 'whorl', 'moor'], room: 5, high: 3.4, level: 3.6, faces: 'way',
    clue: { kind: 'shape', says: 'Trunks that stick out to all sides, high up on the edge.' }, needs: s => level(s, .22) * (.35 + .65 * Math.max(soft(14, 7, s.rim), knoll(s))) * soft(2.5, 6, s.rim),
    why: ({ rim, hill = 0 }) => rim < 16 ? `The edge is ${rim} meters away. Whoever is as large as that can only begin to fly by letting itself fall.` : hill > .5 ? 'It lies higher than everything around it. Whoever is as large as that needs wind below the wings to begin at all.' : 'Whoever is as large as that has to run before it can fly, and here nothing is in its way.',
  },
  camp: {
    title: 'Two Cups', says: 'Under the overhang lies cold ash between two seats, and one of the two cups stands upside down.', chapter: 25, regions: ['forest', 'throat', 'moor', 'terraces'], room: 4, high: 4.3, level: 2, faces: 'open',
    clue: { kind: 'glint', says: 'Something mint-colored shines under a rock that hangs over.' }, needs: s => level(s, .25) * under(s) * soft(1, 4, s.water),
    why: ({ way }) => `Under the rock it stays dry${way ? `, and the next way is ${way} meters off` : ''}. Two could sit here whom nobody was to see together.`,
  },
  listeners: {
    title: 'Nine Who Listen', says: 'Nine small ones sit in rows in front of a horn that murmurs, and all of them turn their heads at the same moment.', chapter: 24, regions: ['yard', 'forest', 'moor'], room: 4.5, high: 3.2, level: 2.5, faces: 'way',
    clue: { kind: 'sound', says: 'A voice that tells something, and nobody can make out a word.' }, needs: s => level(s, .16) * (.5 + .5 * soft(.4, -.6, s.hill)),
    why: ({ hill = 0 }) => `The horn once called as far as the sea. Now one has to sit close to it, and ${hill < -.3 ? 'in this hollow no wind talks in between' : 'stones to sit on lay all around'}.`,
  },
  swing: {
    title: 'Still Swinging', says: 'A swing hangs from a bent tree over the edge. Nobody sits on it, and it has not come to rest.', chapter: 11, regions: ['throat', 'whorl', 'terraces', 'moor', 'yard', 'forest'], room: 5, high: 6.6, level: 0, faces: 'rim',
    clue: { kind: 'sound', says: 'Wood that creaks, again and again, in the same beat.' }, needs: s => soft(9, 5, s.rim) * soft(1, 3, s.rim) * level(s, .4),
    why: () => 'The wind climbs up the edge here all day long. It has bent the tree, and it does not let the swing come to rest.',
  },
  prints: {
    title: 'Prints in Pairs', says: 'Two rows of prints as large as rooms, full of water, and between them, where something was dragged along, a row of very small prints.', chapter: 14, regions: ['sands', 'moor', 'landing', 'whorl', 'fen'], room: 7.4, high: 3.4, level: 6, faces: 'middle', tells: true,
    clue: { kind: 'midges', says: 'Midges dance over one point after the other, all on one line.' }, needs: s => level(s, .11) * open(s),
    why: () => 'The ground was soft when somebody walked by on two hands. Then it dried as hard as a cup, so the rain has stayed in every print.',
  },
  table: {
    title: 'Table for Two', says: 'At one end of a long stone stand a stool and a cup, and at the other end lies a bowl as large as a boat.', chapter: 25, regions: ['whorl', 'terraces', 'moor', 'landing'], room: 6, high: 2.2, level: 5, faces: 'way', tells: true,
    clue: { kind: 'shape', says: 'A slab too long for a bench and too low for a gate.' }, needs: s => level(s, .13) * open(s) * soft(130, 80, s.far),
    why: () => 'The stone lay here already, and one of the two did not fit under any roof.',
  },
  drawing: {
    title: 'Chalk on Rock', says: 'Somebody has drawn a shell with chalk, and somebody with horns in the shell, and somebody very small beside it.', chapter: 10, regions: ['sands', 'throat', 'forest', 'whorl'], room: 4, high: 4.2, level: 1.5, faces: 'open', tells: true,
    clue: { kind: 'shape', says: 'White lines on a dark rock.' }, needs: s => level(s, .25) * under(s),
    why: () => 'Somebody had something to tell and no words that the others would have understood. The rock was dark enough for chalk.',
  },
  shells: {
    title: 'Larger Houses', says: 'Six shells lie in a row, each twice as large as the one before it, and the row points at the mountain.', chapter: 10, regions: ['landing', 'whorl', 'sands', 'fen'], room: 6, high: 3, level: 4, faces: 'along', tells: true,
    clue: { kind: 'glint', says: 'Nacre that catches the light, near the ground.' }, needs: s => level(s, .14) * open(s) * (.6 + .4 * soft(30, 8, s.water)),
    why: () => 'All six have the same chip in the lip. It was always the same one who moved out, as soon as its house had become too small.',
  },
  notches: {
    title: 'Two Rows of Notches', says: 'On a pole are notches, one row up to the belt and one up to the top, where somebody has tied a second pole to the first.', chapter: 6, regions: ['whorl', 'landing', 'terraces', 'moor'], room: 4, high: 8, level: 2, faces: 'way', tells: true,
    clue: { kind: 'shape', says: 'A pole with red threads on it, much too high for a fence.' }, needs: s => level(s, .2) * open(s) * soft(150, 90, s.far),
    why: () => 'Two children have been measured here, year after year, and one of them did not stop growing.',
  },
  niches: {
    title: 'One Is Missing', says: 'In a wall below roots stand eight jars with a small light in each of them. The ninth lies open in the moss, and a flower grows out of it.', chapter: 14, regions: ['forest', 'throat', 'whorl'], room: 4.5, high: 3.2, level: 3, faces: 'open',
    clue: { kind: 'glint', says: 'Small lights behind roots, one beside the other.' }, needs: s => level(s, .25) * under(s),
    why: () => 'Behind roots it stays cool and damp. There a sprout can sleep until there is room for it outside.',
  },
  stars: {
    title: 'Stars by Day', says: 'A stump is full of black water, and in the water one sees stars, although it is day.', chapter: 16, regions: ['forest', 'fen', 'terraces'], room: 3.5, high: 3, level: 0, faces: 'way',
    clue: { kind: 'specks', says: 'Single sparks that rise out of a trunk and go out.' }, needs: s => level(s, .3) * (.6 + .4 * soft(20, 5, s.water)),
    why: () => 'The roots of this tree went down so far that it is night there while it is day up here. Then rain filled the stump.',
  },
  gaze: {
    title: 'The Buried Eye', says: 'A lid in the ground opens, and a lens as large as a table turns to whoever comes.', chapter: 11, regions: ['yard', 'moor', 'sands', 'landing'], room: 3.5, high: 1.3, level: 2, faces: 'way',
    clue: { kind: 'glint', says: 'Glass that flashes, always in one’s own direction.' }, needs: s => level(s, .18) * open(s),
    why: ({ shell }) => `It was to keep an eye on the shell${shell ? `, ${shell} meters from here` : ''}. It has done so for a very long time, and is glad of anybody else.`,
  },
  tower: {
    title: 'The Tall House', says: 'Nine jars stand one on the other, and out of each of them somebody looks, one after the other.', chapter: 15, regions: ['yard', 'fen', 'landing'], room: 3, high: 7.2, level: 1.5, faces: 'way',
    clue: { kind: 'sound', says: 'Lids that clap, from below to above.' }, needs: s => level(s, .16) * (.6 + .4 * soft(25, 6, s.water)),
    why: ({ water }) => water < 30 ? `The water is ${water} meters away and sometimes comes closer, so whoever came later has moved in on top.` : 'The ground bears one jar and no second one beside it, so whoever came later has moved in on top.',
  },
  wheels: {
    title: 'Five Wheels', says: 'Five wheels stand upright in five small mounds, with flowers in front of four of them, and an old cart goes from one to the next.', chapter: 15, regions: ['yard', 'sands', 'moor'], room: 5.5, high: 2.2, level: 4, faces: 'way',
    clue: { kind: 'sound', says: 'A motor that hums, stops for a while, and hums again.' }, needs: s => level(s, .13) * open(s),
    why: () => 'Here the carts turned around, and here five of them broke down, one after the other. The sixth looks after them.',
  },
  bath: {
    title: 'A Warm Bath', says: 'Steam rises from a broken cap, and in the warm water sits somebody with a leaf on the head.', chapter: 12, regions: ['terraces', 'throat', 'forest', 'whorl'], room: 4, high: 2.8, level: 2.5, faces: 'way',
    clue: { kind: 'smoke', says: 'Steam behind the bushes.' }, needs: s => level(s, .25) * (.6 + .4 * soft(20, 5, s.water)),
    why: () => 'Warm water comes out of the ground here, and one of the caps has fallen just where it runs.',
  },
  washing: {
    title: 'Washing Day', says: 'On a line hang trousers for six legs and a hat for four ears, and smoke comes out of the grass.', chapter: 10, regions: ['landing', 'fen', 'forest', 'terraces'], room: 4.5, high: 2.6, level: 0, faces: 'way',
    clue: { kind: 'smoke', says: 'Smoke that comes out of a meadow.' }, needs: s => level(s, .3) * open(s) * (.6 + .4 * knoll(s)),
    why: ({ hill = 0 }) => `Somebody lives below the meadow, where nothing ever gets dry. ${hill > .4 ? 'On this hill' : 'Up here'} the wind does it by noon.`,
  },
  jar: {
    title: 'The Same, Smaller', says: 'In a jar lies the whole island with its shell, and in the shell burns a light.', chapter: 2, regions: ['terraces', 'forest', 'yard', 'fen'], room: 3.5, high: 3.2, level: 2, faces: 'way',
    clue: { kind: 'glint', says: 'Glass between the leaves, as high as a door.' }, needs: s => level(s, .2),
    why: () => 'Somebody wants to know what will become of the island, and a small one is faster.',
  },
  boat: {
    title: 'A Boat with a Garden', says: 'High up in a tree lies a boat without oars, and in the boat grows a garden.', chapter: 9, regions: ['fen', 'forest', 'landing', 'terraces'], room: 5, high: 9, level: 0, faces: 'way',
    clue: { kind: 'shape', says: 'A keel among the branches.' }, needs: s => level(s, .4) * (.55 + .45 * soft(40, 8, s.water)),
    why: ({ water }) => `The water once stood as high as the pale line on the trunk. It has gone down${water < 60 ? `, and is ${water} meters away now` : ' and away'}. The boat has stayed in the fork.`,
  },
  chimes: {
    title: 'Forty Crooked Sticks', says: 'Red sticks hang on threads in a bent tree, and when the wind rests, they are a picture, but only from one stone in the grass.', chapter: 24, regions: ['landing', 'moor', 'yard', 'sands'], room: 4.5, high: 5.8, level: 0, faces: 'way',
    clue: { kind: 'sound', says: 'Wood that knocks on wood when the wind comes.' }, needs: s => level(s, .35) * open(s) * (.6 + .4 * knoll(s)),
    why: () => 'The picture shows only while the wind rests, and here that is seldom. Whoever has hung it up wanted somebody to wait.',
  },
  coat: {
    title: 'Somebody Waits', says: 'Somebody in a coat of straw sits on a log and looks out to the sea, and under the hat is nobody.', chapter: 25, regions: ['landing', 'sands', 'moor', 'fen'], room: 3, high: 2.6, level: 0, faces: 'sea',
    clue: { kind: 'shape', says: 'Somebody stands there and does not move.' }, needs: s => level(s, .4) * open(s) * soft(34, 14, s.water) * (.5 + .5 * soft(1.4, 3, s.height)),
    why: () => 'From here one sees everybody who comes over the water. But whoever waits has to go home now and then, and leaves the coat, so that somebody is there.',
  },
  fishing: {
    title: 'Fishing in Flowers', says: 'A pier leads out into blue flowers, a boat lies between them, and beside the bench at the end a line hangs down and twitches.', chapter: 2, regions: ['moor', 'terraces', 'landing', 'yard'], room: 6.8, high: 3, level: 6, faces: 'way',
    clue: { kind: 'shape', says: 'A pier on dry land, and something blue below it.' }, needs: s => level(s, .12) * open(s) * soft(4, 10, s.water),
    why: ({ water }) => `There was a lake here. The next water is ${water < 60 ? `${water} meters away` : 'far away'} now, flowers stand where it stood, and something in them still bites.`,
  },
  pane: {
    title: 'Drawn on Glass', says: 'On a pane of glass are a few red lines. Seen through the ring in front of it they lie on the mountain, and somebody looks out at its top.', chapter: 14, regions: ['moor', 'sands', 'landing', 'yard', 'fen'], room: 4, high: 3.1, level: 2.5, faces: 'middle', looks: true, tells: true,
    clue: { kind: 'glint', says: 'A pane that stands alone in the grass and flashes.' }, needs: s => level(s, .16) * open(s) * soft(88, 108, s.far) * soft(190, 165, s.far) * (.5 + .5 * knoll(s)),
    why: ({ shell }) => `${shell ? `From ${shell} meters away` : 'From here'} the mountain just fits on a pane of this size. Somebody has traced what was to be seen on that day.`,
  },
  breath: {
    title: 'The Small Breath', says: 'Out of a hole in the moss rise warm specks, and small ones sit around it as around a fire.', chapter: 14, regions: ['whorl', 'forest', 'terraces'], room: 3.5, high: 2.2, level: 1.5, faces: 'way',
    clue: { kind: 'specks', says: 'Specks that rise straight up, out of nothing.' }, needs: s => level(s, .3) * soft(170, 110, s.far),
    why: ({ shell }) => `A small shell lies below the moss. It feels the large one breathe${shell ? `, ${shell} meters away` : ''}, and does the same.`,
  },
  sleeper: {
    title: 'The Breathing Hill', says: 'A hill with flowers goes up and down slowly, a nose lies in the grass at its foot, and somebody has made a bed on its top.', chapter: 12, regions: ['moor', 'terraces', 'forest', 'whorl'], room: 5.5, high: 2.6, level: 0, faces: 'way',
    clue: { kind: 'sound', says: 'Somebody breathes, very slowly.' }, needs: s => level(s, .14) * open(s),
    why: () => 'It lay down when this was bare ground, and has slept until a meadow had grown over it.',
  },
  kite: {
    title: 'Up on a String', says: 'A kite stands high in the wind, and in the basket below it sits somebody with a spyglass.', chapter: 11, regions: ['moor', 'landing', 'sands'], room: 3, high: 12.6, level: 0, faces: 'way',
    clue: { kind: 'shape', says: 'Something red stands still in the sky.' }, needs: s => level(s, .35) * open(s) * (.4 + .6 * knoll(s)),
    why: ({ delay }) => `From up there one sees at once that the shell breathes. Down here one knows it only ${delay ? `${delay} seconds` : 'much'} later.`,
  },
  hat: {
    title: 'Two Holes in a Hat', says: 'A straw hat as large as a hut leans on two poles. In its crown are two round holes, and under it somebody has set the table.', chapter: 10, regions: ['moor', 'landing', 'forest', 'terraces', 'yard'], room: 5, high: 4, level: 3.4, faces: 'way', tells: true,
    clue: { kind: 'smoke', says: 'Smoke over something round and yellow.' }, needs: s => level(s, .14) * open(s),
    why: () => 'The wind has taken it from somebody much larger. Whoever found it was looking for a roof.',
  },
}
// #endregion
const KEYS = Object.keys(finds)
for (const key of KEYS) { const f = finds[key]; f.key = key; f.clue = { ...CLUES[f.clue.kind], ...f.clue }; f.part = how => still(key, how); f.floor = how => floorOf(key, how); f.moves = how => moving(key, how); f.lives = how => lively(key, how); f.around = SCENES[key]?.around ?? []; f.done = !!SCENES[key] }

// ---------------------------------------------------------------- where they stand

// #region near
// Points in square cells, so that the question "how far is the nearest one?" only has to look at a few. side: farther than this, nobody wants to know exactly.
const scattered = side => {
  const cells = new Map(), key = (i, j) => i * 4096 + j
  return {
    add(x, z, r = 0) { const k = key(Math.floor(x / side), Math.floor(z / side)), list = cells.get(k); if (list) list.push(x, z, r); else cells.set(k, [x, z, r]) },
    // The distance to the nearest point, less its own radius, or side if all of them are farther away.
    far(x, z) { const i = Math.floor(x / side), j = Math.floor(z / side); let best = side; for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { const list = cells.get(key(a, b)); if (list) for (let k = 0; k < list.length; k += 3) { const dx = list[k] - x, dz = list[k + 1] - z, d = Math.sqrt(dx * dx + dz * dz) - list[k + 2]; if (d < best) best = d } } return best },
  }
}
// For every cell of a grid, the nearest cell that is marked (chapter 25): two sweeps, in which each cell asks its neighbors.
function closest(n, marked) {
  const N = n * n, at = new Int32Array(N).fill(-1), far = new Float32Array(N).fill(1e9); for (let q = 0; q < N; q++) if (marked[q]) { at[q] = q; far[q] = 0 }
  const ask = (q, i, j, r) => { const s = at[r]; if (s < 0) return; const dx = s % n - i, dz = (s / n | 0) - j, d = dx * dx + dz * dz; if (d < far[q]) { far[q] = d; at[q] = s } }
  for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) { const q = j * n + i; if (i) ask(q, i, j, q - 1); if (j) { ask(q, i, j, q - n); if (i) ask(q, i, j, q - n - 1); if (i < n - 1) ask(q, i, j, q - n + 1) } } for (let i = n - 2; i >= 0; i--) ask(j * n + i, i, j, j * n + i + 1) }
  for (let j = n - 1; j >= 0; j--) { for (let i = n - 1; i >= 0; i--) { const q = j * n + i; if (i < n - 1) ask(q, i, j, q + 1); if (j < n - 1) { ask(q, i, j, q + n); if (i) ask(q, i, j, q + n - 1); if (i < n - 1) ask(q, i, j, q + n + 1) } } for (let i = 1; i < n; i++) ask(j * n + i, i, j, j * n + i - 1) }
  return at
}
// #endregion

// The points [x, z] of a way, however it is written down: a list of [x, z], [x, y, z] or { x, z }, or an object with such a list and a kind.
const pointsOf = way => (Array.isArray(way) ? way : way.points ?? []).map(p => Array.isArray(p) ? p.length > 2 ? [p[0], p[2]] : p : [p.x, p.z])
// Only a trodden way keeps finds away. Trails and hidden ways may lead to them.
const isTrodden = way => Array.isArray(way) || !['trail', 'hidden', 'ride'].includes(way.kind)
const isAt = w => Array.isArray(w) ? w.length > 2 ? [w[0], w[2]] : w : w.at ?? [w.x, w.z]

const CELL = 4          // the land is asked every four meters

// #region facts
// A number from 0 to 1 that belongs to a cell of the grid, a seed and a question, and to nothing else.
const lot = (seed, i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k + 16 * seed, 1440662683); h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 15, 1911520717); return ((h ^ h >>> 16) >>> 0) / 4294967296 }
// What is known about the land, on a grid. The candidates are the points of this grid, each moved a little by chance.
function survey({ height, region, wet, ways, wonders, trunk, reach, middle, sea, seed, off, clear }) {
  const f = asked(height), damp = asked(wet), wood = trunk === null ? null : asked(trunk), n = Math.round(2 * reach / CELL) + 1, N = n * n, H = new Float64Array(N), water = new Uint8Array(N), steep = new Uint8Array(N), at = i => i * CELL - reach, own = hash(String(seed)) & 0xffffff
  for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) { const x = at(i), z = at(j); H[q] = f(x, z); if (H[q] < sea + .25 || damp(x, z) > .5) water[q] = 1 }
  let cliffs = false; const GX = new Float32Array(N), GZ = new Float32Array(N), most = .85 * CELL
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const q = j * n + i, h = H[q], r = H[q + 1] - h, l = h - H[q - 1], d = H[q + n] - h, u = h - H[q - n], gx = GX[q] = Math.abs(r) > Math.abs(l) ? r : l, gz = GZ[q] = Math.abs(d) > Math.abs(u) ? d : u; if (gx * gx + gz * gz > most * most && h > sea - 1) { steep[q] = 1; cliffs = true } }
  const shore = closest(n, water), wall = cliffs ? closest(n, steep) : null
  // The trodden ways and the wonders keep their distance. For every spot, the nearest point of a way is known as well: from there one probably comes.
  const near = scattered(Math.max(off, 20)), lines = [], paved = new Uint8Array(N), pointAt = new Int32Array(N); for (const way of ways) if (isTrodden(way)) for (const [x, z] of pointsOf(way)) { near.add(x, z); const i = Math.round((x + reach) / CELL), j = Math.round((z + reach) / CELL); if (i >= 0 && j >= 0 && i < n && j < n) { const q = j * n + i; if (!paved[q]) { paved[q] = 1; pointAt[q] = lines.push([x, z]) - 1 } } }
  const beside = lines.length ? closest(n, paved) : null, marks = wonders.map(w => [...isAt(w), Math.max(clear, (w.keep ?? 0) + 8) + .01]), spots = []
  for (let j = 2; j < n - 2; j++) for (let i = 2; i < n - 2; i++) {
    const q = j * n + i; if (water[q] || steep[q]) continue; const x = at(i) + 3 * (lot(own, i, j, 1) - .5), z = at(j) + 3 * (lot(own, i, j, 2) - .5)
    let free = true; for (const [a, b, r] of marks) if ((a - x) ** 2 + (b - z) ** 2 < r * r) { free = false; break } if (!free || near.far(x, z) < off + .01) continue; const where = region(x, z); if (!where) continue
    // How steep is it, and how uneven? A plane through the four neighbors, and how far they and the four others lie beside it.
    const h = H[q], e = H[q + 1], w = H[q - 1], s = H[q + n], o = H[q - n], gx = (e - w) / (2 * CELL), gz = (s - o) / (2 * CELL), bow = Math.max(Math.abs((e + w) / 2 - h), Math.abs((s + o) / 2 - h), Math.abs((H[q + n + 1] + H[q - n - 1]) / 2 - h), Math.abs((H[q + n - 1] + H[q - n + 1]) / 2 - h))
    const p = { x, z, at: { x, z }, region: where, height: h - sea, slope: Math.sqrt(gx * gx + gz * gz) + bow / CELL, gx, gz, wall: FAR, foot: FAR, rim: FAR, water: FAR, trunk: wood ? wood(x, z) : FAR, way: FAR, far: Math.sqrt((x - middle[0]) ** 2 + (z - middle[1]) ** 2), hill: 0, luck: lot(own, i, j, 3), gap: Infinity, from: null, seen: null, outX: 0, outZ: 0, seaX: 0, seaZ: 0 }          // out: away from the wall above, or over the edge. sea: to the next water
    if (wall && wall[q] >= 0) { const r = wall[q], dx = at(r % n) - x, dz = at(r / n | 0) - z, d = Math.sqrt(dx * dx + dz * dz), up = dx * GX[r] + dz * GZ[r] > 0; p.wall = d; if (up) p.foot = d; else p.rim = d; p.outX = (up ? -dx : dx) / d; p.outZ = (up ? -dz : dz) / d }
    if (shore[q] >= 0) { const r = shore[q], dx = at(r % n) - x, dz = at(r / n | 0) - z; p.water = Math.sqrt(dx * dx + dz * dz); p.seaX = dx / p.water; p.seaZ = dz / p.water }
    const up = j < 3 ? 0 : 3 * n, down = j > n - 4 ? 0 : 3 * n, left = i < 3 ? 0 : 3, right = i > n - 4 ? 0 : 3; p.hill = h - (H[q + right] + H[q - left] + H[q + down] + H[q - up] + H[q + 2 + 2 * n] + H[q - 2 + 2 * n] + H[q + 2 - 2 * n] + H[q - 2 - 2 * n]) / 8
    if (beside) { p.from = lines[pointAt[beside[q]]]; p.way = Math.sqrt((p.from[0] - x) ** 2 + (p.from[1] - z) ** 2) }
    spots.push(p)
  }
  // The same land, read from the grid. It is coarse, but nobody has to ask the land again.
  const rough = (x, z) => { let a = (x + reach) / CELL, b = (z + reach) / CELL; a = a < 0 ? 0 : a > n - 1.001 ? n - 1.001 : a; b = b < 0 ? 0 : b > n - 1.001 ? n - 1.001 : b; const i = a | 0, j = b | 0, p = a - i, r = b - j, k = j * n + i; return (H[k] * (1 - p) + H[k + 1] * p) * (1 - r) + (H[k + n] * (1 - p) + H[k + n + 1] * p) * r }
  return { spots, rough }
}
// Can one see from a (so high above the ground) to b? The land is asked every two meters.
export function sees(height, [ax, az], up, [bx, bz], high) {
  const f = asked(height), d = Math.hypot(bx - ax, bz - az), k = Math.ceil(d / 2), y0 = f(ax, az) + up, y1 = f(bx, bz) + high
  for (let i = 1; i < k; i++) { const t = i / k; if (f(ax + (bx - ax) * t, az + (bz - az) * t) > y0 + (y1 - y0) * t) return false } return true
}
// #endregion

// #region placeFinds
// Where the finds stand in a wild land: placeFinds({ seed, height, region, wet, ways, wonders }) gives a list of { key, at: [x, z], turn, room, front, seen, … }.
// height, region and wet are functions of (x, z): meters above the sea, the name of a region or null, and from 0 to 1 how wet it is. ways: lists of points. Those with the kind 'trail' or 'hidden' may pass near a find, all others count as trodden.
// wonders: points, or objects with at. The same seed gives the same places.
// The rule: a find stands at least off meters from every trodden way, apart from the next find, and clear from every wonder. The ones that hardly fit anywhere choose first. Everybody takes the spot that suits it best (needs),
// but where there is nothing yet for a long way around, a spot counts more. A few with a clear shape stand where one can see them from a way, and all others where one cannot.
export const placeFinds = asks('placeFinds', { seed: 1, count: 30, height: null, region: null, wet: 0, ways: [], wonders: [], trunk: null, reach: 204, middle: [0, 0], sea: 0, off: 18, apart: 32, clear: 30, only: null, without: [], seen: 8 }, how => {
  const { seed, count, apart, off, only, without } = how; if (how.height === null || typeof how.region !== 'function') fail('E620', 'placeFinds() needs a land: height and region', 'For example placeFinds({ seed: 7, height: (x, z) => 2, region: () => \'moor\' }).')
  for (const k of [only ?? [], without].flat()) if (!finds[k]) fail('E621', `there is no find called '${k}'`, nearestName(k, KEYS) ? `Did you mean '${nearestName(k, KEYS)}'?` : `There are ${KEYS.join(', ')}.`)
  const { spots, rough } = survey(how), wanted = KEYS.filter(k => (!only || only.includes(k)) && !without.includes(k))
  // Which spots come into question for whom, and how good is each? A spot that suits only by half is taken only if there is no better one.
  const parted = {}; spots.forEach((p, i) => (parted[p.region] ??= []).push(i))
  const offers = wanted.map(key => { const d = finds[key], fits = new Float32Array(spots.length); let some = false, good = 0; d.regions.forEach((r, k) => { for (const i of parted[r] ?? []) { const v = d.needs(spots[i]); if (v > .12) { fits[i] = v * (1 - .07 * k); some = true; if (v > .5) good++ } } }); return { key, d, fits, some, good, luck: hash(`${seed} ${key}`) / 4294967296 } })
  // Those that tell a part of the story come always. The others come by lot, if there are more than count.
  const come = offers.filter(o => o.some).sort((a, b) => !!b.d.tells - !!a.d.tells || a.luck - b.luck), left = offers.filter(o => !o.some).map(o => o.key), out = []
  const chosen = come.slice(0, count), rest = come.slice(count); chosen.sort((a, b) => !!b.d.tells - !!a.d.tells || a.good - b.good || a.luck - b.luck); let shown = 0
  const f = asked(how.height), damp = asked(how.wet), dry = ({ x, z }, r) => { for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, q = k % 2 ? r + .5 : r / 2, X = x + q * Math.sin(a), Z = z + q * Math.cos(a); if (f(X, Z) < how.sea + .2 || damp(X, Z) > .5) return false } return true }
  const settle = ({ key, d, fits }) => {
    let best = null, most = 0; const tall = d.clue.kind === 'shape' || d.high > 3.5
    for (let i = 0; i < fits.length; i++) {
      if (fits[i] <= most) continue; const p = spots[i]; if (p.gap < apart + .01 || p.water < d.room + 2) continue          // the whole room stands on dry land
      let score = fits[i] * (.72 + .28 * p.luck) * (.45 + .55 * soft(apart, 70, Math.min(p.gap, 70))); if (score <= most) continue
      if (d.looks && !(p.free ??= facing(rough, p, how))) continue
      if (p.from && p.seen === null) p.seen = p.way < 48 && sees(rough, p.from, 1.6, [p.x, p.z], 2.4)
      if (p.seen !== (tall && shown < how.seen)) score *= .62; if (score > most) { most = score; best = p }
    }
    if (!best) return false
    if (!dry(best, d.room)) { best.water = 0; return settle({ key, d, fits }) }          // a pool so small that the grid has not seen it
    for (const p of spots) { const dx = p.x - best.x, dz = p.z - best.z, g = Math.sqrt(dx * dx + dz * dz); if (g < p.gap) p.gap = g }
    if (best.seen) shown++; out.push(placed(key, d, best, how)); return true
  }
  for (const o of chosen) if (!settle(o)) left.push(o.key)
  for (const o of rest) if (out.length < count) { if (!settle(o)) left.push(o.key) } else left.push(o.key)
  return Object.assign(out, { left })          // left: those that have found no place
})
// Does one see the shell from p, from its foot upwards? No land may stand higher than the line from the eye to a point on its wall.
function facing(f, { x, z }, { middle: [mx, mz], sea }) { const far = Math.hypot(x - mx, z - mz), eye = f(x, z) + 1.6, goal = sea + 20, end = far - 52; for (let d = 6; d < end; d += 4) { const t = d / far; if (f(x + (mx - x) * t, z + (mz - z) * t) > eye + (goal - eye) * d / end - .5) return false } return end > 0 }
// The row for a find: where it looks, from where one comes, and the point from which it can be seen.
function placed(key, d, p, { middle, sea }) {
  const unit = ([x, z]) => { const l = Math.hypot(x, z); return l > 1e-6 ? [x / l, z / l] : [0, 0] }, add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k], down = unit([-p.gx, -p.gz]), to = p.from ? unit([p.from[0] - p.x, p.from[1] - p.z]) : unit([p.x - middle[0], p.z - middle[1]])
  // One probably comes from the next way, and uphill more seldom than from below.
  let come = add([0, 0], to, 1); come = add(come, down, clamp(p.slope / .2)); if (p.wall < 14) come = add(come, [p.outX, p.outZ], .9 * (p.foot < FAR ? 1 : -.6)); come = unit(come)
  const inner = unit([middle[0] - p.x, middle[1] - p.z]), side = inner[0] * come[1] - inner[1] * come[0] < 0 ? 1 : -1
  const look = { way: come, middle: inner, along: [inner[1] * side, -inner[0] * side], sea: p.water < 60 ? [p.seaX, p.seaZ] : unit([p.x - middle[0], p.z - middle[1]]), rim: p.rim < FAR ? [p.outX, p.outZ] : down, open: p.foot < 16 ? [p.outX, p.outZ] : come }[d.faces] ?? come
  const turn = Math.round(Math.atan2(...look) * TURN * 10) / 10, round = v => Math.round(v * 100) / 100
  return { key, at: [round(p.x), round(p.z)], turn, room: d.room, level: d.level, region: p.region, front: [round(p.x + come[0] * (d.room + 1.5)), round(p.z + come[1] * (d.room + 1.5))], seen: p.seen ? p.from.map(round) : null, seed: hash(`${key} ${round(p.x)} ${round(p.z)}`) % 1000 }
}
// #endregion

// ---------------------------------------------------------------- what calls from here

// #region rooms
// Where nothing else may grow: the room of every find, and the last meters in front of it, so that whoever comes along sees it at once. A list of [x, z, radius, trunks], as growing({ keep }) takes it. A crown hangs over by more, for trees ask for a few meters more.
// trunks: how near the largest trees may come where a wood has to stay dark. They stand right beside the room and beside the line on which one sees it, and their crowns close above it.
export const roomsOf = (list, more = 0) => list.flatMap(({ at: [x, z], front: [a, b], room }) => { const l = Math.hypot(a - x, b - z) || 1; return [[x, z, room + more, room - .5], ...[1.5, 4, 6.5].map(d => [x + (a - x) / l * (room + d), z + (b - z) / l * (room + d), 2 + more, .6])] })
// #endregion

// #region calls
// What does somebody notice who stands here, off all ways? calls({ at, finds, wonders, height }) gives a list of { key, what: 'find' | 'wonder', by, far, turn, strength }, the strongest first.
// finds: what placeFinds() has given. wonders: { key, at, high }. sight: how far one can see there, in meters, as a number or as a function of (x, z), such as 25 in a thick forest. within: nothing farther away counts.
// A thing calls if one sees its clue or its outline over the land, or if one hears it. strength goes from 0 to 1.
export const calls = asks('calls', { at: null, finds: [], wonders: [], height: 0, sight: 200, within: 40, eyes: 1.6 }, ({ at, finds: list, wonders, height, sight, within, eyes }) => {
  if (!Array.isArray(at)) fail('E622', 'calls() needs a point: at: [x, z]', 'For example calls({ at: [40, -20], finds, wonders, height }).')
  const [x, z] = at.length > 2 ? [at[0], at[2]] : at, clear = asked(sight), here = clear(x, z), out = []
  const row = (key, what, by, far, X, Z, strength) => out.push({ key, what, by, far: Math.round(far * 10) / 10, turn: Math.round(Math.atan2(X - x, Z - z) * TURN), strength: Math.round(100 * clamp(strength)) / 100 })
  for (const p of list) {
    const d = finds[p.key], [X, Z] = p.at, far = Math.hypot(X - x, Z - z), { clue } = d; if (far > within) continue
    const view = Math.min(here, clear(X, Z)), rise = clue.kind === 'shape' ? d.high * .8 : clue.high          // what rises is seen above bushes, but not through a forest
    if (clue.ear) { if (far < clue.reach) row(p.key, 'find', clue.kind, far, X, Z, 1 - far / clue.reach); else if (far < Math.min(view, 12 * d.high) && sees(height, [x, z], eyes, [X, Z], d.high * .8)) row(p.key, 'find', 'shape', far, X, Z, .6 * (1 - far / (12 * d.high))); continue }
    const high = Math.max(rise, d.high * .8), reach = Math.max(clue.reach, clue.kind === 'shape' ? Math.min(60, 11 * d.high) : 0); if (far < Math.min(reach, Math.max(view, clue.high > 3 ? .8 * reach : 0)) && sees(height, [x, z], eyes, [X, Z], high)) row(p.key, 'find', clue.kind, far, X, Z, 1.1 - far / reach)
  }
  for (const w of wonders) { const [X, Z] = isAt(w), far = Math.hypot(X - x, Z - z) - (w.near ?? 0) * .4, high = w.high ?? 10; if (far < within && far < Math.max(here, high * 1.5) && sees(height, [x, z], eyes, [X, Z], high * .7)) row(w.key ?? null, 'wonder', 'shape', Math.max(0, far), X, Z, clamp(high / Math.max(8, far)) * .9) }
  return out.sort((a, b) => b.strength - a.strength)
})
// The points of the wild land where nothing calls. step: how far apart the points are that are asked. The result: { asked, silent: [[x, z], …], share }, and share is the part of all points where at least one thing calls.
export const quiet = asks('quiet', { height: null, region: null, wet: 0, ways: [], finds: [], wonders: [], sight: 200, within: 40, step: 10, reach: 200, sea: 0, off: 10 }, how => {
  const { height, region, wet, ways, step, reach, sea, off } = how, f = asked(height), damp = asked(wet), near = scattered(Math.max(12, off)), silent = []; let many = 0; for (const w of ways) if (isTrodden(w)) for (const [x, z] of pointsOf(w)) near.add(x, z)
  for (let z = -reach; z <= reach; z += step) for (let x = -reach; x <= reach; x += step) { if (!region(x, z) || f(x, z) < sea + .1 || damp(x, z) > .5 || near.far(x, z) < off) continue; many++; if (!calls({ at: [x, z], finds: how.finds, wonders: how.wonders, height: f, sight: how.sight, within: how.within }).length) silent.push([x, z]) }
  return { asked: many, silent, share: many ? 1 - silent.length / many : 1 }
})
// #endregion
