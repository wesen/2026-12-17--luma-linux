// Is the valley of every night a good one? Judges the Last Stop, where every night begins and ends, and all ways. For a night that is not good it tries the other shapes, and says which one would be: the table BETTER in valleys.js.
//   node checks/valleys.mjs [first night] [last night] [again]     again: judge the shape that the numbers choose, and not the one of the table
// The Last Stop: the ground under the car is level, the platform is as high as it should be, no slope stands before one's eyes there, and the rails lead into a mountain.
import { atlas } from '../site/lib/atlas.js'
import { gatesAlong } from '../site/lib/footways.js'
import { carOf } from '../site/lib/ride.js'
import { PLATFORM } from '../site/lib/regions/landing.js'
import { BETTER, valleyOf } from '../site/lib/valleys.js'
import { faultsOf } from './inside.mjs'
import { feetOf, linesOf, walks } from './walker.mjs'

const [from = 2, to = 12] = process.argv.slice(2).map(Number).filter(n => n > 0), again = process.argv.includes('again'), SHAPES = ['round', 'crescent', 'ring', 'ridge', 'twins', 'scatter', 'spiral']; let bad = 0
export function judged(given) {
  let world; try { world = atlas(given) } catch (e) { return [`it cannot be laid out: ${String(e.message).split('\n')[0].slice(0, 60)}`] }
  const T = world.tables.height, car = world.wonders.some(w => w.key === 'train') ? carOf(world) : null; if (!car) return ['no train']; const at = (u, v) => { const [x, y, z] = car.on(u, 0, v); return T.at(x, z) - y }, most = (us, vs) => { let m = 0; for (const u of us) for (const v of vs) { const h = at(u, v); if (Math.abs(h) > Math.abs(m)) m = h } return m }, out = []
  const under = most([-8, -5, -2, 1, 4, 7], [-1.5, 0, 1.5]), rise = PLATFORM.y - car.base, board = most([-9, -5, -1, 3, 7, 10].map(u => u), [4.2, 6]) - rise, before = Math.max(...[-6, -2, 2, 6].flatMap(u => [12, 16, 20].map(v => at(u, v))))
  if (Math.abs(under) > .3) out.push(`${under.toFixed(1)} m under the car`); if (Math.abs(board) > .3) out.push(`the platform is ${board.toFixed(1)} m off`); if (before > 2) out.push(`a slope of ${before.toFixed(1)} m before the platform`)
  if (car.mouth === 136 && !(at(140, 0) > .5)) out.push('no mountain for the rails')
  // Where other ways go through the row of red gates, some are missing (footways.js). If it is more than every fifth one, it is no row any more.
  if (world.places.some(p => (p.like ?? p.key) === 'hollow')) { const n = gatesAlong(world).length; if (n < 155) out.push(`only ${n} of 195 gates`) } if (out.length) return out
  const { found } = faultsOf(world); if (found.length === 1 && found[0].long < 1.3 && found[0].what !== 'the ground') return []          // one post that one brushes against is no reason for another valley
  return found.map(q => `${q.what} for ${q.long.toFixed(1)} m at ${q.x.toFixed(0)}, ${q.z.toFixed(0)}`)
}
// Somebody walks along all ways of this valley, there and back. Where does he not get on, or fall?
export function stopsIn(world) { const feet = feetOf(world); return linesOf(world).flatMap(([way, points]) => walks(feet, points).stuck.map(([m, how, x, y, z, high]) => ({ way, how, m: Math.round(m), x: +x.toFixed(1), y: +y.toFixed(1), z: +z.toFixed(1), high: +high.toFixed(1), in: world.region(x, z) }))) }
// Is that a reason for another valley? One thing that one brushes against in one direction is none. Whoever falls, or stands before the same wall on the way there and on the way back, has met a mistake. 0: a good valley.
export function hindered(stops) {
  const name = q => q.way.replace(/, back$/, ''), twice = stops.filter(q => stops.some(o => o !== q && name(o) === name(q) && o.way !== q.way && Math.hypot(o.x - q.x, o.z - q.z) < 6)).length, fell = stops.filter(q => q.how === 'fell').length
  return stops.length <= 1 && !fell ? 0 : stops.length + twice + 2 * fell
}
if (import.meta.filename === process.argv[1]) {
  for (let n = from; n <= to; n++) {
    const given = again && n > 1 ? { seed: n, shape: 'any' } : valleyOf(n), faults = judged(given); if (!faults.length) { console.log(`night ${n}: good${BETTER[n] && !again ? `, as ${BETTER[n]}` : ''}`); continue } bad++
    console.log(`night ${n}: ${faults.slice(0, 3).join('; ')}${faults.length > 3 ? ` and ${faults.length - 3} more` : ''}`); if (n === 1) continue; let found = null; for (const shape of SHAPES.map((_, i) => SHAPES[(n + i) % SHAPES.length])) if (!judged({ seed: n, shape }).length) { found = shape; break } console.log(found ? `     better: ${n}: '${found}'` : '     no shape is good')
  }
  console.log(bad ? `FAIL ${bad} of ${to - from + 1} nights` : `ok   the valleys of ${to - from + 1} nights are good`); process.exit(bad ? 1 : 0)
}
