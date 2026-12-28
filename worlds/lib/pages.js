// Small pages. Each of them is a few lines of a world: a land, something that everything else follows from, what covers the ground, and who lives there.
// They know nothing of each other but a handful of names: height, shore, brook, drift, kind, trees. So any land goes with any cause, and any wood with any hut: atlas('Islet').with(isle()).with(chimney()).with(rain()).with(woods()).with(hut()).
// The ready-made rules that they need, such as undergrowth() and footpath(), are in rules.js. sceneof.js makes a picture of a world.
import { ease } from './core.js'
import { atlas, downhill, farFrom } from './systems.js'
import { biotope } from './biotope.js'
import { steep, undergrowth, footpath } from './rules.js'
import * as kit from './kit.js'
import { blend } from './palettes.js'

// ---------------------------------------------------------------- lands

// #region isle
// A hill in the middle of an islet, bays and points around it, and the sea.
export const isle = ({ wide = 80 } = {}) => atlas('Isle').size(wide, 128)
  .param('sea', 0, { min: -1, max: 3, step: .1, says: 'How many meters higher the sea stands' })
  .map('height', ({ x, z, size, sea, noise }) => {
    const out = Math.hypot(x, z) / size
    return 7 * ease(.22, .03, out) + 14 * noise(26) + 2 * noise(6, 1) - 5 - 12 * ease(.24, .5, out) - sea
  })
  .map('shore', farFrom(({ height }) => height < 0))
  .map('slope', steep('height'))
// #endregion

// #region ridge
// A long crest that runs from the southwest to the northeast. Its middle is a saddle.
export const ridge = ({ wide = 80 } = {}) => atlas('Ridge').size(wide, 128)
  .param('sea', 0, { min: -1, max: 3, step: .1, says: 'How many meters higher the sea stands' })
  .map('height', ({ x, z, size, sea, noise }) => {
    const along = (x - z) / size, across = (x + z) / size + .3 * noise(30) - .15
    return 13 * ease(.3, 0, Math.abs(across)) * ease(.78, .4, Math.abs(along)) - 3 * ease(.2, 0, Math.abs(along))
      + 7 * noise(16, 2) + 2 * noise(6, 1) - 7 - sea
  })
  .map('shore', farFrom(({ height }) => height < 0)).map('slope', steep('height'))
// #endregion

// #region crater
// The rim of an old crater, open to one side, with a lagoon inside and a small hill in the middle of it.
export const crater = ({ wide = 80 } = {}) => atlas('Crater').size(wide, 128)
  .param('sea', 0, { min: -1, max: 3, step: .1, says: 'How many meters higher the sea stands' })
  .map('height', ({ x, z, size, sea, noise }) => {
    const out = Math.hypot(x, z) / size + .1 * noise(22) - .05, gap = ease(.16, .02, Math.abs(x / size + .06)) * ease(0, .1, z / size)
    return 11 * ease(.13, 0, Math.abs(out - .32)) * (1 - gap) + 8 * ease(.13, .02, out) + 4 * noise(12, 1) + 1.5 * noise(5, 2) - 5.6 - sea
  })
  .map('shore', farFrom(({ height }) => height < 0)).map('slope', steep('height'))
// #endregion

// #region skerries
// A row of rocks in shallow water, the largest in the middle.
export const skerries = ({ wide = 80 } = {}) => atlas('Skerries').size(wide, 128)
  .param('sea', 0, { min: -1, max: 3, step: .1, says: 'How many meters higher the sea stands' })
  .map('height', ({ x, z, size, sea, noise }) => {
    const out = Math.hypot(x, z) / size, row = Math.abs(x + 2 * z) / size
    return 12 * ease(.5, .8, noise(11)) * ease(.75, .3, row) * ease(.5, .38, out) + 9 * ease(.15, .03, out) + 1.5 * noise(5, 1) - 3.4 - sea
  })
  .map('shore', farFrom(({ height }) => height < 0)).map('slope', steep('height'))
// #endregion

// ---------------------------------------------------------------- causes

