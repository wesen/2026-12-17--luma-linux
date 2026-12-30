// A writing without words. Two peoples of an island cannot talk to each other, so they draw with chalk on rocks. Whoever has seen a few of these drawings can read the next one, because the same sign always means the same thing.
// A sentence is a list: terms, and between them what holds between them, as in [['giant', 'asleep'], 'below', ['shell', 'breath']]. chalk(sentence) draws it, and wordsFor(sentence) says it in words.
// 1 is as high as a person. x goes to the right, y goes up, and the ground lies at 0. No drawing library is needed here: what comes out are lines (chalkrock.js puts them on a rock).
import { api, fail, random, noise, clamp, nearest } from './core.js'

const LINE = .042          // as thick as a finger, compared with a person
const TAU = 2 * Math.PI, mix = (a, b, t) => a + (b - a) * t, rad = a => a * TAU / 360, len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])

// ---------------------------------------------------------------- pieces of a drawing

// #region pen
// A drawing is a list of strokes, and a few points to which something else can hold on: { strokes: [{ p: [[x, y], …], w, own, fill, sharp }], at: { hand: [x, y] } }.
// w: how thick it is, compared with others. fill: the points go around something that is to be filled. own: somebody else has added it. sharp: with corners, whoever draws it.
function pen(draw) {
  const strokes = [], at = {}; let own = false
  const p = {
    line: (points, more) => { strokes.push({ p: points, w: 1, own, ...more }); return p },
    ring: (x, y, r, more = {}) => { const { from = 0, to = 360, tall = 1, n = 14, ...rest } = more; return p.line(Array.from({ length: n + 1 }, (_, i) => { const a = rad(mix(from, to, i / n)); return [x + r * Math.sin(a), y + r * tall * Math.cos(a)] }), rest) },
    dot: (x, y, r = .035, more) => p.line([[x, y]], { w: 2 * r / LINE, dot: true, ...more }),
    body: (points, more) => p.line([...points, points[0]], { fill: true, ...more }),          // an outline that is filled, in the way of whoever draws it
    both: (points, more) => p.line(points, more).line(points.map(([x, y]) => [-x, y]), more),          // the same on the left and on the right
    put: (d, how) => { const m = moved(d, how); strokes.push(...m.strokes.map(s => ({ ...s, own: s.own || own }))); return p },
    // From here on somebody else goes on drawing.
    other: (yes = true) => { own = yes; return p },
    hold: (name, x, y) => { at[name] = [x, y]; return p },
  }
  draw(p); return { strokes, at }
}
// The same drawing at another place, larger or smaller, mirrored or turned. A small one has thinner lines, but not as much thinner as it is smaller.
function moved({ strokes, at }, { x = 0, y = 0, size = 1, flip = false, turn = 0, thick = 1 } = {}) {
  const c = Math.cos(rad(turn)), s = Math.sin(rad(turn)), f = flip ? -1 : 1, to = ([a, b]) => [x + size * (f * a * c - b * s), y + size * (f * a * s + b * c)]
  return { strokes: strokes.map(q => ({ ...q, p: q.p.map(to), w: q.w * (q.dot ? size : thick * size ** .55) })), at: Object.fromEntries(Object.entries(at).map(([k, v]) => [k, to(v)])) }
}
const joined = (...all) => ({ strokes: all.flatMap(d => d.strokes), at: Object.assign({}, ...all.map(d => d.at).reverse()) })
function boxOf(strokes) { let [a, b, c, d] = [Infinity, Infinity, -Infinity, -Infinity]; for (const { p } of strokes) for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y) } return strokes.length ? [a, b, c, d] : [0, 0, 0, 0] }
// #endregion

// ---------------------------------------------------------------- the signs of the peoples

// #region crests
// Every people has a sign, and it is the head of all of them. Around 0, from -1 to 1.
const CRESTS = {
  comb: p => { p.line([[-.9, .75], [.9, .75]]); for (const x of [-.9, -.3, .3, .9]) p.line([[x, .75], [x, -.75]]) },
  ring: p => p.ring(0, 0, .9).dot(0, 0, .3),
  wave: p => p.line([[-1.25, -.35], [-.8, .62], [-.4, .05], [0, -.55], [.4, .05], [.8, .62], [1.25, .3]], { w: 1.8 }),
  leaf: p => p.line([[-.75, -.8], [-.5, .3], [.75, .85], [.4, -.35], [-.75, -.8]]).line([[-.75, -.8], [.25, .3]]),
  dots: p => p.dot(-.6, 0, .46).dot(.6, 0, .46),
  strokes: p => p.line([[-.7, .8], [-.7, -.8]]).line([[0, .8], [0, -.8]]).line([[.7, .8], [.7, -.8]]),
}
export const crests = Object.keys(CRESTS)
// The sign alone, as lines like those of a drawing: { lines: [{ points: [[x, y, width], …] }] }, from -1 to 1.
export const crestOf = (name, wide = .22) => ({ lines: pen(CRESTS[name] ?? CRESTS.ring).strokes.map(({ p, w, dot }) => ({ points: (p.length > 2 ? along(p, .12)[0] : p).map(([x, y]) => [x, y, dot ? w * LINE : wide]), own: false, pale: 0, dot })) })
// Whatever a people has made has its color, in every region the same.
const COLORS = { comb: '#ff7fae', ring: '#ffc04a', wave: '#6cc3dc', leaf: '#86bf72', dots: '#f7b1c4', strokes: '#c0668c' }
export const colorOf = sign => COLORS[sign] ?? '#fdf4df'
const crest = name => pen(CRESTS[name] ?? CRESTS.ring)
// #endregion

