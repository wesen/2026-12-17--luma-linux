// What one can do to a thing that has been drawn already: bend its surface, cut it into slices and close the cuts, and find out where on it something could sit. wrongs.js works with nothing else.
//   new Draft('chest')          a heap (heap.js) that also remembers places: h.flat(…), h.edge(…), h.gap(…), h.seam(…), h.end(…), h.limb(…)
//   record                      what a thing is before it becomes a part: { name, high, bodies: [{ skins, places, frame, bends, grown }] }
//   skins                       Map: what it is made of -> a sheet of triangles (shapes.js)
//   warped(skins, p => p)       every corner somewhere else       refined(skins, .1)   no edge longer than ten centimeters
//   slab(skins, n, from, to)    whatever lies between two parallel planes, with closed ends
// No drawing, and nothing in here knows what a chest is.
import { part, compose, multiply, identity, point, unit, cross, aloft, noise, random, fail } from './core.js'
import { Sheet } from './shapes.js'
import { Heap } from './heap.js'

export const TAU = 2 * Math.PI, add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], lerp = (a, b, t) => a + (b - a) * t, mid = (a, b, t = .5) => a.map((v, i) => lerp(v, b[i], t)), hold = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, sin = d => Math.sin(d / 360 * TAU), cos = d => Math.cos(d / 360 * TAU), once = aloft([[0, 0, 0]])

// ---------------------------------------------------------------- drawing a thing

// #region draft
// While one draws a thing, one also says where its places are. The operations of wrongs.js hold on to them:
//   flat   a face with room for something: where its middle is, where it looks, how wide and how high it is. large: there is room only for something that does not mind handles and edges, such as a face behind it
//   edge   a line where teeth could stand, and where they would point. radial: 'in' or 'out', if they all point to its middle or away from it. mouth: here it would speak
//   gap    a slit or an opening: a line, and the direction in which something would come out
//   seam   a plane at which the thing can come open
//   end    a tip, a foot, a neck: where it is, where it points, how thick it is there
//   limb   a piece that can become longer: from where to where. Whatever lies behind it goes along
export const KINDS = ['flat', 'edge', 'gap', 'seam', 'end', 'limb']
export class Draft extends Heap {
  places = []
  constructor(name) { super(); this.name = name }
  aim(d) { const o = this.seen([0, 0, 0]); return unit(sub(this.seen(d), o)) }
  mark(kind, name, more) { const { line } = more; this.places.push({ kind, name, body: 0, ...more, ...line && Math.hypot(...sub(line[0], line.at(-1))) < 1e-5 && { closed: true } }); return this }          // a line that comes back to its beginning is a ring
  flat(name, at, out, wide, high = wide, up = null, more = {}) { const n = this.aim(out), u = up ? this.aim(up) : Math.abs(n[1]) > .9 ? this.aim([0, 0, -1]) : [0, 1, 0]; return this.mark('flat', name, { at: this.seen(at), out: n, up: u, wide, high, ...more }) }
  edge(name, line, out, more = {}) { return this.mark('edge', name, { line: line.map(p => this.seen(p)), out: this.aim(out), ...more, ...more.face && { face: this.aim(more.face) } }) }
  gap(name, line, out, more = {}) { return this.mark('gap', name, { line: line.map(p => this.seen(p)), out: this.aim(out), ...more }) }
  seam(name, at, out) { return this.mark('seam', name, { at: this.seen(at), out: this.aim(out) }) }
  end(name, at, out, r = .02) { return this.mark('end', name, { at: this.seen(at), out: this.aim(out), r }) }
  // wide: how far from its middle line whatever belongs to it lies. Without it, everything beyond its end goes along.
  limb(name, from, to, wide = Infinity) { return this.mark('limb', name, { from: this.seen(from), to: this.seen(to), wide }) }
  // A ring as a line: for rims.
  static ring([x, y, z], r, n = 24, from = 0, arc = 360, flat = 1) { return Array.from({ length: n + 1 }, (_, i) => { const a = from + arc * i / n; return [x + r * sin(a), y, z + r * cos(a) * flat] }) }
}
// #endregion

