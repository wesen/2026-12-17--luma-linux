// The numbers and claims of chapter 18, checked against the library.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { R, source, lines } from './run.mjs'
import { partAndPlace } from '../site/lib/judge.js'
import { isletPlan, USUAL } from '../site/lib/islets.js'
import { FAULTS } from '../site/plays/faults18.js'
import * as table from '../site/plays/worlds18.js'
import { SHEET } from '../site/plays/sheet18.js'
import { FIRST, HEAVY } from '../test/fixed/first18.js'
import { world, decide, twelveOf, unpack, seenAs, PROMISES } from '../test/worlds18.mjs'
const { judge, scene, sketch, smaller, farthest, atMost, kit, place, random, species, machine, compile, stateOf } = R
const t = fs.readFileSync('src/ch18.html', 'utf8'), says = (...l) => l.forEach(s => assert(t.includes(s), `the chapter no longer says "${s}"`))
const near = (a, b, e = 1e-6) => assert(Math.abs(a - b) <= e, `${a} is not ${b}`), stripped = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const refused = (f, code, words) => assert.throws(f, e => e.code === code && (!words || (e.message + ' ' + e.hint).includes(words)), `${code} ${words}`)
const section = (id, chapter) => { const all = chapter ? fs.readFileSync(`src/ch${chapter}.html`, 'utf8') : t, a = all.indexOf(`<h2 id="${id}"`), b = all.indexOf('<h2 id=', a + 5); assert(a >= 0, id); return all.slice(a, b < 0 ? undefined : b) }, listings = text => [...text.matchAll(/\{\{js[^}]*\}\}\n([\s\S]*?)\{\{\/js\}\}/g)].map(m => stripped(m[1]))
const value = (code, what) => { let out; new Function(...Object.keys(R), 'show', '__', `{${code}\n;__({ ${what} })}`)(...Object.values(R), () => {}, v => out = v); return out }
const range = (n, from = 1) => Array.from({ length: n }, (_, k) => from + k), flat = (a, b) => Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z), mean = l => l.reduce((a, b) => a + b, 0) / l.length

// ---- The library, before any text.
const sea = place('Opal Shallows').water(0), sizes = { houses: [1, 2, 3, 4, 5], trees: [1, 2, 3, 4], bumps: 1.8, circle: 3.4 }, dry = isle => isle.find('house').every(house => house.at.y > 0)
assert.deepEqual(USUAL, sizes)
{ // A scene that is built only for the names that somebody asks for makes the same copies as a whole one.
  const mark = c => c.path + c.node.matrix.map(v => v.toFixed(6)).join()
  for (const name of ['isles-1', 'found-1', 'hall-1', 'oldtree-4', 'listen-4', 'mail-4']) {
    let shown; new Function(...Object.keys(R), 'show', `{${source(name)}\n}`)(...Object.values(R), (part, where = place()) => { shown = [part, where] })
    const all = scene(...shown); for (const n of all.names.filter((_, k) => k % 3 === 0).slice(0, 8)) assert.equal(scene(...shown).find(n).map(mark).join('|'), all.find(n).map(mark).join('|'), `${name} ${n}`)
  }
  // A scene that has run for a while: everybody who acts has moved, with everything on them, and the scene from before is what it was.
  { const land = R.hills({ size: 14, height: 1.1, seed: 5 }), first = scene(R.part('m').emit(kit.fanneck().state({ full: .2 }).act(R.circuit().wants('food', R.toward('nightcup', { until: .7 })).does('eat', R.eat('nightcup'))), R.points([[0, 0]])).emit(kit.nightcup(), R.points([[6, 2]])), place().ground(land)), later = first.after(6), who = s => s.find('fanneck')[0], head = s => s.find('head')[0]
    assert(who(later).at.x > 4 && who(later).self.full > .2 && Math.hypot(head(later).at.x - who(later).at.x, head(later).at.z - who(later).at.z) < 1.4 && Math.abs(who(later).at.y - land.at(who(later).at.x, who(later).at.z)) < .3); assert.equal(who(first).at.x, 0); assert.equal(first.after(0).fingerprint, first.fingerprint); assert.equal(first.after(6).fingerprint, later.fingerprint); refused(() => first.after('x'), 'E296') }
  assert.deepEqual([scene(kit.lily()).copies, scene(kit.lily()).high, scene(kit.lily()).after(1).copies], [0, 0, 0])          // a water lily leaves itself out on dry ground
  // What hides a thing? A wall in front of one half of a ball hides one half of it, and what lies outside of the picture cannot be seen.
  { const ball = R.part('ball').shape(R.orb({ size: 1, detail: 3 })), wall = R.part('wall').shape(R.box({ width: 4, height: 4, depth: .2 })), at = x => scene(R.part('w').emit(ball, R.points([[0, 0]])).emit(wall, R.points([[x, 3]])), place().ground(null).from(0, 1, 12).look(0, 1, 0))
    near(at(9).seen('ball'), 1); near(at(2).seen('ball'), .5, .12); near(at(2).hides('ball').wall, 1 - at(2).seen('ball'), 1e-9); near(at(0).seen('ball'), 0); near(at(0).hides('ball').wall, 1); assert.deepEqual(at(9).hides('ball'), {}); near(scene(R.part('w').emit(ball, R.points([[200, 0]])), place().ground(null).from(0, 1, 12).look(0, 1, 0)).seen('ball'), 0) }
  // show() takes a scene as well, and then it is the same as showing its two halves.
  { const isle = scene(kit.islet(35), sea), { part, where } = partAndPlace(isle); assert.equal(scene(part, where).fingerprint, isle.fingerprint); assert.equal(isle.part, part); assert.equal(isle.place, where) }
  const isle = scene(kit.islet(35), sea); assert(isle.copies > 200); assert.equal(isle.count('house'), 5); assert.equal(isle.find('house').length, 5); assert.equal(isle.find('house')[0].name, 'gourd') }
{ // smaller, farthest, atMost.
  const small = smaller(({ a, b }) => a >= 7 && b.includes('x'), { a: 40, b: ['p', 'x', 'q', 'r', 's'] }); assert.deepEqual(small.sizes, { a: 7, b: ['x'] }); assert(small.tried.length < 40)
  // Lists and whole numbers lose at last a single one, other numbers an eighth.
  assert.deepEqual(smaller(({ v }) => v > 1, { v: 1.8 }).tried.map(q => q.sizes.v), [0, .9, 1.35, 0, .675, 1.01, 0, .505, .758, .884])
  assert.deepEqual(farthest([0, 1, 2, 9, 10, 5], 4, (a, b) => Math.abs(a - b)), [0, 10, 5, 2]); near(1 - (1 - atMost(37)) ** 0, 0); near((1 - atMost(37)) ** 37, .05, 1e-9)
  const s = v => sketch(Array(480).fill(v)); near(s(0).unlike(s(1)), 1); near(s(.4).unlike(s(.4)), 0); assert.equal(s(0).wide, 16); assert.equal(s(0).high, 10); refused(() => s(0).unlike(sketch([1, 1, 1], 1)), 'E290') }
{ // The judge answers mistakes, and it works with anything that takes a seed.
  refused(() => judge(5), 'E140'); refused(() => judge(s => s).always(s => s), 'E293'); refused(() => judge(s => s).always('x', 5), 'E293'); refused(() => judge(s => s).sizes(5), 'E294'); refused(() => judge(s => s).seeds(3).measure('x', () => 'a').list, 'E291')
  refused(() => judge(s => s).seeds(3).far(2), 'E292'); refused(() => judge(s => s).seeds(3).measure('tall', s => s).values('tal'), 'E295', 'tall'); refused(() => kit.islet(1, { repair: 'stilt' }), 'E297', 'stilts')
  const numbers = judge(seed => seed % 7).seeds(20).always('never three', n => n !== 3).measure('it', n => n); assert.deepEqual(numbers.failed, [3, 10, 17]); assert.equal(numbers.good.length, 17); assert.match(numbers.print(), /broken by 3: 3, 10, 17/); assert.equal(numbers.smallest().seed, 3)
  const broken = judge(seed => { if (seed === 4) throw new Error('no land'); return seed }).seeds(5); assert.deepEqual(broken.failed, [4]); assert.match(broken.print(), /it can be made\s+broken by 1: 4\n  no land/)
  let made = 0; const slow = judge(seed => (made++, seed)).seeds(50); assert.equal(made, 0); slow.work(0); assert.equal(made, 1); assert(slow.work().done); assert.equal(slow.list.length, 50); assert.equal(made, 50) }

