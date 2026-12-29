// The large island as a page of lines (island.js): what is made again after a change, and that it is the same as if nobody had kept anything. Reasons that come true, small pages laid over it, and lines left out.
//   node checks/island.mjs          about a minute, on a machine that has nothing else to do. quick: without the comparison with islands that are made alone
import '../site/lib/even.js'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { island, atlas } from '../site/lib/island.js'
import { chainOf } from '../site/lib/because.js'
import { stamp } from '../site/lib/stamp.js'
import { rulesOf } from '../site/lib/world-growth.js'
import { hut } from '../site/lib/pages.js'
import * as kit from '../site/lib/kit.js'
const t0 = performance.now(), told = (...a) => console.log(String(Math.round((performance.now() - t0) / 100) / 10).padStart(6), 's ', ...a)

// #region first
// These files read each other in a circle. Whichever of them is loaded first, nobody asks for something that is not there yet.
for (const f of ['atlas', 'trails', 'hidden', 'world-growth', 'because', 'streams']) execFileSync(process.execPath, ['-e', `import('${new URL(`../site/lib/${f}.js`, import.meta.url)}').catch(e => { console.error('${f}', e.message); process.exit(1) })`], { stdio: ['ignore', 'ignore', 'inherit'] })
// #endregion

// #region again
// A world as one short text.
const LISTS = ['wonders', 'regions', 'forks', 'promises', 'secrets', 'holes', 'crossings', 'murmurs', 'finds', 'hideouts', 'decks', 'start']
const plain = v => JSON.stringify(v, (k, q) => typeof q === 'function' || k === 'place' ? undefined : typeof q === 'number' ? +q.toPrecision(12) : q)
const textOf = w => { const s = stamp(); for (const n of LISTS) s.text(plain(w[n])); for (const k of ['height', 'wet', 'trail', 'region']) s.list(w.tables[k].v); for (const l of w.grown.layers) s.text(`${l.name} ${l.size}`).list(l.rows); return s.get() }
const madeBy = w => { textOf(w); return new Set(w.lines.made) }, regrown = w => Object.entries(w.grown.made).filter(([, ms]) => ms).map(([k]) => k)
const w = island({}), usual = textOf(w), REGIONS = w.places.filter(p => p.grow).map(p => p.key); told('the usual island,', w.lines.log.length, 'lines,', w.grown.layers.reduce((n, l) => n + l.rows.length / 10, 0), 'plants')
// Nothing hangs on these four but what lives, and that is made when somebody sees it.
for (const more of [{ hour: 20 }, { wind: 2 }, { giants: 0 }, { swarms: 2 }]) assert.deepEqual([...madeBy(w.change(more))], [], `${Object.keys(more)} makes something again`)
// The age of the machines changes the machines, and not one plant.
{ const v = w.change({ years: 300 }); assert.deepEqual([...madeBy(v)], ['plants']); assert.deepEqual(regrown(v), []); assert.notEqual(textOf(v), 'x') }
assert.deepEqual([...madeBy(w.change({}))], [])
const kept = {}, quick = process.argv.includes('quick')
{ const v = w.change({ growth: .7 }); assert.deepEqual([...madeBy(v)], ['plants']); assert.equal(regrown(v).length, REGIONS.length); kept.growth = [v, { growth: .7 }] }
// A wonder that is carried away leaves the plan and the rough land as they were. (Most woods as well, until the island got a history: its traces find other places all over the island as soon as something changes anywhere.)
{ const more = { wonders: { harp: [-40, 100] } }, v = w.change(more), made = madeBy(v); for (const n of ['plan', 'rough', 'rock', 'layers']) assert(!made.has(n), n); for (const n of ['marks', 'rooms', 'trails', 'ground', 'plants']) assert(made.has(n), n); const some = regrown(v); assert(some.length > 0 && some.length <= REGIONS.length, some.join()); kept.moved = [v, more]; told('the harp is carried away, and these grow again:', some.join(', ')) }
// Another sea: the plan and both mixtures stay.
{ const v = w.change({ water: 1 }), made = madeBy(v); for (const n of ['plan', 'rough', 'marks', 'rooms', 'rock']) assert(!made.has(n), n); assert(made.has('ground') && made.has('trails')); kept.sea = [v, { water: 1 }] }
told('seven changes')
// Whatever has been kept is what it would be if it were made now.
if (!quick) for (const [name, [v, more]] of Object.entries(kept)) { const text = textOf(v); island.forget(); assert.equal(textOf(island(more)), text, `${name}: something is old`) }
if (!quick) { island.forget(); assert.equal(textOf(island({})), usual); told('and all of them are the same as if they had been made alone') }
// #endregion

