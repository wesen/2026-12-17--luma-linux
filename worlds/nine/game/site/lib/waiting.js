// Whoever waits at the Last Stop has his head on the wrong way round. That is all that is wrong with him. (nine/scenes/halt.js is the drawing.)
// The waiting room is white and has no fourth wall. Six people sit in it on one board, quite ordinary ones, with their hands on their knees, and all of them face the wall. So from the platform one sees six backs: a seam, half a belt, two buttons. And above each back is a face, and it looks at whoever comes along.
// As long as nobody is near they look at the train. When it leaves, six heads go with it, and then they come back, one after the other.
// On the wide wall between the fields somebody waits under an umbrella, with his back to the halt. From behind he looks at one. When one has gone past him and turns around, there are the buttons of a coat, a collar, and hair.
// The fourth place on the board is free. Whoever stands still in it stays there. He is the only one of them who has no face, because one's own is the one that one does not know. When one looks at him he looks back, and when one turns away he looks at the wall.
//   waitingIn(place, world)     for the moves of the district (regions/landing.js). The room itself is in waitroom.js. solidRoom(place): its walls, for feet. floorOf(to): its floor
import { part } from './core.js'
import { here } from './heap.js'
import { Joinery } from './joinery.js'
import { FACE } from './necks.js'
import { openUmbrella } from './onething.js'
import { waits } from './regions/landing.js'
import { headed } from './slide.js'
import { personOf, standingOn, turned } from './standing.js'
import { looksLike, staysAt } from './stays.js'
import { keeper } from './tenants.js'
import { axisOf } from './valley.js'
import { lastStop, placeAt, ROOM, waitingRoom } from './waitroom.js'

const hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), DEG = 180 / Math.PI

// #region people
// seam: from behind one has to see at once that this is a back.
const face = (how = {}) => ({ ...FACE, ...how }), SEAM = { seam: true }
// i: which of them, so that no two hold themselves quite the same way.
const sits = (high = 1.7, i = 0) => { const k = high / 1.7, small = k < .85; return { hips: [0, ROOM.seat - .005 + .135 * k, small ? -.08 : -.13], lean: [2 + (i * 3) % 5, 1.6 * Math.sin(2.4 * i)], feet: small ? [[.07, 0, .27, 4], [-.07, 0, .25, -4]] : [[.09, 0, .36, 6], [-.09, 0, .34, -6]], hands: small ? [[.06, .60, .15], [-.06, .60, .15]] : [[.14, .67, .21], [-.14, .67, .21]] } }
// By their places on the board. The fourth one is free. eyes: how high they are when he sits.
const WHO = [
  { i: 0, m: { wear: 'coat', cut: SEAM, high: 1.72, face: face({ seed: 11 }) } },
  { i: 1, m: { wear: 'coat', cut: SEAM, high: 1.62, face: face({ hair: 'knot', nose: .7, old: .04, smile: .1, seed: 8 }) } },
  { i: 2, m: { wear: 'uniform', cut: SEAM, high: 1.76, hat: 'cap', face: face({ old: .22, brows: .45, seed: 4 }) } },
  { i: 4, m: { wear: 'coat', cut: SEAM, high: 1.66, face: face({ old: .34, brows: .5, seed: 21 }) } },
  { i: 5, m: { wear: 'coat', cut: SEAM, high: 1.58, face: face({ hair: 'knot', nose: .78, old: .30, seed: 25 }) } },
  { i: 6, m: { wear: 'coat', cut: SEAM, high: 1.15, head: .200, face: face({ open: .92, nose: .55, old: 0, brows: .22, seed: 34 }) } },
]
// He holds the umbrella with one hand, close to his shoulder.
const HOLDS = { weight: .25, hands: [{ at: [.20, 1.20, .24], points: [-.9, .15, .3], back: [.5, 0, .9], grip: .012, elbow: [.4, -1, -.1] }] }, WAITS = { wear: 'coat', cut: SEAM, high: 1.74, face: face({ open: .8, seed: 5 }) }
const known = new Map(), personFor = (key, m, pose) => { if (!known.has(key)) known.set(key, personOf({ seed: 40, ...m, plain: false }, { pose, more: headed(m.face) })); return known.get(key) }
// #endregion

// #region looking
// The head of everybody here looks backwards, and from there it goes to the left and to the right, as far as necks go. It never comes round to the front.
// near: from so close he looks at the visitor. most: so far to the side. late: how slow he is, from 0 to 1. Whoever sits looks at the train as long as nobody is there, and goes with it when it leaves.
const MOST = 1.72
export function backwards(world, { near = 15, late = 0, high = 1.6, train = true, idle = 0 } = {}) {
  let off = 0, nod = 0; return (q, now) => {
    const { guest: g, dt } = now, T = world.now?.train, side = (x, z) => turned(Math.atan2(x - q.x, z - q.z) - q.turn - Math.PI), d = Math.hypot(g.x - q.x, g.z - q.z), a = side(g.x, g.z); let to = idle, down = 0
    if (train && T?.here && T.at && T.v > .3 && T.x < 34 + 14 * late) to = side(...T.at)
    // Whoever is in front of him is behind his head. So he does not see him.
    else if (d < near && Math.abs(a) < 2.5) { to = a; down = -Math.atan2(g.y - q.y - high, Math.max(.4, d)) }
    const k = now.fresh ? 1 : 1 - Math.exp(-(2.6 - 1.1 * late) * dt), most = now.fresh ? 9 : 1.9 * dt; off += hold((hold(to, -MOST, MOST) - off) * k, -most, most); nod += hold((hold(down, -.5, .5) - nod) * k, -most, most); q.yaw = Math.PI + off; q.nod = nod
  }
}
// #endregion

