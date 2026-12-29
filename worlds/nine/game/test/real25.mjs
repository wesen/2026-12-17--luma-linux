// The same as film25.mjs, drawn by the book's own renderer in a browser: node test/real25.mjs folder file.js width 12,40:30:-10:40,…   Each picture gets a file of its own.
// CAM=1: what the camera of the scene itself sees, as on the page. FROM: the second of the walk at which the traveler begins. EYE: how high the eyes are. The first number of a moment is a second of the clock.
import {serve,open} from './shot.mjs';import fs from 'node:fs'
const [,,folder,file,W='1200',...rest]=process.argv,w=+W,h=Math.round(w*.625),moments=rest.join(',').split(/[ ,]+/).filter(Boolean).map(q=>q.split(':').map(Number)),FROM=+(process.env.FROM??0),EYE=process.env.EYE?+process.env.EYE:null,CAM=!!process.env.CAM
fs.mkdirSync(folder,{recursive:true})
const {s,url}=await serve(),b=await open(),p=await b.newPage({viewport:{width:w,height:h}})
p.on('pageerror',e=>console.log('[error]',e.message.slice(0,400)));p.on('console',m=>{if(/rror/.test(m.text())&&!/GPU stall|fallback/.test(m.text()))console.log('[page]',m.text().slice(0,600))})
await p.goto(url+'/test/shot.html');await p.waitForFunction('window.ready')
const code=fs.readFileSync(file,'utf8')
console.log(JSON.stringify(await p.evaluate(([c,w,h])=>shoot(c,w,h),[code,w,h])))
await p.evaluate(([from])=>{const st=last,way=st.source.walk,who=st.graph.find(st.source.walker)[0];window.clock25=0;window.who25=who
  if(from){const [x,z]=way.at(from);Object.assign(who.self.at,{x,y:way.high(from)??who.self.at.y,z});Object.assign(who.self,{gone:from,rests:0,lost:false});st.reached=st.walked=from/way.seconds}else{const [x,z]=way.at(0);Object.assign(who.self.at,{x,y:way.high(0)??who.self.at.y,z});Object.assign(who.self,{gone:0,rests:0,lost:false})}},[FROM])
for(const [q,[t,turn=0,tilt=0,lens=55]] of moments.entries()){
  const r=await p.evaluate(async([t,turn,tilt,lens,w,h,EYE,CAM])=>{const st=last,way=st.source.walk,who=who25,far={at:{x:999,y:0,z:999},on:false},t0=performance.now()
    st.eyes=null;for(;clock25<t*30;clock25++){st.tick(100+clock25/30,1/30,far)}
    const eye=EYE??st.source.eyes??1.6,{x,y,z}=who.self.at,dir=way.at(Math.max(.5,who.self.gone??0))[2],a=(dir+turn)*Math.PI/180,b=tilt*Math.PI/180
    if(CAM){const t1=performance.now();st.draw(document.getElementById('c'),w,h);return `${t} s, second ${(who.self.gone??0).toFixed(0)} (${way.where(who.self.gone??0)}), at ${[x,y,z].map(v=>v.toFixed(1)).join(' ')}, camera ${st.camera.position.toArray().map(v=>v.toFixed(1)).join(' ')}, sent ${Math.round(st.told.sent/1000)}k in ${st.told.orders} orders`}
    st.eyes={from:[x,y+eye,z],look:[x+9*Math.sin(a)*Math.cos(b),y+eye+9*Math.sin(b),z+9*Math.cos(a)*Math.cos(b)],lens,exact:true}
    st.session.guest={node:who,at:null,heading:0};const keep=who.self.goal;st.tick(100+clock25/30,1/1000,far);const t1=performance.now();st.draw(document.getElementById('c'),w,h);st.session.guest=null
    return `${t} s, second ${(who.self.gone??0).toFixed(0)} (${way.where(who.self.gone??0)}), at ${[x,y,z].map(v=>v.toFixed(1)).join(' ')}, walked ${(st.walked??0).toFixed(2)}, sent ${Math.round(st.told.sent/1000)}k in ${st.told.orders} orders, world ${Math.round(t1-t0)} ms, picture ${Math.round(performance.now()-t1)} ms`},[t,turn,tilt,lens,w,h,EYE,CAM])
  await p.locator('#c').screenshot({path:`${folder}/${String(q+1).padStart(2,'0')}.png`});console.log(String(q+1).padStart(2,'0'),r)
}
await b.close();s.close()