// #region hands
// Every people draws in its own hand. fill: how it fills something. curve: how it makes a line out of points. thick: how wide the line is at the part u of its length.
const HANDS = {
  comb: { fill: (o, g) => scan(o, 90, g * .8).map(([a, b], i) => { const k = .96 - .34 * ((i * .618) % 1); return [b, [mix(b[0], a[0], k), mix(b[1], a[1], k)]] }), straight: .24 },
  ring: { fill: o => [.7, .42, .16].map(k => shrunk(o, k)) },
  wave: { fill: (o, g) => scan(o, 0, g * 1.25).map(q => waves(q, .22, .032)), trembles: .016 },
  leaf: { fill: (o, g) => veins(o, g * 1.15), thick: u => .45 + .95 * Math.sin(Math.PI * clamp(u, .02, .98)) ** .7 },
  dots: { fill: (o, g) => grid(o, g * 1.05), dotted: .085 },
  strokes: { fill: o => { const [a, , c] = boxOf([{ p: o }]); return [.27, .5, .73].flatMap(k => cut(o, 90, -mix(a, c, k)).slice(0, 1)) }, thrice: .042 },
}
// Lines across an outline: which stretches lie inside? They run in the direction turn, gap apart from each other.
function cut(o, turn, y) { const c = Math.cos(rad(turn)), s = Math.sin(rad(turn)), q = o.map(([a, b]) => [a * c + b * s, b * c - a * s]), xs = []; for (let i = 0; i < q.length; i++) { const [a, b] = q[i], [d, e] = q[(i + 1) % q.length]; if (b <= y !== e <= y) xs.push(a + (d - a) * (y - b) / (e - b)) } xs.sort((a, b) => a - b); const out = []; for (let i = 0; i + 1 < xs.length; i += 2) { const [a, b] = [xs[i] + .03, xs[i + 1] - .03]; if (b - a > .04) out.push([[a * c - y * s, a * s + y * c], [b * c - y * s, b * s + y * c]]) } return out }
function scan(o, turn, gap) { const c = Math.cos(rad(turn)), s = Math.sin(rad(turn)), ys = o.map(([a, b]) => b * c - a * s), low = Math.min(...ys), high = Math.max(...ys), n = Math.max(1, Math.round((high - low) / gap)); return Array.from({ length: n }, (_, i) => cut(o, turn, mix(low, high, (i + .5) / n))).flat() }
const middleOf = o => { const [a, b, c, d] = boxOf([{ p: o }]); return [(a + c) / 2, (b + d) / 2] }, shrunk = (o, k) => { const [x, y] = middleOf(o); return o.map(([a, b]) => [mix(x, a, k), mix(y, b, k)]) }
const waves = ([a, b], long, high) => { const l = len(a, b), n = Math.max(3, Math.round(l / long * 6)), [u, v] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, q = high * Math.sin(t * l / long * TAU); return [a[0] + u * l * t - v * q, a[1] + v * l * t + u * q] }) }
const veins = (o, g) => { const [x] = middleOf(o), rib = cut(o, 90, -x)[0], half = s => o.map(([a, b]) => [s * Math.max(0, s * (a - x)) + x, b]); return [...rib ? [rib] : [], ...[1, -1].flatMap(s => scan(half(s), s * 38, g).map(q => s > 0 ? q : q.reverse()))] }
const grid = (o, g) => { const [a, b, c, d] = boxOf([{ p: o }]), out = []; for (let j = 0, y = b + g * .7; y < d - g * .3; y += g * .87, j++) for (let x = a + g * (j % 2 ? .9 : .4); x < c; x += g) if (inside(o, x, y)) out.push([x, y]); return out }
const inside = (o, x, y) => { let yes = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const [a, b] = o[i], [c, d] = o[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) yes = !yes } return yes }
// #endregion

// ---------------------------------------------------------------- words

// #region person
// Somebody of a people: the head is their sign. arms: down, up, open (both hands held out), held (one hand held out), folded.
const ARMS = {
  down: p => p.both([[.11, .72], [.23, .56], [.24, .38]]),
  up: p => { p.line([[-.11, .72], [-.23, .56], [-.24, .38]]).line([[.11, .72], [.25, .86], [.27, 1.1]]).hold('hand', .27, 1.2); for (const [x, y] of [[.19, 1.24], [.28, 1.28], [.37, 1.23]]) p.line([[.27, 1.1], [x, y]], { w: .8 }) },
  open: p => { for (const [y, d] of [[.7, 0], [.6, -.13]]) p.line([[.11, y], [.3, y - .1], [.48, y - .05]]).line([[.46, y - .04], [.53, y - .06], [.59, y + .02]], { w: .8 }); p.hold('hand', .55, .69).hold('hand2', .55, .59) },
  held: p => p.line([[-.11, .72], [-.23, .56], [-.24, .38]]).line([[.11, .7], [.3, .6], [.5, .64]]).line([[.46, .62], [.54, .6], [.61, .68]], { w: .8 }).hold('hand', .55, .7),
  folded: p => p.line([[-.12, .72], [-.24, .54], [.04, .45]]).line([[.12, .72], [.24, .56], [-.02, .52]]),
}
const person = (sign, { knife, open, empty, full, dot, small } = {}) => moved(pen(p => {
  p.body([[-.1, .78], [.1, .78], [.14, .55], [.2, .2], [-.2, .2], [-.14, .55]], { w: .95 }).both([[.09, .2], [.1, .03], [.17, 0]])
  ARMS[knife ? 'up' : open ? 'open' : empty ? 'held' : full ? 'folded' : 'down'](p); p.put(crest(sign), { y: .98, size: .175, thick: 1.75 }).hold('head', 0, 1.14).hold('foot', .3, 0)
  if (full) p.both([[.25, 1.08], [.3, .97], [.25, .86]], { w: .75 }).both([[.33, 1.12], [.39, .97], [.33, .82]], { w: .6 })          // the head is being shaken
  if (dot) { const own = dot === 'own'; p.other(own).dot(.56, .72, .045).dot(.56, .6, .045).other(false) }
}), { size: small ? .6 : 1 })
// #endregion

// #region giant
// Somebody with two long horns, three times as high as everybody else.
const horns = [[.2, 2.56], [.24, 2.88], [.46, 3.2], [.88, 3.3]]
const HAT = p => p.line([[-.62, 0], [-.3, -.07], [.3, -.07], [.62, 0], [.3, .06], [-.3, .06], [-.62, 0]]).line([[-.34, .05], [-.27, .34], [0, .43], [.27, .34], [.34, .05]]).line([[-.32, .15], [0, .1], [.32, .15]], { w: .8 })
const giant = {
  stands: ({ hat }) => pen(p => {
    p.body([[-.95, .34], [-1.02, 1.1], [-.82, 1.72], [-.4, 2.04], [.4, 2.04], [.82, 1.72], [1.02, 1.1], [.95, .34], [.4, .24], [-.4, .24]], { w: 1.25 }).line([[-.4, 2.04], [-.44, 2.36], [-.24, 2.6], [.24, 2.6], [.44, 2.36], [.4, 2.04]], { w: 1.2 }).both(horns, { w: 1.5 })
    p.both([[.16, 2.4], [.16, 2.36]], { w: 1.6 }).line([[-.1, 2.17], [.1, 2.17]], { w: .8 }).both([[.86, 1.62], [1.3, 1.15], [1.36, .4]], { w: 1.2 }); for (const x of [1.22, 1.37, 1.52]) p.both([[1.36, .4], [x, .12]])
    p.both([[.62, .28], [.66, .06], [.34, .03], [.2, .1], [.22, .24]]).hold('foot', 1.72, 0).hold('head', 0, 2.6); if (hat) p.other(hat === 'own').put(pen(HAT), { y: 2.62, size: 1.2 }).other(false)
  }),
  // On the side, with closed eyes, a hand below the cheek.
  asleep: ({ pillow }) => pen(p => {
    p.body([[-1, .06], [-1.04, .5], [-.62, .98], [.2, 1.12], [1, .98], [1.5, .56], [1.56, .06]], { w: 1.25 }).line([[-1.02, .62], [-1.28, .74], [-1.64, .62], [-1.76, .34], [-1.58, .09], [-1.02, .06]], { w: 1.2 }).line([[-1.6, .64], [-1.84, .9], [-2.2, 1], [-2.52, .84]], { w: 1.5 }).line([[-1.73, .44], [-2, .56], [-2.3, .5], [-2.56, .3]], { w: 1.5 })
    p.line([[-1.5, .42], [-1.4, .34], [-1.28, .42]], { w: 1.2 }).line([[-1.5, .2], [-1.36, .18]], { w: .8 }).line([[1.54, .34], [1.86, .3], [2.12, .4]]).line([[1.56, .1], [1.9, .08], [2.16, .1]]).line([[2.12, .4], [2.24, .24], [2.16, .1]]).hold('head', -1.4, .74).hold('foot', 2.5, 0)
    if (pillow) p.other(pillow === 'own').line([[-1.94, -.02], [-1.86, .06], [-1.4, .02], [-.96, .06], [-.88, -.02], [-.94, -.28], [-.88, -.36], [-1.4, -.32], [-1.94, -.36], [-1.88, -.28], [-1.94, -.02]]).line([[-1.7, -.14], [-1.12, -.14]], { w: .7 }).other(false)
  }),
  head: () => pen(p => p.line([[-1.1, .1], [-.7, .02], [-.42, .16], [-.46, .62], [-.24, .88], [.24, .88], [.46, .62], [.42, .16], [.7, .02], [1.1, .1]], { w: 1.2 }).both(horns.map(([x, y]) => [x, y - 1.72]), { w: 1.4 }).both([[.17, .6], [.17, .54]], { w: 1.6 }).line([[-.1, .32], [.1, .32]], { w: .8 }).hold('foot', 1.3, 0)),
  foot: () => pen(p => { p.line([[-.34, 2.1], [-.3, 1.1], [-.46, .5], [-.5, .14], [-.3, 0], [.9, 0], [1.24, .06], [1.3, .26], [1.06, .44], [.5, .62], [.32, 1.1], [.36, 2.1]], { w: 1.5 }); for (const [x, y] of [[.72, .3], [.94, .26], [1.14, .2]]) p.line([[x - .06, .02], [x - .1, y], [x + .05, y + .16]], { w: .9 }); p.line([[-.16, 1.7], [.2, 1.62]], { w: .7 }).line([[-.14, 1.5], [.18, 1.42]], { w: .7 }).hold('foot', 1.5, 0) }),
}
// #endregion

