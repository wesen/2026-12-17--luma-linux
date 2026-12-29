// Dry stone walls along the fronts of the steps of a composed land that says `walls` (places/).
// They follow the same numbers as shaped() in valley.js: the contour of each ledge, its foot below and its flat top level with the step above.
// Stones are single blocks, laid in courses whose joints wander from row to row, with larger stones at the foot and flat caps on top.
// Tiles of them appear around the wearer and go again, always the same ones for the same place, as the ground does.
import * as T from '../vendor/three.module.min.js'
import { MARKS } from '../lib/press.js'
import { palettes, color } from '../lib/palettes.js'
import { COMPOSED } from './compose.js'
import { wallField, planned, toWay, paintAt, wayAt, spotOf } from './valley.js'

const TILE = 24, FAR = 96, H = .75, DS = .32, GAP = .014, BATTER = .24, HMIN = .26, ROWS = 18, CAP = .17
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t))
const seedOf = (...vs) => { let h = 2166136261; for (const v of vs) { const s = String(v); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ (s.length + 7), 16777619); h ^= h >>> 13 } return h >>> 0 }
const rng = seed => { let h = seed | 0; return () => { h = Math.imul(h ^ h >>> 15, 2246822507) + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 13, 3266489909); return ((t ^ t >>> 16) >>> 0) / 4294967296 } }
const pals = new Map()
const paletteAt = part => { const { a, b, t } = paintAt(part), key = a + '|' + b + '|' + t.toFixed(3); let p = pals.get(key); if (!p) { const A = palettes[a], B = palettes[b], one = new Map(); p = n => { let c = one.get(n); if (!c) { const x = color(n, A), y = color(n, B); c = x.map((v, i) => clamp(mix(v, y[i], t))); one.set(n, c) } return c }; pals.set(key, p) } return p }

/** The height of the step field at a grid node, or NaN where no wall stands. */
function fieldOf(s, x, z) { const q = wallField(x, z); return q && q.s.floor === s.floor && q.k > .012 ? q : null }

// ---------------------------------------------------------------- contours from the field of ledges

// One level of the field, as lines of points. Marching squares on a grid of H meters; the crossing on an edge belongs to both cells beside it, so the pieces join exactly.
function linesAt(U, nx, nz, x0, z0, L) {
  const hCount = (nz + 1) * nx, all = hCount + (nz + 1) * (nx + 1), px = new Float32Array(all).fill(NaN), pz = new Float32Array(all).fill(NaN), adj = new Map()
  const point = id => {
    if (!Number.isNaN(px[id])) return [px[id], pz[id]]
    let a, b, ax, az, dx, dz
    if (id < hCount) { const iz = Math.floor(id / nx), ix = id - iz * nx; a = iz * (nx + 1) + ix; b = a + 1; ax = x0 + ix * H; az = z0 + iz * H; dx = H; dz = 0 }
    else { const q = id - hCount, ix = q % (nx + 1), iz = Math.floor(q / (nx + 1)); a = iz * (nx + 1) + ix; b = a + nx + 1; ax = x0 + ix * H; az = z0 + iz * H; dx = 0; dz = H }
    const va = U[a], vb = U[b], t = va === vb ? .5 : (L - va) / (vb - va)
    return px[id] = ax + dx * t, pz[id] = az + dz * t, [px[id], pz[id]]
  }
  const add = (a, b) => { let l = adj.get(a); if (!l) adj.set(a, l = []); l.push(b); l = adj.get(b); if (!l) adj.set(b, l = []); l.push(a) }
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const a = iz * (nx + 1) + ix, b = a + 1, c = a + nx + 2, d = a + nx + 1, va = U[a], vb = U[b], vc = U[c], vd = U[d]
    if (Number.isNaN(va) || Number.isNaN(vb) || Number.isNaN(vc) || Number.isNaN(vd)) continue
    const e0 = iz * nx + ix, e1 = hCount + iz * (nx + 1) + ix + 1, e2 = (iz + 1) * nx + ix, e3 = hCount + iz * (nx + 1) + ix, cr = []
    if ((va < L) !== (vb < L)) cr.push(e0)
    if ((vb < L) !== (vc < L)) cr.push(e1)
    if ((vd < L) !== (vc < L)) cr.push(e2)
    if ((va < L) !== (vd < L)) cr.push(e3)
    if (cr.length === 2) add(cr[0], cr[1])
    else if (cr.length === 4) {
      const hi = (va > L ? 1 : 0) + (vb > L ? 2 : 0) + (vc > L ? 4 : 0) + (vd > L ? 8 : 0), high = (va + vb + vc + vd) / 4 > L
      if (hi === 5 || hi === 10) { const cross = hi === 5 ? high : !high; if (cross) { add(cr[0], cr[1]); add(cr[2], cr[3]) } else { add(cr[0], cr[3]); add(cr[1], cr[2]) } }
    }
  }
  const lines = [], seen = new Set(), starts = [...adj.keys()].filter(k => adj.get(k).length === 1).concat([...adj.keys()].filter(k => adj.get(k).length > 1))
  for (const start of starts) {
    if (seen.has(start)) continue
    const line = []; let prev = -1, cur = start, closed = false
    while (cur !== undefined && !seen.has(cur)) {
      seen.add(cur); line.push(point(cur)); const nb = adj.get(cur) || []
      let next = nb.find(n => n !== prev && !seen.has(n))
      if (next === undefined && nb.length && nb.includes(start) && cur !== start) { closed = true; next = undefined }
      prev = cur; cur = next
    }
    if (closed && line.length > 2) line.push(point(start))
    if (line.length > 1) lines.push(line)
  }
  return lines
}

