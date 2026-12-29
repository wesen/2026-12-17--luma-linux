// Shapes: small programs that make triangles.
// Every shape gives a mesh, and a spine that children can climb along.
import { api, asks, noted, random, noise, reader, mix, clamp, unit, cross, dot, stateOf, kindOf } from './core.js'
import { Held } from './held.js'

const TAU = Math.PI * 2
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const sub = (a, b) => add(a, b, -1)
const len = a => Math.hypot(a[0], a[1], a[2])
const call = (v, u) => typeof v === 'function' ? v(u) : v

// A mesh being written: positions, one number along the shape, one across, and triangles.
export class Sheet {
  position = []; along = []; across = []; index = []
  twins = []                    // pairs of vertices in one place, where a surface closes: they share a normal
  given = []                    // normals that are known, as [vertex, normal, share]
  vertex(p, u = 0, v = 0) { this.position.push(p[0], p[1], p[2]); this.along.push(u); this.across.push(v); return this.along.length - 1 }
  // Join a grid of rows into triangles. Rows have n vertices each. The nets are remembered: whoever wants fewer triangles can take whole rows out of them (simpler.js).
  weave(first, rows, n, closed) {
    (this.nets ??= []).push([first, rows, n, !!closed])
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = first + j * n + i, b = first + j * n + (i + 1) % n, c = a + n, d = b + n
      this.index.push(a, c, b, b, c, d)
    }
  }
}

// #region normals
// A vertex normal is the sum of its triangles' normals. Large triangles count for more.
// With facets, every triangle keeps its own flat normal.
export function finish(sheet, facets) {
  if (sheet.finished) return sheet.finished
  let { position, along, across, index } = sheet
  if (facets) {
    position = index.flatMap(i => sheet.position.slice(i * 3, i * 3 + 3))
    along = index.map(i => sheet.along[i]); across = index.map(i => sheet.across[i])
    index = index.map((_, i) => i)
  }
  const normal = new Float32Array(position.length)
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3]
    const ux = position[b] - position[a], uy = position[b + 1] - position[a + 1], uz = position[b + 2] - position[a + 2]
    const vx = position[c] - position[a], vy = position[c + 1] - position[a + 1], vz = position[c + 2] - position[a + 2]
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    for (const i of [a, b, c]) { normal[i] += n[0]; normal[i + 1] += n[1]; normal[i + 2] += n[2] }
  }
  if (!facets) for (const [a, b] of sheet.twins ?? []) for (let k = 0; k < 3; k++) normal[3 * a + k] = normal[3 * b + k] += normal[3 * a + k]
  for (let i = 0; i < normal.length; i += 3) {
    const l = Math.hypot(normal[i], normal[i + 1], normal[i + 2]) || 1
    normal[i] /= l; normal[i + 1] /= l; normal[i + 2] /= l
  }
  if (!facets) for (const [i, n, share = 1] of sheet.given ?? []) normal.set(unit([0, 1, 2].map(k => mix(normal[3 * i + k], n[k], share))), 3 * i)
  const mesh = { position: new Float32Array(position), normal, along: new Float32Array(along), across: new Float32Array(across), index: new Uint32Array(index), ...!facets && sheet.hue && { hue: sheet.hue }, ...!facets && sheet.nets && { nets: sheet.nets } }          // hue: colors of its own at every corner
  // Simpler surfaces of the same thing for far away (undergrowth.js), made when somebody asks for them. fine: how large the smallest things in each of them are, in meters.
  if (!facets && sheet.far) { let far = null; mesh.fine = sheet.fine; Object.defineProperty(mesh, 'far', { get: () => far ??= sheet.far().map(q => Object.assign(finish(q), { fine: q.fine })) }) } return mesh
}
// #endregion

