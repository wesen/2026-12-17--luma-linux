// Whatever is written on the walls of this building, and on its ground. Three hands have written there.
//   The people of the lamps scratch with a nail, or draw with chalk. They have little of it and no time. One sees that by lamp.
//   They also have a chalk of crushed valves. It glows, and one sees it only in the dark. The masons do not see it, because they never switch off their lights.
//   The building prints: numbers, arrows, stripes, and words in a writing of its own.
// For a mason, a closed line is an order: a ring is a hole, a cross is a door. So the people have learned to leave every sign open somewhere.
// Here a drawing is a list of strokes in meters: x to the right, y up, the ground at 0. slate.js makes surfaces out of it. Nothing here needs the drawing library.
import { random, noise, clamp, mix, fail, nearest } from './core.js'

const TAU = 2 * Math.PI, sin = a => Math.sin(a / 360 * TAU), cos = a => Math.cos(a / 360 * TAU)

// ---------------------------------------------------------------- a pen

// #region pen
// { strokes: [{ p: [[x, y], …], w, dot, fill, ink }], … }: w is how wide a stroke is, in meters. fill: the points go around something that is to be filled. ink: 'nail', 'chalk', 'glow', 'print', 'dark' or 'wall'.
export function pen(draw, { w = .014, ink = 'nail' } = {}) {
  const strokes = [], p = {
    line: (points, more) => { strokes.push({ p: points, w, ink, ...more }); return p },
    dot: (x, y, r = .02, more) => { strokes.push({ p: [[x, y]], w: 2 * r, dot: true, ink, ...more }); return p },
    body: (points, more) => p.line(points, { fill: true, ...more }),
    ring: (x, y, r, { from = 0, to = 360, tall = 1, n = 16, ...more } = {}) => p.line(Array.from({ length: n + 1 }, (_, i) => { const a = mix(from, to, i / n); return [x + r * sin(a), y + r * tall * cos(a)] }), more),
    put: (d, how) => { strokes.push(...moved(d, how).strokes); return p },
  }
  draw(p); return drawing(strokes)
}
export const boxOf = strokes => { let [a, b, c, d] = [Infinity, Infinity, -Infinity, -Infinity]; for (const { p, w, dot } of strokes) for (const [x, y] of p) { const r = dot ? w / 2 : 0; a = Math.min(a, x - r); b = Math.min(b, y - r); c = Math.max(c, x + r); d = Math.max(d, y + r) } return strokes.length ? [a, b, c, d] : [0, 0, 0, 0] }
export const drawing = (strokes, more = {}) => ({ kind: 'marks', strokes, box: boxOf(strokes), ...more })
export function moved({ strokes, box: _, kind: __, ...more }, { x = 0, y = 0, size = 1, turn = 0, flip = false, ink = null, w = null } = {}) {
  const c = cos(turn), s = sin(turn), f = flip ? -1 : 1; return drawing(strokes.map(q => ({ ...q, ...ink && { ink }, w: w ?? (q.dot ? q.w * size : q.w * Math.max(size, .001) ** .5), p: q.p.map(([a, b]) => [x + size * (f * a * c - b * s), y + size * (f * a * s + b * c)]) })), more)
}
export const joined = (...list) => drawing(list.flat().filter(Boolean).flatMap(d => d.strokes))
// #endregion

// ---------------------------------------------------------------- letters

// #region letters
// Letters for a nail: only straight strokes, on a grid of four by six. Two digits are a point, a stroke goes on until |.
const NAIL = {
  A: '00 26 40|12 32', B: '00 06 36 45 44 33 03|33 42 41 30 00', C: '45 36 16 05 01 10 30 41', D: '00 06 26 44 42 20 00', E: '46 06 00 40|03 33', F: '46 06 00|03 33', G: '45 36 16 05 01 10 30 41 43 23', H: '00 06|40 46|03 43', I: '20 26', J: '36 31 20 10 01', K: '00 06|46 03 40', L: '06 00 40', M: '00 06 23 46 40', N: '00 06 40 46',
  O: '10 01 05 16 36 45 41 30 10', P: '00 06 36 45 44 33 03', Q: '10 01 05 16 36 45 41 30 10|22 40', R: '00 06 36 45 44 33 03|23 40', S: '45 36 16 05 04 13 33 42 41 30 10 01', T: '06 46|26 20', U: '06 01 10 30 41 46', V: '06 20 46', W: '06 10 23 30 46', X: '00 46|06 40', Y: '06 23 46|23 20', Z: '06 46 00 40',
  0: '10 01 05 16 36 45 41 30 10', 1: '14 26 20', 2: '05 16 36 45 44 00 40', 3: '06 46 23 33 42 41 30 10 01', 4: '30 36 02 42', 5: '46 06 04 34 43 41 30 10 01', 6: '36 16 04 01 10 30 41 42 33 13 02', 7: '06 46 10', 8: '13 04 05 16 36 45 44 33 13 02 01 10 30 41 42 33 13', 9: '10 30 42 45 36 16 05 04 13 33 44',
  '-': '03 33', '/': '00 46', '?': '05 16 36 45 44 23 22', '!': '26 22', '’': '26 15', '+': '03 43|21 25',
}
const DOTS = { '.': [[1, .2]], ',': [[1, 0]], ':': [[1, 1], [1, 4]], '?': [[2, .2]], '!': [[2, .2]] }, NARROW = { I: 1.6, 1: 2.4, '.': 1.4, ',': 1.4, ':': 1.6, '’': 1.6, '!': 2, '-': 3.4, ' ': 2.6 }
const gridOf = c => (NAIL[c] ?? '').split('|').filter(Boolean).map(s => s.split(' ').map(q => [+q[0], +q[1]])), shift = c => c === 'I' ? -1.2 : c === '1' ? -.8 : c === '!' || c === '.' || c === ',' || c === ':' ? -.4 : 0
// How wide is a text? In parts of its height.
export const lengthOf = (text, { gap = 1.5 } = {}) => [...String(text).toUpperCase()].reduce((n, c) => n + (NARROW[c] ?? 4) + gap, -gap) / 6
// text by hand: high meters high, the lower left corner at 0, 0. crooked: how unsteady the hand is.
export function letters(text, { high = .16, ink = 'nail', w = null, crooked = .25, gap = 1.5, seed = 1 } = {}) {
  const g = high / 6, rng = random(`written ${text} ${seed}`), strokes = [], wide = w ?? (ink === 'chalk' ? .11 : .075) * high; let x = 0, lift = 0
  for (const c of String(text).toUpperCase()) {
    const dx = x + shift(c), size = 1 + crooked * rng(-.16, .16), lean = crooked * rng(-.14, .2); lift = clamp(lift + crooked * rng(-.7, .7), -1, 1); const at = ([a, b]) => [g * (dx + size * a + lean * b + crooked * rng(-.3, .3)), g * (lift + size * b + crooked * rng(-.3, .3))]
    for (const s of gridOf(c)) { const p = s.map(at); if (p.length > 2 && s[0].join() === s.at(-1).join() && ink !== 'print') p[p.length - 1] = [p[0][0] + g * .5 * crooked, p[0][1] + g * .8 * crooked]; strokes.push({ p, w: wide, ink }) }          // a hand does not quite close what it has begun
    for (const d of DOTS[c] ?? []) strokes.push({ p: [at(d)], w: 1.7 * wide, dot: true, ink }); x += (NARROW[c] ?? 4) + gap
  }
  return drawing(strokes)
}
export const written = letters          // the same by its older name
// Several lines, one below the other. The first one is the highest.
export const lines = (list, { high = .16, space = 1.7, y = 0, ...how } = {}) => joined(...list.map((t, i) => moved(typeof t === 'string' || typeof t === 'number' ? letters(t, { high, seed: i + 1, ...how }) : t, { y: y + (list.length - 1 - i) * high * space })))
// #endregion

