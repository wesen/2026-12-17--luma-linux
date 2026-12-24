import {chromium} from '/home/manuel/code/wesen/2026-12-17--luma-linux/viture-web3d/node_modules/playwright-core/index.mjs'
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'
const root='/tmp/claude-1000/s/612255036389/scratchpad/zip/programs-that-write-worlds'
const [,,name,lens='0',port='8178']=process.argv
const PAGE=`<!doctype html><meta charset=utf8><body style="margin:0"><canvas id=c></canvas><script type=module>
import '/site/lib/even.js'
import * as R from '/site/lib/reverie.js'
import * as T from '/site/vendor/three.module.min.js'
import {partAndPlace} from '/site/lib/judge.js'
import {watch} from '/site/lib/watch.js'
await R.compiler()
const med=v=>+[...v].sort((a,b)=>a-b)[v.length>>1].toFixed(2),far={at:{x:99,y:0,z:99},on:false},c=document.getElementById('c')
let st,se,gl,ext
window.build=(code,lens)=>{
  const names=Object.keys(R),fn=new Function(...names,'show','{'+code+'\\n}');let got
  fn(...names.map(n=>R[n]),(thing,where,o)=>{got={...partAndPlace(lens?thing:thing,where),o}})
  if(lens)got.where=got.where.lens(lens)
  const s=got.where.state,g=R.compile(got.part,{seed:s.seed,ground:s.ground??s.base,habitat:s.habitat,...got.o})
  st=new R.Stage(got.where);se=st.session=R.sessionFor(got,g,{height:R.reader(s.ground??s.base??0),land:s.ground??s.base??0,water:s.water??-Infinity})
  if(se.agents.length)se.warm(3);st.show(g);se.onChange=()=>st.show(g);st.tick(2,1/60,far)
  gl=R.Stage.card.getContext();ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');return {ext:!!ext,three:T.REVISION}
}
const ask=q=>new Promise(r=>{const f=()=>gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)?r(gl.getParameter(ext.GPU_DISJOINT_EXT)?null:gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6):setTimeout(f,0);f()})
// 1. Every pass on the card, by the library's own laps.
window.passes=async(W,H,n)=>{
  const all={},late=[];let open=null,asked=[]
  const lap=name=>{const was=open?.name??null;if(open){gl.endQuery(ext.TIME_ELAPSED_EXT);asked.push(open)}open=null;if(name){const q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q);open={q,name}}return was}
  for(let i=0;i<n+3;i++){st.tick(2+i/60,1/60,far);st.dirtyShadow=true
    watch.clock={lap,tally(){},sifted(){}};lap('page');st.draw(c,W,H);lap(null);watch.clock=null;gl.flush();const mine=asked;asked=[];late.push([i,mine]);if(late.length<3)continue
    const [at,mine_]=late.shift()
    const sum={};for(const {q,name} of mine_){const v=await ask(q);gl.deleteQuery(q);if(v!==null)sum[name]=(sum[name]??0)+v}
    if(at>2)for(const k in sum)(all[k]??=[]).push(sum[k])}
  return Object.fromEntries(Object.entries(all).map(([k,v])=>[k,med(v)]).sort((a,b)=>b[1]-a[1]))
}
// 2. The main pass alone, with other programs in the place of the usual one. All variants take turns.
window.variants=async(W,H,rounds)=>{
  const U=st.surface.uniforms,full=st.surface.fragmentShader,vs=st.surface.vertexShader,must=(t,a,b)=>{const r=t.replace(a,b);if(r===t)throw new Error('no match '+a);return r}
  const make=(f,v=vs)=>{const m=new T.ShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,uniforms:U,vertexShader:v,fragmentShader:f});m.defaultAttributeValues={hue:[0,0,0]};return m}
  const h0=full.indexOf('// #region hint'),h1=full.indexOf('//DEEP');if(h0<0||h1<0)throw new Error('hint')
  const noHint=f=>f.slice(0,f.indexOf('// #region hint'))+'float way=tone,lines=0.,deep=.5;vec2 gw=vec2(1.);\\n'+f.slice(f.indexOf('//DEEP'))
  const noShadow=f=>must(f,'float sunlit(vec3 p,vec3 n){','float sunlit(vec3 p,vec3 n){return sunPower;')
  const noLamps=f=>must(f,'for(int i=0;i<12;i++){vec3 d=lamps','for(int i=0;i<0;i++){vec3 d=lamps')
  const noMarks=f=>must(f,'look=mod(code,32.)','look=0.')
  const noDiscard=f=>f.replaceAll('discard;',';')
  const m0=full.indexOf('void main(){',full.indexOf('float inPixels'))
  const flat=full.slice(0,m0)+'void main(){outColor=vec4(vTint,0.);outShape=vec4(0.,0.,vData.x,-(viewMatrix*vec4(vP,1.)).z);outHint=vec4(0.);}'
  const one=f=>{const m=make(f);return()=>m}
  // What a compiler could write: a program for each material, with its number built in, without tests for holes and mirrors where there are none, and with as many lamps as are lit.
  const lit=U.lamps.value.filter(l=>l.w>0).length,kinds=new Map(),info={mixed:0,holes:0,meshes:0}
  const special=lampsToo=>mesh=>{const a=mesh.geometry.attributes,D=a.iData.array,n=mesh.geometry.instanceCount||1,codes=new Set();for(let i=0;i<Math.min(n,D.length/4);i++)codes.add(Math.floor(D[4*i+3]+.0005)%32)
    const holes=a.across&&a.across.array.some(v=>v>5)&&![...codes].every(k=>k===6),look=codes.size===1?[...codes][0]:null,key=look+'|'+holes+'|'+lampsToo
    if(!kinds.has(key)){let f=full;if(look!==null)f=must(f,'look=mod(code,32.)','look='+look+'.');f=must(f,/if\\(abs\\(mirror-1\\.\\)[^;]*;/,'');if(!holes)f=must(f,'if(look!=6.&&vRaw.y>5.){','if(false){').replace(/discard;/g,';');if(lampsToo&&lit<12)f=must(f,'for(int i=0;i<12;i++){vec3 d=lamps','for(int i=0;i<'+lit+';i++){vec3 d=lamps');kinds.set(key,make(f))}
    return kinds.get(key)}

  const sky=st.heaven,sky0=sky.material,sky1=sky0.clone();sky1.uniforms=sky0.uniforms;sky1.depthTest=true;sky1.vertexShader=sky0.vertexShader.replace(/}\s*$/,'gl_Position.z=gl_Position.w*.9999999;}')
  const water0=st.water.material,pale=new T.ShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,uniforms:water0.uniforms,vertexShader:water0.vertexShader,fragmentShader:'precision highp float;layout(location=0) out vec4 a;layout(location=1) out vec4 b;layout(location=2) out vec4 d;void main(){a=b=d=vec4(.1);}'})
  const pre=st.depth.clone();pre.uniforms=st.depth.uniforms;pre.colorWrite=false
  // m: surface program, sky: 0 as usual, 1 last, -1 none. d: depth first. w: -1 a water that does nothing
  const usual=one(full),plain=one(flat),fit=special(true),V={
    full:{m:usual},flatAll:{m:plain,sky:-1,w:-1},verticesOnly:{m:usual,cut:1},noSky:{m:usual,sky:-1},plainWater:{m:usual,w:-1},plainSurface:{m:plain},
    noHint:{m:one(noHint(full))},noShadow:{m:one(noShadow(full))},special:{m:fit},skyLast:{m:usual,sky:1},depthFirst:{m:usual,d:1},depthSky:{m:usual,d:1,sky:1},allThree:{m:fit,d:1,sky:1}}
  if(!st.water.visible)delete V.plainWater
  const meshes=[...st.copies.children,...st.land.children].filter(m=>m.material===st.surface),card=R.Stage.card,real=card.render.bind(card),got={},was=st.castShadow,print=st.print
  st.castShadow=()=>{st.dirtyShadow=false};let v=V.full,q=null,times=1
  card.render=(sc,cam)=>{const main=cam===st.camera&&card.getRenderTarget()?.isWebGLMultipleRenderTargets;if(!main)return real(sc,cam)
    for(const m of meshes)m.material=v.m(m);sky.material=v.sky===1?sky1:sky0;sky.renderOrder=v.sky===1?10:-10;sky.visible=v.sky!==-1;if(v.w)st.water.material=pale
    if(q)gl.beginQuery(ext.TIME_ELAPSED_EXT,q)
    for(let i=0;i<times;i++){card.clear(true,true,false)
      if(v.d){const hide=[sky,st.water,st.motes].filter(o=>o.visible);hide.forEach(o=>o.visible=false);sc.overrideMaterial=pre;real(sc,cam);sc.overrideMaterial=null;hide.forEach(o=>o.visible=true)}
      real(sc,cam)}
    if(q)gl.endQuery(ext.TIME_ELAPSED_EXT)
    for(const m of meshes)m.material=st.surface;sky.material=sky0;sky.renderOrder=-10;sky.visible=true;st.water.material=water0}
  // The same picture?
  const read=k=>{v=V[k];st.draw(c,W,H);return c.getContext('2d').getImageData(0,0,W,H).data},same={};{const A=read('full').slice();for(const k of ['full','special','skyLast','depthFirst','allThree']){const Z=read(k);let d=0,most=0;for(let i=0;i<A.length;i+=4){const e=Math.max(Math.abs(A[i]-Z[i]),Math.abs(A[i+1]-Z[i+1]),Math.abs(A[i+2]-Z[i+2]));if(e>2)d++;most=Math.max(most,e)}same[k]=(100*d/W/H).toFixed(3)+'% max '+most}}
  st.print=()=>{};R.Stage.skip.add('glow');R.Stage.skip.add('mirror')
  const B=(st.draw(c,W,H),st.drawn.B.main),line=[],take=async()=>{const {k,q,r}=line.shift(),t=await ask(q);gl.deleteQuery(q);if(r>=0&&t!==null)(got[k]??=[]).push(t/3)}
  window.busy=1
  for(let r=-1;r<rounds;r++)for(const k of Object.keys(V)){v=V[k];B.scissorTest=!!v.cut;if(v.cut)B.scissor.set(0,0,1,1);else B.scissor.set(0,0,W,H)
    q=gl.createQuery();times=3;st.draw(c,W,H);gl.flush();line.push({k,q,r});q=null;if(line.length>2)await take()}
  while(line.length)await take();window.busy=0
  B.scissorTest=false;R.Stage.skip.clear();v=V.full;times=1
  const layers=0
  card.render=real;st.print=print;st.castShadow=was
  return {ms:Object.fromEntries(Object.entries(got).map(([k,v])=>[k,med(v)])),spread:Object.fromEntries(Object.entries(got).map(([k,v])=>[k,[Math.min(...v),Math.max(...v)].map(x=>+x.toFixed(1))])),programs:kinds.size,lit,layers,same,orders:st.told.orders,tris:st.told.sent}
}
// 4. The processor. A tiny picture, so that nobody waits for the card.
window.frames=async n=>{const t=[],d=[];for(let i=0;i<n;i++){const a=performance.now();st.tick(9+i/60,1/60,far);const b=performance.now();st.draw(c,192,120);d.push(performance.now()-b);t.push(b-a);if(i%8===7)await new Promise(r=>setTimeout(r,4))}return {tick:med(t),draw:med(d)}}
window.ready=1
</script>`
const mime={'.js':'text/javascript','.mjs':'text/javascript'}
const srv=http.createServer((q,a)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/p.html'){a.writeHead(200,{'content-type':'text/html'});return a.end(PAGE)}
  const f=path.normalize(path.join(root,u));if(!f.startsWith(root)){a.writeHead(403);return a.end()}
  try{const b=fs.readFileSync(f);a.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});a.end(b)}catch{a.writeHead(404);a.end()}}).listen(+port,'127.0.0.1')
