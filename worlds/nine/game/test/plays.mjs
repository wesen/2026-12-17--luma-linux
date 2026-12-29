// Open playgrounds in the real page, one by one, and take their pictures.
// node test/plays.mjs [id,id] [width] [light|dark] [calm]     calm: as for readers who asked for less motion
import { serve, open } from './shot.mjs'
import fs from 'node:fs'
const [,, which = 'all', w = 1300, theme = 'light', motion] = process.argv
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: +w, height: 900 }, colorScheme: theme, reducedMotion: motion === 'calm' ? 'reduce' : null })
const bad = []; p.on('console', m => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) bad.push(m.text().slice(0, 400)) }); p.on('pageerror', e => bad.push('PAGEERROR ' + e.message.slice(0, 300)))
await p.goto(url + '/site/index.html'); await p.evaluate(() => { window.__steady = 1 }); await p.waitForTimeout(2500)
const ids = which === 'all' ? JSON.parse(fs.readFileSync('test/plays.json')) : which.split(',')
for (const id of ids) {
  const n = bad.length
  if (!await p.$('#' + id)) { console.log(id, 'NOT ON THE PAGE'); continue }
  await p.evaluate(q => document.getElementById(q).scrollIntoView({ block: 'center' }), id)
  for (let k = 0; k < 40 && !await p.evaluate(q => { const e = document.getElementById(q); return e.set || e.tabs || e.querySelector('.values p') }, id); k++) await p.waitForTimeout(500)
  await p.evaluate(q => document.getElementById(q).scrollIntoView({ block: 'center' }), id); await p.waitForTimeout(4000)
  // Some of them work for a while before everything is there (a tick that returns 'more', play.js), and their picture is taken when it is.
  for (let k = 0; k < 240 && await p.evaluate(q => document.getElementById(q).busy, id); k++) await p.waitForTimeout(500)
  const box = await (await p.$('#' + id)).boundingBox()
  await p.setViewportSize({ width: +w, height: Math.max(900, Math.ceil(box.height) + 60) }); await p.evaluate(q => document.getElementById(q).scrollIntoView({ block: 'center' }), id); await p.waitForTimeout(2500)
  await (await p.$('#' + id)).screenshot({ path: `shots/play-${id}.png` })
  await p.setViewportSize({ width: +w, height: 900 })
  console.log(id, Math.round(box.width) + 'x' + Math.round(box.height), bad.slice(n).join(' | ') || 'no errors')
}
console.log('sideways overflow', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth))
await b.close(); s.close()
