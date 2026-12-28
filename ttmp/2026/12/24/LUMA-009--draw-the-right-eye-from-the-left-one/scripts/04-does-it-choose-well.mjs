// What does the page choose by itself while somebody walks? Prints its state every two seconds: sharpness, level of the schedule, moments and refreshes per second.
//   from worlds/: node ../ttmp/…/scripts/04-does-it-choose-well.mjs folder-of-the-page meters [seconds]      Needs Chrome.
import {spawn} from 'node:child_process'
import {mkdtemp, rm} from 'node:fs/promises'
import {loadavg, tmpdir} from 'node:os'
import {createRequire} from 'node:module'
const root = new URL('../../../../../../', import.meta.url).pathname, {chromium} = createRequire(root + 'worlds/test/x.mjs')('playwright-core')
const [web, meters, seconds = '30'] = process.argv.slice(2), port = 15200 + process.pid % 200 * 2, kept = await mkdtemp(tmpdir() + '/worlds-')
const bridge = spawn('python3', ['-u', root + 'viture-web3d/bridge/viture_bridge.py', '--sim', '--web', web, '--http-port', String(port), '--ws-port', String(port + 1), '--keep', kept], {stdio: 'ignore'})
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist']})
try {
  const page = await browser.newPage({viewport: {width: 3840, height: 1200}}); page.on('pageerror', e => console.log('error:', e.message.slice(0, 200)))
  for (let n = 0; ; n++) try { await page.goto(`http://127.0.0.1:${port}/long.html?ws=${port + 1}&at=${meters}`); break } catch (e) { if (n > 50) throw e; await new Promise(r => setTimeout(r, 100)) }
  await page.waitForFunction(() => window.worlds?.loaded >= 1 && !window.worlds.coming && window.worlds.land.stage.ready, null, {timeout: 60000}); await page.keyboard.down('w')
  for (let t = 2; t <= +seconds; t += 2) { await page.waitForTimeout(2000); const s = await page.evaluate(() => { const {status: s, turns} = window.worlds, f = v => +v.toFixed(1); return `level ${turns.level}  sharpness ${s.scale}  moments ${s.worlds}/s  refreshes ${s.fps}/s  left ${f(s.cost.eye)}  right ${f(s.cost.right)}  step ${f(s.cost.step)} ms` }); console.log(`${String(t).padStart(3)} s  ${s}  load ${loadavg()[0].toFixed(1)}`) }
} catch (e) { console.log('FAILED', String(e.message).slice(0, 500)); process.exitCode = 1 } finally { await Promise.race([browser.close(), new Promise(r => setTimeout(r, 4000))]); bridge.kill('SIGINT'); await rm(kept, {recursive: true, force: true}) }
process.exit()
