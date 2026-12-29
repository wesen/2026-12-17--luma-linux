// The strip of chapter 5: one tile of land with fewer and fewer triangles, with the triangles drawn as lines.
import { serve, open } from './shot.mjs'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1000, height: 800 } })
p.on('pageerror', e => console.log('[error]', e.message.slice(0, 300)))
await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
const shares = [1, 1 / 4, 1 / 16, 1 / 64], W = 970, H = 820
for (const [k, share] of shares.entries()) {
  const png = await p.evaluate(async ([share, W, H]) => {
    const R = await import('/site/lib/reverie.js'), { part, kit, ground, hills, points, place } = R
    const land = ground(hills({ size: 13, height: 6.5, layers: 5, seed: 21 })).endless(.5)
    const where = place('Coral Sky').from(-15, 22, 30).look(1.6, -2.4, 1.4).lens(54).mist(0).sun(-60, 34).extent(30).studio()
    const g = R.compile(part('card').emit(kit.patch(land, { side: 32, cut: true, skirt: 5 }).detail(share), points([[0, 0]])), { ground: land }), st = new R.Stage(where); st.session = new R.Session(g, {}); st.show(g); st.tick(1, .02, { at: { x: 99, y: 0, z: 99 } })
    const c = document.createElement('canvas'); st.draw(c, W, H); const out = document.createElement('canvas'); out.width = W; out.height = H; const q = out.getContext('2d'); q.drawImage(c, 0, 0, W, H)
    // The lines: only triangles that face the camera.
    const v = st.camera.matrixWorldInverse.elements, m = st.camera.projectionMatrix.elements; let node; g.each(n => { if (n.shape) node = n }); const { position: P, index: I } = node.shape.mesh(), M = node.matrix, n = Math.round(Math.sqrt(share) * 64)
    const at = i => { const x = P[3 * i] + M[12], y = P[3 * i + 1] + M[13], z = P[3 * i + 2] + M[14], a = v[0] * x + v[4] * y + v[8] * z + v[12], b = v[1] * x + v[5] * y + v[9] * z + v[13], d = v[2] * x + v[6] * y + v[10] * z + v[14]; return [(m[0] * a / -d * .5 + .5) * W, (.5 - m[5] * b / -d * .5) * H] }
    q.beginPath(); for (let t = 0; t < 6 * n * n; t += 3) { const [A, B, C] = [at(I[t]), at(I[t + 1]), at(I[t + 2])]; if ((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) >= 0) continue; q.moveTo(...A); q.lineTo(...B); q.lineTo(...C); q.lineTo(...A) }
    q.strokeStyle = 'rgba(29,24,56,.72)'; q.lineWidth = n > 40 ? .7 : n > 20 ? 1.3 : 2.2; q.lineJoin = 'round'; q.stroke(); return out.toDataURL('image/png')
  }, [share, W, H])
  fs.writeFileSync(`shots/shares-${k}.png`, Buffer.from(png.split(',')[1], 'base64'))
}
await b.close(); s.close()
execFileSync('python3', ['-c', `from PIL import Image,ImageDraw,ImageFont
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
o=Image.new('RGBA',(1984,452),(0,0,0,0)); W=485
for k,n in enumerate(['8,192','2,048','512','128']):
    i=Image.open(f'shots/shares-{k}.png').convert('RGB').resize((W-10,int((W-10)*820/970)),Image.LANCZOS); c=Image.new('RGB',(W,452),'#1d1838'); c.paste(i,(5,5)); d=ImageDraw.Draw(c); d.rectangle((5,411,W-6,446),fill='#fffdf4'); d.text((14,416),f'{n} triangles',fill='#1d1838',font=f); o.paste(c,(k*(W+15),0))
o.save('site/figs/shares.webp',quality=86)`])
console.log('shares')
