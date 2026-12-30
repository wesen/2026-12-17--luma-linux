// What lies off the way is made with the builder of heap.js, and with marks that somebody has left. Everything has two sides here:
//   scratches, soot, pencil    have no light of their own. One sees them only by lamp
//   chalk of crushed valves    glows, and in the light of a lamp it is as white as the wall behind it. One sees it only without a lamp
// A scene is written in its own measures: the middle is 0, 0, one comes from +z, and x is to the right of whoever stands behind it and looks at whoever comes.
import { part, random, live, aloft, unit, cross } from './core.js'
import { shape } from './shapes.js'
import { Heap, STUFF, here } from './heap.js'
import { mood, DARK } from './dark.js'
import { letters as written, lengthOf, tally } from './marks.js'

const TAU = 2 * Math.PI
export const sin = d => Math.sin(d / 360 * TAU), cos = d => Math.cos(d / 360 * TAU), hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, fract = v => v - Math.floor(v)
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], spots = (...list) => aloft(list), once = here
export { here, mood }
// For whoever makes the same things more than once: copies share their surface.
const KEPT = new Map()
export const kept = (name, make) => { if (!KEPT.has(name)) KEPT.set(name, make()); return KEPT.get(name) }

// #region stuff
Object.assign(STUFF, {
  scratch: { marks: 'plain', tint: 'sun', shade: 'foam', tone: 'bare' }, soot: { marks: 'plain', tint: 'ink', shade: 'ink', tone: 'bare' }, pencil: { marks: 'plain', tint: 'under', shade: 'ink', tone: 'bare' },          // by lamp
  valve: { marks: 'plain', tint: 'mint', shade: 'mint', glow: .62, tone: 'bare' }, vein: { marks: 'plain', tint: 'mint', shade: 'mint', glow: mood.pulses(.9), tone: 'bare' }, cable: { marks: 'plain', tint: 'mint', shade: 'moss', glow: mood.beats(.99), tone: 'white' },          // in the dark
  warm: { marks: 'plain', tint: 'light', shade: 'light', glow: mood.burns(.95), tone: 'bare' }, bright: { marks: 'plain', tint: 'sun', shade: 'sun', glow: mood.lamp(.9), tone: 'bare' },          // the light of people, and the light of the building
  paper: { marks: 'plain', tint: 'foam', shade: 'stone' }, bed: { marks: 'plain', tint: 'foam', shade: 'slate' }, tin: { marks: 'metal', tint: 'foam', shade: 'slate', grain: 6 }, enamel: { marks: 'plain', tint: 'sun', shade: 'slate' }, ink: { marks: 'plain', tint: 'dark', shade: 'ink' },
})
// #endregion

