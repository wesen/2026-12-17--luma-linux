// 2. The Black Fields: terraces of rice, flooded, with walls of earth between them. What grows there in rows is hair. The largest of them is a face, and one sees it only from the wall above.
import * as kit from '../kit.js'
import { biotope } from '../biotope.js'
import { stateOf } from '../core.js'
import { arms } from '../arms.js'
import { lotus } from '../oddlife.js'
import { called } from '../register.js'
import { SAYS } from '../landmarks.js'
import { ground, living } from './built.js'
import { wavy } from '../earth.js'
import { ARMS, FACE, STEP, WALL, fieldLand, sheets } from '../paddies.js'
import { villageIn } from '../villagers.js'

// Where its walls and basins lie is in paddies.js. On night 1 u is east and v is south, both from [50, 104]. Seven flat fields lie between u = -96 and 47, at the height of the water, and hardly anything stands in them. East of them stands a wall of stones, and behind it the terraces go up to the wood.
// Whoever gets off the train sees black water, one wall that goes straight through it, somebody with an umbrella, and the Heap. So nothing here stands in that picture: it lies more than 42 degrees to the side of it, or it is only there for whoever is near.
// #region rows
// In the field beside the way there are three rows, and then black water. Along the edge of the first terrace, on top of the wall, there is one more, sixty meters long, and it leans towards whoever walks past. Every line: [from, to, which way it nods, how large it is].
const DEG = 180 / Math.PI, FIELD = [0, 1, 2].map(i => [[13 + 2 * i, 36 + 1.5 * i], [39 - 3 * i, 36 + 1.5 * i], [0, 1], .95]), PIECE = 2.4
const rowsIn = (place, world) => {
  const { water, seed } = world.options, H = world.tables.height, out = [], face = Math.atan2(...place.out), put = (u, v, du, dv, scale, y) => { const [x, z] = place.place(u, v), g = H.at(x, z); if (y ? Math.abs(g - y) < .4 : g < -.1 && g > -1) out.push([x, y + water, z, face + Math.atan2(du, dv), scale]) }          // it grows in shallow water and nowhere else, on every night
  for (const [[a, b], [c, d], [du, dv], scale] of FIELD) { const l = Math.hypot(c - a, d - b), n = Math.round(l / (PIECE * scale)); for (let i = 0; i < n; i++) { const t = (i + .5) / n; put(a + (c - a) * t + .05 * Math.sin(3 * i), b + (d - b) * t, du + .06 * Math.sin(i), dv, scale, 0) } }
  { const { y, rows } = sheets(seed)[0]; for (const [from, , v] of rows) if (v > -30 && v < 16) put(from + 2.2, v, -1, 0, .9, y) } return out
}
// #endregion

// #region single things
const variant = (thing, k) => { const V = stateOf(thing).set.shape?.variants; return V ? thing.shape(V[k % V.length]) : thing }
// The tree that bears faces stands in the water, eight meters from the top of the wall, so high that one looks right into it from there (tresses.js gives its wreaths to whoever makes the heads).
const TALL = { height: 12.5, girth: .58 }, PLUM = kit.facetree(TALL)
export const FACES = { k: 0, how: { ...kit.facetree.options, ...TALL }, spot: [42.4, -30.5, 80, 1] }
// The persimmon stands on the bank between two terraces, above the ramp. Its one fruit is the only red here, and whoever goes up to it has come to the place from which one sees the face.
const SHARON = kit.persimmon({ fruit: .095 }), bankAt = (v, seed) => WALL.u + WALL.path + STEP.deep + .38 - 2.4 * wavy(v, 0, 29, seed + 7)
const persimmonIn = (place, world) => { const [x, z] = place.place(bankAt(21, world.options.seed), 21); return [[x, world.tables.height.at(x, z) + world.options.water, z, Math.atan2(...place.out) + 250 / DEG, 1]] }
// Lotus: one group, where the river begins, beside the northern end of the trail.
const POND = [10, -46], lotusIn = (place, world) => { const { water } = world.options, out = []; for (let i = 0; i < 17; i++) { const a = i * 2.39996, r = 1.02 * Math.sqrt(i + .3), [x, z] = place.place(POND[0] + r * Math.sin(a), POND[1] + r * Math.cos(a)); if (world.tables.height.at(x, z) < -.25) out.push([x, water, z, 2.1 * i, .8 + .5 * ((i * .618) % 1), i % 4 === 1 ? .55 + .12 * (i % 3) : 0]) } return out }
// Whoever lives in the deep field has six arms that one can see. They stay under the water until somebody is near (comes), and then they rise slowly: five of them stand there like reeds, all bent the same way. One lies over the wall of earth, across the trail.
const REEDS = [[-15, 2, 6.6, .17, 1.2, 1.6], [-17.2, 5.4, 5.2, .13, .8, 1.7], [-22, 13, 10.5, .27, 2.4, 1.9], [-20, -3, 8, .20, 1.6, 2.1], [-13, 16, 6, .15, 1, 1.7]]
export const armsIn = (place, world) => { const face = Math.atan2(...place.out), { water } = world.options, H = world.tables.height, one = (u, v, turn, long, thick, far, high, more = {}) => { const [x, z] = place.place(u, v); return { at: [x, water - .02, z], turn: face + turn / DEG, long, thick, far, high, comes: 25, ...more } }; return [...REEDS.map(([u, v, long, thick, far, high], i) => one(u, v, 214 + 5 * Math.sin(2.4 * i), long, thick, far, high, { curl: 1.05 + .3 * Math.sin(3 * i) })), one(-5.2, 11.5, 84, 9.5, .22, 4.6, .62, { curl: .85, sway: .22, comes: 19 })].filter(a => H.at(a.at[0], a.at[2]) < -.9) }
// #endregion

