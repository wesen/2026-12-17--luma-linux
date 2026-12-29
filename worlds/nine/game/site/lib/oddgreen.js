// Plants that have one thing wrong. Each of them is drawn as exactly as in a book of plants, and it has everything that such a plant has. Only one measure is not that of a plant.
//   fingergrove    bamboo, too close together. Its nodes are knuckles, and what one takes for the last shoot has a nail
//   proppedpine    an old pine whose longest branch lies on props, as one does it in gardens. There are too many of them, and some are arms
//   gourdrow       white gourds under a bar, all turned the same way, and one of them has hair, parted in the middle
//   handivy        what grows up a wall, flat, leaf over leaf. Every leaf is a small hand, and all of them point down
//   lidcaps        mushrooms, five in a group. What runs across every cap is a closed lid
//   lotusleaf      leaves on black water that rise and sink together, very slowly, until somebody comes
//   namemoss       moss that likes writing best. It has eaten a word, and keeps its form
//   crossroots     a tree that sits on its roots, one leg over the other. size, and over: 1 or -1, which leg is on top
//   shoots         young ferns, five to a root, rolled up. They unroll when somebody passes, one after the other, as one opens a hand
import { asks, mix, clamp, random, part, aloft } from './core.js'
import { plant, add, unit, cross, golden, TAU } from './undergrowth.js'
import { lock, curve, bend, swell } from './hair.js'
import { tube } from './shapes.js'
import { bodyOf } from './throng.js'
import { arms, grow, PAINTS } from './arms.js'
import { limb } from './figure.js'
import { crossBody } from './oddlife.js'
import { laidOut } from './lettering.js'

const soft = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }, inked = (marks, sway = 0) => p => p.marks(marks).tint('ink').shade('ink').tone('white').sway(sway)

