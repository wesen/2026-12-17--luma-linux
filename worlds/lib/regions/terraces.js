// 4. Blush Terraces: what falls from the sky. Steps of pink stone with a pool on each, in lobes like the edge of a mushroom, from the high plateau down to the forest.
import { biotope } from '../biotope.js'
import { plants as P, cap, kit } from './shared.js'
import { bump, hold, luck, rough, soft, spread, wavy } from '../earth.js'

// The steps, for whoever wants to know them: how high each is, and how the height goes down with the distance from the spring.
export const STEP = 2.4
export const terraces = {
  key: 'terraces', title: 'Blush Terraces', radius: 56, slot: 'northeast',
  says: 'Water runs over pink steps, and in every pool it has another color. The caps that stand here live on what falls from the sky.',
  shape: 'pink steps with five giant caps on them', palette: 'Blush Steps', night: 'Night Bloom', paint: ['#efb8b4', '#f8dccf'],
  ground: { soil: 'basins', patch: 'dry', share: .3, size: 11, way: 'foam' },
  rock: 0, shore: 10, wild: .3,
  grows: ['toadstool', 'puff', 'cupflower', 'fan', 'cushion'], lives: ['medusa', 'coneback', 'drowser', 'delver', 'whirl'],
  wonders: [
    { key: 'garden', title: 'The Garden on Nine Ropes', at: [-4, -33], turn: 40, high: 20, near: 16, room: 11, chapter: 8, says: 'A float has lifted a piece of the meadow. Somebody tied it down before it was gone.' },
    { key: 'sleeper', title: 'Who Sleeps on the Steps', at: [-8, 38], high: 9, near: 20, keep: 11, room: 8, chapter: 10, says: 'It has slept for so long that a terrace has formed around it.' },
  ],
  views: [
    { key: 'steps', title: 'The steps from below', from: [-50, 6], look: { at: [10, -4], up: 9 }, lens: 62, shape: 'steps against the light, with caps like black parasols', frame: 'a cap on the left', calm: [-28, 4] },
    { key: 'back', title: 'Where one has been', from: [31, -5], look: { world: [128, 2, 92] }, lens: 62, shape: 'forest, fen and sea, one behind the other', frame: 'the edge of a cap above', calm: [10, 6] },
  ],
  spring: [34, -14],
  route: [[-55, 2], [-42, 12], [-29, 21], [-13, 15], [-2, 23], [11, 10], [20, 14], [30, -3], [36, -20]],
  // Caps in families, corals and cushions along every rim, and pale flowers in the cracks where a step has fallen dry.
  rhythm: [.55, .35],
  grow: () => biotope('Terraces')
    .floor({ foam: ({ slope, noise }) => .75 * soft(.25, .1, slope) * soft(.35, .6, noise(6)), mint: ({ noise }) => .6 * soft(.58, .7, noise(8, 2)) })
    .trees([cap({ height: 5.4, wide: 4.4, seed: 1 }), cap({ height: 4, wide: 3, tint: 'petal', seed: 2 }), cap({ height: 6.8, wide: 4.6, seed: 3 })], { apart: 4.4, drifts: 15, share: .34, dense: .9, size: [.5, 1.25], name: 'caps', clear: 1 })
    .rocks(P.slab, { apart: 11, dense: .3 })
    .bushes(cap({ height: 1.3, wide: 1, seed: 5 }), { around: 'caps', within: 2.4, apart: 1.3, dense: .8, size: [.45, 1.3], name: 'young caps', reach: 60 })
    .bushes(P.tubesBright, { apart: 1.3, drifts: 7, share: .4, dense: ({ slope }) => soft(.1, .4, slope), reach: 55, name: 'coral' })
    .bushes(kit.cupflower({ height: 1.1, tint: 'mint' }), { apart: 1.8, drifts: 9, share: .3, dense: .7, reach: 45, name: 'cups' })
    .herbs(P.cushionPale, { apart: 1.2, drifts: 6, share: .5, dense: ({ slope }) => .3 + .7 * soft(.1, .5, slope) })
    .herbs(P.pale, { apart: .85, drifts: 8, share: .26 })
    .hanging(P.creeper, { apart: 3.4, on: 'rim', dense: .4 })
    .cover(P.shingle, { apart: 1.1, dense: .3, reach: 15 }).cover(P.straw, { apart: .9, drifts: 5, share: .3, reach: 15 }),
  land({ seed }) {
    return (u, v, x, z) => {
      const du = Math.max(0, 33 + 9 * wavy(x, z, 27, seed + 3) - u), dv = v + 14, far = Math.sqrt(du * du + .5 * dv * dv * soft(30, -20, u))
      // Every pool pushes its rim a little outwards, so the edges of the steps are rows of arcs.
      let lobe = 0
      spread(x, z, 13, 500 + seed, (d, i, j) => { lobe = Math.max(lobe, bump(d, 10 + 4 * luck(i, j, 90 + seed))) })
      const way = far - (8.5 * lobe - 4 + 3 * wavy(x, z, 26, seed)) * soft(0, 12, far)
      const n = 14 + .9 - 10.4 * hold(way / 100, 0, 1.1), i = Math.floor(n), f = n - i
      // Within a step: first the wall, then a rim like a lip, and behind it the pool.
      const pool = soft(.36, .5, f) * soft(1, .84, f) * soft(5, 12, far)
      return .4 + STEP * (i + soft(0, .26, f)) - STEP + .2 * soft(.24, .3, f) * soft(.46, .36, f) - .5 * pool + .05 * rough(x, z, 3, seed)
    }
  },
}
