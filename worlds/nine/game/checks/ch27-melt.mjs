// Chapter 27, section "What does the compiler make of it?": a melted page is the same world as the page that somebody has written, and the numbers of the text are true.
// The times of the text come from checks/measured27.json (test/measure27.mjs writes them). Everything else is worked out here.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import '../site/lib/melt.js'
import { atlas, downhill, farFrom, Table } from '../site/lib/systems.js'
import { typeIn } from '../site/lib/melt.js'
import { boxesOf } from '../site/lib/kernel.js'
import { ruleOf, writtenOf } from '../site/lib/ruleof.js'
import { ease, told } from '../site/lib/core.js'
import { islet } from '../site/lib/islet.js'
const text = fs.readFileSync('src/ch27/melt.html', 'utf8'), says = (...words) => { for (const w of words) assert(text.includes(w), `the text does not say: ${w}`) }, fails = (f, code, words) => assert.throws(f, e => { assert.equal(e.code, code, e.message); assert.match(`${e.message} ${e.hint}`, words); return true })
const nine = islet.only('sea', 'height', 'water', 'brook', 'wind', 'drift', 'kind', 'trees', 'mushrooms'), PLACES = l => l.map(p => `${p.id} ${p.x} ${p.z} ${p.turn} ${p.size}`).join('|')

// #region same
// The same world in all three ways. In JavaScript every number is the same to its last digit. Four at a time, numbers have seven digits, so a height may differ by some millionths of a meter, but no word does, and no thing stands anywhere else.
const lines = page => page.lines.filter(l => l.kind === 'map' || l.kind === 'things'), compare = (page, chosen, what) => {
  const [w, js, four] = ['written', 'js', 'four'].map(by => page.make(chosen, { by }))
  for (const { name, kind } of lines(page)) {
    const a = w.get(name), b = js.get(name), c = four.get(name)
    if (kind === 'things') { assert.equal(PLACES(b), PLACES(a), `${what}: ${name} stands somewhere else (js)`); assert.equal(PLACES(c), PLACES(a), `${what}: ${name} stands somewhere else (four)`); continue }
    for (let q = 0; q < a.v.length; q++) { assert(b.value(q) === a.value(q), `${what}: ${name} is ${b.value(q)} and not ${a.value(q)}`); if (a.words ? c.value(q) !== a.value(q) : !(Math.abs(c.v[q] - a.v[q]) < 2e-5 * Math.max(1, Math.abs(a.v[q])))) assert.fail(`${what}: ${name} is ${c.value(q)} and not ${a.value(q)} four at a time`) }
  }
}
compare(islet, {}, 'the islet'); for (const [seed, chosen] of [[7, { wind: 90 }], [31, { sea: 1.4 }], [142, { wind: 12, sea: -.5 }]]) compare(islet.seed(seed), chosen, `world ${seed}`)
// #endregion

// #region again
// Every melted rule goes back into the page as the text that people see. Then the page is worked out as it is written, and it is the same world.
{ const w = islet.make(), plain = islet.make({}, { by: 'written' }); let many = 0
  for (const own of Object.values(w.asked)) {
    if (!own.melts?.length) continue; many++; const rule = new Function('ease', `return ${ruleOf(w, own.name).text}`)(ease), line = islet.lines.find(l => l.name === own.name), how = Object.fromEntries(Object.entries(line.how).filter(([k, v]) => ['apart', 'best', 'size', 'turn'].includes(k) && v !== null))
    const again = islet.with(line.kind === 'map' ? atlas('One').map(own.name, rule) : atlas('One').things(own.name, line.how.what, rule, how)).make({}, { by: 'written' }), a = plain.get(own.name), b = again.get(own.name)
    if (line.kind === 'things') assert.equal(PLACES(b), PLACES(a), `${own.name}, written as its melted rule, stands somewhere else`); else for (let q = 0; q < a.v.length; q++) assert.equal(b.value(q), a.value(q))
  }
  assert.equal(many, 7); says('not one tree would stand anywhere else: a test that belongs to this book has tried it') }
// #endregion

