// Takes the pictures of the README, with the camera of the game: full sharpness, no menu, no head tracking needed.
//   node test/pictures.mjs folder-of-the-page folder-for-pictures [name…]      Needs Chrome. Build the page first. Without names: all PICTURES.
// A picture: {name, at: meters on the long way, or region: one of the six lands, x, z}. turn and tilt: where to look, in degrees, besides along the way. up: meters above
// the eyes. wide: degrees from left to right. size: [width, height]. look: ink, paint … looks: the same place in all of them, side by side.
// screen: a picture of the display itself instead, after these keys (a number waits for so many milliseconds). eyes: 2 shows both halves. near: stand before the thing with this title, away: so many meters from its edge.
import {spawn} from 'node:child_process'
import {mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
const PICTURES = [
  {name: 'hero', at: 470, size: [1600, 720], wide: 84},
  {name: 'place-1', at: 180, size: [800, 500]}, {name: 'place-2', at: 760, size: [800, 500]}, {name: 'place-3', region: 'bay', size: [800, 500]},
  {name: 'place-4', region: 'basin', size: [800, 500]}, {name: 'place-5', region: 'night', size: [800, 500]}, {name: 'place-6', region: 'tundra', size: [800, 500]},
  {name: 'looks', at: 180, size: [640, 400], looks: true, quality: .78}, {name: 'two-eyes', at: 900, screen: [], eyes: 2},
  {name: 'card', region: 'pasture', near: 'Coneback', away: 9, screen: ['e']}, {name: 'camera', region: 'pasture', near: 'Coneback', away: 11, screen: ['p']}, {name: 'journal', region: 'pasture', near: 'Coneback', away: 11, screen: ['p', 'e', '2500', 'p', 'j', '1200']},
]
const [web, out, ...names] = process.argv.slice(2), pictures = PICTURES.filter(p => !names.length || names.includes(p.name)), root = new URL('..', import.meta.url).pathname, kept = await mkdtemp(join(tmpdir(), 'worlds-')), port = 10200 + process.pid % 400 * 2
await mkdir(out, {recursive: true})
const bridge = spawn('python3', ['-u', root + '../viture-web3d/bridge/viture_bridge.py', '--sim', '--web', web, '--http-port', String(port), '--ws-port', String(port + 1), '--keep', kept], {stdio: 'ignore'})
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist']})
try {
  const page = await browser.newPage({viewport: {width: 1920, height: 600}}); page.on('pageerror', e => console.log('error in the page:', e.message.slice(0, 300)))
  for (const [file, some] of [['long.html', pictures.filter(p => 'at' in p)], ['index.html', pictures.filter(p => p.region)]]) {
    if (!some.length) continue
    for (let i = 0; ; i++) try { await page.goto(`http://127.0.0.1:${port}/${file}?still&ws=1${some[0].region ? '&region=' + some[0].region : '&at=' + some[0].at}`); break } catch (e) { if (i > 50) throw e; await new Promise(r => setTimeout(r, 100)) }
    const ready = () => page.waitForFunction(() => window.worlds?.land?.stage.pairReady && !window.worlds.coming, null, {timeout: 60000}); await ready()
    for (const p of some) {
      await page.evaluate(p => { const w = window.worlds; if (p.region) w.enter(p.region, 'x' in p ? {x: p.x, z: p.z, turn: 0} : undefined); else { const s = w.spotAt(p.at); w.enter(w.ORDER[0], s) } if (p.look) w.mine.look = p.look; if (p.screen) w.mine.size = w.budget.pinned = 1; w.pilot.body.turn += (p.turn ?? 0) * Math.PI / 180
        // Before a thing: on the side where one already is, a few steps away from it, and looking at it.
        const t = p.near && w.land.things.filter(t => t.page.title === p.near).sort((a, b) => Math.hypot(a.at[0] - w.pilot.body.x, a.at[2] - w.pilot.body.z) - Math.hypot(b.at[0] - w.pilot.body.x, b.at[2] - w.pilot.body.z))[0]
        if (t) { const dx = w.pilot.body.x - t.at[0], dz = w.pilot.body.z - t.at[2], l = Math.hypot(dx, dz), far = t.radius + (p.away ?? 3.2); w.pilot.place(t.at[0] + dx / l * far, t.at[2] + dz / l * far, Math.atan2(dx, dz), w.land.ground) }
      }, p)
      await ready(); await page.waitForTimeout(p.wait ?? 2200)                                    // plants near the wearer come out of the ground, and animals begin to move
      const file = `${out}/${p.name}.jpg`
      if (p.screen) { for (const k of p.screen) { if (+k) { await page.waitForTimeout(+k); continue } await page.keyboard.press(k); await page.waitForTimeout(500) } await page.waitForTimeout(900); await page.screenshot({path: file, type: 'jpeg', quality: 88, clip: {x: 0, y: 0, width: p.eyes === 2 ? 1920 : 960, height: 600}}); if (p.screen.length) await page.keyboard.press('Escape'); continue }
      const data = await page.evaluate(async p => {
        const w = window.worlds, {T, pilot, land} = w, head = pilot.head(), q = new T.Quaternion(...head.quaternion).normalize().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), (p.tilt ?? 0) * Math.PI / 180)), [x, y, z] = head.position, at = {position: new T.Vector3(x, y + (p.up ?? 0), z), quaternion: q}, wide = (p.wide ?? 62) * Math.PI / 180, [W, H] = p.size ?? [1280, 800]
        if (p.looks) {
          const names = ['ink', 'paint', 'manga', 'night', 'neon', 'gold', 'woodcut', 'papercut'], all = Object.assign(document.createElement('canvas'), {width: 4 * W, height: 2 * H}), c = all.getContext('2d'), was = w.mine.look
          for (const [i, name] of names.entries()) { w.mine.look = name; await new Promise(r => setTimeout(r, 500)); c.drawImage(land.stage.photo(at, wide, W, H, land.stage.settings.style), i % 4 * W, (i >> 2) * H) }
          w.mine.look = was; return all.toDataURL('image/jpeg', p.quality ?? .84)
        }
        const canvas = land.stage.photo(at, wide, W, H, land.stage.settings.style); return canvas.toDataURL('image/jpeg', p.quality ?? .86)
      }, p)
      await writeFile(file, Buffer.from(data.split(',')[1], 'base64'))
    }
  }
  console.log(`${pictures.length} pictures are in ${out}`)
} catch (e) { console.log('FAILED', String(e.stack ?? e).slice(0, 900)); process.exitCode = 1 } finally { await Promise.race([browser.close(), new Promise(r => setTimeout(r, 4000))]); bridge.kill('SIGINT'); await rm(kept, {recursive: true, force: true}) }
process.exit()
