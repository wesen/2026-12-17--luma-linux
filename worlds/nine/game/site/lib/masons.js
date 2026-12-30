// The masons: machines that build, and that nobody has ever told to stop. They have no head and no front. A slab or a drum hangs between legs whose knees stand higher than the rest, and an arm carries the head that prints.
// They walk along the grid of the building, they stand still while they print, and all their lights are white. Where a mason is, and which brick it holds, follows from the time (stride.js): nobody works out a brick that nobody sees.
//   mason({ kind, size, seed, way, with })      one mason with a small wall of its own, as a part for any place: it lays the wall, takes it away, and begins again (alone)
//   wander(world, { points, … })                 a wall that goes through a district: one mason lays bricks at its front, another one takes them away at its back
//   gatecrew(), peoplecrew()                     one as large as a house that prints the gate of a lift, and a drum that prints people, one after the other
//   husk({ kind })                               one that stands still for good
//   masonsOf(world)                              all of them that belong to a world, for whoever fills it with life (world-life.js)
// The kinds: slab (six legs, 3.7 meters high), drum (four legs, 6 meters: it stands over what it prints), span (eight legs, as large as a house), pup (four legs, as large as a dog).
import { part, asks, random, live, aloft, arrangement, identity } from './core.js'
import { orb } from './shapes.js'
import { Heap } from './heap.js'
import { poured, puppet } from './giants.js'
import { strider, loop, bent, put, seenFrom, stand, within } from './stride.js'
import { hold, lerp, soft, TAU } from './earth.js'
import { bare, COLD, figure, figureHeap, pylonlayer } from './misprints.js'
import * as kit from './kit.js'

const sin = d => Math.sin(d / 360 * TAU), cos = d => Math.cos(d / 360 * TAU), copy = (from, to) => { for (let k = 0; k < 16; k++) to[k] = from[k]; return to }, wrap = (a, n) => ((a % n) + n) % n
const nowhere = out => put(out, 0, -900, 0, 0, 1, 0, 0, 0, 1, .01), upright = (out, [x, y, z], k = 1) => put(out, x, y, z, 0, 1, 0, 0, 0, 1, k)
export const BRICK = [.5, .4, .3]          // how long, high and deep a brick is, in meters

// ---------------------------------------------------------------- pieces

// #region pieces
// A thigh and a shin run along y, and the outside of the knee is at +z. k: how thick everything is. broom: one shin has been replaced, by somebody who had no other.
const thigh = (a, k) => { const h = new Heap(), r = .15 * k
  h.lathe('dark', [-.14 * k, 0, 0], [1, 0, 0], [[0, 0], [0, r], [.28 * k, r], [.28 * k, 0]], 12); for (const x of [-.075, .075]) h.beam('steel', [x * k, .02, 0], [x * k, a, 0], .035 * k, .19 * k, [0, 0, 1]); for (const q of [.2, .5, .8]) h.box('dark', [-.07 * k, q * a - .03 * k, -.06 * k], [.07 * k, q * a + .03 * k, .06 * k])
  h.pipe('dark', [[0, .1 * a, -.13 * k], [0, .6 * a, -.15 * k]], .045 * k, 6); h.pipe('worn', [[0, .6 * a, -.15 * k], [0, .93 * a, -.12 * k]], .02 * k, 5); h.pipe('black', [[.12 * k, .02 * a, .06 * k], [.15 * k, .3 * a, .2 * k], [.14 * k, .72 * a, .2 * k], [.1 * k, a, .05 * k]], .014 * k, 4, false)
  h.lathe('dark', [-.13 * k, a, 0], [1, 0, 0], [[0, 0], [0, .13 * k], [.26 * k, .13 * k], [.26 * k, 0]], 12); h.lathe('worn', [-.15 * k, a, 0], [1, 0, 0], [[0, 0], [0, .05 * k], [.3 * k, .05 * k], [.3 * k, 0]], 7); return h.made('thigh') }
const shin = (b, k, { broom = false, rag = false } = {}) => { const h = new Heap()
  if (broom) { h.pipe('wood', [[0, 0, 0], [.02, .6 * b, .01], [0, b - .32 * k, 0]], .035 * k, 6); h.box('wood', [-.17 * k, b - .36 * k, -.05 * k], [.17 * k, b - .27 * k, .05 * k]); for (let i = 0; i < 26; i++) h.beam('cloth', [(i % 13 - 6) * .024 * k, b - .27 * k, (i < 13 ? -1 : 1) * .02 * k], [(i % 13 - 6) * .032 * k, b, (i < 13 ? -1 : 1) * .035 * k], .012 * k); h.pipe('worn', [[-.05 * k, .1, 0], [.05 * k, .14, .04 * k], [-.05 * k, .18, 0], [.05 * k, .22, .04 * k]], .01 * k, 4) } else {
    h.pipe('steel', [[0, -.1 * k, 0], [0, .12 * b, 0], [0, .55 * b, 0], [0, b, 0]], [.09 * k, .12 * k, .075 * k, .045 * k], 4); h.pipe('dark', [[0, .06 * b, .13 * k], [0, .42 * b, .11 * k]], .034 * k, 5); h.pipe('worn', [[0, .42 * b, .11 * k], [0, .6 * b, .08 * k]], .016 * k, 5)
    h.lathe('dark', [0, .53 * b, 0], [0, 1, 0], [[0, .05 * k], [0, .11 * k], [.08 * k, .11 * k], [.08 * k, .05 * k]], 8); for (const [y, l] of [[.80, .05], [.88, .05]]) h.lathe('print', [0, y * b, 0], [0, 1, 0], [[0, .072 * k], [l * k * 1.6, .070 * k]], 6); h.pipe('black', [[.05 * k, .02 * b, .05 * k], [.12 * k, .2 * b, .04 * k], [.09 * k, .5 * b, .03 * k]], .012 * k, 4, false) }
  if (rag) { for (let i = 0; i < 4; i++) h.lathe('cloth', [0, b * .66 + i * .055 * k, 0], [.12 * (i % 2 ? 1 : -1), 1, .1], [[0, .09 * k], [.03 * k, .12 * k], [.07 * k, .085 * k]], 9); h.at({ at: [.09 * k, b * .67, .02], turn: 30 }, h => { h.quad('cloth', [0, 0, 0], [.09 * k, -.02, 0], [.13 * k, .30 * k, 0], [.02 * k, .27 * k, .01]); h.quad('cloth', [.02 * k, .27 * k, .01], [.13 * k, .30 * k, 0], [.09 * k, -.02, 0], [0, 0, 0]) }) }
  return h.made('shin') }
