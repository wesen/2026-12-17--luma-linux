// What lies in the Dry River: things that somebody has cut into straight slices and laid out in rows, by size, each slice as far from the next one as he had decided. From the end of a row a thing is whole, and from the side there is a lot of air in it.
//   laid(piano(), { many: 7, air: .4 })        in seven slices, and forty centimeters of air between two of them. The first one stays where the thing stood
//   fish()                                     a big one
//   roomhouse()                                a house with two floors and everything that is in it, so that one can look into every room
//   rowsFrom(15)                               what lies in which row, for the furnishing of regions/sands.js
//   taken({ air: .3, coat: true })             a shadow in the free place, cut like everything else. air: how far one slice is from the next. coat: of somebody whose arms lie close to his coat, so that one knows it from far away as well
//   pinwheel()                                 of red paper. It turns although there is no wind
import { part, live } from './core.js'
import { ware, LOOKS, umbrella, lantern, jar, cup, kettle, clock, chest, doll, sandals } from './wares.js'
import { bicycle, cart, sewing, radio, stove, piano, drum, bucket, bedding, suitcase, paperdoor, desk, mask, mirror, abacus } from './household.js'
import { sliced, partOf, recordOf } from './wrongs.js'
import { shadowed, smoothed } from './longones.js'
import { Draft, woven, gathered, warped, boxOf, lerp, hold, soft, sin, cos, TAU, once } from './solids.js'

const kept = new Map(), made = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key) }
export const laid = (thing, { many = 5, air = .3, along = 'side' } = {}) => sliced(thing, { strength: 1, many, along, apart: air, by: () => [0, 0, 0] })

// #region fish
// Black above and white below, and as long as a boat. It lies on its belly, as it would swim, with its head to -x.
export const fish = ware('fish', 'A big one. Its eye is still open.', { long: [4.2, .3, 12, .1] }, 2, (h, { long: L }) => {
  const k = L / 4.2, n = 34, m = 24, high = t => k * (.62 * Math.sin(Math.PI * hold(t * 1.02 + .02)) ** .62 * lerp(1, .30, soft(.35, .92, t)) + .02), wide = t => high(t) * lerp(.62, .34, soft(.2, .95, t)), x = t => lerp(-L / 2, L / 2 * .84, t), y0 = .362 * k, y = t => y0 + .05 * k * Math.sin(3 * t) + .05 * k * soft(.6, 1, t), at = (i, j) => { const t = i / n, a = TAU * j / m, c = Math.cos(a), s = Math.sin(a); return [x(t), y(t) + high(t) / 2 * s * (s < 0 ? .92 : 1.08), wide(t) / 2 * Math.sign(c) * Math.abs(c) ** .9] }
  woven(h, (i, j) => { const s = Math.sin(TAU * (j + .5) / m); return s > .12 ? 'dark' : 'paper' }, n, m, at, { closed: true, from: [0, y0, 0] })
  const fin = (P, w) => { const q = P.map(p => p.map(v => v * k)), a = q.map(([x, y, z]) => [x, y, z - w * k]), b = q.map(([x, y, z]) => [x, y, z + w * k]); for (let i = 1; i < q.length - 1; i++) { h.tri('dark', b[0], b[i], b[i + 1]); h.tri('dark', a[0], a[i + 1], a[i]) } q.forEach((_, i) => { const j = (i + 1) % q.length; h.quad('dark', a[i], a[j], b[j], b[i]) }) }, Y = y0 / k
  fin([[1.68, Y + .02, 0], [2.02, Y + .52, 0], [2.14, Y + .50, 0], [1.94, Y + .04, 0], [2.12, Y - .34, 0], [2.0, Y - .36, 0]], .012); fin([[-.5, Y + .30, 0], [-.18, Y + .62, 0], [-.06, Y + .60, 0], [.35, Y + .28, 0]], .012); for (const s of [-1, 1]) { const z = s * .19; fin([[-1.0, Y - .10, z], [-.72, Y - .16, z + s * .06], [-.42, Y - .27, z + s * .10], [-.52, Y - .13, z + s * .05]], .008) }
  for (const s of [-1, 1]) { const t = .135, c = [x(t), y(t) + .055 * k, s * wide(t) / 2 * .955]; h.lathe('pure', c, [-.12, .12, s], [[-.01, .062 * k], [.012 * k, .060 * k], [.022 * k, .040 * k], [.026 * k, 0]], 18); h.lathe('black', [c[0], c[1], c[2] + s * .022 * k], [-.12, .12, s], [[0, .030 * k], [.006 * k, .026 * k], [.008 * k, 0]], 14); h.pipe('black', Array.from({ length: 8 }, (_, i) => { const a = -70 + 20 * i, t = .245 + .035 * cos(a); return [x(t), y(t) + high(t) * .42 * sin(a), s * wide(t) / 2 * (Math.sqrt(1 - (.84 * sin(a)) ** 2) + .02)] }), .007 * k, 5); h.pipe('black', [[x(.012), y(.0) - .02 * k, s * .02 * k], [x(.05), y(.05) - .06 * k, s * wide(.05) * .46], [x(.10), y(.1) - .10 * k, s * wide(.10) * .46]], .008 * k, 5) }
  h.flat('side', [-.1 * L, y0 + .04 * k, wide(.4) / 2], [0, .1, 1], .8 * k, .40 * k).flat('head', [x(.135), y(.135) + .05 * k, wide(.13) / 2], [-.1, .1, 1], .18 * k, .16 * k).edge('mouth above', [[x(.0), y(0) + .02 * k, .03 * k], [x(.10), y(.1) - .07 * k, wide(.1) * .5]], [0, -1, 0], { mouth: true }).edge('mouth below', [[x(.0), y(0) - .03 * k, .03 * k], [x(.10), y(.1) - .11 * k, wide(.1) * .5]], [0, 1, 0], { mouth: true }).gap('gill', Array.from({ length: 6 }, (_, i) => { const a = -60 + 24 * i, t = .25 + .03 * cos(a); return [x(t), y(t) + high(t) * .4 * sin(a), wide(t) * .48] }), [.3, 0, 1], { hair: true }).seam('belly', [0, y0, 0], [1, 0, 0]).end('tail', [L / 2 * .98, y0, 0], [1, 0, 0], .02 * k).end('belly', [0, 0, 0], [0, -1, 0], .1 * k).limb('middle', [-.05 * L, y0, 0], [.12 * L, y0, 0])
})
// #endregion

