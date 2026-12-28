// Run against worlds/web served on localhost:8251, as for visit-cost.mjs.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--use-angle=gl','--enable-gpu','--ignore-gpu-blocklist']})
try {
  for (const [mode,url] of [['stereo','visit.html?still=1'],['reuse','visit.html?still=1&tune=reuse'],['mouse','visit.html?mouse=1'],['local','index.html?still=1']]) {
    const page=await browser.newPage({viewport:{width:mode==='mouse'?1100:1920,height:600}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(/INVALID_OPERATION|INVALID_ENUM|WebGL: too many/.test(m.text()))errors.push(m.text())})
    if(mode==='mouse') await page.addInitScript(()=>{
      const original=WebGL2RenderingContext.prototype.getExtension
      WebGL2RenderingContext.prototype.getExtension=function(name){
        return name==='EXT_disjoint_timer_query_webgl2'?null:original.call(this,name)
      }
    })
    await page.goto('http://127.0.0.1:8251/'+url+'&perf=1')
    if(mode==='mouse') await page.locator('#gate button').first().click()
    await page.waitForFunction(()=>window.worlds?.dashboard.latest?.count>60,null,{timeout:90000})
    const s=await page.evaluate(()=>worlds.dashboard.latest)
    console.log(mode,JSON.stringify({...s,gaps:undefined}))
    assert.equal(await page.locator('.worlds-performance').count(),mode==='mouse'?1:2)
    assert.ok(s.cpu.leftCalls>0 && s.cpu.leftTriangles>0 && s.cpu.visible>0)
    assert.ok(s.steps && s.pairs && s.refresh && s.intervals[2]>=s.intervals[0])
    assert.equal(s.borrowed,mode==='reuse')
    if(mode==='reuse') assert.equal(s.cpu.rightCalls,0)
    if(mode==='stereo') assert.ok(s.cpu.rightCalls>0)
    if(mode==='local') assert.ok(s.cpu.visible>1)
    if(mode==='mouse') assert.equal(s.available,false)
    if(s.available) assert.ok(s.gpu.scene>0 && s.gpu.show>=0)
    if(process.argv[2]) await page.locator('.worlds-performance').first().screenshot({path:process.argv[2]+'/'+mode+'.png'})
    await page.keyboard.press('Shift+F3')
    assert.equal(await page.evaluate(()=>worlds.dashboard.frozen),true)
    await page.keyboard.press('Shift+F3')
    await page.keyboard.press('F3')
    assert.equal(await page.locator('.worlds-performance').count(),0)
    assert.ok(await page.evaluate(()=>worlds.land.stage.constructor.card.info.autoReset))
    await page.keyboard.press('F3')
    await page.waitForFunction(()=>worlds.dashboard.latest?.steps)
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{await browser.close()}
