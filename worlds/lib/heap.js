// What a building machine builds consists of plates, beams and pipes. A heap collects them, sorted by what they are made of, and pours every material into one surface. So a cage of four hundred pieces is only five orders, and one if it is cast.
//   const h = new Heap()
//   h.box('steel', [-1, 0, -1], [1, .2, 1])                     a block between two corners
//   h.beam('dark', [0, 0, 0], [0, 4, 0], .3, .2)                 a bar with a rectangular section: from, to, how wide, how deep
//   h.pipe('steel', [[0, 0, 0], [0, 2, 0], [1, 3, 0]], .1)       a pipe along some points
//   h.at({ at: [3, 0, 0], turn: 90 }, h => …)                    the same, somewhere else
//   h.made('gate')                                               a part
// Every face has its own corners, so edges are sharp, and the pen finds them. Plates and rivets (marks 'metal') are measured in meters: with grain 1 a plate is 2 meters wide.
import { part, compose, multiply, identity, point, unit, cross, aloft, stateOf } from './core.js'
import { shape, Sheet } from './shapes.js'

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), TAU = 2 * Math.PI
export const here = aloft([[0, 0, 0]])

// #region stuff
// What things are made of. Nothing here has a color (gloom.js takes it away anyhow), only a brightness: paper is the lightest, black the darkest.
export const STUFF = {
  plate: { marks: 'metal', tint: 'wood', shade: 'stain', wear: .35 },          // sheet iron, with seams and rivets
  pale: { marks: 'metal', tint: 'stone', shade: 'slate', wear: .3 },          // the same, painted once
  steel: { marks: 'iron', tint: 'wood', shade: 'stain', wear: .3 },          // beams and frames
  dark: { marks: 'iron', tint: 'stain', shade: 'ridge', wear: .3 },          // machines
  black: { marks: 'plain', tint: 'range', shade: 'ink' },          // holes, rubber, gaps
  worn: { marks: 'plain', tint: 'foam', shade: 'wood' },          // where hands and feet have been, and scratches
  print: { marks: 'plain', tint: 'sun', shade: 'stone' },          // painted numbers, arrows and stripes
  stain: { marks: 'plain', tint: 'under', shade: 'ridge' },          // what has run out
  stone: { marks: 'stone', tint: 'stone', shade: 'slate' },          // concrete
  wood: { marks: 'bark', tint: 'wood', shade: 'stain' },
  cloth: { marks: 'plain', tint: 'stone', shade: 'slate' },
  wall: { marks: 'stone', tint: 'stone', shade: 'slate' }, floor: { marks: 'stone', tint: 'stone', shade: 'slate' },          // measured in the world: for whatever is large and never moves
}
// #endregion

