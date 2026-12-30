// The figures of chapter 22: pictures of true light, side by side as panels. They take minutes, so they do not belong to test/strip.mjs.
// node test/lightstrips.mjs [name,name]      PATHS=1 for a quick look at the layout. KEEP=1 prints light that was traced before. HIDDEN=1 keeps the light, and makes new hidden pictures.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { load, moment, chase } from './peek.mjs'
import { write, start, program, settle, wishesOf, WILD } from './trace.mjs'
import { prints } from '../site/lib/prints.js'
import { strokesOf } from '../site/lib/stage.js'
import { serve, open } from './shot.mjs'
const demo = n => fs.readFileSync(`src/demos/${n}.js`, 'utf8'), folder = process.env.RAW ?? path.join(os.tmpdir(), 'true-light/strips'), quick = +(process.env.PATHS ?? 0)
const upright = code => code.replace('.from(-2.9, 1.3, 6.6).look(0.9, 3.9, -5).lens(66)', '.from(-2.2, 1.3, 7.2).look(0.7, 4.3, -5).lens(58)'), hour = h => upright(demo('vault-3')).replace('value: 16.6', `value: ${h}`)
const room = tint => `const white = Object.fromEntries('sky haze sun far cliff range ridge dark ink bark barkHi lawn turf under deep moss mint water foam stone slate wood stain petal flower red wine straw light'.split(' ').map(n => [n, 'ffffff']))
show(expose(part('ball').shape(orb({ size: 3, detail: 5 })).tint('${tint}').shade('${tint}'), place('Spore Reach').palette(white).studio().from(0, 1.5, 9).look(0, 1.5, 0).lens(36).sun(0, 30, 0)).light({ sky: 1 / 0.92 }))`
const gray = share => '#' + Math.round(255 * share ** (1 / 2.2)).toString(16).padStart(2, '0').repeat(3)
export const STRIPS = {
  hallday: { w: 480, h: 768, every: 1.5, paths: 112, panels: [[8.5, '8:30'], [12, '12:00'], [16.5, '16:30'], [18.25, '18:15'], [21, '21:00']].map(([h, label]) => ({ code: hour(h), label })) },
  bounces: { w: 560, h: 640, every: 1.5, paths: 96, press: 'light', same: true, panels: [0, 1, 2, 6].map(n => ({ code: demo('dyers-2'), bounces: n, label: n === 0 ? 'no bounce' : n === 1 ? '1 bounce' : `${n} bounces` })) },
  morepaths: { w: 420, h: 600, every: 1, press: 'light', filter: 0, same: true, panels: [1, 4, 16, 64, 256].map(n => ({ code: demo('snow-1'), paths: n, label: n === 1 ? '1 path' : `${n} paths` })) },
  whiteroom: { w: 560, h: 420, every: 1, paths: 64, press: 'light', filter: 0, gain: 1, panels: [[.5, '50%'], [.9, '90%'], [1, '100%']].map(([v, label]) => ({ code: room(gray(v)), label })) },
  lookorask: { w: 800, h: 500, every: 1, paths: 64, press: 'light', filter: 0, same: true, panels: [true, false].map(chance => ({ code: demo('deep-1'), chance, label: chance ? 'chance looks for it' : 'the lantern is asked' })) },
  chanceordice: { w: 640, h: 400, every: 1, paths: 16, press: 'light', filter: 0, same: true, panels: [true, false].map(wild => ({ code: demo('eggs-1'), wild, label: wild ? 'chance' : 'dice with an address' })) },
  onelight: { w: 656, h: 410, every: 1, paths: 128, once: true, columns: 3, panels: ['afterglow', 'poster', 'window', 'chalk', 'neon', 'gold'].map(n => ({ code: demo('beacon-1'), press: n, label: prints[n].name })) },
}
// Several prints of one light (once): the paths are followed for the first one only, and a press that wants other strokes gets hidden pictures of its own.
const mixed = (light, own) => { const a = fs.readFileSync(light), b = fs.readFileSync(own), end = f => 16 + 48 * f.readInt32LE(0) * f.readInt32LE(4); return Buffer.concat([a.subarray(0, end(a)), b.subarray(end(b))]) }
const names = process.argv[2]?.split(',') ?? Object.keys(STRIPS); fs.mkdirSync(folder, { recursive: true })
if (process.argv[1]?.endsWith('lightstrips.mjs')) {
  for (const name of names) { const d = STRIPS[name]; for (const [i, q] of d.panels.entries()) {
    const out = path.join(folder, `${name}-${i}.raw`); if (process.env.KEEP && fs.existsSync(out)) continue
    const have = fs.existsSync(out), only = process.env.HIDDEN && have, first = path.join(folder, `${name}-0.raw`), ruled = n => JSON.stringify(strokesOf(prints[n] ?? prints.ink, d.w, d.h)), again = d.once && i > 0; if (again && ruled(q.press) === ruled(d.panels[0].press)) { fs.copyFileSync(first, out); continue }
    const t = 1.7, sc = load(q.code); settle(sc, t); const s = moment(chase(sc), sc.graph.values, t), a = path.join(folder, 'now.in'), made = write(a, { ...wishesOf({ ...sc, s }), ...q.bounces === undefined ? {} : { bounces: q.bounces }, chance: q.chance, ...prints[q.press] ? { press: prints[q.press] } : {}, s, graph: sc.graph, w: d.w, h: d.h, t, every: again || only ? 8 : d.every, paths: again || only ? 1 : quick || (q.paths ?? d.paths), looks: 16 }), to = only ? out + '.new' : out, said = start(program(made.sky, q.wild ? WILD : undefined), a, to); fs.unlinkSync(a); if (again) fs.writeFileSync(out, mixed(first, to)); else if (only) fs.writeFileSync(out, mixed(out, to)); if (only) fs.unlinkSync(to); console.log(name, q.label, `${said.trace} s`)
  } }
  const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1000, height: 800 } }), sheet = await b.newPage({ viewport: { width: 1240, height: 900 }, deviceScaleFactor: 1.6 }); p.on('pageerror', e => console.log('[error]', e.message.slice(0, 500)))
  await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready'); await p.route('**/raw/*', r => r.fulfill({ body: fs.readFileSync(path.join(folder, decodeURIComponent(r.request().url().split('/raw/')[1]))), contentType: 'application/octet-stream' }))
  // In the page: what a program shows, its light as textures, and the gain that this light asks for.
  await p.evaluate(async () => {
    const R = await import('/site/lib/reverie.js'), { develop, textureOf } = await import('/site/lib/lightbox.js'), { keyOf, gainOf } = await import('/site/lib/trace.js'), { partAndPlace } = await import('/site/lib/judge.js')
    window.unroll = async (file, code) => {
      const buf = await (await fetch('/raw/' + file)).arrayBuffer(), [w, h, W, H] = new Int32Array(buf, 0, 4), all = new Float32Array(buf, 16), N = 4 * w * h, M = 4 * W * H, few = k => all.subarray(k * N, (k + 1) * N), full = k => all.subarray(3 * N + k * M, 3 * N + (k + 1) * M)
      let shown; new Function(...Object.keys(R), 'show', `{${code}\n}`)(...Object.values(R), (a, c) => { shown = partAndPlace(a, c) }); const st = shown.where.state, stage = new R.Stage(shown.where); stage.graph = R.compile(shown.part, { seed: st.seed, ground: st.ground ?? st.base, habitat: st.habitat, values: {} }); stage.weather('now'); stage.aim(W, H)
      const light = few(0), color = few(1), count = few(2), shape = full(0); let sum = 0, m = 0, paths = 0; for (let i = 0; i < N; i += 4) { paths += count[i]; color[i + 3] = count[i + 1] / count[i]; const x = i / 4 % w, y = Math.floor(i / 4 / w); if (shape[4 * (Math.floor((y + .5) * H / h) * W + Math.floor((x + .5) * W / w)) + 3] < 500) { sum += Math.log(.004 + .3 * light[i] + .59 * light[i + 1] + .11 * light[i + 2]); m++ } }
      return { stage, w, h, W, H, paths: paths / (w * h), gain: gainOf(m ? Math.exp(sum / m) : .3, keyOf(stage.palette), 1 - m / (w * h)) * 2 ** (shown.exposure?.stops ?? 0), light: { light, color, shape, hint: full(1), looks: full(2) } }
    }
    window.gainFor = async (file, code) => { const u = await unroll(file, code); u.stage.dispose(); return u.gain }
    window.printOf = async (file, code, { press, filter = 1, gain }) => {
      const u = await unroll(file, code), { w, h, W, H, light: L } = u, canvas = document.createElement('canvas'), maps = { light: textureOf(L.light, w, h), tint: textureOf(L.color, w, h), shape: textureOf(L.shape, W, H), hint: textureOf(L.hint, W, H), looks: textureOf(L.looks, W, H) }
      develop(u.stage, canvas, maps, { w, h, W, H, gain: gain ?? u.gain, paths: u.paths, filter, press: press === 'light' ? R.press('Light').paper(({ color }) => color, { tooth: 0, corners: 0 }).pen(0) : R.prints[press] ?? u.stage.sheet }); Object.values(maps).forEach(t => t.dispose()); u.stage.dispose(); return canvas.toDataURL('image/png')
    }
  })
  for (const name of names) {
    const d = STRIPS[name], shots = [], file = i => `${name}-${i}.raw`
    const gain = d.gain ?? (d.same ? await p.evaluate(([f, c]) => gainFor(f, c), [file(d.panels.length - 1), d.panels.at(-1).code]) : undefined)      // pictures that are compared have one exposure: that of the last one
    for (const [i, q] of d.panels.entries()) shots.push(await p.evaluate(([f, c, how]) => printOf(f, c, how), [file(i), q.code, { press: q.press ?? d.press, filter: d.filter, gain }]))
    await sheet.goto(url + '/test/shot.html')
    await sheet.setContent(`<style>@font-face{font-family:Syne;src:url(${url}/site/fonts/syne.woff2);font-weight:400 800}body{margin:0;background:transparent}#s{display:grid;gap:9px;grid-template-columns:repeat(${d.columns ?? d.panels.length},1fr);width:1240px}div div{position:relative;border:3px solid #1d1838;background:#171233;overflow:hidden;aspect-ratio:${d.w}/${d.h}}img{width:100%;height:100%;object-fit:cover;display:block}span{position:absolute;left:0;top:0;background:#fffdf4;border-right:3px solid #1d1838;border-bottom:3px solid #1d1838;color:#1d1838;font:700 17px/1.25 Syne;padding:5px 12px 6px}</style><div id="s">${shots.map((u, i) => `<div><img src="${u}"><span>${d.panels[i].label}</span></div>`).join('')}</div>`)
    await sheet.evaluate(() => document.fonts.ready); await sheet.waitForTimeout(300); fs.writeFileSync('shots/strip.png', await sheet.locator('#s').screenshot({ omitBackground: true })); execFileSync('python3', ['-c', `from PIL import Image\nImage.open('shots/strip.png').save('site/figs/${name}.webp',quality=86,method=6)`]); console.log(name, d.panels.length, 'panels', (fs.statSync(`site/figs/${name}.webp`).size / 1024).toFixed(0) + ' KB')
  }
  await b.close(); s.close()
}