// How fast along and across grow on the surface, in one meter: for every corner the average of the triangles around it. The strokes of the printer need it.
// Where a tube closes, across jumps from its last corner to 0. There we count on past 1.
export function paces({ position: P, along, across, index: I }) {
  const n = along.length, out = new Float32Array(n * 2), weight = new Float32Array(n)
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2], x = P[3 * b] - P[3 * a], y = P[3 * b + 1] - P[3 * a + 1], z = P[3 * b + 2] - P[3 * a + 2], X = P[3 * c] - P[3 * a], Y = P[3 * c + 1] - P[3 * a + 1], Z = P[3 * c + 2] - P[3 * a + 2]
    const aa = x * x + y * y + z * z, bb = X * X + Y * Y + Z * Z, ab = x * X + y * Y + z * Z, square = aa * bb - ab * ab
    if (square < 1e-18) continue
    const area = Math.sqrt(square), slope = v => { let [g, h] = [v[b] - v[a], v[c] - v[a]]; if (Math.max(0, g, h) - Math.min(0, g, h) > .6) { const on = q => q < .5 ? q + 1 : q; g = on(v[b]) - on(v[a]); h = on(v[c]) - on(v[a]) } return Math.sqrt(Math.max(0, g * g * bb - 2 * g * h * ab + h * h * aa) / square) }, u = slope(along) * area, w = slope(across) * area
    for (const k of [a, b, c]) { out[2 * k] += u; out[2 * k + 1] += w; weight[k] += area }
  }
  for (let k = 0; k < n; k++) if (weight[k]) { out[2 * k] /= weight[k]; out[2 * k + 1] /= weight[k] }
  return out
}

const straight = height => u => ({ p: [0, u * height, 0], d: [0, 1, 0], x: [1, 0, 0] })

// Two shapes made from the same numbers have the same triangles.
const meshes = new Held(300)
function known({ key, options }, make) {
  if (!key || Object.values(options).some(v => typeof v === 'function')) return make()
  return meshes.get(key + JSON.stringify(options), make)
}

export const shape = api('shape', {
  start: (label, build, spine = straight(1), options = {}, key = null) => ({ label, build, spine, options, key, cache: {} }),
  methods: {
    facets: (s, on = true) => ({ options: { ...s.options, facets: on }, cache: {} }),
    radius: (s, r) => ({ options: { ...s.options, radius: r }, cache: {} }),
    sides: (s, n) => ({ options: { ...s.options, sides: n }, cache: {} }),
    steps: (s, n) => ({ options: { ...s.options, steps: n }, cache: {} }),
    ridges: (s, n, depth = .12, twist = 0) => ({ options: { ...s.options, ridges: n, ridge: depth, twist }, cache: {} }),
    hollow: s => ({ options: { ...s.options, hollow: true }, cache: {} }),
    rough: (s, amount, size = .5) => ({ options: { ...s.options, rough: amount, grain: size }, cache: {} }),
    swell: (s, lambda) => ({ options: { ...s.options, swell: lambda }, cache: {} }),
  },
  gives: {
    mesh: s => () => s.cache.mesh ??= known(s, () => finish(s.build(s.options), s.options.facets)),
    detail: s => share => { const k = Math.round(share * 1000) / 1000, kept = s.cache.coarse ??= new Map(); if (!kept.has(k)) kept.set(k, shape.from({ ...s, options: { ...s.options, share: k * (s.options.share ?? 1) }, cache: {} })); return kept.get(k) },
    bounds: (s, self) => { self.mesh(); return s.bounds?.() }, plain: s => !!s.plain,
    ahead: s => s.cache.mesh ? [] : s.ahead?.(s.options) ?? [],          // the work for a large mesh in small pieces, for those who have to share the time
    spine: s => s.spine,
    label: s => s.label,
  },
  docs: {
    $: 'A surface made of triangles', facets: 'Keep every triangle flat, like cut stone', radius: 'How wide the shape is, as a number or as a lambda from 0 to 1 along it',
    sides: 'Corners in each cross-section', steps: 'Cross-sections along the shape', ridges: 'Grooves that run along the shape: how many, how deep, how twisted', rough: 'Uneven bumps: how high, and how wide', detail: 'The same shape with this share of its triangles', swell: 'A lambda (u, v) => factor for the width of a tube, where u runs along it and v around it, from 0 to 1', hollow: 'Leave the far end open, so that the inside shows',
  },
})

// With a share of the triangles, each direction keeps the square root of it: a quarter is half as many rings, with half as many sides.
export const some = (n, o, least) => o.share < 1 ? Math.max(Math.min(n, least), Math.round(n * Math.sqrt(o.share))) : n
const ridged = (o, sides) => o.share < 1 && sides < 2.5 * (o.ridges ?? 0) ? 0 : o.ridge ?? 0          // too few corners to show the ridges
const splits = (n, o) => o.share < 1 ? Math.max(0, n - Math.round(Math.log2(1 / o.share) / 2)) : n