// #region chimney
// It stands in the middle and breathes out. The wind carries what comes out of it, and lets it fall in the lee.
export const chimney = ({ wind = 250 } = {}) => atlas('Chimney')
  .param('wind', wind, { min: 0, max: 360, step: 1, says: 'From where the wind comes: 0 is north, 90 is east' })
  .things('chimney', kit.chimney(), [[0, 0]], { turn: ({ wind }) => -wind, air: [{ puffs: [0, 9.4, 1.9], size: 1.25, every: 18, lasts: 9.5, tint: blend('petal', 'light', .5) }, { plume: [0, 9.3, 2.2], size: 1.5, every: 18, lasts: 7 }], room: 3.2 })
  .map('drift', ({ x, z, wind, noise }) => {
    const a = wind * Math.PI / 180, behind = z * Math.cos(a) - x * Math.sin(a)
    const beside = Math.abs(x * Math.cos(a) + z * Math.sin(a))
    return ease(-6, 12, behind) * ease(26 + behind / 2, 8, beside) * (.6 + .4 * noise(9))
  })
// #endregion

// #region rain
// The rain runs down to the sea, and where enough of it comes together there is a brook.
export const rain = () => atlas('Rain')
  .map('water', downhill('height'))
  .map('brook', farFrom(({ water }) => water > 60))
// #endregion

// #region river
// Here the food comes down with the water. After every rain the brooks stand higher than their banks, and whatever they carry stays on the land beside them.
export const river = ({ flood = 9 } = {}) => rain()
  .param('flood', flood, { min: 2, max: 20, step: .5, says: 'How far from a brook its mud still falls, in meters' })
  .map('drift', ({ brook, height, flood }) => height < 0 ? 0 : ease(flood, .35 * flood, brook) * ease(12, 7, height))
// #endregion

// #region fog
// Here the food comes in from the sea. Where the wind pushes the fog against the land, it hangs in everything that grows, but never higher than a few meters.
export const fog = ({ wind = 250 } = {}) => atlas('Fog')
  .param('wind', wind, { min: 0, max: 360, step: 1, says: 'From where the wind comes: 0 is north, 90 is east' })
  .param('ceiling', 6, { min: 1, max: 14, step: .5, says: 'How high the fog rises, in meters' })
  .map('drift', ({ x, z, wind, ceiling, height, noise }) => {
    const a = wind * Math.PI / 180, front = x * Math.sin(a) - z * Math.cos(a)
    return height < 0 ? 0 : ease(-12, 10, front) * ease(ceiling + 2, ceiling - 1, height) * (.6 + .4 * noise(9))
  })
  // What one sees of it: banks of fog that come in from the sea.
  .once('banks', ({ wind, ceiling, size }) => { const a = wind * Math.PI / 180, s = Math.sin(a), c = Math.cos(a); return { kind: 'wisps', list: [-.2, 0, .2].map((k, i) => ({ puffs: [size * (.5 * s + k * c), ceiling * .35, size * (k * s - .5 * c)], size: 1.5, much: .7, tint: 'haze', from: 5 * i })) } })
// #endregion

// ---------------------------------------------------------------- what covers the ground

const umbrella = kit.umbrella(), palm = kit.fernpalm(), spire = kit.spire(), broad = kit.broadleaf(), fern = kit.fernlet(), oats = kit.oats(), reedbed = kit.reedbed(), rock = kit.mossrock(), crag = kit.crag(), slab = kit.crag({ size: 1.9, layers: 3, high: .8, lean: .2 })
const tuft = kit.tussock(), straw = kit.tussock({ height: .8, heads: 4, tint: 'straw' }), cushion = kit.mosscushion(), blooms = kit.blooms(), pale = kit.blooms({ tint: 'petal', heart: 'light' }), ring = kit.toadring()
const by = (far, reach) => ease(reach, 0, far)

