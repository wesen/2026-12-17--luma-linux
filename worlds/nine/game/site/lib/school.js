// The School: a long black house with two rows of windows, one corridor, and a clock that stands at ten past two.
//   school()        all of it. Its front lies in the plane z = 0 and looks along z, the door is in its middle, and the ground is at height 0
//   WALLS           what nobody walks through, as [x, z, radius]. The corridor is free, and one gets into it through the door
//   again(x, z)     the corridor comes back to where it began: whoever goes on in it for 22 meters stands at the door again. Gives [dx, dz], or null (wander.js)
// In the dark the corridor is longer than the house. Everything in it comes back every 22 meters, so nobody can see where he has been moved, and he only notices when he turns round, because the door is right behind him. In the morning it has two ends, like every other corridor.
import { part, live, aloft, point } from './core.js'
import { cast } from './cast.js'
import { LOOKS } from './wares.js'
import { piano } from './household.js'
import { handed, eyed, placed } from './wrongs.js'
import { shared } from './wake.js'
import { Draft, lerp, hold, sin, cos, once } from './solids.js'

// #region measures
// All in meters. BAY: from one window to the next. EVERY: after so many meters everything in the corridor comes again.
export const HALF = 28, DEEP = 11, FLOOR = .6, BAY = 2.75, EVERY = 22, HALL = [-.45, -3.05], CEILING = 3.15
const X = i => -27.5 + BAY * i, SILL = 1.5, TOP = 2.95, UPPER = [4.25, 5.7], EAVE = 6.4, RIDGE = 9.5, LIT = 13, SIDES = 'udfblr', seen = (h, kind, a, b, faces) => h.box(kind, a, b, [...SIDES].filter(c => !faces.includes(c)).join('')), kept = new Map(), made = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key) }, invert = m => { const t = [m[12], m[13], m[14]], d = k => -(m[4 * k] * t[0] + m[4 * k + 1] * t[1] + m[4 * k + 2] * t[2]); return [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, d(0), d(1), d(2), 1] }          // for a frame that is only turned and moved
// #endregion

// ---------------------------------------------------------------- from outside