// ---- 1. Twenty good ones.
const isles = judge((seed, sizes) => scene(kit.islet(seed, sizes), sea)).seeds(500).sizes(sizes).always('no house stands in the water', dry)
const roofs = judge((seed, sizes) => scene(kit.islet(seed, sizes), sea)).seeds(500).sizes(sizes).always('no tree grows through a roof', isle => isle.find('tree').every(tree => isle.find('house').every(house => flat(tree, house) > 1.1)))
const cell = id => stripped(t.match(new RegExp(`\\{\\{cell id="${id}"\\}\\}\\n([\\s\\S]*?)\\n---`))[1])
{ assert.equal(isles.failed.length, 17); assert.equal(isles.failed.filter(s => s <= 20).length, 0); assert.deepEqual(isles.failed.filter(s => s <= 40), [35]); assert.equal(roofs.failed.filter(s => s <= 20).length, 9); assert.equal(roofs.failed.length, 170)
  says('17 of its first 500 islets. That is 3.4%', '0.966 × 0.966 = 0.933', '0.966<sup>20</sup> = 0.50', 'One of the second twenty had, number 35', 'on 9 of the first twenty islets, a tree grows through a roof', '170 of 500 islets break it. This fault was ten times as frequent as the wet houses')
  near(17 / 500, .034); near(.966 ** 2, .933, 5e-4); near(.966 ** 20, .5, 5e-3); assert(.966 ** 87 <= .05 && .966 ** 86 > .05); says('has to look at 87 islets')
  // The program of the first scene and the islet of the library are the same.
  const { islet, usual, house } = value(source('isles-1'), 'islet, usual, house'); assert.deepEqual(usual, sizes); for (const seed of [1, 2, 35, 77, 300]) for (const name of ['house', 'tree']) assert.equal(JSON.stringify(scene(islet(seed, usual), sea).find(name).map(c => [c.at.x, c.at.y, c.at.z])), JSON.stringify(scene(kit.islet(seed), sea).find(name).map(c => [c.at.x, c.at.y, c.at.z])))
  { const share = scene(house).triangles / scene(kit.gourd()).triangles; assert(share > .1 && share < .32, `detail(0.2) keeps ${share}`); says('`.detail(0.2)` keeps a fifth of the triangles'); const [a, b, c] = R.polar(90, 2); near(a, 2); near(b, 0); near(c, 0); says('is the point `far` meters away in the direction `turn`, as `[x, 0, z]`') }
  says('Some of the trees stand in the water as well'); assert(range(20).some(seed => isletPlan(seed, sizes).grove.some(([, y]) => y < 0)))
  says('Twenty islets from one program', 'the highest of eight random points', 'one every 72 degrees', 'a stone and five houses around it'); assert(source('isles-1').includes('length: 8') && source('isles-1').includes('grid(5, 4')) }

