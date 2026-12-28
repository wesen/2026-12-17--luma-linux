// The scene of the right eye, taken apart: first round of distances, solid things, sky, light and glass. With several programs for the solid things, in turns.
import {open} from '../../../../../../worlds/test/browser.mjs'
const stops = process.argv.slice(2).map(Number), bench = await open({width: 1920, height: 600})
try { console.log(await bench.page.evaluate(async stops => {
  const {spot} = await import('/test/spot.js'), s = await spot('', stops), {stage, T, R, watch} = s, card = R.Stage.card, gl = s.gl, view = {width: 1920, height: 1200, ipd: .063, x: 0, y: 0}, out = [], mid = v => [...v].sort((a, b) => a - b)[v.length >> 1], next = () => new Promise(requestAnimationFrame)
  const usual = stage.surface, clone = f => { const m = usual.clone(); m.uniforms = usual.uniforms; m.defaultAttributeValues = usual.defaultAttributeValues; m.fragmentShader = f(usual.fragmentShader); return m }
  const head = usual.fragmentShader.slice(0, usual.fragmentShader.lastIndexOf('void main(){'))
  const plain = clone(() => 'precision highp float;layout(location=0) out vec4 a;layout(location=1) out vec4 b;layout(location=2) out vec4 c;void main(){a=vec4(.5);b=vec4(0.,0.,1.,9.);c=vec4(0.);}')
  const looked = clone(t => t.replace('i=1.-f', 'i=1.-f').replace('if(i+j>=.5){', 'i=1.-f;j=f;if(across>0.){'))
  const none = clone(t => t); none.depthFunc = T.NeverDepth; const bare = clone(plain => plain); bare.fragmentShader = plain.fragmentShader; bare.vertexShader = stage.depth.vertexShader; bare.depthFunc = T.NeverDepth
  const kinds = {'all worked out': [usual, false], 'as built': [usual, true], 'always found': [looked, true], 'one plain color': [plain, true], 'all rejected': [none, true], 'rejected, corners only placed': [bare, true]}, low = v => [...v].sort((a, b) => a - b)[Math.floor(v.length / 4)]
  // laps inside the scene
  const lap = n => watch.clock?.lap(n), {depths} = Object.getPrototypeOf(Object.getPrototypeOf(stage)), render = card.render
  stage.depths = function (...a) { if (this.U.mirror.value) return depths.apply(this, a); lap('distances'); depths.apply(this, a); lap('solid') }
  const own = stage.heaven.onAfterRender, first = card.render; let part = 0; card.render = function (scene, c) { if (scene === stage.scene && !stage.scene.overrideMaterial && !stage.U.mirror.value) { const {onBeforeRender} = stage.motes; stage.motes.onBeforeRender = function (...a) { lap('sheer'); return onBeforeRender.apply(this, a) }; const r = first.apply(this, arguments); stage.motes.onBeforeRender = onBeforeRender; return r } return first.apply(this, arguments) }
  const swap = (from, to) => { stage.surface = to; for (const m of [...stage.meshes.values(), ...stage.land.children]) if (m.material === from) m.material = to }
  for (const m of stops) { s.go(m, view, .6); const {w, h} = stage.held_, sum = {}; let tri = 0
    const wait = []; const list = Object.entries(kinds); for (let k = 0; k < 24; k++) for (let j = 0; j < list.length; j++) { const [name, [mat, lends]] = list[(j * (k % 2 ? 5 : 1) + k) % list.length]
      stage.lends = true; if (!k && !j) stage.world(0); swap(usual, mat); stage.lends = lends
      const f = s.time(() => stage.world(1)); if (k === 3 && !j) { card.info.autoReset = false; card.info.reset(); stage.world(1); tri = card.info.render.triangles; card.info.autoReset = true } swap(mat, usual)
      wait.push([name, f, k > 4]); await next(); if (wait.length > 3) { const [n, g, c] = wait.shift(), x = await g(); if (c) for (const [a, v] of Object.entries(x)) ((sum[n] ??= {})[a] ??= []).push(v) } }
    for (const [,g] of wait) await g()
    out.push(`${m} m, ${w} x ${h}, ${tri} triangles for one eye`, ...Object.entries(sum).map(([n, x]) => `  ${n.padEnd(30)} ` + ['distances', 'solid', 'sheer', 'lines', 'print', 'glow', 'all'].map(k => `${k} ${x[k] ? low(x[k]).toFixed(2) : '-'}`).join('  ')))
  }
  return out.join('\n') }, stops)) } catch (e) { console.log(String(e.stack ?? e).slice(0, 900)) } finally { console.log(bench.wrong.slice(0, 2)); await bench.close() }
process.exit()
