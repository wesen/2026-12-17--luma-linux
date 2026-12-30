// What several regions use: small rules, and plants that are made once, so that all regions share their surfaces.
import { part, asks, random, ring, points, live } from '../core.js'
import { shape, Sheet, tube, turned, orb, pad, blade, stone } from '../shapes.js'
import * as kit from '../kit.js'
import { soft, TAU } from '../earth.js'
import { furnish, upWalls } from './built.js'

// How near is it? 1 right at it, 0 so many meters away.
export const by = (far, reach) => soft(reach, 0, far)
// 1 between a and b, and 0 so many meters beside it.
export const between = (v, a, b, edge = .5) => soft(a - edge, a, v) * soft(b + edge, b, v)
// Everything that stands in the west wind bends to the east. A small turn by chance keeps it alive. On an island with another wind it is turned by as much as the wind is (world-growth.js).
export const windward = (degrees = 90, wide = 26) => Object.assign((spot, luck) => degrees + wide * (luck - .5) * 2, { blown: true })

export const plants = {
  tussock: kit.tussock(), straw: kit.tussock({ height: .62, heads: 4, tint: 'straw' }), heather: kit.blooms({ tint: 'flower', heart: 'light', height: .55 }), silver: kit.oats({ height: 1.05, stalks: 9, tint: 'haze' }), oats: kit.oats(), oatsLow: kit.oats({ height: .8, stalks: 7 }), reedbed: kit.reedbed(), reedhigh: kit.reedbed({ height: 2.9, stalks: 8 }), broadleaf: kit.broadleaf(), broadleafs: kit.broadleaf({ height: 1.6, leaves: 8 }),
  fernlet: kit.fernlet(), fernlow: kit.fernlet({ height: .5 }), bramble: kit.bramble(), blooms: kit.blooms(), pale: kit.blooms({ tint: 'petal', heart: 'light', height: .7 }), thicket: kit.thicket(), thicketLow: kit.thicket({ size: 1.8 }), fernpalm: kit.fernpalm(), cushion: kit.mosscushion(), cushionPale: kit.mosscushion({ wide: 1.3, tint: 'mint' }),
  litter: kit.litter(), weed: kit.litter({ tints: ['stain', 'wine', 'under'] }), shingle: kit.shingle(), shingleFine: kit.shingle({ wide: .8, stones: 8 }), toadring: kit.toadring(), toadglow: kit.toadring({ height: .4, tint: 'mint', glow: .8 }), tubes: kit.tubes(), tubesBright: kit.tubes({ height: 1.1, count: 7, tint: 'flower' }), stump: kit.stump(), branch: kit.fallenbranch(), drift: kit.fallenbranch({ long: 3.6 }),
  root: kit.creeproot(), rootSmall: kit.creeproot({ long: 1.9, strands: 2, thick: .06 }), creeper: kit.climber(), creeperLong: kit.climber({ wide: 3.2, long: 6.5, strands: 11 }), creeperRed: kit.climber({ wide: 2.6, long: 3.4, tint: 'red' }), hangroot: kit.hangroot(), crag: kit.crag(), cragSmall: kit.crag({ size: 1.6 }), slab: kit.crag({ size: 3.4, layers: 3, slim: .05, lean: .03 }), stack: kit.crag({ size: 6, layers: 9, slim: .055, lean: .04 }), mossrock: kit.mossrock(), mossrockBig: kit.mossrock({ size: 1.9 }),
  // What grows in the building (growths.js). Sizes in meters. Whoever hangs (fusefruit, threads) begins at its spot and goes down, and hosevine climbs up a wall that lies behind it, towards -z.
  cabletree: kit.cabletree(), cableold: kit.cabletree({ height: 35, wide: 4, strands: 20, limbs: 11 }), cableslim: kit.cabletree({ height: 25, wide: 1.5, strands: 9, limbs: 6 }), cablelow: kit.cabletree({ height: 9, wide: .7, strands: 7, limbs: 6 }), cablestump: kit.cablestump(), cablestumpBig: kit.cablestump({ high: 1.5, wide: 3, cables: 16 }), knot: kit.knot(), knotSmall: kit.knot({ long: 2.2, strands: 2, thick: .09 }), knotBig: kit.knot({ long: 9, strands: 4, thick: .42 }),
  fusefruit: kit.fusefruit(), fusefruitLong: kit.fusefruit({ long: 7, count: 3 }), fusemint: kit.fusefruit({ tint: 'mint', long: 4.4 }), tagbush: kit.tagbush(), tagbushHigh: kit.tagbush({ size: 2.8, tags: 44 }), ribbonfern: kit.ribbonfern(), ribbonfernHigh: kit.ribbonfern({ height: 2.1, fronds: 10 }), ribbonfernLow: kit.ribbonfern({ height: .6, fronds: 7 }),
  aerial: kit.aerial(), aerialHigh: kit.aerial({ height: 3.8, masts: 7 }), aerialLow: kit.aerial({ height: 1.3, masts: 5 }), fibre: kit.fibre(), fibreHigh: kit.fibre({ height: .85, blades: 18 }), fibreMint: kit.fibre({ height: .4, tint: 'mint' }), valve: kit.valve(), valveBig: kit.valve({ height: .95, count: 5 }), valveSmall: kit.valve({ height: .24, count: 8 }), valveMint: kit.valve({ height: .4, tint: 'mint' }), dish: kit.dish(), dishLow: kit.dish({ height: .7, wide: .36, stalks: 4 }), dishHigh: kit.dish({ height: 2.6, wide: 1.1, stalks: 2 }),
  mat: kit.mat(), matBig: kit.mat({ wide: 2.6, lobes: 11 }), matPetal: kit.mat({ tint: 'petal' }), raft: kit.raft(), raftBig: kit.raft({ wide: 2.2 }), crust: kit.crust(), crustBig: kit.crust({ wide: 1.9, plates: 14 }), crustSmall: kit.crust({ wide: .45, plates: 6 }), pod: kit.podsac(), podBig: kit.podsac({ size: 1.2, count: 5 }), podAmber: kit.podsac({ tint: 'light', size: .45 }), capstack: kit.capstack(), capstackHigh: kit.capstack({ height: 6.5, caps: 7 }), capstackLow: kit.capstack({ height: 1.2, caps: 4 }),
  hosevine: kit.hosevine(), hosevineHigh: kit.hosevine({ high: 9, wide: 3.4, strands: 7 }), hosevineLow: kit.hosevine({ high: 1.8, wide: 1.4, strands: 4 }), threads: kit.threads(), threadsLong: kit.threads({ long: 6, strands: 11 }), threadsShort: kit.threads({ long: 1, strands: 8 }),
  deadling: kit.deadling(), deadlingRolled: kit.deadling({ form: 1 }), deadlingCarried: kit.deadling({ form: 2 }), scrap: kit.scrap(), scrapWide: kit.scrap({ wide: 2.2, pieces: 22 }), rebar: kit.rebar(), rebarBig: kit.rebar({ wide: 3.4, blocks: 8 }),
  umbrella: kit.umbrella(), umbrellaLow: kit.umbrella({ height: 4.2 }), greattree: kit.greattree(), oldest: kit.greattree({ height: 31, wide: 4.6, roots: 8 }), stilttree: kit.stilttree(), bottletree: kit.bottletree(), spire: kit.spire(),
}
// #region corners
// Nothing climbs up right before somebody who stands where a view has been composed: up to 16 meters ahead of him, as far as he looks.
const before = (world, x, z) => (world.vistas ?? []).some(({ from, look }) => { const a = look[0] - from[0], b = look[2] - from[2], l = Math.hypot(a, b) || 1, dx = x - from[0], dz = z - from[2], on = (dx * a + dz * b) / l; return on > -1.5 && on < 16 && Math.abs(dx * b - dz * a) / l < 1.4 + .42 * Math.max(0, on) })
// Life sits where two surfaces meet. For the stands of any district: ...corners(). At the foot of every sixth piece of wall climbs a hose vine, and the others have mats, sacks, valves or nothing. Threads hang from the edges above.
// Doors and windows stand on the same spots, two meters apart. So whatever sits on the ground sits between two of them, and in front of no door.
// Each number is the share of all spots that get it. dark: nothing amber, for a district that keeps this color for its people.
export const corners = ({ vines = .15, mats = .13, pods = .09, valves = .10, threads = .16, dark = false, seed = 1 } = {}) => {
  const P = plants, low = { reach: 60, triangles: 420, solid: 0 }, names = { high: 'high hose vine', middle: 'hose vine', small: 'low hose vine' }
  return furnish({ [names.high]: [P.hosevineHigh, { reach: 170, triangles: 900, solid: 0 }], [names.middle]: [P.hosevine, { reach: 120, triangles: 640, solid: 0 }], [names.small]: [P.hosevineLow, low], 'mat in a corner': [P.mat, low], 'sacks in a corner': [P.pod, { ...low, reach: 80 }], 'valves in a corner': [dark ? P.valveMint : P.valve, { ...low, reach: 80 }], 'threads at an edge': [P.threads, { reach: 110, triangles: 420, solid: 0 }] },
    (place, world) => upWalls(place, world, (w, storey, luck) => {
      if (storey || before(world, w.x, w.z)) return null; const h = w.high - w.low, wet = w.low < -.1, y = Math.max(w.low, -.25), beside = luck(7) < .5 ? .95 : -.95, up = luck(5) < threads && h > 3 ? ['threads at an edge', { y: w.high - .04, size: Math.min(1.3, .3 * h) * (.6 + .6 * luck(6)) }] : null
      let l = luck(3); const it = l < vines ? [h > 8.5 ? names.high : h > 3.9 ? names.middle : names.small, { y, size: (h > 8.5 ? Math.min(1.25, h / 9.5) : h > 3.9 ? Math.min(1.3, h / 4.6) : h / 2.1) * (.8 + .25 * luck(4)) }] : wet ? null : (l -= vines) < mats ? ['mat in a corner', { y: w.low, side: beside, size: .7 + .6 * luck(4) }] : (l -= mats) < pods ? ['sacks in a corner', { y: w.low, side: beside, size: .6 + .7 * luck(4) }] : l - pods < valves ? ['valves in a corner', { y: w.low, side: beside, size: .6 + .6 * luck(4) }] : null
      return it && up ? [it, up] : it ?? up
    }, { seed }), { why: 'Life sits where two surfaces meet.' })
}
// #endregion
// The edge of a trodden way: stones that somebody has kicked aside, and roots to stumble over.
export const edged = b => b
  .cover(plants.shingleFine, { apart: .8, dense: ({ way }) => way > .9 && way < 1.9 ? .42 : 0, reach: 3, clear: -.2, name: 'pebbles' })
  .cover(plants.rootSmall, { apart: 2, dense: ({ way, trunk }) => way < 2.2 && trunk < 7 ? .6 : 0, reach: 3, clear: -.5, name: 'small roots' })

