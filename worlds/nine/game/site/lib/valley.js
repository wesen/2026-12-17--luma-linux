// The valley of the first night, composed by hand, in meters of the world: x to the east, z to the south. The Heap stands in its middle, on ground between two arms of a river. The eastern arm has water in it and feeds the fields, the western one has been dry for a long time.
//   valleyOf(seed)     (y, x, z, inside) => y      what every district has in common: the slopes around, the river, its dry arm, and the bed of the railway
//   course(points)     a line that knows its own width: (x, z) => { far, gone, side, wide }, and .at(gone) => [x, z]
//   RIVER, DRY, RAIL   where they run, for whoever builds a bridge, a tunnel or a bank
//   axisOf(place), damOf(place)   the straight wall from the halt to the Heap, on every night
//   slopes(seed), rimOf(chart)   the same slopes around the land of any other night. Those are laid out by a plan (layout.js, settled.js), with lakes between the districts
import { hold, lerp, soft, track, wavy, TAU } from './earth.js'
import { fieldLand } from './paddies.js'

// #region lines
// [x, z, half of its width]. The river comes over the edge at the northern end of the gorge, becomes a small lake below the Village, turns around the Heap in the east, and ends in the fields.
export const RIVER = [[3, -210, 4.5], [-3.5, -190, 3.4], [3.5, -166, 3.2], [-3, -140, 3.2], [0, -118, 3.4], [13, -108, 4.4], [31, -97, 6], [49, -73, 14], [64, -51, 8.5], [73, -30, 5.4], [76, -6, 5.2], [73, 18, 5], [66, 42, 4.6], [58, 62, 5.5]]
// The old bed: out of a side valley between the School and the hillside, along the foot of the Heap, and wider and wider to the southwest.
export const DRY = [[-205, -74, 4], [-168, -63, 5], [-132, -54, 5.5], [-102, -38, 6], [-85, -12, 6.5], [-80, 18, 7], [-84, 48, 9], [-92, 78, 16], [-98, 104, 26], [-104, 132, 28], [-112, 158, 22]]
// FLAT: where the fields lie, from corner to corner, and FEN: the point from which they are measured (the middle of their district).
// The railway: one track, straight from the tunnel in the west to the tunnel in the east. y: how high its bed lies.
export const FLAT = [-45, 67, 134, 149], FEN = [50, 104]
// In the west it leaves its bed (west) and goes over the dry river on a low bridge, to a tunnel in the mountain behind it (gone).
export const RAIL = { z: 171, y: 2.5, half: 3, west: -92, east: 97, gone: -138.6 }
// #endregion

// #region course
export const course = (points, closer = 6) => {
  const line = track(points.map(([x, z]) => [x, z]), closer), at = points.map(([x, z]) => line(x, z).gone), wide = points.map(p => p[2] ?? 4), xs = points.map(p => p[0]), zs = points.map(p => p[1]), box = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], none = { far: 1e9, gone: 0, side: 0, wide: 0 }, out = { ...none }
  const ask = (x, z, reach = 60) => {
    if (x < box[0] - reach || z < box[1] - reach || x > box[2] + reach || z > box[3] + reach) return none; const q = line(x, z); out.far = q.far; out.gone = q.gone; out.side = q.side
    let i = 1; while (i < at.length - 1 && at[i] < q.gone) i++; out.wide = lerp(wide[i - 1], wide[i], hold((q.gone - at[i - 1]) / Math.max(1e-6, at[i] - at[i - 1]))); return out
  }
  return Object.assign(ask, { long: line.long, at: line.at })
}
// #endregion

// #region axis
// The wide wall of earth that goes straight from the halt to the Heap. On the first night it is one of the walls of the fields (paddies.js). On all others it goes through whatever lies between them, and mostly that is a lake.
// place: the district of the halt. Gives { from, to, long, at(meters) => [x, z] }.
export const axisOf = place => { const from = place.place(-2, -10), l = Math.hypot(...from), at = s => from.map(v => v * (l - s) / l); return { from, to: at(l - 65), long: l - 65, at } }
export const DAM = { half: 1.7, y: .8 }
// So many meters after its beginning somebody stands in the middle of it and waits (waiting.js). waysPast(s): so far to the side the way over the wall runs there.
export const WAITER = 25, waysPast = s => { const t = Math.min(1, Math.max(0, 1 - Math.abs(s - WAITER) / 4)); return .95 * t * t * (3 - 2 * t) }
export function damOf(place) { const { from, long } = axisOf(place), l = Math.hypot(...from), dx = -from[0] / l, dz = -from[1] / l; return (x, z) => { const s = (x - from[0]) * dx + (z - from[1]) * dz; if (s < -4 || s > long + 4) return -99; const d = Math.abs((x - from[0]) * dz - (z - from[1]) * dx); return d > 6 ? -99 : DAM.y - 1.15 * Math.max(0, d - DAM.half) } }
// #endregion

