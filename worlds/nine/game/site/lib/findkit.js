// What the finds are made with: a few materials, stones, patches of ground, the hand of the large one, and two small animals.
// A scene is written in its own measures: the middle is 0, 0, one comes from +z, and x is to the right of whoever stands behind it.
import { part, asks, random, aloft, live, clamp, mix, ease, noise, compose, stateOf } from './core.js'
import { shape, Sheet, tube, turned, blade, orb, stone, curve } from './shapes.js'
import { times, sheet, melt } from './forms.js'
import { weld } from './forge.js'
import { blend } from './palettes.js'

export const TAU = 2 * Math.PI, rad = d => d * Math.PI / 180, sin = d => Math.sin(rad(d)), cos = d => Math.cos(rad(d))
export const soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }

// #region tools
// What a scene is told: seed, its own random numbers, high(x, z), the height of the land measured from its middle, way, the color of trodden ground in its region, pool(part), the color of still water there, and on(…), spots on the land. A spot is [x, z, turn, how much higher].
// at and turn: where it stands in the world, and how it is turned, land(x, z): the height of the world, or null for a picture of the find by itself, and far: how far it is from the shell. hour(): the hour, or null. since(t) and answer(t): the breath of the shell at this place (breath.js).
export const WAY = { landing: 'foam', fen: 'stain', forest: 'wood', terraces: 'foam', throat: 'stone', hollow: 'slate', whorl: 'stone', yard: 'wood', moor: 'straw', sands: 'foam' }
// pool colors standing water: where the sand is orange, 'water' is as dark as wine, so ponds are turquoise there.
export const POOL = { sands: { tint: 'straw', shade: 'far', fade: 'straw' } }
// trace: what a history (saga.js) says about it: who has made it (sign), who has added something (own), both of them (signs), how many (count), how long ago (age), and so on. A find that belongs to no history has none.
const USUAL = { sign: 'ring', own: 'comb', signs: null, count: null, age: 90, says: '' }
export const told = ({ seed = 1, ground = null, region = null, hour = null, at = [0, 0], turn = 0, land = null, breath = ALONE, trace = null, dark = null, now = {}, base = 0, floorNo = null } = {}) => {
  const high = ground ?? (() => 0), w = POOL[region] ?? { tint: 'water', shade: 'deep', fade: 'sky' }, [X, Z] = at
  const from = { ...USUAL, ...Object.fromEntries(Object.entries(trace ?? {}).filter(([, v]) => v !== null && v !== undefined)) }; from.signs ??= [from.own === from.sign ? 'ring' : from.own, from.sign]; if (!trace?.sign && trace?.signs) from.sign = trace.signs[1] ?? trace.signs[0]; if (!trace?.own && from.signs) from.own = from.signs.find(s => s !== from.sign) ?? 'ring'; from.it = trace
  return { dark, now, base, floorNo, seed, trace: from, rng: random(`find ${seed}`), high, region, at, turn, land, far: Math.hypot(X, Z), hour: typeof hour === 'function' ? hour : () => hour, since: t => breath.since(X, Z, t), answer: t => breath.answer(X, Z, t), way: WAY[region] ?? 'straw', pool: p => p.marks('skin').tint(w.tint).shade(w.shade).fade(w.fade), on: (...list) => aloft(list.map(([x, z, turn = 0, up = 0]) => [x, high(x, z) + up, z, turn])) }
}
// For a picture of one find by itself: a breath comes every half minute, and the first one has just arrived.
const ALONE = { since: (x, z, t) => (t + 4) % 30, answer: (x, z, t) => { const s = (t + 4) % 30; return ease(0, 4, s) * (1 - ease(13, 20, s)) } }
export const wood = p => p.marks('bark').tint('wood').shade('stain'), dark = p => p.marks('bark').tint('stain').shade('bark'), rock = p => p.marks('stone').tint('stone').shade('ridge'), old = p => p.marks('mossy').tint('stone').shade('slate'), iron = p => p.marks('metal').tint('stone').shade('ridge').fade('stone')
// A stone of a few faces. One with 80 triangles is enough for whatever is smaller than a head, and 320 for a boulder.
export const block = (width, height, depth, seed, { fine = 1, ...how } = {}) => stone({ width, height, depth, cuts: 9, block: 3.4, soft: .08, seed, ...how }).steps(fine)
// Thin bars from a to b: [[a, b, radius], …]. They are tubes, because a cast makes a thin tube thicker for whoever is far away, and never longer.
export const bars = (list, { sides = 5 } = {}) => weld(...list.map(([a, b, r = .05]) => tube([a, b], r).sides(sides).steps(1)))
export const spots = (...list) => aloft(list)
// How far does a surface reach to the front (+z) at the point x, y? For whatever is painted on it.
export const front = (thing, { at: [a, b, c] = [0, 0, 0], turn = 0, tilt = 0 } = {}, x, y) => {
  const { position: P, index: I } = thing.mesh(), m = compose([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, a, b, c, 1], turn, tilt, 0, 0, 0, 1), q = k => { const [u, v, w] = [P[3 * k], P[3 * k + 1], P[3 * k + 2]]; return [m[0] * u + m[4] * v + m[8] * w + m[12], m[1] * u + m[5] * v + m[9] * w + m[13], m[2] * u + m[6] * v + m[10] * w + m[14]] }; let best = -Infinity
  for (let t = 0; t < I.length; t += 3) { const [p, r, s] = [q(I[t]), q(I[t + 1]), q(I[t + 2])], d = (r[1] - s[1]) * (p[0] - s[0]) + (s[0] - r[0]) * (p[1] - s[1]); if (Math.abs(d) < 1e-9) continue; const u = ((r[1] - s[1]) * (x - s[0]) + (s[0] - r[0]) * (y - s[1])) / d, v = ((s[1] - p[1]) * (x - s[0]) + (p[0] - s[0]) * (y - s[1])) / d; if (u > -.01 && v > -.01 && u + v < 1.01) best = Math.max(best, u * p[2] + v * r[2] + (1 - u - v) * s[2]) }
  return best
}
// Many things in one surface that are no foliage: a cast looks through them, and puts no body into their middle.
export const bundle = (...list) => shape.from({ ...stateOf(weld(...list)), label: 'bed' })
// #endregion

