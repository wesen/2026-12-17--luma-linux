// The wild things: every specimen builds, stays small enough, answers mistakes, and the notes hold together.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { R, demo, scene, source } from './run.mjs'
import * as wild from '../site/lib/wilds.js'
import * as things from '../site/lib/belongings.js'
import { notes, basics, plants, groups, feeds, web, show, code, helps } from '../site/lib/notes.js'
// The belongings with a page of their own stand among the wild things. The others of belongings.js are pieces of the last walk.
const wilds = { ...wild, ...Object.fromEntries(Object.keys(notes).filter(k => k in things).map(k => [k, things[k]])) }
const guide = fs.readFileSync('src/guide.html', 'utf8'), says = s => assert(guide.includes(s), `the guide no longer says "${s}"`)
const near = (a, b, e = 1e-6) => assert(Math.abs(a - b) < e, `${a} is not ${b}`), away = { at: { x: 99, y: 0, z: 99 }, on: false }
const NUMBER = { 41: 'Forty-one' }

// ---------------------------------------------------------------- the specimens
const names = Object.keys(wilds), helpers = ['eye', 'spray', 'beam']                     // building blocks without a page of their own
{ const listed = Object.keys(notes); assert.deepEqual([...listed, ...helpers].sort(), [...names].sort(), 'every specimen has a page'); assert.equal(NUMBER[listed.length], 'Forty-one'); says(`title="${NUMBER[listed.length]} specimens"`); says('forty-one plants, giants, small animals, remains, old machines and belongings') }
// The lines that stand above the code of some belongings are those of the library.
{ const text = fs.readFileSync('site/lib/belongings.js', 'utf8'); for (const line of helps) assert(text.includes(line), `belongings.js has no line ${line.slice(0, 60)}`) }
// What the years do to them: wood goes missing, moss comes, and everything leans.
{ says('With `.age(60)` a part of the wood is gone, moss grows on the stones, and everything leans a little')
  const g = p => R.compile(R.part('yard').emit(p, R.grid(5, 5, { gap: 3 })), { ground: () => 0 }), yards = k => [g(wilds[k]()), g(wilds[k]().age(60))]
  for (const k of Object.keys(notes).filter(k => notes[k].group === 'Belongings')) { const [a, b] = yards(k), old = b.find(k); assert(a.find(k).length === 25 && old.length > 5, `${k}: ${old.length} are left`); const now = new Map(a.find(k).map(c => [c.path, c.matrix])), lean = old.reduce((s, c) => s + Math.hypot(...[4, 5, 6].map(i => c.matrix[i] - now.get(c.path)[i])), 0) / old.length; assert(lean > .02, `${k} leans by ${lean}`) }
  const [a, b] = yards('bench'), left = b.count('plank') / a.count('plank'); assert(left > .4 && left < .9, `${left} of all planks`); assert.equal(b.count('foot'), 50); assert(b.count('moss') > 0 && a.count('moss') === 0) }
const most = { drowser: 900000, elder: 360000, raincarrier: 330000, hull: 240000 }                     // triangles
for (const k of names) {
  const made = wilds[k](), pond = R.part('pond').emit(made, R.points([[0, 0]])), graph = R.compile(pond, { ground: () => -.5 })      // one of them needs water
  let copies = 0, triangles = 0
  graph.each(c => { copies++; if (c.shape) { const m = c.shape.mesh(); triangles += m.index.length / 3; assert(m.position.every(Number.isFinite), `${k}: a corner of ${c.name} is not a number`) } })
  assert(graph.count(k) === 1, `${k} appears`); assert(triangles > 100 && triangles < (most[k] ?? 215000), `${k} has ${triangles} triangles`); assert(copies < 5500, `${k} has ${copies} copies`)
  assert(R.manual && R.parts[k], `${k} has a line in the manual`)
  assert.throws(() => wilds[k]({ sizze: 2 }), e => e.code === 'E141', `${k} refuses an option that does not exist`)
  // The same program gives the same animal.
  const again = R.compile(pond, { ground: () => -.5 }), a = [], b = []; graph.each(c => a.push(...c.matrix)); again.each(c => b.push(...c.matrix)); assert.deepEqual(a, b, `${k} is the same every time`)
}
// The guide prints their code. What it prints has to run with nothing but the library, and it gives the same animal.
const run = text => { let made; new Function(...Object.keys(R), 'draw', `{ ${text}\n}`)(...Object.values(R), x => made = x); return made }

