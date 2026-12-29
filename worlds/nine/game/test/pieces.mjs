// Does it matter in how many pieces the light is worked out? Every number of a path has an address, so a picture that is made strip by strip has to be the same, bit for bit,
// as one that is made in whole passes. A fast card gets large pieces, a slow one gets small ones, and a large picture is always cut.     node test/pieces.mjs [demo] [width] [height]
import fs from 'node:fs'
import { serve, open } from './shot.mjs'
const [, , demo = 'snow-1', W = 240, H = 150] = process.argv, { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 900, height: 600 } })
p.on('pageerror', e => console.log('[error]', e.message.slice(0, 600)))
await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
const got = await p.evaluate(async ({ code, W, H }) => {
  const R = await import('/site/lib/reverie.js'), { Lightbox } = await import('/site/lib/lightbox.js'), { partAndPlace } = await import('/site/lib/judge.js'), T = await import('/site/vendor/three.module.min.js').catch(() => null)
  let shown; new Function(...Object.keys(R), 'show', `{${code}\n}`)(...Object.values(R), (a, c) => { shown = partAndPlace(a, c) })
  const st = shown.where.state, stage = new R.Stage(shown.where); stage.show(R.compile(shown.part, { seed: st.seed, ground: st.ground ?? st.base, habitat: st.habitat })); stage.tick(1.7, 0, { at: { x: 99, y: 0, z: 99 }, on: false }); stage.draw(document.createElement('canvas'), W, H)
  const how = { ...(shown.exposure ?? R.expose(shown.part, shown.where).state), paths: 9 }, w = W / 2, h = H / 2, out = []
  for (const share of [40, .37, .11]) {                    // the pieces: much more than a pass, a third of one, a tenth of one
    const box = new Lightbox(stage, how); await box.ready; box.begin(W, H, w, h); let steps = 0, looks = 0
    while (!box.done) { box.piece(Math.max(16, share * w * h)); steps++; if (steps > 5000) break } looks = box.looked
    const { WebGLRenderer } = window; const read = (t, i) => { const gl = box.stage.constructor, a = new Float32Array(4 * w * h); return a }
    out.push({ share, steps, looks, light: await box.numbers() }); box.dispose()
  }
  const [a, ...rest] = out; return out.map(o => { let most = 0, rows = new Set(); for (let i = 0; i < a.light.length; i++) { const d = Math.abs(a.light[i] - o.light[i]); if (d > 0) rows.add(Math.floor(i / 4 / w)); if (d > most) most = d } return { share: o.share, pieces: o.steps, looks: o.looks, most, rows: rows.size, of: h } })
}, { code: fs.readFileSync(`src/demos/${demo}.js`, 'utf8'), W: +W, H: +H })
for (const r of got) console.log(`pieces of ${r.share} of a picture: ${r.pieces} pieces, ${r.looks} looks, largest difference ${r.most}, in ${r.rows} of ${r.of} rows`)
const ok = got.every(r => r.most === 0 && r.looks === got[0].looks); console.log(ok ? 'ok   the light does not depend on how the work is cut' : 'FAIL the light depends on how the work is cut')
await b.close(); s.close(); process.exit(ok ? 0 : 1)
