// node test/probe.mjs <width> <id> "<expression with e as the element>"
import { serve, open } from './shot.mjs'
const [, , width, id, code] = process.argv
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: +width, height: 850 } })
p.on('pageerror', e => console.log('PAGEERROR', e.message.slice(0, 300)))
await p.goto(url + '/site/index.html'); await p.evaluate(() => { window.__steady = 1 }); await p.waitForTimeout(1200)
await p.evaluate(q => document.getElementById(q).scrollIntoView({ block: 'center' }), id)
for (let k = 0; k < 40 && !await p.evaluate(q => { const e = document.getElementById(q); return e.set || e.graph }, id); k++) await p.waitForTimeout(400)
await p.waitForTimeout(1200)
console.log(JSON.stringify(await p.evaluate(([q, code]) => { const e = document.getElementById(q); return new Function('e', 'return ' + code)(e) }, [id, code]), null, 1))
await b.close(); s.close()