// ---------------------------------------------------------------- the notes and the web
for (const [k, n] of Object.entries(notes)) {
  assert(groups.includes(n.group) && n.title && n.lives && n.text.length > 120, `the page of ${k} is complete`)
  for (const f of n.eats) assert(notes[f] || plants[f] || basics[f], `${k} eats ${f}, which nobody knows`)
  for (const h of n.home) assert(notes[h] || plants[h], `${k} is home of ${h}, which nobody knows`)
  if (n.maker) assert(notes[n.maker], `${k} is made by ${n.maker}`)
  for (const [o, range] of Object.entries(n.dials)) { const now = wilds[k].options[o]; assert(now !== undefined, `${k} has no option ${o}`); if (typeof now === 'boolean') assert.deepEqual(range, [true, false]); else if (typeof now === 'number') assert(now >= range[0] && now <= range[1], `${k}: ${o} starts outside its slider`); else if (typeof now === 'string') assert(range.includes(now)) }
  // Every page can be drawn, also with its sliders at both ends.
  const lines = code(k, {}).split('\n').length; assert(lines < 110, `the code of ${k} has ${lines} lines`)
  for (const end of [-1, 0, 1]) {
    const set = Object.fromEntries(Object.entries(n.dials).map(([o, r]) => [o, end < 0 ? wilds[k].options[o] : r[end]])), { part, where } = show(k, run(code(k, set)), set), graph = R.compile(part, { ground: where.state.ground })
    assert(graph.count(k) > 0, `the page of ${k} is empty`); graph.each(c => { assert(c.matrix.every(Number.isFinite), `${k}: ${c.name} stands nowhere`); if (c.shape) assert(c.shape.mesh().position.every(Number.isFinite), `${k}: a corner of ${c.name} is not a number, with ${JSON.stringify(set)}`) })
  }
}
for (const { from, to } of web()) { assert(from in notes || from in plants || from in basics); if (from in notes && to in notes) assert(feeds(from).includes(to)) }
// Everything that eats is led back to the sun, to water, to mist or to stone.
{ const food = { ...plants, ...Object.fromEntries(Object.entries(notes).map(([k, n]) => [k, n.eats])) }, rooted = (k, seen = []) => k in basics || !food[k].length || !seen.includes(k) && food[k].some(f => rooted(f, [...seen, k])); for (const k in food) assert(rooted(k), `${k} lives on nothing`) }
// What the text says about the web.
{ says('what drips from the bowl fills its prints'); says('embers eat the midges'); assert.equal(notes.print.maker, 'raincarrier'); assert.deepEqual(feeds('print'), ['ember']); assert.deepEqual(notes.ember.eats, ['print'])
  const food = { ...plants, ...Object.fromEntries(Object.entries(notes).map(([k, n]) => [k, n.eats])) }
  const lost = k => { const l = new Set([k]); for (let more = true; more;) { more = false; for (const q in food) if (!l.has(q) && (food[q].length && food[q].every(f => l.has(f)) || l.has(notes[q]?.maker))) { l.add(q); more = true } } return l.size - 1 }
  assert.deepEqual(Object.keys(food).filter(k => lost(k) >= 4), ['elder'], 'exactly one loss takes four others along') }

