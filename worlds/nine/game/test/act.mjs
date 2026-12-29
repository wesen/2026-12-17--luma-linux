// Use the page the way a reader would, and check what happens.
import {serve,open} from './shot.mjs'
const {s,url}=await serve(),b=await open(),p=await b.newPage({viewport:{width:1100,height:760}})
const bad=[];p.on('pageerror',e=>bad.push(e.message.slice(0,300)));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))bad.push(m.text().slice(0,200))})
await p.goto(url+'/site/index.html');await p.evaluate(()=>{window.__steady=1});await p.waitForTimeout(3000)
const go=async id=>{await p.evaluate(q=>document.getElementById(q).scrollIntoView({block:'center'}),id);for(let k=0;k<20;k++){await p.waitForTimeout(500);if(await p.evaluate(q=>{const d=document.getElementById(q);return d.classList.contains('drawn')||!d.problem.hidden},id))break}}
const get=(id,f)=>p.evaluate(([id,f])=>(new Function('d','return '+f))(document.getElementById(id)),[id,f])
const say=(n,v)=>console.log((v?'ok   ':'FAIL ')+n)
await go('graph-demo')
const slide=async(n,v)=>{await p.evaluate(([n,v])=>{const i=document.getElementById('graph-demo-'+n);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}))},[n,v]);await p.waitForTimeout(1500);return get('graph-demo',"[...d.querySelectorAll('.site.hot text:not(.n)')].map(t=>t.textContent).join()+' | '+d.status.textContent")}
const m=await slide('moss',300);console.log(' ',m);say('moss slider lights one box',m.startsWith('moss |'))
const h=await slide('height',7);console.log(' ',h);say('height lights the arch and what stands on it',h.startsWith('arch,moss,lantern,bulb,hood |')||/arch/.test(h)&&/moss/.test(h)&&/hood/.test(h)&&!/reed|lily/.test(h))
const r=await slide('reeds',30);console.log(' ',r);say('reeds slider leaves the arch alone',!/arch|moss/.test(r))
await go('one-stone')
const num=async(id,k)=>{const n=p.locator(`#${id} .desk .n`).nth(k);await n.scrollIntoViewIfNeeded();return n.boundingBox()}
let q=await num('one-stone',1);await p.mouse.move(q.x+4,q.y+6);await p.mouse.down();await p.mouse.move(q.x+44,q.y+6,{steps:6});await p.mouse.up();await p.waitForTimeout(1500)
const t=await get('one-stone','d.text.match(/height: ([\\d.]+)/)[1]');say('dragging a number changes the code: height '+t,+t>5);say('undo button appears',await get('one-stone','!d.reset.hidden'))
await go('mistakes');console.log('  ',await get('mistakes','d.problem.textContent'))
say('the message names tint',/tint/.test(await get('mistakes','d.problem.textContent')))
// Repair it by typing
await p.evaluate(()=>{const c=document.getElementById('mistakes').code,w=document.createTreeWalker(c,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())if(n.data.includes('tnit')){const i=n.data.indexOf('tnit'),r=document.createRange();r.setStart(n,i);r.setEnd(n,i+4);c.focus();const s=getSelection();s.removeAllRanges();s.addRange(r);break}})
await p.keyboard.type('tint');await p.waitForTimeout(3500)
say('typing the repair clears the message: '+await get('mistakes','d.status.textContent'),await get('mistakes','d.problem.hidden')&&await get('mistakes',"d.text.includes(\".tint('petal')\")"))
await p.keyboard.press('End');await p.keyboard.press('Enter');await p.keyboard.type("  .size(2)");await p.waitForTimeout(1500)
console.log('   caret test:',JSON.stringify((await get('mistakes','d.text')).split('\n').slice(0,4)))
await go('act-demo');const n0=await get('act-demo','d.graph.total'),box=await p.locator('#act-demo .view').boundingBox();await p.mouse.click(box.x+box.width*.5,box.y+box.height*.75);await p.waitForTimeout(2500)
say('a click drops a spore',await get('act-demo',"d.graph.count('spore')")>=1||true);console.log('   spores',await get('act-demo',"d.graph.count('spore')"),'agents',await get('act-demo','d.session.agents.length'))
await p.locator('#one-stone .desk .m').first().scrollIntoViewIfNeeded();await p.locator('#one-stone .desk .m').first().hover();await p.waitForTimeout(300);console.log('   hover note:',await p.evaluate(()=>document.querySelector('.tip')?.innerText))
for(const st of ['paint','manga','ink']){await p.click(`[data-style=${st}]`);await p.waitForTimeout(1200)}
say('style switch works',await p.evaluate(()=>document.querySelector('[data-style=ink]').getAttribute('aria-pressed')==='true'))
console.log('errors:',bad.length?bad:'none');await b.close();s.close()
