// 7. The Heap: everything that was ever thrown away here, as high as a tower. How it rises and how one gets up is in whorl.js. Here is what lies around its foot.
import { biotope } from '../biotope.js'
import { called } from '../register.js'
import { SAYS } from '../landmarks.js'
import { ground, living } from './built.js'
import { soft, wavy } from '../earth.js'
import { ledgeLand, skirt } from '../whorl.js'
import { piles } from '../midden.js'
import { STAND } from '../hillface.js'
import { foldedHere, solidHere, SPOTS } from '../folded.js'

export const spire = {
  key: 'whorl', title: called('spire', 'districts').name, radius: 50, middle: [0, 0],
  says: called('spire', 'districts').told,
  shape: 'a hill of chests, boats and houses, with a light on top', palette: living(), night: 'Ninety-Nine', paint: ['#222222', '#d8231a'],
  ground: ground('rubble', 'mat', { share: .25, size: 7 }), rock: .6, shore: 9, wild: .1,
  grows: [], lives: [],
  wonders: [
    { key: 'whorl', title: 'The Heap', world: [0, 0], high: 90, near: 58, keep: 0, chapter: 10, says: called('spire', 'districts').told },
    { key: 'smalllight', ...SAYS.smalllight, world: [SPOTS.light.at[0], SPOTS.light.at[2]], y: SPOTS.light.at[1], own: true, room: 0, high: 3, near: 9, keep: 0, chapter: 8 },          // folded.js draws it
  ],
  views: [{ key: 'seen', title: 'It looks back', from: { world: [1.1, 122] }, look: { world: [3.5, 30, 0] }, lens: 58, shape: 'the hill, and two eyes in it that were not there before', frame: 'somebody under an umbrella, who has been looking at it for a long time', calm: { world: [STAND[0], STAND[1] - 14] } }],
  measure(x, z) { return Math.sqrt(x * x + z * z) - 59 },
  rhythm: [.8, .3, .8, .3, .8, .3, .8, .3, .6, .3, .6, .2, .4, .2],
  // Hardly anything grows here: the ground is bare, and what stands on it stands alone.
  grow: () => biotope('Heap'),
  stands: piles(),
  // Whoever lives there, and the light on top.
  moves: foldedHere, solid: solidHere,
  // In the south it stands in the fields, and in the north on the hill of the gates.
  land() { return (x, z) => { const r = Math.sqrt(x * x + z * z); return 1.5 + 1.8 * soft(72, 57, r) + 11 * soft(-22, -62, z + .25 * x) } },
  // The Heap itself (whorl.js). What lies within its way is one thing with it, null: this point lies outside. Below the lowest turn it is a slope like any other.
  shell: ledgeLand,
  raise: () => skirt,
}
