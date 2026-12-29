// The ground as a body feels it: a mesh of triangles, the height of the floor, and the way it faces.
import { api, asks, field, reader, kindOf, stateOf, unit, clamp, fail, told } from './core.js'
import { slab } from './shapes.js'

// #region mesh
// The heights at the corners of a square grid, read once.
const meshOf = s => {
  if (s.mesh) return s.mesh
  const f = reader(s.land), n = s.cells + 1, cell = s.size / s.cells      // f(x, z) is the field
  const x0 = s.at[0] - s.size / 2, z0 = s.at[1] - s.size / 2, h = new Float64Array(n * n)
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = f(x0 + i * cell, z0 + j * cell)
  return s.mesh = { f, n, cell, x0, z0, h }
}
// Which triangle is under this point? Each square is cut in two along the diagonal from b to c.
function under(s, x, z) {
  if (s.corner) return endless(s, x, z)
  const { n, cell, x0, z0, h } = meshOf(s), gx = (x - x0) / cell, gz = (z - z0) / cell
  if (gx < 0 || gz < 0 || gx > n - 1 || gz > n - 1) return null                   // beyond the edge
  const i = Math.min(n - 2, Math.floor(gx)), j = Math.min(n - 2, Math.floor(gz))  // the square
  const u = gx - i, v = gz - j                                                    // and the rest
  return triangle(u, v, h[j * n + i], h[j * n + i + 1], h[(j + 1) * n + i], h[(j + 1) * n + i + 1], cell)
}
// The height, and the rise to the right and towards us, in a square with the corners a, b, c, d.
function triangle(u, v, a, b, c, d, cell) {
  return u + v < 1
    ? { y: a + u * (b - a) + v * (c - a), east: (b - a) / cell, south: (c - a) / cell }
    : { y: d + (1 - u) * (c - d) + (1 - v) * (b - d), east: (d - c) / cell, south: (d - b) / cell }
}
// #endregion
const height = (s, x, z) => under(s, x, z)?.y ?? meshOf(s).f(x, z)          // beyond the edge there is only the field

const endless = ({ cell, corner }, x, z) => {
  const i = Math.floor(x / cell), j = Math.floor(z / cell)
  return triangle(x / cell - i, z / cell - j, corner(i, j), corner(i + 1, j), corner(i, j + 1), corner(i + 1, j + 1), cell)
}
// #region corners
// A net without an edge. Its corners lie at whole multiples of the cell, wherever you are. Each height is read
// when somebody first asks for it, and remembered in blocks of 32 by 32 corners. The oldest blocks are dropped.
function corners(land, cell, keep = 600) {
  const f = reader(land), blocks = new Map(), W = 32
  let last = null, lastKey = NaN
  return (i, j) => {
    const a = Math.floor(i / W), b = Math.floor(j / W), key = a * 67108864 + b
    if (key !== lastKey) {
      last = blocks.get(key); lastKey = key
      if (!last) { if (blocks.size >= keep) blocks.delete(blocks.keys().next().value); blocks.set(key, last = new Float64Array(W * W).fill(NaN)) }
    }
    const q = (j - b * W) * W + i - a * W
    return Number.isNaN(last[q]) ? last[q] = f(i * cell, j * cell) : last[q]
  }
}
// #endregion

