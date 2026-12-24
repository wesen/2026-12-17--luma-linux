// Draws every region from several places, and counts what each eye is sent. Needs Chrome.
//   node test/regions.mjs folder [region…]      LOOK=paint TIME=1 (times on the graphics chip, for a quiet computer)
//   PLAIN=1 (draw every small thing, and move every animal in every step: what the two savings in luma/eyes.js are worth)
import {mkdir, writeFile} from 'node:fs/promises'
import {open} from './browser.mjs'
const [out, ...names] = process.argv.slice(2), bench = await open({width: 1920, height: 600})
try {
  const got = await bench.page.evaluate(async ([names, look, time, plain]) => {
    await import('/lib/even.js'); const R = await import('/lib/reverie.js'), T = await import('/vendor/three.module.min.js'), {TwoEyes} = await import('/luma/eyes.js'), {REGIONS, ORDER, EYES} = await import('/luma/regions.js'), {LOOKS} = await import('/luma/looks.js')
    const {middle} = await import('/test/bench.js'); await R.compiler()
    const view = {width: 960, height: 600, ipd: .063, x: 0, y: 0}, all = {}, pictures = {}, away = {at: {x: 99, y: 0, z: 99}, on: false}, gl = R.Stage.card.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
    const ms = async f => { const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); f(); gl.endQuery(ext.TIME_ELAPSED_EXT); gl.flush(); while (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) await new Promise(d => setTimeout(d)); const v = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); return v }
    for (const name of names.length ? names : ORDER) {
      let t = performance.now(); const lap = () => { const d = Math.round(performance.now() - t); t = performance.now(); return d }
      const r = REGIONS[name]({pins: []}), s = r.where.state, graph = R.compile(r.part, {seed: s.seed, ground: s.ground, habitat: s.habitat}), compiled = lap(), stage = new TwoEyes(r.where)
      const session = stage.session = R.sessionFor(null, graph, {height: r.high, land: s.ground, water: s.water ?? -Infinity}); session.warm(1); const warm = lap(); stage.show(graph); stage.settings.style = LOOKS[look]; if (plain) { stage.tiny = 0; stage.rests = null } const shown = lap()
      const row = all[name] = {compiled, warm, shown, nodes: graph.total, agents: session.agents.length}
      const [a, b] = r.doors, W = r.wonder.at, spots = {gate: [a.x * .92, a.z * .92, Math.atan2(a.x - W[0], a.z - W[1])], half: [a.x * .5, a.z * .5, Math.atan2(a.x * .5 - W[0], a.z * .5 - W[1]) + .5], middle: [0, 3, -1.9], back: [b.x * .55, b.z * .55, Math.atan2(-b.x, -b.z)]}
      for (const [spot, [x, z, turn]] of Object.entries(spots)) {
        const head = {position: new T.Vector3(x, r.high(x, z) + EYES, z), quaternion: new T.Quaternion().setFromEuler(new T.Euler(.05, turn, 0, 'YXZ'))}
        for (let i = 0; i < 10; i++) stage.tick(2 + i / 60, 1 / 60, away)
        stage.hold(head, view, 1); stage.sun(); stage.world(0); stage.world(1); stage.present(head, view); if (spot === 'gate') row.first = lap()
        const c = document.createElement('canvas'); c.width = 960; c.height = 600; c.getContext('2d').drawImage(R.Stage.card.domElement, 0, 0); pictures[name + '-' + spot] = c.toDataURL('image/jpeg', .88)
        const tick = [], draw = [], eye = [], sun = []
        for (let i = 0; i < (time ? 16 : 6); i++) {
          let q = performance.now(); stage.tick(3 + i / 60, 1 / 60, away); tick.push(performance.now() - q)
          head.position.x += .01; stage.hold(head, view, .55); if (time) sun.push(await ms(() => stage.sun())); else stage.sun()
          q = performance.now(); let d = 0; const go = () => { stage.world(0); d = performance.now() - q }; if (time) eye.push(await ms(go)); else go(); draw.push(d); stage.world(1)
        }
        row[spot] = {triangles: Math.round(stage.sent / 1000) + 'k', orders: stage.orders, tick: middle(tick), draw: middle(draw), ...(time ? {eye: middle(eye), sun: middle(sun)} : {})}
      }
      stage.dispose()
    }
    return {all, pictures}
  }, [names, process.env.LOOK ?? 'ink', !!process.env.TIME, !!process.env.PLAIN])
  await mkdir(out, {recursive: true}); for (const [n, u] of Object.entries(got.pictures)) await writeFile(`${out}/${n}.jpg`, Buffer.from(u.split(',')[1], 'base64'))
  for (const [n, {gate, half, middle, back, ...r}] of Object.entries(got.all)) console.log(n, JSON.stringify(r), ...Object.entries({gate, half, middle, back}).map(([k, v]) => '\n   ' + k.padEnd(7) + JSON.stringify(v)))
  if (bench.wrong.length) console.log([...new Set(bench.wrong)].slice(0, 5))
} finally { await bench.close() }
process.exit(0)
