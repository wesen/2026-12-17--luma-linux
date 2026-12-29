// Figures: a body in which every measure is a number.
//   figure({ leg: 5.4, wear: 'kimono' }, { hands: [[.3, 0, .9], [-.3, 0, .9]] })
// The first list says how somebody is built, in meters. A number that is not given is that of an ordinary person of 1.7 meters, and a lambda gets it as usual: leg: ({ usual }) => 3 * usual.
// The second list says what he touches. Hands and feet are where it says, and the limbs find their way there, with as many elbows as they have.
// It is somebody first: weight on the feet, cloth that hangs from the shoulders and the hips, hands with bones. Then one measure is wrong, and it is very wrong.
// He stands on y = 0 and looks to +z, so his left side is where x is positive. Nothing here moves by itself: films.js makes a film of many poses, for crowds.
import { aloft, arrangement, frame, part, random, noise, mix, clamp, unit, cross, dot } from './core.js'
import { shape, Sheet } from './shapes.js'
import { SOMEBODY } from './press.js'
import { visage, USUAL as FACE } from './visage.js'

const TAU = 2 * Math.PI, RAD = Math.PI / 180, SIDES = [1, -1]
const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], minus = (a, b) => plus(a, b, -1), size = a => Math.hypot(a[0], a[1], a[2]), half = (a, b, t = .5) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }, hill = (v, wide) => Math.exp(-((v / wide) ** 2))
const across_ = (v, d) => { const s = plus(v, d, -dot(v, d)); return size(s) > 1e-5 ? unit(s) : unit(cross(d, Math.abs(d[0]) > .9 ? [0, 0, 1] : [1, 0, 0])) }          // what is left of a direction beside another one
const turn = (v, axis, a) => { const c = Math.cos(a), s = Math.sin(a); return plus(plus(v.map(q => q * c), cross(axis, v), s), axis, dot(axis, v) * (1 - c)) }

// ---------------------------------------------------------------- bones

// #region reach
// Bones that lead from one point to another. turns says how much of the bending each joint takes, and to which side: 1 towards the given direction, -1 away from it.
// With 1 everywhere they make an arch, with 1 and -1 in turn a folding ruler. How strongly they bend is the one number that has to be found: the end must lie where it shall be.
export function reach(from, to, lengths, toward = [0, 0, 1], turns = () => 1) {
  const way = minus(to, from), all = lengths.reduce((a, b) => a + b, 0), far = clamp(size(way), .02 * all, .9995 * all), ahead = unit(size(way) < 1e-6 ? [0, -1, 0] : way), out = across_(toward, ahead), n = lengths.length - 1, w = Array.from({ length: n }, (_, i) => turns({ i, n }))
  const lay = k => { let a = 0, x = 0, y = 0; return [[0, 0], ...lengths.map((l, i) => { if (i) a -= k * w[i - 1]; x += l * Math.cos(a); y += l * Math.sin(a); return [x, y] })] }, farOf = k => Math.hypot(...lay(k)[n + 1])
  let low = 0, high = 0; if (n) { const step = Math.PI / Math.max(...w.map(Math.abs), 1e-6) / 90; while (high < 90 * step && farOf(high) > far) { low = high; high += step } for (let i = 0; i < 30; i++) { const m = (low + high) / 2; if (farOf(m) > far) low = m; else high = m } }
  const P = lay(high), [x, y] = P[n + 1], l = Math.hypot(x, y) || 1, c = x / l, s = y / l; return P.map(([a, b]) => plus(plus(from, ahead, a * c + b * s), out, b * c - a * s))
}
// #endregion

// #region path
// A way along the bones, round at the joints. Rows of points, closer together where it bends. Each knows how far along it lies, its direction, how far the next joint is, and on which side the inside of the bend is.
export function pathOf(joints, { round = .06, rows = 24, near = .1 } = {}) {
  const J = joints, n = J.length - 1, raw = [], long = Array.from({ length: n }, (_, i) => size(minus(J[i + 1], J[i])))
  const add = p => { if (!raw.length || size(minus(p, raw.at(-1))) > 1e-4) raw.push(p) }; add(J[0])
  for (let i = 1; i < n; i++) { const r = Math.min(typeof round === 'function' ? round(i) : round, .46 * long[i - 1], .46 * long[i]), a = plus(J[i], unit(minus(J[i - 1], J[i])), r), b = plus(J[i], unit(minus(J[i + 1], J[i])), r); for (let k = 0; k <= 8; k++) { const t = k / 8; add(half(half(a, J[i], t), half(J[i], b, t), t)) } } add(J[n])
  const S = [0]; for (let i = 1; i < raw.length; i++) S.push(S[i - 1] + size(minus(raw[i], raw[i - 1]))); const all = S.at(-1)
  const at = s => { const q = clamp(s, 0, all); let i = 1; while (i < S.length - 1 && S[i] < q) i++; return half(raw[i - 1], raw[i], (q - S[i - 1]) / (S[i] - S[i - 1] || 1)) }
  const joints_ = []; { let s = 0; for (let i = 1; i < n; i++) { s += long[i - 1]; let best = 0, d = 1e9; for (let k = 0; k < raw.length; k++) { const q = size(minus(raw[k], J[i])); if (q < d) { d = q; best = k } } joints_.push({ s: S[best], p: J[i], inner: unit(plus(plus(unit(minus(J[i - 1], J[i])), unit(minus(J[i + 1], J[i]))), [0, 1e-6, 0])), bend: Math.acos(clamp(dot(unit(minus(J[i], J[i - 1])), unit(minus(J[i + 1], J[i]))), -1, 1)) }) } }
  // Where the rows lie: half of them in even steps, and the others around the joints.
  const dense = s => 1 + joints_.reduce((a, j) => a + (j.bend > .15 ? 3.2 * hill(s - j.s, near) : 0), 0), M = 240, W = [0]; for (let i = 1; i <= M; i++) W.push(W[i - 1] + dense(all * (i - .5) / M))
  const list = Array.from({ length: rows + 1 }, (_, k) => { const q = W[M] * k / rows; let i = 1; while (i < M && W[i] < q) i++; return all * (i - 1 + (q - W[i - 1]) / (W[i] - W[i - 1])) / M })
  const e = Math.min(.012, all / 50), of = s => { const j = joints_.reduce((b, q) => Math.abs(q.s - s) < Math.abs((b?.s ?? 1e9) - s) ? q : b, null); return { s, p: at(s), d: unit(minus(at(s + e), at(s - e))), joint: j, off: j ? s - j.s : 1e9 } }
  return { long: all, at, of, list: list.map(of), joints: joints_ }
}
// Take a direction along such a way, and turn it only as much as the way does.
const carried = (list, front) => { let f = across_(front, list[0].d); return list.map((q, i) => { if (i) f = across_(f, q.d); return { ...q, f } }) }
// #endregion

// ---------------------------------------------------------------- cloth and skin

// #region grid
// A surface along a way: rows of points around it. width({ s, u, v, e, q }) says how far it is from the middle to the skin in the direction e. v runs around, from 0 to 1, with .5 in front, and u along.
// It can be asked where a place on it is: at(s, v, lift). So lines, buttons and belts can lie on it.
export function grid(list, width, { sides = 14 } = {}) {
  const rows = list.map((q, j) => { const side = cross(q.f, q.d); return Array.from({ length: sides }, (_, i) => { const v = i / sides, a = TAU * (v - .5), e = plus(q.f.map(x => x * Math.cos(a)), side, Math.sin(a)), w = width({ s: q.s, u: j / (list.length - 1), v, e, q, side, a }); return Array.isArray(w) ? w : plus(q.p, e, w) }) })
  return gridOf(rows, list.map(q => q.s))
}
export function gridOf(rows, S) {
  const n = rows[0].length, m = rows.length, N = rows.map((r, j) => r.map((p, i) => { const a = minus(rows[Math.min(m - 1, j + 1)][i], rows[Math.max(0, j - 1)][i]), b = minus(r[(i + 1) % n], r[(i + n - 1) % n]), q = cross(a, b); return size(q) > 1e-9 ? unit(q) : [0, 1, 0] }))
  const pick = (T, s, v) => { let j = 1; while (j < m - 1 && S[j] < s) j++; const t = clamp((s - S[j - 1]) / (S[j] - S[j - 1] || 1)), x = ((v % 1) + 1) % 1 * n, i = Math.floor(x) % n, k = (i + 1) % n, h = x - Math.floor(x); return half(half(T[j - 1][i], T[j - 1][k], h), half(T[j][i], T[j][k], h), t) }
  return { rows, S, N, n, m, long: S.at(-1), at: (s, v, lift = 0) => plus(pick(rows, s, v), unit(pick(N, s, v)), lift), out: (s, v) => unit(pick(N, s, v)) }
}
// #endregion

