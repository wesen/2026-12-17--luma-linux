// Fixed-work comparison. Run the web/ site on 127.0.0.1:8251 without a tracker.
// One process, one page at a time. Use the same scenes and profiles in reversed order.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'

const [profiles='base',...cases] = process.argv.slice(2)
const browser = await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--use-angle=gl','--enable-gpu','--ignore-gpu-blocklist']})
try {
  for (const id of cases.length ? cases : ['valley28-4','garden-3','understorey','ninety-nine']) {
    for (const tune of profiles.split(',')) {
      const page = await browser.newPage({viewport:{width:1920,height:600}})
      const errors = []
      page.on('pageerror',e=>errors.push(e.message))
      page.on('console',m=>{if(m.type()==='error'&&!/WebSocket|404/.test(m.text()))errors.push(m.text().slice(0,500))})
      await page.addInitScript(()=>{
        const frame = requestAnimationFrame.bind(window)
        window.requestAnimationFrame = f=>f.name==='refresh' && window.worlds?.land.stage.pairReady ? 0 : frame(f)
      })
      const query = ['understorey','ninety-nine'].includes(id)?'product='+id:'scene='+id
      const started = performance.now()
      try {
        await page.goto('http://127.0.0.1:8251/visit.html?still=1&'+query+'&tune='+encodeURIComponent(tune))
        await page.waitForFunction(()=>window.worlds?.land?.stage.pairReady,null,{timeout:180000})
        const boot = Math.round(performance.now()-started)
        const result = await page.evaluate(()=>{
          const {T,view,pilot,land}=worlds, s=land.stage, gl=s.constructor.card.getContext(), v=view()
          const position = new T.Vector3(...pilot.head().position)
          const head = angle=>({position,quaternion:new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),angle)})
          const one=new Uint8Array(4), wait=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,one)
          const render=h=>{s.hold(h,v,.6);s.world(0);s.world(1);s.present(h,v,true);wait()}
          s.front.visible=false
          const angle=pilot.body.turn
          // One complete cycle of the product's periodic sun update before collecting samples.
          for(let i=0;i<4;i++) render(head(angle))
          const times=[],tick=[],dt=1/20
          const pointer={at:{x:99,y:0,z:99},on:false}
          // Two cycles of the local 1/2/4/6 animation cadence.
          for(let i=0;i<24;i++){
            const h=head(angle+.035*Math.sin(2*Math.PI*i/24))
            const start=performance.now()
            land.clock+=dt
            land.step(dt,position.toArray(),angle,[0,0,-1])
            s.tick(land.clock,dt,pointer)
            const scene=performance.now()
            render(h)
            times.push(performance.now()-start)
            tick.push(scene-start)
          }
          const median=a=>[...a].sort((a,b)=>a-b)[a.length>>1]
          const ext=gl.getExtension('WEBGL_debug_renderer_info')
          return {renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),size:[gl.drawingBufferWidth,gl.drawingBufferHeight],ipd:v.ipd,
            moving:s.moving.length,acting:s.acting.length,median:median(times),tick:median(tick),times,
            tuning:s.tuning,glError:gl.getError()}
        })
        assert.equal(result.glError,0)
        assert.deepEqual(errors,[])
        console.log(JSON.stringify({id,tune,boot,...result}))
      } catch(e){console.error(id,tune,errors.slice(0,3),String(e).slice(0,500));process.exitCode=1}
      finally {await page.close()}
    }
  }
} finally {await browser.close()}
