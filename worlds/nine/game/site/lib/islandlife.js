// Who lives on a floor: what there is to live on in its ten districts, the kinds that live on it, and how many of each there are.
//   const life = island({ growth: 0.5 }).with(dwellers()).get('life')          // from the maps of the floor itself, so it holds for every floor
//   life.count('moor', { hour: 19 })                                            // { grazer: 44, hunter: 0.4, … }
//   lifeOn({ moor: { size: 7000 } }, { growth: 0.5 })                           // the same from ten rows of numbers, in some milliseconds, without a floor
// It draws nothing. There is no sun here and no soil. Whatever lives here lives on light that somebody has left on, on rust, on warmth, and on what is damp.
import { fail, nearest } from './core.js'
import { atlas, readsOf } from './systems.js'
import { animal, community } from './ecology.js'

// ---------------------------------------------------------------- what there is to live on

// #region foods
// Kilograms on a square meter in a year, without water. The names are the keys of the districts, and a number is what a district has of it at the usual growth.
// Lint is what the Exhaust blows out, and it comes down where the draught lets it fall. Shoots are everything that grows on the current in old cables, and lint is what they are made of, so they need both.
// Film grows on whatever stands in black water. Tins are what people have left here in four hundred years, and somebody still finds some of them. Rust is there wherever iron is, warmth where a pipe is warm, and light where a lamp burns.
const SHOOTS = { forest: 1, fen: .5, terraces: .35, whorl: .35, hollow: .5, throat: .3, landing: .1, yard: .12 }, FIBRE = { moor: 1.15, terraces: .08, landing: .05 }, FILM = { fen: 1.4, landing: .55, throat: .12, sands: .1 }
const RUST = { sands: 1.7, yard: .9, throat: .45, landing: .45, moor: .2, terraces: .15 }, LIGHT = { fen: .13, landing: .12, terraces: .11, whorl: .08, forest: .05, hollow: .05, yard: .03 }, WARMTH = { throat: .5, yard: .2, hollow: .16, whorl: .12, terraces: .1, landing: .05 }
const TINS = { terraces: .42, landing: .34, fen: .3, whorl: .26, yard: .24, throat: .16, forest: .10, hollow: .14 }
export const FOODS = {
  lint: ({ drift, breath, swarms }) => .08 * drift * breath * swarms,
  shoots: ({ region, drift, breath, growth }) => (SHOOTS[region] ?? 0) * (.2 + 1.1 * drift * breath) * growth,
  fibre: ({ region, growth }) => (FIBRE[region] ?? 0) * growth,
  film: ({ region, growth, swarms }) => (FILM[region] ?? 0) * growth * swarms,
  rust: ({ region }) => RUST[region] ?? 0,
  tins: ({ region }) => TINS[region] ?? 0,
  light: ({ region, swarms }) => (LIGHT[region] ?? 0) * swarms,
  warmth: ({ region, breath, swarms }) => (WARMTH[region] ?? 0) * (region === 'throat' ? breath : .5 + .5 * breath) * swarms,
}
// #endregion

// ---------------------------------------------------------------- who lives on it

// #region kinds
// Who is there. What .eats() does not say follows from the body, the place and the hour.
// Weights are in kilograms. swarms and giants are wishes from the desk: whoever wants none of them gets none. always: so many as the desk wishes for, because somebody has put them there.
// Nearly everybody is awake as long as it is dark. When the Great Lamp passes, between half past ten and half past one, they hide.
const DARK = [14, 10], among = (...keys) => ({ region }) => keys.includes(region)
export const KINDS = [
  // Three that live on what nobody else can use.
  animal('spark', { weighs: 3e-5, cold: true }).lives(({ warmth, swarms }) => swarms > 0 && warmth > 0).hides(.5).eats('warmth', 'lint'),
  animal('moth', { weighs: .001, cold: true }).lives(({ light }) => light > 0).awake(DARK).hides(.3).eats('light'),
  animal('crust', { weighs: .5, cold: true }).lives(({ rust }) => rust > 0).hides(.7).eats('rust'),
  // In the air and in the water.
  animal('sumplight', { weighs: 6, cold: true }).lives(among('fen', 'landing', 'throat')).awake(DARK).eats('lint', 'spark'),
  animal('slip', { weighs: .013, cold: true }).roams().lives(among('fen', 'terraces', 'whorl', 'throat', 'landing')).awake(DARK).hides(.6).eats('spark', 'moth'),
  animal('fish', { weighs: .06, cold: true }).lives(among('fen', 'landing')).awake(DARK).hides(.4).eats('film'),
  animal('longfish', { weighs: 300, cold: true, mouth: 'strains' }).always(({ giants }) => Math.round(giants)).lives(among('fen', 'landing')).awake(DARK).eats('fish'),
  animal('stilt', { weighs: 24, cold: true }).lives(({ region, giants }) => region === 'fen' && giants > 0).awake(DARK).eats('fish'),
  // On the ground.
  animal('carrier', { weighs: 3000 }).always(({ giants }) => Math.round(2 * giants)).lives(among('forest')).eats('shoots'),
  animal('grazer', { weighs: 16 }).lives(among('moor')).awake(DARK).hides(.2).eats('fibre'),
  animal('hunter', { weighs: 81 }).lives(among('moor')).awake([17, 10]).eats('grazer'),
  animal('tenant', { weighs: .9 }).lives(({ region }) => region !== 'sea' && region !== 'sands').awake(DARK).hides(.85).eats('tins', 'cap', 'crust'),
  animal('dustback', { weighs: 900, cold: true, mouth: 'strains' }).always(({ giants }) => Math.round(giants)).lives(among('sands')).eats('crust'),
  animal('folk', { weighs: 45 }).always(16).roams().lives(({ region }) => region !== 'sands' && region !== 'sea').awake(DARK).eats('film', 'cap', 'fish'),
  // Those who take what is left over.
  animal('cap', { weighs: .3, cold: true }).lives(({ region }) => region !== 'sands' && region !== 'moor' && region !== 'sea').hides(.75).eats('litter'),
  animal('mat', { weighs: .2, cold: true, mouth: 'clears' }).lives(({ region }) => region !== 'sea'),
]
// #endregion

