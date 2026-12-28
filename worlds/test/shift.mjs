// Does a finished picture look right from where the head has moved to? Draws the long world from one place, shows it from another one, and compares that with a
// picture that was really drawn there. Only turned with the head, moved with it, and how much of the difference is left.
//   node test/shift.mjs [folder for pictures] [meters,meters…]      Needs Chrome.
import assert from 'node:assert/strict'
import {mkdir, writeFile} from 'node:fs/promises'
import {open} from './browser.mjs'
const [out, stops = '520,860,1500'] = process.argv.slice(2), bench = await open({width: 1920, height: 600})
try {
  const got = await bench.page.evaluate(async stops => {
    const { spot } = await import('/test/spot.js'), one = await spot('', stops), { stage, R } = one, W = 1920, H = 600, view = { width: 960, height: 600, ipd: .063, x: 0, y: 0 }, gl = one.gl
    const read = () => { const p = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); return p }
    const url = p => { const c = document.createElement('canvas'); c.width = W / 2; c.height = H; const x = c.getContext('2d'), d = x.createImageData(W / 2, H); for (let y = 0; y < H; y++) d.data.set(p.subarray(4 * W * (H - 1 - y), 4 * W * (H - 1 - y) + 2 * W), 2 * W * y); for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255; x.putImageData(d, 0, 0); return c.toDataURL('image/jpeg', .92) }
    const mean = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length / .75 }                      // every fourth number is the same in both
    const draw = head => { stage.hold(head, view, 1); stage.sun(); stage.world(0); stage.world(1) }, show = (head, moves) => { stage.moves = moves; stage.present(head, view); stage.moves = true; return read() }
    // For every point that a real picture of the right eye shows: where on the finished picture is it, and which place of the finished picture is shown there instead? In pixels of the glasses,
    // which are twice as fine as here. Points that the first picture has not seen do not count, but we want to know how many there are.
    const { T } = one, traced = new T.WebGLRenderTarget(960, 600, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), tracer = stage.warp.clone(); tracer.fragmentShader = 'in vec2 xy;out vec4 o;void main(){o=vec4(xy,0.,1.);}'; tracer.uniforms = stage.warp.uniforms
    const places = moves => { stage.moves = moves; stage.present(to_, view); stage.moves = true; const p = new Float32Array(4 * 960 * 600), carrier = stage.sheets.children[0]; carrier.material = tracer; R.Stage.card.setRenderTarget(traced); R.Stage.card.setViewport(0, 0, 960, 600); R.Stage.card.clear(true, true); R.Stage.card.render(stage.sheets, stage.flat); R.Stage.card.readRenderTargetPixels(traced, 0, 0, 960, 600, p); R.Stage.card.setRenderTarget(null); carrier.material = stage.warp; return p }
    const depths = () => { const { B, w, h } = stage.drawn, p = new Float32Array(4 * w * h); R.Stage.card.setRenderTarget(B.main); gl.readBuffer(gl.COLOR_ATTACHMENT1); gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, p); gl.readBuffer(gl.COLOR_ATTACHMENT0); R.Stage.card.setRenderTarget(null); const c = stage.camera; return { p, w, h, lens: c.projectionMatrix.clone(), eye: c.matrixWorld.clone(), back: c.matrixWorldInverse.clone() } }
    let to_
    const astray = (real, first, shown) => {
      const { lens } = one, screen = new T.Matrix4(), v = new T.Vector3(), all = [], near = []; let hidden = 0, seen = 0; lens(screen, 1, view)
      for (let y = 2; y < 600; y += 3) for (let x = 2; x < 960; x += 3) {
        const px = ((x + .5) / 480 - 1 + screen.elements[8]) / screen.elements[0], py = ((y + .5) / 300 - 1 + screen.elements[9]) / screen.elements[5]                                          // the direction of this pixel
        const ax = Math.floor((px * real.lens.elements[0] * .5 + .5) * real.w), ay = Math.floor((py * real.lens.elements[5] * .5 + .5) * real.h), z = real.p[4 * (ay * real.w + ax) + 3]; if (!(z < 200)) continue; seen++
        v.set(px * z, py * z, -z).applyMatrix4(real.eye).applyMatrix4(first.back); const d = -v.z; v.applyMatrix4(first.lens); const u = v.x * .5 + .5, w = v.y * .5 + .5, was = first.p[4 * (Math.floor(w * first.h) * first.w + Math.floor(u * first.w)) + 3]
        if (!(Math.abs(was - d) < .03 * d + .02)) { hidden++; continue }
        const i = 4 * (y * 960 + x), miss = 2 * Math.hypot((shown[i] - u) * first.w, (shown[i + 1] - w) * first.h); all.push(miss); if (z < 6) near.push(miss)
      }
      const part = (v, k) => v.length ? +v.sort((a, b) => a - b)[Math.floor(k * (v.length - 1))].toFixed(1) : 0
      return { usual: part(all, .5), most: part(all, .95), near: part(near, .5), nearMost: part(near, .95), hidden: +(100 * hidden / seen).toFixed(1) }
    }
    one.lens = (await import('/luma/eyes.js')).lens
    const rows = [], pictures = {}
    const WAYS = { 'nothing': {}, 'forward 2.3 cm': { ahead: .023 }, 'forward 7 cm': { ahead: .07 }, 'back 7 cm': { ahead: -.07 }, 'aside 2.3 cm': { aside: .023 }, 'aside 7 cm': { aside: .07 }, 'up 2 cm': { up: .02 }, 'turn 2 degrees': { turn: .035 }, 'turn and forward': { turn: .035, ahead: .07 }, 'running 15 cm': { ahead: .15 } }
    for (const m of stops) {
      stage.motes.visible = false; stage.settings.motes = 0; const from = one.go(m, view, 1)
      for (const [name, way] of Object.entries(WAYS)) {
        const to = to_ = one.head(m, way); draw(to); const truth = depths(), real = show(to, true); draw(from); const first = depths(), turned = show(to, false), moved = show(to, true); rows.push({ m, name, before: astray(truth, first, places(false)), after: astray(truth, first, places(true)), turned: +mean(turned, real).toFixed(2), moved: +mean(moved, real).toFixed(2) })
        if (name === 'aside 7 cm' || name === 'forward 7 cm') Object.assign(pictures, { [`${m}-${name.split(' ')[0]}-real`]: url(real), [`${m}-${name.split(' ')[0]}-turned`]: url(turned), [`${m}-${name.split(' ')[0]}-moved`]: url(moved) })
      }
    }
    return { rows, pictures }
  }, stops.split(',').map(Number))
  const tell = ({ usual, most, near, nearMost }) => `${usual.toFixed(1).padStart(5)} ${most.toFixed(1).padStart(5)}  ${near.toFixed(1).padStart(5)} ${nearMost.toFixed(1).padStart(5)}`
  console.log('How many pixels of the glasses is a point astray? For each: half of all points, 95% of all points, and the same for what is nearer than 6 m. Then the difference of the colors, of 255.\n' + ' '.repeat(28) + 'only turned'.padEnd(30) + 'moved'.padEnd(28) + 'not seen before   colors')
  for (const { m, name, turned, moved, before, after } of got.rows) console.log(`${String(m).padStart(5)} m  ${name.padEnd(18)} ${tell(before)}   |  ${tell(after)}   |  ${after.hidden.toFixed(1).padStart(4)}%   ${turned.toFixed(2)} ${moved.toFixed(2)}`)
  if (out) { await mkdir(out, {recursive: true}); for (const [n, u] of Object.entries(got.pictures)) await writeFile(`${out}/shift-${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')) }
  assert.deepEqual(bench.wrong, [])
  for (const { m, name, before, after } of got.rows) {
    assert.ok(after.usual < .2 && after.nearMost < 1.5 && after.most < 6, `${m} m, ${name}: points are astray: ${JSON.stringify(after)}`)      // the farthest astray is the background close to an edge
    if (/cm/.test(name)) assert.ok(after.nearMost < .1 * before.nearMost, `${m} m, ${name}: moving the picture hardly helps`)
  }
  console.log('A finished picture looks right from where the head has moved to.')
} catch (e) { console.log('FAILED', String(e.message).slice(0, 1200)); if (bench.wrong.length) console.log(bench.wrong.slice(0, 3)); process.exitCode = 1 } finally { await bench.close() }
process.exit()
