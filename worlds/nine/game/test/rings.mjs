// Does a print show patterns that nobody has drawn? Strokes that come closer than the pixels can show them make rings and grids (the first readers saw them on the walls of the hall in the rock).
// Two questions for some scenes, at the size that they have on a plain screen, for the drawn picture and for the hidden picture of true light:
// 1. Are the strokes in true light those of the drawn picture?
// 2. Is there a place where strokes are closer than three pixels? If they are 2 pixels apart, every pixel is the opposite of its neighbor. So the likeness of neighbors tells: over a window of 9 by 9 pixels,
//    it is 1 for a slow change, about -0.3 for strokes 3.4 pixels apart, and -1 for strokes that change with every pixel.
// node test/rings.mjs [demo,demo] [width] [height]
import fs from 'node:fs'
import { serve, open } from './shot.mjs'
const [, , demos = 'deep-1,dyers-2,snow-1,eggs-1', W = 936, H = 474] = process.argv, { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 900, height: 600 } }); let good = true
p.on('pageerror', e => { good = false; console.log('[error]', e.message.slice(0, 900)) }); await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
for (const demo of demos.split(',')) {
  const r = await p.evaluate(async ({ code, W, H }) => {
    const R = await import('/site/lib/reverie.js'), { Lightbox } = await import('/site/lib/lightbox.js'), { partAndPlace } = await import('/site/lib/judge.js')
    let shown; new Function(...Object.keys(R), 'show', `{${code}\n}`)(...Object.values(R), (a, c) => { shown = partAndPlace(a, c) })
    const st = shown.where.state, stage = new R.Stage(shown.where), how = { ...(shown.exposure ?? R.expose(shown.part, shown.where).state), paths: 1 }; stage.show(R.compile(shown.part, { seed: st.seed, ground: st.ground ?? st.base, habitat: st.habitat })); stage.tick(1.7, 0, { at: { x: 99, y: 0, z: 99 }, on: false })
    stage.draw(document.createElement('canvas'), W, H); const box = new Lightbox(stage, how); await box.ready; box.begin(W, H, W / 2, H / 2); while (!box.looked) box.piece(4e4)
    const lit = box.numbers('hint'), drawn = box.numbers('drawnHint'), way = v => Math.round(v * 255) % 16, ruled = v => way(v) > 2 && way(v) < 6; let sum = 0, n = 0; box.dispose()
    for (let i = 0; i < lit.length; i += 4) if (way(lit[i]) === way(drawn[i]) && ruled(lit[i])) { sum += Math.abs(lit[i + 1] - drawn[i + 1]); n++ }
    const close = a => { let all = 0, bad = 0; for (let y = 1; y + 10 < H; y += 5) for (let x = 1; x + 10 < W; x += 5) {
      let m = 0, ok = true; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const q = 4 * ((y + j) * W + x + i); if (!ruled(a[q])) ok = false; m += a[q + 1] / 81 } if (!ok) continue
      let own = 0, right = 0, up = 0; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const q = 4 * ((y + j) * W + x + i), v = a[q + 1] - m; own += v * v; right += v * (a[q + 5] - m); up += v * (a[q + 4 * W + 1] - m) }
      if (own < .2) continue; all++; if (Math.min(right, up) < -.5 * own) bad++ } return { all, bad: bad / Math.max(1, all) } }
    return { apart: sum / n, share: n / W / H, lit: close(lit), drawn: close(drawn) }
  }, { code: fs.readFileSync(`src/demos/${demo}.js`, 'utf8'), W: +W, H: +H }), ok = r.apart < .2 && r.lit.bad < .03 && r.drawn.bad < .03; good &&= ok
  console.log(ok ? 'ok  ' : 'FAIL', demo.padEnd(10), `the strokes in true light differ from the drawn ones by ${r.apart.toFixed(3)}, on ${(100 * r.share).toFixed(0)}% of the picture. Strokes too close: ${(100 * r.lit.bad).toFixed(1)}% of ${r.lit.all} windows, drawn ${(100 * r.drawn.bad).toFixed(1)}%`)
}
await b.close(); s.close(); process.exit(good ? 0 : 1)