// #region nook
// A heap that can draw. A face is { at, u, v }: a point, and the directions to the right and upwards of somebody who stands in front of it.
export const WALL = (x = 0, y = 0, z = 0) => ({ at: [x, y, z], u: [1, 0, 0], v: [0, 1, 0] }), FLOOR = (x = 0, z = 0, turn = 0, y = 0) => ({ at: [x, y, z], u: [cos(turn), 0, -sin(turn)], v: [-sin(turn), 0, -cos(turn)] }), SIDE = (x, y, z, s = 1) => ({ at: [x, y, z], u: [0, 0, -s], v: [0, 1, 0] })          // SIDE: a wall that looks along x (s: 1) or against it (-1)
export class Nook extends Heap {
  // A stroke along points of a face. w: how wide. wild: how unsteady the hand is. off: how far it lies above the face.
  stroke(kind, face, list, w = .012, { wild = 0, rng = null, off = .004 } = {}) {
    const { at, u, v } = face, n = cross(u, v), P = ([x, y], k = 0, dx = 0, dy = 0) => add(add(add(at, u, x + dx * k), v, y + dy * k), n, off)
    for (let i = 1; i < list.length; i++) { const [a, b] = [list[i - 1], list[i]], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d) || 1e-6, k = w / 2, t = wild && rng ? 1 + wild * rng(-.4, .4) : 1, nx = -d[1] / l * k * t, ny = d[0] / l * k * t, ex = d[0] / l * k * .5, ey = d[1] / l * k * .5; this.quad(kind, P([a[0] - ex, a[1] - ey], -1, nx, ny), P([b[0] + ex, b[1] + ey], -1, nx, ny), P([b[0] + ex, b[1] + ey], 1, nx, ny), P([a[0] - ex, a[1] - ey], 1, nx, ny)) } return this
  }
  // Several strokes, each a list of points. size: how many meters one unit is.
  draw(kind, face, lines, { size = 1, w = .012, wild = 0, seed = 1, at: [x0, y0] = [0, 0], off = .004 } = {}) { const rng = random('hand' + seed); for (const l of lines) this.stroke(kind, face, l.map(([x, y]) => [x0 + size * x + wild * rng(-.02, .02), y0 + size * y + wild * rng(-.02, .02)]), w, { wild, rng, off }); return this }
  // A drawing of marks.js on a face. kind: what its strokes are made of.
  marks(kind, face, { strokes }, { at: [x, y] = [0, 0], size = 1, w = null, off = .004 } = {}) { for (const q of strokes) { const p = q.p.map(([a, b]) => [x + size * a, y + size * b]); if (q.dot) this.spot(kind, face, p[0], size * q.w / 2, { n: 7, off }); else if (q.fill) this.fan(kind, face, p, off); else this.stroke(kind, face, p, w ?? size * q.w, { off }) } return this }
  fan(kind, face, p, off = .004) { const { at, u, v } = face, n = cross(u, v), P = ([a, b]) => add(add(add(at, u, a), v, b), n, off); for (let i = 1; i + 1 < p.length; i++) this.tri(kind, P(p[0]), P(p[i]), P(p[i + 1])); return this }
  // Words, as somebody has scratched them with a nail. high: of a letter. middle: the point is the middle of the line, and not where it begins.
  write(kind, text, face, high = .1, { w = null, wild = .25, seed = 1, middle = false, off = .004 } = {}) { return this.marks(kind, face, written(text, { high, seed, crooked: wild }), { at: [middle ? -lengthOf(text) * high / 2 : 0, 0], w, off }) }
  // Four strokes, and one across. n of them, in rows that are so wide.
  count(kind, n, face, { high = .16, wide = 1.4, w = .009, seed = 1 } = {}) { return this.marks(kind, face, tally(n, { high, row: Math.max(5, 5 * Math.floor(wide / (2 * high))), seed }), { w }) }
  // A ring, a filled disc or a smear on a face.
  ring(kind, face, [x, y], r, w = .012, n = 16) { return this.stroke(kind, face, Array.from({ length: n + 1 }, (_, i) => [x + r * sin(360 * i / n), y + r * cos(360 * i / n)]), w) }
  spot(kind, face, [x, y], r, { n = 12, wild = 0, seed = 1, long = 1, off = .004 } = {}) { const rng = random('spot' + seed), { at, u, v } = face, q = cross(u, v), P = (a, b) => add(add(add(at, u, x + a), v, y + b), q, off), R = Array.from({ length: n }, (_, i) => { const k = r * (1 + wild * rng(-1, 1)); return P(k * long * sin(360 * i / n), k * cos(360 * i / n)) }); for (let i = 0; i < n; i++) this.tri(kind, P(0, 0), R[(i + 1) % n], R[i]); return this }
  // A plate on a face: a label, a sheet of paper, a picture.
  plate(kind, face, x0, y0, x1, y1, off = .006) { const { at, u, v } = face, q = cross(u, v), P = (a, b) => add(add(add(at, u, a), v, b), q, off); return this.quad(kind, P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)) }
  // A wall along the ground from a to b, [x, z] each, with openings [from, to, below, above] in meters along it. thick: to both sides.
  wall(kind, [ax, az], [bx, bz], high, thick = .3, openings = [], y0 = 0) {
    const l = Math.hypot(bx - ax, bz - az), turn = Math.atan2(bx - ax, bz - az) / TAU * 360 - 90; this.at({ at: [ax, 0, az], turn }, h => { let x = 0; const t = thick / 2; for (const [p, q, low, up] of [...openings].sort((a, b) => a[0] - b[0])) { if (p > x + .001) h.box(kind, [x, y0, -t], [p, high, t], 'd'); if (low > y0 + .001) h.box(kind, [p, y0, -t], [q, low, t], 'lrd'); if (up < high - .001) h.box(kind, [p, up, -t], [q, high, t], 'lr'); x = q } if (x < l - .001) h.box(kind, [x, y0, -t], [l, high, t], 'd') }); return this
  }
  // The print of a shoe, or of a bare foot (toes). It points upwards on its face, long meters.
  sole(kind, face, [x, y], turn = 0, long = .24, { left = false, bare = false } = {}) { const k = long / .24, s = left ? -1 : 1, P = (a, b) => [x + k * (a * s * cos(turn) + b * sin(turn)), y + k * (b * cos(turn) - a * s * sin(turn))], blob = (a, b, r, l) => { const { at, u, v } = face, q = cross(u, v), c = P(a, b), T = i => { const [p, w] = P(a + r * sin(36 * i), b + l * cos(36 * i)); return add(add(add(at, u, p), v, w), q, .004) }, m = add(add(add(at, u, c[0]), v, c[1]), q, .004); for (let i = 0; i < 10; i++) this.tri(kind, m, T(i + 1), T(i)) }; if (bare) { blob(-.004, -.085, .030, .036); blob(.012, .035, .042, .042); blob(.018, -.02, .02, .05); for (let i = 0; i < 5; i++) blob(-.028 + .017 * i, .098 - .006 * i * i * .8, .0105 - .0012 * i, .013 - .0012 * i) } else { blob(0, -.082, .034, .036); blob(0, .04, .044, .078); } return this }
  // Small things that people have. Each of them stands on its foot at the point.
  cup(kind, at, { turn = 0, up = true, size = 1, handle = true } = {}) { return this.at({ at, turn, size }, h => { h.at(up ? {} : { at: [0, .09, 0], tilt: 180 }, h => { h.lathe(kind, [0, 0, 0], [0, 1, 0], [[0, 0], [0, .032], [.088, .042], [.088, .037], [.018, .029], [.018, 0]], 8); if (handle) h.pipe(kind, [[.038, .072, 0], [.07, .062, 0], [.066, .03, 0], [.034, .022, 0]], .0055, 3, false) }) }) }
  bowl(kind, at, r = .1) { return this.lathe(kind, at, [0, 1, 0], [[0, 0], [0, r * .45], [r * .3, r * .9], [r * .55, r], [r * .55, r * .93], [r * .12, r * .4], [r * .12, 0]], 10) }
  bottle(kind, at, { high = .28, r = .04 } = {}) { return this.lathe(kind, at, [0, 1, 0], [[0, 0], [0, r], [high * .58, r], [high * .74, r * .4], [high * .96, r * .36], [high * .96, r * .46], [high, r * .46], [high, 0]], 8) }
  shoe(kind, at, { turn = 0, long = .28 } = {}) { const k = long / .28; return this.at({ at, turn, size: k }, h => { h.pipe(kind, [[0, .045, -.12], [0, .05, -.06], [0, .045, .03], [0, .035, .11], [0, .03, .14]], [.042, .05, .048, .042, .02], 7); h.pipe(kind, [[0, .05, -.085], [0, .12, -.09], [0, .155, -.095]], [.045, .046, .05], 7, false); h.disc('black', [0, .15, -.094], [0, .001, 0], .044, 7); h.box('dark', [-.045, 0, -.15], [.045, .018, .15], 'd') }) }
  candle(at, high = .1, r = .02) { this.lathe('paper', at, [0, 1, 0], [[0, r], [high, r], [high * .96, 0]], 7); return this.lathe('warm', add(at, [0, high, 0]), [0, 1, 0], [[0, .003], [.018, .011], [.05, 0]], 5) }
  book(kind, at, { turn = 0, size = [.15, .03, .21], open = false } = {}) { const [w, t, l] = size; return this.at({ at, turn }, h => open ? (h.at({ roll: 6 }, h => h.box('paper', [-w, 0, -l / 2], [0, t * .6, l / 2])), h.at({ roll: -6 }, h => h.box('paper', [0, 0, -l / 2], [w, t * .6, l / 2]))) : (h.box(kind, [-w / 2, 0, -l / 2], [w / 2, t, l / 2]), h.box('paper', [-w / 2 + .006, .004, -l / 2 - .001], [w / 2 + .002, t - .004, l / 2 + .001], 'ud'))) }
  // A blanket that lies over something: a cloth with folds, from corner to corner.
  cloth(kind, [x0, z0], [x1, z1], y, { sag = () => 0, n = 6, hang = .0 } = {}) { const P = (i, j) => { const u = i / n, v = j / n, x = lerp(x0, x1, u), z = lerp(z0, z1, v), e = Math.max(Math.abs(2 * u - 1), Math.abs(2 * v - 1)); return [x, y + sag(u, v) + .012 * Math.sin(9 * u + 5 * v) - hang * soft(.82, 1, e), z] }; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) this.quad(kind, P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j)); return this }
}
export const nook = (work, name = 'things', looks = {}) => { const h = new Nook(); work(h); return h.made(name, looks) }

