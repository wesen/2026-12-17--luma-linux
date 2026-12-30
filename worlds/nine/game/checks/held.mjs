// What has been made once is found again as long as somebody holds it, and it goes with the last one who does (held.js). node checks/held.mjs
import assert from 'node:assert/strict'
import v8 from 'node:v8'
import vm from 'node:vm'
import { Held, letGo } from '../site/lib/held.js'
import { terrain, hills, orb } from '../site/lib/reverie.js'
v8.setFlagsFromString('--expose-gc'); const gc = vm.runInNewContext('gc'), clear = async () => { for (let i = 0; i < 3; i++) { await new Promise(done => setTimeout(done)); gc() } }
let made = 0; const list = new Held(2), thing = () => ({ n: ++made })
let a = list.get('a', thing); assert.equal(list.get('a', thing), a); list.get('b', thing); list.get('c', thing); assert.equal(made, 3)
await clear(); list.get('c', thing); list.get('b', thing); assert.equal(made, 3, 'the last two stay in any case')
letGo(); await clear(); assert.equal(list.get('a', thing), a, 'somebody still holds a'); list.get('b', thing); assert.equal(made, 4, 'nobody has held b')
a = null; letGo(); await clear(); list.get('a', thing); assert.equal(made, 5, 'and now nobody holds a')
for (let i = 0; i < 1000; i++) list.get(`x${i}`, thing); letGo(); await clear(); for (let i = 0; i < 600; i++) list.get(`y${i}`, thing); assert.ok(list.all.size < 1500, `names of what is gone do not pile up: ${list.all.size}`)
// The library: two lands with the same rain, and two stones with the same numbers.
const land = () => terrain(hills({ size: 9, height: 4, seed: 3 })).height, at = f => f.at(3, 4)
{ const first = land(), t0 = performance.now(), h = at(first), long = performance.now() - t0, t1 = performance.now(); assert.equal(at(land()), h); const again = performance.now() - t1; assert.ok(again < .5 * long, `the same land is not rained on twice: ${long.toFixed(1)} ms, and ${again.toFixed(1)} ms`) }
const stone = () => orb({ size: 1.3, detail: 3 }).mesh(), one = stone(); assert.equal(stone(), one); letGo(); await clear(); assert.equal(stone(), one)
console.log('held: whatever somebody holds is made once, and the rest goes'); process.exit(0)
