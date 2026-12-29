// 3. The Combed Wood: trees as thick as houses, whose bark is hair, combed, parted and braided up into the dark. A stair of stone steps goes up between them, and becomes a white line on the ground, with hair combed away from it to both sides. It is a parting. Somebody is buried here up to the ears, and one walks over the top of her head.
import * as kit from '../kit.js'
import { biotope } from '../biotope.js'
import { stateOf } from '../core.js'
import { BROW, HEAD, planOf, skull } from '../combedwood.js'
import { called } from '../register.js'
import { SAYS } from '../landmarks.js'
import { ear } from '../visage.js'
import { lids, shoots } from '../oddgreen.js'
import { crossed, lidded } from '../oddlife.js'
import { ground, living, furnish } from './built.js'
import { waiter } from '../thousand.js'
import { hold, lerp, soft, wavy } from '../earth.js'

// #region places
// On night 1 u is north and v is east, both from [150, 5]. The slope goes up to the east. Everything lies on one line: the stair from the fields, the front of the head, its middle (GLADE), its back, and the knoll from which one looks back.
// WOOD.y: how high the ground is around the head. Nobody understands on the way up where he is. The two ears are pale rocks on the left and on the right, twenty meters away.
// East of v = 32 the mountains begin.
export const GLADE = { at: [2.2, .1], r: HEAD.r + 2, y: 17.6 }, STAIR = [[-49, -34], [-19, -14]]
const DEG = 180 / Math.PI, E = (([a, b]) => { const l = Math.hypot(a, b); return [a / l, b / l] })([GLADE.at[0] - STAIR[0][0], GLADE.at[1] - STAIR[0][1]]), R = [-E[1], E[0]], on = (s, r = 0) => [GLADE.at[0] + E[0] * s + R[0] * r, GLADE.at[1] + E[1] * s + R[1] * r]          // so many meters along the line, seen from the middle of the head, and so many to its right
export const facing = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * DEG                     // the turn with which a thing at from looks at to
const straight = (a, b, n = Math.round(Math.abs(b - a) / 4)) => Array.from({ length: n + 1 }, (_, i) => on(a + (b - a) * i / n))
export const WOOD = { y: GLADE.y, turn: facing(GLADE.at, STAIR[0]), knoll: { at: on(52), y: 30 } }
// #endregion

// #region trees
// Few of them, and far apart. One stands beside the stair, turned so that its braids hang over the steps, and it has no hair that goes on up, because from the knoll one would see that behind Grandmother, like a horn. Then comes nothing. Three stand north of the head, one behind the other, in the fog, where one comes down again. One stands alone below, towards the river: its parting is what one sees of this wood from the Heap.
const wood = kit.combtree({}), FORMS = stateOf(wood).set.shape.variants, tree = k => wood.shape(FORMS[k])
const over = (how, k, at, line) => { const { ends } = planOf(how, k).anchors; let best = 0, least = 1e9; for (let t = 0; t < 360; t += 6) { const c = Math.cos(t / DEG), s = Math.sin(t / DEG), near = ends.map(({ at: [x, , z] }) => { const [u, v] = [at[0] + x * c + z * s, at[1] - x * s + z * c]; return Math.abs((u - line[0][0]) * R[0] + (v - line[0][1]) * R[1]) }).sort((a, b) => a - b), sum = near[0] + near[1] + near[2]; if (sum < least) { least = sum; best = t } } return best }
const wooden = { ...kit.combtree.options }, STILL = { ...kit.combtree.options, wisps: 0 }, still = kit.combtree({ wisps: 0 }), STILLS = stateOf(still).set.shape.variants
// kind: the name of its layer. at: where, look: what its front is turned to, a number of degrees, or 'over'.
const spot = (kind, how, k, at, look, scale = 1) => ({ kind, how, k, spot: [...at, typeof look === 'number' ? look : look === 'over' ? over(how, k, at, STAIR) : facing(at, look), scale] })
export const TREES = [
  spot('beside', STILL, 2, on(-37, -9.5), 'over', .94),
  spot('parted', wooden, 0, [49, -8], [64, 2], 1.05), spot('braided', wooden, 1, [37, -31], 200, 1.1), spot('tied', wooden, 2, [21, -47], 80),
  spot('parted', wooden, 0, [-14, -50], [-10, -90], 1.1),
]
// Where they stand tonight. On another night the whole district can be smaller, and the ways come from somewhere else. A tree stays as large as it is, so whoever would stand on a way is not there: { how, k, at: [x, y, z], turn (in radians), scale }.
export function treesIn(place, world) {
  const face = Math.atan2(...place.out), ways = world.trails.all.filter(w => w.kind !== 'ride').flatMap(w => w.points), H = world.tables.height, { water } = world.options
  return TREES.map(({ kind, how, k, spot: [u, v, turn, scale] }) => { const [x, z] = place.place(u, v); return { kind, how, k, at: [x, H.at(x, z) + water, z], turn: face + turn / DEG, scale } }).filter(({ at: [x, y, z], scale }) => y - water > .4 && world.region(x, z) === place.key && !ways.some(p => Math.hypot(p.x - x, p.z - z) < 3.4 * scale + 1.6))
}
const stem = kind => (place, world) => treesIn(place, world).filter(t => t.kind === kind).map(t => [...t.at, t.turn, t.scale]), about = kind => TREES.filter(t => t.kind === kind).map(({ spot: [u, v] }) => [u, v, 8])
// #endregion

