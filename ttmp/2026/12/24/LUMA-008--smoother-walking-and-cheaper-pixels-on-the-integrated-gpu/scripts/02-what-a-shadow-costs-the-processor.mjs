// What does the processor do for a map of shadows, and for an eye: choosing, sending what stands still, or sending what moves? Counts draw calls, and times variants in turns.
//   from worlds/: node ../ttmp/…/scripts/02-what-a-shadow-costs-the-processor.mjs meters [meters…]      Needs Chrome.
import {open} from '../../../../../../worlds/test/browser.mjs'
const stops = process.argv.slice(2).map(Number), bench = await open({width: 1920, height: 600})
try {
  const got = await bench.page.evaluate(async stops => {
    await import('/lib/even.js'); const R = await import('/lib/reverie.js'), T = await import('/vendor/three.module.min.js'), {Vast} = await import('/luma/vast.js'), V = await import('/luma/valley.js'), C = await import('/luma/cast.js'), {LOOKS} = await import('/luma/looks.js')
    const stage = new Vast(R.place('Spore Reach').water(0, ({aslant}) => aslant.power(5).mix('water', 'haze')).lens(50).extent(24).motes(200).skyline({hills: .55}), {kinds: C.KINDS, table: C.TABLE, fixed: C.FIXED, clear: C.clear}); stage.settings.style = LOOKS.ink
    for (const _ of stage.scenery.prepare()); stage.scenery.settle(); for (const p of C.PLACES.filter(p => stops.some(m => Math.abs(p.meters - m) < 300))) stage.add(p.name, p.build(), p)
    const card = R.Stage.card, info = card.info, rows = [], view = {width: 960, height: 600, ipd: .063, x: 0, y: 0}, mid = v => [...v].sort((a, b) => a - b)[v.length >> 1]; info.autoReset = false
    let variant = 'all', moving = new Set(), clock = null
    const swims = q => q.placed?.some(one => !one.rise[2] && !one.fixed)          // swarms move as well, but they belong to the plants
    const plants = () => new Set(stage.scenery.drawn_), real = stage.depths.bind(stage)
    // Only the map of shadows is taken apart. Choosing happens before, sending happens in here.
    stage.depths = function (camera, material = stage.depth, leave) {
      if (clock === null || material !== stage.depth) return real(camera, material, leave)
      const p = plants(), all = [...stage.copies.children].filter(m => m.visible), off = variant === 'all' ? [] : all.filter(m => variant === 'nothing' || (variant === 'still' ? moving.has(m) || swims(m) : !(moving.has(m) || swims(m)))), land = variant === 'nothing' || variant === 'moving'
      off.forEach(m => m.visible = false); const was = stage.land.visible; if (land) stage.land.visible = false
      clock.before = performance.now() - clock.began - clock.choose; const a = performance.now(); info.reset(); real(camera, material, leave); clock.send = performance.now() - a; clock.calls = info.render.calls; clock.triangles = info.render.triangles
      clock.plants = all.filter(m => p.has(m)).length; clock.swarms = all.filter(swims).length; off.forEach(m => m.visible = true); stage.land.visible = was
    }
    for (const m of [stops[0] + 1, ...stops]) {
      const at = V.wayAt(m), ahead = V.wayAt(m + 14), turn = Math.atan2(at.x - ahead.x, at.z - ahead.z), head = {position: new T.Vector3(at.x, stage.heights.at(at.x, at.z) + 1.65, at.z), quaternion: new T.Quaternion().setFromEuler(new T.Euler(-.08, turn, 0, 'YXZ'))}
      stage.sky = V.skyAt(at.part); for (let q = 23; q >= 0; q--) { const b = V.wayAt(Math.max(0, m - q * .9)); stage.step(b.x, b.z, 0) } while (!stage.grow(50, at.x, at.z)); stage.hold(head, view, 1)
      let t = 2; const move = () => stage.tick(t += .05, .05, {at: {x: 9999, y: 0, z: 9999}, on: false}); for (let k = 0; k < 6; k++) move(); stage.sun(); stage.world(0); stage.world(1)
      const before = new Map([...stage.meshes.values()].map(q => [q, q.geometry.attributes.iA?.version])); for (let k = 0; k < 14; k++) move(); moving = new Set([...before].filter(([q, v]) => q.geometry.attributes.iA?.version !== v).map(([q]) => q))
      const out = {}, eye = {choose: [], all: [], calls: 0}
      for (let k = 0; k < 44; k++) for (const v of k % 2 ? ['all', 'still', 'moving', 'nothing'] : ['nothing', 'moving', 'still', 'all']) {
        move(); variant = v; stage.scenery.news++; const pick = stage.sift; stage.sift = function (...a) { const s = performance.now(); pick.apply(this, a); clock.choose += performance.now() - s }; clock = {choose: 0, began: performance.now()}; stage.sun(); const c = clock; clock = null; delete stage.sift; const o = out[v] ??= {choose: [], before: [], send: []}; if (k > 3) { o.choose.push(c.choose); o.before.push(c.before); o.send.push(c.send) } Object.assign(o, {calls: c.calls, triangles: c.triangles, plants: c.plants, swarms: c.swarms})
        if (v === 'all') { stage.scenery.news++; const sift = stage.sift; let choose = 0; stage.sift = function (...a) { const s = performance.now(); sift.apply(this, a); choose += performance.now() - s }; info.reset(); const s = performance.now(); stage.world(0); const e = performance.now() - s; delete stage.sift; if (k > 3) { eye.all.push(e); eye.choose.push(choose) } eye.calls = info.render.calls }
        if (k % 6 === 5) await new Promise(requestAnimationFrame)
      }
      const f = x => x.toFixed(2); rows.push(`${m} m`, ...['all', 'still', 'moving', 'nothing'].map(v => `  shadows, ${v.padEnd(8)} choose ${f(mid(out[v].choose))}  switch to the map and clear it ${f(mid(out[v].before))}  send ${f(mid(out[v].send))} ms   ${String(out[v].calls).padStart(4)} calls  ${Math.round(out[v].triangles / 1000)}k triangles`), `  ${out.all.plants} kinds of plants and landmarks, ${out.all.swarms} of them swarms, ${moving.size} of ${stage.meshes.size} other shapes move`, `  left eye: ${f(mid(eye.all))} ms, of which choosing ${f(mid(eye.choose))}, ${eye.calls} calls`)
    }
    return rows
  }, stops)
  console.log(got.join('\n'))
} catch (e) { console.log('FAILED', String(e.message).slice(0, 1200)); process.exitCode = 1 } finally { if (bench.wrong.length) console.log([...new Set(bench.wrong)].slice(0, 5)); await bench.close() }
process.exit()
