// Do the regions of the large island lie where a plan has put them? For number 1 the list has to be the one that layOut() gives, to the last digits. For the others: a region that has moved is the same region, turned and scaled.
// node checks/settled.mjs
import '../site/lib/even.js'
import assert from 'node:assert/strict'
import { layout } from '../site/lib/layout.js'
import { placesOf } from '../site/lib/settled.js'
import { layOut } from '../site/lib/atlas.js'
import { random } from '../site/lib/core.js'
const TAU = 2 * Math.PI, rng = random('settled'), near = (a, b, what, most = 1e-9) => assert(Math.abs(a - b) <= most, `${what}: ${a} and ${b}`), say = []
{
  const mine = placesOf(layout().at(1)), old = layOut({ seed: 1, regions: {} }); assert.deepEqual(mine.map(p => p.key), old.map(p => p.key)); let most = 0
  for (const [i, p] of mine.entries()) { const q = old[i]; for (const k of ['index', 'home', 'slot', 'radius', 'title', 'land']) assert.equal(p[k], q[k], `${p.key}.${k}`); for (const k of ['middle', 'out', 'along']) p[k].forEach((v, e) => near(v, q[k][e], `${p.key}.${k}`)); near(p.size, q.size, `${p.key}.size`); for (const k in q) assert(k in p, `${p.key} lacks ${k}`)
    for (let n = 0; n < 400; n++) { const x = rng(-210, 210), z = rng(-210, 210), u = rng(-60, 60), v = rng(-60, 60); p.local(x, z).forEach((a, e) => near(a, q.local(x, z)[e], `${p.key}.local`)); p.place(u, v).forEach((a, e) => near(a, q.place(u, v)[e], `${p.key}.place`)); near(p.measure(x, z), q.measure(x, z), `${p.key}.measure`); const d = Math.abs(p.height(x, z) - q.height(x, z)); most = Math.max(most, d); assert(d < 1e-6, `${p.key} is ${d} higher at ${x}, ${z}`); p.usual(x, z).forEach((a, e) => near(a, [x, z][e], `${p.key}.usual`)); p.here(x, z).forEach((a, e) => near(a, [x, z][e], `${p.key}.here`)) } }
  say.push(`number 1: ten regions as layOut() gives them, heights within ${most.toExponential(0)} m`)
}
let regions = 0, mirrored = 0; for (let seed = 2; seed <= 40; seed++) {
  const plan = layout().at(seed), all = placesOf(plan), first = Object.fromEntries(layOut({ seed, regions: {} }).map(p => [p.key, p])); assert.equal(all.length, plan.places.length)
  for (const [i, p] of all.entries()) { regions++; const q = first[plan.places[i].name], who = `island ${seed}, ${p.key}`; assert(Number.isFinite(p.height(...p.middle)), who); assert.deepEqual(p.middle, plan.places[i].at); if (p.key === 'whorl' && plan.shell.hand < 0) mirrored++
    for (let n = 0; n < 60; n++) { const a = rng(TAU), d = p.radius * rng(1.1), x = p.middle[0] + d * Math.sin(a), z = p.middle[1] + d * Math.cos(a), [X, Z] = p.usual(x, z), back = p.here(X, Z); near(back[0], x, `${who}: there and back`, 1e-7); near(back[1], z, `${who}: there and back`, 1e-7); near(Math.hypot(X - q.middle[0], Z - q.middle[1]) * p.size, d, `${who}: as far from its middle`, 1e-7); if (plan.close(x, z) >> i & 1) near(p.measure(x, z), p.slot ? p.size * q.measure(X, Z) : p.size * q.measure(X, Z), `${who}: its edge`, 1e-6); else assert(p.measure(x, z) > 20 - p.radius)
      if (!p.slot) near(p.height(x, z), q.height(X, Z), `${who}: its height`, 1e-7); const [u, v] = p.local(x, z), [r, t] = p.place(u, v); if (p.key !== 'whorl') { near(r, x, who, 1e-7); near(t, z, who, 1e-7) } } }
  // Whoever has the smallest measure is the owner of nearly every point: so a mixture of the regions fits the borders of the plan.
  let same = 0, n = 0; for (let k = 0; k < 400; k++) { const x = rng(-200, 200), z = rng(-200, 200); if (plan.edge(x, z) < 6) continue; const best = all.map(p => [p.measure(x, z), p.key]).sort((a, b) => a[0] - b[0]); if (best[1] && best[1][0] - best[0][0] < 32) continue; n++; if (best[0][1] === plan.region(x, z)) same++ } assert(same >= n * .97, `island ${seed}: away from the borders, ${same} of ${n} points belong to the same region`)
}
say.push(`39 other islands: ${regions} regions are the same regions, turned and scaled, ${mirrored} shells are mirror images`); console.log(say.map(s => `  ${s}`).join('\n')); console.log('settled: fine')