export const ground = api('ground', {
  takes: [['field', 'terrain', 'number']],
  // Land that rain has worked on already has a grid. The mesh takes it over.
  start: land => { const { size, cells, at } = kindOf(land) === 'terrain' ? stateOf(land) : { size: 16, cells: 64, at: [0, 0] }; return { source: land, land: kindOf(land) === 'terrain' ? land.height : land, size, cells, at } },
  methods: {
    area: (s, size, cells = s.cells) => ({ size, cells, mesh: null }),
    center: (s, x, z) => ({ at: [x, z], mesh: null }),
    endless: (s, cell = .5) => ({ cell, corner: corners(s.land, cell) }),
  },
  gives: {
    floor: s => field(({ at: { x, z } }) => height(s, x, z)),
    slope: s => field(({ at: { x, z } }) => { const t = under(s, x, z); return t ? Math.hypot(t.east, t.south) : 0 }),
    // The direction that the ground faces, as [x, y, z].
    facing: s => (x, z) => { const t = under(s, x, z); return t ? unit([-t.east, 1, -t.south]) : [0, 1, 0] },
    cell: s => s.corner ? s.cell : s.size / s.cells,
    shape: s => s.corner ? fail('E151', 'an endless ground has no shape', 'Draw it tile by tile: .emit(kit.patch(land), tiles({ side: 16, near: 40 })).') : slab(field(({ at: { x, z } }) => height(s, x, z)), { side: s.size, cells: s.cells, at: s.at }),
    triangles: s => 2 * s.cells * s.cells,
    // The largest distance between the field and the triangles, tried at many points. Their number is odd, so that the middle of each square is one of them.
    gap: s => { const { f, cell, x0, z0 } = meshOf(s); let most = 0; const k = s.cells < 10 ? 41 : s.cells < 80 ? 5 : 3, n = s.cells * k; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * cell / k, z = z0 + (j + .5) * cell / k; most = Math.max(most, Math.abs(f(x, z) - under(s, x, z).y)) } return most },
    source: s => s.source,
    sheet: s => s.corner ? fail('E151', 'an endless ground cannot be drawn all at once', 'Draw it tile by tile, with .emit(kit.patch(land), tiles({ side: 16, near: 40 })), and tell the place about it with .stand(land).') : sheetOf(s),
  },
  docs: {
    $: 'A mesh of triangles, measured from a field, that a body can stand on. A place draws exactly these triangles',
    area: 'The side of the square in meters, and the number of squares along it', center: 'The middle of the square',
    endless: 'No edge: corners at every multiple of this many meters, over the whole plane', cell: 'The distance between two corners, in meters',
    floor: 'The height of the triangles, as a field', slope: 'How steep the triangles are, as a field', facing: 'The direction in which the ground faces at x, z, as three numbers',
    shape: 'The triangles, as a surface to draw', triangles: 'How many triangles there are', gap: 'The largest distance between the field and the triangles, in meters', source: 'The field or the terrain that was measured', sheet: 'The triangles as a place draws them, with more land around them',
  },
})

// What a place draws: the triangles of the mesh, and around them wider and wider rings, out to the horizon.
// The first ring starts at the corners on the edge of the mesh, so that no crack can open.
function sheetOf(s) {
  const { f, n, cell, x0, z0, h } = meshOf(s), position = [], index = []
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) position.push(x0 + i * cell, h[j * n + i], z0 + j * cell)
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; index.push(a, c, b, b, c, d) }
  let ring = []
  for (let i = 0; i < n - 1; i++) ring.push(i)
  for (let j = 0; j < n - 1; j++) ring.push(j * n + n - 1)
  for (let i = n - 1; i > 0; i--) ring.push((n - 1) * n + i)
  for (let j = n - 1; j > 0; j--) ring.push(j * n)
  const edge = ring.map(q => [position[q * 3], position[q * 3 + 2]]), rings = 34
  for (let k = 1; k <= rings; k++) {
    const u = (1.12 ** k - 1) / (1.12 ** rings - 1), first = position.length / 3
    for (const [x, z] of edge) { const r = Math.hypot(x, z) || 1, far = r + (96 - r) * u, X = x / r * far, Z = z / r * far; position.push(X, f(X, Z) * (1 - .85 * clamp((far - 26) / 30)), Z) }       // far away the land sinks, and leaves the horizon free
    const next = ring.map((_, i) => first + i)
    ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], c = next[i], d = next[(i + 1) % ring.length]; index.push(a, b, c, b, d, c) })
    ring = next
  }
  return { position, index }
}

// ---------------------------------------------------------------- rules for a body, to pass to .keep()

// #region onFloor
// Stay on the floor. A step that is too steep, or that leads into water that is too deep, is refused.
// If one half of it is allowed, take that half. Without options there is no limit.
const noLimit = { steepest: Infinity, deepest: Infinity, lean: 0, wide: .3, water: null }
export const onFloor = asks('onFloor', noLimit, (land, { steepest, deepest, lean, wide, water }) => {
  const floor = reader(land)                             // floor(x, z) is the height of the ground
  return ({ self: { at }, from, world }) => {
    const here = floor(from.x, from.z)
    const level = water ?? world?.water ?? -Infinity     // the level of the water, if there is any
    const free = (x, z) => {
      const y = floor(x, z), way = Math.hypot(x - from.x, z - from.z)
      // Its slope is at most steepest, up or down. The 1e-6 forgives the rounding of the computer.
      const gentle = Math.abs(y - here) <= steepest * way + 1e-6
      // Less deep than here is always allowed, so that nobody is trapped.
      const shallow = level - y <= Math.max(deepest, level - here)
      return gentle && shallow
    }
    const [x, z] = free(at.x, at.z) ? [at.x, at.z]       // the whole step
      : free(at.x, from.z) ? [at.x, from.z]              // only its half to the right or left
      : free(from.x, at.z) ? [from.x, at.z]              // only its half towards us or away
      : [from.x, from.z]                                 // stay
    return { x, y: floor(x, z), z, up: lean && leaning(floor, x, z, wide, lean) }
  }
})
// #endregion
// The up of a body that rests on the ground at four points, wide meters to each side.
const leaning = (floor, x, z, wide, share) => [(floor(x - wide, z) - floor(x + wide, z)) / (2 * wide) * share, 1, (floor(x, z - wide) - floor(x, z + wide)) / (2 * wide) * share]

