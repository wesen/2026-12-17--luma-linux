// Finds, second part: those that belong together. Nobody says so.
import { part, points, live, mix, noise } from './core.js'
import { shape, Sheet, tube, turned, blade, orb, curve } from './shapes.js'
import { times, sheet } from './forms.js'
import { box, band, weld } from './forge.js'
import { blend } from './palettes.js'
import * as kit from './kit.js'
import * as voices from './voices.js'
import { plants as P } from './regions/shared.js'
import { TAU, bars, block, bundle, cos, dark, friend, handed, inHand, iron, mats, old, palm, present, rock, sin, soft, spots, wood } from './findkit.js'

export const traces = {}
const scene = (key, made) => { traces[key] = made }

// #region drawing
// Chalk on a dark rock. On the left somebody looks out of a shell, with two long horns, and holds the hand of somebody very small. On the right, later and in fresher chalk, stands the same shell alone. Nobody is in it, and a light burns on its top.
const spiral = ([x, y], size, from, turns, k = 40) => Array.from({ length: k + 1 }, (_, i) => { const u = i / k, a = from + 360 * turns * u, r = size * 2.35 ** (-turns * u); return [x + r * sin(a), y + r * cos(a)] })
// The rock is a slab with a smooth face that leans back a little. face(x, y) is the point of the face so far to the side and so far up.
const LEAN = 9, face = (x, y, out = 0) => [x, y * cos(LEAN) + out * sin(LEAN), -y * sin(LEAN) + out * cos(LEAN) + .1 * Math.sin(1.3 * x + 1) * .5 + .07 * (noise(x * .9 + 5, y * .9) - .5)], rockWide = y => 2.55 - .1 * y - .5 * soft(2.4, 3.6, y)
const CHALK = () => shape('chalk', () => {
  // Lines of chalk: each is a list of points on the face, and as thick as a finger.
  const s = new Sheet(), names = ['#f3e6cc', '#ffffff', '#e23d3f'], share = []; let color = 0
  const chalk = (points, w = .026) => { const at = curve(points.map(([x, y]) => [x, y, 0])), n = Math.max(2, Math.round(points.length * 1.2)), first = s.along.length; for (let i = 0; i <= n; i++) { const u = i / n, [x, y] = at(u), [a, b] = at(Math.min(1, u + .02)), [c, d] = at(Math.max(0, u - .02)), l = Math.hypot(a - c, b - d) || 1, q = (1.25 * w + .008) * (1 + .22 * Math.sin(37 * x + 23 * y)); for (const e of [1, -1]) { s.vertex(face(x + e * q * (d - b) / l, y + e * q * (a - c) / l, .02), u, e > 0 ? 0 : 1); share.push(...names.map((_, k) => +(k === color))) } } s.weave(first, n + 1, 2, false) }
  const dot = (x, y, r) => chalk([[x - r, y], [x + r, y]], r)
  const house = ([x, y], size) => { chalk(spiral([x, y], size, 100, 2.5, 40), .03); for (const a of [150, 195, 240, 285, 330, 372]) { const p = (r, b) => { const q = size * 2.35 ** (-(b - 100) / 360) * r; return [x + q * sin(b), y + q * cos(b)] }; chalk([p(1, a), p(.78, a + 7), p(.52, a + 3)], .016) } for (const a of [180, 232, 284, 336]) { const q = size * 2.35 ** (-(a - 100) / 360); chalk([[x + q * sin(a - 6), y + q * cos(a - 6)], [x + 1.2 * q * sin(a - 2), y + 1.2 * q * cos(a - 2)], [x + q * sin(a + 5), y + q * cos(a + 5)]], .018) } }
  // The large one with its long horns, its hand, and the one it holds. Below them somebody has counted days.
  house([-1.02, 1.72], 1.02); chalk([[.02, 1.62], [.2, 1.86], [.42, 1.9], [.62, 1.74], [.68, 1.52], [.52, 1.4], [.24, 1.38], [-.02, 1.3]]); chalk([[.24, 1.86], [.2, 2.25], [.34, 2.62], [.66, 2.8]], .028); chalk([[.42, 1.9], [.46, 2.2], [.64, 2.45], [.94, 2.52]], .028); dot(.4, 1.68, .04); chalk([[-.08, 1.28], [.02, 1.02], [-.02, .74], [.16, .68]]); chalk([[.2, 1.38], [.38, 1.1], [.5, .98], [.62, .9]]); chalk([[-1.9, 1.08], [-1.5, .7], [-.9, .62], [-.3, .72]], .022)
  for (const [w, ...points] of [[.016, [.84, .94], [.76, .86], [.75, .7], [.84, .58], [.95, .6], [.98, .76], [.93, .88]], [.014, [.95, .62], [1.08, .55], [1.19, .56]], [.014, [.86, .93], [.78, .99], [.7, .95], [.76, .88]], [.011, [.84, .97], [.85, 1.06]], [.011, [.9, .94], [.93, 1.03]], [.013, [.77, .78], [.66, .86], [.62, .92]], [.013, [.83, .58], [.82, .5]], [.013, [.93, .59], [.94, .51]]]) chalk(points, w)
  for (let i = 0; i < 13; i++) chalk([[-1.9 + .13 * i + (i % 5 === 4 ? -.26 : 0), .34], [-1.88 + .13 * i, .2]], .012)
  // Its scarf. And beside it, in fresh chalk, the same house alone, with a light on its top.
  color = 2; chalk([[.755, .85], [.84, .815], [.945, .855]], .019); chalk([[.93, .85], [.99, .77]], .015); color = 1; house([1.42, 1.62], .74); dot(1.4, 2.5, .055); for (const a of [0, 60, 120, 180, 240, 300]) chalk([[1.4 + .11 * sin(a), 2.5 + .11 * cos(a)], [1.4 + .21 * sin(a), 2.5 + .21 * cos(a)]], .012)
  s.index.reverse(); s.hue = { list: names, share: Float32Array.from(share) }; return s
})
scene('drawing', { home: 'sands', heard: [[voices.step({ on: 'gravel', size: .22 }).far(12), { beat: t => 6 * Math.floor(t / 7) + Math.min(5.99, t % 7 / .75) }, [1.4, 1.2, .3]]], wide: 2, guest: [-1.9, 3, 160], solid: [-2, -1, 0, 1, 2].map(x => [x, -.75, .7]), most: 2500,
  still: ({ on }) => {
    const slab = sheet((u, v) => { const y = -.4 + 3.95 * u, s = 2 * v - 1, w = rockWide(y) * (1 + .06 * Math.sin(5 * y + (s > 0 ? 1 : 3))); return face(s * w, y - .16 * Math.abs(s) ** 3 * y * .5) }, { rows: 9, columns: 13 }), behind = sheet((u, v) => { const a = Math.PI * u, y = -.4 + 3.95 * v, w = rockWide(y) * (1 + .06 * Math.sin(5 * y + (u < .5 ? 1 : 3))), [x, Y, z] = face(w * Math.cos(a), y - .16 * Math.abs(Math.cos(a)) ** 3 * y * .5); return [x, Y, z - (1.25 - .1 * y) * Math.sin(a) ** .6] }, { rows: 12, columns: 8 })
    const crown = sheet((u_, v) => { const u = 1 - u_, a = Math.PI * u, y = 3.55, w = rockWide(y) * (1 + .06 * Math.sin(5 * y + (u < .5 ? 1 : 3))), c = Math.cos(a), [x, Y, z] = face(w * c, y - .16 * Math.abs(c) ** 3 * y * .5), back = z - .895 * Math.sin(a) ** .6; const [fx, fy, fz] = face(w * c, y - .16 * Math.abs(c) ** 3 * y * .5); return [mix(fx, x, v), fy + .1 * Math.sin(Math.PI * v) * Math.sin(a), mix(fz, back, v)] }, { rows: 12, columns: 3 })
    return part('rock').emit(part('face').marks('stone').tint('slate').shade('ridge').shape(slab)).emit(part('behind').marks('stone').tint('slate').shade('ridge').shape(behind)).emit(old(part('crown')).shape(crown))
      .emit(rock(part('stool')).shape(block(.62, .42, .5, 391, { block: 5, fine: 2 })), on([1.35, .95, 20])).emit(part('piece').tint('sun').shade('haze').glow(.3).shape(tube([[-.05, .02, 0], [.05, .02, 0]], .022).sides(5).steps(1)), on([.95, .75, 30], [1.05, .95, 100], [.62, .62, 70], [1.72, .72, 10])).emit(rock(part('rubble')).shape(({ i }) => block(.5, .4, .45, 392 + i % 3)), on([-2.6, .2, 10], [2.7, -.1, 60], [-2.2, .75, 120], [2.35, .5, 200]))
  },
  // The chalk is a flat ribbon on the rock. It is drawn as it is, whatever the distance, so that no line gets lost.
  moves: () => part('chalk').marks('skin').tint('#f3e6cc').shade('#f3e6cc').tone('white').glow(.55).shape(CHALK()),
  floor: ({ high, seed, way }) => mats([{ at: [1.15, .8], radius: .9, tint: 'haze' }, { at: [0, .9], radius: 1.7, long: 1.3, tint: way, wild: .3 }].reverse(), high, seed),
  around: [
    [P.straw, { from: 1.4, to: 5.5, apart: .75, dense: ({ patch, z, x }) => z > .4 && Math.abs(x) < 2 ? 0 : .6 * patch(2) }], [P.blooms, { from: 1.6, to: 5, apart: .6, dense: ({ patch, x, z }) => z > .3 && Math.abs(x) < 1.9 ? 0 : .7 * patch(1.6), size: [.55, .85] }], [P.bramble, { from: 2.4, to: 4.8, apart: 1.7, dense: ({ z }) => z < .2 ? .55 : 0, size: [.5, .85] }], [P.shingle, { from: .9, to: 5, apart: 1.1, dense: .35 }],
  ],
  // It stands on the stone and goes over the lines, one after the other, so that no rain takes them away.
  lives: c => { const draws = t => soft(.04, .1, t / 7 % 1) * soft(.74, .66, t / 7 % 1), at = t => [.13 * draws(t) * Math.sin(2.1 * t), .1 * draws(t) * Math.cos(2.1 * t)]
    return friend('drawing', c, { lean: 4, arms: ({ t, i }) => i ? 12 : 92 + 30 * draws(t) + 22 * at(t)[1] / .1, look: ({ t }) => 12 * at(t)[0] / .13 + 60 * (1 - draws(t)) * Math.sin(.9 * t), nod: ({ t }) => -22 * draws(t) }).turn(184).follow([1.35, c.high(1.35, .95) + .36, .86]) },
  sun: [-150, 34],
  views: { portrait: { from: [2.4, 1.65, 7.2], look: [.05, 1.5, 0], lens: 44 }, close: { from: [.7, 1.6, 3.1], look: [.35, 1.4, 0], lens: 48 }, far: { from: [7, 2, 33], look: [0, 1.6, 0], lens: 22 } },
})
// #endregion

