// The steps of the right eye's scene when it takes from the left one.
import {open} from '../../../../../../worlds/test/browser.mjs'
const stops = process.argv.slice(2).map(Number), bench = await open({width: 1920, height: 600})
try { console.log(await bench.page.evaluate(async stops => {
  const {spot} = await import('/test/spot.js'), s = await spot('', stops), {stage, T, R, watch} = s, card = R.Stage.card, view = {width: 1920, height: 1200, ipd: .063, x: 0, y: 0}, out = [], low = v => [...v].sort((a, b) => a - b)[Math.floor(v.length / 4)], next = () => new Promise(requestAnimationFrame)
  const lap = n => watch.clock?.lap(n), wrap = (o, k, name, after) => { const f = o[k]; o[k] = function (...a) { const n = typeof name === 'function' ? name.apply(this, a) : name; if (n) lap(n); const r = f.apply(this, a); if (n) lap(after); return r } }
  wrap(stage, 'depths', 'distances', 'rest'); wrap(stage, 'copy', (a, b, w) => w === 256 ? 'copy depths' : 'copy colors', 'rest'); wrap(stage, 'only', 'only sheer', 'rest')
  let drop = false, ids = null; const render = card.render; card.render = function (scene, c) { const main = scene === stage.scene && !scene.overrideMaterial && !stage.inOnly && !stage.U.mirror.value, take = stage.asker.material === stage.taker && scene === stage.asking; if (main && drop) return; if (main) lap('solid'); if (take) lap('take'); const r = render.apply(this, arguments); if (main || take) lap('rest'); return r }
  const only = stage.only; stage.only = function (...a) { this.inOnly = true; only.apply(this, a); this.inOnly = false }
  // The same scene without surfaces that may leave out pixels, and without anything but the sky
  const kinds = {'drawn': [false, {}], 'taken': [true, {}], 'taken, solid left out': [true, {drop: true}], 'taken, surfaces never pass': [true, {never: true}], 'taken, no sky': [true, {sky: false}]}, list = Object.entries(kinds)
  for (const m of stops) { s.go(m, view, .6); const sum = {}, wait = []
    for (let k = 0; k < 20; k++) for (let j = 0; j < list.length; j++) { const [name, [lends, o]] = list[(j + k) % list.length]; stage.lends = true; if (!k && !j) stage.world(0); stage.lends = lends; drop = !!o.drop; stage.surface.depthFunc = o.never ? T.NeverDepth : T.LessEqualDepth; if (o.sky === false) stage.heaven.visible = false
      const f = s.time(() => stage.world(1)); drop = false; stage.surface.depthFunc = T.LessEqualDepth; stage.heaven.visible = true; wait.push([name, f, k > 3]); await next(); if (wait.length > 3) { const [n, g, c] = wait.shift(), x = await g(); if (c) for (const [a, v] of Object.entries(x)) ((sum[n] ??= {})[a] ??= []).push(v) } }
    for (const [, g] of wait) await g(); out.push(`${m} m`, ...Object.entries(sum).map(([n, x]) => `  ${n.padEnd(28)}` + ['distances', 'copy depths', 'only sheer', 'take', 'solid', 'scene', 'rest', 'lines', 'all'].map(k => `${k} ${x[k] ? low(x[k]).toFixed(2) : '-'}`).join('  '))) }
  return out.join('\n') }, stops)) } catch (e) { console.log(String(e.stack ?? e).slice(0, 900)) } finally { console.log(bench.wrong.slice(0, 2)); await bench.close() }
process.exit()