// Everything of one look goes into one sheet.
export class Tool {
  sheets = new Map(); fine = 1; steady = false          // fine: 1 for one who stands before us, .5 for a crowd, .3 for whoever is far away. Below .5 nobody has lines. steady: every line has the same number of points in every pose, for a film
  of(look) { if (!this.sheets.has(look)) this.sheets.set(look, new Sheet()); return this.sheets.get(look) }
  // ends: how it closes at its first and its last row: 'dome', 'flat', 'in' (one looks into it), or nothing.
  grid(look, g, { ends = [null, null], from = 0, to = g.m - 1, lift = 0, span = 1, thick = null } = {}) {
    const q = this.of(look), first = q.along.length, { n, S, N, rows } = g
    for (let j = from; j <= to; j++) { for (let i = 0; i <= n; i++) q.vertex(lift ? plus(rows[j][i % n], N[j][i % n], lift) : rows[j][i % n], S[j] / span, i / n); q.twins.push([first + (j - from) * (n + 1), first + (j - from) * (n + 1) + n]) }
    q.weave(first, to - from + 1, n + 1, false)
    for (const [j, how, out] of [[from, ends[0], -1], [to, ends[1], 1]]) if (how) {
      const row = first + (j - from) * (n + 1), ring = Array.from({ length: n }, (_, i) => q.position.slice(3 * (row + i), 3 * (row + i) + 3)), c = ring.reduce((a, p) => plus(a, p, 1 / n), [0, 0, 0]), k = j === from ? 1 : j - 1, d = unit(minus(c, rows[k].reduce((a, p) => plus(a, p, 1 / n), [0, 0, 0]))), r = Math.min(...ring.map(p => size(minus(p, c))))
      let last = row, inner = ring; if (how === 'in') { const deep = typeof thick === 'number' ? thick : Math.min(.06, r * 1.4), hole = this.of('dark'), a = hole.along.length; for (const [w, back] of [[.985, .001], [.9, deep]]) for (let i = 0; i <= n; i++) hole.vertex(plus(half(c, ring[i % n], w), d, -back), back, i / n); for (let i = 0; i < n; i++) { const [x, y, z, w] = [a + i, a + i + 1, a + n + 1 + i, a + n + 2 + i]; hole.index.push(...out > 0 ? [x, z, y, y, z, w] : [x, y, z, y, w, z]) } const m = hole.vertex(plus(c, d, -deep), 1, .5); for (let i = 0; i < n; i++) hole.index.push(...out > 0 ? [a + n + 1 + i, m, a + n + 2 + i] : [a + n + 2 + i, m, a + n + 1 + i]); continue }
      if (how === 'dome') for (const [w, up] of [[.72, .42]]) { const a = q.along.length; for (let i = 0; i <= n; i++) q.vertex(plus(half(c, inner[i % n], w), d, r * up), S[j] / span, i / n); for (let i = 0; i < n; i++) { const [x, y, z, k] = [last + i, last + i + 1, a + i, a + i + 1]; q.index.push(...out > 0 ? [x, z, y, y, z, k] : [x, y, z, y, k, z]) } last = a }
      const m = q.vertex(plus(c, d, how === 'dome' ? .6 * r : 0), S[j] / span, .5); for (let i = 0; i < n; i++) q.index.push(...out > 0 ? [last + i, m, last + i + 1] : [last + i + 1, m, last + i])
    }
    return g
  }
  // A line of ink that lies on a grid, from place to place, thin at both ends. In black cloth it is a line of light.
  line(look, g, places, { wide = .006, lift = .003, taper = [.15, .15], smooth = true } = {}) {
    if (this.fine < .5) return this
    const far = this.steady ? .09 * places.length : places.slice(1).reduce((s, [a, b], i) => s + size(minus(g.at(a, b), g.at(...places[i]))), 0), P = smooth ? through(places, Math.min(60, Math.max(5, places.length * 2, Math.ceil(far / .03)))) : places, pts = P.map(([s, v]) => g.at(s, v, lift)), out = P.map(([s, v]) => g.out(s, v)); return this.ribbon(look, pts, out, { wide, taper })
  }
  ribbon(look, pts, out, { wide = .006, taper = [.15, .15] } = {}) {
    if (this.fine < .5) return this
    const q = this.of(look), first = q.along.length, n = pts.length - 1
    pts.forEach((p, i) => { const d = unit(plus(minus(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)]), [1e-7, 0, 0])), b = unit(cross(out[i], d)), u = i / n, w = .5 * wide * Math.min(1, taper[0] ? .12 + u / taper[0] : 1, taper[1] ? .12 + (1 - u) / taper[1] : 1); q.vertex(plus(p, b, -w), u, 0); q.vertex(plus(p, b, w), u, 1) })
    for (let i = 0; i < n; i++) { const a = first + 2 * i; q.index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) } return this
  }
  // A small lump or plate: rings [[radius, height], …] around the direction up, at a point.
  knob(look, at, up, rings, { sides = 7, flat = 1, front = null } = {}) {
    if (this.fine < 1) { if (this.fine < .5 && rings[0][0] < .02) return this; sides = Math.max(4, Math.round(sides * this.fine)) }
    const q = this.of(look), d = unit(up), x = across_(front ?? [1, 0, .01], d), y = cross(x, d), first = q.along.length; for (const [r, h] of rings) for (let i = 0; i <= sides; i++) { const a = TAU * i / sides; q.vertex(plus(plus(plus(at, x, r * Math.cos(a)), y, flat * r * Math.sin(a)), d, h), h, i / sides) } q.weave(first, rings.length, sides + 1, false)
    const [r, h] = rings.at(-1); if (r > 1e-4) { const m = q.vertex(plus(at, d, h), h, .5), a = first + (rings.length - 1) * (sides + 1); for (let i = 0; i < sides; i++) q.index.push(a + i, m, a + i + 1) } return this
  }
}
const through = (P, n) => { const L = P.length - 1; if (L < 1) return P; return Array.from({ length: n + 1 }, (_, k) => { const s = L * k / n, i = Math.min(L - 1, Math.floor(s)), t = s - i, [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(q => P[clamp(q, 0, L)]); return a.map((_, x) => .5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t ** 3)) }) }
const table = (rows, s) => { if (s <= rows[0][0]) return rows[0].slice(1); for (let i = 1; i < rows.length; i++) if (s <= rows[i][0]) { const t = soft(0, 1, (s - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0])), a = rows[i - 1], b = rows[i]; return a.slice(1).map((v, k) => mix(v, b[k + 1], .5 * t + .5 * (s - a[0]) / (b[0] - a[0]))) } return rows.at(-1).slice(1) }

// ---------------------------------------------------------------- hands and feet

// #region hand
// A hand with bones. The arm begins at the origin and goes along +z, and the back of the hand is up. long: so much of the arm belongs to it. fingers: how many, reach: how long they are, joints: how many bones each has. curl: 0 straight, 1 a fist, or a lambda of { finger, joint }. side: 1 a left hand, -1 a right one.
export function handInto(cloth, { at = [0, 0, 0], out = [0, 0, 1], back = [0, 1, 0], side = 1, size: long_ = .212, curl = .25, spread = .12, fingers = 4, thumb = true, reach: far = 1, joints = 3, wide = 1, flat = 1, look = 'skin', ink = 'line', arm = 0, seed = 1, fine = 1 } = {}) {
  if (fine < .5) ink = null; const k = long_ / .192, z = unit(out), y = across_(back, z), x = cross(y, z), P = (a, b, c) => plus(plus(plus(at, x, a * k), y, b * k), z, c * k), rng = random(`hand ${seed}`), bend = typeof curl === 'function' ? curl : () => curl, W = wide
  // The palm: from the wrist to the knuckles, thicker on the side of the thumb.
  const rows = [[-.012 - arm / k, .0235, .0175, 0], ...arm ? [[-.012, .0225, .0165, 0]] : [], [.010, .0255, .0150, 0], [.034, .0345, .0142, 0], [.060, .0395, .0132, 0], [.078, .0400, .0120, 0], [.090, .0390, .0108, -.001], [.102, .035, .0085, -.003]].filter((_, i, l) => fine >= .5 || i === 0 || i === l.length - 1 || i % 2), n = fine < .5 ? 6 : fine < .9 ? 10 : 20, knuckle = (x, c) => fine < .9 ? 0 : [0, 1, 2, 3].reduce((h, i) => h + .0050 * hill(x + side * mix(.0305, -.0305, i / 3) * W, .0052) * hill(c - .091, .010) + .0012 * hill(x + side * mix(.018, -.018, i / 3) * W, .0030) * hill(c - .055, .030), 0)
  const g = gridOf(rows.map(([c, w, h, dy]) => Array.from({ length: n }, (_, i) => { const a = TAU * (i / n - .5), sx = Math.sin(a), cy = Math.cos(a), q = Math.sign(sx) * Math.abs(sx) ** .75 * w * W, thumbSide = -side * q > 0 ? 1 : 0; return P(-q, Math.sign(cy) * Math.abs(cy) ** .7 * h * flat * (cy < 0 ? 1 + .35 * thumbSide : 1) + dy + (cy > .2 ? knuckle(-q, c) : 0), c) })), rows.map(q => (q[0] + .012) * k + arm)); cloth.grid(look, g, { ends: [null, 'dome'] })
  if (fine < .25) { const g2 = gridOf([[.095, .034, .010], [.180, .020, .008]].map(([c, w, h]) => Array.from({ length: 5 }, (_, i) => { const a = TAU * (i / 5 - .5); return P(-Math.sin(a) * w * W, Math.cos(a) * h - 1.1 * (c - .09) * bend({ finger: 1, joint: 0 }), c) })), [0, 1]); cloth.grid(look, g2, { ends: [null, 'flat'] }); return { grid: g, palm: P(0, -.018, .06), at, z, y, x } }
  const finger = (base, dir, lens, bends, r, name) => {
    let d = unit(dir), up = [0, 1, 0], p = base; const pts = [p]; lens.forEach((l, i) => { const ax = unit(cross(d, up)); d = turn(d, ax, -bends[i]); up = turn(up, ax, -bends[i]); p = plus(p, d, l); pts.push(p) })
    const J = pts.map(q => P(...q)), w = pathOf(J, { round: .009 * k, rows: fine < .5 ? lens.length + 1 : fine < .9 ? 2 * lens.length + 2 : 6 + 4 * lens.length, near: .011 * k }), list = carried(w.list, plus(plus(x.map(v => v * up[0]), y, up[1]), z, up[2])), all = w.long
    const f = grid(list, ({ s, q }) => k * W * (r * (1 - .20 * s / all) * (.86 + .36 * (q.joint ? hill(q.off, .0085 * k) : 0)) * (1 - .55 * soft(.93, 1.02, s / all))), { sides: fine < .5 ? 4 : fine < .9 ? 5 : 8 }); cloth.grid(look, f, { ends: [null, 'dome'] })
    if (ink) { for (const j of w.joints) if (j.bend > .1 || cloth.steady) cloth.line(ink, f, [[j.s, .36], [j.s + .001, .5], [j.s, .64]], { wide: .0022 * k, lift: .0008 }); const e = all - .011 * k * Math.min(far, 2); cloth.line(ink, f, [[all - .001 * k, .36], [e, .40], [e - .002 * k, .5], [e, .60], [all - .001 * k, .64]], { wide: .0020 * k, lift: .0008 }) }
    return f
  }
  for (let i = 0; i < fingers; i++) {
    const t = fingers > 1 ? i / (fingers - 1) : .5, usual = [.084, .094, .088, .069], len = far * (fingers === 4 ? usual[i] : .091 - .02 * Math.abs(t - .4)), bx = -side * mix(.0315, -.0315, t), fan = -side * mix(1, -1, t) * spread, share = joints === 3 ? [.46, .30, .24] : Array.from({ length: joints }, () => 1 / joints), wild = rng(-.06, .06)
    finger([bx * W, -.002, [.094, .099, .095, .086][Math.round(3 * t)]], [fan + .3 * bx, -.03, 1], share.map(q => q * len), share.map((_, j) => (bend({ finger: i, joint: j }) + wild) * (joints === 3 ? [1.45, 1.75, 1.15][j] : 4.3 / joints)), [.0088, .0091, .0088, .0080][Math.round(3 * t)], i)
    if (ink) cloth.line(ink, g, [[(.034 + .012) * k + arm, .5 + side * .10 * (t - .5)], [(.088 + .012) * k + arm, .5 + side * .30 * (t - .5)]], { wide: .0024 * k, lift: .0008, taper: [.7, .3] })
  }
  if (thumb) { const c = bend({ finger: 4, joint: 0 }); finger([-side * .026 * W, -.006, .020], [-side * (.72 - .4 * c), -.12 - .55 * c, .72], [.040, .034 * far, .027 * far], [.05 + .2 * c, .12 + .5 * c, .15 + .7 * c], .0102, 4) }
  return { grid: g, palm: P(0, -.018, .06), at, z, y, x }
}
// #endregion