// ---------------------------------------------------------------- samples along one line

const grade = (U, nx, nz, x0, z0, x, z) => {
  const e = .24, at = (X, Z) => { const fx = clamp((X - x0) / H, 0, nx - 1e-6), fz = clamp((Z - z0) / H, 0, nz - 1e-6), ix = Math.floor(fx), iz = Math.floor(fz), ux = fx - ix, uz = fz - iz, k = iz * (nx + 1) + ix, a = U[k], b = U[k + 1], c = U[k + nx + 1], d = U[k + nx + 2]; if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(c) || Number.isNaN(d)) return NaN; return mix(mix(a, b, ux), mix(c, d, ux), uz) }
  const ux = (at(x + e, z) - at(x - e, z)) / (2 * e), uz = (at(x, z + e) - at(x, z - e)) / (2 * e); return [ux, uz]
}
function makeRun(line, level, s, U, nx, nz, x0, z0, dug) {
  const n0 = line.length, cum = new Float32Array(n0); let L = 0
  for (let i = 1; i < n0; i++) { L += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); cum[i] = L }
  if (L < 1.2) return null
  const n = Math.max(2, Math.ceil(L / DS) + 1), x = new Float32Array(n), z = new Float32Array(n), tx = new Float32Array(n), tz = new Float32Array(n), gx = new Float32Array(n), gz = new Float32Array(n), yBot = new Float32Array(n), yTop = new Float32Array(n), yBack = new Float32Array(n), span = new Float32Array(n), part = new Float32Array(n)
  let j = 1
  for (let i = 0; i < n; i++) {
    const d = i === n - 1 ? L : Math.min(L, i * DS); while (j < n0 - 1 && cum[j] < d) j++
    const a = j - 1, t = cum[j] === cum[a] ? 0 : (d - cum[a]) / (cum[j] - cum[a]); x[i] = mix(line[a][0], line[j][0], t); z[i] = mix(line[a][1], line[j][1], t)
  }
  line = null
  for (let i = 0; i < n; i++) {
    const p = Math.max(0, i - 1), q = Math.min(n - 1, i + 1), dl = Math.hypot(x[q] - x[p], z[q] - z[p]) || 1; tx[i] = (x[q] - x[p]) / dl; tz[i] = (z[q] - z[p]) / dl
    let [ux, uz] = grade(U, nx, nz, x0, z0, x[i], z[i]), mag = Math.hypot(ux, uz)
    if (!(mag > 1e-5)) { const w = toWay(x[i], z[i]), a = wayAt(w.meters), dx = x[i] - a.x, dz = z[i] - a.z, dl2 = Math.hypot(dx, dz) || 1; mag = s.ledges / Math.max(1, s.floor[0][3] || 24); ux = dx / dl2 * mag; uz = dz / dl2 * mag }
    gx[i] = ux / mag; gz[i] = uz / mag
    const sp = (1 - dug) / mag; span[i] = sp
    yBot[i] = planned(x[i] - .15 * gx[i], z[i] - .15 * gz[i]); yTop[i] = planned(x[i] + (sp + .12) * gx[i], z[i] + (sp + .12) * gz[i]); yBack[i] = planned(x[i] + (sp + .45) * gx[i], z[i] + (sp + .45) * gz[i])
    part[i] = toWay(x[i], z[i]).part
  }
  return { level, n, len: L, x, z, tx, tz, gx, gz, yBot, yTop, yBack, span, part }
}
const sample = (run, d) => {
  const f = clamp(d / run.len, 0, 1) * (run.n - 1), i = Math.min(run.n - 2, Math.floor(f)), t = f - i, k = i + 1
  return { x: mix(run.x[i], run.x[k], t), z: mix(run.z[i], run.z[k], t), tx: mix(run.tx[i], run.tx[k], t), tz: mix(run.tz[i], run.tz[k], t), gx: mix(run.gx[i], run.gx[k], t), gz: mix(run.gz[i], run.gz[k], t), yBot: mix(run.yBot[i], run.yBot[k], t), yTop: mix(run.yTop[i], run.yTop[k], t), yBack: mix(run.yBack[i], run.yBack[k], t), span: mix(run.span[i], run.span[k], t), part: mix(run.part[i], run.part[k], t) }
}

