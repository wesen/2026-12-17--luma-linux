// What does a press on a playground's picture deliver?
import { serve, open } from './shot.mjs'
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1300, height: 900 } })
p.on('pageerror', e => console.log('PAGEERROR', e.message.slice(0, 300)))
await p.goto(url + '/site/index.html'); await p.evaluate(() => { window.__steady = 1 }); await p.waitForTimeout(1500)
for (const id of ['pile', 'sculpture']) {
  await p.evaluate(q => document.getElementById(q).scrollIntoView({ block: 'center' }), id)
  for (let k = 0; k < 40 && !await p.evaluate(q => document.getElementById(q).set, id); k++) await p.waitForTimeout(400)
  await p.evaluate(q => document.getElementById(q).scrollIntoView({ block: 'center' }), id); await p.waitForTimeout(1500)
  const v = await (await p.$(`#${id} .view canvas`)).boundingBox(); console.log(id, JSON.stringify(v))
  await p.evaluate(q => { const v = document.getElementById(q).scenes[0]; window.__got = []; const f = v.ons.brush; v.ons.brush = (at, how) => { window.__got.push([how, at && [at.x, at.y, at.z].map(n => +n.toFixed(2))]); f(at, how) } }, id)
  const x = v.x + v.width * .5, y = Math.min(880, v.y + v.height * .62)
  console.log('at', x, y, await p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e?.tagName + '.' + e?.className }, [x, y]))
  await p.mouse.move(x, y); await p.mouse.down(); await p.waitForTimeout(5000); await p.mouse.up(); await p.waitForTimeout(1500)
  console.log(JSON.stringify(await p.evaluate(() => window.__got)), await p.evaluate(q => [...document.querySelectorAll(`#${q} .say`)].map(e => e.textContent).join(' | '), id))
}
await b.close(); s.close()