// #region notches
// Two have stood back to back against a pole, year after year. One of them has soon stopped growing. For the other one somebody has tied a second pole to the first, and cut the notches with a knife on a long stick.
const low = [.4, .48, .55, .615, .67, .71, .74, .762, .778], tall = [.75, 1.25, 1.85, 2.55, 3.3, 4.1, 4.95, 5.85, 6.75, 7.55], pole = y => [.05 * Math.sin(.9 * y), y, .03 * Math.sin(1.3 * y)], second = y => [.15 + .06 * Math.sin(.7 * y), y, .02]
scene('notches', { home: 'whorl', most: 2650, heard: [[voices.struck({ size: 1.9, of: 'wood', hard: .1 }).far(22), { every: 6 }, [0, 5, 0]]], guest: [-1.7, 3.3, 150], solid: [[0, 0, .5]],
  still: ({ on, pool }) => {
    const thread = (y, r, at) => [band(r, .021, { sides: 4 }).steps(9), { at: at(y), tilt: 4 }], tag = (y, s, at) => [blade({ length: .2, width: .07, curl: .2, belly: .3 }).steps(2), { at: at(y).map((v, i) => v + (i ? 0 : s * .1)), turn: s * 90, tilt: 118 }]
    return part('pole').emit(wood(part('mast')).shape(tube([-.6, 1, 2.6, 4.2, 5.3].map(pole), u => .135 - .035 * u).sides(9).steps(12))).emit(dark(part('second')).shape(tube([4.1, 5.4, 6.8, 8.2].map(second), u => .095 - .035 * u).sides(8).steps(8))).emit(part('lashing').marks('bark').tint('straw').shade('stain').shape(bundle(...[4.3, 4.36, 4.42, 5, 5.06, 5.12].map(y => [band(.165, .026, { sides: 5 }).steps(11), { at: [.08, y, .01], tilt: 5, roll: 6 }]))))
      // Red threads for the tall one, mint ones for the small one, and a cut below each.
      .emit(part('tallrow').marks('bark').tint('flower').shade('red').shape(bundle(...tall.flatMap(y => { const at = y > 4.7 ? second : pole, r = y > 4.7 ? .1 : .145 - .012 * y / 2; return [thread(y, r, at), tag(y, 1, at)] })))).emit(part('lowrow').marks('bark').tint('water').shade('deep').shape(bundle(...low.flatMap(y => [thread(y, .142, pole), tag(y, -1, pole)]))))
      .emit(part('cut').tint('ink').tone('black').shape(bundle(...[...low.map(y => [y, -1]), ...tall.map(y => [y, 1])].map(([y, s]) => { const [x, Y, z] = (y > 4.7 ? second : pole)(y - .035), r = y > 4.7 ? .075 : .12 - .01 * y / 2; return [box({ width: .1, height: .018, depth: .02, edge: .004 }), { at: [x + s * .035, Y, z + r] }] }))))
      // The knife on its long stick, a box to stand on, and stones that wedge the pole.
      .emit(wood(part('reach')).shape(tube([[0, 0, 0], [.04, 2.4, .02], [0, 4.9, 0]], .028).sides(5).steps(4)).follow([-.95, 0, .75]).tilt(-9).roll(-10)).emit(part('knife').marks('metal').tint('foam').shade('slate').shape(blade({ length: .34, width: .1, curl: .1, belly: .35 }).steps(3)).follow([-.1, 4.78, -.02]).tilt(-6).roll(-10)).emit(wood(part('crate')).shape(box({ width: .52, height: .36, depth: .42, edge: .03 })), on([-1.25, -.2, 24]))
      .emit(rock(part('wedge')).shape(({ i }) => block(.4, .34, .36, 395 + i % 3)), on(...[20, 95, 170, 250, 315].map(a => [.38 * sin(a), .36 * cos(a) - .05, a]))).emit(kit.moss({ size: .4, detail: 1 }), on([.4, .35], [-.35, -.4]))
      // They stood here: two small soles, and beside them the foot of the other one, as long as a boat. Rain stands in it.
      .emit(part('sole').tint('dark').shade('ink').tone('black').shape(turned([[.05, 0], [.035, .008], [0, .01]]).sides(9).steps(2)).size([1, 1, 1.8]), on([-.22, .52, 4, .035], [-.36, .5, -6, .035]))
      .emit(old(part('rim')).tint(blend('stain', 'moss', .5)).shade('under').shape(handed(1, .17)), on([1.62, .72, -8, -.02])).emit(pool(part('pool')).shape(handed(.9, 0)), on([1.62, .72, -8, .035]))
  },
  floor: ({ high, seed, way }) => mats([{ at: [.1, .45], radius: 1.15, tint: way }], high, seed),
  around: [
    [P.straw, { from: 1.2, to: 5.5, apart: .7, dense: ({ x, z, far, patch }) => inHand(x - 1.62, z - .72, 1.5) ? 0 : (.12 + .6 * patch(2)) * soft(5.4, 3, far), size: [.5, .8] }], [P.blooms, { from: 1.1, to: 4.6, apart: .55, dense: ({ x, z, patch }) => inHand(x - 1.62, z - .72, 1.35) ? 0 : inHand(x - 1.62, z - .72, 1.7) ? .75 : .6 * patch(1.6), size: [.55, .85] }], [P.fernlet, { from: 1.6, to: 5, apart: 1.1, dense: ({ x, z }) => z < .3 && x < .8 ? .55 : 0, size: [.55, .9] }], [P.cushion, { from: 1, to: 4.6, apart: 1.3, dense: ({ x, z }) => inHand(x - 1.62, z - .72, 1.4) ? 0 : .4, size: [.45, .8] }],
  ],
  // From every notch of the tall one hangs a ribbon, and the higher it is, the longer. They are what one sees from afar.
  moves: () => part('ribbons').emit(part('ribbon').marks('leaf').tint('#d9343c').shade('#7d1f33').fade('#ff8a5c').shape(weld([blade({ length: 1, width: .26, curl: .3, belly: .2 }).steps(5), { turn: 90 }])).follow(({ i }) => { const y = tall[i]; return (y > 4.7 ? second : pole)(y) }).turn(live(({ t, i }) => 74 + 16 * Math.sin(.5 * t + .7 * i))).tilt(live(({ t, i }) => 116 + 9 * Math.sin(1.7 * t + 1.1 * i) + 5 * Math.sin(3.1 * t + i))).size(({ i }) => .6 + .09 * tall[i]), times(tall.length)),
  // In the evening it stands at its own notches, looks up at the other ones, and holds a hand over its head: so tall.
  lives: c => { const up = t => soft(.1, .25, t / 11 % 1) * soft(.8, .65, t / 11 % 1); return friend('notches', c, { nod: ({ t }) => -52 * up(t), arms: ({ t, i }) => i ? 14 : 14 + 128 * soft(.8, .86, t / 11 % 1) * soft(1, .95, t / 11 % 1), look: ({ t }) => 16 * Math.sin(.5 * t) }).turn(168).follow([-.32, c.high(-.32, .62) + .02, .62]) },
  views: { portrait: { from: [2.6, 1.6, 7.4], look: [.45, 3, 0], lens: 62 }, close: { from: [.5, 1.7, 3.1], look: [.5, .55, .2], lens: 52 }, far: { from: [7, 2, 34], look: [0, 3.4, 0], lens: 24 } },
})
// #endregion

