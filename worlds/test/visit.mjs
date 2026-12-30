// Looks into the page of the long world as it runs in the glasses, with a simulated head: opens it at some meters of the way, waits, and takes pictures.
//   node test/visit.mjs folder-of-the-page folder-for-pictures place[:what,what…] …      Needs Chrome.      PROFILE=1: also shows which functions take the processor's time, PROFILE=start: the same for the time until the page is ready. STILL=1: the head looks straight ahead
// place: meters on the way, or new for the beginning. what: 5 waits for 5 seconds, w5 walks and W5 runs that long, left and right turn by 30 degrees,
// other words press that key once, and !name takes a picture. Without it: wait for 3 seconds. At the end there is always a picture.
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
  const listen = async () => { const cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', {interval: 250}); await cdp.send('Profiler.start'); return cdp }
  const tell = async cdp => {
    const {profile: {nodes, samples, timeDeltas}} = await cdp.send('Profiler.stop'), self = new Map(), total = new Map(), byId = new Map(nodes.map(n => [n.id, n])), up = new Map(); for (const n of nodes) for (const c of n.children ?? []) up.set(c, n.id)
    const name = id => { const {functionName: f, lineNumber: l, url} = byId.get(id).callFrame; return f === '(idle)' || f === '(program)' || f === '(garbage collector)' ? f : `${f || '(anonymous)'} ${url.split('/').pop()}:${l + 1}` }; let all = 0
    samples.forEach((id, i) => { const ms = timeDeltas[i] / 1000; all += ms; self.set(name(id), (self.get(name(id)) ?? 0) + ms); const seen = new Set(); for (let q = id; q; q = up.get(q)) { const k = name(q); if (!seen.has(k)) { seen.add(k); total.set(k, (total.get(k) ?? 0) + ms) } } })
    const list = (from, n) => [...from].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${(100 * v / all).toFixed(1)}%`).join(' | ')
    console.log(`  of ${Math.round(all)} ms: ` + list(self, 26)); if (process.env.PROFILE !== '1') console.log('  with everything that they call: ' + list(total, 60))
  }
  for (const stop of stops) {
    const [m, what = '3'] = stop.split(':'), url = `http://127.0.0.1:${port}/long.html?${process.env.STILL ? 'still&ws=1' : 'ws=' + (port + 1)}&at=${m}${process.env.LOOK ? '&look=' + process.env.LOOK : ''}`, began = performance.now()
    const start = first && process.env.PROFILE === 'start' ? await listen() : null
    if (first) for (let i = 0; ; i++) try { await page.goto(m === 'new' ? url.replace('&at=new', '') : url); break } catch (e) { if (i > 50) throw e; await new Promise(r => setTimeout(r, 100)) }
    else await page.evaluate(m => { const w = window.worlds, p = w.land; const {spotAt} = w; w.enter(w.ORDER[0], spotAt(m)) }, +m)
    if (first) { await page.waitForTimeout(1500); await shot('loading') }
    await page.waitForFunction(() => window.worlds?.loaded >= 1 && !window.worlds.coming && window.worlds.land.stage.pairReady, null, {timeout: 45000}).catch(e => { throw Error(wrong.join('\n') || e.message) })
    if (first) console.log(`ready after ${((performance.now() - began) / 1000).toFixed(1)} s`); first = false; if (start) await tell(start)
    const cdp = process.env.PROFILE && process.env.PROFILE !== 'start' ? await listen() : null
    for (const w of what.split(',')) {
      const [, go, time] = w.match(/^([wWsS]?)([\d.]+)$/) ?? []
      if (time) { const fast = go && go !== go.toLowerCase(); if (fast) await page.keyboard.down('Shift'); if (go) await page.keyboard.down('Key' + go.toUpperCase()); await page.waitForTimeout(1000 * time); if (go) await page.keyboard.up('Key' + go.toUpperCase()); if (fast) await page.keyboard.up('Shift') }
      else if (w[0] === '!') await shot(w.slice(1)); else await page.keyboard.press({left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', enter: 'Enter', esc: 'Escape'}[w] ?? w)
    }
    if (cdp) await tell(cdp)
    const s = await page.evaluate(() => { const {status: s, land, pilot} = window.worlds, m = land.moment, r = v => +v.toFixed(1); return {meters: r(m.meters), far: r(m.far), phase: m.story.phase, fps: s.fps, worlds: s.worlds, scale: s.scale, step: r(s.cost.step), eye: r(s.cost.eye), show: r(s.cost.show), busy: s.busy, things: land.things.length, looksAt: window.worlds.target?.page.title ?? null, swarm: m.swarm, says: window.worlds.signs.now?.title ?? null, x: r(pilot.body.x), z: r(pilot.body.z)} })
    await shot('at-' + m); console.log(String(m).padEnd(6), JSON.stringify(s)); if (wrong.length) { console.log([...new Set(wrong)].slice(0, 4).join('\n')); wrong.length = 0 }
  }
} catch (e) { console.log('FAILED', String(e.message).slice(0, 1500)); process.exitCode = 1 } finally { await Promise.race([browser.close(), new Promise(r => setTimeout(r, 4000))]); bridge.kill('SIGINT'); await rm(kept, {recursive: true, force: true}) }
process.exit()
