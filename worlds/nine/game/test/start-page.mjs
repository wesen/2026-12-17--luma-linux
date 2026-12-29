// How long does the page take until it can be used? node test/start-page.mjs
import { serve, open } from './shot.mjs'
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1200, height: 900 } })
const cdp = await p.context().newCDPSession(p); await cdp.send('Performance.enable')
for (const where of ['', '#chapter-5']) {
  await p.goto('about:blank'); await p.goto(url + '/dist/index.html?paged' + where, { waitUntil: 'load' }); await p.waitForTimeout(300)
  const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(q => [q.name, q.value])), t = await p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { interactive: Math.round(n.domInteractive), ready: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), nodes: document.getElementsByTagName('*').length } })
  console.log(where || 'cover', JSON.stringify(t), 'script', m.ScriptDuration.toFixed(2), 's, style', m.RecalcStyleDuration.toFixed(2), 's, layout', m.LayoutDuration.toFixed(2), 's')
}
await b.close(); s.close()
