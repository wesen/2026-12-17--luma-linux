// What people leave behind, as small things for the scenes of a history (relics.js). Each stands with its foot at 0 and looks to the front (+z). The first argument, c, is what a scene is told (findkit.js): c.trace says whose it is, and how many years ago.
import { part, clamp, noise, mix } from './core.js'
import { shape, Sheet, tube, turned, blade, orb, coil } from './shapes.js'
import { sheet, rope as cord } from './forms.js'
import { box, band, weld } from './forge.js'
import { blend } from './palettes.js'
import { bars, block, bundle, cos, kept, sin, spots } from './findkit.js'
import { chalk, colorOf, crestOf } from './chalk.js'
import { colorsOf, inChalk, ribbons, slab, WHITE } from './chalkrock.js'
import { mats } from './findkit.js'
import { plants as P } from './regions/shared.js'

export const once = spots([0, 0, 0]), TAU = 2 * Math.PI
const hex = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('')

// #region matter
// Wood turns gray, stone gets moss, iron rusts, and cloth loses its color. After two hundred years all of it has happened.
export const gone = c => clamp((c.trace.age ?? 90) / 200)
export const woody = c => p => p.marks('bark').tint(blend('wood', 'stone', .1 + .65 * gone(c))).shade('stain')
export const stony = c => p => p.marks((c.trace.age ?? 90) > 60 ? 'mossy' : 'stone').tint('stone').shade('ridge')
export const rusty = c => p => p.marks('metal').wear(.25 + .6 * gone(c)).tint(blend('slate', 'flower', .15 + .45 * gone(c))).shade('stain').fade('stone')
export const clay = (tint = 'flower') => p => p.marks('stone').grain(1.8).tint(blend(tint, 'straw', .35)).shade('wine').fade('straw')
export const straw = p => p.marks('agate').grain(2.2).tint('straw').shade('stain').fade('sun')
export const black = p => p.tint('ink').shade('ink').tone('black')
export const wax = p => p.marks('skin').tint('sun').shade('stain').fade('foam')
export const dyed = (c, sign = c.trace.sign, k = .55) => p => { const a = hex(colorOf(sign), '#a89f98', k * gone(c)); return p.marks('leaf').tint(a).shade(hex(a, '#2a1d44', .5)).fade(hex(a, '#ffffff', .25)) }
export const bony = p => p.marks('skin').tint('foam').shade('stone').fade('sun')
// The color of the shell in the middle of the island.
export const shelly = p => p.marks('stone').grain(.35).tint('stone').shade(blend('range', 'ridge', .55)).fade('foam')
// #endregion

// #region light
// For whatever there is many of: a leaf of four triangles, and a block with twelve.
export const leaflet = (long, wide, curl = .5) => shape('leaflet', () => { const s = new Sheet(), c = .3 * curl * long, k = .16 * wide; for (const [x, y, z, u, v] of [[0, 0, 0, 0, .5], [-wide / 2, .52 * long, .35 * c + k, .5, 0], [0, .5 * long, .3 * c, .5, .5], [wide / 2, .52 * long, .35 * c + k, .5, 1], [0, long, c, 1, .5]]) s.vertex([x, y, z], u, v); s.index.push(0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4); return s })
export const brick = (w, h, d) => shape('brick', () => { const s = new Sheet(); for (const [axis, side] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const [b, c] = [0, 1, 2].filter(k => k !== axis), first = s.along.length; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[axis] = side; p[b] = i; p[c] = j; s.vertex([p[0] * w / 2, (p[1] + 1) * h / 2, p[2] * d / 2], (p[1] + 1) / 2, (i + 1) / 2) } const flip = (axis === 1) !== (side > 0); s.index.push(...flip ? [first, first + 2, first + 1, first, first + 3, first + 2] : [first, first + 1, first + 2, first, first + 2, first + 3]) } return s })
// #endregion

// Spots that lie on the land, for whatever is so long that the land under it is not level: [x, y above the ground, z, turn].
export const grounded = (c, ...list) => spots(...list.map(([x, y, z, a = 0]) => [x, y + c.high(x, z), z, a]))

// #region emblem
// Two signs in one: that of a village that belongs to both.
export const emblem2 = (a, b, size = .2) => part('emblem').emit(emblem(a, size), once).emit(emblem(b, size * .62), spots([0, 0, .012]))
// The sign of a people: cut in, and painted in its color. size: from its middle to its edge, in meters.
const lines = (sign, wide) => kept(`crest ${sign} ${wide}`, () => ribbons(crestOf(sign, wide), (x, y, o = 0) => [x, y, o], { colors: null, least: .001 }))
// chalky: drawn, and not cut in.
const CALLED = { comb: 'A comb', ring: 'A ring with a dot', wave: 'A wave', leaf: 'A leaf', dots: 'Two dots', strokes: 'Three strokes' }
export const emblem = (sign, size = .16, { paint = true, chalky = false } = {}) => { if (chalky) return part(CALLED[sign]).emit(inChalk(part('chalk')).tint(hex(WHITE, colorOf(sign), .4)).size(size).shape(lines(sign, .3)), once); const g = part(CALLED[sign]).emit(black(part('cut')).size(size).shape(lines(sign, .42)), once); return paint ? g.emit(part('paint').marks('skin').tone('white').tint(colorOf(sign)).shade(colorOf(sign)).size(size).shape(lines(sign, .22)).follow([0, 0, .006]), once) : g }
// #endregion

