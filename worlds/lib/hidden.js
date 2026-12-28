// What one notices from a way, and what waits at the end of a hidden one (net.js). Everything here is fastened to the points of the ways themselves, so it goes along when somebody exchanges two regions.
import { part, asks, random, noise, aloft } from './core.js'
import { Sheet, shape, stone, tube, orb } from './shapes.js'
import * as kit from './kit.js'
import { hold, lerp, soft, TAU } from './earth.js'
import { bundle } from './spans.js'
import { blend } from './palettes.js'
import { atLedge } from './trails.js'
import { COLUMN } from './whorl.js'
import { plants, pads } from './regions/shared.js'
import { crossing, kindOfCrossing } from './wayside.js'

const DEG = 360 / TAU, once = aloft([[0, 0, 0]])

// #region hollowcap
// The tallest cap of the terraces. Its stalk is empty, with a stair inside, a door at its foot and slits that let the light in, and at night out. Its roof is a bowl: one comes up through the hole in its middle and goes up to the rim.
export const HOLLOW = { inner: 2.76, roof: [[2.8, 20.35], [5.6, 21.8], [9.7, 23.25]], door: 5 }
const PROFILE = [[4.9, -1.3], [4.3, -.2], [3.75, .8], [3.45, 1.7], [3.3, 2.6], [3.2, 4], [3.12, 5.4], [3.1, 6.8], [3.08, 8.2], [3.08, 9.6], [3.1, 11], [3.15, 12.4], [3.25, 13.8], [3.5, 15.2], [4.05, 16.6], [5.1, 18.1], [6.7, 19.7], [8.6, 21.4], [10.2, 22.7], [11, 23.4], [11.1, 23.75], [10.6, 23.7], [9.4, 23.12], [7.6, 22.45], [5.8, 21.85], [4.4, 21.3], [3.4, 20.8], [2.9, 20.4], [2.74, 20.1]]
const WALL = [20.1, 18.6, 17.2, 15.8, 14.4, 13, 11.6, 10.2, 8.8, 7.4, 6, 4.6, 3.4, 2.6, 1.7, .8, 0]
export const hollowcap = asks('hollowcap', { seed: 1 }, ({ seed }) => {
  const m = 72, slit = (a, y) => { for (const [d, from, to] of [[-62, 4.6, 7.4], [40, 7.4, 10.2], [120, 10.2, 13], [205, 5.9, 8.9], [285, 11.5, 14.5], [-15, 13, 15.9], [160, 2.5, 4.7]]) if (Math.abs(((a * DEG - d) % 360 + 540) % 360 - 180) < 3 && y > from - .01 && y < to + .01) return true; return false }, gate = (a, y) => Math.abs(((a * DEG - HOLLOW.door) % 360 + 540) % 360 - 180) < 14 && y < 2.61
  const net = (rows, radius, inwards) => shape('hollowcap', o => {
    const s = new Sheet(), step = (o.share ?? 1) < .3 ? 3 : 1, n = Math.floor(m / step), share = []
    for (const [r, y] of rows) for (let i = 0; i <= n; i++) { const a = i / n * TAU, [R, Y] = radius(r, y, a % TAU); s.vertex([R * Math.sin(a), Y, R * Math.cos(a)], hold(y / 24), i / n * 8); const gill = inwards ? 0 : soft(13.5, 18, y) * (r > 3.4 ? 1 : 0); share.push(.6 * soft(.35, .7, noise(a * 3 + 2, y * .4)) * (1 - gill), .55 * gill * (.5 + .5 * Math.sin(18 * a))) }
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU, y = (rows[j][1] + rows[j + 1][1]) / 2; if (gate(a, y) || step === 1 && slit(a, y)) continue; const A = j * (n + 1) + i, B = A + 1, C = A + n + 1, D = C + 1; inwards ? s.index.push(A, C, B, B, C, D) : s.index.push(A, B, C, B, D, C) }
    s.hue = { list: inwards ? ['flower', 'petal'] : ['foam', 'wine'], share: Float32Array.from(share) }; return s
  })
  const wave = (r, y, a) => { const rim = soft(7, 11, r), gill = soft(13.5, 18, y) * soft(20.2, 19.4, y > 20 && r < 9.9 ? 99 : 0) * (y < 22.9 ? 1 : 0); return [r * (1 + rim * (.05 * Math.sin(3 * a + seed) + .035 * Math.sin(5 * a + 1))) + .07 * Math.sin(18 * a) * soft(13.5, 18, y) * (r > 3.4 && y < 22.8 ? 1 : 0) + .05 * Math.sin(7 * a + y * .3) + .25 * soft(1.6, -1, y) * Math.sin(5 * a + seed), y + rim * (.55 * Math.sin(2 * a + seed) + .2 * Math.sin(7 * a))] }
  const under = PROFILE.slice(0, 21), top = PROFILE.slice(20)
  return part('hollowcap')
    .emit(part('stalk').shape(net(under, wave, false)).marks('bark').tint('foam').shade('petal').fade('flower').grain(.5), once).emit(part('bowl').shape(net(top, wave, false)).marks('cap').tint('flower').shade('stain').fade('flower'), once)
    .emit(part('lining').shape(net(WALL.map(y => [HOLLOW.inner, y]), (r, y, a) => [r + .04 * Math.sin(5 * a + y), y], true)).marks('skin').tint('light').shade('flower').fade('sun').glow(.3), once)
    .emit(kit.moss({ size: .6 }), aloft([[4, 21.05, 3.4], [-5.2, 22, -3.6], [2.6, 22.2, -6.4], [-7.4, 22.6, 2]])).emit(plants.pale, aloft([[5.6, 22, 3.2], [-6.4, 22.4, -4.4, 60], [-3.4, 21.8, 5.6, 130], [6.9, 22.4, -2.2, 200], [1.4, 22.4, 7.5, 280]]))
})
// By how many degrees has it been turned? Its door is where the stair inside of it begins. p: the first point of that stair.
export const capTurn = p => { const turn = Math.atan2(p.x - p.mid[0], p.z - p.mid[1]) * DEG - HOLLOW.door; return Math.abs(turn) < .5 ? 0 : turn }
// The floor of its roof, for whoever walks: 12 strips from the hole to the rim.
export const roofOf = ([x, y, z], turn = 0) => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU + turn / DEG, c = Math.sin(a), d = Math.cos(a); return HOLLOW.roof.slice(1).map(([r, h], k) => { const [q, g] = HOLLOW.roof[k]; return { from: [x + q * c, y + g, z + q * d], to: [x + r * c, y + h, z + r * d], wide: 1.05 * TAU * r / 12, on: 'wood', how: 'boards' } }) }).flat()
// #endregion