// ---------------------------------------------------------------- curves

// #region curve
// A smooth curve through points: each stretch looks at its two neighbors as well.
export function curve(points) {
  const last = points.length - 1
  return u => {
    const s = clamp(u) * last, i = Math.min(last - 1, Math.floor(s)), t = s - i
    const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(k => points[clamp(k, 0, last)])
    return [0, 1, 2].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * Math.pow(t, 3)))
  }
}
// #endregion

// #region frames
// Carry a sideways direction along the curve, bending it as little as possible at each step.
function carry(at, steps) {
  const p = Array.from({ length: steps + 1 }, (_, i) => at(i / steps))
  const d = p.map((_, i) => unit(sub(p[Math.min(steps, i + 1)], p[Math.max(0, i - 1)])))
  let x = Math.abs(d[0][0]) > .9 ? [0, 0, 1] : [1, 0, 0]
  return p.map((q, i) => { x = unit(add(x, d[i], -dot(x, d[i]))); return { p: q, d: d[i], x } })
}
// #endregion
const between = frames => u => {
  const s = clamp(u) * (frames.length - 1), i = Math.min(frames.length - 2, Math.floor(s)), t = s - i, a = frames[i], b = frames[i + 1]
  return { p: a.p.map((v, k) => mix(v, b.p[k], t)), d: unit(a.d.map((v, k) => mix(v, b.d[k], t))), x: a.x }
}

const oval = r => typeof r === 'number' ? [r, r] : r
// #region tube
// Sweep a cross-section along a curve. The radius is one number, or two for an oval: sideways and across.
export const tube = (points, radius = .2) => {
  const at = typeof points === 'function' ? points : curve(points)
  return noted(shape('tube', o => {
    const s = new Sheet(), steps = some(o.steps ?? Math.max(8, (points.length ?? 4) * 5), o, 3), n = some(o.sides ?? 9, o, 3), ridge = ridged(o, n), frames = carry(at, steps)
    frames.forEach((f, j) => {
      const u = j / steps, y = cross(f.x, f.d), [wide, tall] = oval(call(o.radius, u))
      for (let i = 0; i <= n; i++) {                         // the last corner stands where the first one does, so that the marks run on to the end
        const a = i % n / n * TAU, w = [Math.cos(a) * wide, Math.sin(a) * tall]
        let r = (1 + ridge * Math.cos((o.ridges ?? 0) * a + (o.twist ?? 0) * u)) * (o.swell ? o.swell(u, i % n / n) : 1)
        const p = add(add(f.p, f.x, w[0] * r), y, w[1] * r)
        if (o.rough) r *= 1 + o.rough * (noise(p[0] / o.grain + p[2] * 1.7 + 40, p[1] / o.grain + p[2] / o.grain + 40) * 2 - 1)
        s.vertex(add(add(f.p, f.x, w[0] * r), y, w[1] * r), u, i / n)
      }
      s.twins.push([j * (n + 1), j * (n + 1) + n])
    })
    s.weave(0, steps + 1, n + 1, false)
    for (const [row, f, out] of [[0, frames[0], -1], [steps, frames[steps], 1]]) {      // close both ends with a small dome
      const [wide, tall] = oval(call(o.radius, row / steps)), r = Math.min(wide, tall)
      let first = row * (n + 1)
      if (o.hollow && out > 0) {                              // an open mouth: a lip, then walls that go back inside
        const rim = first, y = cross(f.x, f.d); first = s.along.length
        for (const [w, back] of [[.84, 0], [.55, .7]]) for (let i = 0; i < n; i++) { const a = i / n * TAU; s.vertex(add(add(add(f.p, f.x, Math.cos(a) * wide * w), y, Math.sin(a) * tall * w), f.d, -r * back), 1, i / n) }
        for (let i = 0; i < n; i++) for (const [p, q] of [[rim, first], [first, first + n]]) { const j = (i + 1) % n; s.index.push(p + i, q + i, p + j, p + j, q + i, q + j) }
        const end = s.vertex(add(f.p, f.d, -r), 1, .5)
        for (let i = 0; i < n; i++) s.index.push(first + n + i, end, first + n + (i + 1) % n)
        continue
      }
      const top = s.vertex(add(f.p, f.d, out * r * .55), row / steps, .5)
      for (let i = 0; i < n; i++) out > 0 ? s.index.push(first + i, top, first + i + 1) : s.index.push(first + i + 1, top, first + i)
    }
    return s
  }, between(carry(at, 24)), { radius }), ['tube', [points, radius]])
}
// #endregion

