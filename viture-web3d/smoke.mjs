import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true})
try {
  const page = await browser.newPage()
  page.on('pageerror', e => console.error(e))
  page.on('console', m => { if (m.type() === 'error') console.error(m.text()) })
  const replies = []
  page.on('websocket', ws => ws.on('framereceived', ({payload}) => {
    const msg = JSON.parse(payload)
    if (msg.type !== 'pose') replies.push(msg)
  }))
  await page.goto(process.argv[2] || 'http://127.0.0.1:8000/?test')
  await page.waitForFunction(() => window.app?.source.last)
  assert.equal(replies[0].source, 'sim')
  assert.equal(await page.evaluate(() => app.state.stereo), false)
  await page.click('#glassesMode')
  await page.waitForFunction(() => document.fullscreenElement !== null)
  assert.equal(await page.evaluate(() => app.state.stereo), false)
  for (const mode of ['2d60', 'sbs90']) {
    if (mode === 'sbs90') {
      await page.evaluate(() => { app.source.recenter(); app.source.setDisplayMode('sbs90') })
      await page.waitForFunction(() => app.state.stereo)
    }
    const pixels = await page.evaluate(() => {
      app.renderAt(performance.now())
      const c = document.querySelector('canvas')
      const copy = document.createElement('canvas')
      copy.width = c.width
      copy.height = c.height
      const ctx = copy.getContext('2d')
      ctx.drawImage(c, 0, 0)
      const eye = x => ctx.getImageData(x, 0, c.width / 2, c.height).data
        .reduce((n, v, i) => n + (i % 4 === 1 && v > 0), 0)
      return [eye(0), eye(c.width / 2)]
    })
    console.log(mode, pixels)
    assert(pixels.every(n => n > 0))
  }
  for (const [key, expected] of [[',', 1/.2625], ['0', 4], ['.', 1/.2375], ['0', 4]]) {
    await page.keyboard.press(key)
    assert.equal(await page.evaluate(() => app.camera.focus), expected)
  }
  assert.deepEqual(replies.slice(1).map(m => [m.cmd,m.ok]), [['recenter',true],['display_mode',true]])
  await page.evaluate(() => app.source.setDisplayMode('2d60'))
  await page.waitForFunction(() => !app.state.stereo)
} finally {
  await browser.close()
}
