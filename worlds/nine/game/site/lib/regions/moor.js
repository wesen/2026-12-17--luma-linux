// 9. The Thousand Who Wait: a slope with small figures of stone, row above row. All of them wear a red bib, all of them have a kind face, and all of them look at the Heap.
import { biotope } from '../biotope.js'
import { called } from '../register.js'
import { SAYS } from '../landmarks.js'
import { ground, living } from './built.js'
import { lerp, luck, soft, wavy } from '../earth.js'
import { thousand } from '../thousand.js'

// On night 1 u is south and v is west, both from [-155, 0]. The rows are arcs around the Heap, so everybody on them looks at it. inner: how far the first row is from it, deep and high: from one row to the next, beside: from one figure to the next.
// edge: so many degrees to both sides of west they stand, and beside them the slope is empty. LANES: straight up through all rows, in degrees from west, and half of their width. Every ninth row is free: there a way goes along.
export const ROWS = { inner: 112, deep: 2.4, high: .62, foot: 3.4, many: 30, beside: 1.5, along: 9, edge: 12 }, LANES = [[-7, 1.2], [6, 1.2]]
// How far from the Heap is a point of this district, and how many degrees to the south of west does it lie?
const HEAP = [0, -155], polar = (u, v) => ({ r: Math.hypot(u - HEAP[0], v - HEAP[1]), a: Math.atan2(u - HEAP[0], v - HEAP[1]) * 57.29578 })
export const rowY = k => ROWS.foot + ROWS.high * k
// Where a figure can stand: [{ k, u, v, y, turn }]. One place in thirty is empty.
export function rows(seed, { edge = ROWS.edge } = {}) {
  const out = []; for (let k = 0; k < ROWS.many; k++) { if (k % ROWS.along === ROWS.along - 1) continue; const r = ROWS.inner + ROWS.deep * (k + .62), step = ROWS.beside / r * 57.29578; for (let a = -edge + step * luck(k, seed), i = 0; a < edge; a += step, i++) { if (LANES.some(([b, w]) => Math.abs(a - b) / 57.29578 * r < w + .3) || luck(k, i, seed + 1) < .033) continue; const t = a / 57.29578; out.push({ k, u: HEAP[0] + r * Math.sin(t), v: HEAP[1] + r * Math.cos(t), y: rowY(k), turn: 180 - a }) } } return out
}
export const moor = {
  key: 'moor', title: called('moor', 'districts').name, radius: 62, slot: 'west',
  says: called('moor', 'districts').told,
  shape: 'row above row of small figures in red', palette: living(), night: 'Ninety-Nine', paint: ['#8b8b8b', '#d8231a'],
  ground: ground('mat', 'slabs', { share: .3, size: 14 }), rock: .1, shore: 6, wild: .2,
  grows: [], lives: [],
  wonders: [
    { key: 'ringing', ...SAYS.ringing, at: [46, -26], turn: 180, high: 3, near: 14, room: 3, keep: 3, chapter: 10 },
    { key: 'warden', ...SAYS.warden, at: [0.0, 30.2], turn: 180, high: 7, near: 24, room: 4, keep: 4, chapter: 8 },
  ],
  views: [
    { key: 'thousand', title: 'All of them look there', from: [3.3, 1.4], look: { at: null, up: 34 }, lens: 56, wide: 36, one: { at: [2.2, -1.9], up: .5, r: .8, says: 'the nearest of them, from behind' }, shape: 'the Heap', frame: 'small backs in red, row below row', calm: [2, -40] },
    // The only place from which the whole Heap is a face: beside the Tall One, behind all others. Here one sees what they see.
    { key: 'watched', title: 'What they look at', from: [4.7, 22.9], look: { world: [0, 40, 0] }, lens: 40, one: { wonder: 'whorl', y: 42, r: 42, says: 'the Heap, and it looks back' }, shape: 'the same', frame: 'all their backs, small, far below', calm: [2, -10] },
  ],
  route: [[-56, -22], [-37.2, -25.4], [-16.4, -21.2], [-19.1, 0.2], [0.0, 1.4], [16.3, 0.5], [14.1, -20.9], [34.9, -24.8], [52, -40]],
  rhythm: [.4],
  // Hardly anything grows here: the ground is bare, and what stands on it stands alone.
  grow: () => biotope('Thousand'),
  stands: [],
  // The figures themselves (thousand.js). They are one host for the whole slope, so they stand in one place of the list and are seen from everywhere. world.kind says how near one is to them.
  moves: (place, world) => { const all = world.waiting ??= thousand(place, world, rows(world.options.seed)); world.kind = all.kind; return all.spots.length ? [{ key: 'waiting', at: place.place(0, 0), y: world.options.water, turn: 0, part: all.part }] : [] },
  land({ seed }) {
    return (u, v) => {
      const { r, a } = polar(u, v), q = (r - ROWS.inner) / ROWS.deep; if (q < 0) return Math.max(1.6, ROWS.foot + .1 * (r - ROWS.inner))
      const smooth = ROWS.foot + ROWS.high * q, k = Math.floor(q), y = k < ROWS.many ? rowY(k) : ROWS.foot + ROWS.high * q; return lerp(y, smooth, soft(ROWS.edge + 1.5, ROWS.edge + 7, Math.abs(a)))
    }
  },
}
