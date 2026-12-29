// Lines that helpers work out (site/lib/elsewhere.js): do they say the same as the page itself, to the last bit? Is nobody told anything twice? And what if a helper cannot do it, or if nobody wants the answer any more?
// node checks/elsewhere.mjs          with FAST=1 only the small page
import '../site/lib/even.js'          // the page calculates with sines of its own, and so do its helpers (evenworker.js)
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { jobs, rest, spentHere } from '../test/hands.mjs'
import { page } from '../test/smallpage.mjs'
import { helpers } from '../site/lib/helpers.js'
import { Table, atlas } from '../site/lib/systems.js'
import { island } from '../site/lib/island.js'

const say = []
// ---- A small page, which both sides know (test/smallpage.mjs).
const loud = console.error, quiet = f => { const said = []; console.error = (...a) => said.push(a.join(' ')); return f().then(v => { console.error = loud; return [v, said] }, e => { console.error = loud; throw e }) }, asked = () => jobs.map(j => j.what).filter(w => w !== 'load').sort().join(', ')
{
  const plain = page.make(), text = w => JSON.stringify([w.get('list'), w.get('reads').at(1, 2), Array.from(w.get('reads').v), w.get('sums'), w.get('both')]), right = text(plain)
  helpers.many = 2; const w = page.make(), [, said] = await quiet(() => w.ready('both')); assert.equal(text(w), right, 'a helper says something else than the page')
  assert(w.log.every(l => l.ms < 1500), `the log counts how long the page has waited: ${JSON.stringify(w.log.map(l => [l.name, l.ms]))}`)
  assert.equal(asked(), 'both, list, reads, sums, sums 1, sums 2'); assert(said.some(t => /does not know how/.test(t)), 'nobody has said that a helper could not do it'); assert(!jobs.some(j => j.what === 'hill'))
  // Another value: only what hangs on it is asked again. And the same once more: nothing.
  jobs.length = 0; const v = w.change({ high: 4 }); await quiet(() => v.ready('both')); assert.equal(text(v), text(page.make({ high: 4 }))); assert.equal(asked(), 'both, list, reads, sums, sums 1, sums 2'); jobs.length = 0; const u = v.change({ high: 3 }); await u.ready('both'); assert.equal(asked(), ''); assert.equal(text(u), right)
  // Something that cannot be sent, a function, and a line that somebody has laid over the page: the page works it out itself, or tells it.
  jobs.length = 0; const f = page.make({ odd: { how: () => 1 } }); await f.ready('both'); assert.equal(asked(), ''); assert.equal(text(f), right)
  jobs.length = 0; const over = page.with(atlas().map('hill', ({ x }) => x > 0 ? 2 : 1)), a = over.make(), b = over.make(); await quiet(() => a.ready('both')); assert(asked().includes('list')); helpers.many = 0; const [p, q] = [a, b].map(w => JSON.parse(text(w))); for (const k in p) assert.equal(JSON.stringify(p[k]).slice(-60), JSON.stringify(q[k]).slice(-60), `${['list', 'reads.at', 'reads.v', 'sums', 'both'][k]} is different with another page over it`); assert.deepEqual(p, q); assert(a.get('hill') instanceof Table); helpers.many = 2
  // Nobody wants it any more: no helper begins.
  jobs.length = 0; const gone = page.make({ high: 9 }); gone.wanted = () => false; gone.pause = () => new Promise(() => {}); gone.ready('both'); await new Promise(done => setTimeout(done, 300)); assert.equal(asked(), ''); say.push('a small page: whole lines, functions inside, shared lines, a helper that fails, another page laid over it, and nobody who waits')
}

// ---- A page with every ready-made rule of the library, and so wide that helpers are asked for its maps. Before that, every rule is asked what it is. A community complains about a word that it does not know, and then whoever waits for the page would wait forever.
// From here on there is a compiler (melt.js), as on every page of the book.
{
  const { community, animal } = await import('../site/lib/ecology.js'), { layout } = await import('../site/lib/layout.js'), { writtenOf } = await import('../site/lib/ruleof.js'), { page: islet } = await import('../site/plays/names27.js'); await import('../site/lib/melt.js'); jobs.length = 0
  const wide = islet.size(200, 330).once('life', community([animal('fanneck', { weighs: 16 }).lives(({ kind }) => kind === 'heath').sleeps(({ kind }) => kind === 'wood').awake('day').eats('plants')])).once('plan', layout()).map('told', ({ life, plan, past, names, x }) => life && plan && past && names ? x : 0), all = wide.lines.map(l => l.name)
  const made = async many => { helpers.many = many; const w = wide.make(); for (const n of all) await w.ready(n); return w }, plain = await made(0), helped = await made(2); assert(jobs.some(j => j.what === 'page'), 'no helper has been asked for a map')
  const text = w => all.map(n => { const v = w.get(n); return v instanceof Table ? Array.from(v.v).join() : n === 'life' ? JSON.stringify(v.kinds.map(k => k.n ?? k)) : ['past', 'names', 'plan'].includes(n) ? JSON.stringify(v.events ?? v.list ?? v.places) : String(v) }); const [a, b] = [text(helped), text(plain)]; all.forEach((n, i) => assert.equal(a[i], b[i], `${n} is different if helpers make its maps`))
  for (const n of ['life', 'plan', 'past', 'names', 'water', 'brook', 'told']) { assert.equal(typeof writtenOf(helped.lines[n]), 'string'); assert.equal(helped.why(n, [10, 10]).name, n) } say.push(`a page of ${all.length} lines with every ready-made rule, 200 m wide`)
}