// #region shell
// The shell in the middle of the island. Each turn is so much smaller than the one before it (chapter 10).
const TURN = 2.35, spiral = (x, y, r, turns = 2.5, from = 100) => Array.from({ length: Math.round(18 * turns) + 1 }, (_, i) => { const u = i / 18, a = rad(from + 360 * u), q = r * TURN ** -u; return [x + q * Math.sin(a), y + q * Math.cos(a)] })
const shell = ({ breath = 0, mouth, hollow }) => pen(p => {
  const [x, y, r] = [0, 1.12, 1.12], on = (k, a) => { const q = r * TURN ** (-(a - 100) / 360) * k; return [x + q * Math.sin(rad(a)), y + q * Math.cos(rad(a))] }
  p.line(hollow ? spiral(x, y, r, 1.1) : spiral(x, y, r), { w: 1.35 }); for (const a of [150, 195, 240, 285, 330, ...hollow ? [] : [372, 420, 470]]) p.line([on(1, a), on(.78, a + 7), on(.55, a + 3)], { w: .7 })
  for (const a of [205, 250, 295, 340]) p.line([on(1, a - 6), on(1.2, a - 2), on(1, a + 6)], { w: .8 })
  if (mouth) p.line([[.62, .74], [1, 1.04], [1.27, .93], [1.54, 1.04], [1.92, .74], [1.6, .42], [1.27, .32], [.94, .42], [.62, .74]], { w: 1.25 }).line([[.62, .74], [.95, .7], [1.27, .64], [1.6, .7], [1.92, .74]], { w: 1 })
  else p.line([on(1, 100), [1.36, .8], [1.42, .4], [1.2, .08], [.7, .02]], { w: 1.1 })
  for (let k = 0; k < breath; k++) p.line(waves([[.5 + .24 * k, 2.42 + .27 * k], [1.42 + .24 * k, 2.42 + .27 * k]], .46, .075), { w: 1.05 })
  p.hold('middle', x, y).hold('lips', 1.27, .7).hold('foot', 1.7, 0).hold('head', 0, 2.36)
})
// #endregion