// #region caps
// The caps of the terraces: a stalk that leans a little, and a cap with gills that hangs over it like a roof. It is a tree with a height of 5 meters, and a house with 22.
export const cap = asks('cap', { height: 5, wide: 3.6, tint: 'flower', seed: 1 }, ({ height: h, wide: w, tint, seed }) => {
  const rng = random('cap' + seed), lean = rng(-.12, .12) * h, thick = .075 * h, top = [lean, h * .86, .3 * lean]
  const roof = Array.from({ length: 12 }, (_, i) => { const u = i / 11; return u < .5 ? [w * .5 * (1 - (1 - 2 * u) ** 2.2) ** .5, h * .3 * (1 - 2 * u) ** 1.1 * .62, 0] : [w * .5 * (1.02 - .92 * (2 * u - 1)), -.05 * h * Math.sin(Math.PI * (2 * u - 1)) - .03 * h, 0] })
  return part('cap')
    .emit(part('stalk').shape(tube([[0, -.6, 0], [lean * .1, h * .3, 0], [lean * .6, h * .62, lean * .1], top], u => thick * (1.25 - .75 * u + .9 * Math.exp(-14 * u) + .5 * soft(.82, 1, u))).ridges(7, .08, 3).sides(14).steps(18)).marks('bark').tint('foam').shade('stain').fade('petal'), points([[0, 0]]))
    .emit(part('roof').shape(turned(roof.map(([r, y]) => [Math.max(0, r), y])).ridges(9, .035).rough(.05, 2).sides(36).steps(26)).marks('cap').tint(tint).shade('stain').fade('haze').follow(top).tilt(rng(-5, 5)).roll(rng(-5, 5)), points([[0, 0]]))
    .emit(part('skirt').shape(turned([[thick * 1.1, 0], [w * .16, -.02 * h], [w * .13, -.05 * h], [thick * .9, -.07 * h]]).ridges(11, .14).sides(33)).marks('veil').tint('foam').shade('petal').follow([lean * .8, h * .7, lean * .2]), points([[0, 0]]))
})
// #endregion

