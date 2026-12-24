// Ruin: what time does to things that were built. A plant grows with its age, and a machine loses.
// Every joint has one number, the year in which it gives way. It is drawn once, from the address of the piece, so whatever
// is broken in year 100 is broken in year 101 as well. The rest is a question of support: what hangs on a broken joint falls.
import { point, multiply, compose, frame, clamp, mix, unit, cross, dot } from './core.js'
import { outline, undo } from './joints.js'

const DEGREE = Math.PI / 180
const built = q => q.module || q.room

// #region support
// The first year in which something breaks on the way from a piece down to the ground. Until then it stays where it was put.
export function support(pieces) {
  const years = new Map()
  for (const q of pieces) if (built(q)) years.set(q, Math.min(q.until ?? Infinity, years.get(q.up) ?? Infinity))
  return years
}
// #endregion
// The share of a machine that is still in its place, in a certain year.
export const standing = (pieces, year) => { const years = [...support(pieces).values()]; return years.filter(y => y >= year).length / Math.max(1, years.length) }

// ---------------------------------------------------------------- corners and contact

// A few corners of a piece are enough to know when it touches something: for each of many directions, the one that is farthest out.
const WAYS = Array.from({ length: 74 }, (_, i) => { const y = 1 - 2 * (i + .5) / 74, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [r * Math.sin(a), y, r * Math.cos(a)] })
const known = new WeakMap()
function hull(points) { const out = new Set(); for (const w of WAYS) { let best = null, far = -Infinity; for (const p of points) { const d = dot(p, w); if (d > far) { far = d; best = p } } if (best) out.add(best) } return [...out] }
const cornersOf = q => { const key = q.module ?? q; if (!known.has(key)) known.set(key, hull(q.module ? outline(q.module) : q.corners)); const k = q.module ? q.size : 1; return known.get(key).map(p => k === 1 ? p : p.map(v => v * k)) }
const cornersAt = group => group.flatMap(q => cornersOf(q).map(p => point(q.frame, p)))

// Turn everything by an angle around a line through a point.
export function around([x, y, z], [a, b, c], angle) {
  const s = Math.sin(angle), k = Math.cos(angle), t = 1 - k
  const r = [t * a * a + k, t * a * b + s * c, t * a * c - s * b, 0, t * a * b - s * c, t * b * b + k, t * b * c + s * a, 0, t * a * c + s * b, t * b * c - s * a, t * c * c + k, 0, 0, 0, 0, 1], [u, v, w] = point(r, [x, y, z])
  r[12] = x - u; r[13] = y - v; r[14] = z - w
  return r
}

// #region topple
// Tip a group over an edge until it touches the ground. As with the ray of a click, go in steps until it is too far, then halve the last step.
function topple(points, pivot, axis, floor) {
  // What is close to the edge, or in the ground already, does not count.
  const loose = points.filter(p => { const d = p.map((v, k) => v - pivot[k]), along = dot(d, axis); return p[1] > floor(p[0], p[2]) + .05 && Math.hypot(...d.map((v, k) => v - axis[k] * along)) > 1.2 })
  const under = angle => { const m = around(pivot, axis, angle * DEGREE); return loose.some(p => { const [x, y, z] = point(m, p); return y < floor(x, z) }) }
  let near = 0, far = 4
  while (far < 176 && !under(far)) { near = far; far += 4 }
  if (far >= 176) return null                                 // it hangs in the air: nothing holds it
  for (let k = 0; k < 7; k++) { const middle = (near + far) / 2; under(middle) ? far = middle : near = middle }
  return near
}
// #endregion

