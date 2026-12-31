// Run from worlds with pnpm reader serving collection/ready on 8080.
import {writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const {chromium}=createRequire(resolve('package.json'))('playwright-core')
const browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--use-angle=gl','--enable-gpu','--ignore-gpu-blocklist']})
try {
  const page=await browser.newPage({viewport:{width:1920,height:600}})
  page.on('pageerror',e=>console.error(e.message))
  for (const scene of ['valley28-4','garden23-1','game28-1']) {
    await page.goto('http://127.0.0.1:8080/walk/visit.html?scene='+scene+'&still=1')
    await page.waitForFunction(()=>window.worlds?.land?.stage.pairReady)
    const {figure,...results}=await page.evaluate(scene=>{
      const {land:{stage:s},T,pilot,view}=worlds, v=view(), gl=s.constructor.card.getContext()
      s.front.visible=false
      const position=new T.Vector3(...pilot.head().position)
      const head=angle=>({position,quaternion:new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),angle)})
      const a=head(0),b=head(.035)
      const draw=h=>{s.hold(h,v,.6);s.world(0);s.world(1)}
      const show=h=>{
        s.present(h,v,true)
        const pixels=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4)
        gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        return pixels
      }
      draw(a)
      const old=show(a),corrected=show(b)
      draw(b)
      const fresh=show(b)
      const error=p=>{let total=0;for(let i=0;i<p.length;i++)if(i%4!==3)total+=Math.abs(p[i]-fresh[i]);return total/(p.length*.75)}
      draw(b)
      let figure
      if(scene==='valley28-4'){
        // Left-eye framebuffer values and direct absolute differences, unamplified.
        const c=document.createElement('canvas')
        c.width=960; c.height=688
        const g=c.getContext('2d')
        g.fillStyle='#152631';g.fillRect(0,0,c.width,c.height)
        g.fillStyle='white';g.font='bold 19px system-ui'
        for(const [i,p] of [old,corrected].entries()){
          const tile=document.createElement('canvas')
          tile.width=960;tile.height=600
          const ctx=tile.getContext('2d'),img=ctx.createImageData(960,600)
          for(const diff of [0,1]){
            for(let y=0;y<600;y++)for(let x=0;x<960;x++){
              const j=4*((599-y)*1920+x), k=4*(y*960+x)
              for(let b=0;b<3;b++) img.data[k+b]=diff?Math.abs(p[j+b]-fresh[j+b]):p[j+b]
              img.data[k+3]=255
            }
            ctx.putImageData(img,0,0)
            g.fillText(diff?'Absolute RGB difference from fresh B':i?'B   Reprojected to the new direction':'A   Original direction',480*diff+14,i*344+29)
            g.drawImage(tile,480*diff,i*344+44,480,300)
          }
        }
        figure=c.toDataURL('image/png').split(',')[1]
      }
      return {figure,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,ipd:v.ipd,old:error(old),corrected:error(corrected),repeat:error(show(b)),glError:gl.getError()}
    },scene)
    console.log(scene,results)
    if(figure)writeFileSync(new URL('../various/luma-011-valley.png',import.meta.url),Buffer.from(figure,'base64'))
  }
} finally {await browser.close()}
