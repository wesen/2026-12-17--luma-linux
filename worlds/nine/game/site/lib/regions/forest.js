// 3. The Combed Wood: there is no tree in it. The white ground is skin, and what one takes for trees are single hairs that stand up while somebody walks there (hairs.js). A stair of stone steps goes up, and becomes a white line with hair combed away from it to both sides. It is a parting. Somebody is buried here up to the ears, and one walks over the top of her head. At each ear stands somebody and tells her something (combed.js).
import * as kit from '../kit.js'
import { biotope } from '../biotope.js'
import { stateOf } from '../core.js'
import { BROW, HEAD, skull } from '../combedwood.js'
import { combedIn, solidWood } from '../combed.js'
import { called } from '../register.js'
import { SAYS } from '../landmarks.js'
import { shoots } from '../oddgreen.js'
import { crossed } from '../oddlife.js'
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

// #region lilies
// The only red in the wood: a line of single flowers from the back of the head up to the knoll, and a ring around the place from which one should look back.
const FLOWERS = kit.redlilies({ many: 4, long: 1.5, deep: .16, size: .118, height: .62, buds: .08 }), BEDS = stateOf(FLOWERS).set.shape.variants
// A place on the line in meters, however large the district is tonight: s along it, r to its right. The answer: [x, y, z, turn, 1].
export const metered = (place, world, s, r, turn = 0) => { const k = place.size, [x, z] = place.place(...on(s / k, r / k)); return [x, world.tables.height.at(x, z) + world.options.water, z, Math.atan2(...place.out) + (WOOD.turn + turn) / DEG, 1] }
const flowersIn = part_ => (place, world) => { const end = 52 * place.size, out = []; for (let i = 0; 26.5 + 1.75 * i < end - 3.5; i++) out.push(metered(place, world, 26.5 + 1.75 * i, 1.9 + .35 * Math.sin(1.1 * i), 90 + 9 * Math.sin(2.3 * i))); for (let i = 0; i < 12; i++) { const a = (i + 1.6) / 14 * 2 * Math.PI; out.push(metered(place, world, end - 3.5 * Math.cos(a), 3.5 * Math.sin(a), -a * DEG)) } return out.filter(([x, y, z], i) => i % 2 === part_ && y - world.options.water > .3 && world.region(x, z) === place.key) }
// #endregion

// #region aside
// Off the ring, on the trail above the wood: young ferns that unroll when somebody passes, and a grove of bamboo through which one has to squeeze.
const trailOf = (world, key) => world.trails.all.find(w => w.key === key)?.points ?? [], beside = (P, i, r) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(P.length - 1, i + 2)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [P[i].x + r * (b.z - a.z) / l, P[i].z - r * (b.x - a.x) / l] }
const fernsIn = (place, world) => { const P = trailOf(world, 'above'), H = world.tables.height, { water } = world.options, out = []; for (let i = 32, k = 0; i < P.length - 6; i += 9 + (k * 5) % 4, k++) { if (world.region(P[i].x, P[i].z) !== 'forest') continue; const [x, z] = beside(P, i, (k % 2 ? 1 : -1) * 1.25); out.push([x, H.at(x, z) + water, z, Math.atan2(P[i].x - x, P[i].z - z), 1.35 + .5 * Math.abs(Math.sin(2.1 * k))]) } return out }
const GROVE = [-46, 24], groveIn = (place, world) => { const P = trailOf(world, 'above'), H = world.tables.height, { water } = world.options, [gx, gz] = place.place(...GROVE); let k = 0, far = 1e9; P.forEach((p, i) => { const d = Math.hypot(p.x - gx, p.z - gz); if (d < far) { far = d; k = i } }); if (far > 14) return []; const out = []; for (let j = 0; j < 5; j++) for (const r of [-6.4, -4.1, -1.95, 1.95, 4.1, 6.4]) { const i = k - 5 + Math.round(2.3 * j + (Math.abs(r) > 3 ? 1.1 : 0)); if (i < 0 || i >= P.length) continue; const [x, z] = beside(P, i, r); out.push([x, H.at(x, z) + water - .05, z, 1.7 * j + r, .92 + .16 * Math.abs(Math.sin(3 * j + r))]) } return out }
// Where the trail begins, somebody sits beside it.
const sitterIn = (place, world) => { const P = trailOf(world, 'above'), i = P.length - 17; if (i < 8 || world.region(P[i].x, P[i].z) !== 'forest') return []; const H = world.tables.height, [x, z] = [3.6, -3.6].map(r => beside(P, i, r)).sort((a, b) => Math.abs(H.at(...a) - P[i].y) - Math.abs(H.at(...b) - P[i].y))[0]; return [[x, H.at(x, z) + world.options.water, z, Math.atan2(P[i].x - x, P[i].z - z) + .35, 1]] }
const BAMBOO = kit.fingergrove({}), of = (thing, k) => { const V = stateOf(thing).set.shape.variants; return thing.shape(V[k % V.length]) }
// #endregion

