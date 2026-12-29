import { biotope } from '../biotope.js'
import { called } from '../register.js'
import { SAYS } from '../landmarks.js'
import { ground, living } from './built.js'
import { around, heightAt, polar, SLOPE, thousand } from '../thousand.js'

export const GAP = 0
const up = r => around(r, GAP), BEFORE = [[-56, -22], [-44, -31], [-30, -42], [-14, -47], [-4, -46.5]], AFTER = [[14, 29], [29, 23], [40, 11], [46, -4], [51, -20], [52, -40]]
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
    { key: 'watched', title: 'What they look at', from: up(SLOPE.top + 2.5), look: { world: [0, 40, 0] }, lens: 40, one: { wonder: 'whorl', y: 42, r: 42, says: 'the Heap, and it looks back' }, shape: 'the same', frame: 'all their backs, small, far below', calm: [2, -10] },
  ],
  route: [...BEFORE, ...Array.from({ length: 24 }, (_, i) => up(115 + 3.1 * i)), ...AFTER],
  keeps: [[0, -34, 34], [0, 8, 47]],
  bare: [...[123, 132, 141, 150, 159, 168, 177, 184].map((r, i) => [...up(r), 6.5, i + 20]), ...[...BEFORE, up(113), ...AFTER].map((p, i) => [...p, 9, i + 1])],
  steps: 'fine',
  rhythm: [.4],
  grow: () => biotope('Thousand'),
  stands: [],
  moves: (place, world) => { const all = world.waiting ??= thousand(place, world); world.kind = all.kind; return all.spots.length ? all.moves : [] },
  land: () => heightAt,
}
