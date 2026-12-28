// Can one get there on foot? Walks in steps of 10 cm between places, held by the limits of the walk (without trunks and stones). From worlds/:
//   node studio/stroll.mjs                               the walks through First Light
//   node studio/stroll.mjs "172,0 180,24 194,27" ...     your own: places as meters along the way, comma, meters to the right
import './help.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const {beyond, planned, spotOf} = await import(pathToFileURL(resolve('luma/valley.js'))), DEEP = .55
const hold = (x, z) => {
  for (let i = 0; i < 12; i++) { const out = beyond(x, z, 5); if (out <= 0) break; const a = beyond(x + .1, z, 5) - beyond(x - .1, z, 5), b = beyond(x, z + .1, 5) - beyond(x, z - .1, 5), l = Math.hypot(a, b) || 1; x -= out * a / l; z -= out * b / l }
  for (let i = 0; i < 60 && planned(x, z) < -DEEP; i++) { const a = planned(x + .05, z) - planned(x - .05, z), b = planned(x, z + .05) - planned(x, z - .05), l = Math.hypot(a, b) || 1; x += .05 * a / l; z += .05 * b / l }
  return [x, z]
}
const own = process.argv.slice(2).map(w => [w, ...w.trim().split(/\s+/).map(p => p.split(',').map(Number))]), strolls = own.length ? own : [['to the edge of the small pool', [128, 0], [136, -1.6]], ['to the pond', [184, 0], [190, 5.5]], ['round the pond to the house', [168, 2], [180, 24], [194, 27]], ['from the house to the tree', [194, 27], [206, 27], [212, 19]], ['into the side gorge', [234, 0], [248, -14], [262, -26], [276, -38]], ['against a wall', [112, 0], [112, 12]], ['out to the pasture', [280, 0], [300, 10], [330, 20]]]
for (const [name, ...stops] of strolls) {
  let [x, z] = spotOf(...stops[0]), biggest = 0, steepest = 0, n = 0, left = 0
  for (const s of stops.slice(1)) { const [a, b] = spotOf(...s); for (let k = 0; k < 900; k++) { const d = Math.hypot(a - x, b - z); left = d; if (d < .12) break; const [X, Z] = hold(x + .1 * (a - x) / d, z + .1 * (b - z) / d), far = Math.hypot(X - x, Z - z); if (far < .004) break; biggest = Math.max(biggest, far); steepest = Math.max(steepest, Math.abs(planned(X, Z) - planned(x, z)) / Math.max(.05, far)); x = X; z = Z; n++ } }
  console.log(name.padEnd(32), left < .2 ? 'arrives' : `stops ${left.toFixed(1)} m before`, `after ${(n / 10).toFixed(0)} m, largest step ${(100 * biggest).toFixed(0)} cm, steepest ${(steepest * 100).toFixed(0)}%`)
}
