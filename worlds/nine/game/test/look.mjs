// The page as a reader sees it, at one or more places: node test/look.mjs out-prefix 1300x850 light contents,chapter-7,years
import { serve, open } from './shot.mjs'
const [, , out, size = '1300x850', theme = 'light', where = 'contents'] = process.argv, [width, height] = size.split('x').map(Number)
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width, height }, colorScheme: theme, reducedMotion: 'reduce' })
p.on('pageerror', e => console.log('PAGEERROR', e.message.slice(0, 300))); p.setDefaultTimeout(120000)
await p.goto(url + '/site/index.html?paged'); await p.waitForTimeout(2500)
for (const id of where.split(',')) {
  await p.evaluate(q => { location.hash = '#' + q; dispatchEvent(new PopStateEvent('popstate')); document.getElementById(q)?.scrollIntoView({ behavior: 'instant' }) }, id); await p.waitForTimeout(7000)
  await p.screenshot({ path: `${out}-${id}.png` }); console.log(id, await p.evaluate(() => [scrollY, document.documentElement.scrollWidth - innerWidth].join(' ')))
}
await b.close(); s.close()
