// Whatever is closed stays closed, also in its simplest form. Large things are drawn into small pictures of depths: the finest form, and the form for a distance.
// A hole is a point well inside of the outline at which the simple form lets one look much deeper. Planks, nets and ropes are thinner than what one can see from far away, so they may have more of them.
// It makes the large island, so it goes through heavy.sh. node checks/closed.mjs [name]          LIST=1 says what it finds of everything
import '../site/lib/even.js'
import assert from 'node:assert/strict'
import { island } from '../site/lib/island.js'
import { compile, stateOf } from '../site/lib/core.js'
import { still, blocksOf, poured } from '../site/lib/blocks.js'
import { cast, posed, upTo, FINE } from '../site/lib/cast.js'
import { MAKE } from '../site/lib/world-scene.js'
import { giantsOf } from '../site/lib/world-life.js'
import { shapes as pieces } from '../site/lib/giants.js'

const only = process.argv[2] ?? null, W = 180
// #region depths
// A picture of W by W points: how far away is the nearest surface? list: [{ position, index, count, at }]. tall: how many meters the picture shows.
function depths(list, from, look, tall) {
  const unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l) }, F = unit(look.map((v, k) => v - from[k])), R = unit([-F[2], 0, F[0]]), U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]], D = new Float32Array(W * W).fill(Infinity), s = W / tall
  for (const { position: p, index: I, count, at } of list) {
    const n = p.length / 3, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n); for (let i = 0; i < n; i++) { const x = p[3 * i] + at[0] - look[0], y = p[3 * i + 1] + at[1] - look[1], z = p[3 * i + 2] + at[2] - look[2]; X[i] = W / 2 + s * (x * R[0] + y * R[1] + z * R[2]); Y[i] = W / 2 - s * (x * U[0] + y * U[1] + z * U[2]); Z[i] = x * F[0] + y * F[1] + z * F[2] }
    for (let t = 0; t < count; t += 3) {
      const a = I[t], b = I[t + 1], c = I[t + 2], x0 = X[a], y0 = Y[a], x1 = X[b], y1 = Y[b], x2 = X[c], y2 = Y[c], area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(area) < 1e-9) continue
      const i0 = Math.max(0, Math.ceil(Math.min(x0, x1, x2) - .5)), i1 = Math.min(W - 1, Math.floor(Math.max(x0, x1, x2) - .5)), j0 = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - .5)), j1 = Math.min(W - 1, Math.floor(Math.max(y0, y1, y2) - .5))
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const px = i + .5, py = j + .5, u = ((x1 - px) * (y2 - py) - (x2 - px) * (y1 - py)) / area, v = ((x2 - px) * (y0 - py) - (x0 - px) * (y2 - py)) / area, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue; const z = u * Z[a] + v * Z[b] + w * Z[c], k = j * W + i; if (z < D[k]) D[k] = z }
    }
  }
  return D
}
// #endregion
const formAt = (shape, far, at) => { const L = shape.levels; let k = 0; while (k + 1 < L.length && L[k + 1].far <= far) k++; const { form } = L[k]; return { position: posed(form, shape.size, far, form.near, 1.7).position, index: form.index, count: upTo(form, far), at } }
// Which share of the points are holes? wide: so many points around it have to belong to the same surface, because an outline may move by as much as the form may be wrong. near: so many meters apart are still the same surface. deep: so much deeper is a hole.
function holes(A, B, near, deep, wide) {
  let n = 0, all = 0; for (let j = wide; j < W - wide; j++) for (let i = wide; i < W - wide; i++) {
    const k = j * W + i; if (A[k] === Infinity) continue; all++; let edge = false; for (let b = -wide; b <= wide && !edge; b++) for (let a = -wide; a <= wide; a++) if (!(Math.abs(A[k + b * W + a] - A[k]) < near)) { edge = true; break } if (!edge && B[k] > A[k] + deep) n++
  } return n / (all || 1)
}
const EYES = [[0, .18, 1], [.8, .25, -.6], [-1, .45, .3]], found = []
// shapes: [[shape, at], …], drawn together. middle and tall: what the picture shows. from: beginning with which distance.
function look(name, shapes, middle, tall, from = 40) {
  const fine = shapes.map(([s, at]) => formAt(s, 0, at)); let worst = 0, where = ''
  for (const [e, eye] of EYES.entries()) { const stand = eye.map((v, k) => middle[k] + v * 2 * tall), A = depths(fine, stand, middle, tall * 1.15); for (let far = from; far <= 2560; far *= 2) { const seen = tall / (far * FINE); if (seen < 12) break; const wrong = far * FINE, share = holes(A, depths(shapes.map(([s, at]) => formAt(s, far, at)), stand, middle, tall * 1.15), Math.max(.06 * tall, 2 * wrong), Math.max(.2 * tall, 4 * wrong), Math.max(2, Math.ceil(1.5 * wrong * W / tall))); if (share > worst) { worst = share; where = `from side ${e + 1}, as if it were ${far} m away` } } }
  found.push([name, worst, where]); if (process.env.LIST) console.log(`${(100 * worst).toFixed(2).padStart(6)} %  ${name}  ${where}`)
}
const w = island({}), [scene, where] = w.scene(), s = where.state, nodes = []; compile(scene, { seed: s.seed, ground: s.ground ?? s.base, habitat: s.habitat }).each(n => { if (still(n, ['traveler'])) nodes.push(n) })
const [small, large] = blocksOf(nodes, 24), yes = name => !only || name.includes(only)
// The shell: its pieces one by one, and in the four large squares that meet in its middle.
{ const mine = small.filter(b => Math.hypot((b.low[0] + b.high[0]) / 2, (b.low[2] + b.high[2]) / 2) < 62), big = large.filter(b => mine.some(q => q.within === b)); if (yes('shell')) { for (const b of mine) poured(b, 1); for (const b of big) poured(b, 48); look('the shell, piece by piece', mine.map(b => [b.shape, b.at]), [0, 42, 0], 100); look('the shell in large squares', big.map(b => [b.shape, b.at]), [0, 42, 0], 100, 80) } }
// Every other square with something large in it.
for (const b of small) { const wide = Math.max(...b.high.map((v, k) => v - b.low[k])); if (wide < 14 || !yes(b.key)) continue; b.shape ?? poured(b, 1); look(`${b.key.startsWith('alone') ? b.key.split('/').slice(-3).join('/') : `square ${b.key}`}`, [[b.shape, b.at]], b.low.map((v, k) => (v + b.high[k]) / 2), wide) }
// The wonders as one sees them from far away, and the giants among the plants.
const about = c => [0, (c.high + c.low) / 2, 0], tall = c => Math.max(c.high - c.low, 1.4 * c.wide)
for (const q of w.wonders) if (MAKE[q.key] && yes(q.key)) { const c = cast(MAKE[q.key](q, w), { triangles: 12000 }); look(`wonder ${q.key}`, [[c, [0, 0, 0]]], about(c), tall(c), 60) }
const had = new Set(); for (const l of w.grown.layers) if (['giant', 'tree'].includes(l.size)) for (const [k, f] of l.forms.entries()) { const name = `${l.name} ${k}`; if (had.has(name) || !yes(name)) continue; had.add(name); const c = cast(f, { triangles: l.triangles, seed: l.seeds[k] }); look(name, [[c, [0, 0, 0]]], about(c), tall(c)) }
// The giants: every piece of them is one surface (giants.js).
giantsOf(w, { grown: w.grown, sleeper: true }); for (const [key, p] of pieces) { const c = stateOf(p).set.shape; if (c?.label === 'cast' && c.levels.length && yes(`giant ${key}`)) look(`giant ${key}`, [[c, [0, 0, 0]]], about(c), tall(c)) }
const THIN = /boards|ropeway|\bnet \d|fallen net|^square/, most = n => THIN.test(n) ? .07 : .025
found.sort((a, b) => b[1] - a[1]); const bad = found.filter(q => q[1] > most(q[0])); if (!process.env.LIST) assert.deepEqual(bad.map(([n, share, at]) => `${n}: ${(100 * share).toFixed(1)} % ${at}`), [], 'something closed gets a hole when it is far away')
console.log(`closed: ${found.length} large things from three sides; the worst are ${found.slice(0, 3).map(([n, share]) => `${n} (${(100 * share).toFixed(2)} %)`).join(', ')}`); process.exit(0)