// #region stencil
// What the building prints: numbers out of blocks, three wide and five high, on the same grid as everything else that it builds.
const FIVE = { 0: [7, 5, 5, 5, 7], 1: [6, 2, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 3, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 1, 1, 1], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7], '-': [0, 0, 7, 0, 0], '/': [1, 1, 2, 4, 4] }
// high: in meters. Where a block would fall out of the stencil, a thin bridge holds it. field: a black field below it, for a light wall.
export function printed(text, { high = 1, ink = 'print', gap = 1, field = false } = {}) {
  const u = high / 5, strokes = [], rect = (a, b, c, d) => strokes.push({ p: [[a, b], [c, b], [c, d], [a, d]], w: 0, fill: true, ink }); let x = 0
  for (const c of String(text)) {
    const rows = FIVE[c]; if (!rows) { x += 2 * u; continue } const on = (i, j) => j >= 0 && j < 5 && !!(rows[j] >> (2 - i) & 1)
    for (let i = 0; i < 3; i++) for (let j = 0; j < 5;) { if (!on(i, j)) { j++; continue } let k = j; while (on(i, k)) k++; if (k - j > 1 || !on(i - 1, j) && !on(i + 1, j)) { const bridge = k - j > 2 && i !== 1 && '0689'.includes(c) ? .16 * u : 0, top = 5 - j, low = 5 - k, m = (top + low) / 2 * u; if (bridge) { rect(x + i * u, low * u, x + (i + 1) * u, m - bridge / 2); rect(x + i * u, m + bridge / 2, x + (i + 1) * u, top * u) } else rect(x + i * u, low * u, x + (i + 1) * u, top * u) } j = k }          // everything that stands
    for (let j = 0; j < 5; j++) for (let i = 0; i < 3;) { if (!on(i, j)) { i++; continue } let k = i; while (k < 3 && on(k, j)) k++; const inner = []; for (let m = i; m < k; m++) if (!on(m, j - 1) && !on(m, j + 1)) inner.push(m); if (inner.length) rect(x + inner[0] * u, (4 - j) * u, x + (inner.at(-1) + 1) * u, (5 - j) * u); i = k }          // and everything that lies between
    x += (3 + gap) * u
  }
  if (field) { const m = .7 * u; strokes.unshift({ p: [[-m, -m], [x - gap * u + m, -m], [x - gap * u + m, high + m], [-m, high + m]], w: 0, fill: true, ink: 'black' }) }          // the building paints a black field first, if the wall is light
  return drawing(strokes)
}
// An arrow of the building, one meter long unless you say otherwise. form: 0 to 5, because no two ages of the building had the same one.
export const arrow = ({ long = 1, turn = 0, form = 0, ink = 'print' } = {}) => moved(drawing([
  () => [bar([-.5, 0], [.32, 0], .13), bar([.14, .3], [.46, .02], .13), bar([.14, -.3], [.46, -.02], .13)],
  () => [bar([-.5, 0], [.1, 0], .2), poly([[.14, .3], [.5, 0], [.14, -.3]])],
  () => [bar([-.5, .11], [.24, .11], .07), bar([-.5, -.11], [.24, -.11], .07), poly([[.2, .28], [.5, 0], [.2, -.28], [.3, 0]])],
  () => [0, 1, 2].flatMap(i => [bar([-.42 + .3 * i, .26], [-.2 + .3 * i, .01], .1), bar([-.42 + .3 * i, -.26], [-.2 + .3 * i, -.01], .1)]),
  () => [poly([[-.5, .16], [.12, .16], [.12, .34], [.5, 0], [.12, -.34], [.12, -.16], [-.5, -.16]])],
  () => [bar([-.5, -.3], [.02, .02], .12), bar([-.5, .3], [.02, -.02], .12), bar([.1, .32], [.46, .02], .12), bar([.1, -.32], [.46, -.02], .12)],
][form % 6]().map(s => ({ ...s, ink }))), { size: long, turn })
const bar = (a, b, w) => ({ p: [a, b], w, bar: true }), poly = p => ({ p, w: 0, fill: true })
// Stripes: here one must not stand. wide by high meters, each slanted by 45 degrees.
export const stripes = ({ wide = 2, high = .4, each = .4, ink = 'print' } = {}) => drawing(Array.from({ length: Math.floor((wide + high) / each) }, (_, i) => { const x = i * each - high, at = (a, b) => [clamp(a, 0, wide), clamp(b, 0, high)], w = each / 2, cutx = (a, t) => a + t * high; const low = [x, x + w], up = low.map(a => cutx(a, 1)), p = []; for (const [a, b] of [[low[0], 0], [low[1], 0], [up[1], high], [up[0], high]]) p.push([a, b]); return poly(within(p, wide)) }).filter(s => s.p.length > 2).map(s => ({ ...s, ink })))
// Cut a polygon at 0 and at wide.
function within(p, wide) { for (const [side, sign] of [[0, 1], [wide, -1]]) { const out = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], da = sign * (a[0] - side), db = sign * (b[0] - side); if (da >= 0) out.push(a); if (da >= 0 !== db >= 0) { const t = da / (da - db); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]) } } p = out; if (!p.length) return p } return p }
// #endregion