const b=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--use-angle=gl','--enable-gpu','--ignore-gpu-blocklist']})
const freq=[],hz=setInterval(()=>{try{freq.push(+fs.readFileSync('/sys/class/drm/card1/gt_act_freq_mhz','utf8'))}catch{}},150)
try{
  const p=await b.newPage({viewport:{width:1920,height:1200}});p.on('pageerror',e=>console.log('[error]',e.message.slice(0,300)));p.on('console',m=>{if(m.type()==='error')console.log('[page]',m.text().slice(0,600))})
  await p.goto(`http://127.0.0.1:${port}/p.html`);await p.waitForFunction('window.ready',null,{timeout:30000})
  console.log('#####',name,'lens',lens,JSON.stringify(await p.evaluate(([c,l])=>build(c,l),[fs.readFileSync(`${root}/src/demos/${name}.js`,'utf8'),+lens])))
  await p.evaluate(()=>passes(1920,1200,4));freq.length=0
  console.log('GPU ms per pass, 1920x1200:',JSON.stringify(await p.evaluate(()=>passes(1920,1200,16))))
  console.log('main pass variants:',JSON.stringify(await p.evaluate(()=>variants(1920,1200,7))))
  console.log('gpu MHz min/median/max',Math.min(...freq),[...freq].sort((a,b)=>a-b)[freq.length>>1],Math.max(...freq))
  await p.evaluate(()=>frames(60));console.log('CPU per frame without a profiler:',JSON.stringify(await p.evaluate(()=>frames(160))))
}catch(e){console.log('FAILED',e.message.slice(0,500))}
clearInterval(hz);srv.close();await Promise.race([b.close(),new Promise(r=>setTimeout(r,3000))]);process.exit(0)
