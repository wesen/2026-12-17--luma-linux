// Does anything float? gaps(scene, supports) says for every copy that a scene emits how far its lowest point is above what lies below it:
// the ground as it is drawn, or a part on which others stand (its name is in supports). Below 0 it sticks in there. { mark: [-0.08, …], … }
import { R } from './run.mjs'
// The corners of a copy, in the world.
const corners = n => { const m = n.matrix, P = n.shape.mesh().position, out = []; for (let i = 0; i < P.length; i += 3) { const [x, y, z] = [P[i], P[i + 1], P[i + 2]]; out.push([m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]) } return out }
const least = (list, f) => list.reduce((a, p) => Math.min(a, f(p)), Infinity), most = (list, f) => -least(list, p => -f(p))
// How high the supports are at (x, z): the highest triangle there.
const topOf = (solids, x, z) => {
  let top = -Infinity
  for (const { P, I, box } of solids) {
    if (x < box[0] || x > box[1] || z < box[2] || z > box[3]) continue
    for (let t = 0; t < I.length; t += 3) {
      const [a, b, c] = [P[I[t]], P[I[t + 1]], P[I[t + 2]]], d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-9) continue
      const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d
      if (u > -1e-6 && v > -1e-6 && u + v < 1 + 1e-6) top = Math.max(top, u * a[1] + v * b[1] + (1 - u - v) * c[1])
    }
  }
  return top
}
export function gaps(scene, supports = []) {
  // Far from the middle, the ground is drawn flatter than its field says.
  const field = R.reader(scene.where.state.ground ?? 0), land = (x, z) => field(x, z) * (1 - .85 * Math.min(1, Math.max(0, (Math.hypot(x, z) - 26) / 30)))
  const solids = [], whole = new Map(), out = {}
  scene.graph.each(n => {
    if (!n.shape || n.paint.marks === 'beam') return
    if (supports.includes(n.name)) { const P = corners(n); solids.push({ P, I: n.shape.mesh().index, box: [least(P, p => p[0]), most(P, p => p[0]), least(P, p => p[2]), most(P, p => p[2])] }) }
    let a = n; while (a.up?.up && !supports.includes(a.up.name)) a = a.up              // what stands on a support counts by itself
    if (!whole.has(a)) whole.set(a, []); whole.get(a).push(n)
  })
  for (const [a, pieces] of whole) if (!supports.includes(a.name)) (out[a.name] ??= []).push(pieces.reduce((low, n) => Math.min(low, least(corners(n), ([x, y, z]) => y - Math.max(land(x, z), topOf(solids, x, z)))), Infinity))
  return out
}
