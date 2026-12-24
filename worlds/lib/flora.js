// Flora: grammars that are ready to plant. Each is a handful of rules, and each can be changed or crossed.
// They use the same names for the same things, so that one can take over the rules of another:
// a Stem carries, an Arm is a side stem, a Leaf catches light, a Flower is whatever sits at the end, a Thorn keeps guests away.
import { rules } from './grow.js'
import { leaf } from './kit.js'
import { stem, paddle, blossom, bulb, bell, bladder, jug, thorn, crown } from './organs.js'

const green = stem().tint('moss').shade('under'), pale = stem({ ridges: 6, depth: .16 }).marks('skin').tint('mint').shade('under'), woody = stem().tint('barkHi').shade('dark'), rosy = stem().tint('petal').shade('wine')

// #region posy
// Stems that fork, leaves around them, and a blossom at every end.
export const posy = rules('Stem', {
  Stem: it => it.grow(0.7, 0.07).bend(it.rng(-12, 12), it.rng(360)).rise(0.1)
    .make('Stem', it.level < 3 ? 2 : 0, { tilt: ({ rng }) => rng(16, 36), turn: ({ rng }) => rng(120, 200), size: 0.86 })
    .make('Leaf', 3, { at: [0.3, 1], turn: 137.5, tilt: 70 })
    .make('Flower', it.level === 3 ? 1 : 0),
  Leaf: it => it.grow(0.6, 0.2).bend(40),
  Flower: it => it.grow(0.5),
}).dress({ Stem: green, Leaf: leaf(), Flower: blossom() })
// #endregion

// #region jugs
// The plant of section 6.4. A leaf goes on as a thread, and carries a jug at the end of it.
export const jugs = rules('Stem', {
  Stem: it => it.grow(0.5, 0.08).bend(9, it.rng(360))
    .make('Stem', it.level < 6 ? 1 : 0, { turn: 137.5, size: 0.93 })
    .make('Leaf', { tilt: 62 }),
  Leaf:   it => it.grow(0.8, 0.24).bend(34).make('Thread'),
  Thread: it => it.grow(0.5, 0.02).rise(-0.6).make('Hook'),
  Hook:   it => it.grow(0.16, 0.03).rise(0.95).make('Flower'),
  Flower: it => it.grow(0.5),
}).dress({ Stem: green, Leaf: leaf(), Thread: green, Hook: green, Flower: jug() })
// #endregion

// A column with arms in rings, and a light at the end of every arm.
export const candles = rules('Stem', {
  Stem: it => it.grow(0.7, 0.3).make('Stem', it.level < 5 ? 1 : 0, { size: 0.88, turn: 36 }).make('Arm', 5, { at: 0.9, tilt: 84 }),
  Arm: it => it.grow(0.75, 0.09).rise(0.7).make('Flower').make('Thorn', 5, { at: [0.2, 0.9], turn: 137.5, tilt: 80 }),
  Flower: it => it.grow(0.34),
  Thorn: it => it.grow(0.1),
}).dress({ Stem: pale, Arm: pale, Flower: bulb(), Thorn: thorn() })

// A tall stem, and arms that all start from one point, each with a flower at its end. Such a head is called an umbel.
export const umbel = rules('Stem', {
  Stem: it => it.grow(1.4, 0.13).bend(it.rng(-8, 8), it.rng(360)).make(it.level < 3 ? 'Stem' : 'Hub', 1, { size: 0.94 }),
  Hub: it => it.make('Arm', 26, { turn: 137.5, tilt: ({ k }) => 88 * Math.sqrt(k) }),
  Arm: it => it.grow(1.2, 0.035).rise(0.25).make('Flower'),
  Flower: it => it.grow(0.3),
}).dress({ Stem: rosy, Hub: null, Arm: rosy, Flower: blossom({ rings: 1, petals: 6 }) })

// Thin wood, held up by sacs that are lighter than air.
export const balloon = rules('Stem', {
  Stem: it => it.grow(0.9, 0.09).bend(it.rng(-20, 20), 90).rise(0.35)
    .make(it.level < 4 ? 'Stem' : 'Flower', it.level ? 2 : 3, { tilt: ({ rng }) => rng(24, 44), turn: ({ rng }) => rng(100, 190), size: ({ rng }) => rng(0.76, 0.9) })
    .make('Flower', it.level > 2 ? 1 : 0, { at: 0.6, tilt: 50 }),
  Flower: it => it.grow(0.7, 0.5),
}).dress({ Stem: woody, Flower: bladder() })