// #region bamboo
// One stem: rings from below to above. Where the plant has a node, a finger has a knuckle: a little thicker, with three folds across it, and there it can bend. bow: by how much it bends at each of the upper ones.
function culm(bed, x, z, high, r, lean, turn, bow) {
  const { level, rng } = bed, joints = Math.round(high / rng(.62, .74)), long = high / joints, sides = [9, 6, 4, 3][level], ringed = level > 1 ? 1 : level ? 2 : 4; let p = [x, -.85, z], tilt = lean; const rings = [], D = () => [Math.sin(tilt) * Math.sin(turn), Math.cos(tilt), Math.sin(tilt) * Math.cos(turn)], put = (k, w) => rings.push([p, w * r * (1 - .34 * k ** 2.2), D()])
  for (let j = 0; j < joints; j++) { const k = j / joints, l = long * (j < 3 ? .6 + .13 * j : 1); put(k, 1.20); if (ringed > 1) { p = add(p, D(), l * .07); put(k, 1.0) } if (ringed > 2) { p = add(p, D(), l * .43); put(k, .955); p = add(p, D(), l * .40); put(k, .985) } p = add(p, D(), ringed > 2 ? l * .10 : ringed > 1 ? l * .93 : l); if (k > .35) tilt += bow * rng(.4, 1.6) * (k - .2) }
  const k0 = rings.at(-1)[1]; for (const [u, w] of level > 1 ? [[.5, .8]] : [[.10, .98], [.32, .90], [.46, .66], [.54, .30]]) rings.push([add(p, D(), long * u), k0 * w, D()]); const end = add(p, D(), long * .57), first = bed.along.length; bed.dye('straw')
  rings.forEach(([q, w, d], j) => { const a = unit(cross([0, .1, 1], d)), b = cross(d, a); for (let i = 0; i <= sides; i++) { const t = i / sides * TAU; bed.vertex(add(add(q, a, w * Math.cos(t)), b, w * Math.sin(t)), q[1], i / sides) } }); for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < sides; i++) { const a = first + j * (sides + 1) + i, b = a + sides + 1; bed.index.push(a, a + 1, b, a + 1, b + 1, b) }
  const tipAt = bed.vertex(end, high, .5), last = first + (rings.length - 1) * (sides + 1); for (let i = 0; i < sides; i++) bed.index.push(last + i, last + i + 1, tipAt)
  // The nail, on the side to which nobody looks. Below it, over every knuckle, three folds.
  const d = D(), out = unit(add([Math.sin(turn + Math.PI), .0, Math.cos(turn + Math.PI)], d, 0)), side = unit(cross(d, out)); if (level < 3) { bed.dye('foam'); const w = k0 * .74, at = (u, v) => { const c = add(p, d, long * mix(.12, .52, u)), f = Math.sqrt(Math.max(0, 1 - (v * .74) ** 2)) * (u > .7 ? 1 - .5 * (u - .7) : 1); return add(add(c, side, v * w), out, k0 * (f * .99 + .05)) }, v = [[0, -.8], [0, .8], [.45, 1], [.95, .72], [1.1, 0], [.95, -.72], [.45, -1]].map(([u, s]) => bed.vertex(at(u, s), u, .5 + s / 2)); for (let i = 1; i < v.length - 1; i++) bed.index.push(v[0], v[i], v[i + 1]) }
  if (level < 2) { bed.dye('ink'); for (let j = level ? 2 : 1; j < joints; j += level ? 2 : 1) { const [q, w, dj] = rings[j * ringed] ?? []; if (!q) break; const a = unit(cross([0, .1, 1], dj)), b = cross(dj, a); for (let f = -1; f <= 1; f++) { const m = level ? 5 : 8, from = turn + Math.PI + rng(-.3, .3), wide = f ? 1.5 : 2.1, h = f * .30 * r, pts = Array.from({ length: m }, (_, i) => { const t = from + wide * (i / (m - 1) - .5), y = h + .05 * r * Math.sin(3 * t + f); return [0, 1, 2].map(k => q[k] + dj[k] * y + (a[k] * Math.sin(t) + b[k] * Math.cos(t)) * (w * (1 - .28 * (f ? .14 : 0)) + .004)) }); let was = null; pts.forEach((c, i) => { const t = (.018 + .10 * r) * Math.sin(Math.PI * (i + .15) / (m - .7)) * .5, now = [bed.vertex(add(c, dj, -t), i, 0), bed.vertex(add(c, dj, t), i, 1)]; if (was) bed.index.push(was[0], was[1], now[0], was[1], now[1], now[0]); was = now }) } } }
  // A few leaves high up, because it is a plant after all.
  if (level < 3) for (let q = 0; q < (level > 1 ? 2 : 5); q++) { const [c, , dc] = rings[Math.floor(rings.length * rng(.45, .9))], a = rng(TAU), e = [Math.sin(a), .25, Math.cos(a)], b = add(c, e, .5); bed.dye('ink').stem([c, b], .008, { sides: 3 }); for (let i = 0; i < (level ? 2 : 4); i++) bed.leaf(add(c, e, .3 + .06 * i), a + rng(-.9, .9), rng(-.4, .3), rng(.22, .34), .034 * (level > 1 ? 2.4 : 1), { bend: .7, fold: 0, rows: 2, belly: .3 }) }
}
export const fingergrove = asks('kit.fingergrove', { height: 11, thick: .062, many: 9, wide: 2.4, bow: .022 }, o => plant('fingergrove', 3, o, (bed, k) => {
  bed.steps([.028, .08, .2, .6]); const { rng } = bed, turn = rng(TAU); for (let q = 0; q < o.many; q++) { const a = q * golden, r = o.wide / 2 * Math.sqrt((q + .5) / o.many); culm(bed, r * Math.sin(a) + rng(-.1, .1), r * Math.cos(a) + rng(-.1, .1), o.height * rng(.66, 1.08), o.thick * rng(.72, 1.2), rng(0, .035), turn + rng(-.5, .5), o.bow * rng(.5, 1.5)) }
}, inked('plain', .15)))
// #endregion