// #region hands
// The hand of the one who was so large: a palm, four thick fingers in front of it, and a thumb to the right. PALM lists its outline: so many degrees from the front, and so far from the middle.
export const PALM = [[-37, 1.24], [-13, 1.46], [11, 1.48], [35, 1.3]].flatMap(([a, r]) => [[a - 11.5, .92], [a - 7, r * .95], [a, r], [a + 7, r * .95]]).concat([[47, .9], [66, .74], [80, 1.02], [90, 1.1], [100, 1], [112, .72], [140, .82], [165, .95], [195, .95], [222, .84], [262, .72], [290, .74]]).sort((p, q) => p[0] - q[0])
export const palm = degrees => { let a = ((degrees + 48.5) % 360 + 360) % 360 - 48.5, i = 0; while (i < PALM.length - 1 && PALM[i + 1][0] <= a) i++; const [a0, r0] = PALM[i], [a1, r1] = PALM[i + 1] ?? [PALM[0][0] + 360, PALM[0][1]]; return mix(r0, r1, clamp((a - a0) / (a1 - a0))) }
// handed(size, high) is a rim of earth around it, or with high = 0 the water in it. It is 2.4 meters long at size 1. left: the thumb is on the other side.
export const handed = (size, high, left = false) => shape('hand', () => { const s = new Sheet(), n = PALM.length, rings = high ? [[1.24, -.05], [1.12, high * .75], [1.02, high], [.95, .02], [.93, -.08]] : [[1, 0], [.5, .012], [.02, .015]]; for (const [r, y] of rings) for (let i = 0; i <= n; i++) { const [a, q] = PALM[i % n], R = q * r * size; s.vertex([(left ? -1 : 1) * R * sin(a), y, R * cos(a)], r, i / n) } s.weave(0, rings.length, n + 1, false); if (!left) s.index.reverse(); return s })
export const inHand = (x, z, k = 1) => Math.hypot(x, z) < palm(Math.atan2(x, z) * 57.3) * k
// #endregion

