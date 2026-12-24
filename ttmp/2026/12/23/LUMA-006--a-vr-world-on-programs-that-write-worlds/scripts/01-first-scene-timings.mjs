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
  // Where does one picture's time go? The print passes are timed apart from the hidden pictures, and the shadow map is made only when asked for.
  const T={tick:[],eye:[],print:[],shadow:[],recorded:[]}
  const print=st.print.bind(st),cast=st.castShadow.bind(st);let skipPrint=true,held=0
  st.print=(...a)=>{if(!skipPrint)print(...a)};st.castShadow=()=>{if(held)cast();else st.dirtyShadow=false}
  for(let i=0;i<40;i++){
    let a=performance.now();st.tick(3+i/60,1/60,far);let b=performance.now();T.tick.push(b-a)
    sync();a=performance.now();st.draw(c,W,H);T.recorded.push(performance.now()-a);sync();T.eye.push(performance.now()-a)
    a=performance.now();print(c,st.sheet);sync();T.print.push(performance.now()-a)
    held=1;a=performance.now();st.castShadow();sync();T.shadow.push(performance.now()-a);held=0
  }
  st.draw(c,W,H);print(c,st.sheet)
  const url=c.toDataURL('image/jpeg',.85),out={W,H,build,copies:g.total,acting:se.agents.length,sentTris:st.told.sent,orders:st.told.orders,tick:med(T.tick),tick95:top(T.tick),eye:med(T.eye),eyeCPU:med(T.recorded),print:med(T.print),shadow:med(T.shadow),water:st.water.visible}
  st.dispose();return {out,url}
}
window.card=()=>{const g=R.Stage.card.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)}
window.ready=1
</script>`
const srv=http.createServer((q,a)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/probe.html'){a.writeHead(200,{'content-type':'text/html'});return a.end(PAGE)}
  const f=path.normalize(path.join(root,u));if(!f.startsWith(root)){a.writeHead(403);return a.end()}
  try{const b=fs.readFileSync(f);a.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});a.end(b)}catch{a.writeHead(404);a.end()}}).listen(8177,'127.0.0.1')
const b=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--use-angle=gl','--enable-gpu','--ignore-gpu-blocklist']})
const names=process.argv[2].split(','),sizes=[[1920,1200],[1152,720]]
for(const n of names){
  const p=await b.newPage({viewport:{width:1920,height:1200}});p.on('pageerror',e=>console.log('[error]',n,e.message.slice(0,300)))
  await p.goto('http://127.0.0.1:8177/probe.html');await p.waitForFunction('window.ready',null,{timeout:60000})
  if(n===names[0])console.log(await p.evaluate('card()'))
  const code=fs.readFileSync(`${root}/src/demos/${n}.js`,'utf8')
  for(const [W,H] of sizes)try{const {out,url}=await Promise.race([p.evaluate(([c,W,H])=>go(c,W,H),[code,W,H]),new Promise((_,r)=>setTimeout(()=>r(new Error('timeout 150 s')),150000))]);console.log(n,JSON.stringify(out));if(W===1920)fs.writeFileSync(`shots/${n}.jpg`,Buffer.from(url.split(',')[1],'base64'))}catch(e){console.log(n,W,'FAILED',e.message.slice(0,300))}
  await p.close()
}
await b.close();srv.close()