// #region small
// Cones that hang from the ceiling of a wet cave, or stand below it.
const cone = seed => { const rng = random('cone' + seed), l = rng(.6, 1), b = [rng(-.06, .06), 0, rng(-.06, .06)]; return tube([[0, .1, 0], [b[0], -l * .5, b[2]], [b[0] * 1.6, -l, b[2] * 1.6]], u => .17 * (1 - u) ** 1.2 + .012).sides(6).steps(7) }
const CONES = Array.from({ length: 4 }, (_, i) => bundle([cone(4 * i), cone(4 * i + 1), cone(4 * i + 2)].map((c, k) => shape('moved', o => { const m = c.detail(o.share ?? 1).mesh(), position = m.position.slice(); for (let q = 0; q < position.length; q += 3) { position[q] += [0, .34, -.2][k]; position[q + 2] += [0, .12, .33][k] } return { finished: { ...m, position } } }))))
const cones = part('cones').shape(({ i }) => CONES[i % 4]).size(({ rng }) => { const k = rng(.7, 1.9); return [k, k * rng(.9, 1.6), k] }).marks('stone').tint('foam').shade('ridge').fade('petal')
// Water that lies still below the ground: a disc with a worn edge.
const still = shape('stillwater', () => { const s = new Sheet(), n = 30; s.vertex([0, 0, 0], .5, .74); for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = 1 + .1 * Math.sin(3 * a + 1) + .06 * Math.sin(7 * a); s.vertex([r * Math.sin(a), 0, r * Math.cos(a)], .5, .74); if (i) s.index.push(0, i, i + 1) } return s })
const water = r => part('stillwater').shape(still).size([r, 1, r]).marks('land').tint('mint').shade('water').fade('foam')
// Strings in an opening through which the wind goes. right: the direction across it.
const strings = asks('strings', { wide: 3, high: 3 }, ({ wide, high }) => {
  const n = 9, one = i => { const x = (i / (n - 1) - .5) * wide * .82, h = high * (1 - .5 * (2 * x / wide) ** 2); return tube([[x, .12, 0], [x + .02, h * .5, .03], [x, h, 0]], .022).sides(4).steps(5) }
  return part('strings').marks('metal').tint('sun').shade('wood').shape(bundle([...Array.from({ length: n }, (_, i) => one(i)), tube([[-wide * .52, .1, 0], [0, .17, 0], [wide * .52, .1, 0]], .11).sides(6).steps(6)]))
})
// One rib, white from the sun, that stands in the water. It is the end of something, and one sees it before one sees anything else.
const firstrib = part('firstrib').shape(tube([[-1.3, -3, 0], [-.9, 1, .1], [0, 4.6, .2], [1.9, 7.8, .1], [4.6, 9.7, -.2], [7.4, 10, -.5]], u => .66 * (1 - .8 * u ** 1.6) + .16 * Math.exp(-((u - .32) ** 2) / .004)).ridges(3, .1, .4).sides(12).steps(34)).marks('stone').tint('foam').shade('range').fade('foam')
// The lower end of the iron hand on the dune: an arm that goes on below the ground, and the roots of the tree that has grown around it.
const armroot = asks('armroot', { high: 5 }, ({ high }) => part('armroot').emit(part('arm').marks('iron').tint('slate').shade('dark').wear(.7).shape(tube([[0, -.3, 0], [.05, high * .5, 0], [0, high, .1]], u => .42 - .06 * u + .1 * Math.exp(-((u - .5) ** 2) / .003)).sides(12).steps(18)), once)
  .emit(part('hold').marks('bark').tint('barkHi').shade('dark').shape(bundle(Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU, r = .5; return tube(Array.from({ length: 6 }, (_, k) => { const u = k / 5, b = a + 1.7 * u; return [(r + 1.3 * (1 - u) ** 3) * Math.sin(b), high * u - .1, (r + 1.3 * (1 - u) ** 3) * Math.cos(b)] }), u => .13 - .06 * u).sides(5).steps(14) }))), once))
