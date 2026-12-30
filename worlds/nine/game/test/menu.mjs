// The menu, unfolded, on a wide and on a narrow page: node test/menu.mjs out-prefix
import { serve, open } from './shot.mjs'
const { s, url } = await serve(), b = await open()
for (const [name, width, height] of [['wide', 1300, 850], ['narrow', 390, 780]]) {
  const p = await b.newPage({ viewport: { width, height }, reducedMotion: 'reduce' }); p.setDefaultTimeout(120000)
  p.on('pageerror', e => console.log('PAGEERROR', e.message.slice(0, 300)))
  await p.goto(url + '/site/index.html?paged#chapter-2'); await p.waitForTimeout(2500)
  await p.click('.jump button'); await p.waitForTimeout(500); await p.screenshot({ path: `${process.argv[2]}-${name}.png` })
  console.log(name, await p.evaluate(() => [...document.querySelectorAll('#menu>div:first-child>*')].map(e => (e.tagName === 'B' ? '\n' : '') + e.textContent.trim()).join(' | '))); await p.close()
}
await b.close(); s.close()
