// Two questions about what comes next. How much of the right eye's picture is already in the left one? And what does a step of the animals consist of: their rules, or placing their parts?
//   from worlds/: node ../ttmp/…/scripts/08-what-else-could-be-saved.mjs meters [meters…]      Needs Chrome.
import {open} from '../../../../../../worlds/test/browser.mjs'
const stops = process.argv.slice(2).map(Number), bench = await open({width: 1920, height: 600})
try {
  const got = await bench.page.evaluate(async stops => {
    const {spot} = await import('/test/spot.js'), S = await spot('', stops), {stage, gl, T, R, watch} = S, ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), view = {width: 1920, height: 1200, ipd: .063, x: 0, y: 0}, far = {at: {x: 9999, y: 0, z: 9999}, on: false}, card = R.Stage.card
    const rows = [], mid = v => [...v].sort((a, b) => a - b)[v.length >> 1], f = x => x.toFixed(2), next = () => new Promise(requestAnimationFrame), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new T.Scene()
    scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({glslVersion: T.GLSL3, uniforms: {map: {value: null}}, depthTest: false, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;uniform highp sampler2D map;out vec4 o;void main(){o=vec4(texelFetch(map,ivec2(gl_FragCoord.xy),0).w);}'}))); scene.children[0].frustumCulled = false
    for (const m of stops) {
      const head = S.go(m, view, .6), {w, h, tall, ipd} = stage.held_, wide = tall * w / h, into = new T.WebGLRenderTarget(w, h, {type: T.FloatType, format: T.RedFormat, depthBuffer: false})
      // How far away everything is, for both eyes at the same moment.
      const depth = i => { stage.world(i); scene.children[0].material.uniforms.map.value = stage.drawn.B.main.texture[1]; card.setRenderTarget(into); card.render(scene, flat); const d = new Float32Array(w * h); gl.readPixels(0, 0, w, h, gl.RED, gl.FLOAT, d); card.setRenderTarget(null); return d }
      stage.sun(); const L = depth(0), Q = depth(1), same = {'1 %': 0, '3 %': 0}; let outside = 0, near = 0
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const z = Q[y * w + x], sky = z > 400, u = x + (sky ? 0 : ipd / z / wide * w / 2), k = Math.round(u); if (z < 3) near++; if (k >= w) { outside++; continue }
        const l = L[y * w + k]; for (const [n, e] of [['1 %', .01], ['3 %', .03]]) if (sky ? l > 400 : Math.abs(l - z) < e * z + .01) same[n]++
      }
      const p = n => (100 * n / w / h).toFixed(1); rows.push(`${m} m, ${w} x ${h}`, `  of the right eye's pixels the left one has: ${Object.entries(same).map(([k, v]) => `${p(v)} % (distances within ${k})`).join(', ')}. Beyond its edge: ${p(outside)} %. Nearer than 3 m: ${p(near)} %`)
      // The finished pictures themselves: how different is the left one, moved to where the right eye sees each point? As a control, the same without moving it, and moved the wrong way.
      const page = i => { const d = new Uint8Array(4 * w * h); card.readRenderTargetPixels(stage.pairs[0].sides[i].page, 0, 0, w, h, d); return d }, A = page(0), B = page(1), apart = way => {
        let n = 0, sum = 0, off = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const o = y * w + x, z = Q[o], sky = z > 400, k = Math.round(x + way * (sky ? 0 : ipd / z / wide * w / 2)); if (k >= w || k < 0) continue; const l = L[y * w + k]; if (!(sky ? l > 400 : Math.abs(l - z) < .01 * z + .01)) continue
          const a = 4 * (y * w + k), b = 4 * o, e = (Math.abs(A[a] - B[b]) + Math.abs(A[a + 1] - B[b + 1]) + Math.abs(A[a + 2] - B[b + 2])) / 3; n++; sum += e; if (e > 12) off++
        } return `${(sum / n).toFixed(1)} levels, ${(100 * off / n).toFixed(1)} % clearly different` }
      rows.push(`  finished colors of these pixels, of 255: moved ${apart(1)}. Not moved: ${apart(0)}. Moved the wrong way: ${apart(-1)}`)
      // What an eye costs the graphics chip, and what its distances alone cost: those would be needed all the same.
      const real = stage.depths, chip = {eye: [], depths: []}, asked = []; let which = null
      const time = (name, run) => { const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); run(); gl.endQuery(ext.TIME_ELAPSED_EXT); asked.push([name, q]) }
      for (let k = 0; k < 22; k++) {
        time('eye', () => stage.world(1)); which = k; stage.depths = function (...a) { if (which === null) return real.apply(this, a); which = null; time('depths', () => real.apply(this, a)) }; stage.world(1); delete stage.depths; which = null; await next()
        while (asked.length > 6 || k === 21 && asked.length) { const [n, q] = asked[0]; if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { await new Promise(r => setTimeout(r, 1)); continue } asked.shift(); if (k > 3 && !gl.getParameter(ext.GPU_DISJOINT_EXT)) chip[n].push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q) }
      }
      const eye = mid(chip.eye), first = mid(chip.depths), part = same['1 %'] / w / h; rows.push(`  graphics chip: one eye ${f(eye)} ms, its first round of distances ${f(first)} ms. If only the missing pixels were colored: about ${f(first + (eye - first) * (1 - part))} ms at best`)
      // A step, by what the processor does.
      const sum = {}; let open = null, since = 0; const lap = name => { const now = performance.now(), was = open; if (open) sum[open] = (sum[open] ?? 0) + now - since; open = name; since = performance.now(); return was }
      let t = 3, placed = 0; const rewrite = stage.rewrite, N = 240; stage.rewrite = function (...a) { placed++; return rewrite.apply(this, a) }; for (let k = 0; k < 40; k++) stage.tick(t += .05, .05, far); placed = 0
      watch.clock = {lap, tally() {}, sifted() {}}; const began = performance.now(); for (let k = 0; k < N; k++) { lap('rest'); stage.tick(t += .05, .05, far); lap(null); if (k % 40 === 39) await next() } watch.clock = null; delete stage.rewrite
      const all = Object.values(sum).reduce((a, b) => a + b, 0); rows.push(`  a step in a loop: ${f(all / N)} ms, ${Math.round(placed / N)} parts placed. ${Object.entries(sum).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${f(v / N)}`).join(', ')}`); into.dispose()
    }
    return rows
  }, stops)
  console.log(got.join('\n'))
} catch (e) { console.log('FAILED', String(e.stack ?? e.message).slice(0, 1200)); process.exitCode = 1 } finally { if (bench.wrong.length) console.log([...new Set(bench.wrong)].slice(0, 5)); await bench.close() }
process.exit()
