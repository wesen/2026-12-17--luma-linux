// Charts. A land that is written down once, as tables: how high it is on every corner of a fine grid, how trodden, how wet, and to which region it belongs.
// A table is asked much faster than a program that adds up twenty layers of noise. For everybody else a chart is a field like any other, and the card draws it straight from the tables (charted.js).
// This file also decides which pieces of the land a camera needs, and how fine each of them has to be. No drawing.
import { asks, fail, field, kindOf, reader, stateOf } from './core.js'
import { kernelOf, compilerReady } from './kernel.js'
import { FINE } from './cast.js'

export const TILE = 16                                         // a piece of land has 16 by 16 cells, whatever their size
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

// ---------------------------------------------------------------- tables

// #region read
// Read a table between its corners: a mixture of the four around the point. Beyond the edge, the last value goes on.
const reading = ({ n, cell, x0, z0 }, v) => (x, z) => {
  let a = (x - x0) / cell, b = (z - z0) / cell; a = a < 0 ? 0 : a > n - 1.001 ? n - 1.001 : a; b = b < 0 ? 0 : b > n - 1.001 ? n - 1.001 : b
  const i = a | 0, j = b | 0, p = a - i, q = b - j, k = j * n + i
  return (v[k] * (1 - p) + v[k + 1] * p) * (1 - q) + (v[k + n] * (1 - p) + v[k + n + 1] * p) * q
}
const nearest = ({ n, cell, x0, z0 }, v) => (x, z) => { const i = Math.min(n - 1, Math.max(0, Math.round((x - x0) / cell))), j = Math.min(n - 1, Math.max(0, Math.round((z - z0) / cell))); return v[j * n + i] }
// #endregion

// #region fill
// Ask something for every corner of the grid. A table with the same corners is taken as it is. The compiler of chapter 19 can work out a kernel four corners at a time, and everything else is asked corner by corner.
const isTable = v => kindOf(v) === 'object' && v.n > 1 && (!!v.fill || ArrayBuffer.isView(v.v))          // fill: a table that is worked out when somebody needs it, in small steps
function* filled(grid, what, make = Float32Array) {
  const { n, cell, x0, z0 } = grid; if (kindOf(what) === 'object' && what.fill) for (const steps = what.fill(); !steps.next().done;) yield 0
  if (isTable(what) && what.n === n && Math.abs(what.cell - cell) < 1e-9) return what.v
  const v = new make(n * n), f = isTable(what) ? (make === Uint8Array ? nearest : reading)({ ...what, x0: what.x0 ?? -(what.n - 1) * what.cell / 2, z0: what.z0 ?? -(what.n - 1) * what.cell / 2 }, what.v) : reader(what), k = !isTable(what) && kernelOf(kindOf(what) === 'field' ? stateOf(what).made?.lambda : what)
  if (k && compilerReady() && !k.needs().some(q => !q.startsWith('at.'))) {
    const lambda = kindOf(what) === 'field' ? stateOf(what).made.lambda : what, rows = 64, points = new Float32Array(3 * n * rows)
    for (let j = 0; j < n; j += rows) { const m = Math.min(rows, n - j); for (let q = 0, r = 0; r < m; r++) for (let i = 0; i < n; i++, q += 3) { points[q] = x0 + i * cell; points[q + 2] = z0 + (j + r) * cell } v.set(lambda.many(m === rows ? points : points.subarray(0, 3 * n * m)), j * n); yield (j + m) / n }
    return v
  }
  for (let j = 0, q = 0; j < n; j++) { const z = z0 + j * cell; for (let i = 0; i < n; i++, q++) v[q] = f(x0 + i * cell, z); if (j % 8 === 7) yield (j + 1) / n }
  return v
}
// #endregion

// ---------------------------------------------------------------- pieces

