// The last train from inside: one bench in yellow light, nine windows, and in each of them sits somebody from another district. One window is free. (nine/scenes/lastcar.js is the drawing.)
// They all look out, as everybody in the waiting room looks at the wall. Exactly one thing about each of them is wrong, and by now one knows them all: the arm, the neck, the hair, the ones who need no room, the one who is as tall as a hand, the one in slices, the one who has been folded. In the last window stands a satchel, and there is no child.
// From the platform the light is flat, and nothing is in it but them. Only whoever sits in it sees that it is a room. In the tunnel there is nothing to look at outside, so they look at whoever has got on.
//   CAR: its measures. y counts from the rails, x goes along the car, z toward the platform. windowAt(i): the middle of a window
//   roomOf(lit)     the room with everything in it that is no person. lit(i): does the light still burn at window i?
//   ridersIn(stage, world, car)     who sits there. car = { at(x, y, z): a point of the car in the valley, turn: in radians, lit }
import { aloft, live, part } from './core.js'
import { zigzag } from './faces.js'
import { WARPS } from './figure.js'
import { here } from './heap.js'
import { Joinery, lerp, oval } from './joinery.js'
import { FACE } from './necks.js'
import { headed } from './slide.js'
import { personOf, standingOn, turned } from './standing.js'

const hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))

// #region car
// long and wide: half of it. sill and top: where a window begins and ends. inner: the wall from inside. floor: under one's feet. seat: how high the bench is above it. sits: where somebody sits, from the middle of the car. eyes: how high they are then, above the floor.
export const CAR = { long: 7.7, wide: 1.34, sill: 2.19, top: 2.97, first: -5.24, pitch: 1.19, pane: .96, inner: 1.27, floor: 1.42, ceiling: 3.22, ridge: 3.48, seat: .44, sits: .78, eyes: 1.25 }
export const FREE = 4, MANY = 9, windowAt = i => CAR.first + CAR.pitch * i + CAR.pane / 2
// #endregion