// #region mats
// Patches of ground: a color, or trodden earth, with an uneven edge that dips below the grass. All of a scene are one surface. It is drawn by the same pen as the land, so nobody sees where it begins.
// A later one lies on an earlier one. Each is { at: [x, z], radius, tint, long, turn, worn } for a round one, or { line: [[x, z], …], wide: number | (u => meters), tint, worn } for a strip. worn: how trodden it is, from 0 to 1.
export const mats = (list, high = () => 0, seed = 1) => {
  const names = [...new Set(list.map(m => m.tint ?? 'lawn'))]
  return part('floor').shape(shape.from({ ...stateOf(shape('mats', () => {
    const s = new Sheet(), share = [], put = (x, z, up, m) => { share.push(...names.map(n => +(n === (m.tint ?? 'lawn')))); return s.vertex([x, high(x, z) + up, z], 1 + (up > 0 ? m.worn ?? 0 : 0), 0) }
    list.forEach((m, k) => {
      if (m.line) {
        const at = curve(m.line.map(([x, z]) => [x, 0, z])), n = Math.max(4, Math.round(m.line.reduce((l, p, i) => i ? l + Math.hypot(p[0] - m.line[i - 1][0], p[1] - m.line[i - 1][1]) : 0, 0) / .45)), first = s.along.length, w = typeof m.wide === 'function' ? m.wide : () => m.wide ?? 1
        for (let j = 0; j <= n; j++) { const u = j / n, [x, , z] = at(u), [a, , b] = at(Math.min(1, u + .02)), [c, , d] = at(Math.max(0, u - .02)), l = Math.hypot(a - c, b - d) || 1, rx = (b - d) / l, rz = -(a - c) / l; for (const q of [-1, -.62, 0, .62, 1]) { const r = w(u) / 2 * q * (1 + .22 * (noise(j * .7 + 9 * k, q * 2 + seed) - .5) * 2), end = j === 0 || j === n; put(x + rx * r, z + rz * r, Math.abs(q) === 1 || end ? -.05 : .035 + Math.min(.04, .008 * k), m) } }
        s.weave(first, n + 1, 5, false)
      } else {
        const [x, z] = m.at ?? [0, 0], n = m.radius > 2 ? 22 : 14, rings = [0, .45, .8, 1], first = s.along.length
        for (const q of rings) for (let i = 0; i <= n; i++) { const a = i % n / n * TAU, r = m.radius * q * (1 + (m.wild ?? .22) * (noise(2.2 * Math.cos(a) + 5 * k + seed, 2.2 * Math.sin(a) + 3 * k) - .5) * 2 * q), px = r * Math.sin(a) * (m.long ?? 1), pz = r * Math.cos(a), t = rad(m.turn ?? 0); put(x + px * Math.cos(t) + pz * Math.sin(t), z + pz * Math.cos(t) - px * Math.sin(t), q === 1 ? -.05 : .035 + Math.min(.04, .008 * k) + (m.up ?? 0) * (1 - q), m) }
        s.weave(first, rings.length, n + 1, false)
      }
    })
    s.hue = { list: names, share: Float32Array.from(share) }; return s
  })), plain: true })).marks('land').tint('lawn').shade('under').fade('stone')
}
// #endregion

// ---------------------------------------------------------------- two small animals

