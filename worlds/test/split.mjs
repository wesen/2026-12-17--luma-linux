// How is the time divided between the processor and the graphics chip while somebody walks? Uses the real page, with a simulated head.
//   node test/split.mjs folder-of-the-page meters [meters…]      Needs Chrome. Do not run it beside anything else that draws.
//   SIZE=.6: how large the pictures are. For the processor: how long the page works in each refresh, by job, and how many cores each process of the browser uses.
//   For the graphics chip: half of the rounds time each part, the other half time everything that one refresh asks for, because timers cannot be nested.
import {spawn} from 'node:child_process'
import {mkdtemp, readdir, readFile, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
const [web, ...stops] = process.argv.slice(2), SIZE = +(process.env.SIZE ?? .6), ROUNDS = 6, SECONDS = 2.2, root = new URL('..', import.meta.url).pathname, port = 13400 + process.pid % 200 * 2, kept = await mkdtemp(join(tmpdir(), 'worlds-'))
const bridge = spawn('python3', ['-u', root + '../viture-web3d/bridge/viture_bridge.py', '--sim', '--web', web, '--http-port', String(port), '--ws-port', String(port + 1), '--keep', kept], {stdio: 'ignore'})
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist']})
// The processor's time of all processes that this test has started, in seconds, by what they are.
const spent = async () => {
  const all = new Map(), sum = {}
  for (const pid of (await readdir('/proc')).filter(n => +n)) try { const stat = await readFile(`/proc/${pid}/stat`, 'utf8'), f = stat.slice(stat.lastIndexOf(')') + 2).split(' '); all.set(+pid, {up: +f[1], time: (+f[11] + +f[12]) / 100}) } catch { /* It has ended. */ }
  for (const [pid, {time}] of all) {
    let p = pid; while (all.has(p) && p !== process.pid) p = all.get(p).up
    if (p !== process.pid || pid === process.pid) continue
    let line = ''; try { line = (await readFile(`/proc/${pid}/cmdline`, 'utf8')).replaceAll('\0', ' ') } catch { continue }
    const what = pid === bridge.pid ? 'simulated head' : line.match(/--type=([a-z-]+)/)?.[1] ?? 'browser'; sum[what] = (sum[what] ?? 0) + time
  }
  return sum
}
const asleep = async () => +(await readFile('/sys/class/drm/card1/gt/gt0/rc6_residency_ms', 'utf8').catch(() => 'NaN')), speed = async () => +(await readFile('/sys/class/drm/card1/gt/gt0/rps_act_freq_mhz', 'utf8').catch(() => 'NaN'))
const most = async () => +(await readFile('/sys/class/drm/card1/gt/gt0/rps_RP0_freq_mhz', 'utf8').catch(() => 'NaN'))
const mean = v => v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0, at = (v, q) => v.length ? [...v].sort((a, b) => a - b)[Math.floor(q * (v.length - 1))] : 0, r = v => v.toFixed(1).padStart(6)
try {
  const page = await browser.newPage({viewport: {width: 3840, height: 1200}}); page.on('pageerror', e => console.log('error in the page:', e.message.slice(0, 300)))
  await page.addInitScript(size => {
    const NAME = 'EXT_disjoint_timer_query_webgl2', real = WebGL2RenderingContext.prototype.getExtension                       // only one timer can run at a time, so the page's own ones are switched off
    WebGL2RenderingContext.prototype.getExtension = function (n) { if (n !== NAME) return real.call(this, n); window.clock ??= {gl: this, ext: real.call(this, n)}; return null }
    window.rows = null; window.whole = false; const raf = window.requestAnimationFrame.bind(window), open = []
    window.chip = (name, work) => { const {gl, ext} = window.clock ?? {}, row = window.row; if (!ext || !row || window.busyTimer) return work(); const q = gl.createQuery(); window.busyTimer = true; gl.beginQuery(ext.TIME_ELAPSED_EXT, q); try { return work() } finally { gl.endQuery(ext.TIME_ELAPSED_EXT); window.busyTimer = false; open.push({row, name, q}) } }
    window.settle = async () => { const {gl, ext} = window.clock; for (let k = 0; open.length && k < 200; k++) { while (open.length && gl.getQueryParameter(open[0].q, gl.QUERY_RESULT_AVAILABLE)) { const {row, name, q} = open.shift(); row.chip[name] = (row.chip[name] ?? 0) + gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q) } await new Promise(raf) } return gl.getParameter(ext.GPU_DISJOINT_EXT) }
    window.requestAnimationFrame = f => f.name !== 'refresh' ? raf(f) : raf(now => {
      if (!window.rows) return f(now)
      const row = window.row = {now, job: 'none', cpu: {}, chip: {}}, t = performance.now(); if (window.whole) window.chip('all', () => f(now)); else f(now)
      row.cpu.all = performance.now() - t; window.row = null; window.rows.push(row)
    })
    const t = setInterval(() => { const {budget} = window.worlds ?? {}; if (!budget) return; budget.pinned = size; budget.jobs = 1; budget.judge = () => {}; clearInterval(t) }, 5)
  }, SIZE)
  for (let n = 0; ; n++) try { await page.goto(`http://127.0.0.1:${port}/long.html?ws=${port + 1}&at=${stops[0]}`); break } catch (e) { if (n > 50) throw e; await new Promise(r => setTimeout(r, 100)) }
  await page.waitForFunction(() => window.worlds?.period && window.worlds.land.stage.pairReady, null, {timeout: 60000})
  await page.evaluate(() => {
    const {land, pilot} = window.worlds, s = land.stage, wrap = (o, k, name, timed) => { const real = o[k]; o[k] = function (...a) { const {row} = window; if (!row) return real.apply(this, a); const n = typeof name === 'function' ? name(a) : name, t = performance.now(); try { return timed ? window.chip(n, () => real.apply(this, a)) : real.apply(this, a) } finally { row.cpu[n] = (row.cpu[n] ?? 0) + performance.now() - t; if (n === 'move' && row.job === 'none') row.job = 'step'; if (n === 'shadow') row.job = 'step + shadow'; if (n === 'left eye' || n === 'right eye') row.job = n } } }
    wrap(s, 'tick', 'move'); wrap(s, 'sun', 'shadow', true); wrap(s, 'world', a => a[0] ? 'right eye' : 'left eye', true); wrap(s, 'present', 'show', true); if (land.spare) wrap(land, 'spare', 'new land'); wrap(land, 'step', 'story')
    const walk = pilot.walk; pilot.walk = function (dt, move, ...more) { return walk.call(this, dt, window.way ? {...move, ahead: window.way} : move, ...more) }
  })
  for (const m of stops) {
    await page.evaluate(m => { const w = window.worlds; w.enter(w.ORDER[0], w.spotAt(m)) }, +m); await page.waitForFunction(() => !window.worlds.coming && window.worlds.land.stage.pairReady); await page.waitForTimeout(1800)
    const rows = []; let cores = {}, awake = 0, time = 0; const speeds = []
    for (let k = 0; k < ROUNDS; k++) {
      const c = await spent(), a = await asleep(), t = performance.now(), look = setInterval(async () => speeds.push(await speed()), 60)
      await page.evaluate(([k]) => { window.whole = k % 2 === 1; window.way = k % 4 < 2 ? 1 : -1; window.rows = [] }, [k]); await page.waitForTimeout(SECONDS * 1000)
      const took = performance.now() - t, d = await spent(); clearInterval(look); awake += took - (await asleep() - a); time += took; for (const n of Object.keys(d)) cores[n] = (cores[n] ?? 0) + d[n] - (c[n] ?? 0)
      const [got, broken] = await page.evaluate(async () => { const got = window.rows.slice(6); window.rows = null; window.way = 0; const broken = await window.settle(); return [got, broken] }); if (broken) console.log('  the timer of the graphics chip was interrupted in round', k); else rows.push(...got.map((r, i) => ({...r, gap: got[i + 1] ? got[i + 1].now - r.now : null, whole: k % 2 === 1})))
    }
    const jobs = ['step', 'step + shadow', 'left eye', 'right eye'], of = (j, f) => rows.filter(x => x.job === j && f(x)), gaps = rows.map(x => x.gap).filter(Boolean)
    console.log(`\n${m} m, size ${SIZE}: ${rows.length} refreshes, ${(100 * gaps.filter(g => g > 25).length / gaps.length).toFixed(0)} % late`)
    console.log('  job               processor: mean, median, 95th     graphics chip: mean, median, 95th')
    for (const j of jobs) { const c = of(j, () => true).map(x => x.cpu.all), g = of(j, x => x.whole && x.chip.all).map(x => x.chip.all); console.log('  ' + j.padEnd(16), r(mean(c)), r(at(c, .5)), r(at(c, .95)), '                 ', r(mean(g)), r(at(g, .5)), r(at(g, .95))) }
    const three = f => (mean(of('step', () => true).map(f)) + mean(of('step + shadow', () => true).map(f))) / 2 + mean(of('left eye', () => true).map(f)) + mean(of('right eye', () => true).map(f)), chips = j => mean(of(j, x => x.whole && x.chip.all).map(x => x.chip.all))
    console.log(`  one moment of the world (three refreshes, ${(3 * 1000 / 60).toFixed(0)} ms): processor ${three(x => x.cpu.all).toFixed(1)} ms, graphics chip ${((chips('step') + chips('step + shadow')) / 2 + chips('left eye') + chips('right eye')).toFixed(1)} ms`)
    const names = [...new Set(rows.flatMap(x => Object.keys(x.cpu)))].filter(n => n !== 'all'); console.log('  parts, each time they run, processor | graphics chip (medians):')
    console.log('    ' + names.map(n => { const c = rows.map(x => x.cpu[n]).filter(v => v !== undefined), g = rows.map(x => x.chip[n]).filter(v => v !== undefined); return `${n} ${at(c, .5).toFixed(1)}${g.length ? ' | ' + at(g, .5).toFixed(1) : ''}` }).join('    '))
    console.log(`  cores in use: ${Object.entries(cores).map(([n, v]) => [n, v * 1000 / time]).filter(([, v]) => v > .02).sort((a, b) => b[1] - a[1]).map(([n, v]) => `${n} ${v.toFixed(2)}`).join(', ')}`)
    console.log(`  graphics chip: not asleep ${(100 * awake / time).toFixed(0)} % of the time, at ${at(speeds.filter(v => v > 0), .5)} MHz while awake (the most here: ${Math.max(0, ...speeds.filter(Number.isFinite))}, possible: ${await most()})`)
  }
} catch (e) { console.log('FAILED', String(e.stack ?? e).slice(0, 1200)); process.exitCode = 1 } finally { await Promise.race([browser.close(), new Promise(r => setTimeout(r, 4000))]); bridge.kill('SIGINT'); await rm(kept, {recursive: true, force: true}) }
process.exit()
