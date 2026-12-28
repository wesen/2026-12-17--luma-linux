// The water of the large world that does not lie at the height of the sea: the spring that comes out of the Whorl, the falls, the pools on the terraces, and the stream through the forest.
// Everything in here is data. How it looks is said in torrent.js.
import { hold, lerp, soft, wavy, REACH } from './earth.js'
import { cheapest, calm, evenly } from './atlas.js'
import { onLedge, turnAt, outer, axis, ledge } from './whorl.js'
import { STEP } from './regions/terraces.js'

// Where the spring leaves the shell: a dark mouth in the wall of the second turn, in the northeast.
export const MOUTH = { turn: turnAt(145, 1), wide: 13, high: 16 }

// #region waters
// All running water, as lines of points [x, y, z] with a width. y is the surface. fall: here the water leaves the rock and drops.
export function waters(sketch, options) {
  if (sketch.places.chart) return around(sketch, options); const { places, base, height: H } = sketch, { seed, water } = options, of = key => places.find(p => p.key === key), throat = of('throat'), high = Math.max(.7, 1 + .12 * water)
  const land = (x, z) => base(x, z).y, streams = [], falls = []
  // Over the ledge below the mouth, and over its lip down to the ridge.
  const t = MOUTH.turn - 1, lip = onLedge(t, 1.09), y0 = ledge(t)
  streams.push({ key: 'spring', points: [onLedge(t, -.12, 1.6), onLedge(t, .08, .3), onLedge(t, .5, .12), onLedge(t, 1.02, .1), lip], wide: 3.6 * high })
  const neck = throat.neck, ridge = Array.from({ length: Math.floor(neck.long / 3) + 1 }, (_, i) => neck.at(3 * i)).filter(([x, z]) => Math.hypot(x, z) > outer(t) + 14)
  const level = ([x, z], i, n) => land(x, z) + .42 - .012 * i
  const parting = ridge.findIndex(([, , ], i) => ridge[i][1] < -97), upper = ridge.slice(0, parting + 1), basin = [ridge[0][0] - .4, land(ridge[0][0], ridge[0][1]) + .5, ridge[0][1] + 1]
  falls.push({ key: 'lip', from: lip, to: [lerp(lip[0], basin[0], .75), basin[1], lerp(lip[2], basin[2], .75)], wide: 4.2 * high })
  const flat = (list, from) => { let y = from; return list.map(([x, z], i) => { y = Math.min(y - .008, land(x, z) + .45); return [x, y, z] }) }
  const ridgeLine = flat(upper.map(p => [p[0], p[1]]), basin[1]), fork = ridgeLine.at(-1)
  streams.push({ key: 'ridge', points: ridgeLine, wide: 4.4 * high })
  // One arm goes to the edge of the gorge, and there it falls: a little forwards, so that one can pass behind it.
  const [gx, gz] = throat.gorge.at(0), brink = evenly(calm(evenly([[fork[0], fork[2]], [24, -101], [14, -100.4], [gx + 2.4, gz + 16.4], [gx + .2, gz + 13.4], [gx, gz + 7]], 1), 3), 1), edge = brink.findIndex(([x, z], i) => i > 5 && land(x, z) < fork[1] - 2.4), west = flat(brink.slice(0, edge < 0 ? undefined : edge), fork[1]), lipAt = west.at(-1)
  const last = [lipAt[0] - .1, lipAt[1] - .06, lipAt[2] - 1.1]; west.push(last)
  streams.push({ key: 'brink', points: west, wide: 4.2 * high })
  falls.push({ key: 'throat', from: last, to: [last[0] - .3, 0, last[2] - 4.6], wide: 7.6 * high, main: true })
  // The other one feeds whatever lies in the northeast. There it is the terraces, and at their foot the water gathers again.
  const east = places.find(p => p.slot === 'northeast'), spring = east.spring ? east.place(...east.spring) : east.place(30, -20)
  const arm = flat(evenly(calm(evenly([[fork[0], fork[2]], [lerp(fork[0], spring[0], .4), lerp(fork[2], spring[1], .4) - 2], [lerp(fork[0], spring[0], .75) + 2, lerp(fork[2], spring[1], .75)], spring], 2), 5), 2), fork[1])
  streams.push({ key: 'arm', points: arm, wide: 2.8 * high })
  const foot = east.place(-50, -8), end = places.find(p => p.slot === 'southeast'), goal = end.place(16, -20)
  const { n, cell, v } = H, cost = (q, rise) => { const x = H.x(q % n), z = H.z(Math.floor(q / n)); return 1 + 14 * Math.max(0, rise) + .22 * Math.max(0, v[q]) + 2.2 * hold(.5 + wavy(x, z, 15, seed + 71)) }
  const start = east.key === 'terraces' ? foot : [arm.at(-1)[0], arm.at(-1)[2]], via = places.find(p => p.slot === 'east'), stops = [start, ...(via.brook ?? []).map(([u, v]) => via.place(u, v)), goal]          // a region may say where a brook shall run
  const line = evenly(calm(stops.slice(1).flatMap((q, i) => cheapest(H, stops[i], q, cost, 40).slice(i ? 1 : 0)), 8), 2)
  // Its bed goes down and never up. Where the land falls quickly, it takes a step.
  let y = land(...start) - .2; const bed = line.map(([x, z]) => { const l = land(x, z) - .35; if (l < y - .55) y = l; else y = Math.max(Math.min(y, y - .012), .04); return [x, Math.max(.04, y), z] })
  streams.push({ key: 'dark', points: bed, wide: 2.6 * high })
  for (let i = 1; i < bed.length; i++) if (bed[i - 1][1] - bed[i][1] > .5) falls.push({ key: 'step', from: bed[i - 1], to: [lerp(bed[i - 1][0], bed[i][0], .8), bed[i][1], lerp(bed[i - 1][2], bed[i][2], .8)], wide: 2.4 * high })
  return { streams, falls }
}
// #endregion

