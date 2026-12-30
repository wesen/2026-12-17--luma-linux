// What lies in the storeroom: everything that the valley is made of, in five rows, and each with a name, a sentence, and the numbers that one can turn.
//   stock()             [{ key: 'things', title: 'Things', items: [item, …] }, …]
//   itemOf('chest')     { key, name, says, make, numbers, group, box }. make takes the numbers, and any of them may be left out. box: how large it usually is, known by heart (stockboxes.js), so that a shelf can be filled before anything is made
//   wrongOf('eyed')     the same for one of the nine operations
//   SCOPE               every name that a program in the storeroom may use (recipe.js)
// The words come from the register (register.js), wherever somebody has written there. No page, and no drawing.
import * as library from './reverie.js'
import { asks, part, aloft } from './core.js'
import { shelf } from './wares.js'
import * as household from './household.js'
import * as writings from './writings.js'
import * as wares from './wares.js'
import * as wrongs from './wrongs.js'
import { fish } from './laidout.js'
import { greens } from './greens.js'
import { house } from './houses.js'
import { figure, WEAR } from './figure.js'
import { visage } from './visage.js'
import * as landmarks from './landmarks.js'
import { called } from './register.js'
import { BOXES } from './stockboxes.js'

const once = aloft([[0, 0, 0]]), usualOf = v => Array.isArray(v) ? v[0] : v?.of ? v.of[0] : v
// A maker with numbers, as the wares have them. draw gets all of them.
const maker = (name, says, numbers, draw) => { const make = asks(`stock.${name}`, { seed: 1, ...Object.fromEntries(Object.entries(numbers).map(([k, v]) => [k, usualOf(v)])) }, draw); make.about = { name, says, numbers }; return make }

// #region people
// Somebody whose measures are usual, but for one. arms, legs, neck: how many times as long as usual.
export const someone = maker('someone', 'Somebody. Only one measure is wrong.', { wear: { of: Object.keys(WEAR) }, high: [1.7, .3, 9, .05], legs: [1, .3, 5, .05], arms: [1, .3, 5, .05], neck: [1, .4, 16, .1], elbows: [1, 0, 6, 1], face: [.7, 0, 1.2, .05] }, ({ wear, high, legs, arms, neck, elbows, face, seed }) => figure({ wear, high, seed, leg: ({ usual }) => usual * legs, arm: ({ usual }) => usual * arms, neck: ({ usual }) => usual * neck, ...elbows !== 1 && { elbows }, face: { open: face } }, { weight: .3 }))
export const head = maker('head', 'A head, for whoever has lost his.', { hair: { of: ['cap', 'knot', 'long', 'up', 'none'] }, open: [.8, 0, 1.2, .05], gape: [0, 0, 1, .05], nest: [0, 0, 4, 1], long: [0, 0, 2, .05], double: [0, 0, 1, .05], blank: [0, 0, 1, .05], bare: [0, 0, 1, .05], melt: [0, 0, 1, .05], smile: [.1, -1, 1, .05], eyes: [2, 0, 5, 1] }, ({ seed, ...o }) => part('head').emit(visage({ ...o, seed, stump: .05 }), aloft([[0, .13, 0]])))
// #endregion

// #region houses
const HOUSE = { lit: [.45, 0, 1, .05], lean: [1, 0, 3, .1], over: [1, .5, 1.8, .05] }, housed = (kind, more = {}) => ({ seed, ...o }) => { const own = { ...o }; for (const k in own) if (own[k] === usualOf({ ...HOUSE, ...more }[k])) delete own[k]; return house(kind, { seed, ...own }) }
export const thatched = maker('thatched', 'One storey under a roof as high as a tree.', HOUSE, housed('thatch')), tiled = maker('tiled', 'Plaster, gables, and a gutter that is full.', HOUSE, housed('tiles')), tallhouse = maker('tallhouse', 'Every storey leans out a little farther than the one below it.', { ...HOUSE, floors: [2, 2, 5, 1] }, housed('tall', { floors: [2, 2, 5, 1] })), shed = maker('shed', 'Boards, and stones on the roof so that it stays.', HOUSE, housed('shed'))
// The landmarks have no numbers: each of them exists once.
const MARKS = ['signal', 'waitroom', 'bell', 'ringing', 'smalllight', 'fieldhand', 'listener', 'paperdoors', 'drying', 'ferry', 'tenpasttwo']
// #endregion

