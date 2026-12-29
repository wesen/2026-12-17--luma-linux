// The numbers and claims that a reader of chapter 1 reasons with, checked against the library.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { R, demo, source, lines, scene } from './run.mjs'
const t = fs.readFileSync('src/ch1.html', 'utf8'), page = fs.readFileSync('site/index.html', 'utf8'), says = s => assert(t.includes(s), `the chapter no longer says "${s}"`)
const near = (a, b, e = 1e-6) => assert(Math.abs(a - b) < e, `${a} is not ${b}`)
const matrix = (g, name, i = 0) => { const l = []; g.each(c => c.name === name && l.push(c.matrix)); return l[i] }

// The cover: how large it is, how long its program is, and that some section explains every line of it.
says('2,644 separate objects'); assert.equal(demo('shore').graph.total, 2644)
{ const code = source('shore').trimEnd().split('\n').filter(l => l.trim() && !/^\s*\/\//.test(l)); says(`A program with ${code.length} lines of code`); assert(page.includes(`described in ${code.length} lines of code`), 'the cover names another number of lines'); assert(code.every(l => /\/\/@[\w-]+$/.test(l)), 'a line of the cover belongs to no section'); assert(page.includes(`${code.length} of ${code.length} lines`), 'the last strip does not reach every line') }
for (const k of [1, 2, 3]) for (const l of source(`shore-${k}`).split('\n')) assert(source('shore').includes(l.replace(/,$/, '')), `step ${k} has a line of its own: ${l}`)

says('has 5,120 of them'); says('in 2,562 directions'); { let m; demo('stone-place').graph.each(c => c.shape && (m = c.shape.mesh())); assert.equal(m.index.length / 3, 5120); assert.equal(m.position.length / 3, 2562) }
says('It says 12, because the circle is a copy too'); assert.equal(demo('many').graph.total, 12)
says('28 lines of code, 7,138 copies'); assert.equal(demo('fern-4').graph.total, 7138); assert.equal(lines('fern-4'), 28); says('are 6,732 leaflets'); assert.equal(demo('fern-4').count('leaflet'), 6732); assert.equal(34 * 9 * 22, 6732)
says('29 named colors'); assert.equal(Object.keys(R.palettes['Spore Reach']).length, 29)
says('level 5 adds 243 copies and level 10 would add 59,049'); assert.equal(demo('self').count('branch'), [1, 3, 9, 27, 81, 243].reduce((a, b) => a + b)); assert.equal(3 ** 10, 59049)
says('stops at level 5 as well'); assert.equal(scene("show(part('b').emit('b', tip(3)))").graph.total, 364)
says('passes 60,000 copies'); assert.throws(() => scene("show(part('b').limit(12).emit('b', tip(3)))"), e => e.code === 'E150' && /60000/.test(e.message))

// Random numbers belong to an address, and the printed address is the real one.
assert.equal(R.random('stone 7')(), R.random('stone 7')()); assert.notEqual(R.random('stone 7')(), R.random('stone 8')())
{ const v = Array.from({ length: 1600 }, (_, i) => R.random(`1/stone#${i}:size`)()), mean = v.reduce((a, b) => a + b) / 1600; near(mean, .5, .03) }
{ const g = demo('seeds').graph, sizes = name => { const l = []; g.each(c => c.name === 'crystal' && c.alias === name && l.push(c.move.size)); return l }
  says('`1/rows/careful#3:size`'); near(sizes('careful')[3], R.random('1/rows/careful#3:size')(.4, 1.3), 1e-9)
  const front = sizes('careless'), back = sizes('careful'); g.update({ stones: 10 }); assert.deepEqual(sizes('careful').slice(0, 9), back); g.update({ stones: 9 }); assert.deepEqual(sizes('careful'), back); assert.notDeepEqual(sizes('careless'), front) }

// Frames.
{ const m = p => { const g = R.compile(R.part('x').emit(p), { seed: 1, ground: 0, habitat: {}, values: {} }); return matrix(g, 'p').map(v => +v.toFixed(9)) }; assert.deepEqual(m(R.part('p').tilt(38).turn(55)), m(R.part('p').turn(55).tilt(38))) }
{ const a = R.part('a').tilt(5); assert.notEqual(a, a.tilt(9)); assert.equal(R.stateOf(a).set.tilt, 5) }
{ says('0.34 meters to the side'); says('x = 2.34, z = 1.'); says('x = 2, z = 0.66'); const at = turn => { const m = matrix(scene(`show(part('x').emit(kit.traveler().turn(${turn}), points([[2, 1]])), place().ground(0))`).graph, 'staff'); return [m[12], m[14]] }; const [a, b] = at(0), [c, d] = at(90); near(a, 2.34); near(b, 1); near(c, 2); near(d, .66) }
says('turn, push, lift, tilt, roll, size'); { const m = scene("show(part('x').emit(part('p').turn(90).push(2)), place())").graph, q = matrix(m, 'p'); near(q[12], 2); near(q[14], 0) }
// The toadstool in the text is the one in the library.
{ const code = t.slice(t.indexOf('This is the whole toadstool')).match(/\{\{js\}\}([\s\S]*?)\{\{\/js\}\}/)[1], own = (tool) => { const l = []; scene(`${tool}\nshow(part('x').emit(toadstool({ height: 0.55 }), ring(5)), place())`).graph.each(c => l.push(c.matrix.map(v => +v.toFixed(6)))); return l }; assert.deepEqual(own(code), own('const toadstool = kit.toadstool')) }

// Growing, sliders, motion, forces.
says('the running sums 1, 3 and 10'); assert.deepEqual([1, 2, 7].map((s => v => s += v)(0)), [1, 3, 10]); assert(4.2 > 3 && 4.2 <= 10)
{ const g = demo('graph').graph, reached = new Set(Object.keys(g.params).flatMap(p => g.dirty([p]))), names = [...g.sites].map(s => s.name); says('the three boxes that no slider reaches'); assert.deepEqual(names.filter(n => !reached.has(n)).sort(), ['bloom', 'lily', 'petal'])
  assert.deepEqual(g.dirty(['height']).sort(), ['arch', 'bulb', 'hood', 'lantern', 'moss']); g.update({ height: 7 }); const seen = {}; g.each(c => seen[c.name] = (seen[c.name] ?? 0) + 1); for (const s of g.sites) assert.equal(s.copies, seen[s.name], `the graph shows a wrong number of copies for ${s.name}`) }
{ says('70 degrees when it is on the pod, and 8 degrees inwards when it is three meters away or more'); assert(source('live').includes('Math.max(-8, 70 - 26 * Math.hypot(x, z))')); near(Math.max(-8, 70 - 26 * 3), -8) }
{ says('The speed becomes 1, 2, 3, 4, and the position 0.5, 1.5, 3, 5'); let v = 0, x = 0; const s = [], p = []; for (let i = 0; i < 4; i++) { v += 2 * .5; x += v * .5; s.push(v); p.push(x) } assert.deepEqual(s, [1, 2, 3, 4]); assert.deepEqual(p, [.5, 1.5, 3, 5]) }
says('within nine meters'); assert(/toward\('spore', [\d.]+, 9\)/.test(source('act'))); says("`away('glider', 5, 1.4)`"); assert(source('act').includes("away('glider', 5, 1.4)"))
says('holds fifteen parts'); assert.equal((fs.readFileSync('site/lib/lab.js', 'utf8').match(/const SHELF = \{([\s\S]*?)\n\}/)[1].match(/\w+: '/g)).length, 15); says('Twenty parts to build with'); assert.equal(fs.readdirSync('site/posters/kit').length, 20)
says('`variety(7, …)`'); assert(source('alike').includes('variety(7'))
for (const [d, q] of [['over-3', "over('arch'"], ['many', 'ring(11, { radius: 5 })'], ['stone', '.turn(24)'], ['stone', '.tilt(5)'], ['stone', 'height: 3.2'], ['self', '.limit(5)'], ['over-2', "face: 'up' })"], ['over-2', 'above: 3.4']]) assert(source(d).includes(q), `${d} no longer has ${q}`)
// What the text says about a wrong word is what the library answers.
for (const code of ["part('tree').tnit('moss')", 'stone({ widht: 2 })', 'kit.arch({ spann: 9 })', 'wave({ length: 4 }).foldd()']) { assert(t.includes(code)); assert.throws(() => scene(code), e => /Did you mean/.test(e.hint)) }
// Solutions of the exercises run.
const code = [...t.slice(t.indexOf('id="exercises-1"')).matchAll(/\{\{js\}\}([\s\S]*?)\{\{\/js\}\}/g)].map(m => m[1])
assert.equal(scene(source('many').replace('ring(11, { radius: 5 })', 'ring(6, { radius: 7 }).each(ring(5, { radius: 1.6 }))')).count('monolith'), 30); scene(code[1]); scene(source('field-2').replace(/\.size\(\(\{ at \}\) => 0\.5[^\n]*\)/, code[2].trim())); assert(source('field-2').includes('.size(({ at }) => 0.5'))
scene(source('act').replace("  .act(wander(2.2))", '  ' + code[3].trim())); assert(source('act').includes('.act(wander(2.2))'))
{ const tiny = fs.readFileSync('site/plays/tiny.js', 'utf8'), ring = tiny.match(/const RING = `([\s\S]*?)`/)[1], list = new Function(`const flower = null; ${ring}\n${code[4]}\nreturn circle.lines[0].spots.length`)(); assert(list < 6 && list > 2) }
console.log('chapter 1: every number holds')
