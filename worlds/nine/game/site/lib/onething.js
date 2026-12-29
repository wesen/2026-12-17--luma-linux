// What stands alone. In every composed view of the valley there is one near thing, one far shape, and nothing else. Here are some of the near ones, put together from people and things of the kit.
// Each stands on the ground at height 0, and its front looks along z.
//   waitsOn()     somebody in a coat under an open umbrella, who does not move
//   desk()        a desk of the School with its bench, outside in the rain
//   pinwheel()    a pinwheel of red paper on a stick
import { part, aloft } from './core.js'
import { Heap, here } from './heap.js'
import { cast } from './cast.js'
import { figure } from './figure.js'
import { umbrella } from './wares.js'
import { contoured } from './ninetynine.js'

const known = new Map(), once = (key, make) => { if (!known.has(key)) known.set(key, make()); return known.get(key) }
const RED = { marks: 'plain', tint: 'red', shade: 'red' }, WOOD = { marks: 'bark', tint: 'wood', shade: 'stain' }, INK = { marks: 'plain', tint: 'stain', shade: 'ink' }

// #region somebody
// He stands on both feet, a little heavier on the left one, and holds the umbrella with one hand close to his shoulder. His coat is white, so one sees him from far away against everything that is black, and in the dark the umbrella has a thin white edge.
const PALE = { tint: 'foam', shade: 'foam', tone: 'white' }
export const waitsOn = ({ high = 1.7, wear = 'coat' } = {}) => part('waits on')
  .emit(once(`waits ${high} ${wear}`, () => figure({ wear, high, dye: { coat: PALE, robe: PALE } }, { weight: .25, hands: [{ at: [.20, 1.20, .24], points: [-.9, .15, .3], back: [.5, 0, .9], grip: .012, elbow: [.4, -1, -.1] }], look: [-6, 4, 0] })), here)
  .emit(contoured(umbrella({ open: 1, band: false, seed: 3 })), aloft([[.20, 1.12, .24, 20]]))
// #endregion

// #region left outside
export const desk = () => once('desk', () => { const h = new Heap(); h.box('wood', [-.55, .68, -.22], [.55, .72, .22]); h.box('ink', [-.5, .5, -.2], [.5, .68, .18]); for (const x of [-.5, .46]) for (const z of [-.2, .16]) h.box('wood', [x, 0, z], [x + .04, .68, z + .04]); h.box('wood', [-.5, .38, -.78], [.5, .42, -.5]); for (const x of [-.46, .42]) for (const z of [-.76, -.56]) h.box('wood', [x, 0, z], [x + .04, .38, z + .04]); return h.made('desk', { wood: WOOD, ink: INK }) })
export const pinwheel = () => once('pinwheel', () => { const h = new Heap(); h.box('wood', [-.008, 0, -.008], [.008, .62, .008]); for (let i = 0; i < 6; i++) h.at({ at: [0, .62, .03], roll: 60 * i }, k => { k.tri('red', [0, 0, 0], [.02, .17, .01], [.10, .12, .035]); k.tri('red', [.02, .17, .01], [0, 0, 0], [.10, .12, .035]) }); return h.made('pinwheel', { wood: WOOD, red: RED }) })
// #endregion
