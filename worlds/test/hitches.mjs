// Which pieces of work hold up the pictures while somebody walks? Goes to places of the way, walks on from there, and shows every stretch without a break that
// took longer than a limit, with the functions in which the time went.
//   node test/hitches.mjs folder-of-the-page meters[:seconds] …      Needs Chrome. Do not run it beside anything else that draws.
//   LIMIT=25: in milliseconds. PACE=4.2: how many meters a second (1.4 is a walk, 4.2 is a run).
//   SIZE=.5: always draw at this size. To compare two versions, this is necessary: otherwise the page chooses the size by itself, and then one version may draw more than the other.
import {spawn} from 'node:child_process'
import {mkdtemp, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
const [web, ...stops] = process.argv.slice(2), limit = +(process.env.LIMIT ?? 25), pace = +(process.env.PACE ?? 1.4)
const root = new URL('..', import.meta.url).pathname, kept = await mkdtemp(join(tmpdir(), 'worlds-')), port = 9700 + process.pid % 300 * 2
const bridge = spawn('python3', ['-u', root + '../viture-web3d/bridge/viture_bridge.py', '--sim', '--web', web, '--http-port', String(port), '--ws-port', String(port + 1), '--keep', kept], {stdio: 'ignore'})
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist']})

/** The stretches of a profile in which the page never rested, with the path of functions that took most of the time. */
function stretches({nodes, samples, timeDeltas}) {
  const byId = new Map(nodes.map(n => [n.id, n])), above = new Map(); for (const n of nodes) for (const c of n.children ?? []) above.set(c, n.id)
  const nameOf = id => byId.get(id).callFrame.functionName || '(anonymous)', found = []; let now = 0, open = null
  const close = () => { if (open && open.long >= limit) found.push(open); open = null }
  samples.forEach((id, i) => {
    const long = (timeDeltas[i + 1] ?? 0) / 1000; now += timeDeltas[i] / 1000
    if (nameOf(id) === '(idle)') return close()
    open ??= {from: now, long: 0, tree: {}}; open.long += long
    const path = []; for (let n = id; n; n = above.get(n)) path.unshift(nameOf(n)); let at = open.tree
    for (const name of path) { at[name] ??= {ms: 0, into: {}}; at[name].ms += long; at = at[name].into }
  }); close()
  return found.map(({from, long, tree}) => {
    const path = []; let at = tree
    for (;;) { const best = Object.entries(at).sort((a, b) => b[1].ms - a[1].ms)[0]; if (!best || best[1].ms < .3 * long) break; if (best[0] !== '(root)') path.push(`${best[0]} ${Math.round(best[1].ms)}`); at = best[1].into }
    return {from, long, path}
  })
}

try {
  const page = await browser.newPage({viewport: {width: 3840, height: 1200}}), wrong = []; page.on('pageerror', e => wrong.push(e.message.slice(0, 300)))
  const url = `http://127.0.0.1:${port}/long.html?ws=${port + 1}&at=${parseFloat(stops[0])}`
  for (let i = 0; ; i++) try { await page.goto(url); break } catch (e) { if (i > 50) throw e; await new Promise(r => setTimeout(r, 100)) }
  const cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', {interval: 500})
  for (const [k, stop] of stops.entries()) {
    const [m, seconds = 5] = stop.split(':').map(Number)
    if (k) await page.evaluate(m => { const w = window.worlds; w.enter(w.ORDER[0], w.spotAt(m)) }, m)
    await page.waitForFunction(() => window.worlds?.loaded >= 1 && !window.worlds.coming && window.worlds.land.stage.pairReady, null, {timeout: 45000}); await page.waitForTimeout(700)
    if (process.env.SIZE) await page.evaluate(size => { const {budget} = window.worlds; budget.pinned = size; budget.jobs = 1; budget.judge = () => {} }, +process.env.SIZE)
    const size = () => page.evaluate(() => { const {budget: b} = window.worlds; return `${Math.round(100 * b.scale)}%${b.jobs > 1 ? ', both eyes at once' : ''}` }), first = await size()
    await cdp.send('Profiler.start')
    const gaps = await page.evaluate(([seconds, pace]) => new Promise(done => {
      const {pilot, land} = window.worlds, gaps = [], began = performance.now(); let last = began
      const walk = now => { const gap = now - last; gaps.push([Math.round(gap), +land.moment.meters.toFixed(1)]); last = now; if (now - began > seconds * 1000) return done(gaps); pilot.walk(Math.max(0, Math.min(.1, gap / 1000)), {ahead: 1, aside: 0, rise: 0, fast: false}, land.ground, pace / 1.4); requestAnimationFrame(walk) }
      requestAnimationFrame(walk)
    }), [seconds, pace])
    const {profile} = await cdp.send('Profiler.stop'), found = stretches(profile).sort((a, b) => b.long - a.long), late = gaps.slice(1).filter(([g]) => g > 25), last = await size()
    const names = new Map(profile.nodes.map(n => [n.id, n.callFrame.functionName])), all = profile.endTime - profile.startTime, share = name => Math.round(100 * profile.samples.reduce((n, id, i) => n + (names.get(id) === name ? profile.timeDeltas[i + 1] ?? 0 : 0), 0) / all)
    console.log(`${m} to ${gaps.at(-1)[1]} m: ${gaps.length} refreshes, ${late.length} came late${late.length ? ': ' + late.sort((a, b) => b[0] - a[0]).slice(0, 6).map(([g, at]) => `${g} ms at ${at} m`).join(', ') : ''}`)
    console.log(`   drawn at ${first === last ? first : first + ' to ' + last}, ${share('(idle)')}% of the time at rest, ${share('(garbage collector)')}% cleaning up`)
    for (const f of found.slice(0, 4)) console.log(`   ${Math.round(f.long)} ms, ${(f.from / 1000).toFixed(1)} s after the start: ${f.path.join(' > ')}`)
  }
  if (wrong.length) { console.log([...new Set(wrong)].slice(0, 4).join('\n')); process.exitCode = 1 }
} catch (e) { console.log('FAILED', String(e.message).slice(0, 900)); process.exitCode = 1 } finally { await Promise.race([browser.close(), new Promise(r => setTimeout(r, 4000))]); bridge.kill('SIGINT'); await rm(kept, {recursive: true, force: true}) }
process.exit()
