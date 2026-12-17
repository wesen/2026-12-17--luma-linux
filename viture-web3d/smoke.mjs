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
  // Measure a real WebGL object in each eye without device motion.
  await page.evaluate(() => {
    const {camera, THREE} = app
    for (const child of camera.parent.children) child.visible = child === camera
    camera.clear()
    const dot = new THREE.Mesh(new THREE.PlaneGeometry(.08,.08),new THREE.MeshBasicMaterial())
    dot.position.z = -4
    camera.add(dot)
  })
  const centers = () => page.evaluate(() => {
    app.renderAt(performance.now())
    const c = document.querySelector('canvas')
    const copy = document.createElement('canvas')
    copy.width=c.width
    copy.height=c.height
    const ctx=copy.getContext('2d')
    ctx.drawImage(c,0,0)
    const width=c.width/2
    return [0,width].map(x=>{
      const {data}=ctx.getImageData(x,0,width,c.height)
      let sx=0, sy=0, n=0
      for(let i=0;i<data.length;i+=4) if(data[i]){
        sx+=(i/4)%width
        sy+=Math.floor(i/4/width)
        n++
      }
      return [sx/n,sy/n]
    })
  })
  const before=await centers()
  for(const k of ['c','.','.','ArrowUp'])await page.keyboard.press(k)
  const after=await centers()
  const delta=after.map((p,i)=>p.map((v,j)=>Math.round(v-before[i][j])))
  assert.deepEqual(delta,[[2,-1],[-2,1]])
  await page.evaluate(()=>{app.camera.children[0].position.z=-2})
  const close=await centers()
  assert(close[0][0]>after[0][0] && close[1][0]<after[1][0])
  for(let i=0;i<20;i++)await page.keyboard.press('-')
  const flat=await centers()
  assert.deepEqual(flat.map(p=>p.map(Math.round)),after.map(p=>p.map(Math.round)))
  console.log('WebGL eye offsets',delta,'and flat depth passed')
  await page.keyboard.press('Shift+Digit0')
  await page.keyboard.press('c')
  assert.deepEqual(replies.slice(1).map(m => [m.cmd,m.ok]), [['recenter',true],['display_mode',true]])
  await page.evaluate(() => app.source.setDisplayMode('2d60'))
  await page.waitForFunction(() => !app.state.stereo)
} finally {
  await browser.close()
}