// #region vessels
const spun = (name, line, sides = 11, steps = line.length + 2) => kept(name, () => turned(line).sides(sides).steps(steps))
export const bowl = () => spun('bowl', [[.03, 0], [.07, .006], [.11, .045], [.13, .1], [.12, .1], [.095, .05], [0, .025]]), lid = () => spun('lid', [[.135, .096], [.11, .13], [.045, .15], [.03, .175], [0, .18]], 11, 6), plate = () => spun('plate', [[.05, 0], [.12, .012], [.15, .03], [.14, .034], [.1, .018], [0, .014]], 12, 6)
export const jarShape = () => spun('jar', [[.18, 0], [.32, .22], [.35, .5], [.22, .8], [.17, .87], [.22, .96], [.2, 1], [.14, .97], [.13, .86], [0, .8]], 13, 16), wrapped = () => spun('jar seal', [[.225, .94], [.21, 1.02], [.1, 1.06], [0, 1.065]], 12, 5), potShape = () => spun('pot', [[.13, 0], [.19, .24], [.22, .25], [.22, .3], [.18, .3], [.17, .24], [0, .22]], 12, 9)
export const jar = (c, { high = 1, closed = false, sign = null, tint = 'flower' } = {}) => { let g = part('jar').emit(clay(tint)(part('belly')).size(high).shape(jarShape()), once); if (closed) g = g.emit(wax(part('seal')).size(high).shape(wrapped()), once); return sign ? g.emit(emblem(sign, .13 * high).follow([0, .52 * high, .355 * high]), once) : g }
export const pot = () => clay('flower')(part('pot')).shape(potShape())
export const can = c => part('can').emit(rusty(c)(part('body')).tint('mint').shape(kept('can', () => weld(turned([[.1, 0], [.1, .2], [.09, .21], [.08, .19], [0, .18]]).sides(10).steps(5), tube([[.08, .05, 0], [.2, .14, 0], [.27, .25, 0]], .016).sides(5).steps(4), tube([[-.09, .18, 0], [-.17, .16, 0], [-.16, .06, 0], [-.09, .04, 0]], .011).sides(4).steps(6), [orb({ size: .06, squash: .5, detail: 1 }), { at: [.28, .24, 0], roll: 40 }]))), once)
export const basket = c => straw(part('basket')).tint(blend('straw', 'wood', .3 * gone(c))).shape(kept('basket', () => weld(turned([[.17, 0], [.24, .1], [.27, .24], [.255, .245], [.22, .1], [0, .03]]).rough(.03, .1).sides(13).steps(9), tube([[-.26, .23, 0], [-.18, .46, 0], [0, .54, 0], [.18, .46, 0], [.26, .23, 0]], .017).sides(5).steps(10), band(.265, .018, { at: .235, sides: 5 }).steps(16))))
// #endregion

// #region tools
export const spoonShape = () => kept('spoon', () => weld(tube([[0, .2, 0], [0, .42, .01], [0, .6, 0]], .021).sides(5).steps(3), [orb({ size: .15, squash: 1.35, detail: 1 }), { at: [0, .02, 0], size: [1, 1, .4] }], [band(.026, .01, { sides: 4 }).steps(8), { at: [0, .62, 0], tilt: 90 }]))
export const spoon = c => woody(c)(part('spoon')).shape(spoonShape())
const grip = (c, sign, at, size = .035) => g => sign ? g.emit(emblem(sign, size).follow(at), once) : g
export const knife = (c, sign) => grip(c, sign, [0, .1, .03])(part('knife').emit(rusty(c)(part('blade')).shape(kept('blade', () => sheet((u, v) => [(.045 - .045 * u ** 3) * (2 * v - 1) * .7 + .012, .2 + .34 * u, .004], { rows: 5, columns: 2 }))), once).emit(woody(c)(part('grip')).shape(kept('grip', () => tube([[0, 0, 0], [0, .1, 0], [0, .21, 0]], .024).sides(6).steps(3))), once))
export const hammer = (c, sign, long = .5) => grip(c, sign, [0, .3 * long, .03])(part('hammer').emit(woody(c)(part('handle')).shape(kept('handle ' + long, () => tube([[0, 0, 0], [0, long, 0]], .022).sides(6).steps(2))), once).emit(rusty(c)(part('head')).shape(kept('head', () => box({ width: .22, height: .085, depth: .085, edge: .014 }))).follow([0, long - .05, 0]), once))
export const shovel = (c, sign) => grip(c, sign, [0, .62, .035], .045)(part('shovel').emit(woody(c)(part('handle')).shape(kept('shovel handle', () => weld(tube([[0, .3, 0], [.01, .8, 0], [0, 1.2, 0]], .021).sides(6).steps(4), tube([[-.09, 1.2, 0], [.09, 1.2, 0]], .021).sides(6).steps(1)))), once).emit(rusty(c)(part('blade')).shape(kept('shovel blade', () => sheet((u, v) => { const x = 2 * v - 1; return [.12 * x * (u < .25 ? .35 + 2.6 * u : 1), .02 + .32 * (1 - u) + .06 * x * x * u, .03 * (1 - x * x) - .02] }, { rows: 5, columns: 5 }))), once))
export const saw = (c, sign) => grip(c, sign, [-.42, .06, .03], .04)(part('saw').emit(rusty(c)(part('blade')).shape(kept('saw', () => sheet((u, v) => [-.3 + .8 * v, .14 * (1 - .45 * v) * u + (u < .1 ? (Math.round(24 * v) % 2 ? .016 : 0) : 0), 0], { rows: 2, columns: 24 }))), once).emit(woody(c)(part('grip')).shape(kept('saw grip', () => band(.075, .024, { sides: 6 }).steps(12))).follow([-.38, .07, 0]).tilt(90), once))
export const wheel = c => part('wheel').emit(woody(c)(part('rim')).tint(hex(colorOf(c.trace.sign), '#fff1d6', .32)).shape(kept('helm', () => weld([band(.34, .028, { sides: 6 }).steps(20), { tilt: 90 }], [orb({ size: .13, squash: .6, detail: 1 }), { tilt: 90, at: [0, 0, -.03] }], bars([0, 45, 90, 135].map(a => [[.47 * cos(a), .47 * sin(a), 0], [-.47 * cos(a), -.47 * sin(a), 0], .017]))))), once)
// #endregion

