// The masons, their walls, and the two districts that are theirs (masons.js, misprints.js, colossi.js, filings.js, regions/yard.js, regions/sands.js).
//   node checks/masons.mjs                 some seconds
//   node checks/masons.mjs floor 1 7       these floors as well, half a minute each
import '../site/lib/even.js'
import assert from 'node:assert/strict'
import * as R from '../site/lib/reverie.js'
import * as M from '../site/lib/masons.js'
import * as P from '../site/lib/misprints.js'
import * as C from '../site/lib/colossi.js'
import * as Q from '../site/lib/props.js'
import { cast } from '../site/lib/cast.js'
const t0 = performance.now(), told = (...a) => console.log(String(Math.round((performance.now() - t0) / 100) / 10).padStart(6), 's ', ...a)
// Everything that a part draws: how many triangles, and the box around it. No number may be missing.
const boxOf = p => { const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; let t = 0; R.compile(R.part('x').emit(p, R.points([[0, 0]])), { seed: 1 }).each(c => { if (!c.shape) return; assert.ok(c.shape.mesh().index.length, `${p.name}: '${c.part.name}' has no surface`); if (c.matrix[13] < -300) return; const m = c.shape.mesh(), A = m.position; t += m.index.length / 3; for (let i = 0; i < A.length; i += 3) { const q = R.point(c.matrix, [A[i], A[i + 1], A[i + 2]]); assert.ok(q.every(Number.isFinite), `${p.name}: a corner is no number`); q.forEach((v, k) => { lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v) }) } }); return { t, lo, hi, high: hi[1] } }

// #region things
// Whatever stands on the ground stands on it: nothing hangs in the air, and nothing goes deeper than its foundation.
for (const [name, p, high, deep = 1.3] of [
  ['container', Q.container(), 2.6], ['crate', Q.crate(), 1], ['tank', Q.tank(), 6.8], ['bench', Q.bench(), .5], ['lamppost', Q.lamppost(), 5], ['the first mason', C.greatmason(), 28, 3], ['its head', C.itshead(), 17], ['one leg in the air', C.standing(), 23], ['the magnet', C.magnet(), 17, 3], ['the stair', C.stairs(), 20.6], ['the chair', C.bigchair(), 17.2], ['the mixer', C.mixer(), 12.7], ['the copied lift', P.coldlift(), 5.2], ['the small Stem', P.smallstem(), 7.2], ['a tree of plates', P.gridtree(), 6.9], ['a window', P.lonewindow(), 2.7],
]) { const { t, lo, hi } = boxOf(p); assert.ok(lo[1] <= .02 && lo[1] >= -deep, `${name} begins at ${lo[1].toFixed(2)}`); assert.ok(Math.abs(hi[1] / high - 1) < .16, `${name} is ${hi[1].toFixed(1)} m high, and not ${high}`); assert.ok(t < 30000, `${name} has ${t} triangles`) }
// People of concrete are as tall as they shall be, and a raised hand is higher than a head.
for (const tall of [1.05, 1.4, 1.8]) { const h = boxOf(P.figure({ tall })).high, up = boxOf(P.figure({ tall, hand: 'up' })).high; assert.ok(Math.abs(h - tall) < .09 * tall, `a figure of ${tall} m is ${h.toFixed(2)} m high`); assert.ok(up > h + .1 * tall) }
// In a row, everything is larger than what stands before it, and nothing stands in anything else.
{ const row = P.rowOf(9, .05, 6.5, { gone: 5 }); assert.equal(row.length, 8); for (let i = 1; i < row.length; i++) { assert.ok(row[i].size > row[i - 1].size); assert.ok(row[i].x - row[i - 1].x > .235 * (row[i].size + row[i - 1].size)) } }
told('things')
// #endregion

// #region alone
// One mason at one place, in every form, for two minutes: all numbers are there, and at the end of a beat the brick lies where the next ones will rest on it.
for (const kind of ['slab', 'drum', 'span', 'pup']) boxOf(M.mason({ kind })); for (const way of ['works', 'still', 'dry', 'dances']) boxOf(M.mason({ way, size: .62 })); for (const more of ['rag', 'bucket', 'seven', 'broom', 'glove', 'bell', 'kettle', 'drags', 'felt']) boxOf(M.mason({ with: more, size: .62 })); for (const kind of ['slab', 'drum']) boxOf(M.husk({ kind })); boxOf(M.gatecrew()); boxOf(M.peoplecrew())
// Whatever has been poured already can be poured once more, as a whole floor does it with everything that stands in it.
for (const p of [C.standing(), C.LARGE_FAR.ribs(), P.figure({}), M.husk({}), P.coldlift()]) { const c = cast(p, { triangles: 6000 }); assert.ok(c.triangles > 300 && c.high > 1, `${p.name} cannot be poured twice`) }
told('masons, one by one')
// The printer: how many blocks stand after t seconds? They come one by one, and go in the reverse order.
{ const { n, high, beat } = C.PRINT, all = n * high; let last = null; for (let k = 0; k < 2 * all; k++) { const p = C.printAt((k + .5) * beat); assert.equal(p.lays, k < all); if (last) assert.ok(Math.abs(p.i - last.i) <= 1); assert.equal(p.i, p.j * n + p.c); last = p } }
// The drum of the mixer never turns back, and after every turn it is where it was.
{ let was = C.mixAt(0); for (let t = .1; t < 60; t += .1) { const a = C.mixAt(t); assert.ok(a > was, 'the mixer turns back'); was = a } assert.ok(Math.abs(C.mixAt(18) - 360) < 1e-9) }
// #endregion