// #region lay
// Lay a group on the ground. Its thinnest side goes upwards, its longest points away, and it sinks in a little.
function lay(points, { at, away, up, rng, floor, sink }) {
  const low = [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), high = [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))), size = low.map((v, k) => high[k] - v), middle = low.map((v, k) => (v + high[k]) / 2)
  const thin = size.indexOf(Math.min(...size)), rest = [0, 1, 2].filter(k => k !== thin), longest = size[rest[0]] >= size[rest[1]] ? rest[0] : rest[1], third = 3 - thin - longest
  const e = .6, slope = [floor(at[0] - e, at[2]) - floor(at[0] + e, at[2]), 2 * e, floor(at[0], at[2] - e) - floor(at[0], at[2] + e)]                 // the way the ground faces
  const lean = size[thin] < .3 * size[longest] ? 7 : 12, top = unit([slope[0] / slope[1] + Math.tan(rng(-lean, lean) * DEGREE), 1, slope[2] / slope[1] + Math.tan(rng(-lean, lean) * DEGREE)])
  const turned = rng(-38, 38) * DEGREE, way = [away[0] * Math.cos(turned) - away[2] * Math.sin(turned), 0, away[0] * Math.sin(turned) + away[2] * Math.cos(turned)], front = unit(way.map((v, k) => v - top[k] * dot(way, top)))
  const axes = []; axes[thin] = top.map(v => v * (up[thin] < 0 ? -1 : 1)); axes[longest] = front; axes[third] = cross(axes[(third + 1) % 3], axes[(third + 2) % 3])
  const m = [...axes[0], 0, ...axes[1], 0, ...axes[2], 0, 0, 0, 0, 1], [cx, , cz] = point(m, middle)
  m[12] = at[0] - cx; m[14] = at[2] - cz
  let gap = Infinity; for (const p of points) { const [x, y, z] = point(m, p); gap = Math.min(gap, y - floor(x, z)) }
  m[13] = -gap - sink * Math.min(size[thin], 1.6)
  return m
}
// #endregion

// ---------------------------------------------------------------- the years