// #region chance
// Nobody can try every page (section 21.11). So chance writes some, and each of them gives the same world in all three ways. node test/chance27.mjs 1 1000 does it with a thousand.
{ const { chance } = await import('../test/chance27.mjs'), all = chance(1, 40); assert.equal(all.bad, 0, all.says); assert(all.compared > 400 && all.melted > 150, all.says)
  const { pages, bad, places, all: many } = JSON.parse(fs.readFileSync('checks/chance27.json')); assert.equal(pages, 1000); assert.equal(bad, 0); assert(places / many < .001); says('So chance has written a thousand of them, and each gave the same world, melted or not') }
// #endregion

// #region plan
// Who keeps a table, and who is melted into whom?
{ const { plan } = islet.make(); assert.deepEqual([...plan.keep].sort(), ['height', 'kind', 'slope', 'water']); assert(plan.looked.height.includes('water')); assert.deepEqual(plan.written, {}); assert.deepEqual(plan.lines.kind.melts, ['drift']); assert.deepEqual([...plan.lines.trees.melts].sort(), ['drift', 'height', 'kind'])
  const w = nine.make(); for (const n of ['kind', 'trees', 'mushrooms']) w.get(n); assert(!w.made.includes('drift'), 'somebody has made a table of drift'); assert.deepEqual(w.log.find(l => l.name === 'kind').melted, ['drift'])
  // A program that is asked again after a change: only what hangs on the wind.
  const v = w.change({ wind: 251 }); for (const n of ['kind', 'trees', 'mushrooms']) v.get(n); assert.deepEqual(v.made, ['kind', 'trees', 'mushrooms']); const back = v.change({ wind: 250 }); for (const n of ['kind', 'trees', 'mushrooms']) back.get(n); assert.deepEqual(back.made, []) }
// What the text prints for the trees is what runs for them. … stands for something that is left out there.
{ const all = ruleOf(nine.make(), 'trees').text.split('\n'), block = text.match(/\{\{js\}\}\n([\s\S]*?)\{\{\/js\}\}/)[1].trimEnd().split('\n'); assert.equal(block.length, all.length)
  block.forEach((l, i) => { const [a, b = ''] = l.split('…'); assert(l.includes('…') ? all[i].startsWith(a) && all[i].endsWith(b) : all[i] === l, `the text prints\n${l}\nand what runs is\n${all[i]}`) }); assert(!all.join().includes("'wood'")); assert(all.at(-2).includes('height >= 0.6') && !all.at(-2).includes('height >= 0 ')) }
// What cannot be read is done as it is written, and the plan says why.
{ const page = atlas('Dark').size(20, 21).param('wind', 90).map('a', ({ x }) => x / 10).map('b', ({ a }) => 2 * a).map('dice', ({ rng, b }) => b + rng()).map('far', ({ b }) => b * TAU).map('c', ({ b, dice }) => b + dice), w = page.make(); let TAU_ = 6
  const TAU = TAU_; assert.match(w.plan.written.dice.why, /random/); assert.match(w.plan.written.far.why, /TAU/); assert(!('c' in w.plan.written)); assert.deepEqual([...w.plan.keep].sort(), ['b']); const [p, q] = [w, page.make({}, { by: 'written' })].map(w => w.get('far')); assert.deepEqual([...p.v], [...q.v])
  const fine = page.map('far', told(({ b }) => b * TAU, { TAU })).make(); assert(!('far' in fine.plan.written)); assert.deepEqual([...fine.get('far').v], [...q.v]) }
// #endregion

// #region answers
// A melted rule without an answer. Where somebody needs it, all three ways say so, and with the words of the written page.
{ const hole = atlas('Hole').size(20, 21).map('lost', ({ x, z }) => (x - 3) / (x - 3) + z).map('seen', ({ lost }) => lost > 2 ? 1 : 0); for (const by of ['written', 'js', 'four']) fails(() => hole.make({}, { by }).get('seen'), 'E711', /'lost' is NaN at x 3/)
  // Where nobody asks for it, the quick programs skip it, and the rest of the world is the same.
  const land = atlas('Land').size(64, 65).map('height', ({ x }) => x).map('wild', ({ x, z, noise }) => Math.sqrt(x + 20) + noise(3) * noise(5) * noise(7) + Math.sin(z)).map('kind', ({ height, wild }) => height < 0 ? 'sea' : wild > 5.2 ? 'wood' : 'heath'), kinds = land.make().get('kind'); let k = 0
  for (let q = 0; q < kinds.v.length; q++) { const [x, z] = kinds.point(q); if (x < 0) { assert.equal(kinds.value(q), 'sea'); continue } k++; assert.equal(kinds.value(q), land.make().exact('wild', x, z) > 5.2 ? 'wood' : 'heath') } assert.equal(k, 33 * 65) }
