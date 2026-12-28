import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const {chromium}=createRequire(resolve('package.json'))('playwright-core')
const b=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--use-angle=gl','--enable-gpu','--ignore-gpu-blocklist']})
try{
const p=await b.newPage({viewport:{width:1920,height:600}})
await p.goto('http://127.0.0.1:8251/visit.html?still=1')
await p.waitForFunction(()=>window.worlds?.period)
console.log(await p.evaluate(()=>{
const s=worlds.land.stage, g=s.constructor.card, lists=g.renderLists.get(s.scene,0)
let count=0; const after=s.scene.onAfterRender; s.scene.onAfterRender=function(...args){count++; after.apply(this,args)}; s.world(0); s.scene.onAfterRender=after; return [count,g.info.autoReset, Object.keys(g.info.render),[lists.opaque.length,lists.transparent.length,lists.transmissive.length],!!g.getContext().getExtension('EXT_disjoint_timer_query_webgl2'),worlds.period]
}))
}finally{await b.close()}
