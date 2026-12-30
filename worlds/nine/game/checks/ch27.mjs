// Chapter 27: the numbers in the text of the sections on lines, order, change and reasons, and the answers of the exercises.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { atlas, inWords, ALWAYS } from '../site/lib/systems.js'
import { islet } from '../site/lib/islet.js'
const text = ['ch27.html', ...fs.readdirSync('src/ch27').map(f => 'ch27/' + f)].map(f => fs.readFileSync('src/' + f, 'utf8')).join('\n'), says = (...words) => { for (const w of words) assert(text.includes(w), `the text does not say: ${w}`) }

// #region five
// The engine in a few lines, as it is printed.
const reads = rule => String(rule).match(/\{(.*?)\}/)[1].split(',').map(name => name.trim()).filter(Boolean)
const ran = [], run = (page, name, given) => { ran.push(name); return page[name](given) }
const make = (page, known = {}, store = null) => function get(name) {
  if (name in known) return known[name]
  const given = {}; for (const n of reads(page[name])) given[n] = get(n)
  if (!store) return known[name] = run(page, name, given)
  const key = name + page[name] + JSON.stringify(given); if (!store.has(key)) store.set(key, run(page, name, given)); return known[name] = store.get(key)
}
const page = { trees: ({ wood }) => Math.round(wood / 7), wood: ({ land, drift }) => land * drift, drift: ({ wind }) => wind > 180 ? 0.5 : 0.2, land: ({}) => 1800, wind: ({}) => 250 }
assert.equal(make(page)('trees'), 129); assert.deepEqual(ran.splice(0), ['land', 'wind', 'drift', 'wood', 'trees']); assert.equal(1800 * .5, 900); assert.equal(make({ ...page, wind: ({}) => 90 })('trees'), 51); ran.length = 0
says('there are 51 trees', 'which is 129 trees', '1,800 · 0.5 = 900')
const store = new Map(), turn = wind => { const n = make({ ...page, wind: { 250: page.wind, 260: ({}) => 260, 90: ({}) => 90 }[wind] }, {}, store)('trees'); return [n, ran.splice(0).join()] }
assert.deepEqual(turn(250), [129, 'land,wind,drift,wood,trees']); assert.deepEqual(turn(260), [129, 'wind,drift']); assert.deepEqual(turn(90), [51, 'wind,drift,wood,trees']); assert.deepEqual(turn(250), [129, ''])
// #endregion

// #region outside
// A rule that uses a variable from outside has the same text for every value of it. The small store takes a wrong answer from the shelf, the library does not, unless the variable is changed later on.
{ const need = need => ({ trees: ({ wood }) => Math.round(wood / need), wood: ({}) => 900 }), shelf = new Map(); assert.deepEqual([7, 14].map(n => { ran.length = 0; return make(need(n), {}, shelf)('trees') }), [129, 129]); ran.length = 0
  const own = need => atlas('Outside').size(20, 21).param('wind', 250).map('wood', () => 900).once('trees', ({ wood }) => Math.round(wood.mean() / need)); assert.deepEqual([7, 14].map(n => own(n).make().get('trees')), [129, 64])
  let later = 7; const page = atlas('Later').size(20, 21).param('wind', 250).map('wood', () => 900).once('trees', ({ wood }) => Math.round(wood.mean() / later)), w = page.make(); assert.equal(w.get('trees'), 129); later = 14; assert.equal(w.change({ wind: 90 }).get('trees'), 129); says('two rules with the same text never share an answer', 'you have changed `need` later on') }
// #endregion

// #region spots
// For how many places is a rule for things asked? What does it get when it reads things? And what if two lines have the same name?
{ const yes = how => atlas('Yes').size(80, 128).seed(142).things('all', null, () => true, how).make().get('all').length, squares = (80 / 3) ** 2; assert(Math.abs(yes() - squares) < .04 * squares, yes()); assert(yes({ apart: 5 }) < yes() / 2); says('at one spot in every square of three by three meters', '`{ apart: 5 }` makes these squares larger')
  const w = islet.once('probe', ({ trees, height }) => [Array.isArray(trees), height.constructor.name]).map('near', ({ trees }) => trees.near(4)).map('far', ({ trees }) => trees.far).make(), T = w.get('trees'), [x, z] = [10, 4], d = T.map(t => Math.hypot(t.x - x, t.z - z)); assert.deepEqual(w.get('probe'), [true, 'Table']); assert.equal(w.exact('near', x, z), d.filter(v => v <= 4).length); assert(w.exact('near', x, z) > 1); assert(Math.abs(w.exact('far', x, z) - Math.min(...d)) < 1e-9)
  assert.equal(atlas('Two').size(20, 21).map('height', () => 1).map('height', () => 2).make().get('height').mean(), 2); says('it takes the place of the first', 'of two lines with the same name, the last one counts')
  assert.equal(atlas('Hand').size(80, 128).things('stone', null, [[12, -4]]).make().get('stone').length, 1) }
// The names that are always there.
assert.deepEqual(ALWAYS, ['x', 'z', 'noise', 'rng', 'seed', 'size']); says('`size` is how wide the world is, and `seed` is its number')
// Raise the sea as far as it goes.
{ const land = sea => islet.make({ sea }).get('height').share(h => h >= 0), { how } = islet.lines.find(l => l.name === 'sea'); assert.equal(how.max, 3); const gone = 1 - land(3) / land(0); assert(gone > .22 && gone < .29, gone); says('a quarter of the land is under water') }
// #endregion

