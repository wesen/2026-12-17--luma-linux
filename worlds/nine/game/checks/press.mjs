// The press library, checked without a browser: what a lambda leaves behind, what is written for the card, what a tone covers, and how mistakes are answered.
import '../site/lib/even.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { press, prints, record, part, place, compile, param, live, blend, stateOf } from '../site/lib/reverie.js'
import { engrave, proof, limits, heightOfDots, pixel, toneOf, USUAL, MARKS, FACTS, TONES } from '../site/lib/press.js'
const near = (a, b, e = 1e-6) => assert(Math.abs(a - b) < e, `${a} is not ${b}`)
const fails = (f, code, hint) => { try { f() } catch (e) { assert.equal(e.code, code, e.message); if (hint) assert.match(e.hint, hint); return e } assert.fail('no error ' + code) }

// A lambda is called once, and leaves a graph behind.
{ let calls = 0; const g = record(({ gray, edge }) => { calls++; return gray.below(.4).over(edge) }); assert.equal(calls, 1); assert.equal(g.formula, 'over(below(gray, 0.4), edge)'); assert.deepEqual(g.steps.map(s => s.words), ['gray', '0.4', 'below', 'edge', 'over']); assert.deepEqual(g.steps.at(-1).needs, [2, 3])
  near(g.at({ gray: .3, edge: 0 }), 1); near(g.at({ gray: .5, edge: .25 }), .25); fails(() => g.at({ gray: .5 }), 'E214', /edge/) }
// What is needed twice is written once.
{ const g = record(({ gray }) => { const a = gray.times(3).rest(); return a.times(a) }); assert.equal(g.shader().match(/fract/g).length, 1); assert.equal(g.steps.length, 5) }
// A loop of JavaScript runs while the graph is made.
{ const g = record(({ far }) => [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => far.beside(a, b).minus(far).above(.3)).reduce((s, v) => s.plus(v))); assert.equal(g.shader().match(/texture\(shapes/g).length, 5); assert.equal(g.steps.filter(s => s.op === 'plus').length, 3) }
// The same operations in JavaScript.
{ const f = (l, facts = { gray: .3 }) => record(l).at(facts); near(f(({ gray }) => gray.flip()), .7); near(f(({ gray }) => gray.per(.4).rest()), .75); near(f(({ gray }) => gray.mix(10, 20)), 13); near(f(({ gray }) => gray.ramp(.2, .4)), .5); near(f(({ gray }) => gray.band(.2, .4)), .5); near(f(({ gray }) => gray.terrace(.25, .6)), .25); near(f(({ gray }) => gray.fold(1)), .7); near(f(({ gray }) => gray.doubled()), 2 ** .3); near(f(({ gray }) => gray.root()), Math.sqrt(.3)); near(f(({ gray }) => gray.apart(1)), .7); assert.deepEqual(record(({ color }) => color.red()).at({ color: [.2, .4, .6] }), .2); near(f(({ gray }) => gray.per(1.2).wave()), 1); near(f(({ gray }) => gray.times(9).whole()), 2) }

// The law: a tone covers the share of the paper that it is given.
for (const k of [.05, .1, .2, .3, .4, .5, .6, .7, .8, .9]) {
  let dots = 0, lines = 0, specks = 0, n = 0; const g = record(({ gray, dots }) => dots(gray, { size: 10, angle: 45 })), h = record(({ gray, lines }) => lines(gray, { size: 10, angle: 20 })), q = record(({ gray, specks }) => specks(gray, { size: 6 }))
  for (let y = .13; y < 120; y += .71) for (let x = .37; x < 120; x += .73) { const facts = { gray: k, x, y, ruled: 0 }; n++; dots += g.at(facts); lines += h.at(facts); specks += q.at(facts) }
  near(dots / n, k, .012); near(lines / n, k, .012); near(specks / n, k, .06)
}
// The height of a pen stroke falls evenly, at every moment of the doubling, for one direction and for two. So the share k lies above 1 - k.
{ const stage = fs.readFileSync('site/lib/stage.js', 'utf8').replace(/ /g, ''), says = t => assert(stage.includes(t), 'stage.js has another rule than this check: ' + t); says('height=1.-2.*(1.+grown)*min(a,(.5-a)/max(grown,.001))'); says('height+.34*(.5-press_)'); says('both=max(along_,round_-.42)'); says('both*min(1.,both+.42)')
  let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, clamp = v => Math.min(1, Math.max(0, v)), height = (a, grown) => 1 - 2 * (1 + grown) * Math.min(a, (.5 - a) / Math.max(grown, .001)), share = (list, k) => list.filter(h => h > limits.hatch(k)).length / list.length
  for (const grown of [0, .1, .4, .7, 1]) { const list = Array.from({ length: 4000 }, (_, i) => height((i + .5) / 8000, grown)); for (const k of [.05, .1, .3, .5, .7, .9]) near(share(list, k), k, .002) }
  const lattice = Array.from({ length: 4096 }, r), noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), e = t => t * t * (3 - 2 * t), u = e(x - i), v = e(y - j), h = (a, b) => lattice[(a * 57 + b * 131) & 4095]; return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v }
  const pressed = Array.from({ length: 60000 }, () => clamp(height(r() * .5, r()) + .34 * (.5 - noise(r() * 400, r() * 400)))); for (const k of [.1, .2, .3, .5, .7, .9]) near(share(pressed, k), k, .015)
  const crossed = Array.from({ length: 60000 }, () => { const b = Math.max(r(), r() - .42); return b * Math.min(1, b + .42) }); for (const k of [.1, .3, .5, .7, .9]) near(share(crossed, k), k, .01) }