const foot = (k, high, felt = false) => { const h = new Heap(); h.lathe(felt ? 'cloth' : 'dark', [0, -high, 0], [0, 1, 0], felt ? [[0, .2 * k], [.05 * k, .3 * k], [.17 * k, .25 * k], [.3 * k, .1 * k], [.34 * k, .07 * k]] : [[0, .25 * k], [.05 * k, .27 * k], [.09 * k, .16 * k], [high, .1 * k], [high + .06 * k, 0]], 10); if (felt) for (const y of [.12, .2]) h.lathe('worn', [0, y * k - high, 0], [0, 1, 0], [[0, .27 * k], [.012 * k, .27 * k]], 10); return h.made('foot') }
// An arm: two pieces along y, as the legs. The head of an arm hangs straight down, with its tip at height 0. mitt: somebody has put a glove on it.
const upper = (a, k) => { const h = new Heap(); h.lathe('dark', [-.12 * k, 0, 0], [1, 0, 0], [[0, 0], [0, .14 * k], [.24 * k, .14 * k], [.24 * k, 0]], 12); h.truss('steel', [-.07 * k, .04, -.07 * k], [-.07 * k, a, -.05 * k], .13 * k, 6, { thick: .028 * k, web: .018 * k, up: [0, 0, 1] }); h.truss('steel', [.07 * k, .04, -.07 * k], [.07 * k, a, -.05 * k], .13 * k, 6, { thick: .028 * k, web: .018 * k, up: [0, 0, 1] }); h.pipe('black', [[0, 0, .02], [.02, .3 * a, .15 * k], [0, .7 * a, .17 * k], [0, a, .1 * k]], .034 * k, 6, false); return h.made('upper') }
const fore = (b, k) => { const h = new Heap(); h.lathe('dark', [-.1 * k, 0, 0], [1, 0, 0], [[0, 0], [0, .11 * k], [.2 * k, .11 * k], [.2 * k, 0]], 12); h.pipe('steel', [[0, -.14 * k, 0], [0, .1 * b, 0], [0, b, 0]], [.06 * k, .08 * k, .04 * k], 4); h.pipe('black', [[0, 0, .1 * k], [.03 * k, .35 * b, .15 * k], [0, .9 * b, .1 * k], [0, b, .02]], .03 * k, 6, false); return h.made('fore') }
const HEAD = .66
const printhead = (k, mitt = false) => { const h = new Heap(), n = HEAD * k
  if (mitt) { h.at({ at: [0, n, 0], tilt: 180 }, h => { h.lathe('cloth', [0, 0, 0], [0, 1, 0], [[0, .06 * k], [.02 * k, .11 * k], [.14 * k, .10 * k], [.17 * k, .13 * k], [.36 * k, .14 * k], [.40 * k, 0]], 9); for (let i = 0; i < 4; i++) h.pipe('cloth', [[(i - 1.5) * .07 * k, .34 * k, 0], [(i - 1.5) * .085 * k, .5 * k, .02 * k], [(i - 1.5) * .08 * k, .60 * k - .03 * k * Math.abs(i - 1.4), .05 * k]], [.036 * k, .034 * k, .026 * k], 6); h.pipe('cloth', [[.1 * k, .2 * k, 0], [.2 * k, .32 * k, .02 * k], [.21 * k, .42 * k, .03 * k]], [.04 * k, .036 * k, .028 * k], 6) }); return h.made('mitt') }
  h.box('pale', [-.17 * k, .26 * k, -.15 * k], [.17 * k, .55 * k, .15 * k]); h.box('dark', [-.2 * k, .5 * k, -.1 * k], [.2 * k, .58 * k, .1 * k]); h.pipe('dark', [[0, .55 * k, 0], [0, n, 0]], .05 * k, 6); h.lathe('dark', [0, .26 * k, 0], [0, -1, 0], [[0, .13 * k], [.05 * k, .13 * k], [.18 * k, .05 * k], [.26 * k, .032 * k], [.26 * k, 0]], 10); for (const x of [-1, 1]) { h.pipe('steel', [[x * .15 * k, .3 * k, 0], [x * .19 * k, .16 * k, 0], [x * .15 * k, .06 * k, 0]], .014 * k, 4); h.pipe('black', [[x * .1 * k, .55 * k, .05 * k], [x * .24 * k, .7 * k, .08 * k], [x * .05 * k, n + .12 * k, .04 * k]], .012 * k, 4, false) } h.stripes('print', [-.17 * k, .28 * k, .153 * k], [1, 0, 0], [0, 1, 0], .34 * k, .05 * k, .08 * k); return h.made('printhead') }
const lamp = size => part('lamp').shape(orb({ size, detail: 1 })).tint('sun').shade('sun').glow(1)
// A brick, or a whole column of them, laid by a machine: every one sits a little beside the one below it.
const bricks = (n, seed, [l, high, d] = BRICK) => { const h = new Heap(), rng = random('brick' + seed); for (let j = 0; j < n; j++) h.at({ at: [rng(-.012, .012), j * high, rng(-.014, .014)], turn: rng(-1.4, 1.4) }, h => { const g = .012; h.box('stone', [-l / 2 + g, 0, -d / 2], [l / 2 - g, high - .015, d / 2]); h.box('stain', [-l / 2, high - .015, -d / 2 + .02], [l / 2, high, d / 2 - .02], 'ud') }); return h.made('bricks', { stone: { grain: .6 } }) }
// #endregion