export const forest = {
  key: 'forest', title: called('forest', 'districts').name, radius: 72, slot: 'east',
  says: called('forest', 'districts').told,
  shape: 'a black hill with a white line across it, and two ears', palette: living(), night: 'Ninety-Nine', paint: ['#222222', '#ffffff'],
  ground: ground('mat', 'mire', { share: .3, size: 9 }), rock: .15, shore: 9, wild: .8,
  grows: [], lives: [],
  wonders: [{ key: 'grandmother', ...SAYS.grandmother, at: GLADE.at, turn: WOOD.turn, high: 8, near: 26, room: 0, keep: 8, chapter: 9, own: true }],
  views: [
    { key: 'stair', title: 'One on every step', from: [-46, -32], look: { wonder: 'grandmother', up: 3 }, lens: 60, shape: 'a white line, straight up to a black hill with two ears', frame: 'hairs that have stood up', calm: [-30, -20] },
    { key: 'parting', title: 'Where one has been', from: on(51), look: { wonder: 'grandmother', up: 4 }, lens: 60, shape: 'a head, buried up to the ears, with a white parting', frame: 'a line of red flowers', calm: on(40) },
  ],
  glades: [[...GLADE.at, GLADE.r], [...WOOD.knoll.at, 5]],
  // The stone steps end where the white line begins, twenty meters before the head. Up the white line, over the top of the head, down on the other side, and up to the knoll, all of it as straight as the parting.
  bare: [[...GLADE.at, HEAD.r + 1.5], ...[-43, -38, -33, -28, 29, 34, 39, 44, 49, 54].map(s => [...on(s), 5, s < 0 ? 1 : 2])],
  route: [[-58, -44], ...straight(-61, 51), [62, 14], [66, -12], [63, -36], [61, -48]],
  rhythm: [1],
  // Between the trees there is only fog.
  grow: () => biotope('Combed Wood'),
  // [name, who, size, how thick, spots, more]. A name begins with the key under which it stands in the register.
  stands: [
    ['lily row', FLOWERS.shape(BEDS[0]), .6, 0, flowersIn(0), { triangles: 7000, room: 0, reach: 110, shadow: false, why: 'Where they stand in a row, there was a way.' }],
    ['lily row', FLOWERS.shape(BEDS[2]), .6, 0, flowersIn(1), { triangles: 7000, room: 0, reach: 110, shadow: false, why: 'Where they stand in a row, there was a way.' }],
    ['bamboo', [0, 1, 2].map(k => of(BAMBOO, k)), 11, .8, groveIn, { triangles: 5200, room: 0, reach: 64, why: 'It grows a hand\'s breadth in a night, and stands closer every time.' }],
  ],
  moves: (place, world) => { const y = world.options.water, put = (key, list, make) => list.length ? [{ key, at: Array.isArray(list[0]) ? [list[0][0], list[0][2]] : [list[0].at[0], list[0].at[2]], y, turn: 0, part: make(list, { world }), still: false }] : []; return [...combedIn(place, world), ...put('fingerfern', fernsIn(place, world), shoots), ...put('crossroot', sitterIn(place, world), crossed)] },
  // Whoever stands there, for feet.
  solid: solidWood,
  // size: how large the district is tonight. The head and the knoll are measured in meters, so that they fit under what stands on them.
  land({ seed, size: k = 1 }) {
    const slope = (u, v) => 18.4 + .245 * v + 2.2 * wavy(u, v, 44, seed + 11), end = 52 * k, top = WOOD.y + BROW + Math.min(WOOD.knoll.y - WOOD.y - BROW, .5 * (end - 26)), foot = slope(GLADE.at[0] - 46 / k * E[0], GLADE.at[1] - 46 / k * E[1])
    return (u, v) => {
      const du = (u - GLADE.at[0]) * k, dv = (v - GLADE.at[1]) * k, d = Math.hypot(du, dv), s = du * E[0] + dv * E[1], r = Math.abs(du * R[0] + dv * R[1]); if (d < HEAD.r) return WOOD.y + skull(r, s); let y = slope(u, v)
      // The knoll, and the slope up to it, which is even, because a stair goes up there.
      y = lerp(y, top, soft(17, 5, Math.hypot(s - end, r))); const around = lerp(WOOD.y, y, soft(HEAD.r + 1.5, HEAD.r + 17, d))
      // Along the line it goes evenly from the brow to the knoll behind the head, and to the slope in front of it.
      const even = s > 0 ? lerp(WOOD.y + BROW, top, hold((s - HEAD.r) / Math.max(1, end - 2 - HEAD.r))) : lerp(WOOD.y + BROW, foot, hold((-s - HEAD.r) / 22)); return lerp(around, even, soft(9, 3, r) * soft(s > 0 ? end + 6 : 52, s > 0 ? end + 1 : 44, Math.abs(s)))
    }
  },
}
