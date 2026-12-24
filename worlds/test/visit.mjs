// Looks into the page of the long world as it runs in the glasses, with a simulated head: opens it at some meters of the way, waits, and takes pictures.
//   node test/visit.mjs folder-of-the-page folder-for-pictures [meters[:seconds[:key]]…]      Needs Chrome.
import {spawn} from 'node:child_process'
import {mkdir, mkdtemp, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
const [web, out, ...stops] = process.argv.slice(2), root = new URL('..', import.meta.url).pathname, kept = await mkdtemp(join(tmpdir(), 'worlds-')), port = 8200 + process.pid % 700 * 2
await mkdir(out, {recursive: true})
const bridge = spawn('python3', ['-u', root + '../viture-web3d/bridge/viture_bridge.py', '--sim', '--web', web, '--http-port', String(port), '--ws-port', String(port + 1), '--keep', kept], {stdio: 'ignore'})
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist']})
try {
  const page = await browser.newPage({viewport: {width: 3840, height: 1200}}), wrong = []
  page.on('pageerror', e => wrong.push(e.stack?.slice(0, 700) ?? e.message)); page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ERR_CONNECTION|GPU stall|404/.test(m.text())) wrong.push(m.text().slice(0, 500)) })
  const shot = name => page.screenshot({path: `${out}/${name}.jpg`, type: 'jpeg', quality: 86, clip: {x: 0, y: 0, width: 1920, height: 1200}})
  let first = true
  for (const stop of stops) {
    const [m, seconds = '3', keys = ''] = stop.split(':'), url = `http://127.0.0.1:${port}/long.html?ws=${port + 1}&at=${m}${process.env.LOOK ? '&look=' + process.env.LOOK : ''}`, began = performance.now()
    if (first) for (let i = 0; ; i++) try { await page.goto(m === 'new' ? url.replace('&at=new', '') : url); break } catch (e) { if (i > 50) throw e; await new Promise(r => setTimeout(r, 100)) }
    else await page.evaluate(m => { const w = window.worlds, p = w.land; const {spotAt} = w; w.enter(w.ORDER[0], spotAt(m)) }, +m)
    if (first) { await page.waitForTimeout(1500); await shot('loading') }
    await page.waitForFunction(() => window.worlds?.loaded >= 1 && !window.worlds.coming && window.worlds.land.stage.ready, null, {timeout: 45000}).catch(e => { throw Error(wrong.join('\n') || e.message) })
    if (first) console.log(`ready after ${((performance.now() - began) / 1000).toFixed(1)} s`); first = false
    if (keys) await page.keyboard.down(keys)
    await page.waitForTimeout(+seconds * 1000); if (keys) await page.keyboard.up(keys)
    const s = await page.evaluate(() => { const {status: s, land, pilot} = window.worlds, m = land.moment, r = v => +v.toFixed(1); return {meters: r(m.meters), far: r(m.far), phase: m.story.phase, fps: s.fps, worlds: s.worlds, scale: s.scale, step: r(s.cost.step), eye: r(s.cost.eye), show: r(s.cost.show), things: land.things.length, looksAt: window.worlds.target?.page.title ?? null, swarm: m.swarm, says: window.worlds.signs.now?.title ?? null, x: r(pilot.body.x), z: r(pilot.body.z)} })
    await shot('at-' + m); console.log(String(m).padEnd(6), JSON.stringify(s)); if (wrong.length) { console.log([...new Set(wrong)].slice(0, 4).join('\n')); wrong.length = 0 }
  }
} catch (e) { console.log('FAILED', String(e.message).slice(0, 1500)); process.exitCode = 1 } finally { await Promise.race([browser.close(), new Promise(r => setTimeout(r, 4000))]); bridge.kill('SIGINT'); await rm(kept, {recursive: true, force: true}) }
process.exit()