// #region covers
// What stands between the trees and the stones, for each word of the map kind. These are biotopes, as in chapter 25, only smaller.
export const covers = {
  wood: biotope('Wood')
    .bushes(kit.thicket({ size: 1.8 }), { apart: 3, dense: .45, name: 'thicket' })
    .bushes(broad, { apart: 1.2, patches: 5, share: .5, dense: ({ trunk }) => .3 + .6 * by(trunk, 3), name: 'broadleaf' })
    .bushes(fern, { apart: 1.05, patches: 4, share: .55, name: 'fernlet', reach: 90 })
    .herbs(cushion, { apart: 1.3, dense: ({ trunk }) => .1 + .7 * by(trunk, 2), name: 'mosscushion', reach: 70 })
    .cover(tuft, { apart: .8, patches: 4, share: .5, name: 'tussock', reach: 60 }),
  heath: biotope('Heath')
    .bushes(kit.bramble(), { apart: 2.4, size: [.45, .8], patches: 9, share: .3, name: 'bramble' })
    .herbs(oats, { apart: .9, size: [.6, 1], patches: 8, share: .5, name: 'oats', reach: 90 })
    .herbs(blooms, { apart: .75, patches: 6, share: .3, name: 'blooms', reach: 80 })
    .herbs(pale, { apart: .8, size: [.6, 1], patches: 8, share: .25, name: 'pale blooms', reach: 80 })
    .herbs(straw, { apart: 1, patches: 7, share: .5, name: 'straw', reach: 80 })
    .cover(tuft, { apart: .72, patches: 4, share: .65, name: 'tussock', reach: 60 }),
  reeds: biotope('Reeds')
    .bushes(reedbed, { apart: .85, size: [.8, 1.3], wet: .9, steep: 2, name: 'reedbed', reach: 170 })
    .bushes(broad, { apart: 1.4, patches: 4, share: .4, name: 'broadleaf' })
    .cover(tuft, { apart: .7, size: [.9, 1.4], share: .6, patches: 3, name: 'tussock', reach: 60 }),
  sand: biotope('Sand')
    .herbs(oats, { apart: .9, size: [.5, .8], patches: 5, share: .4, dense: ({ water }) => ease(1, 2.5, water), name: 'oats', reach: 90 })
    .herbs(kit.fallenbranch(), { apart: 5, dense: .4, name: 'driftwood', reach: 80 })
    .cover(kit.shingle(), { apart: .9, dense: ({ water }) => .8 * by(water, 2), wet: .4, name: 'shingle', triangles: 420, reach: 60 }),
  sea: biotope('Shallows')
    .rocks([rock, crag], { apart: 4.5, size: [.5, 1.3], dense: ({ deep }) => deep < 1.6 ? .35 : 0, wet: 3, name: 'skerry' }),
}
// #endregion

const stand = kit.monolith({ height: 2.6 }), wheel = kit.ringstone({ height: 2.4 }), stilts = kit.stilttree(), tubes = kit.tubes(), fungus = kit.toadring({ tint: 'light', glow: .8 }), shelf = kit.toadstool({ height: .9 })
const caps = [kit.capling({ high: 6.4, wide: 2.8 }), kit.capling({ high: 4.6, wide: 2.3, seed: 2, tint: 'ridge', spots: 'mint' }), kit.capling({ high: 3.1, wide: 1.4, seed: 3, tint: 'red', spots: 'straw' })]
// The same for the words of the other two covers.
Object.assign(covers, {
  meadow: biotope('Meadow')
    .bushes(oats, { apart: .8, patches: 7, share: .55, size: [.9, 1.4], name: 'high oats', reach: 170 })
    .herbs(blooms, { apart: .7, patches: 6, share: .45, size: [.9, 1.4], name: 'blooms', reach: 170 })
    .herbs(pale, { apart: .75, patches: 7, share: .4, size: [.9, 1.5], name: 'pale blooms', reach: 170 })
    .cover(tuft, { apart: .66, patches: 5, share: .7, name: 'tussock', reach: 60 }),
  rock: biotope('Rock').herbs(cushion, { apart: 1.4, dense: .35, name: 'mosscushion', reach: 70 }).cover(tuft, { apart: 1.1, dense: .3, name: 'tussock', reach: 60 }),
  mould: biotope('Mould')
    .bushes(tubes, { apart: 1.8, patches: 5, share: .35, size: [.7, 1.2], name: 'tubes', reach: 170 })
    .herbs(shelf, { apart: 1.1, patches: 4, share: .45, name: 'toadstool', reach: 90 })
    .herbs(fungus, { apart: 1.4, dense: ({ trunk }) => .15 + .6 * by(trunk, 2), name: 'lamp fungi', reach: 90 })
    .cover(cushion, { apart: 1, dense: .4, name: 'mosscushion', reach: 70 }),
  crust: biotope('Crust')
    .bushes(kit.bramble(), { apart: 2.6, size: [.45, .8], patches: 8, share: .25, name: 'bramble' })
    .herbs(straw, { apart: 1.1, patches: 7, share: .4, name: 'straw', reach: 80 })
    .cover(kit.shingle(), { apart: 1.2, dense: .3, name: 'shingle', triangles: 420, reach: 60 }),
})