// #region skins
// A smooth surface through a grid of points: at(i, j) gives a point, or null where it is torn. closed: the last column meets the first one. kind may be a function of the row and the column, for bands of another color.
// It looks away from the point from. back: what its other side is made of, for whatever is thin.
export function woven(h, kind, rows, columns, at, { closed = false, back = null, thick = .003, from = null } = {}) {
  const P = Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: columns + 1 }, (_, j) => at(i, closed && j === columns ? 0 : j))), all = P.flat().filter(Boolean), m = from ?? [0, 1, 2].map(k => all.reduce((q, p) => q + p[k], 0) / all.length); let side = 0
  for (let i = 0; i < rows; i++) for (let j = 0; j < columns; j++) { const [a, b, c, d] = [P[i][j], P[i][j + 1], P[i + 1][j], P[i + 1][j + 1]]; if (a && b && c && d) side += dot(cross(sub(d, a), sub(c, b)), sub(mid(a, d), m)) }
  const make = (kind, flip, P) => {
    const of = typeof kind === 'function' ? kind : () => kind, put = new Map(), far = [0]; for (let i = 1; i <= rows; i++) far[i] = far[i - 1] + (P[i][0] && P[i - 1][0] ? Math.hypot(...sub(P[i][0], P[i - 1][0])) : .1)
    const vertex = (k, i, j) => { const key = `${k} ${i} ${j}`; if (!put.has(key)) put.set(key, h.of(k).vertex(h.seen(P[i][j]), far[i] / 12, j / columns)); return put.get(key) }
    for (let i = 0; i < rows; i++) for (let j = 0; j < columns; j++) { if (!P[i][j] || !P[i][j + 1] || !P[i + 1][j] || !P[i + 1][j + 1]) continue; const k = of(i, j), s = h.of(k), [a, b, c, d] = [vertex(k, i, j), vertex(k, i, j + 1), vertex(k, i + 1, j), vertex(k, i + 1, j + 1)]; flip ? s.index.push(a, c, b, b, c, d) : s.index.push(a, b, c, b, d, c) }
    if (closed) for (const k of new Set([...put.keys()].map(q => q.split(' ').slice(0, -2).join(' ')))) for (let i = 0; i <= rows; i++) { const a = put.get(`${k} ${i} 0`), b = put.get(`${k} ${i} ${columns}`); if (a !== undefined && b !== undefined) h.of(k).twins.push([a, b]) }
  }
  make(kind, side <= 0, P)
  if (back) make(back, side > 0, P.map((row, i) => row.map((p, j) => { if (!p) return null; const a = P[Math.max(0, i - 1)][j] ?? p, b = P[Math.min(rows, i + 1)][j] ?? p, c = P[i][closed ? (j - 1 + columns) % columns : Math.max(0, j - 1)] ?? p, d = P[i][closed ? (j + 1) % columns : Math.min(columns, j + 1)] ?? p, q = cross(sub(d, c), sub(b, a)), l = Math.hypot(...q) || 1; return add(p, q, (side > 0 ? -1 : 1) * thick / l) })))
  return h
}
// A body that has been turned, with soft forms: [[height, radius], …] from below to above. A point that is there twice is a corner. fine: how many rows between two points. bend: a lambda for whatever is not round.
export function turned(h, kind, profile, { sides = 24, fine = 3, at = [0, 0, 0], back = null, flat = 1, bend = null, thick = .003, from = null } = {}) {
  const rows = []; for (let i = 0; i < profile.length - 1; i++) { const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(k => profile[hold(k, 0, profile.length - 1)]); if (a && b[0] === c[0] && b[1] === c[1]) continue; for (let k = 0; k < fine; k++) { const t = k / fine, spline = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t), line = q => lerp(b[q], c[q], t), corner = i > 0 && a[0] === b[0] && a[1] === b[1] || i < profile.length - 2 && c[0] === d[0] && c[1] === d[1]; rows.push([(corner ? line : spline)(0), Math.max(0, (corner ? line : spline)(1))]) } } rows.push(profile.at(-1))
  const spot = (i, j) => { const a = j / sides * TAU, [y, r] = rows[i], p = [at[0] + r * Math.sin(a), at[1] + y, at[2] + r * Math.cos(a) * flat]; return bend ? bend(p, a, y, r) : p }
  return woven(h, typeof kind === 'function' ? (i, j) => kind(rows[i][0], j / sides, i) : kind, rows.length - 1, sides, spot, { closed: true, back, thick, from: from ?? [at[0], at[1] + (rows[0][0] + rows.at(-1)[0]) / 2, at[2]] })
}
const copied = s => Object.assign(new Sheet(), { position: s.position, along: s.along, across: s.across, index: s.index, twins: s.twins ?? [] })
export const warped = (skins, f) => new Map([...skins].map(([k, s]) => { const t = copied(s), P = s.position, Q = new Array(P.length); for (let i = 0; i < P.length; i += 3) { const p = f([P[i], P[i + 1], P[i + 2]]); Q[i] = p[0]; Q[i + 1] = p[1]; Q[i + 2] = p[2] } t.position = Q; return [k, t] }))
// The same, for whatever is only moved.
export const shifted = (skins, [x, y, z]) => new Map([...skins].map(([k, s]) => { const t = copied(s), P = s.position, n = P.length, Q = new Array(n); for (let i = 0; i < n; i += 3) { Q[i] = P[i] + x; Q[i + 1] = P[i + 1] + y; Q[i + 2] = P[i + 2] + z } t.position = Q; return [k, t] }))
export const boxOf = skins => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const s of skins.values()) for (let i = 0; i < s.position.length; i++) { const k = i % 3, v = s.position[i]; if (v < a[k]) a[k] = v; if (v > b[k]) b[k] = v } return { lo: a, hi: b, size: b.map((v, i) => v - a[i]), middle: a.map((v, i) => (v + b[i]) / 2) } }
export const trianglesOf = skins => [...skins.values()].reduce((n, s) => n + s.index.length / 3, 0)
// Several of them as one.
export function gathered(list) { const out = new Map(); for (const skins of list) for (const [k, s] of skins) { if (!out.has(k)) out.set(k, new Sheet()); const t = out.get(k), n = t.along.length; for (const v of s.position) t.position.push(v); for (const v of s.along) t.along.push(v); for (const v of s.across) t.across.push(v); for (const v of s.index) t.index.push(v + n); for (const [a, b] of s.twins ?? []) t.twins.push([a + n, b + n]) } return out }
// #endregion

