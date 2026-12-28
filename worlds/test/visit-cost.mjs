// Fixed-work comparison. Run the web/ site on 127.0.0.1:8251 without a tracker.
// One process, one page at a time. Use the same scenes and profiles in reversed order.
import {writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'

const [profiles='base',...cases] = process.argv.slice(2)
// Optional final argument --figure=directory saves the readbacks from the reuse trial.
const figure=cases.at(-1)?.startsWith('--figure=') ? cases.pop().slice('--figure='.length) : null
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
          let draws=0, deferred=0
          const draw=s.draw
          s.draw=function(...args){ draws++; return draw.apply(this,args) }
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
            for(const node of s.moving) if(node.top_?.asked_===s.steps && node.top_.rests_) deferred++
          }
          const median=a=>[...a].sort((a,b)=>a-b)[a.length>>1]
          const ext=gl.getExtension('WEBGL_debug_renderer_info')
          return {position:position.toArray(),renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),size:[gl.drawingBufferWidth,gl.drawingBufferHeight],ipd:v.ipd,
            moving:s.moving.length,acting:s.acting.length,median:median(times),tick:median(tick),times,
            draws,deferred,table:!!s.U.numbers,tuning:s.tuning,glError:gl.getError()}
        })
        for(const key of ['noise','motion','post','reuse']) assert.equal(result.tuning[key], tune==='fast'||tune===key)
        assert.equal(result.table,result.tuning.noise)
        assert.equal(result.draws,result.times.length*(result.tuning.reuse?1:2))
        assert.equal(result.glError,0)
        if(result.tuning.reuse) {
          const {png,...q}=await page.evaluate(compareEyes,!!figure && tune==='reuse')
          result.quality=q
          if(png) await writeFile(figure+'/luma-015-'+id+'.png',Buffer.from(png.split(',')[1],'base64'))
          assert.ok(q.pending && q.published && q.shift>0,JSON.stringify(q))
          assert.equal(q.unchanged,0,JSON.stringify(q))
          // Viewport offsets can change raster interpolation. Require exact geometry
          // and a mean RGB difference below one 8-bit code value.
          assert.ok(q.identicalGeometry && q.zero<1,JSON.stringify(q))
          assert.equal(q.glError,0)
          assert.equal(q.baseline,-result.ipd)
          // Roundoff when adding the small eye offset to a world-space camera and undoing the rotation.
          assert.ok(Math.abs(q.foreground-result.ipd/2) < Number.EPSILON*32*Math.max(1,...result.position.map(Math.abs)))
        }
        assert.deepEqual(errors,[])
        console.log(JSON.stringify({id,tune,boot,...result}))
      } catch(e){console.error(id,tune,errors.slice(0,3),String(e).slice(0,500));process.exitCode=1}
      finally {await page.close()}
    }
  }
} finally {await browser.close()}

// Use the same held pair twice, changing only which source the display samples.
// Executed in the page after timing so the readbacks cannot enter a sample.
function compareEyes(figure) {
  const {T,view,pilot,land}=worlds, s=land.stage, gl=s.constructor.card.getContext()
  const v={...view(),x:0,y:0}, {width:w,height:h}=v
  const head={position:new T.Vector3(...pilot.head().position),
    quaternion:new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),pilot.body.turn)}
  function read(i) {
    const pixels=new Uint8Array(w*h*4)
    gl.readPixels(w*i,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    return pixels
  }
  function error(a,b) {
    let sum=0
    for(let i=0;i<a.length;i++) if(i%4!==3) sum+=Math.abs(a[i]-b[i])
    return sum/(3*w*h)
  }
  const original=s.tuning
  s.tuning={...original,reuse:false}
  s.moves=true
  s.hold(head,v,.6)
  s.world(0)
  s.world(1)
  s.present(head,v,true)
  const left=read(0), right=read(1)
  s.pairs[0].borrowed=true
  s.present(head,v,true)
  const projected=read(1), unchanged=error(read(0),left)
  s.moves=false
  s.present(head,v,true)
  const baseline=s.warp.uniforms.move.value.x

  // Exercise publication with the real switch, including a setting change mid-pair.
  const previous=s.pairs[0]
  const mono={...v,ipd:0}
  s.tuning=original
  s.hold(head,mono,.6)
  s.world(0)
  const pending=s.pairs[0]===previous
  s.tuning={...original,reuse:false}
  s.world(1)
  const published=s.pairs[0]!==previous && s.pairs[0].borrowed
  const u=s.warp.uniforms
  const geometry=()=>[...u.lens.value.toArray(),...u.turn.value.toArray(),...u.move.value.toArray()]
  s.present(head,mono,false)
  const first=geometry()
  s.present(head,mono,true)
  const identicalGeometry=geometry().every((x,i)=>x===first[i])
  const zero=error(read(0),read(1))

  s.front.visible=true
  const board=new T.Object3D()
  s.front.add(board)
  s.present(head,v,true)
  const foreground=s.frontCamera.position.clone().sub(head.position).applyQuaternion(head.quaternion.clone().invert())
  let png
  if(figure){
    // WebGL reads rows from the bottom. Lay out three views and the absolute RGB difference.
    const canvas=document.createElement('canvas')
    canvas.width=2*w
    canvas.height=2*h
    const ctx=canvas.getContext('2d'), tile=ctx.createImageData(w,h)
    for(const [index,data] of [left,right,projected,null].entries()){
      for(let y=0;y<h;y++) for(let x=0;x<w;x++){
        const src=4*(y*w+x), dst=4*((h-1-y)*w+x)
        for(let c=0;c<3;c++) tile.data[dst+c]=data ? data[src+c] : Math.abs(right[src+c]-projected[src+c])
        tile.data[dst+3]=255
      }
      ctx.putImageData(tile,index%2*w,Math.floor(index/2)*h)
    }
    png=canvas.toDataURL()
  }
  return {png,flat:error(right,left),projected:error(right,projected),shift:error(left,projected),
    unchanged,baseline,pending,published,zero,identicalGeometry,foreground:foreground.x,glError:gl.getError()}
}
