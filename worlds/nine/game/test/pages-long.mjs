// What does the page hold after a reader has gone through many chapters without loading it anew? node test/pages-long.mjs [chapter-1,chapter-2,…]     (the packed book)
import { serve, open } from './shot.mjs'
import { execSync } from 'node:child_process'
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1200, height: 900 } }); p.setDefaultTimeout(120000)
await p.addInitScript(() => { window.__size = .4; window.__rest = 3000; window.__steady = 1 }); await p.goto(url + '/dist/index.html?paged'); await p.waitForTimeout(1500); const cdp = await p.context().newCDPSession(p); await cdp.send('Performance.enable')
const ids = process.argv[2]?.split(',') ?? await p.evaluate(() => [...document.querySelectorAll('article.chapter')].map(a => a.dataset.page)), mb = v => Math.round(v / 1048576)
const rss = () => execSync("ps -eo rss,args | grep 'type=renderer\\|type=gpu-process' | grep -v grep | awk '{print int($1/1024), ($0 ~ /gpu-process/ ? \"gpu\" : \"page\")}'").toString().trim().split('\n').join(', ')
for (const id of ids) {
  await p.evaluate(q => { location.hash = '#' + q; dispatchEvent(new PopStateEvent('popstate')) }, id); await p.waitForTimeout(400)
  for (const q of await p.locator(`[data-page="${id}"] play-ground, [data-page="${id}"] demo-view`).elementHandles()) { await q.scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(700) }
  await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(q => [q.name, q.value])), kept = await p.evaluate(() => ({ canvases: document.querySelectorAll('canvas').length, gl: window.__contexts?.size ?? null }))
  console.log(id.padEnd(11), 'heap', String(mb(m.JSHeapUsedSize)).padStart(5), 'MB   nodes', m.Nodes, '  listeners', m.JSEventListeners, '  canvases', kept.canvases, '  processes', rss())
}
await b.close(); s.close?.(); process.exit(0)