// #region refined
// No edge longer than most: a number, or a lambda that is told the middle of the edge. An edge is halved, always in its middle, whoever it belongs to. So two faces that meet still meet.
export function refined(skins, most, rounds = 7) {
  const far = typeof most === 'function' ? most : () => most
  return new Map([...skins].map(([k, s]) => {
    const t = copied(s), P = [...s.position], U = [...s.along], V = [...s.across]; let I = s.index; const twins = [...s.twins ?? []], twin = new Map(); for (const [a, b] of twins) { twin.set(a, b); twin.set(b, a) }
    for (let round = 0; round < rounds; round++) {
      const halves = new Map(), half = (a, b) => { const key = a < b ? a * 1e6 + b : b * 1e6 + a; if (halves.has(key)) return halves.get(key); const x = (P[3 * a] + P[3 * b]) / 2, y = (P[3 * a + 1] + P[3 * b + 1]) / 2, z = (P[3 * a + 2] + P[3 * b + 2]) / 2, l = Math.hypot(P[3 * a] - P[3 * b], P[3 * a + 1] - P[3 * b + 1], P[3 * a + 2] - P[3 * b + 2]); let m = -1; if (l > far([x, y, z])) { m = U.length; P.push(x, y, z); U.push((U[a] + U[b]) / 2); V.push((V[a] + V[b]) / 2) } halves.set(key, m); return m }, J = []
      for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], p = half(a, b), q = half(b, c), r = half(c, a), n = (p >= 0) + (q >= 0) + (r >= 0)
        if (!n) { J.push(a, b, c); continue } if (n === 3) { J.push(a, p, r, p, b, q, r, q, c, p, q, r); continue }
        if (n === 1) { if (p >= 0) J.push(a, p, c, p, b, c); else if (q >= 0) J.push(b, q, a, q, c, a); else J.push(c, r, b, r, a, b); continue }
        if (p < 0) J.push(c, r, q, r, a, q, a, b, q); else if (q < 0) J.push(a, p, r, p, b, r, b, c, r); else J.push(b, q, p, q, c, p, c, a, p)
      }
      if (J.length === I.length) break; I = J
      for (const [key, m] of halves) if (m >= 0) { const a = Math.floor(key / 1e6), b = key % 1e6, c = twin.get(a), d = twin.get(b); if (c === undefined || d === undefined) continue; const o = halves.get(c < d ? c * 1e6 + d : d * 1e6 + c); if (o >= 0 && o !== m && !twin.has(m)) { twin.set(m, o); twin.set(o, m); twins.push([m, o]) } }
    }
    return [k, Object.assign(t, { position: P, along: U, across: V, index: I, twins })]
  }))
}
// #endregion

