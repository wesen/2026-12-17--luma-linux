// The long world, seen from the way: pictures and times. Needs Chrome.
//   node test/vast.mjs folder [part…]     TIME=1 (times on the graphics chip)   WALK=1 (walk 60 m through each part, and look at the longest pieces of work)   LOOK=paint   AT=-60 (so many meters from the middle)   TILT=-.4 (look down, in radians)
import {mkdir, writeFile} from 'node:fs/promises'
import {open} from './browser.mjs'
const [out, ...names] = process.argv.slice(2), bench = await open({width: 1920, height: 600})
try {
  const got = await bench.page.evaluate(async ([names, look, time, walk, more, tilt]) => {
    await import('/lib/even.js'); const R = await import('/lib/reverie.js'), T = await import('/vendor/three.module.min.js'), {Vast, Hill} = await import('/luma/vast.js'), V = await import('/luma/valley.js'), C = await import('/luma/cast.js'), {LOOKS} = await import('/luma/looks.js'), {middle} = await import('/test/bench.js'); await R.compiler()
    const top = (v, s = .99) => +[...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * s))].toFixed(1), view = {width: 960, height: 600, ipd: .063, x: 0, y: 0}, pictures = {}, rows = [], away = {at: {x: 9999, y: 0, z: 9999}, on: false}
    const gl = R.Stage.card.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), ms = async f => { const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); f(); gl.endQuery(ext.TIME_ELAPSED_EXT); gl.flush(); while (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) await new Promise(d => setTimeout(d)); return gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6 }
    let t = performance.now(); const lap = () => { const d = Math.round(performance.now() - t); t = performance.now(); return d }
    const stage = new Vast(R.place('Spore Reach').water(0, ({aslant}) => aslant.power(5).mix('water', 'haze')).lens(50).extent(24).motes(200).skyline({hills: .55}), {kinds: C.KINDS, table: C.TABLE, fixed: C.FIXED, clear: C.clear}); stage.settings.style = LOOKS[look]
    for (const _ of stage.scenery.prepare()); stage.scenery.settle(); rows.push(`prepared in ${lap()} ms: ${Object.keys(C.KINDS).length} kinds, ${Math.round(stage.scenery.cost.corners / 1000)}k corners`)
    for (const p of C.PLACES) stage.add(p.name, p.build(), p); rows.push(`${C.PLACES.length} places in ${lap()} ms`); const hill = new Hill(stage.scenery, 'hill', C.GIANT, {palette: 'Coral Sky'})
    const list = names.length ? names : V.CHAPTERS.map(c => c.id)
    for (const id of list) {
      const i = V.CHAPTERS.findIndex(c => c.id === id), meters = Math.max(0, Math.min(V.LENGTH - 4, V.MIDDLES[i] + more)), head = {position: new T.Vector3(), quaternion: new T.Quaternion()}
      const stand = m => { const w = V.wayAt(m), ahead = V.wayAt(Math.min(V.LENGTH, m + 14)), turn = Math.atan2(w.x - ahead.x, w.z - ahead.z) || w.turn; head.position.set(w.x, stage.heights.at(w.x, w.z) + 1.65, w.z); head.quaternion.setFromEuler(new T.Euler(tilt, turn, 0, 'YXZ')); stage.sky = V.skyAt(w.part); hill.step(...head.position.toArray()); for (let q = 23; q >= 0; q--) { const b = V.wayAt(Math.max(0, m - q * .9)); stage.step(b.x, b.z, 0) } return w }
      const w = stand(meters); lap(); while (!stage.grow(50, w.x, w.z)); const grown = lap(); stage.hold(head, view, 1); for (let k = 0; k < 8; k++) stage.tick(2 + k / 60, 1 / 60, away)
      stage.hold(head, view, 1); stage.sun(); stage.world(0); stage.world(1); stage.present(head, view); const c = document.createElement('canvas'); c.width = 960; c.height = 600; c.getContext('2d').drawImage(R.Stage.card.domElement, 0, 0); pictures[id] = c.toDataURL('image/jpeg', .9)
      const tick = [], draw = [], eye = [], sun = [], grow = []; let far = 0
      for (let k = 0; k < (walk ? 240 : time ? 14 : 5); k++) {
        if (walk) { far = k * .25; const w = stand(Math.min(V.LENGTH - 2, meters - 30 + far)); let q = performance.now(); stage.grow(1.5, w.x, w.z); grow.push(performance.now() - q) } else head.position.x += .01
        let q = performance.now(); stage.tick(3 + k / 20, 1 / 20, away); tick.push(performance.now() - q); stage.hold(head, view, .55); if (time) sun.push(await ms(() => stage.sun())); else if (k % 2) stage.sun()
        let d = 0; const go = () => { q = performance.now(); stage.world(0); d = performance.now() - q }; if (time) eye.push(await ms(go)); else go(); draw.push(d); stage.world(1); if (k % 20 === 19) await new Promise(r => setTimeout(r))
      }
      rows.push(id.padEnd(10) + JSON.stringify({triangles: Math.round(stage.sent / 1000) + 'k', orders: stage.orders, plants: stage.scenery.count, grown, tick: middle(tick), draw: middle(draw), ...(time ? {eye: middle(eye), sun: middle(sun)} : {}), ...(walk ? {tick99: top(tick), draw99: top(draw), grow: middle(grow), grow99: top(grow), worst: top(grow, 1), waiting: stage.scenery.queue.length} : {})}))
      await new Promise(r => setTimeout(r))
    }
    return {rows, pictures}
  }, [names, process.env.LOOK ?? 'ink', !!process.env.TIME, !!process.env.WALK, +(process.env.AT ?? 0), +(process.env.TILT ?? .04)])
  await mkdir(out, {recursive: true}); for (const [n, u] of Object.entries(got.pictures)) await writeFile(`${out}/${n}.jpg`, Buffer.from(u.split(',')[1], 'base64'))
  console.log(got.rows.join('\n'))
} catch (e) { console.log('FAILED', String(e.message).slice(0, 1200)); process.exitCode = 1 } finally { if (bench.wrong.length) console.log([...new Set(bench.wrong)].slice(0, 5)); await bench.close() }
process.exit()