// #endregion

// #region card
// The ground asks the rule. Its program gets three numbers and two tables, and works through some 160 boxes for each pixel.
{ const w = nine.make(), card = w.card('kind'), steps = boxesOf(card.program.opened).filter(v => !['number', 'input', 'truth'].includes(v.kind)).length; assert.deepEqual(card.from, ['height', 'brook']); assert.equal(Object.keys(card.numbers).length, 3); assert.equal(Math.round(steps / 10) * 10, 160); assert.deepEqual(card.words, ['sea', 'sand', 'reeds', 'wood', 'heath'])
  says('needs three numbers and the tables of `height` and `brook`', 'some 160 small steps'); const before = card.numbers.page_wind, tables = card.tables; card.follow(w.change({ wind: 200 })); assert.deepEqual([before, card.numbers.page_wind], [250, 200]); assert(card.tables.every((t, i) => t === tables[i]), 'a turn of the wind has sent a table to the card')
  const moving = w.card('kind', { wind: ({ t }) => 250 + 9 * t }); assert.equal(moving.moving.length, 1); assert.equal(moving.moving[0][1]({ t: 2 }), 268); assert.equal(360 / 9, 40); fails(() => w.card('kind', { height: () => 1 }), 'E715', /Only a param/); fails(() => w.card('trees'), 'E715', /made by \.things/)
  assert.match(nine.map('near', ({ trees }) => trees.near(4)).make().card('near').why, /lists stay with the processor/); assert.equal(Math.round(100 * w.get('kind').cell), 63); says('63 centimeters apart', 'steps of 63 centimeters'); assert(fs.readFileSync('src/demos/border27-3.js', 'utf8').includes('once around in 40 seconds')) }
// #endregion

// #region numbers
{ const w = nine.make(), p = [...w.plan.programs.values()].flat(); for (const n of ['kind', 'trees']) w.get(n); const kind = [...w.plan.programs.values()].flat().find(p => p.name === 'kind' && p.where === 'grid'), { length } = Object.values(kind.fast)[0].bytes; says(`${length.toLocaleString('en-US')} of them for \`kind\``); void p
  assert.equal(128 ** 2, 16384); assert.equal(641 ** 2, 410881); assert.equal(nine.lines.length, 9); says('16,384 places', '410,881 places', 'nine lines'); assert.equal(Math.round(1000 / 60), 17); says('17 milliseconds') }
// The times. Each of them was the shortest of many runs, on the machine on which the book was written.
{ const { turn } = JSON.parse(fs.readFileSync('checks/measured27.json')), said = v => v >= 9.95 ? v.toFixed(0) : v.toFixed(1), row = (name, by) => says(`<tr><td>${name}</td><td>${said(turn[80][by])} ms</td><td>${said(turn[400][by])} ms</td></tr>`); row('as written', 'written'); row('melted', 'js'); row('melted, four places at a time', 'four')
says(`takes as long as ${Math.round(turn[400].written * 60 / 1000)} pictures`); assert(turn[80].four < 1); assert(turn[400].four < 1000 / 60, 'the wide world takes longer than a picture') }
// Is it still true today? The machine may be busy, so this asks for much less than the table says.
{ const page = nine.size(200, 321), best = by => { let w = page.make({}, { by }), t = Infinity; w.get('kind'); for (let k = 1; k < 5; k++) { const v = w.change({ wind: 250 + k }), from = performance.now(); v.get('kind'); t = Math.min(t, performance.now() - from); w = v } return t }, written = best('written'), four = best('four'); assert(written > 4 * four, `as written ${written.toFixed(1)} ms, four at a time ${four.toFixed(1)} ms`) }
// #endregion

// With the compiler, everything that the other sections say about pages still holds.
await import('./ch27-why.mjs')
console.log('chapter 27, compiler: ok')
void Table, void typeIn, void writtenOf, void downhill, void farFrom
