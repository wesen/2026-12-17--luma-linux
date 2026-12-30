// What a history has to know about the large island (saga.js), worked out once, so that chapter 27 can tell histories without making the island: the regions, points in the wild, and where the wonders stand.
// node tools/land27.mjs writes site/lib/land27.js. Run it again whenever the land has changed. checks/ch27-past.mjs compares.
import fs from 'node:fs'
import { atlas } from '../site/lib/atlas.js'
import { landOf } from '../site/lib/saga.js'
const world = atlas(), l = landOf(world, { ways: [] }), keys = Object.keys(l.at), cut = (v, k = 1) => Math.round(v * k) / k
const at = Object.fromEntries(keys.map(k => [k, { at: l.at[k].at.map(v => cut(v, 10)), radius: cut(l.at[k].radius, 10), drift: cut(l.at[k].drift, 1e6) }]))
const rows = l.points.map(p => [p.x, p.z, keys.indexOf(p.r), cut(p.y, 10), cut(p.slope, 1000), cut(p.way, 10), cut(p.drift, 100), p.sea])
const wonders = Object.fromEntries(Object.entries(l.wonders).map(([k, w]) => [k, { at: w.at.map(v => cut(v, 10)), region: w.region }]))
fs.writeFileSync('site/lib/land27.js', `// Written by tools/land27.mjs. Do not change it by hand.
const keys = ${JSON.stringify(keys)}, rows = ${JSON.stringify(rows)}
export const land = {
  seed: ${world.seed},
  at: ${JSON.stringify(at)},
  points: rows.map(([x, z, r, y, slope, way, drift, sea]) => ({ x, z, r: keys[r], y, slope, way, drift, sea })),
  wonders: ${JSON.stringify(wonders)},
}
`)
console.log(rows.length, 'points,', fs.statSync('site/lib/land27.js').size, 'bytes')
