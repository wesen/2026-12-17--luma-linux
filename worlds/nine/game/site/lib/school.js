// The School: a long black house with two rows of windows, one corridor, and a clock that stands at ten past two.
//   school()        all of it, as one sees it from the yard. Its front lies in the plane z = 0 and looks along z, the door is in its middle, and the ground is at height 0. What one meets inside is in corridor.js
//   WALLS           what nobody walks through, as [x, z, radius]. The corridor is free, and one gets into it through the door
//   again(x, z)     the corridor comes back to where it began: whoever goes on in it for 22 meters stands at the door again. Gives [dx, dz], or null (wander.js, luma/visits.js)
//   rounds()        how often that has happened since he has come in: to the north it counts up, and to the south down
//   endless()       is it like that now? By the light of a lantern, and in the morning, the corridor has two ends, like every other corridor
// In the dark the corridor is longer than the house. Everything in it comes back every 22 meters, so nobody can see where he has been moved.
import { part, point } from './core.js'
import { cast } from './cast.js'
import { LOOKS } from './wares.js'
import { shared } from './wake.js'
import { Draft, lerp, hold, sin, cos, once } from './solids.js'

// #region measures
// All in meters. BAY: from one window to the next. EVERY: after so many meters everything in the corridor comes again. HALL: from its wall on the side of the yard to the wall of the classrooms. DOOR: half as wide as the way in, and how high it is above the floor. It is narrow, so nobody who is far down the corridor sees through it.
export const HALF = 28, DEEP = 11, FLOOR = .6, BAY = 2.75, EVERY = 22, HALL = [-.45, -3.05], CEILING = 3.15, DOOR = { half: .65, high: 2.1 }, END = EVERY - DOOR.half - .3          // END: by lantern a wall stands there, on both sides
const X = i => -27.5 + BAY * i, SILL = 1.5, TOP = 2.95, UPPER = [4.25, 5.7], EAVE = 6.4, RIDGE = 9.5, LIT = 13, kept = new Map(), made = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key) }, invert = m => { const t = [m[12], m[13], m[14]], d = k => -(m[4 * k] * t[0] + m[4 * k + 1] * t[1] + m[4 * k + 2] * t[2]); return [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, d(0), d(1), d(2), 1] }          // for a frame that is only turned and moved
// #endregion

// ---------------------------------------------------------------- from outside

// #region front
// A window: a frame, a post in its middle, and on both sides of it three panes above each other.
const sash = (h, kind, x0, x1, y0, y1, z, bar = .034) => { const m = (x0 + x1) / 2; h.box(kind, [x0 - .05, y0 - .06, z - .03], [x1 + .05, y0, z + .05]).box(kind, [x0 - .05, y1, z - .03], [x1 + .05, y1 + .05, z + .03]); for (const [a, w] of [[x0, .05], [m - .035, .07], [x1 - .05, .05]]) h.box(kind, [a, y0, z - .03], [a + w, y1, z + .03]); for (const [a, b] of [[x0, m], [m, x1]]) { const c = (a + b) / 2; h.box(kind, [c - bar / 2, y0, z - .012], [c + bar / 2, y1, z + .012]); for (const k of [1, 2]) h.box(kind, [a, lerp(y0, y1, k / 3) - bar / 2, z - .012], [b, lerp(y0, y1, k / 3) + bar / 2, z + .012]) } }
const front = h => {
  // Boards below and above the windows, and a post between them. The door takes two bays in the middle. The panes below are blank: nobody sees through them, neither from here nor from the corridor.
  for (const [a, b] of [[-HALF, -1.3], [1.3, HALF]]) { h.box('clay', [a, 0, -.5], [b, .42, -.02]); h.box('dark', [a, .42, -.4], [b, SILL - .06, -.12]) } h.box('dark', [-HALF, TOP + .05, -.4], [HALF, UPPER[0] - .06, -.12]); h.box('dark', [-HALF, UPPER[1] + .05, -.4], [HALF, EAVE, -.12])
  for (let i = 0; i <= 20; i++) { const x = hold(X(i), -HALF + .06, HALF - .06), door = Math.abs(x) < .1; h.box('dark', [x - .28, door ? TOP - .2 : SILL - .06, -.38], [x + .28, UPPER[1] + .05, -.14]); h.box('dark', [x - .07, door ? TOP : .42, -.14], [x + .07, EAVE, -.05]) }
  for (let i = 0; i < 20; i++) { const a = X(i) + .28, b = X(i + 1) - .28; if (i !== 9 && i !== 10) { sash(h, 'wood', a, b, SILL, TOP, -.22); h.quad('pure', [a, SILL, -.30], [b, SILL, -.30], [b, TOP, -.30], [a, TOP, -.30]) } else { const [p, q] = i === 9 ? [a, -1.3] : [1.3, b]; h.box('dark', [p, SILL - .06, -.4], [q, TOP + .05, -.12]) } h.quad(i === LIT ? 'light' : 'hole', [a, UPPER[0], -.30], [b, UPPER[0], -.30], [b, UPPER[1], -.30], [a, UPPER[1], -.30]); sash(h, i === LIT ? 'dark' : 'wood', a, b, ...UPPER, -.22) }
}
// #endregion