// ---------------------------------------------------------------- cutting

// #region closed
// Only whatever is closed on all sides has an inside. For every triangle: does its piece have one? A sheet of paper has none, and a cut through it leaves only a line.
const knownClosed = new WeakMap()
// Every place gets a number, and corners that lie at the same place get the same one. Places are counted in steps of a twentieth of a millimeter.
function placesOf_(many) {
  let size = 1; while (size < 2.5 * many + 16) size *= 2; const table = new Int32Array(size).fill(-1), X = new Int32Array(many), Y = new Int32Array(many), Z = new Int32Array(many); let n = 0
  return { id(x, y, z) { const a = Math.round(x * 2e4), b = Math.round(y * 2e4), c = Math.round(z * 2e4); let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) & size - 1; for (;;) { const v = table[h]; if (v < 0) { table[h] = n; X[n] = a; Y[n] = b; Z[n] = c; return n++ } if (X[v] === a && Y[v] === b && Z[v] === c) return v; h = h + 1 & size - 1 } }, get many() { return n } }
}
function closedIn(skins) {
  if (knownClosed.has(skins)) return knownClosed.get(skins)
  let all = 0, tris = 0; for (const s of skins.values()) { all += s.position.length / 3; tris += s.index.length / 3 } const at = placesOf_(all), V = new Int32Array(3 * tris); let q = 0
  for (const s of skins.values()) { const P = s.position, own = new Int32Array(P.length / 3); for (let i = 0; i < own.length; i++) own[i] = at.id(P[3 * i], P[3 * i + 1], P[3 * i + 2]); for (const v of s.index) V[q++] = own[v] }
  const N = at.many, up = new Int32Array(N); for (let i = 0; i < N; i++) up[i] = i; const root = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a }, edges = new Map()
  for (let t = 0; t < V.length; t += 3) { const [a, b, c] = [V[t], V[t + 1], V[t + 2]]; up[root(a)] = root(b); up[root(b)] = root(c); for (let e = 0; e < 3; e++) { const p = V[t + e], r = V[t + (e + 1) % 3]; if (p === r) continue; const key = p < r ? p * N + r : r * N + p; edges.set(key, (edges.get(key) ?? 0) + (p < r ? 1 : -1)) } }
  const open = new Uint8Array(N); for (const [key, n] of edges) if (n !== 0) open[root(Math.floor(key / N))] = 1
  const out = new Map(); q = 0; for (const [k, s] of skins) { const own = new Uint8Array(s.index.length / 3); for (let t = 0; t < own.length; t++, q += 3) own[t] = open[root(V[q])] ? 0 : 1; out.set(k, own) }
  knownClosed.set(skins, out); return out
}
// #endregion