// #region room
// One ninth of the room, with a window on either side. Everything is as yellow as the light, and only its edges are drawn.
const line = (h, a, b, w = .007) => h.beam('black', a, b, w)
const along = (h, y, z, w, l = CAR.pitch / 2) => line(h, [-l, y, z], [l, y, z], w)
function shellOf(h, kind, l) {          // floor and ceiling of a piece that is 2 l long
  const { inner: z, floor: F, ceiling: C, ridge: R } = CAR, m = .62; h.face(kind, [[-l, F, -z], [l, F, -z], [l, F, z], [-l, F, z]], [0, 1, 0]); h.face(kind, [[-l, R, -m], [l, R, -m], [l, R, m], [-l, R, m]], [0, -1, 0]); for (const s of [1, -1]) h.face(kind, [[-l, C, s * z], [l, C, s * z], [l, R, s * m], [-l, R, s * m]], [0, -1, -s])
}
const ninth = () => {
  const h = new Joinery(), { inner: z, wide: W, floor: F, sill: S, top: T, ceiling: C, ridge: R, seat, sits } = CAR, l = CAR.pitch / 2, p = CAR.pane / 2, K = 'gold'; shellOf(h, K, l)
  for (const s of [1, -1]) {
    const wall = (x0, x1, y0, y1) => h.face(K, [[x0, y0, s * z], [x1, y0, s * z], [x1, y1, s * z], [x0, y1, s * z]], [0, 0, -s]), o = s * (W - .012), i = s * z; wall(-l, l, F, S); wall(-l, l, T, C); wall(-l, -p, S, T); wall(p, l, S, T)
    h.face(K, [[-p, T, i], [p, T, i], [p, T, o], [-p, T, o]], [0, -1, 0]); for (const q of [-1, 1]) h.face(K, [[q * p, S, i], [q * p, T, i], [q * p, T, o], [q * p, S, o]], [-q, 0, 0])
    // The ledge, on which one can lay an arm, or stand if one is small enough.
    const e = s * (z - .17); h.box(K, [-l, S - .028, Math.min(e, o)], [l, S, Math.max(e, o)]); for (const y of [S - .028, S]) along(h, y, e, .005); line(h, [-p, T, i], [p, T, i], .006); for (const q of [-1, 1]) line(h, [q * p, S, i], [q * p, T, i], .006); line(h, [-p, T, o], [p, T, o], .005); for (const q of [-1, 1]) line(h, [q * p, S, o], [q * p, T, o], .005); line(h, [-p, S, o], [p, S, o], .005)
    // The bench, and where the walls end.
    const a = s * (sits - .36), b = s * (sits + .07), y1 = F + seat; h.box(K, [-l, y1 - .045, Math.min(a, b)], [l, y1, Math.max(a, b)]); for (const v of [a, b]) for (const y of [y1 - .045, y1]) along(h, y, v, .006); for (const v of [a + s * .05, b - s * .05]) h.beam('black', [0, F, v], [0, y1 - .045, v], .026)
    along(h, F, i, .006); along(h, C, i, .006); along(h, R, s * .62, .006)
  }
  return h
}
// Where the doors are. Nobody sits there.
const porch = () => {
  const h = new Joinery(), { long: L, inner: z, floor: F, ceiling: C, ridge: R } = CAR, a = windowAt(MANY - 1) + CAR.pitch / 2, b = L - .10, l = (b - a) / 2, m = (a + b) / 2, K = 'gold'; h.at({ at: [m, 0, 0] }, h => {
    shellOf(h, K, l); for (const s of [1, -1]) { h.face(K, [[-l, F, s * z], [l, F, s * z], [l, C, s * z], [-l, C, s * z]], [0, 0, -s]); along(h, F, s * z, .006, l); along(h, C, s * z, .006, l); along(h, R, s * .62, .006, l); for (const x of [-.52, 0, .52]) line(h, [x, F, s * (z - .004)], [x, C - .1, s * (z - .004)], .006); line(h, [-.52, C - .1, s * (z - .004)], [.52, C - .1, s * (z - .004)], .006) }
    const P = [[-z, F], [z, F], [z, C], [.62, R], [-.62, R], [-z, C]]; for (let i = 1; i < 5; i++) h.face(K, [P[0], P[i], P[i + 1]].map(([x, y]) => [l, y, x]), [-1, 0, 0]); P.forEach((p, i) => { const q = P[(i + 1) % 6]; line(h, [l - .004, p[1], p[0]], [l - .004, q[1], q[0]], .007) })
    for (const x of [-.40, .40]) line(h, [l - .006, F, x], [l - .006, C - .12, x], .007); line(h, [l - .006, C - .12, -.40], [l - .006, C - .12, .40], .007)
  }); return h
}
// The same room when its light is out: there is nothing there, and no window either.
const shut = l => { const h = new Joinery(), { inner: z, floor: F, ridge: R } = CAR, d = z - .19, K = 'black'; for (const s of [1, -1]) h.face(K, [[-l, F, s * d], [l, F, s * d], [l, R - .02, s * d], [-l, R - .02, s * d]], [0, 0, -s]); h.face(K, [[-l, F + .5, -d], [l, F + .5, -d], [l, F + .5, d], [-l, F + .5, d]], [0, 1, 0]); h.face(K, [[-l, C_(), -d], [l, C_(), -d], [l, C_(), d], [-l, C_(), d]], [0, -1, 0]); return h }, C_ = () => CAR.ceiling - .04
// Rings to hold on to, on one rod behind the bench.
const RING = { z: .24, y: 3.06, long: .20, r: .058 }
const ringOf = (h, x, y, z, { long, r } = RING) => { h.beam('black', [x, y, z], [x, y - long, z], .012); h.pipe('black', Array.from({ length: 33 }, (_, i) => { const a = i / 32 * 2 * Math.PI; return [x + r * Math.sin(a), y - long - r + r * Math.cos(a), z] }), .007, 6, false) }
const ringWork = () => { const h = new Joinery(), l = CAR.pitch / 2; h.beam('black', [-l, RING.y, RING.z], [l, RING.y, RING.z], .018); for (const x of [-.30, .30]) ringOf(h, x, RING.y, RING.z); return h }
// #endregion

