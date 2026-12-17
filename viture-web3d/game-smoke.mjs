import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true})
try {
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  const errors=[]
  page.on('pageerror', e=>{errors.push(e.message);console.error(e.message)})
  page.on('console', m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
  await page.goto('http://127.0.0.1:8000/starfall.html?mouse')
  await page.waitForSelector('h1')
  const snap=async name=>{if(process.argv[2])await page.screenshot({path:process.argv[2]+'/'+name+'.png'})}
  await snap('title')
  await page.keyboard.press('Space')
  await page.waitForFunction(()=>Number(document.querySelector('strong').textContent)>0)
  console.log('first hit',await page.locator('header').innerText())
  await snap('active')
  await page.keyboard.press('p')
  assert.equal(await page.locator('h1').textContent(),'PAUSED')
  await page.keyboard.press('v')
  await page.waitForFunction(()=>document.querySelectorAll('section').length===2)
  await page.keyboard.press('p')
  await snap('stereo')
  await page.waitForSelector('h1',{timeout:45000})
  assert.equal(await page.locator('h1').first().textContent(),'HULL LOST')
  await page.keyboard.press('Space')
  await page.waitForSelector('h1',{state:'detached'})
  // Exercise the hardware input path without sending any device commands.
  let socket
  await page.routeWebSocket('ws://127.0.0.1:8765/',ws=>{
    socket=ws
    ws.send(JSON.stringify({type:'hello',source:'viture',dof:6,display_mode:'2d60'}))
  })
  await page.setViewportSize({width:3840,height:1200})
  await page.goto('http://127.0.0.1:8000/starfall.html')
  await page.waitForFunction(()=>document.querySelector('footer')?.innerText.includes('6DOF'))
  assert.equal(await page.locator('section').count(),2)
  await page.keyboard.press('c')
  assert.equal(await page.locator('#optics .target').count(),2)
  for (const [key,mm] of [['[',62],[']',63],[']',64],['0',63]]) {
    await page.keyboard.press(key)
    assert((await page.locator('#optics output').allTextContents()).every(t=>t.includes('IPD '+mm+' mm')))
  }
  for(const [key,label,sign] of [[',','3.81',-1],['0','4.00',0],['.','4.21',1],['0','4.00',0]]){
    await page.keyboard.press(key)
    assert((await page.locator('#optics output').first().textContent()).includes('Convergence '+label))
    await page.waitForFunction(s=>Math.sign(parseFloat(getComputedStyle(document.querySelector('header')).translate))===s,sign)
    const shifts=await page.locator('section header').evaluateAll(headers =>
      headers.map(h=>Math.sign(parseFloat(getComputedStyle(h).translate))))
    assert.deepEqual(shifts, [sign,sign ? -sign : 0])
  }
  // 0.25 inverse metres at launch, decreasing by 0.0125 per period.
  for (const [taps, label] of [[10,'8.00 m'],[1,'8.89 m'],[8,'80.00 m'],[1,'∞'],[1,'∞']]) {
    for(let i=0;i<taps;i++) await page.keyboard.press('.')
    const labels=await page.locator('#optics output').allTextContents()
    assert.equal(labels.length,2)
    assert(labels.every(t=>t.includes('Convergence '+label)))
  }
  await page.keyboard.press(',')
  assert.match(await page.locator('#optics output').first().textContent(), /80\.00 m/)
  await page.keyboard.press('0')
  await page.keyboard.press('c')
  assert.equal(await page.locator('#optics .target').count(),0)
  console.log('live convergence and HUD shifts passed')
  const sample=(s,x=0)=>socket.send(JSON.stringify({type:'pose',p:[x,0,0],q:[1,0,0,0],s}))
  sample(1)
  await page.keyboard.press('Space')
  await page.waitForSelector('aside')
  assert.equal(await page.locator('strong').first().innerText(),'000000')
  const timer=setInterval(()=>sample(0),100)
  try {
    await page.waitForFunction(()=>Number(document.querySelector('strong').textContent)>0)
  } finally {clearInterval(timer)}
  await page.waitForFunction(()=>document.querySelector('aside')?.textContent.includes('TRACKING LOST'))
  await page.keyboard.press('m')
  await page.waitForFunction(()=>document.querySelector('footer')?.innerText.includes('MOUSE'))
  console.log('stale SDK mode, 6DoF hold, recovery, silence and mouse switch passed')
  assert.deepEqual(errors,[])
  console.log('pause, stereo, defeat and retry passed')
} finally {await browser.close()}