// #region bodies
// Loops of cable that hang below a body, from one side to the other.
const loops = (h, rng, n, y, wide, long, deep, r = .018) => { for (let i = 0; i < n; i++) { const x0 = rng(-wide, wide), z0 = rng(-long, long), x1 = rng(-wide, wide), z1 = z0 + rng(-.6, .6), d = rng(.4, 1) * deep; h.pipe(i % 3 ? 'black' : 'dark', [0, .2, .5, .8, 1].map(t => [lerp(x0, x1, t), y - d * 4 * t * (1 - t), lerp(z0, z1, t)]), r * rng(.7, 1.5), 4, false) } }
const KINDS = {
  // Six legs. A slab of concrete that seems much too heavy for them, a tank, and a funnel with the mortar.
  slab: {
    hips: [[-.86, 2.6, 1.05], [-.92, 2.6, 0], [-.86, 2.6, -1.05], [.86, 2.6, -1.05], [.92, 2.6, 0], [.86, 2.6, 1.05]], feet: [[-2.35, 1.9], [-2.75, 0], [-2.35, -1.9], [2.35, -1.9], [2.75, 0], [2.35, 1.9]], bones: [2.0, 3.65], k: 1, ankle: .16, lift: .55, stride: 1, most: 5.4, arm: { at: [0, 2.62, 1.36], bones: [1.75, 1.95], k: 1 }, ahead: 2.9, wide: 5, top: 3.7,
    lamps: [[-.62, 2.34, 1.44, .17], [.62, 2.34, 1.44, .17], [0, 3.62, -1.18, .2]], crusts: [[-.5, 3.02, .1, 20, .8], [.45, 3.02, -.35, 80, .6], [.2, 2.2, -.9, 0, .5]],
    body(h, rng, { seven, bucket, kettle, bell, number }) {
      const y = 2.6; for (const x of [-.62, .62]) h.girder('steel', [x, y, -1.4], [x, y, 1.4], .16, .26); for (const z of [-1.05, 0, 1.05]) h.girder('steel', [-.95, y, z], [.95, y, z], .14, .22); h.box('dark', [-.5, y - .36, -.95], [.5, y - .12, .85]); h.box('black', [-.3, y - .4, -.7], [.3, y - .36, .3]); for (let i = 0; i < 5; i++) h.box('steel', [-.52, y - .37, -.8 + .36 * i], [.52, y - .33, -.74 + .36 * i])
      h.box('stone', [-.92, y + .14, -1.5], [.92, y + .44, 1.5]); h.box('stone', [.55, y + .1, 1.5], [.92, y + .36, 1.62]); h.stripes('print', [-.9, y + .16, 1.503], [1, 0, 0], [0, 1, 0], 1.3, .13, .26); h.digits('print', seven ? '7' : number, [.925, y + .19, .5], [0, 0, -1], [0, 1, 0], seven ? .24 : .2); h.digits('print', number, [-.925, y + .19, -.5], [0, 0, 1], [0, 1, 0], .2)
      h.lathe('plate', [-.8, y + .82, -.95], [1, 0, 0], [[0, 0], [.04, .22], [.14, .33], [1.46, .33], [1.56, .22], [1.6, 0]], 14); for (const x of [-.45, .45]) { h.lathe('dark', [x, y + .82, -.95], [1, 0, 0], [[0, .345], [.06, .345]], 14); h.box('dark', [x - .04, y + .44, -1.2], [x + .1, y + .6, -.7]) } h.pipe('dark', [[.3, y + 1.12, -.95], [.3, y + 1.28, -.95], [.3, y + 1.3, -.7], [.42, y + .5, -.45]], .035, 5)
      if (kettle) { h.lathe('worn', [0, y + .46, .75], [0, 1, 0], [[0, .3], [.12, .42], [.3, .4], [.46, .22], [.5, .2], [.5, .06], [.58, .05], [.6, 0]], 14); h.pipe('worn', [[0, y + .62, 1.12], [0, y + .74, 1.32], [0, y + .96, 1.42]], [.09, .06, .045], 7); h.pipe('dark', [[-.32, y + .86, .75], [-.3, y + 1.2, .75], [0, y + 1.32, .75], [.3, y + 1.2, .75], [.32, y + .86, .75]], .022, 5) } else { const f = (w0, y0, w1, y1, kind, out) => { for (const [a, b] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) { const P = [[a[0] * w0, y0, .72 + a[1] * w0], [b[0] * w0, y0, .72 + b[1] * w0], [b[0] * w1, y1, .72 + b[1] * w1], [a[0] * w1, y1, .72 + a[1] * w1]]; out ? h.quad(kind, ...P) : h.quad(kind, ...P.reverse()) } }; f(.14, y + .44, .56, y + 1.02, 'plate', true); f(.12, y + .5, .53, y + 1.02, 'black', false); f(.56, y + 1.02, .59, y + 1.1, 'steel', true); h.box('stone', [-.42, y + .9, .3], [.42, y + .93, 1.14], 'dlrfb') }
      if (bucket) { h.lathe('worn', [.55, y + .44, -.3], [0, 1, 0], [[0, 0], [0, .15], [.32, .19], [.33, .2], [.33, .18], [.06, .14], [.06, 0]], 12); h.pipe('dark', [[.36, y + .76, -.3], [.40, y + 1.0, -.2], [.7, y + 1.0, -.2], [.74, y + .76, -.3]], .012, 4) } else for (let i = 0; i < 3; i++) h.at({ at: [.46, y + .44 + .16 * i, -.22], turn: rng(-9, 9) }, h => h.box('stone', [-.25, 0, -.11], [.25, .15, .11]))
      h.lathe('black', [-.42, y + .46, -.15], [0, 1, 0], [[0, .3], [.06, .33], [.12, .3], [.18, .33], [.24, .29], [.24, .12], [0, .12]], 14); h.pipe('black', [[-.14, y + .6, -.1], [0, y + .56, .1], [-.02, y + .52, .5]], .045, 6); h.pipe('black', [[0, y + .5, 1.3], [0, y + .34, 1.62], [0, y + .12, 1.5]], .05, 6)
      h.pipe('dark', [[-.78, y + .44, -1.3], [-.78, y + 1.5, -1.3]], .014, 4); h.pipe('steel', [[0, y + .44, -1.36], [0, y + .9, -1.32], [0, y + .95, -1.2]], .02, 5); h.box('dark', [-.06, y + .9, -1.24], [.06, y + 1.02, -1.12]); if (bell) { h.pipe('steel', [[.95, y + .3, 1.1], [1.12, y + .34, 1.1]], .012, 4); h.lathe('worn', [1.1, y + .3, 1.1], [0, -1, 0], [[0, 0], [.01, .03], [.07, .05], [.12, .09], [.13, .09], [.1, 0]], 10) }
      for (const x of [-.62, .62]) { h.box('dark', [x - .09, y - .34, 1.24], [x + .09, y - .16, 1.4]); } h.box('dark', [-.2, y - .16, 1.2], [.2, y + .12, 1.44]); loops(h, rng, 9, y - .3, .6, .9, .55)
    },
  },
  // Four legs. A drum in a ring: it stands over what it prints, and its head comes down out of its belly.
  drum: {
    hips: [[-.95, 5.2, .95], [-.95, 5.2, -.95], [.95, 5.2, -.95], [.95, 5.2, .95]], feet: [[-2.7, 2.7], [-2.7, -2.7], [2.7, -2.7], [2.7, 2.7]], bones: [3.0, 5.4], k: 1.25, ankle: .2, lift: .8, stride: 1.6, most: 8.2, pole: { at: [0, 4.0, 0], high: 2.4, k: 1.1 }, ahead: 0, wide: 7, top: 6.4,
    lamps: [[-.5, 3.94, .96, .2], [.5, 3.94, -.96, .2], [0, 6.78, 0, .24]], crusts: [[.5, 5.36, .75, 30, .7], [-.7, 5.36, -.5, 150, .9]],
    body(h, rng, { number }) {
      const y = 5.2; for (const s of [-1, 1]) { h.girder('steel', [-1.1, y, s * .95], [1.1, y, s * .95], .2, .3); h.girder('steel', [s * .95, y, -1.1], [s * .95, y, 1.1], .2, .3) } h.lathe('plate', [0, y - 1.25, 0], [0, 1, 0], [[0, 0], [0, .55], [.22, .82], [.3, .84], [2.1, .84], [2.2, .8]], 20); for (const q of [.35, 1.05, 1.95]) h.lathe('dark', [0, y - 1.25 + q, 0], [0, 1, 0], [[0, .85], [0, .89], [.09, .89], [.09, .85]], 20)
      h.lathe('plate', [0, y + .95, 0], [0, 1, 0], [[0, .8], [.42, .5], [.46, .5], [.46, .3], [.5, .3], [.62, .16], [.62, 0]], 20); h.lathe('stone', [0, y + .8, 0], [0, 1, 0], [[0, .96], [.12, .96], [.16, .84]], 20); for (let i = 0; i < 8; i++) { const a = 45 * i + 22; h.beam('dark', [.86 * sin(a), y - .9, .86 * cos(a)], [.86 * sin(a), y + .8, .86 * cos(a)], .06, .05, [sin(a), 0, cos(a)]) }
      h.digits('print', number, [0, y + .28, .855], [1, 0, 0], [0, 1, 0], .4, true); h.lathe('dark', [0, y - 1.25, 0], [0, -1, 0], [[-.02, .4], [.1, .4], [.16, .3], [.3, .3], [.3, 0]], 12); for (const s of [-1, 1]) { h.pipe('dark', [[s * .3, y + 1.4, .1], [s * .7, y + 1.5, .2], [s * 1.02, y + 1, .3], [s * 1.02, y + .1, .3]], .05, 6); h.box('pale', [s > 0 ? .9 : -1.35, y + .15, -.45], [s > 0 ? 1.35 : -.9, y + .8, .3]) } h.pipe('steel', [[0, y + 1.5, 0], [0, y + 1.5 - .1, 0]], .05, 5)
      for (const s of [-1, 1]) h.box('dark', [s * .5 - .1, y - 1.2, s * -.9 - .1], [s * .5 + .1, y - 1.0, s * -.9 + .1].map((v, i) => i === 2 ? s * -.9 + .1 : v)); loops(h, rng, 8, y - .1, 1.0, 1.0, .9, .024)
    },
  },
  // Eight legs, as large as a house. A bridge: a carriage goes along it, below, with the head on cables. On its back stand tanks, boxes and a gangway for nobody.
  span: {
    hips: [-6.2, -4.4, 4.4, 6.2].flatMap(x => [[x, 8.2, 1.5], [x, 8.2, -1.5]]), feet: [-8.6, -4.4, 4.4, 8.6].flatMap(x => [[x, 4.8 - (Math.abs(x) > 5 ? .8 : 0)], [x, -4.8 + (Math.abs(x) > 5 ? .8 : 0)]]), bones: [4.4, 8.3], k: 2, ankle: .3, lift: 1.1, stride: 2, most: 12.5, pole: { at: [0, 7.4, 0], high: 4, k: 1.8, runs: 5.4 }, ahead: 0, wide: 14, top: 11,
    lamps: [[-6.9, 7.38, 1.42, .36], [6.9, 7.38, -1.42, .36], [-2.2, 11.6, 0, .34], [6.9, 7.38, 1.42, .36]], crusts: [[-3, 10.3, .8, 10, 1.9], [1.8, 9.9, -.9, 60, 1.5], [4.9, 9.9, .7, 200, 1.7], [0, 7.4, 1.6, 0, 1.2]],
    body(h, rng, { number }) {
      const y = 8.2, L = 7; for (const z of [-1.5, 1.5]) h.truss('steel', [-L, y - .8, z], [L, y - .8, z], 1.7, 10, { thick: .24, web: .13 }); for (let i = 0; i <= 10; i++) { const x = -L + 1.4 * i; h.beam('steel', [x, y - .8, -1.5], [x, y - .8, 1.5], .16); h.beam('steel', [x, y + .9, -1.5], [x, y + .9, 1.5], .16); if (i < 10) h.beam('steel', [x, y + .9, i % 2 ? -1.5 : 1.5], [x + 1.4, y + .9, i % 2 ? 1.5 : -1.5], .09) } h.box('stone', [-L - .2, y + .98, -1.8], [L + .2, y + 1.4, 1.8]); h.stripes('print', [-L, y + 1.02, 1.803], [1, 0, 0], [0, 1, 0], 5, .34, .6); h.digits('print number', number, [3.2, y - .5, 1.66], [1, 0, 0], [0, 1, 0], 1.0, true); h.box('plate', [1.2, y - .7, 1.56], [5.2, y + .75, 1.62])
      for (const [x, r, l] of [[-5.4, .62, 1.7], [-3.5, .62, 2.1]]) h.lathe('plate', [x, y + 1.4, 0], [0, 1, 0], [[0, 0], [0, r], [l, r], [l + .22, r * .6], [l + .26, 0]], 16); h.lathe('plate', [-.4, y + 2.2, -.4], [1, 0, 0], [[0, 0], [.1, .5], [.3, .72], [2.9, .72], [3.1, .5], [3.2, 0]], 16); h.box('pale', [3.6, y + 1.4, -1.4], [6.4, y + 3.3, .6]); h.box('black', [4.0, y + 1.9, .6], [5.0, y + 2.9, .61]); for (let i = 0; i < 6; i++) h.box('dark', [4.0, y + 1.94 + i * .16, .6], [5.0, y + 1.98 + i * .16, .66]); h.box('dark', [5.4, y + 1.4, .6], [6.2, y + 3.1, .66])
      for (const z of [1.72]) { for (let i = 0; i <= 9; i++) h.beam('steel', [-L + i * 1.55, y + 1.4, z], [-L + i * 1.55, y + 2.5, z], .05); for (const q of [2.5, 1.95]) h.beam('steel', [-L, y + q, z], [L, y + q, z], .045) } h.pipe('dark', [[-2.2, y + 1.4, 0], [-2.2, y + 3.2, 0]], .06, 5); h.pipe('dark', [[-4.7, y + 2.6, .4], [-4.45, y + 2.9, .6], [-4.2, y + 2.6, .4]], .09, 6); h.pipe('dark', [[-2.8, y + 2.4, .3], [-1.8, y + 3.0, .6], [-.6, y + 2.6, .1]], .1, 6)
      for (const x of [-5.6, 5.6]) h.beam('dark', [x, y - .95, 0], [-x, y - .95, 0], .3, .2); for (const [x, z] of [[-6.9, 1.3], [6.9, -1.3], [6.9, 1.3]]) h.box('dark', [x - .16, y - .74, z - .16], [x + .16, y - .5, z + .16]); loops(h, rng, 22, y - .8, 6, 1.4, 1.7, .04)
    },
  },
  // Four legs, as large as a dog. It carries bricks to where they are needed.
  pup: {
    hips: [[-.24, .62, .26], [-.24, .62, -.26], [.24, .62, -.26], [.24, .62, .26]], feet: [[-.46, .46], [-.46, -.46], [.46, -.46], [.46, .46]], bones: [.42, .72], k: .32, ankle: .05, lift: .16, stride: .7, most: 1.1, ahead: 0, wide: 1.4, top: 1,
    lamps: [[-.14, .645, .47, .075], [.14, .645, .47, .075]], crusts: [[.1, .78, -.1, 0, .3]],
    body(h, rng, { load = true, number }) { const y = .62; h.box('plate', [-.24, y - .08, -.4], [.24, y + .1, .4]); h.box('dark', [-.19, y - .14, -.3], [.19, y - .08, .3]); h.box('dark', [-.27, y + .1, -.36], [.27, y + .13, .36]); for (const x of [-.26, .26]) h.beam('steel', [x, y + .22, -.36], [x, y + .22, .36], .02); for (const x of [-.26, .26]) for (const z of [-.34, .34]) h.beam('steel', [x, y + .13, z], [x, y + .22, z], .02); for (const x of [-.14, .14]) h.box('dark', [x - .045, y - .02, .4], [x + .045, y + .07, .45]); h.digits('print', number, [.242, y - .04, .16], [0, 0, -1], [0, 1, 0], .1); if (load) h.at({ at: [0, y + .13, 0], turn: 90 + rng(-4, 4) }, h => h.box('stone', [-.25, 0, -.15], [.25, .24, .15])); h.pipe('black', [[-.1, y - .1, -.3], [0, y - .24, -.05], [.08, y - .1, .28]], .012, 4, false); h.pipe('dark', [[.2, y + .1, -.38], [.2, y + .5, -.42]], .007, 3) },
  },
}
// #endregion