// #region coil
// A shell keeps its shape while it grows: every full turn multiplies its size by the same factor.
export const coil = asks('coil', { turns: 3.2, growth: 2.6, size: 1, open: .46, rise: 0 }, ({ turns, growth, size, open, rise }) => {
  const at = u => {                         // u runs from the center to the mouth
    const a = (u - 1) * turns * TAU, r = size * Math.pow(growth, a / TAU)
    return [r * Math.sin(a), r * Math.cos(a), rise * r]
  }
  return tube(at, u => open * size * Math.pow(growth, (u - 1) * turns) * Math.min(1, u * 8 + .15)).steps(Math.round(turns * 54)).sides(20).hollow()
})
// #endregion

// #region turned
// Spin a profile around the up axis. The profile lists [radius, height].
export const turned = asks('turned', { smooth: true }, (profile, { smooth }) => {
  const line = smooth ? curve(profile.map(([r, y]) => [r, y, 0])) : u => { const s = u * (profile.length - 1), i = Math.min(profile.length - 2, Math.floor(s)); return [mix(profile[i][0], profile[i + 1][0], s - i), mix(profile[i][1], profile[i + 1][1], s - i), 0] }
  const height = Math.max(...profile.map(p => p[1]))
  return shape('turned', o => {
    const s = new Sheet(), steps = some(o.steps ?? profile.length * 4, o, profile.length - 1), n = some(o.sides ?? 16, o, 5), ridge = ridged(o, n)
    for (let j = 0; j <= steps; j++) for (let i = 0; i < n; i++) {
      const u = j / steps, [r0, y] = line(u), a = i / n * TAU
      let r = Math.max(0, r0) * (1 + ridge * Math.cos((o.ridges ?? 0) * a + (o.twist ?? 0) * u))
      if (o.rough) r *= 1 + o.rough * (noise(Math.cos(a) * r0 / o.grain + 9, Math.sin(a) * r0 / o.grain + y / o.grain + 9) * 2 - 1)
      s.vertex([r * Math.sin(a), y, r * Math.cos(a)], u, i / n)
    }
    s.weave(0, steps + 1, n, true)
    s.index.reverse()
    return s
  }, straight(height), {}, 'turned' + JSON.stringify([profile, smooth]))
})
// #endregion

// #region blade
// A leaf: a flat strip that bends forwards along its length and folds along its middle.
export const blade = asks('blade', { length: 1, width: .2, curl: .5, fold: .35, teeth: 0, belly: .4, twist: 0 }, ({ length, width, curl, fold, teeth, belly, twist }) => {
  const spine = u => {                       // the arc bends by curl radians in total
    const a = curl * u
    const y = Math.abs(curl) < 1e-3 ? length * u : length / curl * Math.sin(a), z = Math.abs(curl) < 1e-3 ? 0 : length / curl * (1 - Math.cos(a))
    return { p: [0, y, z], d: [0, Math.cos(a), Math.sin(a)], x: [1, 0, 0] }
  }
  return shape('blade', o => {
    const s = new Sheet(), rows = some(o.steps ?? 9, o, 2), cols = o.share < .12 ? 2 : o.share < .5 ? 3 : 5
    for (let j = 0; j <= rows; j++) {
      const u = j / rows, f = spine(u), out = cross(f.x, f.d)
      const swell = u < belly ? Math.sin(u / belly * Math.PI / 2) : Math.pow(Math.cos((u - belly) / (1 - belly) * Math.PI / 2), .8)
      const w = width / 2 * Math.max(.04, swell) * (teeth ? .8 + .35 * (1 - u * teeth % 1) : 1)
      for (let i = 0; i < cols; i++) {
        const v = i / (cols - 1) * 2 - 1, t = twist * u
        const side = v * w * Math.cos(fold * Math.abs(v)), rise = Math.abs(v) * w * Math.sin(fold)
        s.vertex(add(add(f.p, f.x, side * Math.cos(t)), out, -(rise + side * Math.sin(t))), u, i / (cols - 1))
      }
    }
    s.weave(0, rows + 1, cols, false)
    return s
  }, spine, {}, 'blade' + [length, width, curl, fold, teeth, belly, twist])
})
// #endregion

