// Can one stay in every district? In each of them one place is free, and the end of the night knows only those who have really stood there. So this goes to all of them on foot, in the page that nine/ship.sh makes: with the keys, from the nearest way, into the place, four seconds of standing still, and away again.
// Every district says itself where its place is (knows in stays.js). Most of them lie a few steps beside a way. Three need more: in the School one walks through the corridor until the hook is free, in the Village up the stair to the lit window, and at the Red Gates one has to look away first, so that the line moves up. In the Dry River one waits until the two who fish have come.
// At the end one page gets the memory of all others and gets on the last train: it has to be as long a ride as there are people. From worlds/:
//   studio/far.sh nine/game/checks/everyplace.mjs ../tmp/every [night] [landing fen …]          without names all of them. In the folder is a picture from each place, and one of who stands there afterwards. stays.mjs looks at one of them more closely, and in Firefox as well
import '../../../studio/help.mjs'
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { atlas } from '../site/lib/atlas.js'
import { standOf } from '../site/lib/climb.js'
import { ROOM, toWorld } from '../site/lib/lookout.js'
import { housesOf } from '../site/lib/village.js'
import { layOf } from '../site/lib/regions/hollow.js'
import { plots } from '../site/lib/regions/terraces.js'
import { EVERY, FIRST } from '../site/lib/ride.js'
import { valleyOf } from '../site/lib/valleys.js'
import { FREE } from '../site/lib/villagers.js'
const [folder, night = '1', ...only] = process.argv.slice(2), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.webp': 'image/webp', '.txt': 'text/plain' }, KEY = 'ninety-nine-stays', RAD = Math.PI / 180
fs.mkdirSync(folder, { recursive: true }); const site = fs.mkdtempSync(path.join(os.tmpdir(), 'nine-every-')), began = performance.now(); let faults = 0
const world = atlas(valleyOf(+night)), places = Object.fromEntries(world.places.map(p => [p.like ?? p.key, p])), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), ways = world.ways.map(w => w.points.map(p => [p[0], p.at(-1)]))
// From where one comes, if it is not simply the nearest way: a list of points. way: how long it takes, for sharing the work
const COMES = {
  fen: () => [9, 5.4].map(m => places.fen.place(FREE[0], FREE[1] + m)),
  hollow: () => { const lay = layOf(places.hollow, () => 0); return [-12, -6, -3.2].map(m => { const q = lay.beside(0, 0, m); return [q.x, q.z] }) },
  terraces: () => { const p = places.terraces, q = housesOf(plots, world).find(h => h.own === 'window'); if (!q) return null; const to = toWorld(standOf(q, p, world.options.water)), F = ROOM.floor, [W, D] = ROOM.half, { x, from, to: end } = ROOM.stair, z = ROOM.door[2], steps = q.steps ?? [[16.9, -1.8], [-1.9, 35.1]].map(q => p.place(...q)); return [...steps, ...[[x, 0, from + 1.2], [x, 0, from + .3], [x, F, end], [x, F, z], [-W + .4, F, z], [-1.3, F, -.6], [0, F, D - 1.2]].map(q => { const [a, , b] = to(q); return [a, b] })] },
  yard: () => { const w = world.wonders.find(q => q.key === 'tenpasttwo'), s = Math.sin(w.turn * RAD), c = Math.cos(w.turn * RAD); return [[0, 7], [0, 1], [0, -1.75]].map(([u, v]) => [w.at[0] + u * c + v * s, w.at[1] - u * s + v * c]) },
}, LONG = { yard: 60, terraces: 80, sands: 90, hollow: 25 }
const server = createServer((q, r) => { const f = path.join(site, decodeURIComponent(new URL(q.url, 'http://x').pathname).slice(1) || 'index.html'); if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r) })
const right = (who, yes, text) => { console.log(`${yes ? 'yes' : 'NO '}  ${who}: ${text}`); if (!yes) faults++; return yes }
async function visits(share, then) {
  const browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] })
  let page = null; const memory = () => page.evaluate(k => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY)
  try {
    page = await browser.newPage({ viewport: { width: 1440, height: 900 } }); page.on('pageerror', e => right('the page', false, String(e.stack || e).slice(0, 400)))
    const shot = async n => fs.writeFileSync(`${folder}/${n}.jpg`, await page.screenshot({ type: 'jpeg', quality: 88 })), wait = s => page.waitForTimeout(1000 * s), poll = (f, arg, s) => page.waitForFunction(f, arg, { timeout: 1000 * s, polling: 60 }).then(() => true, () => false)
    const enters = async () => { await page.goto(`http://localhost:${server.address().port}/#night-${night}`); await page.waitForSelector('.n-go'); await wait(1); await page.click('.n-go'); await page.waitForFunction(() => { const v = window.ninetynine?.view; return v?.walk && !v.making && !v.lift }, null, { timeout: 120000, polling: 100 }); await wait(1) }
    const put = ([x, z], turn) => page.evaluate(([x, z, turn]) => { const { walk } = ninetynine.view; Object.assign(walk.at, { x, z, turn }); walk.at.y = walk.floor(x, z, walk.height(x, z) + 2.5) + walk.wish.high }, [x, z, turn]), looks = turn => page.evaluate(turn => { ninetynine.view.walk.at.turn = turn }, turn)
    // The turn of whoever looks from a to b. Ahead is [sin, cos] of it, as for everybody who stands somewhere
    const toward = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]), where = () => page.evaluate(() => { const { x, z } = ninetynine.view.walk.at; return [x, z] }), kept = async key => !!JSON.parse(await page.evaluate(k => localStorage.getItem(k), KEY) ?? '{}')[night]?.[key], down = k => page.keyboard.down(k), up = k => page.keyboard.up(k)
    // Towards a point for as long as it takes, with the key held down. Whoever does not get on for a second has arrived where he can arrive
    const goes = async (p, near = .5) => { let best = 1e9, since = performance.now(); await down('KeyW'); for (;;) { const at = await where(), d = far(at, p); if (d < near) break; if (d < best - .05) { best = d; since = performance.now() } else if (performance.now() - since > 1200) break; await looks(toward(at, p)); await page.waitForTimeout(30) } await up('KeyW'); return far(await where(), p) }
    await enters(); const all = await page.evaluate(() => Object.fromEntries([...ninetynine.view.walk.world.now.kinds].map(([k, q]) => [k, { at: q.at, facing: q.facing }])))
    if (then) return await then({ page, all, shot, wait, poll, put, looks, toward, where, kept, goes })
    for (const key of share) {
      const { at, facing } = all[key] ?? {}; if (!right(key, !!at, at ? `its free place is at ${at.map(v => v.toFixed(1)).join(', ')}` : 'it does not say where its free place is')) continue
      // The nearest way, and along it as far as one has to go afterwards
      const [d, w, i] = ways.flatMap((line, w) => line.map((p, i) => [far(p, at), w, i])).sort((a, b) => a[0] - b[0])[0], along = [1, -1].map(s => { const out = []; for (let k = i; ways[w][k] && far(ways[w][k], at) < 13; k += s) if (!out.length || far(out.at(-1), ways[w][k]) > 1) out.push(ways[w][k]); if (ways[w][i + s * out.length]) out.push(ways[w][i + s * out.length]); return out }).sort((a, b) => far(b.at(-1), at) - far(a.at(-1), at))[0]
      const via = COMES[key]?.() ?? [ways[w][i]], back = COMES[key] ? [] : along; await put(via[0], toward(via[0], via[1] ?? at)); await wait(1.2); let missed = 0, there = null; for (const p of via.slice(1)) { const m = await goes(p, .4); if (m > missed) { missed = m; there = await where() } }
      if (key === 'hollow') { const next = toward(via.at(-1), at); await looks(next); await wait(2.2); await looks(next + Math.PI); await poll(() => ninetynine.view.walk.world.now.line?.moved > 0, null, 8); await wait(.6) }          // once one has seen the line and looks away, they move up
      let goal = at; if (key === 'yard') {
        // On through the corridor, fast, until the seventh round. The page puts one back again and again, and one does not notice it
        const w = world.wonders.find(q => q.key === 'tenpasttwo'), s = Math.sin(w.turn * RAD), c = Math.cos(w.turn * RAD), on = toward([0, 0], [-c, s]), t0 = performance.now(); await looks(on); await down('ShiftLeft'); await down('KeyW'); const there = await poll(() => { const S = ninetynine.view.walk.world.now.corridor, o = Math.round((S.u + 9.5) / 22); return S.hook && S.time(o) >= 6 && Math.abs(S.u - 22 * o + 9.5) < 1.2 }, null, 60); await up('KeyW'); await up('ShiftLeft'); await wait(.5); right(key, there, `the hook is free after ${((performance.now() - t0) / 1000).toFixed(0)} s in the corridor`)
        const S = await page.evaluate(() => { const S = ninetynine.view.walk.world.now.corridor; return { u: S.u, o: Math.round((S.u + 9.5) / 22) } }), u = 22 * S.o - 9.5, v = -2.3; goal = [w.at[0] + u * c + v * s, w.at[1] - u * s + v * c]; await goes([w.at[0] + u * c - 1.6 * s, w.at[1] - u * s - 1.6 * c], .25)
      }
      await goes(goal, key === 'yard' ? .3 : .15); await looks(facing); await wait(.8); const stood = await where(), off = far(stood, goal), wide = { landing: .56, throat: .44, forest: .75, whorl: .60, moor: 1.3, sands: .85, terraces: 1.1, yard: .75 }[key] ?? .62; await shot(`${key}-1-there`)
      if (!right(key, off < wide, `one gets there on foot (${off.toFixed(2)} m from its middle, ${wide} m would be enough${missed > .8 ? `; on the way one point was missed by ${missed.toFixed(1)} m, at ${there.map(v => v.toFixed(1)).join(', ')}` : ''})`)) continue; await wait(3.6); const early = await kept(key)
      if (key === 'terraces') { const t0 = performance.now(), came = await poll(() => ninetynine.view.walk.world.now.lookout?.done, null, 120); right(key, came, `somebody has come up to the window (${((performance.now() - t0) / 1000).toFixed(0)} s)`) }
      else if (key === 'sands') { const t0 = performance.now(), laid = await poll(() => ninetynine.view.walk.world.now.taken, null, 150); right(key, laid, `they have come and laid the shadow down (${((performance.now() - t0) / 1000).toFixed(0)} s)`) } else if (key !== 'yard') right(key, !early, 'nothing happens while one stands there')
      // Away again, the way one has come, and on until one is far enough. And one does not look back
      if (key === 'yard') { await looks(facing + Math.PI / 2); await down('KeyW'); await wait(4.5); await up('KeyW') } else { for (const p of [...via].reverse()) await goes(p, .5); for (const p of back.slice(1)) await goes(p, .6) }
      const now = await where(); if (key !== 'yard') await looks(toward(at, now)); await wait(1.2); right(key, await kept(key), `one has stayed (${far(now, at).toFixed(1)} m away)`)
      if (key !== 'yard') { await looks(toward(now, at)); await wait(1.6) } await shot(`${key}-2-looked-back`)
    }
    return await memory()
  } catch (e) { right(share?.join(' ') ?? 'the last train', false, `it gets to the end: ${String(e.message).slice(0, 500)}`); return await memory().catch(() => ({})) } finally { await browser.close() }
}
try {
  console.log(execFileSync(path.resolve(import.meta.dirname, '../../ship.sh'), [site], { encoding: 'utf8' }).split('\n')[0]); await new Promise(done => server.listen(0, 'localhost', done))
  // Three browsers, and each gets about the same amount of work. The longest first
  const keys = world.places.map(p => p.like ?? p.key).filter(k => !only.length || only.includes(k)), hands = [0, 1, 2].map(() => ({ t: 0, keys: [] })); for (const k of [...keys].sort((a, b) => (LONG[b] ?? 14) - (LONG[a] ?? 14))) { const h = hands.reduce((a, b) => a.t <= b.t ? a : b); h.keys.push(k); h.t += LONG[k] ?? 14 }
  const got = (await Promise.all(hands.filter(h => h.keys.length).map(h => visits(h.keys)))).reduce((all, q) => Object.assign(all, q[night]), {}), n = Object.keys(got).length; right('all together', n === keys.length, `${n} of ${keys.length} have stayed`)
  await visits(null, async ({ page, shot, wait, poll, put }) => {
    await page.evaluate(([k, night, got]) => localStorage.setItem(k, JSON.stringify({ [night]: got })), [KEY, night, got]); await page.reload(); await page.waitForSelector('.n-go'); await wait(1); await page.click('.n-go'); await page.waitForFunction(() => { const v = window.ninetynine?.view; return v?.walk && !v.making && !v.lift }, null, { timeout: 120000, polling: 100 }); await wait(1)
    // The train comes back, and one stands in the light of the free window
    const stand = await page.evaluate(() => { const { walk } = ninetynine.view, { world } = walk; world.now.last = 1; const car = world.now.car, [x, , z] = car.at(0, 0, 3.6), [a, , b] = car.at(0, 0, 0); return { me: [x, z], car: [a, b] } }); await put(stand.me, Math.atan2(stand.car[0] - stand.me[0], stand.car[1] - stand.me[1]))
    const on = await poll(() => ninetynine.view.walk.world.now.ride, null, 15), end = on && await page.evaluate(() => ninetynine.view.walk.world.now.ride.end), long = FIRST + EVERY * n; right('the last train', on && Math.abs(end - long) < .01, on ? `it goes past ${n} people: ${end} m over the white plain` : 'one gets on'); await wait(2); await shot('last-train')
  })
} finally { server.close(); server.closeAllConnections(); fs.rmSync(site, { recursive: true, force: true }) }
console.log(`${faults ? `${faults} faults` : 'In every district one can stay, and the last train knows all of them.'} (${((performance.now() - began) / 1000).toFixed(0)} s)`); process.exitCode = faults ? 1 : 0
