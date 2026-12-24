// Which pixels does the right eye take from the left one, and which does it draw? Writes a picture for each place: blue = taken, known by its own distance,
// violet = taken from the left picture's distances (farther than 40 m), orange = drawn. Prints the shares.      node 05-what-is-taken.mjs folder meters…
import {mkdir, writeFile} from 'node:fs/promises'
import {open} from '../../../../../../worlds/test/browser.mjs'
const [out, ...stops] = process.argv.slice(2), bench = await open({width: 1920, height: 600}); await mkdir(out, {recursive: true})
try { for (const m of stops.map(Number)) { const {url, line} = await bench.page.evaluate(async m => {
  const {spot} = await import('/test/spot.js'), s = await spot('', [m]), {stage, R} = s, card = R.Stage.card, gl = card.getContext(); s.go(m, {width: 1920, height: 1200, ipd: .063, x: 0, y: 0}, .6); stage.lends = true; for (const i of [0, 1, 0, 1]) stage.world(i)
  const {w, h} = stage.held_, {main} = stage.right, read = n => { const d = new Float32Array(4 * w * h); card.setRenderTarget(main); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, card.properties.get(main).__webglFramebuffer); gl.readBuffer(gl.COLOR_ATTACHMENT0 + n); gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, d); gl.readBuffer(gl.COLOR_ATTACHMENT0); card.setRenderTarget(null); return d }
  const color = read(0), shape = read(1), page = new Uint8Array(4 * w * h); card.readRenderTargetPixels(stage.pairs[0].sides[1].page, 0, 0, w, h, page)
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), p = x.createImageData(w, h), n = [0, 0, 0], tint = [[42, 120, 214], [120, 92, 190], [235, 104, 52]]
  for (let y = 0; y < h; y++) for (let k = 0; k < w; k++) { const o = 4 * ((h - 1 - y) * w + k), a = 4 * (y * w + k), kind = color[o + 3] > 7 ? shape[o + 3] < 40 ? 0 : 1 : 2; n[kind]++; const g = .3 * page[o] + .59 * page[o + 1] + .11 * page[o + 2]; for (let j = 0; j < 3; j++) p.data[a + j] = kind === 2 ? .15 * g + .85 * tint[2][j] : .55 * g + .45 * tint[kind][j]; p.data[a + 3] = 255 }
  x.putImageData(p, 0, 0); const all = w * h; return {url: c.toDataURL('image/png'), line: `${m} m: taken near ${(100 * n[0] / all).toFixed(1)} %, taken far ${(100 * n[1] / all).toFixed(1)} %, not taken with lines ${(100 * n[2] / all).toFixed(1)} %   gl error ${gl.getError()}`} }, m)
  console.log(line); await writeFile(`${out}/${m}-taken.png`, Buffer.from(url.split(',')[1], 'base64')) }
} catch (e) { console.log('FAILED', String(e.stack ?? e).slice(0, 900)); process.exitCode = 1 } finally { console.log(bench.wrong.slice(0, 2)); await bench.close() }
process.exit()
