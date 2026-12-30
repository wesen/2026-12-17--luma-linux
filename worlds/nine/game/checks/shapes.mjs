// Which shapes of valley are good for a night? Asks every question at once that needs no browser: the station, the gates and what stands in the way (valleys.mjs, inside.mjs), whether one gets on everywhere (walker.mjs), and whether one gets to every free place (freeplaces.mjs).
//   node checks/shapes.mjs <night> ...          the best one goes into BETTER in site/lib/valleys.js. The one it has now is marked with a star.
import { atlas } from '../site/lib/atlas.js'
import { BETTER, valleyOf } from '../site/lib/valleys.js'
import { faultsOf } from './inside.mjs'
import { hindered, judged, stopsIn } from './valleys.mjs'
import { night } from './freeplaces.mjs'

const SHAPES = ['round', 'crescent', 'ring', 'ridge', 'twins', 'scatter', 'spiral']
for (const n of process.argv.slice(2).map(Number).filter(n => n > 1)) for (const shape of SHAPES) {
  const given = { seed: n, shape }, out = judged(given); if (!out.length) { const world = atlas(given), stops = stopsIn(world), bad = hindered(stops), { found } = faultsOf(world); if (bad) out.push(`one gets stuck (${stops.slice(0, 2).map(q => `${q.way} at ${q.x}, ${q.z}`).join('; ')})`); if (found.length) out.push(`in the way: ${found.slice(0, 2).map(q => `${q.what.split('/').slice(-2).join('/')} for ${q.long.toFixed(1)} m`).join('; ')}`); const { faults: far, places } = night(given); if (far.length) out.push(`free places: ${far.slice(0, 2).join('; ')}`); if (!out.length) out.push(`good, ${places ?? ''} districts`) }
  console.log(`night ${n} ${shape}${(BETTER[n] ?? valleyOf(n).shape) === shape ? ' *' : ''}: ${out.slice(0, 3).join(' | ')}`)
}
