// Longshade: one species of tree, drawn in five ways. All of them read what the forest knows about each tree (it.life).
import { clamp } from './core.js'
import { rules } from './grow.js'
import { stem, crown, plume } from './organs.js'

const bark = how => stem(how).marks('mossy').tint('barkHi').shade('dark')

// #region longshade
// A tree of river valleys. Its height, its crown, the bare part of its trunk and the side to which it leans come from
// the forest. Its roots lie on the ground, whatever the ground does.
export const near = rules('Trunk', {
  Trunk: it => {
    const { height, crown, bare, lean } = it.life
    const n = Math.round(2 + height / 6)                   // a piece for every 6 meters, and two more
    const here = (it.level + 0.7) / n                      // where its limbs are: 0 is the foot of the trunk, 1 the top
    const q = clamp((here - bare) / (1 - bare))            // the same within the crown: 0 at the lowest limb, 1 at the top
    return it.grow(0.86 * height / n, 0.35 * crown * (1 - 0.85 * it.level / n))
      .bend(it.rng(-7, 7), it.rng(360)).bendTo([lean[0], height, lean[1]], 0.8)
      .make('Trunk', it.level < n - 1 ? 1 : 0)
      .make('Limb', here > bare ? 3 : 0, {
        at: [0.4, 1], turn: 137.5, tilt: 74 - 34 * q, size: crown * (1 - q * q / 2),
      })
      .make('Root', it.level ? 0 : Math.round(4 + crown / 1.5), {
        at: 0.22, tilt: 118, size: 0.4 * crown,
      })
  },
  Limb: it => it.grow(0.4, 0.07).bend(it.rng(-20, 20), 90).rise(0.05)
    .make('Twig', 2, { tilt: 24, turn: 180, size: 0.72 }),
  Twig: it => it.grow(0.4, 0.07).rise(0.9).make('Crown'),
  Crown: it => it.grow(0.17, 1.1),
  Root: it => it.grow(0.9, 0.42).bend(it.rng(-25, 25), 90).hug()
    .make('Root', it.level < 5 ? 1 : 0, { size: 0.78 }),
}).limit(12).dress({
  Trunk: bark({ ridges: 7, depth: 0.18, twist: 6 }), Limb: bark({ sides: 9 }),
  Twig: bark({ sides: 7 }), Root: bark({ sides: 12 }), Crown: crown({ leaves: 60 }),
})
// #endregion

// #region degrees
// From afar, every limb carries one crown, and a root is a single piece.
export const far = near.rule('Limb', it => it.grow(0.7, 0.07).rise(0.8).make('Crown'))
  .rule('Root', it => it.grow(it.i % 2 ? 0 : 1.6, 0.4).hug())
  .dress({
    Trunk: bark({ sides: 9 }), Limb: bark({ sides: 5 }), Twig: null,
    Root: bark({ sides: 7 }), Crown: crown({ leaves: 20 }),
  })

// While it is young: a thin stem in three pieces, with two small crowns.
export const young = near.rule('Trunk', it => it.grow(0.31 * it.life.height, 0.02 * it.life.height)
    .bend(it.rng(-9, 9), it.rng(360)).make('Trunk', it.level < 2 ? 1 : 0)
    .make('Crown', it.level ? 1 : 0, { size: 1.5 * it.life.crown + 0.2 }))
  .dress({ Trunk: bark({ sides: 5 }), Limb: null, Twig: null, Root: null, Crown: crown({ leaves: 12 }) })

// For a small model of a whole forest: a stem and three crowns. A tree that gets nearly all the light is in bloom.
const blooms = life => life.light > 0.9 && life.age > 15
export const toy = rules('Trunk', {
  Trunk: it => {
    const { height, crown: wide, bare, lean } = it.life
    return it.grow(0.82 * height, 0.3 * wide + 0.06).bendTo([lean[0], height, lean[1]])
      .make('Crown', 3, { at: [0.55 + 0.45 * bare, 1], tilt: 8, turn: 137.5, size: ({ k }) => 1 - 0.3 * k })
  },
  Crown: it => it.grow(0.16 * it.life.height + 0.2, 1.9 * it.life.crown + 0.2).rise(1),
}).dress({
  Trunk: stem({ sides: 7 }).tint('wood').shade('stain'),
  Crown: crown({ leaves: 22 }).tint(({ life }) => blooms(life) ? 'petal' : 'turf')
    .fade(({ life }) => blooms(life) ? 'flower' : 'moss').shade(({ life }) => blooms(life) ? 'red' : 'deep'),
})

// After a storm has thrown it: a stump, and a trunk that follows the ground, with young ferns on it.
export const fallen = rules('Stump', {
  Stump: it => it.grow(0.8, 0.26 * it.life.crown).make('Log', 1, { at: 0.5, tilt: 88 }),
  Log: it => it.grow(0.16 * it.life.height, 0.24 * it.life.crown).hug(1, 0.08 * it.life.crown)
    .make('Log', it.level < 4 ? 1 : 0, { size: 0.9 })
    .make('Fern', 4, { at: [0.1, 0.9], tilt: 80, turn: ({ rng }) => rng(-20, 20) }),
  Fern: it => it.grow(it.rng(0.5, 1.3), 0.4).rise(1),
}).dress({ Stump: bark({ sides: 10 }), Log: bark({ sides: 14, rough: 0.2 }), Fern: plume({ leaflets: 7 }) })
// #endregion
