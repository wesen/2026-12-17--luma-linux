// What stands in front of the hall on the title: the broken end of a floor, a rail, two cables, and in the last corner something that has begun to grow. It is black, and only what lives on it has a color.
// Everything is measured from the eyes of whoever stands there: they are at 0, 0, 0 and look along -z.
import { part, asks, random, aloft } from './core.js'
import { Heap, here } from './heap.js'
import * as kit from './kit.js'

const TOP = -.44          // so far below the eyes lies the floor

// #region ledge
export const ledge = asks('ledge', { seed: 7 }, ({ seed }) => {
  const h = new Heap(), rng = random('ledge ' + seed), D = .30
  // The floor, in strips. Each of them has broken off somewhere else, and steel looks out of it.
  for (let i = 0; i < 9; i++) {
    const z = -3.95 + .28 * i, end = .52 + .30 * Math.sin(1.7 * i + seed) + rng(-.16, .16) - .035 * (i - 4) ** 2, low = rng(0, .10)
    h.box('stone', [-9, TOP - D + low, z], [end, TOP, z + .285], i ? i < 8 ? 'b' : 'b' : ''); if (rng() < .7) h.box('stone', [end - .02, TOP - D + low, z + .04], [end + rng(.05, .16), TOP - rng(.10, .19), z + .24])
    for (let k = 0; k < 2; k++) { const y = TOP - .09 - .12 * k, l = rng(.16, .62), p = [end - .05, y, z + rng(.05, .22)], q = [end + l * .5, y + rng(-.03, .03), p[2] + rng(-.03, .03)], r = [end + l * .86, y + rng(-.22, .10), q[2] + rng(-.08, .08)]; if (rng() < .74) h.pipe('dark', [p, q, r], .011, 5) }
  }
  h.girder('dark', [-9, TOP - D - .16, -3.5], [-.35, TOP - D - .16, -3.5], .2, .3); h.girder('dark', [-9, TOP - D - .16, -2.0], [-.1, TOP - D - .16, -2.0], .2, .3)
  // The rail at the far edge. It has been bent down at its end.
  for (let i = 0; i < 5; i++) { const x = -.86 - 1.5 * i; h.beam('dark', [x, TOP, -3.84], [x + (i ? 0 : .10), TOP + 1.02, -3.84 - (i ? 0 : .05)], .05, .05, [0, 0, 1]); h.box('dark', [x - .08, TOP, -3.92], [x + .08, TOP + .02, -3.76]) }
  for (const [y, end] of [[1.02, [[-.76, 1.02], [-.30, .97], [.10, .72], [.24, .34], [.21, .06]]], [.54, [[-.81, .54], [-.42, .50], [-.16, .30]]]]) h.pipe('dark', [[-9, TOP + y, -3.84], [-3, TOP + y - .015, -3.84], ...end.map(([x, v], i) => [x, TOP + v, -3.84 - .02 * i])], .024, 6)
  // Two cables. One comes down from above and goes over the edge, and the other has been cut.
  const hang = (a, b, sag, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return a.map((v, k) => v + (b[k] - v) * t - (k === 1 ? sag * 4 * t * (1 - t) : 0)) })
  h.pipe('black', [...hang([3.4, 3.1, -4.6], [.30, TOP + .05, -2.75], .72), [.10, TOP + .035, -2.55], [-.28, TOP + .035, -2.2], [-1.1, TOP + .035, -1.95], [-4, TOP + .035, -1.9]], .036, 8); h.pipe('black', [[-3, TOP + .03, -2.32], [-.3, TOP + .03, -2.28], [.38, TOP + .01, -2.22], [.52, TOP - .22, -2.21], [.50, TOP - .9, -2.24], [.56, TOP - 1.5, -2.2]], .028, 7)
  for (const p of [[.17, TOP + .04, -2.62], [-1.6, TOP + .04, -1.92]]) h.box('dark', p.map((v, k) => v - [.05, .04, .07][k]), p.map((v, k) => v + [.05, .03, .07][k]))
  // What has fallen from above, and what somebody has left.
  for (let i = 0; i < 26; i++) { const x = .15 - 2.6 * rng() ** 1.5, z = rng(-3.7, -1.8), s = rng(.012, .05); h.at({ at: [x, TOP, z], turn: rng(360) }, h => h.box('stone', [-s, 0, -s * .7], [s, s * rng(.5, 1.1), s * .7])) }
  // One light, and a few that will be larger one day.
  return part('ledge').emit(h.made('floor', { stone: { grain: .7 } }), here)
    .emit(kit.valve({ height: .66, count: 5, tint: 'mint' }), aloft([[-.10, TOP, -2.72, 20]])).emit(kit.valve({ height: .24, count: 6, tint: 'mint' }), aloft([[-.62, TOP, -2.95, 130], [.12, TOP, -3.3, 60]]))
    .emit(kit.mat({ wide: .9, tint: 'mint' }), aloft([[-.36, TOP, -2.6, 80]]))
})
// #endregion