// #region cloth
export const cloth = (wide, high, sag = .06) => sheet((u, v) => { const x = v - .5; return [wide * x, -high * u, sag * Math.sin(9 * v + 2 * u) * u - .3 * sag * Math.cos(5 * v)] }, { rows: 4, columns: 7 })
export const line = (a, b, sag = .1, thick = .012) => cord(a, b, { sag, thick }).sides(4).steps(8)
export const shirt = (c, sign, size = 1, sleeves = 2) => dyed(c, sign)(part('shirt')).size(size).sway(.5).shape(kept(`shirt ${sleeves}`, () => bundle([cloth(.44, .52, .03)], ...Array.from({ length: sleeves }, (_, i) => [cloth(.15, .32, .015), { at: [(i % 2 ? -1 : 1) * .26, -.02 - .12 * (i >> 1), 0], roll: (i % 2 ? -1 : 1) * 38 }])))).emit(emblem(sign, .055, { paint: false }).follow([.1, -.1, .03]), once)
export const cushion = (c, sign = c.trace.sign, wide = .5) => dyed(c, sign)(part('cushion')).size(wide).shape(kept('cushion', () => orb({ size: 1, squash: .34, bumps: .05, detail: 2 })))
export const flag = (c, sign, high = 2.4) => part('flagpole').emit(woody(c)(part('pole')).shape(kept(`pole ${high}`, () => tube([[0, -.2, 0], [.02, high * .5, 0], [0, high, 0]], .026).sides(6).steps(4))), once).emit(dyed(c, sign, .4)(part('cloth')).sway(1.4).shape(kept('flag', () => sheet((u, v) => [.62 * v, -.36 * u * (1 - .25 * v), .05 * Math.sin(5 * v)], { rows: 3, columns: 7 }))).follow([.02, high - .03, 0]).emit(emblem(sign, .09, { paint: false }).follow([.26, -.17, .05]), once), once)
// #endregion

// #region furniture
export const bench = (c, { long = 1.6, worn = [-.4, .4] } = {}) => part('bench').emit(woody(c)(part('plank')).shape(kept(`bench ${long}`, () => weld([box({ width: long, height: .08, depth: .42, edge: .025 }), { at: [0, .4, 0] }]))), once).emit(stony(c)(part('foot')).shape(({ i }) => block(.26, .42, .38, 541 + i, { block: 5 })), spots([-.36 * long, 0, 0], [.36 * long, 0, 0, 40])).emit(black(part('worn')).tint('stain').shape(kept('worn', () => turned([[.2, 0], [.1, .008], [0, .009]]).sides(12).steps(3))).size([1, 1, .75]), spots(...worn.map(x => [x, .482, 0])))
export const stool = c => woody(c)(part('stool')).shape(kept('stool', () => weld([turned([[.17, 0], [.18, .03], [.17, .055], [0, .06]]).sides(11).steps(4), { at: [0, .34, 0] }], bars([0, 120, 240].map(a => [[.19 * sin(a), 0, .19 * cos(a)], [.1 * sin(a), .36, .1 * cos(a)], .02])))))
export const chair = c => woody(c)(part('chair')).shape(kept('chair', () => weld([box({ width: .44, height: .05, depth: .42, edge: .014 }), { at: [0, .4, 0] }], [box({ width: .42, height: .12, depth: .035, edge: .012 }), { at: [0, .78, -.2] }], bars([[-.19, -.18, .9], [.19, -.18, .9], [-.19, .18, .4], [.19, .18, .4]].map(([x, z, y]) => [[x, 0, z], [x, y, z], .022])))))
export const bed = (c, sign = c.trace.sign, { round = false } = {}) => round ? part('bed').emit(woody(c)(part('nest')).shape(kept('round bed', () => bundle(...Array.from({ length: 26 }, (_, i) => { const a = 13.8 * i, r = .62 + .06 * Math.sin(7 * i); return tube([[r * sin(a), .06 + .2 * ((i % 5) / 5), r * cos(a)], [(r + .05) * sin(a + 34), .16 + .2 * ((i % 4) / 4), (r + .05) * cos(a + 34)], [r * sin(a + 70), .08 + .22 * ((i % 3) / 3), r * cos(a + 70)]], .026).sides(4).steps(4) })))), once).emit(cushion(c, sign, 1.02).follow([0, .1, 0]), once)
  : part('bed').emit(woody(c)(part('frame')).shape(kept('bed', () => weld([box({ width: .8, height: .14, depth: 1.7, edge: .025 }), { at: [0, .16, 0] }], [box({ width: .84, height: .5, depth: .06, edge: .02 }), { at: [0, .1, -.84] }], [box({ width: .84, height: .3, depth: .06, edge: .02 }), { at: [0, .1, .84] }], bars([[-.36, -.8], [.36, -.8], [-.36, .8], [.36, .8]].map(([x, z]) => [[x, 0, z], [x, .3, z], .035]))))), once).emit(dyed(c, sign)(part('cover')).shape(kept('cover', () => sheet((u, v) => { const x = 2 * v - 1; return [.44 * x, .33 - .16 * Math.abs(x) ** 5 + .015 * Math.sin(11 * u + 4 * v), -.35 + 1.15 * u] }, { rows: 7, columns: 9 }))), once).emit(part('pillow').marks('leaf').tint('foam').shade('stone').shape(kept('pillow', () => box({ width: .56, height: .12, depth: .3, edge: .05 }))).follow([0, .3, -.6]), once)
