// Chapter 27: the scenes of the islet, and the worlds from the shelf. What the text says about them has to be true, and the lines that a reader sees have to be those of the islet itself.
import '../site/lib/even.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as R from '../site/lib/reverie.js'
import { islet } from '../site/lib/islet.js'
await R.compiler?.(); const names = Object.keys(R), text = f => fs.readFileSync('src/' + f, 'utf8'), own = text('ch27/own.html'), lines = text('ch27/lines.html'), why = text('ch27/why.html')
const shown = file => { let got; new Function(...names, 'show', `{${text(`demos/${file}.js`)}\n}`)(...names.map(n => R[n]), (page, place) => { got = { page, place } }); return got }
const same = (a, b, name) => { const x = a.get(name), y = b.get(name); assert.equal(x.n, y.n); for (let q = 0; q < x.v.length; q++) assert.equal(x.value(q), y.value(q), `'${name}' of the scene is another map than that of the islet, at ${x.point(q)}`) }

// #region scenes
// The whole islet is the one that the instruments ask. And its lines, one by one, say the same.
const w = islet.make(), { page } = shown('into27'), whole = page.make(); assert.deepEqual(page.lines.map(l => l.name), islet.lines.map(l => l.name)); for (const n of ['height', 'drift', 'kind']) same(whole, w, n); for (const n of ['trees', 'hut', 'landing', 'spring']) assert.deepEqual(whole.get(n).map(p => [p.x, p.z]), w.get(n).map(p => [p.x, p.z]))
const pages3 = [1, 2, 3].map(k => shown(`page27-${k}`).page), page3 = pages3[2], steps = pages3.map(p => p.make()); for (const v of steps) same(v, w, 'height'); for (const v of steps.slice(1)) for (const n of ['drift', 'brook', 'kind']) same(v, w, n); same(steps[2], w, 'shore'); same(steps[2], w, 'slope')
assert.equal(steps[0].page && Object.keys(steps[0].lines).join(), 'sea,height'); assert(steps[2].get('trees').every(t => steps[2].exact('kind', t.x, t.z) === 'wood')); assert.equal(steps[2].get('hut').length, 1)
assert.notDeepEqual(steps[2].get('hut')[0], steps[2].change({ wind: 90 }).get('hut')[0]); for (const n of ['trees', 'stones', 'hut']) assert(!steps[2].lines[n].reads.includes('wind'))          // none of the three lines speaks of the wind
assert.equal(islet.lines.length, 18); assert(lines.includes('the page of the islet has 18 lines')); { const more = islet.lines.map(l => l.name).filter(n => !page3.lines.some(l => l.name === n)); assert.deepEqual(more.sort(), ['green', 'landing', 'mushrooms', 'path', 'spring']) }
// #endregion

// #region snow
// Exercise 1: snow above six meters, and only where little falls. Seven lines of the page of section 1 are made again if the wind turns to 90, and height and brook stay.
{ const snowy = page3.map('snow', ({ height, drift }) => height > 6 && drift < 0.2).map('kind', ({ height, brook, drift, snow }) => height < 0 ? 'sea' : height < 0.6 ? 'sand' : brook < 1.6 ? 'reeds' : drift > 0.45 ? 'wood' : snow ? 'snow' : 'heath'), all = snowy.lines.map(l => l.name), first = snowy.make({}, { by: 'written' }); for (const n of all) first.get(n)
  const turned = first.change({ wind: 90 }); for (const n of all) turned.get(n); const again = turned.made.filter(n => n !== 'wind'); assert.deepEqual([...again].sort(), ['chimney', 'drift', 'hut', 'kind', 'snow', 'stones', 'trees'], `made again: ${again}`)
  const end = fs.readFileSync(new URL('../src/ch27/end.html', import.meta.url), 'utf8'); assert(end.includes('seven lines are made again: the chimney, `drift`, `snow`, `kind`, and whatever stands on it, the trees, the stones and the hut')) }
// #endregion

