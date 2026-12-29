// How long does the longest step take while plants are made? They are made while somebody walks, so each step has to be short. Needs Chrome.      node test/pieces.mjs
import {resolve} from 'node:path'
const {open} = await import(resolve('test/browser.mjs')), b = await open({width: 640, height: 400})
try {
  console.log(await b.page.evaluate(async () => {
    const get = p => import(p); await get('/lib/even.js'); const [R, { Vast }, C] = await Promise.all(['/lib/reverie.js', '/luma/vast.js', '/luma/cast.js'].map(get)); await R.compiler()
    const {scenery} = new Vast(R.place('Spore Reach').lens(50), {kinds: C.KINDS, table: C.TABLE, fixed: C.FIXED, clear: C.clear, growth: C.growth}), rows = [], steps = []
    for (const name of Object.keys(C.KINDS)) { const g = scenery.finish(name); let all = 0, most = 0; for (;;) { const t = performance.now(), {done} = g.next(), d = performance.now() - t; all += d; steps.push(d); most = Math.max(most, d); if (done) break } rows.push({name, all, most}) }
    const r = Math.round, over = n => steps.filter(d => d > n).length, sum = steps.reduce((a, d) => a + d, 0)
    return `${rows.length} kinds in ${r(sum)} ms and ${steps.length} steps. Longer than 4 ms: ${over(4)}, 8: ${over(8)}, 16: ${over(16)}, 33: ${over(33)}\nlongest steps: ${rows.sort((a, b) => b.most - a.most).slice(0, 12).map(o => `${o.name} ${r(o.most)}`).join(', ')}\nmost work: ${rows.sort((a, b) => b.all - a.all).slice(0, 10).map(o => `${o.name} ${r(o.all)}`).join(', ')}`
  }))
} catch (e) { console.log('FAILED', String(e.message).slice(0, 600), b.wrong.slice(0, 2)); process.exitCode = 1 } finally { await b.close() }
process.exit()
