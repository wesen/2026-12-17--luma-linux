// The forge: surfaces for things that were made. Their corners stay corners, and their edges are broken by a small slope,
// because an edge that catches the light is what makes metal look like metal.
import { asks, part, frame, point, compose, mix, clamp, unit, cross, dot } from './core.js'
import { shape, Sheet, tube } from './shapes.js'
import { undo } from './joints.js'
import { blend } from './palettes.js'

const TAU = 2 * Math.PI
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), long = v => Math.hypot(...v)
const upright = height => u => ({ p: [0, u * height, 0], d: [0, 1, 0], x: [1, 0, 0] })

// ---------------------------------------------------------------- solids

// #region lathe
// A profile spun around the up axis, as in turned(), but its corners are kept. edge is how much of each corner is taken off.
export const lathe = asks('lathe', { sides: 28, edge: .03 }, (profile, { sides, edge }) => {
  const line = profile.flatMap((p, i) => {
    const a = profile[i - 1], b = profile[i + 1]
    if (!a || !b) return [p]
    const toA = Math.hypot(a[0] - p[0], a[1] - p[1]), toB = Math.hypot(b[0] - p[0], b[1] - p[1])
    const near = (q, d) => { const k = Math.min(edge, d * .45) / (d || 1); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k] }
    return [near(a, toA), near(b, toB)]
  })
  const run = [0]; for (let j = 1; j < line.length; j++) run.push(run[j - 1] + Math.hypot(line[j][0] - line[j - 1][0], line[j][1] - line[j - 1][1]))
  return shape('lathe', () => {
    const s = new Sheet()
    line.forEach(([r, y], j) => { for (let i = 0; i < sides; i++) { const a = i / sides * TAU; s.vertex([Math.max(0, r) * Math.sin(a), y, Math.max(0, r) * Math.cos(a)], run[j] / run.at(-1), i / sides) } })
    s.weave(0, line.length, sides, true); s.index.reverse()
    return s
  }, upright(Math.max(...profile.map(p => p[1]))))
})
// #endregion

// A block that stands on the ground, with broken edges. taper makes its top smaller.
export const box = asks('box', { width: 1, height: 1, depth: 1, edge: .04, taper: 0 }, ({ width, height, depth, edge, taper }) => shape('box', () => {
  const s = new Sheet(), half = [width / 2, height / 2, depth / 2], id = {}
  const corner = (sx, sy, sz, axis) => id[[sx, sy, sz, axis]] ??= (() => { const slim = 1 - taper * (sy + 1) / 2, p = [sx, sy, sz].map((q, k) => q * (half[k] - (k === axis ? 0 : edge))); return s.vertex([p[0] * slim, p[1] + half[1], p[2] * slim], (sy + 1) / 2, axis === 0 ? (sz + 1) / 2 : (sx + 1) / 2) })()
  const quad = (a, b, c, d, out) => { const P = i => [0, 1, 2].map(k => s.position[3 * i + k]), n = cross(sub(P(b), P(a)), sub(P(c), P(a))); dot(n, out) > 0 ? s.index.push(a, b, c, a, c, d) : s.index.push(a, c, b, a, d, c) }
  for (let axis = 0; axis < 3; axis++) for (const q of [-1, 1]) {                                     // six faces
    const [b, c] = [0, 1, 2].filter(k => k !== axis), at = (i, j) => { const v = []; v[axis] = q; v[b] = i; v[c] = j; return corner(...v, axis) }, out = [0, 0, 0]; out[axis] = q
    quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), out)
  }
  for (let axis = 0; axis < 3; axis++) for (const i of [-1, 1]) for (const j of [-1, 1]) {             // twelve edges
    const [b, c] = [0, 1, 2].filter(k => k !== axis), at = (e, face) => { const v = []; v[axis] = e; v[b] = i; v[c] = j; return corner(...v, face) }, out = [0, 0, 0]; out[b] = i; out[c] = j
    quad(at(-1, b), at(1, b), at(1, c), at(-1, c), out)
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const [a, b, c] = [0, 1, 2].map(k => corner(x, y, z, k)); quad(a, b, c, c, [x, y, z]) }
  return s
}, upright(height)))

