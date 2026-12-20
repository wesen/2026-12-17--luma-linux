import {chromium} from '/home/manuel/code/wesen/2026-12-17--luma-linux/sensor-lab/node_modules/playwright-core/index.mjs'
const browser = await chromium.launch({channel:'chrome', chromiumSandbox:true, args:['--use-angle=gl','--enable-gpu','--ignore-gpu-blocklist']})
const p = await browser.newPage({viewport:{width:1280,height:720}})
p.on('pageerror',e=>console.log('PAGEERROR',e.message)); p.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,300))})
await p.route('**/*',r=>/^(http:\/\/127\.0\.0\.1:8131|data:|blob:)/.test(r.request().url())?r.continue():(console.log('blocked',r.request().url().slice(0,90)),r.abort()))
await p.goto('http://127.0.0.1:8131/'); await p.waitForFunction(()=>window.__spike?.engine); await p.waitForTimeout(1500)
console.log(await p.evaluate(()=>{const g=__spike.engine.renderer.getContext(),x=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(x.UNMASKED_RENDERER_WEBGL)}))
for (const realm of process.argv[2].split(',').map(Number)) {
  const r = await p.evaluate(async realm => {
    const E=__spike.engine,{T}=E,g=E.renderer.getContext(),px=new Uint8Array(4)
    Reverie.visit(realm); await new Promise(r=>setTimeout(r,300)); __spike.freeze()
    const s={...__spike.state}; let t=10; for(let i=0;i<400&&(i<3||E.loading);i++)E.ensure(s)
    const q=(v,f)=>{v=[...v].sort((a,b)=>a-b);return +v[Math.floor((v.length-1)*f)].toFixed(1)}
    const sync=()=>g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px)
    const time=(n,fn)=>{const all=[],cpu=[];for(let i=0;i<n+4;i++){t+=1/60;const a=performance.now();fn(i);const b=performance.now();sync();const c=performance.now();if(i>=4){all.push(c-a);cpu.push(b-a)}}return {p50:q(all,.5),p95:q(all,.95),cpu:q(cpu,.5)}}
    const head=new T.Object3D();head.rotation.order='YXZ'
    const place=i=>{head.position.set(s.x+.02*Math.sin(i*.2),s.y,s.z);head.rotation.set(s.tilt,s.yaw+.1*Math.sin(i*.12),.05*Math.sin(i*.1));return head}
    const out={name:Reverie.worlds[realm].name}
    out.original1080=time(30,i=>E.draw(s,t,{...__spike.poseFor(s,1920,1080),yaw:s.yaw+.1*Math.sin(i*.12)},1920,1080))
    let last
    for (const [k,w,h,o] of [['both eyes 1920x1200',1920,1200,{ipd:.063,lakes:1}],['1920x1200, 2 reflections',1920,1200,{ipd:.063,lakes:2}],['both eyes 1440x900',1440,900,{ipd:.063,lakes:1}],['both eyes 960x600',960,600,{ipd:.063,lakes:1}]]) {
      out[k]=time(30,i=>{last=E.stereo(s,t,s,place(i),w,h,o)}); out[k].life=+last.life.toFixed(1)}
    out.draws=last.calls; out.ktris=Math.round(last.tris/1000); out.water=last.wet
    // Walk forward for 12 simulated seconds and record what tile building costs.
    const build=[];s.yaw=.4;for(let i=0;i<720;i++){s.x-=Math.sin(s.yaw)*3.13/60;s.z-=Math.cos(s.yaw)*3.13/60;const a=performance.now();E.ensure(s);build.push(performance.now()-a)}
    out.walk={p50:q(build,.5),p95:q(build,.95),p99:q(build,.99),max:q(build,1),over8ms:build.filter(x=>x>8).length,of:720}
    return out
  }, realm)
  console.log(JSON.stringify(r)); await p.goto('http://127.0.0.1:8131/?r='+realm); await p.waitForFunction(()=>window.__spike?.engine); await p.waitForTimeout(800)
}
await browser.close()
