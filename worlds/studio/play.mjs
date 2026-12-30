// Opens the page of Ninety-Nine as a player does who has no glasses: the title, the button, the train, and then the valley, with everything that lies over the picture. From worlds/:
//   node studio/play.mjs <folder> <night> [x,z:turn[:turn ...] ...]   photographs the title, the arrival and then every place that was asked for (0 north, 90 west). With several turns one stays there and looks around, three seconds in each direction
//   --hour <n>                                                        as in night.mjs
//   --tell <expression>                                               says a value next to each picture, as in night.mjs. It knows now and world
//   --keys <word>:<seconds>                                           holds a key down after the arrival, such as KeyW:4, and says how far one has come
//   --now <name>=<value>[;<name>=<value>]                              as in night.mjs. last=1: the last train has come back
//   --size <0, 1 or 2>                                                as fine as in the settings of the page: 0 small and quick, 1 usual, 2 sharp
//   --film <pictures>:<seconds>                                       stays at each place and goes on taking pictures, so many seconds apart: whoever stands at 4,167.7:180 with last=1 gets on, and one sees the whole ride
// It says every mistake that the page reports, and how long everything took. night.mjs photographs the same valley as it is in the glasses, and that is another page.
import './help.mjs'
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {extname, resolve} from 'node:path'
const args = process.argv.slice(2), option = n => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1] }, hour = option('--hour'), keys = option('--keys')?.split(':'), tell = option('--tell'), film = option('--film')?.split(':').map(Number), size = option('--size'), state = option('--now')?.split(';').map(s => s.split('=')) ?? [], [folder, night, ...wanted] = args; if (!night) { console.log('usage: node studio/play.mjs <folder> <night> [x,z:turn ...]'); process.exit(1) }
const root = resolve('nine/game/site'), types = {'.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg'}, began = Date.now(), says = (...a) => console.log(((Date.now() - began) / 1000).toFixed(1).padStart(5), 's ', ...a); let wrong = 0
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist']}); mkdirSync(folder, {recursive: true})
try {
  const page = await browser.newPage({viewport: {width: 1440, height: 900}}), shot = name => page.screenshot({path: `${folder}/${name}.jpg`, quality: 91}).then(() => says(`${name}.jpg`)), bad = (what, text) => { wrong++; says(`${what}: ${String(text).slice(0, 500)}`) }
  page.on('pageerror', e => bad('MISTAKE', e.stack ?? e)); page.on('console', m => { if (m.type() === 'error') bad('the page says', m.text()) })
  await page.route('**/*', async r => { const u = new URL(r.request().url()), f = resolve(root, u.pathname.slice(1)); if (u.origin !== 'http://localhost' || !f.startsWith(root + '/')) { bad('it asks for something from outside', u.href); return r.abort() } try { await r.fulfill({body: await readFile(f), contentType: types[extname(f)]}) } catch { bad('missing', u.pathname); await r.fulfill({status: 404, body: ''}) } })
  if (size !== null) await page.addInitScript(n => localStorage.setItem('ninety-nine-settings', JSON.stringify({size: n})), +size)
  await page.goto(`http://localhost/nine.html#night-${night}`); await page.waitForSelector('.n-go'); await page.waitForTimeout(2500); await shot('1-title')
  await page.click('.n-go'); says('the button is pressed'); await page.waitForTimeout(3500); await shot('2-train')
  await page.waitForFunction(() => { const v = window.ninetynine?.view; return v?.walk && !v.making && !v.lift }, null, {timeout: 100000, polling: 200}); says('one has arrived'); await page.waitForTimeout(2500); await shot('3-arrival')
  const at = () => page.evaluate(() => { const {x, y, z, turn} = ninetynine.view.walk.at; return {x, y, z, turn} })
  if (keys) { const a = await at(); await page.keyboard.down(keys[0]); await page.waitForTimeout(1000 * (keys[1] ?? 3)); await page.keyboard.up(keys[0]); const b = await at(); says(`${keys[0]} for ${keys[1] ?? 3} s: ${Math.hypot(b.x - a.x, b.z - a.z).toFixed(1)} m, now at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`); await shot('4-walked') }
  await page.evaluate(list => { for (const [name, v] of list) ninetynine.view.walk.world.now[name] = Number.isNaN(+v) ? v : +v }, state)
  const told = async () => { if (tell) says('      ', await page.evaluate(code => { const world = ninetynine.view?.walk?.world; if (!world) return 'between two nights'; try { return JSON.stringify(new Function('now', 'world', `return ${code}`)(world.now, world), (_, v) => typeof v === 'number' ? +v.toFixed(3) : v) } catch (e) { return String(e) } }, tell)) }
  for (const w of wanted) {
    const [place, ...turns] = w.split(':'), [x, z] = place.split(',').map(Number); let first = true
    for (const turn of turns.length ? turns : [0]) {
      // Here, one looks to where the glasses have their back, so half a turn more
      await page.evaluate(([x, z, turn, hour, first]) => { const {walk} = ninetynine.view; if (first) { Object.assign(walk.at, {x, z}); walk.at.y = walk.floor(x, z, walk.height(x, z) + 2.5) + walk.wish.high } walk.at.turn = turn; if (hour !== null) walk.world.now.hour = +hour }, [x, z, turn * Math.PI / 180 + Math.PI, hour, first]); first = false; await page.waitForTimeout(3000); await shot(`${place.replace(',', '_')}_${turn}${turns.indexOf(turn) === turns.lastIndexOf(turn) ? '' : `-${Math.round((Date.now() - began) / 1000)}`}`)
await told(); if (film) for (let k = 0; k < film[0]; k++) { await page.waitForTimeout(1000 * film[1]); await shot(`${place.replace(',', '_')}_film-${String(k).padStart(2, '0')}`); await told() }
    }
  }
  says(wrong ? `${wrong} mistakes` : 'no mistakes')
} finally { await browser.close() }