// #region degree
// One degree of wind, in the page and in the playground.
{ const w = islet.make(); assert.equal(w.get('trees').length, 94); assert.equal(w.change({ wind: 251 }).get('trees').length, 95); says('One degree more, and the wood has one tree more')
  const page = islet.without('green'), names = page.lines.map(l => l.name), all = w => { for (const n of names) w.get(n); return w }, first = all(page.make({}, { by: 'written' })); assert.equal(names.length, 17)
  for (const wind of [251, 249]) { const v = all(first.change({ wind })), made = v.log.filter(l => l.made); assert.equal(made.length, 7, `${wind}: ${v.made}`); assert.deepEqual(made.filter(l => l.same).map(l => l.name).sort(), ['hut', 'stones']) }
  const hut = wind => first.change({ wind }).get('hut')[0], at = hut(250), moves = way => { for (let d = 1; d < 180; d++) { const h = hut((250 + way * d + 360) % 360); if (!h || Math.hypot(h.x - at.x, h.z - at.z) > .01) return d } }; assert.deepEqual([moves(1), moves(-1)], [22, 28]); says('of the 17 lines, seven run again, and two of these come out as before, the stones and the hut', 'until the wind has turned by 22 degrees, or by 28 to the other side') }
// #endregion

assert.equal(14 * 13, 182); says('Among fourteen things there are 182 pairs')

// #region tree
// The tree at the edge of the wood.
{ const w = islet.make(), at = [19.4, 11.3], t = w.get('trees').find(p => Math.hypot(p.x - at[0], p.z - at[1]) < .1); assert(t, 'the tree of the text is not there any more')
  assert.equal(w.exact('height', ...at).toFixed(1), '6.8'); assert.equal(w.exact('brook', ...at).toFixed(1), '5.9'); assert.equal(w.exact('drift', ...at).toFixed(2), '0.52'); assert.equal(w.exact('kind', ...at), 'wood')
  const of = Object.fromEntries(w.why('kind', at).because.map(b => [b.name, b])), places = n => Math.round(100 * of[n].far); assert.deepEqual([of.height.limit.toFixed(1), of.brook.limit.toFixed(1), of.drift.limit.toFixed(2)], ['0.6', '1.6', '0.45']); assert.deepEqual([places('height'), places('brook'), places('drift')], [24, 18, 3])
  const lines = inWords(w.why('trees', at)); for (const l of lines) says('// ' + l); let n = w.why('trees', t); while (n.because[0]) n = n.because[0]; assert.equal(n.name, 'wind'); assert.equal(Math.round(n.limit), 244); assert.equal(n.side, 'below')
  const v = w.change({ wind: 243 }), still = new Set(v.get('trees').map(p => p.id)); assert(!still.has(t.id)); const inside = w.get('trees').filter(p => p !== t && w.exact('drift', p.x, p.z) > .6); assert(inside.length > 20 && inside.every(p => still.has(p.id)), 'the trees further in fall, too')
  says('above 0.6'.length ? 'below 0.6 it would be sand' : '', 'nearer than 1.6 meters', 'less than 244', 'turn the wind to 243', 'x 19.4 and z 11.3', 'is 6.8 meters', 'is 5.9 meters away', 'For the height it is 24, for the brook 18, for the drift 3') }
// #endregion

// #region exercises
{ const snowy = islet.map('snow', ({ height, drift }) => height > 6 && drift < 0.2).map('kind', ({ height, brook, drift, snow }) => height < 0 ? 'sea' : height < 0.6 ? 'sand' : brook < 1.6 ? 'reeds' : drift > 0.45 ? 'wood' : snow ? 'snow' : 'heath'), w = snowy.make({}, { by: 'written' }); assert(w.get('snow').share(1) > .01); w.get('trees')
  const v = w.change({ wind: 90 }); v.get('trees'); assert.deepEqual(v.made, ['drift', 'snow', 'kind', 'trees']) }
{ const hungry = islet.param('hunger', 0.45, { min: 0.1, max: 0.9 }).map('kind', ({ height, brook, drift, hunger }) => height < 0 ? 'sea' : height < 0.6 ? 'sand' : brook < 1.6 ? 'reeds' : drift > hunger ? 'wood' : 'heath'), w = hungry.make(), b = w.why('kind', [19.4, 11.3]).because.map(q => q.name); assert.deepEqual(b.slice(0, 2), ['drift', 'hunger'], b.join()); says('`hunger` is the second one now', 'Above 0.52 it would be heath here') }
{ const reasons = (page, name, get = make(page)) => { const given = {}; for (const n of reads(page[name])) given[n] = get(n); return reads(page[name]).filter(n => page[name]({ ...given, [n]: 0 }) !== get(name)) }; assert.deepEqual(reasons(page, 'wood'), ['land', 'drift']); assert.deepEqual(reasons({ ...page, wood: ({ land, drift }) => Math.max(900, land * drift) }, 'wood'), []) }
{ const wood = atlas('Circle').size(40, 41).map('soil', ({ before: { soil, trees } }) => soil + (trees.near(4) ? 0.02 : -0.01), { first: ({ noise }) => noise(9) }).things('trees', null, ({ soil }) => soil > 0.5, { apart: 3 }), n = y => wood.make().after(y).get('trees').length; says(`${n(40)}, and ${n(0)} in the first year`) }
{ const slope = atlas('Slope').map('height', ({ x, noise }) => 3 * noise(20) - 1 - x / 30), w = islet.with(slope).make(); assert(w.get('trees').length > 5); assert(w.get('kind').share('sea') < .9) }
// #endregion
const open = [...text.matchAll(/\[\[(?![-\d])([^\]]{0,70})/g)].map(m => m[1]); console.log(`chapter 27: every number holds${open.length ? `, and ${open.length} gaps are open` : ''}`)