// #region pine
// An old garden pine. Its trunk goes up in two bows, and one branch goes off at the height of a man and does not end. So people have put a prop under it, and another one, every winter one more. arms: which of the props are none.
const NEEDLES = [70, 30, 10, 0]
function pad(bed, at, wide, high) {
  const { rng, level } = bed, n = NEEDLES[level]; bed.dye('ink').lump(at, [wide, high, wide * .78], { wild: .30, seed: rng(9), turn: rng(TAU) }); for (let q = 0; q < n; q++) { const a = q * golden, r = Math.sqrt((q + .5) / n), x = at[0] + wide / 2 * r * Math.sin(a), z = at[2] + wide * .39 * r * Math.cos(a), y = at[1] + high * .5 * Math.sqrt(Math.max(0, 1 - r * r * .86)), l = rng(.13, .21) * (level > 1 ? 1.6 : 1), out = unit([Math.sin(a) * r * 1.3 + rng(-.4, .4), 1.1 - .7 * r, Math.cos(a) * r * 1.3 + rng(-.4, .4)]), s = unit(cross(out, [rng(-1, 1), .3, rng(-1, 1)])), w = .007 * (level ? 2.2 : 1); for (let i = 0; i < (level ? 1 : 3); i++) { const d = unit(add(out, s, .5 * (i - 1))), e = unit(cross(d, [.3, .1, 1])); bed.index.push(bed.vertex(add([x, y, z], e, -w), 0, 0), bed.vertex(add([x, y, z], e, w), 0, 1), bed.vertex(add([x, y, z], d, l), 1, .5)) } }
}
const boughOf = o => u => [mix(.35, o.long, u), 2.28 + .34 * Math.sin(3.4 * u + .4) + .10 * Math.sin(11 * u) - .30 * u, .34 * Math.sin(2.7 * u) + .10 * Math.sin(8 * u)]
export const proppedpine = asks('kit.proppedpine', { long: 11, props: 14, arms: [3, 6, 7, 10, 12] }, o => {
  const bough = boughOf(o), spots = Array.from({ length: o.props }, (_, i) => mix(.13, .985, i / (o.props - 1)) + .018 * Math.sin(7 * i))
  const tree = plant('proppedpine', 1, o, bed => {
    bed.steps([.024, .07, .19, .6]); const { rng, level } = bed, n = [22, 12, 7, 4][level]; bed.dye('ink')
    const trunk = bend([[-.25, -.3, .1], [-.10, .5, .05], [.28, 1.25, -.12], [.30, 2.1, .02], [-.18, 3.0, .22], [-.35, 3.9, .05], [.10, 4.7, -.12]], [18, 10, 6, 4][level]); bed.stem(trunk, u => .30 * (1 - .74 * u) * (1 + .10 * Math.sin(9 * u)) + .20 * Math.exp(-14 * u), { sides: 8, along: [0, 5] }); bed.stem(curve(n, bough), u => .155 * (1 - .72 * u) + .015 * Math.sin(40 * u) * (level ? 0 : 1), { sides: 7, along: [0, o.long] })
    for (let q = 0; q < 5; q++) { const a = q * 1.26 + .4, l = .9 + .3 * (q % 2); bed.stem(bend([[.1 * Math.sin(a), .30, .1 * Math.cos(a)], [.45 * Math.sin(a), .12, .45 * Math.cos(a)], [l * Math.sin(a + .2), -.04, l * Math.cos(a + .2)]], 5), u => .12 * (1 - .8 * u), { sides: 5 }) }
    // Clouds of needles: along the branch, and a few on the trunk.
    for (let q = 0; q < 11; q++) { const u = mix(.10, 1, (q + .5) / 11), [x, y, z] = bough(u), s = q % 2 ? 1 : -1, w = rng(1.0, 1.6) * (1 - .25 * u), at = [x + rng(-.2, .2), y + rng(.30, .55), z + s * rng(.15, .5)]; bed.dye('ink').stem([[x, y, z], add([x, y, z], [.05, .16, .10 * s]), add(at, [0, -.05, 0])], .035, { sides: 4 }); pad(bed, at, w, .34) } for (const [x, y, z, w] of [[-.75, 3.35, .55, 1.3], [.55, 3.9, -.5, 1.25], [-.6, 4.4, -.35, 1.1], [.15, 5.0, -.05, 1.5]]) { bed.dye('ink').stem([[(x > 0 ? .1 : -.25), y - .35, 0], [x, y - .06, z]], .045, { sides: 4 }); pad(bed, [x, y, z], w, .38) }
    // The props: a pole with a short crossbar, tied with straw. The bark is wrapped where it touches.
    spots.forEach((u, i) => { const [x, y, z] = bough(u), t = .05 * Math.sin(5 * i), r = .155 * (1 - .72 * u); if (o.arms.includes(i)) return; bed.dye('wood').stem([[x + t, -.15, z + .12 * Math.sin(3 * i)], [x, y - r - .05, z]], .042 + .01 * Math.sin(i), { sides: 5, along: [0, 2] }); bed.stem([[x, y - r - .03, z - .22], [x, y - r - .03, z + .22]], .034, { sides: 5 }); if (level < 2) { bed.dye('straw'); for (let k = 0; k < 3; k++) { const c = y - r - .10 - .045 * k; bed.stem(Array.from({ length: 7 }, (_, j) => { const a = j / 6 * TAU; return [x + .058 * Math.sin(a), c, z + .058 * Math.cos(a)] }), .013, { sides: 3 }) } } })
  }, inked('bark'))
  // An arm: it stands on the ground as a prop does, a little bent at the elbow, and holds on. Nobody has looked for the rest of it.
  let all = part('proppedpine').emit(tree, aloft([[0, 0, 0]])); for (const i of o.arms) { if (i >= o.props) continue; const u = spots[i], [x, y, z] = bough(u), r = .155 * (1 - .72 * u), s = i % 2 ? 1 : -1; all = all.emit(limb([[x + .10 * s, -.12, z + .06], [x + .16 * s, (y - r) * .47, z + .10 * s], [x, y - r - .035, z]], { wear: 'work', side: s, high: 2.5, wide: .9, seed: i, hand: { curl: .55, spread: .3 } }), aloft([[0, 0, 0]])) } return all
})
// #endregion