// #region foot
const SHOE_ = [[-.078, .008, .020, .034], [-.070, .026, .012, .052], [-.050, .034, .006, .068], [-.015, .036, .010, .078], [.020, .036, .012, .074], [.055, .040, .008, .056], [.095, .047, .004, .044], [.135, .046, .003, .038], [.165, .035, .004, .031], [.182, .016, .007, .023], [.187, .004, .011, .017]]
// A foot in a shoe, with its sole at the given point, right below the ankle. kind: 'shoe', 'boot', 'clog' (a board on two teeth), 'straw' (a sandal over a white sock), 'sock'.
export function footInto(cloth, { at = [0, 0, 0], out = [0, 0, 1], up = [0, 1, 0], size: long = .26, kind = 'shoe', wide = 1, look = 'shoe', ink = 'gleam', side = 1 } = {}) {
  const k = long / .265, z = unit(out), y = across_(up, z), x = cross(y, z), lift = kind === 'clog' ? .062 : kind === 'straw' ? .016 : 0, P = (a, b, c) => plus(plus(plus(at, x, a * k), y, b * k), z, c * k), n = cloth.fine < .9 ? 8 : 12, SHOE = cloth.fine < .5 ? SHOE_.filter((_, i) => i % 3 === 0 || i === SHOE_.length - 1) : SHOE_, sock = kind === 'clog' || kind === 'straw' || kind === 'sock'
  const g = gridOf(SHOE.map(([c, w, low, high]) => Array.from({ length: n }, (_, i) => { const a = TAU * (i / n - .5), s = Math.sin(a), q = Math.cos(a); return P(-Math.sign(s) * Math.abs(s) ** .7 * w * wide + side * -.006 * soft(.05, .16, c), lift + (q > 0 ? mix(.3, 1, Math.abs(q) ** .75) * (sock ? .94 : 1) * high : mix(.3 * high, low, soft(0, .5, -q))), c) })), SHOE.map(q => (q[0] + .078) * k)); cloth.grid(sock ? 'sock' : look, g, { ends: ['flat', 'flat'] })
  if (!sock) { cloth.line(ink, g, SHOE.slice(1, -1).map(([c]) => [(c + .078) * k, .27]), { wide: .004 * k, taper: [0, 0] }); cloth.line(ink, g, SHOE.slice(1, -1).map(([c]) => [(c + .078) * k, .73]), { wide: .004 * k, taper: [0, 0] }); cloth.line(ink, g, [[.185 * k, .38], [.178 * k, .5], [.185 * k, .62]], { wide: .0035 * k }) }
  const board = (a, b, c, d, e, f, name) => { const q = cloth.of(name), v = [[a, c, e], [b, c, e], [b, d, e], [a, d, e], [a, c, f], [b, c, f], [b, d, f], [a, d, f]].map(p => P(...p)); for (const F of [[0, 3, 2, 1], [4, 5, 6, 7], [0, 4, 7, 3], [1, 2, 6, 5], [3, 7, 6, 2], [0, 1, 5, 4]]) { const o = q.along.length; F.forEach((i, n) => q.vertex(v[i], n > 1 ? .1 : 0, n % 3 ? .1 : 0)); q.index.push(o, o + 1, o + 2, o, o + 2, o + 3) } }
  if (kind === 'clog') { board(-.045, .045, .046, .064, -.095, .175, 'wood'); board(-.045, .045, 0, .047, -.045, -.020, 'wood'); board(-.045, .045, 0, .047, .075, .100, 'wood') }
  if (kind === 'straw') board(-.045, .045, 0, .017, -.092, .180, 'wood')
  if (lift) for (const s of SIDES) cloth.line('band', g, [[.205 * k, .5], [.175 * k, .5 - .10 * s], [.115 * k, .5 - .25 * s]], { wide: .012 * k, lift: .003, taper: [0, 0] })
  return { grid: g, top: P(0, lift + .07, 0) }
}
// #endregion

// ---------------------------------------------------------------- the body

// #region measures
// What an ordinary person of 1.7 meters is like. leg goes from the hip to the ankle, arm from the shoulder to the wrist, trunk from the hips to where the neck begins.
export const USUAL = { leg: .82, arm: .54, hand: .212, foot: .26, trunk: .555, neck: .120, head: .240, shoulders: .345, hips: .19, ankle: .072 }
const measures = m => {
  const high = m.high ?? 1.7, k = high / 1.7, read = (name, about = {}) => { const usual = USUAL[name] * k, v = m[name]; return typeof v === 'function' ? v({ usual, high, ...about }) : v ?? usual }
  const count = (name, usual, about) => { const v = m[name]; return Math.max(0, Math.round(typeof v === 'function' ? v({ usual, ...about }) : v ?? usual)) }, factor = (name, about, usual = 1) => { const v = m[name]; return typeof v === 'function' ? v({ usual, ...about }) : v ?? usual }
  return { k, high, read, count, factor, fine: m.fine ?? 1, arms: m.arms ?? 2, legs: m.legs ?? 2, seed: m.seed ?? 1 }
}
// #endregion

// #region bones
// Where are all the bones? First the feet stand, then the hips find their place above them, then the trunk leans, and at last the arms go to what the hands touch.
export function bonesOf(m = {}, pose = {}) {
  const M = measures(m), { k, read, count, factor } = M, bend = (limb, about) => { const b = m.bends?.[limb]; return typeof b === 'function' ? b : () => b ?? 1 }
  const heading = (pose.turn ?? 0) * RAD, F = [Math.sin(heading), 0, Math.cos(heading)], X = [Math.cos(heading), 0, -Math.sin(heading)], here = pose.at ?? [0, 0, 0]
  // Feet: [x, y, z, which way they point, how far the toes are down]. They are measured from where he stands, and not from his hips.
  const wide = read('hips'), leg = SIDES.map(side => read('leg', { side })), ankle = read('ankle'), shoe = m.shoes === 'clog' ? .062 * k : m.shoes === 'straw' ? .016 * k : 0
  const feet = M.legs ? SIDES.map((side, i) => { const f = pose.feet?.[i] ?? [side * .5 * wide * 1.05, 0, i ? .03 * k : -.02 * k, side * 9], a = ((f[3] ?? side * 8) + (pose.turn ?? 0)) * RAD, t = (f[4] ?? 0) * RAD, out = [Math.sin(a) * Math.cos(t), -Math.sin(t), Math.cos(a) * Math.cos(t)], up = [Math.sin(a) * Math.sin(t), Math.cos(t), Math.cos(a) * Math.sin(t)], sole = plus(plus(plus(here, X, f[0]), [0, 1, 0], f[1] ?? 0), F, f[2] ?? 0); return { sole, out, up, ankle: plus(sole, up, ankle + shoe) } }) : []
  // Hips: above the feet, as high as the straighter leg allows, and more over the one that carries the weight. weight: 0 all of it on the right foot, 1 on the left.
  const weight = pose.weight ?? .5, given = pose.hips, mid = feet.length ? half(feet[1].ankle, feet[0].ankle, .5 + .62 * (weight - .5)) : plus(here, [0, .92 * k, 0]); let hips
  if (given) hips = plus(plus(plus(here, X, given[0]), [0, 1, 0], given[1]), F, given[2])
  else if (!feet.length) hips = mid
  else { const ease = pose.ease ?? .985, tall = SIDES.map((side, i) => { const h = plus(mid, X, side * wide / 2), d = Math.hypot(h[0] - feet[i].ankle[0], h[2] - feet[i].ankle[2]); return feet[i].ankle[1] + Math.sqrt(Math.max(.01, (ease * leg[i]) ** 2 - d * d)) }), light = Math.abs(weight - .5) > .2 ? weight > .5 ? tall[0] : tall[1] : Math.min(...tall); hips = [mid[0], Math.min(light, ...feet.map((f, i) => tall[i] + (Math.abs(weight - .5) > .2 ? .05 * k : 0))) - (pose.sink ?? 0), mid[2]] }
  // The trunk: it bends evenly from the hips to the neck. lean: [forwards, to his left], in degrees, stoop: how much more its upper end bends forwards. A chest that is given is reached.
  const trunk = read('trunk'), [fwd, side_] = pose.lean ?? [2, 0], stoop = pose.stoop ?? 8, twist = (pose.twist ?? 0) * RAD, tilt = weight === .5 ? 0 : (weight - .5) * 7, ribs = 10; let spine
  if (pose.chest) { const to = plus(plus(plus(here, X, pose.chest[0]), [0, 1, 0], pose.chest[1]), F, pose.chest[2]), n = Math.max(2, count('spines', 3)); spine = pathOf(reach(hips, to, Array(n).fill(Math.max(trunk, size(minus(to, hips)) * 1.002) / n), pose.back ?? F.map(v => -v), bend('trunk')), { round: .35 * trunk / n, rows: ribs }).list.map(q => q.p) }
  else { let p = hips; spine = [p]; for (let i = 0; i < ribs; i++) { const u = (i + .5) / ribs, a = (fwd * (.35 + .75 * u) + stoop * (u - .25)) * RAD, b = (side_ * (.4 + .6 * u) + tilt * (1.2 - 2 * u)) * RAD, d = unit(plus(plus([0, Math.cos(a) * Math.cos(b), 0], F, Math.sin(a)), X, Math.sin(b))); p = plus(p, d, trunk / ribs); spine.push(p) } }
  const spineAt = u => { const s = clamp(u) * (spine.length - 1), i = Math.min(spine.length - 2, Math.floor(s)); return half(spine[i], spine[i + 1], s - i) }, dirAt = u => unit(minus(spineAt(Math.min(1, u + .06)), spineAt(Math.max(0, u - .06))))
  const frameAt = u => { const d = dirAt(u), a = twist * soft(.1, .9, u), lie = pose.belly ? unit(pose.belly) : null, x0 = lie ? unit(cross(d, lie)) : plus(X.map(v => v * Math.cos(a)), F, -Math.sin(a)), x = across_(plus(x0, [0, 1, 0], Math.sin(tilt * RAD) * (1 - 2 * u)), d); return { p: spineAt(u), d, x, f: cross(x, d) } }
  const low = frameAt(0), top = frameAt(1), across = read('shoulders'), drop = .058 * k
  const joints = SIDES.map(side => plus(plus(hips, low.x, side * wide / 2), low.d, -.01 * k)), shoulders = SIDES.map((side, i) => plus(plus(plus(top.p, top.x, side * across / 2), top.d, -drop + (pose.shrug?.[i] ?? 0) * k), top.f, -.008 * k))
  const legs = feet.map((f, i) => { const side = SIDES[i], n = count('knees', 1, { side }), all = leg[i], l = n === 1 ? [.51 * all, .49 * all] : Array(n + 1).fill(all / (n + 1)), way = m.via?.legs?.[i] ?? pose.via?.legs?.[i], toward = pose.knees?.[i] ?? unit(plus(plus(F, f.out, .9), X, side * .12)); return { side, foot: f, joints: way ? [joints[i], ...way, f.ankle] : reach(joints[i], f.ankle, l, toward, bend('leg')) } })
  // Arms. A hand is [x, y, z], or { at, points, back, curl, grip, via }: at is what it touches, points where the fingers go, back where the back of the hand looks. Without a hand it hangs down.
  const arms = Array.from({ length: M.arms }, (_, i) => {
    const side = SIDES[i % 2], pair = i >> 1, from = plus(shoulders[i % 2], top.d, -.16 * k * pair), n = count('elbows', 1, { side, i }), all = read('arm', { side, i }), hand = read('hand', { side, i }), l = n === 1 ? [.53 * all, .47 * all] : Array(n + 1).fill(all / (n + 1)), g = pose.hands?.[i] ?? null, own = Array.isArray(g) ? { at: g } : g ?? {}, local = p => plus(plus(plus(here, X, p[0]), [0, 1, 0], p[1]), F, p[2]), dir = d => unit(plus(plus(X.map(v => v * d[0]), [0, 1, 0], d[1]), F, d[2]))
    const hang = [side * (.055 + .012 * (factor('wide', { part: 'arm' }) - 1)) * k, -all * .985 - .06 * k, .075 * k], at = own.at ? local(own.at) : plus(plus(plus(from, top.x, hang[0]), [0, 1, 0], hang[1]), top.f, hang[2]), points = own.points ? dir(own.points) : own.at ? null : unit(plus(plus([0, -1, 0], F, .22), X, -.05 * side)), back = own.back ? dir(own.back) : own.at ? [0, 1, 0] : unit(plus(X.map(v => v * side), F, .45))
    const out = points ?? unit(minus(at, plus(from, [0, -.2 * k, 0]))), y = across_(back, out), wrist = plus(plus(at, out, -.33 * hand), y, .10 * hand), toward = own.elbow ? dir(own.elbow) : unit(plus(plus(X.map(v => v * side * .55), [0, 1, 0], own.at && own.at[1] > 1.1 * k ? -.9 : -.35), F, -.75)), way = own.via?.map(local)
    const bones = way ? [from, ...way, wrist] : reach(from, wrist, l, toward, bend('arm'))          // what is too far away is not touched: the hand stays at the end of its arm
    return { side, i, hand: { size: hand, out, back: y, wrist: bones.at(-1), curl: own.curl ?? (own.grip ? 1.02 - 9 * own.grip : own.at ? .18 : .30), spread: own.spread ?? .1, given: own }, joints: bones }
  })
  // The neck goes on from the trunk, or to where the head shall be. The head looks at a point, or as far to the side and down as look says: [to his left, down, tilted], in degrees.
  const long = read('neck'), nn = count('necks', long > .4 ? 4 : 1), start = plus(top.p, top.d, -.012 * k), rises = unit(plus(plus(top.d, [0, 1, 0], .55), top.f, .16)), end = pose.head ? plus(plus(plus(here, X, pose.head[0]), [0, 1, 0], pose.head[1]), F, pose.head[2]) : plus(start, rises, long), nl = pose.via?.neck ? null : Array(nn + 1).fill(Math.max(long, size(minus(end, start)) * 1.001) / (nn + 1)), neck = pose.via?.neck ? [start, ...pose.via.neck.map(p => plus(plus(plus(here, X, p[0]), [0, 1, 0], p[1]), F, p[2])), end] : reach(start, end, nl, pose.bow ?? plus(top.f.map(v => -v), [0, 1, 0], .2), bend('neck'))
  const L = pose.look ?? [0, 4, 0], seen = !Array.isArray(L) && L.at ? unit(minus(plus(plus(plus(here, X, L.at[0]), [0, 1, 0], L.at[1]), F, L.at[2]), plus(end, [0, .09 * k, 0]))) : null, yaw = seen ? 0 : L[0] * RAD, pitch = seen ? 0 : L[1] * RAD, level = unit([top.f[0], .0, top.f[2]].map((v, i) => i === 1 ? 0 : v + (Math.abs(top.f[1]) > .97 ? F[i] : 0))), fx = seen ?? turn(plus(level.map(v => v * Math.cos(pitch)), [0, 1, 0], -Math.sin(pitch)), [0, 1, 0], yaw), roll = (L.roll ?? L[2] ?? 0) * RAD, up = turn(across_(pose.crown ?? [0, 1, 0], fx), fx, roll)
  return { ...M, m, pose, F, X, here, feet, hips, spine, frameAt, low, top, joints, shoulders, legs, arms, neck, head: { at: end, look: fx, up, size: read('head'), r: .052 * k * factor('wide', { part: 'neck', u: 1 }) } }
}
// #endregion

