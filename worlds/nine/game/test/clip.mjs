// node test/clip.mjs <width> <light|dark> "<selector>|<index>" …  → shots/clip-0.png …   Pictures of places on the page.
import { serve, open } from './shot.mjs'
const [, , w, theme, ...list] = process.argv
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: +w, height: 950 }, colorScheme: theme })
p.on('pageerror', e => console.log('PAGEERROR', e.message.slice(0, 200)))
await p.goto(url + '/site/index.html'); await p.evaluate(() => { window.__steady = 1 }); await p.waitForTimeout(1500)
for (const [n, item] of list.entries()) {
  const [q, i = 0] = item.split('|')
  await p.evaluate(([q, i]) => document.querySelectorAll(q)[i].scrollIntoView({ block: 'start' }), [q, +i]); await p.evaluate(() => scrollBy(0, -90)); await p.waitForTimeout(6000)
  await p.screenshot({ path: `shots/clip-${n}.png` }); console.log(n, item)
}
await b.close(); s.close()
