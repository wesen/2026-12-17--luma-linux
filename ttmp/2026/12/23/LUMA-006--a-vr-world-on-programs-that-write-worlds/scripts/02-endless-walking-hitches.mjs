import {chromium} from '/home/manuel/code/wesen/2026-12-17--luma-linux/viture-web3d/node_modules/playwright-core/index.mjs'
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'
const root='/tmp/claude-1000/s/612255036389/scratchpad/zip/programs-that-write-worlds'
const mime={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.webp':'image/webp'}
const PAGE=`<!doctype html><meta charset=utf8><body style="margin:0;background:#888"><canvas id=c></canvas><script type=module>
import '/site/lib/even.js'
import * as R from '/site/lib/reverie.js'
import {partAndPlace} from '/site/lib/judge.js'
await R.compiler()
const med=v=>+[...v].sort((a,b)=>a-b)[v.length>>1].toFixed(1), top=v=>+[...v].sort((a,b)=>a-b)[Math.floor(v.length*.95)].toFixed(1)
window.go=async(code,W,H)=>{
  const names=Object.keys(R),fn=new Function(...names,'show','{'+code+'\\n}');let got
  const t0=performance.now();fn(...names.map(n=>R[n]),(thing,where,o)=>{got={...partAndPlace(thing,where),o}})
  const s=got.where.state,g=R.compile(got.part,{seed:s.seed,ground:s.ground??s.base,habitat:s.habitat,...got.o})
  const st=new R.Stage(got.where),se=st.session=R.sessionFor(got,g,{height:R.reader(s.ground??s.base??0),land:s.ground??s.base??0,water:s.water??-Infinity})
  if(se.agents.length)se.warm(3);st.show(g);se.onChange=()=>st.show(g)
  const far={at:{x:99,y:0,z:99},on:false},c=document.getElementById('c');st.tick(2,1/60,far)
  for(let k=0;k<1500&&se.tiler?.waiting;k++){await new Promise(r=>setTimeout(r,10));se.tiler.step(20)}
  const build=Math.round(performance.now()-t0)
  const gl=R.Stage.card.getContext(),px=new Uint8Array(4),sync=()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)}
  st.draw(c,W,H);sync();for(let i=0;i<4;i++){st.tick(2+i/60,1/60,far);st.draw(c,W,H);sync()}

  // Walk in a straight line at 1.4 m/s, 60 steps a second, with 4 ms a picture for tiles, and look at the longest steps.
  const eye=[...se.graph.roaming][0]?.eye(se.now)??[0,0],step=[],own=[];se.budget=4;const end=performance.now()+14000;let i=0
  while(performance.now()<end&&i<1500){se.visitor=[eye[0]+i*1.4/60,eye[1]];const a=performance.now();st.tick(5+i/60,1/60,far);step.push(performance.now()-a);own.push(se.tiler?.spent??0);i++;if(i%20===0)await new Promise(r=>setTimeout(r,0))}
  const out={W,build,copies:g.total,acting:se.agents.length,steps:i,meters:Math.round(i*1.4/60),tick:med(step),tick95:top(step),over16:step.filter(v=>v>16).length,worst:Math.round(Math.max(...step)),worstTile:Math.round(Math.max(...own))}
  const url=c.toDataURL('image/jpeg',.85)
  st.dispose();return {out,url}
}
window.card=()=>{const g=R.Stage.card.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)}
window.ready=1
</script>`
const srv=http.createServer((q,a)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/probe.html'){a.writeHead(200,{'content-type':'text/html'});return a.end(PAGE)}
  const f=path.normalize(path.join(root,u));if(!f.startsWith(root)){a.writeHead(403);return a.end()}
  try{const b=fs.readFileSync(f);a.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});a.end(b)}catch{a.writeHead(404);a.end()}}).listen(8177,'127.0.0.1')
const b=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--use-angle=gl','--enable-gpu','--ignore-gpu-blocklist']})
const names=process.argv[2].split(','),sizes=[[1152,720]]
for(const n of names){
  const p=await b.newPage({viewport:{width:1920,height:1200}});p.on('pageerror',e=>console.log('[error]',n,e.message.slice(0,300)))
  await p.goto('http://127.0.0.1:8177/probe.html');await p.waitForFunction('window.ready',null,{timeout:60000})
  if(n===names[0])console.log(await p.evaluate('card()'))
  const code=fs.readFileSync(`${root}/src/demos/${n}.js`,'utf8')
  for(const [W,H] of sizes)try{const {out,url}=await Promise.race([p.evaluate(([c,W,H])=>go(c,W,H),[code,W,H]),new Promise((_,r)=>setTimeout(()=>r(new Error('timeout 40 s')),40000))]);console.log(n,JSON.stringify(out));if(true)fs.writeFileSync(`shots/${n}.jpg`,Buffer.from(url.split(',')[1],'base64'))}catch(e){console.log(n,W,'FAILED',e.message.slice(0,300))}
  await p.close()
}
srv.close();await Promise.race([b.close(),new Promise(r=>setTimeout(r,3000))]);process.exit(0)
