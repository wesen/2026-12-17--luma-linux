// The menu in the glasses, worked by keys, and the same settings on the laptop.
// Needs Chrome. Uses simulated head movement on spare ports.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const root = new URL('..', import.meta.url).pathname, out = process.argv[2]
if (out) await mkdir(out, {recursive: true})
const bridge = spawn('python3', ['-u', root + '../../viture-web3d/bridge/viture_bridge.py', '--sim', '--web', root + 'web', '--http-port', '8181', '--ws-port', '8182'], {stdio: 'ignore'})
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist']})
try {
  const context = await browser.newContext(), world = await context.newPage(), wrong = [], base = 'http://127.0.0.1:8181/'
  const listen = page => { page.on('pageerror', e => wrong.push(e.message)); page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ERR_CONNECTION|GPU stall/.test(m.text())) wrong.push(m.text().slice(0, 400)) }) }
  listen(world); await world.setViewportSize({width: 3840, height: 1200})
  for (let i = 0; ; i++) try { await world.goto(`${base}world.html?ws=8182&realm=0`); break } catch (e) { if (i > 30) throw e; await new Promise(r => setTimeout(r, 200)) }
  const ready = () => world.waitForFunction(() => window.luma?.engine.eyes.ready, null, {timeout: 15000}), value = key => world.evaluate(key => window.luma.value(key), key)
  const press = async (key, times = 1) => { for (let i = 0; i < times; i++) await world.keyboard.press(key) }
  const line = () => world.locator('#menu section').first().locator('.at').innerText().then(t => t.replace(/\s+/g, ' ').trim())
  const shot = async name => { if (out) { await world.waitForTimeout(1200); await world.screenshot({path: `${out}/${name}.jpg`, type: 'jpeg', quality: 88}) } }
  await ready()
  const turned = () => world.evaluate(() => window.luma.pilot.body.turn)

  const before = await turned(); await press('m'); assert.equal(await world.locator('#menu section').count(), 2, 'one menu for each eye')
  assert.equal(await line(), 'Drawing Ink'); await shot('ink')
  await press('ArrowRight'); assert.deepEqual([await line(), await value('style'), await turned()], ['Drawing Soft', 'soft', before]); await shot('soft')
  await press('ArrowRight'); await press('ArrowDown'); await press('ArrowRight', 2); assert.equal(await line(), 'Line weight Bold'); await shot('bold')

  // The land is built again around the same place, once the wearer stops.
  const place = () => world.evaluate(() => { const {x, z} = window.luma.pilot.body; return [x, z].map(v => Math.round(v * 100)) }), here = await place()
  await press('ArrowDown', 8); assert.match(await line(), /^Plants/); const tall = await value('growth'); await press('ArrowLeft', 4)
  assert.equal(await value('growth'), Math.round((tall - .4) * 10) / 10); await world.waitForFunction(() => Math.abs(window.luma.settings.growth - window.luma.value('growth')) < 1e-9 && !window.luma.engine.eyes.ready, null, {timeout: 5000})
  await ready(); assert.deepEqual(await place(), here); await shot('fewer-plants')

  // The laptop shows the same, and can change it too.
  const [remote] = await Promise.all([context.waitForEvent('page'), world.evaluate(url => void window.open(url, '_blank', 'popup,width=1280,height=1250'), base)])
  listen(remote); await remote.setViewportSize({width: 1280, height: 1250})
  await remote.waitForFunction(() => document.querySelector('#set-line').selectedOptions[0].text === 'Bold', null, {timeout: 5000})
  await remote.selectOption('#set-style', {label: 'Soft'}); await world.waitForFunction(() => window.luma.value('style') === 'soft')
  await remote.keyboard.press('ArrowDown'); assert.match(await line(), /^Hills/); if (out) await remote.screenshot({path: out + '/remote.png'})

  // Taste is kept. What belongs to a world is not.
  await world.reload(); await ready(); assert.deepEqual([await value('style'), await value('line'), await value('growth')], ['soft', 3, tall])
  await press('m'); await press('ArrowUp'); assert.match(await line(), /^Put everything back/); await press('Enter')
  assert.deepEqual([await value('style'), await value('line')], ['ink', 1]); await press('Escape'); assert.equal(await world.locator('#menu.on').count(), 0)
  await press('ArrowLeft'); assert.ok(await turned() > before, 'arrows turn the body again'); await world.reload(); await ready(); assert.equal(await value('style'), 'ink')
  assert.deepEqual(wrong, [])
  console.log('The menu works in the glasses and on the laptop.')
} finally { await browser.close(); bridge.kill('SIGINT') }
