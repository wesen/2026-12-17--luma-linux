// How much does the sieve leave out? The numbers for the text of chapter 19, written to checks/sieve.json.   node test/sieveaway.mjs [scene,scene]
import { serve, open } from './shot.mjs'; import fs from 'node:fs'
const list = process.argv[2]?.split(',') ?? ['way-1', 'way-2', 'road-5', 'journey-4'], { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1200, height: 750 } }), all = fs.existsSync('checks/sieve.json') ? JSON.parse(fs.readFileSync('checks/sieve.json')) : {}
p.on('pageerror', e => console.log('[error]', e.message.slice(0, 400))); await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
for (const name of list) {
  await p.evaluate(([c]) => shoot(c, 1200, 750, 1.7), [fs.readFileSync(`src/demos/${name}.js`, 'utf8')])
  all[name] = await p.evaluate(async () => { const { Stage } = await import('/site/lib/reverie.js'), st = window.last, c = document.querySelector('#c'), go = on => { Stage.sieves = on; st.dirtyShadow = true; st.draw(c, 1200, 750); return [Math.round(st.told.sent), st.told.orders] }, [whole, orders] = go(false), [drawn, few] = go(true); return { whole, drawn, orders, few } }); console.log(name, JSON.stringify(all[name]))
}
fs.writeFileSync('checks/sieve.json', JSON.stringify(all, null, 1)); await b.close(); s.close()