// ---- 2. Promises.
{ const print = isles.print().split('\n'), [code, printed, trees, repairs] = listings(section('promises')), ask = cell('ask-cell').split('\n'), begin = ask.slice(0, ask.findIndex(l => l.startsWith('isle.'))).join('\n')
  assert.equal(print[0], '500 seeds, and 17 of them break a promise'); assert.equal(print[1], 'no house stands in the water  broken by 17: 35, 79, 86, 87, 161, 168, …'); assert.equal(printed.trimEnd(), print.join('\n').trimEnd())
  { const { isle, usual } = value(begin, 'isle, usual'); assert.deepEqual(usual, sizes); assert.equal(isle.find('house').length, 5); assert.equal(isle.find('house').filter(h => h.at.y < 0).length, 2); assert.equal(isle.count('tree'), 4); says('two of the five houses of number 35 stand in the water', 'Two minus signs, and the fault is found'); for (const l of ask) assert(l.length <= 62, l) }
  assert.deepEqual(value(`${begin}\n${code}`, 'isles').isles.failed, isles.failed)
  { const [far, promise] = trees.split('\n\n'); assert.equal(value(`${far}\nconst made = judge((seed, sizes) => scene(kit.islet(seed, sizes), place().water(0))).seeds(500).sizes(${JSON.stringify(sizes)})\n${promise}`, 'made').made.failed.length, 170) }
  const hut = judge((seed, sizes) => scene(kit.islet(seed, sizes), sea)).seeds(30).sizes(sizes).always('every hut is dry', isle => isle.find('hut').every(hut => hut.at.y > 0)); assert.match(hut.print(), /never tested: no copy is called 'hut'/); says('the report says `never tested`')
  const low = (seed, repair) => Math.min(...isletPlan(seed, { ...sizes, repair }).homes.map(h => h.at[1])), wet = (n, repair) => range(n).filter(seed => low(seed, repair) <= 0)
  assert.equal(wet(500, 'none').length, 17); assert.equal(wet(500, 'leave out').length, 0); assert.equal(range(500).filter(s => isletPlan(s, { ...sizes, repair: 'leave out' }).homes.length < 5).length, 48); assert.equal(wet(500, 'better place').length, 0); assert.equal(wet(500, 'stilts').length, 0); assert(range(500).every(s => low(s, 'stilts') >= .9 - 1e-9))
  says('On 48 of 500 islets, at least one is missing', '<tr><td>none</td><td>17 of 500</td><td>0</td></tr>', '<tr><td>leave out</td><td>0</td><td>48 of 500</td></tr>', '<tr><td>better place</td><td>0</td><td>0</td></tr>', '<tr><td>stilts</td><td>0</td><td>0</td></tr>', '`Math.max(y, 0.9)`', 'less than 30 centimeters above the water')
  // The three repairs, as they are printed, put into the program of section 18.1.
  { const src = source('found-2'), first = source('isles-1'), judged = text => value(text, 'isles').isles.list, count = (list, words) => list.filter(r => r.broken.includes(words)).length, homes = /  const homes = .*\n/, middle = /  const middle = .*\n/, [out, better, stilts] = repairs.trim().split('\n\n')
    const inside = text => text.slice(text.indexOf('  const luck'), text.indexOf('  return part')).split('\n').map(l => l.replace(/\s*\/\/.*/, '')).filter(l => l.trim()).join('\n'); assert.equal(inside(src), inside(first))
    for (const [words, text, a, b] of [['none', src, 17, 0], ['leave out', src.replace(homes, out + '\n'), 0, 48], ['better place', src.replace(middle, better + '\n'), 0, 0], ['stilts', src.replace(homes, stilts + '\n'), 0, 0]]) { const list = judged(text); assert.deepEqual([count(list, 'no house stands in the water'), count(list, 'no house is missing')], [a, b], words) } }
  const many = wet(20000, 'better place'); assert.deepEqual(many.slice(0, 3), [734, 763, 1186]); assert.equal(many.length, 129); near(129 / 20000, .0065, 5e-5); near(.994 ** 500, .05, 1e-3); near(atMost(500), .006, 5e-5)
  says('Number 734 has a house in the water, and so have 763 and 1186', '129 islets, or 0.65%', '0.994<sup>500</sup> = 0.05', 'at most 0.6% are bad', 'wrong on one of 150 islets'); near(20000 / 129, 150, 6)
  // A judge that is asked about houses makes no trees.
  const isle = scene(kit.islet(35), sea); isle.find('house'); const few = compile(kit.islet(35), { only: new Set(['house']) }); assert.equal(few.count('tree'), 0); assert.equal(few.count('land'), 0); assert.equal(few.count('house'), 5) }

// ---- 3. The smallest case.
{ const { seed, ...left } = isles.smallest(); assert.equal(seed, 35); assert.deepEqual(left, { houses: [4], trees: [], bumps: 1.57, circle: 2.61 }); says('{ seed: 35, houses: [4], trees: [], bumps: 1.57, circle: 2.61 }')
  const fails = s => isletPlan(35, s).homes.some(h => h.at[1] <= 0), { tried } = smaller(fails, sizes); assert.equal(tried.length, 41); says('it needs 41 tries'); assert.deepEqual(tried[0].sizes.houses, []); assert.deepEqual(tried[1].sizes.houses, [3, 4, 5])
  near(isletPlan(35, left).homes[0].at[1], -.02, .005); says('The house is only 2 centimeters too low', 'the house stands 2.6 meters away from the point that was tested')
  says('From five houses it tries to take away all five, then the first two, then the next two, and then one at a time', 'or to an eighth of a number')
  const roof = roofs.smallest(); assert.equal(roof.houses.length, 1); assert.equal(roof.trees.length, 1); assert.equal(roof.bumps, 0); says('one house and one tree on a hill without bumps remain')
  // The function in the text does the same as the one in the library.
  const code = listings(section('smallest'))[0], less = function* (v) { const list = Array.isArray(v), whole = list || Number.isInteger(v), size = list ? v.length : v; for (let cut = size; cut >= (whole ? 1 : size / 8); cut = whole ? Math.floor(cut / 2) : cut / 2) if (!list) yield whole ? v - cut : +(v - cut).toPrecision(3); else for (let from = 0; from + cut <= size; from += cut) yield [...v.slice(0, from), ...v.slice(from + cut)] }
  const own = new Function('less', `${code}\nreturn smaller`)(less); for (const s of isles.failed) { const now = smaller(q => isletPlan(s, q).homes.some(h => h.at[1] <= 0), sizes).sizes; assert.equal(now.houses.length, 1); assert.deepEqual(own(q => isletPlan(s, q).homes.some(h => h.at[1] <= 0), sizes), now) }
  // The worksheet.
  const kernel = cell('kernel-cell'), quiet = c => c.replace(/^(make\(.*\)|failed\.length|least\.sizes|least\.tried\.length)$/gm, ''), got = value(quiet(kernel), 'make, failed, least'); for (const l of kernel.split('\n')) assert(l.length <= 62, l)
  assert.equal(got.failed.length, 167); assert.deepEqual(got.make(got.failed[0], got.least.sizes), [12, 4]); assert.equal(got.least.sizes.keys.length, 2); says('Of 200 seeds, 167 break it', 'Two numbers are left, 12 and 4', 'the word 12 comes before the word 4')
  assert.equal(value(quiet(kernel).replace('.sort()', '.sort((a, b) => a - b)').replace(/const least[\s\S]*/, ''), 'failed').failed.length, 0) }

