// The water of the large world that does not lie at the height of the sea: the spring that comes out of the Whorl, the falls, the pools on the terraces, and the stream through the forest.
// Everything in here is data. How it looks is said in torrent.js.
import { hold, lerp, soft, wavy, REACH } from './earth.js'
import { cheapest, calm, evenly } from './atlas.js'
import { onLedge, turnAt, outer, axis, ledge } from './whorl.js'
import { GORGE } from './regions/throat.js'
import { RIVER } from './valley.js'

// Where the spring leaves the shell: a dark mouth in the wall of the second turn, in the northeast.
export const MOUTH = { turn: turnAt(145, 1), wide: 13, high: 16 }

// #region waters
// All running water, as lines of points [x, y, z] with a width. y is the surface. fall: here the water leaves the rock and drops.
// On the first night only one of them is higher than the river: at the closed end of the gorge something comes down from its edge. It is no water (hair), so nobody draws it as water, and one only hears it. The river itself lies as low as all other black water (valley.js).
export function waters(sketch, options) {
  if (sketch.places.chart) return around(sketch, options)
  const [[x, z], [a, b]] = RIVER, l = Math.hypot(a - x, b - z), out = [(a - x) / l, (b - z) / l]
  return { streams: [], falls: [{ key: 'throat', from: [x - 1.5 * out[0], GORGE.high - .6, z - 1.5 * out[1]], to: [x + 2.2 * out[0], 0, z + 2.2 * out[1]], wide: 7.6, main: true, hair: true }] }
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
export { axis }
