// 2. Lantern Fen: somebody lives here. Still water at the height of the sea, islets of moss, and a village on stilts in the middle.
import { biotope } from '../biotope.js'
import { by, between, plants as P, pads, kit } from './shared.js'
import { bump, hold, luck, rough, soft, spread, wavy } from '../earth.js'

export const fen = {
  key: 'fen', title: 'Lantern Fen', radius: 58, slot: 'southeast',
  says: 'Three gourds on stilts, with lamps, and bowls with gardens in them that wade around the village on five legs.',
  shape: 'houses on stilts, and the slow legs of rain carriers', palette: 'Reed Dusk', night: 'Lantern Marsh', paint: ['#5f8f86', '#86b59b'],
  ground: { soil: 'moss', patch: 'mud', share: .45, size: 7, rock: 'earth', way: 'stain' },
  rock: 0, shore: 17, wild: .55,
  grows: ['reed', 'lily', 'treefern', 'lampflower', 'curtain'], lives: ['raincarrier', 'gourdmother', 'ferry', 'neighbor', 'sailer', 'medusa', 'midges', 'dart'],
  wonders: [
    { key: 'village', title: 'The Turning Village', at: [-15, 6], turn: 244, high: 26, near: 15, room: 9, y: .5, chapter: 8, says: 'A wheel of some old machine, held by two trees. Its houses go around so slowly that one has to look twice.' },
    { key: 'choir', title: 'The Choir', at: [31, 19], turn: 196, high: 13, near: 14, room: 23, y: -.75, keep: 0, chapter: 8, says: 'Two rows of stalks in the water that bow to each other. In the evening they open.' },
  ],
  views: [
    { key: 'reeds', title: 'Through a gap in the reeds', from: [-44, -8], look: { wonder: 'village', up: 5 }, lens: 50, shape: 'the wheel with its houses, and a rain carrier behind it', frame: 'reeds on both sides, black', calm: [-30, 0] },
    { key: 'nave', title: 'The corridor in the water', from: [23, -10], look: { wonder: 'choir', up: 5 }, lens: 56, shape: 'bowed stalks, pair behind pair', frame: 'the first pair', calm: [28, 6] },
  ],
  route: [[-47, -9], [-33, -12], [-15, -8], [0, -1], [13, -14], [27, -25], [44, -23], [55, -17]],
  // Reeds stand like walls with doors in them, trees have their feet in the water, and leaves cover whatever lies still.
  rhythm: [.9, .35],
  grow: () => biotope('Fen')
    .floor({ moss: ({ high, noise }) => .9 * soft(.2, .7, high) * soft(.3, .55, noise(7)), stain: ({ water, noise }) => .7 * by(water, 1.2) * soft(.4, .6, noise(5)) })
    .giants(P.stilttree, { apart: 21, dense: ({ water, way }) => way > 8 ? .75 * by(water, 9) : 0, wet: .8, size: [.75, 1.2], thick: .5 })
    .rocks(P.mossrockBig, { apart: 9, dense: ({ water }) => .35 * by(water, 3), wet: .9 })
    .trees(P.fernpalm, { apart: 3.8, drifts: 14, share: .4, dense: ({ water }) => .85 * by(water, 5), wet: .35, clear: 1.6 })
    .trees(P.umbrella, { apart: 9, dense: ({ water }) => .5 * soft(2, 6, water) })
    .bushes(P.reedhigh, { apart: 1.05, drifts: 9, share: .56, dense: ({ water, deep, way }) => by(water, 3.2) * (deep < .7 ? 1 : 0) * soft(1.4, 2.6, way), wet: .7, reach: 95, clear: .5 })
    .bushes(P.reedbed, { apart: 1.15, drifts: 7, share: .4, dense: ({ deep }) => .8 * between(deep, -.2, .8, .2), wet: .9, reach: 70, clear: .3, name: 'low reeds' })
    .bushes(P.broadleafs, { apart: 1.7, drifts: 6, share: .5, dense: ({ water, deep }) => deep < 0 ? by(water, 5) : 0, reach: 60 })
    .bushes(P.thicketLow, { apart: 3, dense: ({ high }) => .6 * soft(.3, .8, high) })
    .bushes(kit.lampflower({ height: 2 }), { apart: 5, dense: ({ way, deep }) => way < 4.6 && deep > .15 && deep < 1.5 ? .7 : 0, wet: 1.6, clear: .7, reach: 130, name: 'lampflower', thick: 0 })
    .herbs(pads, { on: 'water', apart: 1.35, drifts: 10, share: .42, dense: ({ deep, way }) => between(deep, .25, 1.5, .15) * soft(1.3, 2, way), reach: 75, wet: 9, name: 'pads', lean: 0 })
    .herbs(P.fernlet, { apart: 1.1, drifts: 5, share: .5, dense: ({ deep }) => deep < 0 ? 1 : 0 })
    .herbs(P.pale, { apart: .8, drifts: 6, share: .25, dense: ({ deep }) => deep < 0 ? 1 : 0 })
    .herbs(P.cushion, { apart: 1.2, dense: ({ high }) => .7 * between(high, .1, 1.4, .1) })
    .cover(P.tussock, { apart: .7, drifts: 4, share: .6, dense: ({ deep }) => deep < 0 ? 1 : 0, reach: 16 }),
  land({ seed }) {
    return (u, v, x, z) => {
      const d = Math.hypot(u, v * 1.05), edge = soft(33, 56, d + 8 * wavy(x, z, 21, seed)), sea = soft(24, 34, v) * soft(62, 48, v)
      let islet = 0
      spread(x, z, 13.5, 200 + seed, (far, i, j, dx, dz) => {
        const r = luck(i, j, 60 + seed); if (r > .72) return
        const size = 3.2 + 5 * luck(i, j, 61 + seed), long = Math.hypot(dx * .8 + dz * .6, (dz * .8 - dx * .6) * 1.7)          // all of them are long the same way, as if the water had combed them
        islet = Math.max(islet, bump(long, size * 1.9) * (.9 + .8 * r))
      })
      const open = soft(15, 21, d) * (1 - .85 * soft(26, 30, d) * soft(41, 36, d))                           // the middle stays free for the village, and a ring around it for those who wade
      const bed = -1.25 + .35 * wavy(x, z, 18, seed + 2), reeds = -.12 + .8 * rough(x, z, 15, seed + 4) + .55 * soft(48, 62, d), bar = -.1 + .95 * rough(x, z, 17, seed + 6)      // towards the sea a bar of sand and reeds closes it
      const y = bed + (reeds - bed) * edge * (1 - sea) + Math.max(0, bar - bed) * sea
      return Math.max(y, bed + 2.1 * hold(islet) * Math.max(open, .3 * edge)) + .06 * wavy(x, z, 2.6, seed)
    }
  },
}
