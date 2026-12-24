// Terrain: a piece of rock that rain has worked on.
// It takes a field and gives fields, so everything that reads a field can stand on it.
import { api, asks, field, reader, clamp, kindOf, hills, trough } from './core.js'

// #region basin
// The land as a grid of cells. Each array holds one number per cell.
class Basin {
  constructor({ rock, size, cells, at }) {
    const n = this.n = cells + 1, f = reader(rock), k = this.cell = size / cells
    this.h = new Float32Array(n * n)               // height of the ground
    this.water = new Float32Array(n * n)           // water in the cell now
    this.load = new Float32Array(n * n)            // soil that this water carries
    this.flow = new Float32Array(n * n)            // water that usually passes through
    this.soil = new Float32Array(n * n)            // soil that came to rest here
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) this.h[j * n + i] = f(at[0] - size / 2 + i * k, at[1] - size / 2 + j * k)
    this.start = this.total()
    this.lost = 0                                  // soil that left over the edge
    this.age = 0
    this.scratch()
  }
  // Room for the next state, and the eight neighbors of a cell with their distances.
  scratch() {
    const { n } = this
    this.change = new Float32Array(n * n); this.nextWater = new Float32Array(n * n); this.nextLoad = new Float32Array(n * n)
    this.around = Int32Array.of(1, -1, n, -n, n + 1, n - 1, 1 - n, -n - 1)
    this.far = Float32Array.of(1, 1, 1, 1, 1.4142, 1.4142, 1.4142, 1.4142)
    this.share = new Float32Array(8)
  }
  total() { let t = 0; for (let q = 0; q < this.h.length; q++) t += this.h[q] + this.load[q]; return t }
  // #endregion

  // #region step
  // One step of rain. Every cell reads the old arrays and writes to new ones.
  step({ rain, carve, settle, slide }) {
    const { n, cell, h, water, load, soil, flow, change, nextWater, nextLoad, around, far, share } = this
    change.fill(0); nextWater.fill(0); nextLoad.fill(0)

    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
      const q = j * n + i, w = water[q] + rain

      // Which neighbors are lower, and how steep is the way down to each?
      let sum = 0, steepest = 0
      for (let k = 0; k < 8; k++) {
        const slope = (h[q] - h[q + around[k]]) / (far[k] * cell)
        if (slope > steepest) steepest = slope
        sum += share[k] = slope > 0 ? slope * slope * slope * slope : 0
      }

      // Much water on a steep slope can carry much soil. Pick some up, or let some fall.
      const room = carve * w * Math.min(steepest, 2) * cell
      const take = load[q] < room ? Math.min((room - load[q]) / 2, steepest * cell / 4) : (room - load[q]) * settle
      change[q] -= take
      soil[q] = Math.max(0, soil[q] - take)

      // Water moves on and takes the soil with it. The steepest way gets the largest share.
      if (sum === 0) { nextWater[q] += w; nextLoad[q] += load[q] + take }
      else for (let k = 0; k < 8; k++) if (share[k] > 0) {
        nextWater[q + around[k]] += w * share[k] / sum
        nextLoad[q + around[k]] += (load[q] + take) * share[k] / sum
      }

      // A slope that is too steep gives way.
      for (let k = 0; k < 8; k++) {
        const over = h[q] - h[q + around[k]] - slide * cell * far[k]
        if (over > 0) { change[q] -= over / 12; change[q + around[k]] += over / 12 }
      }
      flow[q] += (w - flow[q]) / 12
    }

    for (let q = 0; q < h.length; q++) h[q] += change[q]
    this.water = nextWater; this.nextWater = water
    this.load = nextLoad; this.nextLoad = load
    this.age++
    this.drain()
  }
  // #endregion

  // Water and soil that reach the edge of the grid leave it.
  drain() {
    const { n, water, load } = this
    const out = q => { this.lost += load[q]; load[q] = water[q] = 0 }
    for (let i = 0; i < n; i++) { out(i); out((n - 1) * n + i); out(i * n); out(i * n + n - 1) }
  }
  copy() { const b = Object.assign(Object.create(Basin.prototype), this); for (const k of ['h', 'water', 'load', 'flow', 'soil']) b[k] = this[k].slice(); b.scratch(); return b }
}