// #region writing
// The writing of the building. Nobody can read it, and it is always the same. Every letter is a tooth that hangs from a rail: a spine with three notches, and each notch is empty, short or long. That makes 27 teeth.
// So a word looks like the bit of a key. Whoever finds the wall on which somebody has put letters beside the teeth can read all of it.
const NOTCH = [0, .42, .86]
export const tooth = c => { const i = c.toUpperCase().charCodeAt(0) - 64; return i < 1 || i > 26 ? null : [Math.floor(i / 9), Math.floor(i / 3) % 3, i % 3] }
export function sealed(text, { high = .3, ink = 'print' } = {}) {
  const w = .17 * high, step = .92 * high, strokes = []; let x = 0
  for (const word of String(text).toUpperCase().split(' ')) {
    const from = x, all = [...word].map(tooth).filter(Boolean); if (!all.length) continue; for (const t of all) { strokes.push(bar([x + w / 2, 0], [x + w / 2, high - 1.25 * w], w)); t.forEach((n, i) => { if (NOTCH[n]) { const y = high * [.66, .38, .1][i]; strokes.push(bar([x + 1.25 * w, y], [x + 1.25 * w + NOTCH[n] * .56 * high, y], .72 * w)) } }); x += step }
    strokes.push(bar([from, high - w / 2], [x - step + .72 * high, high - w / 2], w)); x += .5 * high
  }
  return drawing(strokes.map(s => ({ ...s, ink })))
}
// What it says beside a door, on a stair and on a pillar. The farther one goes, the more of it is wrong: wrong(n) exchanges so many letters of a hundred.
export const ORDERS = ['THIS WAY', 'UP', 'DOWN', 'DOOR', 'STAIR', 'WATER', 'DO NOT STOP', 'NEXT ONE', 'ONE MORE', 'AS BEFORE', 'WAIT FOR ORDERS', 'NO ORDER', 'NOT YET', 'HERE', 'CLOSED', 'OPEN', 'FLOOR', 'FOR WHOM', 'SEEN', 'MADE', 'MADE AGAIN', 'QUIET', 'WARM', 'KEEP FREE', 'TURN', 'LAST ONE', 'NOT THE LAST ONE']
export const wrong = (text, percent, seed = 1) => { const rng = random(`wrong ${text} ${seed}`); return [...text].map(c => /[A-Z0-9]/.test(c) && rng() * 100 < percent ? /\d/.test(c) ? String(Math.floor(rng() * 10)) : String.fromCharCode(65 + Math.floor(rng() * 26)) : c).join('') }
// #endregion

// ---------------------------------------------------------------- the signs of the people

// #region signs
// Twelve signs, as large as a hand is long. All of them are open somewhere. What is closed, a mason builds.
const SIGNS = {
  way: { says: 'This way.', draw: p => p.line([[-.12, 0], [.12, .01]]).line([[.03, .08], [.13, .012]]) },
  danger: { says: 'Not here.', draw: p => p.line([[-.12, -.1], [0, .12], [.11, -.09]]).line([[0, .04], [0, -.05]]) },
  water: { says: 'Water. One can drink it.', draw: p => { for (const [y, l] of [[.05, .13], [-.04, .06]]) p.line(Array.from({ length: 9 }, (_, i) => [-.13 + (l + .13) * i / 8, y + .03 * sin(90 * i)])) } },
  bad: { says: 'Water. One cannot drink it.', draw: p => p.line(Array.from({ length: 9 }, (_, i) => [-.13 + .26 * i / 8, .03 * sin(90 * i)])).line([[-.06, -.1], [.07, .1]]) },
  warm: { says: 'It is warm here.', draw: p => { p.ring(0, -.06, .09, { from: -84, to: 84, n: 8 }); for (const a of [-52, 0, 52]) p.line([[.12 * sin(a), -.06 + .12 * cos(a)], [.18 * sin(a), -.06 + .18 * cos(a)]]) } },
  asleep: { says: 'Do not wake it.', draw: p => { p.ring(0, .07, .13, { from: 118, to: 242, n: 8 }); for (const a of [140, 180, 220]) p.line([[.135 * sin(a), .07 + .135 * cos(a)], [.19 * sin(a), .07 + .19 * cos(a)]]) } },
  here: { says: 'We were here.', draw: p => p.line([[0, -.14], [0, .05]]).ring(0, .1, .05, { from: 200, to: 500, n: 9 }) },
  wait: { says: 'Wait here.', draw: p => p.line([[-.07, .13], [-.07, -.12]]).line([[-.07, 0], [.07, 0], [.07, -.12]]) },
  food: { says: 'One can eat here.', draw: p => p.ring(0, .02, .12, { from: -92, to: 92, n: 8 }).line([[-.02, .02], [-.01, -.12]]) },
  down: { says: 'Here it goes down.', draw: p => p.line([[-.13, .12], [-.05, .12], [-.05, .03], [.03, .03], [.03, -.06], [.11, -.06], [.11, -.13]]) },
  nothing: { says: 'There is nothing here.', draw: p => p.line([[-.05, .12], [-.12, .11], [-.12, -.11], [-.05, -.12]]).line([[.05, .12], [.12, .11], [.12, -.11], [.05, -.12]]) },
  watched: { says: 'Something looks at you here.', draw: p => p.ring(0, 0, .13, { from: -62, to: 62, n: 7 }).ring(0, .12, .13, { from: 122, to: 232, n: 7 }).dot(0, .06, .022) },
}
export const signs = Object.keys(SIGNS), signSays = name => SIGNS[name]?.says ?? ''
// sign('water', { size, ink }): ink 'nail' for the lamp, 'glow' for the dark. many: how many people were here, as strokes beside it.
export function sign(name, { size = 1, ink = 'nail', many = 0, seed = 1 } = {}) {
  const q = SIGNS[name] ?? fail('E635', `there is no sign '${name}'`, nearest(name, signs) ? `Did you mean '${nearest(name, signs)}'?` : `There are ${signs.join(', ')}.`), d = pen(p => q.draw(p), { ink, w: ink === 'glow' ? .03 : .013 })
  return shaky(moved(many ? joined(d, moved(tally(many, { high: .11, ink }), { x: .16, y: -.06 })) : d, { size }), seed)
}
// A steady line becomes one that somebody has scratched: every point goes a little astray.
export const shaky = (d, seed = 1, by = .008) => drawing(d.strokes.map((s, k) => s.bar || s.fill ? s : { ...s, p: s.p.map(([x, y], i) => [x + by * 2 * (noise(3.1 * i + seed, 7 * k) - .5), y + by * 2 * (noise(5.3 * i + 9, 3 * k + seed) - .5)]) }))
// Strokes, five in a group. ringed: the first one has a ring around it. by: how many are in a group.
export function tally(n, { high = .15, ink = 'nail', by = 5, ringed = false, row = 60, space = null, seed = 1 } = {}) {
  const g = space ?? .32 * high, rng = random(`tally ${n} ${seed}`), out = []; let x = 0, y = 0
  for (let i = 0; i < n; i++) {
    const k = i % by, last = by === 5 && k === 4, a = rng(-.05, .05) * high; if (i && i % row === 0) { x = 0; y -= 1.7 * high }
    if (last) out.push({ p: [[x - 4.5 * g, y + .12 * high + a], [x - .3 * g, y + .86 * high]], w: .1 * high, ink }); else { out.push({ p: [[x + a, y + high * (1 + rng(-.08, .08))], [x - a, y + high * rng(-.06, .06)]], w: .1 * high, ink }); if (ringed && !i) out.push(...pen(p => p.ring(0, y + .5 * high, .62 * high, { from: 20, to: 372, tall: 1.12 }), { ink, w: .08 * high }).strokes); x += g * (ringed && !i ? 2.6 : 1) } if (k === by - 1) x += g * (last ? .7 : 1.6)
  }
  return drawing(out)
}
// #endregion