// #region gourds
// White gourds hang from a bar, and somebody has turned all of them so that they look at the way. The last but one has hair.
export const gourdrow = asks('kit.gourdrow', { many: 7, haired: 5, high: 2.1 }, o => plant('gourdrow', 2, o, (bed, k) => {
  bed.steps([.022, .06, .16, .5]); const { rng, level } = bed, L = .52 * o.many + .3, X = i => (i - (o.many - 1) / 2) * .52
  bed.dye('wood'); for (const s of [-1, 1]) bed.stem([[s * L / 2, -.2, .02], [s * L / 2 + .04, o.high + .25, -.03]], .045, { sides: 6, along: [0, 2] }); bed.stem([[-L / 2 - .3, o.high, 0], [0, o.high - .05, .02], [L / 2 + .3, o.high + .03, 0]], .034, { sides: 6, along: [0, 3] })
  for (let i = 0; i < o.many; i++) { const x = X(i), s = .92 + .22 * Math.sin(2.7 * i), y = o.high - .26 - .10 * Math.sin(1.9 * i + k), prof = [[0, 0], [.075, .010], [.135, .065], [.150, .13], [.118, .20], [.062, .255], [.052, .285], [.074, .33], [.082, .375], [.058, .42], [.022, .445], [.010, .47]].map(([r, h]) => [r * s, h * s - .47 * s]); bed.dye('foam').spun([x, y, 0], prof, { sides: 11, lean: [.03 * Math.sin(i), .02], turn: i }); bed.dye('ink').stem([[x, y - .005, 0], [x + .03, y + .10, .015], [x, o.high - .04, .01]], .009, { sides: 4 })
    if (level < 3) { bed.dye('ink'); bed.spun([x, y - .472 * s, 0], [[.013, 0], [.010, -.012], [0, -.013]], { sides: 5 }) }
    if (i === o.haired) { const c = [x, y - .335 * s, 0], R = .158 * s, m = [15, 9, 6, 4][level]; bed.dye('ink'); for (const side of [-1, 1]) for (let q = 0; q < m; q++) { const b = mix(-1.05, 1.35, q / (m - 1)), l = rng(.42, .60); lock(bed, curve([8, 5, 3, 2][level], u => { const a = .10 + 1.5 * Math.min(1, u * 1.7), f = Math.max(0, u - .55), w = R * 1.04; return [c[0] + side * w * Math.sin(a) * Math.cos(b * .9), c[1] + (.10 * s + w * Math.cos(a)) * (f ? 1 - f * .4 : 1) - l * f * 1.6, -w * Math.sin(b) * (.35 + .75 * Math.sin(Math.min(1.57, a))) ] }), swell(.075, { root: .7, belly: .4 }), .014, u => unit([side * (.4 + u), 1 - u, -Math.sin(b)]), { i: q + (side > 0 ? 9 : 0), sides: 3, open: true }) } }
    if (level < 2 && i % 2 === 0) for (let q = 0; q < 2; q++) bed.dye('ink').leaf([x + .12, o.high, .02], q * 2.6 + i, -.2, .26, .24, { bend: 1.2, fold: .3, belly: .35, rows: 3, wave: .15 }) }
}, inked('plain', .25)))
// #endregion

