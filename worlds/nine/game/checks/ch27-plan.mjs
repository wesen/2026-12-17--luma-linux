// Chapter 27, "How is an island laid out?": every number of the text, both printed programs, and what it says about the first island.
import '../site/lib/even.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { layout, isles, unlike, shapeOf, REGIONS } from '../site/lib/layout.js'
import { atlas } from '../site/lib/systems.js'
import { atlas as byHand } from '../site/lib/atlas.js'
const text = fs.readFileSync('src/ch27/plan.html', 'utf8'), plain = text.replace(/<[^>]+>/g, ''), says = (...words) => { for (const w of words) assert(plain.includes(w), `the text does not say: ${w}`) }, two = v => v.toFixed(2)
const [line, ...programs] = [...text.matchAll(/\{\{js\}\}\n([\s\S]*?)\{\{\/js\}\}/g)].map(m => m[1])

// ---- The first program, as it is printed, and the reason that it gives.
const family = new Function('layout', `${programs[0]}\nreturn family`)(layout), seven = family.at(7), usual = layout().at(7); assert.deepEqual(seven.places.map(p => [p.key, ...p.at]), usual.places.map(p => [p.key, ...p.at]), 'the printed sentences are the usual ones')
const told = programs[1].split('\n').filter(l => l.startsWith('// ')).map(l => l.slice(3)).join(' '); assert.equal(seven.why('moor'), told)
assert.equal(REGIONS.moor.wants.lee, -1); says('`more` is any one that is not there yet', '1.4, the sum of the three wishes'); assert.equal(Object.keys(REGIONS.forest.wants).length, 3)
for (let s = 1; s <= 60; s++) { const p = family.at(s), names = p.places.map(q => q.key); assert(names.includes('forest') && names.includes('landing') && (names.includes('fen') || names.includes(s === 1 ? 'throat' : 'terraces')), `island ${s}: ${names}`); assert(!p.necks.some(e => ['land', 'neck'].includes(e.kind) && [e.from, e.to].sort().join() === 'fen,sands'), `fen and sands touch on island ${s}`) }

// ---- Three plots of number 1. The wishes are worked out here once more, as the text does it, and also with a pencil: from the printed numbers alone one gets the printed marks.
const one = layout().at(1), at = side => one.places.find(p => p.side === side), wish = (name, facts) => { const w = REGIONS[name].wants; let got = 0, all = 0; for (const k in w) { got += w[k] * (2 * facts[k] - 1); all += Math.abs(w[k]) } return got / all }
assert.equal(at('east').key, 'forest'); assert.equal(at('west').key, 'moor')
for (const side of ['east', 'west', 'northwest']) { const f = at(side).facts, row = [f.lee, f.coast, f.near, f.high, wish('forest', f), wish('moor', f)].map(two); assert(text.includes(`<tr><td>in the ${side}</td>${row.map(v => `<td>${v}</td>`).join('')}</tr>`), `the ${side}: ${row.join(' ')}`); const [lee, coast, near, high] = row.map(Number), pencil = { lee, coast, near, high }; assert.deepEqual([two(wish('forest', pencil)), two(wish('moor', pencil))], row.slice(4), `with a pencil, the ${side} gives ${wish('forest', pencil)} and ${wish('moor', pencil)}`) }
{ const f = at('east').facts, w = REGIONS.forest.wants, [a, b, c] = [f.lee, f.coast, f.near].map(v => 2 * v - 1); assert.equal(two(a), '0.80'); assert.equal(two(b), '-0.16'); assert.equal(two(c), '0.62'); assert.deepEqual([w.lee, w.coast, w.near], [1, -.3, .1]); assert.equal(two(a * w.lee + b * w.coast + c * w.near), '0.91'); assert.equal((1 + .3 + .1).toFixed(1), '1.4'); assert(text.includes('<th>high</th>')); const { moor, yard } = REGIONS; assert.deepEqual(Object.entries(moor.wants).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).map(([k]) => k).slice(0, 2), ['lee', 'high']); assert.equal(at('northwest').key, 'yard'); assert(wish('moor', at('northwest').facts) > wish('moor', at('west').facts) && wish('yard', at('northwest').facts) > wish('yard', at('west').facts) && yard.wants.high === .5); says('although it would like the high land in the northwest better. The yard lies there', 'by the rules of chapter', '(its seed)', 'what the chimney is here'); says('becomes 0.8, the coast -0.16, and `near` 0.62', '1 · 0.8, -0.3 · -0.16 and 0.1 · 0.62', 'The sum is 0.91', 'How does the forest get 0.65?') }