// ---------------------------------------------------------------- solids

// A ball with evenly spread corners: split a 20-sided die, then push every corner out.
function ball(detail) {
  const t = (1 + Math.sqrt(5)) / 2
  let v = [[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(unit)
  let f = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]
  for (let d = 0; d < detail; d++) {
    const seen = {}, middle = (a, b) => seen[a < b ? a + '_' + b : b + '_' + a] ??= v.push(unit(add(v[a], v[b]))) - 1
    f = f.flatMap(([a, b, c]) => { const x = middle(a, b), y = middle(b, c), z = middle(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]] })
  }
  return { v, f }
}
const balls = {}
const sphere = d => balls[d] ??= ball(d)

// #region stone
// A stone is what remains when a rounded block is cut by random planes.
export const stone = asks('stone', { width: 1, height: 1, depth: null, taper: 0, cuts: 16, soft: .07, block: 4, seed: 1 }, ({ width, height, depth, taper, cuts, soft, block, seed }) => {
  depth ??= width
  const rng = random('stone' + seed)
  const planes = Array.from({ length: cuts }, (_, i) => {
    const turn = i * 137.5 + rng(-40, 40), up = rng(-.2, i % 3 ? .3 : 1.1)
    return { n: unit([Math.cos(turn), up, Math.sin(turn)]), d: rng(.62, .9) }
  })
  return shape('stone', o => {
    const s = new Sheet(), { v, f } = sphere(splits(o.steps ?? 4, o))
    for (const n of v) {
      let r = Math.pow(Math.pow(Math.abs(n[0]), block) + Math.pow(Math.abs(n[1]), block) + Math.pow(Math.abs(n[2]), block), -1 / block)   // from a ball (2) to a box (high)
      for (const plane of planes) {                       // how far can we go before this plane stops us?
        const reach = plane.d / Math.max(1e-3, dot(n, plane.n))
        const h = clamp(.5 + .5 * (r - reach) / soft)
        r = mix(r, reach, h) - soft * h * (1 - h)
      }
      r *= 1 + .05 * (noise(n[0] * 3 + 7, n[1] * 3 + n[2] * 2 + 7) - .5)
      const y = n[1] * r * .5 + .5, slim = 1 - taper * clamp(y)
      s.vertex([n[0] * r * width / 1.7 * slim, (y - .1) * height, n[2] * r * depth / 1.7 * slim], clamp(y), Math.atan2(n[2], n[0]) / TAU + .5)
    }
    for (const t of f) s.index.push(...t)
    return s
  }, straight(height * .86), {}, 'stone' + [width, height, depth, taper, cuts, soft, block, seed])
})
// #endregion

export const orb = asks('orb', { size: 1, squash: 1, bumps: 0, detail: 3, seed: 1 }, ({ size, squash, bumps, detail, seed }) =>
  shape('orb', o => {
    const s = new Sheet(), { v, f } = sphere(splits(o.steps ?? detail, o))
    for (const n of v) {
      const r = size / 2 * (1 + bumps * (noise(n[0] * 2.6 + seed * 3.1, n[1] * 2.6 + n[2] * 2.1 + seed) * 2 - 1))
      s.vertex([n[0] * r, (n[1] + 1) * r * squash, n[2] * r], (n[1] + 1) / 2, Math.atan2(n[2], n[0]) / TAU + .5)
    }
    for (const t of f) s.index.push(...t)
    return s
  }, straight(size * squash), {}, 'orb' + [size, squash, bumps, detail, seed]))

// A flat round leaf with a slit, for ponds.
export const pad = asks('pad', { size: 1, slit: 24, rim: .06 }, ({ size, slit, rim }) =>
  shape('pad', o => {
    const s = new Sheet(), n = some(22, o, 8), open = slit / 360 * TAU
    s.vertex([0, .015, 0], 0, .5)
    for (const [r, y] of [[.5, .012], [.92, .01], [1, rim]]) for (let i = 0; i <= n; i++) {
      const a = open / 2 + (TAU - open) * i / n, w = r * size / 2 * (1 + .03 * Math.sin(a * 7))
      s.vertex([w * Math.sin(a), y * size, w * Math.cos(a)], r, i / n)
    }
    for (let i = 0; i < n; i++) s.index.push(0, 1 + i, 2 + i)
    s.weave(1, 3, n + 1, false)
    return s
  }, straight(.02)))

