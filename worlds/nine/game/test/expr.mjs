// One scene, printed with presses that are written on the command line, side by side.
// node test/expr.mjs out.jpg shore,village 560 "prints.ink" "prints.manga.set({ light: 1 })" …
import { serve, open } from './shot.mjs'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
const [out, files, w = 560, ...list] = process.argv.slice(2), h = Math.round(w * .625)
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1000, height: 700 } })
p.on('pageerror', e => console.log('[error]', e.message.slice(0, 900))); p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) console.log('[page]', m.text().slice(0, 900)) })
await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
const names = []; fs.mkdirSync('/tmp/expr', { recursive: true })
for (const f of files.split(',')) {
  const code = fs.readFileSync(f.includes('/') ? f : `src/demos/${f}.js`, 'utf8')
  const shots = await p.evaluate(async ([code, w, h, list]) => {
    const R = await import('/site/lib/reverie.js'), c = document.getElementById('c'), got = []; let first = true
    for (const e of list) { try { R.Stage.style = new Function(...Object.keys(R), 'return ' + e)(...Object.values(R)); if (first) await window.shoot(code, w, h); else window.last.draw(c, w, h); first = false; got.push(c.toDataURL('image/png')) } catch (x) { got.push(String(x.message) + ' ' + (x.hint ?? '')) } }
    return got
  }, [code, +w, h, list])
  shots.forEach((u, i) => { if (!u.startsWith('data:')) { console.log(list[i], '→', u); return } const n = `/tmp/expr/${names.length}.png`; fs.writeFileSync(n, Buffer.from(u.split(',')[1], 'base64')); names.push([n, list[i]]) })
}
await b.close(); s.close()
fs.writeFileSync('/tmp/expr/list.json', JSON.stringify(names))
if (names.length) execFileSync('python3', ['-c', `
import cv2,json,numpy as np
L=json.load(open('/tmp/expr/list.json'));cols=min(3,len(L));w,h=${w},${h};rows=-(-len(L)//cols);im=np.full((rows*(h+4),cols*(w+4),3),255,np.uint8)
for i,(f,t) in enumerate(L):
    y,x=(i//cols)*(h+4),(i%cols)*(w+4);im[y:y+h,x:x+w]=cv2.imread(f)[:h,:w];cv2.rectangle(im,(x,y),(x+8*len(t)+10,y+20),(255,255,255),-1);cv2.putText(im,t,(x+5,y+15),cv2.FONT_HERSHEY_SIMPLEX,.45,(0,0,0),1,cv2.LINE_AA)
cv2.imwrite('${out}',im,[cv2.IMWRITE_JPEG_QUALITY,88])`])
console.log(out)
