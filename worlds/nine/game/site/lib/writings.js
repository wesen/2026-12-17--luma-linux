// Whatever is written on in the valley: the board of the halt, its timetable, plates, strips of paper, tags, milestones, the board of the School, and the pages of the small book. The words come from signage.js and rulebook.js, the letters from lettering.js.
//   stationsign()  timetable()  notice({ text })  lostproperty()  strip({ text, eaten })  papertag({ text })  milestone({ text })  chalkboard({ first, second })  bookpage({ n, lies })
// All of them are things like any other (wares.js): in meters, their front to +z, with places for the nine operations. What hangs has its nail at the origin, what stands has the ground there.
import { ware, LOOKS } from './wares.js'
import { letter } from './lettering.js'
import { HERE, TIMETABLE, writingFor } from './signage.js'
import { RULES } from './rulebook.js'

// Ink and chalk lie on what is there, so the pen draws no outline around them.
Object.assign(LOOKS, { ink: { marks: 'plain', tint: 'dark', shade: 'ink', tone: 'bare' }, chalk: { marks: 'plain', tint: 'sun', shade: 'sun', tone: 'bare' } })

// #region boards
// A face in small pieces. An unsteady hand bends it (tired, solids.js), and the letters that lie on it bend with it.
const face = (h, kind, [x0, y0], [x1, y1], z, size) => { const n = Math.max(1, Math.ceil((x1 - x0) / size)), m = Math.max(1, Math.ceil((y1 - y0) / size)), X = i => x0 + (x1 - x0) * i / n, Y = j => y0 + (y1 - y0) * j / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) h.quad(kind, [X(i), Y(j), z], [X(i + 1), Y(j), z], [X(i + 1), Y(j + 1), z], [X(i), Y(j + 1), z]) }
// A sheet of tin or a board with a thin dark rim, its middle at [x, y], its front at z.
const plate = (h, kind, x, y, w, high, z, deep = .012, rim = .006) => { h.box('dark', [x - w / 2 - rim, y - high / 2 - rim, z - deep], [x + w / 2 + rim, y + high / 2 + rim, z - .003], 'f'); for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) { const p = ([i, j], r) => [x + i * (w / 2 + r), y + j * (high / 2 + r), z - (r ? .003 : 0)]; h.quad('dark', p(a, rim), p(b, rim), p(b, 0), p(a, 0)) } face(h, kind, [x - w / 2, y - high / 2], [x + w / 2, y + high / 2], z, .11 * Math.max(w, high)); h.flat('writing', [x, y, z], [0, 0, 1], .7 * w, .7 * high) }