// #region roomhouse
// Seven and a half meters long, walls as thick as a hand is wide, and in every meter and a half another room. It is made of nothing but closed bodies, so a cut through it shows walls, floors, and whatever stood in the way of the saw.
export const roomhouse = () => made('roomhouse', () => {
  const h = new Draft('roomhouse'), L = 7.5, D = 4.8, w = L / 2, d = D / 2, F = [.35, 2.75], E = 5.05, R = 7.1, t = .11, wall = (kind, a, b) => h.box(kind, a, b)
  // Floors, outer walls, and the four walls between the rooms, with a door in each.
  wall('wood', [-w, .2, -d], [w, F[0], d]); wall('wood', [-w + t, F[1] - .14, -d + t], [w - t, F[1], d - t]); wall('wood', [-w + t, E - .08, -d + t], [w - t, E, d - t]); for (const s of [-1, 1]) { for (const [y0, y1] of [[F[0], F[0] + .85], [F[0] + 1.95, F[1] + .75], [F[1] + 1.75, E]]) wall('dark', [-w, y0, s > 0 ? d - t : -d], [w, y1, s > 0 ? d : -d + t]); for (let i = 0; i <= 5; i++) { const x = lerp(-w + .16, w - .16, i / 5); wall('dark', [x - .16, F[0], s > 0 ? d - t : -d], [x + .16, E, s > 0 ? d : -d + t]) } wall('dark', [s > 0 ? w - t : -w, F[0], -d + t], [s > 0 ? w : -w + t, E, d - t]) }
  for (const [i, f] of [[1, 0], [3, 0], [2, 1], [4, 1]]) { const x = lerp(-w, w, i / 5), y = F[f], top = f ? E - .08 : F[1] - .14; wall('white', [x - .04, y, -d + t], [x + .04, top, -.2]); wall('white', [x - .04, y, .7], [x + .04, top, d - t]); wall('white', [x - .04, y + 1.85, -.2], [x + .04, top, .7]) } for (const x of [-2.6, 0, 2.6]) for (const z of [-d + .3, d - .3]) wall('dark', [x - .08, 0, z - .08], [x + .08, .2, z + .08])
  // The roof is as thick as an arm is long.
  for (const s of [-1, 1]) { const a = [d + .7, E - .28], b = [0, R], k = .30, P = [[a[0], a[1]], [b[0], b[1]], [b[0], b[1] - k * 1.25], [a[0] - .12, a[1] - .06]].map(([z, y]) => [s * z, y]), at = (x, [z, y]) => [x, y, z], [x0, x1] = [-w - .5, w + .5]; for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4]; s > 0 ? h.quad('dark', at(x0, q), at(x0, p), at(x1, p), at(x1, q)) : h.quad('dark', at(x0, p), at(x0, q), at(x1, q), at(x1, p)) } const cap = (x, f) => f ? h.quad('dark', at(x, P[0]), at(x, P[1]), at(x, P[2]), at(x, P[3])) : h.quad('dark', at(x, P[3]), at(x, P[2]), at(x, P[1]), at(x, P[0])); cap(x0, s < 0); cap(x1, s > 0) }
  for (let i = 0; i < 9; i++) wall('wood', [.35, F[0] + .27 * i, .55 - .22 * i], [1.15, F[0] + .27 * i + .04, .80 - .22 * i])          // a stair
  // What is in it: things of this kit, each in the room where it belongs. [thing, x, y, z, turn]
  const inside = [[chest({ seed: 4 }), -2.9, F[0], -1.95, 0], [stove({ pipe: 1.6, high: .7 }), -1.0, F[0], .2, 0], [desk({ chair: false }), 2.2, F[0], -1.4, 0], [clock({ seed: 2 }), 3.2, F[0] + .5, -2.1, 0], [bedding({ hump: .9 }), -2.5, F[1], .3, 90], [bedding({ seed: 2 }), -.6, F[1], .3, 90], [piano({ wide: 1.3 }), 2.6, F[1], -1.7, 0], [jar({ seed: 3 }), 3.1, F[0], 1.6, 0], [lantern({ seed: 2 }), -2.4, 2.0, 1.2, 0]].map(([q, x, y, z, turn]) => { const c = cos(turn), s = sin(turn); return warped(gathered(recordOf(q).bodies.map(b => b.skins)), ([a, b, e]) => [x + a * c + e * s, y + b, z - a * s + e * c]) })
  const skins = gathered([h.sheets, ...inside]); return partOf({ name: 'roomhouse', box: boxOf(skins), bodies: [{ skins, places: [] }] })
})
// #endregion

