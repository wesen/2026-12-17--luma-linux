// What grows in the composed chapters, and where. The other parts of the way say how many of each kind there are, and chance does the rest. Here each kind has a place.
//
// Three rules hold for all of it (see chapter 7 of the book "First Light"):
//   1. Plants stand in groups. All kinds ask the same question, how deep inside of a group a place lies. So the tall ones stand in the middle, the low ones around them, and between the groups there is room.
//   2. Every kind belongs somewhere: at the foot of the rock, on its ledges, at the water, in the sun.
//   3. Lines of sight stay free. compose.js lists them.
import { noise } from '../lib/core.js'
import { COMPOSED } from './compose.js'
import { groundAt, spotOf } from './valley.js'

const all = name => Object.values(COMPOSED).flatMap(c => c[name] ?? []), views = all('views'), groves = all('groves'), smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
const LINES = views.map(({ from, to, turn = 0, long = 0, wide, high }) => { const a = spotOf(...from), k = turn * Math.PI / 180; return { a, b: to ? spotOf(...to) : [a[0] + long * Math.sin(k), a[1] - long * Math.cos(k)], wide, high } })
const GROVES = groves.map(({ at, r, deep = 1 }) => ({ p: spotOf(...at), r, deep }))
const CLEARINGS = Object.values(COMPOSED).flatMap(c => (c.open ?? []).map(({ at, r, high = .6 }) => ({ p: spotOf(...at), r, high })))
/** How tall a plant may be here, in meters. */
export function limit(x, z) {
  let most = 99
  for (const { a: [ax, az], b: [bx, bz], wide, high } of LINES) { const u = bx - ax, v = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * u + (z - az) * v) / (u * u + v * v))), d = Math.hypot(x - ax - t * u, z - az - t * v); if (d < wide + 2) most = Math.min(most, high + 6 * Math.max(0, d - wide)) }
  return most
}
/** Clearings (`open` in compose.js): how tall something may be that grows here. reach: how far it reaches to the side. */
export function openAt(x, z, reach = 0) { let most = 99; for (const { p: [a, b], r, high } of CLEARINGS) if (Math.hypot(x - a, z - b) - reach < r) most = Math.min(most, high); return most }
/** How deep inside of a group of plants a place lies: 0 in the open, 1 in the middle. About a third of the ground belongs to a group. */
export const grove = (x, z) => GROVES.reduce((most, { p: [a, b], r, deep }) => Math.max(most, deep * (1 - smooth(.25, 1, Math.hypot(x - a, z - b) / r))), smooth(.56, .8, .7 * noise(x / 11 + 3.1, z / 11 - 7.7) + .3 * noise(x / 4.3 + 9.2, z / 4.3 + 1.4)))

// The same place is asked about by one kind after the other.
let last = null
const about = at => { if (last?.x !== at.x || last.z !== at.z) { const g = groundAt(at.x, at.z); last = { x: at.x, z: at.z, ...g ?? { none: true }, y: at.y, group: grove(at.x, at.z), most: limit(at.x, at.z) } } return last }
/** tall: the height of this kind in meters. ask: from what is known about the place to how large it is here, 1 for the usual size, 0 for not at all. least: in a line of sight it may be smaller, down to this share. */
const place = (tall, ask, least = 1) => at => { const g = about(at); if (g.none || g.steep > .42) return 0; const k = ask(g), fits = Math.min(k, g.most / tall); return fits < k * least ? 0 : fits }

const floor = g => g.beyond < 0 && g.steep < .13 && g.shore > .5
/** Along the foot of the rock, 1 right at it, 0 on the open floor. */
const foot = g => g.shore > .5 ? smooth(-4.5, -.6, g.beyond) * (1 - smooth(.6, 1.6, g.beyond)) : 0
/** On the ledges, where it is flat enough, and along the upper edge of the rock. What stands farther back up there is seen by nobody. */
const ledge = g => g.beyond > 2 && g.beyond < 14 && g.steep < .26
/** The sunny meadow, from 0 to 1. Its edge is uneven. */
const meadow = g => smooth(208, 222, g.meters + 9 * (noise(g.x / 7, g.z / 7) - .5)) * (1 - smooth(240, 254, g.meters + 9 * (noise(g.x / 6 + 9, g.z / 6) - .5))) * smooth(.14, .42, noise(g.x / 5 + 3, g.z / 5 + 8))
const shaded = g => g.off < 0 || g.meters < 165

