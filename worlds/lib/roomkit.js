// Rooms that one can walk into: round walls with doors and windows in them, stairs along a wall, round floors, and what feet have to know of all that (feet.js).
// Angles are in degrees around the upright axis of the room: 0 is the front (+z), and 90 is to the right of whoever comes out of its door (+x).
import { clamp } from './core.js'
import { shape, Sheet, tube } from './shapes.js'
import { TAU, sin, cos } from './findkit.js'

export const around = (r, a, y = 0) => [r * sin(a), y, r * cos(a)]
export const wrap = d => ((d + 180) % 360 + 360) % 360 - 180

// #region openings
// An opening is { a, y, w, h, kind }: a and y are its middle, w half of its width in degrees, and h half of its height in meters. A 'round' one is a window, and a 'door' is open below.
// Between the net of the wall and the smooth outline of the opening lies a narrow frame. inner() says where the outline lies, seen from the point U, V of that frame, which goes from -1 to 1 both ways.
const K = .84, inner = (o, U, V) => {
  if (o.kind === 'door' && V <= 0) return [Math.sign(U) * Math.min(Math.abs(U), K), V]
  const c = Math.atan2(V, U), u = Math.cos(c), v = Math.sin(c), r = (Math.abs(u / K) ** 2.3 + Math.abs(v / K) ** 2.3) ** (-1 / 2.3); return [r * u, r * v]
}
// The outline as points [a, y], from the lower left corner over the top to the lower right one, and for a window all the way around.
export const outline = (o, n = 22, out = 1) => Array.from({ length: n + 1 }, (_, i) => {
  if (o.kind !== 'door') { const c = i / n * TAU; return [o.a + o.w * K * out * Math.cos(c), o.y + o.h * K * out * Math.sin(c)] }
  const t = i / n, side = .32; if (t < side) return [o.a - o.w * K * out, o.y - o.h + o.h * t / side]; if (t > 1 - side) return [o.a + o.w * K * out, o.y - o.h + o.h * (1 - t) / side]
  const c = Math.PI * (1 - (t - side) / (1 - 2 * side)), [u, v] = inner(o, Math.cos(c), Math.sin(c)); return [o.a + o.w * u * out, o.y + o.h * v * out]
})
// The net: its columns and its rows, with some more of both wherever something is cut out. from: where the net begins and closes. No opening may lie there.
export const netOf = ({ rows, step = 9, openings = [], from = -180 }) => {
  const four = [-1, -.5, 0, .5, 1], a = openings.flatMap(o => four.map(k => o.a + k * o.w)), y = openings.flatMap(o => four.map(k => o.y + k * o.h)), free = (list, gap) => v => !list.some(q => Math.abs(q - v) < gap)
  const cols = []; for (let v = from; v <= from + 360.001; v += step) if (v - from < 1 || v - from > 359 || free(a, .45 * step)(v)) cols.push(v); const sorted = list => [...new Set(list.map(v => +v.toFixed(3)))].sort((p, q) => p - q)
  return { cols: sorted([...cols, ...a]), rows: sorted([...rows.filter(free(y, .16)), ...y]), openings }
}
// #endregion

// #region wall
// A wall over such a net. at(a, y) says where a point of it lies. across goes from 0 to 3 around it: more than 5 would mean a torn sheet with holes (stage.js). inwards: it is seen from inside. share(a, y): how much of each of the colors in names, from 0 to 1.
export const wall = ({ cols, rows, openings }, at, { inwards = false, names = null, share = null, long = 9 } = {}) => shape('wall', () => {
  const s = new Sheet(), hue = [], n = cols.length, put = (a, y) => { if (share) hue.push(...share(a, y)); return s.vertex(at(a, y), y / long, (a - cols[0]) / 120) }
  // A triangle of points [vertex, a, y]. Its front is where one looks at it from.
  const tri = (p, q, r) => { const turn = (q[1] - p[1]) * (r[2] - p[2]) - (r[1] - p[1]) * (q[2] - p[2]); if (Math.abs(turn) < 1e-7) return; turn > 0 !== inwards ? s.index.push(p[0], q[0], r[0]) : s.index.push(p[0], r[0], q[0]) }
  const node = rows.map(y => cols.map(a => [put(a, y), a, y])), within = (a, y) => openings.some(o => Math.abs(a - o.a) < o.w && Math.abs(y - o.y) < o.h)
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - 1; i++) { if (within((cols[i] + cols[i + 1]) / 2, (rows[j] + rows[j + 1]) / 2)) continue; const [A, B, C, D] = [node[j][i], node[j][i + 1], node[j + 1][i], node[j + 1][i + 1]]; tri(A, B, C); tri(B, D, C) }
  for (const o of openings) {
    const find = (list, v) => list.reduce((best, q, i) => Math.abs(q - v) < Math.abs(list[best] - v) ? i : best, 0), [l, r, b, t] = [find(cols, o.a - o.w), find(cols, o.a + o.w), find(rows, o.y - o.h), find(rows, o.y + o.h)], edge = []
    for (let j = b; j <= t; j++) edge.push(node[j][l]); for (let i = l + 1; i <= r; i++) edge.push(node[t][i]); for (let j = t - 1; j >= b; j--) edge.push(node[j][r]); if (o.kind !== 'door') for (let i = r - 1; i >= l; i--) edge.push(node[b][i])
    const rim = edge.map(([, a, y]) => { const [u, v] = inner(o, clamp((a - o.a) / o.w, -1, 1), clamp((y - o.y) / o.h, -1, 1)), A = o.a + u * o.w, Y = o.y + v * o.h; return [put(A, Y), A, Y] })
    for (let i = 1; i < edge.length; i++) { tri(edge[i - 1], edge[i], rim[i]); tri(edge[i - 1], rim[i], rim[i - 1]) }
  }
  s.twins.push(...rows.map((_, j) => [node[j][0][0], node[j][n - 1][0]])); if (share) s.hue = { list: names, share: Float32Array.from(hue) }; return s
})
// What one sees of the thickness of a wall in an opening: from the outer wall to the inner one.
export const jamb = (o, from, to, { n = 22, rows = 2 } = {}) => shape('jamb', () => {
  const s = new Sheet(), line = outline(o, n), mid = [from(o.a, o.y), to(o.a, o.y)].reduce((a, b) => a.map((v, k) => (v + b[k]) / 2)); for (let j = 0; j <= rows; j++) for (const [a, y] of line) { const p = from(a, y), q = to(a, y), t = j / rows; s.vertex(p.map((v, k) => v + (q[k] - v) * t), t, 1 + (y - o.y) / o.h) }
  s.weave(0, rows + 1, line.length, false); const [A, B, C] = [0, 1, line.length].map(i => s.position.slice(3 * i, 3 * i + 3)), u = B.map((v, k) => v - A[k]), w = C.map((v, k) => v - A[k]), x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (x.reduce((d, v, k) => d + v * (mid[k] - A[k]), 0) > 0) s.index.reverse(); return s
})
// A frame around an opening: a branch that has been bent, or a rim of something softer. out: a little outside of the outline.
export const frame = (o, at, thick = .07, { out = 1.06, n = 20, sides = 6 } = {}) => tube(outline(o, n, out).map(([a, y]) => at(a, y)), thick).sides(sides).steps(2 * n)
// #endregion