// The board of the halt. Below, on black, stands where one comes from. Where the next station stood, somebody has painted over it.
export const stationsign = ware('stationsign', 'The name of the halt, on both sides.', { high: [2.1, 1.6, 2.6, .05] }, 2, (h, { high: H }, rng) => {
  const w = 1.84, y0 = H - .86, y1 = H - .06; for (const s of [-1, 1]) { h.box('wood', [s * (w / 2 + .05) - .045, 0, -.045], [s * (w / 2 + .05) + .045, H, .045]); h.end('post', [s * (w / 2 + .05), 0, 0], [0, -1, 0], .045) }
  h.box('white', [-w / 2, y0, -.022], [w / 2, y1, .022], 'fb'); h.edge('upper rim', [[-w / 2, y1, .022], [w / 2, y1, .022]], [0, 1, 0]).edge('lower rim', [[-w / 2, y0, .022], [w / 2, y0, .022]], [0, -1, 0]).gap('below', [[-w / 2 + .05, y0 - .002, 0], [w / 2 - .05, y0 - .002, 0]], [0, -1, 0]).seam('middle', [0, (y0 + y1) / 2, 0], [0, 1, 0]).limb('posts', [0, .3, 0], [0, y0 - .1, 0])
  for (const turn of [0, 180]) h.at({ turn }, () => {
    const band = y0 + .19, m = -.06; face(h, 'white', [-w / 2, band], [w / 2, y1], .022, .2); face(h, 'black', [-w / 2, y0], [w / 2, band], .022, .2)
    letter(h, 'ink', HERE.sign, { at: [0, y1 - .21, .0235], high: .28, gap: 1.8 }); letter(h, 'ink', HERE.name, { at: [0, band + .105, .0235], high: .088, gap: 1.4 })
    const y = (y0 + band) / 2; h.tri('chalk', [-w / 2 + .05, y, .0235], [-w / 2 + .105, y - .034, .0235], [-w / 2 + .105, y + .034, .0235]); letter(h, 'chalk', HERE.before, { at: [-w / 2 + .39, y, .0235], high: .062 })
    // A brush as wide as a hand, three times from left to right.
    for (let i = 0; i < 3; i++) { const a = w / 2 - .74 + rng(-.05, .05), b = w / 2 - rng(.02, .06), v = y0 + .035 + .058 * i, t = .034 + rng(0, .006); h.quad('clay', [a, v - t, .0232 + i * .0003], [b, v - t + rng(-.006, .006), .0232 + i * .0003], [b + rng(-.03, .01), v + t, .0232 + i * .0003], [a + m * rng(0, .6), v + t, .0232 + i * .0003]) }
    h.flat('board', [0, (band + y1) / 2, .023], [0, 0, 1], 1.4, .5)
  })
})
// Seven trains. The last one is in another hand, and it is ten past two.
export const timetable = ware('timetable', 'It has one train too many.', { high: [.92, .6, 1.4, .02] }, .9, (h, { high: H }) => {
  const w = H * .68, k = H / .92, rows = TIMETABLE.rows, top = -.03 * k; plate(h, 'white', 0, -H / 2, w, H, .012); h.edge('lower rim', [[-w / 2, -H, .012], [w / 2, -H, .012]], [0, -1, 0]).gap('behind it', [[-w / 2 + .02, -H - .002, 0], [w / 2 - .02, -H - .002, 0]], [0, -1, .3]).seam('middle', [0, -H * .5, 0], [0, 1, 0]).end('lower corner', [w / 2, -H, .006], [1, -1, 0], .008).limb('middle', [0, -H * .3, 0], [0, -H * .7, 0])
  letter(h, 'ink', '時刻表', { at: [0, top - .075 * k, .0135], high: .085 * k, gap: 1.6 }); for (const [x, t] of [[-.15, TIMETABLE.arrives], [.13, TIMETABLE.leaves]]) letter(h, 'ink', t, { at: [x * k, top - .165 * k, .0135], high: .021 * k }); face(h, 'ink', [-w / 2 + .035 * k, top - .191 * k], [w / 2 - .035 * k, top - .187 * k], .0135, .08)
  rows.forEach(([a, b], i) => {
    const y = top - (.235 + .083 * i + (i === rows.length - 1 ? .035 : 0)) * k, note = TIMETABLE.notes[i]
    if (i < rows.length - 1) { letter(h, 'ink', a, { at: [-.15 * k, y, .0135], high: .042 * k }); if (b) letter(h, 'ink', b, { at: [.13 * k, y, .0135], high: .042 * k }); else letter(h, 'ink', note ?? '', { at: [.13 * k, y, .0135], high: .021 * k }) }
    else h.at({ at: [0, y, .0135], roll: 4 }, () => { letter(h, 'ink', a, { at: [-.13 * k, .004 * k, 0], high: .053 * k, gap: 1.5 }); letter(h, 'ink', note, { at: [.13 * k, 0, 0], high: .017 * k, wide: .24 * k, leading: 1.4 }) })
  })
})
// A plate of tin with one line.
export const notice = ware('notice', 'A plate of tin with one line on it.', { text: writingFor('notice', () => 0), high: [.05, .02, .12, .005] }, .6, (h, { text, high: k }) => {
  const seen = { wide: 0, high: 0 }, scratch = { quad() {} }; Object.assign(seen, letter(scratch, '', text, { high: k, wide: k * 17 })); const w = seen.wide + 2.6 * k, H = seen.high + 2 * k; plate(h, 'white', 0, 0, w, H, .008, .008, .004); letter(h, 'ink', text, { at: [0, 0, .0095], high: k, wide: k * 17 })
  for (const [x, y] of [[-1, 0], [1, 0]]) h.lathe('iron', [x * (w / 2 - .55 * k), y, .008], [0, 0, 1], [[0, .16 * k], [.004, .1 * k], [.005, 0]], 7); h.edge('lower rim', [[-w / 2, -H / 2, .008], [w / 2, -H / 2, .008]], [0, -1, 0]).edge('upper rim', [[-w / 2, H / 2, .008], [w / 2, H / 2, .008]], [0, 1, 0]).gap('behind it', [[-w / 2 + .01, -H / 2, 0], [w / 2 - .01, -H / 2, 0]], [0, -1, .3]).seam('middle', [0, 0, 0], [1, 0, 0]).end('corner', [w / 2, -H / 2, .004], [1, -1, 0], .006).limb('middle', [-w * .1, 0, 0], [w * .1, 0, 0])
})
// Lost property. Something always hangs from its hook.
export const lostproperty = ware('lostproperty', 'It is kept for ninety-nine years.', {}, .7, h => {
  plate(h, 'white', 0, 0, .52, .5, .012); letter(h, 'ink', '忘れ物', { at: [0, .10, .0135], high: .125, gap: 1.6 }); letter(h, 'ink', 'Lost property', { at: [0, -.04, .0135], high: .034 }); letter(h, 'ink', 'is kept for ninety-nine years', { at: [0, -.125, .0135], high: .019, wide: .4 })
  h.pipe('iron', [[0, -.2, .012], [0, -.2, .05], [0, -.225, .06], [0, -.232, .045]], .004, 5); h.end('hook', [0, -.232, .05], [0, -1, 0], .006).edge('lower rim', [[-.26, -.25, .012], [.26, -.25, .012]], [0, -1, 0]).gap('behind it', [[-.24, -.252, 0], [.24, -.252, 0]], [0, -1, .3]).seam('middle', [0, .02, 0], [0, 1, 0]).limb('middle', [0, .06, 0], [0, -.08, 0])
})
// #endregion

