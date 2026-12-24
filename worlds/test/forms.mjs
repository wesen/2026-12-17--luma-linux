// The three forms of a plant, near, far and distant, side by side at the same distance, to see what the simple ones have lost.
//   node test/forms.mjs folder kind[:meters] …      Needs Chrome.
import {mkdir, writeFile} from 'node:fs/promises'
import {open} from './browser.mjs'
const [out, ...kinds] = process.argv.slice(2), bench = await open({width: 1500, height: 560})
try {
  const got = await bench.page.evaluate(async kinds => {
    await import('/lib/even.js'); const R = await import('/lib/reverie.js'), T = await import('/vendor/three.module.min.js'), {Vast} = await import('/luma/vast.js'), C = await import('/luma/cast.js'), V = await import('/luma/valley.js'), {LOOKS} = await import('/luma/looks.js'); await R.compiler()
    const names = kinds.map(k => k.split(':')[0]), some = Object.fromEntries(names.map(n => [n, C.KINDS[n]])), palette = 'Moss Cathedral', stage = new Vast(R.place(palette).water(-50).lens(50).extent(24).motes(0).skyline({hills: .2}), {kinds: some, table: {cathedral: names.map(n => [n, 0])}, fixed: [], heights: {at: () => 0, plan: () => 0, *fill() {}, square: () => null, has: () => true}})
    for (const _ of stage.scenery.prepare()); stage.scenery.settle(); stage.settings.style = LOOKS.ink; stage.soil.look = () => {}; const pictures = {}, rows = []
    for (const k of [kinds[0], ...kinds]) { // the first picture of a new stage is empty
      const [name, far] = k.split(':'), v = stage.scenery.prepared.get(name)[0], r = v.radius, away = +(far ?? 3.6 * r + 3), {scenery} = stage; scenery.looks.clear(); scenery.had = {}; scenery.news++
      const forms = v.forms.map(f => f.bodies.map(b => ({b, meshes: {}})))
      forms.forEach((f, i) => { const look = {v, palette, forms: [f, f, f], list: []}, x = (i - 1) * r * 1.7; look.list.push({m: [1, 0, 0, x, 0, 1, 0, 0, 0, 0, 1, -away], x, y: 0, z: -away, radius: r, rise: [0, 0, 0, 0], solid: 0, look, seen: 999, slot: 0}); scenery.looks.set('f' + i, look) })
      const head = {position: new T.Vector3(0, v.high * .45, 0), quaternion: new T.Quaternion()}, view = {width: 1500, height: 560, ipd: 0, x: 0, y: 0}; stage.sky = {...V.skyAt(3), mist: .1}; stage.hold(head, view, 1); stage.tick(1, .02, {at: {x: 999, y: 0, z: 999}, on: false}); stage.hold(head, view, 1); stage.sun(); for (const _ of [1, 2]) { stage.world(0); stage.world(1) } stage.present(head, view, false)
      const c = document.createElement('canvas'); c.width = 1500; c.height = 560; c.getContext('2d').drawImage(R.Stage.card.domElement, 0, 0); pictures[name] = c.toDataURL('image/jpeg', .9); rows.push(name.padEnd(11) + v.forms.map(f => f.bodies.reduce((n, b) => n + b.triangles, 0)).join(' / ') + ` triangles, radius ${r.toFixed(1)} m, seen from ${away.toFixed(0)} m`)
    }
    return {pictures, rows}
  }, kinds)
  await mkdir(out, {recursive: true}); for (const [n, u] of Object.entries(got.pictures)) await writeFile(`${out}/${n}.jpg`, Buffer.from(u.split(',')[1], 'base64'))
  console.log([...new Set(got.rows)].join('\n'))
} catch (e) { console.log('FAILED', String(e.message).slice(0, 1200)); process.exitCode = 1 } finally { if (bench.wrong.length) console.log([...new Set(bench.wrong)].slice(0, 5)); await bench.close() }
process.exit()