// #region ruin
// The machine in a certain year. Go through the joints that have given way, in the order of their years.
export function ruin(pieces, age, { floor = () => 0, fate, seat }) {
  const all = pieces.filter(built), root = all[0]
  if (!root) return pieces
  const years = support(pieces), start = root.frame, rng = fate(root.id + ':lean'), way = rng(360), most = rng(1, 7), deep = rng(.05, .4)
  const settled = year => { const share = clamp(year / 400), m = compose(compose(start, way, most * share, 0, 0, 0, 1), -way, 0, 0, 0, 0, 1); m[13] -= deep * share; return m }          // the ground gives way as well: it leans and sinks
  const follow = group => { for (const q of group) if (q !== root && !q.fixed) q.frame = seat(q) }
  const attached = (head, year) => { const set = new Set([head]); for (const q of all) if (set.has(q.up) && !(q.until < year)) set.add(q); return [...set] }
  const taken = []                                                       // where something lies already, so that nothing falls into it
  const lies = (at, r) => taken.push([at[0], at[2], r]), clear = (x, z, r) => Math.min(9, ...taken.map(([a, b, q]) => Math.hypot(x - a, z - b) - q - r))
  { const p = cornersAt([root]), r = Math.max(...p.filter(q => q[1] < root.frame[13] + 1.5).map(q => Math.hypot(q[0] - root.frame[12], q[2] - root.frame[14])), .5); lies([root.frame[12], 0, root.frame[14]], r * .8) }

  const breaks = all.filter(q => q !== root && q.until < age && q.until === years.get(q)).sort((a, b) => a.until - b.until)
  for (const q of breaks) {
    const year = q.until, dice = fate(q.id + ':fall')
    if (!root.fixed) { root.frame = settled(year); follow(attached(root, year)) }
    const group = attached(q, year), points = cornersAt(group), joint = [q.frame[12], q.frame[13], q.frame[14]], out = [q.frame[4], 0, q.frame[6]], sideways = Math.hypot(...out)
    const a = dice(2 * Math.PI), away = sideways > .5 ? unit(out) : [Math.sin(a), 0, Math.cos(a)], height = joint[1] - floor(joint[0], joint[2])
    q.broke = true
    if (q.socket?.bears) bow(q, year, away)

    // A long upper part tips over the edge of what still stands, and leans on it. Everything else falls.
    const tall = Math.max(...points.map(p => p[1])) - joint[1]
    if (sideways < .5 && height > 1.4 && tall > .75 * height && !q.socket?.bears) {
      const edge = joint.map((v, k) => v + away[k] * (q.socket?.wide ?? .5) * .5), axis = [away[2], 0, -away[0]], angle = topple(points, edge, axis, floor)
      if (angle !== null) { move(q, multiply(around(edge, axis, angle * DEGREE), q.frame), 'leans', group); continue }
    }
    const back = points.map(p => point(undo(q.frame), p)), size = [0, 1, 2].map(k => Math.max(...back.map(p => p[k])) - Math.min(...back.map(p => p[k]))), r = (Math.max(...size) + [...size].sort((x, y) => x - y)[1]) / 4
    let best = null
    for (const turn of [0, 28, -28, 60, -60, 100, -100, 180]) for (const d of [dice(.1, .45) * height + r, height * .5 + 2 * r, height * .5 + 3.2 * r]) {
      const t = turn * DEGREE, x = joint[0] + d * (away[0] * Math.cos(t) + away[2] * Math.sin(t)), z = joint[2] + d * (away[2] * Math.cos(t) - away[0] * Math.sin(t)), room = clear(x, z, r)
      if (!best || room > best.room + .15) best = { x, z, room }
      if (best.room > 0) break
    }
    move(q, lay(back, { at: [best.x, 0, best.z], away, up: [q.frame[1], q.frame[5], q.frame[9]], rng: dice, floor, sink: mix(.10, .38, clamp((age - year) / 260)) }), 'lies', group)
    lies([best.x, 0, best.z], r)
  }
  if (!root.fixed) { root.frame = settled(age); follow(attached(root, age)) }
  for (const q of all) { q.wear = clamp(age / 330 + (q.state ? .12 : 0)); q.state ??= 'stands' }
  return pieces

  function move(head, m, state, group) { head.frame = m; head.fixed = true; follow(group); for (const q of group) q.state = state }

  // A leg gives way. The body tips to that side, over the feet that are left, until it touches the ground.
  function bow(leg, year, away) {
    if (root.fixed) return
    const feet = all.filter(q => q !== leg && q.up === leg.up && q.socket?.bears && !(q.until < year)).map(q => cornersAt([q]).reduce((a, p) => p[1] < a[1] ? p : a))
    const side = feet.map(f => ({ f, a: Math.atan2(f[0] - start[12], f[2] - start[14]) - Math.atan2(away[0], away[2]) })).map(q => ({ ...q, a: Math.atan2(Math.sin(q.a), Math.cos(q.a)) }))
    const right = side.filter(q => q.a >= 0).sort((p, q) => p.a - q.a)[0], left = side.filter(q => q.a < 0).sort((p, q) => q.a - p.a)[0]
    if (feet.length > 3 && right && left && right.a - left.a < 2.6) return                        // enough legs on this side
    const a = left?.f ?? right?.f ?? [start[12], floor(start[12], start[14]), start[14]], b = right?.f ?? a, flat = [b[0] - a[0], 0, b[2] - a[2]], axis = Math.hypot(...flat) > .5 ? unit(flat) : unit([away[2], 0, -away[0]])
    const firm = q => q === root || q.socket && /flange|pin/.test(q.socket.kind) && firm(q.up)                    // a ladder does not hold up a machine
    const group = attached(root, year).filter(q => q !== leg), points = cornersAt(group.filter(firm)), down = cross([0, 1, 0], away), turn = dot(axis, down) >= 0 ? axis : axis.map(v => -v)
    const angle = topple(points, a, turn, floor)
    if (angle === null) return
    root.frame = multiply(around(a, turn, angle * DEGREE), root.frame); root.fixed = true; follow(group); for (const q of group) q.state = 'leans'
  }
}
// #endregion
