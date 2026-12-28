import {test} from 'node:test'
import assert from 'node:assert/strict'
import {options, rests, tableNoise, numbers} from '../luma/visit-options.js'
import {Quaternion, Vector3} from '../vendor/three.module.min.js'

test('visit switches isolate the four experiments',()=>{
  assert.deepEqual(options(null),options('base'))
  for(const key of ['motion','noise','reuse','post']){
    assert.deepEqual(Object.entries(options(key)).filter(([,on])=>on),[[key,true]])
  }
  assert.ok(Object.values(options('fast')).every(Boolean))
  assert.ok(Object.values(options('base')).every(on=>!on))
})
test('noise sampler is shared and leaves other functions alone',()=>{
  assert.equal(numbers(),numbers())
  assert.equal(numbers().image.data.length,256*256)
  assert.equal(tableNoise('float hash(vec2 p){return 0.;}'),'float hash(vec2 p){return 0.;}')
  assert.match(tableNoise('float noise(vec2 p){return 0.;}'), /textureLod\(numbers/)
})
test('siblings update together and wake immediately on entering the near band',()=>{
  for(const [z,updates] of [[-10,12],[-20,6],[-30,3],[30,2],[5,12]]){
    const stage={steps:0,held_:{position:new Vector3(),quaternion:new Quaternion()}}
    const up={up:{},self:{at:{x:0,z}}}, a={up}, b={up}
    let actual=0
    for(stage.steps=1;stage.steps<=12;stage.steps++){
      const skipped=rests(stage,a)
      assert.equal(rests(stage,b),skipped)
      if(!skipped) actual++
    }
    assert.equal(actual,updates)
    up.self.at.z=0
    assert.equal(rests(stage,b),false)
  }
})
