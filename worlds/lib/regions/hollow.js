// 6. The Hollow: below, where it glows. A pit under a roof of roots, between the falls and the Whorl. It lies at a fixed place.
import { biotope } from '../biotope.js'
import { by, plants as P, kit } from './shared.js'
import { rough, soft, wavy } from '../earth.js'

export const PIT = { at: [-2, -77], wide: 22, roof: 27 }
export const hollow = {
  key: 'hollow', title: 'The Hollow', radius: 24, middle: PIT.at,
  says: 'Below the roots it is dark and warm. Something large sleeps in the pond, and a machine keeps it warm.',
  shape: 'a dark hill of roots, and at night a column of light over it', palette: 'Night Bloom', night: 'Night Bloom', paint: ['#4c4f72', '#5d6b74'],
  ground: { soil: { kind: 'mud', tint: 'ridge', light: 'range', shade: 'dark' }, patch: 'moss', share: .5, size: 6, rock: { kind: 'beds', tint: 'ridge', light: 'range', shade: 'dark', stain: 'under' }, way: 'slate' },
  rock: .2, shore: 6, wild: .7,
  grows: ['nightcup', 'jar', 'toadstool', 'glowthread', 'fiddlehead'], lives: ['ponderling', 'stranger', 'wick', 'napper'],
  wonders: [
    { key: 'pond', title: 'The Warm Pond', world: [-2, -77], high: 6, near: 13, keep: 0, chapter: 12, says: 'It has lain here for longer than the machine that keeps it warm. When the Whorl breathes, it breathes too.' },
    { key: 'down', title: 'The Way Down', world: [13, -84], high: 12, near: 9, keep: 0, chapter: 8, says: 'Thirty-four lamps lead along the wall. Whoever comes from here goes up.' },
  ],
  views: [
    { key: 'light', title: 'The column of light', from: { world: [2.8, -93.4] }, look: { world: [-2.5, 7, -76] }, lens: 74, shape: 'a column of light on somebody who sleeps', frame: 'roots that hang down, black', calm: { world: [-2, -84] } },
  ],
  measure(x, z) { return Math.hypot(x - PIT.at[0], z - PIT.at[1]) - 30 },
  // What needs no sun: cups that open in the dark, fungi with a light in them, pale ferns that turn away from the hole in the roof. All of it crowds around the pond and up the walls, and what glows stands in groups.
  rhythm: [.9],
  grow: () => { const deep = f => s => s.high < 8 ? f(s) : 0
    return biotope('Hollow')
      .floor({ moss: ({ water, noise }) => .8 * by(water, 4) * soft(.35, .55, noise(4)) })
      .giants(P.greattree, { apart: 11, dense: ({ high }) => high > 24 ? .8 : 0, size: [.45, .8], clear: 2, thick: 0, name: 'roof tree', triangles: 4000 })
      .rocks(P.mossrock, { apart: 3.4, dense: deep(({ foot }) => .3 + .6 * by(foot, 4)), size: [.6, 1.6] })
      .rocks(kit.crag({ size: 2.4, layers: 3, lean: .16 }), { apart: 3.4, on: 'wall', patches: 8, share: .36, dense: ({ way }) => way > 3.6 ? .8 : 0, size: [.6, 1.7], name: 'ledge', lean: 0, thick: 0 })
      .trees(P.fernpalm, { apart: 2.8, patches: 9, share: .5, dense: deep(({ foot }) => .4 + .6 * by(foot, 5)), size: [.6, 1.1], triangles: 900 })
      .trees(P.spire, { apart: 2.6, patches: 7, share: .4, dense: deep(() => .9), size: [.5, 1.1] })
      .bushes(kit.nightcup({ height: .8 }), { apart: 1.2, patches: 6, share: .5, dense: deep(() => 1), reach: 60, name: 'nightcup' })
      .bushes(P.broadleafs, { apart: 1.3, patches: 6, share: .4, dense: deep(({ foot }) => .5 + .5 * by(foot, 4)), reach: 50, name: 'tall leaves' })
      .bushes(P.fernlow, { apart: 1, patches: 5, share: .6, dense: deep(() => 1), reach: 50 })
      .bushes(P.fernlow, { apart: 1.5, on: 'wall', patches: 6, share: .5, lean: .8, name: 'wall fern' })
      .bushes(kit.shelf({ size: 1 }), { apart: 1.4, on: 'wall', patches: 5, share: .4, lean: 0, clear: 0, size: [.5, 1.5], name: 'shelf' })
      .bushes(P.fernlow, { around: 'ledge', on: 'top', apart: 1.1, dense: .9, name: 'ledge fern', thick: 0 })
      .hanging(P.creeper, { around: 'ledge', on: 'front', apart: 1.6, dense: ({ way }) => .8 * soft(1.8, 3, way), name: 'ledge creeper' })
      .hanging(P.creeperLong, { apart: 1.7, on: 'rim', dense: ({ way }) => .9 * soft(2.2, 3.6, way), size: [.8, 2.2], reach: 90, name: 'curtain' })
      .herbs(P.toadglow, { around: 'ledge', on: 'top', apart: 1.5, dense: .5, reach: 60, name: 'ledge glow' })
      .herbs(P.toadglow, { apart: .9, patches: 5, share: .5, dense: deep(({ foot }) => .4 + .6 * by(foot, 3)), reach: 60, name: 'glow' })
      .herbs(P.cushion, { apart: .9, dense: deep(() => .7) })
      .cover(P.tussock, { apart: .7, patches: 4, share: .5, dense: deep(() => .9), reach: 16 })
      .cover(P.shingle, { apart: .9, dense: ({ water }) => .8 * by(water, 3), wet: .3, reach: 16 })
  },
  land({ seed }) { return (x, z) => 30.5 + 1.6 * wavy(x, z, 13, seed + 1) - 4 * soft(-6, -34, x) },
  carve({ seed }) {
    return (x, z) => {
      const dx = x - PIT.at[0], dz = z - PIT.at[1], d = Math.sqrt(dx * dx + dz * dz) * (1 + .09 * wavy(dx, dz, 11, seed)); if (d > 26) return 999
      const floor = -2 * soft(9.5, 5, d) + 1.5 * soft(7.6, 10.4, d) + .7 * wavy(x, z, 5, seed + 2) * soft(9, 12, d) + .1 * rough(x, z, 2.4, seed)
      let y = floor
      for (const [k, [high, back]] of [[7, 17.4], [8.5, 19], [8, 20.4], [12, 21.7]].entries()) { const b = back + .8 * wavy(dx, dz + 60 * k, 7, seed + 5); y += high * soft(b, b + 1.1, d) }
      return y
    }
  },
}