/** [kind, how many are tried on 1000 square meters, { dice, off: this far from the trail, size, where }]. dice: another number throws this kind again and leaves all others where they are. Most of the tries fail, since the places are few. */
export const PLANTINGS = { gorge: [
  // The low ones, around every group and a little beside the trail.
  ['tussock', 700, { dice: 0, off: 1.3, size: [.7, 1.5], where: place(.5, g => floor(g) && g.group > .02 && g.group < .75 ? .7 + .5 * g.group : ledge(g) && g.group > .3 ? .9 : 0) }],
  ['fernlet', 300, { dice: 1, off: 2, size: [.8, 1.4], where: place(.7, g => floor(g) && g.group > .22 ? .8 + .5 * g.group : foot(g) > .4 ? 1 : ledge(g) && g.group > .5 ? 1 : 0) }],
  ['broadleaf', 130, { dice: 2, off: 2.4, size: [.7, 1.3], where: place(1, g => floor(g) && shaded(g) && g.group > .4 ? .7 + .6 * g.group : 0) }],
  ['mosscushion', 60, { dice: 3, off: 2, size: [.7, 1.8], where: place(.4, g => floor(g) && (g.group > .3 || foot(g) > .3) ? 1 : 0) }],
  // In the sun: straw and red, never much of it.
  ['oats', 260, { dice: 4, off: 2.2, size: [.7, 1.1], where: place(1.2, g => floor(g) && !shaded(g) && g.group > .15 && g.group < .8 ? .9 : 0) }],
  // The meadow begins where one steps out of the shade, and it stands between the visitor and the sun.
  ['goldgrass', 1300, { dice: 13, off: 1.2, size: [.75, 1.15], where: place(1, g => floor(g) && meadow(g) > .3 ? .55 + .5 * meadow(g) : 0, .5) }],
  ['blooms', 200, { dice: 5, off: 1.6, size: [.8, 1.3], where: place(.6, g => floor(g) && g.meters > 176 && g.meters < 262 && g.group > .12 && g.group < .4 ? 1 : 0) }],
  // The tall ones, in the middle.
  ['thicket', 36, { dice: 6, off: 4, size: [.6, 1.1], where: place(2, g => floor(g) && g.group > .55 ? .6 + .5 * g.group : foot(g) > .55 && g.group > .1 ? .9 : 0) }],
  ['fernpalm', 26, { dice: 7, off: 4.5, size: [.7, 1.25], where: place(4, g => floor(g) && g.group > .72 ? .6 + .6 * g.group : foot(g) > .5 && g.group > .3 ? 1 : 0) }],
  ['umbel', 14, { dice: 8, off: 5, size: [.7, 1.2], where: place(5, g => floor(g) && g.meters > 150 && g.group > .5 && g.group < .8 ? 1 : 0) }],
  // At the water.
  ['reedbed', 330, { dice: 9, off: 1.4, size: [.7, 1.15], where: place(1.9, g => g.shore > -1.1 && g.shore < .9 && g.meters > 160 && noise(g.x / 6 + 40, g.z / 6) > .5 ? 1 : 0, .4), wet: [-.7, 2] }],
  // Stone. It has fallen from the walls, so it lies at their foot.
  ['ledgerock', 12, { dice: 10, off: 3.4, size: [.5, 1.3], where: place(2.2, g => foot(g) > .3 ? 1.2 * foot(g) : floor(g) && g.group > .86 ? .7 : 0) }],
  ['mossrock', 46, { dice: 11, off: 2.4, size: [.5, 1.7], where: place(.6, g => foot(g) > .2 ? 1.1 : floor(g) && g.group > .5 ? .8 : 0) }],
  ['pebble', 46, { dice: 12, off: 1.2, size: [.5, 1.3], where: place(.3, g => g.steep < .2 && (g.group > .1 || foot(g) > .2 || g.shore < 2 && g.shore > .2) ? 1 : 0) }],
] }
