// Photographs the last ride of Ninety-Nine from one's own seat, and time stands still in it. So the same moment can be photographed twice, before and after a change, and both pictures are the same point by point. From worlds/:
//   node studio/seat.mjs <folder> <night> <name>:<what>=<value>[,<what>=<value>] ...      one picture for each of them, in the order in which they are given
//     glide=<meters>       the train is so far out on the plain and does not move
//     stands=<seconds>     it has stopped before the last one, so many seconds ago. After 4.5 seconds the lights go out
//     stood=<seconds>      only for those from the other nights (earlier.js): so many seconds ago it has stopped, wherever it is. So their heads turn while it still drives, and nobody stands in front of them
//     turn=<degrees>       one looks so far to the left (or, with a minus, to the right). up=<degrees>: so far up
//     <anything else>      a state of this night (world.now), such as earlier=40 or stayed=1. It stays until somebody changes it
//   --hour <n>             usually 22, the white night
//   --wide <points>        how wide the picture is, usually 2200. This window shows 85 degrees from corner to corner and the glasses show 52, so 3600 is as sharp as they are, for whoever wants to cut out a piece
//   --wait <seconds>       so long before each picture, usually 2.5: whoever stands out there is made one after the other
//   --film <n>             takes stands= as the beginning, and then n pictures, a quarter of a second apart (--step <seconds>). Each of them waits until it is drawn, so nothing is missing in it
//   --tell <expression>    says a value next to each picture, as in night.mjs
// The pictures are PNG, because in a JPG every point is a little different each time. If you have changed nine/game, first run: python3 collection/import.py --nine
import './help.mjs'
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {extname, resolve} from 'node:path'
const args = process.argv.slice(2), option = n => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1] }, hour = +(option('--hour') ?? 22), wide = +(option('--wide') ?? 2200), wait = +(option('--wait') ?? 2.5), film = +(option('--film') ?? 0), step = +(option('--step') ?? .25), tell = option('--tell'), [folder, night, ...wanted] = args; if (!night || !wanted.length) { console.log('usage: node studio/seat.mjs <folder> <night> <name>:<what>=<value>,... ...     --help says more'); process.exit(1) }
const scenes = wanted.map(w => { const [name, list = ''] = w.split(':'); return {name, ...Object.fromEntries(list.split(',').filter(Boolean).map(q => q.split('=')).map(([k, v]) => [k, Number.isNaN(+v) ? v : +v]))} })
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist']}), types = {'.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp'}, began = Date.now()
try {
  const page = await browser.newPage({viewport: {width: wide, height: Math.round(wide * .6255)}}); mkdirSync(folder, {recursive: true}); let wrong = 0; page.on('pageerror', e => { wrong++; console.log(e.stack?.slice(0, 900)) }); page.on('console', m => { if (m.type() === 'error') { wrong++; console.log(m.text().slice(0, 900)) } })
  await page.addInitScript(() => { try { localStorage.setItem('worlds.luma', JSON.stringify({size: 1})) } catch {} const next = requestAnimationFrame.bind(window); window.later = 0; window.requestAnimationFrame = f => next(t => f(t + later)) })
  await page.route('**/*', async r => { const u = new URL(r.request().url()), f = resolve('web', u.pathname.slice(1)); if (u.origin !== 'http://localhost' || !f.startsWith(resolve('web') + '/')) return r.abort(); if (u.pathname === '/kept/journal.json') return r.fulfill({json: {version: 1, entries: []}}); try { await r.fulfill({body: await readFile(f), contentType: types[extname(f)]}) } catch { await r.fulfill({status: 404}) } })
  await page.goto(`http://localhost/visit.html?product=ninety-nine&code=night-${night}&mouse=1`); await page.waitForFunction(() => window.worlds?.land.stage.pairReady && worlds.light.now > .1 || document.querySelector('#loading')?.textContent.includes('Error'), null, {timeout: 90000}); if (!await page.evaluate(() => !!window.worlds)) throw Error(await page.textContent('#loading'))
  await page.evaluate(() => document.querySelector('#gate button.go')?.click()); await page.addStyleTag({content: 'body > :not(canvas) { visibility: hidden !important } canvas { visibility: visible !important }'}); await page.evaluate(() => { worlds.land.saying = ''; worlds.land.lamp.toggle(false); window.later = 7000 }); await page.waitForTimeout(600)
  // One sits down, and the train goes on until it is where it shall be. From then on its numbers stay as they are, whoever tries to change them.
  await page.evaluate(hour => { const {world} = worlds.land, now = world.now; now.hour = hour; now.last = 1; now.ride = 45; worlds.enter(worlds.land.name, {x: 4, z: 168, turn: 0}); worlds.land.things = []; now.hour = hour
    window.holds = (scene, since) => { const R = now.ride, {name, glide, stands, stood, turn = 0, up = 0, ...more} = scene, put = (k, v) => Object.defineProperty(R, k, {configurable: true, enumerable: true, get: () => v, set() {}}), left = since - 4.5; Object.assign(now, more)
      R.end = 24 + 9.5 * (now.stayed ? now.kinds.size : Object.keys(now.stays ?? {}).filter(k => now.kinds.has(k)).length); put('v', 0); put('over', false); put('glide', glide ?? R.end); R.phase = glide !== undefined ? 'plain' : left > 0 ? 'out' : 'stands'; put('since', glide !== undefined ? 1 : left > 0 ? left : since); put('stood', stood ?? (glide !== undefined ? 0 : since)); if (glide !== undefined) R.out = 0
      const a = now.car.turn + Math.PI + turn * Math.PI / 180, {mouse, pilot} = worlds; pilot.body.turn = 0; const {quaternion: [x, y, z, w]} = pilot.head(), has = Math.atan2(2 * (w * y + x * z), 1 - 2 * (y * y + x * x)); mouse.yaw += Math.atan2(Math.sin(a - has), Math.cos(a - has)); mouse.pitch = up * Math.PI / 180 }
    // The pen draws every line anew eight times in a second. For a picture its clock stands still, too.
    let clock = 0; window.stills = on => { const {land} = worlds; if (on) { clock = land.clock; Object.defineProperty(land, 'clock', {configurable: true, enumerable: true, get: () => 500, set() {}}) } else { delete land.clock; land.clock = clock } }
  }, hour)
  await page.waitForFunction(() => typeof worlds.land.world.now.ride === 'object' && worlds.mode === 'walk' && worlds.light.now > .95, null, {timeout: 30000})
  const shot = name => page.screenshot({path: `${folder}/${name}.png`}).then(async () => { console.log(`${name}.png   after ${Math.round((Date.now() - began) / 1000)} s`, tell ? await page.evaluate(code => { const {world, stage} = worlds.land, now = world.now; try { return JSON.stringify(new Function('now', 'world', 'stage', `return ${code}`)(now, world, stage), (_, v) => typeof v === 'number' ? +v.toFixed(3) : v) } catch (e) { return String(e) } }, tell) : '') })
  for (const scene of scenes) {
    const from = scene.stands ?? 1; await page.evaluate(([s, t]) => holds(s, t), [scene, from]); await page.waitForTimeout(1000 * wait); if (!film) { await page.evaluate(() => stills(true)); await page.waitForTimeout(400); await shot(scene.name); await page.evaluate(() => stills(false)); continue }
    for (let k = 0; k < film; k++) { await page.evaluate(([s, t]) => holds(s, t), [scene, from + k * step]); await page.waitForTimeout(160); await shot(`${scene.name}-${String(k).padStart(2, '0')}`) }
  }
  console.log(wrong ? `${wrong} mistakes` : 'no mistakes')
} finally { await browser.close() }
