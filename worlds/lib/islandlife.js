// Who lives on the large island: what grows in its ten regions, the kinds that live on it, and how many of each there are.
//   const life = island({ growth: 0.5 }).with(dwellers()).get('life')          // from the maps of the island itself, so it holds for every island
//   life.count('moor', { hour: 19 })                                            // { moorling: 34, stalker: 0.4, … }
//   lifeOn({ moor: { size: 7000 } }, { growth: 0.5 })                           // the same from ten rows of numbers, in some milliseconds, without an island
// It draws nothing.
import { fail, nearest } from './core.js'
import { atlas, readsOf } from './systems.js'
import { animal, community } from './ecology.js'

// ---------------------------------------------------------------- what there is to eat

// #region foods
// Kilograms on a square meter in a year, without water. Leaves need what falls from the air:
// 0.2 without drift, 1.3 where all of it falls, and in some regions only a part of the ground is green.
// Grass and reeds have their own water. What the marchers eat is washed ashore, and more than half of it has lived on what falls into the sea: the wind carries it there.
const GREEN = { forest: 1, fen: 1, whorl: .6, throat: .5, hollow: .5, yard: .5 }
const GRASS = { moor: 1.12, yard: .2, landing: .15, terraces: .1, sands: .05 }
const REEDS = { fen: 1.6, landing: .5 }, WRACK = { sands: 1.6, landing: .7 }
const NECTAR = { fen: .5, terraces: .3, whorl: .05 }
export const FOODS = {
  dust: ({ drift, breath, swarms }) => .08 * drift * breath * swarms,
  leaves: ({ region, drift, breath, growth }) => (GREEN[region] ?? 0) * (.2 + 1.1 * drift * breath) * growth,
  grass: ({ region, growth }) => (GRASS[region] ?? 0) * growth,
  reeds: ({ region, growth }) => (REEDS[region] ?? 0) * growth,
  nectar: ({ region, growth, breath, swarms }) => (NECTAR[region] ?? 0) * growth * (.5 + .5 * breath) * swarms,
  wrack: ({ region, afloat, breath, swarms }) => (WRACK[region] ?? 0) * (.4 + .6 * afloat * breath) * swarms,
}
// #endregion

// ---------------------------------------------------------------- who lives on it

// #region kinds
// Who is there. What .eats() does not say follows from the body, the place and the hour.
// Weights are in kilograms. swarms and giants are wishes from the desk: whoever wants none of them gets none. always: so many as the desk wishes for, because somebody has put them there.
export const KINDS = [
  animal('midge', { weighs: 2e-6, cold: true }).lives(({ wet, swarms }) => swarms > 0 ? wet : 0).awake('dusk').hides(.5).eats('dust', 'dead'),
  animal('moth', { weighs: .001, cold: true }).lives(({ nectar }) => nectar > 0).awake('night').hides(.3).eats('nectar'),
  animal('medusa', { weighs: 6, cold: true }).lives(({ region }) => region === 'fen' || region === 'terraces').eats('dust', 'midge'),
  animal('garland', { weighs: 40, cold: true }).lives(({ region }) => region === 'whorl').awake('day').eats('dust'),
  animal('flock', { weighs: .013, cold: true }).roams().lives(({ region }) => region === 'fen' || region === 'terraces' || region === 'whorl')
    .sleeps(({ region }) => region === 'throat').awake('dawn', 'dusk').hides(.6).eats('midge', 'moth'),
  animal('moorling', { weighs: 16 }).lives(({ region }) => region === 'moor').awake('day').hides(.2).eats('grass'),
  animal('stalker', { weighs: 81 }).roams().lives(({ region }) => region === 'moor' || region === 'forest' || region === 'throat')
    .awake('dusk', 'night').eats('moorling', 'coneback', 'flock'),
  animal('coneback', { weighs: 4000 }).lives(({ region, giants }) => region === 'forest' && giants > 0).awake('day').hides(.9).eats('leaves'),          // only the calves can be caught
  animal('carrier', { weighs: 9000, cold: true, mouth: 'strains' }).always(({ giants }) => Math.round(3 * giants)).lives(({ region }) => region === 'fen').awake('day').eats('reeds'),
  animal('gourdmother', { weighs: 600 }).lives(({ region, giants }) => region === 'landing' && giants > 0).awake('day').eats('reeds'),
  animal('marcher', { weighs: .3, cold: true }).lives(({ region, swarms }) => swarms > 0 && (region === 'landing' || region === 'sands')).awake('dusk').hides(.6).eats('wrack', 'dead'),
  animal('glider', { weighs: .7 }).roams().lives(({ region }) => region === 'landing' || region === 'sands').awake('day', 'dusk').eats('marcher'),
  animal('coiler', { weighs: 800, cold: true, mouth: 'strains' }).always(({ giants }) => Math.round(giants)).lives(({ region }) => region === 'sands').eats('marcher'),
  animal('sexton', { weighs: .001, cold: true, mouth: 'clears' }).lives(({ region }) => region !== 'sea'),
  animal('mushroom', { weighs: .05, cold: true }).lives(({ region }) => region === 'forest' || region === 'hollow' || region === 'throat').hides(.4).eats('litter'),
  animal('lantern', { weighs: 3 }).lives(({ region }) => region === 'forest').awake('night').eats('mushroom', 'dust'),
]
// #endregion