// #region pads
// Leaves that lie on the water, five or six together, and now and then a flower between them.
const padsShape = (seed, flower) => shape('pads', () => {
  const s = new Sheet(), rng = random('pads' + seed), n = 5 + (seed % 3), list = ['mint', 'moss', 'petal', 'light'], share = [], put = (p, u, v, c) => { share.push(...c); return s.vertex(p, u, v) }
  for (let k = 0; k < n; k++) { const a = rng(TAU), d = Math.sqrt(rng()) * .95, x = d * Math.sin(a), z = d * Math.cos(a), r = rng(.2, .46), t = rng(TAU), mid = put([x, .03, z], 0, .5, [1, 0, 0, 0]), m = 11; let last = null; for (let i = 0; i <= m; i++) { const b = t + .25 + (TAU - .5) * i / m, q = put([x + r * Math.sin(b), .045 + .02 * Math.sin(3 * b), z + r * Math.cos(b)], 1, i / m, k % 2 ? [.3, .7, 0, 0] : [1, 0, 0, 0]); if (last !== null) s.index.push(mid, last, q); last = q } }
  if (flower) for (let k = 0; k < 9; k++) { const b = k / 9 * TAU, up = k % 2 ? .3 : .2, c = Math.sin(b), d = Math.cos(b), a = put([.02 * d, .05, -.02 * c], 0, 0, [0, 0, .4, .6]), e = put([.09 * c + .05 * d, up * .6, .09 * d - .05 * c], .5, 0, [0, 0, 1, 0]), f = put([.09 * c - .05 * d, up * .6, .09 * d + .05 * c], .5, 1, [0, 0, 1, 0]), g = put([.2 * c, up, .2 * d], 1, .5, [0, 0, 1, 0]); s.index.push(a, e, f, e, g, f) }
  s.hue = { list, share: Float32Array.from(share) }; return s
})
const padforms = [1, 2, 3, 4].map(k => padsShape(k, k === 2 || k === 4))
export const pads = part('pads').shape(Object.assign(({ rng }) => rng.pick(padforms), { variants: padforms })).marks('leaf').tint('mint').shade('turf').tone('strokes')
// #endregion
export { kit, live, ring, orb, pad, blade, stone }
