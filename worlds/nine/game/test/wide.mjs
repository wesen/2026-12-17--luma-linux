import {serve,open} from './shot.mjs'
const {s,url}=await serve(),b=await open()
for(const w of [720,390]){const p=await b.newPage({viewport:{width:w,height:800}});await p.goto(url+'/site/index.html');await p.waitForTimeout(2500)
console.log(w,await p.evaluate(()=>{const W=innerWidth,out=[];for(const e of document.querySelectorAll('body *')){const r=e.getBoundingClientRect();if(r.right>W+2&&r.width>0){let a=e.parentElement,hid=false;while(a&&a!==document.body){const o=getComputedStyle(a).overflowX;if(o!=='visible'){hid=true;break}a=a.parentElement}if(!hid)out.push(e.tagName+'.'+e.className+'#'+(e.id||e.parentElement.id)+' '+Math.round(r.right))}}return JSON.stringify(out.slice(0,8))+' scrollW '+document.documentElement.scrollWidth}));await p.close()}
await b.close();s.close()