// #region lilies
// The only red in the wood: a line of single flowers from the back of the head up to the knoll, and a ring around the place from which one should look back.
const FLOWERS = kit.redlilies({ many: 4, long: 1.5, deep: .16, size: .118, height: .62, buds: .08 }), BEDS = stateOf(FLOWERS).set.shape.variants
// A place on the line in meters, however large the district is tonight: s along it, r to its right. The answer: [x, y, z, turn, 1].
const metered = (place, world, s, r, turn = 0) => { const k = place.size, [x, z] = place.place(...on(s / k, r / k)); return [x, world.tables.height.at(x, z) + world.options.water, z, Math.atan2(...place.out) + (WOOD.turn + turn) / DEG, 1] }
const flowersIn = part_ => (place, world) => { const end = 52 * place.size, out = []; for (let i = 0; 26.5 + 1.75 * i < end - 3.5; i++) out.push(metered(place, world, 26.5 + 1.75 * i, 1.9 + .35 * Math.sin(1.1 * i), 90 + 9 * Math.sin(2.3 * i))); for (let i = 0; i < 12; i++) { const a = (i + 1.6) / 14 * 2 * Math.PI; out.push(metered(place, world, end - 3.5 * Math.cos(a), 3.5 * Math.sin(a), -a * DEG)) } return out.filter(([x, y, z], i) => i % 2 === part_ && y - world.options.water > .3 && world.region(x, z) === place.key) }
// The white line begins on the slope in front of the head (headhair). How high the ground is there follows from the land of this night: every two meters, left of the line, on it, and right of it.
const slopeOf = world => {
  const place = world.places.find(p => p.key === 'forest'), H = world.tables.height, a = Math.atan2(...place.out) + WOOD.turn / DEG, c = Math.cos(a), s = Math.sin(a), [x0, z0] = place.place(...GLADE.at), y0 = H.at(x0, z0), y = (x, z) => H.at(x0 + x * c + z * s, z0 + z * c - x * s), slope = []
  for (let z = HEAD.r; z <= Math.min(46, 61 * place.size - 4) && y(0, z) > .3 && Math.abs(y(0, z) - y(0, z + 2)) < 1.25; z += 2) slope.push([-5, 0, 5].map(x => +(y(x, z) - y0).toFixed(2))); return kit.headhair(slope.length > 2 ? { slope } : {})
}
const earIn = side => (place, world) => [metered(place, world, 1.5, 22 * side)]
// #endregion