// ---------------------------------------------------------------- one tile of stones

class Batch {
  constructor() { this.pos = []; this.nor = []; this.al = []; this.ac = []; this.pa = []; this.dat = []; this.ti = []; this.sh = []; this.tp = []; this.idx = []; this.n = 0 }
  vert(p, n, along, across, pace, data, tint, shade, tip) {
    this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.al.push(along); this.ac.push(across); this.pa.push(pace[0], pace[1]); this.dat.push(data[0], data[1], data[2], data[3]); this.ti.push(tint[0], tint[1], tint[2]); this.sh.push(shade[0], shade[1], shade[2]); this.tp.push(tip[0], tip[1], tip[2]); return this.n++
  }
  normal(a, b, c, expect) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]) || 1; n[0] /= l; n[1] /= l; n[2] /= l; return n[0] * expect[0] + n[1] * expect[1] + n[2] * expect[2] < 0 ? [-n[0], -n[1], -n[2]] : n }
  quad(p, expect, along, across, pace, data, tint, shade, tip) {
    const n = this.normal(p[0], p[1], p[2], expect), i0 = this.n; for (let k = 0; k < 4; k++) { const aa = Array.isArray(along) ? along[k] : along, cc = Array.isArray(across) ? across[k] : across; this.vert(p[k], n, aa, cc, pace, data, tint, shade, tip) }
    this.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3)
  }
  // normals: one for each corner, so that a face is lit like something round, and not like a piece of paper with folds
  tri(p, expect, uv, pace, data, tint, shade, tip, normals) { const n = this.normal(p[0], p[1], p[2], expect), i0 = this.n; for (let k = 0; k < 3; k++) this.vert(p[k], normals?.[k] ?? n, uv[k][0], uv[k][1], pace, data, tint, shade, tip); this.idx.push(i0, i0 + 1, i0 + 2) }
}