// #region stub
// Short, stout, and seldom in a hurry. It sits on its tail when it rests, and stands on it when it pushes. Nobody has seen one on a way.
// Every option is a number or a lambda that is asked again for every picture: lean (degrees forwards), arms (degrees, 0 down, 90 ahead, 180 up), look (degrees to the side), nod (degrees down), step (from 0 to 1, how it treads on the spot), eyes (0: closed), legs (false for one that lies).
export const liven = v => typeof v === 'function' ? live(v) : v
// All of them share their surfaces, so the card draws a hundred of them with the orders of one.
const KEPT = new Map()
export const kept = (name, make) => { if (!KEPT.has(name)) KEPT.set(name, make()); return KEPT.get(name) }
export const stub = asks('stub', { size: 1, tint: 'wood', shade: 'stain', scarf: 'red', lean: 0, arms: 20, look: 0, nod: 0, step: 0, eyes: 1, legs: true }, ({ size, tint, shade, scarf, lean, arms, look, nod, step, eyes, legs }) => {
  const skin = p => p.marks('skin').tint(tint).shade(shade).fade('petal'), treads = typeof step === 'function' ? step : () => step
  const body = skin(part('body')).shape(kept('stub 1', () => tube([[0, .05, -.4], [0, .07, -.27], [0, .17, -.1], [0, .28, .02], [0, .4, .05], [0, .47, .05]], u => [.02 + .185 * Math.sin(Math.PI * Math.min(1, .06 + .86 * u)) ** 1.1, .02 + .17 * Math.sin(Math.PI * Math.min(1, .06 + .84 * u)) ** 1.1]).sides(11).steps(12)))
    .emit(part('scute').shape(kept('stub 2', () => blade({ length: .2, width: .2, curl: .5, belly: .45, fold: .5 }).steps(2))).marks('agate').tint(shade).fade(tint).shade('ink').follow(({ i }) => [0, [.43, .36, .25, .15][i], [-.09, -.14, -.21, -.3][i]]).turn(180).tilt(({ i }) => [16, 26, 44, 66][i]).size(({ i }) => [.9, 1.05, .95, .7][i]), times(4))
  const head = skin(part('head')).follow([0, .47, .06]).turn(liven(look)).tilt(liven(nod)).shape(kept('stub 3', () => tube([[0, -.03, -.08], [0, .05, 0], [0, .045, .12], [0, .005, .25]], u => .05 + .08 * Math.sin(Math.PI * Math.min(1, .15 + 1.1 * u)) ** .9 * (1 - .3 * u)).sides(10).steps(9)))
    .emit(part('look').shape(kept('stub 4', () => orb({ size: .052, detail: 0 }))).tint('ink').tone('black').size(eyes ? 1 : [.7, .22, 1.25]), spots([.098, .075, .1], [-.098, .075, .1])).emit(part('horn').shape(kept('stub 5', () => tube([[0, 0, 0], [0, .06, -.02], [0, .1, -.07]], u => .02 - .013 * u).sides(5).steps(3))).tint('ink'), spots([.05, .12, -.02], [-.05, .12, -.02]))
  const arm = skin(part('arm')).shape(kept('stub 6', () => tube([[0, 0, 0], [0, -.12, .03], [0, -.25, .09]], u => .046 - .01 * u).sides(7).steps(6))).tilt(typeof arms === 'function' ? live(c => -arms(c)) : -arms), leg = skin(part('leg')).shape(kept('stub 7', () => tube([[0, .16, 0], [0, .06, .01], [0, .02, .08]], u => .075 - .02 * u).sides(7).steps(5)))
  const upper = part('upper').tilt(liven(lean)).emit(body).emit(head).emit(arm, spots([.15, .39, .05], [-.15, .39, .05])).emit(part('scarf').shape(kept('stub 8', () => tube([[-.1, 0, .06], [0, -.02, .13], [.1, 0, .06], [.08, .02, -.05], [-.08, .02, -.05], [-.1, 0, .06]], .034).sides(5).steps(10))).marks('bark').tint(scarf).shade(blend(scarf, 'wine', .6)).lift(.44))
  return part('stub').size(size).emit(upper).emit(leg.where(() => legs).lift(live(c => .05 * treads(c) * Math.max(0, Math.sin(9 * c.t + 3.14 * c.i)))).push(live(c => .05 * treads(c) * Math.cos(9 * c.t + 3.14 * c.i))), spots([.11, 0, .02, 12], [-.11, 0, .02, -12]))
})
// #endregion

// #region friend
// One of the stubs is always the same one, wherever one meets it: the color of mint in every land, with a red scarf. It has its round through the day, from one place to the next, and at night it is at home. hour: a function that gives the hour, or null, and then it is there.
export const ROUND = { table: [7.5, 10.5], prints: [10.5, 13], drawing: [13, 16], notches: [16, 18.2], pane: [18.2, 20.5], shells: [20.5, 7.5] }
export const present = (key, hour) => { const [a, b] = ROUND[key]; return hour === null || (a < b ? hour >= a && hour < b : hour >= a || hour < b) }
export const friend = (key, { hour }, how = {}) => part('friend').size(live(() => present(key, hour()) ? 1 : .001)).emit(stub({ size: 1.25, tint: '#8edcbc', shade: '#33707a', scarf: '#dd3b3f', ...how }))
// #endregion

