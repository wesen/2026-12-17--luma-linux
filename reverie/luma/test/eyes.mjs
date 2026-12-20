// Draws with the real graphics chip and checks what reaches each eye.
// Needs Chrome. Uses simulated head movement on spare ports.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdir, writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const root = new URL('..', import.meta.url).pathname, out = process.argv[2]
const bridge = spawn('python3', ['-u', root + '../../viture-web3d/bridge/viture_bridge.py', '--sim', '--web', root + 'web', '--http-port', '8141', '--ws-port', '8142'], {stdio: 'ignore'})
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist']})
const save = async (name, url) => { if (out) { await mkdir(out, {recursive: true}); await writeFile(`${out}/${name}.jpg`, Buffer.from(url.split(',')[1], 'base64')) } }
try {
  const context = await browser.newContext({viewport: {width: 1920, height: 600}}), page = await context.newPage(), wrong = []
  page.on('pageerror', e => wrong.push(e.message))
  page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ERR_CONNECTION|GPU stall/.test(m.text())) wrong.push(m.text().slice(0, 400)) })
  for (let i = 0; ; i++) try { await page.goto('http://127.0.0.1:8141/world.html?ws=8142&realm=0'); break } catch (e) { if (i > 30) throw e; await new Promise(r => setTimeout(r, 200)) }
  await page.waitForFunction(() => window.luma?.engine.eyes.ready, null, {timeout: 25000})

  // 1. The running page follows the simulated head, and redraws the world as it goes.
  const status = await page.evaluate(() => new Promise(r => { let n = 0; new BroadcastChannel('reverie-luma').onmessage = e => { if (e.data.at === 'status' && ++n === 4) r(e.data) } }))
  console.log('running:', JSON.stringify({...status, nearby: status.nearby.length}))
  assert.equal(status.tracking, 'steady'); assert.equal(status.stereo, true); assert.ok(status.worlds > 5 && status.fps > 20)

  const result = await page.evaluate(async () => {
    const {engine, T, freeze, settings} = window.luma, {eyes, world, renderer} = engine, g = renderer.getContext()
    freeze(); await new Promise(r => setTimeout(r, 100))
    for (let i = 0; i < 400 && eyes.waiting; i++) eyes.tile(settings)
    const view = {width: 960, height: 600, ipd: .063, x: 0, y: 0}, W = 1920, H = 600
    const read = () => { const b = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, b); return b }
    const shot = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(renderer.domElement, 0, 0); return c.toDataURL('image/jpeg', .92) }
    const at = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ'))
    const draw = (turn, seen = turn, v = view, scale = 1) => {
      const head = {position: new T.Vector3(settings.x, settings.y, settings.z), quaternion: turn}
      for (const i of [0, 1]) eyes.world(i, {settings, time: 12, body: settings, head, view: v, scale})
      eyes.show(seen, v); return read()
    }
    const differ = (a, b, edge = 0) => { let sum = 0, n = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x % 960; if (u < edge || u >= 960 - edge) continue; const i = (y * W + x) * 4; sum += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); n += 3 } return sum / n }

    // 2. Draw for one direction, look in another: must match a fresh picture for that direction.
    const A = at(.05, 0, 0), B = at(.03, .035, .03), still = draw(A), fresh = draw(B), freshShot = shot(), turned = draw(A, B), turnedShot = shot()
    const late = {turned: differ(turned, fresh), uncorrected: differ(still, fresh), repeat: differ(draw(B), fresh)}

    // 3. A small ball straight ahead at known distances.
    const kept = world.children.slice(); world.remove(...kept)
    const ball = new T.Mesh(new T.SphereGeometry(1, 24, 16), new T.MeshBasicMaterial({color: 0xffffff})); world.add(ball)
    const where = (z, v = view) => {
      ball.position.set(settings.x, settings.y, settings.z - z); ball.scale.setScalar(z * .008); ball.updateMatrixWorld(true)
      const b = draw(at(0, 0, 0), at(0, 0, 0), v), mid = [0, 1].map(e => { let sx = 0, sy = 0, n = 0; for (let y = 0; y < H; y++) for (let x = 0; x < 960; x++) if (b[(y * W + x + e * 960) * 4] > 100) { sx += x + .5; sy += y + .5; n++ } return [sx / n - 480, sy / n - 300] })
      return {left: mid[0], right: mid[1]}
    }
    const balls = Object.fromEntries([1, 2, 4, 60].map(z => [z, where(z)])), moved = where(4, {...view, x: 20, y: 5})
    world.remove(ball); world.add(...kept)
    return {late, balls, moved, freshShot, turnedShot}
  })
  await save('fresh', result.freshShot); await save('turned', result.turnedShot)
  console.log('late rotation:', JSON.stringify(result.late))
  assert.ok(result.late.turned < result.late.uncorrected / 4, 'turning the picture does not match a fresh one')
  const focal = 480 / (Math.tan(26 * Math.PI / 180) / Math.hypot(1.6, 1) * 1.6)
  for (const [z, {left, right}] of Object.entries(result.balls)) {
    const want = focal * .0315 * (1 / z - 1 / 4)
    console.log(`${z} m: left ${left[0].toFixed(1)}, right ${right[0].toFixed(1)}, expected ±${want.toFixed(1)}`)
    assert.ok(Math.abs(left[0] - want) < .8 && Math.abs(right[0] + want) < .8 && Math.abs(left[1]) < .8)
  }
  const {left, right} = result.moved
  assert.ok(Math.abs(left[0] - 20) < .8 && Math.abs(right[0] + 20) < .8 && Math.abs(left[1] - 5) < .8 && Math.abs(right[1] + 5) < .8, JSON.stringify(result.moved))
  assert.deepEqual(wrong, [])
  console.log('What each eye gets is right.')
} finally { await browser.close(); bridge.kill('SIGINT') }