// #region aside
// Off the ring, on the trail above the wood: young ferns that unroll when somebody passes, and a grove of bamboo through which one has to squeeze. Beside the stair, one group of mushrooms.
const trailOf = (world, key) => world.trails.all.find(w => w.key === key)?.points ?? [], beside = (P, i, r) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(P.length - 1, i + 2)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [P[i].x + r * (b.z - a.z) / l, P[i].z - r * (b.x - a.x) / l] }
const fernsIn = (place, world) => { const P = trailOf(world, 'above'), H = world.tables.height, { water } = world.options, out = []; for (let i = 32, k = 0; i < P.length - 6; i += 9 + (k * 5) % 4, k++) { if (world.region(P[i].x, P[i].z) !== 'forest') continue; const [x, z] = beside(P, i, (k % 2 ? 1 : -1) * 1.25); out.push([x, H.at(x, z) + water, z, Math.atan2(P[i].x - x, P[i].z - z), 1.35 + .5 * Math.abs(Math.sin(2.1 * k))]) } return out }
const GROVE = [-46, 24], groveIn = (place, world) => { const P = trailOf(world, 'above'), H = world.tables.height, { water } = world.options, [gx, gz] = place.place(...GROVE); let k = 0, far = 1e9; P.forEach((p, i) => { const d = Math.hypot(p.x - gx, p.z - gz); if (d < far) { far = d; k = i } }); if (far > 14) return []; const out = []; for (let j = 0; j < 5; j++) for (const r of [-6.4, -4.1, -1.95, 1.95, 4.1, 6.4]) { const i = k - 5 + Math.round(2.3 * j + (Math.abs(r) > 3 ? 1.1 : 0)); if (i < 0 || i >= P.length) continue; const [x, z] = beside(P, i, r); out.push([x, H.at(x, z) + water - .05, z, 1.7 * j + r, .92 + .16 * Math.abs(Math.sin(3 * j + r))]) } return out }
// The mushrooms: [how far along the line, how far to its right, turned by, scale]. What lies under their lids is not theirs (oddlife.js), so it gets the same places.
const SLEEPERS = [[-33, 2.1, 0, 1.15], [-31.6, 2.7, 40, .8]], capsIn = (place, world) => SLEEPERS.map(([s, r, turn, scale]) => { const q = metered(place, world, s, r, turn); return [...q.slice(0, 4), scale] }).filter(([x, , z]) => world.region(x, z) === place.key)
const lidsIn = (place, world) => capsIn(place, world).flatMap(([x, y, z, a, k]) => { const c = Math.cos(a), s = Math.sin(a); return lids({ ...kit.lidcaps.options }, 0).map(l => ({ at: [x + k * (l.at[0] * c + l.at[2] * s), y + k * l.at[1], z + k * (l.at[2] * c - l.at[0] * s)], out: [l.out[0] * c + l.out[2] * s, l.out[1], l.out[2] * c - l.out[0] * s], wide: k * l.wide })) })
// Where the trail begins, somebody sits beside it.
const sitterIn = (place, world) => { const P = trailOf(world, 'above'), i = P.length - 17; if (i < 8 || world.region(P[i].x, P[i].z) !== 'forest') return []; const H = world.tables.height, [x, z] = [3.6, -3.6].map(r => beside(P, i, r)).sort((a, b) => Math.abs(H.at(...a) - P[i].y) - Math.abs(H.at(...b) - P[i].y))[0]; return [[x, H.at(x, z) + world.options.water, z, Math.atan2(P[i].x - x, P[i].z - z) + .35, 1]] }
const BAMBOO = kit.fingergrove({}), CAPS = kit.lidcaps({}), of = (thing, k) => { const V = stateOf(thing).set.shape.variants; return thing.shape(V[k % V.length]) }
// #endregion

