// Develop and print pictures that test/trace.mjs has computed (RAW=folder), with the filter and the presses of the page.
// node test/develop.mjs folder out.png ink,manga name,name …     a row for each scene, a column for each print. 'light' is the picture without ink.    FILTER=1 (0 for none), GAIN=, ONE=folder (each picture as a file of its own)
import fs from 'node:fs'
import { serve, open } from './shot.mjs'
const [, , folder, out, styles = 'ink', names, scale = 1] = process.argv, list = names.split(','), prints = styles.split(','), { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1300, height: 900 } })
p.on('pageerror', e => console.log('[error]', e.message.slice(0, 900))); p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) console.log('[page]', m.text().slice(0, 1200)) })
await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
const raw = f => fs.readFileSync(f)
await p.route('**/raw/*', r => { const f = decodeURIComponent(r.request().url().split('/raw/')[1]); r.fulfill({ body: raw(`${folder}/${f}`), contentType: 'application/octet-stream' }) })
await p.route('**/code/*', r => { const f = decodeURIComponent(r.request().url().split('/code/')[1]); r.fulfill({ body: fs.readFileSync(fs.existsSync(`src/demos/${f}.js`) ? `src/demos/${f}.js` : `${process.env.CODE ?? '.'}/${f}.js`, 'utf8'), contentType: 'text/plain' }) })
let row = 0
for (const n of list) {
  const t = Date.now(), got = await p.evaluate(async ({ n, prints, filter, gain, row, rows, scale }) => {
    const R = await import('/site/lib/reverie.js'), { develop, textureOf, lensOf } = await import('/site/lib/lightbox.js'), { keyOf, gainOf } = await import('/site/lib/trace.js'), { partAndPlace } = await import('/site/lib/judge.js'), { palettes } = await import('/site/lib/palettes.js')
    const buf = await (await fetch('/raw/' + n + '.out')).arrayBuffer(), [w, h, W, H] = new Int32Array(buf, 0, 4), all = new Float32Array(buf, 16), N = 4 * w * h, M = 4 * W * H, few = i => all.subarray(i * N, (i + 1) * N), full = i => all.subarray(3 * N + i * M, 3 * N + (i + 1) * M)
    let shown; new Function(...Object.keys(R), 'show', `{${await (await fetch('/code/' + n)).text()}\n}`)(...Object.values(R), (a, c) => { shown = partAndPlace(a, c) })
    const st = shown.where.state, stage = new R.Stage(shown.where), light = few(0), color = few(1), count = few(2), shape = full(0)
    try { const g = R.compile(shown.part, { seed: st.seed, ground: st.ground ?? st.base, habitat: st.habitat, values: {} }); stage.graph = g; stage.weather('now') } catch (e) { console.error(e.message) }
    stage.aim(W, H)
    let sum = 0, m = 0, paths = 0; for (let i = 0; i < N; i += 4) { paths += count[i]; color[i + 3] = count[i + 1] / count[i]; const x = i / 4 % w, y = Math.floor(i / 4 / w); if (shape[4 * (Math.floor((y + .5) * H / h) * W + Math.floor((x + .5) * W / w)) + 3] < 500) { sum += Math.log(.004 + .3 * light[i] + .59 * light[i + 1] + .11 * light[i + 2]); m++ } }
    const mean = m ? Math.exp(sum / m) : .3, P = stage.palette, key = keyOf(P), e = shown.exposure ?? {}, k = (gain || gainOf(mean, key, 1 - m / (w * h))) * 2 ** (e.stops ?? 0), maps = { light: textureOf(light, w, h), tint: textureOf(color, w, h), shape: textureOf(shape, W, H), hint: textureOf(full(1), W, H), looks: textureOf(full(2), W, H) }
    if (!window.sheet) { const c = document.createElement('canvas'); c.width = W * prints.length * scale; c.height = H * rows * scale; window.sheet = c.getContext('2d') }
    const canvas = document.createElement('canvas'), out = [], bare = R.press('Light')
    for (const [i, q] of prints.entries()) { stage.view = null; const name = q.split('@')[0], at = q.split('@')[1]; R.Stage.amounts = at ? { ...R.Stage.amounts, [name]: +at } : R.Stage.amounts; develop(stage, canvas, maps, { w, h, W, H, gain: k, paths: paths / (w * h), filter: filter * (e.filter ?? 1), lens: lensOf(stage, e.lens), press: name === 'light' ? bare.paper(({ color }) => color, { tooth: 0, corners: 0 }).pen(0) : name === 'own' ? e.press ?? stage.sheet : R.prints[name] }); sheet.drawImage(canvas, i * W * scale, row * H * scale, W * scale, H * scale); out.push(canvas.toDataURL('image/png')) }
    Object.values(maps).forEach(t => t.dispose()); stage.dispose(); return { mean, key, k, w, h, W, H, paths: paths / (w * h), out }
  }, { n, prints, filter: +(process.env.FILTER ?? 1), gain: +(process.env.GAIN ?? 0), row: row++, rows: list.length, scale: +scale })
  if (process.env.ONE) { fs.mkdirSync(process.env.ONE, { recursive: true }); got.out.forEach((d, i) => fs.writeFileSync(`${process.env.ONE}/${n}${prints.length > 1 ? '-' + prints[i].replace('@', '') : ''}.png`, Buffer.from(d.split(',')[1], 'base64'))) }
  console.log(n, `${got.W}x${got.H} with light for ${got.w}x${got.h}, ${got.paths.toFixed(0)} paths, mean ${got.mean.toFixed(3)}, key ${got.key.toFixed(3)}, gain ${got.k.toFixed(2)}, ${Date.now() - t} ms`)
}
fs.writeFileSync(out, Buffer.from((await p.evaluate(() => sheet.canvas.toDataURL('image/png'))).split(',')[1], 'base64'))
await b.close(); s.close()