// #region bars
// Straight bars, each from one point to another, in one surface. A third value is its own thickness.
export const bars = asks('bars', { thick: .05, sides: 6 }, (list, { thick, sides }) => shape('bars', () => {
  const s = new Sheet()
  for (const [a, b, r = thick] of list) {
    const m = frame(a, sub(b, a)), l = long(sub(b, a)), first = s.along.length
    for (const [y, k, u] of [[0, .6, 0], [r * .4, 1, 0], [l - r * .4, 1, 1], [l, .6, 1]]) for (let i = 0; i < sides; i++) { const t = i / sides * TAU; s.vertex(point(m, [r * k * Math.sin(t), y, r * k * Math.cos(t)]), u, i / sides) }
    const n = s.index.length; s.weave(first, 4, sides, true); const own = s.index.splice(n).reverse(); s.index.push(...own)
    for (const [row, y, up] of [[0, 0, 0], [3, l, 1]]) { const top = s.vertex(point(m, [0, y, 0]), up, .5); for (let i = 0; i < sides; i++) { const p = first + row * sides + i, q = first + row * sides + (i + 1) % sides; up ? s.index.push(p, q, top) : s.index.push(q, p, top) } }
  }
  return s
}, u => { const [a, b] = list[0]; return { p: a.map((v, k) => mix(v, b[k], u)), d: unit(sub(b, a)), x: [1, 0, 0] } }))
// #endregion

// #region lattice
// A tower or a beam of thin bars: posts at the corners, and one slanted bar in every field. Each field is thereby two triangles.
export const lattice = asks('lattice', { long: 4, wide: 1, end: 1, corners: 4, bays: null, thick: .055, frames: true }, ({ long: high, wide, end, corners: n, bays, thick, frames }) => {
  bays ??= Math.max(1, Math.round(high / wide))
  const at = (q, u) => { const r = wide / 2 * mix(1, end, u), a = (q + .5) / n * TAU; return [r * Math.sin(a) / Math.cos(Math.PI / n) * .95, u * high, r * Math.cos(a) / Math.cos(Math.PI / n) * .95] }, list = []
  for (let q = 0; q < n; q++) {
    list.push([at(q, 0), at(q, 1), thick])
    for (let j = 0; j < bays; j++) { const up = (q + j) % 2; list.push([at(q + up, j / bays), at(q + 1 - up, (j + 1) / bays), thick * .62]); if (frames && j) list.push([at(q, j / bays), at(q + 1, j / bays), thick * .7]) }
  }
  return bars(list, { thick, sides: 5 })
})
// #endregion

// Heads of bolts on a circle, facing up.
export const bolts = asks('bolts', { n: 8, radius: .5, size: .07, high: .05, at: 0 }, ({ n, radius, size, high, at }) => shape('bolts', () => {
  const s = new Sheet()
  for (let k = 0; k < n; k++) {
    const t = k / n * TAU, c = [radius * Math.sin(t), at, radius * Math.cos(t)], first = s.along.length
    for (const [y, r] of [[0, size], [high * .7, size], [high, size * .7]]) for (let i = 0; i < 6; i++) { const a = t + i / 6 * TAU; s.vertex([c[0] + r * Math.sin(a), c[1] + y, c[2] + r * Math.cos(a)], .5, .5) }
    const from = s.index.length; s.weave(first, 3, 6, true); const own = s.index.splice(from).reverse(); s.index.push(...own)
    const top = s.vertex([c[0], c[1] + high, c[2]], .5, .5); for (let i = 0; i < 6; i++) s.index.push(first + 12 + i, first + 12 + (i + 1) % 6, top)
  }
  return s
}))