// ---------------------------------------------------------------- the habits
const play = text => { const s = scene(text), S = s.where.state; return { ...s, session: new R.Session(s.graph, { height: R.reader(S.ground ?? 0) }) } }
const world = name => play(source(name))
{ const w = world('wild-pasture'), mothers = w.graph.find('mother'), calves = w.graph.find('calf'), start = mothers.map(n => ({ x: n.matrix[12], z: n.matrix[14] })); assert.equal(mothers.length, 3); assert.equal(calves.length, 2)
  let moved = 0, slipped = 0; const feet = new Map()
  for (let k = 0; k < 30 * 90; k++) {
    w.session.tick(1 / 30, away)
    mothers.forEach((n, i) => { const d = Math.hypot(n.self.at.x - start[i].x, n.self.at.z - start[i].z); moved = Math.max(moved, d); assert(d < 5 + 2.5, `a mother left her circle: ${d}`) })
    for (const n of [...mothers, ...calves]) n.self.feet.forEach((f, i) => { const key = n.path + i, old = feet.get(key); if (old && !f.from && !old.air) slipped = Math.max(slipped, Math.hypot(f.x - old.x, f.z - old.z)); feet.set(key, { x: f.x, z: f.z, air: !!f.from }) })
    if (k > 600) for (const c of calves) assert(Math.min(...mothers.map(m => Math.hypot(m.self.at.x - c.self.at.x, m.self.at.z - c.self.at.z))) < 4.6 + 2, 'a calf is lost')
  }
  assert(moved > 1.5, 'the herd moves on'); assert(slipped < 1e-9, `a foot on the ground slipped by ${slipped}`)
  const seats = w.graph.find('picker').map(n => n.self.seat); assert(seats.filter(Boolean).length === 9 && new Set(seats).size === seats.length, 'no two pickers share a seat')
  says('within five meters of where she began'); assert(source('wild-pasture').includes('graze({ range: 5')); says('eats for {{dial pasture|eat: [|12}} seconds or longer'); assert(source('wild-pasture').includes('eat: [12, 30]')); says('more than {{dial pasture|within: |4.6}} meters from the nearest mother') }
// The experiments below the pasture.
const change = (name, from, to) => { const text = source(name); assert(text.includes(from), `${name} has no ${from}`); return play(text.replace(from, to)) }, run_ = (w, seconds, each = () => {}) => { for (let k = 0; k < seconds * 30; k++) { w.session.tick(1 / 30, away); each(k / 30) } return w }
{ says("`sitOn('plate')` with `sitOn('hat')`"); const w = run_(change('wild-pasture', "sitOn('plate')", "sitOn('hat')"), 20), all = w.graph.find('picker'); assert.equal(all.filter(n => n.self.sitting && n.self.seat.name === 'hat').length, 1); assert.equal(all.filter(n => n.self.seat).length, 1) }
{ says('Delete the line that emits the mothers'); const line = source('wild-pasture').split('\n').find(l => l.startsWith('  .emit(mother')), w = play(source('wild-pasture').replace(line + '\n', '')), before = w.graph.find('calf').map(n => [n.self.at.x, n.self.at.z]); run_(w, 20); assert.deepEqual(w.graph.find('calf').map(n => [n.self.at.x, n.self.at.z]), before, 'the calves follow nobody'); assert(w.graph.find('picker').filter(n => n.self.sitting).length > 5, 'the pickers sit on the calves') }
{ says('Give the calves `within: 1`'); says('stray more than eight meters away'); const watch = within => { const w = change('wild-pasture', 'within: 4.6', `within: ${within}`); let most = 0, still = 0, n = 0; run_(w, 90, t => { if (t > 10) for (const c of w.graph.find('calf')) { most = Math.max(most, Math.min(...w.graph.find('mother').map(m => Math.hypot(m.self.at.x - c.self.at.x, m.self.at.z - c.self.at.z)))); n++; if (c.self.speed < .05) still++ } }); return { most, still: still / n } }; const [a, b, c] = [1, 4.6, 12].map(watch); assert(a.still < .12 && b.still > .3, 'they hardly rest'); assert(b.most < 6.5 && c.most > 8 && c.most < 12, `up to ${c.most}`) }
// A calf is more than a small mother.
{ says('It makes the head and the eyes larger, and the plates thin and pale'); assert(source('wild-pasture').includes('young: 1')); const look = young => { const g = R.compile(wilds.coneback({ young })), size = n => Math.hypot(...g.find(n)[0].matrix.slice(0, 3)); return { head: size('head'), eye: size('eye'), marks: g.find('plate')[0].paint.marks, tint: g.find('plate')[0].paint.tint } }, old = look(0), calf = look(1)
  near(calf.head / old.head, 1.3); assert(calf.eye / old.eye > 1.9 && old.marks === 'mossy' && calf.marks === 'leaf' && calf.tint !== old.tint, 'a calf looks young') }
