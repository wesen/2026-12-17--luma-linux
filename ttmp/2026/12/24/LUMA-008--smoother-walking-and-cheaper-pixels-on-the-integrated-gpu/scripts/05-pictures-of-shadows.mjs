// Pictures for the report about shadows: a place with and without them, and the map itself: ground, what stands still, and what moves.
//   from worlds/: node ../ttmp/…/scripts/05-pictures-of-shadows.mjs folder meters:turn[:ahead] …      Needs Chrome.
import {writeFile} from 'node:fs/promises'
import {open} from '../../../../../../worlds/test/browser.mjs'
const [folder, ...asked] = process.argv.slice(2), bench = await open({width: 2560, height: 800}), shots = asked.map(a => { const [m, turn = 0, ahead = 0] = a.split(':').map(Number); return {m, turn, ahead} })
try {
  const got = await bench.page.evaluate(async shots => {
    const {spot} = await import('/test/spot.js'), S = await spot('', shots.map(s => s.m)), {stage, gl, T, R} = S, view = {width: 1280, height: 800, ipd: .063, x: 0, y: 0}, far = {at: {x: 9999, y: 0, z: 9999}, on: false}, card = R.Stage.card, pictures = {}, rows = [], N = 1024
    const url = (c, q = .9) => c.toDataURL('image/jpeg', q), canvas = (w, h) => Object.assign(document.createElement('canvas'), {width: w, height: h})
    // Reads the map of shadows: how far from the sun the first thing is, from 0 to 1.
    const into = new T.WebGLRenderTarget(N, N, {type: T.FloatType, format: T.RedFormat, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter}), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new T.Scene()
    scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({glslVersion: T.GLSL3, uniforms: {map: stage.U.shadowMap}, depthTest: false, vertexShader: 'out vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;uniform highp sampler2D map;in vec2 at;out vec4 o;void main(){o=vec4(texture(map,at).r);}'}))); scene.children[0].frustumCulled = false
    const read = () => { card.setRenderTarget(into); card.render(scene, flat); const d = new Float32Array(N * N); gl.readPixels(0, 0, N, N, gl.RED, gl.FLOAT, d); card.setRenderTarget(null); return d }
    const real = stage.depths.bind(stage)
    const swims = q => q.placed?.some(one => !one.rise[2] && !one.fixed)          // swarms move as well, but they belong to the plants
    for (const {m, turn, ahead} of shots) {
      const name = `${m}_${String(turn).replace('-', 'm')}`, look = {turn, ahead}; S.go(m, view, 1); let t = 3; const head = S.head(m, look), before = new Map([...stage.meshes.values()].map(q => [q, q.geometry.attributes.iA?.version])); for (let k = 0; k < 20; k++) stage.tick(t += .05, .05, far)
      const moving = new Set([...before].filter(([q, v]) => q.geometry.attributes.iA?.version !== v).map(([q]) => q)); stage.hold(head, view, 1)
      for (const on of [true, false]) { R.Stage.skip[on ? 'delete' : 'add']('shadows'); stage.sun(); stage.world(0); stage.world(1); stage.present(head, view); const c = canvas(1280, 800); c.getContext('2d').drawImage(card.domElement, 0, 0); pictures[`${name}-${on ? 'with' : 'without'}`] = url(c) } R.Stage.skip.delete('shadows')
      const maps = {}; for (const kind of ['land', 'still', 'all']) { stage.depths = (camera, material = stage.depth, leave) => material !== stage.depth ? real(camera, material, leave) : real(camera, material, q => kind === 'land' || kind === 'still' && (moving.has(q) || swims(q))); stage.sun(); maps[kind] = read() } delete stage.depths; const none = d => (100 * d.reduce((n, v) => n + (v > .9999), 0) / N / N).toFixed(1), usual = none(maps.all), {near} = stage.sunCamera; stage.sunCamera.near = -60; stage.sun(); const wide = none(read()); stage.sunCamera.near = near; stage.sun()
      const c = canvas(N, N), x = c.getContext('2d'), d = x.createImageData(N, N), part = {still: 0, moving: 0}
      const lo = 45 - 14, span = 28
      for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) {
        const o = y * N + i, p = 4 * ((N - 1 - y) * N + i), a = maps.all[o], s = maps.still[o], l = maps.land[o], light = Math.min(1, Math.max(0, 1 - (1 + a * 89 - lo) / span)), k = a < s - .0002 ? 2 : a < l - .0002 ? 1 : 0; if (k) part[k === 2 ? 'moving' : 'still']++
        const [r, g, b] = k === 2 ? [244, 114, 48] : k === 1 ? [37, 125, 224] : [226, 226, 222], f = k ? .55 + .6 * light : .82 + .22 * light; d.data[p] = Math.min(255, r * f); d.data[p + 1] = Math.min(255, g * f); d.data[p + 2] = Math.min(255, b * f); d.data[p + 3] = 255
      }
      x.putImageData(d, 0, 0)
      // Where the wearer stands, and what the eyes see of the ground.
      const on = v => { const q = v.clone().applyMatrix4(stage.U.sunView.value); return [(q.x * .5 + .5) * N, (.5 - q.y * .5) * N] }, foot = head.position.clone(); foot.y -= 1.65; const yaw = new T.Euler().setFromQuaternion(head.quaternion, 'YXZ').y, half = 22.5 * Math.PI / 180, reach = 60, end = a => foot.clone().add(new T.Vector3(-Math.sin(yaw + a) * reach, 0, -Math.cos(yaw + a) * reach))
      x.strokeStyle = '#191919'; x.lineWidth = 3; x.setLineDash([12, 8]); x.beginPath(); x.moveTo(...on(end(half))); x.lineTo(...on(foot)); x.lineTo(...on(end(-half))); x.stroke(); x.setLineDash([]); x.beginPath(); x.arc(...on(foot), 9, 0, 7); x.fillStyle = '#191919'; x.fill(); x.strokeStyle = '#ffffff'; x.stroke()
      pictures[name + '-map'] = url(c, .92); const [a, h] = stage.sky.sun; rows.push(`${name}: sun ${h.toFixed(1)} degrees high, of the map ${(100 * part.still / N / N).toFixed(1)} % still things, ${(100 * part.moving / N / N).toFixed(1)} % moving things. Nothing at all in ${usual} %, and in ${wide} % if the camera of the sun also sees what lies behind it`)
    }
    return {pictures, rows}
  }, shots)
  for (const [n, u] of Object.entries(got.pictures)) await writeFile(`${folder}/${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')); console.log(got.rows.join('\n'))
} catch (e) { console.log('FAILED', String(e.message).slice(0, 1200)); process.exitCode = 1 } finally { if (bench.wrong.length) console.log([...new Set(bench.wrong)].slice(0, 5)); await bench.close() }
process.exit()