// #endregion

// #region signs
// What stands where nothing else would call (murmurs.js): a horn that has fallen from the shell, a stone with a hole, a ring of light in the wood, a rib, a flower as high as a house.
const horn = part('fallenhorn').shape(tube([[-.4, -1.2, 0], [0, .8, .1], [.5, 2.7, .1], [1.6, 4.3, -.1], [3.2, 5.1, -.3]], u => .95 * (1 - u) ** .8 + .04).ridges(9, .06, 6).sides(12).steps(22)).marks('stone').tint('foam').shade('range').fade('petal')
const MURMUR = {
  horn: () => horn, rib: () => firstrib.size(.52), holed: () => kit.ringstone({ height: 3 }), trumpet: () => kit.trumpet({ height: 4.6 }), lamp: () => kit.lamp({ height: 2.2 }), steam: () => null,
  ring: () => part('lightring').emit(plants.toadglow, aloft(Array.from({ length: 11 }, (_, i) => { const a = i / 11 * TAU, r = 1.9 + .25 * Math.sin(5 * a); return [r * Math.sin(a), 0, r * Math.cos(a), i * 67] }))),
}
// #endregion

// #region hiddenOf
const runOf = (world, key, test = () => true) => { const w = world.trails.all.findIndex(q => q.key === key); return w < 0 ? [] : world.trails.all[w].points.map((p, i, all) => { const a = all[Math.max(0, i - 1)], b = all[Math.min(all.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { ...p, y: p.y - world.options.water, i, ahead: [(b.x - a.x) / l, (b.z - a.z) / l] } }).filter(test) }
const beside = ({ x, y, z, ahead: [a, b] }, side, up = 0, on = 0) => [x - b * side + a * on, y + up, z + a * side + b * on]
export function hiddenOf(world) {
  let all = part('hidden'); const f = (x, z) => world.tables.height.at(x, z), rng = random('hidden' + world.seed), down = world.options.water, put = (thing, spots) => { if (spots.length) all = all.emit(thing, aloft(spots)) }, turnOf = p => Math.atan2(...p.ahead) * DEG, end = key => runOf(world, key).at(-1)
  // Over the ravines lie trunks, slabs and bones (relief.js).
  world.crossings.forEach(({ from, to, of }, i) => { const x = (from[0] + to[0]) / 2, z = (from[2] + to[2]) / 2; put(crossing([from, to].map(([a, b, c]) => [a - x, b, c - z]), { kind: kindOfCrossing(of), seed: i + 1 }), [[x, 0, z]]) })
  for (const { kind, at: [x, z], turn } of world.murmurs) { const thing = MURMUR[kind](); if (thing) put(thing, [[x, f(x, z) - .05, z, turn]]) }
  // The door in the wall of the second turn: a sill of stone that many have stepped on.
  if (end('column')) { const [d, k] = COLUMN.door, [x, y, z] = atLedge([d, k, 0]), [a, , b] = atLedge([d, k, -9.4]); put(part('sill').shape(stone({ width: 3.1, height: .7, depth: 6.4, cuts: 9, block: 7, soft: .04, seed: 77 }).steps(3)).marks('stone').tint('foam').shade('ridge').fade('petal'), [[a, y - .72 - down, b, d]]) }
  // Leaves in a row, one beside each stone.
  put(pads, runOf(world, 'pads', (p, i) => p.how === 'stones').filter((_, i) => i % 1 === 0).map((p, i) => [...beside(p, i % 2 ? .95 : -.95, -.0).map((v, k) => k === 1 ? .01 : v), rng(0, 360)]))
  // The great hollow cap.
  const cap = runOf(world, 'cap', p => p.inside === 'cap'); if (cap.length) { const [x, z] = cap[0].mid; put(hollowcap(), [[x, f(x, z), z, capTurn(cap[0])]]) }
  // Light in the caves: small caps that shine, at the foot of the walls. Cones hang where it drips.
  for (const w of world.trails.all) {
    if (w.kind !== 'hidden') continue; const P = runOf(world, w.key, p => p.how === 'cave' && p.own !== 'hall' && p.round && w.key !== 'crack'); if (P.length < 8) continue; const glow = [], hang = []
    P.forEach((p, i) => { if (i % 5 === 2) glow.push([...beside(p, (i % 2 ? 1 : -1) * p.round * .84, .02), rng(0, 360)]); if (w.key === 'dripping' && p.round > 1.4) for (let k = 0; k < p.round / 1.6; k++) { const s = rng(-.8, .8); hang.push([...beside(p, s * p.round, Math.min(p.high, 6) * (1 - .3 * s * s) + .35 * Math.max(0, p.round - 1.5), rng(-.5, .5)), rng(0, 360)]) } })
    put(plants.toadglow, glow); put(cones, hang)
  }
  // A lake below the ridge: where the cave behind the fall is widest, it goes past still water.
  const hollow = runOf(world, 'dripping', p => p.round > 4.6); if (hollow.length) { const p = hollow[hollow.length >> 1]; put(water(3.4), [[...beside(p, 3.1, .1)]]); put(plants.toadglow, [[...beside(p, 5, .15, 2), 40], [...beside(p, 5.2, .15, -1.6), 100], [...beside(p, 2.2, .12, 3.2), 160]]) }
  // Roots in front of the way up through the wall of the pit.
  const dark = runOf(world, 'chimney', p => p.under)[0]; if (dark) put(kit.curtain({ length: [1.6, 4] }), [-1.1, -.55, 0, .5, 1.05].map((s, i) => [...beside(dark, s, 4.3, -1.2 + .25 * (i % 2)), 40 * i]))
  // The flat stone on which the shadow ends at noon, and the window at the end, with strings for the wind.
  const noon = runOf(world, 'noon', p => p.dug || p.under); if (noon.length) { const p = noon[0], q = noon.at(-1); put(part('noonstone').shape(stone({ width: 3.8, height: .55, depth: 3, cuts: 9, block: 6, seed: 81 }).steps(3)).marks('stone').tint('foam').shade('slate').fade('moss'), [[...beside(p, -2.5, .1, .3), 24]]); put(strings({ wide: 2 * (q.round ?? 1.8), high: 3 }), [[...beside(q, 0, 0, -2.6), turnOf(q)]]) }
  // Green light in the eye of the skull, a spring below the dune, and what holds the hand there.
  const eye = runOf(world, 'eye'); if (eye.length) {
    const top = eye.reduce((a, b) => b.y > a.y ? b : a), wide = eye.filter(p => p.round > 3.6), last = wide[wide.length >> 1] ?? eye.at(-1), hand = world.finds.find(h => h.key === 'hand')
    put(part('eyelight').shape(orb({ size: .42, detail: 1 })).marks('skin').tint('mint').shade('mint').glow(1), [beside(top, .9, -.5, 1.3)]); put(plants.toadglow, [[...beside(top, 1.3, -1.2, 2.2), 0], [...beside(top, -.9, -1.6, 2.8), 90]]); put(water(2.5), [beside(last, -1.7, .1)]); put(plants.toadglow, [[...beside(last, 3.6, .1), 20], [...beside(last, -3.8, .1, 1.5), 130], [...beside(last, -3.4, .1, -2), 230]])
    if (hand) put(armroot({ high: 5.6 }), [[hand.at[0], last.y - .1, hand.at[1], hand.turn]])
  }
  // The three beginnings that one sees from the first dune: a rib in the surf, lamps that lead into the reeds, and a light in the crack at the foot of the shell.
  const land = world.places.find(p => p.key === 'landing'); if (land) { const [sx, sz] = land.place(...SURF); let q = [sx, sz]; for (let k = 0; k < 30 && f(...q) > -1; k++) q = [q[0] + land.out[0] * 1, q[1] + land.out[1] * 1]; put(firstrib.size(1.35), [[q[0], 0, q[1], Math.atan2(...land.out) * DEG - 62]]) }
  const ring = runOf(world, 'ring'), wet = ring.findIndex(p => p.how === 'boards' && world.region(p.x, p.z) === 'fen'); if (wet > 0) put(kit.lamp({ height: 1.9 }), Array.from({ length: 11 }, (_, i) => ring[wet - 32 + 9 * i]).filter(p => p && ['path', 'boards'].includes(p.how)).map((p, i) => [...beside(p, i % 2 ? 1.35 : -1.35).map((v, k) => k === 1 ? (p.how === 'boards' ? p.y - .05 : f(...beside(p, i % 2 ? 1.35 : -1.35).filter((_, k) => k !== 1))) : v), turnOf(p) + (i % 2 ? 180 : 0)]))
  const crack = runOf(world, 'crack', p => p.how === 'cave' && p.own !== 'hall'); if (crack.length) put(kit.lamp({ height: 1.5 }), [[...beside(crack[Math.min(6, crack.length - 1)], .95, .02), turnOf(crack[0])]])
  return all
}
const SURF = [-42, 2]
// What rises out of the cracks and flies over the water.
export function wispsAlong(world) {
  const out = [], from = (key, test, kind, up, more = {}) => { const p = runOf(world, key, test)[0]; if (p) out.push({ [kind]: [p.x, p.y + up, p.z], ...more }) }
  from('crack', p => p.under, 'specks', .4, { size: 1.5 }); from('dripping', p => p.under || p.how === 'cave', 'specks', .3, { size: .8 }); from('eye', p => p.how === 'stair' && p.y > 5, 'specks', 1, { size: .7, tint: 'mint' }); from('chimney', p => p.under, 'midges', 1.6)
  for (const { kind, at: [x, z] } of world.murmurs) { const y = world.tables.height.at(x, z); if (kind === 'ring') out.push({ specks: [x, y + .1, z] }); if (kind === 'steam') out.push({ smoke: [x, y, z], tint: 'foam' }); if (kind === 'holed') out.push({ glint: [x, y + 2.7, z] }) }
  const cap = runOf(world, 'cap').at(-1); if (cap) out.push({ midges: [cap.x, cap.y + 1.8, cap.z], size: 1.6 })
  return out
}
// #endregion