// A calf without a name of its own runs after whoever is nearest.
{ says('that could be another calf'); const w = change('wild-pasture', "stay('mother'", "stay('coneback'"); run_(w, 1); const c = w.graph.find('calf')[0]; assert(w.session.near(c.self, 'coneback').some(n => n.node.alias === 'calf'), 'calves are among those that it may follow') }
{ // An ember glows when the traveler passes, and goes on glowing for a while.
  const w = world('wild-night'), me = w.graph.find('traveler')[0].self; me.goal = { x: 0, z: 1 }; for (let k = 0; k < 240; k++) w.session.tick(1 / 30, away)
  const hot = w.graph.find('ember').filter(n => n.self.heat > .3), far = hot.filter(n => Math.hypot(n.self.at.x - me.at.x, n.self.at.z - me.at.z) > 3.2); assert(hot.length > 30 && far.length > 5, 'there is a trail'); says('when it is less than {{dial night|within: |3.2}} meters'); assert(source('wild-night').includes('within: 3.2')) }
{ says('The first eight arches are bone'); assert(source('wild-hall').includes('pairs: 8')); says('that takes three lines with `over`') }
{ // The rain carrier in the bay: no foot that stands moves, and every foot that stands is on the ground of the lake.
  const w = world('wild-water'), c = w.graph.find('raincarrier')[0], land = R.reader(w.where.state.ground); let before = [], steps = 0, gone = 0; const from = { ...c.self.at }
  run_(w, 60, () => { const feet = c.self.feet.map(f => ({ x: f.x, y: f.y, z: f.z, air: !!f.from })); feet.forEach((f, i) => { if (!f.air) near(f.y, land(f.x, f.z), 1e-6); if (before[i] && !before[i].air && !f.air) near(Math.hypot(f.x - before[i].x, f.z - before[i].z), 0, 1e-9); if (before[i]?.air && !f.air) steps++ }); before = feet; gone = Math.max(gone, Math.hypot(c.self.at.x - from.x, c.self.at.z - from.z)) })
  assert(steps > 5 && gone > 1.5, `${steps} steps, ${gone} m`); assert(c.self.feet.some(f => f.y < -.5), 'it wades'); says('never slide') }
// The fleet: far from the shore, every sailer faces the same way at the same moment, and all of them stay on the water.
{ const w = world('wild-water'), fleet = w.graph.find('sailer'), land = R.reader(w.where.state.ground), start = fleet.map(n => [n.self.at.x, n.self.at.z]); assert(fleet.length > 40); let agree = 1, turned = 0, last = null; const held = new Set()
  run_(w, 75, t => { for (const n of fleet) assert(land(n.self.at.x, n.self.at.z) < -.1, 'a sailer ran aground'); if (t > 6) for (const n of fleet) if (n.self.speed < .03) held.add(n); if (t < 6 || Math.round(t * 30) % 30) return; const free = fleet.filter(n => !held.has(n)), m = [Math.sin, Math.cos].map(f => free.reduce((a, n) => a + f(n.self.heading), 0) / free.length); if (free.length > 30) agree = Math.min(agree, Math.hypot(...m)); const a = Math.atan2(...m); if (last !== null) turned += Math.abs(Math.atan2(Math.sin(a - last), Math.cos(a - last))); last = a })
  assert(agree > .9, `the fleet agrees by ${agree}`); assert(turned > Math.PI, 'and it turns around'); const away_ = fleet.map((n, i) => Math.hypot(n.self.at.x - start[i][0], n.self.at.z - start[i][1])).sort((a, b) => a - b); assert(away_[fleet.length >> 1] < 2, 'after a turn they are back') }
