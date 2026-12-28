// 1. The Landing: one arrives. A spit of pale sand between the sea and a calm lagoon, and the Whorl stands in the lagoon a second time.
import { biotope } from '../biotope.js'
import { by, between, windward, plants as P, edged } from './shared.js'
import { bump, rough, soft, wavy } from '../earth.js'

export const landing = {
  key: 'landing', title: 'The Landing', radius: 55, slot: 'south',
  says: 'One arrives here, at a beach with a stranded hull. Nobody waits, but there are footprints that lead to the reeds.',
  shape: 'the ribs of a hull on a dune', palette: 'Opal Shallows', night: 'Night Bloom', paint: ['#ead092', '#f8ecc4'],
  ground: { soil: 'sand', patch: 'gravel', share: .16, size: 9, way: 'foam' },
  rock: 0, shore: 26, wild: .25,
  grows: ['feathergrass', 'reed', 'fan', 'canopy'], lives: ['sailer', 'tidewalker', 'lodger', 'picker', 'garland'],
  wonders: [
    { key: 'hull', title: 'The Stranded Hull', at: [-2, -7.6], turn: 180, turns: 'shell', high: 18, near: 20, keep: 0, chapter: 14, says: 'Whoever built it came over the sea. The sand has taken the planks, and the ribs have stayed.' },
    { key: 'ship', title: 'The Ship in the Trees', at: [-37, -9], turn: 60, high: 27, near: 16, room: 8, chapter: 8, says: 'A lake was here once. When it went away, trees grew under the ship and lifted it.' },
    { key: 'harp', title: 'The Long Note', at: [57, 23], turn: 213, high: 19, near: 15, room: 9, chapter: 8, says: 'A horn as high as a tower, with strings down to the sand. In a gust they sing, one after the other.' },
  ],
  views: [
    { key: 'arrival', title: 'The first dune', from: [-2, -4], behind: ['hull', 3.6], look: { at: null, up: 30 }, lens: 64, wide: 42, shape: 'the Whorl over the calm lagoon', frame: 'two dark arches of the hull', calm: [0, -40] },
    { key: 'harp', title: 'The harp from the side', from: [37, 6], look: { wonder: 'harp', up: 8 }, lens: 58, shape: 'the horn with its strings against the sea', frame: 'a dune with grass on the right', calm: [52, 30] },
  ],
  glades: [[-2, -9, 6.5], [-1, -19, 9], [9, -30, 11], [-12, -30, 9]],          // the view over the lagoon stays free
  // The way through the region: where one begins, and where one comes by. back: the way on which one comes home.
  route: [[4, 21], [-1, 12], [-2, -3], [1, -17], [17, -22], [30, -8], [37, 6], [50, -8]], back: [[-50, -4], [-33, 2], [-17, 12], [-5, 17], [4, 21]],
  // u: along the ring, from the Sands to the Fen. v: outwards, to the sea.
  // Grass holds the backs of the dunes, and leans to the east. Along the water lies what the last tide has left, in curved lines, and in the pools stand corals.
  rhythm: [.25, .5],
  grow: () => edged(biotope('Beach')
    .floor({ straw: ({ high, noise }) => .8 * soft(1.6, 3.4, high) * soft(.35, .6, noise(9)), stain: ({ water, noise }) => .85 * between(water, 1.4, 2.5, .5) * soft(.4, .55, noise(6)), foam: ({ water }) => .7 * by(water, 1.1) }))
    .giants(P.umbrella, { apart: 26, dense: ({ high, way }) => high > 3 && way > 7 ? .5 : 0, size: [.95, 1.35], turn: windward(90, 14), name: 'bent tree', thick: .2 })
    .rocks(P.stack, { apart: 19, dense: ({ deep, way }) => deep > .9 && way > 17 ? .5 : 0, size: [.7, 1.7], wet: 9, name: 'stack', thick: 0 })
    .rocks([P.mossrock, P.cragSmall], { apart: 6, dense: ({ water, deep }) => .05 + .4 * by(water, 3) * (deep < .9 ? 1 : 0) })
    .bushes(P.reedbed, { apart: 1, drifts: 9, share: .42, dense: ({ water, deep }) => by(water, 1.6) * (deep < .5 ? 1 : 0), wet: .5, reach: 90 })
    .bushes(P.tubesBright, { apart: 1.5, drifts: 8, share: .4, dense: ({ deep }) => between(deep, .06, .5, .1), wet: .7, reach: 50, name: 'coral' })
    .bushes(P.thicketLow, { apart: 3.4, drifts: 11, share: .34, dense: ({ high }) => .7 * soft(1.6, 2.6, high) })
    .herbs(P.oatsLow, { apart: .85, drifts: 9, share: .5, dense: ({ high }) => soft(1.5, 2.8, high), turn: windward(), lean: .8, reach: 42 })
    .herbs(P.cushionPale, { apart: 1.5, drifts: 8, share: .3, dense: ({ high }) => .7 * soft(1.2, 2, high) })
    .herbs(P.drift, { apart: 5.5, dense: ({ water }) => .75 * by(water, 6), size: [.7, 1.6] })
    .herbs(P.blooms, { apart: .8, drifts: 8, share: .17, dense: ({ high }) => soft(1.4, 2.2, high) })
    .cover(P.straw, { apart: .75, drifts: 6, share: .55, dense: ({ high }) => soft(1.3, 2.6, high), turn: windward(), reach: 20 })
    .cover(P.shingle, { apart: .95, dense: ({ water }) => .75 * by(water, 2.4), wet: .35, reach: 18, name: 'shells' })
    .cover(P.weed, { apart: .75, dense: ({ water }) => .85 * between(water, 1.6, 2.3, .35) + .5 * between(water, 4.6, 5.2, .4), reach: 18, name: 'seaweed' }),
  land({ seed }) {
    return (u, v, x, z) => {
      const line = -3 + 5 * Math.sin(u / 19 + 1) + 3 * wavy(x, z, 34, seed), far = v - line                    // the first dune, along the shore
      const ridge = far > 0 ? 1 - soft(0, 21, far) : 1 - soft(0, 13, -far), crest = 4.3 + 1.3 * wavy(x, z, 27, seed + 3)
      const back = 2.3 * bump(Math.hypot(u + 34, (v + 15) * 1.6), 26) + 2 * bump(Math.hypot(u - 42, (v + 8) * 1.4), 22)      // two more behind it
      const beach = .9 + 1.1 * soft(34, 8, v), pools = .8 * soft(.2, .75, wavy(x, z, 9, seed + 7)) * soft(14, 24, v) * soft(44, 32, v)
      const lagoon = soft(-20, -31, v + 4 * wavy(x, z, 16, seed + 5)) * soft(56, 40, Math.abs(u + 2))
      const bars = .42 * soft(.25, .6, wavy(x + 2 * z, z, 13, seed + 9))                                      // sand that just looks out of the lagoon
      // A tongue of sand, on which the harp stands.
      const tongue = 2.1 * soft(17, 8, Math.hypot(u - 56, (v - 20) * .8))
      const high = Math.max(beach, tongue) + crest * ridge * (1 - .28 * bump(Math.hypot(u + 2, v + 4), 17)) + back - pools + .16 * rough(x, z, 6, seed)
      return high + (-.62 + bars - high) * lagoon
    }
  },
}