// #region reasons
// The border of a param, drawn on the ground, goes through the place that was asked.
const { borderOf } = await import('../site/lib/borders.js'), at = [19.4, 11.3], chain = []; for (let n = w.why('trees', at); n; n = n.because[0]) chain.push(n); const last = chain.at(-1); assert.equal(last.name, 'wind'); assert(why.includes('exactly through the place that you have asked about'))
{ const v = w.change({ wind: last.limit }), far = Math.min(...borderOf(v.get('drift'), .45, v.get('height')).flat().map(p => Math.hypot(p[0] - at[0], p[1] - at[1]))); assert(far < .5, `the border passes ${far} m away`) }
{ let two = 0, hand = 0; for (let x = -30; x <= 30; x += 3) for (let z = -30; z <= 30; z += 3) for (let n = w.why('trees', [x, z]); n; n = n.because[0]) if (n.because[0]?.together) two++; assert(two > 20, 'hardly any place needs two changes at once'); hand = w.why('chimney', [0, 0]); assert(hand.byHand && hand.value); assert.match(R.inWords(hand)[0], /somebody has put it there/) }
// #endregion

// #region hut
// In the page of the first section the hut stands in a brook, because its rule has never heard of brooks. No line of the answer speaks of one. With one word more it moves, and its landing, its spring and its path go along.
{ const says = (...l) => { for (const q of l) assert(why.includes(q), `section 4 does not say: ${q}`) }, [a, b] = [1, 2].map(k => shown(`hut27-${k}`).page.make()), [h] = a.get('hut'), [g] = b.get('hut'), [first] = steps[2].get('hut'), [now] = w.get('hut'), far = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
  assert(far(h, first) < .01 && far(g, now) < .01, 'the hut of the scene is not the one of the page'); assert.equal(a.exact('brook', h.x, h.z).toFixed(2), '0.28'); assert(b.exact('brook', g.x, g.z) > 3); assert.equal(Math.round(far(h, g)), 5); assert.deepEqual([h.score.toFixed(1), g.score.toFixed(1)], ['27.7', '22.4']); says('28 centimeters from the middle of the brook', 'the best mark, 27.7', 'has 22.4', 'five meters further on')
  const chain = a.why('hut', h), said = R.inWords(chain); assert(!said.join(' ').includes('brook')); assert.deepEqual(chain.because.map(q => q.name), ['shore', 'height', 'slope']); for (const l of said.slice(0, 2)) says('// ' + l); assert(said[2].startsWith("'shore' is 5.78. It is made from the whole map of 'height',")); says("// 'shore' is 5.78. It is made from the whole map of 'height', …")
  const next = R.inWords(b.why('hut', g))[1]; assert.equal(next, "Here 'brook' is 3.77. Below 3, another place would be better."); says(next.replace(/'(\w+)'/, '‘$1’'))
  for (const n of ['landing', 'spring', 'path']) assert(w.lines[n].reads.includes('hut')) }
// #endregion