// #region hark
// It is mostly an ear. look: where it listens, in degrees to the side, and nod: how far the ear leans down to it.
export const hark = asks('hark', { size: 1, tints: ['petal', 'mint', 'straw'], look: 0, nod: 62 }, ({ size, tints, look, nod }) => {
  const kinds = tints.map((tint, k) => melt(part('sitting').emit(part('body').tint(tint).shape(turned([[.05, 0], [.19, .02], [.2, .1], [.14, .24], [.08, .34], [0, .37]]).sides(9).steps(8))).emit(part('foot').tint('stain').shape(orb({ size: .11, squash: .6, detail: 0 })), spots([.09, 0, .17], [-.09, 0, .17])).emit(part('hand').tint(tint).shape(tube([[0, .2, .08], [0, .12, .18], [0, .07, .2]], .028).sides(5).steps(4)), spots([.12, 0, 0], [-.12, 0, 0])), { colors: true, seed: k + 1 }))
  // A funnel that is cut open on one side, as a leaf is that rolls itself up.
  const funnel = sheet((u, v) => { const a = TAU * (v - .5) * .9, r = .022 + .165 * u ** 1.7 * (1 + .16 * Math.cos(a)), y = .38 * u * (1 + .2 * Math.cos(a) * u) - .05 * u ** 6; return [r * Math.sin(a), y, -r * Math.cos(a) - .05 * u * u] }, { rows: 7, columns: 13 })
  return part('hark').size(({ rng }) => size * rng(.9, 1.1)).shape(({ i }) => kinds[i % kinds.length]).marks('skin').shade('wine')
    .emit(part('head').follow([0, .37, .02]).turn(liven(look)).emit(part('face').shape(orb({ size: .19, squash: .9, detail: 1 })).marks('skin').tint(({ up }) => tints[up.up.i % tints.length]).shade('wine').lift(-.05))
      .emit(part('look').shape(orb({ size: .038, detail: 0 })).tint('ink').tone('black'), spots([.05, .025, .078], [-.05, .025, .078]))
      .emit(part('ear').shape(funnel).marks('leaf').tint(({ up }) => tints[(up.up.i + 1) % tints.length]).fade('flower').shade('wine').lift(.09).tilt(liven(nod))))
})
// #endregion

// #region clues
// What rises: sparks that go out, and steam. One surface each. Smoke is in the air of the place (wisps.js).
const soars = (n, seconds) => ({ t, i }) => (t / seconds + i / n + .37 * Math.sin(7.3 * i)) % 1
// Steam over warm water: long threads that wave.
export const steam = asks('steam', { n: 6, high: 1.6, wide: .6 }, ({ n, high, wide }) => part('steam').emit(part('thread').marks('veil').tint('sun').shade('haze').glow(.2).sway(1.5).shape(tube([[0, 0, 0], [.1, .22, .03], [-.09, .46, 0], [.08, .72, -.03], [0, 1, 0]], u => .05 * Math.sin(Math.PI * Math.min(1, .12 + .88 * u)) + .004).sides(5).steps(11)).follow(({ i }) => { const a = 2.4 * i, r = wide * Math.sqrt((i + .5) / n); return [r * Math.sin(a), 0, r * Math.cos(a)] }).turn(live(({ t, i }) => 60 * i + 20 * Math.sin(.4 * t + i))).size(live(({ t, i }) => { const k = .5 + .5 * Math.sin(.55 * t + 2.1 * i); return [.7 + .8 * k, high * (.45 + .55 * k), .7 + .8 * k] })), times(n)))
const SPARK = orb({ size: 1, detail: 0 })
export const sparks = asks('sparks', { n: 12, high: 2.6, wide: .5, size: .05, seconds: 6, tint: 'light', much: 1 }, ({ n, high, wide, size, seconds, tint, much }) => { const u = soars(n, seconds)
  return part('sparks').emit(part('spark').marks('skin').tint(tint).fade('flower').shade(tint).glow(1).shape(SPARK).follow(live(c => { const k = u(c), q = 2.4 * c.i, r = wide * (.35 + .65 * k); return [r * Math.sin(q + 1.6 * k), high * k, r * Math.cos(q + 1.3 * k)] })).size(live(c => { const k = u(c), m = typeof much === 'function' ? much(c) : much; return size * soft(0, .1, k) * soft(1, .5, k) * m + .0005 })), times(n)) })
// #endregion

// #region rests
// Some finds answer slowly. rests(context, meters) is for the rule of a part: it gives the visitor, if one is so near, and counts in self.still for how many seconds he has been standing still. Whoever moves by more than a hand begins again.
export const rests = ({ self, near, dt }, within) => {
  const [n] = near('traveler', within); if (!n) { self.still = 0; self.spot = null; return null }
  const x = n.to.x * n.far, z = n.to.z * n.far; if (!self.spot || Math.hypot(x - self.spot[0], z - self.spot[1]) > .15) { self.spot = [x, z]; self.still = 0 }
  self.still += dt; return n
}
// The state of the group that a copy belongs to: the next one above it that knows this name.
export const above = (c, name) => { let w = c; while (w && w.self?.[name] === undefined) w = w.up; return w?.self ?? null }
// Goes to a goal, quickly at first and never at once: nears(goal, now, how many times a second, dt).
export const nears = (goal, now, speed, dt) => mix(goal, now ?? goal, Math.exp(-speed * dt))
// #endregion
