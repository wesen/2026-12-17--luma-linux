import {chromium} from '/home/manuel/code/wesen/2026-12-17--luma-linux/sensor-lab/node_modules/playwright-core/index.mjs'
import {writeFileSync} from 'node:fs'
const browser = await chromium.launch({channel:'chrome', chromiumSandbox:true, args:['--use-angle=gl','--enable-gpu','--ignore-gpu-blocklist']})
const p = await browser.newPage({viewport:{width:1280,height:720}}); p.on('pageerror',e=>console.log('PAGEERROR',e.message))
await p.route('**/*',r=>/^(http:\/\/127\.0\.0\.1:8131|data:|blob:)/.test(r.request().url())?r.continue():r.abort())
for (const realm of [0,2,4,6]) {
  await p.goto('http://127.0.0.1:8131/?r='+realm); await p.waitForFunction(()=>window.__spike?.engine); await p.waitForTimeout(600)
  const r = await p.evaluate(async realm => {
    const E=__spike.engine,{T}=E,g=E.renderer.getContext(),px=new Uint8Array(4),cv=E.renderer.domElement
    Reverie.visit(realm); await new Promise(r=>setTimeout(r,300)); __spike.freeze()
    const s={...__spike.state}; let t=10; for(let i=0;i<400&&(i<3||E.loading);i++)E.ensure(s)
    const sync=()=>g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px),med=v=>+v.sort((a,b)=>a-b)[v.length>>1].toFixed(1)
    const shot=async()=>{const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;c.getContext('2d').drawImage(cv,0,0);return c.toDataURL('image/jpeg',.88)}
    const out={name:Reverie.worlds[realm].name},shots={}
    E.draw(s,t,__spike.poseFor(s,1920,1080),1920,1080); shots.original=await shot()
    const head=new T.Object3D();head.rotation.order='YXZ';head.position.set(s.x,s.y,s.z);head.rotation.set(s.tilt,s.yaw,0)
    for(let i=0;i<240;i++){t+=1/60;if(i%4===0)E.stereo(s,t,s,head,480,300,{ipd:.063,lakes:1})}
    E.stereo(s,t,s,head,1920,1200,{ipd:.063,lakes:2}); shots.stereo=await shot()
    const d=E.distances(480,300).sort((a,b)=>a-b),share=m=>+(100*d.filter(x=>x<m).length/d.length).toFixed(1)
    out.view={nearest:+d[0].toFixed(2),'% under 1 m':share(1),'% under 2 m':share(2),'% under 4 m':share(4),'% over 20 m':+(100-share(20)).toFixed(1)}
    const time=(n,fn)=>{const v=[];for(let i=0;i<n;i++){t+=1/60;const a=performance.now();fn();sync();v.push(performance.now()-a)}return med(v)}
    sync(); out.full=time(24,()=>E.stereo(s,t,s,head,1920,1200,{ipd:.063,lakes:1}))
    out.inkPassOnly=time(24,()=>E.inkOnly(1920,1200))
    E.within(84,s.x,s.z); out.cutAt84m=time(24,()=>E.stereo(s,t,s,head,1920,1200,{ipd:.063,lakes:1})); out.ktrisAt84=Math.round(E.renderer.info.render.triangles/1000)
    E.within(48,s.x,s.z); out.cutAt48m=time(24,()=>E.stereo(s,t,s,head,1920,1200,{ipd:.063,lakes:1}))
    out.shots=shots; return out
  }, realm)
  for (const [k,v] of Object.entries(r.shots)) writeFileSync(`${process.argv[2]}/${realm}-${k}.jpg`,Buffer.from(v.split(',')[1],'base64'))
  delete r.shots; console.log(JSON.stringify(r))
}
await browser.close()
