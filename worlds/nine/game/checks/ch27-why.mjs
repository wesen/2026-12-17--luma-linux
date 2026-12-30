// Chapter 27: a page of lines (systems.js). The order follows from the brackets, a change makes only what hangs on it, and every reason that names a border is true.
import assert from 'node:assert/strict'
import { atlas, downhill, farFrom, areas, readsOf, inWords } from '../site/lib/systems.js'
import { ease } from '../site/lib/core.js'
const TAU = 2 * Math.PI
export const page = atlas('Islet').size(80, 128)
  .param('wind', 250, { min: 0, max: 360 }).param('sea', 0, { min: -1, max: 3 })
  .map('height', ({ x, z, sea, noise }) => 10 * Math.exp(-(x * x + z * z) / 420) + 5 * noise(17) + 1.6 * noise(6, 1) - 2.6 - 5 * ease(24, 40, Math.hypot(x, z)) - sea)
  .map('drift', ({ x, z, wind }) => { const a = wind / 360 * TAU, bx = -Math.sin(a), bz = -Math.cos(a), behind = x * bx + z * bz, beside = Math.abs(x * bz - z * bx); return ease(-6, 14, behind) * ease(24 + behind * .5, 6, beside) })
  .map('water', downhill('height')).map('shore', farFrom(({ height }) => height < 0))
  .map('kind', ({ height, water, drift }) => height < 0 ? 'sea' : water > 60 ? 'reeds' : height > 8 ? 'rock' : drift > .45 ? 'wood' : height < 1 ? 'sand' : 'heath')
  .things('trees', null, ({ kind }) => kind === 'wood', { apart: 2.6 })
  .things('mushrooms', null, ({ trees, drift }) => trees.near(2) > 0 ? drift : 0, { apart: 1 })
  .things('hut', null, ({ height, kind, shore, trees }) => kind === 'heath' || kind === 'sand' ? Math.min(3, trees.near(9)) - Math.abs(height - 2) - Math.abs(shore - 5) / 5 : 0, { best: 1, apart: 8 })
  .once('places', areas('kind'))
const everything = w => { for (const l of page.lines) w.get(l.name); return w }, texts = w => page.lines.map(l => { const v = w.get(l.name); return v.v ? [...v.v].join() : JSON.stringify(v) }).join('|')

// #region brackets
assert.deepEqual(readsOf(({ wind, height: h, before: { grass }, noise = 1 }) => wind + h + grass + noise), ['wind', 'height', 'before.grass', 'noise'])
assert.deepEqual(readsOf(c => c.wind * c.height), ['wind', 'height']); assert.deepEqual(readsOf(c => { const { wood, land: l } = c; return wood + l + c.wind }), ['wood', 'land', 'wind']); assert.deepEqual(readsOf(({}) => 1), []); assert.deepEqual(readsOf(() => 1), [])
// A rule with one name in its brackets may take what it needs out of it later. But if it hands this name on as a whole, nobody can see what it reads, and the page says so in place of calculating with nothing.
assert.deepEqual(readsOf(c => { const { wood, height: h = 2 } = c; return wood / 7 + h + c.far }), ['wood', 'height', 'far']); assert.deepEqual(readsOf(c => c.list.map(q => q.x).length > 1 ? 'c' : /* c */ c?.a), ['list', 'a'])
{ const other = c => c.wood; for (const rule of [c => other(c), c => Object.values(c).length, c => ({ ...c })]) assert.throws(() => atlas().map('wood', () => 3).once('n', rule), e => e.code === 'E701' && /as a whole/.test(e.message), String(rule)); assert.equal(atlas().map('wood', () => 3).once('n', c => other(c).mean(), { reads: ['wood'] }).make().get('n'), 3); assert.equal(atlas().map('wood', () => 7).once('n', c => { const { wood } = c; return wood.mean() / 7 }).make().get('n'), 1) }
// #endregion
// The lines in any order make the same world.
const first = everything(page.make()), upside = atlas('Islet').size(80, 128); let turned = upside; for (const l of [...page.lines].reverse()) turned = l.kind === 'param' ? turned.param(l.name, l.rule, { min: l.how.min, max: l.how.max }) : l.kind === 'map' ? turned.map(l.name, l.rule) : l.kind === 'things' ? turned.things(l.name, null, l.rule, { apart: l.how.apart, best: l.how.best }) : turned.once(l.name, l.rule)
assert.equal(texts(everything(turned.make())), texts(first), 'the order of the lines matters')
// Nobody works out a line that nobody asks for.
{ const w = page.make(); w.get('drift'); assert.deepEqual(w.log.map(l => l.name), ['drift']) }
// A change makes only what hangs on it, gives the same as a new world, and going back makes nothing.
{ const near = everything(first.change({ wind: 251 })), made = new Set(near.made); assert.deepEqual([...made].sort(), ['drift', 'kind', ...['hut', 'mushrooms', 'places', 'trees'].filter(n => made.has(n))].sort()); for (const n of made) assert(first.follows('wind').includes(n), n)
  for (const wind of [0, 90, 251, 300]) assert.equal(texts(everything(first.change({ wind }))), texts(everything(page.make({ wind }))), `after a change to ${wind}, something is old`)
  assert.deepEqual(everything(near.change({ wind: 250 })).made, []) }
