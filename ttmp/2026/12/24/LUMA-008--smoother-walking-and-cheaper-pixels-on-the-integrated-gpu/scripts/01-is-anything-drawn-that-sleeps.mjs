// Is anything drawn that belongs to a sleeping place? Opens the page of the long world and compares what is in the scene with what should be.
//   node test/asleep.mjs folder-of-the-page [meters…]      Needs Chrome.
import {spawn} from 'node:child_process'
import {mkdtemp, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from '/home/manuel/code/wesen/2026-12-17--luma-linux/worlds/node_modules/playwright-core/index.mjs'
const [web, ...stops] = process.argv.slice(2), root = '/home/manuel/code/wesen/2026-12-17--luma-linux/worlds/', kept = await mkdtemp(join(tmpdir(), 'worlds-')), port = 9700 + process.pid % 400 * 2
const bridge = spawn('python3', ['-u', root + '../viture-web3d/bridge/viture_bridge.py', '--sim', '--web', web, '--http-port', String(port), '--ws-port', String(port + 1), '--keep', kept], {stdio: 'ignore'})
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist']})
let bad = 0
try {
  const page = await browser.newPage({viewport: {width: 3840, height: 1200}})
  for (const [i, m] of (stops.length ? stops : ['20', '1322', '2326']).entries()) {
    if (!i) for (let n = 0; ; n++) try { await page.goto(`http://127.0.0.1:${port}/long.html?still&ws=1&at=${m}`); break } catch (e) { if (n > 50) throw e; await new Promise(r => setTimeout(r, 100)) }
    else await page.evaluate(m => { const w = window.worlds; w.enter(w.ORDER[0], w.spotAt(m)) }, +m)
    await page.waitForFunction(() => window.worlds?.loaded >= 1 && !window.worlds.coming && window.worlds.land.stage.ready, null, {timeout: 60000}); await page.waitForTimeout(1500)
    const s = await page.evaluate(() => { const {stage} = window.worlds.land, scene = new Set(stage.copies.children), drawn = [], missing = []
      for (const p of stage.places.values()) { const n = [...p.meshes.values()].filter(m => scene.has(m)).length; if (!p.seen && n) drawn.push(`${p.name} ${n}`); if (p.seen && n < p.meshes.size) missing.push(`${p.name} ${p.meshes.size - n}`) }
      return {told: stage.told, places: stage.places.size, seen: [...stage.places.values()].filter(p => p.seen).length, drawn, missing, cost: window.worlds.status.cost, busy: window.worlds.status.busy} })
    if (s.drawn.length || s.missing.length) bad++
    console.log(`${m} m: ${Math.round(s.told.sent / 1000)}k triangles in ${s.told.orders} orders, ${s.seen} of ${s.places} places awake`, s.drawn.length ? `\n  ASLEEP AND STILL IN THE SCENE: ${s.drawn.join(', ')}` : '', s.missing.length ? `\n  AWAKE AND NOT IN THE SCENE: ${s.missing.join(', ')}` : '', `\n  ms: ${JSON.stringify(s.cost)} ${JSON.stringify(s.busy)}`)
  }
} catch (e) { console.log('FAILED', String(e.message).slice(0, 900)); process.exitCode = 1 } finally { await Promise.race([browser.close(), new Promise(r => setTimeout(r, 4000))]); bridge.kill('SIGINT'); await rm(kept, {recursive: true, force: true}) }
if (bad) process.exitCode = 1
process.exit()
