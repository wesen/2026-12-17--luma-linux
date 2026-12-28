// From worlds/, pass one or two bundle directories, separated by a comma, then meters.
// Use the page's actual refresh loop and alternate active pages as in test/versus.mjs.
import {open} from '../../../../../../worlds/test/browser.mjs'
import {readFile} from 'node:fs/promises'
const bare=process.argv[2]==='--bare'
const [folders,...stops] = process.argv.slice(bare?3:2)
const bench = await open({width:3840,height:1200}), pages = [], bundle = folders.split(',')
try {
  for (const dir of bundle) {
    const page = pages.length ? await bench.page.context().browser().newPage({viewport:{width:3840,height:1200}}) : bench.page
    pages.push(page)
    page.on('pageerror', e => console.error(e.message))
    const code = await readFile(dir+'/world.js','utf8')
    await page.route('**/build/world.js', r => r.fulfill({contentType:'text/javascript',body:code+'\nwindow.laps=watch;'}))
    await page.route('**/build/*.css', r => r.fulfill({path:dir+'/'+r.request().url().split('/').pop()}))
    await page.addInitScript(() => {
      const raf = requestAnimationFrame.bind(window)
      window.framesSeen = []
      window.requestAnimationFrame = f => {
        if (f.name !== 'refresh') return raf(f)
        if (window.paused) { window.nextFrame=f; return }
        return raf(now=>{
          window.row = {now}
          const a = performance.now()
          f(now)
          row.cpu = performance.now()-a
          framesSeen.push(row)
        })
      }
    })
    await page.goto(bench.url+'web/long.html?still&ws=1&at='+stops[0])
    await page.waitForFunction(()=>window.worlds?.period && worlds.land.stage.ready,null,{timeout:60000})
    console.log('ready',dir,await page.evaluate(bare=>{
      const {land,budget}=worlds, s=land.stage
      budget.pinned=.5; budget.jobs=1; budget.judge=()=>{}
      const wrap=(o,k,n=k)=>{
        const real=o[k]
        o[k]=function(...args) {
          const a=performance.now(), r=real.apply(this,args), key=n==='world'?(args[0]?'right':'left'):n
          row[key]=(row[key]??0)+performance.now()-a
          return r
        }
      }
      if (!bare) {
        for(const k of ['tick','sun','world','sift','present','light','survey'])wrap(s,k)
        wrap(s.scenery,'sift','plants'); wrap(land,'step','story');wrap(land,'spare')
        let when=performance.now(), last=null
        laps.clock={lap(n){const a=performance.now(), was=last; if(last)row['_'+last]=(row['_'+last]??0)+a-when; last=n==='page'?null:n; when=a;return was},tally(){},sifted(){}}
      }
      window.paused=true
      return [worlds.period,framesSeen.length,innerWidth,innerHeight]
    },bare))
    await page.waitForFunction(()=>window.nextFrame)
  }
  const mean=v=>v.reduce((a,b)=>a+b,0)/v.length
  const summary=v=>{v.sort((a,b)=>a-b);return [mean(v),v[v.length>>1],v[Math.floor(v.length*.95)],v.at(-1)].map(x=>+x.toFixed(2))}
  for (const m of stops.map(Number)) {
    const rows=pages.map(()=>[])
    for (let k=0;k<4;k++) for(const i of (k%2?[...pages.keys()].reverse():[...pages.keys()])) {
      const frames = await pages[i].evaluate(async ([m,k])=>{
        const {pilot,land}=worlds
        if (!k && Math.abs(land.moment.meters-m)>1) worlds.enter(worlds.ORDER[0], worlds.spotAt(m))
        const realWalk=pilot.walk
        pilot.walk=function(dt,move,...more){return realWalk.call(this,dt,{...move,ahead:k%2?-1:1},...more)}
        framesSeen.length=0; window.paused=false;requestAnimationFrame(window.nextFrame);window.nextFrame=null
        const start=performance.now()
        await new Promise(done=>requestAnimationFrame(function walk(now){
          if(now-start<2000)return requestAnimationFrame(walk)
          window.paused=true; requestAnimationFrame(()=>done())
        }))
        pilot.walk=realWalk
        return framesSeen.slice(12).map((r,j)=>({...r,gap:framesSeen[j+13]?.now-r.now}))
      },[m,k])
      const turn=frames.filter(r=>r.gap)
      rows[i].push(...turn)
      if (bare) {
        const missed=turn.reduce((n,r)=>n+Math.max(0,Math.round(r.gap*60/1000)-1),0)
        console.log('turn',m,k,i,turn.length,'shown',missed,'missed',+(100*missed/(missed+turn.length)).toFixed(1),'%')
      }
    }
    for(const [i,all] of rows.entries()){
      console.log(m,bundle[i],all.length,'frames',all.filter(r=>r.gap>25).length,'late. mean median p95 max')
      for (const [job,v] of Object.entries({all,step:all.filter(r=>r.tick!=null),sun:all.filter(r=>r.sun!=null),plain:all.filter(r=>r.tick!=null&&r.sun==null),left:all.filter(r=>r.left!=null),right:all.filter(r=>r.right!=null)})) {
        if(!v.length)continue
        const keys=['cpu','story','tick','_rows','_live','_skins','_send','sun','sift','plants','_sieve','present','spare','light','survey']
        console.log(job,v.length,'late',v.filter(r=>r.gap>25).length,keys.filter(k=>v.some(r=>r[k])).map(k=>k+' '+summary(v.map(r=>r[k]??0)).join('/')).join(' '))
      }
    }
  }
} finally { await bench.close() }
process.exit()
