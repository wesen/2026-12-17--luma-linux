import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true})
try {
  const page=await browser.newPage({viewport:{width:640,height:400}})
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
  // Shift both HUDs past the former infinity setting, then vary depth alone.
  for(let i=0;i<21;i++) await page.keyboard.press('.')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('t')
  const positions = selector => page.locator(selector).evaluateAll(nodes =>
    nodes.map(node => node.getBoundingClientRect().x + node.getBoundingClientRect().width/2))
  const targets = await positions('#optics .target')
  assert.deepEqual(targets,[981,2859])
  const shifts = await page.locator('section header').evaluateAll(nodes =>
    nodes.map(node=>getComputedStyle(node).translate))
  assert.deepEqual(shifts,['21px -1px','-21px 1px'])
  const markers = await positions('#optics .depth-marker')
  assert(markers[0]>targets[0] && markers[1]<targets[0])
  for(let i=0;i<20;i++) await page.keyboard.press('-')
  assert.deepEqual(await positions('#optics .target'),targets)
  assert.deepEqual(await positions('#optics .depth-marker'),[981,981,2859,2859])
  await page.keyboard.press('=')
  await page.keyboard.press(']')
  await page.keyboard.press('Enter')
  await page.reload()
  await page.waitForFunction(()=>document.querySelector('footer')?.innerText.includes('6DOF'))
  await page.keyboard.press('c')
  assert.match(await page.locator('#optics output').first().textContent(),/X 21 px.*Y 1 px.*Depth 5%.*IPD 64 mm/)
  await page.keyboard.press('0')
  assert.deepEqual(await positions('#optics .target'),[960,2880])
  await page.keyboard.press('Enter')
  await page.keyboard.press('c')
  assert.equal(await page.locator('#optics .target').count(),0)
  console.log('independent X/Y, HUD, depth, preview, save and reset passed')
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