// ---------------------------------------------------------------- a body in pieces

// #region anatomy
// The pieces of one mason, for puppet() or alone(). run.at: where the body stands, from strider(). work(run): what the head does, { at: [x, y, z] in the world, brick: how much of the brick at its tip is there (0…1), lies: null or [x, y, z] }.
// extra: what belongs to this one and to no other: { rag, bucket, seven, broom, glove, bell, kettle, felt, drags }, and sick: how much has grown on it.
export function piecesOf(kind, { seed = 7, extra = {}, sick = 0, work = () => null, breath = 1 } = {}) {
  const K = KINDS[kind], { hips, bones: [a, b], k, ankle } = K, number = String(101 + seed * 37 % 899), own = Object.keys(extra).filter(q => ['seven', 'bucket', 'kettle', 'bell'].includes(q) && extra[q]), name = ['mason', kind, seed % 3, ...own].join(' '), list = []
  // The body. It hangs in its legs, and moves a little when they do. When the arm reaches far, it leans.
  const frame = identity(), bodied = (run, out) => { const { at, t } = run, go = 1 - (at.still ?? 0), q = TAU * (at.gone ?? 0) / K.stride; put(out, .012 * k * Math.sin(.7 * t + seed), .018 * k * Math.sin(.9 * t + seed) * breath + .03 * k * go * Math.sin(2 * q), 0, .010 * Math.sin(.8 * t) + .018 * go * Math.sin(q) + (run.lean?.[0] ?? 0), 1, .008 * Math.sin(.63 * t + 1) + (run.lean?.[1] ?? 0), 0, 0, 1); return copy(out, frame) }
  list.push({ part: poured(name + ' body', { slab: 5200, drum: 4200, span: 7600, pup: 700 }[kind], () => { const h = new Heap(), rng = random('mason' + seed % 3); K.body(h, rng, { ...extra, number }); return h.made('body', { plate: { grain: 1.6 }, stone: { grain: .7 }, 'print number': { glow: .3 } }) }), i: 0, place: bodied })
  const on = ([x, y, z], out, turn = 0, size = 1) => { put(LOCAL, x, y, z, 0, 1, 0, sin(turn), 0, cos(turn), size); return times(frame, LOCAL, out) }
  K.lamps.forEach(([x, y, z, size], i) => list.push({ part: lampOf(size), i, place: (run, out) => run.dead ? nowhere(out) : on([x, y, z], out) }))
  // The legs. A leg with a rag is lifted higher, and one that drags is not lifted at all.
  const legs = k => [poured(`mason ${kind} thigh`, 420, () => thigh(a, k)), poured(`mason ${kind} shin`, 380, () => shin(b, k)), poured(`mason ${kind} foot`, 160, () => foot(k, ankle))], [T, S, F] = legs(k), special = { broom: extra.broom && poured(`mason ${kind} broom shin`, 700, () => shin(b, k, { broom: true })), rag: extra.rag && poured(`mason ${kind} rag shin`, 700, () => shin(b, k, { rag: true })), felt: extra.felt && poured(`mason ${kind} felt foot`, 300, () => foot(k, ankle, true)) }
  hips.forEach((hip, i) => {
    const t = identity(), s = identity(), p = [0, 0, 0], q = [0, 0, 0], l = Math.hypot(hip[0], .35 * hip[2]) || 1, side = kind === 'span' ? [.25 * Math.sign(hip[0]), 1.3, Math.sign(hip[2])] : [hip[0] / l, 1.5, .35 * hip[2] / l]
    list.push({ part: T, i, place(run, out) { const f = run.at.feet[i], up = (extra.rag && i === 5 ? .5 * k * f.air : 0) + (run.raise?.[i] ?? 0); seenFrom(run.root, f.x, f.y + (ankle + up) * run.size, f.z, p); if (run.reach?.[i]) for (let c = 0; c < 3; c++) p[c] += run.reach[i][c]; seenFrom0(frame, hip, q); bent(q, p[0], p[1], p[2], a, b, side, t, s); copy(t, out) } })
    list.push({ part: i === 5 && special.rag || i === 4 && special.broom || S, i, place: (_, out) => copy(s, out) }); if (!(i === 4 && special.broom)) list.push({ part: special.felt || F, i, only: 'near', place(run, out) { const f = run.at.feet[i], turn = f.turn - run.at.turn; put(out, p[0], p[1], p[2], 0, 1, 0, Math.sin(turn), 0, Math.cos(turn)) } })
    if (sick) list.push({ part: jointOf(k), i, only: 'near', place: (_, out) => put(out, s[12], s[13], s[14], s[0], s[1], s[2], s[4], s[5], s[6], .9 + .1 * Math.sin(i * 7)) })
  })
  // The head that prints: on an arm in front, or on a pole that comes down out of the belly. Without work it is drawn in.
  const tip = [0, 0, 0], A = K.arm, D = K.pole, find = run => { const w = run.job = work?.(run) ?? null; if (w) seenFrom(run.root, w.at[0], w.at[1], w.at[2], tip); else if (A) { tip[0] = A.at[0]; tip[1] = A.at[1] - .5 * A.k; tip[2] = A.at[2] + 1.25 * A.k } else if (D) { tip[0] = 0; tip[1] = D.at[1] - D.high * .5; tip[2] = 0 } return w }
  const head = K => poured(`mason head ${K}${extra.glove ? ' mitt' : ''}`, 620, () => printhead(K, extra.glove))
  if (A) { const t = identity(), s = identity(), n = HEAD * A.k, sh = [0, 0, 0]
    list.push({ part: poured(`mason ${kind} upper`, 420, () => upper(A.bones[0], A.k)), i: 0, place(run, out) { find(run); seenFrom0(frame, A.at, sh); bent(sh, tip[0], tip[1] + n, tip[2], ...A.bones, [0, 1, .15], t, s); tip[0] = s[12] + s[4] * A.bones[1]; tip[1] = s[13] + s[5] * A.bones[1] - n; tip[2] = s[14] + s[6] * A.bones[1]; copy(t, out) } }, { part: poured(`mason ${kind} fore`, 260, () => fore(A.bones[1], A.k)), i: 0, place: (_, out) => copy(s, out) }, { part: head(A.k), i: 0, place: (_, out) => upright(out, tip) }, { part: lampOf(.12 * A.k), i: 9, place: (run, out) => run.dead ? nowhere(out) : upright(out, [tip[0] + .22 * A.k, tip[1] + .32 * A.k, tip[2]]) }) }
  if (D) { list.push({ part: poured(`mason ${kind} pole`, 200, () => { const h = new Heap(); h.pipe('steel', [[0, HEAD * D.k, 0], [0, 1 + HEAD * D.k, 0]], .07 * D.k, 8); return h.made('pole') }), i: 0, place(run, out) { find(run); tip[0] = hold(tip[0], -(D.runs ?? .9), D.runs ?? .9); tip[2] = hold(tip[2], -.9, .9); put(out, tip[0], tip[1], tip[2], 0, 1, 0, 0, 0, 1); const long = D.at[1] - tip[1] - HEAD * D.k; out[13] = tip[1] + HEAD * D.k * (1 - long); for (const c of [4, 5, 6]) out[c] *= long } }, { part: head(D.k), i: 0, place: (_, out) => upright(out, tip) }, { part: lampOf(.13 * D.k), i: 9, place: (run, out) => run.dead ? nowhere(out) : upright(out, [tip[0] + .24 * D.k, tip[1] + .34 * D.k, tip[2]]) }); if (D.runs) list.push({ part: poured(`mason ${kind} carriage`, 200, () => { const h = new Heap(); h.box('dark', [-.7, 0, -.9], [.7, .35, .9]); h.box('pale', [-.4, -.5, -.4], [.4, 0, .4]); for (const x of [-.5, .5]) h.lathe('worn', [x, .36, -.7], [0, 0, 1], [[0, .16], [1.4, .16]], 8); return h.made('carriage') }), i: 0, place: (_, out) => upright(out, [tip[0], D.at[1] - .5, tip[2] * .2]) }) }
  // The brick at its tip: it grows while the head goes over it.
  if (A || D) list.push({ part: brickOf(), i: 0, place(run, out) { const w = run.job; if (!w?.brick) return nowhere(out); const [x, y, z] = w.lies; put(WORLD, x, y, z, 0, 1, 0, Math.sin(w.turn ?? 0), 0, Math.cos(w.turn ?? 0), w.size ?? 1); within(run.root, WORLD, out); if (w.brick < 1) for (const c of [4, 5, 6]) out[c] *= Math.max(.02, w.brick); return out } })
  if (sick) K.crusts.slice(0, Math.ceil(sick * K.crusts.length)).forEach(([x, y, z, turn, wide], i) => list.push({ part: crustOf(), i, place: (run, out) => on([x, y, z], out, turn, wide / 1.4) }))
  return list
}
const LOCAL = identity(), WORLD = identity(), times = (m, w, out) => { for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) out[4 * c + r] = m[r] * w[4 * c] + m[4 + r] * w[4 * c + 1] + m[8 + r] * w[4 * c + 2] + (c === 3 ? m[12 + r] : 0); out[3] = out[7] = out[11] = 0; out[15] = 1; return out }
const seenFrom0 = (m, [x, y, z], out) => { for (let r = 0; r < 3; r++) out[r] = m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]; return out }
const lamps = new Map(), lampOf = size => { const key = size.toFixed(3); if (!lamps.has(key)) lamps.set(key, lamp(size)); return lamps.get(key) }
const brickOf = () => poured('mason brick', 24, () => bricks(1, 3)), columnOf = n => poured('mason column ' + n, 96, () => bricks(4, 11 + n))
// What has begun to grow on some of them: violet, in the seams of the joints and on the slab.
const jointOf = k => poured('mason joint ' + k, 160, () => { const h = new Heap(); h.lathe('sick', [0, .1 * k, 0], [0, 1, 0], [[0, .13 * k], [.02 * k, .2 * k], [.07 * k, .215 * k], [.12 * k, .19 * k], [.14 * k, .12 * k]], 9); for (let i = 0; i < 5; i++) h.lathe('sick', [.17 * k * sin(77 * i), .2 * k + .07 * k * (i % 3), .17 * k * cos(77 * i)], [sin(77 * i), .4, cos(77 * i)], [[-.05 * k, .05 * k], [0, .075 * k], [.03 * k, .05 * k], [.04 * k, 0]], 6); return h.made('joint', { sick: { marks: 'skin', tint: 'wine@4.75', shade: 'wine' } }) })
const crustOf = () => poured('mason crust', 1400, () => kit.crust({ wide: 1.4, plates: 10 }))
// #endregion