// Run the rain up to a number of steps. States on the way are kept, so that a slider can move back and forth.
// Rock that has been rained on before in the same way is not worked out twice.
const remembered = new Map()
function begin(s) {
  const first = new Basin(s)
  const bits = new Int32Array(first.h.buffer)          // every single height counts
  let sum = 7
  for (const b of bits) sum = Math.imul(sum ^ b, 16777619)
  const key = [s.size, s.cells, s.rain, s.carve, s.settle, s.slide, sum].join()
  if (!remembered.has(key)) remembered.set(key, [first])
  if (remembered.size > 14) remembered.delete(remembered.keys().next().value)
  return remembered.get(key)
}
function weather(s) {
  const kept = s.sim.kept ??= begin(s)
  let best = kept[0]
  for (const b of kept) if (b.age <= s.steps && b.age > best.age) best = b
  if (best.age === s.steps) return best
  const b = best.copy()
  while (b.age < s.steps) { b.step(s); if (b.age % 20 === 0 && !kept.some(k => k.age === b.age)) kept.push(b.copy()) }
  kept.push(b)
  if (kept.length > 40) kept.splice(1, 1)
  return b
}

// Read an array of cells as a smooth field.
const between = (s, pick, outside) => {
  let b
  const f = reader(outside)
  return (x, z) => {
    b ??= weather(s)
    const { n, cell } = b, a = pick(b), u = (x - s.at[0] + s.size / 2) / cell, v = (z - s.at[1] + s.size / 2) / cell
    if (u < 0 || v < 0 || u >= n - 1 || v >= n - 1) return f(x, z)
    const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, q = j * n + i
    return (a[q] * (1 - fu) + a[q + 1] * fu) * (1 - fv) + (a[q + n] * (1 - fu) + a[q + n + 1] * fu) * fv
  }
}
const fieldOf = f => field.from({ f })
const wet = (f, rain) => clamp(Math.log(1 + f / rain) / 7)          // counts how many cells send their rain here, squeezed into 0 to 1

// #region damp
// Water also goes sideways into the ground. The dampness of a cell is the average flow around it.
// Three averages over a square, one after another, are close to a round one, and each needs only running sums.
function dampOf(b, { rain, size, cells }) {
  if (b.damp?.rain === rain) return b.damp.cells
  const { n } = b, r = Math.max(1, Math.round(.3 * cells / size)), w = 2 * r + 1
  let a = Float32Array.from(b.flow, f => wet(f, rain)), c = new Float32Array(n * n)
  const pass = (from, to, along, across) => { for (let j = 0; j < n; j++) { let sum = 0; const at = i => from[j * across + Math.min(n - 1, Math.max(0, i)) * along]; for (let i = -r; i <= r; i++) sum += at(i); for (let i = 0; i < n; i++) { to[j * across + i * along] = sum / w; sum += at(i + r + 1) - at(i - r) } } }
  for (let k = 0; k < 3; k++) { pass(a, c, 1, n); pass(c, a, n, 1) }
  b.damp = { rain, cells: a }
  return a
}
// #endregion

// A square grid of numbers, read as a field. Between the cells it blends, and outside it repeats the edge.
export const sampled = asks('sampled', { side: 16, at: [0, 0] }, (cells, { side: size, at }) => {
  const n = Math.round(Math.sqrt(cells.length)), top = n - 1.0001
  return fieldOf((x, z) => {
    const u = clamp((x - at[0]) / size + .5) * (n - 1), v = clamp((z - at[1]) / size + .5) * (n - 1), i = Math.min(u, top) | 0, j = Math.min(v, top) | 0, a = u - i, b = v - j, q = j * n + i
    return (cells[q] * (1 - a) + cells[q + 1] * a) * (1 - b) + (cells[q + n] * (1 - a) + cells[q + n + 1] * a) * b
  })
})
const reset = change => ({ ...change, sim: {} })