// ---- 4. The same twice.
{ const same = (isle, { again }) => isle.fingerprint === again().fingerprint, twice = make => judge(make).seeds(40).always('same', same).failed.length
  assert.equal(judge((seed, sizes) => scene(kit.islet(seed, sizes), sea)).seeds(500).sizes(sizes).always('same', same).failed.length, 0); says('All 500 islets keep this promise', "  .always('the same seed, the same islet',")
  // The four mistakes, made on purpose. Two of them are noticed on every seed, and two on none.
  let runs = 0; const dot = x => scene(R.part('row').emit(R.part('dot').shape(R.orb()), R.points([[x, 0]]))), hour = new Date().getHours(), first = []; assert(twice(() => dot(Math.random())) === 40); assert.equal(twice(seed => dot(seed + ++runs)), 40); assert.equal(twice(seed => dot(seed)), 0)
  assert.equal(twice(seed => dot(seed + hour)), 0); const inOrder = seed => { if (!first.includes(seed)) first.push(seed); return dot(first.indexOf(seed)) }; assert.equal(twice(inOrder), 0); says('`Math.random()` and the count were noticed on every islet. The other two came through')
  // Written down, and compared when the hour is another one, or when the seeds came in another order.
  const [, later] = listings(section('sametwice')), noted = make => Object.fromEntries(range(20).map(s => [s, make(s).fingerprint])), broken = (make, notes) => new Function('judge', 'make', 'noted', `return judge(make).seeds(20)\n${later}`)(judge, make, notes).failed.length
  assert.equal(broken(seed => dot(seed + hour + 1), noted(seed => dot(seed + hour))), 20); assert.equal(broken(dot, noted(dot)), 0)
  { first.length = 0; const notes = noted(inOrder); first.length = 0; for (const s of range(20).reverse()) inOrder(s); assert.equal(broken(inOrder, notes), 20) }
  assert.notEqual(dot(1).fingerprint, dot(1.001).fingerprint); says('even by a millimeter')
  // Land that has moved is noticed too, although no copy stands anywhere else.
  assert.notEqual(scene(kit.land(R.hills({ seed: 1 }))).fingerprint, scene(kit.land(R.hills({ seed: 2 }))).fingerprint)
  assert(fs.readFileSync('src/ch5.html', 'utf8').includes('131,414')); says('131,414 copies') }

// ---- 5. Measures.
{ const low = (s, more = {}) => Math.min(...isletPlan(s, { ...sizes, ...more }).homes.map(h => h.at[1])), all = (more) => range(500).map(s => low(s, more)), wet = more => all(more).filter(v => v <= 0).length
  assert.equal(wet(), 17); assert.equal(all().filter(v => v > 0 && v < .2).length, 18); says('17 dots lie in the blue part, and 18 more lie less than 20 centimeters above it'); assert(wet({ bumps: 2 }) > 17); near(Math.min(...all({ repair: 'better place' })), .037, 1e-3); says('the lowest of them only just'); assert.equal(wet({ circle: 2.6 }), 0); assert(wet({ circle: 2.7 }) > 0)
  for (const [bumps, circle] of [[4, 6], [0, 6], [4, 3]]) assert(Math.min(...all({ bumps, circle, repair: 'stilts' }).slice(0, 200)) >= .9 - 1e-9)
  assert.equal(Object.keys(stateOf(species(1)).genes).length, 27); says('It draws 27 genes for each of them')
  const { plants, chart, list } = value(source('plots-1'), 'plants, chart, list'); assert.equal(chart.of, 100); assert.equal(list.length, chart.filled); assert.equal(chart.filled, 50); says('Fifty of the hundred beds are planted'); for (let j = 0; j < 3; j++) for (let i = 7 + j; i < 10; i++) assert.equal(chart.grid[j][i], 0, `bed ${i} ${j}`)
  assert.equal(chart.grid.flat().reduce((a, b) => a + b), 160); says('Let a judge measure 160 of its plants')
  const [code] = listings(section('numbers18')), run = new Function('isles', `${code.replace(/^measured\.chart/m, 'return measured.chart')}`)(isles); assert.equal(run.of, 100); assert.equal(run.grid.flat().reduce((a, b) => a + b), 500); near(scene(kit.islet(35), sea).wide - 5, 2 * isletPlan(35, sizes).radius, .3); says('the block of land is 5 meters wider than the island') }

// ---- 6. Looks.
{ const program = source('isles-1'); assert.equal(2 + 8 * 2 + 4 * 2, 26); assert(/rng\(5\.4, 8\.6\), high = rng\(1\.4, 2\.6\)/.test(program)); says('26 random numbers: 2 for its land, 16 for the points that are tried, and 8 for its trees')
  const { decided, usual, TREES, HOUSES } = value(source('alike-1'), 'decided, usual, TREES, HOUSES'); assert.equal(TREES.length * HOUSES.length * 3, 54); says('so 54 kinds of islets', 'There are six plants, three kinds of houses and three heights'); assert.equal(TREES.length, 6); assert.equal(HOUSES.length, 3)
  { const kind = range(12).map(i => { const d = decided(i); return [TREES.indexOf(d.tree), HOUSES.indexOf(d.house), d.bumps].join() }), pairs = []; kind.forEach((a, i) => kind.slice(i + 1).forEach((b, j) => a === b && pairs.push([i + 1, i + j + 2]))); assert.deepEqual(pairs, [[1, 11], [6, 12]]); says('numbers 1 and 11 are of the same kind, and so are 6 and 12', 'Among the twelve are two pairs that have made the same three decisions') }
  const view = place('Vermilion Basin').water(0).from(0, 13, 22).look(0, 1, 0).lens(40).sun(-64, 27).mist(.3), gap = make => { const l = range(12).map(i => scene(make(i), view).sketch()); return mean(l.flatMap((a, i) => l.slice(i + 1).map(b => a.unlike(b)))) }; near(Math.hypot(12, 22), 25, .1); says('from 25 meters away')
  const numbers = gap(i => kit.islet(i, usual)), both = gap(i => kit.islet(i, { ...usual, ...decided(i) })), alone = mean(range(12).map(s => gap(i => kit.islet(s, { ...usual, ...decided(i) }))))
  says(`<tr><td>26 numbers</td><td>${numbers.toFixed(3)}</td></tr>`, `<tr><td>26 numbers and 3 decisions</td><td>${both.toFixed(3)}</td></tr>`, `<tr><td>3 decisions alone</td><td>${alone.toFixed(3)}</td></tr>`); assert(both <= numbers + .001); near(alone / numbers, .5, .1); says('alone they count about half as much') }