// Every number goes along in a list. Changing one does not change the program.
{ const make = v => press('x').plate('ink', ({ gray, dots }) => dots(gray.flip(), { size: v })), a = engrave(make(5)), b = engrave(make(9)); assert.equal(a.text, b.text); assert.notDeepEqual(a.numbers.map(n => n.value), b.numbers.map(n => n.value)); assert.equal(engrave(make(5)).numbers.length, a.numbers.length); const p = make(5); assert.equal(engrave(p), engrave(p)) }
// Two inks, one of them clear, and a plate that is not quite in its place.
{ const t = press('Two').paper('foam').plate('petal', ({ gray }) => gray.flip(), { clear: true, shift: [3, 2] }).plate('ink', ({ edge }) => edge), s = t.shader(); assert.match(s, /sheet \*= mix\(vec3\(1\.\), ink_petal/); assert.match(s, /vec2\(-3\., -2\.\)/); assert.match(s, /sheet = mix\(sheet, ink_ink/); assert.deepEqual(new Set(engrave(t).inks), new Set(['foam', 'petal', 'ink'])) }
// The pen has a program of its own.
{ const e = engrave(press('x').pen(({ far, shadow }) => far.band(3, 20).mix(2, 1).plus(shadow))); assert.match(e.pen.text, /vec3 penOf\(vec4 s\)/); assert.match(e.pen.text, /float far = s\.w;/); fails(() => engrave(press('x').pen(({ gray }) => gray)), 'E215', /before the light is measured/) }
// Sliders of the scene, and values that change with time, are read when the picture is printed.
{ const e = engrave(press('x').plate('ink', ({ gray, p }) => gray.below(p.limit))); assert(e.numbers.some(b => b.op === 'slider' && b.name === 'limit')); assert(engrave(press('x').pen(live(({ t }) => t))).pen.numbers.some(b => b.op === 'live')); assert(engrave(press('x').plate('ink', ({ gray }) => gray.below(param('q', {})))).numbers.some(b => b.name === 'q')) }
// Only a press that measures needs the meter.
assert(engrave(prints.manga).meter); assert(!engrave(prints.ink).meter); assert(!engrave(prints.paint).meter)

// Which tone does a surface get?
{ const usual = engrave(prints.manga).usual; for (const [m, n] of Object.entries(MARKS)) if (m !== 'crown') assert.equal(usual[n], m === 'land' ? 0 : TONES[USUAL[m] ?? 'dots']); /* the foliage of a crown takes the tone of skin (stage.js) */ assert.equal(engrave(press('x').tones({ stone: 'black' })).usual[MARKS.stone], TONES.black); fails(() => press('x').tones({ stne: 'dots' }), 'E216', /stone/); fails(() => toneOf('dost'), 'E163', /dots/) }
{ const t = press('x').tone('waves', (k, { x, y }) => y.plus(x.per(20).wave().times(2)).per(6).rest().below(k)).plate('ink', ({ dark, tone }) => tone(dark)); assert.match(t.shader(), /fract/); assert(toneOf('waves') >= 10); let n = 0, s = 0; const w = record(({ x, y, gray }) => y.plus(x.per(20).wave().times(2)).per(6).rest().below(gray)); for (let y = .2; y < 60; y += .9) for (let x = 0; x < 60; x += .9) { n++; s += w.at({ x, y, gray: .3 }) } near(s / n, .3, .01) }
// What is said about a whole thing counts for everything in it, and whoever stands further outside has the last word.
{ const orb = part('a').shape({}).tone('dots'), g = compile(part('all').emit(part('group').printed({ tone: 'black', darker: .5 }).emit(orb.printed({ tone: 'specks', darker: .2 }).emit(part('b').shape({}).tone('rings')))).emit(orb.as('c'))); assert.equal(g.find('a')[0].wish.tone, 'black'); assert.equal(g.find('b')[0].wish.tone, 'black'); assert.equal(g.find('b')[0].wish.darker, .7); assert.equal(g.find('c')[0].wish, undefined); fails(() => compile(part('all').tone('black')), 'E122', /printed/); fails(() => part('x').printed({ tne: 'black' }), 'E141', /tone/) }

// The place in the world, as in every other lambda.
{ const g = record(({ at, top }) => at.y.times(top)); near(g.at({ at: { x: 1, y: 3, z: 2 }, top: .5 }), 1.5); assert.match(g.shader(), /vec3 point = pointOf\(shape, uvOf\(p\)\);/); assert.match(g.shader(), /float at_y = point\.y;/); assert.match(record(({ at }) => at.x.beside(1, 0).minus(at.x)).shader(), /pointOf\(shape, uvOf\(\(p \+ away/); assert.match(engrave(press('x').pen(({ at }) => at.y)).pen.text, /pointOf\(s, uvOf\(p\)\)/) }

// Mistakes answer with directions.
fails(() => record(({ gray }) => gray.map(v => v * v)), 'E217', /\.times/); fails(() => record(({ gray }) => gray.warp(1)), 'E217', /beside/)
fails(() => record(({ gray }) => gray - .5), 'E210', /\.minus\(\)/); fails(() => record(({ gray }) => gray < .5), 'E210'); fails(() => record(({ gray }) => gray.below(.5) ? 1 : 0), 'E250', /mix\(no, yes\)/); fails(() => record(({ edge, gray }) => { if (edge) return 1; return gray }), 'E250'); fails(() => record(({ sky, gray }) => sky && gray), 'E250'); fails(() => record(({ gray }) => Math.max(gray, 0)), 'E210'); fails(() => record(({ gray }) => `${gray}`), 'E210', /text/); fails(() => record(({ gray }) => { gray.below(.5) }), 'E212', /return/)
fails(() => record(({ gray }) => gray.blow(.5)), 'E104', /below/); fails(() => record(({ grey }) => grey), 'E215', /gray/); fails(() => record(({ color }) => color.below(.5)), 'E213', /gray/); fails(() => record(({ gray }) => gray.mix('petal', 'skye')), 'E161', /sky/); fails(() => record(({ gray, dots }) => dots(gray, { sise: 5 })), 'E141', /size/); fails(() => engrave(press('x').plate('ink', ({ color }) => color)), 'E213'); fails(() => place().print('magna'), 'E164', /manga/)
assert.equal(place().print('paint').state.style, 'paint'); assert.equal(stateOf(place().print(prints.manga)).style, prints.manga)
for (const [n, f] of Object.entries(FACTS)) assert(f.hidden || f.doc, n + ' has no docs')
{ const p = proof(record(({ gray, far }) => gray.times(far))); assert.match(p.text, /uniform int which/); assert.equal(p.text.match(/if \(which ==/g).length, 3) }
{ const b = record(({ gray }) => gray.mix(blend('foam', 'ink', .5), '#ff0000')); assert.match(b.shader(), /mix\(ink_foam, ink_ink, 0\.5\)/) }
near(heightOfDots(0, 0, 10, 45), 1); near(heightOfDots(10 / Math.SQRT2, 0, 10, 45), 0, 1e-9)
{ const dark = pixel(record(({ dark, tone }) => tone(dark)), n => ({ dark: .5, x: 0, y: 0, ruled: .9, way: 3 })[n]); assert.equal(dark, 1) }
console.log('press: every promise holds')