// ---------------------------------------------------------------- figures

// #region figures
// Somebody from the front, as a shape that is filled: a hood, a coat, two legs. high: in meters. left and right: where the hands are, from 0 (down) to 1 (up), or null for a hand that somebody else holds.
export function shade({ high = 1.7, left = 0, right = 0, fingers = 0, coat = 1, long = .34, ink = 'dark' } = {}) {
  const h = high, at = p => p.map(([x, y]) => [h * x, h * y]), out = [], fill = p => out.push({ p: at(p), w: 0, fill: true, ink })
  fill([[-.052, .845], [-.066, .9], [-.058, .955], [-.022, .992], [.012, 1], [.046, .97], [.064, .915], [.056, .85], [.03, .82], [-.03, .82]]); fill([[-.03, .84], [-.1, .805], [-.118, .76], [-.092, .58], [-.128 * coat, long], [.128 * coat, long - .012], [.092, .58], [.118, .76], [.1, .805], [.03, .84]])
  for (const s of [-1, 1]) fill([[s * .016, long + .03], [s * .02, .03], [s * .012, 0], [s * .082, 0], [s * .072, .035], [s * .074, long + .03]])
  for (const [side, v] of [[-1, left], [1, right]]) { if (v === null) continue; const p = at((v > .9 ? [[.1, .775], [.165, .9], [.15, 1.07]] : v > .4 ? [[.1, .775], [.22, .7], [.33, .66]] : [[.1, .775], [.142, .61], [.134, .45]]).map(([x, y]) => [side * x, y])); for (let i = 1; i < p.length; i++) out.push({ p: [p[i - 1], p[i]], w: (i > 1 ? .036 : .044) * h, ink }); const [x, y] = p.at(-1); if (fingers) for (let k = 0; k < fingers; k++) { const t = (k - (fingers - 1) / 2) * 36 + (v > .9 ? 0 : v > .4 ? 78 * side : 180); out.push({ p: [[x, y], [x + .085 * h * sin(t), y + .085 * h * cos(t)]], w: .018 * h, ink }) } else out.push({ p: [[x, y]], w: .046 * h, dot: true, ink }) }
  return drawing(out)
}
// People hand in hand. list: [{ high, … }]. The hand of one meets that of the next at the same height.
export function handInHand(list, { apart = .72, ink = 'dark' } = {}) {
  const out = []; let x = 0, last = null; for (const [i, q] of list.entries()) { const { free = null, last: end = false, ...how } = q, h = q.high ?? 1.7; if (i) x += apart * (.5 * h + .5 * last) / 1.7; out.push(moved(shade({ ...how, left: i ? null : 0, right: end ? free ?? 0 : i < list.length - 1 ? null : free ?? 0, ink }), { x })); if (i) { const px = x - apart * (.5 * h + .5 * last) / 1.7, my = .5 * (.44 * h + .44 * last), mx = (px + x) / 2; out.push(drawing([{ p: [[px + .1 * last, .775 * last], [mx, my]], w: .04 * last, ink }, { p: [[x - .1 * h, .775 * h], [mx, my]], w: .04 * h, ink }, { p: [[mx, my]], w: .08, dot: true, ink }])) } last = h }
  return joined(...out)
}
// Small figures in strokes, for drawings: somebody with a lamp, a child, a mason. As high as 1.
const stick = {
  person: p => p.line([[-.17, .02], [-.12, .4], [-.05, .68], [.05, .68], [.12, .4], [.18, 0]]).ring(0, .8, .1, { from: 200, to: 540, n: 10 }), lamp: p => p.line([[.3, 0], [.28, .98]]).ring(.28, 1.06, .07, { from: 200, to: 520, n: 8 }).line([[.08, .6], [.28, .54]]),
  child: p => p.line([[-.1, .02], [-.04, .38], [.04, .38], [.11, 0]]).ring(0, .48, .08, { from: 200, to: 540, n: 9 }).line([[.06, .36], [.16, .5], [.17, .62]]), runs: p => p.line([[-.18, .04], [-.05, .17], [.02, .2], [.12, .1], [.2, 0]]).line([[.02, .2], [.07, .38]]).ring(.11, .47, .08, { from: 190, to: 530, n: 9 }).line([[.06, .36], [-.08, .3]]).line([[.06, .36], [.2, .33]]),
  mason: p => { p.line([[-.4, .42], [-.3, .62], [.3, .62], [.4, .42], [-.39, .4]]); for (const [a, b, c] of [[-.34, -.5, -.44], [-.14, -.24, -.18], [.1, .18, .14], [.32, .5, .44]]) p.line([[a, .4], [b, .24], [c, 0]]); p.line([[.36, .52], [.56, .66], [.62, .5]]).dot(-.12, .52, .03).dot(.02, .52, .03) },
  door: p => p.line([[-.22, 0], [-.22, .92], [.22, .92], [.22, .02]]).dot(.13, .44, .02), stair: p => p.line([[-.4, 0], [-.4, .16], [-.2, .16], [-.2, .32], [0, .32], [0, .48], [.2, .48], [.2, .64], [.4, .64]]), tower: p => p.line([[-.16, 0], [-.13, .9], [-.18, 1.08], [.18, 1.08], [.13, .9], [.17, .02]]).line([[0, 1.08], [0, 1.24]]).dot(0, 1.31, .07),
  lift: p => p.line([[.3, .02], [-.3, 0], [-.3, .8], [.3, .8], [.3, .1]]).line([[0, .8], [0, 1.1]]).line([[-.06, .9], [0, .82], [.06, .89]]), fish: p => p.line([[-.52, .4], [-.36, .28], [-.12, .18], [.16, .18], [.36, .27], [.16, .38], [-.12, .39], [-.34, .29], [-.5, .18]]).dot(.2, .29, .024).dot(.02, .28, .016).dot(-.12, .28, .016), bed: p => p.line([[-.5, .34], [-.5, 0]]).line([[-.5, .14], [.5, .14], [.5, 0]]).ring(-.34, .24, .07, { n: 8, to: 330 }), eye: p => p.ring(0, .1, .4, { from: -58, to: 58, n: 9 }).ring(0, .52, .4, { from: 124, to: 236, n: 9 }).dot(0, .31, .09), sleeper: p => p.line([[-.9, .06], [-.8, .3], [-.5, .36], [-.36, .24], [.1, .42], [.6, .36], [.95, .16], [1, .02]]).line([[-.76, .2], [-.66, .17], [-.58, .21]]),
}
export const figures = Object.keys(stick)
export const figure = (name, { size = .3, ink = 'nail', w = null, seed = 1, flip = false } = {}) => shaky(moved(pen(p => (stick[name] ?? fail('E635', `there is no figure '${name}'`, `There are ${figures.join(', ')}.`))(p), { ink, w: w ?? (ink === 'glow' ? .028 : .012) }), { size, flip, w: w ?? (ink === 'glow' ? .028 : .012) }), seed, .006 + .01 * size)
// #endregion

