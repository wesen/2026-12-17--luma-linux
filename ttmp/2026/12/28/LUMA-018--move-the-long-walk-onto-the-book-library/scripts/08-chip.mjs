// Chip time of the left eye for two versions of worlds/ in one browser. They take turns, picture by picture, so whatever else the computer does slows down both.
//   node 08-chip.mjs NEW/worlds OLD/worlds meters [meters…]      Run nothing else that draws.
const [now, old, ...stops] = process.argv.slice(2), {open} = await import(now + '/test/browser.mjs'), b = await open({old, width: 1920, height: 600})
try {
  for (const m of stops.map(Number)) {
    const r = await b.page.evaluate(async m => {
      const {spot} = await import('/test/spot.js'), view = {width: 1920, height: 1200, ipd: .063, x: 0, y: 0}, all = [], got = [[], []]
      for (const from of ['', '/old']) { const s = await spot(from, [m]); s.go(m, view, .6); all.push(s) }
      for (let k = 0; k < 44; k++) for (const i of k % 2 ? [0, 1] : [1, 0]) { const s = all[i], ask = s.time(() => s.stage.world(0)); s.stage.world(1); s.stage.world(1); const t = await ask(); if (k > 3 && t.all > 0) got[i].push(t.all) }
      for (const s of all) s.stage.dispose()
      return got
    }, m)
    const mid = v => [...v].sort((x, y) => x - y)[v.length >> 1], n = Math.min(...r.map(v => v.length)), d = Array.from({length: n}, (_, i) => r[0][i] - r[1][i]), f = v => v.toFixed(2)
    console.log(`${m} m: new ${f(mid(r[0]))} ms, old ${f(mid(r[1]))} ms, middle of the ${n} differences ${f(mid(d))} ms, new slower in ${d.filter(v => v > 0).length}`)
  }
  console.log('errors', b.wrong)
} catch (e) { console.log('FAILED', e.message.slice(0, 600)) } finally { await b.close() } process.exit()