// #region shelf
// All worlds from the shelf work, and what the text says about the crater is true.
const P = R.pages, shelf = { land: ['isle', 'ridge', 'crater', 'skerries'], cause: ['chimney', 'river', 'fog'], cover: ['woods', 'moorland', 'fungi'], people: ['hut', 'village', 'herd', 'mill'] }, made = Object.fromEntries([...Object.values(shelf).flat(), 'rain'].map(n => [n, P[n]()])); let many = 0, still = 0, lit = 0; const lamps = shown('own27-3').page.only('lanterns')
// What the two tables say about who writes what.
{ const writes = n => made[n].lines.map(l => l.name), all = (list, ...names) => { for (const n of list) for (const q of names) assert(writes(n).includes(q), `${n} does not write ${q}`) }; all(shelf.land, 'sea', 'height', 'shore', 'slope'); all(shelf.cause, 'drift'); all(['chimney', 'fog'], 'wind'); assert(!writes('river').includes('wind')); all(shelf.cover, 'kind', 'trees', 'stones'); all(shelf.people, 'path'); all(['rain'], 'water', 'brook') }
for (const n in made) assert(made[n].lines.length >= 2 && made[n].lines.length <= 6, `${n} has ${made[n].lines.length} lines`)
for (const l of shelf.land) for (const c of shelf.cause) for (const k of shelf.cover) for (const i of shelf.people) { const v = [l, 'rain', c, k, i].reduce((p, n) => p.with(made[n]), R.atlas('One').seed(4)).with(lamps).make(); for (const n in v.lines) v.get(n); many++; if (v.get('path').length > 5) still++; if (v.get('lanterns').length > 3) lit++ }
assert.equal(many, 144); assert(own.includes('4 · 3 · 3 · 4 = 144 worlds')); assert(own.includes('it goes with each of the 144 worlds') && lit > 100, `lanterns stand in ${lit} worlds`); assert(still > 100, `only ${still} worlds have a path`)
// Without a cause the page says who is missing, and of two causes the last one counts.
{ const on = (...l) => l.reduce((p, n) => p.with(made[n]), R.atlas('One').seed(142)), trees = p => p.make().get('trees').length; assert.throws(() => trees(on('isle', 'rain', 'woods')), /'kind' reads 'drift', and no line of this page writes it/); assert.equal(trees(on('isle', 'rain', 'chimney', 'river', 'woods')), trees(on('isle', 'river', 'woods'))); assert.notEqual(trees(on('isle', 'river', 'woods')), trees(on('isle', 'rain', 'chimney', 'woods')))
  const { ease } = R, both = on('isle', 'rain', 'chimney', 'woods').change('drift', ({ drift, brook }) => Math.max(drift, ease(9, 3, brook))); assert(own.includes(".change('drift', ({ drift, brook }) => Math.max(drift, ease(9, 3, brook)))")); const counts = [on('isle', 'rain', 'chimney', 'woods'), on('isle', 'river', 'woods'), both].map(trees); assert(own.includes(`${counts[0]} trees live from the wind and ${counts[1]} from the mud beside the brooks. With this line there are ${counts[2]}.`), counts.join()) }
let bare = 0; for (let s = 1; s <= 100; s++) { const v = ['crater', 'rain', 'river', 'woods', 'hut'].reduce((p, n) => p.with(made[n]), R.atlas('Bare').seed(s)).make(), none = !v.get('trees').length; if (none) bare++; assert.equal(none, !v.get('hut').length, 'a hut without a wood, or a wood without a hut') } assert(bare > 72 && bare < 88, `${bare} of 100 craters stay bare`); assert(own.includes('In about four of five such worlds'))
{ const [a, b, c] = [1, 2, 3].map(k => shown(`own27-${k}`).page), W = [a, b, c].map(p => p.make()), top = v => { const [m] = v.get('mill'); return v.exact('height', m.x, m.z) }; for (const v of W) assert(top(v) > 6 && v.get('trees').length > 20, 'the mill stands low, or there is no wood'); assert(W[2].get('lanterns').length > 8); const [m] = W[2].get('lanterns'); assert(W[2].get('path').some(p => Math.hypot(p.x - m.x, p.z - m.z) < 1.9)); assert.deepEqual(c.lines.map(l => l.name).filter(n => !b.lines.some(q => q.name === n)), ['lanterns']) }
// A cover of somebody's own: two words that no other page knows, and everything stands where its word lies.
{ const v = shown('own27-4').page.make(), K = v.get('kind'), at = p => v.exact('kind', p.x, p.z), share = w => K.v.reduce((n, k) => n + (K.words[k] === w), 0) / K.v.length; for (const w of ['garden', 'salt']) assert(share(w) > .06, `there is hardly any ${w}`); assert(v.get('trees').length > 25 && v.get('trees').every(t => at(t) === 'garden')); assert(v.get('stones').length > 6 && v.get('stones').every(t => at(t) === 'salt')); assert.equal(v.get('hut').length, 1); const g = v.get('green'); assert(g.layers.length >= 3 && g.layers.every(l => l.rows.length > 60), 'one of the plants does not grow') }
// #endregion
console.log(`chapter 27, islet: 144 worlds, ${bare} of 100 craters stay bare, ${still} worlds have a path`)
