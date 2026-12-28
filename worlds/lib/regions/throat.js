// 5. The Throat: narrow, loud, high. A gorge that the sea has entered, cut into the plateau north of the Whorl.
// It belongs to the high ground that carries the spring from the mouth of the Whorl to the falls and to the terraces, so it lies at a fixed place, and is measured in the coordinates of the world.
import { biotope } from '../biotope.js'
import { biotopes } from '../biotopes.js'
import { by, windward, plants as P, edged } from './shared.js'
import { bump, soft, track, wavy } from '../earth.js'

// The middle of the gorge, from the basin of the falls to the open sea, and the ridge along which the spring runs.
export const GORGE = [[5, -117], [-1, -127], [-6, -138], [2, -151], [6, -163], [-1, -176], [-3, -190], [2, -206], [4, -240]]
export const NECK = [[25, -40], [33, -53], [39, -68], [40, -84], [34, -98], [28, -108]]
export const HIGH = 34

export const throat = {
  key: 'throat', title: 'The Throat', radius: 45, middle: [0, -140],
  says: 'A gorge with the sea in it. High above, roots have grown into bridges, and thousands of small flyers live in the walls.',
  shape: 'two cliffs with a white line between them, and a bridge of roots', palette: 'Violet Gorge', night: 'Night Bloom', paint: ['#a79ab4', '#c9bccb'],
  ground: { soil: { kind: 'stone', tint: 'cliff', light: 'stone', shade: 'range' }, patch: 'moss', share: .35, size: 7, rock: { kind: 'beds', tint: 'range', light: 'cliff', shade: 'ridge', stain: 'under' }, way: 'stone' },
  rock: 1, shore: 7, wild: .6,
  grows: ['curtain', 'treefern', 'moss', 'canopy'], lives: ['swallow', 'coneback', 'coiler', 'picker'],
  wonders: [
    { key: 'two', title: 'The Two', world: [45, -127], turn: 82, high: 23, near: 15, room: 10, keep: 0, chapter: 8, says: 'Two who have leaned on each other for so long that nothing else is left of them.' },
    { key: 'doors', title: 'Thirty Doors', world: [22, -168], turn: 285, high: 24, near: 30, keep: 0, chapter: 8, says: 'A pointed shell with a lit door on every turn. Nobody has seen anybody go in.' },
    { key: 'falls', title: 'The Falls', world: [5, -109], high: 34, near: 16, keep: 0, chapter: 2, says: 'The spring of the Whorl falls into the sea here. There is a way behind the water.' },
  ],
  views: [
    { key: 'falls', title: 'The falls', from: { world: [-6, -146] }, look: { world: [4, 17, -109] }, lens: 72, shape: 'white water between black walls, and the Whorl above it', frame: 'both cliffs, and the bridge of roots above', calm: { world: [-2, -130] } },
  ],
  gorge: track(GORGE, 5), neck: track(NECK, 6),
  // How far inside of the region is a point? Below zero it is inside. The region is a band along the gorge.
  measure(x, z) { return this.gorge(x, z).far - 40 + .35 * Math.max(0, z + 100) },
  // How wide the water is, gone meters after the falls: a round basin, then narrow, and wide again at the sea.
  wide: gone => 5.2 + 6.3 * soft(17, 4, gone) + 5 * soft(48, 80, gone),
  // Over every edge something hangs down, ferns stand at the foot of the walls and on every ledge, and on the rim old trees look into the depth.
  rhythm: [.9],
  // What hangs leaves room for whoever goes below it.
  grow: () => ['climber', 'wall climber', 'step climber', 'ledge climber'].reduce((b, name) => b.change(name, { dense: ({ way }) => .7 * soft(1.9, 3.4, way) }), biotopes.gorge.without('crack'))
    .change('greattree', { apart: 11, dense: ({ rim, foot, high }) => high > 26 ? (rim < foot ? (rim < 12 ? .85 : .5) : 0) : 0, size: [.8, 1.25], triangles: 5000 })
    .change('umbrella', { dense: ({ rim, foot, high }) => high > 20 && rim < 6 && rim < foot ? .9 : .06, turn: windward(90, 40), triangles: 2400 })
    .change('step', { dense: ({ way }) => way > 2.9 ? 1 : 0 }).change('ledge', { dense: ({ way }) => way > 4.8 ? .8 : 0 }).change('buttress', { dense: ({ way }) => way > 5 ? 1 : 0 }).change('scree', { clear: 1 })
    .change('shelf', { clear: .5, size: [.4, .95] }).change('wall fern', { clear: .5 })
    .change('fernpalm', { dense: ({ foot, high }) => high < 9 ? .9 * by(foot, 3.6) : .1, triangles: 900 })
    .with(biotope('Throat')
      .floor({ moss: ({ foot, noise }) => .8 * by(foot, 3) * soft(.3, .5, noise(6)) })
      .hanging(P.creeperLong, { apart: 2.1, on: 'rim', dense: ({ way }) => .85 * soft(2.4, 4, way), size: [.8, 2], reach: 170, name: 'curtain' })
      .bushes(P.thicketLow, { apart: 3, dense: ({ high, way }) => high > 26 ? .6 * soft(1.4, 4, way) : 0, clear: 1.2, name: 'rim thicket' })
      .bushes(P.broadleafs, { apart: 1.5, patches: 7, share: .4, dense: ({ high }) => high > 26 ? .8 : 0, reach: 45, name: 'tall leaves' })
      .herbs(P.blooms, { apart: .7, patches: 6, share: .4, dense: ({ high }) => high > 26 ? .8 : .1, reach: 40, name: 'rim blooms' })
      .herbs(P.toadglow, { apart: 1.2, dense: ({ foot, high }) => high < 9 ? .3 * by(foot, 2) : 0, name: 'glow' })),
  land({ seed }) { return (x, z) => HIGH + 1.3 * wavy(x, z, 27, seed) + .6 * wavy(x, z, 9, seed + 1) },
  // The ridge that carries the spring: the land is at least so high here.
  raise({ seed }) { const { neck } = this; return (x, z) => { if (z < -125 || z > -25 || x < -5 || x > 75) return -99; const far = neck(x, z).far + 1.8 * wavy(x, z, 11, seed + 8); return HIGH + .7 - 1.1 * bump(far, 5) - 3 * soft(6, 10, far) - 26 * soft(9, 24, far) } },
  // And here at most so high. The walls go up in steps: how high each step is, and how far behind the last one it stands.
  carve({ seed }) {
    const { gorge, wide } = this, walls = [[5.6, .2], [7.4, 2.8], [8, 5.4], [7.5, 8], [9, 10.6]]
    return (x, z) => {
      if (Math.abs(x) > 42 || z > -95) return 999
      // On the eastern side a niche is cut into the wall, and a house of many doors stands in it.
      const niche = Math.hypot(x - 21, z + 168)
      const { far, gone } = gorge(x, z), e = far - wide(gone) - .8 * wavy(x, z, 6, seed + 2); if (e > 15) return 999
      const tight = 1 - .8 * soft(-114, -106, z)                                                                   // behind the basin the wall stands upright, and there the water falls
      let y = -1.9 + 1.2 * soft(-3.2, -.4, e) + .4 * wavy(x, z, 4, seed + 3)
      for (const [k, [high, back]] of walls.entries()) { const b = tight * (back + 1.5 * wavy(x, z + 90 * k, 12, seed + 4) + .5 * wavy(x, z, 3.4, seed + 5 + k)); y += high * soft(b, b + .5 + .85 * tight, e) }
      return Math.min(y + 1.4 * soft(0, 1.4, e) * soft(3, 1.6, e) * tight, 4.4 + 40 * soft(9.6, 12.4, niche + 1.2 * wavy(x, z, 5, seed + 9)))
    }
  },
}
