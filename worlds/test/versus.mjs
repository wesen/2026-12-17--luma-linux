// Is one version of the page faster than another? Both are open at the same time, and they take turns: one walks for a few seconds while the other one stands completely still.
// Whatever else the computer does then slows down both of them. Measurements of whole runs, one after the other, differ by more than most changes to the program.
//   node test/versus.mjs folder-of-page-A folder-of-page-B meters [turns]      Needs Chrome. Do not run it beside anything else that draws.
//   QUICK=2: a page that can do so draws the right eye and moves the world in one refresh, whether it fits or not. QUICK=1: only for moments without new shadows.
import {spawn} from 'node:child_process'
import {mkdtemp, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
const [a, b, meters = '1322', turns = '10'] = process.argv.slice(2), SECONDS = 2.5, SKIP = 12, root = new URL('..', import.meta.url).pathname, port = 11800 + process.pid % 200 * 4, kept = await mkdtemp(join(tmpdir(), 'worlds-'))
const bridges = [a, b].map((web, i) => spawn('python3', ['-u', root + '../viture-web3d/bridge/viture_bridge.py', '--sim', '--web', web, '--http-port', String(port + 2 * i), '--ws-port', String(port + 2 * i + 1), '--keep', kept], {stdio: 'ignore'}))
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist']})
const mean = v => v.reduce((x, y) => x + y, 0) / v.length
try {
  const pages = await Promise.all([a, b].map(async (_, i) => {
    const page = await (await browser.newContext({viewport: {width: 3840, height: 1200}})).newPage()
    await page.addInitScript(quick => {                          // while held is set, the page gets no refreshes, so it does nothing. busy: how long its own work took in each refresh, in milliseconds
      const real = window.requestAnimationFrame.bind(window), waiting = []; window.held = false; window.busy = []
      window.requestAnimationFrame = f => window.held ? waiting.push(f) : real(now => { const t = performance.now(); f(now); window.busy.push(performance.now() - t) })
      window.release = () => { window.held = false; for (const f of waiting.splice(0)) window.requestAnimationFrame(f) }
      const t = setInterval(() => { const {budget} = window.worlds ?? {}; if (!budget) return; budget.pinned = .5; budget.jobs = 1; budget.judge = () => {}; const {turns} = window.worlds; if (turns && 'level' in turns) { turns.level = quick; turns.judge = () => {} } clearInterval(t) }, 5)
    }, +(process.env.QUICK ?? 0))
    for (let n = 0; ; n++) try { await page.goto(`http://127.0.0.1:${port + 2 * i}/long.html?ws=${port + 2 * i + 1}&at=${meters}`); break } catch (e) { if (n > 50) throw e; await new Promise(r => setTimeout(r, 100)) }
    await page.waitForFunction(() => window.worlds?.loaded >= 1 && !window.worlds.coming && window.worlds.land.stage.pairReady, null, {timeout: 60000}); await page.waitForTimeout(500); await page.evaluate(() => { window.held = true }); return page
  }))
  const got = [[], []]
  for (let k = 0; k < +turns; k++) for (const i of k % 2 ? [1, 0] : [0, 1]) got[i].push(await pages[i].evaluate(([seconds, skip, way]) => new Promise(done => {
    window.release(); const {pilot, land} = window.worlds, real = land.stage.world, gaps = []; let pairs = 0; land.stage.world = function (i) { if (i) pairs++; return real.call(this, i) }; const began = performance.now(); let last = began; window.busy.length = 0
    const walk = now => { const gap = now - last; last = now; gaps.push(gap); if (now - began > seconds * 1000) { window.held = true; delete land.stage.world; const g = gaps.slice(skip), w = window.busy.slice(skip); return done({worlds: pairs / (now - began) * 1000, late: g.filter(v => v > 25).length / g.length, busy: w.reduce((x, y) => x + y, 0) / g.length, longest: Math.max(...g)}) } pilot.walk(Math.max(0, Math.min(.1, gap / 1000)), {ahead: way, aside: 0, rise: 0, fast: false}, land.ground, 3); requestAnimationFrame(walk) }
    requestAnimationFrame(walk)
  }), [SECONDS, SKIP, k % 2 ? -1 : 1]))
  for (const [name, of] of [['late refreshes, %', r => 100 * r.late], ['work of the page per refresh, ms', r => r.busy], ['longest gap in a turn, ms', r => r.longest], ['moments of the world per second', r => r.worlds]]) {
    const [x, y] = got.map(v => v.map(of)), d = y.map((v, i) => v - x[i]), m = mean(d), error = Math.sqrt(mean(d.map(v => (v - m) ** 2)) / (d.length - 1))
    console.log(`${name.padEnd(34)} A ${mean(x).toFixed(1).padStart(6)}   B ${mean(y).toFixed(1).padStart(6)}   B - A ${m >= 0 ? '+' : ''}${m.toFixed(1)} ± ${(2 * error).toFixed(1)}   B lower in ${d.filter(v => v < 0).length} of ${d.length} turns`)
  }
} catch (e) { console.log('FAILED', String(e.message).slice(0, 900)); process.exitCode = 1 } finally { await Promise.race([browser.close(), new Promise(r => setTimeout(r, 4000))]); for (const b of bridges) b.kill('SIGINT'); await rm(kept, {recursive: true, force: true}) }
process.exit()
