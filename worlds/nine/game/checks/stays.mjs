// Does whoever stands still in a free place stay there? This is what the whole game is about, so it is tried out as a player would do it, in the page that nine/ship.sh makes: with keys, in the first night, in the rice field of the Black Fields.
// One gets off the train, leaves the platform at its right end, and walks into the free ring from behind, all the way with the keys. There one stands still. Nobody may be there yet. One turns round, walks on, and looks back: now somebody has to be there. Then the page is loaded again, as on another day: they still have to be there. And in the next night with a rice field nobody may know anything about it.
// There one walks backward and keeps looking at the ring: nobody may come, not even when one is far away. They come when one has looked away for a moment.
// At the end it says how long it took. From worlds/:
//   studio/far.sh nine/game/checks/stays.mjs ../tmp/stays [chrome|firefox]          in the folder are the pictures: before, in the ring, looked back, and after the page was loaded again
import '../../../studio/help.mjs'
import { chromium, firefox } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { atlas } from '../site/lib/atlas.js'
import { valleyOf } from '../site/lib/valleys.js'
import { FREE } from '../site/lib/villagers.js'
const [folder, only] = process.argv.slice(2), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.webp': 'image/webp', '.txt': 'text/plain' }, KEY = 'ninety-nine-stays'
fs.mkdirSync(folder, { recursive: true }); const site = fs.mkdtempSync(path.join(os.tmpdir(), 'nine-stays-')); let faults = 0
// Where the free ring of a night lies: at(m) is so many meters behind it, as whoever comes from the train sees it, and ahead the direction from there to the ring. turn: 0 north, 180 south
const fieldOf = night => { const fen = atlas(valleyOf(night)).regions.find(r => r.key === 'fen'); if (!fen) return null; const at = m => fen.place.place(FREE[0], FREE[1] + m), [a, b] = at(0), [c, d] = at(5); return { night, at, ring: [a, b], ahead: Math.atan2(c - a, d - b) * 180 / Math.PI } }
const { at: behind, ring, ahead } = fieldOf(1), other = await (async () => { for (let n = 2; n < 100; n++) { const f = fieldOf(n); if (f) return f } })(), began = performance.now()
const server = createServer((q, r) => { const f = path.join(site, decodeURIComponent(new URL(q.url, 'http://x').pathname).slice(1) || 'index.html'); if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r) })
async function stays(name, starts) {
  const browser = await starts(), says = text => console.log(`${name}: ${text}`), right = (yes, text) => { says(`${yes ? 'yes' : 'NO '}  ${text}`); if (!yes) faults++ }
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }), at = `http://localhost:${server.address().port}/`; page.on('pageerror', e => right(false, `the page makes no mistake: ${String(e.stack || e).slice(0, 400)}`))
    const shot = async n => fs.writeFileSync(`${folder}/${name.toLowerCase()}-${n}.jpg`, await page.screenshot({ type: 'jpeg', quality: 90 })), wait = s => page.waitForTimeout(1000 * s)
    const enters = async night => { await page.goto('about:blank'); await page.goto(`${at}#night-${night}`); await page.waitForSelector('.n-go'); await wait(1); await page.click('.n-go'); await page.waitForFunction(() => { const v = window.ninetynine?.view; return v?.walk && !v.making && !v.lift }, null, { timeout: 120000, polling: 100 }); await wait(1) }
    // The page counts its turns from the other side
    const put = ([x, z], turn) => page.evaluate(([x, z, turn]) => { const { walk } = ninetynine.view; Object.assign(walk.at, { x, z, turn }); walk.at.y = walk.floor(x, z, walk.height(x, z) + 2.5) + walk.wish.high }, [x, z, turn * Math.PI / 180 + Math.PI]), looks = turn => page.evaluate(turn => { ninetynine.view.walk.at.turn = turn }, turn * Math.PI / 180 + Math.PI)
    const place = () => page.evaluate(() => { const { x, z } = ninetynine.view.walk.at; return [x, z] }), kept = () => page.evaluate(key => localStorage.getItem(key), KEY), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
    // Towards a place, as far as one gets with the key held down. Turning is what the mouse would do
    const goes = async ([x, z], near, most) => { const [a, b] = await place(), t0 = performance.now(); await looks(Math.atan2(a - x, b - z) * 180 / Math.PI); await page.keyboard.down('KeyW'); await page.waitForFunction(([x, z, near]) => Math.hypot(ninetynine.view.walk.at.x - x, ninetynine.view.walk.at.z - z) < near, [x, z, near], { timeout: 1000 * most, polling: 30 }).catch(() => {}); await page.keyboard.up('KeyW'); return (performance.now() - t0) / 1000 }
    await enters(1); const from = await place(); right(await kept() === null, 'at the beginning nobody has stayed anywhere'); let took = await goes([from[0] + 11, from[1]], .8, 15); await shot('0-end-of-the-platform'); took += await goes(behind(5.4), .8, 40); const came = await place()
    right(far(came, behind(5.4)) < 1, `from the platform one gets behind the ring on foot (${far(from, came).toFixed(0)} m, ${took.toFixed(0)} s with the key held down)`); await looks(ahead); await wait(1.5); await shot('1-before')
    // Into the ring, until one is in the middle of it
    await goes(ring, .35, 15); await looks(ahead); await wait(1); const inside = await place(); right(far(inside, ring) < .62, `one gets into the ring by walking (${far(inside, ring).toFixed(2)} m from its middle)`)
    await wait(4); await shot('2-in-the-ring'); right(await kept() === null, 'after standing still for four seconds, one is told nothing, and nobody is there')
    // One turns round and walks away. It counts as soon as one is eight meters away and does not look
    await looks(ahead + 180); await page.keyboard.down('KeyW'); await wait(6); await page.keyboard.up('KeyW'); await wait(1); const away = await place(), all = JSON.parse(await kept() ?? '{}'), one = all[1]?.fen; says(`one is ${far(away, ring).toFixed(1)} m away now`)
    right(!!one, `somebody has stayed: ${JSON.stringify(all)}`); right(!!one && Math.abs(one.high - 1.6) < .2, 'the eyes are as high as those of whoever stood there'); await put(behind(2.8), ahead); await wait(3); await shot('3-looked-back')
    // Another day: the page is loaded again
    await enters(1); await put(behind(2.8), ahead); await wait(3); await shot('4-another-day'); right(!!JSON.parse(await kept() ?? '{}')[1]?.fen, 'they are still there when the page is loaded again')
    const there = () => page.evaluate(() => Object.keys(ninetynine.view.walk.world.now.stays ?? {})); right((await there()).includes('fen'), 'and the valley knows it')
    await enters(other.night); right((await there()).length === 0, `in night ${other.night} nobody has stayed yet`)
    // There one walks backward, and never takes one's eyes off the ring
    const came_ = async () => !!JSON.parse(await kept() ?? '{}')[other.night]?.fen; await put(other.at(0), other.ahead); await wait(4.5); await page.keyboard.down('KeyS'); await wait(5); await page.keyboard.up('KeyS'); await wait(.5); const back = far(await place(), other.ring); right(back > 8 && !await came_(), `as long as one looks at the ring, nobody comes (${back.toFixed(1)} m away)`)
    await put(other.at(-60), other.ahead + 180); await wait(2); right(!await came_(), 'not even when one is 60 m away'); await shot('5-from-far-away')
    await looks(other.ahead); await wait(1); right(await came_(), 'somebody is there as soon as one looks away'); await looks(other.ahead + 180); await wait(2); await shot('6-looked-away')
    right(!!JSON.parse(await kept())[1]?.fen, 'and whoever stayed in the first night is still there')
  } catch (e) { right(false, `it gets to the end: ${String(e.message).slice(0, 600)}`) } finally { await browser.close() }
}
try {
  console.log(execFileSync(path.resolve(import.meta.dirname, '../../ship.sh'), [site], { encoding: 'utf8' }).split('\n')[0]); await new Promise(done => server.listen(0, 'localhost', done)); const both = []
  if (only !== 'firefox') both.push(stays('Chrome', () => chromium.launch({ channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] }))); if (only !== 'chrome') both.push(stays('Firefox', () => firefox.launch())); await Promise.all(both)
} finally { server.close(); server.closeAllConnections(); fs.rmSync(site, { recursive: true, force: true }) }
console.log(`${faults ? `${faults} faults` : 'Whoever stands still in a free place stays there.'} (${((performance.now() - began) / 1000).toFixed(0)} s)`); process.exitCode = faults ? 1 : 0
