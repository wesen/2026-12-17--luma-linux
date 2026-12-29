// The shape of the land between the ways. Along a way the land is as somebody has made it. Everywhere else it may be as it likes: dunes that lean with the wind, steps and gullies in the peat, mounds and ravines under the trees.
// Nothing here stops anybody by a wall that one does not see. What is too steep on one side can be climbed on another, a ravine has an end, and over some of them lies a trunk.
import { wavy, soft, beds, lerp, hold, spread, bump, luck } from './earth.js'

// #region shapes
// The noise has its hills on a square net, and a sharp line drawn from it shows the net. So the place that is asked is turned and moved a little before.
export const bent = (x, z, seed) => { const a = 4.2 * wavy(x, z, 21, seed + 40), b = 4.2 * wavy(x, z, 23, seed + 41); return [.81 * x - .59 * z + a, .59 * x + .81 * z + b] }
// 1 along a line that winds through the land, and less and less beside it.
const crest = (x, z, size, seed) => { const [a, b] = bent(x, z, seed); return 1 - Math.abs(wavy(a, b, size, seed) * .8 + .2 * wavy(a, b, size * .43, seed + 1)) }
// Only here and there: 0 in most places, 1 in others.
const some = (x, z, size, seed, from = .08, to = .42) => soft(from, to, wavy(x, z, size, seed))
// A ravine follows such a line for a while, and ends where the other noise says so.
const ravine = (x, z, size, deep, seed) => -deep * soft(.62, .97, crest(x, z, size, seed)) * some(x, z, size * 1.7, seed + 3, -.18, .3)
// Dunes: up slowly on the side from which the wind comes (west), and down steeply on the other.
const dune = (x, z, long, high, seed) => { const q = (x + 5.5 * wavy(x, z, 34, seed) + 2 * wavy(x, z, 11, seed + 1)) / long, u = q - Math.floor(q), up = u < .7 ? soft(0, .7, u) : soft(1, .7, u); return high * up * (.35 + .65 * some(x, z, 30, seed + 2, -.5, .3)) }
// Round hummocks of many sizes, some of them grown together.
const mounds = (x, z, size, high, seed) => { let y = 0; spread(x, z, size, seed, (far, i, j) => { const l = luck(i, j, seed + 7); if (l > .28) y = Math.max(y, y * .6 + high * (.35 + .8 * l) * bump(far, size * (.45 + .4 * l))) }); return y }
// What is a slope becomes a stair of low steps, each as high as a knee.
const steps = (y, x, z, high, seed) => { const t = .8 * wavy(x, z, 9, seed); return (beds(y + t, high, .62) - t - y) * some(x, z, 26, seed + 1, -.45, .1) }
// What each region makes of itself. The answer: so many meters higher or lower than the land was.
export const SHAPES = {
  landing: (x, z, y, s) => dune(x, z, 15, 1.2, s) + ravine(x, z, 30, 1.1, s + 9),
  fen: (x, z, y, s) => mounds(x, z, 6.5, .42, s) * soft(-1.1, -.3, y),
  forest: (x, z, y, s) => mounds(x, z, 11, 1.25, s) + ravine(x, z, 33, 3, s + 9),
  terraces: (x, z, y, s) => steps(y, x, z, .75, s) + mounds(x, z, 13, .8, s + 5) + ravine(x, z, 38, 1.8, s + 9),
  throat: (x, z, y, s) => 1.5 * soft(.55, .95, crest(x, z, 17, s)) + steps(y, x, z, 1, s + 5) + ravine(x, z, 36, 2.6, s + 9),
  hollow: () => 0,
  whorl: (x, z, y, s) => steps(y, x, z, .7, s) + 1.3 * soft(.6, .95, crest(x, z, 15, s + 4)) + ravine(x, z, 30, 1.7, s + 9),
  yard: () => 0,          // whoever has worked there has made the land himself (yardworks.js)
  moor: (x, z, y, s) => steps(y, x, z, .85, s) + mounds(x, z, 15, .9, s + 5) + ravine(x, z, 29, 2.3, s + 9),
  sands: (x, z, y, s) => dune(x, z, 17, 1.9, s) + ravine(x, z, 40, 1.4, s + 9),
}
// #endregion

// #region mask
// How free is the land at a place? 0 on a way, in water and where something large stands, 1 some meters away from all of them. It is asked on a table of cells of two meters.
// free: list of [x, z, meters that stay as they are]. Every cell gets the distance to the nearest one, less these meters, by going over the table twice.
const CELL = 2, EDGE = 7
function mask(reach, free) {
  const n = Math.round(2 * reach / CELL) + 1, d = new Float32Array(n * n).fill(99), at = v => Math.round((v + reach) / CELL)
  for (const [x, z, r] of free) { const i = at(x), j = at(z); if (i >= 0 && j >= 0 && i < n && j < n) { const q = j * n + i; if (-r < d[q]) d[q] = -r } }
  const a = CELL, b = CELL * Math.SQRT2, go = (q, p, l) => { if (d[p] + l < d[q]) d[q] = d[p] + l }
  for (let j = 1; j < n; j++) for (let i = 1; i < n - 1; i++) { const q = j * n + i; go(q, q - 1, a); go(q, q - n, a); go(q, q - n - 1, b); go(q, q - n + 1, b) }
  for (let j = n - 2; j >= 0; j--) for (let i = n - 2; i > 0; i--) { const q = j * n + i; go(q, q + 1, a); go(q, q + n, a); go(q, q + n + 1, b); go(q, q + n - 1, b) }
  return (x, z) => { const u = hold((x + reach) / CELL, 0, n - 1.001), v = hold((z + reach) / CELL, 0, n - 1.001), i = Math.floor(u), j = Math.floor(v), q = j * n + i, s = u - i, t = v - j; return soft(0, EDGE, lerp(lerp(d[q], d[q + 1], s), lerp(d[q + n], d[q + n + 1], s), t)) }
}
const ROOM = { trodden: 4.5, trail: 2.2, hidden: 2.6 }
// #endregion

