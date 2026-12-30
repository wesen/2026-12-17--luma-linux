// The numbers and claims of chapter 27 in the sections on the past and on names: the small engine, the history of the islet, what it hangs on, the histories of the large island, the names, and how they wear.
// node checks/ch27-past.mjs          HISTORIES=100 counts more of the large island
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { R, source } from './run.mjs'
import { page } from '../site/plays/names27.js'
import { events } from '../site/lib/settlers.js'
import { hangsOn } from '../site/lib/hangson.js'
import { wear } from '../site/lib/names.js'
import { land } from '../site/lib/land27.js'
import { saga, effects } from '../site/lib/saga.js'
import { chalk } from '../site/lib/chalk.js'
import { RULES } from '../site/lib/sagarules.js'
import { TRUTHS } from '../site/lib/sagatruths.js'
const past = fs.readFileSync('src/ch27/past.html', 'utf8'), names = fs.readFileSync('src/ch27/names.html', 'utf8'), bare = t => t.replace(/<[^>]+>/g, ''), says = (t, ...words) => { for (const w of words) assert(bare(t).includes(w), `the text does not say: ${w}`) }, near = (a, b, e, what) => assert(Math.abs(a - b) <= e, `${what}: ${a}, not ${b}`)
const cell = (t, id) => t.match(new RegExp(`\\{\\{cell id="${id}"\\}\\}\\n([\\s\\S]*?)\\n--- `))[1]

// ---- The small engine
{ const code = cell(past, 'past-cell').replace(/\npast\.guest\n[\s\S]*$/, ''), { tell, events: list, past: p } = new Function(`${code}; return { tell, events, past }`)()
  assert.deepEqual(Object.entries(p).map(([n, e]) => [n, e.year]), [['lands', 1], ['fire', 2], ['guest', 3], ['hunger', 4], ['parting', 5], ['lamp', 6]]); assert.deepEqual(p.guest.because, ['fire', 'landing']); assert.deepEqual(p.hunger.because, ['guest', 'feeds']); assert.deepEqual(p.lamp.because, ['parting'])
  assert.equal(tell(list, { landing: true, feeds: 2.1 }).lamp, undefined); says(past, 'Write 2.1 for `feeds`, and nobody lights a lamp', 'The hunger has two of them') }

// ---- The history of the islet: the same in the demo and in the library, and as the table says it.
const world = page.make(), p = world.get('past'), rows = [...past.matchAll(/<tr><td>(\d+)<\/td><td>([^<]+)<\/td><td>([^\n]*?)<\/td><\/tr>/g)].filter(m => m[3].includes('`')).map(m => [+m[1], m[2], [...m[3].matchAll(/`(\w+)`/g)].map(q => q[1])])
assert.equal(world.get('feeds'), 1.66); says(past, 'the answer is 1.66', '1.66 people'); assert.deepEqual(p.events.map(e => [e.year, e.says, e.because]), rows)
{ const code = source('past27-1'), list = code.slice(code.indexOf('const events = ['), code.indexOf('\n]\n')), lib = fs.readFileSync('site/lib/settlers.js', 'utf8'); assert.equal(list, lib.slice(lib.indexOf('export const events = [') + 7, lib.indexOf('\n]\n')), 'the events of the demo are not those of the library'); assert.equal(events.length, 10); says(past, 'Ten events, and what each of them needs') }
assert.deepEqual(p.left.map(q => `${q.line.name} ${q.list.length}`), ['lands 1', 'builds 4', 'fire 1', 'bench 1', 'lamp 1']); assert.equal(p.paths.length, 1); says(past, 'some stumps, a trail to a bench for two, a boat, and a lamp')
// Every cause is one: without it the rule says no. And whatever is no cause makes no difference alone.
for (const e of p.events) for (const c of e.because) assert(p[c] ? p[c].year < e.year : c in world.lines, `${c} is no cause of ${e.name}`)