// #region heap
export class Heap {
  sheets = new Map(); m = identity()
  of(kind) { if (!this.sheets.has(kind)) this.sheets.set(kind, new Sheet()); return this.sheets.get(kind) }
  // Where a point really is, after all turns and moves.
  seen(p) { return point(this.m, p) }
  // Everything that work() puts down goes to another place. turn, tilt and roll in degrees, as for every part.
  at({ at = [0, 0, 0], turn = 0, tilt = 0, roll = 0, size = 1 } = {}, work) { const was = this.m; this.m = multiply(was, compose([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...at, 1], turn, tilt, roll, 0, 0, size)); work(this); this.m = was; return this }
  // A face with four corners, counted against the clock for whoever looks at it. w, h: how long its sides are, for plates and strokes.
  quad(kind, a, b, c, d, w = Math.hypot(...sub(b, a)), h = Math.hypot(...sub(d, a)), u0 = 0, v0 = 0) {
    const s = this.of(kind), n = s.along.length, put = (p, u, v) => s.vertex(point(this.m, p), v0 / 12 + v / 12, u0 / 20 + u / 20)
    put(a, 0, 0); put(b, w, 0); put(c, w, h); put(d, 0, h); s.index.push(n, n + 1, n + 2, n, n + 2, n + 3); return this
  }
  tri(kind, a, b, c) { const s = this.of(kind), n = s.along.length; [a, b, c].forEach((p, i) => s.vertex(point(this.m, p), i / 24, i / 24)); s.index.push(n, n + 1, n + 2); return this }
  // skip: faces that nobody sees, as letters: 'd' down, 'u' up, 'l' left (-x), 'r' right, 'b' back (-z), 'f' front.
  box(kind, [x0, y0, z0], [x1, y1, z1], skip = '') {
    const P = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0], w = x1 - x0, h = y1 - y0, d = z1 - z0, q = (side, a, b, c, e, ...more) => skip.includes(side) || this.quad(kind, P(...a), P(...b), P(...c), P(...e), ...more)
    q('f', [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1], w, h, x0, y0); q('b', [1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0], w, h, -x1, y0); q('r', [1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1], d, h, -z1, y0); q('l', [0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0], d, h, z0, y0)
    q('u', [0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0], w, d, x0, -z1); q('d', [0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1], w, d, x0, z0); return this
  }
  // From a to b, w wide and h deep. up says which side is its height.
  beam(kind, a, b, w = .1, h = w, up = [0, 1, 0]) {
    const d = unit(sub(b, a)), x = unit(cross(Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) > .97 ? [d[1], d[2], d[0]] : up, d)), y = cross(d, x), c = (p, i, j) => add(add(p, x, i * w / 2), y, j * h / 2), l = Math.hypot(...sub(b, a))
    for (const [i, j, k, e, o] of [[1, -1, 1, 1, h], [1, 1, -1, 1, w], [-1, 1, -1, -1, h], [-1, -1, 1, -1, w]]) this.quad(kind, c(a, i, j), c(a, k, e), c(b, k, e), c(b, i, j), o, l)
    this.quad(kind, c(a, -1, -1), c(a, -1, 1), c(a, 1, 1), c(a, 1, -1)); this.quad(kind, c(b, -1, -1), c(b, 1, -1), c(b, 1, 1), c(b, -1, 1)); return this
  }
  // A beam that looks like the letter H: two flanges, and a web between them.
  girder(kind, a, b, w = .3, h = w, up = [0, 1, 0], thick = .035) {
    const d = unit(sub(b, a)), x = unit(cross(Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) > .97 ? [d[1], d[2], d[0]] : up, d)), y = cross(d, x), o = (p, k) => add(p, y, k)
    this.beam(kind, o(a, h / 2 - thick / 2), o(b, h / 2 - thick / 2), w, thick, y); this.beam(kind, o(a, thick / 2 - h / 2), o(b, thick / 2 - h / 2), w, thick, y); return this.beam(kind, a, b, thick, h - 2 * thick, y)
  }
  // Two chords and a zigzag between them, flat: for whatever has to carry far.
  truss(kind, a, b, high, bays, { thick = .12, web = .07, up = [0, 1, 0] } = {}) {
    const p = (t, k) => add(a.map((v, i) => v + (b[i] - v) * t), up, k * high); this.beam(kind, p(0, 0), p(1, 0), thick); this.beam(kind, p(0, 1), p(1, 1), thick)
    for (let i = 0; i < bays; i++) { this.beam(kind, p(i / bays, i % 2), p((i + 1) / bays, 1 - i % 2), web); if (i) this.beam(kind, p(i / bays, 0), p(i / bays, 1), web) } this.beam(kind, p(0, 0), p(0, 1), thick); return this.beam(kind, p(1, 0), p(1, 1), thick)
  }
  // A pipe along points. r may be a number for each of them. closed: are its ends?
  pipe(kind, list, r = .05, sides = 6, closed = true) {
    const s = this.of(kind), n = list.length, R = i => Array.isArray(r) ? r[i] : r, first = s.along.length; let x = null, far = 0
    list.forEach((p, i) => {
      const d = unit(sub(list[Math.min(n - 1, i + 1)], list[Math.max(0, i - 1)])); x = unit(x ? cross(cross(d, x), d) : cross(Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], d)); const y = cross(d, x); if (i) far += Math.hypot(...sub(p, list[i - 1]))
      for (let k = 0; k <= sides; k++) { const t = k / sides * TAU; s.vertex(point(this.m, add(add(p, x, R(i) * Math.cos(t)), y, R(i) * Math.sin(t))), far / 12, k / sides * .3) } if (sides < 5) s.sharp = true
    })
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) { const a = first + i * (sides + 1) + k, b = a + 1, c = a + sides + 1, e = c + 1; s.index.push(a, b, c, b, e, c) } (s.twins ??= []).push(...list.map((_, i) => [first + i * (sides + 1), first + i * (sides + 1) + sides]))
    if (closed) for (const [i, turn] of [[0, 1], [n - 1, 0]]) { const m = s.vertex(point(this.m, list[i]), 0, .1), f = s.along.length; for (let k = 0; k <= sides; k++) { const q = 3 * (first + i * (sides + 1) + k); s.vertex(s.position.slice(q, q + 3), .02, .1) } for (let k = 0; k < sides; k++) turn ? s.index.push(m, f + k + 1, f + k) : s.index.push(m, f + k, f + k + 1) }
    return this
  }
  // A body turned around a line that begins at a and runs in the direction to: [[how far along, in meters, how thick], …]. Its corners stay corners.
  lathe(kind, a, to, profile, sides = 16, { from = 0, arc = 360 } = {}) {
    const d = unit(to), x = unit(cross(Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], d)), y = cross(d, x), at = ([u, r], k) => { const t = (from + arc * k / sides) / 360 * TAU; return add(add(add(a, d, u), x, r * Math.cos(t)), y, r * Math.sin(t)) }, s = this.of(kind)
    for (let i = 1; i < profile.length; i++) { const [p, q] = [profile[i - 1], profile[i]], first = s.along.length, w = TAU * Math.max(p[1], q[1]) * arc / 360, l = Math.hypot(q[0] - p[0], q[1] - p[1]); for (const [row, v] of [[p, 0], [q, l]]) for (let k = 0; k <= sides; k++) s.vertex(point(this.m, at(row, k)), (row[0] + v) / 24, w * k / sides / 20); for (let k = 0; k < sides; k++) { const e = first + k, f = e + sides + 1; if (p[1] > 1e-4) s.index.push(e, e + 1, f); if (q[1] > 1e-4) s.index.push(e + 1, f + 1, f) } if (arc >= 360) (s.twins ??= []).push([first, first + sides], [first + sides + 1, first + 2 * sides + 1]) }
    return this
  }
  disc(kind, a, d, r, sides = 14, hole = 0) { return this.lathe(kind, a, d, hole ? [[0, r], [0, hole]] : [[0, r], [0, 0]], sides) }
  // A sheet with folds, from a to b along the ground, and high: the wall of a container.
  folds(kind, a, b, high, n, deep = .05) {
    const d = sub(b, a), l = Math.hypot(...d), t = unit(d), out = cross([0, 1, 0], t).map(v => -v), rows = []; for (let i = 0; i < n; i++) for (const [u, k] of [[0, 0], [.28, 0], [.42, 1], [.86, 1]]) rows.push([(i + u) / n * l, k * deep]); rows.push([l, 0])
    for (let i = 1; i < rows.length; i++) { const [p, q] = [rows[i - 1], rows[i]].map(([u, k]) => add(add(a, t, u), out, k)); this.quad(kind, p, q, add(q, [0, high, 0]), add(p, [0, high, 0]), l / n / 4, high, rows[i - 1][0], 0) } return this
  }
  // Bars that lie side by side, seen from above or from in front: from corner a, along u and v, so many meters apart.
  bars(kind, a, u, v, gap, wide = .02) { const l = Math.hypot(...v), n = Math.max(1, Math.round(l / gap)), t = unit(v), up = unit(cross(u, v)); for (let i = 0; i <= n; i++) { const p = add(a, v, i / n), q = add(p, u); this.quad(kind, add(p, t, -wide / 2), add(p, t, wide / 2), add(q, t, wide / 2), add(q, t, -wide / 2)) } void up; return this }
  // A fence of thin wire: two families of bars that cross each other.
  mesh(kind, a, u, v, gap = .25, wide = .018) {
    const U = Math.hypot(...u), V = Math.hypot(...v), x = unit(u), y = unit(v), P = (p, q) => add(add(a, x, p), y, q)
    for (const s of [1, -1]) for (let c = -V; c < U + V; c += gap * 1.414) { const ends = []; for (const q of [0, V]) { const p = c + s * (q - (s > 0 ? 0 : V)) ; if (p >= 0 && p <= U) ends.push([p, q]) } for (const p of [0, U]) { const q = s * (p - c) + (s > 0 ? 0 : V); if (q > 1e-6 && q < V - 1e-6) ends.push([p, q]) } if (ends.length > 1) { const [[p0, q0], [p1, q1]] = ends, l = Math.hypot(p1 - p0, q1 - q0) || 1, w = wide / 2; if (l < .05) continue; const nx = -(q1 - q0) / l * w, ny = (p1 - p0) / l * w; this.quad(kind, P(p0 + nx, q0 + ny), P(p0 - nx, q0 - ny), P(p1 - nx, q1 - ny), P(p1 + nx, q1 + ny)) } } return this
  }
  // Heads of screws in a row, from a to b. d: which way they look.
  bolts(kind, a, b, n, d = [0, 0, 1], r = .035) { for (let i = 0; i < n; i++) { const p = add(a, sub(b, a), n > 1 ? i / (n - 1) : .5); this.lathe(kind, p, d, [[0, r], [.6 * r, r], [.6 * r, 0]], 6) } return this }
  // Slanting stripes on a strip that begins at a, goes l meters along u and is h meters high along v.
  stripes(kind, a, u, v, l, h, step = .5) { const x = unit(u), y = unit(v), P = (p, q) => add(add(a, x, Math.max(0, Math.min(l, p))), y, q); for (let p = -h; p < l; p += step) { const q = p + step / 2; if (q <= 0) continue; this.quad(kind, P(p, 0), P(q, 0), P(q + h, h), P(p + h, h)) } return this }
  // Digits, as the machines paint them: blocks with small gaps, so high. The text begins at a, on a surface that looks along u × v.
  digits(kind, text, a, u, v, high = .5, middle = false) {
    const c = high / 5, x = unit(u), y = unit(v), wide = String(text).length * 4 * c - c; let p0 = middle ? -wide / 2 : 0
    for (const g of String(text)) { for (const [i0, j0, i1, j1] of GLYPHS[g] ?? []) { const P = (i, j) => add(add(a, x, p0 + i * c), y, j * c); this.quad(kind, P(i0, j0), P(i1, j0), P(i1, j1), P(i0, j1)) } for (const t of SLANTS[g] ?? []) this.tri(kind, ...t.map(([i, j]) => add(add(a, x, p0 + i * c), y, j * c))); p0 += 4 * c } return this
  }
  // Everything as a part: one copy for every material. looks: other settings for some of them, { plate: { grain: 2 } }.
  made(name = 'heap', looks = {}) {
    let all = part(name); for (const [kind, s] of this.sheets) { const own = { ...STUFF[kind.split(' ')[0]], ...looks[kind] }; let p = part(kind).shape(shape.from({ ...stateOf(shape('heap', () => s)), label: 'bed' }))          // 'bed': a cast does not take it for a crown of leaves
      .marks(own.marks).tint(own.tint).shade(own.shade); for (const k of ['fade', 'wear', 'grain', 'tone', 'sway', 'glow', 'darker']) if (own[k] !== undefined) p = p[k](own[k]); all = all.emit(p, here) } return all
  }
}
// #endregion

