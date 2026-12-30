// Walks through a night of Ninety-Nine in a real browser and photographs places in it, as one sees them with the glasses, but with one eye. Needs a graphics card, and 'pnpm collection' once. From worlds/:
//   node studio/night.mjs <folder> <night> --names                    which places there are, and where they stand
//   node studio/night.mjs <folder> <night> <name>[:meters[:turn]] ...    each place from so many meters away (6), from its open side. turn: walk around it, in degrees
//   node studio/night.mjs <folder> <night> 12,-40:90 ...              any point of the valley: meters to the east, meters to the south, and where one looks (0 north, 90 west)
//   --lamp                                                            with the lantern in the hand. Without it, it is dark, and they are awake
//   --hour <n>                                                        17 is the night, 4 the red hour, and 12 the white morning
//   --film <pictures>:<seconds>[:<later>]                             stays at each place and takes so many pictures, so many seconds apart, and the first one so many seconds later. The time of the night runs about five times as fast
//   --now <name>=<value>[;<name>=<value>]                              a state of this night that one would have to wait for, such as taken=1 (world.now). last=1: the train has come back, ride=40: one has sat in it for forty seconds, stayed=1: in every free place there is somebody, earlier=40: forty other nights are full of people (seat.mjs looks at them)
//   --wide <points>                                                   how wide the picture is, usually 1100. For faces take 2200: that is about as sharp as the glasses are
//   --eyes <meters>                                                    how high the eyes are: .4 is somebody who kneels, 1.2 a child. Usually 1.6
//   --follow <who>[:<meters up>]                                      the head turns to somebody who lives here (world.now.who, tenants.js), such as fishers:4, or to a point, such as -88,110:1
//   --tell <expression>                                               says a value next to each picture, for whoever does not believe what he sees. It knows now, who, world and stage, such as 'who.villagers[0].who[0].nod'
// If you have changed nine/game, first run: python3 collection/import.py --nine
import './help.mjs'
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {extname, resolve} from 'node:path'
const args = process.argv.slice(2), flag = n => { const i = args.indexOf(n); return i >= 0 && !!args.splice(i, 1) }, option = n => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1] }
const film = option('--film')?.split(':').map(Number), follow = option('--follow')?.split(':'), state = option('--now')?.split(';').map(s => s.split('=')), hour = option('--hour'), tell = option('--tell'), eyes = option('--eyes'), wide = +(option('--wide') ?? 1100), lamp = flag('--lamp'), names = flag('--names'), [folder, night, ...wanted] = args; if (!night || !names && !wanted.length) { console.log('usage: node studio/night.mjs <folder> <night> <name> ...     --help says more'); process.exit(1) }
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist']}), types = {'.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp'}, began = Date.now(), times = [], clocked = what => times.push(`${what} ${((Date.now() - began) / 1000).toFixed(1)}`)
try {
  const page = await browser.newPage({viewport: {width: wide, height: Math.round(wide * .6255)}}); let broken = null, ready = false, stop; const early = new Promise((_, no) => { stop = no }); early.catch(() => {}); page.on('pageerror', e => { broken ??= e; console.log(e.stack?.slice(0, 600)); if (!ready) setTimeout(() => stop(e), 1500) });          // a mistake while the night is being made: it will never be ready, so nobody waits for it
  page.on('console', m => { if (m.type() === 'error') console.log(m.text().slice(0, 600)) })
  await page.addInitScript(() => { try { localStorage.setItem('worlds.luma', JSON.stringify({size: 1})) } catch {} })          // as sharp as it can be. Otherwise the page chooses for itself, and one looks at large points instead of at a picture
  await page.addInitScript(() => { const next = requestAnimationFrame.bind(window); window.later = 0; window.requestAnimationFrame = f => next(t => f(t + later)) })          // the greeting stays for six seconds. As soon as the night is ready, it is seven seconds later
  await page.route('**/*', async r => { const u = new URL(r.request().url()), f = resolve('web', u.pathname.slice(1)); if (u.origin !== 'http://localhost' || !f.startsWith(resolve('web') + '/')) return r.abort(); if (u.pathname === '/kept/journal.json') return r.fulfill({json: {version: 1, entries: []}}); try { await r.fulfill({body: await readFile(f), contentType: types[extname(f)]}) } catch { await r.fulfill({status: 404}) } })
  await page.goto(`http://localhost/visit.html?product=ninety-nine&code=night-${night}&mouse=1`)
  await Promise.race([early, page.waitForFunction(() => window.worlds?.land.stage.pairReady && worlds.light.now > .1 || document.querySelector('#loading')?.textContent.includes('Error'), null, {timeout: 90000})]).catch(async e => { throw Error(`The night did not get ready: ${broken?.message ?? await page.textContent('#loading').catch(() => 'no words from the page')}`, {cause: broken ?? e}) }); if (!await page.evaluate(() => !!window.worlds)) throw Error(await page.textContent('#loading')); ready = true; clocked('the night is ready')
  const places = await page.evaluate(() => worlds.land.things.map(t => ({key: t.page.id.split('/').at(-1), title: t.page.title, at: t.at.map(v => Math.round(10 * v) / 10), room: t.radius})))
  if (names) { for (const p of places) console.log(`${p.key.padEnd(14)} ${String(p.at[0]).padStart(7)} ${String(p.at[2]).padStart(7)}   ${p.title}`); console.log(`${places.length} places, after ${Math.round((Date.now() - began) / 1000)} s`) }
  await page.evaluate(() => document.querySelector('#gate button.go')?.click()); await page.addStyleTag({content: 'body > :not(canvas) { visibility: hidden !important } canvas { visibility: visible !important }'});
  // No words in the picture, and the lantern as it was asked for. It is on when one arrives.
  await page.evaluate(lamp => { const {land} = worlds; window.spots = [...land.things]; land.saying = ''; land.lamp.toggle(lamp); window.later = 7000 }, lamp); await page.waitForTimeout(600)
  if (wanted.length) mkdirSync(folder, {recursive: true})
  if (state) await page.evaluate(list => { for (const [name, v] of list) worlds.land.world.now[name] = Number.isNaN(+v) ? v : +v }, state)
  if (eyes) await page.evaluate(v => { const {pilot} = worlds; pilot.eye = pilot.height = v }, +eyes)
  if (film || follow) await page.evaluate(([fast, [name, up = 1.4] = []]) => { const {land, mouse, pilot} = worlds, point = /^-?[\d.]+,/.test(name ?? '') ? name.split(',').map(Number) : null, near = v => Math.atan2(Math.sin(v), Math.cos(v)); (function next() {
    if (fast) land.clock += .08; const who = point ? {x: point[0], z: point[1]} : [land.world.now.who?.[name]].flat(3).find(q => q && Number.isFinite(q.x)), {position: [x, y, z], quaternion: [a, b, c, d]} = pilot.head()
    if (who) { const dx = who.x - x, dz = who.z - z, now = Math.atan2(2 * (a * c + b * d), 1 - 2 * (a * a + b * b)), pitch = Math.atan2((who.y ?? land.high(who.x, who.z)) + +up - y, Math.hypot(dx, dz)); mouse.yaw += .3 * near(Math.atan2(-dx, -dz) - now); mouse.pitch += .3 * (Math.max(-1.3, Math.min(1.3, pitch)) - mouse.pitch) }
    requestAnimationFrame(next) })() }, [!!film, follow])
  const told = async () => { if (tell) console.log('      ', await page.evaluate(code => { const {world, stage} = worlds.land, now = world.now, who = now.who; try { return JSON.stringify(new Function('now', 'who', 'world', 'stage', `return ${code}`)(now, who, world, stage), (_, v) => typeof v === 'number' ? +v.toFixed(3) : v) } catch (e) { return String(e) } }, tell)) }
  for (const w of wanted) {
    const [name, a, b] = w.split(':'); let spot, file = w.replace(/[:,]/g, '_')
    if (/^-?[\d.]+,-?[\d.]+$/.test(name)) { const [x, z] = name.split(',').map(Number); spot = {x, z, turn: +(a ?? 0) * Math.PI / 180} }
    else { const p = places.find(p => p.key === name); if (!p) { console.log(`There is no '${name}' in this night. --names says which places there are.`); continue }
      spot = await page.evaluate(([key, far, turn]) => { const t = window.spots.find(t => t.page.id.endsWith('/' + key)), f = [...worlds.land.world.finds ?? [], ...worlds.land.world.wonders ?? []].find(q => q.key === key), front = f?.front ? Math.atan2(f.front[0] - f.at[0], f.front[1] - f.at[1]) : 0, h = front + turn * Math.PI / 180; return {x: t.at[0] + far * Math.sin(h), z: t.at[2] + far * Math.cos(h), turn: h} }, [name, +(a ?? 6), +(b ?? 0)]) }
    await page.evaluate(([s, hour]) => { worlds.enter(worlds.land.name, s); worlds.land.things = []; if (hour !== null) worlds.land.world.now.hour = +hour }, [spot, hour]); await page.waitForTimeout(700); await page.waitForFunction(() => worlds.mode === 'walk' && worlds.land.stage.pairReady && worlds.light.now > .95, null, {timeout: 20000}).catch(() => console.log('(the eyes were not used to the light yet)')); clocked(w); await page.waitForTimeout(+(process.env.STAY ?? 1500))
    if (film) { const from = await page.evaluate(() => worlds.land.clock) + (film[2] ?? 0); for (let k = 0; k < film[0]; k++) { await page.waitForFunction(t => worlds.land.clock >= t, from + k * film[1], {timeout: 60000, polling: 30}); await page.screenshot({path: `${folder}/${file}-${String(k).padStart(2, '0')}.jpg`, quality: 90}); await told() } console.log(`${film[0]} pictures of ${file}, ${film[1]} s apart, after ${Math.round((Date.now() - began) / 1000)} s`); continue }
    await page.screenshot({path: `${folder}/${file}.jpg`, quality: 92}); console.log(`${file}.jpg   from ${spot.x.toFixed(1)}, ${spot.z.toFixed(1)}`); await told()
  }
  if (process.env.TIMES) console.log(`seconds: ${times.join(', ')}`)
} finally { await browser.close() }