// ---- The chain of reasons, as it is printed, to its end. Every border in it is one: just before it the history is the same, and from it on this event is missing.
const after = (code, t = past) => { const i = t.indexOf(code + '\n'); assert(i > 0, `the text does not show ${code}`); return t.slice(i + code.length + 1, t.indexOf('{{/js}}', i)).trim().split('\n').map(l => l.replace(/^\/\/ /, '')) }
assert.deepEqual(R.inWords(world.why('past', { of: 'lamp' })), after("inWords(world.why('past', { of: 'lamp' }))"))
for (const e of p.events) for (const [r, { limit, side, on }] of Object.entries(e.borders)) { const with_ = v => !!page.once(r, () => v).make().get('past')[e.name], way = side === 'above' ? 1 : -1; assert(with_(limit - way * .001) && !with_(limit + way * .001) && with_(limit) === !on, `${e.name} does not change at ${r} = ${limit}`) }
assert.deepEqual(p.events.filter(e => e.borders.feeds).map(e => [e.name, e.borders.feeds.limit, e.borders.feeds.side, e.borders.feeds.on]), [['fire', 1, 'below', false], ['hunger', 2, 'above', true]])
// A chain that begins at a line of things goes on at its place, as in section 4, and one that ends at a param says that somebody has chosen it.
assert(R.inWords(world.why('past', { of: 'lands' })).at(-1).endsWith('because somebody has chosen it.')); { const w = R.atlas('A').param('sea', 1, { min: 0, max: 3 }).map('height', ({ x, sea }) => 4 - Math.abs(x) / 4 - sea).once('past', R.saga([R.event('flood', ({ sea }) => sea > .5)])).make(); assert.deepEqual(R.inWords(w.why('past', { of: 'flood' })).slice(1), ["Because 'sea' is 1. With 0.5 or less, this would not have happened. Somebody has chosen it."]) }

// ---- What the lamp hangs on
{ const question = w => !!w.get('past').lamp, told = after('hangsOn(world, w => !!w.get(\'past\').lamp)').map(l => new Function(`return (${l})`)()), two = v => v === null ? null : +v.toFixed(2); assert.deepEqual(hangsOn(world, question).map(({ param, is, below, above }) => ({ param, is, below: two(below), above: two(above) })), told)
  const b = hangsOn(world, question, { of: ['breath'], steps: 16, exact: 9 })[0]; near(b.above, 1.33, .005, 'above this breath there is no lamp'); near(b.below, .45, .008, 'below this breath nobody has ever landed')
  says(past, 'No wind helps, and no sea. The breath does', 'a third more', 'below 0.45 there is no wood', 'pull `breath` slowly above 1.33', 'pull it below 0.45')
  const more = world.change({ breath: 1.5 }).get('past'), less = world.change({ breath: .2 }).get('past'); assert(more.garden && !more.lamp && !more.hunger); assert.equal(more.left.find(q => q.line.name === 'garden').list.length, 6); assert(!less.events.length && !less.left.length && !world.change({ breath: .44 }).get('trees').length && world.change({ breath: .47 }).get('past').lamp, 'without a wood nobody lands') }
// The same page with the same number always tells the same, and a change of the wind does not touch a history that does not hang on it more than the places.
assert.deepEqual(page.make().get('past').told, p.told)

// ---- The same small page in 36 worlds from the shelf (pages.js)
if (R.pages.ridge) {
  const P = R.pages, ends = { lamp: 0, garden: 0, empty: 0, nobody: 0 }; for (const land of ['isle', 'ridge', 'crater', 'skerries']) for (const cause of ['chimney', 'river', 'fog']) for (const cover of ['woods', 'moorland', 'fungi']) {
    let w = R.atlas('A world').seed(142); for (const q of [P[land](), ...cause === 'river' ? [] : [P.rain()], P[cause](), P[cover](), P.hut(), P.food(), P.settlers()]) w = w.with(q); const p = w.make().get('past'); ends[p.lamp ? 'lamp' : p.garden ? 'garden' : p.empty ? 'empty' : p.lands ? 'other' : 'nobody']++ }
  assert.deepEqual(ends, { lamp: 17, garden: 3, empty: 6, nobody: 10 }); says(past, 'four lands, three causes and three covers, which makes 36 worlds', 'In 17 a lamp burns', 'In 3 the two have stayed together, in 6 there is an empty hut, and in 10 nobody')
} else console.log('the shelf with other lands is not here yet, so the 36 worlds are not counted')

