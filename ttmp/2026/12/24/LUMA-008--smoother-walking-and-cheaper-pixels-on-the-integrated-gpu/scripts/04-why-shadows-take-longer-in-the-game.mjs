// A map of shadows takes the processor 1.2 ms in a loop, but 3 to 5 ms in the game. Is it the pace? And what do still and moving things cost the graphics chip?
//   from worlds/: node ../ttmp/…/scripts/04-why-shadows-take-longer-in-the-game.mjs meters [meters…]      Needs Chrome.
import {open} from '../../../../../../worlds/test/browser.mjs'
const stops = process.argv.slice(2).map(Number), bench = await open({width: 1920, height: 600})
try {
  const got = await bench.page.evaluate(async stops => {
    const {spot} = await import('/test/spot.js'), S = await spot('', stops), {stage, gl, T} = S, ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), view = {width: 960, height: 600, ipd: .063, x: 0, y: 0}, far = {at: {x: 9999, y: 0, z: 9999}, on: false}
    const rows = [], mid = v => [...v].sort((a, b) => a - b)[v.length >> 1], f = x => x.toFixed(2).padStart(6), next = () => new Promise(requestAnimationFrame), real = stage.depths.bind(stage)
    const swims = q => q.placed?.some(one => !one.rise[2] && !one.fixed)          // swarms move as well, but they belong to the plants
    for (const m of stops) {
      const head = S.go(m, view, .6); let t = 3; const move = () => stage.tick(t += .05, .05, far)
      // One map of shadows, divided into choosing, clearing and sending.
      let c = null; stage.depths = (camera, material = stage.depth, leave) => { if (!c || material !== stage.depth) return real(camera, material, leave); c.clear = performance.now() - c.began - c.choose; const a = performance.now(); real(camera, material, leave); c.send = performance.now() - a }
      const one = into => { move(); stage.scenery.news++; const pick = stage.sift; stage.sift = function (...a) { const s = performance.now(); pick.apply(this, a); c.choose += performance.now() - s }; c = {choose: 0, began: performance.now()}; stage.sun(); c.all = performance.now() - c.began; delete stage.sift; for (const k of ['choose', 'clear', 'send', 'all']) (into[k] ??= []).push(c[k]); c = null }
      const spin = until => { while (performance.now() < until); }
      const ways = {
        'without a pause': async into => { for (let k = 0; k < 24; k++) { one(into); if (k % 6 === 5) await next() } },
        'at the pace of the game': async into => { for (let k = 0; k < 12; k++) { one(into); for (let j = 0; j < 6; j++) await next() } },
        'the same, processor kept awake': async into => { for (let k = 0; k < 12; k++) { one(into); for (let j = 0; j < 6; j++) { const b = await next(); spin(performance.now() + 13) } } },
        'with eyes and showing between': async into => { for (let k = 0; k < 12; k++) { for (let j = 0; j < 6; j++) { await next(); if (j === 0) one(into); else if (j === 3) move(); else { stage.hold(head, view, .6); stage.world((j - 1) % 3) } stage.present(head, view) } } },
      }, out = {}
      for (let round = 0; round < 3; round++) for (const w of round % 2 ? Object.keys(ways).reverse() : Object.keys(ways)) { const into = round ? out[w] ??= {} : {}; await ways[w](into); await next() }
      rows.push(`${m} m, processor, medians in ms`, ...Object.keys(ways).map(w => `  ${w.padEnd(32)} choose ${f(mid(out[w].choose))}  clear ${f(mid(out[w].clear))}  send ${f(mid(out[w].send))}  all ${f(mid(out[w].all))}`))
      // The graphics chip: the map with everything, with what stands still, with what moves, and empty. An eye is drawn before each, so that the chip does not fall asleep.
      stage.hold(head, view, .6); stage.sun(); stage.world(0); const before = new Map([...stage.meshes.values()].map(q => [q, q.geometry.attributes.iA?.version])); for (let k = 0; k < 14; k++) move(); const moving = new Set([...before].filter(([q, v]) => q.geometry.attributes.iA?.version !== v).map(([q]) => q))
      const kinds = {all: () => false, still: q => moving.has(q) || swims(q), moving: q => !(moving.has(q) || swims(q)), nothing: () => true}, chip = {}; let kind = null, open = []
      stage.depths = (camera, material = stage.depth, leave) => { if (!kind || material !== stage.depth) return real(camera, material, leave); const land = stage.land.visible, off = kind === 'moving' || kind === 'nothing'; if (off) stage.land.visible = false; real(camera, material, kinds[kind]); stage.land.visible = land }
      for (let k = 0; k < 26; k++) {
        for (const n of k % 2 ? Object.keys(kinds) : Object.keys(kinds).reverse()) { move(); stage.world(1); kind = n; const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); stage.sun(); gl.endQuery(ext.TIME_ELAPSED_EXT); kind = null; stage.world(1); open.push([n, q, k]) }
        await next(); while (open.length > 8 || k === 25 && open.length) { const [n, q, k] = open[0]; if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { await new Promise(r => setTimeout(r, 1)); continue } open.shift(); if (k > 3 && !gl.getParameter(ext.GPU_DISJOINT_EXT)) (chip[n] ??= []).push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q) }
      }
      rows.push(`  graphics chip, medians in ms:   ${Object.keys(kinds).map(n => `${n} ${f(mid(chip[n]))}`).join('   ')}`); delete stage.depths
    }
    return rows
  }, stops)
  console.log(got.join('\n'))
} catch (e) { console.log('FAILED', String(e.message).slice(0, 1200)); process.exitCode = 1 } finally { if (bench.wrong.length) console.log([...new Set(bench.wrong)].slice(0, 5)); await bench.close() }
process.exit()
