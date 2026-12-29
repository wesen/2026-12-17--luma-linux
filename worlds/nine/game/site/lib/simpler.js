// Fewer triangles for the same form. A surface is taken apart into its pieces, and for every piece this file works out in which order its corners can be given up,
// and how far the surface moves with each of them. Then anybody can ask: which corners are left, if the surface may be so many meters beside the true one?
// No corner is ever moved, and none is new. So whatever a corner knows (its place on the marks, the way it faces, its color) stays right.
// No drawing.

const hypot = (x, y, z) => Math.sqrt(x * x + y * y + z * z)

// ---------------------------------------------------------------- corners in the same place

// #region weld
// Where a tube closes, two corners stand in one place, because the marks begin and end there. To find out what hangs together, they count as one.
// The answer has one number for each corner: the first corner that stands where it stands.
export function weld(P, close = 1e-5) {
  const n = P.length / 3, first = new Int32Array(n), size = 1 << Math.ceil(Math.log2(Math.max(4, 2.2 * n))), table = new Int32Array(size).fill(-1), q = 1 / close
  for (let i = 0; i < n; i++) {
    const x = Math.round(P[3 * i] * q), y = Math.round(P[3 * i + 1] * q), z = Math.round(P[3 * i + 2] * q)
    let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791); h = (h ^ h >>> 15) & size - 1
    for (;;) {
      const j = table[h]
      if (j < 0) { table[h] = i; first[i] = i; break }
      if (Math.round(P[3 * j] * q) === x && Math.round(P[3 * j + 1] * q) === y && Math.round(P[3 * j + 2] * q) === z) { first[i] = j; break }
      h = h + 1 & size - 1
    }
  }
  return first
}
// #endregion

// Which triangles hang together? A cushion of leaves is one surface with a hundred pieces.
function piecesOf(first, I) {
  const up = first.slice(), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }
  for (let t = 0; t < I.length; t += 3) { const a = root(first[I[t]]), b = root(first[I[t + 1]]), c = root(first[I[t + 2]]), m = Math.min(a, b, c); up[a] = up[b] = up[c] = m }
  const number = new Map(), list = []
  for (let t = 0; t < I.length; t += 3) { const r = root(first[I[t]]); let k = number.get(r); if (k === undefined) { number.set(r, k = list.length); list.push([]) } list[k].push(t) }
  return list
}

// ---------------------------------------------------------------- nets