// #region table
// One stone, and two who have eaten at it. The cup at one end is dusty. The bowl at the other end is as large as a boat, and somebody still washes it.
scene('table', { home: 'whorl', heard: [[voices.bowl({ size: .95, of: 'shell', hard: .2 }).far(24), { every: 7 }, [-1.7, 1.2, 0]]], wide: 2.4, guest: [3.2, 2.5, 235], solid: [[-2.7, -.1, .95], [-1.6, -.1, 1.15], [-.4, 0, .85], [.8, 0, .7], [2, 0, .7], [2.9, 0, .5]],
  still: ({ on, rng }) => {
    const bowl = turned([[0, -.02], [.42, 0], [.86, .2], [1.08, .52], [1.14, .78], [1.09, .82], [1, .76], [.8, .36], [.38, .16], [0, .13]]).sides(26).steps(18)
    return part('table').emit(old(part('slab')).fade('stone').shape(({ i }) => [block(3.7, .42, 2.5, 401, { block: 8, cuts: 11, soft: .04, fine: 2 }), block(3.4, .38, 1.45, 402, { block: 8, cuts: 10, soft: .04, fine: 2 })][i]).follow(({ i }) => [[-1.45, .4, -.1], [1.35, .44, .05]][i]).turn(({ i }) => [4, -3][i]), times(2)).emit(rock(part('foot')).shape(({ i }) => block(.85, .62, 1.05, 403 + i, { fine: 1 })), on([-2.5, -.1, 10, -.08], [-.3, 0, 80, -.08], [2.2, 0, 20, -.08]))
      // The end of the large one: a bowl that has been mended with clamps, a spoon as long as an oar, and beside the stone a hollow where somebody has sat.
      .emit(part('bowl').marks('agate').grain(.35).tint('petal').fade('foam').shade('stain').shape(bowl).follow([-1.75, .77, -.12])).emit(iron(part('clamp')).shape(({ i }) => { const a = 62 + 5 * Math.sin(3 * i), p = (q, y) => { const r = mix(.98, 1.16, y / .7) + .012; return [-1.75 + r * sin(q), .97 + y * .8, -.12 + r * cos(q)] }, y = .1 + .19 * i; return tube([p(a - 5, y), p(a, y + .02), p(a + 5, y)], .022).sides(5).steps(4) }), times(3)).emit(part('mend').tint('ink').tone('black').shape(tube(Array.from({ length: 6 }, (_, i) => { const y = .03 + .125 * i, a = 62 + 5 * Math.sin(3.2 * i), r = mix(.98, 1.15, y / .7) + .008; return [-1.75 + r * sin(a), .97 + y * .8, -.12 + r * cos(a)] }), .011).sides(4).steps(10)))
      .emit(wood(part('spoon')).shape(bundle(tube([[0, 0, 0], [0, 1.2, .06], [0, 2.4, 0]], .05).sides(6).steps(4), [turned([[0, 0], [.16, .02], [.24, .1], [.22, .1], [.12, .05], [0, .04]]).sides(12).steps(6), { at: [0, -.02, .14], tilt: 78, size: [1, 1, 1.35] }])).follow([-1.45, .98, .12]).roll(-47).turn(24))
      // The end of the small one: a crate, a cushion on it, a cup, a plate. Between them stands what they have shared.
      .emit(wood(part('crate')).shape(box({ width: .5, height: .42, depth: .46, edge: .03 })), on([2.62, 1.02, 12])).emit(part('pillow').marks('agate').grain(.5).tint('flower').shade('wine').shape(orb({ size: .46, squash: .36, detail: 1 })), on([2.62, 1.02, 0, .42]))
      .emit(kit.cup({ tint: 'water', size: 1.1 }).follow([2.3, .84, .42]).tilt(4)).emit(part('plate').marks('agate').grain(.7).tint('petal').shade('stain').shape(turned([[0, 0], [.14, .01], [.19, .04], [.17, .04], [0, .02]]).sides(14).steps(5)).follow([2.62, .85, .3])).emit(part('candle').tint('sun').shade('petal').shape(({ i }) => tube([[0, 0, 0], [0, [.34, .2, .27][i], 0]], .045).sides(7).steps(2)).follow(({ i }) => [[.35, .86, -.2], [.55, .86, -.05], [.3, .86, .06]][i]), times(3)).emit(part('pit').marks('bark').tint('stain').shade('dark').shape(orb({ size: .42, squash: 1.25, bumps: .1, detail: 2 })).follow([-.35, .8, .35]).tilt(74).turn(30))
      .emit(part('worn').tint('sun').shade('stone').tone('white').shape(orb({ size: .8, squash: .05, detail: 2 })).follow(({ i }) => [[-3, .81, .55], [-2.75, .81, -.85]][i]).size([.7, 1, 1]), times(2)).emit(kit.moss({ size: .6, detail: 1 }), spots([.9, .82, -.5], [-.6, .8, -.95], [1.9, .8, -.45]))
  },
  floor: ({ high, seed, way }) => mats([{ at: [-3.9, -.2], radius: 1.8, tint: 'moss', wild: .15 }, { at: [2.7, 1.1], radius: .85, tint: way }], high, seed),
  // Somebody comes every day and washes the large bowl. It stands on a ladder, because the rim is higher than it is.
  lives: c => { const { high } = c, rub = t => soft(.05, .12, t / 9 % 1) * soft(.7, .62, t / 9 % 1), y = high(-1.35, 1.12)
    return part('care').follow([-1.32, y, 1.3]).turn(196).emit(wood(part('steps')).shape(bars([[[-.18, 0, -.22], [-.15, .86, .1], .026], [[.18, 0, -.22], [.15, .86, .1], .026], ...[.2, .42, .64, .84].map(v => [[-.17, v, -.22 + .37 * v], [.17, v, -.22 + .37 * v], .024])], { sides: 5 })))
      .emit(friend('table', c, { lean: ({ t }) => 14 + 7 * rub(t) * Math.sin(5 * t), arms: ({ t, i }) => i ? 88 + 12 * rub(t) * Math.sin(5 * t) : 70, look: ({ t }) => 50 * (1 - rub(t)) * Math.sin(.7 * t), nod: 16 }).follow([0, .84, .02])).emit(part('sponge').tint('flower').shade('red').shape(orb({ size: .17, squash: .6, bumps: .2, detail: 1 })).follow(live(({ t }) => present('table', c.hour()) ? [.14 + .1 * rub(t) * Math.sin(5 * t), 1.36 + .05 * rub(t) * Math.cos(5 * t), .4] : [.1, .9, .06]))) },
  around: [
    [P.straw, { from: 1.6, to: 6.6, apart: .65, dense: ({ x, z, far, patch }) => Math.abs(z) < 1.5 && Math.abs(x) < 3.4 || Math.hypot(x + 3.9, z + .2) < 1.6 ? 0 : (.2 + .5 * patch(2.4)) * soft(6.8, 4, far), size: [.6, .95] }], [P.blooms, { from: 1.4, to: 6, apart: .55, dense: ({ x, z, patch }) => { const d = Math.hypot(x + 3.9, z + .2); return d < 1.55 ? 0 : d < 2.1 ? .8 : Math.abs(z) < 1.4 && Math.abs(x) < 3.2 ? 0 : .6 * patch(1.7) }, size: [.6, .9] }],
    [P.fernlet, { from: 1.4, to: 6, apart: 1.1, dense: ({ x, z }) => z < -1.2 ? .55 : Math.abs(z) < 1 && Math.abs(x) < 2.6 ? .5 : 0, size: [.45, .85] }], [P.cushion, { from: 1.2, to: 5.5, apart: 1.3, dense: ({ z }) => z < .8 ? .4 : .15, size: [.45, .85] }],
  ],
  views: { portrait: { from: [2.8, 2.1, 8], look: [-.35, .85, 0], lens: 46 }, close: { from: [3.7, 1.55, 2.3], look: [1, .85, 0], lens: 56 }, far: { from: [9, 2.4, 33], look: [0, 1.2, 0], lens: 22 } },
})
// #endregion

