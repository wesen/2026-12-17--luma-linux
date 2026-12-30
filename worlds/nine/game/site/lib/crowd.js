// A crowd whose chooser somebody writes himself. The library usually decides which plants a camera needs, and in which form (thicket.js). Here a lambda of the program does it, before every picture that is seen from somewhere else.
// No drawing.
import { fail, kindOf, reader } from './core.js'

// #region crowd
// place(…).crowd(points, forms, choose). points: where they stand, as [x, z, how large], and 1 is usual. forms: the same thing in several forms, as parts. choose gets eye, the point { x, y, z } from which one looks, and sees([x, y, z], radius),
// which says whether anything of a ball can be seen. It gives one list for each form, with the numbers of those that are drawn in it: [[0, 7], [3, 4, 5], []].
export const crowdOf = (points, forms, choose) => {
  if (!Array.isArray(points) || !points.every(p => Array.isArray(p) && p.length >= 2 && p.every(Number.isFinite))) fail('E570', '.crowd() begins with a list of points', 'Each of them is [x, z] or [x, z, how large], as in .crowd([[2, -4], [3, 1, 0.8]], forms, choose).')
  if (!Array.isArray(forms) || !forms.length || !forms.every(f => kindOf(f) === 'part')) fail('E570', '.crowd() takes a list of parts after its points', 'They are the forms of one thing, the finest one first: .crowd(points, [near, far], choose).'); if (typeof choose !== 'function') fail('E570', '.crowd() needs somebody who chooses', 'A lambda such as ({ eye, sees }) => [[0, 1, 2], [3, 4]]: one list of numbers for each form.')
  return { points, forms, choose }
}
// The same as something that has grown (biotope.js): one layer, and whoever draws it asks choose. near: every form keeps all of its triangles, however near one comes.
const made = new WeakMap()
export function crowdIn(s) {
  const { crowd } = s, land = s.base ?? s.ground ?? 0, was = made.get(crowd); if (was?.land === land) return was.grown; const f = reader(land), { points, forms, choose } = crowd, rows = new Float32Array(10 * points.length)
  points.forEach(([x, z, size = 1], i) => { const turn = 6.2832 * ((i * .6180339887) % 1); rows.set([x, f(x, z), z, turn, 0, 0, size, 0, ((i * .7548776662) % 1) * 2 - 1, 0], 10 * i) })
  const grown = { kind: 'grown', choose, layers: [{ name: 'crowd', size: 'tree', forms, seeds: forms.map(() => 1), rows, off: new Float32Array(points.length), reach: 1e4, triangles: 1e6, near: .05, solid: 0, solids: forms.map(() => 0), sway: 0 }], count: () => points.length }; made.set(crowd, { land, grown }); return grown
}
// What the lambda has given, or an error that says what is wrong with it.
export function listsOf(given, forms, many) {
  if (!Array.isArray(given) || given.length > forms || given.some(l => l && !Array.isArray(l))) fail('E571', `choose has to give one list for each of the ${forms} forms`, 'For example [[0, 1], [2, 3], []].')
  for (const l of given) for (const i of l ?? []) if (!(Number.isInteger(i) && i >= 0 && i < many)) fail('E571', `choose asks for number ${i}, and there are ${many} points`, 'The first one has the number 0.'); return given
}
// #endregion
