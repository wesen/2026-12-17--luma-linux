// Photographs of the composed views along the ring, for the instrument ring26: flock /tmp/island.lock node tools/views26.mjs [view,view …]
// It takes 20 seconds for each view, keeps them as shots/view26-<key>.png, and joins all that are there into site/figs/ring26.webp. JOIN=1 only joins.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { atlas } from '../site/lib/atlas.js'
const world = atlas({}), WIDE = 480, HIGH = 300, COLS = 6, all = world.vistas.filter(v => v.second !== null).sort((a, b) => a.second - b.second), only = process.argv[2]?.split(','), file = v => `shots/view26-${v.key}.png`
if (!process.env.JOIN) {
  const { serve, open } = await import('../test/shot.mjs'), { s, url } = await serve(), b = await open()
  for (const v of all) {
    if (only && !only.includes(v.key)) continue
    // A page of its own for every view, because all of them together would need more memory than a small computer has.
    const p = await b.newPage({ viewport: { width: 800, height: 500 } }); p.on('pageerror', e => console.log('[error]', e.message.slice(0, 300)))
    await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready'); await p.evaluate(() => import('/site/lib/atlas.js').then(m => { window.atlas = m.atlas }))
    const hour = (world.options.hour + v.second / 100) % 24
    try { await p.evaluate(code => shoot(code, 800, 500, 1.7, {}, null), `const w = atlas({})\nw.now.hour = ${hour}\nconst [p, where] = w.scene({ about: [${v.from[0]}, ${v.from[2]}] })\nshow(p, where.view({ from: [${v.from}], look: [${v.look}], lens: ${v.lens} }))`); await p.locator('#c').screenshot({ path: file(v) }); console.log(v.key) } catch (e) { console.log(v.key, 'FAILED', e.message.split('\n')[0]) }
    await p.close()
  }
  await b.close(); s.close()
}
const list = all.filter(v => fs.existsSync(file(v)))
execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image
files=sys.argv[1:]; n=len(files); im=Image.new('RGB',(${WIDE}*${COLS},${HIGH}*((n+${COLS}-1)//${COLS})),'#1d1838')
for i,f in enumerate(files): im.paste(Image.open(f).convert('RGB').resize((${WIDE},${HIGH}),Image.LANCZOS),(i%${COLS}*${WIDE},i//${COLS}*${HIGH}))
im.save('site/figs/ring26.webp',quality=72,method=6)`, ...list.map(file)])
fs.writeFileSync('site/plays/ring26-views.js', `// Written by tools/views26.mjs: the pictures of site/figs/ring26.webp. Each has the second of the walk, and what one sees.
export const VIEWS = { wide: ${WIDE}, high: ${HIGH}, cols: ${COLS}, list: ${JSON.stringify(list.map(v => [Math.round(v.second), `${v.title}: ${v.shape}`]))} }
`)
console.log(list.length, 'views', fs.statSync('site/figs/ring26.webp').size, 'bytes')