// #region front
// A window: a frame, a post in its middle, and on both sides of it three panes above each other.
const sash = (h, kind, x0, x1, y0, y1, z, bar = .034) => { const m = (x0 + x1) / 2; h.box(kind, [x0 - .05, y0 - .06, z - .03], [x1 + .05, y0, z + .05]).box(kind, [x0 - .05, y1, z - .03], [x1 + .05, y1 + .05, z + .03]); for (const [a, w] of [[x0, .05], [m - .035, .07], [x1 - .05, .05]]) h.box(kind, [a, y0, z - .03], [a + w, y1, z + .03]); for (const [a, b] of [[x0, m], [m, x1]]) { const c = (a + b) / 2; h.box(kind, [c - bar / 2, y0, z - .012], [c + bar / 2, y1, z + .012]); for (const k of [1, 2]) h.box(kind, [a, lerp(y0, y1, k / 3) - bar / 2, z - .012], [b, lerp(y0, y1, k / 3) + bar / 2, z + .012]) } }
const front = h => {
  // Boards below and above the windows, and a post between them. The door takes two bays in the middle.
  for (const [a, b] of [[-HALF, -1.3], [1.3, HALF]]) { h.box('clay', [a, 0, -.5], [b, .42, -.02]); h.box('dark', [a, .42, -.4], [b, SILL - .06, -.12]) } h.box('dark', [-HALF, TOP + .05, -.4], [HALF, UPPER[0] - .06, -.12]); h.box('dark', [-HALF, UPPER[1] + .05, -.4], [HALF, EAVE, -.12])
  for (let i = 0; i <= 20; i++) { const x = hold(X(i), -HALF + .06, HALF - .06), door = Math.abs(x) < .1; h.box('dark', [x - .28, door ? TOP - .2 : SILL - .06, -.38], [x + .28, UPPER[1] + .05, -.14]); h.box('dark', [x - .07, door ? TOP : .42, -.14], [x + .07, EAVE, -.05]) }
  for (let i = 0; i < 20; i++) { const a = X(i) + .28, b = X(i + 1) - .28; if (i !== 9 && i !== 10) sash(h, 'wood', a, b, SILL, TOP, -.22); else { const [p, q] = i === 9 ? [a, -1.3] : [1.3, b]; h.box('dark', [p, SILL - .06, -.4], [q, TOP + .05, -.12]) } h.quad(i === LIT ? 'light' : 'hole', [a, UPPER[0], -.30], [b, UPPER[0], -.30], [b, UPPER[1], -.30], [a, UPPER[1], -.30]); sash(h, i === LIT ? 'dark' : 'wood', a, b, ...UPPER, -.22) }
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
// Three steps of stone, two posts, a small roof, and two doors that have been pushed aside.
const porch = h => {
  for (const [y, z] of [[.2, 1.5], [.4, 1.1], [FLOOR - .02, .7]]) h.box('clay', [-1.9, 0, -.4], [1.9, y, z]); for (const s of [-1, 1]) { h.box('dark', [s * 1.62 - .08, .2, 1.12], [s * 1.62 + .08, 3.25, 1.28]); h.box('wood', [s * 1.95 - .85, FLOOR + .02, -.62], [s * 1.95 + .85, TOP - .2, -.56]) } h.quad('dark', [-2.2, 3.2, 1.75], [2.2, 3.2, 1.75], [2.2, 3.9, -.1], [-2.2, 3.9, -.1]); h.quad('hole', [2.2, 3.16, 1.75], [-2.2, 3.16, 1.75], [-2.2, 3.84, -.1], [2.2, 3.84, -.1]); h.box('wood', [-2.22, 3.1, 1.72], [2.22, 3.22, 1.8]); for (const s of [-1, 1]) h.box('dark', [s * 1.3 - (s < 0 ? .1 : 0), FLOOR, -.45], [s * 1.3 + (s < 0 ? 0 : .1), TOP - .1, -.05]); h.box('dark', [-1.4, TOP - .2, -.45], [1.4, TOP, -.05])
}
// #endregion

// ---------------------------------------------------------------- the corridor

// #region hall
// Twenty-two meters of it, from one door to the next. The windows are on the side of the yard, and on the other side are two classrooms, three portraits, and one coat.
const hall = h => {
  const [f, b] = HALL, W = b - f, L = EVERY; h.quad('dark', [0, FLOOR, b], [0, FLOOR, f + .45], [L, FLOOR, f + .45], [L, FLOOR, b]); for (let i = 1; i < 4; i++) { const z = lerp(b, f, i / 4); h.quad('wood', [0, FLOOR + .004, z - .006], [0, FLOOR + .004, z + .006], [L, FLOOR + .004, z + .006], [L, FLOOR + .004, z - .006]) } h.quad('hole', [0, CEILING, f], [0, CEILING, b], [L, CEILING, b], [L, CEILING, f]); for (let i = 0; i < 8; i++) h.box('dark', [BAY * i - .06, CEILING - .16, b], [BAY * i + .06, CEILING + .02, f])
  h.quad('white', [0, 1.55, b], [L, 1.55, b], [L, CEILING, b], [0, CEILING, b]); seen(h, 'wood', [0, FLOOR, b], [L, 1.55, b + .03], 'fu'); seen(h, 'dark', [0, 1.53, b], [L, 1.60, b + .05], 'fud'); seen(h, 'dark', [0, FLOOR, b], [L, FLOOR + .12, b + .045], 'fu'); void W
  // From inside: the wall below the windows, and the posts between them.
  for (const [a, e] of [[1.3, L - 1.3]]) h.quad('wood', [e, FLOOR, f], [a, FLOOR, f], [a, SILL, f], [e, SILL, f]); h.quad('white', [L, TOP, f], [0, TOP, f], [0, CEILING, f], [L, CEILING, f]); for (let i = 0; i <= 8; i++) { const x = BAY * i, a = Math.max(0, x - .28), e = Math.min(L, x + .28); h.quad('white', [e, i % 8 ? SILL : TOP - .2, f], [a, i % 8 ? SILL : TOP - .2, f], [a, TOP, f], [e, TOP, f]) } for (const [a, e] of [[0, BAY - .28], [L - BAY + .28, L]]) { const [p, q] = a ? [a, L - 1.3] : [1.3, e]; h.quad('white', [q, SILL, f], [p, SILL, f], [p, TOP, f], [q, TOP, f]) }
  // Two rooms. Their doors are closed.
  for (const [c, name] of [[6.9, '3'], [17.8, '2']]) { const w = .92, y1 = 2.62, z = b + .05; seen(h, 'hole', [c - w - .06, FLOOR, b + .01], [c + w + .06, y1 + .06, b + .04], 'f'); for (const s of [-1, 1]) { const x0 = c + (s < 0 ? -w : 0), x1 = c + (s < 0 ? 0 : w), d = z + (s < 0 ? 0 : .045); h.box('wood', [x0, FLOOR + .02, d], [x1, 1.5, d + .035]); seen(h, 'paper', [x0 + .06, 1.5, d + .008], [x1 - .06, y1 - .06, d + .02], 'f'); for (const [p, q] of [[x0, x0 + .06], [x1 - .06, x1], [(x0 + x1) / 2 - .014, (x0 + x1) / 2 + .014]]) h.box('dark', [p, 1.5, d], [q, y1, d + .035]); for (const y of [1.5, 1.86, 2.22, y1 - .06]) h.box('dark', [x0, y, d], [x1, y + .03, d + .035]) } h.box('dark', [c - w - .08, y1, b], [c + w + .08, y1 + .09, b + .16]); h.box('white', [c + w + .16, 2.42, b], [c + w + .18, 2.72, b + .30]); for (const s of [-1, 1]) h.digits('black', name, [c + w + (s > 0 ? .183 : .157), 2.57, b + .15], [0, 0, -s], [0, 1, 0], .2) }
}
// Who has been the head of the School? Three frames high on the wall. By lantern they have their eyes shut, as one is taught to do for a photograph.
const EYES = [.033, .061], HANG = [13.4, .72, 2.36]
const portraits = h => { const b = HALL[1]; for (let i = 0; i < 3; i++) { const x = HANG[0] + HANG[1] * i, y = HANG[2]; h.box('dark', [x - .26, y - .34, b], [x + .26, y + .34, b + .04]); seen(h, 'paper', [x - .21, y - .29, b + .04], [x + .21, y + .29, b + .044], 'f'); const z = b + .046, oval = (kind, cx, cy, rx, ry, up, n = 18) => { for (let k = 0; k < n; k++) { const p = 360 * k / n, q = 360 * (k + 1) / n; h.tri(kind, [cx, cy, z + up], [cx + rx * cos(p), cy + ry * sin(p), z + up], [cx + rx * cos(q), cy + ry * sin(q), z + up]) } }; h.quad('black', [x - .19, y - .29, z], [x + .19, y - .29, z], [x + .10, y - .09, z], [x - .10, y - .09, z]); oval('black', x, y + .075, .098, .125, .001); oval('pure', x, y + .045 - .005 * i, .078, .112, .002); for (const s of [-1, 1]) h.quad('black', [x + s * EYES[0] - .018, y + .058, z + .003], [x + s * EYES[0] + .018, y + .058, z + .003], [x + s * EYES[0] + .016, y + .064, z + .003], [x + s * EYES[0] - .016, y + .064, z + .003]); h.quad('black', [x - .016, y - .02, z + .003], [x + .016, y - .02, z + .003], [x + .014, y - .015, z + .003], [x - .014, y - .015, z + .003]) } }
// Opposite the door: a shelf for shoes, eight wide and four high. Most of the places are empty.
const lockers = (h, c) => { const b = HALL[1], n = 8, m = 4, w = .29, y = .30, x0 = c - n * w / 2; h.box('wood', [x0 - .03, FLOOR, b], [x0 + n * w + .03, FLOOR + m * y + .10, b + .36]); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = x0 + w * i + .015, v = FLOOR + .06 + y * j; seen(h, 'hole', [a, v, b + .35], [a + w - .03, v + y - .03, b + .372], 'f'); if ((i * 5 + j * 3) % 11 === 2) for (const s of [0, 1]) h.box('white', [a + .035 + .10 * s, v, b + .30], [a + .115 + .10 * s, v + .055, b + .392]) } }
const coat = (h, x) => { const b = HALL[1]; h.beam('dark', [x - .3, 2.1, b + .02], [x + .3, 2.1, b + .02], .05, .09); for (const s of [-1, 1]) h.quad('black', [x - (s < 0 ? .27 : .02), .92, b + .10], [x + (s < 0 ? .02 : .27), .92, b + .10], [x + (s < 0 ? 0 : .14), 2.02, b + .08], [x - (s < 0 ? .14 : 0), 2.02, b + .08]); for (const s of [-1, 1]) h.pipe('black', [[x + s * .12, 1.98, b + .09], [x + s * .27, 1.62, b + .13], [x + s * .29, 1.24, b + .12]], [.055, .062, .058], 7); h.pipe('white', [[x - .05, 2.0, b + .12], [x, 1.95, b + .13], [x + .05, 2.0, b + .12]], .012, 5) }
// #endregion