// #region weld
// Several surfaces joined into one, which is then a single copy with one set of colors.
// Each entry is a shape, or a shape with the place where it goes: [shape, { at, turn, tilt, roll, size }].
export const weld = (...list) => shape('weld', () => {
  const s = new Sheet()
  for (const [one, { at = [0, 0, 0], turn = 0, tilt = 0, roll = 0, size = 1 } = {}] of list.map(q => Array.isArray(q) ? q : [q])) {
    const m = compose([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...at, 1], turn, tilt, roll, 0, 0, size), { position: p, along, across, index } = one.mesh(), first = s.along.length
    for (let i = 0; i < along.length; i++) s.vertex(point(m, [p[3 * i], p[3 * i + 1], p[3 * i + 2]]), along[i], across[i])
    for (const i of index) s.index.push(first + i)
  }
  return s
}, u => [list[0]].flat()[0].spine(u))
// #endregion

// ---------------------------------------------------------------- lines that carry something

// A ring that lies flat. arc is how much of it there is, in degrees.
export const band = asks('band', { arc: 360, from: 0, at: 0, sides: 8 }, (radius, thick, { arc, from, at, sides }) =>
  tube(u => { const a = (from + arc * u) / 360 * TAU; return [radius * Math.sin(a), at, radius * Math.cos(a)] }, thick).sides(sides).steps(Math.max(10, Math.round(arc / 360 * (14 + radius * 14)))))

// A wire that is wound around the up axis.
export const helix = asks('helix', { turns: 8, radius: .5, high: 1, thick: .04, sides: 6 }, ({ turns, radius, high, thick, sides }) =>
  tube(u => { const a = turns * TAU * u; return [radius * Math.sin(a), u * high, radius * Math.cos(a)] }, thick).sides(sides).steps(Math.round(turns * 18)))

// #region elbow
// A pipe through these points. Its corners are rounded: round is how far before a corner the bend begins.
export const elbow = asks('elbow', { thick: .12, round: .35, sides: 12, collars: true }, (points, { thick, round, sides, collars }) => {
  const path = [points[0]]
  for (let i = 1; i < points.length - 1; i++) {
    const [a, p, b] = [points[i - 1], points[i], points[i + 1]], da = long(sub(a, p)), db = long(sub(b, p)), k = Math.min(round, da * .49, db * .49)
    const from = add(p, unit(sub(a, p)), k), to = add(p, unit(sub(b, p)), k)
    for (let q = 0; q <= 6; q++) { const t = q / 6; path.push([0, 1, 2].map(c => (1 - t) ** 2 * from[c] + 2 * t * (1 - t) * p[c] + t * t * to[c])) }
  }
  path.push(points.at(-1))
  const run = [0]; for (let j = 1; j < path.length; j++) run.push(run[j - 1] + long(sub(path[j], path[j - 1])))
  const at = u => { const s = u * run.at(-1); let j = 1; while (j < path.length - 1 && run[j] < s) j++; const t = clamp((s - run[j - 1]) / (run[j] - run[j - 1] || 1)); return path[j - 1].map((v, c) => mix(v, path[j][c], t)) }
  const steps = Math.min(120, Math.max(10, Math.round(run.at(-1) / .12)))
  return tube(at, u => { const s = u * run.at(-1), gap = s % 1.6; return collars && gap > .72 && gap < .88 ? thick * 1.28 : thick }).sides(sides).steps(steps)
})
// #endregion

// ---------------------------------------------------------------- a surface that is cut into plates

