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

// ---------------------------------------------------------------- land that somebody has built

// Nothing in here is soft. Heights come in storeys, and edges lie on whole meters of the grid of the world, so the fine land, half a meter from corner to corner, gives straight walls. All of it is plain functions of a point, like everything above.
export const STOREY = 3.2, HALF = 1.6, QUAY = 1.6
// The nearest level. From one to the next it is 1.6 meters, if nobody says something else.
export const level = (y, step = HALF) => step * Math.round(y / step)
// The nearest direction of the grid: north, east, south or west. Whatever belongs to a district is turned there and never askew.
export const squared = ([x, z]) => Math.abs(x) > Math.abs(z) ? [Math.sign(x), 0] : [0, Math.sign(z) || 1]
// So many meters inside of a rectangle, and below zero outside of it.
export const within = (u, v, u0, v0, u1, v1) => Math.min(u - u0, u1 - u, v - v0, v1 - v)

// #region plots
// The plane as a plan of rectangles, large ones and small ones side by side. It begins with squares, and by chance each of them is cut in two, and its halves once more, until they are small or luck says stop. All edges lie on even meters.
// The answer is one object that is used again, so read it at once: x0, z0, w, d (its corner and its size), x, z (its middle), edge (meters to its nearest side), luck (a number from 0 to 1 that belongs to it).
const PLOT = { x0: 0, z0: 0, w: 0, d: 0, x: 0, z: 0, edge: 0, luck: 0 }
export function plotAt(x, z, side = 24, least = 6, seed = 1) {
  const i = Math.floor(x / side), j = Math.floor(z / side); let x0 = i * side, z0 = j * side, w = side, d = side, k = seed
  for (let n = 0; n < 7; n++) {
    const a = w >= 2 * least, b = d >= 2 * least; if (!a && !b || n > 1 && luck(i, j, k) < .28) break
    const across = a && (!b || w > 1.3 * d || d <= 1.3 * w && luck(i, j, k + 1) < .5), long = across ? w : d, cut = Math.min(long - least, Math.max(least, 2 * Math.round(long * (.33 + .34 * luck(i, j, k + 2)) / 2)))
    if (across) { if (x - x0 < cut) { w = cut; k = 2 * k + 11 } else { x0 += cut; w -= cut; k = 2 * k + 12 } } else if (z - z0 < cut) { d = cut; k = 2 * k + 13 } else { z0 += cut; d -= cut; k = 2 * k + 14 }
  }
  PLOT.x0 = x0; PLOT.z0 = z0; PLOT.w = w; PLOT.d = d; PLOT.x = x0 + w / 2; PLOT.z = z0 + d / 2; PLOT.edge = Math.min(x - x0, x0 + w - x, z - z0, z0 + d - z); PLOT.luck = luck(i, j, k + 5); return PLOT
}
// #endregion

// #region stairs
// A flight of steps in the land, t meters after its beginning: one meter for every step, half of it flat. from and to are heights, run its length.
export const flight = (t, from, to, run) => { if (t <= 0) return from; if (t >= run) return to; const k = Math.floor(t), f = t - k; return from + (to - from) * (k + (f < .5 ? 0 : 2 * f - 1)) / run }
// Broad steps, on which one sits: so many meters deep, and each so high.
export const seats = (t, from, to, deep = 2, high = .4) => { const n = Math.round(Math.abs(to - from) / high), k = hold(Math.floor(t / deep), 0, n); return from + (to - from) * k / n }
// #endregion

// #region broken
// What is left of a wall when it has come down: lumps as large as a table or a car, each askew in its own way. From 0 to about 1.6 meters.
export function rubble(x, z, seed = 1, size = 3.2) {
  let best = 0; spread(x, z, size, seed + 300, (far, i, j, dx, dz) => { const l = luck(i, j, seed + 301), r = size * (.32 + .36 * l); if (far > r) return; const a = TAU * luck(i, j, seed + 302), y = (.35 + 1.1 * l) * (1 + .5 * (dx * Math.sin(a) + dz * Math.cos(a)) / r) * soft(r, .72 * r, far); if (y > best) best = y }, .9); return best
}
// Where has something come down? 0 in most places, 1 in some, as wide as size meters.
export const worn = (x, z, seed = 1, size = 44, from = .34, to = .52) => soft(from, to, wavy(x, z, size, seed + 310) + .25 * wavy(x, z, size * .21, seed + 311))
// #endregion

// The tables of the large island hold a square of so many meters to each side of its middle.
export const REACH = 220
export { TAU }