// #region errors
// How wrong is a piece of the land if it is drawn with larger cells? For every size of cells, and every piece: the lowest and the highest corner, and how far the true land may lie above or below the drawn one.
// A flat beach may have very large cells, a cliff may not. Every size doubles the one before.
function* piecesOf({ n, cell, height: H }) {
  const levels = []; let below = null
  for (let step = 1; ; step *= 2) {
    const wide = TILE * step, many = Math.ceil((n - 1) / wide), low = new Float32Array(many * many).fill(Infinity), high = new Float32Array(many * many).fill(-Infinity), error = new Float32Array(many * many), half = step >> 1
    if (step === 1) for (let j = 0; j < n; j++) { if (j % 32 === 0) yield; for (let i = 0; i < n; i++) {          // a corner on an edge belongs to both sides of it
      const h = H[j * n + i], a = Math.min(many - 1, (i / wide) | 0), b = Math.min(many - 1, (j / wide) | 0), a0 = i % wide === 0 && i ? a - (i < n - 1 || (n - 1) % wide ? 1 : 0) : a, b0 = j % wide === 0 && j ? b - (j < n - 1 || (n - 1) % wide ? 1 : 0) : b
      for (let q = Math.max(0, b0); q <= b; q++) for (let p = Math.max(0, a0); p <= a; p++) { const k = q * many + p; if (h < low[k]) low[k] = h; if (h > high[k]) high[k] = h }
    } } else {
      for (let j = 0; j < many; j++) for (let i = 0; i < many; i++) { const k = j * many + i; for (let q = 0; q < 2; q++) for (let p = 0; p < 2; p++) { const u = 2 * i + p, v = 2 * j + q; if (u >= below.many || v >= below.many) continue; const o = v * below.many + u; low[k] = Math.min(low[k], below.low[o]); high[k] = Math.max(high[k], below.high[o]); error[k] = Math.max(error[k], below.error[o]) } }
      // Corners that are left out now: how far do they lie from the middle of their two neighbors? On a cliff this is many meters, but what one sees is how far the wall has moved, and that is never more than half of a cell.
      const more = new Float32Array(many * many), at = (i, j) => H[Math.min(n - 1, j) * n + Math.min(n - 1, i)]
      for (let j = 0; j < n; j += half) { if (j / half % 32 === 0) yield; for (let i = 0; i < n; i += half) { const u = (i / half) & 1, v = (j / half) & 1; if (!u && !v) continue; const a = at(i - u * half, j - v * half), b = at(i + u * half, j + v * half), long = half * cell * (u && v ? 1.414 : 1), steep = (b - a) / (2 * long), d = Math.min(Math.abs(at(i, j) - (a + b) / 2) / Math.sqrt(1 + steep * steep), .7 * long), k = Math.min(many - 1, (j / wide) | 0) * many + Math.min(many - 1, (i / wide) | 0); if (d > more[k]) more[k] = d } }
      for (let k = 0; k < error.length; k++) error[k] += more[k]
    }
    levels.push(below = { step, many, low, high, error }); if (many === 1) return levels
  }
}
// #endregion

// #region chart
// The tables, and everything that is worked out from them. It is all done when somebody asks for the first time, or in small slices of time with work().
export class Chart {
  constructor(source, { side, cell, at: [mx, mz], trail, wet, region, holes = [], cut = null, level = 0, firm = [] }) {
    this.firm = firm; this.holes = holes; this.cut = cut; this.level = level          // where the land is not drawn. Whoever walks does not notice it
    const n = Math.round(side / cell) + 1; Object.assign(this, { n, cell, x0: mx - (n - 1) * cell / 2, z0: mz - (n - 1) * cell / 2, side: (n - 1) * cell, source, wishes: { trail, wet, region }, done: 0, ready: false })
    this.running = this.steps(); this.at = (x, z) => (this.finish(), this.at(x, z))
  }
  *steps() {
    this.height = yield* this.scaled(filled(this, this.source), 0, .7); let from = .7
    for (const name of ['trail', 'wet', 'region']) { const wish = this.wishes[name]; this[name] = wish === null ? null : yield* this.scaled(filled(this, wish, name === 'region' ? Uint8Array : Float32Array), from, from + .08); from += .08 }
    this.at = reading(this, this.height); this.levels = yield* piecesOf(this)
  }
  *scaled(work, from, to) { for (;;) { const s = work.next(); if (s.done) return s.value; this.done = from + (to - from) * s.value; yield } }
  // Go on for so many milliseconds. true: there is more to do.
  work(ms = Infinity) { const begun = performance.now(); while (!this.ready) { if (this.running.next().done) { this.ready = true; this.done = 1; break } if (performance.now() - begun > ms) return true } return false }
  finish() { this.work(); return this }
  regionAt(x, z) { this.finish(); return this.region ? nearest(this, this.region)(x, z) : 0 }

