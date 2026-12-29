// 9. The Thousand Who Wait: a slope with small figures of stone, row above row, and all of them look at the Heap. It is the only district in which nothing is wrong, and in which somebody is on one's side.
import { biotope } from '../biotope.js'
import { called } from '../register.js'
import { SAYS } from '../landmarks.js'
import { ground, living } from './built.js'
import { around, heightAt, polar, SLOPE, thousand } from '../thousand.js'

// On night 1 u is south and v is west, both from [-155, 0]. The rows are arcs around the Heap (thousand.js, SLOPE). GAP: so many degrees to the side of the middle the way goes up through all of them, in one straight line.
export const GAP = 0
const up = r => around(r, GAP)
export const moor = {
  key: 'moor', title: called('moor', 'districts').name, radius: 62, slot: 'west',
  says: called('moor', 'districts').told,
  shape: 'row above row of small white figures', palette: living(), night: 'Ninety-Nine', paint: ['#8b8b8b', '#d8231a'],
  ground: ground('mat', 'slabs', { share: .3, size: 14 }), rock: .1, shore: 6, wild: .2,
  grows: [], lives: [],
  wonders: [
    { key: 'ringing', ...SAYS.ringing, at: [46, -26], turn: 180, high: 3, near: 14, room: 3, keep: 3, chapter: 10 },
  ],
  views: [
    { key: 'thousand', title: 'All of them look there', from: up(147), look: { at: null, up: 34 }, lens: 56, wide: 36, one: { at: up(143.5), up: .5, r: .8, says: 'the nearest of them, from behind' }, shape: 'the Heap', frame: 'small white backs, row below row', calm: [2, -40] },
    // Behind the last row. From here one sees what they see.
    { key: 'watched', title: 'What they look at', from: up(SLOPE.top + 2.5), look: { world: [0, 40, 0] }, lens: 40, one: { wonder: 'whorl', y: 42, r: 42, says: 'the Heap, and it looks back' }, shape: 'the same', frame: 'all their backs, small, far below', calm: [2, -10] },
  ],
  // Along the foot of the slope, up through all rows, and down again beside the last of them.
  route: [[-56, -22], [-44, -31], [-30, -42], [-14, -47], [-4, -46.5], ...Array.from({ length: 24 }, (_, i) => up(115 + 3.1 * i)), [14, 29], [29, 23], [40, 11], [46, -4], [51, -20], [52, -40]],
  // No small place stands on the slope. And nobody has built a stair here: one goes up over the bare ground.
  keeps: [[0, -34, 34], [0, 8, 47]],
  bare: [[0, -6, 60], [50, -12, 36]],
  rhythm: [.4],
  // Nothing grows here: the ground is bare, and what stands on it stands alone.
  grow: () => biotope('Thousand'),
  stands: [],
  // The figures themselves (thousand.js). They are one host for the whole slope, so they stand in one place of the list and are seen from everywhere. world.kind says how near one is to them.
  moves: (place, world) => { const all = world.waiting ??= thousand(place, world); world.kind = all.kind; return all.spots.length ? [{ key: 'waiting', at: place.place(0, 0), y: world.options.water, turn: 0, part: all.part }, ...all.others] : [] },
  land: () => heightAt,
}