// #region ivy
// A leaf in the form of a small left hand: a palm, four fingers and a thumb, laid flat on the wall. at: the wrist, down: where the fingers point.
function palm(bed, [x, y, z], size, turn, side) {
  const c = Math.cos(turn), s = Math.sin(turn), P = (a, b, h = .006) => bed.vertex([x + size * (a * side * c + b * s), y + size * (a * side * s - b * c), z + h + .012 * size * Math.sin(5 * b)], b, a + .5), wrist = [P(-.13, 0), P(.13, 0)], base = [P(-.26, .30), P(-.27, .48), P(-.10, .54), P(.07, .53), P(.23, .46), P(.27, .24)]; bed.index.push(wrist[0], base[5], base[0], wrist[0], wrist[1], base[5]); for (let i = 0; i < 4; i++) bed.index.push(base[0], base[5 - i], base[4 - i]); if (bed.level > 1) { bed.index.push(base[1], base[4], P(0, .98)); return }
  for (const [a, b, l, t] of [[-.19, .50, .40, -.16], [-.02, .54, .47, -.03], [.14, .51, .42, .10], [.25, .43, .31, .26]]) { const w = .066, d = [Math.sin(t), Math.cos(t)], q = [[-w, 0], [w, 0], [w * .9, l * .72], [0, l], [-w * .9, l * .72]].map(([u, v]) => P(a + u * d[1] + v * d[0], b - u * d[0] + v * d[1], .008)); bed.index.push(q[0], q[1], q[2], q[0], q[2], q[4], q[4], q[2], q[3]) } { const q = [[-.22, .16], [-.25, .33], [-.44, .50], [-.52, .52], [-.47, .40]].map(([a, b]) => P(a, b, .008)); bed.index.push(q[0], q[2], q[1], q[0], q[4], q[2], q[4], q[3], q[2]) }
}
export const handivy = asks('kit.handivy', { wide: 3, high: 3.6, many: 170 }, o => plant('handivy', 2, o, (bed, k) => {
  bed.steps([.012, .035, .10, .3]); const { rng, level } = bed, n = Math.round(o.many * [1, .7, .4, .2][level]), grow_ = [1, 1.15, 1.5, 2.1][level], roots = 4; bed.dye('ink')
  for (let r = 0; r < roots; r++) { const x0 = (r - (roots - 1) / 2) * o.wide * .16, dir = (r - (roots - 1) / 2) * .22; bed.stem(Array.from({ length: [12, 7, 4, 2][level] }, (_, j, u = j / ([12, 7, 4, 2][level] - 1)) => [x0 + dir * o.wide * u + .10 * Math.sin(7 * u + r * 2), o.high * .92 * u, .012]), u => .016 * (1 - .75 * u), { sides: 3 }) }
  for (let q = 0; q < n; q++) { const v = ((q * .7548777) % 1) ** .85, u = (q * .5698403) % 1 - .5, y = o.high * v, w = o.wide * (.34 + .66 * Math.sin(Math.PI * clamp(.25 + .62 * v))) * (1 - .55 * soft(.75, 1, v)); bed.dye(q % 9 === 4 ? 'stone' : 'ink'); palm(bed, [u * w, y + .10, .02 + .03 * ((q * .37) % 1)], .27 * grow_ * rng(.75, 1.15), rng(-.32, .32), q % 2 ? 1 : -1) }
}, inked('plain', .1)))
// #endregion