// One surface made with it, for whatever stands there more than once. work puts everything into one material.
export const form = (name, work) => kept(name, () => { const h = new Nook(); work(h); const [s] = h.sheets.values(); return shape('form', () => s) })
// #endregion

// #region lights
// A flame, a filament, a small window: what is warm. on: a number, or a lambda of the moment that gives one. Whatever is called 'lamp' lights what stands around it.
export const glowing = (name, form, on = .95, tint = 'light', how = mood.burns) => part(name).shape(form).marks('plain').tint(tint).shade(tint).tone('white').glow(typeof on === 'function' ? live(c => how(hold(on(c), 0, .99))) : how(on))
// #endregion

// #region feelings
// What a scene can ask about the light and the visitor. c is what it is told (findkit.js), and p a point in its own measures.
//   lit(c, p)     how strongly a lamp shines on it, from 0 to 1
//   calm(c)       1 when the visitor stands still without a lamp
//   noise(c)
export const inWorld = (c, [x, y, z]) => { const s = sin(c.turn), k = cos(c.turn); return [c.at[0] + x * k + z * s, (c.base ?? 0) + y, c.at[1] + z * k - x * s] }
export const darkOf = c => c.dark?.() ?? DARK
export const lit = (c, p) => darkOf(c).lit(...inWorld(c, p)), calm = c => darkOf(c).calm, noise = c => darkOf(c).noise, lampOn = c => darkOf(c).lamp.on
// What rises from something warm: a few threads as thin as a hair.
export const vapor = ({ n = 2, high = .3, wide = .02 } = {}) => part('vapor').shape(form(`vapor ${n}`, h => { for (let k = 0; k < n; k++) { const P = i => [Math.sin(1.3 * i + 2 * k) * (.2 + .1 * i), i / 6, Math.cos(1.1 * i + 3 * k) * (.2 + .1 * i)]; for (let i = 0; i < 6; i++) { const a = P(i), b = P(i + 1), w = .16 * Math.sin(Math.PI * (i + .5) / 7); h.quad('paper', add(a, [w, 0, 0]), add(b, [w, 0, 0]), add(b, [-w, 0, 0]), add(a, [-w, 0, 0])) } } })).marks('veil').tint('stone').shade('slate').glow(.12).sway(.6).size(live(({ t, i }) => [wide, high * (.75 + .25 * Math.sin(.9 * t + i)), wide]))
// Who is here? [x, z, how far] in the measures of the scene, or null. q: what an act is told.
export const guest = ({ self, near }, within = 12) => { const [n] = near('traveler', within); if (!n) return null; const m = self.node.matrix, x = n.to.x * n.far, z = n.to.z * n.far; return [x * m[0] + z * m[2], x * m[8] + z * m[10], n.far] }
// A wall for feet: circles from a to b, [x, z, radius, top].
export const fenced = ([ax, az], [bx, bz], r = .3, top = 9) => { const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / (1.5 * r))); return Array.from({ length: n + 1 }, (_, i) => [lerp(ax, bx, i / n), lerp(az, bz, i / n), r, top]) }
// How long has something been so? A value that rises while it is true and falls while it is not: slowly(self, 'name', truth, dt, seconds up, seconds down).
export const slowly = (self, name, yes, dt, up = 1, down = up) => self[name] = hold((self[name] ?? 0) + (yes ? dt / up : -dt / down))
// #endregion
export { random, live, part, shape, unit, cross, TAU, STUFF, lengthOf }