// Thick leaves around one point. Each is turned 137.5 degrees from the one before it.
export const rosette = rules('Heart', {
  Heart: it => it.grow(0.3, 0.3).make('Leaf', 26, { at: [0, 1], turn: 137.5, tilt: ({ k }) => 96 - 84 * k, size: ({ k }) => 1.1 - 0.7 * k }),
  Leaf: it => it.grow(1.3, 0.44).bend(-26).make('Thorn'),
  Thorn: it => it.grow(0.1),
}).dress({ Heart: null, Leaf: paddle().fade('petal'), Thorn: thorn() })

// A stem that leans over and hangs bells from its lower side.
export const chimes = rules('Stem', {
  Stem: it => it.grow(0.42, 0.12).bend(it.level < 6 ? 4 : 20).make('Stem', it.level < 17 ? 1 : 0, { size: 0.94 })
    .make('Arm', it.level > 6 && it.level < 17 ? 1 : 0, { tilt: 80 }).make('Leaf', it.level ? 0 : 5, { at: 0, tilt: 50 }),
  Leaf: it => it.grow(1.1, 0.24).bend(40),
  Arm: it => it.grow(0.12, 0.02).rise(-1).make('Flower'),
  Flower: it => it.grow(0.4),
}).limit(20).dress({ Stem: green, Leaf: leaf(), Arm: green, Flower: bell() })

// Fronds that are rolled up when they are young.
export const fern = rules('Heart', {
  Heart: it => it.grow(0.05).make('Stem', 7, { tilt: ({ rng }) => rng(12, 38), turn: ({ rng }) => rng(44, 58) }),
  Stem: it => it.grow(0.42, 0.05).bend(it.level < 4 ? 2 : 2 * it.level).make('Stem', it.level < 12 ? 1 : 0, { size: 0.9, young: 50 })
    .make('Leaf', 2, { tilt: 70, turn: 180 }),
  Leaf: it => it.grow(0.62, 0.17).bend(24),
}).limit(14).dress({ Heart: null, Stem: green, Leaf: leaf().tint('moss').shade('under') })

// #region oldtree
// The old tree of section 6.10. A trunk carries limbs, a limb carries twigs, and every twig ends in a crown.
// Roots come down and flatten out, and runners go on from them and sink in. The levels count from the ground, through the trunk.
const oldwood = kind => kind.marks('mossy').tint('barkHi').shade('dark'), wood = oldwood(stem({ rough: .16 })), beside = { at: 0.6, tilt: 40, size: 0.74, turn: ({ rng }) => rng.pick([90, 270]) }
export const oldtree = rules('Trunk', {
  Trunk: it => it.grow(4.4, 5.2).bend(it.rng(10), it.rng(360))
    .make('Trunk', it.level < 6 ? 1 : 0, { size: 0.86 })
    .make('Limb', it.level > 1 ? 3 : 0, { at: [0.6, 0.95], tilt: ({ rng }) => rng(66, 84), turn: ({ rng }) => rng(100, 150) })
    .make('Root', it.level === 0 ? 10 : 0, { at: 0.62, tilt: 134, size: ({ rng }) => rng(0.85, 1.15) }),
  Limb: it => it.grow(3.2, 1.3).bend(it.rng(-22, 22), 90).rise(0.06)
    .make('Limb', it.level < 10 ? 1 : 0, { size: 0.8 })
    .make('Twig', 2, { at: [0.6, 1], tilt: 70, turn: 180, size: 0.9 }),
  Twig: it => it.grow(1.6, 0.16).rise(1).make('Crown'),
  Crown: it => it.grow(1.6, 5),
  Root: it => it.grow(2.8, 1.5).bend(-20)
    .make(it.level < 2 ? 'Root' : 'Runner', 1, { size: 0.82 })
    .make('Runner', it.level < 2 ? 0 : 1, beside),
  Runner: it => it.grow(2.8, 1.5).bend(it.rng(-40, 40), 90).rise(-0.1)
    .make('Runner', it.level < 8 ? 1 : 0, { size: 0.82 })
    .make('Runner', it.level < 4 ? 1 : 0, beside),
}).limit(12).dress({ Trunk: oldwood(stem({ ridges: 9, depth: .2, twist: 8 })), Limb: wood, Twig: wood, Root: wood, Runner: wood, Crown: crown() }).lift(-0.7)
// #endregion