// #region strict
// A step that asks for something that does not stand in the brackets of its line is told so.
const says = (work, code, words = /./) => { try { work() } catch (e) { assert.equal(e.code, code, e.message); assert.match(`${e.message} ${e.hint}`, words); return } assert.fail(`no ${code}`) }
says(() => w.with({}), 'E704'); says(() => w.without('sea'), 'E733', /finds/); says(() => w.why('plamt', [0, 0]), 'E731', /Did you mean 'plant'/); says(() => w.follows('watter'), 'E705'); says(() => w.with(atlas().map('snow', ({ heigth }) => heigth > 8)).get('snow'), 'E706', /Did you mean 'height'/)
says(() => w.with(atlas().map('raise', ({ height }) => height)).get('raise'), 'E707', /wait for each other/)
// #endregion

// #region graph
{ const g = w.graph(), of = n => g.find(l => l.name === n); for (const l of g) { assert(l.says, `${l.name} does not say what it is`); assert(['land', 'ways', 'places', 'grows', 'lives'].includes(l.part)); for (const f of l.from) assert(of(f).level < l.level, `${l.name} is not above ${f}`) }
  assert(of('plants').level > of('ground').level && of('ground').from.includes('trails') && of('plants').from.includes('growth')); assert.equal(of('sea').option, 'water'); assert.equal(of('finds').many, 30)
  const sea = w.follows('water'), growth = w.follows('growth'), wind = w.follows('wind'); assert.deepEqual(growth.names, ['plants']); assert.deepEqual(wind.names, []); assert(sea.names.length > 15 && sea.ms > growth.ms)
  told(g.length, 'lines; on the water hang', sea.names.length, 'that have been made,', Math.round(sea.ms), 'ms, on growth', growth.names.length, 'with', Math.round(growth.ms), 'ms') }
// #endregion

