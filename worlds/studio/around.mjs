// All the way round: one strip for each place, made of eight pictures. Its middle is straight ahead, and both ends are what lies behind. From worlds/:
//   node studio/around.mjs <folder> [--try <file> <old text> <new text>] meters[:aside] ...        aside: meters to the right of the way
import './help.mjs'
import {mkdir, readFile, writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
const args = process.argv.slice(2), tries = []; for (let i; (i = args.indexOf('--try')) >= 0;) tries.push(args.splice(i, 4).slice(1))
const [out, ...places] = args, {open} = await import(resolve('test/browser.mjs')), b = await open({width: 400, height: 600}); await mkdir(out, {recursive: true})
for (const file of new Set(tries.map(q => q[0]))) await b.page.route('**/' + file, async r => { let text = await readFile(file, 'utf8'); for (const [f, was, now] of tries) if (f === file) { if (text.split(was).length !== 2) throw new Error('not exactly once in ' + f + ': ' + was); text = text.replace(was, () => now) } await r.fulfill({contentType: 'text/javascript', body: text}) })
try {
  await b.page.evaluate(async stops => { window.S = await (await import('/test/spot.js')).spot('', stops, 'ink', { quick: true }) }, places.map(p => +p.split(':')[0]))
  for (const place of places) {
    const [m, aside = 0] = place.split(':').map(Number), strip = await b.page.evaluate(async ([m, aside]) => {
      const s = window.S, {stage, R} = s, W = 360, H = 540, view = {width: W, height: H, ipd: 0, x: 0, y: 0, diagonal: 2 * Math.atan(Math.tan(Math.PI / 8) * Math.hypot(1, H / W))}; stage.single = true; s.go(m, view, 1)
      const c = document.createElement('canvas'); c.width = 8 * W; c.height = H; const x = c.getContext('2d')
      for (let q = 0; q < 8; q++) {
        const head = s.head(m, {turn: (157.5 - 45 * q) * Math.PI / 180, tilt: 0, aside}); if (aside) head.position.y = stage.heights.at(head.position.x, head.position.z) + 1.65
        for (let k = 0; k < 3; k++) { stage.hold(head, view, 1); stage.lampsAt = -1e9; stage.tick(3 + (3 * q + k) / 60, 1 / 60, {at: {x: 9999, y: 0, z: 9999}, on: false}); stage.sun(); stage.world(0) }
        const {w, h} = stage.held_, d = new Uint8Array(4 * w * h); R.Stage.card.readRenderTargetPixels(stage.pairs[0].sides[0].page, 0, 0, w, h, d)
        const p = new ImageData(w, h); for (let y = 0; y < h; y++) p.data.set(d.subarray(4 * w * (h - 1 - y), 4 * w * (h - y)), 4 * w * y); for (let i = 3; i < p.data.length; i += 4) p.data[i] = 255
        const one = new OffscreenCanvas(w, h); one.getContext('2d').putImageData(p, 0, 0); const part = Math.tan(Math.PI / 8) * stage.camera.projectionMatrix.elements[0], cw = w * part, ch = h * part; x.drawImage(one, (w - cw) / 2, (h - ch) / 2, cw, ch, q * W, 0, W, H)          // the window of the glasses is a little wider than asked for: exactly 45 degrees of it
      }
      return c.toDataURL('image/jpeg', .9)
    }, [m, aside]); await writeFile(`${out}/${place.replace(':', '_')}.jpg`, Buffer.from(strip.split(',')[1], 'base64'))
  }
  console.log(places.length, 'strips', b.wrong)
} catch (e) { console.log('FAILED', e.message.slice(0, 700), b.wrong) } finally { await b.close() }
process.exit()