// #region woods
// Which word a place gets, and what stands there because of it.
export const woods = () => atlas('Woods')
  .map('kind', ({ height, brook, drift }) => height < 0 ? 'sea' : height < .6 ? 'sand'
    : brook < 1.6 ? 'reeds' : drift > .45 ? 'wood' : 'heath')
  .things('trees', [umbrella, umbrella, palm, spire], ({ kind }) => kind === 'wood', { apart: 2.8, size: [.7, 1.25] })
  .things('stones', [rock, rock, rock, rock, rock, slab], ({ kind, slope }) => kind === 'heath' ? .05 + slope / 4 : kind === 'sand' ? .2 : 0, { apart: 3.2, size: [.5, 1.5] })
  .things('mushrooms', ring, ({ trees, drift }) => trees.near(1.6) && drift > .7, { apart: 1.8, size: [.9, 1.6] })
  .once('green', undergrowth(covers))
// #endregion

// #region moorland
// Open land under a wide sky. Where the food falls, a meadow is in bloom, with single old trees. Elsewhere somebody has set up stones.
export const moorland = () => atlas('Moorland')
  .map('kind', ({ height, brook, slope, drift }) => height < 0 ? 'sea' : height < .6 ? 'sand'
    : brook < 1.6 ? 'reeds' : slope > .85 ? 'rock' : drift > .45 ? 'meadow' : 'heath')
  .things('trees', stilts, ({ kind }) => kind === 'meadow' ? .55 : 0, { apart: 6.5, size: [.45, .75] })
  .things('stones', [stand, stand, wheel], ({ kind, slope }) => kind === 'heath' && slope < .4 ? .16 : 0, { apart: 4.2, size: [.6, 1.3] })
  .once('green', undergrowth(covers))
// #endregion

// #region fungi
// No leaf grows here. Toadstools as high as trees live on what falls from the air, and between them small ones shine.
export const fungi = () => atlas('Fungi')
  .map('kind', ({ height, brook, slope, drift }) => height < 0 ? 'sea' : height < .6 ? 'sand'
    : brook < 1.6 ? 'reeds' : slope > .85 ? 'rock' : drift > .45 ? 'mould' : 'crust')
  .things('trees', caps, ({ kind }) => kind === 'mould', { apart: 3.3, size: [.6, 1.25] })
  .things('stones', [rock, slab], ({ kind }) => kind === 'crust' ? .1 : 0, { apart: 3.4, size: [.5, 1.4] })
  .once('green', undergrowth(covers))
// #endregion

// ---------------------------------------------------------------- who lives there