// #region alone
// A body in pieces in a scene of its own: nobody has to know where in the world that is. It is worked out for every picture that shows it.
export function alone(name, { size = 1, moment, pieces }) {
  const run = { t: 0, at: { x: 0, y: 0, z: 0, turn: 0, up: [0, 1, 0], feet: [], still: 1, gone: 0 }, root: identity(), size, awake: true, away: 0 }, list = pieces.map(q => ({ ...q, frame: identity() })); let odd = 1
  const pose = t => { run.t = t; moment(t, run); stand(run.root, run.at, size); for (const q of list) if (q.only === 'far') nowhere(q.frame); else q.place(run, q.frame) }, shown = list.map((q, i) => { const m = identity(); return { m, i: q.i ?? i, n: list.length, id: i, part: q.part, pose: () => times(run.root, q.frame, m) } }); pose(0); for (const s of shown) s.pose()
  return part(name).follow(live(({ t }) => { pose(t); odd = -odd; return [0, odd * 3e-6, 0] })).emit(part('pieces'), arrangement.from({ label: 'pieces', refs: [], roams: null, makes: [...new Set(list.map(q => q.part.name))], frames: () => shown }))
}
// #endregion

// ---------------------------------------------------------------- one that works alone

// #region mason
// There and back along x, so many meters, and it always looks the same way: whoever has legs on all sides does not have to turn around.
const shuttle = (long, turn = 0) => ({ long: 2 * long, at: (s, out) => { const q = wrap(s, 2 * long); out.x = (q < long ? q : 2 * long - q) - long / 2; out.z = 0; out.y = 0; out.turn = turn; return out } })
const smooth = t => { t = hold(t); return t * t * (3 - 2 * t) }
// Its wall has so many columns and courses. It lays them from the left to the right, one course after the other, and takes them away again, from the top. Then it begins anew.
// way: 'works', 'still' (it has stopped with a brick in the air), 'dry' (it is so slow that one has to wait to see it move), 'dances' (on two legs, with one hand held out to the side).
// with: 'rag', 'bucket', 'seven', 'broom', 'glove', 'bell', 'kettle', 'drags', 'felt', or several of them in a list. Whoever has a 7 on its side has nothing else that is different.
export const mason = asks('masons.mason', { kind: 'slab', size: 1, seed: 7, way: 'works', with: null, sick: 0, columns: 5, courses: 3, beat: 7 }, ({ kind, size, seed, way, with: more, sick, columns, courses, beat }) => {
  const K = KINDS[kind], extra = Object.fromEntries([more].flat().filter(Boolean).map(q => [q, true])), n = columns * courses, [bl, bh] = BRICK, x = i => (i - (columns - 1) / 2) * bl, reach = K.ahead * size, walk = Math.max(.01, (columns - 1) * bl)
  // Which brick is it at, after so many beats? Up to n it lays them, then it takes them away in the reverse order.
  const at = q => { const k = wrap(Math.floor(q), 2 * n), lays = k < n, i = lays ? k : 2 * n - 1 - k, j = Math.floor(i / columns), c = i % columns; return { lays, i, c: j % 2 ? columns - 1 - c : c, j } }, slow = way === 'still' ? 0 : way === 'dry' ? .03 : 1, from = way === 'still' ? n * .5 + .46 : 0
  // The body follows the head sideways, one step for each brick. It is no strider: its feet stand on a grid of their own, and every foot goes to its next place while the body does.
  const feet = K.feet.map(([a, b]) => [a * size, b * size]), stepOf = q => { const a = at(q), b = at(q + 1), u = smooth((wrap(q, 1) - .72) / .28); return lerp(x(a.c), x(b.c), u) * .72 }
  const moment = (t, run) => {
    const q = t / beat * slow + from + seed * .37, u = wrap(q, 1), bx = way === 'dances' ? 0 : stepOf(q), nx = way === 'dances' ? 0 : stepOf(Math.floor(q)), mx = way === 'dances' ? 0 : stepOf(Math.floor(q) + 1), { at: A } = run; A.x = bx; A.y = 0; A.z = 0; A.turn = 0; A.still = u < .72 ? 1 : 0; A.gone = bx; run.q = q
    if (!A.feet.length) A.feet = feet.map(() => ({ x: 0, y: 0, z: 0, turn: 0, air: 0, since: 1e3 })); feet.forEach(([a, b], i) => { const first = i % 2 ? .72 : .84, v = hold((u - first) / .15), e = smooth(v), f = A.feet[i], far = Math.abs(mx - nx) > .01, up = far ? Math.sin(Math.PI * v) : 0; f.x = lerp(nx, mx, e) + a; f.z = b; f.air = extra.drags && i === 2 ? 0 : up; f.y = K.lift * size * .6 * f.air; f.turn = 0 })
    if (way === 'dances') { const s = Math.sin(t * .4); run.lean = [.02 * s, -.20]; run.raise = [2.0, 0, 0, 0, 0, 1.6].map(v => v * (1 + .03 * s)); run.reach = [[.4, 0, 1.1], 0, 0, 0, 0, [-.3, 0, 1.3]] }
  }
  const work = run => {
    if (way === 'dances') { const s = Math.sin(run.t * .4); return { at: [-2.2 * size, (3.0 + .05 * s) * size, 2.2 * size], brick: 0 } } const { q } = run, u = wrap(q, 1), a = at(q), b = at(q + 1), P = (o, up = 0) => [x(o.c), o.j * bh + up, reach], A = P(a), B = P(b), high = .55, wide = bl * .42 * Math.sin(u * TAU * 4)
    if (way === 'dry') { const lift = 1.9 + .2 * Math.sin(run.t * .05); return { at: [.3 * size, lift * size + 1.2 * size, reach * .8], brick: 0 } } if (a.lays) { if (u < .66) return { at: [A[0] + wide, A[1] + bh * u / .66 + .02, reach], brick: u / .66, lies: A }; const v = smooth((u - .66) / .34); return { at: [lerp(A[0], B[0], v), lerp(A[1] + bh, B[1] + (b.lays ? 0 : bh), v) + high * Math.sin(Math.PI * v), reach], brick: 1, lies: A } }
    // It takes one: the head comes down, lifts it, and holds it over its own funnel.
    const top = A[1] + bh, home = [bx0(run) + .0, 2.6 * size + 1.35 * size, .9 * size]; if (u < .2) return { at: [A[0], top + .02, reach], brick: 1, lies: A }; const v = smooth((u - .2) / .4), w = smooth((u - .7) / .3), H = [lerp(A[0], home[0], v), lerp(top, home[1] + bh, v) + .4 * Math.sin(Math.PI * v), lerp(reach, home[2], v)], back = [lerp(home[0], B[0], w), lerp(home[1] + bh, B[1] + (b.lays ? 0 : bh), w), lerp(home[2], reach, w)]; return u < .66 ? { at: H, brick: 1, lies: [H[0], H[1] - bh, H[2]] } : { at: back, brick: 0 }
  }, bx0 = run => run.at.x
  const inWall = (run, i) => { const a = at(run.q), k = Math.floor(i / columns), c = i % columns, col = k % 2 ? columns - 1 - c : c; return i < a.i && way !== 'dances' ? [x(col), k * bh, reach] : null }
  const wall = way === 'dances' || !K.arm && !K.pole ? [] : Array.from({ length: n - 1 }, (_, i) => ({ part: brickOf(), i: i + 1, place(run, out) { const p = inWall(run, i); if (!p) return nowhere(out); put(WORLD, p[0], p[1], p[2], 0, 1, 0, .012 * Math.sin(i * 5), 0, 1); return within(run.root, WORLD, out) } }))
  return alone('mason', { size, moment, pieces: [...piecesOf(kind, { seed, extra, sick, work }), ...wall] })
})
// #endregion

