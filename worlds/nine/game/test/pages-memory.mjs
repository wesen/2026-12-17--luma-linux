// How much memory does the page hold after a reader has been through some chapters? node test/pages-memory.mjs chapter-1,chapter-2,…
import { serve, open } from './shot.mjs'
import { execSync } from 'node:child_process'
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 }), bad = []
p.setDefaultTimeout(180000); await p.addInitScript(() => { window.__size = .3; window.__rest = 4000; window.__steady = 1; window.__kept = +(new URLSearchParams(location.search).get('kept') ?? 8) })
p.on('pageerror', e => bad.push('PAGEERROR ' + e.message.slice(0, 200))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|GPU stall/.test(m.text())) bad.push(m.text().slice(0, 300)) })
await p.goto(url + '/site/index.html?paged&kept=' + (process.argv[3] ?? 8)); await p.waitForTimeout(1500)
const cdp = await p.context().newCDPSession(p); await cdp.send('Performance.enable')
const rss = () => { const rows = execSync('ps -eo pid,ppid,rss,args').toString().trim().split('\n').slice(1).map(l => l.trim().split(/\s+/)).map(r => ({ pid: +r[0], up: +r[1], mb: Math.round(+r[2] / 1024), what: r.slice(3).join(' ') })), mine = new Set([process.pid]); for (let k = 0; k < 6; k++) rows.forEach(r => mine.has(r.up) && mine.add(r.pid)); return rows.filter(r => mine.has(r.pid) && /--type=(gpu-process|renderer)/.test(r.what)).map(r => `${r.what.match(/--type=([\w-]+)/)[1]} ${r.mb} MB`).join(', ') }
for (const id of process.argv[2].split(',')) {
  const t = Date.now(); await p.evaluate(q => { location.hash = '#' + q; dispatchEvent(new PopStateEvent('popstate')) }, id); await p.waitForTimeout(400)
  const list = await p.evaluate(q => [...document.querySelectorAll(`[data-page="${q}"] demo-view, [data-page="${q}"] play-ground`)].map(e => e.id), id), dead = []
  for (const i of list) { await p.evaluate(q => document.getElementById(q).scrollIntoView({ block: 'center' }), i); let ok = false; for (let k = 0; k < 80 && !(ok = await p.evaluate(q => { const e = document.getElementById(q); return e.set || e.graph && e.classList.contains('drawn') }, i)); k++) await p.waitForTimeout(200); if (!ok) dead.push(i) }
  await cdp.send('HeapProfiler.collectGarbage'); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(q => [q.name, q.value]))
  console.log(id, list.length, 'views,', 'heap', Math.round(m.JSHeapUsedSize / 1e6), 'MB, scenes built now', await p.evaluate(() => [...document.querySelectorAll('demo-view')].filter(d => d.stage).length), '|', rss(), dead.length ? 'NOT DRAWN: ' + dead : '', Math.round((Date.now() - t) / 1000) + ' s')
}
// Back to the first scene of the first chapter: it has to be built again.
const first = process.argv[2].split(',')[0]; await p.evaluate(q => { location.hash = '#' + q; dispatchEvent(new PopStateEvent('popstate')) }, first); const one = await p.evaluate(q => document.querySelector(`[data-page="${q}"] demo-view`).id, first)
await p.evaluate(q => document.getElementById(q).scrollIntoView({ block: 'center' }), one); await p.waitForTimeout(6000); console.log('back at', one, await p.evaluate(q => { const e = document.getElementById(q); return [!!e.graph, e.classList.contains('drawn'), e.canvas.width] }, one))
console.log(bad.slice(0, 5).join('\n') || 'no errors'); await b.close(); s.close()