// #region school
const drawn = (name, work, triangles) => made(name, () => { const h = new Draft(name); work(h); return part(name).shape(cast(h.made(name, LOOKS), { triangles, near: 1 })) })
const outside = () => drawn('schoolhouse', h => { front(h); roof(h); tower(h); porch(h) }, 24000)
const corridor = () => drawn('corridor', h => { hall(h); lockers(h, 0); lockers(h, EVERY); coat(h, 19.9) }, 9000)
// The same three frames in every piece of the corridor. In the dark they open their eyes.
export const gallery = () => made('gallery', () => eyed(placed(drawn('portraits', portraits, 2600), h => { for (let i = 0; i < 3; i++) for (const s of [-1, 1]) h.flat('eye', [HANG[0] + HANG[1] * i + s * EYES[0], HANG[2] + EYES[1], HALL[1] + .049], [0, 0, 1], .054, .040, null, { only: true }) }), { many: 6 }))
// The windows of the front, once more, for the part of the corridor that has no house around it.
const panes = () => drawn('panes', h => { for (let i = 0; i < 8; i++) if (i && i < 7) sash(h, 'wood', BAY * i + .28, BAY * (i + 1) - .28, SILL, TOP, -.22); h.quad('hole', [0, 0, -.1], [EVERY, 0, -.1], [EVERY, SILL - .06, -.1], [0, SILL - .06, -.1]) }, 3000)
// Somebody is inside: only then the corridor goes on beyond the walls of the house.
const inside = q => { for (let c = q; c; c = c.up) if (c.self && 'indoors' in c.self) return c.self.indoors; return 0 }
const FAR = [-3, -2, 1, 2].map(k => [k * EVERY, 0, 0])
export const school = () => made('school', () => {
  const instrument = part('music').emit(handed(piano(), { many: 2 }), once)
  return part('school').emit(outside(), once)
    // Within the house: twenty windows are two and a half times twenty-two meters.
    .emit(corridor(), aloft([[-EVERY, 0, 0], [0, 0, 0]])).emit(gallery(), aloft([[-EVERY, 0, 0], [0, 0, 0]])).emit(part('more').size(live(q => inside(q) ? 1 : 1e-3)).emit(corridor(), aloft(FAR)).emit(drawn('portraits', portraits, 2600), aloft(FAR)).emit(panes(), aloft(FAR)), once)
    .emit(part('ends').size(live(q => inside(q) ? 1e-3 : 1)).emit(drawn('hall ends', h => { for (const s of [-1, 1]) h.box('wood', [s * 22.2 - .05, FLOOR, HALL[1]], [s * 22.2 + .05, CEILING, HALL[0]]) }, 60), once), once)
    .emit(instrument, aloft([[-11, FLOOR, HALL[1] + .36], [11, FLOOR, HALL[1] + .36]]))
    .state({ indoors: 0, rounds: 0 }).act(({ self, world }) => {
      const g = world?.guest?.at; if (!g) { self.indoors = 0; return } const m = self.node.matrix, [x, y, z] = point(self.back ??= invert(m), [g.x, g.y, g.z]); self.indoors = Math.abs(x) < 26 && z < -.15 && z > HALL[1] - .2 && y > -1 && y < 3 ? 1 : 0; place.at = m; place.back = self.back; if (!self.indoors) self.rounds = place.rounds = 0; else self.rounds = place.rounds
    })
})
// #endregion