// #region valley
// How far the edge of the valley lies from the Heap, in every direction: [degrees, how wide, how much farther]. 0 is south, 90 east, 180 north, 270 west. The side valley of the dry arm goes out in the west.
export const RIM = 199, OUT = [[0, 24, 5], [58, 14, 9], [90, 12, -4], [128, 14, 7], [180, 12, 26], [222, 12, 6], [250, 8, 24], [271, 13, 20], [292, 14, -3], [322, 12, 6]]
// The slopes begin some meters before this edge, first like a meadow. Then somebody has cut a bank into them, higher than anybody can climb, and behind it they go up evenly. They are smooth, so that each of them is one flat shape. Behind them the world is drawn as ridges (vault.js).
const FOOT = 17, BANK = 2.6, RISE = .95, TOP = 52
export const slopes = seed => (y, x, z, inside) => { const s = FOOT - inside + 5 * wavy(x, z, 55, seed + 80); return s > 0 ? y + Math.min(TOP, s < 8 ? .055 * s * s : 3.52 + BANK * soft(8, 8.6, s) + (s - 8) * RISE) : y }
// On other nights the plan has given the outline of the land (chart), with bays and with water between the districts. The slopes stand around all of it, so whatever water there is, is a lake. Gives how far inside of the valley a point lies.
export function rimOf(chart) {
  const n = 360, [mx, mz] = chart.at, far = new Float64Array(n), wide = new Float64Array(n), rim = new Float64Array(n + 1), at = i => ((i % n) + n) % n
  for (let i = 0; i < n; i++) { const a = i / n * TAU, s = Math.sin(a), c = Math.cos(a); let r = Math.min(236, chart.reach + 10); while (r > 80 && chart.edge(mx + r * s, mz + r * c) < 0) r -= 3; far[i] = r }
  for (let i = 0; i < n; i++) { let most = 0; for (let k = -100; k <= 100; k++) most = Math.max(most, far[at(i + k)] - 1.25 * Math.abs(k)); wide[i] = most }          // it never turns sharply, so the slopes stay large quiet shapes
  for (let i = 0; i <= n; i++) { let sum = 0; for (let k = -12; k <= 12; k++) sum += wide[at(i + k)]; rim[i] = sum / 25 + 4 }
  return (x, z) => { const dx = x - mx, dz = z - mz, a = Math.atan2(dx, dz) / TAU * n, q = a < 0 ? a + n : a, i = Math.min(n - 1, Math.floor(q)); return lerp(rim[i], rim[i + 1], q - i) - Math.sqrt(dx * dx + dz * dz) }
}
export function valleyOf(seed) {
  const around = slopes(seed)
  const river = course(RIVER), dry = course(DRY), [x0, z0, x1, z1] = FLAT, outside = (x, z) => Math.max(x0 - x, z0 - z, x - x1, z - z1), fields = (x, z) => outside(x, z) < (x > 99 ? 16 : 7) ? fieldLand(x - FEN[0], z - FEN[1], seed) : null
  return (y, x, z, inside) => {
    y = around(y, x, z, inside)
    // The dry arm is wide and shallow: bars of stones, and between them furrows that are a little deeper. Its banks are as high as a man, and where the land is higher, they are walls.
    const d = dry(x, z, 34); if (d.far < d.wide + 13) { const bed = .6 + .34 * wavy(x, z, 17, seed + 90), b = d.far - d.wide, c = b < 0 ? bed : b < 4.5 ? bed + .62 * b : bed + 2.8 + 2.6 * (b - 4.5); if (c < y) y = c }
    // Between the Heap and the halt all land is as flat as the water, and somebody has made fields of it (regions/fen.js).
    const f = fields(x, z); if (f !== null) y = lerp(f, y, soft(0, x > 99 ? 16 : 7, outside(x, z)))
    // The river: black water in a channel. One can climb out of it, but farther up its banks are walls of rock.
    const r = river(x, z, 24); if (r.far < r.wide + 14) { const b = r.far - r.wide, c = b < 0 ? -1.5 - .4 * soft(r.wide, 0, r.far) : b < 3 ? -1.5 + 1.25 * b : 2.25 + 3.2 * (b - 3); if (c < y) y = c }
    // The bed of the railway is level, and on both sides the slope has been cut away. Where that would be more than seven meters, there is a tunnel.
    const t = Math.abs(z - RAIL.z); if (x > RAIL.west && x < RAIL.east && t < 22) { if (t < RAIL.half) y = RAIL.y; else { const cut = RAIL.y + (t - RAIL.half) * 1.5, dam = RAIL.y - (t - RAIL.half) * .8; y = Math.max(Math.min(y, cut), dam) } }
    return y
  }
}
// #endregion
