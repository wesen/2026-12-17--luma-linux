// How bright are the scenes when they are drawn, and how bright in true light? node test/howbright.mjs out demo,demo… [paths] [width]
import fs from 'node:fs'
import { serve, open } from './shot.mjs'
const [, , out, ids, paths = 10, width = 640] = process.argv, { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: +width, height: 700 } }); p.on('pageerror', e => console.log('[error]', e.message.slice(0, 200)))
await p.goto(url + '/site/index.html'); await p.evaluate(() => { window.__steady = 1 }); await p.waitForTimeout(1500); const rows = []
for (const id of ids.split(',')) {
  const r = await p.evaluate(async ([id, paths]) => {
    const wait = ms => new Promise(r => setTimeout(r, ms)), e = document.getElementById(id); if (!e) return null; e.scrollIntoView({ block: 'center' }); for (let k = 0; k < 150 && !(e.stage && e.classList.contains('drawn')); k++) await wait(200); await wait(1500)
    const mean = () => { const c = document.createElement('canvas'); c.width = 96; c.height = 54; const g = c.getContext('2d'); g.drawImage(e.canvas, 0, 0, 96, 54); const d = g.getImageData(0, 0, 96, 54).data; let light = 0, log = 0; const all = []; for (let i = 0; i < d.length; i += 4) { const v = (.2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]) / 255; light += v; all.push(v) } all.sort((a, b) => a - b); return [light / all.length, all[all.length >> 1], all[Math.floor(all.length * .1)], all[Math.floor(all.length * .9)]].map(v => +v.toFixed(3)) }
    if (e.follows) { e.follow(false); e.wants = false; await wait(1500) } const drawn = mean(), pd = e.canvas.toDataURL('image/jpeg', .85); e.follow(true); for (let k = 0; k < 900 && !(e.dark?.box?.on && e.dark.box.number >= paths && e.dark.share >= 1); k++) await wait(200); e.stale = true; await wait(500)
    const lit = mean(), pl = e.canvas.toDataURL('image/jpeg', .85), gain = e.dark?.box?.gain; e.follow(e.wants = false); return { drawn, lit, gain, pd, pl }
  }, [id, +paths]).catch(e => ({ e: e.message.slice(0, 200) }))
  if (!r || r.e) { console.log(id, r?.e ?? 'is not there'); continue }
  for (const k of ['pd', 'pl']) fs.writeFileSync(`${out}-${id}-${k === 'pd' ? 'drawn' : 'lit'}.jpg`, Buffer.from(r[k].split(',')[1], 'base64')); rows.push([id, r.drawn, r.lit, r.gain]); console.log(id.padEnd(16), 'drawn', r.drawn.join(' '), ' lit', r.lit.join(' '), ' gain', r.gain?.toFixed(2), ' ratio', (r.lit[0] / r.drawn[0]).toFixed(2))
}
await b.close(); s.close()