// #region roof
const roof = h => {
  const o = .9, z0 = o - .1, z1 = -DEEP - o + .1, m = -DEEP / 2, sag = x => -.16 * cos(x / HALF * 90) + .03 * Math.sin(x * .9), n = 14, A = HALF + .7; for (let i = 0; i < n; i++) { const a = lerp(-A, A, i / n), b = lerp(-A, A, (i + 1) / n), y = EAVE - .12; h.quad('dark', [a, y + .3 * sag(a), z0], [b, y + .3 * sag(b), z0], [b, RIDGE + sag(b), m], [a, RIDGE + sag(a), m]); h.quad('dark', [b, y + .3 * sag(b), z1], [a, y + .3 * sag(a), z1], [a, RIDGE + sag(a), m], [b, RIDGE + sag(b), m]); h.beam('wood', [a, y - .04 + .3 * sag(a), z0 - .02], [b, y - .04 + .3 * sag(b), z0 - .02], .05, .11); h.beam('clay', [a, RIDGE + .05 + sag(a), m], [b, RIDGE + .05 + sag(b), m], .30, .20) }
  h.quad('hole', [-A, EAVE - .16, z0], [-A, EAVE - .16, -.1], [A, EAVE - .16, -.1], [A, EAVE - .16, z0]); for (const s of [-1, 1]) { const x = s * HALF; h.box('dark', [x - (s > 0 ? .3 : 0), 0, -DEEP], [x + (s > 0 ? 0 : .3), EAVE, -.4]); const g = [[x, EAVE - .1, -.1], [x, EAVE - .1, -DEEP], [x, RIDGE - .1, m]]; s > 0 ? h.tri('dark', ...g) : h.tri('dark', g[1], g[0], g[2]) } h.box('dark', [-HALF, 0, -DEEP], [HALF, EAVE, -DEEP + .3])
}
// The clock stands above the door. Its hands are at ten past two, and they have never been anywhere else.
const tower = h => {
  const w = 2.1, z = .12, y0 = EAVE - .3, y1 = 11.2, c = [0, 9.55], r = 1.18; h.box('dark', [-w, y0, -3.6], [w, y1, z]); for (const s of [-1, 1]) h.box('dark', [s * w - .10, y0, z - .1], [s * w + .10, y1, z + .07]); h.box('wood', [-w - .22, y1, -3.85], [w + .22, y1 + .12, z + .25]); const T = [0, y1 + 1.75, -1.75], C = [[-w - .3, z + .3], [w + .3, z + .3], [w + .3, -3.9], [-w - .3, -3.9]].map(([a, b]) => [a, y1 + .1, b]); C.forEach((p, i) => h.tri('dark', p, C[(i + 1) % 4], T)); h.beam('dark', T, [T[0], T[1] + .9, T[2]], .06)
  h.lathe('wood', [...c, z], [0, 0, 1], [[0, r + .10], [.07, r + .10], [.07, r], [.03, r]], 36); h.disc('pure', [...c, z + .03], [0, 0, 1], r, 36); const hand = (a, l, k) => h.beam('black', [c[0] - .16 * sin(a), c[1] - .16 * cos(a), z + .055], [c[0] + l * sin(a), c[1] + l * cos(a), z + .055], k, .02); for (let i = 0; i < 12; i++) { const a = 30 * i, k = i % 3 ? .04 : .075; h.beam('black', [c[0] + (r - .24) * sin(a), c[1] + (r - .24) * cos(a), z + .045], [c[0] + (r - .07) * sin(a), c[1] + (r - .07) * cos(a), z + .045], k, .02) } hand(65, .58, .10); hand(60, .94, .06); h.lathe('black', [...c, z + .06], [0, 0, 1], [[0, .08], [.03, .06], [.03, 0]], 12)
}
// Three steps of stone, two posts, a small roof, and a way in that is as wide as one door. Its lining is white and belongs to the corridor (corridor.js).
const porch = h => {
  for (const [y, z] of [[.2, 1.5], [.4, 1.1], [FLOOR - .02, .7]]) h.box('clay', [-1.9, 0, -.4], [1.9, y, z]); for (const s of [-1, 1]) { h.box('dark', [s * 1.62 - .08, .2, 1.12], [s * 1.62 + .08, 3.25, 1.28]) } h.quad('dark', [-2.2, 3.2, 1.75], [2.2, 3.2, 1.75], [2.2, 3.9, -.1], [-2.2, 3.9, -.1]); h.quad('hole', [2.2, 3.16, 1.75], [-2.2, 3.16, 1.75], [-2.2, 3.84, -.1], [2.2, 3.84, -.1]); h.box('wood', [-2.22, 3.1, 1.72], [2.22, 3.22, 1.8]); const w = DOOR.half + .02, y = FLOOR + DOOR.high + .02; for (const s of [-1, 1]) h.box('dark', [s < 0 ? -1.4 : w, 0, -.43], [s < 0 ? -w : 1.4, TOP, -.05]); h.box('dark', [-w, y, -.43], [w, TOP, -.05])
}
// #endregion

