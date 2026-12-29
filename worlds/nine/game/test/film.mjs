// A film in true light: trace every picture with the processor, print it with the press of the place, and keep it as a PNG. Pictures that are there already are left out, so it can be stopped and started again.
// node test/film.mjs src/demos/name.js folder      WIDTH=960 EVERY=2 PATHS=48 (for each place where light is followed), LOOKS=16 (for smooth edges), MOST=64 NOISE=.05 (more paths where it is restless), ONLY=0,24,48 (some pictures), BATCH=12
// Afterwards: test/film.mjs says how to join them with ffmpeg.
import fs from 'node:fs'
import path from 'node:path'
import { load, moment, chase } from './peek.mjs'
import { write, read, start, program, settle, wishesOf, cameraOf, exposureOf } from './trace.mjs'
import { keyOf } from '../site/lib/trace.js'
import { serve, open } from './shot.mjs'
const [, , file, folder] = process.argv, W = +(process.env.WIDTH ?? 960), H = Math.round(W * .625), EVERY = +(process.env.EVERY ?? 2), PATHS = +(process.env.PATHS ?? 48), BATCH = +(process.env.BATCH ?? 12)
fs.mkdirSync(folder, { recursive: true })
const code = fs.readFileSync(file, 'utf8'), sc = load(code), film = sc.film; if (!film) throw new Error('this program does not show a film')
const n = film.count, rate = film.state.rate, name = i => path.join(folder, String(i).padStart(4, '0') + '.png'), raw = i => path.join(folder, i + '.raw'), wanted = (process.env.ONLY?.split(',').map(Number) ?? [...Array(n).keys()]).filter(i => i < n && !fs.existsSync(name(i)))
const keep = path.join(folder, 'gain'); let gain = fs.existsSync(keep) ? +fs.readFileSync(keep, 'utf8') : 0, told = 0
if (sc.session.agents.length) sc.session.warm(5)
for (let at = 0; at < wanted.length; at += BATCH) {
  const list = wanted.slice(at, at + BATCH), views = []
  for (const i of list) {
    const t0 = Date.now(), { t, view } = film.picture(i)
    if (sc.session.agents.length) while (told < t - 1e-6) { sc.session.tick(1 / rate, { at: { x: 99, y: 0, z: 99 }, on: false }); told += 1 / rate }
    settle(sc, t)
    // home: what stands at the horizon follows from the place of the camera (stage.js, set). In a film the camera moves, and the horizon has to stay.
    const s = { ...moment(chase(sc), sc.graph.values, t), home: sc.s.from, ...view, exact: true }, how = wishesOf({ ...sc, s }), a = path.join(folder, 'now.in')
    const made = write(a, { ...how, s, graph: sc.graph, w: W, h: H, t, paths: PATHS, most: +(process.env.MOST ?? 0), noise: +(process.env.NOISE ?? 0), every: EVERY, looks: +(process.env.LOOKS ?? 16), camera: cameraOf(s, W, H) }), said = start(program(made.sky), a, raw(i)); fs.unlinkSync(a)
    if (!gain) { gain = exposureOf(read(raw(i)), keyOf(made.P)) * 2 ** (how.stops ?? 0); fs.writeFileSync(keep, String(gain)) }      // one exposure for the whole film, or it would flicker
    views.push({ i, t, view }); console.log(`picture ${i} of ${n}, t ${t.toFixed(2)}: ${said.trace} s of light, ${said.hidden} s of ink, ${((Date.now() - t0) / 1000).toFixed(1)} s in all`)
  }
  await print(views)
}
async function print(views) {
  const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1000, height: 700 } })
  p.on('pageerror', e => console.log('[error]', e.message.slice(0, 600)))
  await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
  await p.route('**/raw/*', r => r.fulfill({ body: fs.readFileSync(raw(+r.request().url().split('/raw/')[1])), contentType: 'application/octet-stream' }))
  await p.evaluate(async code => {
    const R = await import('/site/lib/reverie.js'), { partAndPlace } = await import('/site/lib/judge.js'); let shown; new Function(...Object.keys(R), 'show', `{${code}\n}`)(...Object.values(R), (a, c) => { shown = partAndPlace(a, c) })
    const st = shown.where.state, stage = window.stage = new R.Stage(shown.where); stage.graph = R.compile(shown.part, { seed: st.seed, ground: st.ground ?? st.base, habitat: st.habitat, values: {} }); stage.weather('now'); window.how = shown.exposure; window.sheet = document.createElement('canvas')
  }, code)
  for (const { i, view } of views) {
    const png = await p.evaluate(async ({ i, view, gain }) => {
      const { develop, textureOf, lensOf } = await import('/site/lib/lightbox.js'), buf = await (await fetch('/raw/' + i)).arrayBuffer(), [w, h, W, H] = new Int32Array(buf, 0, 4), all = new Float32Array(buf, 16), N = 4 * w * h, M = 4 * W * H, few = k => all.subarray(k * N, (k + 1) * N), full = k => all.subarray(3 * N + k * M, 3 * N + (k + 1) * M)
      const light = few(0), color = few(1), count = few(2); let paths = 0; for (let q = 0; q < N; q += 4) { paths += count[q]; color[q + 3] = count[q + 1] / count[q] }
      stage.view = { ...view, exact: true }; stage.aim(W, H)
      const maps = { light: textureOf(light, w, h), tint: textureOf(color, w, h), shape: textureOf(full(0), W, H), hint: textureOf(full(1), W, H), looks: textureOf(full(2), W, H) }
      develop(stage, sheet, maps, { w, h, W, H, gain, paths: paths / (w * h), filter: how?.filter ?? 1, lens: lensOf(stage, how?.lens), press: how?.press ?? stage.sheet }); Object.values(maps).forEach(t => t.dispose()); return sheet.toDataURL('image/png')
    }, { i, view, gain })
    fs.writeFileSync(name(i), Buffer.from(png.split(',')[1], 'base64')); if (!process.env.RAW) fs.unlinkSync(raw(i))
  }
  await b.close(); s.close()
}
console.log(`READY. ${fs.readdirSync(folder).filter(f => f.endsWith('.png')).length} of ${n} pictures. ffmpeg -framerate ${rate} -i ${folder}/%04d.png -c:v libx264 -crf 20 -pix_fmt yuv420p -r 24 -movflags +faststart film.mp4`)