// #region again
// Where the School stands, and how often he has come back to its door.
const place = { at: null, back: null, rounds: 0 }
export const rounds = () => place.rounds
export function again(x, z, y = 0) {
  if (!place.back || (shared.dark?.lamp && !night())) return null; const [u, , w] = point(place.back, [x, y, z]); if (w > -.3 || w < HALL[1] - .1 || Math.abs(u) < EVERY / 2 + .6 || Math.abs(u) > EVERY) return null
  const k = u > 0 ? -EVERY : EVERY, m = place.at; place.rounds += u > 0 ? 1 : -1; return [k * m[0], k * m[2]]
}
// From the hour of meeting until the morning comes.
const night = () => { const h = shared.hour; return h === undefined || h === null || h < 10.4 || h > 13.6 }
// #endregion

// #region walls
// Posts close together, because feet know how to go around those. The front leaves the door open, and behind the corridor everything is solid.
export const WALLS = (() => { const out = [], row = (x0, z0, x1, z1, r, step = 1.7 * r) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / step)); for (let i = 0; i <= n; i++) out.push([lerp(x0, x1, i / n), lerp(z0, z1, i / n), r]) }; for (const s of [-1, 1]) { row(s * 1.55, -.22, s * 27.8, -.22, .25); row(s * 27.7, -.6, s * 27.7, -DEEP + .5, .5); row(s * 22.3, HALL[0] - .2, s * 22.3, HALL[1], .3) } row(-27.6, HALL[1] - .5, 27.6, HALL[1] - .5, .5); row(-27.6, -DEEP + .5, 27.6, -DEEP + .5, .5); row(-27, -6.4, 27, -6.4, 1.6, 2.6); for (const x of [-11, 11]) row(x - .5, HALL[1] + .3, x + .5, HALL[1] + .3, .34, .5); row(-1, HALL[1] + .15, 1, HALL[1] + .15, .2, .4); for (const s of [-1, 1]) out.push([s * 1.62, 1.2, .16]); return out })()
// #endregion