// #region mushrooms
// The edge of the cap, the ring at the stem, the scales: all of it is as it should be. The lid is closed. lids(o, k): where an eye could open, { at, out, wide }.
const caps = new Map(); export function lids(o, k) { const key = JSON.stringify(o) + k; if (!caps.has(key)) { const rng = random('caps ' + key); caps.set(key, Array.from({ length: o.many }, (_, q) => { const a = q * golden + k, r = q ? .10 + .12 * Math.sqrt(q) : 0, h = o.height * (q ? rng(.42, .86) : 1), R = h * rng(.36, .44), t = rng(-.4, .4), lean = [.12 * Math.sin(a), .12 * Math.cos(a)]; return { x: r * Math.sin(a), z: r * Math.cos(a), h, R, t, lean, at: [r * Math.sin(a) + lean[0] * h + R * .82 * Math.sin(t), h + R * .16, r * Math.cos(a) + lean[1] * h + R * .82 * Math.cos(t)], out: unit([Math.sin(t), .55, Math.cos(t)]), wide: R * 1.35 } })) } return caps.get(key) }
export const lidcaps = asks('kit.lidcaps', { height: .34, many: 5 }, o => plant('lidcaps', 3, o, (bed, k) => {
  bed.steps([.010, .028, .08, .25]); const { level } = bed; for (const { x, z, h, R, t, lean } of lids(o, k)) {
    const top = [x + lean[0] * h, h, z + lean[1] * h], arc = a => R * .62 * Math.cos(a) ** .9, on = (b, a, m = 1) => { const y = Math.sin(a) * R * .60, r = R * Math.cos(a) ** .8 * m; return [top[0] + r * Math.sin(t + b), top[1] + y * m, top[2] + r * Math.cos(t + b)] }; bed.dye('foam').stem([[x, -.03, z], [x + lean[0] * h * .4, h * .5, z + lean[1] * h * .4], top], u => R * (.20 - .05 * u + .10 * Math.exp(-9 * u)), { sides: 6, along: [0, 1] }); if (level < 2) bed.spun([x + lean[0] * h * .68, h * .66, z + lean[1] * h * .68], [[R * .16, .02], [R * .30, -.01], [R * .28, -.03]], { sides: 8, wild: .2 })
    bed.dye('foam').spun(top, [[R * .16, -.04 * R], [R * .80, -.10 * R], [R, 0], [R * .97, .17 * R], [R * .80, .36 * R], [R * .48, .53 * R], [0, .60 * R]], { sides: 10, turn: t })
    // The line of the lid, the fold above it, and the lashes, which one takes for the frayed edge of a scale.
    if (level < 3) { bed.dye('ink'); const line_ = (a0, dip, wide, thick, m) => { let was = null; for (let j = 0; j <= m; j++) { const u = j / m, b = (u - .5) * wide, a = a0 - dip * Math.sin(Math.PI * u), w = thick * Math.sin(Math.PI * clamp(u * .94 + .03)), now = [bed.vertex(on(b, a - w, 1.025), u, 0), bed.vertex(on(b, a + w, 1.025), u, 1)]; if (was) bed.index.push(was[0], now[0], was[1], was[1], now[0], now[1]); was = now } }; line_(.78, .34, 1.75, .050, [14, 8, 4][level]); line_(1.0, .16, 1.35, .018, [10, 5, 3][level]); if (level < 2) for (let q = 0; q < 9; q++) { const u = (q + .5) / 9, b = (u - .5) * 1.6, a = .78 - .34 * Math.sin(Math.PI * u), s = .018; bed.index.push(bed.vertex(on(b - s, a, 1.03), 0, 0), bed.vertex(on(b + s + .16 * (u - .5), a - .22, 1.09), 1, .5), bed.vertex(on(b + s, a, 1.03), 0, 1)) } }
  }
}, inked('plain')))
// #endregion

// #region lotus
// One leaf, as wide as a tray, like a very flat funnel with a wavy edge. high: 0 lies on the water, and above that it stands on a stalk.
export const lotusleaf = asks('kit.lotusleaf', { size: .72, high: 0 }, o => plant('lotusleaf', 4, o, (bed, k) => {
  bed.steps([.02, .06, .18, .6]); const { rng, level } = bed, R = o.size / 2, n = [22, 14, 9, 6][level], tilt = o.high ? rng(-.25, .25) : 0, P = (a, r, h = 0) => { const e = r / R, y = o.high + .012 + (o.high ? .16 * R * (e * e - .25) : 0) + .06 * R * e ** 3 * Math.sin(5 * a + k) + h, x = r * Math.sin(a), z = r * Math.cos(a); return [x + .02 * k, y + tilt * x, z] }
  if (o.high) bed.dye('ink').stem([[.10, -.3, .04], [.05, o.high * .5, 0], [0, o.high - .03 * R, 0]], .014, { sides: 4 }); bed.dye('ink'); const mid = bed.vertex(P(0, 0), 0, 0), rows = [.42, 1].map(q => Array.from({ length: n + 1 }, (_, i) => bed.vertex(P(i / n * TAU, R * q * (q > .5 ? 1 + .04 * Math.sin(3 * i + k) : 1)), q, i))); for (let i = 0; i < n; i++) bed.index.push(mid, rows[0][i], rows[0][i + 1], rows[0][i], rows[1][i], rows[0][i + 1], rows[0][i + 1], rows[1][i], rows[1][i + 1])
  if (level < 3) { bed.dye('foam'); const m = [17, 13, 9][level], w = .008 * [1, 1.8, 4][level]; for (let q = 0; q < m; q++) { const a = q / m * TAU + rng(-.06, .06), s = [Math.cos(a) * w, 0, -Math.sin(a) * w], b = P(a, R * .06, .006), e = P(a, R * rng(.78, .92), .008); bed.index.push(bed.vertex(add(b, s, -1), 0, 0), bed.vertex(e, 1, .5), bed.vertex(add(b, s), 0, 1)) } }
}, inked('plain')))
// #endregion