// #region why
// Every plant would still be here if its rule were asked again. So a border that is found by changing one fact is a true one.
{ let many = 0, lost = 0; for (const key of REGIONS) { const r = rulesOf(w, key); for (const l of r.layers) for (let i = 0; i < l.rows.length; i += 70) { many++; if (!r.origin(l, i) || !r.stays(l, i, r.facts(l, i))) lost++ } } assert(lost <= 3, `${lost} of ${many} plants would not be here`); told(many, 'plants asked again,', lost, 'would not be here') }
// Reasons that somebody can try out are tried out.
const CHANGES = [{ growth: .7 }, { water: 1 }, { regions: { moor: 'sands', sands: 'moor' } }], waiting = new Map(CHANGES.map(c => [JSON.stringify(c), []])), all = w.grown.layers.filter(l => l.from); let asked = 0, step = 0, slow = 0, ends = 0
const visit = (n, seen = new Set()) => { if (!n || seen.has(n)) return; seen.add(n); assert(n.says && !/undefined|NaN|\[object/.test(`${n.says} ${n.small}`), `${n.says} ${n.small}`); if (n.change) waiting.get(JSON.stringify(n.change))?.push(n); n.because.forEach(b => visit(b, seen)) }
for (const l of all) for (let i = 0; i < l.rows.length; i += 10) if (step++ % 47 === 0) { const t = performance.now(), n = w.why(l.name, [l.rows[i], l.rows[i + 2]]); slow = Math.max(slow, performance.now() - t); asked++; visit(n); let end = n; while (end.because[0]) end = end.because[0]; if (end.kind === 'param') ends++ }
told(asked, 'plants say why they are here,', Math.round(100 * ends / asked), '% of the chains end where somebody has chosen something; the slowest took', Math.round(slow), 'ms'); assert(ends > .9 * asked)
{ let yes = 0, no = 0; for (const [key, list] of waiting) { const v = w.change(JSON.parse(key)); let wrong = 0; for (const n of list) n.then(v) ? yes++ : wrong++; no += wrong; assert(list.length > 2, `nothing to try with ${key}`); assert(wrong <= Math.max(1, .02 * list.length), `${wrong} of ${list.length} reasons are wrong with ${key}`) } told(yes, 'reasons have come true on three other islands,', no, 'have not') }
// And everything else that one can ask for.
for (const q of [['land', [-150, 10]], ['land', [68, 176]], ['water', [120, 130]], ['water', [60, 40]], ['soil', [-120, -100]], ['soil', [20, -110]], ['way', 'ring'], ['way', [140, 60]], ['wonder', 'needle'], ['wonder', 'eye'], ['region', 'moor'], ['region', [0, -80]], ['plant', [10, 165]], [[100, -120]], [[0, 230]], ...w.trails.all.map(q => ['way', q.key]), ...w.wonders.map(q => ['wonder', q.key]), ...w.reasons.map(r => ['find', r.key]), ...w.places.map(p => ['region', p.key])]) { const n = w.why(...q); assert(n, q.join()); visit(n) }
assert.equal(w.why('animal', [0, 0]), null); { const v = w.change({ wonders: { needle: [12, -48] } }), n = v.why('wonder', 'needle').because[0]; assert.equal(n.kind, 'param'); assert(n.then(w), 'the needle does not go back') }
console.log(chainOf(w.why('plant', [47.2, 118.1])).map(s => `          ${s}`).join('\n'))
// #endregion

// #region with
// Eight lines of somebody else over the large island. Its rules read the maps of the island by name, and nothing of the island is made again.
{ const page = atlas('Cairns').param('line', 22, { min: 0, max: 60 }).map('high_up', ({ height, line }) => height > line).things('cairns', kit.cairn({ stones: 5 }), ({ high_up, slope, way }) => high_up && slope < .4 && way > 2 && way < 5 ? .25 : 0, { apart: 4 }).things('last', kit.cairn(), ({ height, way }) => way > 3 ? height : 0, { best: 1 })
  const v = w.with(page), list = v.get('cairns'), h = v.tables.height.at; assert(list.length > 20); for (const p of list) assert(h(p.x, p.z) > 22, 'a cairn stands too low'); assert.deepEqual(v.lines.made.filter(n => w.lines.values.has(n)), []); assert(v.grown.layers.some(l => l.name === 'cairns' && l.rows.length === 10 * list.length)); assert.deepEqual(v.laid.few.map(q => q.line.name), ['last'])
  const more = v.change({ line: 40 }); assert(more.get('cairns').length < list.length); assert.deepEqual(more.lines.made.filter(n => !['high_up', 'cairns', 'last'].includes(n)), []); const n = v.why('cairns', [list[0].x, list[0].z]); visit(n); assert(chainOf(n).length > 2); assert.equal(v.graph().filter(l => l.part === 'yours').length, 4); const [, where] = v.scene(); assert(where); told(list.length, 'cairns of another page, and', more.get('cairns').length, 'if the line lies higher')
  // Sockets: somebody has eaten the grass of the moor. Only there it is missing, and only there anything is made again.
  const eaten = w.with(atlas('Herd').map('grazed', ({ x, z, region }) => region === 'moor' && Math.hypot(x + 150, z) < 25 ? .8 : 0)), grass = q => q.grown.layers.filter(l => l.of === 'moor' && ['herb', 'cover'].includes(l.size)).reduce((n, l) => { for (let i = 0; i < l.rows.length; i += 10) if (Math.hypot(l.rows[i] + 150, l.rows[i + 2]) < 22) n++; return n }, 0); assert(grass(eaten) < .4 * grass(w), `${grass(eaten)} of ${grass(w)}`); assert.deepEqual(regrown(eaten).filter(k => !['moor', 'whorl', 'sands', 'yard'].includes(k)), []); told('a herd has eaten:', grass(w), 'tufts, then', grass(eaten), '; grown again:', regrown(eaten).join(', '))
  // The hut of the islet finds a place on the large island as well.
  const home = w.with(hut().without('path')), [there] = home.get('hut'); assert(there && home.get('landing')[0] && h(there.x, there.z) > 1); home.scene(); visit(home.why('hut', [there.x, there.z])); told('the hut of the islet stands at', Math.round(there.x), Math.round(there.z)) }
for (const n of ['finds', 'plants']) { const v = w.without(n); v.scene(); assert.equal(n === 'finds' ? v.finds.length : v.grown.layers.length, 0) }
// #endregion
// #region asked
// Section 13 says that `rough` asks every region how high its land is, and `plants` asks it what grows there. So we listen at both places.
{ const asked = { height: new Set(), grow: new Set() }, { layOut } = await import('../site/lib/atlas.js'), listening = places => Object.assign(places.map(p => ({ ...p, height: (...at) => { asked.height.add(p.key); return p.height(...at) }, ...p.grow && { grow: (...of) => { asked.grow.add(p.key); return p.grow(...of) } } })), { chart: places.chart })
  const v = w.with(atlas('Listening').once('plan', ({ seed }) => listening(layOut({ seed })))); v.get('rough'); assert.equal(asked.height.size, 10); assert.equal(asked.grow.size, 0); v.grown; assert.equal(asked.grow.size, REGIONS.length); assert.equal(REGIONS.length, 10); told('rough has asked', asked.height.size, 'regions how high their land is, and plants', asked.grow.size, 'what grows there') }
// #endregion

told('island: ok')