export const forest = {
  key: 'forest', title: called('forest', 'districts').name, radius: 72, slot: 'east',
  says: called('forest', 'districts').told,
  shape: 'black trunks that are braided', palette: living(), night: 'Ninety-Nine', paint: ['#222222', '#ffffff'],
  ground: ground('mat', 'mire', { share: .3, size: 9 }), rock: .15, shore: 9, wild: .8,
  grows: [], lives: [],
  wonders: [{ key: 'grandmother', ...SAYS.grandmother, at: GLADE.at, turn: WOOD.turn, high: 38, near: 26, room: 0, keep: 8, chapter: 9, own: true }],
  views: [
    { key: 'stair', title: 'One on every step', from: [-46, -32], look: { wonder: 'grandmother', up: 9 }, lens: 60, shape: 'a white line, straight up to somebody whose hair reaches the ground', frame: 'one braided trunk, black', calm: [-30, -20] },
    { key: 'parting', title: 'Where one has been', from: on(51), look: { wonder: 'grandmother', up: 4 }, lens: 60, shape: 'a head, buried up to the ears, with a white parting', frame: 'a line of red flowers', calm: on(40) },
  ],
  glades: [[...GLADE.at, GLADE.r], [...WOOD.knoll.at, 5]],
  // The stone steps end where the white line begins, twenty meters before the head. Up the white line, around her over the hair, down on the other side, and up to the knoll, all of it as straight as the parting. Nobody has built anything on the head.
  bare: [[...GLADE.at, HEAD.r + 1.5], ...[-43, -38, -33, -28, 29, 34, 39, 44, 49, 54].map(s => [...on(s), 5, s < 0 ? 1 : 2])],
  route: [[-58, -44], ...straight(-61, -9), on(-7.9, 3.6), on(-3.2, 8.7), on(3.2, 8.7), on(7.9, 3.6), ...straight(9, 51), [62, 14], [66, -12], [63, -36], [61, -48]],
  rhythm: [1],
  // Between the trees there is only fog.
  grow: () => biotope('Combed Wood'),
  // [name, who, size, how thick, spots, more]. A name begins with the key under which it stands in the register.
  stands: [
    ['combtree parted', tree(0), 38, 3.4, stem('parted'), { first: true, about: about('parted'), triangles: 20000, room: 8, reach: 150, why: 'Somebody has parted its hair, and keeps the line white.' }],
    ['braidtree', tree(1), 38, 3.4, stem('braided'), { first: true, about: about('braided'), triangles: 20000, room: 8, reach: 150, why: 'It has been braided from the ground up. Nobody has seen a ladder.' }],
    ['combtree beside', still.shape(STILLS[2]), 38, 3.4, stem('beside'), { first: true, about: about('beside'), triangles: 20000, room: 8, reach: 150, why: 'It is tied with cords of white paper, so that it stays as it was combed.' }],
    ['combtree tied', tree(2), 38, 3.4, stem('tied'), { first: true, about: about('tied'), triangles: 20000, room: 8, reach: 150, why: 'It is tied with cords of white paper, so that it stays as it was combed.' }],
    ['combtree wet', kit.wettree({ hill: true, train: 9, rope: 4.6 }), 38, 4.9, [[...GLADE.at, WOOD.turn]], { triangles: 26000, room: 8, reach: 165, why: 'All hair of this hill is tied together here.' }],
    ['parting', kit.headhair({}), 38, 0, [[...GLADE.at, WOOD.turn]], { aged: slopeOf, triangles: 24000, room: 0, reach: 165, why: 'It is combed from the line to both sides, every day anew.' }],
    ['palerock', ear({ size: 12, side: 1, fine: 2 }), 12, 1.6, earIn(1), { first: true, triangles: 1600, room: 3, reach: 150, why: 'She hears who walks over her.' }],
    ['palerock', ear({ size: 12, side: -1, fine: 2 }), 12, 1.6, earIn(-1), { first: true, triangles: 1600, room: 3, reach: 150, why: 'She hears who walks over her.' }],
    ['lily row', FLOWERS.shape(BEDS[0]), .6, 0, flowersIn(0), { triangles: 7000, room: 0, reach: 110, shadow: false, why: 'Where they stand in a row, there was a way.' }],
    ['lily row', FLOWERS.shape(BEDS[2]), .6, 0, flowersIn(1), { triangles: 7000, room: 0, reach: 110, shadow: false, why: 'Where they stand in a row, there was a way.' }],
    ['bamboo', [0, 1, 2].map(k => of(BAMBOO, k)), 11, .8, groveIn, { triangles: 5200, room: 0, reach: 64, why: 'It grows a hand\'s breadth in a night, and stands closer every time.' }],
    ['lidcap', of(CAPS, 0), .4, 0, capsIn, { triangles: 1400, room: 0, reach: 60, why: 'They sleep. Nobody knows since when.' }],
  ],
  moves: (place, world) => { const y = world.options.water, put = (key, list, make) => list.length ? [{ key, at: Array.isArray(list[0]) ? [list[0][0], list[0][2]] : [list[0].at[0], list[0].at[2]], y, turn: 0, part: make(list, { world }), still: false }] : []; return [...put('fingerfern', fernsIn(place, world), shoots), ...put('lidcap', lidsIn(place, world), lidded), ...put('crossroot', sitterIn(place, world), crossed)] },
  // The ground is level where a tree stands, because its hair lies on it. Only then the slope goes on.
  // size: how large the district is tonight. The head, the knoll and the feet of the trees are measured in meters, so that they fit under what stands on them.
  land({ seed, size: k = 1 }) {
    const slope = (u, v) => 18.4 + .245 * v + 2.2 * wavy(u, v, 44, seed + 11), stood = TREES.map(({ spot: [u, v] }) => [u, v, slope(u, v)]), end = 52 * k, top = WOOD.y + BROW + Math.min(WOOD.knoll.y - WOOD.y - BROW, .5 * (end - 26)), foot = slope(GLADE.at[0] - 46 / k * E[0], GLADE.at[1] - 46 / k * E[1])
    return (u, v) => {
      const du = (u - GLADE.at[0]) * k, dv = (v - GLADE.at[1]) * k, d = Math.hypot(du, dv), s = du * E[0] + dv * E[1], r = Math.abs(du * R[0] + dv * R[1]); if (d < HEAD.r) return WOOD.y + skull(r, s); let y = slope(u, v); for (const [a, b, high] of stood) { const far = k * Math.hypot(u - a, v - b); if (far < 17) y = lerp(high, y, soft(8, 17, far)) }
      // The knoll, and the slope up to it, which is even, because a stair goes up there.
      y = lerp(y, top, soft(17, 5, Math.hypot(s - end, r))); const around = lerp(WOOD.y, y, soft(HEAD.r + 1.5, HEAD.r + 17, d))
      // Along the line it goes evenly from the brow to the knoll behind the head, and to the slope in front of it.
      const even = s > 0 ? lerp(WOOD.y + BROW, top, hold((s - HEAD.r) / Math.max(1, end - 2 - HEAD.r))) : lerp(WOOD.y + BROW, foot, hold((-s - HEAD.r) / 22)); return lerp(around, even, soft(9, 3, r) * soft(s > 0 ? end + 6 : 52, s > 0 ? end + 1 : 44, Math.abs(s)))
    }
  },
}
