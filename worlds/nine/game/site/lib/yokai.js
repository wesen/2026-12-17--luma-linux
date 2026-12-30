// The first ones whom one meets in Ninety-Nine, one by one. Each is an ordinary thing, or an ordinary back, and one thing about it is wrong. The things come from wares.js, the bodies from figure.js, the faces from visage.js, and how they move and what they notice from somebody.js.
//   kasa({ at: [2, 0, -4] })     a part for a place. All of them take: at, turn, seed, world
import { aloft, asks, live, part, random } from './core.js'
import { shape } from './shapes.js'
import { Draft, woven, tired, warped, bendPlaces, boxOf } from './solids.js'
import { partOf } from './wrongs.js'
import { umbrella } from './wares.js'
import { figure, footInto, Tool } from './figure.js'
import { cloth, eye } from './visage.js'
import { hops, pushes, shows, somebody } from './somebody.js'

const TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, lerp = (a, b, t) => a + (b - a) * t, here = aloft([[0, 0, 0]])
// How much of a somebody is the one to whom this piece belongs? For lambdas of pieces, however deep they lie.
export const stateIn = c => { for (let q = c; q; q = q.up) if (q.self && typeof q.self.state === 'number') return q.self.state; return 0 }
const INKS = { skin: { tint: 'foam', marks: 'skin' }, line: { tint: 'ink', tone: 'black' }, sock: { tint: 'foam' }, wood: { tint: 'foam' }, band: { tint: 'ink', tone: 'black' }, shoe: { tint: 'ink', tone: 'black' }, gleam: { tint: 'foam', tone: 'white' } }
const sheeted = (name, sheets) => { let p = part(name); for (const [look, sheet] of sheets) { const k = INKS[look] ?? INKS.skin; let q = part(look).shape(shape(look, () => sheet)).tint(k.tint); if (k.marks) q = q.marks(k.marks); if (k.tone) q = q.tone(k.tone); p = p.emit(q, here) } return p }

// #region kasa
// An old umbrella of oiled paper, on one leg. By lantern it leans at the wall, and drips. In the dark the paper between two ribs parts from top to bottom, and there is an eye in it, upright and much too large. It stands on a bare foot. wide: how far it is open. tall: how many times as large as an ordinary one (1.8: from far away it is somebody with an umbrella).
const bareFoot = size => { const t = new Tool(); footInto(t, { size, kind: 'sock', at: [0, 0, -.02], out: [.06, 0, 1] }); const s = new Map([['skin', t.sheets.get('sock')]]); return sheeted('foot', s) }
export const kasa = asks('yokai.kasa', { at: [0, 0, 0], turn: 0, seed: 1, wide: .3, size: .19, lean: [0, .20], range: 5, keep: 3.2, tall: 1, luck: null, slow: null, world: null }, ({ at, turn, seed, wide, size, lean, range, keep, tall, luck, slow, world }) => {
  const slope = Math.atan(lerp(.055, .53, wide) / .53), r = lerp(.055, .53, wide), t = .52, grown = c => Math.max(1e-4, soft(.25, .85, stateIn(c)))
  const thing = part('kasa').emit(umbrella({ open: wide, band: false, seed }), here)
    .emit(part('slit').follow([0, .9 - .53 * t, r * t * 1.06]).tilt(-slope * 360 / TAU).size(live(c => [grown(c), .12 + .88 * grown(c), grown(c)])).emit(eye({ size, tilt: 88, lashes: 14, open: c => 1.05 * soft(.55, 1, stateIn(c)), seed }), here), here)
    .emit(part('heel').follow([0, .015, 0]).size(live(c => grown(c))).emit(bareFoot(.30), here), here)
  return somebody('kasa', thing, { at, turn, luck, slow: slow ?? undefined, world, high: .5 * tall, more: { size: tall }, brain: hops({ lean, range, keep, pace: .46 * tall, high: .2 * tall ** .5 }) })
})
// #endregion