// #region lying
// The same thing on its back, with its front to the sky.
export const lying = thing => { const r = recordOf(thing), skins = gathered(r.bodies.map(b => b.skins)), { lo, hi } = r.box, m = (lo[1] + hi[1]) / 2, flat = warped(skins, ([x, y, z]) => [x, z - lo[2], m - y]); return partOf({ name: r.name, box: boxOf(flat), bodies: [{ skins: flat, places: [] }] }) }
// The place between two others: as long as somebody who stands before it. Nothing lies there, and somebody has drawn a line around it.
export const empty = () => made('empty', () => { const h = new Draft('empty'), w = .34, d = .92; for (const [a, b] of [[[-w, d], [w, d + .035]], [[-w, -d - .035], [w, -d]], [[-w - .035, -d - .035], [-w, d + .035]], [[w, -d - .035], [w + .035, d + .035]]]) h.quad('black', [a[0], .016, b[1]], [b[0], .016, b[1]], [b[0], .016, a[1]], [a[0], .016, a[1]]); return h.made('empty', LOOKS) })
// #endregion

// #region taken
// The same place, as soon as somebody lies in it: a shadow, cut into five slices like everything else here. Its head lies to the north.
const COAT = [[[0, 0, .012], [.02, 0, .055], [.05, 0, .083], [.09, 0, .098], [.14, 0, .096], [.19, 0, .074], [.225, 0, .048], [.26, 0, .046], [.29, 0, .080], [.315, 0, .155], [.345, 0, .215], [.40, 0, .245], [.55, 0, .262], [.75, 0, .268], [.95, 0, .260], [1.05, 0, .262], [1.25, 0, .285], [1.43, 0, .300]], ...[1, -1].map(s => [[1.43, .105 * s, .078], [1.60, .105 * s, .062], [1.66, .118 * s, .072], [1.71, .125 * s, .040]])]
export const TALL = 1.71, taken = ({ air = .034, coat = false } = {}) => made(`taken ${air} ${coat}`, () => { const h = new Draft('taken'), long = TALL, n = 5, y = .024, z0 = -(long + (n - 1) * air) / 2, at = (piece, d) => { let i = 1; while (i < piece.length - 1 && piece[i][0] < d) i++; const [a, b] = [piece[i - 1], piece[i]], t = hold((d - a[0]) / (b[0] - a[0])); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t)] }
  for (let k = 0; k < n; k++) for (const piece of coat ? smoothed(COAT, .02) : shadowed(.02)) { const from = Math.max(piece[0][0], k * long / n), to = Math.min(piece.at(-1)[0], (k + 1) * long / n); if (to - from < .004) continue; const cuts = [from, ...piece.map(q => q[0]).filter(d => d > from + .002 && d < to - .002), to]; for (let i = 1; i < cuts.length; i++) { const [a, b] = [cuts[i - 1], cuts[i]], [x0, w0] = at(piece, a), [x1, w1] = at(piece, b), z = d => z0 + d + k * air; h.quad('black', [x0 - w0, y, z(a)], [x1 - w1, y, z(b)], [x1 + w1, y, z(b)], [x0 + w0, y, z(a)]) } } return h.made('taken', LOOKS) })