// #region paper
// A strip of paper on a post or a door, glued on at its upper end. Its lower end has come off and curls. eaten: how much of the writing moss has taken.
export const strip = ware('strip', 'Paper, glued to a door.', { text: writingFor('strip', () => 0), long: [.42, .2, .9, .02], eaten: [0, 0, 1, .05], curl: [.4, 0, 1, .05] }, .3, (h, { text, long: L, eaten, curl }, rng) => {
  const w = .088, n = 12, at = t => { const u = Math.max(0, t - .55) / .45, a = curl * 2.6 * u * u; return [.003 + curl * .16 * L * u * u * u, -L * (t - .10 * curl * u * u), a] }, tear = Array.from({ length: n + 1 }, () => rng(-.002, .002))
  for (let i = 0; i < n; i++) { const [z0, y0] = at(i / n), [z1, y1] = at((i + 1) / n), a = w / 2 + tear[i], b = w / 2 + tear[i + 1]; h.quad('paper', [-b, y1, z1], [b, y1, z1], [a, y0, z0], [-a, y0, z0]); h.quad('oiled', [b, y1, z1 - .0008], [-b, y1, z1 - .0008], [-a, y0, z0 - .0008], [a, y0, z0 - .0008]) }
  letter(h, 'ink', text, { at: [0, -.28 * L, .0045], high: .030, turn: 90, wide: .5 * L, leading: 1.35, eaten, seed: 1 + Math.floor(rng() * 50) })
  h.flat('paper', [0, -.3 * L, .004], [0, 0, 1], w * .8, L * .4).edge('lower end', [[-w / 2, at(1)[1], at(1)[0]], [w / 2, at(1)[1], at(1)[0]]], [0, -1, .3]).gap('behind it', [[-w / 2, -.8 * L, .003], [w / 2, -.8 * L, .003]], [0, -1, 0]).seam('middle', [0, -L / 2, 0], [0, 1, 0]).end('lower end', [0, at(1)[1], at(1)[0]], [0, -1, .4], .02).limb('strip', [0, -.45 * L, 0], [0, -.7 * L, 0])
})
// A tag of card on a string, for whatever was thrown away.
export const papertag = ware('papertag', 'A tag of card on a string.', { text: writingFor('tag', () => .3) }, .12, (h, { text }, rng) => {
  const w = .116, H = .060, y = -.085, c = .013, z = .0012; h.at({ at: [0, 0, .002], roll: rng(-9, 9) }, () => {
    const rim = [[-w / 2 + c, y - H / 2], [w / 2 - c, y - H / 2], [w / 2, y - H / 2 + c], [w / 2, y + H / 2 - c], [w / 2 - c, y + H / 2], [-w / 2 + c, y + H / 2], [-w / 2, y + H / 2 - c], [-w / 2, y - H / 2 + c]]
    for (let i = 1; i + 1 < rim.length; i++) { const [a, b, d] = [rim[0], rim[i], rim[i + 1]]; h.tri('paper', [...a, z], [...b, z], [...d, z]); h.tri('oiled', [...a, 0], [...d, 0], [...b, 0]) } rim.forEach((a, i) => { const b = rim[(i + 1) % rim.length]; h.quad('oiled', [...a, 0], [...b, 0], [...b, z], [...a, z]) })
    h.lathe('straw', [0, y + H / 2 - .009, z], [0, 0, 1], [[0, .0058], [.0008, .0058], [.0008, .0026], [0, .0026]], 10); h.pipe('straw', [[0, y + H / 2 - .009, .002], [.004, -.03, .004], [0, 0, 0], [-.005, -.028, .002], [0, y + H / 2 - .009, -.001]], .0009, 4)
    letter(h, 'ink', text, { at: [0, y - .003, z + .0006], high: text.length < 5 ? .024 : .0085, wide: w - .02 }); h.flat('card', [0, y, z], [0, 0, 1], w * .8, H * .7).edge('lower rim', [[-w / 2 + c, y - H / 2, z], [w / 2 - c, y - H / 2, z]], [0, -1, 0]).gap('below', [[-w / 2 + c, y - H / 2, 0], [w / 2 - c, y - H / 2, 0]], [0, -1, 0]).seam('middle', [0, y, 0], [1, 0, 0]).end('corner', [w / 2, y - H / 2 + c, 0], [1, -1, 0], .003).limb('string', [0, -.03, 0], [0, -.05, 0])
  })
})
// A page of the small book. lies: 1 on the ground below a stone, 0 on a nail.
export const bookpage = ware('bookpage', 'A page of a small book.', { n: [1, 1, RULES.length, 1], lies: true }, .2, (h, { n, lies }, rng) => {
  const w = .15, H = .21, rule = RULES[(Math.round(n) - 1 + RULES.length) % RULES.length], page = () => {
    const N = 6, bow = t => .010 * Math.sin(Math.PI * t) + .018 * Math.max(0, t - .7) ** 2 * 9; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const [a, b] = [i / N, (i + 1) / N].map(t => [-w / 2 + w * t, bow(t)]), y = -H / 2 + H * j / N, Y = y + H / N; h.quad('paper', [a[0], y, a[1]], [b[0], y, b[1]], [b[0], Y, b[1]], [a[0], Y, a[1]]); h.quad('oiled', [b[0], y, b[1] - .0006], [a[0], y, a[1] - .0006], [a[0], Y, a[1] - .0006], [b[0], Y, b[1] - .0006]) }
    const flat = { quad: (kind, ...p) => h.quad(kind, ...p.map(([x, y]) => [x, y, bow(x / w + .5) + .0009])) }; letter(flat, 'ink', rule.text, { at: [0, .015, 0], high: .0098, wide: w - .034, leading: 1.75 }); letter(flat, 'ink', String(rule.n), { at: [0, -H / 2 + .016, 0], high: .0075 })
    h.flat('page', [0, .01, .012], [0, 0, 1], w * .8, H * .7).edge('lower rim', [[-w / 2, -H / 2, 0], [w / 2, -H / 2, 0]], [0, -1, 0]).edge('outer rim', [[w / 2, -H / 2, bow(1)], [w / 2, H / 2, bow(1)]], [1, 0, 0]).gap('below', [[-w / 2 + .01, -H / 2, 0], [w / 2 - .01, -H / 2, 0]], [0, -1, 0]).seam('middle', [0, 0, 0], [0, 1, 0]).limb('middle', [0, .02, 0], [0, -.03, 0]).end('corner', [w / 2, H / 2, bow(1)], [1, 1, .4], .006)
  }
  if (!lies) { h.at({ at: [0, -H / 2 + .012, .004], roll: rng(-4, 4) }, page); h.lathe('iron', [0, 0, .003], [0, 0, 1], [[0, .0022], [.012, .0022], [.0125, .005], [.0145, .0045], [.015, 0]], 8); return }
  h.at({ at: [0, .012, 0], tilt: -90, turn: rng(-12, 12) }, page); const r = [.034, .022, .027]; h.lathe('clay', [-.048, .010, -.076], [.06, 1, .03], [[0, .72 * r[0]], [.3 * r[1], r[0]], [.75 * r[1], .86 * r[0]], [r[1], .5 * r[0]], [1.06 * r[1], 0]], 9); h.end('stone', [-.048, .034, -.076], [0, 1, 0], .02)
})
// #endregion