// #region hut
// Somebody lives at the edge of the wood, close to the shore, and not in the brook. A landing for the boat, a spring, and the path between all of them follow from where the hut stands.
export const hut = () => atlas('Hut')
  .things('hut', kit.hut(), ({ z, height, slope, brook, shore, trees }) =>
    height > 1 && slope < .3 && brook > 3 && trees.far > 4
      ? 30 - trees.far - Math.abs(shore - 8) + z / 4 : 0, { best: 1, turn: 'shore', air: [{ smoke: [-1.06, 5.2, -.68], size: .42 }], room: 3 })
  .things('landing', kit.jetty(), ({ height, shore, hut }) =>
    height > .1 && height < .5 && shore < 2 ? 25 - hut.far : 0, { best: 1, apart: 1.5, turn: 'shore', room: .8 })
  .things('spring', kit.spring(), ({ water, height, hut }) => 
    height > 1.5 && water > 18 && hut.far > 4.5 ? 25 - hut.far : 0, { best: 1, apart: 1.5 })
  .once('path', footpath('landing', 'hut', 'spring', [0, 0]))
// #endregion

// #region village
// Houses on posts in the shallow water. They stand around the landing, look at it, and keep some meters between them.
export const village = () => atlas('Village')
  .things('landing', kit.jetty(), ({ z, height, slope, shore }) =>
    height > .1 && height < .5 && shore < 2 ? 40 - 20 * slope + z / 2 : 0, { best: 1, apart: 1.5, turn: 'shore', room: .8 })
  .things('houses', [1, 2, 3, 4, 5].map(seed => kit.stilthouse({ seed })), ({ height, landing }) =>
    height < -.6 && height > -2.6 && landing.far > 8 ? 26 - landing.far : 0, { best: 7, apart: 6.6, turn: 'landing' })
  .things('spring', kit.spring(), ({ water, height, landing }) =>
    height > 1 && water > 12 ? 30 - landing.far : 0, { best: 1, apart: 1.5 })
  .once('path', footpath('landing', 'spring', [0, 0]))
// #endregion

// #region herd
// Nobody has built a house here. A herd grazes not far from the water, and whoever goes along with it has put up a tent.
export const herd = () => atlas('Herd')
  .things('pool', kit.spring(), ({ water, height, slope }) =>
    height > .8 && slope < .5 && water > 14 ? water : 0, { best: 1, apart: 1.5 })
  .things('herd', kit.fanneck(), ({ height, slope, trees, pool }) =>
    height > .7 && slope < .45 && trees.far > 1.8 && pool.far > 2 ? 30 - pool.far : 0, { best: 9, apart: 3.4, size: [.7, 1.15] })
  .things('tent', kit.camp(), ({ height, slope, brook, trees, herd }) =>
    height > 1 && slope < .3 && brook > 2 && trees.far > 3 && herd.far > 3
      ? 30 - herd.far : 0, { best: 1, room: 2 })
  .once('path', footpath('tent', 'pool', [0, 0]))
// #endregion

// #region mill
// A mill stands on the highest place that is free, and turns into the wind. Its stores lie beside it, and the path goes down to the boat.
export const mill = () => atlas('Mill')
  .param('wind', 250, { min: 0, max: 360, step: 1, says: 'From where the wind comes: 0 is north, 90 is east' })
  .things('mill', kit.mill(), ({ x, z, height, slope, trees }) =>
    x * x + z * z > 90 && slope < .45 && trees.far > 2.5 ? height : 0, { best: 1, apart: 2, turn: ({ wind }) => 180 - wind, room: 2.6 })
  .things('stores', kit.granary(), ({ height, slope, brook, trees, mill }) =>
    height > .8 && slope < .45 && brook > 2 && trees.far > 2 && mill.far > 5
      ? 22 - mill.far : 0, { best: 3, apart: 3.4, turn: 'mill' })
  .things('landing', kit.jetty(), ({ height, shore, mill }) =>
    height > .1 && height < .5 && shore < 2 ? 60 - mill.far : 0, { best: 1, apart: 1.5, turn: 'shore', room: .8 })
  .once('path', footpath('landing', 'mill', [0, 0]))
// #endregion

// What there is to eat on a land, and who lives on it (fauna.js).
export { food, animals } from './fauna.js'
// Who has lived there, and what is left of them (settlers.js).
export { settlers } from './settlers.js'