// #region glyphs
// Which blocks of a field of three by five a digit fills: [from x, from y, to x, to y], counted from below.
const T = [.12, 4.1, 2.88, 5], M = [.12, 2.05, 2.88, 2.95], B = [.12, 0, 2.88, .9], UL = [0, 2.6, .9, 4.9], UR = [2.1, 2.6, 3, 4.9], LL = [0, .1, .9, 2.4], LR = [2.1, .1, 3, 2.4]
const GLYPHS = { 0: [[.98, 4.1, 2.02, 5], [.98, 0, 2.02, .9], [0, .1, .9, 4.9], [2.1, .1, 3, 4.9]], 1: [[1.05, 0, 1.95, 5], [.3, 4.1, .97, 5]], 2: [T, M, B, UR, LL], 3: [T, M, B, UR, LR], 4: [M, UL, [2.1, 0, 3, 5]], 5: [T, M, B, UL, LR], 6: [T, M, B, UL, LL, LR], 7: [T, [2.1, 0, 3, 4]], 8: [T, M, B, UL, UR, LL, LR], 9: [T, M, B, UL, UR, LR], '-': [M], '.': [[0, 0, .9, .9]], '|': [[1.05, 0, 1.95, 5]], '=': [[0, 1, 3, 1.9], [0, 3, 3, 3.9]], '#': [[0, 0, 3, 5]], H: [[0, 0, .9, 5], [2.1, 0, 3, 5], [.98, 2.05, 2.02, 2.95]], E: [[0, 0, .9, 5], [.98, 4.1, 3, 5], [.98, 2.05, 2.7, 2.95], [.98, 0, 3, .9]], F: [[0, 0, .9, 5], [.98, 4.1, 3, 5], [.98, 2.05, 2.7, 2.95]], L: [[0, 0, .9, 5], [.98, 0, 3, .9]], C: [[0, 0, .9, 5], [.98, 4.1, 3, 5], [.98, 0, 3, .9]] }
const SLANTS = { '^': [[[0, 0], [3, 0], [1.5, 5]]], '>': [[[0, 0], [3, 2.5], [0, 5]]], '<': [[[3, 0], [3, 5], [0, 2.5]]], v: [[[1.5, 0], [3, 5], [0, 5]]] }
// #endregion
