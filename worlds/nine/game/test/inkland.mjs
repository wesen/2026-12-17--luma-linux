// The land as somebody would draw it with a pen, without a browser: the ground, the landmarks, and everything that has been put down there. For looking at districts while the browser is somebody else's.
//   node test/inkland.mjs out.jpg "too many windows @ yard: 17.4,-30 > -2,10,4, 60" "a row @ sands: 17,-10.6 > 0,-10.6,.6" …
// The numbers are those of the district: from u,v (and how high above the ground, usually 1.6), then where to, u,v,up and the lens. W=600 H=380 COLS=2 SEED=1 REACH=130. NIGHT=1: paper lines on black.
import { inked } from './inked.mjs'
import { png } from './peek.mjs'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { atlas } from '../site/lib/atlas.js'
import { part, aloft, kindOf } from '../site/lib/core.js'
import * as landmarks from '../site/lib/landmarks.js'
const E = process.env, W = +(E.W ?? 600), H = +(E.H ?? 380), COLS = +(E.COLS ?? 2), REACH = +(E.REACH ?? 130), SS = 2, [, , out, ...cells] = process.argv, t0 = performance.now(), world = atlas({ seed: +(E.SEED ?? 1) }), high = (x, z) => world.tables.height.at(x, z), once = aloft([[0, 0, 0]]), DEG = 180 / Math.PI; console.log('the land', Math.round(performance.now() - t0), 'ms')
// The ground in rings: close to the eye every half meter, and farther away less often.
function ground([ex, , ez], front) {
  const P = [], N = [], I = [], id = new Map(), put = (x, z) => { const k = `${x},${z}`; if (!id.has(k)) { id.set(k, P.length / 3); P.push(x, high(x, z), z); const n = [high(x - .5, z) - high(x + .5, z), 1, high(x, z - .5) - high(x, z + .5)], l = Math.hypot(...n); N.push(...n.map(v => v / l)) } return id.get(k) }
  let inner = 0; for (const [step, far] of [[.5, 14], [1, 32], [2, 72], [4, REACH + 40]]) { const cx = Math.round(ex / 8) * 8, cz = Math.round(ez / 8) * 8, F = Math.ceil(far / 8) * 8; for (let x = cx - F; x < cx + F; x += step) for (let z = cz - F; z < cz + F; z += step) { if (Math.max(Math.abs(x + step / 2 - cx), Math.abs(z + step / 2 - cz)) < inner || !front(x, z, 8)) continue; const a = put(x, z), b = put(x, z + step), c = put(x + step, z), d = put(x + step, z + step); I.push(a, b, c, c, b, d) } inner = F }
  return { mesh: { position: P, normal: N, index: I }, m: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], tint: 'sun', name: 'ground' }
}
const cols = Math.min(COLS, cells.length), rows = Math.ceil(cells.length / cols), BW = W * SS * cols, BH = H * SS * rows, big = new Uint8Array(BW * BH * 3).fill(239), names = []
cells.forEach((cell, n) => {
  const [title, how] = cell.split('@'), [key, line] = how.split(':'), p = world.places.find(p => p.key === key.trim()), [a, b] = line.split('>').map(v => v.split(',').map(Number)), at = ([u, v, up = 1.6]) => { const [x, z] = p.place(u, v); return [x, high(x, z) + up, z] }, from = at(a), look = at(b.slice(0, 3)), lens = b[3] ?? 60, t = performance.now(); names.push(title.trim())
  const dx = look[0] - from[0], dz = look[2] - from[2], l = Math.hypot(dx, dz) || 1, wide = Math.tan(lens / DEG / 2) * W / H, front = (x, z, more = 4) => { const s = ((x - from[0]) * dx + (z - from[2]) * dz) / l, q = Math.abs((x - from[0]) * dz - (z - from[2]) * dx) / l; return s > -more && s < REACH + more && q < wide * Math.max(0, s) + more }
  let all = part('land'); for (const g of world.grown.layers) { const R = g.rows; for (let i = 0; i < R.length; i += 10) { if (!front(R[i], R[i + 2], 9)) continue; const form = g.forms?.[R[i + 7]]; if (form) all = all.emit(kindOf(form) === 'part' ? part('thing').size(R[i + 6]).emit(form, once) : part('thing').shape(form).size(R[i + 6]), aloft([[R[i], R[i + 1], R[i + 2], R[i + 3] * DEG]])) } }
  for (const w of world.wonders) if (!world.places.some(p => p.wonders?.some(q => q.own && q.key === w.key)) && front(w.at[0], w.at[1], 34)) try { const thing = landmarks.at(w.key, w, world); if (thing) all = all.emit(thing, aloft([[w.at[0], w.y ?? high(...w.at), w.at[1], w.turn]])) } catch (e) { console.log(w.key, e.message) }
  for (const q of world.places) for (const m of q.moves?.(q, world) ?? []) if (m.part && !['arms', 'waiting'].includes(m.key) && front(m.at[0], m.at[1], 4)) all = all.emit(m.part, aloft([[m.at[0], m.y - world.options.water, m.at[1], m.turn]]))
  const { px, w, h, tris } = inked(all, { from, look, lens, w: W * SS, h: H * SS, more: [ground(from, front)] }), x0 = (n % cols) * w, y0 = Math.floor(n / cols) * h; for (let y = 0; y < h; y++) big.set(px.subarray(y * w * 3, (y + 1) * w * 3), ((y0 + y) * BW + x0) * 3); console.log(title.trim().padEnd(24), tris, 'triangles', Math.round(performance.now() - t), 'ms')
})
const file = out.replace(/\.jpg$/, '.big.png'); fs.writeFileSync(file, png(big, BW, BH)); execFileSync('python3', ['-c', `import json\nfrom PIL import Image, ImageDraw, ImageFont\nim=Image.open('${file}').convert('RGB').resize((${BW / SS},${BH / SS}),Image.LANCZOS); d=ImageDraw.Draw(im); f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',12)\nfor i,n in enumerate(json.loads(${JSON.stringify(JSON.stringify(names))})): d.text((${W}*(i%${cols})+8,${H}*(i//${cols})+${H}-18),n,fill=(120,110,95),font=f)\nim.save('${out}',quality=88)`]); fs.unlinkSync(file); console.log(out); process.exit(0)