// #region words
// Every word: says is what it stands for, marks are what can be said about it (a list ['giant', 'asleep'] is a word with a mark), and draw gets the marks that are there, who: the signs of A and B, and n: how many.
// A word or a mark that begins with + has been added by somebody else.
const DOES = { knife: 'raises a hand', open: 'holds out both hands', empty: 'holds out one hand', full: 'shakes the head', dot: 'has something in each hand', small: 'is very small' }
export const words = {
  A: { says: 'one of the first', marks: DOES, draw: (m, { who }) => person(who[0], m) },
  B: { says: 'one of the others', marks: DOES, draw: (m, { who }) => person(who[1], m) },
  giant: { says: 'somebody enormous', marks: { asleep: 'lies on the side with closed eyes', pillow: 'has a pillow', hat: 'wears a hat', foot: 'puts down a foot', head: 'looks over the hill' }, draw: m => m.head ? giant.head(m) : m.foot ? giant.foot(m) : m.asleep ? giant.asleep(m) : giant.stands(m) },
  shell: { says: 'the shell', marks: { breath: 'breathes', mouth: 'has a mouth' }, draw: (m, { n = 3 }) => shell({ ...m, breath: m.breath ? n : 0 }) },
  wind: { says: 'the wind', draw: () => pen(p => { for (const y of [.16, .42, .68]) p.line(waves([[-.55, y], [.5, y]], .46, .085), { w: 1.15 }); p.hold('foot', .7, 0) }) },
  cup: { says: 'a cup', marks: { over: 'is turned over' }, draw: ({ over }) => over ? pen(p => p.line([[-.34, .02], [.34, .02]]).line([[-.29, .04], [-.25, .34], [-.11, .48], [.11, .48], [.25, .34], [.29, .04]], { w: 1.1 }).line([[-.12, .55], [.12, .55]]).hold('foot', .5, 0)) : pen(p => p.line([[-.34, .55], [.34, .55]]).line([[-.3, .53], [-.24, .2], [0, .06], [.24, .2], [.3, .53]], { w: 1.1 }).line([[-.12, 0], [.12, 0]]).hold('foot', .5, 0).hold('middle', 0, .55)) },
  hat: { says: 'a hat', draw: () => pen(p => p.put(pen(HAT), { y: .08 }).hold('foot', .8, 0)) },
  egg: { says: 'an egg', marks: { wool: 'is wrapped in wool', open: 'is broken, with a spoon beside it' }, draw: ({ wool, open }) => pen(p => { if (open) p.line([[-.24, .32], [-.16, .24], [-.07, .34], [.02, .24], [.11, .34], [.18, .25], [.24, .32], [.22, .12], [.1, .01], [-.1, .01], [-.22, .12], [-.24, .32]], { sharp: true }).line([[.34, .02], [.4, .34]], { w: .9 }).ring(.42, .46, .09, { tall: 1.4, w: .9 }); else { p.ring(0, .33, .25, { tall: 1.28, w: 1.15 }); if (wool) for (const y of [.18, .33, .48]) p.line(waves([[-.25, y], [.25, y + .05]], .17, .03), { w: .75 }) } p.hold('foot', .5, 0) }) },
  finger: { says: 'a finger', draw: () => pen(p => p.line([[-.12, -.5], [-.12, .12], [-.08, .28], [0, .34], [.08, .28], [.12, .12], [.12, -.5]], { w: 1.15 }).line([[-.06, .16], [0, .25], [.06, .16]], { w: .7 }).line([[-.1, -.16], [.1, -.16]], { w: .6 }).line([[-.12, -.5], [-.34, -.56], [-.42, -.8], [-.32, -1.12], [.24, -1.14], [.42, -.94], [.42, -.62], [.3, -.5], [.12, -.52]], { w: 1.15 }).line([[-.34, -.62], [-.16, -.76], [.06, -.72], [.08, -.62]], { w: .8 }).line([[.16, -.7], [.42, -.74]], { w: .7 }).line([[.14, -.9], [.42, -.92]], { w: .7 })) },
  strokes: { says: 'so many days', draw: (_, { n = 14 }) => pen(p => { let x = 0; for (let i = 0; i < n; i++) { const s = .025 * Math.sin(5 * i); p.line([[x + s, .56], [x - s, .02 + .03 * Math.sin(3 * i)]], { w: 1.1 }); if (i === n - 1) p.ring(x, .29, .15, { tall: 2.5, w: 1 }); x += i % 5 === 4 ? .3 : .15 } p.hold('foot', x + .1, 0) }) },
  path: { says: 'a path', around: true, draw: () => pen(p => { const at = (a, k) => [2.8 * k * Math.sin(rad(a)), .1 - .62 * k * Math.cos(rad(a))]; for (let a = -106; a < 104; a += 15) p.line([at(a, 1), at(a + 10, 1)], { w: .9 }).line([at(a + 4, .86), at(a + 12, .86)], { w: .7 }); for (const [a, k] of [[-104, 1.02], [-66, 1.16], [-32, 1.34], [4, 1.42]]) { const [x, y] = at(a, k); p.put(hut, { x, y: y - .1, size: .42 }) } p.hold('on', 2.36, -.3).hold('foot', 3.4, -.3) }) },
  net: { says: 'a net', draw: () => pen(p => { p.line([[-.62, 0], [-.58, 1.08]], { w: 1.2 }).line([[.62, 0], [.58, 1.08]], { w: 1.2 }); const at = (u, v) => [mix(-.59, .59, u), mix(1, .2, v) - .13 * Math.sin(Math.PI * u) * (1 - .3 * v)]; for (let i = 0; i <= 4; i++) p.line([0, .25, .5, .75, 1].map(t => at(t, i / 4)), { w: .7 }).line([0, .33, .67, 1].map(t => at((i + .5) / 5, t)), { w: .7 }); p.hold('foot', .8, 0).hold('middle', 0, .5) }) },
  boat: { says: 'a boat', draw: () => pen(p => p.line([[-.76, .5], [-.5, .15], [0, .04], [.5, .15], [.76, .5], [.3, .38], [-.3, .38], [-.76, .5]], { w: 1.15 }).line([[0, .38], [.02, 1.08]]).line([[.04, 1.04], [.44, .66], [.05, .56]], { w: .8 }).hold('foot', .95, 0).hold('middle', 0, .36)) },
  house: { says: 'a house', draw: () => hut },
  fire: { says: 'a fire', draw: () => pen(p => p.line([[-.38, 0], [.36, .15]], { w: 1.1 }).line([[-.36, .15], [.38, 0]], { w: 1.1 }).line([[-.02, .18], [-.26, .3], [-.3, .54], [-.2, .8], [-.12, .56], [-.02, .7], [.02, 1.06], [.18, .82], [.2, .6], [.28, .72], [.32, .44], [.2, .24], [-.02, .18]], { w: 1.1 }).line([[0, .28], [-.08, .44], [.02, .6], [.1, .42], [0, .28]], { w: .8 }).hold('foot', .5, 0)) },
  jar: { says: 'a jar', draw: () => pen(p => p.line([[-.14, 0], [-.32, .28], [-.3, .56], [-.13, .74], [-.17, .84], [.17, .84], [.13, .74], [.3, .56], [.32, .28], [.14, 0], [-.14, 0]], { w: 1.1 }).line([[-.31, .4], [0, .34], [.31, .4]], { w: .7 }).hold('foot', .5, 0).hold('middle', 0, .5)) },
  tree: { says: 'a tree', draw: () => pen(p => p.line([[-.07, 0], [-.04, .6]]).line([[.08, 0], [.04, .6]]).body([[-.1, .56], [-.44, .62], [-.52, .92], [-.3, 1.2], [0, 1.32], [.32, 1.18], [.52, .9], [.42, .62], [.1, .56]], { w: 1.05 }).hold('foot', .6, 0)) },
  stone: { says: 'a stone', draw: () => pen(p => p.line([[-.34, 0], [-.4, .22], [-.18, .42], [.14, .44], [.38, .24], [.34, 0], [-.34, 0]], { w: 1.1 }).line([[-.12, .3], [.04, .32]], { w: .7 }).hold('foot', .55, 0)) },
  hand: { says: 'a hand', draw: () => pen(p => p.line([[-.13, 0], [-.19, .3], [-.4, .5], [-.33, .58], [-.17, .47], [-.21, .88], [-.11, .9], [-.07, .54], [-.05, 1], [.05, 1], [.06, .54], [.14, .92], [.23, .88], [.17, .48], [.3, .72], [.37, .66], [.25, .3], [.15, 0]], { w: 1.05 }).hold('foot', .5, 0)) },
  stakes: { says: 'pointed stakes', marks: { out: 'have been pulled out' }, draw: ({ out }) => out ? pen(p => { for (const [x, y, a] of [[-.7, .1, 8], [-.1, .02, -6], [.5, .12, 14]]) { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); p.line([[x - .3 * c, y - .3 * s], [x + .3 * c, y + .3 * s], [x + .4 * c, y + .4 * s + .03]], { w: 1.2 }) } for (const x of [-.75, -.25, .25, .75]) p.ring(x, .34, .05, { tall: .6, w: .7 }); p.hold('foot', 1.2, 0) }) : pen(p => { for (const [x, l] of [[-.8, -.06], [-.4, .03], [0, -.03], [.4, .05], [.8, 0]]) p.line([[x - .055 + l, 0], [x - .05, .62], [x, .8], [x + .05, .62], [x + .055 + l, 0]], { w: 1, sharp: true }); p.line([[-.9, .34], [.9, .38]], { w: .8 }).hold('foot', 1.1, 0) }) },
  lamp: { says: 'a light', draw: () => pen(p => { p.dot(0, .5, .1); for (let a = 0; a < 360; a += 45) p.line([[.2 * Math.sin(rad(a)), .5 + .2 * Math.cos(rad(a))], [.4 * Math.sin(rad(a)), .5 + .4 * Math.cos(rad(a))]], { w: .8 }); p.hold('foot', .55, 0) }) },
}
const hut = pen(p => p.line([[-.4, 0], [-.34, .36], [-.5, .34], [0, .86], [.5, .34], [.34, .36], [.4, 0]], { w: 1.1 }).line([[-.12, 0], [-.12, .3], [.1, .3], [.1, 0]], { w: .8 }).hold('foot', .65, 0))
// #endregion