  // #region pieces
  // Which pieces does a camera need? We begin with the whole land as one piece. If that is wrong by more than some pixels, we take its four quarters instead, and so on.
  // A piece that has just taken the place of a larger one still looks like it: its new corners lie on the old surface, and rise to their true height as we come nearer (morph: 1 is the old look, 0 the new one).
  // Every piece is five numbers: the corner where it begins, how many corners of the table one cell takes, its morph, and how deep its skirt hangs down, which hides the gap to a neighbor that is drawn with other cells.
  pieces({ planes: Q, eye: [ex, ey, ez], ratio = 1, reach = Infinity, pixels = 2.6, spare = [.8, .04] }) {
    this.finish(); const { levels, cell, x0, z0 } = this, out = [], per = FINE * ratio * pixels, last = levels.length - 1
    const visit = (l, i, j, old) => {
      const { step, many, low, high, error } = levels[l]; if (i >= many || j >= many) return; const k = j * many + i, wide = TILE * step * cell, x = x0 + i * wide, z = z0 + j * wide, y0 = low[k], y1 = high[k], half = wide / 2, cx = x + half, cz = z + half, cy = (y0 + y1) / 2
      const dx = Math.max(0, Math.abs(cx - ex) - half), dy = Math.max(0, y0 - ey, ey - y1), dz = Math.max(0, Math.abs(cz - ez) - half), d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > reach) return
      const ball = Math.sqrt(2 * half * half + (y1 - y0) ** 2 / 4) + spare[0] + spare[1] * d; for (let s = 0; s < 24; s += 4) { const q = Q[s] * cx + Q[s + 1] * cy + Q[s + 2] * cz + Q[s + 3]; if (q < -ball) return; if (q < -(half * (Math.abs(Q[s]) + Math.abs(Q[s + 2])) + (y1 - y0) / 2 * Math.abs(Q[s + 1]) + spare[0] + spare[1] * d)) return }
      let most = per * Math.max(d, .5) * (1 + d / 90); for (const [fx, fz, r, m] of this.firm) if (Math.hypot(Math.max(0, Math.abs(cx - fx) - half), Math.max(0, Math.abs(cz - fz) - half)) < r) most = Math.min(most, m); const wrong = error[k] / most          // far away, the air takes the edge off every shape
      if (l && wrong > 1) { for (let q = 0; q < 2; q++) for (let p = 0; p < 2; p++) visit(l - 1, 2 * i + p, 2 * j + q, wrong) } else out.push(i * TILE * step, j * TILE * step, step, l === last ? 0 : 1 - smooth(1, 1.7, old), Math.min(6, .12 + .02 * wide + 2 * (l < last ? levels[l + 1].error[(j >> 1) * levels[l + 1].many + (i >> 1)] : error[k])))
    }
    visit(last, 0, 0, 9); return out
  }
  // The same list, the nearest pieces first, so that the card works out nothing that they hide.
  nearFirst(list, [ex, ey, ez]) {
    const { cell, x0, z0 } = this, n = list.length / 5, far = Array.from({ length: n }, (_, k) => { const half = TILE * list[5 * k + 2] * cell / 2; return [Math.hypot(Math.max(0, Math.abs(x0 + list[5 * k] * cell + half - ex) - half), Math.max(0, Math.abs(z0 + list[5 * k + 1] * cell + half - ez) - half)), k] }).sort((a, b) => a[0] - b[0]); void ey
    const out = new Float32Array(list.length); far.forEach(([, k], i) => { for (let c = 0; c < 5; c++) out[5 * i + c] = list[5 * k + c] }); return out
  }
  // #endregion
}

