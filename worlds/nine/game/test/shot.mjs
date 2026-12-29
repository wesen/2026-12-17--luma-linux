import {chromium} from '/opt/npm-tools/node_modules/playwright/index.mjs'
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),mime={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.css':'text/css','.woff2':'font/woff2'}
export const serve=()=>new Promise(r=>{const s=http.createServer((q,a)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));try{const b=fs.readFileSync(f);a.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});a.end(b)}catch{a.writeHead(404);a.end()}}).listen(0,()=>r({s,url:'http://localhost:'+s.address().port}))})
// The machine is shared by several authors. Two browsers run at the same time. The others wait in a queue, and whoever came first is served first.
const alive=p=>{try{process.kill(p,0);return true}catch{return false}},QUEUE='/tmp/book-queue'
const turn=async()=>{
  fs.mkdirSync(QUEUE,{recursive:true});const me=`${Date.now()}-${process.pid}`;fs.writeFileSync(`${QUEUE}/${me}`,'');const leave=()=>{try{fs.unlinkSync(`${QUEUE}/${me}`)}catch{}};process.on('exit',leave)
  for(;;){
    const line=fs.readdirSync(QUEUE).sort().filter(f=>{if(alive(+f.split('-')[1]))return true;try{fs.unlinkSync(`${QUEUE}/${f}`)}catch{}return false})
    if(line.indexOf(me)<3)for(const f of['/tmp/book-browser-1','/tmp/book-browser-2','/tmp/book-browser-3']){try{fs.writeFileSync(f,String(process.pid),{flag:'wx'});process.on('exit',()=>{try{fs.unlinkSync(f)}catch{}});leave();return}catch{try{const p=+fs.readFileSync(f,'utf8');if(p&&!alive(p))fs.unlinkSync(f)}catch{}}}
    await new Promise(r=>setTimeout(r,400))
  }
}
// Hand tests look at what happens, not at the picture: they draw at half the size. Every test that opens the page asks for a picture only after a rest of 0.8 seconds,
// while the world goes on as fast as for a reader. Without a graphics card, drawing is nearly all of the work.
// A script that opens a second browser after the first one keeps its place.
let held=false
export const open=async(...flags)=>{
  if(!held)await turn();held=true;const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist',...flags]})
  const who=process.argv[1]??'',size=/hands|paged/.test(who)?.5:1,rest=/hands|page|plays|look|menu/.test(who)?+(process.env.REST??800):0
  // Whatever a test scrolls to can stand in a closed panel, and then the panel has to be opened first, as a reader would do it.
  const make=b.newPage.bind(b);b.newPage=async o=>{const p=await make(o);await p.addInitScript(([s,r])=>{
    if(s<1)window.__size=s;if(r)window.__rest=r;const go=Element.prototype.scrollIntoView
    Element.prototype.scrollIntoView=function(o){for(let d=this.parentElement?.closest('details');d;d=d.parentElement?.closest('details'))d.open=true;return go.call(this,o)}
  },[size,rest]);return p}
  return b
}
if(process.argv[1]?.endsWith('shot.mjs')){
  const [,,file,out,w=960,h=600]=process.argv,{s,url}=await serve(),b=await open(),p=await b.newPage({viewport:{width:+w,height:+h}})
  p.on('console',m=>{if(!/GPU stall|Automatic fallback/.test(m.text()))console.log('[page]',m.text().slice(0,1500))});p.on('pageerror',e=>console.log('[error]',e.message.slice(0,1500)))
  await p.goto(url+'/test/shot.html');await p.waitForFunction('window.ready')
  for(const f of file.split(',')){const code=fs.readFileSync(f,'utf8');try{const r=await p.evaluate(([c,w,h])=>shoot(c,w,h),[code,+w,+h]);console.log(f,JSON.stringify(r));await p.locator('#c').screenshot({path:file.includes(',')||out==='x'?`shots/${path.basename(f,'.js')}.png`:out})}catch(e){console.log(f,'FAILED',e.message.slice(0,900))}}
  await b.close();s.close()
}
