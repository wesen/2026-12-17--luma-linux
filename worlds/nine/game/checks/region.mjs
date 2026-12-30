// A region that somebody writes (region.js): what follows from what has been said, that a plan and the island read the same land, that no region is a copy of another one, and what is said about mistakes. No island is made here. A few seconds.
import '../site/lib/even.js'
import assert from 'node:assert/strict'
import * as R from '../site/lib/reverie.js'
import { region, REGIONS, FACTS, POINT } from '../site/lib/region.js'
import { REGIONS as WRITTEN } from '../site/lib/regions/index.js'
import { placesOf } from '../site/lib/settled.js'
import { seated, family } from '../site/lib/seated.js'
import { NAMES, palettes, color } from '../site/lib/palettes.js'
import { groundOf } from '../site/lib/soils.js'
const { layout, biotope, kit, ease, part } = R, say = [], near = (a, b, e = 1e-9) => assert(Math.abs(a - b) <= e, `${a} is not ${b}`), hint = (code, run) => { try { run() } catch (e) { assert.equal(e.code, code, `${e.code} in place of ${code}: ${e.message}`); assert(e.hint, `${code} has no hint`); return e } assert.fail(`${code} has not been said by ${run}`) }

// ---- Hardly anything has to be said. The rest follows.
const bare = region('Quiet Hills'); assert.equal(bare.name, 'quiet'); assert.equal(region('The Low Meadow').name, 'low'); assert.equal(region('Glass Flats', 'flats').name, 'flats')
{ const r = bare.record; assert.equal(r.title, 'Quiet Hills'); const h = r.land({ seed: 3 }); for (let i = 0; i < 200; i++) { const y = h(i / 4, -i / 5, i / 3, i / 7); assert(y > 4 && y < 8) } assert(Object.keys(r.palette).length === NAMES.length); groundOf(r.ground) }
const glass = region('Glass Flats').radius(42).wants(({ coast, lee }) => coast - lee).beside('moor', .3).paint('#7cc7d1', '#c9efe9').rise(({ cell }) => { const { edge, luck, slant } = cell(12); return -.4 + (1 + 1.6 * luck + .08 * slant) * ease(0, 2, edge) }).landmark(({ i }) => kit.needle({ height: 20 - 4 * i }), { at: [0, 4] }).grows(biotope('Flats').bushes(kit.reed(), { apart: 1.8 }))
const wood = region('Thorns').radius(54).wants({ high: 1, coast: -.6 }).paint('#6d3f68', '#9a6690').rise(({ far, noise }) => 12 + 6 * noise(24) - far / 9).grows(biotope('Thorns').giants(kit.greattree(), { apart: 9 }).trees(kit.umbrella(), { apart: 5 }))
// A color becomes a palette in which the ground has this color, and a palette becomes the colors on the map.
for (const [r, a] of [[glass, '#7cc7d1'], [wood, '#6d3f68']]) { const { palette, paint } = r.record; assert.equal(paint[0], a); color('lawn', palette).forEach((v, i) => near(v, color(a, palettes['Old Dark'])[i], 1e-6)) } assert.notDeepEqual(glass.record.palette.sky, wood.record.palette.sky)
{ const lit = region('Lit').light('Old Dark').record; assert.equal(lit.palette, 'Old Dark'); assert(/^#[0-9a-f]{6}$/.test(lit.paint[0])); assert.equal(region('Own').light({ like: 'Old Dark', lawn: '#ff0000' }).record.palette.moss, palettes['Old Dark'].moss) }
// How thick is it there? From what grows. For the regions that we have written by hand, the same count puts them into nearly the same order as the numbers that somebody had estimated.
{ const off = WRITTEN.filter(r => r.grow && REGIONS[r.key]).map(r => { const { thick } = region('Test').grows(p => r.grow(p)).plan; return [r.key, thick, REGIONS[r.key].thick] }); const far = off.map(([, a, b]) => Math.abs(a - b)); say.push(`how thick: ${off.map(([k, a, b]) => `${k} ${a} (${b})`).join(', ')}`); assert(wood.plan.thick > .8 && glass.plan.thick < .5); assert(wood.plan.hides > 12 && glass.plan.hides < 3); assert(far.reduce((a, b) => a + b) / far.length < .27, 'the count of what grows'); const by = Object.fromEntries(off); assert(Math.min(by.forest, by.hollow) > .7 && Math.max(by.moor, by.landing) < .4 && by.fen > by.landing) }
near(wood.plan.tall, 12 + 3 - 54 * .85 * 2 / 3 / 9, 1.6)
// What stands there is measured, if nobody has said how large it is.
{ const [w] = glass.record.wonders; assert.equal(w.key, 'needle'); assert(w.high > 18 && w.high < 26 && w.near >= 7 && w.room >= 2); assert.equal(w.title, 'The Needle'); say.push(`a landmark of ${w.high} m: one keeps ${w.near} m away, ${w.room} m of level ground`) }

// ---- A plan and the island read the same land.
const mine = layout().region(glass).region(wood).rules({ island: ({ n }) => ['landing', 'thorns', 'thorns', ...Array(n - 3).fill('glass')] })
let compared = 0; for (const seed of [2, 3, 5, 9]) {
  const plan = family({ plan: mine }).at(seed), on = seated(plan), places = placesOf(on, { seed })
  assert.deepEqual(plan.faults, [], `island ${seed}`); assert(plan.places.filter(p => p.name === 'glass').length >= 3)
  for (const p of places) if (p.like !== undefined) { const q = on.places.find(o => o.key === p.key), [wx, wz] = plan.wind, [ux, uz] = on.wind; for (let k = 0; k < 40; k++) { const t = 2.4 * k, r = .9 * p.radius * Math.sqrt(k / 40), x = p.middle[0] + r * Math.sin(t), z = p.middle[1] + r * Math.cos(t), [u, v] = p.local(x, z), [a, b] = on.toMap([x, z]); const here = p.height(x, z), there = q.rise(u, v, a * wx + b * wz, a * wz - b * wx); near(here, there, 1e-6); compared++ } }
  // Each of a kind has a land, a landmark and names of its own.
  const three = places.filter(p => p.key.startsWith('glass')), at = p => Array.from({ length: 30 }, (_, i) => p.height(...p.place(i - 15, .7 * i - 10)).toFixed(3)).join(); assert.equal(new Set(three.map(at)).size, three.length); assert.deepEqual(three.map(p => p.i), three.map((_, i) => i)); const names = places.flatMap(p => (p.wonders ?? []).map(w => w.key)); assert.equal(new Set(names).size, names.length); const views = places.flatMap(p => (p.views ?? []).map(v => v.key)); assert.equal(new Set(views).size, views.length)
  for (const p of places) { assert(p.route?.length > 1 || p.shell, `${p.key} has no way`); if (p.like !== undefined) assert(p.views.length && p.rhythm && p.ground && p.rock !== undefined && p.shore && p.grow(p)) }
}
say.push(`${compared} points of new regions are as high on the island as in the plan`)
// The same program gives the same island, and another number another one.
{ const again = layout().region(glass).region(wood).rules({ island: ({ n }) => ['landing', 'thorns', 'thorns', ...Array(n - 3).fill('glass')] }), data = p => JSON.stringify(p.places.map(q => [q.key, q.at, q.radius])); assert.equal(data(again.at(3)), data(mine.at(3))); assert.notEqual(data(mine.at(4)), data(mine.at(3))) }

// ---- Whoever adds a region sees it on every island, and nothing changes for those who add none.
{ const with2 = layout().region(glass).region(wood); for (let s = 2; s < 40; s++) { const names = with2.derived(s, { n: 6 + s % 4 }).leaves.map(q => q.name); assert(names.includes('glass') && names.includes('thorns'), `island ${s} has ${names}`) } assert.deepEqual(layout().at(7).places.map(p => p.key), layout().region('moor', {}).at(7).places.map(p => p.key)) }
// One of the usual ones, with something changed. What nobody has touched stays as it is.
{ const large = region.from('moor').radius(80); assert.equal(large.plan.radius, 80); assert.equal(large.plan.tall, REGIONS.moor.tall); assert.equal(large.plan.record, undefined); assert.equal(layout().region('moor', { radius: 80 }).at(2).places.find(p => p.key === 'moor').size, layout().region(large).at(2).places.find(p => p.key === 'moor').size); const red = region.from('moor').light('Coral Sky'), plan = family({ plan: layout().region(red).rules({ open: ['moor'] }) }).at(5), moor = placesOf(plan).find(p => p.key === 'moor'); assert.equal(moor.palette, 'Coral Sky'); assert.equal(moor.title, 'Needle Moor'); assert.equal(moor.wonders[0].key, 'needle')
  const twin = region.from('moor', 'Red Moor').grows(({ usual, i, luck }) => { assert(usual.names.length > 5 && Number.isInteger(i) && luck('a') >= 0 && luck('a') < 1); return usual.without('heath') }), both = family({ plan: layout().region(twin).rules({ island: ['landing', 'moor', 'red', 'forest', 'yard'] }) }).at(4), list = placesOf(both), a = list.find(p => p.key === 'moor'), b = list.find(p => p.key === 'red'); assert(a.grow(a).names.includes('heath') && !b.grow(b).names.includes('heath')); assert.equal(b.wonders[0].key, 'red needle') }
// The table form says the same as the methods, and the old one still holds.
{ const table = layout().region('glass', { radius: 42, paint: ['#7cc7d1', '#c9efe9'], wants: { coast: 1 }, likes: { moor: .3 }, tall: 3, thick: .2 }), way = layout().region(region('glass').radius(42).paint('#7cc7d1', '#c9efe9').wants({ coast: 1 }).beside('moor', .3).tall(3).thick(.2)); assert.deepEqual(table.at(6).places.map(p => [p.key, p.at]), way.at(6).places.map(p => [p.key, p.at])) }
// Reasons, also from a lambda: it is asked what it makes of every fact.
{ const says = new Set(); for (let s = 2; s < 12; s++) says.add(mine.at(s).why('glass')); assert([...says].every(t => /^It wants|^Its own rule|^This is not/.test(t)), [...says].join(' | ')); assert([...says].some(t => t.startsWith('It wants the sea beside it') || t.startsWith('It wants as little of the drift'))); say.push(`“${[...says][0]}”`) }
// A place of one's own shape is so large as it says.
{ const p = layout().region(glass).rules({ island: Array(5).fill('glass') }).shape(({ n }) => Array.from({ length: n }, (_, i) => [70 * Math.sin(i * 1.256), 70 * Math.cos(i * 1.256), 30 + i])).at(3); assert.deepEqual(p.places.filter(q => q.name === 'glass').map(q => q.radius).sort(), [30, 31, 32, 33, 34]) }

// ---- What a point of the land knows.
{ const seen = {}; region('Asked').rise(p => { for (const k of POINT) seen[k] = typeof p[k]; const { edge, far, slant, luck } = p.cell(9); assert([edge, far, slant, luck].every(Number.isFinite) && edge >= 0 && luck >= 0 && luck < 1); assert(p.noise(9) >= 0 && p.noise(9) <= 1); return 1 }); assert.deepEqual(Object.keys(seen), POINT)
  const f = region('Pieces').rise(({ cell }) => cell(10).edge).record.land({ seed: 4 }); let wide = 0, sum = 0; for (let i = 0; i < 4000; i++) { const e = f(0, 0, i % 80, i / 80 * 1.1); wide = Math.max(wide, e); sum += e } say.push(`pieces of 10 m: ${(sum / 4000).toFixed(1)} m to the border on average, at most ${wide.toFixed(1)}`); assert(wide > 3 && wide < 9)
  const g = region('Hill').rise(({ luck }) => luck('high')).record; const three = [0, 1, 2].map(i => g.land({ seed: 4, i })(0, 0, 0, 0)); assert.equal(new Set(three).size, 3); assert.equal(g.land({ seed: 4, i: 1 })(9, 9, 80, 7), three[1])
  const down = region('Dunes').rise(({ wind }) => wind).record.land({ seed: 1, at: [10, 20] }); near(down(0, 0, 10, 20), 0); near(down(0, 0, 10 + .977, 20 + .212), 1, 1e-3) }

// ---- One region by itself, without an island: show(glass). The traveler looks at the landmark, the picture reaches from his feet to its top, and behind it stands the shell.
{ const { partAndPlace } = await import('../site/lib/judge.js'), { stateOf } = await import('../site/lib/core.js'), spots = e => stateOf(e.where).frames({}).map(({ m }) => [m[12], m[14], m[13]]), up = ([x, y, z], [a, b, c]) => Math.atan2(b - y, Math.hypot(a - x, c - z)) * 180 / Math.PI, ball = part('ball').shape(R.orb())
  for (const [high, hills] of [[20, 0], [9, 0], [28, 6]]) {
    const at = [4, -6], r = region('Tall').rise(({ noise }) => 6 + hills * noise(20)).landmark(kit.needle({ height: 20 }), { at, high, turn: 'shell' }).stands(ball, [[10, 10, 0, 3], [-10, 10]]).lives(kit.medusa(), { many: 4, high: 5 }), t = process.cpuUsage().user, { part: made, where: { state: s } } = partAndPlace(r), took = (process.cpuUsage().user - t) / 1e6, emits = stateOf(made).emits, named = n => emits.find(e => stateOf(e.child).name === n), [who] = spots(named('traveler')), [far] = spots(named('whorl')), foot = s.ground ? R.reader(s.ground)(...at) : 0
    const middle = up(s.from, s.look), low = up(s.from, [who[0], R.reader(s.ground)(who[0], who[1]), who[1]]), top = up(s.from, [at[0], foot + high, at[1]]); assert(low > middle - s.lens / 2 && top < middle + s.lens / 2, `the picture of ${high} m reaches from ${(middle - s.lens / 2).toFixed(0)} to ${(middle + s.lens / 2).toFixed(0)}, and not from ${low.toFixed(0)} to ${top.toFixed(0)}`)
    const turn = ([x, z]) => Math.atan2(x - s.from[0], z - s.from[2]) * 180 / Math.PI, off = Math.abs(((turn(far) - turn(at)) % 360 + 540) % 360 - 180); assert(off < 12, `the shell stands ${off.toFixed(0)}° beside the landmark`)
    assert(took < 3, `${took.toFixed(1)} s for one region`); assert.equal(emits.filter(e => stateOf(e.child).name === 'stand').length, 1, 'one of the balls is three times as large'); assert.equal(spots(named('medusa')).length, 4); for (const [x, z, y] of spots(named('medusa'))) near(y, Math.max(0, R.reader(s.ground)(x, z)) + 5, .1)
  }
  // Whoever has a view of his own keeps everything else. And what is made of a usual region needs an island.
  const own = partAndPlace(glass, R.place().view({ from: [0, 9, 40], look: [0, 4, 0], lens: 33 })).where.state; assert.deepEqual([own.from, own.lens], [[0, 9, 40], 33]); assert(own.ground && own.water === 0); hint('E657', () => partAndPlace(region.from('moor', 'Red Moor').rise(4))) }

// ---- Whoever makes a mistake is told what would work.
for (const [code, run] of [['E650', () => region()], ['E650', () => region('Sea')], ['E650', () => region.from('mor')], ['E651', () => region('X').rise(({ x }) => x)], ['E651', () => region('X').rise(() => 'high')], ['E651', () => region('X').rise(() => NaN)], ['E651', () => region('X').wants(({ shore }) => shore)], ['E647', () => region('X').wants({ cost: 1 })], ['E652', () => region('X').wants({ coast: 2 })], ['E652', () => region('X').radius(400)], ['E653', () => region('X').light('Glas Tundra')], ['E653', () => region('X').paint('blue')], ['E654', () => region('X').way([0, 0])], ['E654', () => region('X').view([0])], ['E655', () => region('X').grows(kit.reed())], ['E655', () => region('X').landmark('needle')], ['E655', () => region('X').lives(7)], ['E141', () => region('X').landmark(kit.reed(), { hight: 3 })], ['E104', () => region('X').wanst({})], ['E563', () => region('X').ground('sannd')], ['E642', () => layout().region(region('Thick Wood'))], ['E141', () => layout().region('moor', { radus: 3 })]]) hint(code, run)
{ const e = hint('E651', () => region('X').rise(({ nosie }) => nosie(4))); assert.equal(e.hint, "Did you mean 'noise'?") }
assert.deepEqual(FACTS, ['lee', 'coast', 'calm', 'near', 'high', 'wet'])
console.log(say.map(s => '  ' + s).join('\n')); console.log('region: fine')
