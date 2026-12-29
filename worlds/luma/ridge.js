// Which places does the sun reach when it stands low and there are hills in its way?
// The map of shadows in ../lib/stage.js is fine, but it ends 24 meters from the wearer, and beyond it everything lies in the light. This map is coarse and reaches 128 meters.
// It knows only the land. For every cell it holds the height from which on one stands in the sun, and how soft the edge of the light is there.
//
// One sweep is enough, row by row, away from the sun. The shade over a cell is as high as the shade over the cell before it, or as that cell's own land if this is higher,
// minus what the light falls on the way from one to the other.

/** Heights on a lattice that goes along with the wearer. Each one is asked for only once, as long as it stays inside. */
class Lattice {
  constructor(plan, n, cell) { Object.assign(this, { plan, n, cell, h: new Float32Array(n * n), i: new Int32Array(n * n).fill(1e9), j: new Int32Array(n * n).fill(1e9), top: new Float32Array(n * n), away: new Float32Array(n * n), i0: NaN, j0: NaN }) }
  /** The lattice around a place. true: it lies somewhere else than before. */
  move(x, z) {
    const { n, cell } = this, i0 = Math.round(x / cell) - n / 2, j0 = Math.round(z / cell) - n / 2; if (i0 === this.i0 && j0 === this.j0) return false; this.i0 = i0; this.j0 = j0
    for (let j = j0; j < j0 + n; j++) for (let i = i0; i < i0 + n; i++) { const k = this.slot(i, j); if (this.i[k] !== i || this.j[k] !== j) { this.i[k] = i; this.j[k] = j; this.h[k] = this.plan(i * cell, j * cell) } }
    return true
  }
  slot(i, j) { const m = this.n - 1; return (i & m) + this.n * (j & m) }                       // n is a power of two
  /** ux, uz: the way to the sun on the map. fall: by how much the light sinks within one meter. outside(x, z): the shade that comes in over the edge, as [height, distance]. */
  sweep(ux, uz, fall, outside) {
    const { n, cell, i0, j0, h, top, away } = this, tall = Math.abs(uz) >= Math.abs(ux), main = tall ? uz : ux, dir = Math.sign(main) || 1, shift = (tall ? ux : uz) / Math.abs(main), step = cell * Math.hypot(1, shift); this.dir = dir; this.shift = shift; this.tall = tall
    for (let r = 0; r < n; r++) {
      const b = dir > 0 ? n - 1 - r : r, c = b + dir
      for (let a = 0; a < n; a++) {
        const q = a + shift, k = Math.floor(q), f = q - k; let y, d
        if (c < 0 || c >= n || k < 0 || k + 1 >= n) [y, d] = outside((i0 + (tall ? q : c)) * cell, (j0 + (tall ? c : q)) * cell)
        else {
          const u = tall ? k + n * c : c + n * k, v = tall ? u + 1 : u + n, hu = h[tall ? this.slot(i0 + k, j0 + c) : this.slot(i0 + c, j0 + k)], hv = h[tall ? this.slot(i0 + k + 1, j0 + c) : this.slot(i0 + c, j0 + k + 1)]
          y = Math.max(hu, top[u]) * (1 - f) + Math.max(hv, top[v]) * f; d = (hu >= top[u] ? 0 : away[u]) * (1 - f) + (hv >= top[v] ? 0 : away[v]) * f
        }
        const o = tall ? a + n * b : b + n * a; top[o] = y - step * fall; away[o] = d + step
      }
    }
  }
  /** Shade at a place, with the land itself: [height, distance to what throws it]. */
  at(x, z) {
    const { n, cell, i0, j0, h, top, away } = this, u = x / cell - i0, v = z / cell - j0, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j; if (i < 0 || j < 0 || i + 1 >= n || j + 1 >= n) return NONE
    let y = 0, d = 0; for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const w = (a ? p : 1 - p) * (b ? q : 1 - q), k = i + a + n * (j + b), own = h[this.slot(i0 + i + a, j0 + j + b)]; y += w * Math.max(own, top[k]); d += w * (own >= top[k] ? 0 : away[k]) } return [y, d]
  }
}
const NONE = [-1e3, 0]

export class Ridge {
  /** near: the map ignores what stands this close to a place, in cells. The fine map of shadows is there for that, and a coarse one would let every bump shade itself. */
  constructor(plan, { n = 128, cell = 2, wide = 64, step = 8, near = 3, soft = [.25, .016] } = {}) {
    Object.assign(this, { n, cell, near, soft, fine: new Lattice(plan, n, cell), coarse: new Lattice(plan, wide, step), data: new Float32Array(2 * n * n), key: '' })
  }
  /** Where the map begins, and how wide it is, in meters. */
  get from() { return [this.fine.i0 * this.cell, this.fine.j0 * this.cell] }
  get size() { return this.n * this.cell }
  /** Works everything out for a place and a sun. turn and high are angles in radians. true: something has changed. */
  look(x, z, turn, high) {
    const a = this.coarse.move(x + 96 * Math.sin(turn), z - 96 * Math.cos(turn)), b = this.fine.move(x, z), key = turn.toFixed(3) + ',' + high.toFixed(3); if (!a && !b && key === this.key) return false; this.key = key
    const ux = Math.sin(turn), uz = -Math.cos(turn), fall = Math.tan(high), { n, near, fine, data, soft } = this
    this.coarse.sweep(ux, uz, fall, () => NONE); fine.sweep(ux, uz, fall, (p, q) => this.coarse.at(p, q))
    // What one reads at a cell is the shade a few cells nearer to the sun, lowered by what the light falls from there.
    const { tall, dir, shift, top, away } = fine, far = near * this.cell * Math.hypot(1, shift)
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
      const c = Math.min(n - 1, Math.max(0, b + near * dir)), q = Math.min(n - 1.001, Math.max(0, a + near * shift)), k = Math.floor(q), f = q - k, u = tall ? k + n * c : c + n * k, v = tall ? u + 1 : u + n, o = 2 * (tall ? a + n * b : b + n * a)
      data[o] = top[u] * (1 - f) + top[v] * f - far * fall; data[o + 1] = soft[0] + soft[1] * (away[u] * (1 - f) + away[v] * f + far)
    }
    return true
  }
  /** How much of the sun arrives at a point, from 0 to 1. The card works it out in the same way. */
  light(x, y, z) {
    const { n, cell, data } = this, u = x / cell - this.fine.i0, v = z / cell - this.fine.j0, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j; if (i < 0 || j < 0 || i + 1 >= n || j + 1 >= n) return 1
    const get = c => { let s = 0; for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) s += (a ? p : 1 - p) * (b ? q : 1 - q) * data[2 * (i + a + n * (j + b)) + c]; return s }, h = get(0), w = get(1), t = Math.min(1, Math.max(0, (y - h + w) / (2 * w))); return t * t * (3 - 2 * t)
  }
}