// Delvers: gone at once, up again slowly, and always the same one first.
{ assert(notes.delver.text.includes('The first one up is always the same one')); const s = R.compile(R.part('ground').emit(R.kit.delver(), R.points([[0, 0], [1, 0], [0, 1], [1, 1], [.5, 1.6]]))), w = new R.Session(s), d = s.find('delver'), at = { at: { x: .5, y: 0, z: .5 }, on: true }, firsts = []
  for (let round = 0; round < 3; round++) { for (let k = 0; k < 15; k++) w.tick(1 / 30, at); assert(d.every(n => n.self.hidden === 1), 'all are gone after half a second'); for (let k = 0; k < 60; k++) w.tick(1 / 30, away); assert(d.every(n => n.self.hidden > .1), 'they wait'); firsts.push(d.indexOf([...d].sort((a, b) => a.self.hidden - b.self.hidden)[0])); for (let k = 0; k < 300; k++) w.tick(1 / 30, away); assert(d.every(n => n.self.hidden < .1), 'all are up again') } assert.equal(new Set(firsts).size, 1, `first: ${firsts}`) }
{ says("`near('traveler', 6.5)`"); assert(wilds.drowser.source.toString().includes("near('traveler', 6.5)")); says('called `self.hidden`') }
// The own animal: any number of legs, a guest for its back, and it lies down when it is afraid.
for (const n of [2, 3, 6]) { const w = change('own-3', 'const n = 4', `const n = ${n}`); run_(w, 1); assert.equal(w.graph.find('dew')[0].self.feet.length, n); assert.equal(w.graph.count('bone'), 2 * n) }
{ says('toadstool'); const w = change('own-4', '  .emit(traveler,', "  .emit(kit.picker({ size: 0.4 }).act(sitOn('toadstool')), scatter(4, { radius: 3 }))\n  .emit(traveler,"); run_(w, 10); assert(w.graph.find('picker').filter(n => n.self.seat?.name === 'toadstool').length === 4)
  const v = world('own-4'), dew = v.graph.find('dew'); assert.equal(dew.length, 6); says('Six of them graze'); v.graph.find('traveler')[0].self.goal = { x: -.2, z: .2 }; let most = 0; run_(v, 8, () => { most = Math.max(most, ...dew.map(n => n.self.fear ?? 0)) }); assert(most > .8, 'somebody is afraid') }
{ says('changes by 2%'); assert(source('own-2').includes('1 + 0.02 * Math.sin')) }
{ const lines = source('wild-hall').split('\n').filter(l => l.includes("over('rib'")).length; assert.equal(lines, 3, 'lines with over on the ribs: ' + lines) }
{ says('The frond of a tree fern has 44 leaflets'); assert(wilds.treefern.source.toString().includes('climb(44')) }
for (const k of ['own-1', 'own-2', 'own-3', 'own-4', 'wild-forest', 'wild-water']) demo(k)
for (const m of guide.matchAll(/\{\{dial ([\w-]+)\|([^|]+)\|([^}]+)\}\}/g)) { const file = guide.match(new RegExp(`id="${m[1]}"[^}]*files="[^:]*:([\\w-]+)`))[1], text = source(file), at = text.indexOf(m[2]); assert(at >= 0 && text.slice(at + m[2].length).startsWith(m[3]), `the dial ${m[0]} matches the code`) }
console.log('wilds: every specimen, note and number holds')
