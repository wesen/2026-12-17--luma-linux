// A pen for things: boxes, rods, plates and lines that nobody has made with a ruler. For small places, props and whatever stands around.
// Five looks are enough for this world: black (without a line in it), paper (lines only where the shadow lies), white (never a line), gray, and one of two colors, red or yellow. line and gleam are strokes of ink and of light.
//   inked('stool', p => { p.box('black', [-.2, .2], [.4, .44], [-.15, .15]); p.rod('black', [[-.16, 0, -.1], [-.15, .4, -.1]], .015) })
import { aloft, part, random, unit, cross } from './core.js'
import { shape } from './shapes.js'
import { gridOf, Tool } from './figure.js'

const TAU = 2 * Math.PI, add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1)
export const INKED = {
  black: { tint: 'ink', tone: 'black' }, paper: { tint: 'foam' }, white: { tint: 'foam', tone: 'white' }, gray: { tint: 'stone' }, red: { tint: 'red', shade: 'red', fade: 'red' }, yellow: { tint: 'light', shade: 'light', fade: 'light', tone: 'white', glow: .6 }, dark: { tint: 'ink', tone: 'black' },
  line: { tint: 'ink', tone: 'black' }, gleam: { tint: 'foam', tone: 'white' }, skin: { tint: 'foam', marks: 'skin' }, hair: { tint: 'ink', tone: 'black' }, water: { tint: 'ink', tone: 'black' }, cloth: { tint: 'foam', tone: 'white' },
}
const looked = (name, sheet, look) => { let p = part(name).shape(shape(name, () => sheet)).tint(look.tint); for (const k of ['marks', 'shade', 'fade', 'tone', 'glow']) if (look[k] !== undefined) p = p[k](look[k]); return p }
// Sheets by look become a part.
export const partOf = (sheets, name, looks = {}) => { let p = part(name); for (const [look, sheet] of sheets) if (sheet.index.length) p = p.emit(looked(`${name} ${look}`, sheet, { ...INKED[look] ?? INKED.paper, ...looks[look] }), aloft([[0, 0, 0]])); return p }