// #region programs
// What one can write there: a few programs to begin with. The first ones only put operations into each other, the later ones give them lambdas, and the last ones build something of their own, and then it happens to all of it.
const PROGRAMS = [
  ['He is awake', 'One of them is open.', 'eyed(\n  faced(lantern()),\n  { open: ({ t }) => .5 + .5 * Math.sin(t) })'],
  ['Practice', 'It plays by itself. Somebody has taken it apart to find out why.', "sliced(\n  handed(piano(), { many: 2, strength: 1 }),\n  { many: 7, along: 'side', apart: .2,\n    by: ({ i }) => [0, .12 * (i % 2), 0] })"],
  ['Family', 'All of them are in there.', 'haired(\n  nested(doll(), { depth: 5, small: .8, strength: 1 }),\n  { share: .6 })'],
  ['Too many windows', 'It looks at you with some of them.', "eyed(tallhouse({ floors: 4 }), {\n  many: 9,\n  open: ({ i, t }) => Math.sin(t * .7 + 2 * i) > -.4 ? 1 : 0 })"],
  ['For one night', 'Somebody has stacked them. They do not fall.', "part('stack').emit(\n  eyed(chest()),\n  aloft(Array.from({ length: 5 }, (_, i) =>\n    [.12 * Math.sin(2 * i), .94 * i, 0, 14 * Math.sin(3 * i)])))"],
  ['Caravan', 'They go home on foot.', "part('caravan').emit(\n  handed(suitcase(), { many: 4 }),\n  aloft([-1, 0, 1].map(i => [.95 * i, 0, .2 * i, 8 * i])))"],
]
// #endregion

// #region stock
let kept = null; const GROUPS = [['things', 'Things'], ['writings', 'Written on'], ['grows', 'What grows'], ['people', 'Somebody'], ['houses', 'Houses'], ['programs', 'Put together']]
function itemsOf(group) {
  const from = (make, key, words = called(key, 'things')) => ({ key, make, group, name: words?.name ?? make.about.name, says: words?.lamp || words?.told || make.about.says, numbers: make.about.numbers })
  if (group === 'things') { const papers = new Set(Object.values(writings)); return shelf().filter(m => !papers.has(m)).map(m => from(m, m.about.name)) }
  if (group === 'writings') return shelf().filter(m => Object.values(writings).includes(m)).map(m => from(m, m.about.name, null))
  if (group === 'grows') return greens().map(({ name, says, make, numbers }) => ({ key: keyOf(make) ?? name, make, group, name: name[0].toUpperCase() + name.slice(1), says, numbers })).filter(q => SCOPE[q.key])
  if (group === 'programs') return PROGRAMS.map(([name, says, text], i) => ({ key: `program ${i + 1}`, group, name, says, text, make: null, numbers: {} }))
  if (group === 'people') return [someone, head].map(m => from(m, m.about.name, null))
  return [...[thatched, tiled, tallhouse, shed].map(m => from(m, m.about.name, null)), ...MARKS.map(key => { const w = called(key, 'marks'); return { key, make: SCOPE[key], group, name: w?.name ?? key, says: w?.told ?? '', numbers: {} } })]
}
const keyOf = make => Object.keys(library.kit).find(k => library.kit[k] === make), CALLED = { stationsign: 'Station sign', lostproperty: 'Lost property', papertag: 'Tag', strip: 'Strip of paper', bookpage: 'Page of a book', chalkboard: 'Chalk board', tallhouse: 'Tall house', thatched: 'Thatched house', tiled: 'Tiled house', someone: 'Somebody', head: 'Head' }, title = s => CALLED[s] ?? s[0].toUpperCase() + s.slice(1)
export const stock = () => kept ??= GROUPS.map(([key, name]) => ({ key, title: name, items: itemsOf(key).map(q => ({ ...q, name: title(q.name), box: BOXES[q.key] ?? null })) }))
export const itemOf = key => stock().flatMap(g => g.items).find(q => q.key === key && q.make) ?? null
export const wrongOf = key => { const op = wrongs.operations().find(o => o.about.name === key); if (!op) return null; const w = called(key, 'wrongs'); return { key, make: op, name: w?.name ?? title(key), says: w?.told ?? op.about.says, numbers: op.about.numbers } }
export const wrongKeys = () => wrongs.operations().map(o => o.about.name)
// #endregion

// #region scope
const pieces = ({ LOOKS: _, COLOR: __, shelf: ___, ware: ____, ...rest }) => rest
export const SCOPE = { ...library, ...library.kit, ...pieces(wares), ...household, ...writings, fish, ...Object.fromEntries(wrongs.operations().map(o => [o.about.name, o])), placed: wrongs.placed, someone, head, figure, visage, house, thatched, tiled, tallhouse, shed, ...Object.fromEntries(MARKS.map(key => [key, () => part(key).emit(landmarks.at(key, null, null, true), once)])) }
// #endregion