// #region filled
// Lines around a body, all in the same direction, as one face: whatever is inside of at least one of them. Bands from below to above, each from a left line to a right one. A band goes on as long as both lines do.
export function filled(lines) {
  const S = lines.map(([a, b], i) => Object.assign([a, b], { i })).filter(([a, b]) => Math.abs(a[1] - b[1]) > 1e-6), ys = new Set(); for (const [a, b] of S) { ys.add(a[1]); ys.add(b[1]) }
  if (S.length < 420) for (let i = 0; i < S.length; i++) for (let j = 0; j < i; j++) { const [a, b] = S[i], [c, d] = S[j]; if (Math.max(a[0], b[0]) < Math.min(c[0], d[0]) || Math.max(c[0], d[0]) < Math.min(a[0], b[0])) continue; const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], q = rx * sy - ry * sx; if (Math.abs(q) < 1e-12) continue; const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / q, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / q; if (t > 1e-5 && t < 1 - 1e-5 && u > 1e-5 && u < 1 - 1e-5) ys.add(a[1] + t * ry) }
  const Y = [...ys].sort((a, b) => a - b).filter((v, i, l) => !i || v - l[i - 1] > 1e-6), at = ([a, b], y) => a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]), faces = []; let running = new Map()
  const close = r => { const { L, R, y0, y1 } = r, q = [[at(L, y0), y0], [at(R, y0), y0], [at(R, y1), y1], [at(L, y1), y1]]; if (Math.max(q[1][0] - q[0][0], q[2][0] - q[3][0]) > 1e-5) faces.push(q) }
  for (let i = 1; i < Y.length; i++) {
    const y0 = Y[i - 1], y1 = Y[i], y = (y0 + y1) / 2, on = []; for (const s of S) { const lo = Math.min(s[0][1], s[1][1]), hi = Math.max(s[0][1], s[1][1]); if (lo < y && hi > y) on.push([at(s, y), s, s[1][1] > s[0][1] ? 1 : -1]) } on.sort((a, b) => a[0] - b[0])
    const now = new Map(); let n = 0, L = null; for (const [, s, d] of on) { const was = n; n += d; if (!was && n) L = s; else if (was && !n) { const key = L.i * 1e5 + s.i, r = running.get(key); if (r && Math.abs(r.y1 - y0) < 1e-6) { r.y1 = y1; now.set(key, r); running.delete(key) } else now.set(key, { L, R: s, y0, y1 }) } }
    for (const r of running.values()) close(r); running = now
  } for (const r of running.values()) close(r)
  return faces
}
// #endregion

// #region scored
// Lines across a surface, at so many heights along n: every triangle that crosses one is parted there, and nothing comes apart. So a long smooth face gets corners at which it can bend.
export function scored(skins, n, heights) {
  n = unit(n); return new Map([...skins].map(([k, s]) => {
    const t = copied(s), P = [...s.position], U = [...s.along], V = [...s.across], twins = [...s.twins ?? []], twin = new Map(); for (const [a, b] of twins) { twin.set(a, b); twin.set(b, a) } let I = s.index; const far = i => P[3 * i] * n[0] + P[3 * i + 1] * n[1] + P[3 * i + 2] * n[2]
    for (const h of heights) {
      const own = new Map(), J = [], key = (a, b) => a < b ? a * 1e6 + b : b * 1e6 + a, between = (a, b) => { const q = key(a, b); let v = own.get(q); if (v === undefined) { const A = far(a), t = (h - A) / (far(b) - A); v = U.length; P.push(...[0, 1, 2].map(c => lerp(P[3 * a + c], P[3 * b + c], t))); U.push(lerp(U[a], U[b], t)); V.push(lerp(V[a], V[b], t)); own.set(q, v) } return v }
      for (let i = 0; i < I.length; i += 3) { let [a, b, c] = [I[i], I[i + 1], I[i + 2]]; const d = [a, b, c].map(v => far(v) - h).map(v => Math.abs(v) < 1e-6 ? 0 : v); if (Math.min(...d) >= 0 || Math.max(...d) <= 0) { J.push(a, b, c); continue } const z = d.indexOf(0); if (z >= 0) { [a, b, c] = [[a, b, c], [b, c, a], [c, a, b]][z]; const m = between(b, c); J.push(a, b, m, a, m, c); continue } const alone = d.findIndex((v, j) => d.every((w, l) => l === j || v * w < 0)); [a, b, c] = [[a, b, c], [b, c, a], [c, a, b]][alone]; const p = between(a, b), q = between(a, c); J.push(a, p, q, p, b, c, p, c, q) }
      I = J; for (const [q, m] of own) { const a = twin.get(Math.floor(q / 1e6)), b = twin.get(q % 1e6); if (a === undefined || b === undefined) continue; const o = own.get(key(a, b)); if (o !== undefined && o !== m && !twin.has(m)) { twin.set(m, o); twin.set(o, m); twins.push([m, o]) } }
    }
    return [k, Object.assign(t, { position: P, along: U, across: V, index: I, twins })]
  }))
}
// #endregion