// ---- 7. Taste. A program that expects the answer that the most similar world got. 400 orders of the same 48 worlds, and the choices 11 to 24 of each.
{ const KEYS = { light: 2, warm: 3, copies: 4, triangles: 5, houses: 6, trees: 7, wonder: 8, seen: 9 }, all = SHEET.map(s => table.ROWS[s - 1]).map(r => ({ look: sketch(unpack(r[10])), v: Object.fromEntries(Object.entries(KEYS).map(([k, i]) => [k, r[i]])) })), wide = Object.fromEntries(Object.keys(KEYS).map(k => { const v = all.map(w => w.v[k]); return [k, Math.max(...v) - Math.min(...v)] }))
  const gaps = far => new Map(all.map(a => [a, new Map(all.map(b => [b, far(a, b)]))])), by = { 'the sketch': gaps((a, b) => a.look.unlike(b.look)), 'the eight measures': gaps((a, b) => Object.keys(KEYS).reduce((s, k) => s + Math.abs(a.v[k] - b.v[k]) / wide[k], 0) / 8), 'the number of houses alone': gaps((a, b) => Math.abs(a.v.houses - b.v.houses)) }
  const half = k => { const v = all.map(w => w.v[k]).sort((a, b) => a - b), mid = (v[23] + v[24]) / 2; return w => w.v[k] > mid }, hits = (rule, gap) => { let hit = 0, n = 0; for (let k = 0; k < 400; k++) { const r = random('taste ' + k), order = all.map(w => [r(), w]).sort((a, b) => a[0] - b[0]).map(q => q[1]).slice(0, 24); for (let i = 10; i < 24; i++) { const w = order[i], near = order.slice(0, i).reduce((a, b) => gap.get(w).get(b) < gap.get(w).get(a) ? b : a); n++; if (rule(near) === rule(w)) hit++ } } return Math.round(100 * hit / n) }
  const warm = half('warm'), houses = half('houses'); assert(Math.abs(all.filter(warm).length - 24) <= 1 && Math.abs(all.filter(houses).length - 24) <= 3, `${all.filter(warm).length} ${all.filter(houses).length}`); says('Each rule fits about half of the 48 worlds, so a coin would be right 50 times out of 100')
  for (const [name, gap] of Object.entries(by)) { const a = hits(warm, gap), b = hits(houses, gap); if (process.env.SHOW) console.log(name, a, b); says(`<tr><td>${name}</td><td>${a} of 100</td><td>${b} of 100</td></tr>`) } }

// ---- 8. The honest list.
{ const strip = s => s.replace(/\s+/g, ' '), n = net => FAULTS.filter(f => f.net === net).length; for (const f of FAULTS) assert(strip(fs.readFileSync(f.file, 'utf8')).includes(f.quote), `${f.file}: ${f.quote}`); assert.equal(FAULTS.length, 20); assert.deepEqual([n('promise'), n('measure'), n('person')], [9, 3, 8])
  says('a promise would have caught nine of the twenty', 'Three needed a measure', 'The other eight needed a person', 'Eight real faults of this book', 'hang 24 curtains of moss'); assert.equal(value(source('hall-1'), 'EXHIBITS').EXHIBITS.length, 8); assert.equal(value(source('hall-1'), 'spots').spots.length, 8) }

// ---- 9. Whole worlds. The table was made beforehand. A few of its rows are made again.
const make = text => new Function(...Object.keys(R), 'show', `{${text}\nreturn { world, decide } }`)(...Object.values(R), () => {}), finale = source('world-4'), rows = table.ROWS
{ const good = rows.filter(r => r[1] === 0), by = k => rows.filter(r => r[1] & 1 << k).length; assert.deepEqual(table.PROMISES, PROMISES.map(([w]) => w))
  says(`${good.length} of the ${rows.length} worlds keep all promises`, `has looked at ${rows.length} of its worlds and thrown away ${rows.length - good.length}`, `It does not matter that ${rows.length - good.length} are lost`); assert.equal(table.TWELVE.length, 12); assert(table.TWELVE.every(s => good.some(r => r[0] === s))); assert.deepEqual(twelveOf(rows), table.TWELVE)
  PROMISES.forEach(([words], k) => says(`<tr><td>${words[0].toUpperCase() + words.slice(1)}</td><td>${by(k) || 'none'}</td></tr>`))
  assert.deepEqual(SHEET.slice(0, 12), table.TWELVE); assert.equal(SHEET.length, 48); assert(SHEET.every(s => good.some(r => r[0] === s)))
  for (const seed of [table.TWELVE[0], table.TWELVE[5], rows.find(r => r[1])[0]]) {
    const w = world(seed), r = rows[seed - 1]; assert.equal(r[0], seed); PROMISES.forEach(([words, test], k) => assert.equal(!test(w), !!(r[1] & 1 << k), `world ${seed}: ${words}`)); assert(Math.abs(w.copies - r[4]) / r[4] < .03, `world ${seed}: ${w.copies} copies, ${r[4]} in the table`)
    assert(w.sketch().unlike(sketch(unpack(r[10]))) < .035, `world ${seed} looks different`); near(w.seen('landmark'), r[9], .03); assert.deepEqual(r[11], Object.entries(decide(seed)).map(([k, v]) => table.WORDS[k].indexOf(String(v)))) }
  assert.equal(world(table.TWELVE[1]).fingerprint, world(table.TWELVE[1]).fingerprint)
  assert(table.TWELVE.includes(+finale.match(/^show\(world\((\d+)\)\)$/m)[1])); assert.deepEqual(JSON.parse(finale.match(/const twelve = (\[.*\])/)[1]), table.TWELVE); assert.equal(Object.keys(decide(1)).length, 6); says('it takes only the six decisions', 'the shape of the rock, the light, a landmark, the people, the trees, and a giant')
  // The judge on the page asks the same questions as the one that made the table, and compares worlds in the same way.
  const [code] = listings(section('tokeep')), page = new Function('judge', 'world', 'decide', `${code}\nreturn { worlds, look }`)(judge, world, decide), tidy = f => String(f).replace(/\s+/g, '').replace(/\b0\./g, '.')
  assert.deepEqual(stateOf(page.worlds).promises.map(q => [q.words, tidy(q.test)]), PROMISES.map(([w, f]) => [w, tidy(f)])); assert.equal(stateOf(page.worlds).seeds.length, rows.length)
  { const [a, b] = table.TWELVE, x = world(a), y = world(b); near(page.look(x, { seed: a }).unlike(page.look(y, { seed: b })), seenAs(x.sketch(), decide(a)).unlike(seenAs(y.sketch(), decide(b))), 1e-9) }
  // What makes a world too heavy? All of them were asked once, and three are asked again.
  { const most = s => { const g = compile(s.part, { seed: stateOf(s.place).seed, ground: stateOf(s.place).base }), sum = {}; g.each(k => { if (!k.shape) return; const l = []; for (let q = k; q?.up; q = q.up) l.unshift(q.alias); const p = /^(carpet|wood)$/.test(l[0]) ? l.slice(0, 2).join('/') : l[0]; sum[p] = (sum[p] ?? 0) + k.shape.mesh().index.length / 3 }); return Object.entries(sum).sort((a, b) => b[1] - a[1])[0][0] }
    assert.deepEqual(HEAVY.map(r => r[0]), rows.filter(r => r[1] & 64).map(r => r[0])); const n = name => HEAVY.filter(r => r[1] === name).length; says(`in ${n('wood/tree')} of the ${HEAVY.length}, the trees need the most triangles, and in ${n('carpet/plant')} a plant that grows only there`); for (const k of [0, 5, 60]) assert.equal(most(world(HEAVY[k][0])), HEAVY[k][1]) }
  assert(finale.includes('forest({ seeds: 700, later: 14') && finale.includes('.years(110)')); says('A forest of 110 years', `That program is ${lines('world-4')} lines long`) }