// #region roof
// It does not rain in there. Whoever is near sees that (dark.dry, ninetynine.js).
const roofed = (world, { at, facing: turn, y }) => { const { wide: W, back: B, front: F, high: H } = ROOM, m = (B + F) / 2, dry = { at: [at[0] + m * Math.sin(turn), at[1] + m * Math.cos(turn)], turn, half: [W + .1, (F - B) / 2 + .1], y: [y - .3, y + H] }; return { t: { tend() {} }, who: [], tend(_, now) { const { guest: g } = now, dark = world.now?.dark; if (dark && !world.now.ride && (dark.dry === dry || Math.hypot(g.x - at[0], g.z - at[1]) < 26)) dark.dry = Math.hypot(g.x - at[0], g.z - at[1]) < 26 ? dry : null; return {} } } }
// #endregion

// His own piece of the board, for when one meets him somewhere else (farewell.js).
let place_ = null; const ownPlace = () => place_ ??= (() => { const h = new Joinery(), S = ROOM.seat, w = .34, z0 = -.27, z1 = .13, line = (a, b, t = .012) => h.beam('black', a, b, t); h.box('bone', [-w, S - .04, z0], [w, S, z1]); for (const v of [S - .04, S]) { for (const z of [z0, z1]) line([-w, v, z], [w, v, z]); for (const x of [-w, w]) line([x, v, z0], [x, v, z1]) } for (const x of [-w + .05, w - .05]) for (const z of [z0 + .05, z1 - .05]) line([x, 0, z], [x, S - .04, z], .024); return h.made('his own place') })()

const LOOKS = looksLike('landing', () => ({ pose: sits(), size: high => hold(high / 1.6, .88, 1.12), measure: { cut: SEAM }, thing: ownPlace }))

// #region here
// Where everything stands on this night: y above the water, and angles in radians. Whoever sits looks at the wall, away from the train. The one with the umbrella stands on the wide wall, and has turned his back to the train.
export function layOf(place, world) {
  const H = world.tables.height, [u, v] = ROOM.at, facing = Math.atan2(...place.out), at = (x, z) => place.place(u + x, v + z), y = H.at(...at(0, ROOM.front + 1.6)), [c, d] = axisOf(place).from, [p, q] = waits(place)
  return { facing, turn: facing + Math.PI, y, at: at(0, 0), seat: i => { const [x, z] = at(placeAt(i), 0); return [x, y, z] }, sign: place.place(-11.5, -4.75), under: [p, H.at(p, q), q], away: Math.atan2(-c, -d) }
}
export const whoSits = (stage, world, lay) => WHO.map(({ i, m }) => standingOn(stage, [[...lay.seat(i), lay.turn * DEG]], { person: personFor(`waits ${i}`, m, sits(m.high, i)), name: `waits ${i}`, near: 7, middle: 20, far: 260, does: backwards(world, { late: ((i * 5) % 7) / 6, idle: .16 * Math.sin(3 * i + 1), high: ROOM.seat + .49 * m.high }) }))
export const whoWaits = (stage, world, lay) => [standingOn(stage, [[...lay.under, lay.away * DEG]], { person: personFor('who waits', WAITS, HOLDS), name: 'who waits', near: 8, middle: 30, far: 320, does: backwards(world, { near: 70, train: false, high: 1.6 }) })]
export function waitingIn(place, world) {
  const lay = layOf(place, world), sea = world.options.water, turn = lay.facing * DEG, H = world.tables.height, [p, up, q] = lay.under, [x, , z] = lay.seat(ROOM.free)
  return [
    { key: 'waiting room', at: lay.at, y: lay.y + sea, turn, part: waitingRoom() },
    { key: 'sign of the last stop', at: lay.sign, y: H.at(...lay.sign) + sea, turn, part: lastStop() },
    { key: 'who sits there', at: lay.at, y: lay.y + sea, turn: 0, part: keeper('who sits there', stage => [roofed(world, lay), ...whoSits(stage, world, lay)], world) },
    { key: 'who waits', at: [p, q], y: up + sea, turn: 0, part: keeper('who waits', stage => whoWaits(stage, world, lay), world) },
    { key: 'his umbrella', at: [p, q], y: up + sea, turn: lay.away * DEG, part: part('his umbrella').emit(openUmbrella(), here) },
    { ...staysAt(world, { key: 'landing', at: [x, z], y: lay.y, facing: lay.turn, wrong: Math.PI, wide: .56, ...LOOKS() }), y: lay.y + sea },
  ]
}
// Its walls, for feet: [x, z, how thick]. The side to the platform is open, and between two who sit there is room for one more.
export function solidRoom(place) {
  const { at: [u, v], wide: W, back: B, front: F } = ROOM, out = [], put = (x, z, r) => out.push([...place.place(u + x, v + z), r]); for (let x = -W; x <= W + .01; x += W / 7) put(x, B - .20, .24); for (const q of [-1, 1]) for (let z = B; z < F - .2; z += .3) put(q * (W + .14), z, .18); return [...out, [...waits(place), .3]]
}
// Its floor, for feet (edgeOf in regions/landing.js): from one side to the other, a little farther than the platform begins.
export const floorOf = to => { const { wide: W, back: B, front: F } = ROOM; return { from: to(-W, (B + F + .3) / 2), to: to(W, (B + F + .3) / 2), wide: F + .3 - B, on: 'wood', how: 'boards' } }
// #endregion
