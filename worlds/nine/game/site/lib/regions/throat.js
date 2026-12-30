// 5. The Throat: a gorge north of the Heap. Its walls have ribs, and they are wet. A river runs at its bottom, a bridge of ropes hangs above it, and what comes down at its end is a waterfall only from far away.
// It has a place of its own and is measured in the coordinates of the world. Its middle is the river (valley.js), so whatever is said here in meters along it, `gone`, begins at the waterfall.
import { biotope } from '../biotope.js'
import { called } from '../register.js'
import { SAYS } from '../landmarks.js'
import { ground, living } from './built.js'
import { hold, lerp, soft, wavy } from '../earth.js'
import { course, RIVER } from '../valley.js'
import { narrowIn, solidRock } from '../narrow.js'

// high: the ground above it. half: how far its walls stand from the middle, at the waterfall, in the narrow part and at the mouth. ribs: one every so many meters, and so deep. bank: dry stones beside the water. steep: so many meters a wall goes up for each meter back.
export const GORGE = { high: 31, half: [13, 7.4, 12], ribs: 4.6, deep: 1.7, bank: 1.4, steep: 3.7, long: 96 }
const river = course(RIVER)
// Half of the width at the bottom, so many meters after the waterfall.
export const halfAt = gone => { const [a, b, c] = GORGE.half; return lerp(lerp(a, b, soft(12, 34, gone)), c, soft(74, 96, gone)) - GORGE.deep * Math.pow(Math.abs(Math.sin(Math.PI * gone / GORGE.ribs)), .7) + GORGE.deep / 2 }
// On the western side somebody has cut back the rock a little, in two places. Flat faces of rock stand there, with cracks in them, and with a door (narrow.js).
const back = gone => 1.75 * soft(62.4, 63.8, gone) * (1 - soft(71.6, 73.2, gone)) + 1.5 * soft(78, 79.6, gone) * (1 - soft(92.8, 94.4, gone))
// A point in it: so many meters after the waterfall, and so many to the east of the middle. [x, z]
export function inGorge(gone, side) { const [x, z] = river.at(gone), [a, b] = river.at(gone + 1), l = Math.hypot(a - x, b - z) || 1; return [x + side * (b - z) / l, z - side * (a - x) / l] }
// The bridge hangs between two places on the high ground, and the way down lies in the western wall, in three flights: [x, z, y]. Along the river it goes on over dry stones.
export const ROPES = { from: [18.5, -165], to: [-17.5, -167], y: 31.6, sag: 2.6 }
const beside = (gone, side, y) => [...inGorge(gone, side), y]
export const DOWN = [[-19.5, -167, 31.6], [-21, -172, 31.2], beside(24, -17.5, 21), beside(20, -13.6, 20.4), beside(40, -11.4, 10.8), beside(44, -8.6, 10.2), beside(62, -6.6, 1.6), beside(76, -6.4, 1.4), beside(90, -6.8, 1.4), [-10, -111, 1.6]]

export const throat = {
  key: 'throat', title: called('throat', 'districts').name, radius: 45, middle: [0, -160],
  says: called('throat', 'districts').told,
  shape: 'ribs on both sides, and a bridge of ropes above', palette: living(), night: 'Ninety-Nine', paint: ['#5a5a5a', '#c8c8c8'],
  ground: ground('slabs', 'mat', { share: .3, size: 6 }), rock: .9, shore: 7, wild: .2,
  grows: [], lives: [],
  wonders: [
    { key: 'braid', ...SAYS.braid, world: [.5, -166], turn: 90, high: 6, near: 24, room: 0, keep: 0, y: ROPES.y - ROPES.sag, chapter: 8 },
    { key: 'hairfall', ...SAYS.hairfall, world: [3, -212], turn: 0, high: 32, near: 26, room: 0, keep: 0, chapter: 24 },
  ],
  views: [
    { key: 'ropes', title: 'Over the gorge', from: { world: [19.6, -164.8] }, look: { world: [-2, 27, -190] }, of: 'braid', lens: 66, one: { world: [16.5, -165.2], y: 32.6, r: 1.4, says: 'two posts with rope around them' }, shape: 'the other side, and a white fall that is no water', frame: 'planks that hang through', calm: { world: [6, 30, -166] } },
    { key: 'river', title: 'At the bottom', from: { world: [-8.2, -140] }, look: { world: [1, 17, -188] }, of: 'hairfall', lens: 74, one: { world: inGorge(60, 5.8), up: 1, r: 3, says: 'somebody who washes her hair in the river' }, shape: 'ribs, pair behind pair, and far above them a line of planks', frame: 'black water', calm: { world: [-6, -152] } },
  ],
  // How far inside of the district is a point? Below zero it is inside. It is a band along the gorge.
  measure(x, z) { return Math.abs(x) - 36 + 2.2 * Math.max(0, z + 108) },
  rhythm: [.9],
  // Hardly anything grows here: the ground is bare, and what stands on it stands alone.
  grow: () => biotope('Throat'),
  stands: [],
  // Whoever lives in the rock, and across the way.
  moves: narrowIn, solid: solidRock,
  land({ seed }) { return (x, z) => GORGE.high + 1.2 * wavy(x, z, 40, seed + 30) },
  // At most so high is it here: dry stones beside the river, and then the walls.
  carve() {
    return (x, z) => {
      if (z > -92 || x < -36 || x > 36) return 999; const { far, gone } = river(x, z, 40); if (gone > GORGE.long + 8) return 999
      const a = far - halfAt(gone) - (x < river.at(gone)[0] ? back(gone) : 0); if (a < 0) return GORGE.bank
      // The walls hang over a little here and there, and every rib has a shadow line of its own.
      return GORGE.bank + GORGE.steep * a
    }
  },
}