// ---------------------------------------------------------------- what holds between two terms

// #region relations
// Each gets two drawings, and puts them where they belong. first: whoever was named first in the sentence. What stands higher on the rock lay higher on the island, and what is larger was more important.
const right = d => d.at.foot?.[0] ?? boxOf(d.strokes)[2], left = d => boxOf(d.strokes)[0], top = d => boxOf(d.strokes)[3], low = d => boxOf(d.strokes)[1], wide = d => { const [a, , c] = boxOf(d.strokes); return c - a }, center = d => { const [a, , c] = boxOf(d.strokes); return (a + c) / 2 }
const upTo = (d, x) => ({ ...d, at: { ...d.at, foot: [x, 0] } }), next = (a, b, gap) => { const m = moved(b, { x: right(a) + gap - left(b) }); return upTo(joined(a, m), right(m)) }          // whoever comes next stands to the right of all
const hop = pen(p => p.line([[0, .12], [.22, .42], [.5, .2]], { w: .9 }).line([[.31, .23], [.5, .2], [.51, .39]], { w: .9 }))
export const relations = {
  beside: { says: (a, b) => `${a}. Beside it: ${b}`, put: (a, b, { first }) => { if (first?.at.foot && first !== a) return joined(a, moved(b, { x: first.at.foot[0] - left(b) - .1, y: first.at.foot[1] })); return next(a, b, .16) } },
  and: { says: (a, b) => `${a}, and ${b}`, put: (a, b) => next(a, b, .3) },
  then: { says: (a, b) => `First ${a}. Then ${b}`, put: (a, b) => { const x = right(a) + .1, m = moved(b, { x: x + .72 - left(b) }); return upTo(joined(a, moved(hop, { x, y: Math.min(.6, top(b) * .3) }), m), right(m)) } },
  facing: { says: (a, b) => `${a}. Opposite, ${b}`, put: (a, b, { row }) => { const side = (d, flip) => joined(...[2, 1, 0].map(k => moved(d, { x: (flip ? 1 : -1) * (.78 + .74 * k), y: .06 * k, size: 1 - .05 * k, flip }))); return row ? joined(side(a, false), side(b, true)) : joined(moved(a, { x: -.78 }), moved(b, { x: .78, flip: true })) } },
  below: { says: (a, b) => `${a}. Above, ${b}`, put: (a, b) => { const y = top(a) + .34, w = Math.max(wide(a), wide(b)) * .52, x = center(a); return joined(a, pen(p => p.line(Array.from({ length: 9 }, (_, i) => [x + w * (i / 4 - 1), y - .12 + .05 * Math.sin(2.1 * i)]), { w: .9 })), moved(b, { x: x - center(b), y })) } },
  above: { says: (a, b) => `${b}. Above, ${a}`, put: (a, b, c) => relations.below.put(b, a, c) },
  on: { says: (a, b) => `${a}, on ${b}`, put: (a, b) => { const [x, y] = b.at.on ?? b.at.head ?? [center(b), top(b)], size = b.at.on ? .66 : 1; return joined(b, moved(a, { x: x - size * center(a), y: y - size * low(a), size })) } },
  around: { says: (a, b) => `${a}, and in its middle ${b}`, put: (a, b) => { const [x, y] = a.at.middle ?? [center(a), top(a) / 2], size = 1.12; return joined(a, moved(b, { x: x - size * center(b), y: y - size * (top(b) + low(b)) / 2, size })) } },
  under: { says: (a, b) => `${a}, and on it ${b}`, put: (a, b) => { const [x, y] = a.at.lips ?? a.at.head ?? [center(a), top(a)]; return joined(a, moved(b, { x: x - center(b), y })) } },
  touch: { says: (a, b) => `${a}, together under ${b}`, put: (a, b) => { const size = Math.min(1.7, wide(a) * 1.12 / wide(b)); return joined(a, moved(b, { x: center(a) - size * center(b), y: top(a) - .06, size })) } },
  gives: { says: (a, b) => `${a} gives ${b}`, put: (a, b) => { const [x, y] = a.at.hand ?? [right(a), .6], size = .55; return joined(a, moved(b, { x: x + .08 - size * center(b), y: y - size * low(b), size })) } },
  refuses: { says: (a, b) => `${a} wants nothing to do with ${b}`, put: (a, b) => { const x = right(a) + .1, far = .86; return joined(a, pen(p => p.line([[x, .72], [x + .16, .62], [x + .1, .54], [x + .3, .46]], { sharp: true }).line([[x + far - .3, .4], [x + far - .1, .34], [x + far - .16, .24], [x + far, .16]], { sharp: true })), moved(b, { x: x + far + .1 - left(b) })) } },
}
// #endregion

// ---------------------------------------------------------------- from a sentence to a drawing

