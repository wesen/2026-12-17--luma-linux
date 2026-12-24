// How many of the triangles stand nearer than some distance? And how many of the picture's pixels, and of the gaps?
import {open} from '../../../../../../worlds/test/browser.mjs'
const stops = process.argv.slice(2).map(Number), bench = await open({width: 1920, height: 600})
try { console.log(await bench.page.evaluate(async stops => {
  const {spot} = await import('/test/spot.js'), out = []
  for (const m of stops) { const s = await spot('', [m]), {stage, T} = s; s.go(m, {width: 1920, height: 1200, ipd: .063, x: 0, y: 0}, .6); const all = {}, c = new T.PerspectiveCamera(); let land = 0
    for (const o of stage.land.children) land += o.geometry.index.count / 3
    for (const far of [460, 100, 60, 40, 30, 20, 12]) { stage.whole(); c.copy(stage.both, false); c.far = far; c.updateProjectionMatrix(); stage.sift(c, 'try'); all[far] = Math.round(stage.sent) + ' in ' + stage.orders; stage.whole() }
    out.push(`${m} m: land ${land} | ` + Object.entries(all).map(([f, n]) => `${f} m: ${n}`).join(' | ')) }
  return out.join('\n') }, stops)) } catch (e) { console.log(String(e.stack ?? e).slice(0, 900)) } finally { console.log(bench.wrong.slice(0, 2)); await bench.close() }
process.exit()