// #region prints
// Somebody has walked here on two hands, and has pulled a heavy round thing behind. Now there is a pond in every print, and in every pond somebody else. What the ponds are one sees from above: a plank leads up to a stone, and somebody small, whose prints run along in the middle, sits there and looks at them.
const LOOKOUT = [4.7, 4.35], UPON = 1.95, FOOT = [2.75, 6.55], SMALL = [[.1, -6.6], [.55, -4.6], [.15, -2.6], [.5, -.6], [.1, 1.4], [.45, 3.2], [.2, 4.8], [.6, 6], [1.5, 6.75], [2.45, 6.75]]
const STEPS_ = [[-2.8, -4.5, 6], [2.75, -2.1, -5], [-2.75, .4, 4], [2.8, 2.8, -6], [-2.7, 5.1, 5]]
scene('prints', { home: 'sands', wisps: STEPS_.filter((_, i) => i !== 2).map(([x, z]) => ({ midges: [x, 1, z], size: .8 })), heard: [[voices.drip({ every: 1.9, large: 6 }).far(24), {}, [2.6, .1, 2.8]], [voices.cricket().far(22), {}, [-2.8, .1, .4]]], guest: [.2, 7.6, 190], most: 2750, solid: [[4.7, 4.35, .95, UPON - .04]], decks: [[[FOOT[0], .02, FOOT[1]], [4.2, UPON, 4.91], 1], [[4.2, UPON, 4.91], [5.2, UPON, 3.79], 1.3]],
  still: ({ on, high, rng, pool, way }) => {
    const rims = [handed(1, .24), handed(1, .24, true)], ponds = [handed(.92, 0), handed(.92, 0, true)]
    // The banks of the trough, and the scratches in it: whatever it was, it had ribs.
    const [px, pz] = FOOT, [qx, qz] = [4.18, 4.93], long = Math.hypot(qx - px, qz - pz), y0 = high(px, pz) - .06, along = (k, side, up) => { const u = (qx - px) / long, w = (qz - pz) / long; return [px + k * (qx - px) - w * side, y0 + k * (UPON + .02 - y0) + up, pz + k * (qz - pz) + u * side] }
    const plank = weld(sheet((u, v) => along(v, .36 * (1 - 2 * u), .05), { rows: 1, columns: 5 }), sheet((u, v) => along(v, .36 * (2 * u - 1), -.02), { rows: 1, columns: 5 }), sheet((u, v) => along(v, .36, .05 - .07 * u), { rows: 1, columns: 5 }), sheet((u, v) => along(v, -.36, -.02 + .07 * u), { rows: 1, columns: 5 }), bars(Array.from({ length: 8 }, (_, i) => [along(.08 + .115 * i, -.34, .07), along(.08 + .115 * i, .34, .07), .03]), { sides: 4 }))
    const bank = s => sheet((u_, v) => { const u = s > 0 ? 1 - u_ : u_, z = mix(-6.4, 6.3, v), w = 1.55 + .16 * Math.sin(1.3 * z + s) + .1 * Math.sin(3.1 * z), x = s * (w + .95 * (u - .5)), y = .3 * Math.sin(Math.PI * u) ** .8 * (.65 + .5 * noise(z * .8 + 3 * s, 2)) * soft(0, .1, v) * soft(1, .88, v); return [x, high(x, z) + y - .05, z] }, { rows: 4, columns: 26 })
    return part('prints').emit(old(part('rim')).tint(blend(way, 'stain', .45)).shade('under').shape(({ i }) => rims[i % 2]), on(...STEPS_.map(([x, z, a]) => [x, z, a, -.03]))).emit(pool(part('pool')).shape(({ i }) => ponds[i % 2]).where(({ i }) => i !== 2), on(...STEPS_.map(([x, z, a]) => [x, z, a, .05])))
      .emit(part('bank').marks('mossy').tint(blend(way, 'stain', .3)).shade('under').fade('lawn').shape(({ i }) => bank(i ? 1 : -1)), times(2)).emit(part('scratch').tint('stain').shade('bark').shape(bundle(...[-1, -.5, .05, .55, 1.05].flatMap((x, i) => [0, 1, 2].map(k => { const a = -5.6 + 3.9 * k + rng(-.6, .6), b = a + rng(2, 3.3), at = z => { const X = x + .12 * Math.sin(1.3 * z + i); return [X, high(X, z) + .03, z] }; return tube([at(a), at(mix(a, b, .33)), at(mix(a, b, .66)), at(b)], [.05, .02]).sides(3).steps(5) })))))
      // The stone from which one sees it all, and the plank with small bars across, for short legs.
      .emit(old(part('lookout')).shape(turned([[1.02, -.35], [1.12, .35], [1.04, .92], [.9, 1.02], [1.08, 1.12], [1.17, 1.5], [1.08, UPON - .1], [.95, UPON], [0, UPON + .01]]).rough(.1, .13).sides(11).steps(9)), on([...LOOKOUT, 20])).emit(wood(part('plank')).shape(plank), spots([0, 0, 0])).emit(part('seat').marks('bark').grain(2).tint('red').shade('wine').shape(turned([[0, 0], [.3, .01], [.34, .07], [.26, .13], [0, .11]]).sides(11).steps(5)), on([5, 3.72, 20, UPON - .01]))
      // In the second a stone for whoever wants to sit there, in the third, which has dried up, nothing but flowers, and in the fourth reeds.
      .emit(rock(part('islet')).shape(block(.55, .36, .5, 411, { fine: 1 })), on([2.8, -1.9, 0])).emit(P.reedbed.size(.62), on([3.15, 2.3, 40, -.05], [2.4, 3.4, 200, -.05], [3, 3.6, 90, -.05])).emit(kit.lily().lift(.06), on([-3, -4.4, 0], [-2.4, -5, 90], [-2.75, 4.9, 30], [-3, 5.7, 190], [2.5, -2.7, 60]))
  },
  floor: ({ high, seed, way }) => mats([{ line: [[0, -6.3], [.1, -2.6], [-.08, 1.8], [0, 6.2]], wide: u => .5 + 2.4 * soft(0, .1, u) * soft(1, .9, u), tint: way }, { at: STEPS_[2].slice(0, 2), radius: .95, long: .72, tint: 'stain', wild: .1 }], high, seed),
  // The prints of the small one: many steps for one of the large ones, along the middle and up to the plank. In the mud they are as deep as dimples.
  moves: ({ high }) => {
    const way = curve(SMALL.map(([x, z]) => [x, 0, z])), n = 52, prints = Array.from({ length: n }, (_, i) => { const u = (i + .5) / n, [x, , z] = way(u), [a, , b] = way(Math.max(0, u - .01)), [c, , d] = way(Math.min(1, u + .01)), l = Math.hypot(c - a, d - b), s = i % 2 ? 1 : -1; return [x + s * .1 * (d - b) / l, z - s * .1 * (c - a) / l, Math.atan2(c - a, d - b)] })
    return part('steps').emit(part('step').tint('stain').shade('bark').tone('black').shape(shape('steps', () => { const s = new Sheet(); for (const [x, z, a] of prints) { const first = s.along.length; for (let k = 0; k < 7; k++) { const q = TAU * k / 7, u = .075 * Math.sin(q), w = .12 * Math.cos(q), X = x + u * Math.cos(a) + w * Math.sin(a), Z = z + w * Math.cos(a) - u * Math.sin(a); s.vertex([X, high(X, Z) + .035, Z], k / 7, 0) } for (let k = 1; k < 6; k++) s.index.push(first, first + k, first + k + 1) } return s })), spots([0, 0, 0]))
  },
  // Tadpoles go around in the first pond, and rings run over the last one, where something breathes below the water.
  lives: c => {
    const { on } = c, tadpole = part('tadpole').shape(tube([[0, .03, .08], [0, .035, 0], [.014, .03, -.1], [-.012, .028, -.2]], u => .042 - .037 * u).sides(4).steps(4)).tint('ink').shade('dark').tone('black').push(({ i }) => .22 + .1 * (i % 5)).turn(live(({ t, i }) => 51 * i - 24 * t * (i % 2 ? 1 : -1) + 14 * Math.sin(2 * t + i)))
    const wave = part('wave').shape(band(.3, .012, { sides: 4 }).steps(16)).tint('foam').shade('sky').size(live(({ t, i }) => { const k = (t / 4.5 + i / 3) % 1; return [.3 + 1.7 * k, 1, .3 + 1.7 * k] })).lift(live(({ t, i }) => -.05 * ((t / 4.5 + i / 3) % 1) ** 3))
    return part('ponds').emit(friend('prints', c, { nod: ({ t }) => 30 + 8 * Math.sin(.6 * t), look: ({ t }) => 34 * Math.sin(.37 * t), arms: 16, lean: 6 }), on([5, 3.72, 238, UPON + .08])).emit(part('shoal').emit(tadpole, times(11)), on([-2.8, -4.5, 0, .05])).emit(part('rings').emit(wave, times(3)).emit(part('snout').tint('mint').shade('under').shape(orb({ size: .3, squash: .42, detail: 1 })).lift(live(({ t }) => -.05 + .035 * Math.sin(1.4 * t))).emit(part('look').shape(orb({ size: .055, detail: 1 })).tint('ink').tone('black'), spots([.075, .1, .06], [-.075, .1, .06]))), on([-2.65, 5.2, 200, .06]))
  },
  around: [
    [P.straw, { to: 7.2, apart: .7, dense: ({ x, z, patch, foot }) => foot < 1.3 || Math.abs(x) < 2 ? 0 : foot < 1.75 ? .55 : .5 * patch(2.6) * soft(7.4, 4.4, Math.hypot(x, z)), size: [.55, .9] }], [P.blooms, { to: 7, apart: .5, dense: ({ x, z, patch, foot }) => foot < 1.32 && !(Math.hypot((x + 2.75) / .7, z - .4) < .95) ? 0 : Math.abs(x) < 1.1 && Math.abs(z) < 6 ? .34 * patch(1.6) : Math.hypot((x + 2.75) / .7, z - .4) < .95 ? .9 : foot < 1.7 ? .5 : 0, size: [.5, .85] }],
    [P.cushionPale, { to: 7, apart: 1.6, dense: ({ x, foot }) => foot < 1.4 || Math.abs(x) < 2 ? 0 : .35, size: [.45, .8] }], [P.shingle, { to: 7, apart: 1.3, dense: ({ foot, x }) => foot < 1.3 ? 0 : Math.abs(x) > 1.4 && Math.abs(x) < 2.2 ? .6 : .2 }],
  ],
  facts: ({ x, z }) => ({ foot: Math.min(...STEPS_.map(([a, b]) => Math.hypot(x - a, z - b) / palm(Math.atan2(a < 0 ? x - a : a - x, z - b) * 57.3))) }),
  views: { portrait: { from: [6.6, 5.6, 11.2], look: [.5, .1, 1.5], lens: 50 }, close: { from: [5.3, 3.6, 5], look: [-.6, 0, 1.6], lens: 62 }, far: { from: [12, 3, 34], look: [0, .4, 0], lens: 26 } },
})
// #endregion

