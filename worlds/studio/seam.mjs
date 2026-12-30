// Walks over the line in the corridor of the School where one is put back by 22 meters, and looks at every single refresh: does anything jump there? From worlds/:
//   node studio/seam.mjs <folder> glasses|window|page [north]      glasses: two eyes, in turns, as on the display of the glasses. window: the same page with one eye. page: the web page (nine.html)
//   --speed <meters>                                                how fast, in meters a second, usually 1.4
//   --now <name>=<value>                                            as in night.mjs, such as stayed=1 or rounds=-5
// It says how much each picture differs from the one before, in the middle and at most, and keeps the pictures around the line as a strip.
import './help.mjs'
import {chromium} from 'playwright-core'
import {mkdirSync, writeFileSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {extname, resolve} from 'node:path'
const args = process.argv.slice(2), option = n => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1] }, speed = +(option('--speed') ?? 1.4), state = option('--now')?.split('='), [folder, how, side] = args; if (!['glasses', 'window', 'page'].includes(how)) { console.log('usage: node studio/seam.mjs <folder> glasses|window|page [north]'); process.exit(1) }
const web = how === 'page', root = resolve(web ? 'nine/game/site' : 'web'), types = {'.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg'}, north = side === 'north'
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist']}); mkdirSync(folder, {recursive: true})
try {
  const page = await browser.newPage({viewport: how === 'glasses' ? {width: 1920, height: 600} : {width: 1100, height: 688}}); page.on('pageerror', e => console.log(e.stack?.slice(0, 600)))
  await page.addInitScript(() => { try { localStorage.setItem('worlds.luma', JSON.stringify({size: 1})) } catch {} const next = requestAnimationFrame.bind(window); window.later = 0; window.requestAnimationFrame = f => next(t => f(t + later)) })
  await page.route('**/*', async r => { const u = new URL(r.request().url()), f = resolve(root, u.pathname.slice(1)); if (u.origin !== 'http://localhost' || !f.startsWith(root + '/')) return r.abort(); if (u.pathname === '/kept/journal.json') return r.fulfill({json: {version: 1, entries: []}}); try { await r.fulfill({body: await readFile(f), contentType: types[extname(f)]}) } catch { await r.fulfill({status: 404, body: ''}) } })
  if (web) {
    await page.goto('http://localhost/nine.html#night-1'); await page.waitForSelector('.n-go'); await page.waitForTimeout(1500); await page.click('.n-go')
    await page.waitForFunction(() => { const v = window.ninetynine?.view; return v?.walk && !v.making && !v.lift }, null, {timeout: 100000, polling: 200}); await page.waitForTimeout(1500)
  } else {
    await page.goto(`http://localhost/visit.html?product=ninety-nine&code=night-1${how === 'window' ? '&mouse=1' : '&still&ws=1'}`)
    await page.waitForFunction(() => window.worlds?.land.stage.pairReady && worlds.light.now > .1, null, {timeout: 90000}); await page.evaluate(() => { document.querySelector('#gate button.go')?.click(); worlds.land.saying = ''; worlds.land.lamp.toggle(false); window.later = 7000 }); await page.waitForTimeout(800)
  }
  // Ten and a half meters to the south of the door, or to the north of it, with the way in front of him.
  const z = -112 + (north ? -1 : 1) * 10.6, x = -132.2, turn = north ? 0 : 180
  await page.evaluate(([web, x, z, turn]) => {
    if (web) { const {walk} = ninetynine.view; Object.assign(walk.at, {x, z, turn: turn * Math.PI / 180 + Math.PI}); walk.at.y = walk.floor(x, z, walk.height(x, z) + 2.5) + walk.wish.high; walk.world.now.hour = 22; walk.light_(false); return }
    worlds.enter(worlds.land.name, {x, z, turn: turn * Math.PI / 180}); worlds.land.things = []; worlds.land.world.now.hour = 22
  }, [web, x, z, turn]); if (state) await page.evaluate(([web, name, value]) => { (web ? ninetynine.view.walk.world : worlds.land.world).now[name] = value }, [web, state[0], isNaN(state[1]) ? state[1] : +state[1]]); await page.waitForTimeout(3500)
  if (!web) await page.evaluate(speed => { const {pilot} = worlds, walk = pilot.walk; pilot.walk = (dt, wish, ground, pace) => walk.call(pilot, dt, window.goes ? {ahead: 1, aside: 0, rise: 0, fast: false} : wish, ground, speed / 1.4) }, speed)
  if (web) await page.keyboard.down('KeyW'); const got = await page.evaluate(web => new Promise(done => {
    const all = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height), c = all[0], w = c.width > 3 * c.height ? 960 : 480, h = Math.round(w * c.height / c.width), small = Object.assign(document.createElement('canvas'), {width: w, height: h}), g = small.getContext('2d', {willReadFrequently: true}), rows = []; let last = null, n = 0
    const where = () => web ? ninetynine.view.walk.at.z : worlds.pilot.body.z
    const look = t => {
      g.drawImage(c, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, now = new Uint8Array(w * h); for (let i = 0; i < now.length; i++) now[i] = d[4 * i]
      let sum = 0; if (last) for (let i = 0; i < now.length; i++) sum += Math.abs(now[i] - last[i]); rows.push({t, z: where(), off: last ? sum / now.length : 0, url: small.toDataURL('image/png')}); last = now
      if (++n < 110) requestAnimationFrame(look); else done({rows, size: [c.width, c.height]})
    }
    if (!web) window.goes = true
    requestAnimationFrame(() => requestAnimationFrame(look))
  }), web)
  const {rows} = got, k = rows.findIndex((r, i) => i && Math.abs(r.z - rows[i - 1].z) > 10), usual = rows.map(r => r.off).filter(v => v > 0).sort((a, b) => a - b), middle = usual[usual.length >> 1] ?? 0
  console.log(`${how}, ${north ? 'north' : 'south'}: canvas ${got.size.join(' x ')}, ${rows.length} refreshes in ${Math.round(rows.at(-1).t - rows[0].t)} ms, from z ${rows[0].z.toFixed(2)} to ${rows.at(-1).z.toFixed(2)}`)
  if (k < 0) { console.log('nobody was put back'); process.exitCode = 1 } else {
    console.log(`put back at refresh ${k}: ${rows[k - 1].z.toFixed(2)} -> ${rows[k].z.toFixed(2)}`); console.log(`a picture differs from the one before by ${middle.toFixed(2)} in the middle, at most ${usual.at(-1).toFixed(2)}`); console.log('around the line: ' + rows.slice(k - 5, k + 8).map(r => r.off.toFixed(2)).join('  '))
    rows.slice(k - 2, k + 5).forEach((r, i) => writeFileSync(`${folder}/${how}-${north ? 'north' : 'south'}-${i - 2 < 0 ? 'before' : 'after'}-${i}.png`, Buffer.from(r.url.split(',')[1], 'base64')))
  }
} finally { await browser.close() }