// ---------------------------------------------------------------- what he wears

// Folds of cloth: round ridges, and narrow valleys between them. Where they lie is a matter of luck, and the lines of ink lie in the valleys.
const pleats = (seed, n) => { const r = random(`folds ${seed}`), a = r(0, TAU), b = r(.4, 1), c = r(0, TAU), d = r(.3, .7), psi = (x, s) => n * x + a + b * Math.sin(2 * x + c) + d * Math.sin(3 * x + 1.7 * s + a) + .5 * s; return { at: (x, s) => Math.abs(Math.cos(psi(x, s) / 2)) - .62, valleys: s => { const out = []; let was = null; for (let i = 0; i <= 360; i++) { const x = -Math.PI + TAU * i / 360, v = Math.cos(psi(x, s) / 2); if (was !== null && v * was < 0) out.push(x / TAU + .5); was = v } return out } } }
// Creases of a sleeve or a trouser leg: across the limb, on the inner side of a bend, and a few all along where there is too much cloth.
const creases = (seed, k) => { const r = random(`creases ${seed}`), a = r(0, 9), b = r(.8, 1.2); return ({ s, e, q }) => { const j = q.joint; let w = .0035 * k * (noise(s / (.05 * k) + a, 9 * a + 2 * e[0] + 2 * e[2]) - .5); if (j && j.bend > .2) { const inner = Math.max(0, dot(e, j.inner)), near = hill(q.off, .085 * k), full = Math.min(1, j.bend); w += full * near * (inner ** 1.4 * .011 * k * Math.sin(TAU * q.off / (.040 * k * b) + a) + .006 * k * inner - .003 * k * Math.max(0, -dot(e, j.inner))) } return w } }

// #region coat
// One surface from the neck to the hem. Above the hips it goes along the trunk, and below them around both legs at once: as a rope would lie around them, only a little wider, and never much narrower than above, because cloth falls down.
// rows: [[place on the trunk from 1 at the neck to 0 at the hips, half the width, half the depth to the front, and to the back], …]
const TORSO = [[1.045, .046, .050, .050], [1.02, .060, .054, .060], [.99, .092, .060, .070], [.962, .126, .070, .080], [.925, .154, .084, .090], [.87, .170, .102, .098], [.78, .176, .116, .104], [.62, .170, .118, .100], [.44, .155, .110, .094], [.26, .160, .112, .104], [.10, .176, .114, .116], [0, .182, .114, .120]]
function robe(cloth, B, { look = 'coat', hem = .62, ease = .02, flare = .06, folds = 8, depth = .026, waist = 1, sides = 40, slim = 1, tight = false, rise = 0, seed = B.seed } = {}) {
  const { k, legs, frameAt, m, fine: F_ } = B; sides = Math.max(8, Math.round(sides * F_)); const W = (u, part = 'trunk') => { const v = m.wide; return typeof v === 'function' ? v({ usual: 1, part, u }) : v ?? 1 }, flat = u => { const v = m.flat; return typeof v === 'function' ? v({ usual: 1, u }) : v ?? 1 }, rows = [], S = [], P = pleats(seed, folds); let s = 0, last = null
  const push = (row, p) => { if (last) s += size(minus(p, last)); last = p; rows.push(row); S.push(s) }, slope = (sup, i) => (sup[(i + 1) % sides] - sup[(i + sides - 1) % sides]) / (2 * TAU / sides), dirs = (f, d) => { const side = cross(f, d); return Array.from({ length: sides }, (_, i) => { const a = TAU * (i / sides - .5); return { a, v: i / sides, e: plus(f.map(x => x * Math.cos(a)), side, Math.sin(a)), t: plus(f.map(x => -x * Math.sin(a)), side, Math.cos(a)) } }) }, fs = B.read('shoulders') / (.37 * k)
  const fine = Math.round(clamp(3 * F_ * B.read('trunk') / (.55 * k), 1, 40)), trunk = TORSO.flatMap((r, i) => i > 5 ? Array.from({ length: fine }, (_, q) => { const p = TORSO[i - 1], t = (q + 1) / fine; return r.map((v, x) => mix(p[x], v, t)) }) : [r])
  for (const [u, w, front, back] of trunk) { const q = u > 1 ? { ...frameAt(1), p: plus(frameAt(1).p, frameAt(1).d, (u - 1) * .555 * k) } : frameAt(u), down = q.d.map(v => -v), body = soft(.95, .3, u), belt = mix(1, waist, hill(u - .3, .2)), wide = (w + ease * soft(1, .85, u)) * k * W(u) * mix(fs, 1, soft(.8, .3, u)) * belt; const list = dirs(q.f, down), n = 1.72, sup = list.map(({ a }) => { const c = Math.cos(a), b = ((c > 0 ? front : back) + ease * soft(1, .85, u)) * k * W(u) * belt * flat(u); return ((wide * Math.abs(Math.sin(a))) ** n + (b * Math.abs(c)) ** n) ** (1 / n) }); push(list.map(({ a, e, t }, i) => plus(plus(q.p, e, sup[i] + k * depth * .22 * body * P.at(a, -.2) * soft(.0, .3, 1 - u)), t, slope(sup, i))), q.p) }
  const hipRow = rows.length - 1; let grids = null
  if (legs.length && hem > 0) {
    const L = legs.map(l => pathOf(l.joints, { round: .12 * k })), long = Math.min(...L.map(l => l.long)), end = Math.min(hem, long * .995), n = Math.max(3, Math.round(F_ * Math.max(6, Math.min(26, Math.round(end / (.055 * k)))))); let kept = null
    for (let j = 1; j <= n; j++) {
      const t = end * j / n, a = L[0].of(t), b = L[1].of(t), c = half(a.p, b.p), d = unit(plus(plus(a.d, b.d), [0, -.001, 0])), x = across_(B.low.x, d), f = cross(d, x), u = t / end, r = k * (mix(.102, slim * .080, soft(0, .5, t / (.8 * k))) + ease + flare * u) * W(-u, 'skirt'), list = dirs(f, d), sup = list.map(({ e }) => { const p = dot(minus(a.p, c), e), q = dot(minus(b.p, c), e), g = .03 * k; return .5 * (p + q + Math.sqrt((p - q) ** 2 + g * g)) + r * (1 + (flat(-u) - 1) * Math.abs(dot(e, f))) + .012 * k * hill(t, .1 * k) })
      // Cloth falls. Measured from where the last row was, it comes in by a small share only.
      if (kept) { const fall = clamp(-d[1]), shift = minus(kept.c, c); sup.forEach((h, i) => { const was = kept.sup[i] + dot(shift, list[i].e) - (tight ? .5 : .16) * (end / n); sup[i] = Math.max(h, mix(h, was, .9 * fall)) }) } kept = { c, sup: sup.slice() }
      const grown = k * depth * soft(.02, .9, u) * (tight ? .45 : 1)
      push(list.map(({ e, t: tan, a: g }, i) => plus(plus(c, e, sup[i] + grown * P.at(g, 1.2 * t / k)), tan, .94 * slope(sup, i))), c)
    }
  }
  const g = gridOf(rows, S); cloth.grid(look, g, { ends: ['flat', legs.length && hem > 0 ? 'in' : 'flat'], span: 1, thick: .22 * k })
  return Object.assign(g, { hip: S[hipRow], hipRow, valleys: P.valleys, k, waistRow: rows.findIndex((_, i) => trunk[i]?.[0] <= .42), rowOf: u => trunk.findIndex(r => r[0] <= u), sOf: u => { const i = trunk.findIndex(r => r[0] <= u); return S[i < 0 ? hipRow : i] } })
}
// Two or three lines in the valleys, from the hem upwards, each as long as it likes, and never one in every valley: a coat is one large shape. many: how many of them are seen from the front, and as many from behind.
function falls(cloth, g, look, { seed = 1, wide = .008, top = .12, many = 2 } = {}) { const r = random(`falls ${seed}`), low = g.long, all = g.valleys(1.2 * (low - g.hip) / g.k), order = all.map(v => [r(), v]).sort((a, b) => a[0] - b[0]).map(q => q[1]), front = order.filter(v => Math.abs(v - .5) < .25).slice(0, many), rear = order.filter(v => Math.abs(v - .5) >= .25).slice(0, many); for (const v of [...front, ...rear]) { const up = mix(g.hip, low, r(top, .62)), mid = (up + low) / 2; const near = s => { const all = g.valleys(1.2 * Math.max(0, s - g.hip) / g.k); return all.reduce((b, x) => Math.abs(x - v) < Math.abs(b - v) ? x : b, v) }; cloth.line(look, g, [[low - .004, near(low)], [mix(mid, low, .5), near(mix(mid, low, .5))], [mid, near(mid)], [up, near(up)]], { wide: wide * g.k, taper: [.02, .8] }) } return g }
// #endregion