// #region wander
// The wall that wanders: in every moment it has as many bricks as in any other, except for the one that is just being carried. Feet that stand stand on the ground, and no mason comes nearer to another than three meters.
for (const size of [1, .66]) { const line = (a, b, n) => Array.from({ length: n }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]), box = [[0, 0], [17, 0], [17, 16], [0, 16]].map(p => p.map(v => v * size)), land = (x, z) => .3 * Math.sin(x * .3) + .2 * Math.sin(z * .4), columns = 24, courses = 4, [front, back, wall] = M.wander(box.flatMap((p, i) => line(p, box[(i + 1) % 4], 6)), { columns, courses, ground: land, size })
  const seen = []; for (let t = 0; t < 900; t += 1.7) {
    for (const g of [front, back, wall]) { g.run.away = 0; g.pose(t) }
    for (const g of [front, back]) { const { at } = g.run; for (const f of at.feet) { if (!f.air) assert.ok(Math.abs(f.y - land(f.x, f.z)) < .02, 'a foot does not stand on the ground'); assert.ok(Math.hypot(f.x - at.x, f.z - at.z) < 4.4 * size, 'a foot is too far from its body') } }
    const A = front.run.at, B = back.run.at; assert.ok(Math.hypot(A.x - B.x, A.z - B.z) > 3 * size, 'the two masons meet'); seen.push(A.x, A.z); const j = front.run.job; assert.ok(j && j.at.every(Number.isFinite) && back.run.job.at.every(Number.isFinite)); if (j.brick === 1 && j.lies) assert.ok(Math.hypot(j.lies[0] - A.x, j.lies[2] - A.z) < 4.2 * size, 'the brick is out of reach')
  }
  assert.ok(Math.max(...seen.filter((_, i) => i % 2 === 0)) - Math.min(...seen.filter((_, i) => i % 2 === 0)) > 12 * size, 'the wall does not go anywhere')
  const from = performance.now(); for (let i = 0; i < 500; i++) for (const g of [front, back, wall]) g.pose(i * .1); const ms = (performance.now() - from) / 500; assert.ok(ms < 2, `a picture of the wall costs ${ms.toFixed(2)} ms`); told(`the wall that wanders, ${ms.toFixed(2)} ms for a picture`)
}
// #endregion

// #region floors
// Whole floors: every large thing of the two districts stands on dry land or on its own foundation, no way leads through one, and the lane goes below the lifted foot.
if (process.argv[2] === 'floor') { const { island } = await import('../site/lib/island.js'), { growthOf } = await import('../site/lib/world-growth.js'); for (const seed of process.argv.slice(3).map(Number)) {
  const w = island(seed === 1 ? { seed } : { seed, shape: 'any' }), H = w.tables.height; for (const key of ['yard', 'sands']) { const p = w.places.find(q => q.key === key); if (!p) { told(`floor ${seed}: no ${key}`); continue } for (const q of w.wonders.filter(q => q.region === key && q.key !== 'coiler')) assert.ok(H.at(...q.at) > .3, `floor ${seed}: ${q.key} stands in the water`)
    const layers = growthOf(w, [key]).layers, ring = w.trails.ring; for (const l of layers) if (l.solid > .6 && l.of === key && (p.stands ?? []).some(([n]) => n === l.name)) for (let i = 0; i < l.rows.length; i += 10) { const near = Math.min(...ring.filter(r => Math.abs(r.x - l.rows[i]) < 9 && Math.abs(r.z - l.rows[i + 2]) < 9).map(r => Math.hypot(r.x - l.rows[i], r.z - l.rows[i + 2])), 99); assert.ok(near > l.solid * l.rows[i + 6] - .1, `floor ${seed}: the way leads through '${l.name}' at ${l.rows[i].toFixed(1)}, ${l.rows[i + 2].toFixed(1)}`) }
    // Everything that stands or grows there has a place, and can be poured, as the page does it.
    for (const l of layers) assert.ok(l.rows.every(Number.isFinite), `floor ${seed}: '${l.name}' has a place that is no number`)
    for (const l of layers) if (l.name !== 'solid') for (const f of l.forms) { try { assert.ok((R.kindOf(f) === 'shape' ? f : cast(f, { triangles: l.triangles ?? 900 })).triangles > 0) } catch (e) { assert.fail(`floor ${seed}: '${l.name}' cannot be drawn: ${e.message}`) } }
    told(`floor ${seed}, ${key}: ${layers.reduce((n, l) => n + l.rows.length / 10, 0)} things`) }
  assert.ok(C.nichesOf(w).every(n => n.at.every(Number.isFinite) && Math.abs(Math.hypot(...n.out) - 1) < .05)); assert.ok(C.lampsOf(w).every(l => l.every(Number.isFinite)))
} }
// #endregion
told('done')