// #region shoots
// The shoot of a fern, as a body for the lines of arms.js: a stem with pale scales, and small rolled leaves on both sides of the part that is still rolled up. On its outer side, just before the tip, lies something smooth and pale, and across it run three times two fine lines. One sees them only when it has opened.
const RATIO = .022, thin = u => Math.max(0, 1 - u) ** .74 + .02, onStem = (a, u, m = 1) => [m * Math.sin(a), u, m * Math.cos(a)]
const shootBody = fine => {
  const dark = [], pale = [], quad = (list, a, b, c, d) => list.push([a, b, c], [a, c, d]); if (fine) { for (let q = 0; q < 14; q++) for (const s of [-1, 1]) { const u = mix(.36, .95, q / 13), l = 2.0 * (1 - .3 * u), h = .017 * (1 - .4 * u); quad(dark, onStem(s * 1.2, u - h * .5, .9), onStem(s * 1.35, u - h, l * .7), onStem(s * 1.75, u + h * .3, l), onStem(s * 1.5, u + h * .5, .9)) } for (let q = 0; q < 16; q++) { const u = .05 + .055 * q, a = q * golden, h = .018; pale.push([onStem(a - .3, u), onStem(a + .1, u - h, 1.5), onStem(a + .3, u + h * .3)]) } }
  for (const c of [.50, .70, .86]) for (const f of [-1, 1]) for (let i = 0; i < (fine ? 5 : 2); i++) { const n = fine ? 5 : 2, a = Math.PI - .9 + 1.8 * i / n, b = Math.PI - .9 + 1.8 * (i + 1) / n, y = c + f * .006, w = .0022; quad(pale, onStem(a, y - w, 1.04), onStem(b, y - w, 1.04), onStem(b, y + w, 1.04), onStem(a, y + w, 1.04)) }
  { const n = fine ? 6 : 2; for (let i = 0; i < n; i++) { const p = q => { const t = q / n, w = .95 * Math.sin(Math.PI * clamp(.22 + .70 * t)) ** .6; return [w, mix(.915, .985, t)] }, [w0, u0] = p(i), [w1, u1] = p(i + 1); quad(pale, onStem(Math.PI - w0, u0, 1.12), onStem(Math.PI + w0, u0, 1.12), onStem(Math.PI + w1, u1, 1.16), onStem(Math.PI - w1, u1, 1.16)) } }
  return bodyOf([{ shape: tube([[0, 0, 0], [0, .5, 0], [0, 1, 0]], () => 1).sides(fine ? 7 : 4).steps(fine ? 44 : 16), dye: 0, limb: 1 }, ...dark.length ? [{ shape: { triangles: dark, along: p => p[1] }, dye: 0, limb: 1 }] : [], { shape: { triangles: pale, along: p => p[1] }, dye: 2, limb: 1 }], PAINTS)
}
const five = (x, y, z, turn, size, seed) => { const rng = random('fern ' + seed); return Array.from({ length: 5 }, (_, i) => { const a = turn + (i - 2) * .42 + rng(-.06, .06), long = size * [.74, 1.0, 1.12, 1.02, .66][i]; return { at: [x + .05 * size * Math.sin(a), y - .02, z + .05 * size * Math.cos(a)], turn: a, long, thick: .0125 * size * (i === 4 ? 1.25 : 1), tall: true, arch: -1, far: .09 * long, high: .385 * long, hand: .40, curl: 2.5 + rng(-.25, .25), sway: .25, phase: rng(TAU), late: i } }) }
// crowns: [[x, y, z, turn, size], …], each of them five shoots. They are rolled up. When somebody is nearer than two meters and a half they open, the smallest first, and close again behind him.
export const shoots = (crowns, { world = null } = {}) => arms(crowns.flatMap(([x, y, z, turn = 0, size = 1.7], i) => five(x, y, z, turn, size, i)), { name: 'fingerferns', world, rate: 1.6, bodies: [shootBody(1), shootBody(0)], behave: a => { const open = a.near < 2.6 - .25 * a.late; a.to.curl = open ? .14 : a.home.curl; a.to.out = 1; a.to.turn = a.home.turn; a.to.high = open ? a.home.high * 1.15 : a.home.high } })
export const fernshoots = asks('kit.fernshoots', { size: 1.7, open: 0 }, o => plant('fernshoots', 3, o, (bed, k) => { for (const q of five(0, 0, 0, 0, o.size, k)) { const pose = { ...q, out: 1, curl: mix(q.curl, .14, o.open) }; grow(bed, pose, shootBody(bed.level > 1 ? 0 : 1)) } }, inked('plain')))
// #endregion
// #region moss
// Small cushions, as moss has them on stone, and between two of them the stone is bare. But they grow only where somebody has written something, so that one can still read it for a while. text, and high: how high a letter is. eaten: how far it has got, from the first letter to the last. It lies on z = 0 and looks to +z.
export const namemoss = asks('kit.namemoss', { text: 'TSUKUMO', high: .30, eaten: 1, thick: 1 }, o => plant('namemoss', 2, o, (bed, k) => {
  bed.steps([.008, .022, .06, .2]); const { rng, level } = bed, { faces, wide } = laidOut(o.text, { high: o.high }), size = o.high * .056 * o.thick * [1, 1.2, 1.7, 2.6][level], every = (size * 1.2) ** 2, n = [7, 5, 4, 3][level], rows = level > 0 ? [0, 1] : [0, .5, 1]; bed.dye('ink'); let owed = 0
  for (const f of faces) {
    const area = Math.abs(f.reduce((s, [x, y], i) => { const [a, b] = f[(i + 1) % f.length]; return s + x * b - a * y }, 0)) / 2; owed += area / every * [1, .85, .6, .4][level]; for (; owed >= 1; owed--) {
      const u = rng(), v = rng(), a = [0, 1].map(q => mix(f[0][q], f[1][q], u)), b = [0, 1].map(q => mix((f[3] ?? f[2])[q], f[2][q], u)), [x, y] = [mix(a[0], b[0], v) + rng(-.2, .2) * size, mix(a[1], b[1], v) + rng(-.2, .2) * size]; if ((x + wide / 2) / wide > o.eaten + rng(-.03, .03)) continue; const r = size * rng(.6, 1.25), h = r * rng(.55, .85), t = rng(TAU), first = bed.along.length
      rows.forEach((q, j) => { for (let i = 0; i <= n; i++) { const c = t + i / n * TAU, w = r * Math.cos(q * Math.PI / 2) * (1 + .12 * Math.sin(3 * c)); bed.vertex([x + w * Math.cos(c), y + w * Math.sin(c), h * Math.sin(q * Math.PI / 2)], q, i / n) } }); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const p = first + j * (n + 1) + i, s = p + n + 1; bed.index.push(p, p + 1, s, p + 1, s + 1, s) }
      // Tips that stick out of the cushion, and here and there a capsule on a stalk.
      if (level < 2) for (let q = 0; q < (level ? 2 : 5); q++) { const c = rng(TAU), e = rng(.2, 1.2), d = [Math.cos(c) * Math.cos(e), Math.sin(c) * Math.cos(e), Math.sin(e)], p = [x + d[0] * r * .92, y + d[1] * r * .92, d[2] * h * .92], s = unit(cross(d, [.2, .3, 1])), m = r * .11; bed.index.push(bed.vertex(add(p, s, -m), 0, 0), bed.vertex(add(p, s, m), 0, 1), bed.vertex(add(p, d, r * .34), 1, .5)) } if (!level && rng() < .10) { const p = [x, y, h * .9], e = [x + .3 * r, y + .9 * r, h + 1.5 * r]; bed.stem([p, [x, y + .2 * r, h + r], e], r * .045, { sides: 3 }); bed.spun([e[0], e[1] - .16 * r, e[2]], [[0, 0], [.12 * r, .10 * r], [.10 * r, .26 * r], [0, .36 * r]], { sides: 5 }) }
    }
  }
}, inked('plain')))
// #endregion

// #region roots
export const crossroots = asks('kit.crossroots', { size: 1, over: 1 }, o => plant('crossroots', 1, o, bed => {
  bed.steps([.04, .11, .3, .9]); const b = crossBody(bed.level < 1 ? 1 : 0), first = bed.along.length, side = o.over < 0 ? -1 : 1; bed.dye('ink'); for (let i = 0; i < b.position.length / 3; i++) { const [x, y, z] = b.position.subarray(3 * i, 3 * i + 3); bed.vertex([x * (b.limb[4 * i + 3] > .5 ? side : 1) * o.size, y * o.size, z * o.size], b.raw[2 * i] * 3, b.raw[2 * i + 1]) }
  for (let i = 0; i < b.index.length; i += 3) { const [p, q, r] = [b.index[i], b.index[i + 1], b.index[i + 2]], turned = side < 0 && b.limb[4 * p + 3] > .5; bed.index.push(first + p, first + (turned ? r : q), first + (turned ? q : r)) }
}, inked('bark')))
// #endregion
export const works = { crossroots, namemoss, fingergrove, proppedpine, gourdrow, handivy, lidcaps, lotusleaf, fernshoots }
