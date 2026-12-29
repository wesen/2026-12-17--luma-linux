// The same scenes in one print, at several settings of its slider, as one sheet.
// node test/print.mjs out.png manga 0,.5,1 shore,valley-3,lights-4   (480 x 300 each; add a width as the last argument)
import { serve, open } from './shot.mjs'
import fs from 'node:fs'
const [, , out, style = 'manga', amounts = '.5', files = 'shore', w = 480] = process.argv, h = Math.round(w * .625)
const { s, url } = await serve(), b = await open(), list = files.split(','), steps = amounts.split(',').map(Number)
const p = await b.newPage({ viewport: { width: 1000, height: 700 } })
p.on('pageerror', e => console.log('[error]', e.message.slice(0, 900))); p.on('console', m => { if (m.type() === 'error') console.log('[page]', m.text().slice(0, 900)) })
await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
await p.evaluate(([w, h, x, y]) => { const c = document.createElement('canvas'); c.width = w * x; c.height = h * y; window.sheet = c.getContext('2d') }, [+w, h, steps.length, list.length])
for (const [row, f] of list.entries()) {
  const code = fs.readFileSync(f.includes('/') ? f : `src/demos/${f}.js`, 'utf8'), t = Date.now()
  await p.evaluate(async ([code, w, h, style, steps, row]) => {
    const { Stage } = await import('/site/lib/reverie.js'), c = document.getElementById('c')
    Stage.style = style; Stage.amounts = { ...Stage.amounts, [style]: steps[0] }
    await window.shoot(code, w, h); sheet.drawImage(c, 0, row * h)
    steps.slice(1).forEach((v, k) => { Stage.amounts = { ...Stage.amounts, [style]: v }; window.last.draw(c, w, h); sheet.drawImage(c, (k + 1) * w, row * h) })
  }, [code, +w, h, style, steps, row])
  console.log(f, Date.now() - t, 'ms')
}
fs.writeFileSync(out, Buffer.from((await p.evaluate(() => sheet.canvas.toDataURL('image/png'))).split(',')[1], 'base64'))
await b.close(); s.close()
