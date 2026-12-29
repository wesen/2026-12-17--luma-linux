// The small pictures of the print settings: the still life of printer.js in every ready-made print, side by side in one file.
// node test/faces.mjs            writes site/posters/prints.webp
import { serve, open } from './shot.mjs'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1000, height: 700 } })
p.on('pageerror', e => console.log('[error]', e.message.slice(0, 900)))
await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready'); fs.mkdirSync('/tmp/faces', { recursive: true })
const shots = await p.evaluate(async () => {
  const { Stage, prints } = await import('/site/lib/reverie.js'), { PROOF } = await import('/site/lib/printer.js'), c = document.getElementById('c'), got = []
  for (const n in prints) { Stage.style = n; if (!got.length) await window.shoot(PROOF, 480, 300, 3.4); else window.last.draw(c, 480, 300); got.push(c.toDataURL('image/png')) }
  return got
})
shots.forEach((u, i) => fs.writeFileSync(`/tmp/faces/${i}.png`, Buffer.from(u.split(',')[1], 'base64')))
await b.close(); s.close()
execFileSync('python3', ['-c', `
import cv2,numpy as np
n=${shots.length};rows=-(-n//3);im=np.full((rows*180,3*288,3),40,np.uint8)
for i in range(n): im[i//3*180:i//3*180+180,i%3*288:i%3*288+288]=cv2.resize(cv2.imread(f'/tmp/faces/{i}.png'),(288,180),interpolation=cv2.INTER_AREA)
cv2.imwrite('site/posters/prints.webp',im,[cv2.IMWRITE_WEBP_QUALITY,80])`])
console.log(shots.length, 'prints,', Math.round(fs.statSync('site/posters/prints.webp').size / 1000), 'KB')
