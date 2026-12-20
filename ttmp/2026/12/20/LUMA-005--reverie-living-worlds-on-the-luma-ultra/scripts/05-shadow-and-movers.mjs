import {chromium} from '/home/manuel/code/wesen/2026-12-17--luma-linux/sensor-lab/node_modules/playwright-core/index.mjs'
import {writeFileSync} from 'node:fs'
const browser = await chromium.launch({channel:'chrome', chromiumSandbox:true, args:['--use-angle=gl','--enable-gpu','--ignore-gpu-blocklist']})
const p = await browser.newPage({viewport:{width:900,height:600}}); p.on('pageerror',e=>console.log('PAGEERROR',e.message))
await p.route('**/*',r=>/^(http:\/\/127\.0\.0\.1:813\d|data:|blob:)/.test(r.request().url())?r.continue():r.abort())
const open=async port=>{await p.goto(`http://127.0.0.1:${port}/`); await p.waitForFunction(()=>window.__spike?.engine); await p.waitForTimeout(500)}
for (const port of [8131,8132]) { await open(port)
  console.log(port===8131?'before':'after', await p.evaluate(async()=>{
    Reverie.visit(2); await new Promise(r=>setTimeout(r,500)); const E=__spike.engine,s={...__spike.state}; for(let i=0;i<400&&(i<3||E.loading);i++)E.ensure(s); E.draw(s,10,__spike.poseFor(s,640,360),640,360)
    const out={}; const wind=(m,v)=>m.material.uniforms.wind.value=v
    const test=m=>{const a=E.alone(m,[500,3,500]),b=E.alone(m,[500.43,3,500.29]);let lit=0,moved=0;for(let i=0;i<a.length;i+=4){if(a[i]+a[i+1]+a[i+2]+b[i]+b[i+1]+b[i+2]===0)continue;lit++;if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>12)moved++}return (100*moved/lit).toFixed(1)+'%'}
    const seen={}; E.world.traverse(m=>{if(m.isMesh)seen[m.name]??=m}); for(const n of ['Swept fins','Radial canals · trailing silk'])if(seen[n]){wind(seen[n],.35);out[n]=test(seen[n]);wind(seen[n],0);out[n+' without wind']=test(seen[n])}
    return JSON.stringify(out)}))
}
await open(8132)
const r = await p.evaluate(async()=>{
  Reverie.visit(0); await new Promise(r=>setTimeout(r,500)); __spike.freeze(); const E=__spike.engine,{T}=E,s={...__spike.state},g=E.renderer.getContext(),px=new Uint8Array(4); for(let i=0;i<400&&(i<3||E.loading);i++)E.ensure(s)
  const head=new T.Object3D();head.rotation.order='YXZ';let t=10; const go=(o={})=>{t+=1/60;head.position.set(s.x,s.y,s.z);head.rotation.set(s.tilt,s.yaw,0);const a=performance.now();E.stereo(s,t,s,head,1920,1200,{ipd:.063,lakes:2,...o});g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);return performance.now()-a}
  for(let i=0;i<12;i++)go(); const plain=[];for(let i=0;i<15;i++)plain.push(go()); const shadow=[]; for(let i=0;i<8;i++){s.x+=i%2?12:-12;for(let k=0;k<80&&E.loading;k++)E.ensure(s);for(let k=0;k<4;k++)go();s.z+=i%2?11.5:-11.5;E.ensure(s);while(E.loading)E.ensure(s);shadow.push(go())}
  const med=v=>+v.sort((a,b)=>a-b)[v.length>>1].toFixed(1)
  Object.assign(s,__spike.state); while(E.loading)E.ensure(s); E.ensure(s); while(E.loading)E.ensure(s); go(); const c=document.createElement('canvas');c.width=1920;c.height=600;c.getContext('2d').drawImage(E.renderer.domElement,0,0,1920,600)
  return {plain:med(plain),withShadowRedraw:med(shadow),shot:c.toDataURL('image/jpeg',.9),timer:!!g.getExtension('EXT_disjoint_timer_query_webgl2')}
}); writeFileSync(process.argv[2]+'/stereo-fixed.jpg',Buffer.from(r.shot.split(',')[1],'base64')); delete r.shot; console.log(JSON.stringify(r))
await browser.close()
