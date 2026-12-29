// Pictures for the cards of the field guide: one specimen each, beside the traveler.
// node test/cards.mjs [name,name] [size]        → site/posters/wilds/name.webp
import { serve, open } from './shot.mjs'
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'
const [,, which, size = 208] = process.argv, { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 640, height: 640 } })
p.on('pageerror', e => console.log('[error]', e.message.slice(0, 300)))
await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
await p.evaluate(async () => { window.N = await import('/site/lib/notes.js') })
const names = which && which !== 'all' ? which.split(',') : await p.evaluate(() => Object.keys(N.notes))
for (const n of names) {
  const code = `const { part: all, where } = window.N.show('${n}', (() => { const h = window.N.habits, f = new Function(...Object.keys(h), 'made', 'return made' + (window.N.notes['${n}'].habit ?? '')); return f(...Object.values(h), kit['${n}']()) })()); show(all, where)`
  try { const r = await p.evaluate(([c]) => shoot(c, 640, 640, 1.7), [code]); await p.locator('#c').screenshot({ path: `shots/card-${n}.png` }); execFileSync('python3', ['-c', `from PIL import Image;Image.open('shots/card-${n}.png').convert('RGB').resize((${size},${size}),Image.LANCZOS).save('site/posters/wilds/${n}.webp',quality=82)`]); console.log(n, r.copies, 'copies', r.tris, 'triangles') } catch (e) { console.log(n, 'FAILED', e.message.slice(0, 300)) }
}
await b.close(); s.close()