// #region outOf
// Stay out of others: whoever stands nearer than this distance pushes the body away, sideways only.
// Between two of them, one push can undo another. So the rule goes around all of them four times.
export const outOf = (name, distance = 1) => told(({ self: { at }, others }) => {
  let { x, z } = at
  const near = others(name, distance)                    // only the cells around the body
  for (let round = 0; round < 4; round++) for (const o of near) {
    const dx = x - o.x, dz = z - o.z
    const apart = Math.hypot(dx, dz) || 1e-6             // never divide by zero
    if (apart < distance) {
      x = o.x + dx / apart * distance
      z = o.z + dz / apart * distance
    }
  }
  return { x, y: at.y, z }
}, { name, distance })
// #endregion

// #region seek
// Head for self.goal, or where the arrow keys point.
// The force is firm times the speed that is still missing.
const pace = { speed: 1.5, brake: 1, firm: 5, near: null }           // near is an old name for brake
export const seek = asks('seek', pace, ({ speed, brake, firm, near }) => told(({ self, pointer }) => {
  const { at, velocity: v } = self, keys = pointer?.steer, air = self.drag ?? 1.5
  if (keys) self.goal = null
  const goal = keys ? { x: at.x + 9 * keys.x, z: at.z + 9 * keys.z } : self.goal ?? at
  const dx = goal.x - at.x, dz = goal.z - at.z, way = Math.hypot(dx, dz) || 1e-6
  const wanted = speed * Math.min(1, way / (near ?? brake))          // slower within the last meters
  if (way < .05) self.goal = null                                    // it has arrived
  return {
    x: firm * (wanted * dx / way - v.x) + air * v.x,                 // the last term gives back
    z: firm * (wanted * dz / way - v.z) + air * v.z,                 // what the air takes away
  }
}, { speed, brake, firm, near }))
// #endregion

// #region stroll
// Walk along a path by itself. The path is a field: how far it is to the nearest road, river or shore.
// Look at nine points ahead, from left to right, and head for the one that lies nearest to the path. Straight ahead counts a little less.
// Whoever is led by a click or by the keys goes there first. Then, as at the beginning, there is a rest of some seconds.
export const stroll = asks('stroll', { ahead: 2.5, rest: 6, until: null }, (path, { ahead, rest, until }) => {
  const f = reader(path)
  return ({ self, dt, pointer, world }) => {
    if (world.calm) return
    if (pointer?.steer || self.goal && !self.goal.strolling) { self.rests = rest; return }
    if ((self.rests = (self.rests ?? rest) - dt) > 0) return
    if (until && Math.hypot(until[0] - self.at.x, until[1] - self.at.z) < 2 * ahead) { self.goal = { x: until[0], z: until[1], strolling: true }; return }     // here the way ends
    const facing = self.heading ?? Math.atan2(self.node.matrix[8], self.node.matrix[10])
    let best = null
    for (let k = -4; k <= 4; k++) {
      const turn = facing + k * .26, x = self.at.x + ahead * Math.sin(turn), z = self.at.z + ahead * Math.cos(turn), far = f(x, z) + .05 * Math.abs(k)
      if (!best || far < best.far) best = { x, z, far, strolling: true }
    }
    self.goal = best
  }
})
// #endregion

// #region hit
// Where does a ray first go below the ground? March forwards in steps, then halve the last step.
// The direction has a length of 1, so every distance along the ray is in meters.
const march = { step: .25, grow: .03, reach: 60, halvings: 10 }
export function hit(land, from, direction, options = {}) {
  const { step, grow, reach, halvings } = { ...march, ...options }, floor = reader(land)
  const point = way => from.map((v, i) => v + direction[i] * way)
  const below = way => { const [x, y, z] = point(way); return y <= floor(x, z) }
  let start = 0, end = step                              // the last step: above the ground at its start
  while (!below(end)) {
    start = end
    end += step + grow * end                             // longer steps farther away
    if (end > reach) return null
  }
  for (let k = 0; k < halvings; k++) {
    const middle = (start + end) / 2
    if (below(middle)) end = middle; else start = middle
  }
  const [x, , z] = point(end)
  return { x, y: floor(x, z), z, far: end }
}
// #endregion
