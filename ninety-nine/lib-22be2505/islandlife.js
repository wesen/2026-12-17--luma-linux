import { fail, nearest } from './core.js'
import { atlas, readsOf } from './systems.js'
import { animal, community } from './ecology.js'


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


const DARK = [14, 10], among = (...keys) => ({ region }) => keys.includes(region)
export const KINDS = [
  animal('spark', { weighs: 3e-5, cold: true }).lives(({ warmth, swarms }) => swarms > 0 && warmth > 0).hides(.5).eats('warmth', 'lint'),
  animal('moth', { weighs: .001, cold: true }).lives(({ light }) => light > 0).awake(DARK).hides(.3).eats('light'),
  animal('crust', { weighs: .5, cold: true }).lives(({ rust }) => rust > 0).hides(.7).eats('rust'),
  animal('sumplight', { weighs: 6, cold: true }).lives(among('fen', 'landing', 'throat')).awake(DARK).eats('lint', 'spark'),
  animal('slip', { weighs: .013, cold: true }).roams().lives(among('fen', 'terraces', 'whorl', 'throat', 'landing')).awake(DARK).hides(.6).eats('spark', 'moth'),
  animal('fish', { weighs: .06, cold: true }).lives(among('fen', 'landing')).awake(DARK).hides(.4).eats('film'),
  animal('longfish', { weighs: 300, cold: true, mouth: 'strains' }).always(({ giants }) => Math.round(giants)).lives(among('fen', 'landing')).awake(DARK).eats('fish'),
  animal('stilt', { weighs: 24, cold: true }).lives(({ region, giants }) => region === 'fen' && giants > 0).awake(DARK).eats('fish'),
  animal('carrier', { weighs: 3000 }).always(({ giants }) => Math.round(2 * giants)).lives(among('forest')).eats('shoots'),
  animal('grazer', { weighs: 16 }).lives(among('moor')).awake(DARK).hides(.2).eats('fibre'),
  animal('hunter', { weighs: 81 }).lives(among('moor')).awake([17, 10]).eats('grazer'),
  animal('tenant', { weighs: .9 }).lives(({ region }) => region !== 'sea' && region !== 'sands').awake(DARK).hides(.85).eats('tins', 'cap', 'crust'),
  animal('dustback', { weighs: 900, cold: true, mouth: 'strains' }).always(({ giants }) => Math.round(giants)).lives(among('sands')).eats('crust'),
  animal('folk', { weighs: 45 }).always(16).roams().lives(({ region }) => region !== 'sands' && region !== 'sea').awake(DARK).eats('film', 'cap', 'fish'),
  animal('cap', { weighs: .3, cold: true }).lives(({ region }) => region !== 'sands' && region !== 'moor' && region !== 'sea').hides(.75).eats('litter'),
  animal('mat', { weighs: .2, cold: true, mouth: 'clears' }).lives(({ region }) => region !== 'sea'),
]


export const dwellers = ({ breath = 1, kinds = KINDS } = {}) => Object.entries(FOODS).reduce((page, [name, rule]) => page.map(name, Object.assign(all => all.region === 'sea' || all.height < -1.2 ? 0 : rule(all), { reads: [...new Set(['region', 'height', ...readsOf(rule, `the food '${name}'`)])] })),
  atlas('Dwellers').param('breath', breath, { min: 0, max: 2, step: .05, says: 'How much the Exhaust breathes out, compared with today' })).once('life', community(kinds, { places: 'region', last: ['growth', 'swarms', 'giants', 'height'] }))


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
export function lifeOn(regions = {}, { seed = 1, growth = 1, breath = 1, swarms = 1, giants = 1, without = [] } = {}) {
  const names = REGIONS.map(r => r.name); for (const n in regions) if (!names.includes(n)) fail('E727', `the floor has no district called '${n}'`, nearest(n, names) ? `Did you mean '${nearest(n, names)}'?` : `There are ${names.join(', ')}.`)
  const rows = REGIONS.map(r => ({ ...r, ...regions[r.name], region: r.name, growth, breath, swarms, giants })); return community(KINDS).without(...without).over(rows.map(r => ({ ...Object.fromEntries(Object.entries(FOODS).map(([f, rule]) => [f, rule(r)])), ...r })), { seed })
}

export const sharesOf = (life, usual = usualLife ??= lifeOn()) => { const now = life.count(), then = usual.count(); return Object.fromEntries(Object.keys(then).map(k => [k, then[k] ? (now[k] ?? 0) / then[k] : 0])) }
let usualLife = null
