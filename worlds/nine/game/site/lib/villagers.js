// The village stands in the rice field. In thirty houses there is nobody, and here they are: in the water up to their shins, in rows, with the same distance between them, as one plants rice. All of them face the Heap. Nobody turns around. (nine/scenes/field.js is the drawing. The one who placed them has taken group pictures for thirty years.)
// One of them is too many, and stands between two others. One ring on the water is free. The two are one fact: it is a place that belongs to somebody.
// Whoever stands still in the free ring stands among them, and then they look where he looks: those beside him first, and those at the end of the rows two seconds later. So he never sees a face, wherever he turns. And when he looks down at the water, the whole village bows.
import { aloft, part } from './core.js'
import { cast } from './cast.js'
import { Joinery } from './joinery.js'
import { keeper } from './tenants.js'
import { gazeFrom, personOf, standingOn, turned } from './standing.js'
import { looksLike, staysAt } from './stays.js'

const TAU = 2 * Math.PI, DEG = 180 / Math.PI, hold = (v, a, b) => Math.min(b, Math.max(a, v))
// #region rows
const ROWS = 8, COLS = 11, DX = 1.35, DZ = 2.0
// Where the middle of the first row is, in meters from the middle of the Black Fields: the field beside the trail, with the wall of earth right behind their backs.
export const PLANTED = [-12, 43.8], FREE = [PLANTED[0] + DX / 2, PLANTED[1] - 3 * DZ], ONE_MORE = [FREE[0], FREE[1] - DZ]
// Ordinary people, as one meets them in the street. The same number is always the same person.
const WHO = [{ wear: 'coat' }, { wear: 'work', hat: 'straw' }, { wear: 'kimono' }, { wear: 'apron' }, { wear: 'uniform', hat: 'cap' }, { wear: 'coat', high: 1.58 }, { wear: 'work' }, { wear: 'uniform', high: 1.42 }, { wear: 'kimono', high: 1.55 }]
const who = (r, c) => (r * 5 + c * 7 + (r * c) % 4) % WHO.length, seats = Array.from({ length: ROWS * COLS }, (_, i) => { const r = i / COLS | 0, c = i % COLS; return { k: who(r, c), u: PLANTED[0] + (c - (COLS - 1) / 2) * DX, v: PLANTED[1] - r * DZ } })
// The one who is too many: everything about him is ordinary, except for one arm. This is the measure of the Black Fields, and whoever stays here gets it as well.
export const LONG_ARM = { wear: 'uniform', arm: ({ side, usual }) => side > 0 ? usual * 1.7 : usual }
const LOOKS = looksLike('fen', () => ({ measure: { arm: LONG_ARM.arm } }))
let made = null; const people = () => made ??= [...WHO, LONG_ARM].map((m, k) => personOf({ ...m, seed: 11 + k }))
// #endregion

// #region rings
// One thin ring on the water around each of them, and one around nobody.
const ringsOf = spots => { const h = new Joinery(), n = 30, r = .34, wide = .022; for (const [x, z] of spots) for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map(k => k / n * TAU), P = (t, r) => [x + r * Math.sin(t), 0, z + r * Math.cos(t)]; h.face('black', [P(a, r), P(b, r), P(b, r + wide), P(a, r + wide)], [0, 1, 0]) } return part('rings').shape(cast(h.made('rings'), { triangles: 2 * n * spots.length })) }
// #endregion

// For the moves of a region: the people, and the rings on the water.
export const villageIn = (place, world) => {
  const H = world.tables.height, water = world.options.water, at = (u, v) => place.place(u, v), [x0, z0] = at(...FREE), [x1, z1] = at(FREE[0], FREE[1] - 1), facing = Math.atan2(x1 - x0, z1 - z0), spot = ({ u, v }) => { const [x, z] = at(u, v); return [x, H.at(x, z) + water, z, facing * DEG] }
  const all = [...WHO.map((_, k) => seats.filter(q => q.k === k)), [{ u: ONE_MORE[0], v: ONE_MORE[1] }]], middle = [PLANTED[0], PLANTED[1] - (ROWS - 1) / 2 * DZ], [mx, mz] = at(...middle)
  const crowd = keeper('villagers', stage => {
    const gaze = gazeFrom({ at: [x0, z0], facing }), does = (q, now) => {
      q.away ??= Math.hypot(q.x - x0, q.z - z0); const a = gaze(now, .3 + .17 * q.away), off = turned((a ?? 0) - q.yaw), fast = a === null ? .7 : 2.6; q.yaw = turned(q.yaw + hold(off * 5, -fast, fast) * now.dt); const low = gaze.state.down; q.nod += hold(((low > 0 ? 1.35 * low : low) - q.nod) * 4, -1.1, 1.1) * now.dt          // a head that turns, and slows down before it is there
    }
    return all.map((list, k) => standingOn(stage, list.map(spot), { person: people()[k], does, name: `village ${k}` }))
  }, world)
  return [{ key: 'villagers', at: [mx, mz], y: water, turn: 0, part: crowd }, staysAt(world, { key: 'fen', at: [x0, z0], y: H.at(x0, z0) + water, facing, ...LOOKS() }), { key: 'village rings', at: [mx, mz], y: water + .012, turn: facing * DEG + 180, part: part('rings on the water').emit(ringsOf([...seats, { u: FREE[0], v: FREE[1] }, { u: ONE_MORE[0], v: ONE_MORE[1] }].map(({ u, v }) => [u - middle[0], v - middle[1]])), aloft([[0, 0, 0]])) }]
}
