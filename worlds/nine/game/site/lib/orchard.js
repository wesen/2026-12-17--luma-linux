// Lights that somebody has planted in a world: a number, and where it stands. Everything else follows from the number, so three numbers are enough to keep one of them, also in the code of a world.
//   atlas({ trees: [[17, 20.5, 143]] })
import { part, aloft, fail, random } from './core.js'
import { rules } from './grow.js'
import { orb, turned } from './shapes.js'
import { mood } from './dark.js'
import * as kit from './kit.js'
import { cast } from './cast.js'

export const MOST = 40          // so many of them fit into the code of a world

// #region treeOf
// The plant of a number. It is made of cable and of old labels, and at its ends it gives light. There are three ways to grow: one bends over like a lamp beside a road, one forks again and again, and one is a tuft of thin wires. No two of them are equal.
// Gives the grammar, how large it has to be drawn, how high and how wide it gets, the day on which nothing changes any more, and lamp: where its largest light hangs.
const wire = kit.stem().marks('plain').tint('slate').shade('ink').fade('stain'), tag = kit.leaf({ width: .34, curl: .2 }).marks('plain').tint('stone').shade('slate').fade('foam')
const bulb = (hue, slim) => part('bulb').shape(turned([[.001, 0], [.10, .02], [.24 * slim, .22], [.30 * slim, .52], [.22 * slim, .80], [.07, .97], [.001, 1]])).marks('plain').tint(hue).shade(hue).tone('white').glow(mood.breathes(.95))
const FORMS = [
  rng => { const n = rng.pick([8, 9, 10, 12]), last = rng(20, 27), arms = rng.pick([0, 0, 1]); return rules('Stem', {
    Stem: it => it.grow(.44, .085 - .004 * it.level).bend(it.level < .55 * n ? 3 : last).make('Stem', it.level < n - 1 ? 1 : 0, { size: .96 }).make('Leaf', it.level > 0 && it.level % 2 ? 2 : 0, { at: .5, tilt: 62, turn: 90 + 40 * it.level }).make('Arm', arms && it.level > .5 * n && it.level < n - 1 ? 1 : 0, { tilt: 84 }).make('Flower', it.level < n - 1 ? 0 : 1),
    Arm: it => it.grow(.34, .03).rise(-1).make('Flower', 1, { size: .55 }), Leaf: it => it.grow(.42, .12).bend(20), Flower: it => it.grow(.62) }).limit(16) },
  rng => { const two = rng(16, 30), n = rng.pick([5, 6]), long = rng(.5, .8); return rules('Stem', {
    Stem: it => it.grow(it.level ? long : 1.1, .11 * .72 ** it.level).bend(it.level ? rng.pick([-8, 9]) : 4).make('Stem', it.level < n - 1 ? (it.level % 2 ? 1 : 2) : 0, { tilt: it.level % 2 ? 6 : two, turn: 97 + 40 * it.level, size: .9 }).make('Leaf', it.level > 0 && it.level < n - 1 ? 2 : 0, { at: .7, tilt: 70, turn: 170 }).make('Flower', it.level < n - 1 ? 0 : 1),
    Leaf: it => it.grow(.36, .11).bend(30), Flower: it => it.grow(.34) }).limit(9) },
  rng => { const n = rng.pick([7, 9, 12, 15]), lean = rng(20, 44), more = rng(9, 17); return rules('Heart', {
    Heart: it => it.grow(.05).make('Stem', n, { tilt: ({ rng }) => rng(.25 * lean, lean), turn: ({ rng }) => rng(125, 150) }),
    Stem: it => it.grow(.52, .035).bend(it.level < 3 ? 3 : more).make('Stem', it.level < 7 ? 1 : 0, { size: .95 }).make('Leaf', it.level === 2 ? 1 : 0, { at: .6, tilt: 60 }).make('Flower', it.level < 7 ? 0 : 1), Leaf: it => it.grow(.34, .1).bend(30), Flower: it => it.grow(.24) }).limit(10) },
]
const HUES = ['mint', 'petal', 'mint', 'flower', 'light'], known = new Map()
export function treeOf(number) {
  if (known.has(number)) return known.get(number)
  const rng = random(`light ${number}`), k = Math.floor(rng(3)), hue = HUES[Math.floor(rng(5))], plant = FORMS[k](rng).dress({ ...k > 1 && { Heart: null }, Stem: wire, ...k < 1 && { Arm: wire }, Leaf: tag, Flower: bulb(hue, rng(.7, 1.15)) }).seed(1 + Math.floor(rng(900))), pieces = plant.tree({ seed: 1 }), size = (k > 1 ? rng(1.1, 1.7) : rng(1.9, 3.1)) / Math.max(.4, pieces.high)
  const wide = size * pieces.reduce((r, q) => Math.max(r, Math.hypot(q.frame[12], q.frame[14])), .2), ends = pieces.filter(q => q.name === 'Flower').map(({ frame: f, length: l = 1 }) => [f[12] + .5 * l * f[4], f[13] + .5 * l * f[5], f[14] + .5 * l * f[6], l]), top = ends.sort((a, b) => b[3] - a[3] || b[1] - a[1])[0] ?? [0, 1, 0, .3]
  const made = { plant, size, hue, high: pieces.high * size, wide, ripe: pieces.ripe || 20, pieces: pieces.length, lamp: top.slice(0, 3).map(v => v * size) }; known.set(number, made); return made
}
// #endregion
export const treeFrom = number => { const { plant, size } = treeOf(number); return plant.size(size).as('planted') }
// Its light falls on what stands around it. on: a number, or a lambda.
export const lightOf = (number, on = .9) => { const { hue } = treeOf(number); return part('lamp').shape(orb({ size: .03, detail: 0 })).marks('plain').tint(hue).shade(hue).tone('white').glow(on) }

// The planted lights of a world, each of them one surface. Where there is only water, none stands.
export function plantedIn(world) {
  let all = part('orchard'); const { height } = world.tables
  for (const [n, x, z] of world.options.trees ?? []) { const y = height.at(x, z), { lamp: [a, b, c] } = treeOf(n); if (y > -.1) all = all.emit(part('planted').shape(cast(treeFrom(n), { triangles: 3000, seed: 1 })), aloft([[x, y - .05, z]])).emit(lightOf(n), aloft([[x + a, y + b, z + c]])) }
  return all
}
export const checkTrees = list => { if (list !== undefined && !(Array.isArray(list) && list.length <= MOST && list.every(t => Array.isArray(t) && Number.isInteger(t[0]) && t[0] > 0 && t[0] < 1e4 && Math.abs(t[1]) < 480 && Math.abs(t[2]) < 480))) fail('E605', 'atlas({ trees }) takes a list of trees, each with its number, x and z', `For example { trees: [[17, 20.5, 143]] }, and not more than ${MOST}.`) }
