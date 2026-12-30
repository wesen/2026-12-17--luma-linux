// Uses the two instruments of "How is an island laid out?" as a reader would, without a browser (still.mjs): menus, rules, winds, clicks, keys, tasks and mistakes.
// node test/hands27p.mjs
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { instrument } from './still.mjs'
import { onSheet } from '../site/lib/planmap.js'
const words = s => s.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), click = (flat, x, y) => flat.canvas.listeners.pointerdown.forEach(f => f(x, y)), key = (flat, name) => flat.canvas.listeners.keydown.forEach(f => f(0, 0, { key: name })), done = it => { let n = 0; while (it.step() && n < 9000) n++; return n }
for (const wide of [1200, 390]) {
  // ---- Step by step.
  const it = await instrument('plan27', { wide }), P = it.play.probe, [said, told] = it.text, E = it.controls.editor, line = it.controls.timeline, at = q => onSheet(P.plan, P.map.w, P.map.h).at(q), first = d => P.plan.steps.findIndex(q => q.do === d)
  assert.equal(E.fault, ''); assert.equal(line.k, P.plan.steps.length - 1, 'it begins with the finished island')
  for (const [k, q] of P.plan.steps.entries()) { P.go(k); it.step(3); assert.equal(words(said), q.says); assert.match(line.label(), new RegExp(`^${k + 1} of ${P.plan.steps.length}$`)) }
  for (const name of Object.keys(P.TEXTS)) { P.text(P.TEXTS[name]); assert.equal(E.fault, '', name); assert(P.plan.places.length > 3 && !P.plan.faults.length, name); P.go(first('exchange') < 0 ? first('settle') : first('exchange')); done(it); P.go(999) }
  assert.equal(P.plan.shape, 'ring'); assert.equal(P.plan.from, 0); assert(P.plan.places.some(p => p.key === 'glass'), 'the crossed island has the ring and the wind of one, and the glass of the other')
  P.text(P.TEXTS['a forest in the wind']); assert(P.plan.places.find(p => p.key === 'forest').facts.lee < .3)
  // The wind, and the first task.
  P.text(P.TEXTS['as in the library']); const wind = it.controls['the wind comes from'], own = P.plan.from; assert.equal(wind.value, Math.round(own)); assert(!it.tasks[0].ok); wind.move((Math.round(own / 5) * 5 + 180) % 360); done(it); assert(it.tasks[0].ok, 'the wind has turned, and the forest has moved'); assert(!it.tasks[1].ok)
  it.controls.number.move(12); done(it); assert.equal(P.plan.seed, 12); assert.equal(wind.value, Math.round(P.plan.from), 'another number brings its own wind')
  P.text("draw(layout().often('forest', 2).rule('thick', ['forest', 'forest']))"); assert(it.tasks[1].ok, 'two forests')
  // Mistakes are answered, and the last good island stays.
  // The layout of section 13 runs here as well, before anybody makes an island of it.
  P.text(`${fs.readFileSync(new URL('../src/demos/isle27-3.js', import.meta.url), 'utf8').split('\nshow(')[0]}\ndraw(mine)`); assert.deepEqual(P.plan.places.map(p => p.name).filter(n => n !== 'whorl').sort().join(' ').includes('bell bell glass'), true); assert(P.plan.wonders.some(o => o.key === 'ring'))
  const was = P.plan; for (const [text, hint] of [["draw(layout().rules({ thick: ['forrest'] }))", 'forest'], ['draw(7)', 'layout()'], ["draw(layout().wants('fen', { leee: 1 }))", 'lee'], ["draw(layout().rules({ more: ['more', 'fen'] }))", 'way out']]) { P.text(text); assert(E.fault.includes(hint), `${text}: ${E.fault}`); assert.equal(P.plan, was) }
  // Clicks and keys: a region, a landmark, the sea, and a plot before there is any land.
  P.text(P.TEXTS['as in the library']); P.go(999); const wood = P.plan.places.find(p => p.key === 'forest'), o = P.plan.wonders.find(o => !o.with && !o.own && o.key !== 'whorl'); const far = p => Math.min(...P.plan.wonders.filter(o => !o.with).map(o => Math.hypot(at(o.at)[0] - at(p)[0], at(o.at)[1] - at(p)[1]))), free = Array.from({ length: 60 }, (_, i) => [wood.at[0] + (i % 8 - 4) * 7, wood.at[1] + (Math.floor(i / 8) - 4) * 7]).find(p => P.plan.region(...p) === 'forest' && far(p) > 18); click(P.map, ...at(free)); assert(words(told).startsWith('The Old Dark. ') && words(told).includes('wants, from -1 to 1')); click(P.map, ...at(o.at)); assert(words(told).startsWith(`${o.title}. `)); click(P.map, 2, P.map.h / 2); assert(words(told).startsWith('Here is the sea') || words(told).length > 20); key(P.map, 'ArrowRight'); key(P.map, 'ArrowRight'); assert(P.plan.places.some(p => words(told).startsWith(p.title)))
  P.go(first('lay')); done(it); const slot = P.plan.steps[first('slots')], who = P.plan.steps[first('lay')].who; click(P.map, ...at(slot.at[0])); assert(words(told).startsWith(P.plan.places.find(p => p.name === who[0]).title), words(told))
  // ---- Twenty-four islands.
  const is = await instrument('isles27', { wide }), Q = is.play.probe, [say, about, why] = is.text; done(is); assert.equal(Q.isles.filter(q => q.canvas).length, 24); assert.match(words(say), /The two that are most alike are 21 and 24 \. .* in 51 of 100 squares/); assert.equal(Q.large.plan.seed, 7); assert.equal(Q.codeOf(), '7f1'); assert(words(about).startsWith('Number 7.'))
  const cols = wide < 600 ? 4 : 6; click(Q.wall, Q.wall.w * (2.5 / cols), Q.wall.h * (.4 / (24 / cols))); is.step(2); Q.one.draw(); assert.equal(Q.large.plan.seed, 3); key(Q.wall, 'ArrowRight'); Q.one.draw(); assert.equal(Q.large.plan.seed, 4)
  const on = onSheet(Q.large.plan, Q.one.w, Q.one.h).at; for (const p of Q.large.plan.places.filter(p => p.key !== 'whorl').slice(0, 4)) { const spot = Array.from({ length: 80 }, (_, i) => [p.at[0] + (i % 9 - 4) * 8, p.at[1] + (Math.floor(i / 9) - 4) * 8]).find(q => Q.large.plan.region(...q) === p.key && Q.large.plan.wonders.every(o => o.with || Math.hypot(on(o.at)[0] - on(q)[0], on(o.at)[1] - on(q)[1]) > 17)); if (!spot) continue; click(Q.one, ...on(spot)); assert(words(why).startsWith(`${p.title}. `), words(why)) } assert(is.tasks[1].ok, 'three regions have been asked')
  const before = Q.isles.map(q => q.plan.places.find(p => p.name === 'forest')?.at); is.controls['turn every wind by'].move(180); await new Promise(go => setTimeout(go, 200)); done(is); assert(is.tasks[0].ok); assert.equal(Q.codeOf(), `${Q.large.plan.seed}f1d${Math.round(Q.large.plan.from) % 360}`); const moved = Q.isles.filter((q, i) => { const at = q.plan.places.find(p => p.name === 'forest')?.at; return before[i] && at && Math.hypot(at[0] - before[i][0], at[1] - before[i][1]) > 60 }).length; assert(moved > 15, `the forest moves on ${moved} of 24 islands`)
  is.controls['Twenty-four others'].click(); await new Promise(go => setTimeout(go, 200)); done(is); assert.equal(Q.isles[0].plan.seed, 25); is.controls.Back.click(); assert.equal(Q.isles.length, 24)
  console.log(`${wide} pixels wide: every step, menu, mistake, click and key does what it should. With all winds turned around, the forest moves on ${moved} of 24 islands`)
}