export class Pen extends Tool {
  constructor({ seed = 1, wild = .004 } = {}) { super(); this.rng = random(`pen ${seed}`); this.wild = wild; this.moves = [] }
  // Everything that is drawn in work is moved and turned as a whole: at [x, y, z], turn, tilt and roll in degrees.
  at({ at = [0, 0, 0], turn = 0, tilt = 0, roll = 0, size = 1 }, work) {
    const [a, b, c] = [turn, tilt, roll].map(v => v * Math.PI / 180), rot = ([x, y, z]) => { x *= size; y *= size; z *= size; [x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)]; [y, z] = [y * Math.cos(b) - z * Math.sin(b), y * Math.sin(b) + z * Math.cos(b)]; return [x * Math.cos(a) + z * Math.sin(a) + at[0], y + at[1], z * Math.cos(a) - x * Math.sin(a) + at[2]] }
    const before = new Map([...this.sheets].map(([k, s]) => [k, s.position.length])); work(this); for (const [k, s] of this.sheets) for (let i = before.get(k) ?? 0; i < s.position.length; i += 3) [s.position[i], s.position[i + 1], s.position[i + 2]] = rot([s.position[i], s.position[i + 1], s.position[i + 2]]); return this
  }
  // A flat piece with four corners, seen from the side from which they go around to the left. both: from behind as well.
  quad(look, a, b, c, d, { both = false } = {}) { const q = this.of(look), w = Math.hypot(...sub(b, a)), h = Math.hypot(...sub(d, a)), put = P => { const o = q.along.length; P.forEach((p, i) => q.vertex(p, i > 1 ? h : 0, i % 3 ? w : 0)); q.index.push(o, o + 1, o + 2, o, o + 2, o + 3) }; put([a, b, c, d]); if (both) put([b, a, d, c]); return this }
  box(look, [x0, x1], [y0, y1], [z0, z1], { wild = this.wild, faces = 'lrudfb', top = 1 } = {}) {
    const j = () => wild ? this.rng(-wild, wild) : 0, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, P = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]].map(([x, y, z], i) => [(i > 3 ? mx + (x - mx) * top : x) + j(), y + (i > 3 ? j() : 0), (i > 3 ? mz + (z - mz) * top : z) + j()])
    const F = { d: [0, 1, 2, 3], u: [7, 6, 5, 4], f: [3, 2, 6, 7], b: [1, 0, 4, 5], l: [0, 3, 7, 4], r: [2, 1, 5, 6] }; for (const f of faces) this.quad(look, ...F[f].map(i => P[i])); return this
  }
  // A round rod along points, thinner where r says so: a number, a list, or a lambda from 0 to 1.
  rod(look, pts, r = .01, { sides = 6, ends = ['flat', 'flat'] } = {}) {
    const n = pts.length - 1; let x = null; const rows = pts.map((p, i) => { const d = unit(sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)])); x = x ? unit(add(x, d, -(x[0] * d[0] + x[1] * d[1] + x[2] * d[2]))) : unit(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])); const y = cross(x, d), R = typeof r === 'function' ? r(i / n) : Array.isArray(r) ? r[i] : r; return Array.from({ length: sides }, (_, k) => { const a = TAU * k / sides; return add(add(p, x, R * Math.cos(a)), y, R * Math.sin(a)) }) }), S = pts.reduce((s, p, i) => [...s, i ? s[i - 1] + Math.hypot(...sub(p, pts[i - 1])) : 0], [])
    this.grid(look, gridOf(rows, S), { ends }); return this
  }
  // A body around an upright axis: rings [[radius, height], …] at a point. Its ends are open unless a radius is 0.
  turned(look, [x, y, z], rings, { sides = 16, flat = 1, ends = [null, null] } = {}) { this.grid(look, gridOf(rings.map(([r, h]) => Array.from({ length: sides }, (_, i) => { const a = TAU * i / sides; return [x + r * Math.cos(a), y + h, z + flat * r * Math.sin(a)] })), rings.map(q => q[1])), { ends }); return this }
  disc(look, [x, y, z], r, { sides = 24, up = 1, flat = 1, wild = 0 } = {}) { const q = this.of(look), o = q.vertex([x, y, z], 0, 0); for (let i = 0; i <= sides; i++) { const a = TAU * i / sides, R = r * (1 + (wild ? wild * Math.sin(3 * a + 1) * .6 + wild * Math.sin(5 * a + 2) * .4 : 0)); q.vertex([x + R * Math.cos(a), y, z + flat * R * Math.sin(a)], r, i / sides) } for (let i = 0; i < sides; i++) up > 0 ? q.index.push(o, o + i + 2, o + i + 1) : q.index.push(o, o + i + 1, o + i + 2); return this }
  // A flat outline on a plane: loop [[u, v], …] around the point at, with the directions u and v. It is filled, also if it is not convex everywhere (a fan from its middle).
  shape(look, loop, { at = [0, 0, 0], u = [1, 0, 0], v = [0, 1, 0], both = false } = {}) { const P = ([a, b]) => add(add(at, u, a), v, b), m = loop.reduce((s, p) => [s[0] + p[0] / loop.length, s[1] + p[1] / loop.length], [0, 0]), q = this.of(look), n = loop.length, area = loop.reduce((s, p, i) => s + p[0] * loop[(i + 1) % n][1] - p[1] * loop[(i + 1) % n][0], 0), o = q.vertex(P(m), 0, 0); loop.forEach((p, i) => q.vertex(P(p), 1, i / n)); for (let i = 0; i < n; i++) { const a = o + 1 + i, b = o + 1 + (i + 1) % n; if (area > 0 || both) q.index.push(o, a, b); if (area < 0 || both) q.index.push(o, b, a) } return this }
  // Strokes on a plane, for writing and drawings: lists of points [u, v].
  strokes(look, lists, { at = [0, 0, 0], u = [1, 0, 0], v = [0, 1, 0], wide = .006, lift = .002, taper = [.12, .12] } = {}) { const n = unit(cross(u, v)); for (const l of lists) { if (l.length < 2) continue; const pts = []; l.forEach((p, i) => { if (i) { const a = l[i - 1], k = 2; for (let t = 1; t <= k; t++) pts.push([a[0] + (p[0] - a[0]) * t / k, a[1] + (p[1] - a[1]) * t / k]) } else pts.push(p) }); this.ribbon(look, pts.map(([a, b]) => add(add(add(at, u, a), v, b), n, lift)), pts.map(() => n), { wide, taper }) } return this }
}
export const inked = (name, work, { looks = {}, seed = 1, wild = .004 } = {}) => { const p = new Pen({ seed, wild }); work(p); return partOf(p.sheets, name, looks) }
