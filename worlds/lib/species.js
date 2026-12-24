// Species: a program that writes rules. A handful of numbers, the genes, become a grammar with the names of chapter 6,
// and the grammar can be printed as source, changed by hand, and bred.
import { asks, random, clamp, fail, kindOf, stateOf } from './core.js'
import { rules } from './grow.js'
import * as kit from './kit.js'

// #region genes
// The genes, each with the least and the most that chance may give it. All of them are numbers.
export const GENES = {
  stems: [2, 9], forks: [1, 3], long: [.3, 1.1], wide: [.04, .28], bend: [-24, 24], rise: [-.3, .6], lean: [0, 48], turn: [90, 180], shrink: [.74, 1],
  leaves: [0, 7], leafLong: [.3, 1.5], leafWide: [.08, .5], leafLean: [30, 110], leafBend: [-40, 80], leafFrom: [0, .9],
  arms: [0, 7], armLong: [.2, 1.3], armLean: [30, 110], armRise: [-1, 1], armFrom: [0, 8],
  flowers: [1, 4], flowerSize: [.2, .7], flowerLean: [0, 60],
  stemLook: [0, 5], leafLook: [0, 4], flowerLook: [0, 7],
  likes: [0, 1],                                               // where it does best, for a species that feels something
}
// #endregion
// The parts that a species can wear, as source and as the part that this source makes.
const LOOKS = {
  stemLook: [
    ["kit.stem().tint('moss').shade('under')", () => kit.stem().tint('moss').shade('under')],
    ["kit.stem().tint('barkHi').shade('dark')", () => kit.stem().tint('barkHi').shade('dark')],
    ["kit.stem({ ridges: 6, depth: 0.16 }).marks('skin').tint('mint').shade('under')", () => kit.stem({ ridges: 6, depth: .16 }).marks('skin').tint('mint').shade('under')],
    ["kit.stem().tint('petal').shade('wine')", () => kit.stem().tint('petal').shade('wine')],
    ["kit.stem({ ridges: 5, twist: 40 }).marks('agate').tint('stone').shade('slate')", () => kit.stem({ ridges: 5, twist: 40 }).marks('agate').tint('stone').shade('slate')],
  ],
  leafLook: [
    ['kit.leaf()', () => kit.leaf()], ["kit.paddle().fade('petal')", () => kit.paddle().fade('petal')],
    ["kit.plume().tint('turf').fade('mint')", () => kit.plume().tint('turf').fade('mint')], ["kit.leaf().tint('petal').fade('flower').shade('wine')", () => kit.leaf().tint('petal').fade('flower').shade('wine')],
  ],
  flowerLook: [
    ['kit.blossom({ rings: 1 })', () => kit.blossom({ rings: 1 })], ['kit.bulb()', () => kit.bulb()], ['kit.puff({ threads: 60 })', () => kit.puff({ threads: 60 })], ['kit.jug()', () => kit.jug()],
    ['kit.bladder()', () => kit.bladder()], ['kit.bell()', () => kit.bell()], ["kit.crown({ leaves: 40 }).tint('flower').fade('petal').shade('wine')", () => kit.crown({ leaves: 40 }).tint('flower').fade('petal').shade('wine')],
  ],
}
const tidy = v => +v.toFixed(2)