// #endregion

// #region pinwheel
// Six pieces of red paper on a stick. It turns although there is no wind, and when somebody comes close to it, it stops.
export const pinwheel = () => made('pinwheel', () => {
  const wheel = made('wheel of paper', () => { const h = new Draft('wheel'); for (let i = 0; i < 6; i++) h.at({ roll: 60 * i }, k => { k.tri('red', [0, 0, 0], [.02, .17, .012], [.10, .12, .035]); k.tri('red', [.02, .17, .012], [0, 0, 0], [.10, .12, .035]) }); h.lathe('white', [0, 0, .02], [0, 0, 1], [[0, .014], [.012, .010], [.014, 0]], 8); return h.made('wheel', LOOKS) }), stick = made('stick', () => { const h = new Draft('stick'); h.pipe('dark', [[0, 0, 0], [.004, .4, 0], [0, .72, 0]], .006, 5); return h.made('stick', LOOKS) }), selfOf = q => { for (let c = q; c; c = c.up) if (c.self && 'turned' in c.self) return c.self; return null }
  return part('pinwheel').emit(stick, once).emit(part('turning').follow(live(q => { const a = (selfOf(q)?.turned ?? .3) * TAU, c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, .70, .028, 1] })).emit(wheel, once), once)
    .state({ turned: 0, pace: .5 }).act(({ self, dt, world }) => { const g = world?.guest?.at, near = g && Math.hypot(g.x - self.at.x, g.z - self.at.z) < 2.6; self.pace += ((near ? 0 : .55) - self.pace) * Math.min(1, dt * (near ? 2.4 : .3)); self.turned = (self.turned + self.pace * dt) % 1 })
})
// #endregion