// #region sleeve
// The last bone, a little longer or shorter.
const goesOn = (J, by) => { const n = J.length - 1; J[n] = plus(J[n], unit(minus(J[n], J[n - 1])), by); return J }
// Cloth around one limb. bag: how far it hangs down below the arm, for the sleeves of a kimono.
function sleeve(cloth, B, limb, { look = 'coat', ink = 'gleam', r = [.074, .062, .054], to = 0, from = 0, folds = 1, bag = null, sides = 14, cuff = 0, part_ = 'arm', ends = ['dome', 'in'], start = 0, lines = true, seed = 1 } = {}) {
  const { k, m } = B, W = m.wide; sides = Math.max(5, Math.round(sides * (B.fine ?? 1))); const wide = u => typeof W === 'function' ? W({ usual: 1, part: part_, u, side: limb.side }) : W ?? 1, J = goesOn(limb.joints.map(p => [...p]), to * k); if (part_ === 'arm') { const S = J[0], up = B.top.d, in_ = B.top.x.map(v => -v * limb.side); J.splice(0, 1, plus(plus(S, in_, .085 * k), up, .020 * k), plus(plus(S, in_, -.004 * k), up, .010 * k)) } const path = pathOf(J, { round: i => part_ === 'arm' && i === 1 ? .075 * k : .05 * k, near: .10 * k, rows: Math.round((B.fine ?? 1) * clamp(14 + 7 * (J.length - 2) + 3 * J.slice(1).reduce((n, p, i) => n + size(minus(p, J[i])), 0) / k, 16, 90) + 1e-3) }), list = carried(path.list, plus(B.top.f, [0, .2, 0])), C = creases(`${seed} ${limb.side} ${part_}`, k), long = list.at(-1).s
  const flat = typeof m.flat === 'function' ? m.flat({ usual: 1, u: .5, part: part_ }) : m.flat ?? 1, zed = B.F, rad = s => { const u = s / long; return k * wide(u) * (part_ === 'arm' ? mix(.52, 1, soft(0, .11 * k, s)) : 1) * (u < .5 ? mix(r[0], r[1], u * 2) : mix(r[1], r[2], u * 2 - 1)) }
  const bones = J.length - 1 - (part_ === 'arm' ? 1 : 0), knob = .05 + .07 * clamp(path.long / bones / (.30 * k) - 1, 0, 2.2), knobs = q => q.joint && !(part_ === 'arm' && q.joint === path.joints[0]) ? 1 + knob * hill(q.off, .075 * k * (1 + knob)) - .35 * knob : 1 - .35 * knob
  const g = grid(list, ({ s, e, q, a }) => {
    let w = rad(s) * knobs(q) * (1 + (flat - 1) * Math.abs(dot(e, zed))) + folds * C({ s, e, q })
    if (cuff && s > long - cuff * k) w += .006 * k
    if (!bag) return w
    // A bag of cloth hangs from the arm: a rope around the arm and a point far below it.
    const hang = bag.long * k * soft(bag.from * long, (bag.from + .16) * long, s), h = Math.max(w, .012 * k + hang * Math.max(0, -e[1]) ** 1.0), near = -e[1] > 0 ? 1 - (-e[1]) * .75 : 1; return h > w ? w * near + (h - w * near) * (-e[1]) ** 1.5 : w
  }, { sides })
  cloth.grid(look, g, { ends, span: 1 })
  if (lines && ink) { const rng = random(`sleeve ${seed} ${limb.side}`); for (const j of part_ === 'arm' ? path.joints.slice(1) : path.joints) if ((j.bend > .25 || cloth.steady) && j.s < long - .03 * k) { const q = g.S.findIndex(s => s >= j.s), at = list[Math.max(0, q)], side = cross(at.f, at.d), v = .5 + Math.atan2(dot(j.inner, side), dot(j.inner, at.f)) / TAU; for (const [ds, to_, dv] of [[-.02, -.10, .16], [.015, .09, -.17]]) cloth.line(ink, g, [[j.s + ds * k, v], [j.s + mix(ds, to_, .5) * k, v + dv * .55 * rng(.8, 1.2)], [j.s + to_ * k * rng(.8, 1.2), v + dv]], { wide: .0055 * k, taper: [.1, .8] }) } }
  return Object.assign(g, { path, list, rad })
}
// #endregion

// #region wear
// Buttons, collars and belts lie on the surface of the coat, at a place along it and around it. .5 is in front.
const buttons = (cloth, g, look, list, r = .011) => { for (const [s, v] of list) cloth.knob(look, g.at(s, v, .001), g.out(s, v), [[r * g.k, 0], [r * g.k, .004 * g.k], [r * .7 * g.k, .006 * g.k]], { sides: 8 }) }
const band = (cloth, g, look, from, to, lift, more = {}) => { const a = g.S.findIndex(s => s >= from), b = g.S.findIndex(s => s >= to); return cloth.grid(look, g, { from: Math.max(0, a), to: Math.max(a + 1, b < 0 ? g.m - 1 : b), lift, ends: ['flat', 'flat'], ...more }) }
// A collar that stands around the neck: a strip that follows the surface of the coat near the neck and leans outwards.
function collar(cloth, B, look, { high = .05, open = .10, out = .018, drop = .02, r = .064, ink = null } = {}) {
  const { k } = B, q = B.frameAt(1), n = 16, base = plus(q.p, q.d, -drop * k), rows = [0, 1].map(h => Array.from({ length: n + 1 }, (_, i) => { const v = mix(open, 1 - open, i / n), a = TAU * v, e = plus(q.f.map(x => x * Math.cos(a)), q.x, Math.sin(a)), front = Math.max(0, Math.cos(a)); return plus(plus(base, e, k * (r + h * out)), q.d, k * (h * high - .045 * front * (1 + .2 * h))) }))
  for (const [a, b, w] of [[0, 1, 0], [1, 0, .004]]) { const s = cloth.of(look), first = s.along.length; for (const j of [a, b]) rows[j].forEach((p, i) => s.vertex(plus(p, minus(p, base).map((x, t) => t === 1 ? 0 : x), -w * 10 * .1), j, i / n)); s.weave(first, 2, n + 1, false) }
  if (ink) cloth.ribbon(ink, rows[1], rows[1].map(p => unit(minus(p, base))), { wide: .006 * k, taper: [.05, .05] })
  return rows
}
const shoesOf = (cloth, B, kind) => B.feet.forEach((f, i) => footInto(cloth, { at: f.sole, out: f.out, up: f.up, size: B.read('foot', { side: SIDES[i] }), kind: B.m.shoes ?? kind, side: SIDES[i], wide: typeof B.m.wide === 'number' ? clamp(B.m.wide, .5, 1.6) : 1 }))
const trousers = (cloth, B, { look = 'trousers', ink = 'gleam', r = [.098, .072, .068], to = .030, seed = B.seed } = {}) => B.legs.map(l => { const g = sleeve(cloth, B, l, { look, ink, r, to, folds: 1.1, part_: 'leg', ends: ['dome', 'in'], sides: 14, seed: `leg ${seed}` }), long = g.long, rng = random(`trousers ${seed} ${l.side}`); if (ink) for (let i = 0; i < 1; i++) { const v = rng(.3, .7), s = long - rng(.02, .05) * B.k; cloth.line(ink, g, [[s, v - .14], [s - .012 * B.k, v], [s + .008 * B.k, v + .15]], { wide: .005 * B.k }) } return g })

