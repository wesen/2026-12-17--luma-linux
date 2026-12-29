import assert from 'node:assert/strict'
import {test} from 'node:test'
// @ts-ignore: plain JavaScript
import {CHAPTERS, Heights, LENGTH, MIDDLES, chapterAt, planned, skyAt, toWay, wadesAt, wayAt} from '../luma/valley.js'
// @ts-ignore: plain JavaScript
import {PLACES} from '../luma/cast.js'
// @ts-ignore: plain JavaScript
import {compile} from '../lib/core.js'

test('the way is long, and it leads through all parts in order', () => {
  assert.ok(LENGTH > 3000 && LENGTH < 4500, `${LENGTH} m`)
  assert.equal(MIDDLES.length, CHAPTERS.length)
  for (let i = 1; i < MIDDLES.length; i++) assert.ok(MIDDLES[i] - MIDDLES[i - 1] > 120)
  MIDDLES.forEach((m:number, i:number) => assert.equal(chapterAt(wayAt(m).part).id, CHAPTERS[i].id))
})
test('one can walk all of it: nowhere steep, and dry, unless an artist wants one to wade, and then no deeper than to the knee', () => {
  const h = new Heights(); let last = null as null | number, steepest = 0
  for (let m = 0; m <= LENGTH; m++) {
    const {x, z} = wayAt(m), y = h.at(x, z)
    assert.ok(y > (wadesAt(m) ? -.4 : .15), `${m} m: the way lies at ${y.toFixed(2)} m, in ${chapterAt(wayAt(m).part).id}`)
    if (last !== null) steepest = Math.max(steepest, Math.abs(y - last)); last = y
  }
  assert.ok(steepest < .5, `a step of ${steepest.toFixed(2)} m within one meter`)
})
test('a point beside the way finds it again', () => {
  for (const m of [10, 700, 1500, 2600, LENGTH - 40]) {
    const {x, z, turn} = wayAt(m), w = toWay(x + 5 * Math.cos(turn), z - 5 * Math.sin(turn))
    assert.ok(Math.abs(w.meters - m) < 6, `${w.meters} for ${m}`); assert.ok(Math.abs(w.far - 5) < 1, `${w.far} m away`)
  }
})
test('the valley has walls, and the last part has the sea', () => {
  const {x, z, turn} = wayAt(MIDDLES[1]), side = (d:number) => planned(x + d * Math.cos(turn), z - d * Math.sin(turn))
  assert.ok(side(45) - side(0) > 10 && side(-45) - side(0) > 10, 'the gorge has no walls')
  assert.ok(planned(70, -2400) < -1.2, 'no sea at the end')
})
test('light changes slowly', () => {
  let last = skyAt(0)
  for (let m = 1; m <= LENGTH; m++) { const s = skyAt(wayAt(m).part); s.sun.forEach((v:number, k:number) => assert.ok(Math.abs(v - last.sun[k]) < 2.2, `the sun jumps at ${m} m`)); assert.ok(Math.abs(s.mist - last.mist) < .06, `the mist jumps at ${m} m, from ${last.mist.toFixed(2)} to ${s.mist.toFixed(2)}`); last = s }
})
test('the grid of heights says the same as the plan at its corners', () => { const h = new Heights(); for (const [x, z] of [[3, 4], [-40, 12], [200, -431]]) assert.ok(Math.abs(h.at(x, z) - planned(x, z)) < 1e-4) })
test('the short list of candidates always holds the nearest point', () => {
  const all = Array.from({length: Math.floor(LENGTH / 2)}, (_, i) => wayAt(i * 2))
  for (let k = 0; k < 300; k++) { const x = -200 + (k * 7919 % 1600), z = 200 - (k * 6101 % 2600), least = Math.min(...all.map(p => Math.hypot(p.x - x, p.z - z))); assert.ok(toWay(x, z).far <= least + .01, `${x}, ${z}`) }
})
test('the side of the way changes only on the way itself, so that the ground can draw a smooth trail from it', () => {
  let wrong = 0, seen = 0
  for (let m = 0; m <= LENGTH; m += 7) { const w = wayAt(m); for (let a = -70; a <= 70; a += 5) for (const [dx, dz] of [[1, 0], [0, 1]]) {
    const x = Math.round(w.x + a * Math.cos(w.turn)), z = Math.round(w.z - a * Math.sin(w.turn)), p = toWay(x, z), q = toWay(x + dx, z + dz), ends = (v:{meters:number}) => v.meters <= 0 || v.meters >= LENGTH
    if (ends(p) || ends(q)) continue
    seen++; if (p.side !== q.side && Math.max(p.far, q.far) > 1.5) wrong++
  } }
  assert.ok(seen > 20000); assert.equal(wrong, 0)
})
test('everybody is at home: each place builds its things where the plan says that it is', () => {
  const lost:string[] = []
  for (const p of PLACES) {
    const graph = (compile as any)(p.build(), {seed: p.seed ?? 1, ground: planned}), at:number[][] = []; graph.update(0)
    graph.each((n:any) => { if (n.matrix && Math.hypot(n.matrix[12], n.matrix[14]) > .01) at.push([n.matrix[12], n.matrix[14]]) })
    if (!at.length) continue          // whoever swims waits for the water, and has no spot before
    const mean = (k:number) => at.reduce((s, q) => s + q[k], 0) / at.length, far = Math.hypot(mean(0) - p.at[0], mean(1) - p.at[1])
    if (far > p.radius + 3) lost.push(`${p.name}: ${far.toFixed(0)} m away from its place at ${p.meters} m`)
  }
  assert.deepEqual(lost, [])
})
