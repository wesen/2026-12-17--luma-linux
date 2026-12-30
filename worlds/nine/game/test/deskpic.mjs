// Pictures of the desk: node test/deskpic.mjs OUT 7 12f1 … (codes of worlds)
import { serve, open } from './shot.mjs'
const [out, ...codes] = process.argv.slice(2), { s, url } = await serve(), b = await open(), home = process.env.PAGE ?? '/dist/index.html'
for (const code of codes) {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.on('pageerror', e => console.log('PAGEERROR', e.message.slice(0, 300))); await p.addInitScript(() => { window.__rest = 350; window.__size = .3; window.__steady = 1 })
  await p.goto(url + home + '?paged#explore=' + code); await p.waitForSelector('.explore', { timeout: 120000 }); await p.waitForTimeout(6000); await p.screenshot({ path: `${out}-${code}.png` }); console.log(code, (await p.textContent('.x-board h1').catch(() => '')), '|', (await p.textContent('.x-plan p').catch(() => 'no plan')).slice(0, 200)); await p.close()
}
await b.close(); s.close?.(); process.exit(0)
