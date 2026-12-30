// The first look on several islands, without anything that lies over the picture: node test/arrivals.mjs OUT CODE CODE …
import { serve, open } from './shot.mjs'
const [out, ...codes] = process.argv.slice(2), { s, url } = await serve(), home = process.env.PAGE ?? '/dist/index.html', lib = home.replace(/index\.html$/, 'lib/explore.js')
for (const code of codes) {
  const b = await open(), p = await b.newPage({ viewport: { width: 1360, height: 850 } }); p.on('pageerror', e => console.log('PAGEERROR', e.message.slice(0, 300)))
  try {
    await p.addInitScript(() => { window.__rest = 350; window.__size = 1; window.__steady = 1 }); await p.goto(url + home + '?paged#explore=' + code)
    const ask = (f, ...more) => p.evaluate(async ([f, more, lib]) => { const m = await import(lib); return (0, eval)(`(${f})`)(m.inside(), ...more) }, [f.toString(), more, lib]), until = async (f, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if (await ask(f).catch(() => false)) return true; await p.waitForTimeout(400) } return false }
    await p.waitForSelector('.explore', { timeout: 120000 }); await p.waitForTimeout(1500); await p.click('.x-go'); const inside = await until(v => v.at === 'walk' && !v.el.classList.contains('at-desk') && !v.making, 240000)
    // Everything that one sees from here has to be made first.
    const complete = await until(v => !(v.walk.stage?.waiting > 0), 60000); await p.keyboard.press('h'); await p.waitForTimeout(6000); await p.screenshot({ path: `${out}-${code}.png` }); console.log(code, inside, complete ? 'complete' : 'something was still missing')
  } catch (e) { console.log(code, e.message.slice(0, 300)) } await b.close()
}
s.close?.(); process.exit(0)
