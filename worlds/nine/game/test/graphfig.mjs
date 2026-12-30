// A still picture of the engine's graph, right after a slider has moved.
import { serve, open } from './shot.mjs'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1300, height: 1300 }, deviceScaleFactor: 1.6 })
p.on('pageerror', e => console.log('PAGEERROR', e.message))
await p.goto(url + '/site/index.html'); await p.evaluate(() => { window.__steady = 1 }); await p.waitForTimeout(1500)
await p.evaluate(() => document.getElementById('graph-demo').scrollIntoView({ block: 'center' }))
for (let k = 0; k < 60 && !await p.evaluate(() => document.querySelector('#graph-demo svg rect')); k++) await p.waitForTimeout(400)
await p.waitForTimeout(1500)
await p.evaluate(() => { const i = document.querySelector('#graph-demo input[type=range]'); i.value = 6.4; i.dispatchEvent(new Event('input', { bubbles: true })) })
await p.waitForTimeout(900)
const hot = await p.evaluate(() => [...document.querySelectorAll('#graph-demo .hot text:first-of-type')].map(t => t.textContent)), all = await p.evaluate(() => [...document.querySelectorAll('#graph-demo .site text:first-of-type')].map(t => t.textContent))
console.log('boxes', all.join(' '), '| red', hot.join(' '))
fs.writeFileSync('test/graph.json', JSON.stringify({ all, hot }))
const svg = await p.$('#graph-demo svg'), png = await svg.screenshot(); fs.writeFileSync('shots/graph.png', png)
execFileSync('python3', ['-c', `from PIL import Image\nImage.open('shots/graph.png').convert('RGB').save('site/figs/graph.webp',quality=90,method=6)`])
await b.close(); s.close()