// ---- Where is the landmark? The first judgment is kept in test/fixed/first18.js, and the program of then is the one of today with two other lines.
{ const n = (list, f) => list.filter(f).length, hidden = FIRST.filter(r => r[3] <= .5), after = FIRST.filter(r => r[5] <= .5), last = rows.filter(r => r[9] <= .5), row = (words, all, land, wood) => says(`<tr><td>${words}</td><td>${all} of 300</td><td>${land}</td><td>${wood}</td></tr>`)
  assert.equal(FIRST.length, 300); assert.equal(n(FIRST, r => r[2] <= .02), 117); says('117 of 300 broke the promise about the landmark'); assert.equal(hidden.length, 72); says('72 worlds were left in which more than half of the landmark was hidden', 'In 49 of the 72 worlds, a hill stood in front'); assert.equal(n(hidden, r => r[4] === 'land'), 49)
  row('as it was', hidden.length, n(hidden, r => r[4] === 'land'), n(hidden, r => r[4] === 'wood')); row('the angle divided by 40', after.length, n(after, r => r[6] === 'land'), n(after, r => r[6] === 'wood')); row('and 11 meters free on both sides', last.length, n(last, r => r[12][0] === 'land'), n(last, r => r[12][0] === 'wood')); says(`With 11 meters, only ${last.length} worlds are left`)
  const eye = FIRST.filter(r => r[1] === 'eye'), needle = R.wonders.eye(); assert.equal(eye.length, 25); assert(eye.every(r => r[2] <= .02)); near(Math.max(...eye.map(r => r[2])), .01, .001); near(needle.high, 27.4, .1); near(needle.wide, 5.5, .1); says('in all of its 25 worlds', '27 meters high and 5.5 meters wide', 'it fills about 1%')
  // The program of then, for a few worlds. best is the best view of the landmark that any point on the roads has.
  const wider = finale.replace('Math.abs(up - 20) / 40', 'Math.abs(up - 20) / 8'), then = wider.replace('aside < 11 + 0.2 *', 'aside < 4 + 0.24 *'), between = finale.replace('aside < 11 + 0.2 *', 'aside < 4 + 0.24 *'); assert(wider !== finale && then !== wider && between !== finale)
  const w = make(then).world(11); near(w.hides('landmark').land, .95, .005); assert.deepEqual(Object.keys(w.hides('landmark')), ['land']); says("world(11).hides('landmark')          // { land: 0.95 }")
  for (const seed of [8, 63]) near(make(then).world(seed).seen('landmark'), FIRST[seed - 1][3], .06); for (const seed of [11, 24]) near(make(between).world(seed).seen('landmark'), FIRST[seed - 1][5], .06)
  const best = make(finale.replace('  const turn = Math.atan2(top.x - x', '  random.best = Math.max(...homes.paths([0, 0], 90).flatMap(({ list }) => list).filter(([x, z]) => land.floor.at(x, z) >= 1).map(([x, z]) => seen.at(x, z)))\n  const turn = Math.atan2(top.x - x')); for (const seed of hidden.filter(r => r[4] === 'land').map(r => r[0]).slice(0, 4)) { best.world(seed); assert(random.best >= .9, `${seed} ${random.best}`) } delete random.best; says('there is a point on the roads from which one sees nearly all of it')
  { const now = make(finale).world, before = make(wider).world; for (const seed of [301, 303]) { assert(now(seed).seen('landmark') > .5); assert(before(seed).seen('landmark') < .5) } says('Numbers 301 and 303 lose their landmark') }
  { const v = rows.filter(r => r[1] === 0).map(r => r[7]), low = Math.min(...v), high = Math.max(...v), first = v.filter(q => (q - low) / (high - low) < .1).length; assert(first > v.length / 2 && first < v.length * .7, `${first} of ${v.length}`); says('more than half of the worlds hang in the first column') }
  // How far does a crown of this forest reach?
  { const it = world(8), g = compile(it.part, { seed: stateOf(it.place).seed, ground: stateOf(it.place).base, only: new Set(['wood']) }); let far = 0; g.each(n => { if (n.name !== 'wood') return; for (const line of n.lines) for (const tree of line.kids) { const o = tree.matrix, walk = k => { if (k.shape) { const { position: q } = k.shape.mesh(), m = k.matrix; for (let i = 0; i < q.length; i += 3) far = Math.max(far, Math.hypot(m[0] * q[i] + m[4] * q[i + 1] + m[8] * q[i + 2] + m[12] - o[12], m[2] * q[i] + m[6] * q[i + 1] + m[10] * q[i + 2] + m[14] - o[14])) } for (const l of k.lines) for (const kid of l.kids) walk(kid) }; walk(tree) } }); near(far, 11, .7); says('reaches up to 11 meters from its stem') } }