// #region disc
// A round floor, or a ceiling (down: true), from the radius r0 to r1, without the pieces between the degrees of gaps [[from, to], …]. y may be a lambda of the radius.
export const disc = (r0, r1, y = 0, { gaps = [], step = 10, down = false, rings = 3, thick = 0 } = {}) => shape('disc', () => {
  const s = new Sheet(), high = typeof y === 'function' ? y : () => y, turns = []; for (let a = 0; a < 360; a += step) { const m = a + step / 2; if (!gaps.some(([p, q]) => ((m - p) % 360 + 360) % 360 < ((q - p) % 360 + 360) % 360)) turns.push(a) }
  const flat = (drop, down) => { for (const a of turns) { const first = s.along.length; for (const b of [a, a + step]) for (let k = 0; k <= rings; k++) { const r = r0 + (r1 - r0) * k / rings, [x, , z] = around(r, b); s.vertex([x, high(r) - drop, z], x / 1.3, z / 3) } for (let k = 0; k < rings; k++) { const A = first + k, B = A + 1, C = A + rings + 1, D = C + 1; down ? s.index.push(A, C, B, B, C, D) : s.index.push(A, B, C, B, D, C) } } }
  flat(0, down); if (thick) { flat(thick, !down); for (const a of turns) for (const [r, out] of [[r0, -1], [r1, 1]]) { const v = [a, a + step].flatMap(b => [0, thick].map(d => { const [x, , z] = around(r, b); return s.vertex([x, high(r) - d, z], b / 30, d) })); out > 0 ? s.index.push(v[0], v[1], v[2], v[1], v[3], v[2]) : s.index.push(v[0], v[2], v[1], v[1], v[2], v[3]) } } return s
})
// #endregion

// ---------------------------------------------------------------- what the feet have to know

// #region feet
// Walls as rows of circles [x, z, radius, top, base], for `solid` in a scene. gaps: [[from, to], …] in degrees, where one can go through. The circles stand outside of r, so there is r - .32 of room for somebody.
export const ring = (r, { gaps = [], base = -1, top = 9, wide = .42, middle = [0, 0], from = 0, to = 360 } = {}) => {
  const n = Math.ceil((to - from) / 360 * TAU * (r + wide) / (1.5 * wide)), out = []; for (let i = 0; i < n; i++) { const a = from + (i + .5) / n * (to - from); if (gaps.some(([p, q]) => ((a - p) % 360 + 360) % 360 < ((q - p) % 360 + 360) % 360)) continue; const [x, , z] = around(r + wide, a); out.push([middle[0] + x, middle[1] + z, wide, top, base]) } return out
}
// A row of circles along a line, from one point [x, z] to another.
export const fence = ([ax, az], [bx, bz], { base = -1, top = 9, wide = .3 } = {}) => { const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / (1.4 * wide))); return Array.from({ length: n + 1 }, (_, i) => [ax + (bx - ax) * i / n, az + (bz - az) * i / n, wide, top, base]) }
// A stair around the axis as decks: from the degrees a at the height y to the degrees b at the height z, in the middle of the steps at the radius r.
export const winding = (r, [a, y], [b, z], { wide = 1.2, step = 18 } = {}) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / step)), at = i => around(r, a + (b - a) * i / n, y + (z - y) * i / n); return Array.from({ length: n }, (_, i) => [at(i), at(i + 1), wide]) }
// A round floor as decks, like the slices of a cake.
export const cake = (r0, r1, y, { gaps = [], n = 16 } = {}) => Array.from({ length: n }, (_, i) => i / n * 360).filter(a => !gaps.some(([p, q]) => ((a - p) % 360 + 360) % 360 < ((q - p) % 360 + 360) % 360)).map(a => [around(r0, a, y), around(r1, a, y), 1.04 * TAU * r1 / n])
// #endregion