export const fen = {
  key: 'fen', title: called('fen', 'districts').name, radius: 70, slot: 'southeast',
  says: called('fen', 'districts').told,
  shape: 'black mirrors with walls of earth between them', palette: living(), night: 'Ninety-Nine', paint: ['#4f4f4f', '#c8c8c8'],
  ground: ground('mire', 'mat', { share: .3, size: 5 }), rock: 0, shore: 10, wild: .3,
  grows: [], lives: [],
  wonders: [
    { key: 'fieldhand', ...SAYS.fieldhand, at: [-96, 20], turn: 110, high: 17, near: 30, room: 0, keep: 2.5, chapter: 8 },
    { key: 'bigfield', ...SAYS.bigfield, at: FACE.at, turn: 90, high: 3, near: 34, room: 0, keep: 0, chapter: 12 },
  ],
  views: [{ key: 'face', title: 'From the wall above', from: [WALL.u + 1.6, 9], look: { world: [73.5, -.2, 110.5] }, of: 'bigfield', lens: 66, one: { wonder: 'bigfield', up: 0, r: 20, says: 'a pale face just below the water, as wide as the field' }, shape: 'the slope of the Heap at the edge of the picture', frame: 'the edge of the wall', calm: [40, 7] }],
  glades: [[WALL.u + 1.6, 9, 5]],
  // Along the southern wall of the fields, up the ramp, and on the top of the wall to the wood.
  route: [[8, 44], [30, 44], [42, 43], [WALL.u - 2, 42], [WALL.u + 1.8, 20], [WALL.u + 1.8, 9], [WALL.u + 1.8, -14], [WALL.u + 3, -32]],
  rhythm: [.8],
  // Hardly anything grows here: the ground is bare, and what stands on it stands alone.
  grow: () => biotope('Black Fields'),
  // wet: it may stand in shallow water. reach: from farther away it is not there, so that the first picture stays empty.
  stands: [
    ['fieldhair rows', [0, 1, 2, 3].map(k => variant(kit.hairrow({ way: 90 }), k)), .9, 0, rowsIn, { triangles: 2600, reach: 105, why: 'It is planted in rows, a hand apart, and grows a finger\'s breadth in a night.' }],
    ['fieldhair sheaves', variant(kit.hairrack({}), 0), 2.9, .5, [[6, 37.6, 3, 1]], { triangles: 6000, room: 2, reach: 105, wet: true, why: 'It hangs here until it is dry. Nobody has seen who fetches it.' }],
    ['laughtree', PLUM, 12.5, .6, [FACES.spot], { triangles: 14000, room: 3, reach: 112, wet: true, why: 'It has been here longer than the fields. When somebody laughs, they laugh as well.' }],
    ['persimmon', variant(SHARON, 1), 7, .3, persimmonIn, { triangles: 6000, room: 3, reach: 105, first: true, why: 'One fruit is left on it. It is always one.' }],
    ['pine', kit.proppedpine({}), 5, .4, [[-6.5, -41.2, 180, 1]], { triangles: 9000, room: 3, reach: 66, wet: true, why: 'Its longest branch is held up from below. Every winter there is one prop more.' }],
  ],
  moves: (place, world) => { const y = world.options.water, put = (key, list, at, make) => list.length ? [{ key, at, y, turn: 0, part: make(list, { world }), still: false }] : [], a = armsIn(place, world), l = lotusIn(place, world); return [...villageIn(place, world), ...put('arms', a, place.place(...ARMS.at), arms), ...put('lotus', l, [l[0]?.[0], l[0]?.[2]], lotus)] },
  land({ seed }) { return (u, v) => fieldLand(u, v, seed) },
}
