// From worlds/. Swap only Scenery.sift, hold the same pose for each version in a round.
// Compare all submitted instance bytes, including the placements of glass and beams.
import {open} from '../../../../../../worlds/test/browser.mjs'
import {execFileSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
const pair=process.argv[2]==='--pair', stops=process.argv.slice(pair?3:2).map(Number), bench=await open()
try {
  const base=execFileSync('git',['show','2963983:worlds/luma/vast.js'],{encoding:'utf8'})
  const variants={
    base,
    planes:base.replace(', d = Math.hypot(x - spot.x, z - spot.z); if (d > one.seen) continue','; if (one.seen < 0) continue')
      .replace('if (!out) lists[','if (out) continue; const d = Math.hypot(x - spot.x, z - spot.z); if (d > one.seen) continue; lists['),
    sqrt:base.replace('d = Math.hypot(x - spot.x, z - spot.z)','dx = x - spot.x, dz = z - spot.z, d = Math.sqrt(dx * dx + dz * dz)'),
    reuse:base.replace('const { iA, iB, iC, iRise } = mesh.geometry.attributes',
      'if (list.length !== mesh.placed?.length || list.some((o,i) => o !== mesh.placed[i] || !o.rise[2] && !o.fixed)) { mesh.placed = list; const { iA, iB, iC, iRise } = mesh.geometry.attributes')
      .replace('mesh.geometry.instanceCount = list.length;', 'mesh.geometry.instanceCount = list.length; }'),
  }
  const current=await readFile('luma/vast.js','utf8')
  if (pair) {delete variants.planes;delete variants.sqrt;delete variants.reuse;variants.current=current}
  for(const [name,body] of Object.entries(variants)) await bench.page.route('**/luma/'+name+'-vast.js',r=>r.fulfill({body,contentType:'text/javascript'}))
  await bench.page.evaluate(async ([names,stops])=>{
    const {spot}=await import('/test/spot.js')
    window.one=await spot('',stops)
    window.versions=[]
    for(const name of names)versions.push([name,(await import('/luma/'+name+'-vast.js')).Scenery.prototype.sift])
  },[Object.keys(variants),stops])
  for(const meters of stops) console.log(meters,await bench.page.evaluate(async ([m,pair])=>{
    const {stage:s,gl}=one, c=s.scenery, view={width:1920,height:1200,ipd:.063,x:0,y:0}
    one.go(m,view,.5)
    const stats={}, queue=[], receive=async()=>{const [row,query]=queue.shift(); row.gpu=(await query()).all}
    const collect=()=>c.had.eye.meshes.flatMap(mesh=>{
      const g=mesh.geometry
      return [mesh.id,g.instanceCount,...['iA','iB','iC','iRise'].flatMap(n=>Array.from(g.attributes[n].array.subarray(0,4*g.instanceCount)))]
    })
    let uploads=0
    const sub=gl.bufferSubData.bind(gl)
    gl.bufferSubData=(...args)=>{uploads++;sub(...args)}
    for(let r=-4;r<32;r++){
      s.hold(one.head(m,{ahead:r*.07}),view,.5)
      // For the confirmation run, pay the cost of changing the animal buffers before either version.
      // Leave the remembered lists in the new method untouched until its turn.
      if(pair){c.sift=versions[0][1];s.world(0);s.world(1)}
      let expected
      for(const [name,fn] of r%2?versions:[...versions].reverse()){
        let inside=0
        c.sift=function(...args){const a=performance.now(),v=fn.apply(this,args); inside+=performance.now()-a;return v}
        // Recompute for the left eye, allow the normal cache hit on the right.
        c.news++;uploads=0
        const start=performance.now(), query=one.time(()=>s.world(0)), row={cpu:performance.now()-start,sift:inside,uploads}
        s.world(1)
        queue.push([row,query])
        if(queue.length>1)await receive()
        const got=collect()
        if(expected && (expected.length!==got.length||expected.some((v,i)=>v!==got[i])))throw Error('different instances at '+m+' '+r+' '+name)
        expected=got
        if(r>=0)(stats[name]??=[]).push(row)
      }
    }
    while(queue.length)await receive()
    gl.bufferSubData=sub
    const result={plants:c.count}
    for(const [k,list] of Object.entries(stats)){
      result[k]={}
      for(const f of ['cpu','sift','uploads','gpu']){
        const v=list.map(r=>r[f]).sort((a,b)=>a-b)
        result[k][f]=[.2,.5,.95].map(p=>+v[Math.floor(v.length*p)].toFixed(2))
      }
    }
    return JSON.stringify(result)
  },[meters,pair]))
  if (bench.wrong.length)throw Error(bench.wrong.join('\n'))
} finally {await bench.close()}
process.exit()
