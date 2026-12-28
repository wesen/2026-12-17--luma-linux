// What does the page keep in memory, and for how long do the browser's cleanups stop everything while somebody runs?
//   node test/memory.mjs folder-of-the-page [seconds]      Needs Chrome. Do not run it beside anything else that draws.
//   WHERE=1: also shows in which functions the memory was asked for, first what is kept after loading, then what is made while running.
// A cleanup has to visit every object that is still in use, and meanwhile no picture can follow the head. So there may not be many: at most 100 MB, without the arrays of numbers.
import {spawn} from 'node:child_process'
import {mkdtemp, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
const [web, seconds = '30'] = process.argv.slice(2), where = !!process.env.WHERE, MOST = 100
const root = new URL('..', import.meta.url).pathname, kept = await mkdtemp(join(tmpdir(), 'worlds-')), port = 10400 + process.pid % 300 * 2, MB = n => (n / 1e6).toFixed(1) + ' MB'
const bridge = spawn('python3', ['-u', root + '../viture-web3d/bridge/viture_bridge.py', '--sim', '--web', web, '--http-port', String(port), '--ws-port', String(port + 1), '--keep', kept], {stdio: 'ignore'})
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist']})
/** The functions that asked for the most, each with the two that called it. */
function most({head}, n) {
  const by = new Map(); let all = 0
  const visit = (node, path) => { const f = node.callFrame, here = [...path, `${f.functionName || '(anonymous)'}:${f.lineNumber + 1}`]; if (node.selfSize) { all += node.selfSize; const k = here.slice(-3).join(' > '); by.set(k, (by.get(k) ?? 0) + node.selfSize) } for (const c of node.children) visit(c, here) }
  visit(head, []); return MB(all) + [...by].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => '\n     ' + MB(v).padStart(9) + '  ' + k).join('')
}
try {
  const page = await browser.newPage({viewport: {width: 3840, height: 1200}}), url = `http://127.0.0.1:${port}/long.html?ws=${port + 1}&at=640`, cdp = await page.context().newCDPSession(page)
  for (let i = 0; ; i++) try { await page.goto(url, {waitUntil: 'commit'}); break } catch (e) { if (i > 50) throw e; await new Promise(r => setTimeout(r, 100)) }
  await cdp.send('HeapProfiler.enable'); if (where) await cdp.send('HeapProfiler.startSampling', {samplingInterval: 65536})
  await page.waitForFunction(() => window.worlds?.loaded >= 1 && !window.worlds.coming && window.worlds.land.stage.pairReady, null, {timeout: 45000}); await page.waitForTimeout(1500)
  await cdp.send('HeapProfiler.collectGarbage'); const {usedSize, backingStorageSize} = await cdp.send('Runtime.getHeapUsage')
  console.log(`kept after loading: ${MB(usedSize)} of objects, and ${MB(backingStorageSize)} of numbers in arrays`); if (where) console.log('what is kept: ' + most((await cdp.send('HeapProfiler.stopSampling')).profile, 18))
  const run = s => page.evaluate(s => new Promise(done => {
    const {pilot, land} = window.worlds, began = performance.now(), gaps = []; let last = began
    const go = now => { const gap = now - last; last = now; gaps.push(gap); if (now - began > s * 1000) return done({refreshes: gaps.length, late: gaps.slice(5).filter(g => g > 25).length, longest: Math.round(Math.max(...gaps.slice(5))), meters: Math.round(land.moment.meters)}); pilot.walk(Math.max(0, Math.min(.1, gap / 1000)), {ahead: 1, aside: 0, rise: 0, fast: false}, land.ground, 3); requestAnimationFrame(go) }
    requestAnimationFrame(go)
  }), s)
  if (where) { await cdp.send('HeapProfiler.startSampling', {samplingInterval: 32768, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true}); await run(8); console.log('made while running for 8 s: ' + most((await cdp.send('HeapProfiler.stopSampling')).profile, 18)) }
  await browser.startTracing(page, {categories: ['v8', 'devtools.timeline', 'disabled-by-default-v8.gc']}); const got = await run(+seconds), {traceEvents} = JSON.parse((await browser.stopTracing()).toString())
  console.log(`running for ${seconds} s, to ${got.meters} m: ${got.refreshes} refreshes, ${got.late} came late, the longest after ${got.longest} ms`)
  for (const name of ['MajorGC', 'MinorGC']) { const all = traceEvents.filter(e => e.ph === 'X' && e.name === name).map(e => e.dur / 1000); console.log(`   ${name === 'MajorGC' ? 'full' : 'small'} cleanups: ${all.length}, the longest took ${Math.max(0, ...all).toFixed(1)} ms`) }
  if (usedSize > MOST * 1e6) { console.log(`FAILED More than ${MOST} MB of objects are kept. WHERE=1 shows by whom.`); process.exitCode = 1 }
} catch (e) { console.log('FAILED', String(e.message).slice(0, 900)); process.exitCode = 1 } finally { await Promise.race([browser.close(), new Promise(r => setTimeout(r, 4000))]); bridge.kill('SIGINT'); await rm(kept, {recursive: true, force: true}) }
process.exit()
