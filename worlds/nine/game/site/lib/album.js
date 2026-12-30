// Pictures: what stands out in one, and which of many belong into an album. This file knows nothing about beauty. It has two small models, a wish of yours, and arithmetic.
import { api, asks, fail, kindOf, clamp } from './core.js'

// #region striking
// What stands out in a picture? A picture is a list of numbers from 0, dark, to 1, light, row after row, and wide says how many of them are in a row.
// The middle of a small window minus the average of a large one around it: that is how far a point is from what surrounds it. near and round are the halves of the two windows, in points.
export const striking = asks('striking', { near: 1, round: 6 }, (list, wide, { near, round }) => {
  const high = Math.round(list.length / wide); if (wide * high !== list.length) fail('E530', `striking() cannot make rows of ${wide} out of ${list.length} numbers`, 'wide is the number of points in a row.')
  // Sums from the corner to every point: then the sum of any window takes four of them.
  const sum = new Float64Array((wide + 1) * (high + 1)); for (let y = 0; y < high; y++) for (let x = 0, row = 0; x < wide; x++) { row += list[y * wide + x]; sum[(y + 1) * (wide + 1) + x + 1] = sum[y * (wide + 1) + x + 1] + row }
  const mean = (x, y, r) => { const a = Math.max(0, x - r), b = Math.min(wide, x + r + 1), c = Math.max(0, y - r), d = Math.min(high, y + r + 1), S = (i, j) => sum[j * (wide + 1) + i]; return (S(b, d) - S(a, d) - S(b, c) + S(a, c)) / ((b - a) * (d - c)) }
  return Float32Array.from(list, (_, i) => { const x = i % wide, y = Math.floor(i / wide); return Math.abs(mean(x, y, near) - mean(x, y, round)) })
})
// Where the eye may go first, second, third: the strongest point, then the strongest one that is not near it, and so on. As [x, y, how strong], with x and y from 0 to 1.
export const stops = asks('stops', { many: 3, apart: .22 }, (list, wide, { many, apart }) => {
  const high = Math.round(list.length / wide), found = []
  while (found.length < many) { let best = -1; for (let i = 0; i < list.length; i++) { const x = (i % wide + .5) / wide, y = (Math.floor(i / wide) + .5) / high; if (found.every(([a, b]) => Math.hypot(a - x, (b - y) * high / wide) > apart) && (best < 0 || list[i] > list[best])) best = i } if (best < 0) break; found.push([(best % wide + .5) / wide, (Math.floor(best / wide) + .5) / high, list[best]]) }
  return found
})
// #endregion

// #region album
// So many pictures out of a long list. wish: a lambda that gives a number to a picture, and more is better. unlike: how different two pictures are, from 0 to 1.
// The first one is the best one. For each of the others, its number counts only as much as it is unlike everything that is in the album already.
const seconds = (a, b) => clamp(Math.abs((a.second ?? 0) - (b.second ?? 0)) / 30)          // usually: half a minute apart is quite another picture
export const album = asks('album', { many: 6, unlike: seconds }, (shots, wish, { many, unlike }) => {
  if (!Array.isArray(shots)) fail('E531', `album() takes a list of pictures, not a ${kindOf(shots)}`, 'For example album(shots, ({ open }) => open, { many: 6 }).')
  if (typeof wish !== 'function') fail('E531', 'album() takes a wish as a lambda', 'For example ({ open, news }) => open + 5 * news.')
  const all = shots.map((shot, i) => { const worth = wish(shot, i); if (!Number.isFinite(worth)) fail('E532', `the wish gave ${worth} for picture ${i + 1}`, `It has to be a number. A picture knows ${Object.keys(shot).slice(0, 12).join(', ')}.`); return { shot, worth, i } }), least = Math.min(0, ...all.map(q => q.worth)), taken = []          // numbers below 0 are raised, all by the same amount
  while (taken.length < Math.min(many, all.length)) {
    let best = null, most = -Infinity
    for (const q of all) { if (taken.includes(q)) continue; const other = Math.min(1, ...taken.map(p => unlike(q.shot, p.shot))), worth = (q.worth - least) * other; if (worth > most) { most = worth; best = q } }
    taken.push(best)
  }
  return taken.map(q => ({ ...q.shot, worth: q.worth, number: q.i }))
})
// #endregion
