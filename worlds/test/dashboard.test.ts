import {test} from 'node:test'
import assert from 'node:assert/strict'
import {missed,percentile} from '../luma/dashboard.ts'
import {Stopwatch} from '../../reverie/luma/stopwatch.ts'

test('callback gaps round to the closest number of periods, nearest rank preserves outliers',()=>{
  assert.deepEqual([0,10,20,30].map(x=>missed(x,10)),[0,0,1,2])
  assert.equal(missed(99,0),0)
  const times=[...Array(95).fill(10),...Array(4).fill(20),30]
  assert.deepEqual([.5,.95,.99,1].map(p=>percentile(times,p)),[10,10,20,30])
})

test('one GPU job includes all lap segments, delayed and disjoint queries never partially report',()=>{
  const ext={TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2}
  let running=false, created=0, ready=0, freed=0
  const gl={
    QUERY_RESULT_AVAILABLE:3,QUERY_RESULT:4,getExtension:()=>ext,getParameter:()=>false,
    createQuery:()=>++created,deleteQuery:()=>freed++,
    beginQuery(){assert.ok(!running);running=true},
    endQuery(){assert.ok(running);running=false},
    getQueryParameter:(id:number,key:number)=>key===3?id<=ready:id*1e6
  }
  const watch=new Stopwatch(gl as unknown as WebGL2RenderingContext)
  watch.run(()=>{watch.lap('scene');watch.lap('print');watch.lap('scene')},'camera')
  ready=3
  watch.read()
  assert.equal(watch.chip,0)
  assert.equal(freed,0)
  ready=4
  watch.read()
  assert.deepEqual(watch.parts,{camera:[1],scene:[6],print:[3]})
  assert.equal(watch.chip,10)
  assert.throws(()=>watch.run(()=>{throw Error('draw failed')}))
  assert.equal(running,false)
  watch.read(true)
  assert.equal(freed,created)
  assert.equal(watch.chip,0)
})
