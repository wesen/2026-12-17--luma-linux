// Draws the island as it is at the start and at the end of the evening, and times it. Needs Chrome.
//   node test/island.mjs folder [look…]
import {mkdir, writeFile} from 'node:fs/promises'
import {open} from './browser.mjs'
const [out, ...looks] = process.argv.slice(2), bench = await open({width: 1920, height: 600})
try {
  const got = await bench.page.evaluate(async looks => {
    await import('/lib/even.js'); const R = await import('/lib/reverie.js'), T = await import('/vendor/three.module.min.js'), {TwoEyes} = await import('/luma/eyes.js'), I = await import('/luma/island.js'), {LOOKS} = await import('/luma/looks.js')
    const {middle, passes} = await import('/test/bench.js'); await R.compiler()
    const told = {lights: I.strayed().map(at => ({at})), lamps: I.LIGHTS.map(() => ({lit: 0, seen: 0})), awake: 0, glowOf: () => .7}
    const began = performance.now(), {part, where} = I.island(() => told), graph = R.compile(part, {seed: where.state.seed, ground: where.state.ground}), stage = new TwoEyes(where)
    stage.show(graph); const built = performance.now() - began, bells = I.bells(graph), far = {at: {x: 99, y: 0, z: 99}, on: false}
    const view = {width: 960, height: 600, ipd: .063, x: 0, y: 0}, pictures = {}
    const shot = (name, [x, z], turn, tilt, look = 'ink') => {
      stage.settings.style = LOOKS[look]
      const head = {position: new T.Vector3(x, I.land.at(x, z) + I.EYES, z), quaternion: new T.Quaternion().setFromEuler(new T.Euler(tilt, turn, 0, 'YXZ'))}
      for (let i = 0; i < 14; i++) stage.tick(2 + i / 60, 1 / 60, far)
      stage.hold(head, view, 1); stage.sun(); stage.world(0); stage.world(1); stage.present(head, view)
      const c = document.createElement('canvas'); c.width = 1920; c.height = 600; c.getContext('2d').drawImage(R.Stage.card.domElement, 0, 0); pictures[name] = c.toDataURL('image/jpeg', .9)
    }
    const s = I.START
    shot('start', [s.x, s.z], s.turn, .04); shot('shore', [-6, 9.4], -1.0, .02)
    for (const look of looks) shot('look-' + look, [s.x, s.z], s.turn, .04, look)
    told.lamps.forEach(l => { l.lit = 1 }); told.awake = 1; told.glowOf = () => 0
    shot('awake', [s.x, s.z], s.turn, .04); shot('under', [1.6, 5], .5, .28); shot('night', [1.6, 5], .5, .28, 'night')
    // The world as it is drawn while walking: the processor's part.
    const step = [], draw = []; told.glowOf = i => .6 + .05 * i
    for (let i = 0; i < 120; i++) {
      told.lights.forEach((l, k) => { l.at = l.at.map((v, n) => v + .003 * Math.sin(i * .1 + k + n)) })
      let a = performance.now(); stage.tick(3 + i / 60, 1 / 60, far); step.push(performance.now() - a)
      stage.hold({position: new T.Vector3(s.x, 4, s.z), quaternion: new T.Quaternion().setFromEuler(new T.Euler(0, s.turn + .3 * Math.sin(i * .05), 0))}, view, .6); a = performance.now(); stage.world(0); draw.push(performance.now() - a); stage.world(1)
      if (i % 10 === 0) await new Promise(r => setTimeout(r))
    }
    const kinds = {}; graph.each(n => { kinds[n.name] = (kinds[n.name] ?? 0) + 1 })
    return {pictures, built: Math.round(built), nodes: graph.total, kinds, shapes: stage.meshes.size, orders: stage.told?.orders, bells, lit: stage.lit.length, step: middle(step), draw: middle(draw), told: where.state.style?.name}
  }, looks)
  await mkdir(out, {recursive: true}); for (const [n, u] of Object.entries(got.pictures)) await writeFile(`${out}/island-${n}.jpg`, Buffer.from(u.split(',')[1], 'base64'))
  delete got.pictures; console.log(JSON.stringify(got)); if (bench.wrong.length) console.log(bench.wrong)
} finally { await bench.close() }
process.exit(0)