// #region compose
const relationOf = name => relations[name] ?? relations.beside ?? Object.values(relations)[0] ?? fail('E630', `chalk knows no relation '${name}'`, nearest(name, Object.keys(relations)) ? `Did you mean '${nearest(name, Object.keys(relations))}'?` : `There are ${Object.keys(relations).join(', ')}.`)
const bare = w => w.startsWith('+') ? w.slice(1) : w
// A term: nouns with their marks. ['giant', 'asleep', '+pillow'] is one drawing, ['A', 'B'] are two that stand side by side, and ['path', 'shell'] is a path around a shell.
const SOON = new Set(), STANDIN = d => ['ring', 'sun', 'house', 'path'].find(n => d[n]) ?? Object.keys(d)[0]          // until A has drawn the words of this world
function termOf(term, { who, n, dictionary }, hollow = false) {
  if (!Array.isArray(term) || !term.length) fail('E631', `a term is a list, such as ['shell', 'breath'], and not ${JSON.stringify(term)}`)
  const nouns = []; for (const w of term) {
    const name = bare(w), own = w !== name, last = nouns.at(-1), takes = last ? dictionary[last.name].marks ?? {} : {}
    if (name in takes) last.marks[name] = own ? 'own' : true; else if (dictionary[name]) nouns.push({ name, own, marks: {} })
    else if (SOON.has(name) || !last) nouns.push({ name: STANDIN(dictionary), own, marks: {} }); else if (true) continue; else fail('E630', `chalk knows no word '${name}'${last ? `, and ${last.name} has no such mark` : ''}`, nearest(name, [...Object.keys(takes), ...Object.keys(dictionary)]) ? `Did you mean '${nearest(name, [...Object.keys(takes), ...Object.keys(dictionary)])}'?` : `Words are ${Object.keys(dictionary).join(', ')}.${Object.keys(takes).length ? ` Marks for ${last.name} are ${Object.keys(takes).join(', ')}.` : ''}`)
  }
  if (hollow) nouns.at(-1).marks.hollow = true
  return nouns.map(({ name, own, marks: m }) => { const d = dictionary[name].draw(m, { who, n }); return { name, marks: m, own, around: dictionary[name].around, d: { ...d, strokes: d.strokes.map(s => ({ ...s, own: s.own || own })) } } })
}
// The words of one term beside each other.
const placed = (nouns, i) => { const tag = d => ({ ...d, strokes: d.strokes.map(s => ({ ...s, term: i })) }); let all = null; for (const q of [...nouns].sort((a, b) => !!b.around - !!a.around)) { const d = tag(q.d); all = !all ? d : q.name === 'finger' ? joined(moved(all, { x: -.16, turn: -5 }), moved(d, { x: .16, turn: 5 })) : nouns.some(p => p.around) ? { strokes: [...all.strokes, ...d.strokes], at: { ...d.at, ...all.at } } : joined(all, moved(d, { x: .56, flip: true })) } return all }
// The whole sentence. "is" says the same of two: [['cup', 'over'], 'is', ['A', 'full'], 'or', ['B', 'empty']] puts a cup beside each of them.
function composed(sentence, how) {
  if (!Array.isArray(sentence) || !sentence.length) fail('E631', 'chalk() takes a sentence', "For example [['shell', 'breath'], 'then', ['shell']].")
  const terms = sentence.filter((_, i) => i % 2 === 0), links = sentence.filter((_, i) => i % 2), parts = terms.map((t, i) => termOf(t, how, links[i] === 'around')), one = i => placed(parts[i], i)
  if (links[0] === 'is') return { terms, links, d: terms.slice(1).map((_, k) => { const d = next(one(0), moved(one(k + 1), { flip: k > 0 }), .05); return { ...d, at: { foot: [boxOf(d.strokes)[2], 0] } } }).reduce((a, b) => next(a, b, .75)) }
  // The same word before and after "then": it gets less, step by step.
  if (links.length === 1 && links[0] === 'then' && terms[0][0] === terms[1][0] && terms[0].includes('breath')) return { terms, links, d: [3, 2, 1].map((n, k) => placed(termOf(terms[0], { ...how, n }), k ? 1 : 0)).reduce((a, b) => relations.then.put(a, b, {})) }
  const first = one(0); let d = first; links.forEach((r, k) => { d = relationOf(r).put(d, one(k + 1), { first: { at: d.at }, row: how.row ?? (terms[k].includes('open') ? 1 : 0) }) }); return { terms, links, d }
}
// #endregion

// #region written
// How a line becomes chalk: points close to each other, each with a width, and gaps where the chalk has gone. curve: a soft line through all points.
function along(points, step, sharp) {
  const at = sharp || points.length < 3 ? u => { const q = u * (points.length - 1), i = Math.min(points.length - 2, Math.floor(q)), t = q - i; return [mix(points[i][0], points[i + 1][0], t), mix(points[i][1], points[i + 1][1], t)] } : u => {
    const n = points.length, round = len(points[0], points[n - 1]) < 1e-6, q = u * (n - 1), i = Math.min(n - 2, Math.floor(q)), t = q - i, g = k => round ? points[(k + n - 1) % (n - 1)] : points[clamp(k, 0, n - 1)], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]
    return [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)) }
  let long = 0; for (let i = 1; i < points.length; i++) long += len(points[i - 1], points[i]); const n = Math.max(points.length - 1, Math.ceil(long / step)); return [Array.from({ length: n + 1 }, (_, i) => at(i / n)), long]
}
// Gives [{ points: [[x, y, width], …], own, term, pale, dot }]: pale is 0 for fresh chalk, and 1 where one hardly sees it any more. A dot has one point only.
function written({ strokes }, { hand, other, age, wiped, seed }) {
  const out = [], rng = random(`chalk ${seed}`), [x0, y0, x1, y1] = boxOf(strokes), faded = 1 - Math.exp(-age / 170), smear = wiped ? [0, 1, 2].map(k => ({ x: mix(x0, x1, .3 + .22 * k + rng(-.05, .05)), y: mix(y0, y1, .5 + rng(-.12, .12)), a: rad(rng(52, 74)), r: .12 * (y1 - y0) + .05 })) : []
  // Somebody has wiped over it with a sleeve: how much of the line at x, y is gone?
  const gone = (x, y) => { let k = 0; for (const s of smear) { const d = Math.abs((x - s.x) * Math.sin(s.a) - (y - s.y) * Math.cos(s.a)); k = Math.max(k, clamp(1.5 - d / s.r)) } return k * wiped }
  const lay = (points, w, { own, term }, H, minor = false) => {
    const n = points.length - 1; let run = []; const end = () => { if (run.length > 1) out.push({ points: run, own, term, pale: clamp(faded * (minor ? .95 : .7)) }); run = [] }
    points.forEach(([x, y], i) => { const grit = noise(x * 6.1 + seed * 3.7, y * 6.1 + 9), fine = noise(x * 23 + 5, y * 23 + seed), left = faded * (minor ? .42 : .26) + .66 * gone(x, y); if (grit * .6 + fine * .4 < .2 + left * .62) return end(); const u = n ? i / n : .5; run.push([x, y, w * LINE * (H.thick?.(u) ?? 1) * (.82 + .36 * fine)]) }); end()
  }
  for (const s of strokes) {
    if (s.dot) { const [[x, y]] = s.p; if (gone(x, y) < .75) out.push({ points: [[x, y, s.w * LINE]], own: s.own, term: s.term, dot: true, pale: faded * .7 }); continue }
    const H = HANDS[s.own ? other : hand] ?? HANDS.ring, put = (points, w, minor, sharp = s.sharp) => {
      let [q, long] = along(points, H.straight && !sharp && points.length > 3 ? H.straight : .05, sharp)
      if (H.straight && !sharp) q = along(q, .05, true)[0]; q = q.map(([x, y]) => [x + .012 * (noise(x * 2.3 + 40, y * 2.3 + seed) - .5) * 2, y + .012 * (noise(x * 2.3 + 80, y * 2.3 + seed) - .5) * 2])
      if (H.trembles && long > .3) { let d = 0; q = q.map((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], l = len(a, b) || 1; if (i) d += len(a, p); const k = H.trembles * Math.sin(d * 26); return [p[0] - (b[1] - a[1]) / l * k, p[1] + (b[0] - a[0]) / l * k] }) }
      if (H.dotted && (long > .16 || !minor)) { let d = 0, last = -1; const dots = []; q.forEach((p, i) => { if (i) d += len(q[i - 1], p) }); const n = Math.max(2, Math.round(d / H.dotted)); d = 0; q.forEach((p, i) => { if (i) d += len(q[i - 1], p); const k = Math.round(d / H.dotted); if (k !== last && k <= n) { last = k; dots.push(p) } }); for (const [x, y] of dots) if (noise(x * 6.1 + seed * 3.7, y * 6.1 + 9) > .2 + .5 * faded * (minor ? .5 : .3) + .5 * gone(x, y)) out.push({ points: [[x, y, w * 1.3 * LINE]], own: s.own, term: s.term, dot: true, pale: clamp(faded * (minor ? .95 : .7)) }); return }
      if (H.thrice && long > .45 && !minor) for (const k of [-1, 1]) lay(q.map((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], l = len(a, b) || 1; return [p[0] - (b[1] - a[1]) / l * H.thrice * k, p[1] + (b[0] - a[0]) / l * H.thrice * k] }), w * .5, s, H, true)
      lay(q, w * (H.thrice && long > .45 && !minor ? .7 : 1), s, H, minor)
    }
    if (s.fill) { const [, b, , d] = boxOf([s]), outline = along(s.p, .06)[0], g = .1 * Math.max(1, (d - b) / .62) ** .62; for (const q of H.fill(outline, g)) if (typeof q[0] === 'number') out.push({ points: [[...q, s.w * 1.05 * LINE]], own: s.own, term: s.term, dot: true, pale: clamp(faded * .95) }); else put(q, s.w * .72, true, q.length === 2) }
    put(s.p, s.w, false)
  }
  return { lines: out, smear }
}
// #endregion

