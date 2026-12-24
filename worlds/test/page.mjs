// The page at the size of the glasses, with a simulated head: does it keep up, and can one play the evening to its end with the keyboard?
//   node test/page.mjs [folder for pictures] [look]      Needs Chrome. Build the page first.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdir} from 'node:fs/promises'
import {loadavg} from 'node:os'
import {chromium} from 'playwright-core'

const root = new URL('..', import.meta.url).pathname, out = process.argv[2], look = process.argv[3] ?? 'ink'
if (out) await mkdir(out, {recursive: true})
const busy = loadavg()[0] > 3
if (busy) console.log(`The computer is busy (load ${loadavg()[0].toFixed(1)}). The times will be too high, so they are shown and not judged.`)
const bridge = spawn('python3', ['-u', root + '../viture-web3d/bridge/viture_bridge.py', '--sim', '--web', root + 'web', '--http-port', '8161', '--ws-port', '8162'], {stdio: 'ignore'})
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist']})
let failed = true
try {
  const page = await browser.newPage({viewport: {width: 3840, height: 1200}}), wrong = []
  page.on('pageerror', e => wrong.push(e.message)); page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ERR_CONNECTION|GPU stall/.test(m.text())) wrong.push(m.text().slice(0, 400)) })
  const began = performance.now()
  for (let i = 0; ; i++) try { await page.goto(`http://127.0.0.1:8161/index.html?ws=8162&look=${look}`); break } catch (e) { if (i > 40) throw e; await new Promise(r => setTimeout(r, 100)) }
  for (;;) {                                                              // an error on the page ends the wait at once
    if (await page.evaluate(() => !!(window.worlds?.stage.ready && window.worlds.period))) break
    if (wrong.length || performance.now() - began > 15000) throw Error('The page does not open. ' + (wrong.join('\n') || JSON.stringify(await page.evaluate(() => ({world: !!window.worlds, ready: window.worlds?.stage.ready, period: window.worlds?.period})))))
    await page.waitForTimeout(100)
  }
  console.log(`open after ${((performance.now() - began) / 1000).toFixed(1)} s`)
  const shot = name => out && page.screenshot({path: `${out}/${name}.jpg`, type: 'jpeg', quality: 88})
  const watch = seconds => page.evaluate(seconds => new Promise(done => {
    const gaps = [], start = performance.now(); let last = start
    const go = now => { gaps.push(now - last); last = now; if (now < start + seconds * 1000) return requestAnimationFrame(go); gaps.shift(); gaps.sort((a, b) => a - b)
      const s = window.worlds.status, r = v => +v.toFixed(1), {x, z} = window.worlds.pilot.body
      done({refreshes: Math.round(gaps.length / seconds), 'p50 ms': r(gaps[gaps.length >> 1]), 'p99 ms': r(gaps[Math.floor(gaps.length * .99)]), 'longest ms': r(gaps.at(-1)), worlds: s.worlds, scale: s.scale, jobs: window.worlds.budget.jobs, step: r(s.cost.step), eye: r(s.cost.eye), show: r(s.cost.show), tracking: s.tracking, x, z}) }
    requestAnimationFrame(go)
  }), seconds)
  await page.waitForTimeout(1500)
  const still = await watch(8); console.log('standing:', JSON.stringify(still)); await shot('start'); await page.waitForTimeout(500); assert.equal(still.tracking, 'steady')
  await page.keyboard.down('w'); const walking = await watch(6); await page.keyboard.up('w'); console.log('walking: ', JSON.stringify(walking))
  assert.ok(Math.hypot(walking.x - still.x, walking.z - still.z) > 3, 'W does not walk')

  // Play: stand in front of each thing, wait until the ring is on it, and press E.
  const go = (kind, index) => page.evaluate(([kind, index]) => {
    const {pilot, game} = window.worlds, at = (kind === 'light' ? game.lights : game.lamps)[index].at, ground = window.worlds.ground
    let best = null
    for (let a = 0; a < 6.28; a += .2) for (const far of [3, 4, 5]) {                                     // from where can it be seen, and nothing else is nearer to the middle of the view?
      const x = at[0] + Math.sin(a) * far, z = at[2] + Math.cos(a) * far, [X, Z] = ground.constrain(x, z, 2); if (Math.hypot(X - x, Z - z) > .01) continue
      const eye = [x, ground.floorY(x, z) + 1.65, z], d = at.map((v, i) => v - eye[i]), l = Math.hypot(...d), t = game.aim({eye, way: d.map(v => v / l), turn: 0}); if (t?.kind !== kind || t.index !== index) continue
      const steep = Math.abs(d[1]) / l; if (!best || steep < best.steep) best = {x, z, steep}
    }
    if (!best) return false
    pilot.place(best.x, best.z, 0, ground)
    window.aimer = setInterval(() => { const {position: p, quaternion: [x, y, z, w]} = pilot.head(), yaw = Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)), want = Math.atan2(p[0] - at[0], p[2] - at[2]); pilot.body.turn += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) }, 8)
    return true
  }, [kind, index])
  let presses = 0
  const use = async (kind, index) => {
    assert.ok(await go(kind, index), `there is no place to use ${kind} ${index} from`)
    // The simulated head nods by itself and may leave the thing just before the key arrives. Then press again, as a person would.
    const done = () => page.evaluate(([kind, index]) => kind === 'light' ? window.worlds.game.lights[index].state === 'carried' : window.worlds.game.lamps[index].promised, [kind, index])
    for (let tries = 1; ; tries++) {
      await page.waitForFunction(([kind, index]) => { const t = window.worlds.game.target; return t?.kind === kind && t.index === index && window.worlds.ring.visible }, [kind, index], {timeout: 8000})
      if (index === 0 && tries === 1) { await page.waitForTimeout(250); await shot(kind) }
      await page.keyboard.press("e"); presses++
      for (let i = 0; i < 12 && !await done(); i++) await page.waitForTimeout(50)
      if (await done()) break
      assert.ok(tries < 6, `E does not work on ${kind} ${index}`)
    }
    await page.evaluate(() => clearInterval(window.aimer))
  }
  for (let i = 0; i < 6; i++) { await use('light', i); await page.waitForTimeout(300); await use('lamp', i) }
  await page.waitForFunction(() => window.worlds.game.awake === 1, null, {timeout: 14000}); console.log(`six lights, six lamps, and the tree is awake: ${presses} presses for 12 deeds`)
  await page.evaluate(() => window.worlds.pilot.place(3.5, 8.5, .62, window.worlds.ground)); await page.waitForTimeout(400); await shot('awake')

  // The menu, with the keys and with the head.
  const choose = async row => { for (let i = 0; i < 9 && await page.evaluate(() => window.worlds.menu.chosen) !== row; i++) { const was = await page.evaluate(() => window.worlds.menu.chosen); await page.keyboard.press('ArrowUp'); await page.waitForFunction(was => window.worlds.menu.chosen !== was, was, {timeout: 3000}) } assert.equal(await page.evaluate(() => window.worlds.menu.chosen), row, 'the keys do not get to row ' + row) }
  await page.keyboard.press('m'); await page.waitForTimeout(100); await choose(0); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(700); await shot('menu')
  assert.notEqual(await page.evaluate(() => window.worlds.mine.look), look); assert.ok(await page.evaluate(() => window.worlds.board.mesh.visible))
  const switching = await page.evaluate(() => new Promise(done => {
    const all = {}; let last = performance.now(), most = 0, n = 0
    const go = now => { most = Math.max(most, now - last); last = now; if (++n % 30 === 0) { all[window.worlds.mine.look] = Math.round(most); most = 0; if (n === 240) return done(all); dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', cancelable: true})) } requestAnimationFrame(go) }; requestAnimationFrame(go)
  }))
  console.log('longest pause while changing to each look, in ms:', JSON.stringify(switching))
  await choose(6); await page.keyboard.press('e'); await page.waitForTimeout(300)
  assert.deepEqual(await page.evaluate(() => [window.worlds.menu.open, window.worlds.game.burning, window.worlds.game.awake]), [false, 0, 0], 'beginning again does not work')
  assert.ok(busy || still['longest ms'] < 60 && walking['p99 ms'] < 40, 'the picture stops while nothing happens, or while walking')
  assert.deepEqual(wrong, []); failed = false
  console.log(busy ? 'The page works. How smoothly it runs was not judged.' : 'The page works, and keeps up.')
} finally { await Promise.race([browser.close(), new Promise(r => setTimeout(r, 4000))]); bridge.kill('SIGINT') }
process.exit(failed ? 1 : 0)
