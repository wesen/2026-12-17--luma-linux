// Measure complete ticks. One block is a full cycle of TwoEyes.rests (periods 1, 2, 4, 6).
import {open} from '../../../../../../worlds/test/browser.mjs'
import {execFileSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
const stops=process.argv.slice(2).map(Number), b=await open()
try {
  const before=execFileSync('git',['show','2963983:worlds/lib/stage.js'],{encoding:'utf8'})
  const after=await readFile('lib/stage.js','utf8')
  for(const [name,body] of Object.entries({before,after}))await b.page.route('**/lib/'+name+'-stage.js',r=>r.fulfill({contentType:'text/javascript',body}))
  await b.page.evaluate(async stops=>{
    const {spot}=await import('/test/spot.js')
    window.one=await spot('',stops)
    window.old=(await import('/lib/before-stage.js')).Stage.prototype
    window.newer=(await import('/lib/after-stage.js')).Stage.prototype
  },stops)
  for(const m of stops)console.log(m,await b.page.evaluate(m=>{
    const {R,stage:s,watch}=one, proto=R.Stage.prototype
    one.go(m,{width:1920,height:1200,ipd:.063,x:0,y:0},.5)
    const stats={}, versions={before:[old,old],multiply:[newer,old],write:[old,newer],both:[newer,newer]}
    const saved={tick:proto.tick,rewrite:proto.rewrite}, pointer={at:{x:99,y:0,z:99},on:false}
    let at,rows,t=2.1
    watch.clock={lap(name){if(name==='rows')at=performance.now();if(name==='skins')rows+=performance.now()-at},tally(){},sifted(){}}
    for(let i=-2;i<8;i++)for(const key of i%2?Object.keys(versions):Object.keys(versions).reverse()){
      const [a,b]=versions[key];proto.tick=a.tick;proto.rewrite=b.rewrite
      for(let j=0;j<12;j++){
        rows=0
        const start=performance.now()
        s.tick(t+=.05,.05,pointer)
        const tick=performance.now()-start
        if(i>=0)(stats[key]??=[]).push({tick,rows})
      }
    }
    Object.assign(proto,saved);watch.clock=null
    const result={}
    for(const [key,samples] of Object.entries(stats)){
      result[key]={}
      for(const f of ['tick','rows']){
        const a=samples.map(q=>q[f]).sort((a,b)=>a-b)
        result[key][f]=[.5,.95].map(p=>+a[Math.floor(a.length*p)].toFixed(2))
      }
    }
    return JSON.stringify(result)
  },m))
  if(b.wrong.length)throw Error(b.wrong.join('\n'))
} finally {await b.close()}
process.exit()