// ---------------------------------------------------------------- chalk()

// #region chalk
const cache = new WeakMap(), drawn = (s, what, make) => { let c = cache.get(s); if (!c) cache.set(s, c = {}); return c[what] ??= make() }
const compose = s => drawn(s, 'd', () => composed(s.sentence, { who: s.who ?? [s.also ?? 'comb', s.by ?? 'ring'], n: s.n, dictionary: { ...words, ...s.more } })), write = s => drawn(s, 'w', () => written(compose(s).d, { hand: s.by ?? 'ring', other: s.also ?? 'comb', age: s.age, wiped: s.wiped, seed: s.seed }))
const isPeople = name => crests.includes(name) ? name : ['lamp', 'mason', 'block'].includes(name) ? crests[name === 'lamp' ? 0 : 1] : fail('E632', `there is no people with the sign '${name}'`, nearest(name, crests) ? `Did you mean '${nearest(name, crests)}'?` : `The signs are ${crests.join(', ')}.`)
export const chalk = api('chalk', {
  takes: ['list'], start: sentence => ({ sentence, by: null, also: null, who: null, n: undefined, age: 0, wiped: 0, seed: 1, more: {} }),
  methods: {
    by: (_, people) => ({ by: isPeople(people) }), also: (_, people) => ({ also: isPeople(people) }), between: (_, a, b) => ({ who: [isPeople(a), isPeople(b)] }), aged: (_, years = 100) => ({ age: years }), wiped: (_, k = 1) => ({ wiped: k }), many: (_, n) => ({ n }), seed: (_, seed) => ({ seed }),
    // A word of your own: { draw: pen => pen.line([[0, 0], [1, 1]]) }, or a drawing that is there already.
    knows: (s, more) => ({ more: { ...s.more, ...Object.fromEntries(Object.entries(more).map(([k, v]) => [k, { says: `a ${k}`, ...typeof v === 'function' ? { draw: () => pen(v) } : v }])) } }),
  },
  gives: {
    // Everything that a pen has to do, one after the other: { points: [[x, y, width], …], own, term, pale }.
    lines: s => write(s).lines, smear: s => write(s).smear, box: s => drawn(s, 'box', () => boxOf(compose(s).d.strokes)), hands: s => [s.by ?? 'ring', s.also ?? 'comb'], age: s => s.age, long: s => drawn(s, 'long', () => write(s).lines.reduce((n, { points: p }) => n + p.reduce((m, q, i) => m + (i ? len(p[i - 1], q) : .02), 0), 0)),
    // The sentence, sign by sign: every term by itself, as a drawing of its own.
    signs: s => drawn(s, 'signs', () => s.sentence.filter((_, i) => i % 2 === 0).map(term => chalk.from({ ...s, sentence: [term] }))), sentence: s => s.sentence,
    says: s => wordsFor(s.sentence, { more: s.more }), ours: s => wordsFor(s.sentence, { tongue: 'ours', more: s.more }), theirs: s => wordsFor(s.sentence, { tongue: 'theirs', more: s.more }),          // what one sees, and what each of two peoples reads in it
  },
  docs: {
    $: 'A drawing in chalk, made of a sentence: chalk([[\'giant\', \'asleep\'], \'below\', [\'shell\', \'breath\']]).', by: 'Who draws it: the sign of a people. Every people has its own hand.', also: 'Who has added something later, in another color. In a sentence such words begin with a +.', between: 'Who A and B are: two signs.', aged: 'So many years ago. Old chalk is paler, and parts of it are gone.', wiped: 'Somebody has tried to wipe it off, from 0 to 1.', many: 'How many strokes, or how many waves.', seed: 'Another number is drawn by another day of the same hand.', knows: 'Words of your own, as lambdas that get a pen.',
    lines: 'All lines, in the order in which they are drawn.', signs: 'Every term by itself.', says: 'What one sees, in words.', ours: 'What it says to those who have drawn it.', theirs: 'What the others read in it.', box: 'How far it goes: [left, low, right, high].', long: 'How much chalk it takes.',
  },
})
// #endregion