// #region around
// On another island (seated.js) the spring comes out of the same mouth and falls over the same lip. From there it looks for the points that the plan has given it, always by the cheapest way down, until it is in the sea.
function around(sketch, { seed, water }) {
  const { places, base, height: H, shell } = sketch, { chart } = places, high = Math.max(.7, 1 + .12 * water), land = (x, z) => shell(x, z) ?? base(x, z).y, t = MOUTH.turn - 1, lip = onLedge(t, 1.09), streams = [], falls = []
  streams.push({ key: 'spring', points: [onLedge(t, -.12, 1.6), onLedge(t, .08, .3), onLedge(t, .5, .12), onLedge(t, 1.02, .1), lip], wide: 3.6 * high })
  const l = Math.hypot(lip[0], lip[2]), out = [lip[0] / l, lip[2] / l], foot = [lip[0] + 3.4 * out[0], lip[2] + 3.4 * out[1]], y0 = Math.max(water + .1, land(...foot) + .3)
  falls.push({ key: 'lip', from: lip, to: [lerp(lip[0], foot[0], .75), y0, lerp(lip[2], foot[1], .75)], wide: 4.2 * high, main: true })
  const { n, v } = H, cost = (q, rise) => { const x = H.x(q % n), z = H.z(Math.floor(q / n)); return 1 + 14 * Math.max(0, rise) + .22 * Math.max(0, v[q] - water) + 2.2 * hold(.5 + wavy(x, z, 15, seed + 71)) + (x * x + z * z < 3300 ? 40 : 0) }
  const line = chart.spring.line.filter(([x, z]) => x * x + z * z > 3900), stops = [foot, ...line]; if (stops.length < 2) stops.push(out.map(q => q * 120))
  const way = evenly(calm(stops.slice(1).flatMap((q, i) => cheapest(H, stops[i], q, cost, 60).slice(i ? 1 : 0)), 8), 2)
  // Its bed goes down and never up. Where the land falls quickly, it takes a step, and where the sea begins, it ends.
  let y = y0; const bed = []; for (const [x, z] of way) { const q = land(x, z) - .35; if (q < y - .55) y = q; else y = Math.min(y - .012, Math.max(q, y - .3)); if (y < water + .04 && bed.length > 3) { bed.push([x, water + .04, z]); if (bed.length > 6 && land(x, z) < water - .8) break; y = Math.max(y, water + .04); continue } bed.push([x, Math.max(water + .04, y), z]) }
  streams.push({ key: 'dark', points: bed, wide: 2.6 * high }); for (let i = 1; i < bed.length; i++) if (bed[i - 1][1] - bed[i][1] > .5) falls.push({ key: 'step', from: bed[i - 1], to: [lerp(bed[i - 1][0], bed[i][0], .8), bed[i][1], lerp(bed[i - 1][2], bed[i][2], .8)], wide: 2.4 * high })
  return { streams, falls }
}
// #endregion

// #region cut
// The bed of a stream, cut into a table of heights, and how wet the ground beside it is.
export function cutBeds(H, W, streams) {
  const { n, cell, v } = H
  for (const { points, wide } of streams) for (const [x, y, z] of evenly(points, cell)) {
    const reach = wide / 2 + 5, i0 = Math.max(0, Math.floor(H.col(x - reach))), i1 = Math.min(n - 1, Math.ceil(H.col(x + reach))), j0 = Math.max(0, Math.floor(H.row(z - reach))), j1 = Math.min(n - 1, Math.ceil(H.row(z + reach)))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot(H.x(i) - x, H.z(j) - z), q = j * n + i; if (d > reach || v[q] > y + 9) continue          // whatever stands so high above the water is not a bank
      const most = y - .5 * (1 - Math.min(1, (d / (wide / 2 + .3)) ** 2)) + 1.1 * Math.max(0, d - wide / 2 - .2)          // a hollow, and banks that rise from its edge
      if (d < wide / 2 + 3 && v[q] > most) v[q] = most
      if (d < wide / 2 + 1.2 && v[q] < y + .12 && d > wide / 2 - .2) v[q] = Math.max(v[q], y + .12)                       // the water does not run away over the side
      if (W) W.v[q] = Math.max(W.v[q], .58 * soft(reach, wide / 2, d))
    }
  }
}
// #endregion
export { STEP, axis }
