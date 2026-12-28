// Trees that somebody has planted in a world: a number, and where it stands. Everything else follows from the number, so three numbers are enough to keep a tree, also in the code of a world.
//   atlas({ trees: [[17, 20.5, 143]] })
import { part, aloft, fail, random } from './core.js'
import { species, breed } from './species.js'
import * as flora from './flora.js'
import { cast } from './cast.js'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const MOST = 40          // so many trees fit into the code of a world

// #region treeOf
// The tree of a number. Two parents are crossed, the child is measured, and whatever is too small, too thin or too rich is not planted (chapter 18). Gives the grammar, how large it has to be drawn, how high and how wide it gets, and the day on which nothing changes any more.
const PARENTS = [() => flora.candles, () => flora.umbel, () => flora.jugs, () => flora.balloon, () => flora.posy, () => flora.chimes, () => species(5), () => species(8), () => breed(species(9), species(39), 9), () => breed(species(10), species(60), 10), () => breed(species(16), species(66), 16)]
const known = new Map()
export function treeOf(number) {
  if (known.has(number)) return known.get(number); let made = null
  for (let k = 0; k < 7 && !made; k++) {
    const rng = random(`tree ${number} ${k}`), one = rng.pick(PARENTS)(), mate = rng.pick(PARENTS)(), plant = (one.genes && mate.genes && rng() < .6 ? breed(one, mate, number + k) : one).seed(1 + Math.floor(rng() * 900)), pieces = plant.tree({ seed: 1 }), { high } = pieces
    if (k < 6 && (!(high > .6) || pieces.length < 14 || pieces.length > 620)) continue; const wide = pieces.reduce((r, q) => Math.max(r, Math.hypot(q.frame[12], q.frame[14])), .2), size = Math.min(clamp(rng(4.6, 8.6) / Math.max(.4, high), .8, 6.5), rng(2.6, 4.4) / wide); made = { plant, size, high: high * size, wide: wide * size, ripe: pieces.ripe || 20, pieces: pieces.length }
  }
  known.set(number, made); return made
}
// #endregion
export const treeFrom = number => { const { plant, size } = treeOf(number); return plant.size(size).as('planted') }

// The trees of a world, each of them one surface. Where the land has gone under since then, no tree stands.
export function plantedIn(world) {
  let all = part('orchard'); const { height } = world.tables
  for (const [n, x, z] of world.options.trees ?? []) { const y = height.at(x, z); if (y > -.1) all = all.emit(part('planted').shape(cast(treeFrom(n), { triangles: 7000, seed: 1 })), aloft([[x, y - .05, z]])) }
  return all
}
export const checkTrees = list => { if (list !== undefined && !(Array.isArray(list) && list.length <= MOST && list.every(t => Array.isArray(t) && Number.isInteger(t[0]) && t[0] > 0 && t[0] < 1e4 && Math.abs(t[1]) < 480 && Math.abs(t[2]) < 480))) fail('E605', 'atlas({ trees }) takes a list of trees, each with its number, x and z', `For example { trees: [[17, 20.5, 143]] }, and not more than ${MOST}.`) }