function stone(batch, rec) {
  const { x, y, z, a, b, tx, tz, gx, gz, front, back, id, grain, cap, j, tint, shade, tip } = rec, r = rng(j)
  const T0 = [tx, 0, tz], U0 = [0, 1, 0], N0 = [-gx, 0, -gz], base = [x, y, z], jt = a / .42, jb = b / .18, tilt = cap ? 0 : (r() - .5) * .16
  const cr = {}
  for (const su of [-1, 1]) for (const sv of [-1, 1]) for (const side of [0, 1]) {
    const u = su * a + (r() - .5) * (side ? .15 : .01) * jt, v = sv * b + tilt * su * a + (cap && sv > 0 ? 0 : (r() - .5) * (side ? .10 : .008) * jb), w = side ? front + (r() - .5) * .022 * jt : -back + (r() - .5) * .006
    cr[su + ',' + sv + ',' + side] = [0, 1, 2].map(q => base[q] + T0[q] * u + U0[q] * v + N0[q] * w)
    cr[su + ',' + sv + ',' + side].uv = [clamp((v + b) / (2 * b)), clamp((u + a) / (2 * a))]
  }
  const pace = [1 / (2 * b), 1 / (2 * a)], data = [id, grain, 0, MARKS.plain]
  const face = (keys, expect) => { const ps = keys.map(k => cr[k]); batch.quad(ps, expect, keys.map(k => cr[k].uv[0]), keys.map(k => cr[k].uv[1]), pace, data, tint, shade, tip) }
  // The face of a stone is a little rounded, so its corners catch the light differently from one stone to the next.
  const F = [-1 + ',-1,1', 1 + ',-1,1', '1,1,1', '-1,1,1'].map(k => cr[k]), bulge = .01 + .05 * r(), mid = [0, 1, 2].map(q => (F[0][q] + F[1][q] + F[2][q] + F[3][q]) / 4 + N0[q] * bulge)
  const round = (su, sv) => { const n = [0, 1, 2].map(q => N0[q] + .6 * su * T0[q] + .8 * sv * U0[q]), l = Math.hypot(...n); return n.map(q => q / l) }, N = [round(-1, -1), round(1, -1), round(1, 1), round(-1, 1)]
  for (let k = 0; k < 4; k++) { const a0 = F[k], a1 = F[(k + 1) % 4]; batch.tri([a0, a1, mid], N0, [a0.uv, a1.uv, [.5, .5]], pace, data, tint, shade, tip, [N[k], N[(k + 1) % 4], N0]) }
  face(['-1,1,1', '1,1,1', '1,1,0', '-1,1,0'], U0)
  face(['-1,-1,1', '-1,-1,0', '1,-1,0', '1,-1,1'], [0, -1, 0])
  face(['-1,-1,1', '-1,1,1', '-1,1,0', '-1,-1,0'], [-tx, 0, -tz])
  face(['1,-1,1', '1,1,1', '1,1,0', '1,-1,0'], [tx, 0, tz])
  if (cap) face(['-1,-1,0', '1,-1,0', '1,1,0', '-1,1,0'], [gx, 0, gz])
}