// ---------------------------------------------------------------- those who walk through the world

// #region wander
// A wall that goes through a district, along a closed way. One mason walks backwards before it and lays bricks at its front, another one follows it and takes them away at its back. So it is always equally long, and nobody has ever seen it stand at the same place on the next day.
// points: the way, [x, z] in the world. columns: how long the wall is, courses: how high. beat: seconds for a brick. ground(x, z): how high the land is there.
export function wander(points, { columns = 30, courses = 4, beat = 6, step = 4, size = 1, seed = 1, ground = () => 0, soft: turns = 2.5, sick = 0 } = {}) {
  const K = KINDS.slab, [bl, bh] = BRICK.map(v => v * size), way = loop(points, { closer: .5, soft: turns * size }), n = Math.round(way.long / bl), gap = way.long / n, wait = courses * beat, D = K.ahead * size, spot = { x: 0, y: 0, z: 0, turn: 0 }, all = Array.from({ length: n }, (_, c) => { way.at((c + .5) * gap, spot); return [spot.x, ground(spot.x, spot.z), spot.z, spot.turn] }), column = c => all[wrap(c, n)]
  // A round has as many rests as there are columns. In a rest a whole column is laid at the front, and one is taken away at the back.
  const turned = { long: way.long, points: way.points, at: (s, out) => { way.at(s, out); out.turn += Math.PI; return out } }, share = { rests: Array.from({ length: n }, (_, i) => [i / n, wait]), slow: 99, speed: 2 * gap / step }, clock = t => { const q = t / (wait + step), c = Math.floor(q), u = (q - c) * (wait + step) / beat; return { c, j: Math.min(courses, Math.floor(u)), u: u - Math.floor(u), walks: u >= courses } }
  const steps = (way, behind) => strider({ way, feet: K.feet.map(([a, b]) => [a * size, b * size]), stride: K.stride * size, duty: .72, lift: K.lift * size, sway: .25, lean: .1, height: ground, most: K.most * size, hips: K.hips.map(h => h.map(v => v * size)), ...share, behind }), front = steps(turned, -(D + .5 * gap)), back = steps(way, columns * gap + D - .5 * gap), high = .5
  const lay = run => { const { c, j, u, walks } = clock(run.t), [x, y, z, turn] = column(c), s = Math.sin(turn), k = Math.cos(turn), at = (o, up) => [x + s * o, y + up, z + k * o]; if (walks) return { at: at(0, courses * bh + .25), brick: 0, size }; const v = smooth((u - .7) / .3), wide = .4 * bl * Math.sin(u * TAU * 4) * hold((.7 - u) * 9); return { at: at(wide, j * bh + bh * hold(u / .7) + .02 + high * .4 * Math.sin(Math.PI * v) + v * .02), brick: hold(u / .7), lies: at(0, j * bh), turn, size } }
  const take = run => { const { c, j, u, walks } = clock(run.t), [x, y, z, turn] = column(c - columns), s = Math.sin(turn), k = Math.cos(turn), top = (courses - j) * bh, lid = [run.at.x + s * .7 * size, run.at.y + 4.1 * size, run.at.z + k * .7 * size], from = [x, y + top, z]; if (walks) return { at: [x - s * .3, y + courses * bh + .4, z - k * .3], brick: 0 }; const mixed = (a, b, v) => a.map((q, i) => lerp(q, b[i], v) + (i === 1 ? .5 * Math.sin(Math.PI * v) : 0)); if (u < .2) return { at: from, brick: 1, lies: [x, y + top - bh, z], turn, size }; if (u < .62) { const p = mixed(from, lid, smooth((u - .2) / .42)); return { at: p, brick: 1, lies: [p[0], p[1] - bh, p[2]], turn, size } } return { at: mixed(lid, [x, y + top - bh, z], smooth((u - .62) / .38)), brick: 0 } }
  const moment = who => (t, run) => { run.t = t; who.at(t, run.at.feet ? run.at : (run.at = who.fresh())) }, man = (who, work, seed) => puppet('mason', { size, wide: 6 * size, far: 260, coarse: 60, heavy: 1.6 * size, moment: moment(who), pieces: piecesOf('slab', { seed, work, sick }) })
  // The wall: whole columns in its middle, and single bricks at both ends.
  const frame = (run, [x, y, z, turn], up, out) => { put(WORLD, x, y + up, z, 0, 1, 0, Math.sin(turn + Math.PI / 2), 0, Math.cos(turn + Math.PI / 2), size); return within(run.root, WORLD, out) }, wall = puppet('wall', { size: 1, wide: columns * gap * .6, far: 300, coarse: 1e4, moment: (t, run) => { run.t = t; run.k = clock(t); const [x, y, z] = column(run.k.c - Math.round(columns / 2)); Object.assign(run.at, { x, y, z, turn: 0 }) }, pieces: [
    ...Array.from({ length: columns - 1 }, (_, i) => ({ part: columnOf(i % 3), i, place: (run, out) => frame(run, column(run.k.c - 1 - i), 0, out) })), ...Array.from({ length: courses }, (_, j) => ({ part: brickOf(), i: j, place: (run, out) => j < run.k.j ? frame(run, column(run.k.c), j * bh, out) : nowhere(out) })), ...Array.from({ length: courses }, (_, j) => ({ part: brickOf(), i: courses + j, place: (run, out) => j < courses - run.k.j - (run.k.walks ? 0 : 1) ? frame(run, column(run.k.c - columns), j * bh, out) : nowhere(out) })) ] })
  return [{ key: 'mason front', ...man(front, lay, seed) }, { key: 'mason back', ...man(back, take, seed + 4) }, { key: 'wall', ...wall }]
}
// #endregion