// #region rows
// What lies in which row, from the largest to the smallest: [how far south, how much room between two things, [[name, thing, { many, air }, { triangles }], …]]. The first one lies at the end of the row, beside the way.
// how large: [[lowest, highest] along the row, how high, [lowest, highest] across it], in meters, so that nothing has to be made before somebody comes near (checks/wares.mjs looks after these numbers).
const WHOLE = { many: 1, air: 0 }, LYING = [
  [-29, 3, [['house', () => roomhouse(), { many: 5, air: 1.9 }, 9000, [[-4.25, 4.25], 7.10, [-3.10, 3.10]]]]],
  [-20, 3, [['fish', () => fish(), { many: 13, air: .42 }, 3600, [[-2.10, 2.16], .97, [-.31, .29]]]]],
  [-15, 1.5, [['paperdoor', () => lying(paperdoor({ seed: 2, torn: 0 })), { many: 5, air: .10 }, 500, [[-.46, .45], .04, [-.89, .89]]], ['empty', () => empty(), WHOLE, 60, [[-.4, .4], .02, [-.95, .95]]], ['bedding', () => bedding({ seed: 3 }), { many: 5, air: .10 }, 2400, [[-.52, .54], .19, [-.95, .98]]]]],
  [-10.6, 2.6, [['piano', () => piano({ seed: 2 }), { many: 7, air: .42 }, 2600, [[-.75, .77], 1.22, [-.33, .31]]], ['cart', () => cart(), { many: 7, air: .36 }, 2600, [[-.77, 1.57], .80, [-.54, .50]]]]],
  [-6.6, 2.4, [['bicycle', () => bicycle({ seed: 2 }), { many: 9, air: .34 }, 3200, [[-.91, .89], 1.02, [-.32, .29]]], ['sewing', () => sewing({ seed: 2 }), { many: 5, air: .32 }, 2200, [[-.46, .46], 1.10, [-.22, .23]]]]],
  [-2.8, 2.2, [['chest', () => chest({ seed: 5 }), { many: 5, air: .30 }, 1500, [[-.45, .46], .94, [-.22, .28]]], ['stove', () => stove({ seed: 2, pipe: 0 }), { many: 5, air: .24 }, 1500, [[-.22, .22], .72, [-.23, .22]]], ['drum', () => drum({ seed: 2 }), { many: 5, air: .26 }, 1500, [[-.35, .35], .89, [-.30, .29]]]]],
  [.8, 1.9, [['clock', () => clock({ seed: 4 }), { many: 5, air: .18 }, 1000, [[-.18, .18], .62, [-.01, .11]]], ['suitcase', () => suitcase({ seed: 2 }), { many: 5, air: .22 }, 700, [[-.32, .32], .48, [-.09, .11]]], ['umbrella', () => umbrella({ seed: 6, open: .6 }), { many: 5, air: .20 }, 1300, [[-.34, .36], .95, [-.34, .35]]], ['mirror', () => mirror({ seed: 2, wide: .34 }), { many: 5, air: .16 }, 800, [[-.22, .23], .57, [-.13, .15]]]]],
  [4.1, 1.5, [['radio', () => radio({ seed: 2 }), { many: 5, air: .14 }, 700, [[-.21, .20], .27, [-.12, .12]]], ['lantern', () => lantern({ seed: 3 }), { many: 5, air: .13 }, 1000, [[-.15, .15], .64, [-.15, .15]]], ['bucket', () => bucket({ seed: 2 }), { many: 5, air: .13 }, 600, [[-.17, .17], .40, [-.15, .15]]], ['jar', () => jar({ seed: 4 }), { many: 5, air: .15 }, 900, [[-.22, .23], .62, [-.23, .24]]]]],
  [7.1, 1.15, [['kettle', () => kettle({ seed: 2 }), { many: 5, air: .09 }, 700, [[-.10, .16], .31, [-.10, .10]]], ['mask', () => mask({ seed: 2 }), { many: 5, air: .09 }, 900, [[-.09, .09], .20, [-.02, .08]]], ['doll', () => doll({ seed: 2 }), { many: 3, air: .09 }, 700, [[-.05, .05], .29, [-.05, .05]]], ['abacus', () => abacus({ seed: 2 }), { many: 5, air: .09 }, 700, [[-.18, .18], .13, [-.03, .03]]], ['sandals', () => sandals({ seed: 2 }), { many: 5, air: .09 }, 600, [[-.14, .14], .06, [-.18, .16]]]]],
  [9.8, .95, [1, 2, 3, 4, 5].map(k => [`cup ${k}`, () => cup({ seed: k }), { many: 3, air: .07 }, 300, [[-.04, .04], .09, [-.04, .04]]])],
]
export { LYING }
// For furnish (regions/built.js): { things, list }, and solid: what nobody walks through, as [u, v, radius]. end: where the rows begin, beside the way. They go west from there.
export const rowsFrom = end => made(`rows ${end}`, () => {
  const things = {}, list = [], solid = []; for (const [v, room, row] of LYING) { let u = end; for (const [name, make, how, triangles, [[a, b], high, [c, d]]] of row) {
    const n = how.many, long = b - a + how.air * (n - 1), x = u - long - a, key = `laid ${name}`; things[key] = [part(key).emit(() => made(key, () => n > 1 ? laid(make(), how) : make()), once), { triangles, solid: 0, reach: name === 'house' ? 240 : name === 'fish' ? 170 : 110 }]; list.push([key, x, v, 0])
    // Whoever walks there walks between the slices, and steps over whatever does not reach to his knee.
    if (high > .5) for (let i = 0; i < n; i++) { const w = (b - a) / n, m = x + a + w * (i + .5) + how.air * i, r = Math.max(.12, w / 2 - .05), k = Math.max(1, Math.round((d - c) / (1.7 * r))); for (let j = 0; j < k; j++) solid.push([m, v + c + (d - c) * (j + .5) / k, r]) }
    u -= long + room } } return { things, list, solid }
})
// #endregion