export class DryWalls {
  constructor(stage, heights) { Object.assign(this, { stage, heights, built: false, tiles: new Map(), queue: [], work: null, runs: [], byTile: new Map(), spot: [NaN, NaN] }); this.group = stage.copies }
  ensure() {
    if (this.built) return
    this.built = true
    for (const [id, s] of Object.entries(COMPOSED)) if (s.walls && s.ledges) this.build(id, s)
  }
  build(id, s) {
    const xs = [], zs = []
    for (let m = s.from; m <= s.to; m += 4) { const w = wayAt(m); xs.push(w.x); zs.push(w.z) }
    const maxW = Math.max(...s.floor.flatMap(r => [r[1], r[2]])), maxR = Math.max(...s.floor.map(r => r[3]))
    let e = maxW + maxR + 12
    for (const r of s.rooms ?? []) { const a = spotOf(...r.at); e = Math.max(e, Math.hypot(a[0] - xs[0], a[1] - zs[0]) + r.r + maxR + 8) }
    const x0 = Math.floor((Math.min(...xs) - e) / H) * H, z0 = Math.floor((Math.min(...zs) - e) / H) * H, x1 = Math.max(...xs) + e, z1 = Math.max(...zs) + e
    const nx = Math.ceil((x1 - x0) / H), nz = Math.ceil((z1 - z0) / H), U = new Float32Array((nx + 1) * (nz + 1)).fill(NaN)
    for (let iz = 0; iz <= nz; iz++) for (let ix = 0; ix <= nx; ix++) { const q = fieldOf(s, x0 + ix * H, z0 + iz * H); if (q) U[iz * (nx + 1) + ix] = q.u }
    const n = s.ledges, dug = Math.max(0, Math.min(.95, s.terraces ?? 0))
    for (let level = 0; level < n; level++) {
      const L = level + dug, lines = linesAt(U, nx, nz, x0, z0, L)
      for (const line of lines) { const run = makeRun(line, level, s, U, nx, nz, x0, z0, dug); if (run) { run.id = id; this.runs.push(run); this.placeStones(run, id, level) } }
    }
  }
  placeStones(run, id, level) {
    const L = run.len, rowH = [0], cum = [0]; let sum = 0; { const r = rng(seedOf(id, level, 'courses')); for (let c = 1; c <= ROWS; c++) { const h = .23 + .055 * r() + .022 * Math.min(c, 7); rowH[c] = h; cum[c] = sum += h } }
    for (let c = 0; c <= ROWS; c++) {
      const seed = seedOf(id, level, Math.round(run.x[0] * 13), Math.round(run.z[0] * 13), c), r = rng(seed), baseW = c === 0 ? .76 : .52 + .036 * Math.min(c, 6), phase = r() * baseW
      for (let s0 = -phase; s0 < L;) {
        const width = baseW * (.52 + .88 * r()), s1 = s0 + width, a = Math.max(0, s0), b = Math.min(L, s1); s0 = s1
        if (b - a < .1) continue
        const q = sample(run, (a + b) / 2), hgt = q.yTop - q.yBot; if (hgt < HMIN) continue
        let top, bot
        if (c === 0) { const capH = Math.min(.16 + .065 * r(), Math.max(.07, hgt * .42)); if (hgt < capH + .06) continue; top = q.yTop; bot = top - capH }
        else {
          top = q.yTop - CAP - cum[c - 1]; if (top <= q.yBot + .02) continue
          bot = top - rowH[c]; if (bot <= q.yBot + .02) bot = q.yBot - .38
          top += .016 + .018 * r(); bot -= .016 + .018 * r()
        }
        const bw = (b - a) / 2 - GAP * .45, bh = (top - bot) / 2 - (c === 0 ? GAP * .35 : GAP * .45); if (bw < .055 || bh < .024) continue
        const cap = c === 0, cy = cap ? top - bh : (top + bot) / 2, off = BATTER * clamp((cy - q.yBot) / Math.max(.01, hgt)), ax = q.x + q.gx * off, az = q.z + q.gz * off
        const pal = paletteAt(q.part), v = .58 + .6 * r(), lighter = .2 + .36 * r(), warm = [1.1, .96, .76]
        let tint, shade, tip
        const shadow = c => [clamp(c[0] * .70), clamp(c[1] * .42), clamp(c[2] * .26)], capShadow = c => [clamp(c[0] * .96), clamp(c[1] * .68), clamp(c[2] * .48)]
        if (cap) { tint = mix3(mix3(pal('stone'), pal('light'), .4 + .4 * lighter), pal('sun'), .32 + .22 * r()).map((x, i) => clamp(x * (.98 + .14 * r()) * warm[i])); shade = capShadow(tint); tip = mix3(tint, pal('sun'), .68) }
        else {
          const dark = .02 + .86 * r(); tint = mix3(pal('stone'), pal('slate'), dark).map((x, i) => clamp(x * v * warm[i]))
          if (r() < .34) tint = mix3(tint, pal('stain'), .26 + .26 * r()); if (r() < .22) tint = mix3(tint, pal('moss'), .18 + .16 * r()); if (r() < .18) tint = mix3(tint, pal('light'), .22); if (r() < .12) tint = mix3(tint, pal('bark'), .22)
          shade = shadow(tint); tip = mix3(tint, pal('light'), .26)
        }
        const rec = { x: ax, y: cy, z: az, a: bw, b: bh, tx: q.tx, tz: q.tz, gx: q.gx, gz: q.gz, front: cap ? .035 + .07 * r() : .02 + .10 * r(), back: cap ? .48 + .24 * r() : .055 + .05 * r(), id: .055 + .88 * r(), grain: 1.5 + .9 * r(), cap: cap ? 1 : 0, j: Math.floor(r() * 1e9), tint, shade, tip }
        const key = Math.floor(ax / TILE) + ',' + Math.floor(az / TILE); let tile = this.byTile.get(key); if (!tile) this.byTile.set(key, tile = { key, ti: Math.floor(ax / TILE), tj: Math.floor(az / TILE), stones: [] }); tile.stones.push(rec)
      }
    }
  }
  look(x, z) {
    if (Math.hypot(x - this.spot[0], z - this.spot[1]) <= 3) return
    const m = toWay(x, z).meters; if (!Object.values(COMPOSED).some(s => s.walls && s.ledges && m > s.from - 120 && m < s.to + 120)) { this.spot = [x, z]; this.queue = []; for (const m of this.tiles.values()) { this.group.remove(m); m.geometry.dispose() } this.tiles.clear(); return }          // far away nothing of them is left
    this.spot = [x, z]; this.ensure(); this.queue = []
    for (const [key, tile] of this.byTile) { const d = Math.hypot((tile.ti + .5) * TILE - x, (tile.tj + .5) * TILE - z); if (d < FAR + 14 && !this.tiles.has(key)) this.queue.push({ key, d }) }
    for (const [key, m] of this.tiles) if (Math.hypot(m.ti * TILE + TILE / 2 - x, m.tj * TILE + TILE / 2 - z) > FAR + TILE * 1.6) { this.group.remove(m); m.geometry.dispose(); this.tiles.delete(key) }
    this.queue.sort((a, b) => b.d - a.d)
  }
  grow(ms) {
    if (!this.built) return true
    const end = performance.now() + ms
    while (this.work || this.queue.length) {
      if (!this.work) { const q = this.queue.pop(); if (this.tiles.has(q.key)) continue; this.work = { key: q.key, run: this.lay(q.key) } }
      while (true) { if (this.work.run.next().done) { this.work = null; break } if (performance.now() > end) return false }
      if (performance.now() > end) return !this.queue.length
    }
    return true
  }
  *lay(key) {
    if (this.tiles.has(key)) return
    const tile = this.byTile.get(key), [ti, tj] = key.split(',').map(Number), batch = new Batch()
    if (tile) for (let i = 0; i < tile.stones.length; i++) { stone(batch, tile.stones[i]); if ((i & 63) === 63) yield }
    // The dark core behind the joints, and the flat ground that lies behind the top stones, covering the rock slot.
    let k = 0
    for (const run of this.runs) {
      for (let i = 0; i < run.n - 1; i++) {
        const mx = (run.x[i] + run.x[i + 1]) / 2, mz = (run.z[i] + run.z[i + 1]) / 2; if (Math.floor(mx / TILE) !== ti || Math.floor(mz / TILE) !== tj) continue
        if ((run.yTop[i] - run.yBot[i] < HMIN || run.yTop[i + 1] - run.yBot[i + 1] < HMIN)) continue
        if ((++k & 255) === 0) yield
        const A = i, B = i + 1, pal = paletteAt((run.part[A] + run.part[B]) * .5), dark = pal('slate').map((v, q) => v * [.55, .42, .30][q])
        const c = (j, y, off) => [run.x[j] + run.gx[j] * off, y, run.z[j] + run.gz[j] * off]
        const c0 = c(A, run.yBot[A] - .5, .17), c1 = c(B, run.yBot[B] - .5, .17), c2 = c(B, run.yTop[B] - .03, .17 + BATTER), c3 = c(A, run.yTop[A] - .03, .17 + BATTER)
        batch.quad([c0, c1, c2, c3], [-(run.gx[A] + run.gx[B]) / 2, 0, -(run.gz[A] + run.gz[B]) / 2], .5, .5, [.3, .3], [.04, 1, 0, MARKS.plain], dark, dark.map(v => v * .7), dark)
        const r0 = .62, rf = (j) => [run.x[j] + run.gx[j] * r0, run.yTop[j] - .03, run.z[j] + run.gz[j] * r0], rb = (j) => [run.x[j] + run.gx[j] * (run.span[j] + .45), run.yBack[j], run.z[j] + run.gz[j] * (run.span[j] + .45)]
        batch.quad([rf(A), rf(B), rb(B), rb(A)], [0, 1, 0], 90, 0, [0, 0], [.021, 1, 0, MARKS.land], pal('lawn'), pal('under'), pal('turf'))
      }
    }
    if (!batch.n) return
    const n = batch.n, g = new T.InstancedBufferGeometry(); g.instanceCount = 1
    g.setIndex(new T.BufferAttribute(new Uint32Array(batch.idx), 1))
    const attr = (name, arr, s, norm = false) => g.setAttribute(name, new T.BufferAttribute(new Float32Array(arr), s, norm))
    attr('position', batch.pos, 3); attr('normal', batch.nor, 3); attr('along', batch.al, 1); attr('across', batch.ac, 1); attr('pace', batch.pa, 2); attr('iData', batch.dat, 4); attr('iTint', batch.ti, 3); attr('iShade', batch.sh, 3); attr('iTip', batch.tp, 3)
    for (const [name, list] of [['iA', [1, 0, 0, 0]], ['iB', [0, 1, 0, 0]], ['iC', [0, 0, 1, 0]], ['iRise', [0, 0, 0, 0]], ['iSway', [0, 0]]]) g.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(list), list.length))
    g.computeBoundingSphere()
    const mesh = new T.Mesh(g, this.stage.surface); mesh.frustumCulled = true;          // what lies behind one's back is not drawn
    mesh.ti = ti; mesh.tj = tj; mesh.ktile = key
    this.tiles.set(key, mesh); this.group.add(mesh)
  }
}