// Early cutoff: a drift that is the same everywhere stops the change. This is about the page as it is written. The compiler melts both lines into one (checks/ch27-melt.mjs).
{ const p = atlas('Cut').size(20, 21).param('wind', 250).map('drift', ({ wind, x }) => wind > 180 ? x : -x).map('wood', ({ drift }) => drift > 0), a = p.make({}, { by: 'written' }); a.get('wood'); const b = a.change({ wind: 260 }); b.get('wood'); assert.deepEqual(b.made, ['drift']) }
// Every reason that names a border is true: just before it the tree stands, just behind it it is gone.
{ let right = 0, rough = 0, place = 0; for (const t of first.get('trees')) { let n = first.why('trees', t); while (n.because[0]) n = n.because[0]; if (n.rough) { rough++; continue } if (n.kind !== 'param') { place++; continue }
  const e = n.side === 'below' ? 1e-3 : -1e-3, stands = v => { const q = first.change({ [n.name]: v }); return q.ask(q.lines.trees.rule, q.lines.trees.reads, t.x, t.z) }; assert.equal(stands(n.limit + e), true); assert.equal(stands(n.limit - e), false); right++ }
  assert(right > 30, `${right} chains end at a param`); console.log(`reasons: ${right} of ${right + rough + place} trees name a border, and all of them are true`) }
// The hut would move if its place were a little worse than the next best one.
{ const [hut] = first.get('hut'), said = inWords(first.why('hut', hut)); assert.match(said[0], /no other place is better/) }
// Errors that help.
const says = (work, code, words) => { try { work() } catch (e) { assert.equal(e.code, code, e.message); assert.match(e.message + ' ' + e.hint, words); return } assert.fail(`no ${code}`) }
says(() => page.map('snow', ({ heigth }) => heigth > 8).make().get('snow'), 'E706', /'snow' reads 'heigth'.*Did you mean 'height'/)
says(() => atlas().map('soil', ({ trees }) => trees.near(2)).things('trees', null, ({ soil }) => soil).make().get('soil'), 'E707', /wait for each other: 'soil' reads 'trees' reads 'soil'/)
says(() => page.without('tree'), 'E705', /Did you mean 'trees'/); says(() => page.make({ winde: 3 }), 'E708', /Did you mean 'wind'/)
// The year before. Grass that grows and is eaten comes to rest at the same amount from below and from above.
{ const meadow = start => atlas('Meadow').size(20, 21).param('herd', 1).map('grass', ({ before: { grass }, herd }) => grass + .3 * grass * (1 - grass) - .06 * herd * grass, { first: start }), rest = s => meadow(s).make().after(200).get('grass').mean(); assert(Math.abs(rest(.1) - .8) < 1e-3 && Math.abs(rest(1) - .8) < 1e-3)
  says(() => atlas().map('g', ({ before: { g } }) => g).make().get('g'), 'E712', /first: 0/) }
console.log('chapter 27, pages: ok')
