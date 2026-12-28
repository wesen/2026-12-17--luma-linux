// What a history leaves behind (saga.js): every trace of it is one of these scenes, and takes from the trace whose sign it bears, how many there are, and how old it is. oddities.js says how a scene is written.
import { part, mix, noise } from './core.js'
import { tube, turned, blade, orb, coil } from './shapes.js'
import { sheet } from './forms.js'
import { box, weld } from './forge.js'
import { plants as P } from './regions/shared.js'
import { bars, block, bundle, mats, old, rock, sin, cos, spots, wood } from './findkit.js'
import { chalk } from './chalk.js'
import { onRock, slab, ribbons, colorsOf, inChalk, WHITE } from './chalkrock.js'

import { remnants } from './remnants.js'
import { dwelt } from './dwelt.js'
import { toils } from './toils.js'
import { atshell } from './atshell.js'

export const relics = { ...remnants, ...dwelt, ...toils, ...atshell }
// Which scene shows a trace? null: none yet, or the large things of the island tell it themselves.
export const sceneOf = t => {
  const { key, says = '' } = t; if (key === 'chalk') return t.sentence ? 'chalk' : null; if (key === 'key') return 'key'
  const name = key === 'washing' && /Smoke/.test(says) ? 'smoke' : key; return relics[`past ${name}`] ? `past ${name}` : null
}
const scene = (key, made) => { relics[key] = made }, once = spots([0, 0, 0]), planned = make => { const kept = new WeakMap(); return c => { const k = c.trace.it ?? c.trace; if (!kept.has(k)) kept.set(k, make(c)); return kept.get(k) } }

// ---------------------------------------------------------------- chalk

