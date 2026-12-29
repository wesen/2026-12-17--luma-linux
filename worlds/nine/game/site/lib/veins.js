// Veins: many thin tubes in one surface, and roots that lead from one point to many and share a part of their way.
import { asks, frame, point, mix, random, reader } from './core.js'
import { Sheet, shape } from './shapes.js'

const TAU = 2 * Math.PI

// #region veins
// Each path is a list of points [x, y, z, radius]. All paths together are one surface, so a thousand of them are one order to the graphics card.
export const veins = asks('veins', { sides: 5 }, (paths, { sides }) => shape('veins', () => {
  const s = new Sheet()
  for (const path of paths) {
    if (path.length < 2) continue
    const first = s.along.length
    path.forEach(([x, y, z, r], k) => {
      const [a, b] = [path[Math.max(0, k - 1)], path[Math.min(path.length - 1, k + 1)]], m = frame([x, y, z], [b[0] - a[0], b[1] - a[1], b[2] - a[2]], [0, 1, 0]), u = k / (path.length - 1)
      for (let i = 0; i < sides; i++) { const t = i / sides * TAU; s.vertex(point(m, [r * Math.sin(t), 0, r * Math.cos(t)]), u, i / sides) }
    })
    s.weave(first, path.length, sides, true)
  }
  return s
}))
// #endregion

// #region rootwork
// Roots from one point to many goals, on the land. The nearest goal comes first. Every other one begins at that point of the finished roots from which
// the way is the shortest, where save says how much the way back to the beginning counts: with 0 the roots share as much as they can, with 1 each goes its own way.
// A root is as wide as the number of goals behind it demands. Gives paths for veins(), and way(k), the points from the beginning to goal k.
export const rootwork = asks('rootwork', { land: 0, step: .45, stray: .22, thick: .05, save: .35, lift: .02, seed: 1 }, (from, goals, { land, step, stray, thick, save, lift, seed }) => {
  const high = reader(land), rng = random(`roots ${seed}`), start = { x: from[0], z: from[1], up: null, far: 0, n: 0 }, all = [start], ends = [], branches = []
  const order = goals.map(([x, z], k) => [Math.hypot(x - from[0], z - from[1]), k]).sort((a, b) => a[0] - b[0])
  for (const [, k] of order) {
    const [x, z] = goals[k]; let best = start, least = Infinity
    for (const q of all) { const way = Math.hypot(q.x - x, q.z - z) + save * q.far; if (way < least) { least = way; best = q } }
    const long = Math.hypot(x - best.x, z - best.z), m = Math.max(1, Math.round(long / step)), bend = rng(-1, 1) * stray * long, wave = rng(TAU), branch = [best]
    for (let s = 1; s <= m; s++) {
      const t = s / m, w = Math.sin(Math.PI * t) * (bend + .12 * Math.min(1, long / 3) * Math.sin(wave + s * 1.9)), last = branch.at(-1), nx = (z - best.z) / (long || 1), nz = (best.x - x) / (long || 1)
      const q = { x: mix(best.x, x, t) + w * nx, z: mix(best.z, z, t) + w * nz, up: last, n: 0 }; q.far = last.far + Math.hypot(q.x - last.x, q.z - last.z)
      all.push(q); branch.push(q)
    }
    ends[k] = branch.at(-1); branches.push(branch)
  }
  for (const end of ends) for (let q = end; q; q = q.up) q.n++
  const at = q => [q.x, high(q.x, q.z) + lift, q.z, thick * (.45 + .55 * Math.max(1, q.n) ** .42)]
  return { paths: branches.map(b => b.map((q, i) => i || !b[1] ? at(q) : [...at(q).slice(0, 3), at(b[1])[3]])), way: k => { const list = []; for (let q = ends[k]; q; q = q.up) list.unshift(at(q).slice(0, 3)); return list } }
})
// #endregion
