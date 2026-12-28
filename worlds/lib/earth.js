// What the regions of the large world are shaped with: quick functions of a point, and nothing that knows about drawing.
// They are plain functions of two numbers and not fields, because the land of the atlas asks them some hundred thousand times.
import { noise } from './core.js'

const TAU = Math.PI * 2
export const lerp = (a, b, t) => a + (b - a) * t
export const hold = (v, lo = 0, hi = 1) => v < lo ? lo : v > hi ? hi : v
// 0 up to a, 1 from b on, and soft in between. With a larger than b it goes the other way.
export const soft = (a, b, v) => { let t = (v - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t) }
// A smooth bump: 1 in the middle, 0 at the radius r and beyond.
export const bump = (d, r) => { if (d >= r) return 0; const t = 1 - (d / r) * (d / r); return t * t }

// #region wavy
// Noise from -1 to 1. size: how far apart its hills are, in meters. seed: another number, another noise.
export const wavy = (x, z, size, seed = 1) => noise(x / size + seed * 7.31, z / size - seed * 3.77) * 2 - 1
// Several layers of it, each half as wide and half as high.
export const rough = (x, z, size, seed = 1, layers = 3) => { let sum = 0, tall = .5; for (let l = 0; l < layers; l++) { sum += tall * wavy(x, z, size, seed + l * 5.3); tall *= .5; size *= .48 } return sum }
// #endregion

// A number from 0 to 1 that belongs to a cell and to nothing else.
export const luck = (i, j, k = 0) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1440662683); h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 15, 1911520717); return ((h ^ h >>> 16) >>> 0) / 4294967296 }

// #region spread
// One spot in every cell, moved by chance: calls visit(far, i, j, dx, dz) for the nine nearest ones. far is the distance to the spot, and dx, dz the way from it to the point.
export function spread(x, z, side, seed, visit, loose = .7) {
  const ci = Math.floor(x / side), cj = Math.floor(z / side)
  for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
    const dx = x - side * (i + .5 + loose * (luck(i, j, seed) - .5)), dz = z - side * (j + .5 + loose * (luck(i, j, seed + 1) - .5))
    visit(Math.sqrt(dx * dx + dz * dz), i, j, dx, dz)
  }
}
// #endregion

// #region along
// A line through points [x, z]. Asked for a point, it says how far the nearest point of the line is, and how far along it lies, both in meters.
// The answer is written into one object that is used again, so read it at once.
export function track(points, closer = 6) {
  const P = rounded(points, closer), n = P.length, X = new Float64Array(n), Z = new Float64Array(n), S = new Float64Array(n), out = { far: 0, gone: 0, side: 0 }
  P.forEach(([x, z], i) => { X[i] = x; Z[i] = z; S[i] = i ? S[i - 1] + Math.hypot(x - X[i - 1], z - Z[i - 1]) : 0 })
  const ask = (x, z) => {
    let best = Infinity, at = 0, side = 1
    for (let i = 1; i < n; i++) {
      const ax = X[i - 1], az = Z[i - 1], bx = X[i] - ax, bz = Z[i] - az, l = bx * bx + bz * bz || 1e-9, px = x - ax, pz = z - az
      let t = (px * bx + pz * bz) / l; t = t < 0 ? 0 : t > 1 ? 1 : t
      const dx = px - t * bx, dz = pz - t * bz, d = dx * dx + dz * dz
      if (d < best) { best = d; at = S[i - 1] + t * (S[i] - S[i - 1]); side = bx * pz - bz * px }
    }
    out.far = Math.sqrt(best); out.gone = at; out.side = side < 0 ? -1 : 1          // side: 1 to the right of whoever goes along, -1 to the left
    return out
  }
  ask.long = S[n - 1]; ask.points = P
  ask.at = gone => { const g = hold(gone, 0, S[n - 1]); let i = 1; while (i < n - 1 && S[i] < g) i++; const t = (g - S[i - 1]) / Math.max(1e-9, S[i] - S[i - 1]); return [lerp(X[i - 1], X[i], t), lerp(Z[i - 1], Z[i], t), Math.atan2(X[i] - X[i - 1], Z[i] - Z[i - 1])] }
  return ask
}
// #endregion
// A smooth line through points, each about closer meters from the next.
export function rounded(points, closer = 6) {
  if (points.length < 3) return points.map(p => [...p])
  const out = [], last = points.length - 1
  for (let i = 0; i < last; i++) {
    const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(k => points[hold(k, 0, last)]), long = Math.hypot(c[0] - b[0], c[1] - b[1]), n = Math.max(1, Math.round(long / closer))
    for (let k = 0; k < n; k++) { const t = k / n; out.push(b.map((_, q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))) }
  }
  out.push([...points[last]])
  return out
}

// Rock that lies in beds. v is a height, step how thick a bed is, and flat which share of it is a ledge. The rest is wall.
export const beds = (v, step, flat) => { const n = v / step, i = Math.floor(n), k = flat * .5; return step * (i + soft(k, 1 - k, n - i)) }

// #region nearest
// How far is it to the nearest of these points? Gives (x, z) => meters, and never more than most. points: [[x, z, r], …]. r is how wide a point is, and it may be missing.
// The points lie in squares of 12 meters. Only the squares around the place are looked at, one ring after the other, until nothing nearer can come. So it does not matter how many points there are.
export function nearestTo(points, most = 60) {
  const side = 12, cells = new Map(); for (const p of points) { const k = Math.floor(p[0] / side) * 4096 + Math.floor(p[1] / side); (cells.get(k) ?? cells.set(k, []).get(k)).push(p) }
  return (x, z) => {
    let far = most; const a = Math.floor(x / side), b = Math.floor(z / side)
    for (let r = 0; r <= Math.ceil(far / side); r++) for (let i = a - r; i <= a + r; i++) for (let j = b - r; j <= b + r; j += i === a - r || i === a + r ? 1 : Math.max(1, 2 * r)) for (const p of cells.get(i * 4096 + j) ?? []) { const d = Math.hypot(p[0] - x, p[1] - z) - (p[2] ?? 0); if (d < far) far = Math.max(0, d) }
    return far
  }
}
// #endregion

// The tables of the large island hold a square of so many meters to each side of its middle.
export const REACH = 220
export { TAU }