// The ground itself, as a round or square piece of land. Its sides are cut, so the inside shows.
// wet is an optional field from 0 to 1: where it is high, the surface is drawn as water.
export const slab = asks('slab', { side: 16, cells: 128, round: false, deep: 2.5, at: [0, 0], wet: 0, trail: 0 }, (height, { side: size, cells, round, deep, at, wet, trail }) => {
  const h = reader(height), w = reader(wet), worn = reader(trail)
  return shape('slab', () => {
    const s = new Sheet(), half = size / 2, n = cells + 1
    const spot = (i, j) => {
      let x = i / cells * 2 - 1, z = j / cells * 2 - 1
      if (round) { const m = Math.max(Math.abs(x), Math.abs(z)), l = Math.hypot(x, z) || 1; x *= m / l; z *= m / l }
      return [x * half + at[0], z * half + at[1]]
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const [x, z] = spot(i, j); s.vertex([x, h(x, z), z], 1 + clamp(worn(x, z)), w(x, z)) }
    s.weave(0, n, n, false)
    const edge = [], push = (i, j) => edge.push(spot(i, j))
    for (let i = 0; i < cells; i++) push(i, 0)
    for (let j = 0; j < cells; j++) push(cells, j)
    for (let i = cells; i > 0; i--) push(i, cells)
    for (let j = cells; j > 0; j--) push(0, j)
    const first = s.along.length, rows = 7
    for (let r = 0; r < rows; r++) for (const [x, z] of edge) {
      const top = h(x, z), low = -deep - (round ? .5 * noise(x * .8 + 5, z * .8 + 5) : 0)
      s.vertex([x, mix(low, top, r / (rows - 1)), z], .5 * r / (rows - 1), 0)
    }
    s.weave(first, rows, edge.length, true)
    return s
  })
})