// #region husk
// One that stands still for good, with everything that has grown on it, as a part without anything live in it, so that it can be cast. How it stands follows from its seed: one leg is a little higher, and the arm hangs.
export const husk = asks('masons.husk', { kind: 'slab', seed: 5, sick: 1 }, ({ kind, seed, sick }) => {
  const K = KINDS[kind], rng = random('husk' + seed), run = { t: seed * 7.1, at: { x: 0, y: -.25 * K.k, z: 0, turn: 0, up: [.04, 1, .05], still: 1, gone: 0, feet: K.feet.map(([a, b], i) => ({ x: a * rng(.92, 1.1), y: 0, z: b * rng(.92, 1.1), turn: 0, air: i === 1 ? .35 : 0, since: 1e3 })) }, root: identity(), size: 1, awake: true, away: 0, dead: true, lean: [.05, .04] }, list = piecesOf(kind, { seed, sick, work: null })
  run.at.feet[1].y = .4 * K.lift; stand(run.root, run.at, 1); const shown = list.map((q, i) => { const f = identity(), m = identity(); q.place(run, f); times(run.root, f, m); return { m, i: q.i ?? i, n: list.length, id: i, part: q.part } }).filter(s => s.m[13] > -100 && s.part.name !== 'lamp')
  return part('husk').emit(part('pieces'), arrangement.from({ label: 'husk', refs: [], roams: null, makes: [...new Set(shown.map(q => q.part.name))], frames: () => shown }))
})
// #endregion

