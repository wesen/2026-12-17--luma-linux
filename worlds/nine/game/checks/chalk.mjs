// A writing without words: does every sign, every mark and every relation give a drawing, does it stay on its rock, and do the readers say what the text claims?
// node checks/chalk.mjs            with FAST=1 fewer histories
import '../site/lib/even.js'
import assert from 'node:assert/strict'
import { R } from './run.mjs'
import { chalk, words, relations, crests, tongues, wordsFor, crestOf, KEY } from '../site/lib/chalk.js'
import { onRock, chalkrock, chalksheet, chalksvg } from '../site/lib/chalkrock.js'
import { drawingOf, finished } from '../site/lib/relics.js'
import { still, moving, SCENES } from '../site/lib/found.js'
import { saga } from '../site/lib/saga.js'
import { atlas } from '../site/lib/atlas.js'
const say = [], FAST = !!process.env.FAST, sound = (d, at) => { assert(d.lines.length && d.lines.length < 760, `${at}: ${d.lines.length} lines`); for (const { points: p } of d.lines) for (const q of p) assert(q.every(Number.isFinite) && q[2] > 0 && q[2] < .8, `${at} has a line that is nowhere, or as thick as an arm: ${q}`); const [a, b, c, e] = d.box; assert(c - a < 13 && e - b < 9 && c > a, `${at} is ${(c - a).toFixed(1)} wide and ${(e - b).toFixed(1)} high`); return d }
const trianglesOf = p => { let n = 0; R.compile(R.part('all').emit(p, R.aloft([[0, 0, 0]])), { seed: 1, ground: 0 }).each(q => { if (q.shape) n += q.shape.mesh().index.length / 3 }); return n }

// ---------------------------------------------------------------- words
const names = Object.keys(words); let n = 0; for (const [i, w] of names.entries()) { sound(chalk([[w]]).by(crests[i % 6]), w); for (const m of Object.keys(words[w].marks ?? {})) { sound(chalk([[w, m]]).by(crests[(i + 3) % 6]), `${w} ${m}`); n++ } }
say.push(`${names.length} words with ${n} marks`)
// Every people has its own hand, a sign of its own, and draws the same thing the same way twice.
const hands = crests.map(by => JSON.stringify(sound(chalk([['giant', 'asleep']]).by(by), by).lines)); assert.equal(new Set(hands).size, 6, 'six hands'); assert.equal(hands[0], JSON.stringify(chalk([['giant', 'asleep']]).by('comb').lines)); assert.equal(new Set(crests.map(k => JSON.stringify(crestOf(k).lines))).size, 6)
// Old chalk is paler and has more gaps, and whoever wipes takes some of it away, but not all.
const s = [['shell', 'breath'], 'then', ['shell']], long = c => c.long; assert(long(chalk(s)) > long(chalk(s).aged(200)) && long(chalk(s).aged(200)) > .5 * long(chalk(s))); assert(long(chalk(s).wiped(.7)) < .9 * long(chalk(s)) && long(chalk(s).wiped(.7)) > .3 * long(chalk(s)), 'one can still read what somebody has tried to wipe off'); assert(chalk(s).aged(200).lines[0].pale > .4 && chalk(s).lines[0].pale === 0)

// ---------------------------------------------------------------- sentences
n = 0; for (const [i, a] of names.entries()) for (const [k, r] of Object.keys(relations).entries()) for (const b of [names[(i * 5 + k * 3) % names.length], names[(i * 7 + k) % names.length]]) { sound(chalk([[a], r, [b]]).by(crests[(i + k) % 6]), `${a} ${r} ${b}`); n++ } say.push(`${n} pairs`)
// What stands on something stands higher, whoever is below lies lower, and whoever comes then stands farther to the right.
const spot = (d, term) => { const p = d.lines.filter(l => l.term === term).flatMap(l => l.points); return [p.reduce((v, q) => v + q[0], 0) / p.length, p.reduce((v, q) => v + q[1], 0) / p.length] }, both = r => { const d = chalk([['house'], r, ['tree']]).by('ring'); return [spot(d, 0), spot(d, 1)] }
{ const [a, b] = both('below'); assert(a[1] < b[1] - .8) } { const [a, b] = both('above'); assert(a[1] > b[1] + .8) } { const [a, b] = both('then'); assert(b[0] > a[0] + 1) } { const d = chalk([['A', 'open'], 'facing', ['B', 'open']]); assert(spot(d, 0)[0] < 0 && spot(d, 1)[0] > 0) }
{ const three = chalk(s), waves = three.lines.filter(l => l.points.every(q => q[1] > 2.3)).map(l => l.points[0][0]), third = (three.box[2] - three.box[0]) / 3, per = [0, 1, 2].map(k => waves.filter(x => x >= three.box[0] + k * third && x < three.box[0] + (k + 1) * third).length); assert(per[0] > per[1] && per[1] > per[2], `the breath gets less from left to right: ${per}`) }
assert.equal(chalk([['A', 'B'], 'touch', ['hat']]).signs.length, 2, 'a sentence can be taken apart into its terms'); assert(chalk([['giant', '+hat']]).lines.some(l => l.own) && !chalk([['giant', 'hat']]).lines.some(l => l.own), 'a + says that somebody else has added it')
assert(chalk([['comet']]).knows({ comet: p => p.ring(0, .5, .2).line([[.2, .5], [.9, .8]]) }).lines.length > 1)
for (const [make, code, hint] of [[() => chalk([['shel']]).lines, 'E630', /shell/], [() => chalk([['shell', 'breth']]).lines, 'E630', /breath/], [() => chalk([['shell'], 'belo', ['cup']]).lines, 'E630', /below/], [() => chalk([['cup']]).by('rng'), 'E632', /ring/], [() => chalk([]).lines, 'E631', /example/i]]) assert.throws(make, e => e.code === code && hint.test(e.hint), code)