// ---- The large island.
if (!process.env.FAST) {
  const printOf = v => { const md = createHash('md5'), seen = new Set(), go = v => { if (v === null || typeof v !== 'object') { md.update(typeof v === 'function' ? 'f' : String(v)); return } if (ArrayBuffer.isView(v)) { md.update(Buffer.from(v.buffer, v.byteOffset, v.byteLength)); return } if (seen.has(v)) return; seen.add(v); for (const k of Object.keys(v).sort()) if (!['made', 'from', 'wish', 'forms', 'ms', 'field', 'base', 'plan', 'places'].includes(k)) { md.update(k); go(v[k]) } }; go(v); return md.digest('hex') }
  const lines = ['rough', 'rock', 'trails', 'past', 'relics', 'ground', 'crossings', 'murmurs', 'floors'], prints = w => ({ ...Object.fromEntries(lines.map(n => [n, printOf(w.lines.get(n))])), ...Object.fromEntries(w.grown.layers.map((l, i) => [`${i} ${l.of} ${l.name}`, printOf(l)])), forms: w.grown.layers.map(l => l.forms.length).join() }), others = [{ water: 1.2, growth: .8 }, { seed: 3 }, { seed: 12, shape: 'any' }], want = [{}, ...others], twice = {}
  const heard = []; console.error = (...a) => heard.push(a.join(' ').slice(0, 200)); for (const many of [2, 0]) { island.forget(); helpers.many = many; jobs.length = 0; const from = spentHere(); let w = island(want[0]); await w.prepare(); const first = spentHere() - from; twice[many] = [prints(w)]; if (many) { const n = jobs.filter(j => j.what !== 'load').length; assert(n > 15, `helpers have done ${n} things`); say.push(`the first island: ${n} jobs for helpers, ${(jobs.reduce((s, j) => s + j.spent, 0) / 1000).toFixed(1)} s of the processor, and ${(first / 1000).toFixed(1)} s for the page itself`) } for (const o of others) { w = w.change(o); await w.prepare(); twice[many].push(prints(w)); if (many) { const [layer] = w.grown.layers.filter(l => l.from), [x, , z] = layer.rows; assert(w.why('plant', [x, z]), 'a plant that has grown elsewhere does not know why') } } }
  console.error = loud; assert.deepEqual(heard, [], 'a helper complains')
  // In quick succession, as somebody does it who moves things on the map: every island is asked for while helpers still work on the one before it, and then nobody waits for that one any more.
  island.forget(); helpers.many = 2; const said = []; console.error = (...a) => said.push(a.join(' ').slice(0, 200)); let now = null, w = island(want[0]), last = null
  for (const [i, o] of want.entries()) { if (i) w = w.change(o); const mine = now = {}, world = w; last = world.prepare(undefined, () => new Promise(done => { if (now === mine) setTimeout(done) }), () => now === mine); if (i < want.length - 1) await new Promise(done => setTimeout(done, 500 + 900 * i)) }
  await last; console.error = loud; assert.deepEqual(said, [], 'a helper complains'); twice.quick = prints(w); for (const k in twice[0].at(-1)) assert.equal(twice.quick[k], twice[0].at(-1)[k], `${k} is different if islands follow each other quickly`); say.push('three islands, and nobody waits for the first two')
  let n = 0; want.forEach((o, i) => { const [a, b] = [twice[2][i], twice[0][i]]; assert.deepEqual(Object.keys(a), Object.keys(b)); for (const k in a) { assert.equal(a[k], b[k], `island(${JSON.stringify(o)}): ${k} is different if helpers make it`); n++ } }); say.push(`${want.length} islands, ${n} answers: the same with helpers and without`)
}
await rest(); console.log(`elsewhere: ${say.join('; ')}`); process.exit(0)
