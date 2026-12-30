// Draw every still of the book again, and keep the new one only where somebody would see a difference.
// node test/redraw.mjs [part/parts] [name,name…]      1/2 and 2/2 share the work between two browsers.   What has changed stands in /tmp/redrawn-<part>.txt
import { serve, open } from './shot.mjs'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
const [part, parts] = (process.argv[2] ?? '1/1').split('/').map(Number), only = process.argv[3] && (fs.existsSync(process.argv[3]) ? fs.readFileSync(process.argv[3], 'utf8').trim() : process.argv[3]).split(',')          // names, or a file with names
const all = (only ?? JSON.parse(fs.readFileSync('test/used.json'))).filter((_, i) => i % parts === part - 1), walks = JSON.parse(fs.readFileSync('test/walks.json')), log = `/tmp/redrawn-${part}.txt`
const known = fs.existsSync(log) ? new Set(fs.readFileSync(log, 'utf8').split('\n').map(l => l.split(' ')[0])) : new Set()          // after an interruption it goes on where it was
fs.mkdirSync('/tmp/redraw', { recursive: true })
const compare = `
import sys, os
from PIL import Image, ImageChops
import numpy as np
png, old, out = sys.argv[1:4]
new = Image.open(png).convert('RGB'); a = np.asarray(new.resize((300, 188), Image.BOX), dtype=float); b = np.asarray(Image.open(old).convert('RGB').resize((300, 188), Image.BOX), dtype=float) if os.path.exists(old) else a * 0 + 999
d = np.abs(a - b).mean(axis=2); h, w = d.shape; blocks = d[:h // 10 * 10, :w // 10 * 10].reshape(h // 10, 10, w // 10, 10).mean(axis=(1, 3))
mean, most = d.mean(), blocks.max(); keep = mean > 1.6 or most > 14
if keep:
    new.save(out, quality=80)
    if os.path.getsize(out) > 210000: new.resize((960, 600), Image.LANCZOS).save(out, quality=60)
print(f'{mean:.2f} {most:.1f} ' + ('NEW' if keep else 'same'))`
const { s, url } = await serve(); let b, p
const inTime = (job, seconds) => Promise.race([job, new Promise((_, no) => setTimeout(() => no(new Error('took longer than ' + seconds + ' s')), 1000 * seconds))])          // a browser that has died does not answer any more
const begin = async () => { b = await open(); p = await b.newPage({ viewport: { width: 1200, height: 750 } }); p.setDefaultTimeout(180000); await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready') }
await begin(); let n = 0
for (const name of all) {
  if (known.has(name)) continue
  const f = fs.existsSync(`test/fixed/${name}.js`) ? `test/fixed/${name}.js` : `src/demos/${name}.js`, walk = walks[name] ?? null, png = `/tmp/redraw/${name}.png`
  for (let again = 0; again < 2; again++) try {
    await inTime(p.evaluate(([c, walk]) => shoot(c, 1200, 750, 1.7, walk?.orbit ?? {}, walk), [fs.readFileSync(f, 'utf8'), walk]), 170); await inTime(p.locator('#c').screenshot({ path: png }), 40)
    const said = execFileSync('python3', ['-c', compare, png, `site/posters/${name}.webp`, `/tmp/redraw/${name}.webp`]).toString().trim(); fs.appendFileSync(log, `${name} ${said}\n`); fs.unlinkSync(png); break
  } catch (e) { if (again) fs.appendFileSync(log, `${name} FAILED ${e.message.slice(0, 160).replace(/\n/g, ' ')}\n`); else { await inTime(b.close(), 5).catch(() => {}); await begin() } }
  if (++n % 40 === 0) { await b.close(); await begin() }          // a fresh browser now and then, so that memory does not pile up
}
await b.close(); s.close(); console.log('done', part)