// ---------------------------------------------------------------- pictures

// #region pictures
// What people have drawn with glowing chalk, in the dark, for each other. Each tells something that one finds elsewhere, too. A picture is about two meters wide, and its ground lies at 0.
const glow = (name, how = {}) => figure(name, { ink: 'glow', w: .03, ...how }), G = (draw, w = .03) => shaky(pen(draw, { ink: 'glow', w }), 3, .01), dots = (points, r = .022) => pen(p => { for (const [x, y] of points) p.dot(x, y, r) }, { ink: 'glow' })
const PICTURES = {
  carried: { says: 'A machine with many legs, and somebody small on its back. In front of them a door.', draw: () => [glow('mason', { size: .9 }), moved(glow('child', { size: .62 }), { x: -.05, y: .56 }), moved(glow('door', { size: .9 }), { x: 1.15 })] },
  hands: { says: 'People in a row, hand in hand. One of them is only a dotted line.', draw: () => [...[0, 1, 2, 4].map(i => moved(glow('person', { size: .72, seed: i + 1 }), { x: .42 * i })), dots(Array.from({ length: 13 }, (_, i) => { const a = i / 13 * 360; return [1.26 + .1 * sin(a), .3 + .28 * cos(a)] }), .014), G(p => { for (const i of [0, 1]) p.line([[.42 * i + .06, .34], [.42 * i + .21, .27], [.42 * i + .36, .34]]) })] },
  sleeper: { says: 'Somebody large lies on the side. Small lights stand around him, and none of them is near his face.', draw: () => [glow('sleeper', { size: 1.05 }), dots([[-1.25, .05], [-.6, .6], [-.1, .72], [.4, .66], [.9, .5], [1.3, .08]], .03)] },
  lamp: { says: 'A line below a ceiling, and a large light on it. All small ones lie flat on the ground.', draw: () => [G(p => { p.line([[-1.1, 1.3], [1.1, 1.32]]).ring(.1, 1.08, .16, { n: 12, to: 340 }); for (const a of [130, 155, 180, 205, 230]) p.line([[.1 + .24 * sin(a), 1.08 + .24 * cos(a)], [.1 + .85 * sin(a), 1.08 + .85 * cos(a)]], { w: .016 }) }), ...[-.8, -.2, .55].map((x, i) => moved(glow('person', { size: .34, seed: i }), { x, y: .04, turn: i % 2 ? 86 : -86 }))] },
  below: { says: 'A plank with somebody on it. Under it goes a row of lights, longer than the plank.', draw: () => [G(p => p.line([[-.5, .72], [.5, .72]]).line([[-.4, .72], [-.4, .5]]).line([[.4, .72], [.4, .5]])), moved(glow('person', { size: .42 }), { x: .05, y: .74 }), dots(Array.from({ length: 11 }, (_, i) => [-1.05 + .21 * i, .2 + .05 * sin(40 * i)]), .032), G(p => p.line([[-1.25, .42], [-.9, .4], [-.55, .43]], { w: .014 }).line([[.6, .42], [1, .4], [1.3, .43]], { w: .014 }))] },
  red: { says: 'A corner. On its one side somebody carries a lamp, and on the other side somebody looks around it.', draw: () => [G(p => p.line([[0, 0], [0, 1.25]]).line([[0, 1.25], [.34, 1.36]]).line([[0, .02], [.34, -.05]])), moved(glow('person', { size: .8 }), { x: -.62 }), moved(glow('lamp', { size: .8 }), { x: -.72 }), moved(glow('child', { size: .7 }), { x: .24, flip: true })] },
  up: { says: 'A stair, and on it somebody. Behind them the stair goes on, and in front of them there is none.', draw: () => [glow('stair', { size: 1.4 }), moved(glow('person', { size: .5 }), { x: .42, y: .9 }), dots([[.72, 1], [.86, 1.12], [1, 1.24]], .016)] },
  counted: { says: 'Windows in rows. Some are filled in. Somebody small sits in front of them.', draw: () => [G(p => { for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const x = -.5 + .34 * i, y = .42 + .26 * j; p.line([[x, y + .16], [x, y], [x + .17, y], [x + .17, y + .16], [x + .03, y + .165]], { w: .014 }); if ([1, 6, 8, 13, 19].includes(5 * j + i)) p.line([[x + .085, y + .03], [x + .085, y + .13]], { w: .09 }) } }), moved(glow('child', { size: .5 }), { x: .2, y: 0 })] },
  drink: { says: 'Many small ones in a row carry something. The last one looks at whoever stands here.', draw: () => [...Array.from({ length: 6 }, (_, i) => moved(glow('mason', { size: .3, seed: i }), { x: -1.1 + .4 * i, y: .02 * (i % 2) })), moved(glow('eye', { size: .24 }), { x: 1.32, y: .06 })] },
  lift: { says: 'A box on a string. Around it are strokes, and the string goes on downwards.', draw: () => [glow('lift', { size: 1 }), moved(tally(17, { high: .13, ink: 'glow', space: .055 }), { x: .5, y: .5 }), G(p => p.line([[0, 0], [.01, -.4]], { w: .018 }))] },
  teeth: { says: 'Seven letters, and beside each of them a tooth from the writing of the building.', draw: () => [...'STOP'].map((c, i) => joined(moved(letters(c, { high: .22, ink: 'glow', w: .024 }), { x: 0, y: .34 * (3 - i) }), moved(sealed(c, { high: .24, ink: 'glow' }), { x: .42, y: .34 * (3 - i) - .01 }))) },
}
export const pictures = Object.keys(PICTURES), pictureSays = name => PICTURES[name]?.says ?? ''
export const picture = (name, { size = 1 } = {}) => moved(joined(...(PICTURES[name] ?? fail('E635', `there is no picture '${name}'`, `There are ${pictures.join(', ')}.`)).draw()), { size })
// A trail of dots in glowing chalk, from one point to the next. The dots get smaller and closer towards its end.
export const trail = (points, { each = .5, size = .05 } = {}) => { let long = 0; const at = []; for (let i = 1; i < points.length; i++) { const [a, b] = [points[i - 1], points[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = at.length ? each : 0; d <= l; d += each) at.push([a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l, long + d]); long += l } return drawing(at.map(([x, y, d], i) => ({ p: [[x + .04 * (noise(3 * i, 1) - .5), y + .04 * (noise(1, 3 * i) - .5)]], w: 2 * size * (1 - .55 * d / Math.max(long, .1)), dot: true, ink: 'glow' }))) }
// #endregion

// #region plan
// A plan of the floor, as somebody has scratched it into the ground after walking along every wall. around: [{ at: [x, z], radius }, …] in meters of the floor, or ten districts in a ring. wide: how large the plan is.
// slip: one line goes on too far, across the water. hole: one place stays empty. added: somebody has put small things into it later.
export function planOf({ wide = 5, around = null, seed = 1, slip = false, hole = false, added = false } = {}) {
  const list = around ?? Array.from({ length: 9 }, (_, i) => ({ at: [128 * sin(40 * i), -128 * cos(40 * i)], radius: 50 + 9 * noise(3 * i, seed) })), reach = Math.max(...list.map(q => Math.hypot(...q.at) + q.radius)), k = wide / 2 / reach, rng = random(`plan ${seed}`), M = ([x, z]) => [k * x, -k * z], out = []
  const d = pen(p => {
    for (const [n, q] of list.entries()) {
      if (hole && n === 3) continue; const r = q.radius * .86, a0 = Math.atan2(q.at[0], -q.at[1]) * 360 / TAU, box = (cx, cy, w, h) => p.line([[cx - w, cy - h], [cx - w, cy + h], [cx + w, cy + h], [cx + w, cy - h + .1 * h], [cx - w * .7, cy - h]].map(M))
      for (let i = 0; i < 4; i++) { const u = q.at[0] + r * rng(-.55, .55), v = q.at[1] + r * rng(-.55, .55); box(u, v, r * rng(.12, .4), r * rng(.12, .4)) } void a0
      p.line([[q.at[0] * .55, q.at[1] * .55], [q.at[0] * .8 + rng(-9, 9), q.at[1] * .8 + rng(-9, 9)], q.at].map(M), { w: .008 })
    }
    p.ring(0, 0, k * 46, { n: 30, to: 344 }); p.ring(0, 0, k * 24, { n: 14, to: 330 }); for (let i = 0; i < 3; i++) p.line([[-60 + 9 * i, 62 + 5 * i], [-46 + 9 * i, 66 + 5 * i], [-34 + 9 * i, 61 + 5 * i]].map(M), { w: .007 })          // the Stem, the water around it, and a few waves
  }, { w: .018 }); out.push(shaky(d, seed, .006))
  if (slip) { const q = list[1] ?? list[0], a = q.at, l = Math.hypot(...a), u = a.map(v => v / l); out.push(pen(p => p.line([[a[0] - u[0] * 8, a[1] - u[1] * 8], [a[0] - u[0] * (l - 34), a[1] - u[1] * (l - 34)]].map(M)), { w: .014 })) }
  if (added) for (const [i, name] of ['stair', 'wait', 'way'].entries()) { const q = list[(2 + 3 * i) % list.length], [x, y] = M(q.at); out.push(name === 'stair' ? figure('stair', { size: .22, w: .007 }) : sign(name, { size: .8 }), null); out.splice(-2, 2, moved(name === 'stair' ? figure('stair', { size: .22 }) : sign(name, { size: .8 }), { x: x + .1, y: y - .12, w: .007 })) }
  return joined(...out)
}
// #endregion

// ---------------------------------------------------------------- what stands on the wall of a trace

// #region markOn
// The front of a house with its windows. lit: the numbers of those that are filled in.
const front = (lit, { wide = 3, high = 4, each = .13, ink = 'chalk' } = {}) => pen(p => { const W = wide * each + .04, H = high * each + .06; p.line([[0, 0], [0, H], [W, H], [W, .01]]); for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) { const x = .04 + i * each, y = .05 + j * each, s = each * .62; if (lit.includes(j * wide + i)) p.body([[x, y], [x + s, y], [x + s, y + s], [x, y + s]]); else p.line([[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y + .01]], { w: .007 }) } }, { ink, w: .012 })
const row = (n, make, step) => joined(...Array.from({ length: n }, (_, i) => moved(make(i), { x: i * step }))), plate = (d, pad = .2) => { const [a, b, c, e] = d.box; return drawing([{ p: [[a - pad, b - pad], [c + pad, b - pad], [c + pad, e + pad], [a - pad, e + pad]], w: 0, fill: true, ink: 'black' }, ...d.strokes]) }
const smear = (x, y, wide, high) => drawing(Array.from({ length: 5 }, (_, i) => ({ p: [[x, y + high * (.1 + .2 * i)], [x + wide * .5, y + high * (.02 + .2 * i)], [x + wide, y + high * (.14 + .2 * i)]], w: high * .19, ink: 'faint' })))
// markOn(trace): the drawing that belongs to a trace of a history (saga.js), in meters, as it stands on the wall or lies on the ground. It is what the sentence of the trace says. null: this trace is no drawing. on: 'wall' or 'ground'.
const ON = {
  'strokes heads': t => row(t.count, i => moved(tally(1, { high: .1, seed: i + 1 }), { y: i === t.count - 1 ? .78 : 1.32 + .015 * sin(70 * i) }), .046), 'strokes years': t => row(t.count, i => moved(tally(1, { high: .11, seed: i + 1 }), { y: mix(.42, 1.36, i / (t.count - 1)) }), .075), 'strokes steps': () => joined(row(9, i => moved(tally(1, { high: .12, seed: i + 1 }), { y: .16 + .03 * sin(90 * i), turn: 16 * sin(77 * i) * (1 - i / 9) }), .07), moved(tally(1, { high: .12 }), { x: .86, y: .15 })),
  'strokes votes': t => { const n = Math.round(t.count / 2), one = moved(tally(n, { high: .11, by: 99, space: .045 }), { y: 1.1 }), w = .045 * n; return joined(one, moved(one, { x: w + .3 }), moved(sign('way', { size: .8 }), { x: w / 2, y: 1.36, turn: 90 }), moved(sign('way', { size: .8 }), { x: 1.5 * w + .3, y: 1.42, turn: -90 })) },
  'strokes descent': t => joined(...Array.from({ length: 26 }, (_, i) => moved(pen(p => p.line([[0, 0], [.3 + .05 * sin(80 * i), .01]]), { w: .02 }), { y: 2.6 + .11 * i }))), strokes: t => moved(tally(t.count), { y: 1.1 }), ringed: () => moved(tally(1, { ringed: true }), { y: 1.2 }),
  'number name': t => { const n = /: (\d+)\./.exec(t.says)?.[1] ?? '1', d = letters(n, { high: .15, ink: 'chalk', crooked: .9, seed: 4 }), big = moved(letters(n, { high: 3.4, ink: 'dark', crooked: .9, seed: 4, w: .34 }), { y: 2 }); return joined(moved(d, { x: big.box[0] + .2, y: .62 }), big) },
  'number more': t => { const [, a, b] = /: (\d+)\..*: (\d+)\./.exec(t.says) ?? [0, 11, 12]; return joined(moved(letters(a, { high: .26 }), { x: -.75, y: 1.1 }), plate(moved(printed(b, { high: 1.7 }), { x: .2, y: .35 }), .18)) }, 'number two': () => letters('2', { high: .09, crooked: 0 }), number: t => moved(printed(t.count, { high: 1, field: true }), { y: .75 }),
  'numbers column': t => { const list = t.says.match(/\d+/g) ?? ['1', '2'], d = joined(...list.map((n, i) => moved(printed(n, { high: .3 }), { y: .55 + (list.length - 1 - i) * .42 }))); return plate(d, .16) }, 'numbers names': t => lines((t.list ?? [1, 2, 3]).map(String), { high: .17, y: .75, space: 1.75 }),
  arrows: () => joined(...[0, 1, 2, 3, 4, 5].map(i => plate(moved(arrow({ form: i, long: .95, turn: 3 * sin(100 * i) }), { x: (i % 3) * 1.45, y: 2.1 - 1.05 * Math.floor(i / 3) }), .12))), 'lines list': () => joined(lines(['SLEEP', 'OPEN A WINDOW', 'PAINT THE DOOR', ''], { high: .15, y: .75, ink: 'chalk' }), smear(-.02, .74, 1.05, .2), moved(letters('AND', { high: .14, ink: 'chalk', seed: 9 }), { x: .02, y: .77 })),
  'squares windows': t => row(t.count, k => moved(front(bits(1205 + k)), { y: .85 }), .56), 'notches door': () => joined(...[0, 1, 2, 3, 4].map(i => pen(p => p.line([[0, 2.02 + .2 * i], [.13 + .03 * sin(100 * i), 2.03 + .2 * i]]), { w: .02 })), moved(letters('FOUR YEARS OLD', { high: .075 }), { x: .2, y: 1.99 })),
  shadows: t => { const n = t.count, small = /belt/.test(t.says); return handInHand([...Array.from({ length: n - 1 }, (_, i) => ({ high: 1.58 + .13 * noise(5.3 * i, 2) * 1.6, coat: .85 + .4 * noise(3.1 * i, 7), long: .26 + .16 * noise(2.2 * i, 4) })), small ? { high: .94, free: 1, last: true } : { high: 2.02, coat: .8, long: .3, free: .6, fingers: 3, last: true }]) },
  'spots ear': () => drawing([{ p: [[0, 1.05]], w: .13, dot: true, ink: 'bright' }]), soot: () => drawing([{ p: [[0, 0]], w: .07, dot: true, ink: 'dark' }, { p: [[.42, .04]], w: .34, dot: true, ink: 'dark' }]),
  painted: () => { const windowAt = (x, y, who) => joined(drawing([{ p: [[x + .06, y - .06], [x + .86, y - .06], [x + .86, y + 1.14], [x + .06, y + 1.14]], w: 0, fill: true, ink: 'faint' }, { p: [[x, y], [x + .8, y], [x + .8, y + 1.2], [x, y + 1.2]], w: 0, fill: true, ink: 'black' }]), who && moved(joined(shade({ high: 1.5, left: null, right: null, ink: 'wall' }), drawing([-1, 1].flatMap(s => [{ p: [[s * .15, 1.16], [s * .27, .98]], w: .07, ink: 'wall' }, { p: [[s * .27, .98], [s * .04, 1.37]], w: .06, ink: 'wall' }, { p: [[s * .04, 1.385]], w: .1, dot: true, ink: 'wall' }]))), { x: x + .4, y: y - .42, size: .78 }), drawing([{ p: [[x - .08, y - .04], [x + .88, y - .04]], w: .08, bar: true, ink: 'wall' }, ...who ? [] : [{ p: [[x + .4, y], [x + .4, y + 1.2]], w: .04, bar: true, ink: 'wall' }]])); return joined(...[0, 1, 2, 3, 4, 5].map(i => windowAt((i % 3) * 1.35, 2.5 - 1.75 * Math.floor(i / 3), i === 4))) },
  'chalk arrow': () => joined(smear(-.06, .42, .8, .36), pen(p => p.line([[.02, .6], [.13, .605]], { w: .03 }).line([[.2, .61], [.24, .61]], { w: .022 }).line([[.44, .62], [.5, .62]], { w: .02 }).line([[.47, .74], [.62, .63]], { w: .03 }).line([[.56, .57], [.6, .6]], { w: .024 }), { ink: 'chalk' }), handprint(.33, .53, .08)), 'chalk scraped': () => joined(...['mason', 'person', 'stair', 'fish', 'lift', 'child', 'bed', 'tower', 'door'].map((n, i) => moved(figure(n, { size: .32, ink: 'chalk', seed: i }), { x: (i % 5) * .62, y: 1.5 - .62 * Math.floor(i / 5) })), drawing([{ p: [[2.36, .72], [2.98, .72], [2.98, 1.32], [2.36, 1.32]], w: 0, fill: true, ink: 'bright' }])),
  chalk: () => joined(moved(figure('tower', { size: .5, ink: 'chalk' }), { y: .22 }), drawing([{ p: [[0, .22 + 1.31 * .5]], w: .09, dot: true, ink: 'dark' }]), moved(figure('runs', { size: .42, ink: 'chalk' }), { x: .72, y: .2 })), finger: () => drawing([{ p: Array.from({ length: 40 }, (_, i) => [.15 * i, 1.3 + .05 * noise(.5 * i, 3)]), w: .04, ink: 'dark' }]),
  map: t => planOf({ hole: t.of === 'hole', around: t.around }), 'map hole': t => planOf({ hole: true, around: t.around }), slip: t => planOf({ slip: true, around: t.around }), added: t => planOf({ slip: true, added: true, around: t.around }), order: () => drawing([{ p: [[0, 0]], w: .2, dot: true, ink: 'light' }]), 'number child': t => letters(t.count, { high: .15 }),
  'bowls full': () => pen(p => p.line([[-.17, .98], [-.12, .84], [0, .79], [.12, .84], [.165, .97]]).line([[-.18, .98], [.15, .985]]), { ink: 'chalk', w: .022 }), 'houses drawn': () => pen(p => p.line([[-.26, 0], [-.26, .36], [.26, .36], [.26, .02]]).line([[-.32, .34], [0, .6], [.32, .34]]).line([[.12, .52], [.12, .68], [.2, .68], [.2, .44]]).line([[-.1, .12], [-.1, .26], [.04, .26], [.04, .12], [-.09, .12]]), { ink: 'chalk', w: .02 }), 'stairs arrow': () => moved(sign('way', { size: 2.4, ink: 'chalk' }), { y: 1.2 }), 'crack cross': () => drawing([[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => ({ p: [[a * .62, 1.05 + b * 1.12], [a * .86, 1.05 + b * 1.42]], w: .05, ink: 'chalk' }))), 'pit rings': () => pen(p => p.ring(0, 0, .3, { from: 40, to: 300, n: 14 }), { ink: 'chalk', w: .035 }),
}
const bits = n => Array.from({ length: 12 }, (_, i) => i).filter(i => n >> i & 1), GROUND = new Set(['map', 'map hole', 'slip', 'added', 'pit rings', 'soot'])
const handprint = (x, y, s) => drawing([{ p: [[x, y]], w: 1.1 * s, dot: true, ink: 'bright' }, ...[-34, -12, 10, 30].map((a, i) => ({ p: [[x + .4 * s * sin(a), y + .4 * s * cos(a)], [x + (1.25 - .1 * Math.abs(i - 1.5)) * s * sin(a), y + (1.25 - .1 * Math.abs(i - 1.5)) * s * cos(a)]], w: .26 * s, ink: 'bright' })), { p: [[x - .3 * s, y], [x - .95 * s, y + .35 * s]], w: .26 * s, ink: 'bright' }])
export const markOn = t => { const name = t.of ? `${t.key} ${t.of}` : t.key, make = ON[name] ?? (t.of ? null : ON[t.key]); return make ? { ...make({ count: 1, says: '', ...t }), on: GROUND.has(name) ? 'ground' : 'wall' } : null }
export const drawn = Object.keys(ON)
// #endregion