// #region slab
// The piece of a thing between two planes: n is the direction in which one counts, from and to in meters. Infinity: no plane on this side. cut: what the new faces are made of, or null for none.
// lines: whoever wants to know them gets the outlines of both cuts, [[a, b], …] in the world of the thing.
export function slab(skins, n, from, to, { cut = 'cut', lines = null } = {}) {
  n = unit(n); const e = unit(cross(n, Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), f = cross(n, e), closed = closedIn(skins), out = new Map(), rims = [[], []]
  for (const [k, s] of skins) {
    const t = new Sheet(), P = s.position, all = P.length / 3, old = new Int32Array(all).fill(-1), own = new Map(), D = new Float64Array(all), far = [], sheet = closed.get(k), I = s.index; for (let i = 0; i < all; i++) D[i] = P[3 * i] * n[0] + P[3 * i + 1] * n[1] + P[3 * i + 2] * n[2]
    const keep = i => { let v = old[i]; if (v < 0) { v = old[i] = t.along.length; t.position.push(P[3 * i], P[3 * i + 1], P[3 * i + 2]); t.along.push(s.along[i]); t.across.push(s.across[i]); far[v] = D[i] } return v }
    const between = (a, b, h, side) => { const key = (a < b ? a * 1e6 + b : b * 1e6 + a) * 2 + side; let v = own.get(key); if (v === undefined) { const q = (h - far[a]) / (far[b] - far[a]), Q = t.position; v = t.vertex([0, 1, 2].map(c => lerp(Q[3 * a + c], Q[3 * b + c], q)), lerp(t.along[a], t.along[b], q), lerp(t.across[a], t.across[b], q)); far[v] = h; own.set(key, v) } return v }
    for (let i = 0; i < I.length; i += 3) {
      const a_ = D[I[i]], b_ = D[I[i + 1]], c_ = D[I[i + 2]]; if (a_ <= from && b_ <= from && c_ <= from || a_ >= to && b_ >= to && c_ >= to) continue; if (a_ >= from && b_ >= from && c_ >= from && a_ <= to && b_ <= to && c_ <= to) { t.index.push(keep(I[i]), keep(I[i + 1]), keep(I[i + 2])); continue } let ring = [keep(I[i]), keep(I[i + 1]), keep(I[i + 2])]
      for (const [h, side] of [[from, 0], [to, 1]]) { if (!isFinite(h)) continue; const inside = v => side ? far[v] <= h : far[v] >= h; if (ring.every(inside)) { continue } const next = []; let enter = null, leave = null; ring.forEach((a, j) => { const b = ring[(j + 1) % ring.length], A = inside(a), B = inside(b); if (A) next.push(a); if (A !== B) { const m = far[a] === h ? a : far[b] === h ? b : between(a, b, h, side); if (m !== a || !A) next.push(m); if (A) leave = m; else enter = m } }); ring = next.filter((v, j, l) => v !== l[(j + 1) % l.length]); if (leave !== null && enter !== null && leave !== enter && sheet[i / 3]) { const p = v => t.position.slice(3 * v, 3 * v + 3); rims[side].push([p(leave), p(enter)]) } if (ring.length < 3) break }
      for (let j = 2; j < ring.length; j++) t.index.push(ring[0], ring[j - 1], ring[j])
    }
    for (const [a, b] of s.twins ?? []) { const x = old[a], y = old[b]; if (x >= 0 && y >= 0) t.twins.push([x, y]) }
    // Where a tube closes, its new corners are twins as well.
    const spots = new Map(); for (const v of own.values()) { const key = [0, 1, 2].map(c => Math.round(t.position[3 * v + c] * 2e4)).join(); if (spots.has(key)) t.twins.push([spots.get(key), v]); else spots.set(key, v) }
    if (t.index.length) out.set(k, t)
  }
  if (cut) for (const side of [0, 1]) {
    const h = side ? to : from; if (!isFinite(h) || !rims[side].length) continue; if (!out.has(cut)) out.set(cut, new Sheet()); const t = out.get(cut), flat = p => [dot(p, e), dot(p, f)], solid = p => add(add(n.map(v => v * h), e, p[0]), f, p[1])
    for (const q of filled(rims[side].map(l => l.map(flat)))) { const v = q.map(p => t.vertex(solid(p), p[1] / 12, p[0] / 20)); side ? t.index.push(v[0], v[1], v[2], v[0], v[2], v[3]) : t.index.push(v[0], v[2], v[1], v[0], v[3], v[2]) }
  }
  if (lines) lines.push(...rims); return out
}
// #endregion

// ---------------------------------------------------------------- where a surface is

// #region struck
// Who goes from a point in one direction: where does he meet the surface first? Gives { at, out, far, kind }, or null. out looks back to him, and kind is what it is made of there.
export function struck(skins, from, d, most = Infinity) {
  let best = most, n = null, kind = null; for (const [k_, s] of skins) { const P = s.position, I = s.index; for (let t = 0; t < I.length; t += 3) {
    const a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], px = d[1] * vz - d[2] * vy, py = d[2] * vx - d[0] * vz, pz = d[0] * vy - d[1] * vx, q = ux * px + uy * py + uz * pz; if (q > -1e-12 && q < 1e-12) continue
    const k = 1 / q, tx = from[0] - P[a], ty = from[1] - P[a + 1], tz = from[2] - P[a + 2], u = k * (tx * px + ty * py + tz * pz); if (u < -1e-6 || u > 1 + 1e-6) continue; const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, v = k * (d[0] * qx + d[1] * qy + d[2] * qz); if (v < -1e-6 || u + v > 1 + 1e-6) continue
    const r = k * (vx * qx + vy * qy + vz * qz); if (r > 1e-6 && r < best) { best = r; kind = k_; n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] }
  } } if (!n) return null; const l = Math.hypot(...n) || 1, side = dot(n, d) > 0 ? -1 : 1; return { at: add(from, d, best), out: n.map(v => side * v / l), far: best, kind }
}
// #endregion