// ---- The search.
assert.equal([1, 2, 3, 4, 5, 6, 7, 8].reduce((a, b) => a * b), 40320); assert.equal(one.places.filter(p => p.side).length, 8); assert(one.judged.tried / one.judged.islands / 8 < 120); says('40,320 ways', 'It does this eight times')
{ const more = layout().tries(20).at(1); assert.deepEqual(more.places.map(p => p.at), one.places.map(p => p.at)); assert.equal(more.judged.score, one.judged.score) }          // more beginnings find nothing better

// ---- The test with number 1: without the wish for high land, yard and moor change places. With it, everybody lies where he was put by hand.
{ const by = Object.fromEntries(byHand({ seed: 1 }).regions.map(r => [r.key, r.at.join()])), lies = wants => layout().region('yard', { wants, likes: {} }).at(1).places.filter(p => p.side && by[p.key] !== p.at.join()).map(p => `${p.key} in the ${p.side}`); assert.deepEqual(lies({ lee: -.6 }).sort(), ['moor in the northwest', 'yard in the west']); assert.deepEqual(lies({ lee: -.6, high: .5 }), []); assert.equal(REGIONS.yard.wants.high, .5); assert.equal(REGIONS.yard.wants.lee, -.6); says('the yard and the moor had changed places', 'With `high: 0.5` for the yard, all eight lie where we had put them by hand') }

// ---- A hundred numbers.
{ assert.equal(new Set([1, 2, 3, 4, 5, 6, 7].map(s => shapeOf(s).name)).size, 7); assert.equal(Object.keys(isles).filter(k => !['shell', 'first'].includes(k)).length, 7); says('one of seven shapes')
  const all = Array.from({ length: 100 }, (_, i) => layout().at(i + 1)); let least = 1, sum = 0; for (let i = 0; i < 100; i++) for (let j = i + 1; j < 100; j++) { const d = unlike(all[i], all[j]); least = Math.min(least, d); sum += d / 4950 } says(`disagree in ${Math.round(100 * sum)} of 100 squares, and the two that are most alike in ${Math.round(100 * least)}.`)
  for (const p of all.slice(1)) { const size = p.places.filter(q => q.slot !== undefined).map(q => q.size); assert(Math.max(...size) > 1.05 * size.sort((a, b) => a - b)[size.length >> 1], `island ${p.seed} has no region that is larger than the others`) } }

// ---- What comes from one name lies side by side on every island that is not scattered, and beside every region lies one that is different (checks/layout.mjs holds this on the finished land).
for (let s = 1; s <= 60; s++) { const p = layout().at(s); assert(p.marks.together > .999 || p.shape === 'scatter', `island ${s} (${p.shape}) tears names apart: ${p.marks.together}`) } says('unless the shape puts the sea in between')

// ---- The line of the page, as it is printed: what it reads, and what happens when the wind turns.
{ const page = new Function('atlas', 'layout', `return atlas('Another island').size(440).param('wind', 250, { min: 0, max: 360 })\n${line}\n.map('region', ({ x, z, plan }) => plan.region(x, z))`)(atlas, layout), world = page.make(), other = world.change({ wind: 70 }), spot = (w, k) => w.get('plan').places.find(p => p.key === k).at; for (const k of ['forest', 'moor']) assert(Math.hypot(spot(world, k)[0] - spot(other, k)[0], spot(world, k)[1] - spot(other, k)[1]) > 60, `${k} stays where it is`)
  assert.deepEqual(layout().reads, ['wind', 'seed']); says('It reads the wind and the number of the world'); assert.equal(world.at(...spot(world, 'moor')).region, 'moor'); assert(world.get('plan').places.every(p => world.get('plan').why(p.key).length > 15))
  const why = world.why('plan', spot(world, 'moor')).because[0]; assert.equal(why.name, 'wind'); const past = why.limit + (why.side === 'above' ? 1 : -1); assert.equal(world.change({ wind: why.limit }).at(...spot(world, 'moor')).region, 'moor'); assert.equal(world.change({ wind: past }).at(...spot(world, 'moor')).region, why.instead) }
// ---- And the island of a number is the one on which one walks (seated.js), so the wall can say so.
{ const { family: walked } = await import('../site/lib/seated.js'), told = p => JSON.stringify([p.shape, p.wind, p.shell, p.places.map(q => [q.key, q.at, q.radius]), p.wonders.map(o => [o.key, o.at]), p.necks.map(e => e.line)]); for (let s = 2; s <= 60; s++) assert.equal(told(layout().at(s)), told(walked().at(s)), `number ${s} is another island there`); says('on each of them you can walk') }
console.log('ch27-plan: fine')
