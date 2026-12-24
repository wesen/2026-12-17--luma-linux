// Check real Scenery.sift with one instance per group. No renderer or browser needed.
import assert from 'node:assert/strict'
import {Scenery} from '../../../../../../worlds/luma/vast.js'
import * as T from '../../../../../../worlds/vendor/three.module.min.js'
const c=new Scenery({copies:new T.Group()},{}), camera=new T.PerspectiveCamera()
const body={g:new T.BufferGeometry(),triangles:1,kind:'surface',inks:new Map([['green',{}]])}
body.g.setIndex([0,1,2])
const v={name:'plant',i:0,forms:[0,1,2].map(()=>({bodies:[body]}))}
const plant=(x,rise)=>c.put(null,v,'green',[1,0,0,x,0,1,0,0,0,0,1,0],1,[x,0,rise,1],0)
const a=plant(1,10),b=plant(2,10)
const see=(name='eye')=>{
  c.news++
  c.sift(camera,name,[],camera.position)
  return c.had[name].meshes.find(m=>m.geometry.instanceCount===2)?.geometry.attributes.iA
}
const eye=see(), first=eye.version, sun=see('sun')
assert.deepEqual([eye.getW(0),eye.getW(1)],[1,2])
assert.equal(see().version,first)
assert.notEqual(eye,sun)
a.look.list.reverse()
assert.deepEqual([see().getW(0),eye.getW(1)],[2,1])
assert.equal(sun.getW(0),1)
assert.equal(see('sun').getW(0),2)
a.seen=-1
assert.equal(see(),undefined)
a.seen=10
assert.equal(see().getW(1),1)
// Like the hill and swarm, a moving copy has no rise distance and no fixed landmark.
b.rise[2]=0
b.m[3]=b.x=3
assert.equal(see().getW(0),3)
b.m[3]=b.x=4
assert.equal(see().getW(0),4)
console.log('unchanged, reordered, hidden, visible again, sun and moving rows passed')