export const lantern = (c, { high = 1.9, lit = false, sign = null } = {}) => { const g = part('lantern').emit(woody(c)(part('post')).shape(kept(`lantern post ${high}`, () => weld(tube([[0, -.2, 0], [.03, high * .6, 0], [0, high + .15, 0]], .045).sides(6).steps(5), tube([[0, high, 0], [.2, high + .08, 0], [.36, high + .02, 0]], .025).sides(5).steps(4)))), once).emit(rusty(c)(part('cage')).shape(kept('cage', () => weld(turned([[.03, .34], [.12, .29], [.13, .26]]).sides(8).steps(3), turned([[.12, 0], [.12, .03], [0, .035]]).sides(8).steps(2), bars([45, 135, 225, 315].map(a => [[.105 * sin(a), .02, .105 * cos(a)], [.105 * sin(a), .28, .105 * cos(a)], .009]))))).follow([.36, high - .33, 0]), once).emit((lit ? part('flame').tint('light').fade('flower').glow(1) : part('flame').tint('stain').shade('ink')).shape(kept('flame', () => orb({ size: .13, squash: 1.2, detail: 1 }))).follow([.36, high - .28, 0]), once); return sign ? g.emit(emblem(sign, .07).follow([.36, high - .17, .115]), once) : g }
export const oillamp = (c, lit = true) => part('oillamp').emit(clay('sun')(part('dish')).shape(spun('oillamp', [[.05, 0], [.09, .03], [.1, .06], [.05, .075], [.03, .06], [0, .055]], 9, 7)), once).emit((lit ? part('flame').tint('light').fade('flower').glow(1) : black(part('wick'))).shape(kept('small flame', () => turned([[0, 0], [.022, .03], [.014, .07], [0, .1]]).sides(6).steps(4))).follow([.05, .06, 0]), once)
// #endregion

