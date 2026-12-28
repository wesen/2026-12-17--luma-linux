// 10. Rib Sands: what was here before. Dunes that the west wind has made, gentle towards it and steep behind.
import { biotope } from '../biotope.js'
import { by, between, windward, plants as P } from './shared.js'
import { bump, rough, soft, wavy } from '../earth.js'

export const sands = {
  key: 'sands', title: 'Rib Sands', radius: 58, slot: 'southwest',
  says: 'A hall of ribs, half buried. Thousands of small ones walk through it in a line, and nobody knows where they come from.',
  shape: 'a hall of white ribs and a skull with horns', palette: 'Coral Sky', night: 'Ultraviolet Dune', paint: ['#e6a873', '#f3cfa0'],
  ground: { soil: 'sand', patch: 'dry', share: .25, size: 12, way: 'foam' },
  rock: 0, shore: 22, wild: .1,
  grows: ['seedflower', 'thorn', 'canopy'], lives: ['marcher', 'coiler', 'porter', 'dart'],
  wonders: [
    { key: 'ribs', title: 'The Hall of Ribs', at: [-7, 6], turn: -43, high: 24, near: 26, keep: 0, chapter: 8, says: 'Something lies here that was larger than anything that still walks. Its ribs are a hall now.' },
    { key: 'skull', title: 'The Skull', at: [30, 26], turn: 150, high: 15, near: 14, room: 6, chapter: 10, says: 'It looks out to the sea. On one of its horns somebody has hung a bell.' },
    { key: 'coiler', title: 'Who Swims in the Sand', at: [18, -26], high: 5, near: 19, keep: 0, chapter: 10, says: 'A back with scales comes out of the dune, and goes down again.' },
  ],
  views: [
    { key: 'hall', title: 'The nave of ribs', from: [11, -13], look: { at: [-40, 41], up: 5 }, lens: 58, shape: 'ribs, pair behind pair, and the sea at their end', frame: 'the first pair', calm: [-7, 10] },
    { key: 'march', title: 'The stream of small ones', from: [36, 4], look: { wonder: 'skull', up: 4 }, lens: 54, shape: 'the skull above thousands who walk around it', frame: 'a crest of sand', calm: [30, 12] },
  ],
  route: [[-50, -14], [-35, -23], [-12, -26], [12, -15], [-7, 6], [-25, 25], [-8, 31], [13, 20], [33, 9], [51, -2]],
  // Nearly nothing, and that in few places: flat flowers behind the crests, thorns that the wind has piled up, and a grove around the last water.
  rhythm: [.3],
  grow: () => biotope('Sands')
    .floor({ straw: ({ noise }) => .8 * soft(.4, .62, noise(14)), stain: ({ water, noise }) => .7 * by(water, 2.4) + .35 * soft(.6, .7, noise(9, 2)) })
    .giants(P.bottletree, { apart: 6.4, dense: ({ water }) => between(water, .4, 12, 1) * .9, size: [1.1, 2.1], thick: 0, name: 'balloon tree', clear: 1.4 })
    .rocks(P.slab, { apart: 17, dense: .4, size: [.5, 1.3], thick: 0 })
    .rocks(P.mossrock, { apart: 9, drifts: 20, share: .3, dense: .5, size: [.4, 1], thick: 0 })
    .bushes(P.bramble, { apart: 3.4, drifts: 15, share: .26, dense: ({ lee }) => .3 + .7 * lee, reach: 70, thick: 0, name: 'thorns' })
    .bushes(P.reedbed, { apart: 1.2, dense: ({ water }) => .8 * by(water, 2), wet: .5, thick: 0 })
    .herbs(P.blooms, { apart: .9, drifts: 9, share: .22, dense: .9, thick: 0, reach: 45 })
    .herbs(P.oatsLow, { apart: 1, drifts: 10, share: .24, dense: .8, turn: windward(), thick: 0, reach: 44 })
    .cover(P.shingle, { apart: 1.2, drifts: 9, share: .34, dense: .8, reach: 17, thick: 0, name: 'bone splinters' }).cover(P.straw, { apart: .9, drifts: 7, share: .22, turn: windward(), reach: 17, thick: 0 }),
  land({ seed }) {
    return (u, v, x, z) => {
      const bend = 17 * wavy(x * .3, z, 38, seed) + 6 * wavy(x, z, 15, seed + 1), p = (x + bend) / 27, f = p - Math.floor(p)
      const dune = f < .74 ? soft(-.25, .74, f) * 1.18 - .18 : 1 - soft(.74, 1.02, f)                          // up slowly on the side of the wind, down quickly behind the crest
      const tall = 2.1 + 2.6 * soft(-.5, .7, wavy(x, z, 44, seed + 3)), long = (u + 7) * .686 - (v - 6) * .727, side = (u + 7) * .727 + (v - 6) * .686, hall = soft(38, 27, Math.abs(long)) * soft(17, 9, Math.abs(side))
      const flat = Math.max(hall, .8 * bump(Math.hypot(u - 30, v + 22), 18))                                      // the hall of ribs stands on a level floor, and in a hollow lies the last water
      return 1.9 + tall * Math.max(0, dune) * (1 - .86 * flat) - 1.2 * bump(Math.hypot(u - 30, v + 22), 13) + .1 * rough(x, z, 5, seed)
    }
  },
}