// ---------------------------------------------------------------- on the floor itself

// #region dwellers
// A small page that can be laid over a floor (island.js). It reads the names region, drift, height, growth, swarms and giants.
// Nobody feeds in deep water, so a food counts down to 1.2 meters below its surface.
export const dwellers = ({ breath = 1, kinds = KINDS } = {}) => Object.entries(FOODS).reduce((page, [name, rule]) => page.map(name, Object.assign(all => all.region === 'sea' || all.height < -1.2 ? 0 : rule(all), { reads: [...new Set(['region', 'height', ...readsOf(rule, `the food '${name}'`)])] })),
  atlas('Dwellers').param('breath', breath, { min: 0, max: 2, step: .05, says: 'How much the Exhaust breathes out, compared with today' })).once('life', community(kinds, { places: 'region', last: ['growth', 'swarms', 'giants', 'height'] }))
// #endregion

// ---------------------------------------------------------------- without a floor

// #region regions
// The ten districts as rows of numbers. size: land and shallow water, in square meters, measured on the usual floor, number 7. drift: how much of what the Exhaust breathes out falls there, from 0 to 1.
export const REGIONS = [
  { name: 'landing', size: 6880, drift: .42, touches: ['fen', 'sands', 'whorl'] },
  { name: 'fen', size: 9700, drift: .82, touches: ['landing', 'forest', 'whorl'] },
  { name: 'forest', size: 17120, drift: .82, touches: ['fen', 'terraces', 'whorl'] },
  { name: 'terraces', size: 12800, drift: .67, touches: ['forest', 'throat', 'whorl'] },
  { name: 'throat', size: 10090, drift: .13, touches: ['terraces', 'yard', 'hollow'] },
  { name: 'hollow', size: 2700, drift: .12, touches: ['throat', 'whorl'] },
  { name: 'whorl', size: 16800, drift: .53, touches: ['landing', 'fen', 'forest', 'terraces', 'hollow', 'yard', 'moor', 'sands'] },
  { name: 'yard', size: 13080, drift: 0, touches: ['throat', 'moor', 'whorl'] },
  { name: 'moor', size: 15330, drift: 0, touches: ['yard', 'sands', 'whorl'] },
  { name: 'sands', size: 11770, drift: .02, touches: ['moor', 'landing', 'whorl'] },
]
// How many of everybody? regions: other numbers for some of the regions, by name, such as { moor: { size: 7000 } } or { moor: { grass: 0.6 } }.
// growth, swarms, giants: as on the desk. breath: how much of the usual amount the Exhaust breathes out.
export function lifeOn(regions = {}, { seed = 1, growth = 1, breath = 1, swarms = 1, giants = 1, without = [] } = {}) {
  const names = REGIONS.map(r => r.name); for (const n in regions) if (!names.includes(n)) fail('E727', `the floor has no district called '${n}'`, nearest(n, names) ? `Did you mean '${nearest(n, names)}'?` : `There are ${names.join(', ')}.`)
  const rows = REGIONS.map(r => ({ ...r, ...regions[r.name], region: r.name, growth, breath, swarms, giants })); return community(KINDS).without(...without).over(rows.map(r => ({ ...Object.fromEntries(Object.entries(FOODS).map(([f, rule]) => [f, rule(r)])), ...r })), { seed })
}
// #endregion

// #region shares
// For whoever puts them into the picture: how many there are of each kind, compared with the usual floor. 1 is as usual, 0 is nobody.
export const sharesOf = (life, usual = usualLife ??= lifeOn()) => { const now = life.count(), then = usual.count(); return Object.fromEntries(Object.keys(then).map(k => [k, then[k] ? (now[k] ?? 0) / then[k] : 0])) }
let usualLife = null
// #endregion