// #region houses
// A round house with a roof of straw. doors: one or two, each with a sign above it. lit: a light in its window. shut: shutters. low: a second door for goats. size: 1 is 2.5 meters high.
const WALL = 1.12, arch = (a, w, h, r, y0 = 0) => sheet((u, v) => { const x = 2 * v - 1, y = y0 + h * u, k = u > .62 ? Math.sqrt(Math.max(0, 1 - ((u - .62) / .38) ** 2)) : 1, b = a + w * x * k; return [r * sin(b), y, r * cos(b)] }, { rows: 7, columns: 5 }), archframe = (a, w, h, r, y0 = 0, plain = false) => tube([[-1, 0], [-1, .5], [-.86, .76], [-.5, .95], [0, 1.02], [.5, .95], [.86, .76], [1, .5], [1, 0]].map(([x, u]) => [r * sin(a + w * x), y0 + h * u, r * cos(a + w * x)]), .04).sides(plain ? 4 : 5).steps(plain ? 8 : 16)
// A board above a door, on the edge of the roof.
export const signboard = (c, sign, size = .15) => part('signboard').tilt(-9).emit(woody(c)(part('board')).shape(kept(`signboard ${size}`, () => box({ width: 3 * size, height: 2.5 * size, depth: .04, edge: .012 }))), once).emit(emblem(sign, size), spots([0, 1.25 * size, .024]))
const pane = (a, y, high, wide, r) => sheet((u, v) => { const b = a + wide * u * Math.sin(TAU * v); return [r * sin(b), y + high * u * Math.cos(TAU * v), r * cos(b)] }, { rows: 1, columns: 14 })          // a round window in a round wall
export const hut = (c, { signs = [c.trace.sign], lit = false, shut = false, low = false, leaf = null, plain = false, tint = 'straw', plaster = null } = {}) => {
  const two = signs.length > 1, at = signs.map((_, i) => two ? (i ? 30 : -30) : 0); let g = part('hut').emit((plaster ? p => clay(tint)(p).tint(plaster).fade(plaster) : p => clay(tint)(p).fade('foam'))(part('wall')).shape(kept(`hut wall ${plain}`, () => turned([[WALL + .04, -.2], [WALL + .04, .1], [WALL, .8], [WALL - .08, 1.42]]).rough(.018, .5).sides(plain ? 14 : 22).steps(plain ? 2 : 5))), once).emit(straw(part('roof')).tint(blend('straw', 'stone', .45 * gone(c))).shape(kept(`hut roof ${plain}`, () => turned([[1.5, 1.16], [1.56, 1.22], [1.2, 1.62], [.62, 2.12], [.16, 2.46], [.13, 2.6], [0, 2.63]]).rough(.04, .4).sides(plain ? 13 : 20).steps(plain ? 6 : 10))), once)
    .emit((leaf ? woody(c)(part('door')) : black(part('door'))).shape(bundle(...at.map(a => arch(a, 14.5, 1.12, WALL + .045)))), once).emit(woody(c)(part('frame')).shape(bundle(...at.map(a => archframe(a, 15.5, 1.12, WALL + .06, 0, plain)))), once).emit(stony(c)(part('step')).shape(({ i }) => block(.6, .16, .4, 561 + i, { block: 5 })), spots(...at.map(a => [1.42 * sin(a), 0, 1.42 * cos(a), a])))
  signs.forEach((s, i) => { if (s) g = g.emit(signboard(c, s), spots([1.55 * sin(at[i]), 1.17, 1.55 * cos(at[i]), at[i]])) }); const w = two ? 78 : 52
  g = g.emit((lit ? part('window').tint('light').fade('flower').glow(1) : black(part('window'))).shape(kept(`window ${w}`, () => pane(w, .84, .18, 9, WALL + .05))), once)
  if (leaf) g = at.reduce((q, a) => q.emit(emblem2(...leaf, .19).turn(a).follow([(WALL + .06) * sin(a), .56, (WALL + .06) * cos(a)]), once), g)
  if (shut) g = g.emit(woody(c)(part('shutters')).shape(kept('shutters', () => weld(...[-1, 1].map(s => [box({ width: .2, height: .4, depth: .035, edge: .01 }), { at: [(WALL + .09) * sin(w + s * 5.4), .64, (WALL + .09) * cos(w + s * 5.4)], turn: w }])))), once)
  if (low) g = g.emit(black(part('low')).shape(arch(-62, 9, .56, WALL + .045)), once).emit(woody(c)(part('low frame')).shape(archframe(-62, 10, .56, WALL + .06)), once)
  return g
}
// A small house whose front is open, as a stage is, so that one sees what stands in it. Its floor lies .06 above the ground.
export const openhouse = (c, { wide = 1.45, high = 1.4, tint = 'straw', sign = null, open = 62 } = {}) => {
  const g = part('openhouse').emit(clay(tint)(part('wall')).fade('foam').shape(kept(`open wall ${wide} ${high}`, () => sheet((u, v) => { const a = open + (360 - 2 * open) * v, r = wide * (1.03 - .05 * u) + .02 * Math.sin(9 * v); return [r * sin(a), -.15 + (high + .15) * u, r * cos(a)] }, { rows: 3, columns: 17 }))), once)
    .emit(woody(c)(part('posts')).shape(kept(`open posts ${wide} ${high}`, () => weld(...[-1, 1].map(s => tube([[s * wide * 1.02 * sin(open), -.2, wide * 1.02 * cos(open)], [s * wide * 1.0 * sin(open), high + .16, wide * .99 * cos(open)]], .055).sides(6).steps(2)), tube([[-wide * sin(open) - .1, high + .13, wide * cos(open)], [0, high + .2, wide * cos(open) + .1], [wide * sin(open) + .1, high + .13, wide * cos(open)]], .05).sides(6).steps(5)))), once)
    .emit(straw(part('roof')).tint(blend('straw', 'stone', .45 * gone(c))).shape(kept(`open roof ${wide}`, () => turned([[wide * 1.02, .06], [wide * 1.3, -.1], [wide * 1.33, -.04], [wide * .95, .3], [wide * .45, .72], [.13, .98], [.1, 1.1], [0, 1.12]]).rough(.03, .4).sides(18).steps(9))).tilt(-9).follow([0, high + .02, 0]), once)
    .emit(woody(c)(part('boards')).shape(kept(`open floor ${wide}`, () => weld(...Array.from({ length: 7 }, (_, i) => { const x = (i - 3) * wide * .28, l = 2 * Math.sqrt(Math.max(.05, wide * wide - x * x)) - .1; return [box({ width: wide * .265, height: .05, depth: l, edge: .01 }), { at: [x, 0, 0] }] })))), once)
  return sign ? g.emit(emblem(sign, .13).follow([0, high + .2, wide * cos(open) + .17]), once) : g
}
// What is left of a house after a long time: a low ring of stones, open to the front, a beam, and what stood in it.
export const ruin = (c, { wide = 2.1 } = {}) => part('ruin').emit(stony(c)(part('stones')).shape(kept(`ruin ${wide}`, () => bundle(...Array.from({ length: 26 }, (_, i) => { const a = 42 + 276 * i / 25, high = .3 + .75 * noise(i * .31, 4) * Math.sin(Math.PI * i / 25) + .1, r = wide * (1 + .03 * Math.sin(5 * i)); return [block(wide * .26, high, .34, 571 + i % 7, { block: 4 }), { at: [r * sin(a), -.06, r * cos(a)], turn: a }] })))), once).emit(woody(c)(part('beam')).shape(kept(`ruin beam ${wide}`, () => weld(tube([[-wide * .9, .75, -wide * .35], [0, .62, -wide * .5], [wide * .75, .34, -wide * .62]], .07).sides(6).steps(4)))), once)
// #endregion