// #region net
// Most surfaces of this book are nets: rows of corners, such as the rings of a tube. In a net, whole rows and whole columns can be given up, and what is left is a net again.
// How much is a row worth? As much as it stands beside the straight way from the row before it to the row behind it. The first and the last row stay. The one that is
// farthest from the straight way between them is worth the most, then the same question is asked for the two halves, and so on (Douglas and Peucker, 1973).
function worth(count, far, loop) {
  const out = new Float32Array(count), stack = []; out[0] = out[count - 1] = Infinity
  if (loop) { const a = Math.round((count - 1) / 3), b = Math.round((count - 1) * 2 / 3); out[a] = out[b] = Infinity; stack.push([0, a, Infinity], [a, b, Infinity], [b, count - 1, Infinity]) } else stack.push([0, count - 1, Infinity])          // a ring keeps three corners at least
  while (stack.length) {
    const [a, b, most] = stack.pop(); if (b - a < 2) continue
    let best = a + 1, d = -1; for (let k = a + 1; k < b; k++) { const q = far(k, a, b); if (q > d) { d = q; best = k } }
    d = Math.min(d, most); out[best] = d; stack.push([a, best, d], [best, b, d])          // nobody is worth more than whoever was taken before
  }
  return out
}
class Net {
  constructor(P, first, [from, rows, columns, closed], I) {
    Object.assign(this, { P, from, rows, columns, I, first })
    // closed: the last column goes on to the first one. Some rings repeat their first corner at the end instead.
    this.loop = closed || rows > 1 && [0, rows >> 1, rows - 1].every(j => first[from + j * columns] === first[from + j * columns + columns - 1]); this.closed = closed
    const n = this.wide = closed ? columns + 1 : columns, at = this.at = (j, i) => 3 * (from + j * columns + (i === columns ? 0 : i)), some = Math.max(1, Math.floor(columns / 8)), few = Math.max(1, Math.floor(rows / 8))
    // How far is the point p from the straight line between a and b?
    const beside = (p, a, b) => { const x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], u = P[p] - P[a], v = P[p + 1] - P[a + 1], w = P[p + 2] - P[a + 2], l = x * x + y * y + z * z, t = l > 0 ? Math.min(1, Math.max(0, (u * x + v * y + w * z) / l)) : 0; return hypot(u - t * x, v - t * y, w - t * z) }
    this.row = worth(rows, (k, a, b) => { let d = 0; for (let i = 0; i < n; i += some) d = Math.max(d, beside(at(k, i), at(a, i), at(b, i))); return d })
    this.column = worth(n, (k, a, b) => { let d = 0; for (let j = 0; j < rows; j += few) d = Math.max(d, beside(at(j, k), at(j, a), at(j, b))); return d }, this.loop)
    // The widest row stays as well. A leaf that is held by its two ends would have no width.
    const width = j => { let d = 0; for (let i = 1; i < n; i++) d = Math.max(d, hypot(P[at(j, i)] - P[at(j, 0)], P[at(j, i) + 1] - P[at(j, 0) + 1], P[at(j, i) + 2] - P[at(j, 0) + 2])); return d }
    this.widths = Float32Array.from({ length: rows }, (_, j) => width(j)); let w = 0; for (let j = 1; j < rows; j++) if (this.widths[j] > this.widths[w]) w = j
    if (this.widths[0] < .5 * this.widths[w] && this.widths[rows - 1] < .5 * this.widths[w]) this.row[w] = Infinity
    this.middle = w
  }
  // For every corner of the net: which corner takes its place, if the surface may move by so much?
  to(allowed, map) {
    const { rows, columns, wide, from, widths, middle, loop } = this, pick = (list, n) => { const kept = []; for (let k = 0; k < n; k++) if (list[k] > allowed) kept.push(k); const near = new Int32Array(n); let q = 0; for (let k = 0; k < n; k++) { while (q < kept.length - 1 && Math.abs(kept[q + 1] - k) < Math.abs(kept[q] - k)) q++; near[k] = kept[q] } return near }
    const J = pick(this.row, rows), C = pick(this.column, wide)
    for (let j = 0; j < rows; j++) { const r = J[j], point = (r === 0 || r === rows - 1) && widths[r] < Math.min(2 * allowed, .34 * widths[middle]); for (let i = 0; i < columns; i++) { const c = point ? loop ? 0 : columns >> 1 : C[i] === columns ? 0 : C[i]; map[from + j * columns + i] = from + r * columns + c } }          // an end that is nearly a point becomes one
  }
}
// #endregion

// ---------------------------------------------------------------- everything else

