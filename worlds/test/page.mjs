// The page at the size of the glasses, with a simulated head: wander through all six lands with the keyboard, take a photo, write a note, and find them again.
//   node test/page.mjs [folder for pictures] [look] [folder of the page]      Needs Chrome. Build the page first.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdir, mkdtemp, readFile, readdir, rm} from 'node:fs/promises'
import {loadavg, tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright-core'

const root = new URL('..', import.meta.url).pathname, out = process.argv[2], look = process.argv[3] ?? 'ink', web = process.argv[4] ?? root + 'web', port = 8300 + process.pid % 300 * 2, kept = await mkdtemp(join(tmpdir(), 'worlds-'))
if (out) await mkdir(out, {recursive: true})
const busy = loadavg()[0] > 3
if (busy) console.log(`The computer is busy (load ${loadavg()[0].toFixed(1)}). The times will be too high, so they are shown and not judged.`)
const bridge = spawn('python3', ['-u', root + '../viture-web3d/bridge/viture_bridge.py', '--sim', '--web', web, '--http-port', String(port), '--ws-port', String(port + 1), '--keep', kept], {stdio: 'ignore'})
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist']})
let failed = true
try {
  const page = await browser.newPage({viewport: {width: 3840, height: 1200}}), wrong = [], site = `http://127.0.0.1:${port}/`, get = f => page.evaluate(f)
  page.on('pageerror', e => wrong.push(e.message)); page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ERR_CONNECTION|GPU stall|404/.test(m.text())) wrong.push(m.text().slice(0, 400)) })
  const open = async () => {
    const began = performance.now()
    for (let i = 0; ; i++) try { await page.goto(`${site}index.html?ws=${port + 1}&look=${look}`); break } catch (e) { if (i > 40) throw e; await new Promise(r => setTimeout(r, 100)) }
    while (!await get(() => !!(window.worlds?.land?.stage.pairReady && window.worlds.period))) { if (wrong.length || performance.now() - began > 25000) throw Error('The page does not open. ' + wrong.join('\n')); await page.waitForTimeout(100) }
    return ((performance.now() - began) / 1000).toFixed(1)
  }
  console.log(`open after ${await open()} s`)
  const shot = name => out && page.screenshot({path: `${out}/${name}.jpg`, type: 'jpeg', quality: 88})
  const watch = seconds => page.evaluate(seconds => new Promise(done => {
    const gaps = [], start = performance.now(); let last = start
    const go = now => { gaps.push(now - last); last = now; if (now < start + seconds * 1000) return requestAnimationFrame(go); gaps.shift(); gaps.sort((a, b) => a - b)
      const s = window.worlds.status, r = v => +v.toFixed(1), {x, z} = window.worlds.pilot.body
      done({refreshes: Math.round(gaps.length / seconds), p50: r(gaps[gaps.length >> 1]), p99: r(gaps[Math.floor(gaps.length * .99)]), longest: r(gaps.at(-1)), worlds: s.worlds, scale: s.scale, eye: r(s.cost.eye), step: r(s.cost.step), x: r(x), z: r(z), tracking: s.tracking}) }
    requestAnimationFrame(go)
  }), seconds)

  // Look at something, and read about it.
  const face = title => page.evaluate(title => {
    const {pilot, land} = window.worlds, t = land.things.filter(t => t.page.title === title).sort((a, b) => a.radius - b.radius)[0], far = 3 + 2.4 * t.radius
    for (let a = 0; a < 6.3; a += .3) { const x = t.at[0] + far * Math.sin(a), z = t.at[2] + far * Math.cos(a), [X, Z] = land.ground.constrain(x, z); if (Math.hypot(X - x, Z - z) < .05) { pilot.place(x, z, a, land.ground); break } }
    window.aimer = setInterval(() => { const {position: p, quaternion: [x, y, z, w]} = pilot.head(), yaw = Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)), want = Math.atan2(p[0] - t.at[0], p[2] - t.at[2]); pilot.body.turn += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) }, 8)
  }, title)
  await page.waitForTimeout(900); await shot('pasture')
  await face('Coneback'); await page.waitForFunction(() => window.worlds.target?.page.title === 'Coneback' && window.worlds.tag.mesh.visible, null, {timeout: 9000}); await shot('looking')
  await page.keyboard.press('e'); await page.waitForFunction(() => window.worlds.reading?.thing.page.id === 'coneback'); await page.waitForTimeout(250); await shot('reading'); await page.keyboard.press('e')
  // A photo of it, from closer.
  await page.keyboard.press('p'); await page.waitForTimeout(900); await page.keyboard.press('ArrowUp'); await page.waitForTimeout(300); await shot('camera')
  const pause = await get(() => new Promise(done => { let last = performance.now(), most = 0, n = 0; const go = t => { most = Math.max(most, t - last); last = t; if (++n > 40) return done(Math.round(most)); requestAnimationFrame(go) }; requestAnimationFrame(go); dispatchEvent(new KeyboardEvent('keydown', {key: 'e', cancelable: true})) }))
  await page.waitForFunction(() => window.worlds.journal.pages.length === 1, null, {timeout: 5000}); await page.waitForTimeout(200); await shot('photo'); await page.keyboard.press('p'); await get(() => clearInterval(window.aimer))
  console.log(`the photo shows ${(await get(() => window.worlds.journal.pages[0].subjects)).join(', ')}, and the picture stood still for ${pause} ms`)
  // A note. While one writes, the keys are letters.
  await page.keyboard.press('n'); await page.keyboard.type('Three of them, and a calf. We walked past [slowly], at 0.5 = half pace - warm.'); await page.waitForTimeout(150); await shot('writing'); await page.keyboard.press('Enter'); await page.waitForTimeout(300)
  assert.equal(await get(() => window.worlds.journal.notes('pasture').length), 1); assert.equal(await get(() => window.worlds.mode), 'walk')
  await get(() => { const {pilot} = window.worlds; pilot.body.turn += .02 }); await page.waitForTimeout(500); await shot('pinned')

  // Through all six arches and back to the start.
  const tour = [], names = await get(() => window.worlds.ORDER)
  for (let i = 0; i < names.length; i++) {
    const from = await get(() => window.worlds.land.name); assert.equal(from, names[i])
    await get(() => { const {pilot, land} = window.worlds, d = land.doors[1], a = d.turn * Math.PI / 180; pilot.recenter(); pilot.place(d.x - 1.6 * Math.sin(a), d.z - 1.6 * Math.cos(a), a + Math.PI, land.ground) })
    const smooth = await watch(1.6); await page.keyboard.down('w'); const began = performance.now()
    await page.waitForFunction(from => window.worlds.land.name !== from && window.worlds.land.stage.pairReady, from, {timeout: 20000}); await page.keyboard.up('w')
    const took = ((performance.now() - began) / 1000).toFixed(1); await page.waitForTimeout(1200); const now = await get(() => window.worlds.land.name); await shot('land-' + now)
    tour.push([from, smooth]); console.log(`${from} → ${now} in ${took} s`)
  }
  for (const [n, s] of tour) console.log(n.padEnd(8), JSON.stringify(s)); assert.ok(tour.every(([, s]) => s.tracking === 'steady'))
  await page.keyboard.down('w'); const walking = await watch(4); await page.keyboard.up('w'); console.log('walking ', JSON.stringify(walking))

  // The menu, and after the page was opened again: the journal, and back to where the photo was taken.
  await page.keyboard.press('m'); await page.waitForFunction(() => window.worlds.mode === 'menu', null, {timeout: 5000}); await page.waitForTimeout(200); await shot('menu'); await page.keyboard.press('m')
  const files = await readdir(kept); assert.equal(files.filter(f => f.endsWith('.jpg')).length, 1); assert.deepEqual(JSON.parse(await readFile(join(kept, 'journal.json'), 'utf8')).entries.map(e => e.kind), ['met', 'photo', 'note'])
  await open(); await page.keyboard.press('j'); await page.waitForTimeout(300); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(700); await shot('journal')
  const e = await get(() => window.worlds.journal.pages[window.worlds.leaf]); assert.equal(e.kind, 'photo')
  await page.keyboard.press('e'); await page.waitForFunction(() => window.worlds.mode === 'walk' && window.worlds.land.stage.pairReady); const {x, z} = await get(() => ({...window.worlds.pilot.body})); assert.ok(Math.hypot(x - e.x, z - e.z) < 1.5, 'E in the journal does not go there')
  assert.ok(busy || walking.p99 < 40, 'the picture stops while walking')
  // Nobody else may write into the journal, and only plain names are kept.
  assert.equal((await fetch(site + 'kept/x.json', {method: 'PUT', body: '{}'})).status, 403); assert.equal((await fetch(site + 'kept/x.sh', {method: 'PUT', body: '{}', headers: {origin: site.slice(0, -1)}})).status, 400)
  assert.deepEqual(wrong, []); failed = false; console.log(busy ? 'The page works. How smoothly it runs was not judged.' : 'The page works, and keeps up.')
} finally { await Promise.race([browser.close(), new Promise(r => setTimeout(r, 4000))]); bridge.kill('SIGINT'); await rm(kept, {recursive: true, force: true}) }
process.exit(failed ? 1 : 0)
