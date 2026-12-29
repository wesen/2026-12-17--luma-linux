// The buttons that copy the library and the page of one's own: is the right text on the clipboard after a click?   node test/take.mjs   (after node build.mjs and node pack.mjs)
import fs from 'node:fs'
import { open, serve } from './shot.mjs'
const { s, url } = await serve(), b = await open(), c = await b.newContext({ viewport: { width: 1100, height: 800 }, permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage(), bad = []
p.on('pageerror', e => bad.push(e.message.slice(0, 200)))
await p.addInitScript(() => { window.__size = .4; window.__rest = 2000 }); await p.goto(url + '/dist/index.html?paged#onward'); await p.waitForTimeout(2500)
const lib = fs.readFileSync('dist/worlds.js', 'utf8'), own = await p.evaluate(() => document.querySelector('#own-page').textContent.trim() + '\n')
for (const [from, want] of [['worlds.js', lib], ['#own-page', own]]) {
  const button = p.locator(`[data-take="${from}"]`); await button.scrollIntoViewIfNeeded(); await p.waitForTimeout(600); await button.click(); await p.waitForTimeout(900)
  const got = await p.evaluate(() => navigator.clipboard.readText()), says = await button.evaluate(b => b.nextElementSibling.textContent)
  const same = got.replace(/\r\n/g, '\n') === want; if (!same) bad.push(from + ' differs'); console.log(same ? 'ok  ' : 'FAIL', from, got.length, 'characters |', says)
}
await p.locator('[data-take="worlds.js"]').scrollIntoViewIfNeeded(); await p.screenshot({ path: 'shots/take.png' }); await b.close(); s.close()
console.log('errors:', bad.join(' | ') || 'none'); process.exit(bad.length ? 1 : 0)