// ---------------------------------------------------------------- three readers
n = 0; for (const a of names) for (const r of Object.keys(relations)) for (const b of names) for (const tongue of [null, ...Object.keys(tongues)]) for (const key of tongue ? [false, true] : [false]) { const t = wordsFor([[a], r, [b]], { tongue, key }); assert(/^[A-Z].*\.$/.test(t) && !/undefined|object|  |\.\.|,,/.test(t), `${a} ${r} ${b}: ${t}`); n++ } say.push(`${n} sentences read aloud`)
const read = (q, tongue, key) => wordsFor(q, { tongue, key }), [ours, theirs] = [read(s, 'ours'), read(s, 'theirs')]; assert.deepEqual([chalk(s).says, chalk(s).ours, chalk(s).theirs], [wordsFor(s), ours, theirs]); assert(/^First the shell breathes, then/.test(ours) && /, then it is windy/.test(theirs), 'the others read from right to left'); for (const [w, [, , m = {}]] of Object.entries(tongues.ours.words)) { assert(words[w] && tongues.theirs.words[w], w); for (const k of Object.keys(m)) assert(k in words[w].marks, `${w} ${k}`) }
assert.equal(KEY.length, 7); for (const a of KEY) for (const b of KEY) assert.equal(read([[a], 'beside', [b]], 'ours', true), read([[a], 'beside', [b]], 'theirs', true), 'with the key rock both read seven signs in the same way'); assert.notEqual(read([['house'], 'then', ['hat']], 'ours', true), read([['house'], 'then', ['hat']], 'theirs', true), 'but the order is still open')

// ---------------------------------------------------------------- on rocks, for real histories
const world = atlas({ seed: 7 }), kinds = new Map(); let most = 0, near = Infinity; for (let seed = 1; seed <= (FAST ? 24 : 90); seed++) for (const t of saga(world, { seed, ways: [] }).traces) if (t.sentence) { const k = JSON.stringify([finished(t.sentence, t), !!t.unread]); const list = kinds.get(k) ?? kinds.set(k, []).get(k); if (list.length < 5) list.push(t) }
for (const [k, list] of kinds) for (const t of list) {
  const d = sound(drawingOf(t), k), r = onRock(d, { seed: 1 + t.seed % 97, low: /knee/.test(t.says) }), [x0, y0, x1, y1] = d.box; most = Math.max(most, trianglesOf(moving('chalk', { seed: t.seed, trace: t })) + trianglesOf(still('chalk', { seed: t.seed, trace: t })))
  // All of the chalk lies on the face of the rock, at least a hand's breadth from its edge.
  for (const { points: p } of d.lines) for (const [x, y] of p) { const X = r.size * (x - (x0 + x1) / 2), Y = r.foot + r.size * (y - y0), v = X / r.half(Y), top = r.top(v); near = Math.min(near, (1 - Math.abs(v)) * r.half(Y), top - Y); assert(Math.abs(v) < .97 && Y < top - .04 && Y > 0, `${k}: the chalk leaves the rock at ${X.toFixed(2)}, ${Y.toFixed(2)}`) }
  void y1
}
say.push(`${kinds.size} kinds of drawings in real histories, with their rocks at most ${most} triangles, and ${(100 * near).toFixed(0)} cm from the edge`); assert(most < 2600)
{ const t = { signs: ['leaf', 'wave'], age: 60, says: '' }, how = { seed: 4, trace: t }; assert(trianglesOf(still('key', how)) < 9000 && SCENES.key.solid.length) }
{ const d = chalk([['giant', 'asleep'], 'below', ['shell', 'breath']]), svg = chalksvg(d); assert(/^<svg[^>]*viewBox/.test(svg) && svg.length < 14000 && !/NaN|undefined/.test(svg) && /currentColor/.test(chalksvg(d, { ground: null }))); assert(trianglesOf(chalkrock(d)) < 2000 && trianglesOf(chalksheet(d)) < 1600) }
console.log('chalk ok:', say.join('; '))