// #region plate
// The piece of a surface that belongs to a room: u0 to u1 along it, v0 to v1 across it. A plate is a little smaller than its room,
// so that a gap is left between neighbors, and it is thick, so that the gap has walls.
export const plate = asks('plate', { gap: .03, thick: .06, home: null, bulge: 0 }, (skin, [u0, u1, v0, v1], { gap, thick, home, bulge }) => {
  const back = home ? undo(home) : null
  return shape('plate', () => {
    const s = new Sheet(), mid = [(u0 + u1) / 2, (v0 + v1) / 2], away = (a, b) => long(sub(skin(...a), skin(...b)))
    const across = Math.max(away([mid[0], v0], [mid[0], mid[1]]) * 2, .01), along = Math.max(away([u0, mid[1]], mid) * 2, .01), du = (u1 - u0) * gap / along / 2, dv = (v1 - v0) * gap / across / 2
    const rows = clamp(Math.ceil(along / .7) + 1, 2, 9), columns = clamp(Math.ceil(across / .5) + 1, 2, 12), e = 1e-3, slope = Math.min(.3, .035 / Math.min(across, along))
    // Rows and columns of corners, with two extra lines close to every side for the broken edge.
    const steps = n => [0, slope, ...Array.from({ length: n - 1 }, (_, i) => slope + (1 - 2 * slope) * (i + 1) / n), 1 - slope, 1], U = steps(rows), V = steps(columns)
    const put = (u, v, deep) => {
      const a = mix(u0 + du, u1 - du, u), b = mix(v0 + dv, v1 - dv, v), p = skin(a, b), n = unit(cross(sub(skin(a, b + e), skin(a, b - e)), sub(skin(a + e, b), skin(a - e, b)))), q = add(p, n, deep)
      return s.vertex(back ? point(back, q) : q, u, v)
    }
    const side = q => q === 0 || q === 1, n = V.length
    for (const u of U) for (const v of V) put(u, v, thick * (side(u) || side(v) ? .72 : 1) + bulge * Math.sin(Math.PI * u) * Math.sin(Math.PI * v))
    s.weave(0, U.length, n, false); s.index.reverse()                    // the outside is the side that a skin faces
    const rim = [...V.map((_, i) => i), ...U.slice(1).map((_, j) => (j + 1) * n + n - 1), ...V.slice(0, -1).map((_, i) => (U.length - 1) * n + n - 2 - i), ...U.slice(1, -1).map((_, j) => (U.length - 2 - j) * n)]
    const first = s.along.length
    for (const i of rim) { const u = U[Math.floor(i / n)], v = V[i % n]; put(u, v, thick * .72) }
    for (const i of rim) { const u = U[Math.floor(i / n)], v = V[i % n]; put(u, v, 0) }
    const k = rim.length; for (let i = 0; i < k; i++) { const j = (i + 1) % k; s.index.push(first + i, first + k + i, first + j, first + j, first + k + i, first + k + j) }
    return s
  })
})
// #endregion

// The part that a grammar draws for a piece that was cut out of a surface.
export const panel = asks('gear.panel', { gap: .04, thick: .06, bulge: 0 }, ({ gap, thick, bulge }) => part('panel')
  .shape(({ piece }) => piece?.room ? plate(piece.skin, piece.room, { gap, thick, bulge, home: piece.home }) : plate((u, v) => [v - .5, 0, u - .5], [0, 1, 0, 1], { gap, thick, bulge }))
  .marks('iron').tint(blend('stone', 'haze', .3)).shade('ridge').fade('stone'))

// ---------------------------------------------------------------- surfaces to cut

// #region skins
// A skin is a lambda (u, v) => [x, y, z]. u runs along the body and v around it, both from 0 to 1.
// The hull of a long body: pointed at its ends, as wide as the lambda swell says, and lying along z.
export const vessel = asks('vessel', { long: 12, wide: 4, high: 4, from: 0, to: 360, nose: .5 }, ({ long: l, wide, high, from, to, nose }) => (u, v) => {
  const a = mix(from, to, v) / 360 * TAU, r = Math.sin(Math.PI * clamp(.015 + .97 * u)) ** nose
  return [-wide / 2 * r * Math.sin(a), high / 2 * (1 + r * Math.cos(a)), (u - .5) * l]
})
// A shallow bowl that opens upwards: u runs from its middle to its rim.
export const bowl = asks('bowl', { wide: 4, deep: .8, hole: .08 }, ({ wide, deep, hole }) => (u, v) => {
  const r = mix(hole, 1, u), a = -v * TAU
  return [wide / 2 * r * Math.sin(a), deep * r * r, wide / 2 * r * Math.cos(a)]
})
// #endregion