// #region things
// What belongs to those who sit there: the ring that the arm holds on to, three windows farther. All the hair of the third one. And a satchel on the ledge, out of which it comes, long and combed.
const HAND = { x: 3.87, y: 1.50, z: -.25 }
const strap = () => { const h = new Joinery(), x = windowAt(0) + HAND.x, z = CAR.sits + HAND.z, y = CAR.floor + HAND.y + .10; ringOf(h, x, 3.40, z, { long: 3.40 - y, r: .062 }); return h }
// How wide and how deep all of it is at height y: round above, and below as wide as somebody who sits.
const HAIR = { top: 1.505, bow: .27, wide: .465, deep: .155 }, hairAt = y => { const t = hold((HAIR.top - y) / HAIR.bow), k = Math.max(.03, 1 - (1 - t) ** 2.3) ** .5, low = hold((1.2 - y) / 1.2); return [HAIR.wide * k + .025 * low, HAIR.deep * k ** .8 + .035 * low] }
// back: all of it lies behind her face. If it goes through her face, her eyes are gone, and what one sees is a skull.
const haystack = () => {
  const h = new Joinery(), back = -.222, rows = [0, .004, .014, .03, .052, .08, .115, .155, .20, .25, .32, .5, .8, 1.15, 1.485].map(v => HAIR.top - v), onto = (x, y) => { const [w, d] = hairAt(y), k = Math.max(0, 1 - Math.min(1, Math.abs(x) / w) ** 3) ** (1 / 3); return [x, y, back + d * k + .004] }; h.loft('black', rows.reverse().map(y => { const [w, d] = hairAt(y); return oval(36, w, d, 0, y, back, 3) }), { top: true })
  // Two locks meet under her chin, so one sees her face and nothing else of her. They must not cover her mouth, or it is a skull.
  h.loft('black', [[.915, .03], [.97, .085], [1.04, .098], [1.082, .078], [1.100, .03]].map(([y, w]) => oval(14, w, .05, 0, y, .055, 2)), { top: true })
  // Parted in the middle and combed to both sides: every line of light begins at the parting, goes over the crown in a bow and then straight down.
  for (const s of [1, -1]) for (let k = 0; k < 7; k++) { const X = .115 + .053 * k, H = .20 + .012 * k, from = (k % 2 ? 23 : 12) * Math.PI / 180, end = .86 - .055 * ((k * 3) % 5), P = []; for (let i = 0; i <= 14; i++) { const a = from + (Math.PI / 2 - from) * i / 14; P.push(onto(s * X * Math.sin(a), HAIR.top - .008 - H * (1 - Math.cos(a)))) } const y0 = P.at(-1)[1]; for (let i = 1; i <= 5; i++) P.push(onto(s * (X + .004 * i), lerp(y0, end, i / 5))); h.pipe('bone', P, .0026, 5, false) } return h
}
const satchel = () => {
  const h = new Joinery(), y = CAR.sill, z = CAR.inner - .02, w = .165, a = z - .105, b = z + .045; h.box('black', [-w, y, a], [w, y + .315, b]); h.box('black', [-w - .008, y + .165, b], [w + .008, y + .325, b + .012]); for (const [p, q] of [[[-w - .008, .165], [w + .008, .165]], [[-w - .008, .165], [-w - .008, .325]], [[w + .008, .165], [w + .008, .325]]]) h.beam('bone', [p[0], y + p[1], b + .014], [q[0], y + q[1], b + .014], .005)
  h.pipe('black', [[-.07, y + .32, z - .03], [-.055, y + .375, z - .03], [.055, y + .375, z - .03], [.07, y + .32, z - .03]], .010, 6); for (const x of [-.09, .09]) h.beam('bone', [x, y + .165, b + .014], [x, y + .125, b + .010], .012)
  // Out of it comes hair, over the ledge and down along the wall, as far as the floor.
  for (let i = 0; i < 34; i++) { const t = (i + .5) / 34, x = lerp(-.15, .15, t), o = .012 * Math.sin(5.3 * i), out = lerp(.02, .30, t), P = [[x, y + .17, b + .004], [x + .12 * out, y + .10, b + .012], [x + .55 * out, y + .022, b - .01 + o], [x + out, y + .008, z - .06 + o], [x + 1.12 * out, y + .004, z - .165], [x + 1.16 * out, y - .10, z - .186 + .4 * o], [x + 1.18 * out + o, y - .45, z - .17], [x + 1.24 * out - o, y - .765, z - .16 - .1 * t]]; h.pipe('black', P, .0036 + .0012 * Math.sin(9 * i), 4, false) } return h
}
// The one who has been folded sits on the suitcase in which he has come.
const CASE = { wide: .37, high: .17, deep: .17 }
const suitcase = () => { const h = new Joinery(), { wide: w, high: k, deep: d } = CASE; h.box('gold', [-w, 0, -d], [w, k, d]); for (const z of [-d, d]) { for (const y of [0, k * .62, k]) h.beam('black', [-w, y, z], [w, y, z], .007); for (const x of [-w, w]) h.beam('black', [x, 0, z], [x, k, z], .007); for (const x of [-.22, .22]) h.beam('black', [x, k * .50, z * 1.02], [x, k * .74, z * 1.02], .022) } for (const x of [-w, w]) for (const y of [0, k * .62, k]) h.beam('black', [x, y, -d], [x, y, d], .007); return h }
const once = new Map(), thing = (name, work) => { if (!once.has(name)) once.set(name, work().made(name)); return once.get(name) }
export function roomOf(lit) {
  const places = aloft(Array.from({ length: MANY }, (_, i) => [windowAt(i), 0, 0])), on = i => lit(i) ? 1 : .0001, all = part('carriage')
  return all.emit(part('one ninth of it').emit(thing('ninth', ninth), here).emit(thing('rings', ringWork), here).size(live(({ i }) => on(i))), places).emit(part('without light').emit(thing('shut', () => shut(CAR.pitch / 2 + .002)), here).size(live(({ i }) => lit(i) ? .0001 : 1)), places)
    .emit(part('at the doors').emit(thing('porch', porch), here).size(live(({ i }) => on(i * (MANY - 1)))), aloft([[0, 0, 0, 180], [0, 0, 0, 0]])).emit(part('strap').emit(thing('strap', strap), here).size(live(() => on(0) * on(3))), here)
}
// They come and go with the people. shows(i): is somebody there?
export const thingsOf = shows => part('what belongs to them').emit(part('all her hair').emit(thing('haystack', haystack), here).size(live(() => shows(2) ? 1 : .0001)), aloft([[windowAt(2), CAR.floor, CAR.sits]])).emit(part('a satchel').emit(thing('satchel', satchel), here).size(live(() => shows(8) ? 1 : .0001)), aloft([[windowAt(8) - .06, 0, 0]])).emit(part('a suitcase').emit(thing('suitcase', suitcase), here).size(live(() => shows(7) ? 1 : .0001)), aloft([[windowAt(7), CAR.floor + CAR.seat, CAR.sits - .10]]))
// #endregion