// #region give up
// Any other surface gives up one corner after the other. A corner moves along an edge onto its neighbor, and the triangles between them are gone.
// How far does the surface move with it? Every corner remembers the planes of all triangles that have ever met in it, as ten numbers from which the mean square of the distance
// to all of these planes can be read for any point (Garland and Heckbert, 1997). Whoever costs least goes first.
class Heap {
  constructor(n) { this.key = new Float64Array(n); this.at = new Int32Array(n).fill(-1); this.list = [] }
  put(v, key) {
    this.key[v] = key; let i = this.at[v]
    if (i < 0) { i = this.list.length; this.list.push(v); this.at[v] = i }
    this.rise(i); this.sink(this.at[v])
  }
  take() { const v = this.list[0]; this.drop(v); return v }
  drop(v) { const i = this.at[v]; if (i < 0) return; const last = this.list.pop(); this.at[v] = -1; if (last !== v) { this.list[i] = last; this.at[last] = i; this.rise(i); this.sink(this.at[last]) } }
  rise(i) { const { list, key, at } = this, v = list[i]; while (i > 0) { const p = i - 1 >> 1; if (key[list[p]] <= key[v]) break; list[i] = list[p]; at[list[i]] = i; i = p } list[i] = v; at[v] = i }
  sink(i) { const { list, key, at } = this, v = list[i], n = list.length; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && key[list[c + 1]] < key[list[c]]) c++; if (key[list[c]] >= key[v]) break; list[i] = list[c]; at[list[i]] = i; i = c } list[i] = v; at[v] = i }
}
class Giving {
  // P: the corners. T: the triangles, with one number for corners in the same place. hue: corners of different colors do not take each other's place, if it can be helped.
  constructor(P, T, hue = null) {
    const name = new Map(), own = []; for (const v of T) if (!name.has(v)) { name.set(v, own.length); own.push(v) }
    const n = own.length, m = T.length / 3, V = Int32Array.from(T, v => name.get(v)), Q = new Float64Array(10 * n), W = new Float64Array(n), X = new Float64Array(3 * n), color = hue && Int32Array.from(own, v => hue[v]); own.forEach((v, i) => { X[3 * i] = P[3 * v]; X[3 * i + 1] = P[3 * v + 1]; X[3 * i + 2] = P[3 * v + 2] })
    const head = new Int32Array(n).fill(-1), tail = new Int32Array(n).fill(-1), next = new Int32Array(3 * m).fill(-1), gone = new Uint8Array(m), out = this.into = new Int32Array(n).fill(-1), error = this.error = new Float32Array(n).fill(Infinity); this.own = own; this.name = name
    const hang = (c, v) => { if (head[v] < 0) head[v] = c; else next[tail[v]] = c; tail[v] = c }
    const plane = (v, a, b, c, d, w) => { const o = 10 * v; Q[o] += w * a * a; Q[o + 1] += w * a * b; Q[o + 2] += w * a * c; Q[o + 3] += w * a * d; Q[o + 4] += w * b * b; Q[o + 5] += w * b * c; Q[o + 6] += w * b * d; Q[o + 7] += w * c * c; Q[o + 8] += w * c * d; Q[o + 9] += w * d * d }
    const N = new Float64Array(3 * m); let fx = 0, fy = 0, fz = 0          // N: which way every triangle faces, as long as it is large. f: the same for the one that was asked last
    const facing = (a, b, c) => { a *= 3; b *= 3; c *= 3; const ax = X[a], ay = X[a + 1], az = X[a + 2], ux = X[b] - ax, uy = X[b + 1] - ay, uz = X[b + 2] - az, vx = X[c] - ax, vy = X[c + 1] - ay, vz = X[c + 2] - az; fx = uy * vz - uz * vy; fy = uz * vx - ux * vz; fz = ux * vy - uy * vx }
    for (let t = 0; t < m; t++) {
      const a = V[3 * t], b = V[3 * t + 1], c = V[3 * t + 2]; if (a === b || b === c || a === c) { gone[t] = 1; continue }
      facing(a, b, c); const l = hypot(fx, fy, fz); N[3 * t] = fx; N[3 * t + 1] = fy; N[3 * t + 2] = fz; for (let k = 0; k < 3; k++) hang(3 * t + k, V[3 * t + k]); if (l < 1e-14) continue
      const x = fx / l, y = fy / l, z = fz / l, d = -(x * X[3 * a] + y * X[3 * a + 1] + z * X[3 * a + 2]); plane(a, x, y, z, d, l / 2); plane(b, x, y, z, d, l / 2); plane(c, x, y, z, d, l / 2); W[a] += l / 2; W[b] += l / 2; W[c] += l / 2
    }
    // The neighbors of a corner, each once, and with how many triangles they share an edge. One triangle: the surface ends there.
    const mark = new Int32Array(n), near = new Int32Array(n), edges = new Int32Array(n), stamp = new Int32Array(n); let round = 0, many = 0
    const around = v => {
      round++; many = 0
      for (let c = head[v]; c >= 0; c = next[c]) {
        const t = c / 3 | 0; if (gone[t]) continue; const k = c - 3 * t
        for (let e = 1; e < 3; e++) { const u = V[3 * t + (k + e) % 3]; if (mark[u] !== round) { mark[u] = round; near[many++] = u; edges[u] = 1 } else edges[u]++ }
      }
      return many
    }
    // Where a surface ends, a wall is put up along its edge. It keeps the outline of a leaf.
    for (let v = 0; v < n; v++) for (let i = 0, end = around(v); i < end; i++) { const u = near[i]; if (edges[u] === 1 && u > v) for (let c = head[v]; c >= 0; c = next[c]) {
      const t = c / 3 | 0; if (gone[t] || V[3 * t] !== u && V[3 * t + 1] !== u && V[3 * t + 2] !== u) continue
      const ex = X[3 * u] - X[3 * v], ey = X[3 * u + 1] - X[3 * v + 1], ez = X[3 * u + 2] - X[3 * v + 2], x = ey * N[3 * t + 2] - ez * N[3 * t + 1], y = ez * N[3 * t] - ex * N[3 * t + 2], z = ex * N[3 * t + 1] - ey * N[3 * t], l = hypot(x, y, z), w = 2 * (ex * ex + ey * ey + ez * ez); if (l < 1e-14) continue
      const d = -(x * X[3 * v] + y * X[3 * v + 1] + z * X[3 * v + 2]) / l; plane(v, x / l, y / l, z / l, d, w); plane(u, x / l, y / l, z / l, d, w)
    } }
    const goal = new Int32Array(n).fill(-1), heap = new Heap(n)
    const cost = (u, v) => {
      const o = 10 * u, p = 3 * v, q = 3 * u, x = X[p], y = X[p + 1], z = X[p + 2], dx = x - X[q], dy = y - X[q + 1], dz = z - X[q + 2], l = dx * dx + dy * dy + dz * dz
      const off = Q[o] * x * x + Q[o + 4] * y * y + Q[o + 7] * z * z + Q[o + 9] + 2 * (Q[o + 1] * x * y + Q[o + 2] * x * z + Q[o + 5] * y * z + Q[o + 3] * x + Q[o + 6] * y + Q[o + 8] * z)
      return (off > 0 ? off / (W[u] > 1e-14 ? W[u] : 1e-14) : 0) + (color !== null && color[u] !== color[v] ? .25 : 1e-5) * l
    }
    const best = u => { let least = Infinity, to = -1, rim = false; const end = around(u); for (let i = 0; i < end; i++) if (edges[near[i]] === 1) { rim = true; break } for (let i = 0; i < end; i++) { const v = near[i]; if (rim && edges[v] !== 1) continue; const c = cost(u, v); if (c < least) { least = c; to = v } } goal[u] = to; return least }
    // May u move onto v? No triangle may turn over, and the surface may not grow together with itself.
    const may = (u, v) => {
      let shared = 0, common = 0
      for (let c = head[u]; c >= 0; c = next[c]) {
        const t = c / 3 | 0; if (gone[t]) continue; const k = c - 3 * t, a = V[3 * t + (k + 1) % 3], b = V[3 * t + (k + 2) % 3]; if (a === v || b === v) { shared++; continue }
        facing(v, a, b); const q = 3 * t, x = N[q], y = N[q + 1], z = N[q + 2]; if (fx * x + fy * y + fz * z < .2 * hypot(fx, fy, fz) * hypot(x, y, z)) return false
      }
      for (let i = 0, end = around(v); i < end; i++) stamp[near[i]] = v + 1
      for (let i = 0, end = around(u); i < end; i++) if (stamp[near[i]] === v + 1) common++
      for (let i = 0, end = around(v); i < end; i++) stamp[near[i]] = 0
      return shared > 0 && common === shared
    }
    for (let v = 0; v < n; v++) if (head[v] >= 0) { const c = best(v); if (goal[v] >= 0) heap.put(v, c) }
    let left = 0, high = 0; for (let t = 0; t < m; t++) if (!gone[t]) left++
    while (heap.list.length && left > 2) {
      const u = heap.take(), key = heap.key[u]; let v = goal[u]
      if (!may(u, v)) {          // the next best one, if there is any
        const end = around(u); let rim = false; for (let i = 0; i < end; i++) if (edges[near[i]] === 1) rim = true
        const list = Array.from(near.subarray(0, end)).filter(w => w !== v && (!rim || edges[w] === 1)).map(w => [cost(u, w), w]).sort((p, q) => p[0] - q[0]); v = -1
        for (const [c, w] of list) if (may(u, w)) { if (c > key * 1.5 + 1e-12) { goal[u] = w; heap.put(u, c); v = -2 } else v = w; break }
        if (v < 0) continue
      }
      high = Math.max(high, Math.sqrt(key)); out[u] = v; error[u] = high
      for (let c = head[u]; c >= 0; c = next[c]) { const t = c / 3 | 0, q = 3 * t; if (gone[t]) continue; if (V[q] === v || V[q + 1] === v || V[q + 2] === v) { gone[t] = 1; left-- } else { V[c] = v; facing(V[q], V[q + 1], V[q + 2]); N[q] = fx; N[q + 1] = fy; N[q + 2] = fz } }
      if (tail[v] < 0) { head[v] = head[u]; tail[v] = tail[u] } else if (head[u] >= 0) { next[tail[v]] = head[u]; tail[v] = tail[u] }
      for (let k = 0; k < 10; k++) Q[10 * v + k] += Q[10 * u + k]; W[v] += W[u]
      const end = around(v), list = near.slice(0, end); for (let i = -1; i < end; i++) { const w = i < 0 ? v : list[i], c = best(w); if (goal[w] >= 0) heap.put(w, c); else heap.drop(w) }
    }
  }
  // Whose place is taken by whom, if the surface may move by so much?
  to(allowed, first, map, corners, P, along, across) {
    const { into, error, own, name } = this, at = Int32Array.from(own, (_, i) => { let v = i; while (error[v] <= allowed) v = into[v]; return v }), stand = new Map()
    for (const c of corners) { const f = first[c]; if (!stand.has(f)) stand.set(f, []); stand.get(f).push(c) }
    // Where several corners stand in the new place, take the one whose marks fit best. So no triangle runs around the whole tube.
    for (const c of corners) { const list = stand.get(own[at[name.get(first[c])]]); let best = list[0]; if (list.length > 1) { let d = Infinity; for (const q of list) { const e = Math.abs(across[q] - across[c]) + Math.abs(along[q] - along[c]); if (e < d) { d = e; best = q } } } map[c] = best }
  }
}
// #endregion

