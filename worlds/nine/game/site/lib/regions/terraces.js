// 4. The Village: thirty houses on ledges, alleys with steps, light behind paper. Nobody lives here any more.
import { biotope } from '../biotope.js'
import { called } from '../register.js'
import { SAYS, walled } from '../landmarks.js'
import { ground, living } from './built.js'
import { hold, lerp, luck, soft, wavy } from '../earth.js'
import { housed, housesOf, lastlight, villageOf } from '../village.js'
import { nearly } from '../nearly.js'
import { necksIn } from '../necks.js'
import { decksAt, wallsAt } from '../lookout.js'
import { lookoutIn, standOf } from '../climb.js'

// On night 1 u is west and v is north, both from [95, -115]. The ledges lie around a point near the river (EYE), like the seats of a theater, and look to the Heap. deep: from one wall to the next, high: how high a wall is.
// LANES: two alleys with steps go straight up through all of them, so many degrees to the east of north.
export const EYE = [43, -53], LEDGE = { from: 24, deep: 10.5, high: 3, foot: 8, many: 8 }, LANES = [[27, 1.35], [61, 1.35]]
const polar = (u, v, seed) => { const a = u - EYE[0], b = v - EYE[1]; return { d: Math.hypot(a, b) + 1.3 * wavy(u, v, 27, seed + 20), a: Math.atan2(-a, b) * 57.29578, far: Math.hypot(a, b) } }
// The height of a ledge, by its number.
export const ledgeY = k => LEDGE.foot + LEDGE.high * k
// The one that leans over the lane has a place of its own on the fourth ledge, so many degrees to the east of north.
const LISTENER = { k: 3, a: 44, at: [-.1, -8.3], turn: 136 }
// The land has a block inside of every house, a meter behind its walls, so that nobody comes in and no light shines through. In the one that somebody can enter it is lower than the floor of its room.
const INSIDE = 1
// The hut of whoever rings the bell. It stands beside it, above all roofs, and there is light in it, until somebody looks at it.
// Four houses stand in the same place on every night, each where one comes upon it by itself, so many degrees to the east of north (nearly.js). A door that breathes, in the first lane. Teeth, above the first steps. A door that opens, in the lane of the one that listens. And at the end of the second steps, where one looks for forty meters, the one with a window that one can look out of (lookout.js).
// own: null keeps a place empty: nobody has built in front of the one with the teeth.
const OWN = [{ own: 'paper', k: 1, a: 71, wide: 8.9 }, { own: null, k: 2, a: 69, wide: 8 }, { own: 'teeth', k: 3, a: 69, wide: 10.6 }, { own: 'slide', k: 3, a: 33, wide: 8 }, { own: 'window', k: 7, a: 27, wide: 8.9 }], radiusOf = k => LEDGE.from + k * LEDGE.deep + 6.4, taken = (k, mid, half) => OWN.some(o => o.k === k && Math.abs(mid - o.a) < half + (o.wide / 2 + .5) / radiusOf(k) * 57.29578)
const RINGER = { k: 7, u: 39.4, v: 51.9, y: 0, turn: 180, wide: 7, deep: 4.4, last: true }
// In from the wood on the second ledge, up the eastern alley, along the fourth, up the western one to the last, and along it, above all roofs, to the gorge. No house stands on it.
const ROUTE = [[-9, -60], [7.0, -49.2], [8.6, -41.8], [11.1, -35.3], [-6.8, -25.4], [-0.8, -16.2], [7.8, -7.9], [16.9, -1.8], [-1.9, 35.1], [15.7, 42.4], [34.4, 45.8], [51.6, 45.8], [75, 49]], off = (u, v) => { let d = 99; for (let i = 1; i < ROUTE.length; i++) { const [a, b] = [ROUTE[i - 1], ROUTE[i]], p = b[0] - a[0], q = b[1] - a[1], t = hold(((u - a[0]) * p + (v - a[1]) * q) / (p * p + q * q)); d = Math.min(d, Math.hypot(u - a[0] - t * p, v - a[1] - t * q)) } return d }
// Where a house stands. They crowd together on the lower ledges, and the upper ones are nearly empty: [{ k, u, v, y, turn, wide, deep }]. turn: its front looks down to the river. wide and deep: how much room it has. One of them leans over the alley. Which house stands there is written in village.js.
export function plots(seed) {
  const out = []; for (let k = 1; k < LEDGE.many; k++) { const r = LEDGE.from + k * LEDGE.deep + 6.4; let a = -9 + 7 * luck(k, 1, seed + 21); while (a < 78) {
    const wide = 7.6 + 3.4 * luck(k, Math.round(a), seed + 22), half = wide / 2 / r * 57.29578, mid = a + half, free = LANES.every(([b, w]) => Math.abs(mid - b) > half + (w + .7) / r * 57.29578) && !(k === LISTENER.k && Math.abs(mid - LISTENER.a) < half + 5); if (!free) { a += 1.5; continue } if (taken(k, mid, half)) { a += 1.5; continue } const T = mid / 57.29578; if (off(EYE[0] - r * Math.sin(T), EYE[1] + r * Math.cos(T)) < 4.3) { a += 1.5; continue }
    if (luck(k, Math.round(a), seed + 23) > (k < 5 ? .04 : mid < 40 ? 1 : k === 5 ? .1 : .5)) { const t = mid / 57.29578; out.push({ k, u: EYE[0] - r * Math.sin(t), v: EYE[1] + r * Math.cos(t), y: ledgeY(k), turn: 180 - mid, wide, deep: 6.2 }) } a += 2 * half + (.5 + 1.7 * luck(k, Math.round(a), seed + 24)) / r * 57.29578
  } }
  // Near the one that listens, and near those that are nearly somebody, all others are dark.
  const own = OWN.filter(o => o.own).map(({ own, k, a, wide }) => ({ k, u: EYE[0] - radiusOf(k) * Math.sin(a / 57.29578), v: EYE[1] + radiusOf(k) * Math.cos(a / 57.29578), y: ledgeY(k), turn: 180 - a, wide, deep: 6.2, own })), quiet = [LISTENER.at, ...own.map(o => [o.u, o.v])]
  return [...out.map(q => ({ ...q, dark: quiet.some(([u, v]) => Math.hypot(q.u - u, q.v - v) < 16) })), ...own, { ...RINGER, y: ledgeY(RINGER.k) }]
}
// How far is it from the walls of a house to the way?
plots.room = ({ u, v, turn, solid: [w, e] }) => { const t = turn / 57.29578, s = Math.sin(t), c = Math.cos(t); let least = 99; for (let i = 1; i < ROUTE.length; i++) { const [a, b] = [ROUTE[i - 1], ROUTE[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .6); for (let j = 0; j <= n; j++) { const p = lerp(a[0], b[0], j / n) - u, q = lerp(a[1], b[1], j / n) - v; least = Math.min(least, Math.hypot(Math.max(0, Math.abs(p * c - q * s) - w), Math.max(0, Math.abs(p * s + q * c) - e))) } } return least }
export const terraces = {
  key: 'terraces', title: called('terraces', 'districts').name, radius: 58, slot: 'northeast', built: true,
  says: called('terraces', 'districts').told,
  shape: 'roofs above roofs, and light behind paper', palette: living(), night: 'Ninety-Nine', paint: ['#636363', '#ffffff'],
  ground: ground('slabs', 'mat', { share: .3, size: 8 }), rock: .85, shore: 6, wild: .2,
  grows: [], lives: [],
  wonders: [
    { key: 'listener', ...SAYS.listener, at: LISTENER.at, turn: LISTENER.turn, high: 11, near: 20, room: 0, keep: 3, chapter: 8 },
    { key: 'bell', ...SAYS.bell, at: [48.5, 51.4], turn: 180, high: 8, near: 18, room: 5, keep: 5, chapter: 10 },
  ],
  views: [
    { key: 'alley', title: 'One lit window', from: [-4.2, -21.7], look: { at: [4, -9], up: 5.4 }, lens: 66, of: 'listener', one: { wonder: 'listener', up: 5.6, r: 2.4, says: 'one lit window in the house that leans over the lane' }, shape: 'two black roofs, and fog between them', frame: 'eaves on both sides', calm: [2, -14] },
    { key: 'roofs', title: 'Above the roofs', one: { world: [8, -78], up: 6, r: 6, says: 'white paper behind black roofs' }, from: [19.1, 42.8], look: { world: [4, 24, 0] }, lens: 58, shape: 'black roofs, one below the other, and behind them the Heap', frame: 'the edge of the ledge', calm: [30, -20] },
    { key: 'rope', title: 'The Bell', from: [45, 34], look: { wonder: 'bell', up: 3.6 }, lens: 60, one: { wonder: 'bell', up: 3.2, r: 2, says: 'a bell in the air, and nothing holds it' }, shape: 'a black roof on four legs, and a hut with a light', frame: 'nothing at all', calm: [38, 44] },
  ],
  route: ROUTE,
  spring: [34, -4],
  rhythm: [.5],
  // Hardly anything grows here: the ground is bare, and what stands on it stands alone.
  grow: () => biotope('Village'),
  // Which houses stand there, those who look over the roofs, a light that goes out, and those that are nearly somebody.
  stands: housed(plots), moves: (place, world) => [...lookoutIn(w => housesOf(plots, w), ROUTE[7], ROUTE[8])(place, world), ...necksIn(w => housesOf(plots, w))(place, world), ...lastlight(plots)(place, world), ...nearly(w => housesOf(plots, w))(place, world)],
  // On other nights ways keep away from the houses: [u, v, how far].
  posts: seed => villageOf(plots, seed).flatMap(q => { const t = q.turn / 57.29578, [w, d] = q.solid, n = Math.max(0, Math.ceil((w - d) / 2)); return Array.from({ length: 2 * n + 1 }, (_, i) => { const o = n ? (w - d) * (i - n) / n : 0; return [q.u + o * Math.cos(t), q.v - o * Math.sin(t), d + 1.5] }) }),
  solid: (place, world) => { const facing = Math.atan2(...place.out); return housesOf(plots, world).flatMap(q => q.own === 'window' ? wallsAt(standOf(q, place, world.options.water)) : walled(place.place(q.u, q.v), facing + q.turn / 57.29578, q.solid)) },
  // The stair and the floor of the one house that one can enter.
  decks: (place, world) => housesOf(plots, world).filter(q => q.own === 'window').flatMap(q => decksAt(standOf(q, place, world.options.water))),
  land({ seed }) {
    const homes = Array.from({ length: LEDGE.many + 1 }, () => []), open = []; for (const q of villageOf(plots, seed)) { const t = q.turn / 57.29578; const row = [q.u, q.v, Math.sin(t), Math.cos(t), ...q.solid]; if (q.own === 'window') open.push([...row, ledgeY(q.k)]); else homes[q.k].push(row) } homes[LISTENER.k].push([...LISTENER.at, Math.sin(LISTENER.turn / 57.29578), Math.cos(LISTENER.turn / 57.29578), 3, 3.2])
    return (u, v) => {
      const { d, a, far } = polar(u, v, seed), q = (d - LEDGE.from) / LEDGE.deep; if (q < 0) return Math.max(3, LEDGE.foot - .3 * (LEDGE.from - d))
      const k = Math.min(LEDGE.many, Math.floor(q)), f = q - k, soft_ = LEDGE.foot + LEDGE.high * .92 * Math.min(q, LEDGE.many + 1.5) , out = soft(4, 16, Math.max(-9 - a, a - 99)); let y = ledgeY(k); if (k >= LEDGE.many) y = ledgeY(k) + .3 * (d - LEDGE.from - LEDGE.many * LEDGE.deep)
      // In an alley the steps begin where the ledge is half over.
      for (const [b, w] of LANES) { const side = Math.abs(far * Math.sin((a - b) / 57.29578)); if (side < w && Math.abs(a - b) < 60 && k < LEDGE.many - 1) y = ledgeY(k) + LEDGE.high * hold((f - .44) / .56) }
      // The hill stays out of the house that one can enter: it ends below the floor of its room, a meter behind its back wall, and beside its stair.
      for (const [a_, b_, s_, c_, w, e, foot] of open) { const du = u - a_, dv = v - b_, x = du * c_ - dv * s_, z = du * s_ + dv * c_; if (Math.abs(x) < w + 1.6 && Math.abs(z) < e + 1) y = Math.min(y, foot + (x < .3 - w ? 0 : 1.6)); if (Math.abs(x) < w - INSIDE && Math.abs(z) < e - INSIDE) return foot + 1.6 }
      for (const [a_, b_, s_, c_, w, e] of homes[k]) { const du = u - a_, dv = v - b_; if (Math.abs(du * c_ - dv * s_) < w - INSIDE && Math.abs(du * s_ + dv * c_) < e - INSIDE) return ledgeY(k) + 2.5 }
      return lerp(y, soft_, out)
    }
  },
}
