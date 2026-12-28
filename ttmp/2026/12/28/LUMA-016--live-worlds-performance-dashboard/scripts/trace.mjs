// Run from the repository root with Node's native TypeScript support.
import {Turns} from '../../../../../../worlds/luma/turns.ts'
import {Budget} from '../../../../../../reverie/luma/schedule.ts'
for(const [eyes,jobs,level] of [[2,1,0],[2,1,1],[2,1,2],[2,2,0],[1,1,0],[1,2,0]]){
  const turns=new Turns(eyes)
  turns.level=level
  const next=()=>jobs===2?[turns.next(),turns.next()]:turns.refresh()
  // Two moments are the complete parity cycle. Skip one cycle before counting.
  for(let done=0;done<2;) if(next().includes(eyes===1?'left':'right')) done++
  const trace=Array.from({length:60},next)
  console.log({eyes,jobs,level,trace:trace.slice(0,6).map(j=>j.join('+')),views:trace.flat().filter(j=>j===(eyes===1?'left':'right')).length})
}
const b=new Budget()
for(let i=0;i<4;i++) b.judge(6,1,1000/60,6)
console.log('scale',b.scale,'jobs',b.jobs)
