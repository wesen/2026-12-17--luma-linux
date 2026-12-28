// Node 24 from repository root. Terrain-only experiment, not the renderer.
import {Heights,CHAPTERS,MIDDLES,LENGTH,wayAt,toWay,wideAt} from '../../../../../../worlds/luma/valley.js'
const h=new Heights()
// The start camera and landmark in book/lib/bareplaces.js, minimum height in roles.js.
const span=Math.hypot(-4.6-.5,72-(-55)), height=18, eyes=1.65
// Heights.at is affine in each unit triangle. Test the crossings of all three edge families.
function minimum(a,b) {
  const ts=[0,1]
  for(const [u,v] of [[a.x,b.x],[a.z,b.z],[a.x+a.z,b.x+b.z]]){
    for(let k=Math.floor(Math.min(u,v))+1;k<Math.max(u,v);k++) ts.push((k-u)/(v-u))
  }
  let clearance=Infinity
  for(const t of ts){
    const x=a.x+t*(b.x-a.x),z=a.z+t*(b.z-a.z)
    clearance=Math.min(clearance,a.y+t*(b.y-a.y)-h.at(x,z))
  }
  return clearance
}
function test(m,along){
  const a=wayAt(m),b=along?wayAt(m+span):{x:a.x+5.1,z:a.z-127}
  const w=toWay(b.x,b.z)
  a.y=h.at(a.x,a.z)+eyes
  b.y=h.at(b.x,b.z)+height
  const top=minimum(a,b),mid=minimum(a,{...b,y:b.y-height/2})
  return {inWidth:w.far<=wideAt(w.part),top:top>0,mid:mid>0,midClearance:+mid.toFixed(2)}
}
const observations=[]
for(const [i,m] of MIDDLES.entries()) if(m+span<=LENGTH) observations.push({id:CHAPTERS[i].id,m,translated:test(m,false),route:test(m,true)})
console.log(JSON.stringify({span,height,eyes,observations},null,2))
for(const method of ['translated','route']) console.log(method,...['inWidth','top','mid'].map(key=>key+'='+observations.filter(o=>o[method][key]).length))