// #region stone and chalk
// A stone at the way, a little sunk. It says how far it is.
export const milestone = ware('milestone', 'It says how far it is.', { text: writingFor('milestone', () => 0), high: [.86, .4, 1.6, .02], sunk: [3, 0, 14, .5] }, .8, (h, { text, high: H, sunk }, rng) => {
  const w = .135, d = .105, k = .05; h.at({ roll: sunk * (rng() < .5 ? -1 : 1), tilt: .4 * sunk }, () => {
    const ring = (y, s) => [[-w * s, y, d * s], [w * s, y, d * s], [w * s, y, -d * s], [-w * s, y, -d * s]], rows = [ring(-.25, 1.06), ring(.02, 1.05), ring(H * .5, 1), ring(H * .86, .97), ring(H * .955, .8), ring(H, .42)]
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < 4; i++) h.quad('clay', rows[j][i], rows[j][(i + 1) % 4], rows[j + 1][(i + 1) % 4], rows[j + 1][i]); h.quad('clay', ...rows.at(-1))
    letter(h, 'ink', text, { at: [0, H * .60, d + .004], high: k * .84, wide: 2 * w - .035, leading: 1.5 })
    h.flat('front', [0, H * .55, d + .002], [0, 0, 1], 1.6 * w, .5 * H).flat('side', [w, H * .5, 0], [1, 0, 0], d, .5 * H).edge('top', [[-w * .8, H * .955, d * .8], [w * .8, H * .955, d * .8]], [0, .5, 1]).gap('foot', [[-w, .02, d * 1.05], [w, .02, d * 1.05]], [0, 0, 1]).seam('middle', [0, H * .5, 0], [0, 1, 0]).end('top', [0, H, 0], [0, 1, 0], .05).limb('stone', [0, H * .3, 0], [0, H * .5, 0])
  })
})
// The board of the School: two lines in chalk, and the second one by somebody else.
export const chalkboard = ware('chalkboard', 'The board of the School.', { first: 'Present: 31.', second: 'Counted again: 32.', wide: [3.2, 1.6, 4.4, .1] }, 3, (h, { first, second, wide: w }) => {
  const H = 1.12, z = .03; h.box('black', [-w / 2, 0, 0], [w / 2, H, z], 'f'); face(h, 'black', [-w / 2, 0], [w / 2, H], z, .3); for (const [a, b] of [[[-w / 2 - .05, -.05, 0], [w / 2 + .05, 0, z + .015]], [[-w / 2 - .05, H, 0], [w / 2 + .05, H + .05, z + .015]], [[-w / 2 - .05, 0, 0], [-w / 2, H, z + .015]], [[w / 2, 0, 0], [w / 2 + .05, H, z + .015]]]) h.box('wood', a, b)
  h.box('wood', [-w / 2 + .1, -.075, 0], [w / 2 - .1, -.05, .11]); h.box('white', [-.32, -.05, .05], [-.25, -.035, .064]); h.box('dark', [.18, -.05, .03], [.31, -.012, .085])
  if (first) letter(h, 'chalk', first, { at: [-.08 * w, H * .64, z + .002], high: .17, wide: w * .8, leading: 1.4 }); if (second) h.at({ at: [.10 * w, H * .32, z + .002], roll: 2.5 }, () => letter(h, 'chalk', second, { high: .145, gap: 1.6, wide: w * .8 }))
  h.flat('board', [0, H * .5, z], [0, 0, 1], w * .8, H * .8).edge('ledge', [[-w / 2 + .1, -.075, .11], [w / 2 - .1, -.075, .11]], [0, -1, 0]).edge('upper rim', [[-w / 2, H, z], [w / 2, H, z]], [0, -1, 0]).gap('behind it', [[-w / 2, -.05, .01], [w / 2, -.05, .01]], [0, -1, 0]).seam('middle', [0, H / 2, 0], [1, 0, 0]).end('corner', [w / 2 + .05, -.05, 0], [1, -1, 0], .02).limb('middle', [-w * .1, H / 2, 0], [w * .1, H / 2, 0])
})
// #endregion