// What a coat looks like from behind: the seam in its middle, and at the waist a short belt that holds nothing, with a button at either end.
const backOf = (cloth, g, k, belt = true) => { const s = g.sOf(.27); cloth.line('gleam', g, [[g.sOf(.98), 0], [g.sOf(.6), .004], [g.hip, 0], [g.long, -.004]], { wide: .0065 * k, taper: [.02, .02] }); if (belt) for (const d of [-.026, .026]) cloth.line('gleam', g, [-.095, -.048, 0, .048, .095].map(v => [s + d * k, v]), { wide: .0055 * k, taper: [0, 0] }); if (belt) buttons(cloth, g, 'button', [[s, -.076], [s, .076]], .0095) }

export const WEAR = {
  // A long coat over trousers, with a collar that stands up, two rows of buttons, and a line where it closes.
  // seam: one down the back, and half a belt with two buttons, so that one can tell a back from a front.
  coat(cloth, B, { hem = .60, belt = false, seam = false, ...how } = {}) {
    const k = B.k, g = robe(cloth, B, { hem: hem * k, ease: .024, flare: .055, folds: 7, depth: .030, ...how }), a = g.sOf(.86), h = g.hip, low = g.long; falls(cloth, g, 'gleam', { seed: B.seed })
    cloth.line('gleam', g, [[a, .515], [h, .53], [low, .535]], { wide: .006 * k, taper: [.05, .02] }); for (const s of SIDES) { cloth.line('gleam', g, [[g.sOf(1), .5 + .13 * s], [g.sOf(.93), .5 + .075 * s], [a + .02 * k, .5 + .015 * s]], { wide: .006 * k }); cloth.line('gleam', g, [[g.sOf(.95), .5 + .15 * s], [g.sOf(.90), .5 + .13 * s], [g.sOf(.885), .5 + .09 * s], [a + .02 * k, .5 + .015 * s]], { wide: .006 * k }); }
    buttons(cloth, g, 'button', [0, .14, .28, .42].flatMap(d => [[a + (.05 + d) * k, .475], [a + (.05 + d) * k, .555]]).filter(([s]) => s < h + .1 * k)); if (belt) band(cloth, g, 'coat', g.sOf(.40), g.sOf(.24), .008 * k); if (seam) backOf(cloth, g, k)
    collar(cloth, B, 'coat', { high: .062, open: .07, ink: 'gleam' }); B.arms.forEach(l => { const s = sleeve(cloth, B, l, { r: [.077, .066, .060], to: .015, cuff: 0 }); cloth.line('gleam', s, Array.from({ length: 9 }, (_, i) => [s.long - .055 * k, i / 8]), { wide: .005 * k, taper: [0, 0] }) }); trousers(cloth, B, { look: 'trousers' }); shoesOf(cloth, B, 'shoe'); return g
  },
  // Jacket with a standing collar and one row of buttons, a belt, trousers. For whoever has an office.
  uniform(cloth, B, { hem = .13, seam = false, ...how } = {}) {
    const k = B.k, g = robe(cloth, B, { hem: hem * k, ease: .010, flare: .018, folds: 5, depth: .010, waist: .97, ...how }), a = g.sOf(1), h = g.hip; cloth.line('gleam', g, [[a, .505], [h, .505], [g.long, .51]], { wide: .005 * k, taper: [0, 0] }); buttons(cloth, g, 'button', [.06, .16, .26, .36, .46].map(d => [a + d * k, .485]).filter(([s]) => s < g.long), .009)
    band(cloth, g, 'leather', g.sOf(.30), g.sOf(.12), .006 * k); if (seam) backOf(cloth, g, k, false); collar(cloth, B, 'coat', { high: .040, open: .03, out: .004, r: .060, ink: 'gleam' }); cloth.line('gleam', g, [[g.sOf(.76), .60], [g.sOf(.76), .69]], { wide: .010 * k, taper: [0, 0] });
    B.arms.forEach(l => { const s = sleeve(cloth, B, l, { r: [.069, .056, .048], to: .006 }); for (const d of [.05, .065]) cloth.line('gleam', s, Array.from({ length: 9 }, (_, i) => [s.long - d * k, i / 8]), { wide: .004 * k, taper: [0, 0] }) }); trousers(cloth, B, { look: 'trousers', r: [.094, .066, .056] }); shoesOf(cloth, B, 'shoe'); return g
  },
  // A kimono: narrow down to the ankles, sleeves like bags, one side over the other, and a belt.
  kimono(cloth, B, { hem = .76, sash = 'sash', ...how } = {}) {
    const k = B.k, g = robe(cloth, B, { look: 'robe', hem: hem * k, ease: .014, flare: .012, folds: 5, depth: .016, slim: .92, tight: true, ...how }), a = g.sOf(1.03), h = g.hip; falls(cloth, g, 'fold', { seed: B.seed, wide: .006, many: 2 })
    cloth.line('fold', g, [[g.sOf(.2), .47], [h, .45], [mix(h, g.long, .5), .44], [g.long, .43]], { wide: .008 * k, taper: [.05, .02] }); for (const s of [-1, 1]) { const C = [[a, .5 + .40 * s], [a, .5 + .25 * s], [g.sOf(.985), .5 + .15 * s], [g.sOf(.91), .5 + .075 * s], [g.sOf(.79), .5 + .012 * s], ...s > 0 ? [[g.sOf(.56), .5 - .065 * s]] : []]; cloth.line('collar', g, C, { wide: .038 * k, lift: s > 0 ? .010 * k : .005 * k, taper: [0, 0] }); cloth.line('line', g, C.map(([x, v]) => [x + .017 * k, v + .012 * s]), { wide: .004 * k, lift: s > 0 ? .0115 * k : .0065 * k, taper: [.1, .1] }) }
    band(cloth, g, sash, g.sOf(.56), g.sOf(.24), .012 * k); const q = B.frameAt(.44), back = plus(q.p, q.f, -.150 * k); cloth.knob(sash, back, q.f.map(v => -v), [[.085 * k, -.03 * k], [.092 * k, .012 * k], [.07 * k, .028 * k]], { sides: 4, flat: .8, front: plus(q.x, q.d, 1) })
    B.arms.forEach(l => sleeve(cloth, B, l, { look: 'robe', ink: 'fold', r: [.084, .080, .082], to: -.05, bag: { long: how.bag ?? .30, from: .30 }, sides: 20, ends: ['dome', 'in'] })); B.arms.forEach(l => sleeve(cloth, B, l, { look: 'skin', ink: null, r: [.050, .038, .029], ends: [null, null], lines: false, folds: 0, sides: 9 })); shins(cloth, B); shoesOf(cloth, B, 'clog'); return g
  },
  // A short jacket with a sash over tight trousers, for whoever works in the fields or in the water. bare: from so far down the legs are bare.
  work(cloth, B, { hem = .20, ...how } = {}) {
    const k = B.k, g = robe(cloth, B, { look: 'robe', hem: hem * k, ease: .012, flare: .030, folds: 6, depth: .016, ...how }), a = g.sOf(1.03); falls(cloth, g, 'fold', { seed: B.seed, wide: .006, top: .3, many: 1 }); for (const s of [-1, 1]) { const C = [[a, .5 + .40 * s], [a, .5 + .25 * s], [g.sOf(.985), .5 + .15 * s], [g.sOf(.91), .5 + .085 * s], [g.sOf(.76), .5 + .012 * s], ...s > 0 ? [[g.sOf(.50), .5 - .05 * s]] : []]; cloth.line('collar', g, C, { wide: .042 * k, lift: s > 0 ? .010 * k : .005 * k, taper: [0, 0] }) } band(cloth, g, 'sash', g.sOf(.40), g.sOf(.24), .010 * k)
    B.arms.forEach(l => { sleeve(cloth, B, l, { look: 'robe', ink: 'fold', r: [.074, .068, .066], to: -.10 }); sleeve(cloth, B, l, { look: 'skin', ink: null, r: [.048, .038, .029], ends: [null, null], lines: false, folds: 0, sides: 9 }) }); trousers(cloth, B, { look: 'under', ink: 'fold', r: [.082, .058, .046], to: .02 }); shoesOf(cloth, B, 'straw'); return g
  },
  // The same for work: sleeves tied up, and a white apron from the chest to the knees.
  apron(cloth, B, how = {}) { const k = B.k, g = WEAR.kimono(cloth, B, { bag: .12, sash: 'robe', ...how }); const a = g.sOf(.72), b = mix(g.hip, g.long, .72), s = cloth.of('apron'), n = 12, first = s.along.length, rows = 14; for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const t = j / rows, y = mix(a, b, t), w = mix(.12, .20, soft(.1, .5, t)); s.vertex(g.at(y, .5 + mix(-w, w, i / n), (.012 + .008 * t) * k), t, i / n) } s.weave(first, rows + 1, n + 1, false); cloth.line('line', g, Array.from({ length: 12 }, (_, i) => [g.sOf(.36), .26 + .48 * i / 11]), { wide: .03 * k, lift: .02 * k, taper: [0, 0] }); for (const v of [.44, .60]) cloth.line('line', g, [[g.sOf(.2), v], [mix(g.hip, b, .4), v + .005], [mix(g.hip, b, .85), v - .008]], { wide: .005 * k, lift: .021 * k, taper: [.5, .4] }); return g },
  // A coat of straw: two skirts of it, one over the shoulders and one around the hips, each as a row of bundles.
  straw(cloth, B, { hem = .34, ...how } = {}) {
    const k = B.k, g = robe(cloth, B, { look: 'under', hem: .55 * k, ease: 0, flare: 0, folds: 4, depth: .01, tight: true, ...how }), rng = random(`straw ${B.seed}`); B.arms.forEach(l => sleeve(cloth, B, l, { look: 'under', ink: null, r: [.062, .052, .046] })); trousers(cloth, B, { look: 'under', ink: null }); shoesOf(cloth, B, 'straw')
    const skirt = (from, long, out, many_) => { const many = Math.max(9, Math.round(many_ * B.fine)); for (let i = 0; i < many; i++) { const v = (i + rng(-.3, .3)) / many, s = g.sOf(from) + rng(0, .03) * k, p = g.at(s, v, .006 * k), e = g.out(s, v), l = long * k * rng(.8, 1.12), d = unit(plus([0, -1, 0], e, out * rng(.8, 1.2))), t = unit(cross(e, d)), q = cloth.of('straw'), first = q.along.length, w = rng(.030, .045) * k; for (const [u, wide, lift] of [[0, .35, .006], [.25, .8, .022], [.7, 1, .018], [1, .08, 0]]) for (const x of [-1, 0, 1]) q.vertex(plus(plus(plus(p, d, l * u), t, x * w * wide), e, k * (lift + (x ? 0 : .012))), l * u, (i + (x + 1) / 2) % 1); q.weave(first, 4, 3, false); for (const x of [-.4, .3]) cloth.ribbon('fold', [[.1], [.5], [.9]].map(([u]) => plus(plus(plus(p, d, l * u), t, x * w * .8), e, .034 * k)), [e, e, e], { wide: .004 * k, taper: [.3, .4] }) } }
    skirt(.30, hem + .30, .22, 26); skirt(.60, .42, .26, 26); skirt(1.0, .44, .42, 28); return g
  },
}
// Bare shins under a robe.
const shins = (cloth, B) => B.legs.forEach(l => sleeve(cloth, B, l, { look: 'skin', ink: null, r: [.07, .05, .036], ends: [null, null], lines: false, folds: 0, sides: 9, part_: 'leg' }))
// #endregion

