import {serve,open} from './shot.mjs'
const [,,w=1300,h=850,mode='tour',theme='light']=process.argv
const {s,url}=await serve(),b=await open(),p=await b.newPage({viewport:{width:+w,height:+h},colorScheme:theme})
const bad=[];p.on('console',m=>{if(m.type()==='error'&&!/404|favicon/.test(m.text()))bad.push(m.text().slice(0,300))});p.on('pageerror',e=>bad.push('PAGEERROR '+e.message.slice(0,300)));p.on('requestfailed',r=>bad.push('REQ '+r.url().slice(0,120)));p.on('response',r=>{if(r.status()>=400&&!/favicon/.test(r.url()))bad.push(r.status()+' '+r.url())})
const t0=Date.now();await p.goto(url+'/site/index.html');await p.evaluate(()=>{window.__steady=1});await p.waitForTimeout(6000)
const shot=async n=>p.screenshot({path:`shots/p-${n}.png`})
const go=async(sel,wait=3500)=>{await p.evaluate(q=>{document.querySelector(q).scrollIntoView({block:'center'})},sel);await p.waitForTimeout(wait)}
const state=async id=>p.evaluate(id=>{const d=document.getElementById(id);return {drawn:d.classList.contains('drawn'),status:d.status?.textContent,problem:d.problem?.hidden?null:d.problem?.textContent}},id)
if(mode==='tour'){
  await shot('cover');await p.evaluate(()=>document.querySelector('#contents').scrollIntoView());await p.waitForTimeout(800);await shot('toc')
  await p.evaluate(()=>document.querySelector('#chapter-1').scrollIntoView());await p.waitForTimeout(800);await shot('ch1')
  for(const id of ['one-stone','shapes','no-two-alike','ferns','graph-demo','mistakes','shore-demo'])if(await p.$('#'+id)){await go('#'+id);await shot(id);console.log(id,JSON.stringify(await state(id)))}
}
if(mode==='all'){
  const ids=await p.evaluate(()=>[...document.querySelectorAll('#chapter-2 demo-view')].map(d=>d.id))
  for(const id of ids){await go('#'+id,1500);for(let k=0;k<12&&!(await state(id)).drawn&&!(await state(id)).problem;k++)await p.waitForTimeout(1000)
    const n=await p.evaluate(id=>document.getElementById(id).tabs.length,id),out=[]
    for(let i=0;i<n;i++){if(i){await p.evaluate(([id,i])=>document.getElementById(id).open(i),[id,i]);await p.waitForTimeout(1500)}out.push(await state(id))}
    console.log(id,out.map(o=>(o.drawn?'ok ':'-- ')+(o.problem?'PROBLEM '+o.problem:o.status)).join(' | '))}
}
const wide=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);console.log('sideways overflow',wide,'| errors',bad.length?bad.slice(0,8):'none')
await b.close();s.close()