// #region shells
// Six shells of one kind, each twice as large as the one before it, and all of them with the same chip in the lip. The row points at the mountain. In the largest somebody has made a bed.
// u runs from the tip (0) to the mouth (1). s: how large everything is there, a: the angle, r and y: where the middle of the tube is.
const snailAt = u => { const s = 1.69 ** (-3.5 * (1 - u)); return { s, a: 1260 * u + 40, r: .34 * s, y: 1.024 * (1 - s) + .24 * s - .08 } }
// One sheet: from the tip to the lip, around the lip, and a good way back inside. Every fifteenth of the way a rib runs over it, as over the large one.
export const snail = (sides, steps) => shape('snail', () => {
  const s = new Sheet(), rows = [...Array.from({ length: steps + 1 }, (_, j) => [j / steps, 1 + (j % 4 === 2 ? .07 : 0)]), [1.004, .94], [1, .85], [.975, .84], [.95, .83], [.925, .8], [.905, .6], [.9, .05]], share = []
  rows.forEach(([u0, wide], j) => { for (let i = 0; i <= sides; i++) { const b = i % sides / sides * TAU, chip = .034 * Math.max(0, 1 - Math.abs(b - .95) / .5) * soft(.93, 1, u0), { s: k, a, r, y } = snailAt(u0 - chip), out = r + .225 * k * wide * Math.cos(b); s.vertex([out * sin(a), y + .26 * k * wide * Math.sin(b), out * cos(a)], Math.min(1, u0), i / sides); share.push(j > steps ? 1 : 0) } })
  s.weave(0, rows.length, sides + 1, false); s.hue = { list: ['petal'], share: Float32Array.from(share) }; return s
})
const thorn = i => { const { s: k, a, r, y } = snailAt(1 - (4 * i + 2) / 84); return { at: [(r + .155 * k) * sin(a), y + .165 * k, (r + .155 * k) * cos(a)], turn: a, size: k } }
const ROW = [[.11, 5.35], [.22, 4.95], [.44, 4.25], [.88, 3.05], [1.76, 1.05], [3.5, -2.6]].map(([size, x], i) => ({ size, x: -x, z: [-.05, .04, -.06, .08, -.1, 0][i], turn: [110, 290, 180, 30, 352, 20][i] }))
scene('shells', { home: 'landing', wisps: [{ glint: [2.5, 2.35, .35], tint: 'foam' }], heard: [[voices.call({ long: .13, says: 'sigh' }).far(12), { every: 6 }, [1.8, .4, -.8]]], wide: 3, guest: [-.4, 2.9, 150], solid: [[2.7, -.55, 1.15], [2.2, -1.2, .8], [-1.05, -.1, .8]],
  still: ({ on }) => {
    const fine = snail(14, 84), mid = snail(9, 44), small = snail(6, 28), horn = tube([[0, 0, -.03], [0, .01, .07], [0, .07, .16], [0, .19, .2]], u => .042 * (1 - u) + .004).sides(4).steps(4)
    return part('shells').emit(part('shell').marks('agate').grain(2.2).tint('stone').fade('petal').shade('stain').shape(({ i }) => [small, small, mid, mid, fine, fine][i]).size(({ i }) => ROW[i].size).turn(({ i }) => ROW[i].turn)
      .emit(({ i }) => i > 2 ? part('horns').emit(part('horn').marks('stone').tint('sun').shade('stain').fade('petal').shape(horn).follow(({ i }) => thorn(i).at).turn(({ i }) => thorn(i).turn).size(({ i }) => thorn(i).size), times(12)) : part('bare')), on(...ROW.map(({ x, z, size }) => [x, z, 0, .03 * size])))
      // Each of them stands on a flat stone, and the small ones on one together.
      .emit(rock(part('plinth')).shape(({ i }) => block([1.5, .75, 1.3, 2.2][i], .16, [.62, .62, 1.1, 1.9][i], 421 + i, { block: 6, fine: 1 })), on([-5, 0, 178, -.08], [-4.2, -.05, 110, -.09], [-3.05, .05, 160, -.09], [-1.05, -.1, 100, -.12]))
      // The bed in the largest one, a lamp that hangs from its lip, and what stands in front of the door.
      .emit(part('bed').emit(part('pillow').marks('agate').grain(.4).tint('straw').shade('stain').shape(orb({ size: 1.15, squash: .27, bumps: .08, detail: 2 })).lift(.1)).emit(part('quilt').marks('agate').grain(.55).tint('flower').fade('red').shade('wine').shape(orb({ size: .95, squash: .64, bumps: .1, detail: 2 })).follow([0, .22, -.42])), on([1.7, -.66, 328]))
      .emit(part('thread').tint('ink').tone('black').shape(tube([[0, 0, 0], [0, .3, 0]], .008).sides(3).steps(1)), on([1.62, -.18, 0, 1.12]))
      .emit(kit.cup({ tint: 'water' }), on([2.35, .5, 0])).emit(part('boots').emit(dark(part('boot')).tint('red').shade('wine').shape(tube([[0, .24, -.04], [0, .12, -.04], [0, .05, 0], [0, .04, .12]], u => .05 + .01 * u).sides(6).steps(5)), spots([-.07, 0, 0, -6], [.08, 0, .02, 9])), on([.42, .1, 305]))
  },
  floor: ({ high, seed, way }) => mats([{ line: [[-5.9, .55], [-3.4, .75], [-1, 1.5], [.5, 1.35], [1.05, .4], [1.6, -.5]], wide: u => mix(.6, 1.15, u), tint: way }], high, seed),
  lives: c => part('sleeps').emit(friend('shells', c, { legs: false, lean: 82, arms: 168, nod: -84, look: 12, eyes: 0 }).lift(live(({ t }) => .27 + .016 * Math.sin(1.1 * t))), c.on([1.89, -1, 328])).emit(part('nightlight').shape(orb({ size: .17, detail: 1 })).tint('flower').fade('light').glow(live(({ t }) => present('shells', c.hour()) ? .75 + .2 * Math.sin(1.1 * t) : .1)), c.on([1.62, -.18, 0, 1.05])),
  around: [
    [P.oatsLow, { from: 1.4, to: 6.8, apart: .75, dense: ({ x, z, far, patch }) => z < 2.6 && z > -1.5 - .22 * Math.max(0, x + 1) ? 0 : .85 * patch(2.6) * soft(7, 4.6, far), size: [.6, .95], turn: 90 }], [P.straw, { from: .5, to: 6.6, apart: .6, dense: ({ x, z }) => z < 2.2 && z > -.8 - .26 * Math.max(0, x + 2.5) ? 0 : .4 }],
    [P.blooms, { from: .7, to: 6, apart: .6, dense: ({ x, z, patch }) => z < 1.9 && z > -.9 - .3 * Math.max(0, x + 2) ? 0 : .7 * patch(1.6), size: [.5, .85] }], [P.shingle, { to: 6, apart: 1, dense: ({ z }) => Math.abs(z) < .7 ? .15 : .35 }],
  ],
  views: { portrait: { from: [-3, 1.8, 8.8], look: [0, .95, -.2], lens: 48 }, close: { from: [.1, 1.05, 1.9], look: [1.8, .62, -.75], lens: 50 }, far: { from: [-14, 3, 28], look: [0, 1.2, 0], lens: 24 } },
})
// #endregion
