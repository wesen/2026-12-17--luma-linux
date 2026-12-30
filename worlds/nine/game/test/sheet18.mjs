// The sheet of small pictures for chapter 18: forty-eight worlds of the finale, eight in a row, drawn by the real stage.
// node test/sheet18.mjs [from [to]]     draws some of them into shots/w18, and when all are there, puts them on site/figs/worlds18.webp and writes site/plays/sheet18.js
import { serve, open } from './shot.mjs'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
const { ROWS, TWELVE } = await import('../site/plays/worlds18.js'), good = ROWS.filter(r => r[1] === 0).map(r => r[0])
export const SHEET = [...new Set([...TWELVE, ...good])].slice(0, 48)
const [from = 0, to = 48] = process.argv.slice(2).map(Number), program = fs.readFileSync('src/demos/world-4.js', 'utf8'), dir = 'shots/w18'
fs.mkdirSync(dir, { recursive: true })
const todo = SHEET.slice(from, to).filter(seed => !fs.existsSync(`${dir}/${seed}.png`))
if (todo.length) {
  const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 640, height: 400 } })
  p.on('pageerror', e => console.log('[error]', e.message.slice(0, 300)))
  await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
  for (const seed of todo) { const r = await p.evaluate(([c, w, h]) => shoot(c, w, h), [program.replace(/^show\(world\(\d+\)\)/m, `show(world(${seed}))`), 640, 400]); await p.locator('#c').screenshot({ path: `${dir}/${seed}.png` }); console.log(seed, JSON.stringify(r)) }
  await b.close(); s.close()
}
if (SHEET.every(seed => fs.existsSync(`${dir}/${seed}.png`))) {
  execFileSync('python3', ['-c', `
from PIL import Image
seeds=${JSON.stringify(SHEET)}
W,H=320,200
out=Image.new('RGB',(W*8,H*6))
for k,s in enumerate(seeds):
    out.paste(Image.open('${dir}/%d.png'%s).convert('RGB').resize((W,H),Image.LANCZOS),((k%8)*W,(k//8)*H))
out.save('site/figs/worlds18.webp',quality=80,method=6)`])
  fs.writeFileSync('site/plays/sheet18.js', `// Written by test/sheet18.mjs: the worlds on site/figs/worlds18.webp, eight in a row. The first twelve are those that are as unlike as possible.\nexport const SHEET = ${JSON.stringify(SHEET)}\n`)
  console.log('sheet', (fs.statSync('site/figs/worlds18.webp').size / 1024).toFixed(0) + ' KB')
} else console.log('still missing', SHEET.filter(seed => !fs.existsSync(`${dir}/${seed}.png`)).length)
