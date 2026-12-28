// Test a world-space rectangle around every live lamp and, separately, a squared distance test.
// Turn the candidate back off for the baseline if it is already in Vast.
import {open} from '../../../../../../worlds/test/browser.mjs'
const stops=process.argv.slice(2).map(Number), b=await open()
try {
  await b.page.evaluate(async stops=>{
    const {spot}=await import('/test/spot.js')
    const one=window.one=await spot('',stops)
    const {stage:s,T}=one, mat=s.surface
    const loop='for(int i=0;i<12;i++){vec3 d=lamps', guard='if(all(greaterThanEqual(vP.xz,lampBox.xy))&&all(lessThanEqual(vP.xz,lampBox.zw)))'
    const original=mat.fragmentShader.replace(guard,'').replace('uniform vec4 lampBox;','')
    if(!original.includes(loop))throw Error('missing lamps')
    s.U.lampBox??={value:new T.Vector4()}
    window.versions={
      base:original,
      box:'uniform vec4 lampBox;\n'+original.replace(loop,guard+loop),
      squared:original.replace('float r=length(d);if(lamps[i].w<=0.||r>4.)continue;', 'if(lamps[i].w<=0.||dot(d,d)>16.)continue;float r=length(d);'),
      none:original.replace(loop,'for(int i=0;i<0;i++){vec3 d=lamps')
    }
    if(new Set(Object.values(versions)).size!==4)throw Error('missing variant')
    window.use=name=>{mat.fragmentShader=versions[name];mat.needsUpdate=true}
  },stops)
  for(const m of stops) console.log(m,await b.page.evaluate(async m=>{
    const {stage:s,R}=one, view={width:1920,height:1200,ipd:.063,x:0,y:0}
    use('base');one.go(m,view,.5);s.light()
    const lit=s.U.lamps.value.filter(v=>v.w>0),x=lit.map(v=>v.x),z=lit.map(v=>v.z), box=s.U.lampBox.value
    // The lamp reaches 4 m. 1 extra mm covers rounding both world coordinates to floats below 4096 m.
    if(lit.length)box.set(Math.min(...x)-4.001,Math.min(...z)-4.001,Math.max(...x)+4.001,Math.max(...z)+4.001)
    else box.set(1,1,-1,-1)
    const stats={},names=Object.keys(versions),{w,h}=s.held_
    let ref
    for(const name of names){
      use(name);s.world(0);s.world(1)
      const data=new Uint8Array(w*h*4)
      R.Stage.card.readRenderTargetPixels(s.pairs[0].sides[1].page,0,0,w,h,data)
      ref??=data
      stats[name]={different:data.reduce((n,v,i)=>n+(v!==ref[i]),0),all:[],scene:[]}
    }
    const q=[],take=async()=>{const [k,read]=q.shift(),t=await read();for(const f of ['all','scene'])if(Number.isFinite(t[f]))stats[k][f].push(t[f])}
    for(let i=0;i<24;i++)for(const name of i%2?names:[...names].reverse()){
      use(name);s.world(0);s.world(1);q.push([name,one.time()]);if(q.length>1)await take()
    }
    while(q.length)await take()
    for(const row of Object.values(stats))for(const f of ['all','scene']){
      const v=row[f].sort((a,b)=>a-b)
      row[f]=[.2,.5].map(p=>+v[Math.floor(p*v.length)].toFixed(2))
    }
    // Positive control. Put a lamp two meters ahead, over the path, for the readbacks only.
    const p=one.head(m,{ahead:2}).position
    s.U.lamps.value[0].set(p.x,p.y,p.z,10)
    box.set(p.x-4.001,p.z-4.001,p.x+4.001,p.z+4.001)
    for(const v of s.U.lamps.value.slice(1))v.w=0
    const control={}
    for(const name of ['base','none','box']){
      use(name);s.world(0);s.world(1)
      const data=new Uint8Array(w*h*4)
      R.Stage.card.readRenderTargetPixels(s.pairs[0].sides[1].page,0,0,w,h,data)
      if(name==='base')ref=data
      control[name]=data.reduce((n,v,i)=>n+(v!==ref[i]),0)
    }
    return JSON.stringify({w,h,lit:lit.length,stats,control})
  },m))
  if(b.wrong.length) throw Error(b.wrong.join('\n'))
}finally{await b.close()}
process.exit()
