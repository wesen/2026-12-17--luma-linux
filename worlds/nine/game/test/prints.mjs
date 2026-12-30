// Every print of some scenes, each as a file of its own, so that two versions of the printer can be compared.
// node test/prints.mjs out-folder scene,scene 640 ink:.5,paint:.5,manga:.25,manga:.5,woodcut   (+ and four more arguments for another group, in the same browser)
// Then: python3 test/diff.py folder-before folder-after sheet.png
import { serve, open } from './shot.mjs'
import fs from 'node:fs'
const groups = [[]]; for (const a of process.argv.slice(2)) a === '+' ? groups.push([]) : groups.at(-1).push(a)
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1000, height: 700 } })
p.on('pageerror', e => console.log('[error]', e.message.slice(0, 900))); p.on('console', m => { if (m.type() === 'error') console.log('[page]', m.text().slice(0, 900)) })
await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
for (const [out, files = 'shore', w = 640, list = 'ink:.5,paint:.5,manga:.5'] of groups) {
  const h = Math.round(w * .625), prints = list.split(',').map(p => { const [n, v = .5] = p.split(':'); return [n, v] }); fs.mkdirSync(out, { recursive: true })
  for (const f of files.split(',')) {
    const code = fs.readFileSync(f.includes('/') ? f : `src/demos/${f}.js`, 'utf8'), t = Date.now(), name = f.split('/').at(-1).replace('.js', '')
    const shots = await p.evaluate(async ([code, w, h, prints]) => {
      const { Stage } = await import('/site/lib/reverie.js'), c = document.getElementById('c'), got = []
      let first = true
      for (const [style, amount] of prints) {
        Stage.style = style; Stage.amounts = { ...Stage.amounts, [style]: +amount }
        if (first) await window.shoot(code, w, h); else window.last.draw(c, w, h)
        first = false; got.push(c.toDataURL('image/png'))
      }
      return got
    }, [code, +w, h, prints])
    shots.forEach((u, i) => fs.writeFileSync(`${out}/${name}-${prints[i].join('')}.png`, Buffer.from(u.split(',')[1], 'base64')))
    console.log(name, Date.now() - t, 'ms')
  }
}
await b.close(); s.close()
