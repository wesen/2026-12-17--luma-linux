// Run from the repository root. Uses the project's existing loopback browser harness.
import {open} from '../../../../../../worlds/test/browser.mjs'
import assert from 'node:assert/strict'
const b=await open()
try {
  const result=await b.page.evaluate(async()=>{
    const root='/web/build/visits/book/lib/'
    await import(root+'even.js')
    const R=await import(root+'reverie.js')
    await R.compiler()
    const {understorey}=await import(root+'understorey.js')
    const local=await import('/lib/reverie.js')
    await local.compiler()
    const {Heights,wayAt,LENGTH,CHAPTERS}=await import('/luma/valley.js')
    const {Vast,LAYERS}=await import('/luma/vast.js')
    const t=performance.now(), place=R.bare.valley({seed:7}), spots=place.spots
    const planMs=performance.now()-t
    const report={planMs,spots:spots.length,unique:new Set(spots.map(q=>q.id)).size,LENGTH,regions:CHAPTERS.length,kits:{}}
    for(const kit of [R.tin.or(R.reed),understorey]) {
      const start=performance.now(), who=place.in(kit).who
      const ms=performance.now()-start
      const rows=who.filter(q=>!q.fill).map(({id,role,x,y,z,turn,name,from})=>({id,role,x,y,z,turn,name,from}))
      const h=new Heights(), a=wayAt(LENGTH/2), side=LAYERS.middle.side
      const cells=new Map()
      for (const row of rows) {
        const x=a.x+row.x,z=a.z+row.z,key=Math.floor(x/side)+','+Math.floor(z/side)
        if(!cells.has(key)) cells.set(key,[])
        cells.get(key).push({id:row.id,x,y:h.at(x,z),z})
      }
      const assemble=order=>order.flatMap(k=>cells.get(k)).sort((a,b)=>a.id.localeCompare(b.id))
      const keys=[...cells.keys()], forward=assemble(keys)
      const sample=who.find(q=>q.role==='lamp')
      const donor=sample.asset()
      R.compile(donor,{seed:7,ground:0})
      let direct
      try {local.compile(donor,{seed:7,ground:0});direct='compiled'} catch(e){direct=e.message.slice(0,180)}
      report.kits[kit.name]={ms,total:who.length,explicit:rows.length,unique:new Set(rows.map(r=>r.id)).size,
        cells:keys.length,finite:forward.every(o=>Number.isFinite(o.y)),reversed:JSON.stringify(forward)===JSON.stringify(assemble([...keys].reverse())),
        sample:rows.find(q=>q.role==='lamp'),direct,bytes:new TextEncoder().encode(JSON.stringify(rows)).length}
    }
    // Exercise local representation and cell ownership with one local lamp per lamp role.
    const {KINDS}=await import('/luma/cast.js')
    const stage=new Vast(local.place('Spore Reach'),{kinds:{lamp:KINDS.lamp},table:{}})
    const s=stage.scenery
    for(const _ of s.prepare()) {}
    s.settle()
    const v=s.prepared.get('lamp')[0],at=wayAt(LENGTH/2), {side,far}=LAYERS.middle
    const lamps=spots.filter(q=>q.role==='lamp')
    const cycle=rows=>{
      const records=[]
      for (const q of rows){
        const x=at.x+q.x,z=at.z+q.z,y=stage.heights.at(x,z)
        const i=Math.floor(x/side),j=Math.floor(z/side),key='middle,'+i+','+j
        if(!s.cells.has(key))s.cells.set(key,{i,j,layer:'middle',own:[]})
        const t=q.turn*Math.PI/180,c=Math.cos(t),a=Math.sin(t)
        const copy=s.put(s.cells.get(key),v,'Spore Reach',[c,0,a,x,0,1,0,y,-a,0,c,z],v.radius,[x,z,far+6,v.high+.3],KINDS.lamp.solid)
        records.push([q.id,copy.m])
      }
      const loaded=s.count,cells=s.cells.size
      const solid=records.filter(([,m])=>[...s.solid(m[3],m[11])].some(([x,z])=>x===m[3]&&z===m[11])).length
      for(const [key,cell] of s.cells) s.drop(key,cell)
      return {loaded,cells,solid,afterDrop:s.count,remaining:[...s.looks.values()].reduce((n,l)=>n+l.list.length,0),records:records.sort()}
    }
    const {records,...counts}=cycle(lamps)
    report.lamps={...counts,same:JSON.stringify(records)===JSON.stringify(cycle([...lamps].reverse()).records)}
    return report
  })
  console.log(JSON.stringify(result,null,2))
  assert.ok(result.lamps.same && result.lamps.loaded>0 && result.lamps.loaded===result.lamps.solid)
  assert.equal(result.lamps.remaining,0)
  assert.deepEqual(b.wrong,[])
}finally{await b.close()}