// #region riders
// Everybody sits with his knees to the wall and his hands in his lap. SLICES: how far each slice has slipped to the side, like papers in a pile. Above the collar nobody is cut.
const sits = (more = {}) => ({ hips: [0, CAR.seat + .13, -.13], feet: [[.09, 0, .28, 6], [-.09, 0, .26, -6]], hands: [[.14, .67, .19], [-.14, .67, .19]], ...more }), face = (how = {}) => ({ ...FACE, ...how })
const SLICES = [0, .03, -.04, .05, -.05, .06, -.05, .07, -.075, .085, -.07, .09, -.055], sliced = WARPS.sliced(.084, i => { const k = Math.min(i, SLICES.length - 1); return [SLICES[k], .8 * SLICES[(k + 5) % SLICES.length]] }), collar = 1.092
const FOLDED = { knees: 3, elbows: 1, bends: { leg: zigzag, arm: zigzag }, shoes: 'sock' }
export const WHO = [
  // It holds on to a ring three windows farther. The others have got used to it.
  { i: 0, m: { wear: 'coat', high: 1.72, arm: ({ side, usual }) => side > 0 ? 3.80 : usual, seed: 3, face: face({ seed: 11 }) }, pose: sits({ hands: [{ at: [HAND.x, HAND.y, HAND.z], points: [.35, .75, .1], back: [.2, .2, -1], curl: .82, elbow: [0, .1, -1] }, [-.14, .67, .19]] }) },
  { i: 1, leans: -.30, m: { wear: 'coat', trunk: .28, neck: .53, seed: 8, face: face({ hair: 'knot', nose: .7, old: .04, smile: .1, seed: 8 }) }, pose: sits(), most: 1.4 },
  { i: 2, m: { wear: 'coat', seed: 12, face: face({ hair: 'long', hang: .5, nose: .8, old: 0, smile: .06, seed: 23 }) }, pose: sits(), most: .22 },
  // Seven of them, and they have paid for one.
  { i: 3, many: 7, thin: .78, most: 1.5, m: { wear: 'coat', seed: 30, face: face({ old: .10, brows: .4, seed: 4 }) }, pose: sits() },
  { i: 5, size: .152, y: CAR.sill - CAR.floor, z: CAR.inner - .075, m: { wear: 'coat', hat: 'cap', seed: 6, face: face({ old: .22, brows: .45, seed: 21 }) }, pose: { weight: .4 }, most: 1.9 },
  { i: 6, leans: .05, most: 1.5, m: { wear: 'coat', seed: 9, warp: p => p[1] < collar ? sliced(p) : p, face: face({ old: .12, seed: 25 }) }, pose: sits() },
  { i: 7, leans: .26, y: CAR.seat + CASE.high, z: CAR.sits - .06, m: { ...FOLDED, wear: 'coat', seed: 8, face: face({ hair: 'knot', nose: .7, old: .30, open: .85, seed: 34 }) }, pose: { hips: [0, .10, -.09], chest: [0, .46, -.05], crown: [0, .84, 0], belly: [0, 0, 1], feet: [[.27, .58, .06, 0, -80], [-.27, .58, .06, 0, -80]], knees: [[1, .1, .5], [-1, .1, .5]], hands: [1, -1].map(q => ({ at: [q * .10, .16, .20], points: [-q * .8, -.1, .5], back: [0, 1, .5], curl: .3 })) } },
]
const known = new Map(); export const personOfRider = (i, m, pose) => { if (!known.has(i)) known.set(i, personOf({ ...m, plain: false }, { pose, more: headed(m.face) })); return known.get(i) }
// The two who sit beside the free window look at whoever stands before it. The others do it only in the tunnel, and then all of them: they bend forward, because they cannot see past each other. leans: how far.
function looks(world, car, { i, most = 1.25, leans = 0 }) {
  let yaw = 0, nod = 0, lean = 0; return (q, now) => {
    const { guest: g, dt } = now, R = world.now.ride, dark = !!R?.inside, near = !R && Math.abs(i - FREE) === 1 && Math.hypot(g.x - q.x, g.z - q.z) < 3.3, s = .78 * q.size * Math.sin(lean), x = q.x + s * Math.sin(q.turn), z = q.z + s * Math.cos(q.turn); let to = .10 * Math.sin(2.3 * i + .23 * now.t), down = .03 * Math.sin(1.7 * i + .31 * now.t), far = 0
    if (dark || near) { to = hold(turned(Math.atan2(g.x - x, g.z - z) - q.turn), -most, most); down = hold(-Math.atan2(g.y - q.y - 1.25 * q.size, Math.max(.4, Math.hypot(g.x - x, g.z - z))), -.7, .5); if (dark) far = leans } else if (most < .3) to *= .5
    // One after the other: whoever sits nearer notices it first.
    const late = .5 + .34 * Math.abs(i - FREE); if (dark && R.phase === 'tunnel') { if (R.since < late) { to = 0; down = 0 } if (R.since < late + .5) far = 0 } const k = (now.fresh ? 1e3 : dt); yaw += (to - yaw) * (1 - Math.exp(-2.3 * k)); nod += (down - nod) * (1 - Math.exp(-2.3 * k)); lean += (far - lean) * (1 - Math.exp(-1.9 * k)); Object.assign(q, { yaw, nod, lean, tilt: .55 * lean * Math.sin(yaw) })
  }
}
// The seven who need no room bend forward like a hand of cards that somebody opens.
const FAN = k => .05 + .155 * (3 - k)
export const ridersIn = (stage, world, car) => WHO.map(({ i, m, pose, many = 1, thin = 0, size = 1, y = 0, z = CAR.sits, most, leans }) => {
  const each = Array.from({ length: many }, (_, k) => looks(world, car, { i, most, leans: many > 1 ? FAN(k - (many - 1) / 2) * .62 : leans })), all = standingOn(stage, Array.from({ length: many }, () => [0, 0, 0, 0, 0]), { person: personOfRider(i, m, pose), name: `rides ${i + 1}`, near: 8, middle: 26, far: 200, solid: false, does(q, now) {
    if (!car.shows(i)) { q.size = 0; return } const k = many > 1 ? q.i - (many - 1) / 2 : 0; [q.x, q.y, q.z] = car.at(windowAt(i) + .122 * k, CAR.floor + y, z + .012 * k * (many > 1)); q.turn = car.turn; q.size = size; q.thin = thin; each[q.i](q, now)
  } }); return all
})
// #endregion