// ---------------------------------------------------------------- the head, until there is a better one

// #region head
// eyes: false, for a head without any face. Looks at +z. The origin is the upper end of the neck, between the ears, where a head turns. An oval with ears, a nose, closed eyes and hair. visage.js brings real faces, and headed() puts any of them on.
const SKULL = [[-.050, .012, .064, .040], [-.043, .030, .078, .018], [-.026, .044, .085, -.026], [.000, .055, .088, -.060], [.032, .064, .089, -.084], [.066, .069, .088, -.098], [.100, .072, .087, -.104], [.130, .071, .082, -.102], [.156, .063, .070, -.090], [.176, .046, .050, -.068], [.186, .022, .022, -.036]]
function plainHead(cloth, { at, look, up, size: s }, { hair = 'short', eyes = true, seed = 1 } = {}) {
  const k = s / .235, z = unit(look), y = across_(up, z), x = cross(y, z), P = (a, b, c) => plus(plus(plus(at, x, a * k), y, (b - .025) * k), z, c * k), n = Math.max(7, Math.round(18 * cloth.fine))
  const g = gridOf(SKULL.map(([h, w, front, back]) => Array.from({ length: n }, (_, i) => { const a = TAU * (i / n - .5), c = Math.cos(a), q = Math.sin(a), mid = (front + back) / 2, d = (front - back) / 2; return P(-q * w * (c < 0 ? 1 : 1 - .06 * c), h, mid + d * Math.sign(c) * Math.abs(c) ** (c > 0 ? .82 : 1)) })), SKULL.map(q => (q[0] + .05) * k)); cloth.grid('skin', g, { ends: ['flat', 'flat'] })
  const flat = (name, list, w = .003) => cloth.ribbon(name, list.map(p => P(...p)), list.map(() => z), { wide: w * k, taper: [.3, .3] })
  if (eyes) { const q = cloth.of('skin'), o = q.along.length; for (const p of [[0, .074, .086], [-.013, .030, .086], [.013, .030, .086], [0, .034, .112], [0, .024, .090]]) q.vertex(P(...p), 0, .5); q.index.push(o, o + 1, o + 3, o, o + 3, o + 2, o + 1, o + 4, o + 3, o + 4, o + 2, o + 3); flat('line', [[-.012, .028, .098], [0, .023, .101], [.012, .028, .098]], .0035) }
  if (eyes) for (const e of SIDES) { flat('line', [[e * .017, .072, .0905], [e * .030, .068, .0885], [e * .045, .073, .080]], .0042); flat('line', [[e * .015, .094, .090], [e * .032, .101, .087], [e * .050, .095, .077]], .0045) } if (eyes) flat('line', [[-.020, .001, .0905], [0, -.001, .0935], [.020, .001, .0905]], .004)
  for (const e of SIDES) { cloth.knob('skin', P(e * .070, .056, -.010), plus(plus(x.map(v => v * e), z, -.35), y, .1), [[.018 * k, -.004 * k], [.020 * k, .006 * k], [.012 * k, .010 * k]], { sides: 8, flat: 1.5, front: z }); cloth.ribbon('line', [P(e * .081, .078, -.004), P(e * .086, .062, -.016), P(e * .080, .040, -.006)], Array(3).fill(plus(x.map(v => v * e), z, .3)), { wide: .003 * k }) }
  if (hair) { const long = hair === 'long', low = long ? -.17 : -.018, rows = [[.196, .010], [.192, .045], [.176, .064], [.150, .078], [.118, .0835], [.084, .083], [.050, .079], [.015, .070], [low, long ? .075 : .058]], wide = [.5, .5, .5, .43, .345, .318, .30, .285, .27], m = Math.max(8, Math.round(20 * cloth.fine)), r = rows.map(([h, w], j) => Array.from({ length: m + 1 }, (_, i) => { const v = mix(-wide[j], wide[j], i / m), a = TAU * v, back = j < 2 ? .8 : 1.32, c = -Math.cos(a), q = Math.sin(a); return P(-q * w, h, -.012 + (c < 0 ? c * w * back : c * w * (j < 4 ? 1.22 : 1.1))) })), q = cloth.of('hair'), first = q.along.length; r.forEach((row, j) => row.forEach((p, i) => q.vertex(p, j * .03 * k, 12 * i / m))); q.weave(first, rows.length, m + 1, false); for (let i = 1; i < 12; i++) { const c = Math.round(m * i / 12), pts = [2, 3, 4, 5, 6, 7, 8].filter(j => (i + j) % 7 > 1).map(j => plus(r[j][c], unit(minus(r[j][c], P(0, .08, -.02))), .002)); if (pts.length > 2 && Math.abs(i - 6) > 0) cloth.ribbon('gleam', pts, pts.map(p => unit(minus(p, P(0, .08, -.02)))), { wide: .0035 * k, taper: [.5, .5] }) } }
}
// #endregion
const HATS = {
  // The cap of an official: a low cylinder, a band, and a peak.
  cap(cloth, { at, look, up, size: s }) { const k = s / .235, z = unit(look), y = across_(up, z), p = plus(plus(at, y, .088 * k), z, -.010 * k), t = unit(plus(y, z, -.12)); cloth.knob('coat', p, t, [[.100 * k, 0], [.106 * k, .040 * k], [.126 * k, .066 * k], [.122 * k, .084 * k], [.06 * k, .094 * k]], { sides: 18, front: z, flat: 1 }); cloth.knob('gleam', p, t, [[.1015 * k, .010 * k], [.1035 * k, .016 * k]], { sides: 18, front: z }); cloth.knob('gleam', plus(plus(p, t, .034 * k), z, .100 * k), z, [[.012 * k, 0], [.010 * k, .005 * k]], { sides: 6 }); const q = cloth.of('leather'), x = cross(y, z), o = q.along.length, n = 8; for (const [r, h] of [[.098, .004], [.150, -.022]]) for (let i = 0; i <= n; i++) { const a = mix(-1.05, 1.05, i / n), d = r === .098 ? r : mix(.102, .150, Math.max(0, Math.cos(a * 1.45)) ** .6); q.vertex(plus(plus(plus(p, x, Math.sin(a) * Math.min(d, .118) * k), z, Math.cos(a) * d * k), y, h * k), h, i / n) } q.weave(o, 2, n + 1, false); q.weave(o, 2, n + 1, false); const last = q.index.length, m = 6 * n; for (let i = last - m; i < last; i += 3) [q.index[i + 1], q.index[i + 2]] = [q.index[i + 2], q.index[i + 1]] },
  // A wide hat of straw, as a cone.
  straw(cloth, { at, look, up, size: s }) { const k = s / .235, z = unit(look), y = across_(up, z), p = plus(at, y, .080 * k), n = 24; cloth.knob('straw', p, y, [[.300 * k, -.030 * k], [.305 * k, -.022 * k], [.20 * k, .056 * k], [.09 * k, .124 * k], [.012 * k, .156 * k]], { sides: n, front: z }); cloth.knob('dark', plus(p, y, -.012 * k), y.map(v => -v), [[.298 * k, 0], [.12 * k, -.04 * k]], { sides: 16, front: z }); const x = cross(y, z); for (let i = 0; i < 18; i++) { const a = TAU * i / 18, e = plus(x.map(v => v * Math.cos(a)), z, Math.sin(a)), f = unit(plus(y, e, .45)); cloth.ribbon('fold', [plus(plus(p, e, .28 * k), y, .012 * k), plus(plus(p, e, .16 * k), y, .086 * k), plus(plus(p, e, .05 * k), y, .138 * k)], [f, f, f], { wide: .004 * k, taper: [.1, .5] }) } },
}

// ---------------------------------------------------------------- how he hangs together

// #region warps
// Something that is done to a whole body when it is finished: every point goes somewhere else. They can be used one after the other.
export const WARPS = {
  // As flat as paper: everything lies on one plane, one hand's breadth or a hair apart.
  paper: (thick = .012, z = 0) => p => [p[0], p[1], z + thick * p[2]],
  // Cut into slices, neat as drawers, each a hand further to the side. shift gets the number of a slice.
  sliced: (high = .16, shift = i => [i % 2 ? .07 : -.05, 0]) => p => { const i = Math.floor(p[1] / high), [x, z] = shift(i); return [p[0] + x, p[1], p[2] + z] },
  // Rolled up like a carpet, from the ground upwards, around a core of radius r.
  rolled: (r = .06, from = .4, thick = .03) => p => { const s = p[1] - from; if (s < 0) return p; const c = thick / TAU, a = (Math.sqrt(r * r + 2 * c * s) - r) / c, R = r + c * a; return [p[0], from + R * Math.sin(a), p[2] - r + R * Math.cos(a) * 1] },
  // Folded once at a height, like a letter: what lies above comes down in front.
  folded: (at = .8, angle = 178, r = .02) => p => { const s = p[1] - at; if (s < 0) return p; const a = angle * RAD, arc = Math.min(s, r * a), t = arc / r, y = at + r * Math.sin(t), z = r * (1 - Math.cos(t)), rest = s - arc; const ny = Math.cos(t), nz = Math.sin(t); return [p[0], y + rest * ny - p[2] * nz, z + rest * nz + p[2] * ny] },
  // Laid along a line on the ground, as paper is laid around a corner: points [[x, z], …] from his left to his right. from: which x of his lies on the first point. lift: how far in front of the line he is.
  laid: (points, from = 1, thick = .02, lift = .006) => p => { let s = Math.max(0, from - p[0]), i = 0; const long = k => Math.hypot(points[k + 1][0] - points[k][0], points[k + 1][1] - points[k][1]); while (i < points.length - 2 && s > long(i)) s -= long(i++); const [a, b] = [points[i], points[i + 1]], l = long(i), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], h = lift + thick * (p[2] + .15); return [a[0] + d[0] * s + d[1] * h, p[1], a[1] + d[1] * s - d[0] * h] },
  // Stretched between two heights, by a factor. The rest keeps its measures.
  drawn: (a, b, by) => p => [p[0], p[1] < a ? p[1] : p[1] < b ? a + (p[1] - a) * by : p[1] + (b - a) * (by - 1), p[2]],
}
const warped = (cloth, list) => { for (const q of cloth.sheets.values()) for (let i = 0; i < q.position.length; i += 3) { let p = [q.position[i], q.position[i + 1], q.position[i + 2]]; for (const w of list) p = w(p); q.position[i] = p[0]; q.position[i + 1] = p[1]; q.position[i + 2] = p[2] } }
// #endregion

