// The worlds as one file, opened from the disk, without a server, a network or glasses: look with the mouse, walk, read, take a photo, write a note, open the page again,
// go to the other world and back.
//   node test/window.mjs [file.html, or the address of the page online] [folder for pictures]      Needs Chrome. Build it first: pnpm build:page
import assert from 'node:assert/strict'
import {mkdir, mkdtemp, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join, resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
const what = process.argv[2] ?? new URL('../dist/the-long-waking.html', import.meta.url).pathname, home = what.startsWith('https://') ? what : pathToFileURL(resolve(what)).href, shots = process.argv[3], user = await mkdtemp(join(tmpdir(), 'worlds-window-')), wrong = [], asked = []
if (shots) await mkdir(shots, {recursive: true})
// A browser of its own that keeps what the page stores, as that of a visitor would.
const browser = await chromium.launchPersistentContext(user, {channel: 'chrome', chromiumSandbox: true, viewport: {width: 1440, height: 900}, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist']}); let failed = true
const page = browser.pages()[0] ?? await browser.newPage(); page.on('pageerror', e => wrong.push(e.message)); page.on('console', m => { if (m.type() === 'error') wrong.push(m.text()) }); page.on('request', r => { if (!/^(data|blob|file):/.test(r.url()) && r.url() !== home) asked.push(r.url()) })
const say = (...a) => console.log(((performance.now()) / 1000).toFixed(0).padStart(3) + ' s ', ...a), shot = async name => { if (shots) await page.screenshot({path: `${shots}/${name}.jpg`, type: 'jpeg', quality: 85}) }
const w = what => page.evaluate(what), until = (what, seconds = 40) => page.waitForFunction(what, null, {timeout: seconds * 1000}), key = async k => { await page.keyboard.press(k); await page.waitForTimeout(250) }
const begun = async () => { await until(() => window.worlds?.gate); await page.bringToFront(); await page.locator('#gate button.go').click(); await until(() => !worlds.coming && worlds.land.stage.pairReady && worlds.light.now > .9) }
const yaw = () => w(() => worlds.mouse.yaw)
try {
  await page.goto(home); await until(() => window.worlds?.gate); await page.waitForTimeout(600); await shot('title'); say('the title is there')
  assert.ok(await w(() => !!worlds.coming), 'nobody arrives before the button is pressed')
  const free = async () => assert.ok(await w(() => !document.pointerLockElement && getComputedStyle(document.querySelector('canvas')).cursor !== 'none'))
  await begun(); await free(); await page.waitForTimeout(2500); await shot('arrived')
  const from = await yaw(), pitch = await w(() => worlds.mouse.pitch)
  await page.mouse.move(720,450)
  assert.equal(await yaw(),from)
  await page.mouse.down()
  await page.mouse.move(900,400,{steps:6})
  await page.mouse.up()
  const turned = await yaw() - from
  assert.ok(turned > .1, `turned by ${turned}`)
  assert.ok(Math.abs(await w(() => worlds.mouse.pitch) - pitch) > .03)
  await free()
  await w(() => { worlds.mouse.yaw = 0; worlds.mouse.pitch = 0 })
  assert.deepEqual(await w(() => { const c = document.querySelector('canvas'); return [c.width, c.height, worlds.view().ipd, worlds.land.stage.single] }), [1440, 900, 0, true])
  const start = await w(() => ({...worlds.pilot.body})); await page.keyboard.down('w'); await page.waitForTimeout(3000); await page.keyboard.up('w'); const end = await w(() => ({...worlds.pilot.body})), far = Math.hypot(end.x - start.x, end.z - start.z); say(`walked ${far.toFixed(1)} m`, await w(() => { const {status: s} = worlds; return `at ${s.fps} pictures and ${s.worlds} moments a second, sharpness ${s.scale}` })); assert.ok(far > 1.5)
  // Esc returns to the title. Resuming keeps the pointer free.
  await key('Escape'); await until(() => worlds.gate.open, 5)
  await page.waitForTimeout(700)
  const at = await w(() => worlds.pilot.body.z)
  await page.keyboard.down('w'); await page.waitForTimeout(500); await page.keyboard.up('w')
  assert.ok(Math.abs(await w(() => worlds.pilot.body.z) - at) < .02, 'one walks behind the title')
  await shot('pause'); await page.locator('#gate button.go').click()
  await until(() => !worlds.gate.open, 5); await free(); say('paused and resumed with a free cursor')
  // What stands in the middle of the picture can be read about with a click.
  const thing = await w(() => { const {land, pilot} = worlds, t = land.things.filter(t => !['pin', 'door', 'wick'].includes(t.page.id) && t.radius < 3).map(t => ({t, d: Math.hypot(t.at[0] - pilot.body.x, t.at[2] - pilot.body.z)})).sort((a, b) => a.d - b.d)[0].t; worlds.enter(worlds.ORDER[0], {x: t.at[0], z: t.at[2] + t.radius + 1.6, turn: 0}); return t.page.title })
  await until(() => !worlds.growing && worlds.land.stage.pairReady, 40); await page.waitForTimeout(400); await page.evaluate(name => {
    const {land, pilot, mouse} = worlds, {position: p, quaternion: q} = pilot.head(), far = t => Math.hypot(t.at[0] - p[0], t.at[2] - p[2]), t = land.things.filter(t => t.page.title === name).sort((a, b) => far(a) - far(b))[0], [x, y, z] = t.at.map((v, i) => v - p[i])
    const turn = Math.atan2(2 * (q[3] * q[1] + q[0] * q[2]), 1 - 2 * (q[0] ** 2 + q[1] ** 2)); mouse.look(Math.atan2(-x, -z) - turn, Math.atan2(y, Math.hypot(x, z)) - mouse.pitch)
  }, thing)
  await until(() => worlds.target, 10); await page.waitForTimeout(1200); await shot('label'); await key('e'); assert.ok(await w(() => !!worlds.reading), 'nothing to read'); await page.waitForTimeout(400); await shot('card'); say('read about', await w(() => worlds.reading.thing.page.title)); await key('e')
  await key('m'); await page.waitForTimeout(500); await shot('menu'); assert.equal(await w(() => worlds.mode), 'menu'); await key('Escape'); if (await w(() => worlds.gate.open)) { await page.waitForTimeout(1500); await page.locator('#gate button.go').click() } if (await w(() => worlds.mode) !== 'walk') await key('m')
  await key('p'); await page.waitForTimeout(400); await shot('camera'); await key('e'); await until(() => worlds.journal.pages.some(e => e.kind === 'photo'), 15); await key('p')
  await key('n'); await page.keyboard.type('It is quiet here.', {delay: 25}); await page.waitForTimeout(200); await key('Enter'); await until(() => worlds.journal.pages.some(e => e.kind === 'note'), 5); await key('j'); await key('ArrowRight'); await page.waitForTimeout(500); await shot('journal'); await key('j')
  assert.ok(await w(() => worlds.journal.kept), 'the browser keeps nothing'); await page.waitForTimeout(1300); const place = await w(() => ({...worlds.pilot.body})); say('a photo and a note are in the journal')
  // The next visit: the journal is still there, and one goes on where one was.
  await page.reload(); await begun(); const again = await w(() => ({...worlds.pilot.body, pages: worlds.journal.pages.map(e => e.kind).join(), picture: worlds.journal.pictureOf(worlds.journal.pages.find(e => e.file))})); assert.equal(again.pages, 'note,photo'); assert.ok(again.picture.startsWith('blob:')); assert.ok(Math.hypot(again.x - place.x, again.z - place.z) < 1.5, 'another place'); say('opened again, at the same place, with the journal')
  // Space: another place far from here, always on the trail. While it grows, a bar shows how much of it is there. And one can begin anywhere.
  const stand = () => w(() => ({m: worlds.land.moment.meters, far: worlds.land.moment.far})), landed = async (from, what) => { await until(() => !worlds.growing && !worlds.coming && worlds.land.stage.pairReady && worlds.light.now > .9, 60); await page.waitForTimeout(300); const now = await stand(); assert.ok(Math.abs(now.m - from.m) > 100, `${what} stays at ${now.m}`); assert.ok(now.far < 1.5, `${what} lands ${now.far} m from the trail`); return now }
  let last = await stand(); const been = []
  for (let i = 0; i < 2; i++) { await page.keyboard.press('Space'); await until(() => worlds.growing, 5); await until(() => !document.querySelector('#growing').hidden && document.querySelector('#growing strong').textContent, 10); if (!i) await shot('growing'); last = await landed(last, 'Space'); been.push(Math.round(last.m)); await shot('jump' + i) }
  await page.reload(); await until(() => window.worlds?.gate); await shot('title-again'); await page.locator('#gate button.some').click(); await until(() => !document.querySelector('#growing').hidden, 10); await page.waitForTimeout(1500); await shot('loading'); await landed({m: last.m}, 'Surprise me'); say('jumped to', been.join(' and '), 'metres, and began anywhere')
  await Promise.all([page.waitForNavigation(), w(() => { worlds.menu.rows.at(-1).use() }).catch(() => {})]); await begun(); assert.equal(await w(() => worlds.ORDER.length), 6); await page.waitForTimeout(900); await shot('six'); say('the six lands')
  // From there, the note in the journal leads back to the long world.
  await key('j'); await Promise.all([page.waitForNavigation(), page.keyboard.press('e').catch(() => {})]); await begun(); const back = await w(() => ({...worlds.pilot.body, n: worlds.ORDER.length})); assert.ok(back.n > 6 && Math.hypot(back.x - place.x, back.z - place.z) < 2.5, JSON.stringify([back, place])); say('and back to the note')
  assert.deepEqual(wrong, []); assert.deepEqual(asked, [], 'the page asks the network for something'); failed = false; console.log(home.startsWith('file') ? 'The page works without glasses, server and network.' : 'The page online works, and asks for nothing but itself.')
} catch (e) { console.log('FAILED', String(e.stack ?? e).slice(0, 1200), wrong.slice(0, 3)); await shot('failed').catch(() => {}) }
finally { await Promise.race([browser.close(), new Promise(r => setTimeout(r, 5000))]); await rm(user, {recursive: true, force: true}).catch(() => {}) }
process.exit(failed ? 1 : 0)