// One tile of land: a net of triangles with its corners on the grid of the whole world. Heights are measured from base.
// margin: how many corners beyond the edge are asked, so that the light agrees with the next tile.
// skirt: how far the edge hangs down, to close the cracks towards a coarser tile. With cut, the skirt shows the rock inside.
// lines: draw the edge of the tile in ink. Without them, all patches count as one thing, and the pen goes over the edges.
export const patch = asks('patch', { side: 16, cells: 32, at: [0, 0], base: 0, margin: 1, skirt: 0, cut: false, lines: false, wet: 0, trail: 0 }, (land, { side: size, cells, at, base, margin, skirt, cut, lines, wet, trail }) => {
  const x0 = at[0] - size / 2, z0 = at[1] - size / 2, whole = cells
  let lowest = Infinity, highest = -Infinity
  const measure = made => ({ middle: (lowest + highest) / 2, radius: Math.hypot(size * .7072, (highest - lowest) / 2 + skirt) })
  // Ask the fields at every corner, a few rows at a time. h has one more row of corners on each side.
  const begun = new Map(), worn = reader(trail), damp = reader(wet), share = o => o.share ?? 1
  const begin = o => { if (!begun.has(share(o))) { const cells = some(whole, o, 2), N = cells + 3; begun.set(share(o), { cells, N, row: 0, h: new Float64Array(N * N), worn: new Float32Array(N * N), damp: new Float32Array(N * N), height: corner(land, x0, z0, size / cells) }) } return begun.get(share(o)) }
  const ask = (w, rows) => {
    const n = w.cells + 1, cell = size / w.cells
    for (; rows-- > 0 && w.row < w.N; w.row++) for (let j = w.row, i = 0; i < w.N; i++) {
      const q = j * w.N + i
      w.h[q] = w.height((margin ? i : clamp(i, 1, n)) - 1, (margin ? j : clamp(j, 1, n)) - 1) - base      // without a margin, the edge is asked twice
      if (i < 1 || j < 1 || i > n || j > n) continue
      if (trail) w.worn[q] = clamp(worn(x0 + (i - 1) * cell, z0 + (j - 1) * cell))
      if (wet) w.damp[q] = damp(x0 + (i - 1) * cell, z0 + (j - 1) * cell)
    }
  }
  const ahead = o => { const w = begin(o), rows = Math.max(1, Math.round(400 / w.N)); return Array.from({ length: Math.ceil((w.N - w.row) / rows) }, () => () => ask(w, rows)) }
  return shape.from({ ...stateOf(shape('patch', o => {
    const w = begin(o), { cells, N, h } = w, n = cells + 1, cell = size / cells
    ask(w, N); begun.delete(share(o))
    const rows = skirt ? cut ? 5 : 2 : 0, count = n * n + rows * 4 * cells
    const position = new Float32Array(3 * count), normal = new Float32Array(3 * count), along = new Float32Array(count), across = new Float32Array(count), index = new Uint32Array(6 * cells * cells + 24 * cells * Math.max(0, rows - 1))
    // #region facing
    // Which way does the ground face at each corner? h has the heights of all corners, and of one more row on each side.
    // q is a corner. Its neighbors along x are q - 1 and q + 1, and along z q - N and q + N.
    for (let j = 0, v = 0; j < n; j++) for (let i = 0; i < n; i++, v++) {
      const q = (j + 1) * N + i + 1, alongX = margin || i > 0 && i < cells ? 2 : 1, alongZ = margin || j > 0 && j < cells ? 2 : 1          // without a margin, an edge has a neighbor on one side only
      const x = (h[q + 1] - h[q - 1]) / (alongX * cell)          // meters up for each meter to the right
      const z = (h[q + N] - h[q - N]) / (alongZ * cell)          // meters up for each meter towards us
      const long = Math.hypot(x, 1, z)
      normal[3 * v] = -x / long; normal[3 * v + 1] = 1 / long; normal[3 * v + 2] = -z / long          // an arrow of length 1, away from the ground
    }
    // #endregion
    for (let j = 0, v = 0; j < n; j++) for (let i = 0; i < n; i++, v++) {
      const q = (j + 1) * N + i + 1, y = h[q]
      position[3 * v] = i * cell - size / 2; position[3 * v + 1] = y; position[3 * v + 2] = j * cell - size / 2
      along[v] = trail ? 1 + w.worn[q] : 1; across[v] = w.damp[q]
      lowest = Math.min(lowest, y); highest = Math.max(highest, y)
    }
    let t = 0
    const square = (a, b, c, d) => { index[t++] = a; index[t++] = c; index[t++] = b; index[t++] = b; index[t++] = c; index[t++] = d }
    for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) square(j * n + i, j * n + i + 1, (j + 1) * n + i, (j + 1) * n + i + 1)
    for (let r = 0, v = n * n; r < rows; r++) for (let e = 0; e < 4 * cells; e++, v++) {                    // the edge, walked around once, and hung down
      const side = Math.floor(e / cells), k = e % cells, q = [k, k * n + cells, n * n - 1 - k, (cells - k) * n][side], low = 1 - r / (rows - 1), face = [[0, -1], [1, 0], [0, 1], [-1, 0]][side]
      for (let d = 0; d < 3; d++) { position[3 * v + d] = position[3 * q + d]; normal[3 * v + d] = cut ? [face[0], 0, face[1]][d] : normal[3 * q + d] }
      position[3 * v + 1] -= skirt * low; along[v] = cut ? .5 * (1 - low) : along[q]; across[v] = cut ? 0 : across[q]
      if (r) { const w = 4 * cells, a = v - w, b = e < w - 1 ? a + 1 : a + 1 - w; square(a, b, a + w, b + w) }
    }
    return { finished: { position, normal, along, across, index } }
  })), plain: !lines, bounds: measure, ahead })
})
// The height at corner i, j of a tile. An endless ground knows its corners already, if they lie on its own grid.
function corner(land, x0, z0, cell) {
  const { corner: read, cell: own } = kindOf(land) === 'ground' ? stateOf(land) : {}, whole = v => Math.abs(v - Math.round(v)) < 1e-9
  if (read && whole(cell / own) && whole(x0 / own) && whole(z0 / own)) { const k = Math.round(cell / own), a = Math.round(x0 / own), b = Math.round(z0 / own); return (i, j) => read(a + i * k, b + j * k) }
  const f = reader(land)
  return (i, j) => f(x0 + i * cell, z0 + j * cell)
}