// ---- The ten blocks: the headings in the program, the table in the text, and the sections that both of them name.
{ const number = {}; for (let c = 1; c <= 18; c++) { let k = 0; for (const [, id] of fs.readFileSync(`src/ch${c}.html`, 'utf8').matchAll(/<h2 id="([\w-]+)"[^>]*><small>#<\/small>/g)) number[id] = [c, ++k] }
  const heads = [...finale.matchAll(/\/\/ ---- (\d+)\. (.*)/g)].map(m => [m[1], m[2].replace(/ \(.*/, ''), [...m[2].matchAll(/(\d+)\.(\d+)(?: to \d+\.(\d+))?/g)].flatMap(q => q[3] ? range(+q[3] - +q[2] + 1, +q[2]).map(k => `${q[1]}.${k}`) : [`${q[1]}.${q[2]}`])]), table18 = [...section('tokeep').matchAll(/<tr><td>(\d+)\. (.*?)<\/td><td>[\s\S]*?<\/td><td>(.*?)<\/td><\/tr>/g)].map(m => [m[1], m[2], [...m[3].matchAll(/\{\{sec ([\w-]+)\}\}(?: to \{\{sec ([\w-]+)\}\})?/g)].flatMap(q => { const [c, a] = number[q[1]]; return q[2] ? range(number[q[2]][1] - a + 1, a).map(k => `${c}.${k}`) : [`${c}.${a}`] })])
  assert.equal(heads.length, 10); assert.equal(table18.length, 10); heads.forEach(([k, name, at], i) => { assert.equal(+k, i + 1); assert.equal(table18[i][0], k); assert(name.startsWith(table18[i][1].split(',')[0]), `${name} / ${table18[i][1]}`); for (const s of at) assert(table18[i][2].includes(s), `block ${k}: section ${s} is missing in the table (${table18[i][2]})`) })
  // A range of sections, such as 15.3 to 15.6, is the same in both. Chapters are revised, and then their sections move.
  { const inHeads = [...finale.matchAll(/\/\/ ---- .*/g)].flatMap(m => [...m[0].matchAll(/(\d+\.\d+) to (\d+\.\d+)/g)].map(q => `${q[1]} ${q[2]}`)), inTable = [...section('tokeep').matchAll(/\{\{sec ([\w-]+)\}\} to \{\{sec ([\w-]+)\}\}/g)].map(q => `${number[q[1]].join('.')} ${number[q[2]].join('.')}`); assert.deepEqual(inHeads, inTable) }
  near(R.ease(0, 1, .5), .5); assert.equal(R.ease(2, 1, 3), 0); assert.equal(R.ease(2, 1, 0), 1); assert.equal(Object.keys(R.wonders).length, 10) }

// ---- A world that runs. test/fixed/herds-18.js is the program as it was when its herds went hungry.
{ const early = fs.readFileSync('test/fixed/herds-18.js', 'utf8'), names = new Set(['traveler', 'fanneck', 'nightcup', 'house'])
  const herds = (program, seed) => { let part, state; new Function(...Object.keys(R), 'show', `{${program.replace(/^const chosen = \d+/m, `const chosen = ${seed}`)}\n}`)(...Object.values(R), (p, w) => { part = p; state = stateOf(w) }); const graph = compile(part, { seed: state.seed, ground: state.base, habitat: state.habitat, only: names }), s = new R.Session(graph, { height: R.reader(state.base), water: state.water }); s.warm(120)
    return graph.find('fanneck').map(({ self }) => { const wish = name => R.mindsOf(self.node)[0].mind.urges.find(q => q.name === name); return { empty: self.full < .01, far: Math.min(...s.near(self, 'nightcup').filter(c => c.self.ripe).map(c => c.far)), food: wish('food'), room: wish('room') } }) }
  const equal = early.replace('({ hunger }) => 1.4 - 1.2 * hunger', '1.4'); assert.notEqual(equal, early); const knot = herds(equal, 80), stuck = knot.filter(a => a.empty && a.far < 1.3); assert.equal(knot.length, 15); assert.equal(knot.filter(a => a.empty).length, 8); assert.equal(stuck.length, 6); says('it was eight of fifteen in world number 80', 'Six of the eight stood less than 1.3 meters away from a ripe flower')
  assert(stuck.some(a => a.food.size.toFixed(2) === '0.55' && a.room.size.toFixed(2) === '0.55')); for (const { food, room } of stuck) assert(Math.hypot(food.x + room.x, food.z + room.z) < .05, 'the two urges do not cancel each other'); says('Its urge to eat had the size 0.55, its urge for room had 0.55 too')
  assert.equal(herds(early, 16).filter(a => a.empty).length, 10); says('in world number 16, ten of fifteen had an empty stomach', 'So we tested six points around it, 4 meters away')
  const [, , code] = listings(section('tokeep')), hungry = new Function(`${code}\nreturn hungry`)(); for (const seed of [80, 16, table.TWELVE[1]]) assert.equal(hungry(world(seed)), 0, `hungry in world ${seed}`)
  // The second version tested six points, 4 meters from the middle of a meadow. In world 213, one herd then had no flower at all.
  { const from = finale.indexOf('  const around = [2, 4]'), to = finale.indexOf('    .emit(kit.fanneck()'); assert(from > 0 && to > from); const six = make(finale.slice(0, from) + `  const around = [0, 60, 120, 180, 240, 300].map(turn => polar(turn, 4))
  const grassland = sites({ spacing: 9, seed }).in(land).where(({ at }) =>
    homes.distance.at(at.x, at.z) > 9 && around.every(([a, , b]) => gentle(at.x + a, at.z + b)))
  const meadows = [17, 45, -25].map(far => grassland.near(ahead(far), 60)[0]).filter((one, i, all) => one && all.findIndex(other => other?.id === one.id) === i)
  const herd = part('herd').emit(kit.nightcup().where(({ at }) => at.road > 1.6 && gentle(at.x, at.z)), scatter(10, { radius: 5 }))
` + finale.slice(to)), w = six.world(213), cups = w.find('nightcup'), each = w.find('herd').map(h => cups.filter(c => c.path.startsWith(h.path)).length); assert(each.includes(0), String(each)); says('in world number 213 a herd stood at the edge of a pit, where not one of its ten flowers had found a place')
    // Now every herd has more flowers than animals.
    for (const seed of table.TWELVE) { const w = world(seed), cups = w.find('nightcup'); for (const h of w.find('herd')) { const n = cups.filter(c => c.path.startsWith(h.path)).length; assert(n >= 6, `world ${seed}: a herd with ${n} flowers`) } } }
  says(`none of the ${table.TWELVE.reduce((n, s) => n + world(s).count('fanneck'), 0)} animals has an empty stomach after two minutes`) }

// ---- Exercises.
{ const ex = [...section('exercises-18').matchAll(/<details><summary>(\d)\. ([\s\S]*?)<\/details>/g)].map(m => listings(m[2])); assert.equal(ex.length, 6)
  assert(.99 ** 299 <= .05 && .99 ** 298 > .05); near(.99 ** 299, .0495, 5e-5); near(.99 ** 100, .366, 5e-4); says('With `n` = 299 it is 0.0495', '0.99<sup>100</sup> = 0.366')
  const touch = s => value(`const made = judge((seed, sizes) => scene(kit.islet(seed, sizes), place().water(0))).seeds(500).sizes(${JSON.stringify({ ...sizes, ...s })})${ex[1][0]}`, 'made').made.failed.length; assert.equal(touch({}), 0); assert.equal(touch({ circle: 1.8 }), 500); near(2 * 3.4 * Math.sin(Math.PI / 5), 4, .005); near(2 * 1.8 * Math.sin(Math.PI / 5), 2.1, .05); says('2 × 3.4 × sin(36°) = 4.0 meters apart', 'they are only 2.1 meters apart')
  // With a ring, all houses move when one of them is taken away.
  { const wet = seed => q => { const { land, middle: [x, z] } = isletPlan(seed, q), n = q.houses.length; return q.houses.some((_, i) => { const [a, , b] = R.polar(360 / n * i, q.circle); return land.at(x + a, z + b) <= 0 }) }, left = isles.failed.map(s => smaller(wet(s), sizes).sizes.houses.length); assert(isles.failed.every(s => wet(s)(sizes))); assert.equal(left.filter(n => n === 1).length, 5); assert.equal(left.filter(n => n === 5).length, 2); says('With a ring, only five of them do, and two keep all five houses') }
  const { high, most, works } = value(ex[3][0].replace(/^works\.list[\s\S]*$/m, ''), 'high, most, works'); says(`They are between ${Math.min(...high).toFixed(1)} and ${most.toFixed(1)} meters high, and number ${works.list.find(r => r.values.high === most).seed} is the highest`)
  // Exercise 5: leave out every tree that stands too near to the middle of the hamlet, in the program of section 18.2.
  { const src = source('found-2').replace(/^(  const grove = .*)$/m, '$1\n    .filter(([x, , z]) => Math.hypot(x - middle[0], z - middle[1]) > circle + 1.1)').replace("  .always('no house is missing'", "  .always('no tree stands in a house', isle => isle.find('tree').every(tree => isle.find('house').every(house => Math.hypot(tree.at.x - house.at.x, tree.at.z - house.at.z) > 1.1)))\n  .always('no house is missing'"); assert.notEqual(src, source('found-2')); assert.equal(value(src, 'isles').isles.list.filter(r => r.broken.includes('no tree stands in a house')).length, 0); near(3.4 + 1.1, 4.5); says('= 4.5 meters away', '`grove.filter` can leave out the others') }
  const { kinds, plan, seen } = value(ex[5][0].replace(/^kinds\.far.*$/m, ''), 'kinds, plan, seen'), four = kinds.far(4).map(plan); for (let a = 0; a < 3; a++) for (let b = 0; b < a; b++) near(seen(four[a]).unlike(seen(four[b])), 1); assert(four.slice(0, 3).some(p => seen(p).unlike(seen(four[3])) < 1)) }

// ---- The last pages: the page of one's own, the small world, its judge, and the first page again.
{ const [page, own] = listings(section('onward')), src = source('mine-1'); assert.equal(page.trim().split('\n').length, 26); says('These 26 lines are a whole page'); for (const name of page.match(/import \{ (.*?) \}/)[1].split(', ')) assert(name in R, name)
  assert.equal(src.split('\n').filter(l => l.trim()).length, 8); says('Eight lines are enough to begin', 'A world of eight lines'); for (const l of src.trim().split('\n').slice(0, 6)) assert(page.includes(l), l); assert(page.includes("over('arch', 12, { face: 'down' })")); says('The same line stands in the page that you have saved')
  const judged = (text, seeds) => { const { world: small, land } = value(text, 'world, land'), where = place('Coral Sky').ground(land); return { land, where, world: small, judge: new Function('judge', 'scene', 'world', 'where', 'land', `${own}\nreturn mine`)(judge, scene, small, where, land).seeds(seeds) } }, higher = above => src.replace("{ face: 'down' }", `{ face: 'down', above: ${above} }`)
  const now = judged(src, 100), under = s => s.find('bulb').filter(({ at }) => at.y <= now.land.at(at.x, at.z)).length, first = scene(now.world, now.where); assert.equal(first.count('lantern'), 12); assert.equal(12 - under(first), 7); says('The program asks for twelve lanterns, and seven hang in the picture'); assert.equal(now.judge.failed.length, 97); says('97 of the hundred worlds break the promise')
  const mended = judged(higher(2.4), 1015); assert.deepEqual(mended.judge.failed, [1015]); says('With `above: 2.4` none of the hundred breaks the promise', 'Let the judge look at 2,000 worlds. Number 1015 breaks it'); assert(section('growing', 1).includes('over-3') && source('over-3').includes("face: 'down', above: 2.4"))
  // With 3 meters, it cannot happen: the longest lantern, the foot of the arch, and the highest ground below it.
  { let long = 0, top = -9; for (let s = 1; s <= 40; s++) { const w = scene(judged(higher(3), 1).world, now.where.seed(s)), h = w.find('lantern'), b = w.find('bulb'); h.forEach((q, k) => { long = Math.max(long, q.at.y - b[k].at.y) }) } for (let x = -6.5; x <= 6.5; x += .1) for (let z = -5.5; z <= -2.5; z += .1) top = Math.max(top, now.land.at(x, z)); assert(long > 2.3 && long < 2.53, long); assert(3 + now.land.at(0, -4) - 2.53 > top, `${top}`); says('a lantern can be 2.5 meters long', 'With `above: 3` no lantern is long enough') }
  const one = fs.readFileSync('src/ch1.html', 'utf8'); assert(one.includes('2,644 separate objects') && one.includes('37 lines of code') && source('shore').includes('kit.raincarrier({ size: 1.6 })')); says('a shore with 2,644 objects', 'You could read its 37 lines', '`kit.raincarrier({ size: 1.6 })`'); assert(t.trimEnd().endsWith('<p>The traveler has gone ahead.</p>\n</article>'))
  { const first = world(+finale.match(/^show\(world\((\d+)\)\)$/m)[1]).copies, said = +t.match(/The first island of section \{\{sec tokeep\}\} has more than (\d[\d,]*\d)/)[1].replace(',', ''); assert(first > said && first < said + 1500, `${first} ${said}`) }
  const wide = { mine: 59 }; for (const f of fs.readdirSync('src/demos').filter(f => /^(isles|found|least|alike|hall|plots|world|mine)-\d\.js$/.test(f))) { const most = wide[f.split('-')[0]] ?? 110; for (const [i, l] of source(f.replace('.js', '')).split('\n').entries()) assert(l.length <= most, `${f}:${i + 1} has ${l.length} letters`) } }

for (const w of [/—/, / – /, /!(?!=)[ "<]/, /isn't|doesn't|can't|won't|don't/]) { const m = t.replace(/\{\{(js|cell)[\s\S]*?\{\{\/\1\}\}/g, '').replace(/`[^`]*`/g, '').replace(/<!--[\s\S]*?-->/g, '').match(w); assert(!m, `style: ${m?.[0]} …${m && t.slice(Math.max(0, m.index - 30), m.index + 30)}`) }
assert(!/%[A-Z_]+%/.test(t), 'a number is missing'); console.log('chapter 18: all numbers hold')
