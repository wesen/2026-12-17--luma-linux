// A strip of still pictures from a flat playground, at several steps of its timeline.
// node test/flatstrip.mjs name playground step,step,step "label|label|label" [columns]
import { serve, open } from './shot.mjs'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
const [, , name, id, steps, labels, cols] = process.argv, at = steps.split(','), said = labels.split('|')
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1300, height: 900 }, deviceScaleFactor: 1.4 }), sheet = await b.newPage({ viewport: { width: 1240, height: 900 }, deviceScaleFactor: 1.6 })
p.on('pageerror', e => console.log('PAGEERROR', e.message))
await p.goto(url + '/site/index.html'); await p.evaluate(() => { window.__steady = 1 }); await p.waitForTimeout(1500)
await p.evaluate(q => document.getElementById(q).scrollIntoView({ block: 'center' }), id)
for (let k = 0; k < 40 && !await p.evaluate(q => document.getElementById(q).set, id); k++) await p.waitForTimeout(400)
await p.waitForTimeout(1500)
const shots = []
for (const k of at) { await p.evaluate(([q, k]) => { const i = document.querySelector(`#${q} .timeline input`); i.value = k === 'end' ? i.max : k; i.dispatchEvent(new Event('input', { bubbles: true })) }, [id, k]); await p.waitForTimeout(300); shots.push(await p.evaluate(q => document.querySelector(`#${q} .flat-view canvas`).toDataURL('image/png'), id)) }
const ratio = await p.evaluate(q => { const c = document.querySelector(`#${q} .flat-view canvas`); return c.width / c.height }, id)
await sheet.goto(url + '/test/shot.html')
await sheet.setContent(`<style>@font-face{font-family:Syne;src:url(${url}/site/fonts/syne.woff2);font-weight:400 800}body{margin:0;background:transparent}#s{display:grid;gap:9px;grid-template-columns:repeat(${cols ?? shots.length},1fr);width:1240px}div div{position:relative;border:3px solid #1d1838;background:#fffdf4;overflow:hidden;aspect-ratio:${ratio}}img{width:100%;height:100%;object-fit:cover;display:block}span{position:absolute;left:0;top:0;background:#fffdf4;border-right:3px solid #1d1838;border-bottom:3px solid #1d1838;color:#1d1838;font:700 17px/1.25 Syne;padding:5px 12px 6px}</style><div id="s">${shots.map((u, i) => `<div><img src="${u}"><span>${said[i]}</span></div>`).join('')}</div>`)
await sheet.evaluate(() => document.fonts.ready); await sheet.waitForTimeout(300)
fs.writeFileSync('shots/flat.png', await sheet.locator('#s').screenshot({ omitBackground: true })); execFileSync('python3', ['-c', `from PIL import Image\nImage.open('shots/flat.png').save('site/figs/${name}.webp',quality=86,method=6)`])
console.log(name, shots.length, 'panels', (fs.statSync(`site/figs/${name}.webp`).size / 1024).toFixed(0) + ' KB')
await b.close(); s.close()
