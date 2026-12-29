// The islets of chapter 18: small islands with a hamlet, made by a program that has faults on purpose, so that a judge can find them.
import { part, asks, random, hills, over, field, fail } from './core.js'
import { tube, turned } from './shapes.js'
import { polar, times } from './forms.js'
import { gourd, parasol, ringstone, lamp, grass, reed, land as piece } from './kit.js'

// What stands on every islet. These parts are made once, so that all copies can share their shapes.
let shared = null
const things = () => shared ??= {
  house: gourd().as('house').detail(.2), tree: part('tree').emit(parasol({ height: 5.4, wide: 2.3 })),
  stone: ringstone().detail(.3), lamp: lamp().detail(.4), grass: grass().detail(.5), reed: reed().detail(.4),
}
const REPAIRS = ['none', 'leave out', 'better place', 'stilts']
export const USUAL = { houses: [1, 2, 3, 4, 5], trees: [1, 2, 3, 4], bumps: 1.8, circle: 3.4 }

// Where everything stands on one islet. It is worked out without building anything.
export const isletPlan = (seed, { houses, trees, bumps, circle, repair = 'none' }) => {
  // #region islet
  const luck = name => random(`spot ${seed} ${name}`), rng = luck('land')
  const radius = rng(5.4, 8.6), high = rng(1.4, 2.6)
  const land = hills({ size: 7, height: bumps, layers: 2, seed })
    .plus(({ at }) => high * (1 - (at.x ** 2 + at.z ** 2) / radius ** 2))
  const on = (turn, far, [x, z] = [0, 0]) => {            // a point on the land, so far from [x, z] in this direction
    const [a, , b] = polar(turn, far)
    return [x + a, land.at(x + a, z + b), z + b]
  }
  const yards = middle => houses.map(k => on(72 * k, circle, middle))
  // #endregion

  // #region repairs
  const lowest = middle => Math.min(...yards(middle).map(([, y]) => y))
  const score = repair === 'better place' ? lowest : middle => land.at(...middle)
  const tries = Array.from({ length: 8 }, () => [rng(-3, 3), rng(-3, 3)])
  const middle = tries.reduce((best, next) => score(next) > score(best) ? next : best)
  let homes = yards(middle).map((at, i) => ({ at, turn: 72 * houses[i], stilts: 0 }))
  if (repair === 'leave out') homes = homes.filter(({ at }) => at[1] > .3)
  if (repair === 'stilts') homes = homes.map(({ at: [x, y, z], ...home }) => ({ ...home, at: [x, Math.max(y, .9), z], stilts: Math.max(0, .9 - y) }))
  // #endregion
  const grove = trees.map(k => { const r = luck(`tree ${k}`); return on(r(360), radius * r(.62, .9)) })
  return { land, radius, high, middle, homes, grove, stone: on(0, 0, middle) }
}

// Five legs under a house that would stand in the water, with a floor on top.
const legs = part('stilts')
  .emit(part('leg').shape(tube([[0, 0, 0], [.03, .5, 0], [0, 1, 0]], .06).sides(6).steps(3)).tint('wood').shade('stain').follow(({ i }) => [.8 * Math.sin(i * 1.2566), 0, .8 * Math.cos(i * 1.2566)]), times(5))
const deck = part('deck').shape(turned([[0, -.08], [1.5, -.1], [1.55, 0], [1.5, .06], [0, .08]]).sides(14)).tint('wood').shade('stain')

export const islet = asks('kit.islet', { ...USUAL, repair: 'none', house: null, tree: null, cells: 44, small: true }, (seed, { house, tree, cells, small, ...sizes }) => {
  if (!REPAIRS.includes(sizes.repair)) fail('E297', `kit.islet() knows no repair called '${sizes.repair}'`, `It has ${REPAIRS.map(r => `'${r}'`).join(', ')}.`)
  const { land, radius, homes, grove, stone } = isletPlan(seed, sizes), all = things(), high = homes.filter(h => h.stilts > .05)
  return part('islet')
    .emit(piece(land, { side: 2 * radius + 5, round: true, cells, deep: 2 }))
    .emit(all.stone.follow(stone))
    .emit((house ?? all.house).follow(({ i }) => homes[i].at).turn(({ i }) => homes[i].turn), times(homes.length))
    .emit(deck.follow(({ i }) => high[i].at), times(high.length))
    .emit(legs.follow(({ i }) => { const { at: [x, y, z], stilts } = high[i]; return [x, y - stilts - .4, z] }).size(({ i }) => [1, high[i].stilts + .4, 1]), times(high.length))
    .emit((tree ?? all.tree).follow(({ i }) => grove[i]), times(grove.length))
    .emit(all.lamp, over('land', small ? 3 : 0, { above: .3, below: .9 }))
    .emit(all.grass, over('land', small ? 18 : 0, { above: .2 }))
    .emit(all.reed, over('land', small ? 14 : 0, { above: -.5, below: .05 }))
})