// ---------------------------------------------------------------- the figure

// What the looks are made of: a coat is black, a kimono is white, and lines are drawn only where they tell something. dye exchanges any of them: dye: { robe: 'ink', fold: 'foam' } is a black kimono.
export const LOOKS = {
  coat: { tint: 'ink', tone: 'black' }, trousers: { tint: 'ink', tone: 'black' }, robe: { tint: 'foam', marks: 'cloth' }, under: { tint: 'ink', tone: 'black' }, sash: { tint: 'ink', tone: 'black' }, collar: { tint: 'foam', marks: 'cloth' }, apron: { tint: 'foam', marks: 'cloth' }, straw: { tint: 'foam', marks: 'straw' }, skin: { tint: 'foam', marks: 'flesh', tone: 'white' },          // hands and necks are white in every light. In the dark they are what one sees
  hair: { tint: 'ink', tone: 'black' }, shoe: { tint: 'ink', tone: 'black' }, sock: { tint: 'foam', marks: 'cloth', tone: 'white' }, wood: { tint: 'foam' }, leather: { tint: 'ink', tone: 'black' }, button: { tint: 'foam', tone: 'white' }, band: { tint: 'ink', tone: 'black' }, dark: { tint: 'ink', tone: 'black' },
  line: { tint: 'ink', tone: 'black', line: true }, fold: { tint: 'ink', tone: 'black', line: true }, gleam: { tint: 'foam', tone: 'white', line: true },
}
// #region figure
// face: numbers for the head (visage.js): { open: .3, long: .5, hair: 'long' }. plain: true, for a simple head without a face of its own. head: null, for none.
// bodyFor() gives everything: the sheets by look, and the places where something can be put: head, hands, belt, shoulders. figure() makes a part of it.
export function bodyFor(m = {}, pose = {}) {
  const B = bonesOf(m, pose), cloth = new Tool(); cloth.fine = B.fine; cloth.steady = !!m.steady; const wear = m.wear ?? 'coat', robe_ = WEAR[wear](cloth, B, m.cut ?? {}), k = B.k
  // The neck, with its rings and two sinews.
  const w = pathOf(B.neck, { round: .5 * B.read('neck'), rows: Math.max(3, Math.round(B.fine * clamp(8 + 5 * B.read('neck') / k, 8, 60))) }), nr = u => k * .053 * (1 + .30 * hill(u, .22) + .04 * hill(u - 1, .2)) * (typeof m.wide === 'function' ? m.wide({ usual: 1, part: 'neck', u }) : 1), neck = grid(carried(w.list, B.top.f), ({ u, a }) => nr(u) * (1 - .06 * Math.abs(Math.sin(a))), { sides: Math.max(6, Math.round(12 * B.fine)) }); cloth.grid('skin', neck, { ends: [null, null] })
  for (const s of SIDES) cloth.line('line', neck, [[.02 * k, .5 + .04 * s], [.5 * neck.long, .5 + .13 * s], [.96 * neck.long, .5 + .25 * s]], { wide: .004 * k, lift: .001, taper: [.3, .6] }); for (let s = .10 * k, i = 0; s < neck.long - .05 * k; s += .06 * k, i++) cloth.line('line', neck, [[s, .40 - .03 * (i % 2)], [s + .006 * k, .5], [s, .60 + .03 * (i % 3)]], { wide: .003 * k, lift: .001 })
  const hands = B.arms.map(l => { const h = l.hand, g = m.gloves ? 'sock' : 'skin'; return m.hands === 0 ? null : handInto(cloth, { at: h.wrist, out: h.out, back: h.back, side: l.side, size: h.size, curl: h.curl, spread: h.spread, reach: B.factor('fingers', { side: l.side }), joints: m.knuckles ?? 3, fingers: m.fingerCount ?? 4, look: g, wide: typeof m.wide === 'number' ? clamp(m.wide, .6, 1.4) : 1, flat: typeof m.flat === 'number' ? Math.max(.2, m.flat) : 1, arm: .035 * k, fine: B.fine, seed: `${B.seed} ${l.i}` }) })
  if (m.plain && m.head !== null) plainHead(cloth, B.head, { hair: m.hair ?? 'short', eyes: m.eyes ?? true, seed: B.seed }); if (m.hat) HATS[m.hat](cloth, B.head)
  const list = m.warp ? [m.warp].flat() : []; if (list.length) warped(cloth, list)
  return { sheets: cloth.sheets, cloth, B, robe: robe_, head: B.head, hands: hands.map((h, i) => h && { at: h.palm, out: h.z, back: h.y, side: B.arms[i].side }), belt: { at: B.hips, up: B.low.d, front: B.low.f, r: .17 * k }, shoulders: B.shoulders, chest: B.frameAt(.8) }
}
const looksOf = (m, name) => { const base = LOOKS[name], own = m.dye?.[name]; return own ? { ...base, ...typeof own === 'string' ? { tint: own, tone: own === 'ink' ? 'black' : base.line || own === 'red' ? 'white' : undefined } : own } : base }
const dressed = (name, sheet, look, k) => { let p = part(name).shape(shape(name, () => sheet)).tint(look.tint); if (look.marks && look.marks !== 'plain') p = p.marks(MARKED[look.marks] ?? look.marks); if (look.shade) p = p.shade(look.shade); if (look.fade) p = p.fade(look.fade); if (look.tone) p = p.tone(look.tone); if (look.glow) p = p.glow(look.glow); return p }
// Arms and legs that belong to nobody one can see. at: the points through which it goes, in meters: the shoulder first, then every elbow, and at last the wrist. hand: as in a pose, without at.
export function limbFor(points, { wear = 'coat', side = 1, high = 1.7, hand = {}, seed = 1, wide = 1, fingers = 1, cut = {}, dye } = {}) {
  const k = high / 1.7, cloth = new Tool(), n = points.length, d = unit(minus(points[n - 1], points[n - 2])), B = { k, m: { wide, dye }, F: [0, 0, 1], seed, top: { f: [0, 0, 1], x: [1, 0, 0], d: [0, 1, 0] } }, l = { side, joints: points }, dress = { coat: { r: [.074, .066, .060], to: .015 }, uniform: { r: [.066, .056, .048], to: .006 }, kimono: { look: 'robe', ink: 'fold', r: [.078, .080, .082], to: -.05, bag: { long: .30, from: .45 }, sides: 20 }, work: { look: 'robe', ink: 'fold', r: [.070, .068, .066], to: -.10 } }[wear]
  const g = sleeve(cloth, B, l, { ...dress, ...cut, part_: 'limb', seed }); if (dress.look) sleeve(cloth, B, l, { look: 'skin', ink: null, r: [.046, .038, .029], ends: [null, null], lines: false, folds: 0, sides: 9, part_: 'limb' }); const h = handInto(cloth, { at: points[n - 1], out: hand.points ?? d, back: hand.back ?? [0, 1, 0], side, size: (hand.size ?? .212 * k), curl: hand.curl ?? .2, spread: hand.spread ?? .15, reach: fingers, arm: .035 * k, seed }); return { sheets: cloth.sheets, cloth, B, sleeve: g, hand: h }
}
// Until the press knows marks of its own for cloth, flesh and straw, they wear these.
export const MARKED = { cloth: 'plain', flesh: 'skin', straw: 'bark', hair: 'plain' }
const ONE = [[0, 0, 0]]
// The head of visage.js at the end of the neck. face: its numbers. What has been done to the whole body (warp) is done to the head as well.
const headed = (p, b, m) => {
  if (m.head === null || m.plain) return p; const { at, look, up, size: s } = b.head, M = frame(at, up, look), list = m.warp ? [m.warp].flat() : [], ax = [0, 4, 8].map(k => [M[k], M[k + 1], M[k + 2]]), bent = list.length ? q => { let w = [0, 1, 2].map(k => M[12 + k] + s / .24 * (q[0] * ax[0][k] + q[1] * ax[1][k] + q[2] * ax[2][k])); for (const f of list) w = f(w); const d = minus(w, at); return ax.map(a => dot(d, a) * .24 / s) } : null
  return p.emit(visage({ size: s, hair: !m.hat && ['kimono', 'apron'].includes(m.wear) ? 'knot' : 'cap', neck: .052 * (typeof m.wide === 'number' ? m.wide : 1), seed: b.B.seed, ...bent && { warp: bent }, ...'fall' in FACE && { fall: ax.map(a => -a[1]) }, ...m.face }), arrangement('neck', () => [{ m: M }]))
}
const partOf = (b, name, m) => { let p = part(name); for (const [look, sheet] of b.sheets) if (sheet.index.length) p = p.emit(dressed(`${name} ${look}`, sheet, looksOf(m, look)), aloft(ONE)); return p }
export function figure(m = {}, pose = {}, more = null) { const b = bodyFor(m, pose), p = headed(partOf(b, m.name ?? 'figure', m), b, m).printed({ darker: SOMEBODY }); return more?.(p, b) ?? p }          // somebody: in the dark a white line goes around him (ninetynine.js)
export const limb = (points, m = {}) => partOf(limbFor(points, m), m.name ?? 'limb', m).printed({ darker: SOMEBODY })
// #endregion
// #region pieces
// The same body for a throng (bodyOf in throng.js), so that forty of them cost one order: a list of { shape, limb, dye } and the paints in their order. limb: 0 for whatever stays with the body, or a lambda of a point: put your own numbers there, 1 to 19.
export function figurePieces(m = {}, pose = {}, limb_ = () => 0) {
  const b = bodyFor(m, pose), paints = [], known = new Map(), pieces = [...b.sheets].filter(([, s]) => s.index.length).map(([name, sheet]) => { const look = looksOf(m, name), paint = { tint: look.tint, ...look.marks && { marks: MARKED[look.marks] ?? look.marks }, ...look.tone && { tone: look.tone } }, key = JSON.stringify(paint); if (!known.has(key)) known.set(key, paints.push(paint) - 1); return { name, shape: shape(name, () => sheet), dye: known.get(key), limb: (x, y, z) => limb_([x, y, z], name) } })
  return { pieces, paints, body: b }
}
// #endregion
