// The strip of chapter 4: one field with more and more triangles, taken from the playground.
import { serve, open } from './shot.mjs'
import { execFileSync } from 'node:child_process'
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1000, height: 900 }, deviceScaleFactor: 1.3 })
await p.goto(url + '/site/index.html'); await p.evaluate(() => { window.__steady = 1 }); await p.waitForTimeout(1500)
await p.evaluate(() => document.getElementById('net').scrollIntoView({ block: 'center' })); for (let k = 0; k < 40 && !await p.evaluate(() => document.getElementById('net').set); k++) await p.waitForTimeout(400)
await p.evaluate(() => document.querySelector('#net .view').scrollIntoView({ block: 'center' })); await p.waitForTimeout(1500)
for (const n of [6, 12, 24, 48]) { await p.evaluate(v => { const i = document.querySelector('#net input[type=range]'); i.value = v; i.dispatchEvent(new Event('input')) }, n); await p.waitForTimeout(2500); await (await p.$('#net .view')).screenshot({ path: `shots/net-${n}.png` }) }
await b.close(); s.close()
execFileSync('python3', ['-c', `from PIL import Image,ImageDraw,ImageFont
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
o=Image.new('RGBA',(1984,480),(0,0,0,0)); W=485
for k,n in enumerate([6,12,24,48]):
    i=Image.open(f'shots/net-{n}.png').convert('RGB'); h=int(i.height*0.98); w=int(h*W/440); x=(i.width-w)//2; i=i.crop((x,0,x+w,h)).resize((W,440)); c=Image.new('RGB',(W,480),'#1d1838'); c.paste(i.resize((W-10,436)),(5,5)); d=ImageDraw.Draw(c); d.rectangle((5,441,W-6,474),fill='#fffdf4'); d.text((14,444),f'{n} squares',fill='#1d1838',font=f); o.paste(c,(k*(W+15),0))
o.save('site/figs/net.webp',quality=86)`])
console.log('net')