// #region words
// The other way round: a sentence in words. wordsFor(sentence) says what one sees. What was meant is another matter: what a sign means has to be agreed upon, and the two peoples have not agreed.
// So each of them has a book of its own (tongues): for every word a name and a whole statement, also with one of its marks, and for every relation how two of them belong together. wordsFor(sentence, { tongue: 'theirs' }) translates with it.
// key: true, if both know the rock on which the thing itself hangs beside its sign. Then seven words mean the same for both. The order in which one reads is not written there.
export const KEY = ['shell', 'wind', 'giant', 'net', 'cup', 'house', 'hat']
const One = t => t[0].toUpperCase() + t.slice(1)
export const tongues = {
  // Those who draw it. They read from left to right, and what stands above lies above.
  ours: {
    words: {
      A: ['one of us', 'one of us is here', { knife: 'it was one of us', open: 'we have nothing left', empty: 'we would like some more', full: 'we have had enough', small: 'one of us is still a child', dot: 'we have brought something' }], B: ['one of you', 'one of you is there', { knife: 'it was one of you', open: 'you have nothing left', empty: 'you would like some more', full: 'you have had enough', small: 'one of you is still a child', dot: 'you have brought something' }],
      giant: ['somebody enormous', 'somebody enormous is coming', { asleep: 'somebody enormous is asleep', foot: 'somebody enormous puts a foot down', head: 'somebody enormous looks over the hill' }], shell: ['the shell', 'the shell is silent', { breath: 'the shell breathes', mouth: 'the shell hears everything' }],
      wind: ['the breath', 'it breathes'], cup: ['a cup', 'we are thirsty', { over: 'we have had enough' }], hat: ['a hat', 'somebody important is here'], egg: ['something that is going to hatch', 'something is going to hatch', { open: 'something has hatched' }], finger: ['a finger', 'be quiet'], strokes: ['so many days', 'so many days are left'],
      path: ['the path', 'this is the way'], net: ['a net', 'we are catching something'], boat: ['a boat', 'we have come over the water'], house: ['a house', 'come in'], fire: ['a fire', 'it is warm here'], jar: ['a jar', 'we keep something for the winter'], tree: ['a tree', 'something grows here'], stone: ['a stone', 'here is the border'], hand: ['a hand', 'this is mine'], stakes: ['stakes', 'stay away', { out: 'one can come closer again' }], lamp: ['a light', 'somebody is awake'],
    },
    links: { below: (a, b) => `${b[1]}, and below that ${a[1]}`, then: (a, b) => `first ${a[1]}, then ${b[1]}`, facing: (a, b) => `${a[1]}, and ${b[1]}`, on: (a, b) => `${a[0]} is on ${b[0]}`, around: (a, b) => `${a[0]} is like ${b[0]}`, under: (a, b) => `${a[1]}: ${b[1]}`, touch: a => `${a[0]} belong together`, gives: (a, b) => `${a[0]} gives you ${b[0]}`, refuses: (a, b) => `${a[0]} no longer talks to ${b[0]}` },
  },
  // Those who find it. They read from right to left and from top to bottom, and what stands farther down comes later.
  theirs: {
    words: {
      A: ['one of them', 'one of them is standing around', { knife: 'one of them says stop', open: 'they say good morning', empty: 'they want to shake hands', full: 'it tastes awful', small: 'one of them is far away', dot: 'they want to sell something' }], B: ['one of us', 'one of us is standing around', { knife: 'one of us says stop', open: 'we say good morning', empty: 'we want to shake hands', full: 'it tastes awful', small: 'one of us is far away', dot: 'we want to sell something' }],
      giant: ['somebody’s uncle', 'somebody’s uncle goes for a walk', { asleep: 'somebody’s uncle is dead', foot: 'somebody has lost a very large shoe', head: 'a goat has got out' }], shell: ['the mountain', 'there is no wind on the mountain', { breath: 'it is windy on the mountain', mouth: 'the mountain has a toothache' }],
      wind: ['water', 'there is water here'], cup: ['a cup', 'they invite us', { over: 'their cup is empty' }], hat: ['a roof', 'it is going to rain'], egg: ['an egg', 'breakfast is ready', { open: 'breakfast is over' }], finger: ['a finger', 'it hurts here'], strokes: ['so many people', 'so many people have come'],
      path: ['a belt', 'it goes around in a circle'], net: ['a fence', 'nobody may go there'], boat: ['a boat', 'they are leaving'], house: ['a house', 'this belongs to them'], fire: ['a fire', 'it burns, run'], jar: ['a jar', 'they have something to drink'], tree: ['a tree', 'here is firewood'], stone: ['a loaf of bread', 'here is bread'], hand: ['a hand', 'they are waving'], stakes: ['a fence', 'they are building a fence', { out: 'somebody has stolen the fence' }], lamp: ['the sun', 'it is noon'],
    },
    links: { below: (a, b) => `first ${b[1]}, then ${a[1]}`, then: (a, b) => `first ${b[1]}, then ${a[1]}`, facing: (a, b) => `${a[1]}, and ${b[1]}`, on: (a, b) => `${a[0]} is larger than ${b[0]}`, around: (a, b) => `${b[1]}, and it comes from ${a[0]}`, under: (a, b) => `${a[1]}: ${b[1]}`, touch: a => `${a[0]} are standing in the rain`, gives: (a, b) => `${a[0]} has taken ${b[0]}`, refuses: (a, b) => `lightning strikes between ${a[0]} and ${b[0]}` },
  },
}
// The words of a term, each with the marks that belong to it.
const nounsOf = (term, dictionary) => { const all = []; for (const w of term) { const name = bare(w), last = all.at(-1); if (last && dictionary[last.name]?.marks && name in dictionary[last.name].marks) last.marks.push(name); else all.push({ name, marks: [] }) } return all }
const seen = (term, dictionary) => { const all = nounsOf(term, dictionary), two = all.length > 1 && all.every(q => q.name === all[0].name); if (two) return `two ${dictionary[all[0].name].says.replace(/^an? /, '')}s`; const each = all.map(({ name, marks }) => { const q = dictionary[name], does = marks.map(m => q.marks[m]); return `${q?.says ?? name}${does.length ? ' ' + (does.length > 1 ? `${does.slice(0, -1).join(', ')} and ${does.at(-1)}` : does[0]) : ''}` }); return all[0].name === 'path' && each[1] ? `${each[0]} around ${each.slice(1).join(' and ')}` : each.join(' and ') }
const meant = (term, dictionary, book, key) => { const all = nounsOf(term, dictionary).map(({ name, marks }) => { if (key && KEY.includes(name) && !marks.length) return [dictionary[name].says, `there is ${dictionary[name].says}`]; const [noun, says, more = {}] = book[name] ?? [dictionary[name]?.says ?? name, `there is ${dictionary[name]?.says ?? name}`], mark = marks.findLast(m => more[m]); return [noun, mark ? more[mark] : says] }), names = [...new Set(all.map(q => q[0]))]; return [term[0] === 'path' && names.length > 1 ? `${names[0]} around ${names[1]}` : names.join(' and '), all.at(-1)[1]] }
export function wordsFor(sentence, { tongue = null, key = false, more = {} } = {}) {
  const dictionary = { ...words, ...more }, terms = sentence.filter((_, i) => i % 2 === 0), links = sentence.filter((_, i) => i % 2), end = t => One(t).replace(/([.:]) ([a-z])/g, (_, d, c) => `${d} ${d === '.' ? c.toUpperCase() : c}`) + '.'
  if (!tongue) { const t = terms.map((q, i) => { const all = nounsOf(q, dictionary), says = seen(q, dictionary); return [links[i], links[i - 1]].includes('then') && all.every(n => !n.marks.length) ? `there ${/^(so many|pointed|two)\b/.test(says) || all.length > 1 ? 'are' : 'is'} ${says}` : says }); return links[0] === 'is' ? t.slice(1).map(q => end(`${t[0]}, and beside it ${q}`)).join(' ') : end(links.reduce((a, r, i) => relations[r]?.says(a, t[i + 1]) ?? `${a} ${r} ${t[i + 1]}`, t[0])) }
  const { words: book, links: how } = tongues[tongue] ?? fail('E633', `nobody speaks '${tongue}'`, `There are ${Object.keys(tongues).join(' and ')}.`), t = terms.map(q => meant(q, dictionary, book, key)), both = (a, b) => `${a[1]}, and ${b[1]}`
  if (links[0] === 'is') return end(t.slice(1).map(q => q[1]).join(', or ')).replace(/\.$/, '?'); let first = t[0], out = null
  links.forEach((r, i) => { const flip = r === 'above', f = how[flip ? 'below' : r] ?? both, a = out ? [first[0], out] : first; out = flip ? f(t[i + 1], a) : f(a, t[i + 1]) }); return end(out ?? first[1])
}
// #endregion
