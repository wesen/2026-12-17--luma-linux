// Does every district have its one wrong sound (onewrong.js) in every night, and can one hear it from the ways?
//   node checks/sounds.mjs [first night] [last night]
// Goes along all ways, 12 meters at a time, and asks for the sound of the district as if it were due. For the Heap it is enough that a third of the places have it: on level ground no ball comes up the stairs.
import { atlas } from '../site/lib/atlas.js'
import { valleyOf } from '../site/lib/valleys.js'
import { soundsIn } from '../site/lib/world-life.js'
import { breath, OFTEN, SCORES, stroked, strokes, THINGS } from '../site/lib/onewrong.js'
import { stateOf, random } from '../site/lib/core.js'

const [from = 1, to = from] = process.argv.slice(2).map(Number), NEEDS = { whorl: .3, terraces: .5 }; let bad = 0
for (let n = from; n <= to; n++) {
  const world = atlas(valleyOf(n)), places = soundsIn(world), seen = {}, rng = random('sounds'), wrong = []
  for (const w of world.ways.filter(w => w.kind !== 'ride')) { let far = 0; for (let i = 1; i < w.points.length; i++) {
    const [x, y, z] = w.points[i], [a, , b] = w.points[i - 1]; far += Math.hypot(x - a, z - b); if (far < 12) continue; far = 0; const key = world.region(x, z); if (!OFTEN[key] && key !== 'throat') continue; const s = seen[key] ??= { asked: 0, given: 0, near: 1e9, far: 0 }; s.asked++
    const hears = (word, p, loud, reach) => { const d = Math.hypot(p[0] - x, p[1] - y - 1.6, p[2] - z); s.near = Math.min(s.near, d); s.far = Math.max(s.far, d); if (!p.every(Number.isFinite)) wrong.push(`${key}: ${word} is nowhere`); return d < 1.3 * reach && loud > 0 }
    if (key === 'throat') { const S = { u: .2, much: .5 }, q = breath(S, { dt: .1, still: 0, x, y, z, places }); s.given += hears('gorge', q, q[3], 70); continue }
    if (key === 'forest') { const S = {}; strokes(S, { x, z, rng }); S.t = 8; const q = stroked(S, { dt: .01, x, y, z, places }); s.given += hears('teeth', q, q[3], 46); continue }
    const one = SCORES[key]({ places, x, y, z, look: [x - a, 0, z - b], has: 2 }); if (!one) continue; if (!one.list.every(([t, word]) => t < one.long && THINGS[word] || word === 'slide')) wrong.push(`${key}: a word that nobody knows`)
    s.given += one.list.every(([, word, a, b, c, loud = 1]) => hears(word, [a, b, c], loud, THINGS[word] ? stateOf(THINGS[word]()).far : 46))
  } }
  for (const [key, s] of Object.entries(seen)) if (s.given / s.asked < (NEEDS[key] ?? .75)) wrong.push(`${key}: only ${s.given} of ${s.asked} places can hear it`)
  console.log(`night ${n}: ${Object.entries(seen).map(([k, s]) => `${k} ${s.given}/${s.asked} (${s.near.toFixed(0)}-${s.far.toFixed(0)} m)`).join(', ')}`); for (const w of new Set(wrong)) { bad++; console.log('   ', w) }
}
console.log(bad ? `FAIL ${bad}` : 'ok   every district has its sound'); process.exit(bad ? 1 : 0)