// #region crews
// Whoever stands at one place and works there: its feet do not move, and the ground is level.
const stands = (kind, size) => { const feet = KINDS[kind].feet.map(([a, b]) => ({ x: a * size, y: 0, z: b * size, turn: 0, air: 0, since: 1e3 })); return (t, run) => { const { at } = run; at.x = at.y = at.z = at.turn = at.gone = 0; at.still = 1; at.feet = feet } }
// A mason as large as a house stands over the copy of the lift (coldlift) and prints its gate, one layer on the left, one on the right. When it is as high as it can reach, it takes it down again. What a mason has seen it makes once, and then once more, and better.
export const gatecrew = asks('masons.gatecrew', { size: 1.5, seed: 4, beat: 13, late: 40 }, ({ size, seed, beat, late }) => {
  const { pylon: [x0, z0, x1, z1], from, step, more } = COLD, n = 2 * more, mid = (x0 + x1) / 2, at = t => { const q = (t + late) / beat, k = wrap(Math.floor(q), 2 * n), lays = k < n, i = lays ? k : 2 * n - 1 - k; return { lays, j: Math.floor(i / 2), s: i % 2 ? 1 : -1, i, u: q - Math.floor(q) } }, still = stands('span', size), layer = side => poured('cold layer ' + side, 40, () => pylonlayer(side).made('layer', { 'print damp': { marks: 'stone', tint: 'slate', shade: 'far', wear: .2 } }))
  const work = run => { const p = run.p, q = at(run.t + beat), tall = p.lays ? hold(p.u / .7) : 1 - hold(p.u / .7), v = smooth((p.u - .7) / .3), y = from + (p.j + tall) * step, Y = from + (q.j + (q.lays ? 0 : 1)) * step, w = p.u / .7 * TAU * 2, go = p.u < .7 ? 1 : 0; run.tall = tall; return { at: [lerp(p.s * mid, q.s * mid, v) + go * .9 * Math.sin(w), lerp(y, Y, v) + .05 + 1.1 * Math.sin(Math.PI * v), go * 1.2 * Math.cos(w)], brick: 0 } }
  return alone('gatecrew', { size, moment: (t, run) => { still(t, run); run.p = at(t) }, pieces: [...piecesOf('span', { seed, work }), ...[-1, 1].flatMap(s => Array.from({ length: more }, (_, j) => ({ part: layer(s), i: j, place(run, out) { const i = 2 * j + (s > 0 ? 1 : 0), { p } = run, tall = i < p.i ? 1 : i === p.i ? run.tall ?? 0 : 0; if (tall < .02) return nowhere(out); put(WORLD, 0, from + j * step, 0, 0, 1, 0, 0, 0, 1); within(run.root, WORLD, out); out[5] *= tall; return out } })))] })
})
// A drum that prints people, one after the other, along x. When it comes back to the first one, it takes it down and makes another one in its place. n: how many there are, gap: how far they stand apart. kinds: what it makes on every second round, as figure() takes it.
export const peoplecrew = asks('masons.peoplecrew', { n: 7, gap: 1.9, beat: 150, seed: 3, late: 95, slices: 15, sick: 0, kinds: [{ tall: 1.75, coat: true, seed: 3 }, { tall: 1.8, seed: 6, slip: .55 }] }, ({ n, gap, beat, seed, late, slices, sick, kinds }) => {
  const K = KINDS.drum, x = i => (i - (n - 1) / 2) * gap, walk = .1, down = .24, done = .92, at = t => { const q = (t + late) / beat, k = Math.floor(q); return { k, c: wrap(k, n), round: Math.floor(k / n), u: q - k } }, kindOf = r => kinds[wrap(r, kinds.length)], whole = kinds.map(k => figure({ ...k, damp: false })), parts = kinds.map((k, m) => Array.from({ length: slices }, (_, i) => { const h = figureHeap({ ...k, damp: true, slice: [i, slices] }); return bare(h) ? null : poured(`people ${JSON.stringify(k)} ${i} of ${slices} slice`, 500, () => h.made('slice', { 'print damp': { marks: 'stone', tint: 'slate', shade: 'far', wear: .2 } })) }))
  // First it steps over to the next one, then it takes away what stands there, and then it prints.
  const many = p => p.u < walk ? slices : p.u < down ? slices * (1 - (p.u - walk) / (down - walk)) : slices * hold((p.u - down) / (done - down)), tall = p => kindOf(p.u < down ? p.round - 1 : p.round).tall * 1.02, feet = K.feet
  const moment = (t, run) => { const p = run.p = at(t), e = smooth(p.u / walk), from = x(p.c ? p.c - 1 : n - 1), to = x(p.c), back = p.c === 0, { at: A } = run; A.x = lerp(from, to, e); A.y = A.z = A.turn = 0; A.gone = A.x; A.still = p.u < walk ? 0 : 1; if (!A.feet.length) A.feet = feet.map(() => ({ x: 0, y: 0, z: 0, turn: 0, air: 0, since: 1e3 })); feet.forEach(([a, b], i) => { const v = hold(p.u / walk * 2.2 - .4 * [0, 2, 1, 3][i]), f = A.feet[i], up = p.u < walk ? Math.sin(Math.PI * v) : 0; f.x = lerp(from, to, smooth(v)) + a; f.z = b; f.air = up; f.y = (back ? 2.3 : 1) * K.lift * up }) }
  const work = run => { const { p } = run, m = many(p) / slices, y = tall(p) * m, w = run.t * 1.9, busy = p.u > walk && p.u < done; return { at: [run.at.x + (busy ? .22 * Math.sin(w) : 0), (busy ? y : 2.5) + .05, busy ? .16 * Math.cos(w * 1.31) : 0], brick: 0 } }
  return alone('peoplecrew', { moment, pieces: [...piecesOf('drum', { seed, work, sick }), ...whole.flatMap((w, m) => Array.from({ length: n }, (_, c) => ({ part: w, i: c, place(run, out) { const { p } = run, mine = c < p.c ? p.round : p.round - 1; if (wrap(mine, kinds.length) !== m || c === p.c && p.u >= walk && !(p.u > done && wrap(p.round, kinds.length) === m)) return c === p.c && p.u > done && wrap(p.round, kinds.length) === m ? set(run, x(c), out) : nowhere(out); return set(run, x(c), out) } }))), ...parts.flatMap((list, m) => list.map((part, i) => part && ({ part, i, place(run, out) { const { p } = run, r = p.u < down ? p.round - 1 : p.round; return p.u >= walk && p.u <= done && wrap(r, kinds.length) === m && i < many(p) ? set(run, x(p.c), out) : nowhere(out) } })).filter(Boolean))] })
})
const set = (run, x, out) => { put(WORLD, x, 0, 0, 0, 1, 0, 0, 0, 1); return within(run.root, WORLD, out) }
// #endregion

// #region pups
// Small ones that carry bricks, one behind the other on a closed way: n of them, gap meters apart. Every seventh has nothing on its back.
export function pups(points, { n = 5, gap = 3.4, speed = .55, size = 1, seed = 1, rests = [[.2, 6], [.7, 9]], ground = () => 0 } = {}) {
  const K = KINDS.pup, way = loop(points, { closer: .5, soft: 1.2 }); return Array.from({ length: n }, (_, i) => { const steps = strider({ way, feet: K.feet.map(([a, b]) => [a * size, b * size]), stride: K.stride * size, duty: .66, lift: K.lift * size, sway: .12, bob: .012 * size, lean: .7, height: ground, speed, rests, behind: i * gap, hips: K.hips.map(h => h.map(v => v * size)), most: K.most * size }); return { key: 'pup ' + i, ...puppet('pup', { size, wide: 1.4 * size, far: 120, coarse: 30, heavy: .3 * size, moment: (t, run) => { run.t = t; steps.at(t, run.at.feet ? run.at : (run.at = steps.fresh())) }, pieces: piecesOf('pup', { seed: (seed + i) % 3, breath: .3, extra: { load: true } }) }) } })
}
// #endregion

// #region world
// Everybody who walks through this world and builds: in each district that has such ways (wander and pups, regions/yard.js), a wall with its two masons, and small ones that carry bricks. world-life.js puts them there. They are as large as their district is on this floor (size), like everything else in it.
export function masonsOf(world) {
  const ground = (x, z) => world.tables.height.at(x, z); return world.places.flatMap((p, i) => [...p.wander ? (({ points, ...how }) => wander(points.map(([u, v]) => p.place(u, v)), { ...how, ground, seed: i + 1, size: (how.size ?? 1) * (p.size ?? 1) }))(p.wander) : [], ...(p.pups ?? []).flatMap(({ points, ...how }, k) => { const s = p.size ?? 1; return pups(points.map(([u, v]) => p.place(u, v)), { ...how, ground, seed: i + k, size: (how.size ?? 1) * s, gap: (how.gap ?? 3.4) * s, speed: (how.speed ?? .55) * s }) })])
}
// #endregion