// ---------------------------------------------------------------- on the island itself

// #region dwellers
// So much of the drift falls into the sea around the usual island, number 7: the sum over all squares, times their size.
const SEA = 11560
// A small page that can be laid over the large island (island.js). It reads the names region, drift, wet, height, growth, swarms and giants.
// Nobody grazes in deep water, so a food counts down to 1.2 meters below the sea.
export const dwellers = ({ breath = 1, kinds = KINDS } = {}) => Object.entries(FOODS).reduce((page, [name, rule]) => page.map(name, Object.assign(all => all.region === 'sea' || all.height < -1.2 ? 0 : rule(all), { reads: [...new Set(['region', 'height', ...readsOf(rule, `the food '${name}'`)])] })),
  atlas('Dwellers').param('breath', breath, { min: 0, max: 2, step: .05, says: 'How much the shell breathes out, compared with today' })
    // How much of the drift falls into the sea, compared with the usual island.
    .once('afloat', ({ height, drift }) => drift.v.reduce((sum, v, q) => height.v[q] < 0 ? sum + v : sum, 0) * drift.cell ** 2 / SEA, { says: () => 'How much of the drift falls into the sea: 1 on the usual island.' })).once('life', community(kinds, { places: 'region', last: ['growth', 'swarms', 'giants', 'height'] }))
// #endregion

// ---------------------------------------------------------------- without an island

// #region regions
// The ten regions as rows of numbers. size: land and shallow water, in square meters, measured on the usual island, number 7. drift: how much of what the shell breathes out falls there, and how wet it is, both from 0 to 1.
export const REGIONS = [
  { name: 'landing', size: 9100, drift: .54, wet: .23, touches: ['fen', 'sands', 'whorl'] },
  { name: 'fen', size: 10300, drift: .83, wet: .29, touches: ['landing', 'forest', 'whorl'] },
  { name: 'forest', size: 15600, drift: .83, wet: .04, touches: ['fen', 'terraces', 'whorl'] },
  { name: 'terraces', size: 12800, drift: .69, wet: .02, touches: ['forest', 'throat', 'whorl'] },
  { name: 'throat', size: 8700, drift: .13, wet: .05, touches: ['terraces', 'yard', 'hollow'] },
  { name: 'hollow', size: 3300, drift: .19, wet: .04, touches: ['throat', 'whorl'] },
  { name: 'whorl', size: 17700, drift: .54, wet: .01, touches: ['landing', 'fen', 'forest', 'terraces', 'hollow', 'yard', 'moor', 'sands'] },
  { name: 'yard', size: 12600, drift: 0, wet: 0, touches: ['throat', 'moor', 'whorl'] },
  { name: 'moor', size: 15400, drift: 0, wet: 0, touches: ['yard', 'sands', 'whorl'] },
  { name: 'sands', size: 11900, drift: .03, wet: .02, touches: ['moor', 'landing', 'whorl'] },
]
// How many of everybody? regions: other numbers for some of the regions, by name, such as { moor: { size: 7000 } } or { moor: { grass: 0.6 } }.
// growth, swarms, giants: as on the desk of the island. breath: how much of the usual amount the shell breathes out.
export function lifeOn(regions = {}, { seed = 1, growth = 1, breath = 1, swarms = 1, giants = 1, without = [] } = {}) {
  const names = REGIONS.map(r => r.name); for (const n in regions) if (!names.includes(n)) fail('E727', `the island has no region called '${n}'`, nearest(n, names) ? `Did you mean '${nearest(n, names)}'?` : `There are ${names.join(', ')}.`)
  const rows = REGIONS.map(r => ({ afloat: 1, ...r, ...regions[r.name], region: r.name, growth, breath, swarms, giants })); return community(KINDS).without(...without).over(rows.map(r => ({ ...Object.fromEntries(Object.entries(FOODS).map(([f, rule]) => [f, rule(r)])), ...r })), { seed })
}
// #endregion

// #region shares
// For whoever puts them into the picture: how many there are of each kind, compared with the usual island. 1 is as usual, 0 is nobody.
export const sharesOf = (life, usual = usualLife ??= lifeOn()) => { const now = life.count(), then = usual.count(); return Object.fromEntries(Object.keys(then).map(k => [k, then[k] ? (now[k] ?? 0) / then[k] : 0])) }
let usualLife = null
// #endregion
