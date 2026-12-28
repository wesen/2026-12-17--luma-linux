// 9. Needle Moor: nothing in the way. Long swells across the wind, and one black needle on the highest of them.
import { biotope } from '../biotope.js'
import { windward, plants as P } from './shared.js'
import { bump, rough, soft, wavy } from '../earth.js'

export const moor = {
  key: 'moor', title: 'Needle Moor', radius: 62, slot: 'west',
  says: 'Silver grass, and the wind that runs over it. One black stone tells the hour with its shadow.',
  shape: 'one black needle on a silver ridge', palette: 'Silver Heath', night: 'Lantern Marsh', paint: ['#b9bfae', '#d7d8c4'],
  ground: { soil: { kind: 'heath', tint: 'lawn', light: 'foam', shade: 'turf' }, patch: { kind: 'turf', tint: 'foam', light: 'haze', shade: 'stone' }, share: .5, size: 24, rock: 'pillars', way: 'straw' },
  rock: .8, shore: 8, wild: .1,
  grows: ['feathergrass', 'cushion', 'canopy'], lives: ['strider', 'glider', 'fanneck'],
  wonders: [
    { key: 'needle', title: 'The Needle', at: [-5, 3], high: 40, near: 20, keep: 12, room: 8, chapter: 16, says: 'An old blade of stone. Its shadow goes over the ring of stones and tells the hour to whoever can read it.' },
  ],
  views: [
    { key: 'needle', title: 'The needle and its shadow', from: [-36, -16], look: { wonder: 'needle', up: 13 }, lens: 60, shape: 'one black needle under a wide sky', frame: 'nothing but grass', calm: [-20, -14] },
    { key: 'home', title: 'The Whorl from the west', from: [10, -21], look: { at: null, up: 40 }, lens: 52, shape: 'the Whorl with its hanging stairs', frame: 'a cairn with a bell', calm: [12, -50] },
    { key: 'herd', title: 'The herd before the sun', from: [36, -7], look: { world: [-190, 23, 40] }, lens: 50, shape: 'a herd that moves as one', frame: 'one bent tree', calm: [30, 30] },
  ],
  route: [[-52, 0], [-39, -15], [-22, -17], [-6, -13], [9, -21], [23, -7], [36, -7], [47, -2], [56, -8]],
  // Grass in drifts of twenty meters, low cushions between flat stones, and hardly anything that is higher than a knee.
  rhythm: [.4],
  grow: () => biotope('Moor')
    .floor({ mint: ({ noise }) => .8 * soft(.42, .6, noise(15)), stain: ({ noise }) => .6 * soft(.56, .68, noise(9, 3)) })
    .rocks(P.slab, { apart: 13, dense: .5, size: [.5, 1.5], thick: 0 })
    .rocks(P.mossrock, { apart: 5.5, drifts: 16, share: .34, dense: .7, size: [.4, 1.3], thick: 0 })
    .trees(P.umbrellaLow, { apart: 34, dense: ({ way }) => way > 9 ? .55 : 0, turn: windward(90, 8), name: 'bent tree', thick: 0 })
    .bushes(P.silver, { apart: .95, drifts: 24, share: .42, dense: ({ way }) => soft(.6, 1.8, way), turn: windward(), lean: .5, clear: 0, reach: 50, thick: .1, name: 'silver grass' })
    .bushes(P.cushionPale, { apart: 1.9, drifts: 12, share: .34, dense: .8, reach: 50, size: [.7, 1.6], thick: 0 })
    .herbs(P.heather, { apart: .75, drifts: 17, share: .14, reach: 40, thick: 0, name: 'heath' })
    .herbs(P.cushion, { apart: 1.2, drifts: 13, share: .22, thick: 0 })
    .cover(P.straw, { apart: .6, drifts: 9, share: .3, turn: windward(), reach: 17 }).cover(P.shingle, { apart: 1.3, dense: .3, reach: 14 }),
  land({ seed }) {
    return (u, v, x, z) => {
      const swell = Math.sin(TURN * (x + 14 * wavy(x, z, 60, seed)) / 47 + .5)                               // the wind comes from the west, so the swells lie from north to south
      const crest = 5.5 * bump(Math.hypot((u + 4) * .55, v - 4), 30), tarns = 1.5 * soft(.55, .85, wavy(x, z, 15, seed + 5)) * soft(0, -.7, swell)
      return 19.4 + 2.7 * swell + crest + 1.4 * wavy(x, z, 24, seed + 1) - tarns + .1 * rough(x, z, 4, seed)
    }
  },
}
const TURN = Math.PI * 2