// #region others
export const post = (c, high = 1.6, r = .07, lean = 5) => woody(c)(part('post')).roll(lean * gone(c)).shape(kept(`post ${high} ${r}`, () => tube([[0, -.25, 0], [.01, high * .5, 0], [0, high - .03, 0], [0, high, 0]], u => r * (1 - .18 * u) * (u > .985 ? .55 : 1)).sides(7).steps(6)))
export const boulder = (c, w, h, d, seed) => stony(c)(part('stone')).shape(block(w, h, d, seed, { block: 4 }))
export const shellShape = () => kept('shell', () => coil({ turns: 2.5, growth: 2.3, size: .5, open: .5, rise: .32 }).steps(46).sides(11))
export const shellOf = (size = 1) => part('shell').emit(part('coil').marks('skin').tint('foam').shade('petal').fade('sun').size(size).lift(.52 * size).shape(shellShape()), once)
// A tree without leaves, for whatever hangs on it. It leans to the right, and its branch is so many meters above the ground.
export const deadtree = (c, high = 3.4) => part('tree').marks('mossy').tint('wood').shade('stain').shape(kept(`deadtree ${high}`, () => bundle(tube([[-.5, -.2, 0], [-.42, high * .35, .02], [-.12, high * .7, 0], [.1, high, -.05]], u => .24 - .14 * u).sides(8).steps(8), tube([[-.2, high * .62, 0], [.55, high * .8, .05], [1.35, high * .82, 0]], u => .11 - .06 * u).sides(6).steps(6), tube([[-.3, high * .5, 0], [-.9, high * .72, -.1], [-1.15, high * .95, 0]], u => .09 - .06 * u).sides(5).steps(5), tube([[.05, high * .92, 0], [.5, high * 1.12, .1]], u => .06 - .04 * u).sides(5).steps(3), ...[20, 140, 250].map(a => tube([[-.5, .25, 0], [-.5 + .5 * sin(a), .02, .5 * cos(a)], [-.5 + .8 * sin(a), -.12, .8 * cos(a)]], u => .12 - .09 * u).sides(5).steps(3)))))
// Prints in the ground: of a bare foot, of a shoe, of a knee, and of a small hand. They point to the front.
const flat = (name, ring) => kept(name, () => shape(name, () => { const s = new Sheet(); for (const [x, z, a, b, turn = 0] of ring) { const n = a > .03 ? 8 : 5, first = s.along.length, [p, q] = [cos(turn), sin(turn)]; for (let i = 0; i < n; i++) { const t = TAU * (i + .5) / n, u = a * Math.sin(t), w = b * Math.cos(t); s.vertex([x + u * p + w * q, .012, z + w * p - u * q], 0, i / n); if (i > 1) s.index.push(first, first + i - 1, first + i) } } return s }))
export const PRINTS = { bare: () => flat('bare', [[0, -.05, .05, .085], [.005, .06, .058, .05], [-.045, .125, .017, .02], [-.012, .135, .015, .019], [.018, .132, .014, .017], [.045, .12, .013, .015]]), shoe: () => flat('shoe', [[0, -.09, .052, .055], [.005, .06, .064, .095]]), knee: () => flat('knee', [[0, 0, .07, .08]]), palm: () => flat('palm', [[0, 0, .045, .045], [-.045, .055, .012, .03, -24], [-.016, .072, .012, .034, -8], [.014, .072, .012, .034, 8], [.044, .052, .012, .028, 24], [.062, 0, .012, .026, 70]]), round: () => flat('round', [[0, 0, .1, .1]]), hoof: () => flat('hoof', [[-.025, 0, .02, .045, 8], [.025, 0, .02, .045, -8]]) }
export const prints = (kind, list, tint = 'stain') => black(part('prints')).tint(tint).shade(tint).shape(bundle(...list.map(([x, z, turn = 0, size = 1, y = 0]) => [PRINTS[kind](), { at: [x, y + .004, z], turn, size: [size, 1, size] }])))
// The same on uneven ground: every print lies on the land.
export const tracks = (c, kind, list, tint) => prints(kind, list.map(([x, z, turn = 0, size = 1]) => [x, z, turn, size, c.high(x, z)]), tint)
// Steps of two feet along a line [[x, z], …], a pace of so many meters.
export const trail = (points, pace = .62, wide = .11) => { const out = []; let k = 0; for (let i = 1; i < points.length; i++) { const [a, b] = [points[i - 1], points[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (let d = i > 1 ? pace : 0; d < l; d += pace, k++) { const s = k % 2 ? 1 : -1; out.push([a[0] + u[0] * d + s * wide * u[1], a[1] + u[1] * d - s * wide * u[0], Math.atan2(u[0], u[1]) * 57.3 + 5 * s]) } } return out }
// A piece of the wall of the great shell that comes forward a little, for whatever leans on it or is cut into it. Its face lies so many meters behind the middle of the scene. face(x, y, out) as in slab.
// open: what goes through it, { hole | crack | door | mouse: [x, y, half its width, its height] }, and closed: false paints no darkness into it.
const OUTLINES = { hole: ([x, y, w, h]) => Array.from({ length: 18 }, (_, i) => [x + w * Math.sin(TAU * i / 18), y + h / 2 * (1 + Math.cos(TAU * i / 18))]), crack: ([x, y, w, h]) => [[-1, 0], [-.8, .16], [-.95, .3], [-.5, .47], [-.62, .6], [-.2, .78], [-.12, 1], [.12, .9], [.3, .72], [.24, .6], [.62, .44], [.6, .3], [.98, .17], [.9, 0]].map(([a, b]) => [x + w * a, y + h * b]), door: ([x, y, w, h]) => [[-1, 0], [-1, .3], [-1, .62], [-.88, .8], [-.55, .95], [0, 1], [.55, .95], [.88, .8], [1, .62], [1, .3], [1, 0]].map(([a, b]) => [x + w * a, y + h * b]) }; OUTLINES.mouse = OUTLINES.door
export const wall = (c, { wide = 3.6, high = 2.5, back = .8, seed = 1, open = [], lean = 5 } = {}) => {
  const w = slab({ wide, high, deep: 1.4, lean, seed: seed + c.seed % 7, paint: shelly }), face = (x, y, out = 0) => { const [a, b, d] = w.face(x, y, out); return [a, b, d - back] }, name = `wall ${wide} ${high} ${seed + c.seed % 7}`
  const g = open.reduce((g, o) => { const [kind] = Object.keys(o), at = o[kind], ring = OUTLINES[kind](at), m = ring.length, mid = [at[0], at[1] + at[3] * .45], id = `${name} ${kind} ${at}`
    const deep = kept(`${id} dark`, () => sheet((u, v) => { const q = v * m, i = Math.min(Math.floor(q), m - 1), k = q - i, a = ring[i], b = ring[(i + 1) % m]; return w.face(mix(mid[0], mix(a[0], b[0], k), u), mix(mid[1], mix(a[1], b[1], k), u), .014) }, { rows: 2, columns: m }))
    const rim = kept(`${id} rim`, () => tube([...ring, ...kind === 'hole' ? [ring[0]] : []].map(([x, y]) => w.face(x, y, .01)), kind === 'mouse' ? .012 : kind === 'crack' ? .028 : .05).sides(5).steps(2 * m)); return (o.closed ? g : g.emit(black(part('dark')).shape(deep), once)).emit(shelly(part('rim')).tint(blend('stone', 'ridge', .35)).shape(rim), once) }, part('wall').follow([0, 0, -back]).emit(w.part, once))
  return { part: g, face, wide, high }
}
export const boatShape = (long = 3) => kept(`boat ${long}`, () => { const at = (k, inside) => sheet((u, v) => { const x = 2 * v - 1, w = .3 * long * Math.max(0, 1 - Math.abs(x) ** 2.4) ** .7 * k, a = Math.PI * (u - .5), rise = .11 * long * x * x; return [long / 2 * x * (inside ? .96 : 1), rise + .16 * long * (1 - Math.cos(a)) * k + (inside ? .05 : 0), w * Math.sin(a)] }, { rows: 8, columns: 14 }); return weld(at(1), at(.9, true)) })
// #endregion

// #region marks
// Two of them have left a mark wherever they were together: a red thread, knots that are tied the other way round, strokes in groups of five, a whistle, the print of a stick, a hat, or small drawings.
// hang: where something can hang. on: a point of a face, [x, y, z, turn, tilt]. walk: the way on which they came, [[x, z], …]. low: the drawings are no higher than a knee.
const strokes = n => Array.from({ length: n }, (_, i) => { const k = Math.floor(i / 5), j = i % 5, x = .3 * k, y = .012 * Math.sin(7 * i); return j < 4 ? [[x + .045 * j, y, .02], [x + .045 * j + .008, .15 + y, .017]] : [[x - .035, .035, .02], [x + .17, .125, .018]] }).map(points => ({ points, own: false, pale: 0 }))
const doodle = seed => kept(`doodle ${seed % 3}`, () => { const d = chalk([[['A', 'small'], 'touch', ['B', 'small'], 'beside', ['shell', 'breath']], [['A', 'small'], 'beside', ['giant']], [['B', 'small'], 'beside', ['boat'], 'beside', ['A', 'small']]][seed % 3]).by('ring').also('comb').seed(seed % 3 + 2), [a, b, e, f] = d.box, k = Math.min(.66 / (e - a), .22 / (f - b)); return ribbons({ lines: d.lines }, (x, y, o = 0) => [k * (x - (a + e) / 2), k * (y - (b + f) / 2), o], { size: k, thick: 1.5, colors: null }) })
export const straws = (size = 1) => part('hat').size(size).emit(straw(part('brim')).shape(kept('straw hat', () => turned([[.24, 0], [.235, .012], [.12, .02], [.108, .1], [.055, .145], [0, .15]]).sides(14).steps(9))), once).emit(part('band').tint('red').shade('wine').shape(kept('hat band', () => turned([[.123, .018], [.12, .045], [.115, .045]]).sides(12).steps(2))), once)
export const whistle = (tint = 'flower') => part('whistle').emit(clay(tint)(part('clay')).shape(kept('whistle', () => weld(tube([[0, .08, 0], [0, .03, 0], [0, -.04, .01], [.005, -.1, .02]], u => .02 + .03 * Math.sin(Math.PI * Math.min(1, .25 + u * .8))).sides(7).steps(7), [band(.018, .007, { sides: 4 }).steps(7), { at: [0, .09, 0], tilt: 90 }]))), once).emit(black(part('holes')).shape(kept('whistle holes', () => weld(...[-.02, .02, -.055].map(y => [orb({ size: .016, detail: 0 }), { at: [0, y, .05 - .1 * Math.abs(y)] }])))), once)
export const marked = (c, g, { hang = [0, 1, 0], on = null, walk = [[1.6, 2.4], [.3, .7]], low = false } = {}) => {
  const { mark, seed = 1 } = c.trace, put = (p, at) => g.emit(p.follow(at.slice(0, 3)), once), face = on ?? [hang[0], hang[1] - .3, hang[2], 0, 0], flat = p => p.turn(face[3] ?? 0).tilt(face[4] ?? 0)
  if (mark === 'thread') return put(part('thread').marks('leaf').tint('red').shade('wine').sway(1.6).shape(kept('red thread', () => weld(band(.035, .011, { sides: 4 }).steps(9), tube([[0, 0, .03], [.04, -.1, .05], [.02, -.24, .04], [.07, -.36, .05]], .009).sides(4).steps(6), tube([[0, 0, .03], [-.05, -.08, .05], [-.04, -.2, .05], [-.08, -.27, .04]], .009).sides(4).steps(6), tube([[0, 0, .03], [.07, .05, .04], [.1, 0, .04], [0, 0, .03], [-.08, .05, .04], [-.1, 0, .04], [0, 0, .03]], .009).sides(4).steps(12)))), hang)
  if (mark === 'left') return put(straw(part('knots')).sway(1).shape(kept('knots', () => weld(tube([[0, .02, 0], [.01, -.25, .02], [-.01, -.52, 0]], .015).sides(5).steps(5), ...[-.1, -.23, -.36, -.5].map((y, i) => [weld(band(.034, .019, { sides: 4 }).steps(6), [orb({ size: .055, detail: 0 }), { at: [.012, -.026, .01] }]), { at: [.008 * Math.sin(3 * i), y, .012], tilt: 24, turn: 40 * i }])))), hang)
  if (mark === 'whistle') return put(part('hung').emit(part('cord').tint('red').shade('wine').shape(kept('whistle cord', () => weld(tube([[0, 0, 0], [.02, -.1, .02], [0, -.17, .02]], .007).sides(4).steps(3), tube([[0, 0, 0], [-.02, -.1, .015], [0, -.17, .02]], .007).sides(4).steps(3)))), once).emit(whistle('sun').size(1.2), spots([0, -.27, .02])), hang)
  if (mark === 'hat') return put(straws(/too large/.test(c.trace.says) ? 1.25 : .95).tilt(70), [hang[0], hang[1] - .08, hang[2] + .04])
  if (mark === 'stick') { const steps = trail(walk, .5, .09), dots = steps.filter((_, i) => i % 2).map(([x, z, a]) => [x + .24 * cos(a), z - .24 * sin(a), a, .38]); return g.emit(tracks(c, 'shoe', steps.map(([x, z, a]) => [x, z, a, 1.15])), once).emit(tracks(c, 'round', dots), once) }
  if (mark === 'counts') return put(flat(inChalk(part('strokes')).tint(colorsOf({ hands: [c.trace.sign, c.trace.own] })[0]).shape(kept('strokes', () => ribbons({ lines: strokes(13) }, (x, y, o = 0) => [x - .36, y - .07, o], { colors: null, thick: 1.2 }))).size(low ? .8 : 1)), face)
  if (mark === 'draws') return put(flat(inChalk(part('doodle')).tint(colorsOf({ hands: [c.trace.sign, c.trace.own] })[0]).shape(doodle(seed))), face)
  return g
}
// #endregion

// #region scenes
// A table for scenes, and what they have in common: so many meters wide and high, a trodden patch, and low plants around it. room, high, worn, and all else may be functions of c. more: further patches of ground, as mats() takes them.
const of = (v, c) => typeof v === 'function' ? v(c) : v
// Something that lies low in the grass has nothing in front of it, so that whoever comes sees it.
const meadow = c => { const r = c.room, low = c.high_ < .85, free = ({ x, z }) => low && z > -.2 * r && Math.abs(x) < .7 * r + .5 * Math.max(0, z) ? 0 : 1; return [[P.straw, { from: .8 * r, to: 1.9 * r + 1, apart: .75, dense: s => .55 * free(s) * s.patch(2) }], [P.fernlet, { from: .85 * r, to: 1.7 * r + 1, apart: 1.1, dense: s => .5 * free(s) * s.patch(1.7, 1), size: [.5, .9] }], [P.blooms, { from: .7 * r, to: 1.8 * r + 1, apart: .62, dense: s => .6 * free(s) * s.patch(1.5, 2), size: [.45, .8] }]] }
export const album = () => { const table = {}; return [table, (key, { room = 1.8, high = 1.2, worn = .62, more = null, floor, views, around = meadow, ...made }) => { const own = c => Object.assign(c, { room: of(room, c), high_: of(high, c) }); table[`past ${key}`] = { home: 'moor', most: 1700, sun: [-138, 42], room, tall: high, ...made, ...(made.still && { still: c => made.still(own(c)) }), ...(made.moves && { moves: c => made.moves(own(c)) }), ...(made.lives && { lives: c => made.lives(own(c)) }),
  around: c => of(around, own(c)), floor: floor ?? (c => { own(c); const trod = of(worn, c), l = [...(trod ? [{ at: [0, .12 * c.room], radius: trod * c.room, tint: c.way, long: 1.15, wild: .35 }] : []), ...of(more, c) ?? []]; return l.length ? mats(l, c.high, c.seed) : null }),
  views: c => { own(c); const r = c.room, h = c.high_; return { portrait: { from: [.45 * r + .7, Math.max(1.35, .8 * h), 1.55 * r + 2.6], look: [0, .42 * h, 0], lens: 44 }, close: { from: [.3 * r + .2, Math.max(1, .7 * h), .8 * r + 1.3], look: [0, .4 * h, 0], lens: 44 }, far: { from: [5, 2, 30], look: [0, .5 * h, 0], lens: 22 }, ...of(views, c) } } } }] }
// #endregion
export { slab }