export const terrain = api('terrain', {
  takes: [['field', 'terrain']],
  start: rock => ({ rock: kindOf(rock) === 'terrain' ? rock.height : rock, size: 16, cells: 128, at: [0, 0], rain: .02, carve: .06, settle: .1, slide: 1.2, steps: 200, sim: {} }),
  methods: {
    area:   (s, size, cells = 128) => reset({ size, cells }),
    center: (s, x, z) => reset({ at: [x, z] }),
    rain:   (s, amount) => reset({ rain: amount }),
    carve:  (s, amount) => reset({ carve: amount }),
    settle: (s, share) => reset({ settle: share }),
    slide:  (s, slope) => reset({ slide: slope }),
    steps:  (s, n) => ({ steps: Math.round(n) }),
  },
  gives: {
    height: s => fieldOf(between(s, b => b.h, s.rock)),
    flow:   s => { const f = between(s, b => b.flow, 0); return fieldOf((x, z) => wet(f(x, z), s.rain)) },
    damp:   s => fieldOf(between(s, b => dampOf(b, s), 0)),
    soil:   s => fieldOf(between(s, b => b.soil, 0)),
    slope:  s => { const h = between(s, b => b.h, s.rock), e = s.size / s.cells; return fieldOf((x, z) => Math.hypot(h(x + e, z) - h(x - e, z), h(x, z + e) - h(x, z - e)) / (2 * e)) },
    balance: s => { const b = weather(s); return b.total() + b.lost - b.start },
    basin:  s => weather(s),
  },
  docs: {
    $: 'A piece of rock that rain has worked on', area: 'The side of the square that is computed, and how many cells along it', center: 'Where the middle of the square is',
    rain: 'Water that falls on each cell in each step', carve: 'How much soil water can carry', settle: 'How quickly soil falls when the water is too slow for it',
    slide: 'The steepest slope that holds', steps: 'How long it rains', height: 'The ground, as a field', flow: 'How much water passes, from 0 to 1', soil: 'How much soil has come to rest',
    slope: 'How steep the ground is', balance: 'Soil at the end minus soil at the start. It should be zero',
  },
})

// A finished piece of land with a river, ready to be settled: hills, a trough, and a long rain.
export const riverland = asks('riverland', { seed: 14, side: 40, cells: 160, steps: 240, height: 4.6 }, ({ seed, side: size, cells, steps, height }) =>
  terrain(hills({ size: size * .4, height, layers: 5, seed }).plus(trough({ width: size * .3, depth: size * .1, bend: size * .1, turn: -20 })).minus(({ at }) => .1 * at.z)).area(size, cells).carve(.09).slide(1).steps(steps))

// #region trace
// Follow one drop. Take small steps in the steepest direction down, until nothing is lower.
export function trace(land, [x, z], { step = .07, limit = 600 } = {}) {
  const h = reader(kindOf(land) === 'terrain' ? land.height : land), e = .06, path = [[x, h(x, z), z]]
  let dx = 0, dz = 0
  for (let i = 0; i < limit; i++) {
    const east = (h(x + e, z) - h(x - e, z)) / (2 * e), south = (h(x, z + e) - h(x, z - e)) / (2 * e)
    dx = dx * .6 - east; dz = dz * .6 - south               // keep some of the old direction
    const long = Math.hypot(dx, dz)
    if (long < 1e-5) break
    const nx = x + step * dx / long, nz = z + step * dz / long
    if (h(nx, nz) > h(x, z) - step * .003) break
    x = nx; z = nz
    path.push([x, h(x, z), z])
  }
  return path
}
// #endregion