// holes: passages in which the land is not drawn, because a cave comes out there. Each one is a piece of floor, [x, y, z, half of its width, x, y, z, height of the room], and what is higher than this floor is left out. cut: lines of GLSL for a point p of the land, which say return true; where it is not drawn. level is added to p.y before.
// firm: circles [x, z, radius, meters], in which the land is never drawn more wrong than by so many meters, however far away and however small the picture is. Something large stands there, and land that leans out over its foot would hide it.
// chart(land, { side: 200, cell: 0.5 }): the land around the middle as a table. land: a height, a field, or tables that somebody has filled already, { height, trail, wet, region }, each with { cell, n, v }.
const charted = asks('chart', { side: 200, cell: .5, at: [0, 0], trail: null, wet: null, region: null, tables: null, holes: [], cut: null, level: 0, firm: [] }, (land, o) => {
  const t = o.tables ?? (isTable(land) ? { height: land } : kindOf(land) === 'object' && isTable(land.height) ? land : null), first = t?.height, given = o.given ?? {}
  if (!t && ['list', 'string', 'object', 'null', 'undefined'].includes(kindOf(land))) fail('E560', `chart() takes a land, not a ${kindOf(land)}`, 'A height, a field, a lambda, or tables: { height: { cell, n, v } }.')
  const cell = first && given.cell === undefined ? first.cell : o.cell, side = first && given.side === undefined ? (first.n - 1) * first.cell : o.side; if (!(side / cell > 4 && side / cell <= 4096)) fail('E561', `a chart of ${side} meters with cells of ${cell} meters has ${Math.round(side / cell)} cells to each side`, 'Between 5 and 4096 are possible.')
  const c = new Chart(first ?? land, { side, cell, at: o.at, trail: o.trail ?? t?.trail ?? null, wet: o.wet ?? t?.wet ?? null, region: o.region ?? t?.region ?? null, holes: o.holes, cut: o.cut, level: o.level, firm: o.firm }), f = (x, z) => c.at(x, z), from = kindOf(land) === 'field' ? stateOf(land) : null
  c.f = f; return field.from({ f, land: f, ...(from?.decks ? { decks: from.decks } : {}), chart: c, made: { how: 'lambda', lambda: ({ at }) => c.at(at.x, at.z) } })
})
export const chart = Object.assign((land, options = {}) => charted(land, options), { options: charted.options })
// The same tables with a trail or with wet places, for a chart that has none. The heights are not worked out again.
const added = new WeakMap()
export function withMore(land, { trail = null, wet = null }) {
  const c = chartOf(land), T = c.wishes.trail === null ? trail : null, W = c.wishes.wet === null ? wet : null; if (T === null && W === null) return land; let shelf = added.get(land); if (!shelf) added.set(land, shelf = []); const old = shelf.find(q => q.T === T && q.W === W); if (old) return old.own
  c.finish(); const as = v => v && { cell: c.cell, n: c.n, v }, from = stateOf(land), own = chart(from.decks ? land : c.at, { at: [c.x0 + c.side / 2, c.z0 + c.side / 2], tables: { height: as(c.height), trail: as(c.trail), wet: as(c.wet), region: as(c.region) }, holes: c.holes, cut: c.cut, level: c.level, firm: c.firm, ...(T !== null ? { trail: T } : {}), ...(W !== null ? { wet: W } : {}) }); shelf.push({ T, W, own }); return own
}
// The tables of a land, if it is a chart, and nobody has changed its heights since.
export const chartOf = land => { if (kindOf(land) !== 'field') return null; const s = stateOf(land); return s.chart && (s.f === s.chart.f || s.above) ? s.chart : null }
// #endregion