// #region relief
// Works on the fine table of heights, H. Every second cell is worked out, and the others lie between them.
export function* relieved(H, shelly, { sketch, trails, waters, options, rooms = [], wonders = [] }) {
  const { n, v } = H, { seed, water: sea } = options, reach = H.x(n - 1), free = [], m = (n + 1) >> 1, more = new Float32Array(m * m), kinds = sketch.places.map(p => p.bent ? SHAPES[p.name ?? p.key] : null), first = sketch.first          // what somebody has built keeps its edges
  for (const w of trails.all) if (w.kind !== 'ride') for (const p of w.points) if (p.on !== 'shell' && !p.high) free.push([p.x, p.z, ROOM[w.kind] + (p.under ? (p.round ?? 1) + .6 : 0)])
  for (const s of waters.streams) for (let k = 1; k < s.points.length; k++) { const [ax, , az] = s.points[k - 1], [bx, , bz] = s.points[k], l = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.6)); for (let q = 0; q <= l; q++) free.push([lerp(ax, bx, q / l), lerp(az, bz, q / l), s.wide / 2 + 3]) }
  for (const f of trails.finds) free.push([...f.at, f.room + 2]); for (const w of wonders) free.push([...w.at, Math.min(w.keep ?? 8, (w.room ?? 0) + 6)]); for (const r of rooms) free.push([r.x, r.z, r.r + r.soft * .5])
  const open = mask(reach, free); yield
  for (let j = 0; j < m; j++) { const z = H.z(2 * j); for (let i = 0; i < m; i++) { const q = 2 * j * n + 2 * i; if (shelly[q]) continue; const x = H.x(2 * i), y = v[q]; if (y < -1.2) continue; const k = first.near(x, z), shape = kinds[k]; if (!shape) continue; const o = open(x, z); if (o < .02) continue; const key = sketch.places[k].key, shore = key === 'fen' ? 1 : soft(.7, 2.2, y - Math.max(0, sea)); if (shore > 0) more[j * m + i] = o * shore * shape(x, z, y, seed + 60 + k) } if (j % 24 === 0) yield }
  for (let j = 0; j < n; j++) { const b = j >> 1, t = j & 1 ? .5 : 0, c = Math.min(b + 1, m - 1); for (let i = 0; i < n; i++) { const q = j * n + i; if (shelly[q]) continue; const a = i >> 1, s = i & 1 ? .5 : 0, d = Math.min(a + 1, m - 1), p = b * m, r = c * m, e = lerp(lerp(more[p + a], more[p + d], s), lerp(more[r + a], more[r + d], s), t); if (e) v[q] += e } if (j % 120 === 0) yield }
}
// #endregion

// #region crossings
// Over some of the ravines lies something on which one can walk: a trunk, a slab, a bone. It is found, not placed: where the land on both sides is about equally high, and much deeper in between.
// The answer: [{ from: [x, y, z], to, deep, of: the key of the region }].
const LONG = [4.5, 5.5, 6.5, 7.5, 8.5], APART = 30
export function crossings(world, most = 12) {
  const f = (x, z) => world.tables.height.at(x, z), all = [], near = new Map(), key = (x, z) => Math.floor(x / 8) * 512 + Math.floor(z / 8); for (const w of world.trails.all) for (const p of w.points) if (p.how !== 'ride') { const k = key(p.x, p.z); near.set(k, (near.get(k) ?? 0) + 1) }
  const busy = (x, z) => { for (let a = -8; a <= 8; a += 8) for (let b = -8; b <= 8; b += 8) if (near.has(key(x + a, z + b))) return true; return false }
  for (let x = -204; x <= 204; x += 4) for (let z = -204; z <= 204; z += 4) {
    const y = f(x, z), of = y > .4 ? world.region(x, z) : null; if (!of || of === 'yard' || of === 'hollow' || Math.hypot(x, z) < 56 || busy(x, z) || [...world.finds, ...world.hideouts].some(q => Math.hypot(q.at[0] - x, q.at[1] - z) < q.room + 9)) continue
    let best = null; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI, c = Math.sin(a), s = Math.cos(a); for (const l of LONG) { const p = f(x - c * l, z - s * l), q = f(x + c * l, z + s * l), low = Math.min(p, q), deep = low - y; if (Math.abs(p - q) > 1.5 || deep < 1.35 || deep > 8) continue; const good = deep - .12 * l - .4 * Math.abs(p - q); if (!best || good > best.good) best = { good, deep, of, from: [x - c * l, p, z - s * l], to: [x + c * l, q, z + s * l], at: [x, z] } } }
    if (best) all.push(best)
  }
  const out = []; for (const q of all.sort((a, b) => b.good - a.good)) if (out.length < most && out.every(o => Math.hypot(o.at[0] - q.at[0], o.at[1] - q.at[1]) > APART) && out.filter(o => o.of === q.of).length < 3) out.push(q)
  return out
}
// #endregion
