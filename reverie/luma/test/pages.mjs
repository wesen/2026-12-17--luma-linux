// Both pages together at the size of the glasses: the remote steers the world, and
// the world keeps up while walking. Needs Chrome. Uses simulated head movement.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const root = new URL('..', import.meta.url).pathname, out = process.argv[2], realm = process.argv[3] ?? '4'
if (out) await mkdir(out, {recursive: true})
const bridge = spawn('python3', ['-u', root + '../../viture-web3d/bridge/viture_bridge.py', '--sim', '--web', root + 'web', '--http-port', '8151', '--ws-port', '8152'], {stdio: 'ignore'})
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist']})
try {
  const context = await browser.newContext(), world = await context.newPage(), wrong = []
  await world.setViewportSize({width: 3840, height: 1200})
  const listen = page => { page.on('pageerror', e => wrong.push(e.message)); page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ERR_CONNECTION|GPU stall/.test(m.text())) wrong.push(m.text().slice(0, 400)) }) }
  listen(world)
  const base = 'http://127.0.0.1:8151/'
  for (let i = 0; ; i++) try { await world.goto(`${base}world.html?ws=8152&realm=${realm}`); break } catch (e) { if (i > 30) throw e; await new Promise(r => setTimeout(r, 200)) }
  // A window of its own, as in real use. Chrome stops drawing a tab that another tab covers.
  const [remote] = await Promise.all([context.waitForEvent('page'), world.evaluate(url => void window.open(url, '_blank', 'popup,width=1280,height=900'), base)])
  listen(remote); await remote.setViewportSize({width: 1280, height: 900})
  await world.waitForFunction(() => window.luma?.engine.eyes.ready, null, {timeout: 15000})
  const watch = seconds => world.evaluate(seconds => new Promise(r => {
    const gaps = [], heard = []; let last = performance.now(); const until = last + seconds * 1000, air = new BroadcastChannel('reverie-luma')
    air.onmessage = e => { if (e.data.at === 'status') heard.push(e.data) }
    const go = now => { gaps.push(now - last); last = now; if (now < until) return requestAnimationFrame(go); air.close(); gaps.shift(); gaps.sort((a, b) => a - b)
      const s = heard.at(-1), {x, z} = window.luma.pilot.body
      r({refreshes: Math.round(gaps.length / seconds), 'p50 ms': +gaps[gaps.length >> 1].toFixed(1), 'p99 ms': +gaps[Math.floor(gaps.length * .99)].toFixed(1), 'longest ms': +gaps.at(-1).toFixed(1), worlds: s.worlds, scale: s.scale, 'world ms': +s.cost.world.toFixed(1), 'show ms': +s.cost.show.toFixed(1), waiting: s.loading, x, z}) }
    requestAnimationFrame(go)
  }), seconds)
  await world.waitForFunction(() => !window.luma.engine.eyes.waiting, null, {timeout: 15000})
  const still = await watch(8); console.log('standing:', JSON.stringify(still))
  if (out) await world.screenshot({path: out + '/world.jpg', type: 'jpeg', quality: 88})

  await remote.keyboard.down('w')
  const walking = await watch(10); await remote.keyboard.up('w'); console.log('walking: ', JSON.stringify(walking))
  const far = Math.hypot(walking.x - still.x, walking.z - still.z); console.log('walked', far.toFixed(1), 'm')
  assert.ok(far > 5, 'keys on the laptop do not walk')
  await remote.getByText('Following your head').waitFor()
  await remote.locator('#set-room').fill('1'); await remote.click('text=Go to the animals'); await world.waitForTimeout(2500)
  assert.equal(await world.evaluate(() => window.luma.value('room')), 1)
  if (out) { await world.screenshot({path: out + '/room.jpg', type: 'jpeg', quality: 88}); await remote.screenshot({path: out + '/remote.png'}) }
  await remote.locator('#set-room').fill('0'); await remote.click('#worlds button:has-text("Winter Glass")')
  await remote.locator('h1', {hasText: 'Winter Glass'}).waitFor({timeout: 15000})
  await world.waitForFunction(() => window.luma.settings.realm === 8 && window.luma.engine.eyes.ready, null, {timeout: 15000})
  await world.waitForFunction(() => window.luma.engine.sightings.length && !window.luma.engine.eyes.waiting, null, {timeout: 15000})
  const off = await world.evaluate(() => {
    const {pilot, engine, T} = window.luma
    dispatchEvent(new KeyboardEvent('keydown', {key: 'l', cancelable: true}))
    const {position: [x, , z], quaternion} = pilot.head(), gaze = new T.Vector3(0, 0, -1).applyQuaternion(new T.Quaternion(...quaternion))
    const {center: c} = engine.sightings.toSorted((a, b) => Math.hypot(a.center.x - x, a.center.z - z) - Math.hypot(b.center.x - x, b.center.z - z))[0]
    const bearing = Math.atan2(c.x - x, -(c.z - z)) - Math.atan2(gaze.x, -gaze.z)
    return {degrees: Math.atan2(Math.sin(bearing), Math.cos(bearing)) * 180 / Math.PI, away: Math.hypot(c.x - x, c.z - z)}
  })
  console.log(`animals ${off.away.toFixed(1)} m away, ${off.degrees.toFixed(1)} degrees off straight ahead`)
  assert.ok(Math.abs(off.degrees) < 5 && off.away < 7)
  assert.deepEqual(wrong, [])
  console.log('Both pages work together.')
} finally { await browser.close(); bridge.kill('SIGINT') }