// ---------------------------------------------------------------- how it stands there

// #region school
const outside = () => made('schoolhouse', () => { const h = new Draft('schoolhouse'); front(h); roof(h); tower(h); porch(h); return part('schoolhouse').shape(cast(h.made('schoolhouse', LOOKS), { triangles: 24000, near: 1 })) })
export const school = () => made('school', () => part('school').emit(outside(), once).state({}).act(({ self, world }) => { standsAt(self.node.matrix); const g = world?.guest?.at; if (g) leaves(g.x, g.y, g.z) }))
// #endregion

// #region again
// Where the School stands, and how often he has come back to its door.
const place = { at: null, back: null, rounds: 0 }
export const where = () => place, rounds = () => place.rounds, standsAt = m => { if (place.at !== m) Object.assign(place, { at: m, back: invert(m) }) }
// Whoever has gone out begins anew. He has to be some steps away from the door for that, because from the threshold one still sees the first hooks.
export function leaves(x, y, z) { const [u, h, w] = point(place.back, [x, y, z]); if (w > 1 || w < HALL[1] - .4 || Math.abs(u) > HALF || h < -1 || h > 3) place.rounds = 0 }
export function again(x, z, y = 0) {
  if (!place.back || !endless()) return null; const [u, , w] = point(place.back, [x, y, z]); if (w > -.3 || w < HALL[1] - .1 || Math.abs(u) < EVERY / 2 + .6 || Math.abs(u) > EVERY) return null
  const k = u > 0 ? -EVERY : EVERY, m = place.at; place.rounds += u > 0 ? 1 : -1; return [k * m[0], k * m[2]]
}
// From the hour of meeting until the morning comes, as long as there is no light. Behind a red glass a lantern frightens nobody (tenants.js, glares).
const night = () => { const h = shared.hour; return h === undefined || h === null || h < 10.4 || h > 13.6 }
export const endless = () => { const lamp = shared.dark?.lamp; return night() && !(lamp?.on && !(lamp.red > .5)) }
// #endregion

// #region walls
// Posts close together, because feet know how to go around those. The front leaves the door open, and behind the corridor everything is solid.
export const WALLS = (() => { const out = [], row = (x0, z0, x1, z1, r, step = 1.7 * r) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / step)); for (let i = 0; i <= n; i++) out.push([lerp(x0, x1, i / n), lerp(z0, z1, i / n), r]) }; for (const s of [-1, 1]) { row(s * (DOOR.half + .25), -.22, s * 27.8, -.22, .25); row(s * 27.7, -.6, s * 27.7, -DEEP + .5, .5); row(s * (END + .3), HALL[0] - .2, s * (END + .3), HALL[1], .3) } row(-27.6, HALL[1] - .5, 27.6, HALL[1] - .5, .5); row(-27.6, -DEEP + .5, 27.6, -DEEP + .5, .5); row(-27, -6.4, 27, -6.4, 1.6, 2.6); for (const s of [-1, 1]) out.push([s * 1.62, 1.2, .16]); return out })()
// #endregion
