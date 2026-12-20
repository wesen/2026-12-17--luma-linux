// Drives both pages in a real browser against the fake glasses, on spare ports.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync, rmSync} from 'node:fs'
import {createServer} from 'node:net'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright-core'

const port = async () => { const s = createServer().listen(0, '127.0.0.1'); await once(s, 'listening'); const p = s.address().port; s.close(); await once(s, 'close'); return p }
const [http, ws] = [await port(), await port()]
const runs = mkdtempSync(join(tmpdir(), 'sensor-lab-'))
const lab = spawn('python3', ['-u', 'bench/server.py', '--fake', '--runs', runs, '--http-port', http, '--ws-port', ws],
  {env: {...process.env, FAKE_CRASH: 'xr_device_provider_reset_pose_carina'}, stdio: ['ignore', 'pipe', 'inherit']})
await once(lab.stdout, 'data')
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist']})
try {
  const errors = []
  const open = async (path, width, height) => {
    const page = await browser.newPage({viewport: {width, height}})
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
    await page.goto(`http://127.0.0.1:${http}/${path}`)
    return page
  }
  const page = await open('', 1440, 960)
  await page.getByText('Fake glasses, tracking steadily').waitFor()
  const sees = text => page.getByText(text).first().waitFor({timeout: 5000})

  await page.click('nav button:has-text("Brightness")')
  await page.locator('input[type=range]').fill('2')
  await page.click('button:has-text("Set brightness")')
  await sees('The glasses confirm 2 of 8')
  await page.click('.eye button:has-text("Yes")')
  await page.waitForSelector('.eye button[aria-pressed=true]')
  await page.click('button:has-text("Put my settings back")')
  await sees('Your settings are back.')
  assert.equal(await page.locator('input[type=range]').inputValue(), '5')

  await page.click('button:has-text("Run the quiet checks")')
  await sees('Quiet checks finished.')
  await page.click('nav button:has-text("On-device tracking")')
  await page.click('button:has-text("Ask all 21 at once")')
  await sees('Asked every function meant for other models.')
  assert.equal(await page.locator('nav .mark.bad').count(), 0)

  // The wearer's page follows the laptop and lights each eye separately in 3D.
  const view = await open('glasses.html', 3840, 1200)
  await page.keyboard.press('Escape')
  await page.click('nav button:has-text("Display mode")')
  await view.waitForTimeout(1500)
  const {createHash} = await import('node:crypto')
  const eye = async x => createHash('sha1').update(await view.screenshot({clip: {x, y: 300, width: 1920, height: 600}})).digest('hex')
  assert.notEqual(await eye(0), await eye(1920))

  // The picture only appears on request, moves, and goes away with its panel.
  await page.click('nav button:has-text("Color camera")')
  assert.equal(await page.locator('figure').count(), 0)
  await page.click('button:has-text("Open camera")')
  await sees('1920×1080, showing')
  const {createHash: hash} = await import('node:crypto')
  const shot = async () => hash('sha1').update(await page.locator('figure canvas').screenshot()).digest('hex')
  const before = await shot()
  for (let tries = 0; await shot() === before; tries++) { assert(tries < 20, 'the picture is frozen'); await page.waitForTimeout(150) }
  await page.click('button:has-text("Ask if it is streaming")')
  await sees('yes')
  await page.click('label:has-text("one hand")')         // a test pattern has none, or the finder is not installed
  await page.getByText(/not in view|Run .\/setup-hands.sh/).first().waitFor({timeout: 20000})
  await page.click('nav button:has-text("Head pose")')
  await page.getByText('Camera is on').waitFor({state: 'detached', timeout: 8000})

  // Every panel fits its column at laptop size and on a narrow screen.
  for (const [width, height] of [[1440, 960], [420, 900]]) {
    await page.setViewportSize({width, height})
    const {seen, wide} = await page.evaluate(async () => {
      const wide = [], buttons = [...document.querySelectorAll('nav button')], pause = () => new Promise(r => setTimeout(r, 20))
      for (const button of buttons) {
        button.click()
        while (button.getAttribute('aria-current') !== 'true') await pause()     // the lab confirms the choice
        for (const e of document.querySelectorAll('main, main .fn, aside, nav, header'))
          if (e.scrollWidth > e.clientWidth + 2) wide.push(`${button.textContent} > ${e.tagName}.${e.className}`)
      }
      return {seen: buttons.length, wide}
    })
    assert.equal(seen, 20)
    assert.deepEqual(wide, [], `${width} px wide`)
  }
  await page.setViewportSize({width: 1440, height: 960})

  await page.click('nav button:has-text("Restart tracking")')
  await page.click('main button:has-text("Restart tracking")')
  await sees('The SDK crashed')
  await sees('inside xr_device_provider_reset_pose_carina')
  await page.click('button:has-text("Start")')
  await page.getByText('Fake glasses, tracking steadily').waitFor()
  assert.deepEqual(errors, [])
  console.log('Both pages passed.')
} finally {
  await browser.close()
  if (lab.exitCode === null && lab.signalCode === null) { lab.kill('SIGINT'); await once(lab, 'exit') }
  else console.error(`The lab had already ended: ${lab.exitCode ?? lab.signalCode}`)
  rmSync(runs, {recursive: true})
}