// #region relief
// A face as a landscape: how far its surface comes out at x, from -1 to 1 across it, and y, from -1.3 at the chin to 1.3 at the hair. Closed lids, a long nose, a closed mouth. smile: from -1 to 1. Without the round of the head, that is the matter of whoever uses it.
export const mouthLine = (x, smile = 0) => -.44 + smile * .64 * x * x
export function relief(x, y, smile = 0) {
  const bell = (x, y = 0) => Math.exp(-x * x - y * y), a = Math.abs(x); return .27 * bell(x / (.10 + .10 * soft(.35, -.12, y))) * soft(.42, .10, y) * soft(-.21, -.11, y) * (1 - .55 * soft(.05, .42, y)) + .065 * bell((y - .42 + .10 * x * x) / .09) * soft(.04, .18, a) * soft(.80, .55, a)
    - .15 * bell((a - .37) / .21, (y - .23) / .13) + .085 * bell((a - .37) / .15, (y - .205) / .075) + .07 * bell((a - .50) / .22, (y + .14) / .22) + .10 * bell(x / .27, (y - mouthLine(x, smile) - .055) / .055) + .11 * bell(x / .24, (y - mouthLine(x, smile) + .065) / .06) - .05 * bell(x / .30, (y - mouthLine(x, smile)) / .03) + .08 * bell(x / .24, (y + .80) / .15)
}
// #endregion

// ---------------------------------------------------------------- a hand that is not quite steady

// #region tired
// Nothing that people have used for a long time is straight. Every thing leans a little, and its lines waver, slowly along its length: by about one part in a hundred of its size. Two of the same are never the same.
export function tired(size, seed, much = 1) {
  const rng = random('tired' + seed), a = .011 * size * much, w = 1 / (.55 * size), o = rng(0, 90), [lx, lz] = [rng(-1, 1), rng(-1, 1)].map(v => v * .018 * much), n = (p, q) => 2 * noise(p, q) - 1
  return ([x, y, z]) => [x + lx * y + a * n(y * w + o, z * w + x * .3 * w), y + .6 * a * n(x * w + o + 7, z * w + 3) * soft(0, .12 * size, y), z + lz * y + a * n(y * w + o + 19, x * w)]
}
export const bendPlaces = (places, f) => places.map(p => ({ ...p, ...p.at && { at: f(p.at) }, ...p.line && { line: p.line.map(f) }, ...p.from && { from: f(p.from), to: f(p.to) } }))
// #endregion
void part; void compose; void multiply; void identity; void point; void fail