// #region written
// From genes to rules. Each rule is first a small table. From this table come both the lambda that runs and the text that
// is printed, so the two cannot disagree. count is how many pieces a line makes: n of them, on the levels from `from` to `to`.
function tableOf(g) {
  const last = Math.round(g.stems) - 1, forks = Math.floor(g.forks), fork = forks > 1 ? Math.min(last, forks > 2 ? 3 : 5) : last, turn = [90, 120, 137.5, 180][clamp(Math.floor((g.turn - 90) / 22.5), 0, 3)]
  const arms = Math.floor(g.arms), leaves = Math.floor(g.leaves), flowers = Math.floor(g.flowers), from = Math.min(fork, Math.round(g.armFrom)), droop = g.armRise < -.3
  const flower = { name: 'Flower', how: flowers > 1 ? { tilt: Math.round(g.flowerLean) } : {}, n: flowers }
  return {
    Stem: { grow: [tidy(g.long), tidy(g.wide)], likes: tidy(g.likes), bend: Math.round(g.bend), any: true, rise: tidy(g.rise), make: [
      fork > 0 && { name: 'Stem', n: forks, to: fork - 1, how: { tilt: forks > 1 ? Math.round(12 + g.lean) : 0, turn, size: tidy(g.shrink) } },
      leaves > 0 && { name: 'Leaf', n: leaves, how: { at: [tidy(g.leafFrom), 1], turn: 137.5, tilt: Math.round(g.leafLean) } },
      arms > 0 && { name: 'Arm', n: forks > 1 ? 1 : arms, from, how: { at: .9, tilt: Math.round(g.armLean), turn: forks > 1 ? 137.5 : tidy(360 / arms) } },
      { ...flower, from: fork },
    ].filter(Boolean) },
    ...(arms > 0 && { Arm: { grow: [tidy(g.armLong), tidy(g.wide * .4)], rise: tidy(g.armRise), make: [{ name: 'Flower', n: 1, how: droop ? { size: .8 } : { size: .8 } }] } }),
    ...(leaves > 0 && { Leaf: { grow: [tidy(g.leafLong), tidy(Math.min(g.leafWide, g.leafLong * .7))], bend: Math.round(g.leafBend), make: [] } }),
    Flower: { grow: [tidy(g.flowerSize)], make: [] },
  }
}
// How well does a plant do that likes a value of 0.35, say, where it finds another one? 1.5 at best, and never less than 0.3.
const fit = (value, likes) => Math.max(.3, 1.5 - 2 * Math.abs(value - likes))
const reach = (m, level) => (m.from === undefined || level >= m.from) && (m.to === undefined || level <= m.to) ? m.n : 0
const ruleOf = (r, feels) => it => {
  let q = it.grow(feels ? r.grow[0] * fit(it.at[feels], r.likes) : r.grow[0], r.grow[1])
  if (r.bend) q = r.any ? q.bend(r.bend, it.rng(360)) : q.bend(r.bend)
  if (r.rise) q = q.rise(r.rise)
  for (const m of r.make) q = q.make(m.name, reach(m, it.level), m.how)
  return q
}
const lineOf = m => {
  const test = [m.from > 0 && `it.level >= ${m.from}`, m.to !== undefined && `it.level <= ${m.to}`].filter(Boolean).join(' && ')
  const how = Object.entries(m.how).filter(([k, v]) => v || k === 'at').map(([k, v]) => `${k}: ${Array.isArray(v) ? `[${v.join(', ')}]` : v}`).join(', ')
  return `.make('${m.name}', ${test ? `${test} ? ${m.n} : 0` : m.n}${how ? `, { ${how} }` : ''})`
}
const textOf = (r, feels) => `it => it.grow(${feels ? `${r.grow[0]} * Math.max(0.3, 1.5 - 2 * Math.abs(it.at.${feels} - ${r.likes}))` : r.grow[0]}${r.grow.length > 1 ? `, ${r.grow[1]}` : ''})${r.bend ? `.bend(${r.bend}${r.any ? ', it.rng(360)' : ''})` : ''}${r.rise ? `.rise(${r.rise})` : ''}${r.make.map(m => '\n  ' + lineOf(m)).join('')}`
// #endregion

const lookOf = (g, key) => LOOKS[key][clamp(Math.floor(g[key]), 0, LOOKS[key].length - 1)]
function made(genes, feels = null) {
  const table = tableOf(genes), names = Object.keys(table), looks = { Stem: 'stemLook', Arm: 'stemLook', Leaf: 'leafLook', Flower: 'flowerLook' }
  const written = Object.fromEntries(names.map(n => [n, Object.assign(ruleOf(table[n], n === 'Stem' && feels), { text: textOf(table[n], n === 'Stem' && feels) })]))
  const plant = rules('Stem', written).limit(20).budget(900).dress(Object.fromEntries(names.map(n => [n, lookOf(genes, looks[n])[1]()])))
  return rules.from({ ...stateOf(plant), genes, feels, wears: Object.fromEntries(names.map(n => [n, lookOf(genes, looks[n])[0]])) })
}

// A species from a number: every gene is drawn at random between its least and its most.
// feels names a field, such as 'light'. The stems then grow longest where the field has the value that the species likes.
export const species = asks('species', { feels: null }, (seed, { feels }) => {
  const rng = random(`species ${seed}`)
  return made(Object.fromEntries(Object.entries(GENES).map(([name, [least, most]]) => [name, rng(least, most)])), feels)
})

// #region breed
// A child of two species. Every gene comes from one of the parents, and a coin decides from which.
// Now and then a gene changes a little: change is the chance for that, and how far it may move, as a share of its range.
export const breed = asks('breed', { change: .12 }, (a, b, seed, { change }) => {
  for (const p of [a, b]) if (kindOf(p) !== 'part' || !stateOf(p).genes) fail('E196', 'breed() takes two species', 'For example breed(species(3), species(8), 1).')
  const rng = random(`child ${seed}`), genes = {}
  for (const name in GENES) {
    const [least, most] = GENES[name], coin = rng(), luck = rng(), step = rng(-1, 1)
    const gene = stateOf(coin < .5 ? a : b).genes[name]
    genes[name] = luck < change ? clamp(gene + 2 * change * step * (most - least), least, most) : gene
  }
  return made(genes, stateOf(a).feels)
})
// #endregion