// ---- The large island
{ assert.equal(RULES.length, 45); assert.equal(Object.keys(TRUTHS).length, 8); says(past, 'their history comes from 45 such rules', 'There are eight answers', 'comes back every 211 years')
  const n = +(process.env.HISTORIES ?? 14), all = Array.from({ length: n }, (_, k) => saga(land, { seed: k + 2 })), long = h => { const l = []; for (const e of h.events) l[e.id] = 1 + Math.max(0, ...e.because.map(c => l[c] ?? 0)); return Math.max(...l) }, mean = f => all.reduce((s, h) => s + f(h), 0) / n
  near(mean(h => h.events.length), 33, 1.6, 'events'); near(mean(long), 21, 1.6, 'follow from each other'); says(past, 'about 33 events, and 21 of them follow from each other'); for (const h of all) { const s = h.events.filter(e => e.secret); assert.equal(s.length, 1); assert(!h.traces.some(t => t.event === s[0].id), 'the secret has left a trace'); assert(effects(h.events, s[0].id).size > 1) }
  const usual = saga(land, { seed: 7 }), door = usual.events.find(e => e.says.includes('there was a door in the hedge')); assert(door && door.because.some(c => usual.events[c].secret), 'the door in the hedge does not come from the secret'); says(past, 'there is a door in a hedge on the next morning')
  { const lamp = usual.events.find(e => e.year === 66); assert(lamp.says.includes('put a lamp into its window') && lamp.says.includes('has not gone out since then'), lamp.says); const back = new Set([lamp.id]); for (const e of [...usual.events].reverse()) if (back.has(e.id)) e.because.forEach(c => back.add(c)); assert(usual.events.some(e => e.kind === 'lost' && back.has(e.id)), 'the lamp was not lit for whoever went into the shell'); says(past, 'go back from the lamp of the year 66') }
  const gift = seed => { const h = saga(land, { seed }), g = h.events.find(e => e.kind === 'gift'); return [h, g] }
  for (const [seed, truth, words] of [[40, 'built', 'cut it into ladders, as long as a hand, and hung them on the shell. In the morning every one of them had been used'], [41, 'egg', 'stretched it between four poles below the highest hole, in case somebody should fall out'], [49, 'sleeper', 'hung it between two trees, and from then on their smallest children slept in it']]) { const [h, g] = gift(seed); assert.equal(h.truth, truth); assert(g.says.includes('a net as fine as hair') && g.says.includes(words), `number ${seed}: ${g.says}`); assert(past.includes(`<tr><td>${seed}</td>`)) }
  { const [h, g] = gift(49), s = h.events.find(e => e.kind === 'stirs'); assert(s.because.includes(g.id)); assert.equal(s.year - g.year, 20); assert(s.says.includes('did not wake up')); says(past, 'Twenty years later') } }

// ---- The drawing, and how both read it
{ const s = [['giant', 'asleep'], 'below', ['shell', 'breath']], c = chalk(s), both = [c.ours, c.theirs]; assert(past.includes("`[['giant', 'asleep'], 'below', ['shell', 'breath']]`")); says(past, ...both) }

// ---- The names
{ const list = world.get('names').list, find = n => list.find(q => q.name === n), of = (n, year) => { const q = find(n); assert(q, `nothing is called ${n}`); assert.equal(q.year, year); return q }
  for (const [, year, name] of names.matchAll(/^\/\/ year +(\d+) +([A-Z]\w+ [A-Z]\w+)/gm)) of(name, +year); assert(find('Lee Point').share < .01 && find('Lee Point').at[0] > 25); assert.equal(find('Fire Hill').from, 'fire'); assert.equal(find('Farewell Point').from, 'parting')
  const rock = find('Farewell Point').at, other = world.change({ breath: 1.5 }).get('names').list.find(q => Math.hypot(q.at[0] - rock[0], q.at[1] - rock[1]) < 1); assert.equal(other.name, 'Low Point'); says(names, 'the same rock is called Low Point')
  const turned = world.change({ wind: 90 }).get('names').list.map(q => q.name); assert(list.filter(q => !turned.includes(q.name)).length >= 5, 'another wind gives nearly the same names'); assert.equal(world.change({ sea: 0 }).get('names').list.length, list.length) }
// The exercise in src/ch27/end.html: somebody comes back, and cannot stay.
{ const end = fs.readFileSync('src/ch27/end.html', 'utf8'), more = end.slice(end.indexOf('<b>Somebody comes back.</b>')), code = more.match(/\{\{js\}\}([\s\S]*?)\{\{\/js\}\}/)[1], back = new Function(...Object.keys(R), `return (${code.trim()})`)(...Object.values(R)), told = list => page.once('past', R.saga(list)); assert.equal(told([...events, back]).make().get('past').returns.year, 30); says(more, 'It happens in the year 30')
  const only = R.event('returns', ({ lamp, feeds }) => lamp?.ago >= 10 && feeds >= 2), never = told([...events, only]); for (const c of [{}, { breath: 1.5 }, { breath: .2 }, { wind: 90 }]) assert(!never.make(c).get('past').returns) }
// What wears down. The cell and the library do the same.
{ const code = cell(names, 'wear-cell').replace(/\nworn\('farewell point', 1\)[\s\S]*$/, ''), worn = new Function(`${code}; return worn`)(); assert.equal(worn('farewell point', 6), 'farpoint'); for (const w of ['farewell point', 'fire hill', 'lee point', 'wet landing', 'bench shore']) for (let k = 0; k < 9; k++) assert.equal(worn(w, k), wear(w, k).toLowerCase()); says(names, 'In the end Farewell Point is `farpoint`') }
console.log(`chapter 27, past and names: ${p.events.length} events on the islet, ${world.get('names').list.length} names, ${p.told.at(-1)}`)