// #region chalk
// A drawing on a rock that is made for it. The sentence comes from the history. What others have done to the drawing later is not always in the sentence, but it always follows from it: whoever sleeps gets stakes or a pillow, and the giant gets a hat.
const has = (sentence, ...all) => sentence.some(t => Array.isArray(t) && all.every(w => t.some(q => q.replace('+', '') === w)))
export function finished(sentence, { unread = false, own } = {}) {
  if (!own || sentence.flat().some(w => w[0] === '+')) return sentence
  const add = (word, more) => sentence.map(t => Array.isArray(t) && t[0] === word ? more(t) : t)
  if (has(sentence, 'giant', 'asleep')) return unread ? sentence : add('giant', t => [...t, '+pillow'])
  if (has(sentence, 'giant') && has(sentence, 'path')) return add('giant', t => [...t, '+hat']).map(t => Array.isArray(t) && t[0] === 'A' && t.includes('small') ? ['+A', 'small'] : t)
  if (has(sentence, 'A', 'open') && !unread) return sentence.map(t => Array.isArray(t) && t.includes('open') ? [...t, '+dot'] : t)
  if (has(sentence, 'finger')) return add('finger', t => t.length > 1 ? ['finger', '+finger'] : t)
  if (has(sentence, 'egg')) return add('egg', () => unread ? ['egg', 'open'] : ['+egg', 'wool'])
  if (has(sentence, 'A', 'knife') && has(sentence, 'B', 'knife')) return add('B', t => ['+B', ...t.slice(1)]); return sentence
}
// The drawing of a trace. If two of them have drawn one figure each, the first one is A.
export const drawingOf = t => { const s = finished(t.sentence, t), both = has(s, 'A', 'knife') && has(s, 'B', 'knife'), [a, b] = t.signs ?? [t.own, t.sign]; return chalk(s).by(both ? a : t.sign ?? b).also(both ? b : t.own ?? a).between(a, b).aged(t.age ?? 90).wiped(s.includes('then') ? .7 : 0).seed(1 + (t.seed ?? 1) % 997) }
const plan = planned(({ trace: t, seed }) => { const sentence = t.sentence ?? [['shell', 'breath']], d = drawingOf({ ...t, sentence }), egg = has(sentence, 'egg'), r = onRock(d, { seed: 1 + seed % 97, low: /knee/.test(t.says), without: egg ? [1] : [] }); return { ...r, d, sentence, egg } })
const middleOf = (d, term) => { const p = d.lines.filter(l => l.term === term).flatMap(l => l.points), xs = p.map(q => q[0]), ys = p.map(q => q[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, Math.max(...ys) - Math.min(...ys)] }
const stake = turned([[0, 0], [.035, .01], [.04, .7], [.034, .8], [0, 1]]).rough(.05, .2).sides(6).steps(5)
scene('chalk', { home: 'terraces', most: 2200, wide: c => Math.max(1.4, plan(c).wide * .5), solid: c => { const { wide } = plan(c), n = Math.ceil(wide / .9); return Array.from({ length: n + 1 }, (_, i) => [(i / n - .5) * wide * .86, -.62, .62]) },
  still: c => {
    const { on, trace: t, rng } = c, p = plan(c); let out = part('chalkrock').emit(p.rock, once).emit(part('crumb').marks('plain').tint(WHITE).shade('stone').shape(tube([[-.04, .02, 0], [.04, .02, 0]], .017).sides(5).steps(1)), on([.3 * p.wide, .34, 30], [.3 * p.wide - .12, .5, 100], [-.22 * p.wide, .3, 70]))
    // Whoever has seen a dead one in the sleeper has put up stakes. Later they were pulled out.
    if (has(p.sentence, 'giant', 'asleep')) out = t.unread ? out.emit(wood(part('stakes')).shape(bundle(...[-2, -1, 0, 1, 2].map(i => [stake, { at: [.62 * i, -.12, .1 * Math.cos(2 * i)], size: [1.25, 1.05 + .08 * Math.sin(3 * i), 1.25], tilt: 9 * Math.sin(2 * i), roll: 6 * Math.cos(3 * i) }]))), on([0, 1.35])) : out.emit(wood(part('stakes')).shape(bundle(...[-2, -1, 0, 1, 2].map(i => [stake, { at: [.5 * i, .05, .14 * i], size: [1.25, 1.05, 1.25], tilt: 88, turn: 38 + 31 * i }]))), on([.35, 1.5, 0])).emit(part('holes').tint('ink').shade('ink').tone('black').shape(bundle(...[-2, -1, 0, 1, 2].map(i => [turned([[.07, 0], [0, .012]]).sides(8).steps(1), { at: [.62 * i, .012, .1 * Math.cos(2 * i)] }]))), on([0, 1.05]))
    // A finger on the lips of the shell, and they thought of a toothache.
    if (has(p.sentence, 'finger') && t.unread) out = out.emit(part('herbs').size(1.7).marks('leaf').tint('straw').shade('stain').fade('moss').shape(bundle(...Array.from({ length: 13 }, (_, i) => [blade({ length: .42, width: .06, curl: .5, belly: .5 }).steps(3), { at: [.02 * Math.sin(5 * i), 0, .05], turn: 28 * i, tilt: 158 + 12 * Math.sin(3 * i) }]))).follow(p.face(-.26 * p.wide, .98, .05)), once).emit(part('nail').size(1.5).tint('red').shade('wine').shape(weld(tube([[0, .16, .01], [0, 0, .06]], .009).sides(4).steps(1), orb({ size: .07, squash: .6, detail: 1 }))).follow(p.face(-.26 * p.wide, .96, .05)), once)
    // The drawing says: it is one of these. So there really lies an egg in it.
    if (p.egg) {
      const [x, y, high] = middleOf(p.d, 1), h = Math.max(.3, high * p.size), spot = p.at(x, y, .012), wool = !t.unread
      out = out.emit(part('hollow').tint('ink').shade('ink').tone('black').shape(sheet((u, v) => { const a = 2 * Math.PI * v; return [.52 * h * u * Math.sin(a), .66 * h * u * Math.cos(a), 0] }, { rows: 1, columns: 18 })).follow(spot).tilt(-8), once)
      out = wool ? out.emit(rock(part('egg')).tint('foam').shade('petal').shape(orb({ size: .7 * h, squash: 1.28, detail: 2 })).follow([spot[0], spot[1] - .45 * h, spot[2] + .02]), once).emit(part('wool').marks('bark').grain(2).tint('red').shade('wine').shape(weld(...[.22, .4, .58].map((k, i) => { const r = .36 * h * Math.sin(Math.PI * (k + .12)) + .012; return tube(Array.from({ length: 13 }, (_, j) => [r * Math.sin(j * Math.PI / 6), .9 * h * k + .02 * Math.sin(5 * j + i), r * Math.cos(j * Math.PI / 6)]), .035 * h + .006).sides(4).steps(20) }))).follow([spot[0], spot[1] - .45 * h, spot[2] + .02]), once)
        : out.emit(part('eggshell').marks('skin').tint('foam').shade('petal').shape(sheet((u, v) => { const a = 2 * Math.PI * v, y = .42 * u + (u > .9 ? .05 * Math.sin(9 * a) : 0), r = .3 * Math.sin(Math.PI * Math.min(.52, .06 + .5 * u)); return [r * h * 1.2 * Math.sin(a), y * h, r * h * 1.2 * Math.cos(a)] }, { rows: 5, columns: 18 })).follow([spot[0] - .06 * h, spot[1] - .5 * h, spot[2] + .06]), once).emit(wood(part('spoon')).shape(weld(tube([[0, 0, 0], [.03, .34, .02]], .014).sides(5).steps(2), [orb({ size: .1, squash: 1.35, detail: 1 }), { at: [.03, .32, .02], size: [1, 1, .4] }])).roll(-16).follow([spot[0] + .3 * h, spot[1] - .5 * h, spot[2] + .08]), once)
    }
    void rng; return out
  },
  // The chalk is drawn as it is, whatever the distance, so that no line gets lost.
  moves: c => plan(c).lines,
  floor: ({ high, seed, way }) => mats([{ at: [0, 1.1], radius: 1.3, long: 1.4, tint: way, wild: .3 }], high, seed),
  around: c => { const w = plan(c).wide / 2; return [[P.straw, { from: 1, to: 5.6, apart: .75, dense: ({ patch, z, x }) => z > .2 && Math.abs(x) < w + .3 || Math.abs(x) < w && z > -1.4 ? 0 : .65 * patch(2) }], [P.fernlet, { from: 1.4, to: 5, apart: 1, dense: ({ x, z }) => Math.abs(x) < w + .2 && z > -1.5 ? 0 : z < 0 ? .6 : .2, size: [.6, 1] }], [P.blooms, { from: 1.2, to: 4.6, apart: .6, dense: ({ patch, x, z }) => z > .1 && Math.abs(x) < w ? 0 : .6 * patch(1.6), size: [.5, .8] }], [P.cushion, { from: .9, to: 4, apart: 1.3, dense: ({ x, z }) => z > .5 && Math.abs(x) < w ? 0 : .5, size: [.5, .9] }]] },
  views: { portrait: { from: [1.4, 1.65, 6.4], look: [0, 1.25, 0], lens: 48 }, close: { from: [.5, 1.6, 3.6], look: [0, 1.25, 0], lens: 52 }, far: { from: [6, 2, 30], look: [0, 1.4, 0], lens: 22 } },
})
// #endregion

// #region key
// Seven things hang on a rock, and beside each of them is its sign. Whoever has been here can read all other drawings of the island. Some of the signs have been drawn by the one people, and some by the other.
const thing = {
  shell: g => g.emit(part('shell').marks('skin').tint('foam').shade('petal').fade('sun').shape(coil({ turns: 2.6, growth: 2.3, size: .13, open: .5, rise: .35 }).steps(26).sides(7)).turn(0), once),
  wind: (g, { trace: t }) => g.emit(part('ribbon').marks('leaf').tint(colorsOf({ hands: [t.signs[0], t.signs[0]] })[2]).shade('stain').sway(2.4).shape(blade({ length: .34, width: .055, curl: .9, belly: .2 }).steps(7)).tilt(150), spots([0, .06, .03, 0], [.03, .06, .03, 40])),
  giant: g => g.emit(part('horn').marks('stone').grain(1.6).tint('foam').shade('stain').shape(tube([[0, .1, .02], [.02, 0, .05], [.07, -.1, .06], [.17, -.16, .04]], u => .036 * (1 - .82 * u) + .004).sides(8).steps(10)), once),
  net: g => g.emit(part('net').tint('straw').shade('stain').shape(bundle(...[-2, -1, 0, 1, 2].flatMap(i => [tube([[.045 * i, .1, .02], [.05 * i + .008, -.02, .035], [.045 * i, -.15 - .02 * Math.sin(3 * i), .03]], .0055).sides(3).steps(4), tube([[-.1, .05 * i - .02, .025], [0, .05 * i - .032, .035], [.1, .05 * i - .02, .025]], .0055).sides(3).steps(4)]))), once),
  cup: g => g.emit(wood(part('spoon')).shape(weld(tube([[0, .12, .02], [.006, -.02, .03], [0, -.09, .025]], .012).sides(5).steps(3), [orb({ size: .095, squash: 1.35, detail: 1 }), { at: [0, -.2, .03], size: [1, 1, .42] }])), once),
  house: g => g.emit(part('clay').marks('stone').tint('flower').shade('wine').shape(weld([turned([[.075, 0], [.08, .1], [.115, .1], [.06, .17], [.012, .23], [0, .235]]).sides(9).steps(9), { at: [0, -.17, .07] }])), once).emit(part('door').tint('ink').shade('ink').tone('black').shape(weld([box({ width: .045, height: .07, depth: .01, edge: .003 }), { at: [0, -.17, .148] }])), once),
  hat: g => g.emit(part('hat').marks('agate').grain(2.2).tint('straw').shade('stain').shape(turned([[.14, 0], [.135, .008], [.07, .012], [.062, .06], [.03, .085], [0, .088]]).sides(14).steps(10)).tilt(74).follow([0, -.05, .03]), once).emit(part('band').tint('red').shade('wine').shape(turned([[.071, .012], [.069, .026], [.066, .026]]).sides(12).steps(2)).tilt(74).follow([0, -.05, .031]), once),
}
const CELLS = [['shell', -1.26, 1], ['wind', -.42, 1], ['giant', .42, 1, 'head'], ['net', 1.26, 1], ['cup', -.84, 0], ['house', 0, 0], ['hat', .84, 0]], LARGE = 1.55
const keyrock = planned(({ trace: t, seed }) => {
  const sits = /sits/.test(t.says), eighth = has(t.sentence ?? [], 'hat'), y0 = sits ? .66 : .3, step = .62, r = slab({ wide: 4.05, high: y0 + (eighth ? 2.7 : 2) * step + .3, seed: 3 + seed % 89 })
  // All signs together are one drawing, in meters on the face of the rock. What the second people has drawn counts as added by others, so it gets their color.
  const lines = [], add = (d, k, X, Y, own, thick = 1.7) => { const [a, , c] = d.box; for (const l of d.lines) lines.push({ ...l, own, points: l.points.map(([u, v, w]) => [X + k * (u - (a + c) / 2), Y + k * (v - d.box[1]), k * w * thick]) }) }
  CELLS.forEach(([word, x, row, mark], i) => { const who = (i + (seed >> 2)) % 2, d = chalk([mark ? [word, mark] : [word]]).by(t.signs[who]).aged((t.age ?? 90) * .7).seed(i + 1 + seed % 31), [a, b, c, e] = d.box, k = Math.min(.36 / (c - a), .34 / (e - b)); add(d, k, x + .19, y0 + .14 + step * (row + (eighth ? 1 : 0)) - k * (e - b) / 2, who === 1) })
  // Below them, much later and by an old hand: two under one hat.
  if (eighth) add(chalk([['A', 'B'], 'touch', ['hat']]).by(t.signs[0]).between(...t.signs).aged(t.age ?? 20).seed(5), .44, -.1, .1, false, 1.4)
  const signs = ribbons({ lines }, (x, y, o = 0) => r.face(x, y, .014 + o), { colors: colorsOf({ hands: t.signs }) })
  return { r, signs, y0: y0 + (eighth ? step : 0), step }
})
scene('key', { home: 'terraces', most: 2600, wide: 2.1, solid: [-1.5, -.75, 0, .75, 1.5].map(x => [x, -.62, .62]),
  still: c => {
    const { on } = c, { r, y0, step } = keyrock(c); let g = part('things'); for (const [word, x, row] of CELLS) g = g.emit(thing[word](part(word), c).size(LARGE).follow(r.face(x - .21, y0 + .15 + step * row, .03)), once)
    return part('keyrock').emit(r.part, once).emit(g, once).emit(part('nails').marks('metal').tint('slate').shade('ink').shape(bundle(...CELLS.map(([, x, row]) => [tube([[0, 0, -.02], [0, .015, .07]], .017).sides(5).steps(1), { at: r.face(x - .21, y0 + .15 + step * row + .13 * LARGE, .02) }]))), once).emit(part('cords').tint('red').shade('wine').shape(bundle(...CELLS.map(([, x, row]) => [tube([[0, .13 * LARGE, .05], [0, .05 * LARGE, .04]], .009).sides(4).steps(1), { at: r.face(x - .21, y0 + .15 + step * row, .02) }]))), once)
      // They sat in front of it: two flat stones, and chalk in two colors.
      .emit(old(part('seat')).shape(({ i }) => block(.62, .24, .5, 521 + i, { block: 5 })), on([-.62, 1.25, 12], [.7, 1.35, -20])).emit(part('crumb').marks('plain').tint(({ i }) => i % 2 ? WHITE : 'sun').shade('stone').shape(tube([[-.035, .02, 0], [.035, .02, 0]], .016).sides(5).steps(1)), on([.1, .5, 30], [-.16, .42, 80], [.3, .62, 130], [.86, 1.3, 10, .24]))
  },
  moves: c => inChalk(part('signs')).shape(keyrock(c).signs),
  floor: ({ high, seed, way }) => mats([{ at: [0, 1.1], radius: 1.25, long: 1.5, tint: way, wild: .3 }], high, seed),
  around: [[P.straw, { from: 1, to: 5.4, apart: .7, dense: ({ patch, z, x }) => Math.abs(x) < 2.3 && z > -1.4 ? 0 : .65 * patch(2) }], [P.blooms, { from: 1.2, to: 4.8, apart: .55, dense: ({ patch, x, z }) => z > -.2 && Math.abs(x) < 2.1 ? 0 : .7 * patch(1.6), size: [.5, .85] }], [P.fernlet, { from: 1.6, to: 5, apart: 1.1, dense: ({ x, z }) => Math.abs(x) < 2.2 && z > -1.4 ? 0 : z < 0 ? .6 : .25, size: [.6, 1] }], [P.cushion, { from: .9, to: 4, apart: 1.3, dense: ({ x, z }) => z > .4 && Math.abs(x) < 1.9 ? 0 : .5, size: [.45, .85] }]],
  views: { portrait: { from: [1.2, 1.55, 4.9], look: [0, .8, 0], lens: 50 }, close: { from: [.2, 1.45, 2.9], look: [0, .8, 0], lens: 62 }, far: { from: [6, 2, 30], look: [0, .8, 0], lens: 22 } },
})
// #endregion
void [mix, noise, sin, cos]