// ---------------------------------------------------------------- one surface

const known = new WeakMap()
// #region simpler
// What can be given up of this surface? The answer is a list of its pieces. piece.at(allowed) gives the triangles that are left if the surface may lie so many meters beside the true one:
// { corners, index, full }, where corners are the numbers of the corners of the mesh that are still needed, index says for every triangle which of them it takes, and full says how much a
// round body has shrunk, because its corners lie on it and everything between them lies inside.
export function simpler(mesh, { hue = null } = {}) {
  const old = known.get(mesh); if (old) return old
  const { position: P, along, across, index: I } = mesh; let low = Infinity, high = -Infinity; for (let i = 0; i < P.length; i++) { if (P[i] < low) low = P[i]; if (P[i] > high) high = P[i] }
  const first = weld(P, Math.max(1e-7, 1e-5 * (high - low))), pieces = piecesOf(first, I).map(list => new Piece(mesh, first, list, hue)); known.set(mesh, pieces); return pieces
}
// #endregion
class Piece {
  constructor(mesh, first, triangles, hue) {
    const { position: P, index: I } = mesh, seen = new Set(), corners = this.corners = []; Object.assign(this, { mesh, first, triangles, hue, kept: new Map() })
    for (const t of triangles) for (let k = 0; k < 3; k++) { const c = I[t + k]; if (!seen.has(c)) { seen.add(c); corners.push(c) } }
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]; for (const c of corners) for (let k = 0; k < 3; k++) { const v = P[3 * c + k]; if (v < low[k]) low[k] = v; if (v > high[k]) high[k] = v }
    this.middle = low.map((v, k) => (v + high[k]) / 2); this.size = hypot(...high.map((v, k) => v - low[k])); this.area = areaOf(P, triangles.flatMap(t => [I[t], I[t + 1], I[t + 2]]))
    this.net = (mesh.nets ?? []).find(([from, rows, columns]) => seen.has(from) && seen.has(from + rows * columns - 1)) ?? null
    if (this.net) { const [from, rows, columns] = this.net, end = from + rows * columns, grid = new Set(); for (let c = from; c < end; c++) grid.add(first[c]); this.more = corners.filter(c => c < from || c >= end); if (new Set(this.more.map(c => first[c]).filter(f => !grid.has(f))).size > 2) this.net = null }          // a net, and at most the two points that close its ends
  }
  get way() { return this.net ? this.made ??= new Net(this.mesh.position, this.first, this.net, this.mesh.index) : this.made ??= new Giving(this.mesh.position, this.triangles.flatMap(t => [0, 1, 2].map(k => this.first[this.mesh.index[t + k]])), this.hue) }
  at(allowed) {
    if (this.triangles.length < 3) return this.leaf(allowed < .3 * this.size)
    // Three steps for each doubling are enough.
    const step = Math.round(3 * Math.log2(Math.max(allowed, 1e-6 * this.size, 1e-9))), old = this.kept.get(step); if (old) return old
    allowed = 2 ** (step / 3)
    const { mesh: { position: P, along, across, index: I }, first, corners, triangles, middle } = this, map = Piece.map.length < along.length ? Piece.map = new Int32Array(2 * along.length) : Piece.map
    if (this.net) {
      this.way.to(allowed, map); const [from, rows, columns] = this.net, end = from + rows * columns, twin = new Map(); for (let c = from; c < end; c++) twin.set(first[c], c)
      for (const c of this.more) { const t = twin.get(first[c]); if (t !== undefined) { map[c] = map[t]; continue } const ring = map[along[c] > .5 ? end - columns : from], far = hypot(P[3 * c] - P[3 * ring], P[3 * c + 1] - P[3 * ring + 1], P[3 * c + 2] - P[3 * ring + 2]); map[c] = far < 2.5 * allowed ? ring : c }
    } else this.way.to(allowed, first, map, corners, P, along, across)
    const number = new Map(), left = [], index = [], had = new Set()
    for (const t of triangles) {
      const a = map[I[t]], b = map[I[t + 1]], c = map[I[t + 2]], A = first[a], B = first[b], C = first[c]; if (A === B || B === C || A === C) continue
      const low = Math.min(A, B, C), key = low === A ? `${A},${B},${C}` : low === B ? `${B},${C},${A}` : `${C},${A},${B}`; if (had.has(key)) continue; had.add(key)
      for (const v of [a, b, c]) { let n = number.get(v); if (n === undefined) { number.set(v, n = left.length); left.push(v) } index.push(n) }
    }
    const made = { corners: Uint32Array.from(left), index: Uint32Array.from(index), full: 1, middle }; if (left.length) { const area = areaOf(P, index.map(i => left[i])); made.area = area; made.full = this.round ? Math.min(1.3, Math.sqrt(this.area / Math.max(1e-12, area))) : 1 }
    this.kept.set(step, made); return made
  }
  // A leaf of one or two triangles has nothing to give up. Where it may be very wrong, one triangle will do: from its foot to its tip, with one of its sides.
  leaf(whole) {
    const k = whole ? 'whole' : 'half', old = this.kept.get(k); if (old) return old; const { mesh: { position: P, index: I }, triangles, corners, middle } = this, number = new Map(corners.map((c, i) => [c, i]))
    let list = triangles.flatMap(t => [I[t], I[t + 1], I[t + 2]]), used = corners; if (!whole && corners.length === 4 && triangles.length === 2) { const tip = list.slice(3).find(c => !list.slice(0, 3).includes(c)), foot = list.slice(0, 3).find(c => !list.slice(3).includes(c)); if (tip !== undefined && foot !== undefined) { used = [foot, tip, list[1] === foot ? list[2] : list[1]]; list = used; number.clear(); used.forEach((c, i) => number.set(c, i)) } }
    const made = { corners: Uint32Array.from(used), index: Uint32Array.from(list, c => number.get(c)), full: 1, middle }; made.area = areaOf(P, Array.from(list)); this.kept.set(k, made); return made
  }
  // Is this a closed body that is about as wide as it is long? Then it is filled up again when it has lost corners. Of a closed body, as many triangles face one way as the other, so all their normals together are zero.
  get round() {
    if (this.ball !== undefined) return this.ball; const { position: P, index: I } = this.mesh, [x, y, z] = this.middle; let near = Infinity, far = 0, u = 0, v = 0, w = 0
    for (const c of this.corners) { const d = hypot(P[3 * c] - x, P[3 * c + 1] - y, P[3 * c + 2] - z); if (d < near) near = d; if (d > far) far = d }
    for (const t of this.triangles) { const a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2], ax = P[b] - P[a], ay = P[b + 1] - P[a + 1], az = P[b + 2] - P[a + 2], bx = P[c] - P[a], by = P[c + 1] - P[a + 1], bz = P[c + 2] - P[a + 2]; u += ay * bz - az * by; v += az * bx - ax * bz; w += ax * by - ay * bx }
    return this.ball = near > .3 * far && hypot(u, v, w) / 2 < .1 * this.area
  }
}
Piece.map = new Int32Array(4096)
function areaOf(P, I) { let sum = 0; for (let t = 0; t < I.length; t += 3) { const a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2], x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], u = P[c] - P[a], v = P[c + 1] - P[a + 1], w = P[c + 2] - P[a + 2]; sum += hypot(y * w - z * v, z * u - x * w, x * v - y * u) / 2 } return sum }