// #region wall
// A piece of an old wall of clay, with straw in it and a small roof, as wide as the lane. Where the plaster has cracked there are lids, shut. In the dark they open, one after the other, and all of them look at him. It stands where there was no wall before, and nobody has ever seen it come.
export const clayWall = asks('yokai.clayWall', { wide: 3, high: 2.7, seed: 1 }, ({ wide: W, high: H, seed }) => {
  const h = new Draft('clay wall'), rng = random('clay wall ' + seed), D = .30, worn = (x, y) => .035 * Math.sin(2.1 * x + 3 * y) + .02 * Math.sin(7 * x - 4 * y + seed)
  for (const s of [1, -1]) woven(h, 'clay', 12, 16, (i, j) => { const u = j / 16, y = H * i / 12, x = (u - .5) * W * s, d = D / 2 + .03 * (1 - y / H) + worn(x, y) * .5; return [x, y, s * d] }, {})
  for (const s of [1, -1]) woven(h, 'clay', 12, 3, (i, j) => { const y = H * i / 12, u = j / 3 - .5; return [s * (W / 2 + .5 * worn(s, y)), y, -s * u * (D + .06 * (1 - y / H))] }, {})
  // Tiles: half pipes that lie side by side, from the ridge down to both sides, and none of them quite level.
  const n = Math.round(W / .19); for (const s of [1, -1]) for (let i = 0; i <= n; i++) { const x = (i / n - .5) * (W + .16), a = rng(-.02, .02), y1 = H + .30 + rng(-.012, .012), y0 = H + .055 + rng(-.02, .02); h.pipe('dark', [[x, y1, s * .02], [x + a, (y0 + y1) / 2 + .012, s * .19], [x + a, y0, s * .36]], .052, 7) } h.pipe('dark', [[-W / 2 - .10, H + .33, 0], [0, H + .315, 0], [W / 2 + .10, H + .335, 0]], .068, 8); h.box?.('clay', [-W / 2, H, -.10], [W / 2, H + .22, .10])
  for (const s of [1, -1]) for (let k = 0; k < 26; k++) { const x = rng(-.42, .42) * W, y = rng(.16, .90) * H, w = rng(.16, .34); h.flat('crack', [x, y, s * (D / 2 + .03 * (1 - y / H) + .5 * worn(x, y) + .004)], [0, .02, s], w * 1.5, w * 1.1) }
  const f = tired(H, 'clay wall ' + seed, 1), skins = warped(h.sheets, f); return partOf({ name: 'clay wall', box: boxOf(skins), bodies: [{ skins, places: bendPlaces(h.places, f) }] })
})
// places: [[x, y, z, turn], …], where it can stand across the way.
export const wall = asks('yokai.wall', { places: [[0, 0, 0, 0]], wide: 3, high: 2.7, lids: 9, seed: 1, world: null }, ({ places, wide, high, lids, seed, world }) => {
  const rng = random('lids ' + seed), D = .30, spots = []; for (let k = 0; k < 400 && spots.length < lids; k++) { const w = rng(.17, .40), x = rng(-.40, .40) * wide, y = rng(.14, .86) * high; if (spots.every(q => Math.hypot((q.x - x) * .8, (q.y - y) * 1.5) > .62 * (q.w + w))) spots.push({ x, y, w }) }
  let thing = part('clay').emit(clayWall({ wide, high, seed }), here); for (const [i, q] of spots.entries()) { const late = .25 * i / spots.length; thing = thing.emit(part('lid').follow([q.x, q.y, D / 2 + .03 * (1 - q.y / high) + .012]).size(live(c => { const k = soft(.1 + late, .6 + late, stateIn(c)); return [.9 + .1 * k, .7 + .3 * k, .18 + .82 * k] })).emit(eye({ size: q.w, tilt: rng(-9, 9), open: c => .95 * soft(.4 + late, .75 + late, stateIn(c)), seed: seed * 9 + i }), here), here) }
  return somebody('wall', thing, { at: places[0].slice(0, 3), turn: places[0][3] ?? 0, luck: 0, slow: 1.2, high: 1.2, world, brain: pushes({ places }) })
})
// #endregion

// #region faceless
// A gray coat, a bundle, wet hair in a knot. One sees only the back, however one goes around. If nobody looks for two seconds, there is a front, and it is smooth. By lantern it is a coat on a post.
export const faceless = asks('yokai.faceless', { at: [0, 0, 0], turn: 0, seed: 1, high: 1.6, world: null, luck: 0 }, ({ at, turn, seed, high, world, luck }) => somebody('faceless', figure({ high, wear: 'coat', legs: 2, shoes: 'clog', seed, face: { blank: 1, hair: 'knot', brows: 0, ears: .9 } }, { lean: [6, 0], stoop: 16 }), { at, turn, luck, slow: .5, high: 1.2, world, brain: shows() }))
// #endregion
export { cloth }
