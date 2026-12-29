// Undergrowth: what stands between the trees, and trees that can stand by the hundred. Each of these plants and stones is one surface, or two or three, with its own colors, so that thousands of them fit into a picture.
// Every one comes in several variants, and in four levels: round and curved for whoever stands before it, and down to a few triangles far away. .detail() chooses the level.
import { part, points, asks, random, clamp, mix, noise, stateOf } from './core.js'
import { shape, Sheet } from './shapes.js'

const TAU = 2 * Math.PI
const add = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) }
// A direction from two angles: turn around the up axis, and rise above the ground, both in radians.
const towards = (turn, rise) => [Math.sin(turn) * Math.cos(rise), Math.sin(rise), Math.cos(turn) * Math.cos(rise)]

// ---------------------------------------------------------------- growing by hand

// #region bed
// A surface that is written leaf by leaf. level says how fine it is: 0 is for whoever stands before it, and 3 for the far side of a valley. Then leaves get fewer pieces, and at last there are fewer of them, but wider ones.
// fronds: the same number, only for the small leaves of a frond. fine: how large the smallest things in it are that must not get lost, in meters.
class Bed extends Sheet {
  dyes = []; list = []; now = 0; fine = null
  constructor(rng, share = 1, fronds = null) { super(); this.rng = rng; this.share = share; this.level = share > .6 ? 0 : share > .3 ? 1 : share > .1 ? 2 : 3; this.fronds = fronds ?? this.level }
  // Whatever comes next has this color of the palette.
  dye(name) { let i = this.list.indexOf(name); if (i < 0) i = this.list.push(name) - 1; this.now = i; return this }
  vertex(p, u, v) { this.dyes.push(this.now); return super.vertex(p, u, v) }
  count(n, least = 2) { return Math.max(Math.min(least, n), Math.round(n * [1, .8, .5, .32][this.level])) }          // so many leaves, or fewer from afar
  pieces(n, least = 1) { return Math.max(least, Math.round(n * [1.8, 1, .65, .4][this.level])) }                    // and each of them in so many pieces

  // A leaf: it begins at a point, goes off in a direction and bends down by so many radians. fold lifts its sides, belly is where it is widest, and wave moves its edge up and down.
  leaf(at, turn, rise, long, wide, { bend = 1, fold = .3, belly = .4, rows = 4, blunt = 0, from = 0, twist = 0, wave = 0, broad = false } = {}) {
    const n = this.pieces(rows, 2), side = [Math.cos(turn), 0, -Math.sin(turn)], m = !fold || this.level > 2 ? 1 : broad && !this.level ? 4 : 2; let p = at, before = null, end = at
    for (let j = 0; j <= n; j++) {
      const u = j / n, d = towards(turn, rise - bend * u), up = cross(d, side), swell = u < belly ? Math.sin(Math.PI / 2 * mix(.12, 1, u / belly)) : Math.cos(Math.PI / 2 * (u - belly) / (1 - belly) * (1 - blunt)) ** .8, w = wide / 2 * swell, s = twist ? add(side.map(x => x * Math.cos(twist * u)), up, Math.sin(twist * u)) : side, k = from + (1 - from) * u
      const here = u === 1 && !blunt ? [this.vertex(p, 1, .5)] : Array.from({ length: m + 1 }, (_, i) => { const t = 2 * i / m - 1; return this.vertex(add(add(p, s, w * t), up, w * (fold * Math.abs(t) ** 1.4 + wave * Math.abs(t) * Math.sin(11 * u + 3 * t))), k, i / m) })
      if (before) for (let i = 0; i < before.length - 1; i++) { this.index.push(before[i], before[i + 1], here[here.length === 1 ? 0 : i]); if (here.length > 1) this.index.push(before[i + 1], here[i + 1], here[i]) }
      before = here; end = p; p = add(p, d, long / n)
    }
    return end
  }
  // A stem along points: a tube with few sides. thick is a number, or a lambda from 0 to 1 along it.
  stem(points, thick, { sides = 3, along = [0, 1], cap = false, squash = 1 } = {}) {
    const n = points.length - 1, first = this.along.length, round = this.level > 1 ? 3 : this.level ? sides : sides + 2; let x = [1, 0, 0]
    for (let j = 0; j <= n; j++) {
      const d = unit(add(points[Math.min(n, j + 1)], points[Math.max(0, j - 1)], -1)); if (!j && Math.abs(d[0]) > .9) x = [0, 0, 1]; x = unit(add(x, d, -(x[0] * d[0] + x[1] * d[1] + x[2] * d[2]))); const y = cross(d, x), r = typeof thick === 'function' ? thick(j / n) : thick
      for (let i = 0; i <= round; i++) { const a = i / round * TAU; this.vertex(add(add(points[j], x, Math.cos(a) * r), y, Math.sin(a) * r * squash), mix(...along, j / n), i / round) }
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < round; i++) { const a = first + j * (round + 1) + i, b = a + round + 1; this.index.push(a, a + 1, b, a + 1, b + 1, b) }
    if (cap) { const top = this.vertex(points[n], along[1], .5), last = first + n * (round + 1); for (let i = 0; i < round; i++) this.index.push(last + i, last + i + 1, top) }
    return points[n]
  }
  // A profile, spun around an upright axis: caps, bowls, heads of seeds. profile: [radius, height], from below to above. wild makes its edge uneven.
  spun(at, profile, { sides = 7, lean = [0, 0], turn = 0, wild = 0, along = null } = {}) {
    const first = this.along.length, n = Math.max(4, Math.round(sides * [1.5, 1, .7, .6][this.level])), rows = profile.length
    profile.forEach(([r, y], j) => { for (let i = 0; i <= n; i++) { const a = turn + i / n * TAU, q = r * (1 + wild * (noise(3 * Math.cos(a) + 7 * turn, 3 * Math.sin(a) + j) - .5) * 2); this.vertex([at[0] + q * Math.sin(a) + lean[0] * y, at[1] + y, at[2] + q * Math.cos(a) + lean[1] * y], along ? along[j] : j / (rows - 1), i / n) } })
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < n; i++) { const a = first + j * (n + 1) + i, b = a + n + 1; if (profile[j][0] > 0) this.index.push(a, a + 1, b); if (profile[j + 1][0] > 0) this.index.push(a + 1, b + 1, b) }
  }
  // A lump: a round ball that somebody has pressed. size is [wide, high, deep], and its middle lies at the height of the point. dark: the color of its lower side.
  lump(at, [w, h, d], { wild = .25, turn = 0, seed = 1, dark = null } = {}) {
    const rows = [5, 4, 3, 2][this.level], n = [11, 8, 6, 5][this.level], first = this.along.length, light = this.now, low = dark === null ? light : (this.dye(dark), this.now), bump = (a, b) => 1 + wild * (noise(1.7 * Math.cos(a) + 5 * seed, 1.7 * Math.sin(a) + 2 * b + seed) - .5) * 2
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const b = mix(-1.15, Math.PI / 2, (j / rows) ** .9), a = turn + i / n * TAU, k = bump(a, b), r = Math.cos(b) ** .82 * k; this.now = b < -.25 ? low : light; this.vertex([at[0] + w / 2 * r * Math.sin(a), at[1] + h / 2 * Math.sin(b) * k, at[2] + d / 2 * r * Math.cos(a)], j / rows, i / n) }
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = first + j * (n + 1) + i, b = a + n + 1; this.index.push(a, a + 1, b); if (j < rows - 1) this.index.push(a + 1, b + 1, b) } this.now = light
  }
  // A cloud of leaves: round clumps in three sizes that lie over each other, the largest in the middle and the smallest at the edge.
  cloud(q, w, high, { tint = 'under', turn = 0, seed = 1, clumps = [1, 4, 6] } = {}) {
    const { rng } = this, [mid, rim] = [this.count(clumps[1], 2), [clumps[2], Math.round(clumps[2] * .6), 1, 0][this.level]], put = (r, a, y, s, h, name, k) => this.dye(name).lump([q[0] + r * Math.sin(a), q[1] + y, q[2] + r * Math.cos(a)], [s, h, s * rng(.85, 1.15)], { wild: .32, turn: a, seed: seed + k, dark: 'deep' })
    if (this.level < 3 || clumps[1] < 3) put(0, turn, high * .25, w * .62, high * 1.5, tint, 0)
    for (let k = 0; k < mid; k++) { const a = turn + (k + rng(-.2, .2)) / mid * TAU; put(w * rng(.26, .34) * (this.level > 2 ? .8 : 1), a, high * rng(-.18, .2), w * rng(.4, .52) * (this.level > 2 ? 1.25 : 1), high * rng(.95, 1.25), k % 2 ? 'moss' : tint, k + 1) }
    for (let k = 0; k < rim; k++) { const a = turn + 2.4 * k + 1, r = w * rng(.42, .56); put(r, a, high * rng(-.35, .1), w * rng(.15, .25), high * rng(.45, .7), k % 3 ? tint : 'turf', k + 7) }
  }
}
// n variants of a plant, each written by the same function with random numbers of its own. Every copy is one of them.
// A fern has a hundred small leaves on its ribs. From farther away they are smaller than a point of the picture, and if one gives them up one by one, only the ribs are left. So such a plant is written again for these distances: the same fronds in the same places,
// with fewer and fewer pairs of broad leaves, and at last each of them as a single one (far). Whoever makes a cast of it takes one after the other (cast.js).
const grown = (name, n, options, write) => {
  const key = name + JSON.stringify(options), written = (i, share, fronds) => { const bed = new Bed(random(`${key} ${i}`), share, fronds); write(bed, i); if (bed.list.length > 1) { const m = bed.list.length, share = new Float32Array(bed.dyes.length * m); bed.dyes.forEach((d, k) => { share[k * m + d] = 1 }); bed.hue = { list: bed.list, share } } return bed }
  const made = Array.from({ length: n }, (_, i) => shape('bed', ({ share = 1 }) => { const bed = written(i, share, null); if (bed.fine && bed.level < 3) bed.far = () => [1, 2, 3].filter(l => l > bed.level).map(fronds => written(i, share, fronds)); return bed }, undefined, {}, `${key} ${i}`))
  return Object.assign(({ rng }) => made[Math.floor(rng(n))], { variants: made })
}
// #endregion

// Two surfaces with marks of their own, such as wood and what grows on it. Both are written from the same plan, and the upper one asks which of the lower ones carries it.
const twofold = (name, n, options, plan, wood, crown, dressWood, dressCrown) => {
  const plans = Array.from({ length: n }, (_, k) => plan(random(`${name}${JSON.stringify(options)} plan ${k}`), k)), lower = grown(name, n, options, (bed, k) => wood(bed, plans[k], k)), upper = grown(`${name} crown`, n, options, (bed, k) => crown(bed, plans[k], k)), of = new Map(lower.variants.map((v, k) => [stateOf(v).key, upper.variants[k]]))
  return dressWood(part(name).shape(lower)).emit(dressCrown(part('crown').shape(({ up }) => of.get(stateOf(up.host.shape).key))))
}
const plant = (name, n, options, write, dress) => dress(part(name).shape(grown(name, n, options, write)))
const leafy = (tint, shade, fade, sway = .8) => p => p.marks('leaf').tint(tint).shade(shade).fade(fade).sway(sway)
const golden = 2.399          // turned by this angle, each leaf finds the widest gap that those before it have left

// ---------------------------------------------------------------- herbs and bushes

// #region tussock
// A tuft of thin grass. heads: how many stalks carry seeds.
export const tussock = asks('kit.tussock', { height: .5, blades: 12, heads: 0, tint: 'lawn' }, o => plant('tussock', 3, o, bed => {
  const { rng } = bed, n = bed.count(o.blades, 4), wide = .055 * (o.blades / n) ** .6; bed.dye(o.tint)
  for (let i = 0; i < n; i++) { const a = i * golden + rng(.6), r = .09 * rng(); bed.leaf([r * Math.sin(a), -.04, r * Math.cos(a)], a, rng(1.05, 1.5), o.height * rng(.65, 1.3), wide * rng(.8, 1.2), { bend: rng(.5, 1.7), fold: 0, belly: .3, rows: bed.level === 1 ? 2 : 3 }) }
  bed.dye('straw'); for (let i = 0; i < Math.min(o.heads, bed.count(o.heads, 1)); i++) { const a = i * 2.1 + rng(), end = bed.leaf([0, 0, 0], a, rng(1.2, 1.5), o.height * rng(1.5, 2), .03, { bend: .3, fold: 0, rows: 2, blunt: .4 }); bed.leaf(add(end, [0, -.02, 0]), a, .9, o.height * .5, .08, { bend: 1.4, fold: .4, rows: 2 }) }
}, leafy(o.tint, 'under', 'turf', 1.1)))
// #endregion

// #region broadleaf
// A clump of broad leaves on bent stalks. As high as a knee between the trees, or as high as a house in front of a view.
export const broadleaf = asks('kit.broadleaf', { height: .9, leaves: 7, wide: .5, tint: 'under' }, o => plant('broadleaf', 4, o, bed => {
  const { rng } = bed, H = o.height, n = bed.count(o.leaves, 4), more = (o.leaves / n) ** .5
  for (let i = 0; i < n; i++) {
    const a = i * golden + rng(-.3, .3), k = i / o.leaves, rise = mix(1.45, .8, k) + rng(-.1, .1), long = H * mix(.95, .6, k) * rng(.85, 1.1), knee = add([0, -.05, 0], towards(a, rise), long * .55), end = add(knee, towards(a, rise - .35), long * .45)
    bed.dye(o.tint).stem(bed.level > 1 ? [[0, -.05, 0], end] : [[0, -.05, 0], knee, end], u => H * (.026 - .012 * u), { along: [.1, .2] })
    bed.dye(k < .35 ? 'mint' : k < .7 ? o.tint : 'lawn').leaf(end, a + rng(-.25, .25), rise - .7, H * o.wide * rng(1.2, 1.6), H * o.wide * rng(.85, 1.1) * more, { bend: rng(.8, 1.4), fold: rng(.2, .42), belly: rng(.34, .44), rows: 4, from: .15, wave: .09, broad: true })
  }
}, leafy(o.tint, 'deep', 'lawn', .7)))
// #endregion

// #region fernlet
// A low fern: fronds in a ring, and each of them carries pairs of small leaves.
export const fernlet = asks('kit.fernlet', { height: .7, fronds: 8, tint: 'moss' }, o => plant('fernlet', 3, o, bed => {
  const { rng } = bed, n = bed.count(o.fronds, 5); for (let i = 0; i < n; i++) { const a = i / n * TAU + rng(-.25, .25); frond(bed.dye(i % 3 ? o.tint : 'under'), [0, 0, 0], a, rng(.95, 1.35), o.height * rng(1.1, 1.6), { bend: rng(1.2, 1.9), wide: .3, pairs: [11, 7, 4, 0] }) }
}, leafy(o.tint, 'deep', 'turf', .8)))
// One frond: a rib that bends over, with leaves in pairs. From near, each of them is a small blade that hangs a little, and from afar it is a single triangle. pairs: how many of them, for each of the four levels.
function frond(bed, at, a, rise, long, { bend, wide, pairs: all, droop = .3 }) {
  const pairs = all[bed.fronds], fine = bed.level > 2 ? 0 : 1 / (all[bed.level] + 1); bed.fine = Math.min(bed.fine ?? Infinity, pairs ? long / (pairs + 1) : long * wide)
  // The same frond for far away. A rib of few straight pieces bends less than one of many, or more. So that the frond stays where it is, it begins a little steeper, or less steep. And a triangle covers less than a blade, so it is longer.
  const afar = bed.fronds > bed.level, reach = afar && pairs ? 1.2 : 1; if (afar) rise += bend / 2 * (pairs ? 1 / (pairs + 1) - fine : -1 / bed.pieces(4, 2) - fine)
  if (!pairs) return bed.leaf(at, a, rise, long, long * wide * 1.2, { bend, fold: .2, rows: 4 }); const side = [Math.cos(a), 0, -Math.sin(a)], steps = pairs + 1, near = !bed.fronds; let p = at
  for (let j = 1; j <= steps; j++) {
    const u = j / steps, d = towards(a, rise - bend * u), q = add(p, d, long / steps), w = reach * long * wide * Math.sin(Math.PI * Math.min(1, u * .88 + .13)) ** .75, v = [bed.vertex(p, .3 + .4 * u, .5), bed.vertex(q, .3 + .4 * u, .5)]
    for (const s of [-1, 1]) {
      const out = (k, back) => [q[0] + side[0] * s * w * k + d[0] * w * .3 * k - d[0] * long / steps * back, q[1] + d[1] * w * .3 * k - d[1] * long / steps * back - w * droop * k * k, q[2] + side[2] * s * w * k + d[2] * w * .3 * k - d[2] * long / steps * back], turned = (x, y, z) => bed.index.push(...s < 0 ? [x, y, z] : [y, x, z])
      if (near) { const [m0, m1, tip] = [bed.vertex(out(.6, .86), .7, s < 0 ? 0 : 1), bed.vertex(out(.62, .06), .7, s < 0 ? .3 : .7), bed.vertex(out(1, .3), 1, s < 0 ? 0 : 1)]; turned(v[0], v[1], m0); turned(v[1], m1, m0); turned(m0, m1, tip) } else turned(v[0], v[1], bed.vertex(out(1, .2), 1, s < 0 ? 0 : 1))
    } p = q
  }
  return p
}
// #endregion

// #region bramble
// Stems that rise, bend over and touch the ground again, with thorns and small leaves. Nobody walks through that.
export const bramble = asks('kit.bramble', { span: 2.2, stems: 5 }, o => plant('bramble', 3, o, bed => {
  const { rng } = bed, n = bed.count(o.stems, 2)
  for (let i = 0; i < n; i++) {
    const a = i * golden + rng(), long = o.span * rng(.7, 1.15), high = o.span * rng(.28, .5), steps = bed.pieces(6, 3), at = u => [long * (u - .25) * Math.sin(a) + .12 * Math.sin(9 * u + i), high * 4 * u * (1 - u) * (1.12 - .24 * u) - .05, long * (u - .25) * Math.cos(a) + .12 * Math.cos(7 * u + 2 * i)]
    bed.dye('wine').stem(Array.from({ length: steps + 1 }, (_, j) => at(j / steps)), u => o.span * (.016 - .009 * u), { along: [.02, .1] })
    const m = [11, 7, 3, 2][bed.level]; for (let j = 0; j < m; j++) { const u = (j + .7) / (m + .6), p = at(u), b = a + (j % 2 ? 1.5 : -1.5) + rng(-.4, .4), w = o.span * rng(.11, .17) * (8 / m) ** .5; bed.dye(j % 3 ? 'under' : 'lawn').leaf(p, b, rng(.2, .9), w * 1.35, w * .8, { bend: 1, fold: .35, rows: 2 }) }
    if (bed.level < 2) { bed.dye('red'); for (let j = 0; j < 3; j++) { const p = at(.35 + .17 * j + rng(-.05, .05)); bed.spun([p[0], p[1] - .06, p[2]], [[0, -.05], [.045, 0], [0, .05]], { sides: 4, turn: j }) } }
  }
}, leafy('under', 'deep', 'lawn', .3)))
// #endregion

// #region blooms
// A few flowers in a group. Many groups make a drift of one color.
export const blooms = asks('kit.blooms', { height: .55, stems: 6, tint: 'flower', heart: 'sun' }, o => plant('blooms', 4, o, bed => {
  const { rng } = bed, n = bed.count(o.stems, 3), few = bed.level > 1
  for (let i = 0; i < n; i++) {
    const a = i * golden + rng(), r = .26 * Math.sqrt((i + .4) / n), h = o.height * rng(.55, 1.2), at = [r * Math.sin(a), -.03, r * Math.cos(a)], top = [at[0] + .1 * h * Math.sin(a), h, at[2] + .1 * h * Math.cos(a)]
    bed.dye('under').leaf(at, a, 1.5, Math.hypot(top[0] - at[0], h), .022, { bend: .12, fold: 0, rows: 1, blunt: 1 }); if (!few) for (const b of [2, 4.4]) bed.leaf(at, a + b, 1, h * .7, .06, { bend: .9, rows: 2, fold: .2 })
    const petals = few ? 3 : bed.level ? 5 : 6, size = o.height * rng(.17, .27) * (o.stems / n) ** .4; bed.dye(o.tint); for (let k = 0; k < petals; k++) bed.leaf(top, a + k / petals * TAU, .6, size, size * (few ? 1.1 : .78), { bend: .7, fold: .15, belly: .62, rows: 1, from: .3 })
    if (!few) bed.dye(o.heart).spun(top, [[size * .24, 0], [size * .2, size * .12], [0, size * .2]], { sides: 5, along: [1, 1, 1] })
  }
}, leafy(o.tint, 'wine', 'petal', .8)))
// #endregion

// #region oats
// High grass whose heads hang over. The wind runs through it in waves.
export const oats = asks('kit.oats', { height: 1.25, stalks: 8, tint: 'straw' }, o => plant('oats', 3, o, bed => {
  const { rng } = bed, n = bed.count(o.stalks, 3), more = (o.stalks / n) ** .5
  for (let i = 0; i < n; i++) {
    const a = i * golden + rng(), r = .14 * rng(), h = o.height * rng(.7, 1.15), end = bed.dye('stain').leaf([r * Math.sin(a), -.05, r * Math.cos(a)], a, rng(1.25, 1.5), h, .026 * more, { bend: rng(.25, .6), fold: 0, rows: bed.level > 1 ? 1 : 2, blunt: .8 })
    bed.dye(i % 3 ? o.tint : 'light').leaf(end, a + rng(-.4, .4), .75, h * .34, .1 * more, { bend: 1.7, fold: .45, belly: .45, rows: 3, from: .3 }); if (bed.level < 2) for (let k = 0; k < (bed.level ? 1 : 3); k++) bed.leaf(add(end, [0, -h * (.05 + .07 * k), 0]), a + 2 + 2.1 * k, .5, h * .2, .06, { bend: 1.6, fold: .4, rows: 2, from: .3 })
  }
  bed.dye('lawn'); for (let i = 0; i < bed.count(6, 2); i++) { const a = i * 1.3 + rng(); bed.leaf([0, -.04, 0], a, rng(.9, 1.3), o.height * rng(.4, .6), .04 * more, { bend: 1.3, fold: 0, rows: 2 }) }
}, leafy(o.tint, 'stain', 'light', 2)))
// #endregion

// #region reedbed
// Reeds as they stand along water: stalks, long leaves, and heads full of wool.
export const reedbed = asks('kit.reedbed', { height: 1.9, stalks: 7 }, o => plant('reedbed', 3, o, bed => {
  const { rng } = bed, n = bed.count(o.stalks, 3)
  for (let i = 0; i < n; i++) {
    const a = i * golden + rng(), r = .42 * Math.sqrt((i + .3) / n), h = o.height * rng(.7, 1.12), lean = [.14 * Math.sin(a), .14 * Math.cos(a)], at = [r * Math.sin(a), -.35, r * Math.cos(a)], top = [at[0] + lean[0] * h, h, at[2] + lean[1] * h]
    bed.dye('under').leaf(at, a, 1.5, h + .35, .035, { bend: 0, fold: 0, rows: 1, blunt: 1 }); const w = .042 * o.height * .55 * (o.stalks / n) ** .3, l = o.height * .17
    bed.dye(i % 3 ? 'stain' : 'flower').spun([top[0], top[1] - l * .3, top[2]], bed.level > 1 ? [[0, 0], [w, l * .5], [0, l]] : [[.01, 0], [w, l * .16], [w, l * .84], [.01, l]], { sides: 5, along: bed.level > 1 ? [.4, .6, 1] : [.4, .5, .8, 1] })
  }
  for (let i = 0; i < bed.count(8, 3); i++) { const a = i * 1.7 + rng(); bed.dye(i % 2 ? 'lawn' : 'under').leaf([.2 * Math.sin(a), -.3, .2 * Math.cos(a)], a, rng(1.15, 1.45), o.height * rng(.7, 1.05), .07, { bend: rng(.5, 1.3), fold: .2, belly: .3, rows: 3 }) }
}, leafy('under', 'deep', 'flower', .9)))
// #endregion

// #region thicket
// A bush of leaves from the ground up, as high as somebody who walks by. It closes a view, and behind the next bend there may be anything.
export const thicket = asks('kit.thicket', { size: 3, tint: 'under' }, o => plant('thicket', 4, o, bed => {
  // Leaves on short stems, from the ground to the top: dark and hanging ones below, light and rising ones above. Between them one looks into the dark.
  const { rng } = bed, S = o.size, m = bed.count(48, 12), turn = rng(TAU), long = rng(1, 1.4), more = (48 / m) ** .42; for (let i = 0; i < m; i++) {
    const u = ((i * .7549 + .1) % 1) ** .85, a = turn + 3.58 * i, r = S * mix(.36, .05, u) * rng(.5, 1.1), l = S * mix(.46, .36, u) * rng(.8, 1.15) * Math.min(1.35, more), at = [r * Math.sin(a) * long, S * mix(-.02, .52, u), r * Math.cos(a) / long]
    bed.dye(u < .3 ? (i % 2 ? 'deep' : 'under') : u < .7 ? (i % 3 ? o.tint : 'moss') : i % 3 ? 'turf' : 'moss').leaf(at, a + rng(-.5, .5), mix(.35, 1.15, u) + rng(-.2, .2), l, l * rng(.36, .5) * more ** .5, { bend: mix(1, 1.7, u) * rng(.8, 1.1), fold: .3, belly: .42, rows: 3, from: .1, wave: .06 })
  }
}, leafy(o.tint, 'deep', 'turf', .4)))
// #endregion

// #region fernpalm
// A trunk with a crown of fronds that bend to all sides. Where it is damp, these stand close together.
export const fernpalm = asks('kit.fernpalm', { height: 4.2, fronds: 12, tint: 'moss' }, o => plant('fernpalm', 4, o, bed => {
  const { rng } = bed, H = o.height, bow = [rng(-.14, .14) * H, rng(-.14, .14) * H], at = u => [bow[0] * u * u, H * .72 * u - .2 * (1 - u), bow[1] * u * u], n = bed.pieces(5, 2), top = at(1), m = bed.count(o.fronds, 6), more = (o.fronds / m) ** .5
  bed.dye('stain').stem(Array.from({ length: n + 1 }, (_, j) => at(j / n)), u => H * (.05 - .02 * u + .02 * Math.exp(-8 * u)) * (bed.level ? 1 : 1 + .16 * Math.sin(40 * u) ** 2), { sides: 5 })
  // Old fronds hang along the trunk and are dry, young ones are still rolled up in the middle.
  for (let i = 0; i < m; i++) { const a = i / m * TAU + rng(-.25, .25), old = i % 4 === 3; frond(bed.dye(old ? 'straw' : i % 3 ? o.tint : 'turf'), top, a, old ? rng(-.3, .1) : rng(.6, 1.15), H * (old ? .5 : rng(.66, .9)), { bend: old ? .9 : rng(1.7, 2.3), wide: .22 * more, droop: .45, pairs: [14, 8, 4, 0] }) }
  if (!bed.level) for (let i = 0; i < 3; i++) { const a = 2.1 * i + rng(), k = H * rng(.05, .07); bed.dye('mint').stem(Array.from({ length: 9 }, (_, j) => { const u = j / 8, w = 5 * u; return [top[0] + (.05 * H + k * (1 - u) * Math.sin(w)) * Math.sin(a), top[1] + H * .16 * Math.min(1, u * 2) + k * (1 - u) * (1 - Math.cos(w)), top[2] + (.05 * H + k * (1 - u) * Math.sin(w)) * Math.cos(a)] }), u => H * .009 * (1 - .6 * u), { sides: 2 }) }
}, leafy(o.tint, 'deep', 'turf', .5)))
// #endregion

// ---------------------------------------------------------------- what covers the ground

// #region cushion
// Moss in soft cushions. It likes stones, wood and shadow.
export const mosscushion = asks('kit.mosscushion', { wide: .9, tint: 'moss' }, o => plant('mosscushion', 3, o, bed => {
  const { rng } = bed, n = bed.count(6, 2); for (let i = 0; i < n; i++) { const a = i * golden + rng(), r = o.wide * .34 * Math.sqrt(i / 6), w = o.wide * rng(.4, .7) * (6 / n) ** .3; bed.dye(i % 3 ? o.tint : 'turf').lump([r * Math.sin(a), .02, r * Math.cos(a)], [w, w * rng(.5, .8), w * rng(.8, 1.2)], { wild: .2, turn: a, seed: i + 3 }) }
}, p => p.marks('skin').tone('specks').tint(o.tint).shade('under').fade('mint')))
// #endregion

// #region litter
// Leaves that have fallen. They lie flat, and a few stand on their edge.
export const litter = asks('kit.litter', { wide: 1.1, leaves: 14, tints: ['stain', 'red', 'straw', 'wine'] }, o => plant('litter', 4, o, bed => {
  const { rng } = bed, n = bed.count(o.leaves, 4); for (let i = 0; i < n; i++) { const a = rng(TAU), r = o.wide / 2 * Math.sqrt(rng()), s = rng(.09, .19) * (o.leaves / n) ** .4; bed.dye(rng.pick(o.tints)).leaf([r * Math.sin(a), rng(.02, .05), r * Math.cos(a)], rng(TAU), rng(-.05, .35), s * 1.5, s, { bend: rng(-.2, .8), fold: rng(.1, .5), rows: 2 }) }
}, p => p.marks('leaf').tint(o.tints[0]).shade('bark').fade(o.tints[0])))
// #endregion

// #region shingle
// Stones as a hand could hold them, in a group, with a few larger ones in the middle.
export const shingle = asks('kit.shingle', { wide: 1.2, stones: 9, tint: 'stone' }, o => plant('shingle', 4, o, bed => {
  const { rng } = bed, n = bed.count(o.stones, 3); for (let i = 0; i < n; i++) { const a = i * golden + rng(), r = o.wide / 2 * Math.sqrt((i + .2) / n), s = o.wide * mix(.26, .1, i / n) * rng(.7, 1.3); pebble(bed.dye(rng.pick([o.tint, o.tint, 'foam', 'slate'])), [r * Math.sin(a), s * .12, r * Math.cos(a)], s, rng(1, 1.6), rng(.4, .65), a) }
}, p => p.marks('stone').tint(o.tint).shade('ridge')))
// A stone with a flat back: two rings and a top.
function pebble(bed, at, s, long, high, turn) {
  const n = [8, 6, 5, 4][bed.level], first = bed.along.length, { rng } = bed, out = Array.from({ length: n }, () => rng(.8, 1.1)); for (const [r, y] of [[.42, -.5], [.52, 0], [.36, .42]]) for (let i = 0; i < n; i++) { const a = i / n * TAU, x = r * s * out[i] * Math.sin(a) * long ** .5, z = r * s * out[i] * Math.cos(a) / long ** .5; bed.vertex([at[0] + x * Math.cos(turn) + z * Math.sin(turn), at[1] + y * s * high, at[2] + z * Math.cos(turn) - x * Math.sin(turn)], .5 + y, i / n) }
  const top = bed.vertex([at[0], at[1] + .5 * s * high, at[2]], 1, .5); for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const q = (i + 1) % n, a = first + j * n; if (j < 2) bed.index.push(a + i, a + q, a + n + i, a + q, a + n + q, a + n + i); else bed.index.push(a + i, a + q, top) }
}
// #endregion

// ---------------------------------------------------------------- fungi

// #region toadring
// Small fungi in a group, old and young ones.
export const toadring = asks('kit.toadring', { height: .34, caps: 7, tint: 'flower', glow: 0 }, o => plant('toadring', 4, o, bed => {
  const { rng } = bed, n = bed.count(o.caps, 3), fine = [[.28, -.02], [.9, -.09], [1, -.03], [.95, .1], [.72, .23], [.36, .31], [0, .34]], few = [[.3, -.02], [1, -.05], [.7, .22], [0, .33]]
  for (let i = 0; i < n; i++) {
    const a = i * golden + rng(), r = o.height * .95 * Math.sqrt(i / n), h = o.height * mix(1.25, .45, i / n) * rng(.8, 1.15), at = [r * Math.sin(a), -.03, r * Math.cos(a)], lean = [.25 * Math.sin(a) * h, .25 * Math.cos(a) * h], top = [at[0] + lean[0], h, at[2] + lean[1]], w = h * rng(.42, .62), shape = bed.level ? few : fine
    bed.dye('foam').stem([at, top], h * .055, { along: [0, .1] }); bed.dye(i % 4 === 3 ? 'red' : o.tint).spun(top, shape.map(([x, y]) => [w * x, h * y]), { sides: 8, turn: a, along: shape.map((_, j) => j / (shape.length - 1)) })
  }
}, p => { const q = p.marks('cap').tint(o.tint).shade('wine').fade('light'); return o.glow ? q.glow(o.glow) : q }))
// #endregion

// #region tubes
// Hollow tubes in a group, open at the top, such as sponges or old chimneys of mud. Somebody lives in them.
export const tubes = asks('kit.tubes', { height: 1.6, count: 6, tint: 'petal' }, o => plant('tubes', 4, o, bed => {
  const { rng } = bed, n = bed.count(o.count, 3), H = o.height; for (let i = 0; i < n; i++) { const a = golden * i, r = H * .26 * Math.sqrt(i / n), h = H * mix(1, .4, i / n) * rng(.8, 1.15), w = H * rng(.09, .14), l = [.35 * Math.sin(a) * i / n, .35 * Math.cos(a) * i / n]; bed.dye(i % 3 === 2 ? 'flower' : o.tint).spun([r * Math.sin(a), -.1, r * Math.cos(a)], bed.level > 1 ? [[w, 0], [w * .9, h * .5], [w * 1.15, h], [w * .5, h * .7]] : [[w * 1.15, 0], [w * .7, h * .35], [w * .85, h * .7], [w * 1.12, h * .95], [w * 1.2, h], [w * .8, h * .97], [w * .5, h * .6]], { sides: 7, turn: a, lean: l, wild: .15 }) }
}, p => p.marks('skin').tone('specks').tint(o.tint).shade('wine').fade('light')))
// #endregion

// ---------------------------------------------------------------- wood that has fallen, and roots

// #region stump
// What is left of a tree: a broken trunk with roots, hollow on one side.
export const stump = asks('kit.stump', { high: 1.1, wide: .9 }, o => plant('stump', 3, o, bed => {
  const { rng } = bed, W = o.wide / 2, turn = rng(TAU), n = [18, 11, 8, 6][bed.level], first = bed.along.length, jag = Array.from({ length: n }, () => rng(-.3, .35) * o.high); bed.dye('wood')
  const ring = (k, r, h) => { for (let i = 0; i <= n; i++) { const a = turn + i / n * TAU; bed.vertex([r(a) * Math.sin(a), h(a, i % n), r(a) * Math.cos(a)], k, i / n) } }
  ring(0, a => W * (1.75 + .35 * Math.cos(3 * a + 1)), () => -.12); ring(.25, a => W * (1.1 + .08 * Math.cos(5 * a)), () => o.high * .22); ring(.9, () => W * .92, (a, i) => o.high * .85 + jag[i]); ring(.95, () => W * .66, (a, i) => o.high * .8 + jag[i] * .7); ring(1, () => W * .5, () => o.high * .25)
  for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const a = first + j * (n + 1) + i, b = a + n + 1; bed.index.push(a, a + 1, b, a + 1, b + 1, b) }
  for (let i = 0; i < 5; i++) { const a = turn + i * 1.3 + rng(-.3, .3), l = o.wide * rng(.9, 1.6); bed.stem([[W * .8 * Math.sin(a), o.high * .2, W * .8 * Math.cos(a)], [l * .6 * Math.sin(a + .15), .1, l * .6 * Math.cos(a + .15)], [l * .85 * Math.sin(a - .1), .02, l * .85 * Math.cos(a - .1)], [l * Math.sin(a), -.12, l * Math.cos(a)]], u => W * (.3 - .22 * u), { sides: 4 }) }
}, p => p.marks('mossy').tint('wood').shade('stain')))
// #endregion

// #region branch
// A branch that has come down. It has lost its leaves, and it lies on its elbows.
export const fallenbranch = asks('kit.fallenbranch', { long: 2.6 }, o => plant('fallenbranch', 4, o, bed => {
  const { rng } = bed, L = o.long, lift = rng(.4, 1), bow = rng(6), at = u => [L * (u - .5), .16 * L * Math.sin(Math.PI * u) * lift + .06, .12 * L * Math.sin(5 * u + bow)]; bed.dye('wood')
  const n = bed.pieces(4, 3); bed.stem(Array.from({ length: n + 1 }, (_, j) => at(j / n)), u => L * (.034 - .024 * u), { sides: 4 })
  const m = bed.count(6, 2); for (let i = 0; i < m; i++) { const u = .22 + .66 * i / m, p = at(u), a = (i % 2 ? 0 : Math.PI) + rng(-.5, .9), d = towards(a, rng(.15, .8)), l = L * rng(.16, .34); bed.stem([p, add(add(p, d, l * .5), [0, .03 * L, 0]), add(add(p, d, l), [0, rng(-.06, .1) * L, 0])], v => L * (.016 - .012 * v)) }
}, p => p.marks('bark').tint('wood').shade('stain')))
// #endregion

// #region creeproot
// Roots that run over the ground like snakes, rise a little and go down again. They belong to somebody large.
export const creeproot = asks('kit.creeproot', { long: 4.5, strands: 3, thick: .16 }, o => plant('creeproot', 3, o, bed => {
  const { rng } = bed; for (let i = 0; i < o.strands; i++) {
    const a = (i - (o.strands - 1) / 2) * .55 + rng(-.2, .2), bow = rng(6), long = o.long * rng(.6, 1.1), steps = bed.pieces(8, 4), w = rng(.09, .15) * long, pts = Array.from({ length: steps + 1 }, (_, j) => { const u = j / steps, s = long * (u - .06), x = w * Math.sin(5.5 * u + bow) * Math.min(1, 2 * u); return [s * Math.sin(a) + x * Math.cos(a), o.thick * (.7 * Math.sin(9 * u + bow) + .15 - 2.4 * u ** 4), s * Math.cos(a) - x * Math.sin(a)] })
    bed.dye(i % 2 ? 'stain' : 'wood').stem(pts, u => o.thick * (1 - .75 * u) * (1 - .14 * i), { sides: 5 })
  }
}, p => p.marks('mossy').tint('wood').shade('stain')))
// #endregion

// ---------------------------------------------------------------- what hangs

// #region climber
// It grows behind an edge and hangs down over it. The edge is at the spot, and the air lies towards z.
export const climber = asks('kit.climber', { wide: 2.4, long: 2.6, strands: 9, tint: 'moss' }, o => plant('climber', 4, o, bed => {
  const { rng } = bed, n = bed.count(o.strands, 4), more = (o.strands / n) ** .6
  for (let i = 0; i < n; i++) {
    const x = o.wide * ((i + .5) / n - .5) + rng(-.12, .12), long = o.long * rng(.35, 1) * (1 - .5 * Math.abs(2 * (i + .5) / n - 1)), back = rng(.35, .9), m = Math.max(2, Math.round(long * [3.4, 2, 1.2, .8][bed.level])), pts = [[x, .04, -back], [x, .1, 0], ...Array.from({ length: m }, (_, j) => { const u = (j + 1) / m; return [x + .1 * Math.sin(5 * u + i), .02 - long * u, .16 + .1 * Math.sin(3 * u + 2 * i)] })]
    bed.dye(i % 3 ? o.tint : 'turf'); for (let j = 0; j < pts.length - 1; j++) { const [p, q] = [pts[j], pts[j + 1]], thin = bed.level > 1 ? .13 : .035, w = thin * more * (1 - .6 * j / pts.length), a = bed.vertex([p[0] - w, p[1], p[2]], .2, 0), b = bed.vertex([p[0] + w, p[1], p[2]], .2, 1), c = bed.vertex([q[0] - w * .8, q[1], q[2]], .3, 0), d = bed.vertex([q[0] + w * .8, q[1], q[2]], .3, 1); bed.index.push(a, b, c, b, d, c) }
    // Leaves in pairs all the way down, larger ones above.
    if (bed.level < 2) for (let j = 1; j < pts.length; j++) for (const s of [-1, 1]) { const l = rng(.2, .34) * mix(1.15, .7, j / pts.length) * more; bed.dye((i + j) % 4 ? o.tint : 'turf').leaf(pts[j], s * rng(.4, 1.3), rng(-.6, .1), l, l * .72, { bend: 1, fold: .3, rows: 2 }) }
  }
}, leafy(o.tint, 'deep', 'turf', .5)))
// #endregion

// #region hangroot
// Roots that hang free in the air, from a roof or from an arch. The spot is where they begin.
export const hangroot = asks('kit.hangroot', { long: 3, strands: 6 }, o => plant('hangroot', 3, o, bed => {
  const { rng } = bed, n = bed.count(o.strands, 3); for (let i = 0; i < n; i++) { const a = i * golden, r = .5 * Math.sqrt(i / n), l = o.long * rng(.35, 1), m = bed.pieces(4, 2), x = r * Math.sin(a), z = r * Math.cos(a); bed.dye(i % 3 ? 'wood' : 'stain').stem(Array.from({ length: m + 1 }, (_, j) => { const u = j / m; return [x + .16 * Math.sin(4 * u + i) * u, .1 - l * u, z + .16 * Math.cos(3 * u + 2 * i) * u] }), u => .05 * (1 - .85 * u)) }
}, p => p.marks('mossy').tint('wood').shade('stain').sway(.4)))
// #endregion

// #region vinespan
// A root that has grown from one wall to the other, and hangs through in the middle. Moss and leaves hang from it. The spot is the middle of it, and it runs along x.
export const vinespan = asks('kit.vinespan', { span: 8, sag: 1.5, thick: .13, tint: 'moss' }, o => plant('vinespan', 3, o, bed => {
  const { rng } = bed, S = o.span, bow = rng(6), n = bed.pieces(8, 5), at = (u, k = 0) => [S * (u - .5), o.sag * (4 * (u - .5) ** 2 - .35) + .12 * Math.sin(7 * u + bow) + .16 * k * Math.sin(5 * u + 2 * k), .35 * Math.sin(4 * u + bow) + .2 * k * Math.cos(6 * u + k)]
  for (let k = 0; k < (bed.level > 1 ? 1 : 3); k++) bed.dye(k === 1 ? 'stain' : 'wood').stem(Array.from({ length: n + 1 }, (_, j) => at(j / n, k)), u => o.thick * (k ? .5 : 1) * (.7 + .6 * Math.abs(2 * u - 1)), { sides: 5 })
  const m = bed.count(13, 4); for (let i = 0; i < m; i++) { const p = at((i + rng(.2, .8)) / m), l = rng(.3, 1.1); bed.dye(i % 3 ? 'moss' : 'under').leaf([p[0], p[1], p[2]], rng(TAU), -1.35, l, .1, { bend: .2, fold: 0, belly: .3, rows: 2 }); if (bed.level < 2) for (let k = 0; k < 3; k++) { const q = at((i + k / 3) / m); bed.dye(k ? o.tint : 'turf').leaf(q, i * 2.4 + 2 * k, rng(-.2, .7), rng(.2, .36), .2, { bend: 1.1, fold: .3, rows: 2 }) } }
}, p => p.marks('leaf').tint('wood').shade('deep').fade('turf').sway(.3)))
// #endregion

// ---------------------------------------------------------------- rocks

// #region crag
// Rock in layers that have slipped over each other, with ledges. It has the marks of the land: grass where it is flat, bands where it is steep. So it belongs to whatever wall or meadow it stands on.
// high: how high it is, compared with its width. lean: how far the upper layers stand out over the lower ones, towards z. A wall gets a face from it. slim: how much smaller each layer is than the one below it.
export const crag = asks('kit.crag', { size: 3, layers: 4, high: 1, lean: .1, slim: .14 }, o => plant('crag', 5, o, bed => {
  // First everything that is the same from near and from afar: how high each layer reaches, and how far it has slipped.
  const { rng } = bed, S = o.size, turn = rng(TAU), long = rng(1, 1.5), plan = []; let y = -S * .35, x = 0, z = 0, r = 1
  for (let l = 0; l < o.layers; l++) { const high = o.high * S * (l ? rng(.12, .34) : rng(.4, .62)) * 4 / Math.max(3, o.layers), slip = [rng(-.13, .13), rng(-.2, 1.2), rng(.3, 1.7)]; if (l) { r *= 1 - o.slim * slip[2]; x += S * slip[0]; z += S * o.lean * slip[1] } plan.push({ low: y, top: y + high, x, z, r, tilt: [rng(-.1, .1), rng(-.1, .1)] }); y += high - S * .03 }
  const n = [13, 9, 7, 6][bed.level], main = Array.from({ length: n }, (_, i) => [(i + rng(-.34, .34)) / n * TAU, rng(.78, 1.12)]), few = bed.level > 2 && o.layers > 3 ? [0, Math.floor(o.layers / 2), o.layers - 1] : plan.map((_, i) => i); bed.dye('lawn')
  few.forEach((l, k) => {
    const { top, x, z, r, tilt } = plan[l], low = k ? plan[few[k - 1]].top - S * .03 : plan[0].low, own = main.map(([a, out]) => [a + rng(-.1, .1), out * rng(.86, 1.12)])
    const ring = (q, h, flat) => own.map(([a, out], i) => { const u = S * .5 * r * q * out, X = x + u * Math.sin(a + turn) * long, Z = z + u * Math.cos(a + turn) / long; return bed.vertex([X, h + (flat ? tilt[0] * (X - x) + tilt[1] * (Z - z) : 0), Z], 1, 0) }), wall = (a, b) => { for (let i = 0; i < n; i++) { const q = (i + 1) % n; bed.index.push(a[i], a[q], b[i], a[q], b[q], b[i]) } }
    // The side, a broken edge, and the top. Each has corners of its own, so that the edges stay sharp.
    wall(ring(rng(.86, .98), low), ring(1, top - S * .05, true)); if (bed.level < 2) wall(ring(1, top - S * .05, true), ring(.92, top, true)); const edge = ring(bed.level < 2 ? .92 : 1, top, true), middle = bed.vertex([x, top + S * .02, z], 1, 0); for (let i = 0; i < n; i++) bed.index.push(edge[i], edge[(i + 1) % n], middle)
  })
}, p => p.marks('land').tint('lawn').shade('under').fade('stone')))
// #endregion

// #region ledgepair
// Rock that sticks out of two walls and carries what lies across a gorge. Without it a fallen tree seems to float, because one does not see that it goes into the rock.
// Give it the same place, turn and lean as the tree. left, right: so many meters from the middle of the tree, a little less than where the walls begin.
export const ledgepair = asks('kit.ledgepair', { left: 7.2, right: 7.7 }, ({ left, right }) => part('ledgepair')
  .emit(crag({ size: 3.8, layers: 5, lean: .06 }).lift(-3.9), points([[-left, .3, 25], [right, .2, 205]]))
  .emit(crag({ size: 2.6, layers: 4, lean: .1 }).lift(-2.2), points([[-left - .2, 2.3, 80], [right + .2, -2.2, 250]]))
  .emit(hangroot({ long: 2.6, strands: 7 }).lift(-.9), points([[-left + 1.3, .6, 20], [right - 1.1, -.4, 90]])))
// #endregion

// #region crack
// A crack in a wall, wide in the middle and dark inside, with an edge that has broken off. It lies on the wall, so its up axis has to run along the slope.
export const crack = asks('kit.crack', { long: 3.4, wide: .13 }, o => plant('crack', 4, o, bed => {
  const { rng } = bed, n = bed.pieces(8, 5), fork = rng(.35, .6), side = rng.chance(.5) ? 1 : -1, path = Array.from({ length: n + 1 }, (_, j) => { const u = j / n; return [o.long * (.07 * Math.sin(7 * u + 2) + .05 * (j % 2 ? 1 : -1) * rng(.4, 1)), o.long * (u - .5)] })
  const strip = (points, most, name, off, out) => { bed.dye(name); let was = null; points.forEach(([x, y], j) => { const w = most / 2 * Math.sin(Math.PI * (j + .15) / (points.length - .7)) ** .7, here = [bed.vertex([x - w + off, y, out], 0, 0), bed.vertex([x + w + off, y, out], 0, 1)]; if (was) bed.index.push(was[0], was[1], here[0], was[1], here[1], here[0]); was = here }) }
  // The broken edge beside it catches the light. A second crack leaves the first one somewhere in the middle.
  const k = Math.round(fork * n), arm = [0, 1, 2, 3].map(i => [path[k][0] + side * i * .11 * o.long, path[k][1] + i * .1 * o.long]); strip(path, o.wide * 1.7, 'ridge', o.wide * .3, .05); strip(path, o.wide, 'ink', 0, .08); strip(arm, o.wide * .6, 'ink', 0, .08)
}, p => p.marks('plain').tone('black').tint('ink').shade('ink')))
// #endregion

// #region mossrock
// A round stone with moss on its back.
export const mossrock = asks('kit.mossrock', { size: 1 }, o => plant('mossrock', 4, o, bed => {
  const { rng } = bed, S = o.size, n = [16, 11, 8, 6][bed.level], rows = [9, 6, 4, 3][bed.level], planes = Array.from({ length: 11 }, () => ({ n: unit([rng(-1, 1), rng(-.3, 1), rng(-1, 1)]), d: rng(.64, .94) })), first = bed.along.length, wide = rng(.85, 1.3)
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, b = mix(-.7, Math.PI / 2, j / rows), d = [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)]; let r = 1; for (const q of planes) { const c = d[0] * q.n[0] + d[1] * q.n[1] + d[2] * q.n[2]; if (c > .01) r = Math.min(r, q.d / c) } r = mix(r, .82, .18); bed.vertex([S * .55 * r * d[0] * wide, S * .42 * r * d[1] + S * .12, S * .55 * r * d[2] / wide], j / rows, i / n) }
  bed.dye('stone'); for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = first + j * (n + 1) + i, b = a + n + 1; bed.index.push(a, a + 1, b); if (j < rows - 1) bed.index.push(a + 1, b + 1, b) }
}, p => p.marks('stone').tint('stone').shade('ridge')))
// #endregion

// ---------------------------------------------------------------- trees. Their wood and their leaves are two surfaces, because they have different marks

const woody = p => p.marks('mossy').tint('wood').shade('stain'), crowned = tint => p => p.marks('crown').grain(2.6).tint(tint).shade('deep').fade('turf')          // the clouds of leaves are smooth bodies, and the card paints the leaves
// Moss that hangs from a point in thin strands.
const strands = (bed, [x, y, z], n, long, wide) => { for (let j = 0; j < n; j++) { const a = golden * j, r = wide * Math.sqrt(j / n), l = long * bed.rng(.3, 1), at = [x + r * Math.sin(a), y, z + r * Math.cos(a)]; for (let q = 0; q < 2; q++) bed.dye(q ? 'under' : 'moss').stem([add(at, [.2 * q, .2, .14 * q]), add(at, [.24 * q, -l * (q ? .55 : 1), .14 * q])], u => .085 * (1 - .85 * u), { sides: 3 }) } }

// #region umbrella
// A bent tree with its leaves in flat clouds, one above the other. Its shape can be read from far away.
export const umbrella = asks('kit.umbrella', { height: 6, clouds: 5, tint: 'under' }, o => twofold('umbrella', 4, o, rng => {
  const H = o.height, turn = rng(TAU), bow = rng(.12, .22) * H, at = u => [bow * Math.sin(2.6 * u) * Math.sin(turn), H * .92 * u, bow * Math.sin(2.6 * u) * Math.cos(turn)]
  return { H, turn, at, clouds: Array.from({ length: o.clouds }, (_, i) => { const u = mix(1, .5, i / Math.max(1, o.clouds - 1)), p = at(u), a = turn + 2.4 * i + 2, far = i ? H * rng(.2, .34) : 0; return { a, p, q: [p[0] + far * Math.sin(a), p[1] + (i ? H * rng(.02, .07) : H * .03), p[2] + far * Math.cos(a)], w: H * mix(.6, .4, i / o.clouds) * rng(.85, 1.15) } }) }
}, (bed, { H, turn, at, clouds }) => {
  const n = bed.pieces(6, 3); bed.dye('wood').stem(Array.from({ length: n + 1 }, (_, j) => { const p = at(j / n); return j ? p : [p[0], -.3, p[2]] }), u => H * (.042 - .03 * u) * (1 + .7 * Math.exp(-9 * u)), { sides: 6 })
  if (bed.level < 2) for (let i = 0; i < 5; i++) { const a = turn + i * 1.3, l = H * .15; bed.stem([[0, H * .06, 0], [l * .5 * Math.sin(a), .05, l * .5 * Math.cos(a)], [l * Math.sin(a + .3), -.14, l * Math.cos(a + .3)]], u => H * (.018 - .014 * u), { sides: 3 }) }
  clouds.slice(1, bed.count(o.clouds, 3)).forEach(({ p, q }) => bed.stem([[p[0], p[1] - H * .05, p[2]], [mix(p[0], q[0], .6), q[1] - H * .035, mix(p[2], q[2], .6)], q], v => H * (.014 - .006 * v)))
}, (bed, { H, clouds }, k) => { const n = bed.count(o.clouds, 3); clouds.slice(0, n).forEach(({ a, q, w }, i) => { bed.cloud(q, w * (o.clouds / n) ** .3, H * .1, { tint: o.tint, turn: a, seed: 9 * i + k, clumps: [1, 4, 5] }); if (!bed.level) strands(bed, q, 4, H * .16, w * .36) }) }, p => woody(p).sway(.2), p => crowned(o.tint)(p).sway(.3)))
// #endregion

// #region greattree
// A tree as thick as a house. Its roots stand out like walls, its limbs carry clouds of leaves, and moss hangs from them. Steps of fungus climb up its trunk.
export const greattree = asks('kit.greattree', { height: 24, wide: 2.6, roots: 6, limbs: 6, tint: 'under', wood: 'wood', shelves: 'flower' }, o => twofold('greattree', 3, o, (rng, k) => {
  const H = o.height, R = o.wide / 2, top = .8 * H, turn = rng(TAU), bow = [rng(-.05, .05) * H, rng(-.05, .05) * H], at = y => { const u = Math.max(0, y / top); return [bow[0] * u * u + .02 * H * Math.sin(3 * u + k), bow[1] * u * u + .02 * H * Math.sin(2.4 * u + 2 * k)] }
  const limb = i => { const v = i / Math.max(1, o.limbs - 1), y = top * mix(1, .56, v), [x, z] = at(y), a = turn + 2.4 * i, l = i ? H * rng(.2, .32) : H * .05, rise = i ? H * rng(.04, .13) : H * .08, end = [x + l * Math.sin(a), y + rise, z + l * Math.cos(a)]; return { a, from: [x, y - H * .05, z], mid: [x + .5 * l * Math.sin(a - .12), y + rise * .35, z + .5 * l * Math.cos(a - .12)], end, w: H * mix(.44, .3, i / o.limbs) * rng(.85, 1.15) } }
  return { H, R, top, turn, at, twist: rng(.5, 1.3) * (k % 2 ? 1 : -1), roots: Array.from({ length: o.roots }, (_, i) => ({ a: turn + (i + rng(-.24, .24)) / o.roots * TAU, out: rng(1.2, 2.3), up: rng(.7, 1.25) })), limbs: Array.from({ length: o.limbs }, (_, i) => limb(i)) }
}, (bed, { R, top, twist, at, roots, limbs }, k) => {
  // The trunk. Every root begins as a wall on it, and is still to be seen as a ridge high above.
  const { rng } = bed, far = bed.level > 2, rows = [[-.8, .15, .6, 1.2, 2, 3.2, 5, 8, top * .6, top * .8, top], [-.8, .15, .6, 1.2, 2.2, 3.8, 6.5, top * .6, top], [-.8, .8, 2.4, 6, top], [-.8, 1.2, 4.5, top]][bed.level], m = [6, 5, 2, 2][bed.level], first = bed.along.length, cols = o.roots * m
  rows.forEach(y => { const [x, z] = at(y), u = Math.max(0, y) / top; for (let i = 0; i <= cols; i++) { const q = roots[Math.floor(i / m) % o.roots], next = roots[(Math.floor(i / m) + 1) % o.roots], f = i % m / m, gap = ((next.a - q.a) % TAU + TAU) % TAU, a = q.a + gap * f + twist * u, ridge = Math.abs(1 - 2 * f) ** 1.6, w = f > .5 ? next : q, r = R * (mix(.82, .4, u ** .8) + ridge * (w.out * Math.exp(-Math.max(0, y) / (1.5 * w.up)) + .2 * (1 - u))) * (1 + (far ? 0 : .05 * Math.sin(3.1 * y + 2 * a))); bed.dye(ridge > .5 ? o.wood : 'stain').vertex([x + r * Math.sin(a), y, z + r * Math.cos(a)], y / 9, i / cols * 3) } })
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < cols; i++) { const a = first + j * (cols + 1) + i, b = a + cols + 1; bed.index.push(a, a + 1, b, a + 1, b + 1, b) }
  if (bed.level < 2) roots.forEach(({ a, out }) => { const r = R * (.82 + out), l = R * rng(1.8, 3), c = a + rng(-.6, .6), n = bed.pieces(4, 4), pts = Array.from({ length: n + 1 }, (_, j) => { const u = j / n, s = r * .72 + (l + .28 * r) * u, b = mix(a, c, u) + .12 * Math.sin(6 * u + a); return [s * Math.sin(b), mix(.5, -.45, u ** .8) + .12 * R * Math.sin(7 * u + a) * (1 - u), s * Math.cos(b)] }); bed.dye(o.wood).stem(pts, u => R * (.26 - .2 * u), { sides: 4 }) })
  for (const { from, mid, end } of limbs.slice(0, bed.count(o.limbs, 3))) bed.dye(o.wood).stem([from, mid, end], v => R * mix(.36, .14, v), { sides: 4 })
  // Steps of fungus, in a spiral around the trunk.
  if (bed.level < 2) for (let i = 0; i < 7; i++) { const y = 1.3 + i * rng(.5, .8), a = roots[k % o.roots].a + .5 + i * .42 + twist * y / top, [x, z] = at(y), r = R * .86, s = R * rng(.26, .5); bed.dye(i % 2 ? 'petal' : o.shelves).spun([x + r * Math.sin(a), y, z + r * Math.cos(a)], [[s * .2, -.12 * s], [s * .85, -.02 * s], [s, .08 * s], [s * .72, .2 * s], [0, .27 * s]], { sides: 8, turn: a, along: [0, .1, .2, .6, 1] }) }
}, (bed, { H, limbs }, k) => {
  // The clouds at the ends of the limbs, and moss that hangs from them.
  const n = bed.count(o.limbs, 3); limbs.slice(0, n).forEach(({ a, from, end, w }, i) => { bed.cloud([end[0], end[1] + .02 * H, end[2]], w * (o.limbs / n) ** .3, H * .085, { tint: o.tint, turn: a, seed: 9 * i + k, clumps: [1, 5, 7] }); if (bed.level < 2) { strands(bed, [end[0], end[1] - .03 * H, end[2]], 6, H * .22, w * .34); strands(bed, from.map((v, j) => mix(v, end[j], .5)), 3, H * .15, w * .12) } })
}, p => woody(p).tint(o.wood).sway(.08), p => crowned(o.tint)(p).sway(.12)))
// #endregion

// #region stilttree
// A tree that stands on its roots. The trunk on which it once grew is gone, so there is a room below it, and a way can lead through.
export const stilttree = asks('kit.stilttree', { height: 13, legs: 7, room: 3, tint: 'under' }, o => twofold('stilttree', 3, o, rng => {
  const H = o.height, turn = rng(TAU), hub = H * rng(.34, .42), bow = [rng(-.12, .12) * H, rng(-.12, .12) * H], top = H * .82, at = u => [bow[0] * u * u, mix(hub * .85, top, u), bow[1] * u * u]
  return { H, W: H * .035, turn, hub, at, clouds: Array.from({ length: 6 }, (_, i) => { const u = mix(1, .4, i / 5), p = at(u), a = turn + 2.4 * i, l = i ? H * rng(.18, .34) : 0; return { a, p, q: [p[0] + l * Math.sin(a), p[1] + H * (i ? rng(.02, .1) : .06), p[2] + l * Math.cos(a)], w: H * mix(.5, .32, i / 6) * rng(.85, 1.1) } }) }
}, (bed, { W, turn, hub, at, clouds }) => {
  const { rng } = bed; for (let i = 0; i < o.legs; i++) { const a = turn + (i + rng(-.2, .2)) / o.legs * TAU, r = o.room * rng(1, 1.3), n = bed.pieces(6, 3), pts = Array.from({ length: n + 1 }, (_, j) => { const u = j / n, q = r * Math.sin(Math.PI / 2 * Math.min(1, u * 1.12)) ** .9 * (1 + .1 * Math.sin(7 * u + i)); return [q * Math.sin(a + .2 * u), hub * (1 - u ** 2.1) + (u === 1 ? -.5 : 0), q * Math.cos(a + .2 * u)] }); bed.dye(i % 3 ? 'wood' : 'stain').stem(pts, u => W * (1.15 - .6 * u + .3 * Math.exp(-8 * (1 - u))), { sides: 5 }) }
  const n = bed.pieces(5, 2); bed.dye('wood').stem(Array.from({ length: n + 1 }, (_, j) => at(j / n)), u => W * (2 - 1.2 * u), { sides: 6 }); clouds.slice(1, bed.count(6, 3)).forEach(({ p, q }) => bed.stem([p, [mix(p[0], q[0], .55), mix(p[1], q[1], .3), mix(p[2], q[2], .55)], q], v => W * (.7 - .4 * v)))
}, (bed, { H, hub, clouds, turn }, k) => {
  const n = bed.count(6, 3); clouds.slice(0, n).forEach(({ a, q, w }, i) => { bed.cloud(q, w * (6 / n) ** .3, H * .09, { tint: o.tint, turn: a, seed: 9 * i + k, clumps: [1, 4, 6] }); if (bed.level < 2) strands(bed, q, 4, H * .2, w * .34) })
  if (bed.level < 2) for (let i = 0; i < 9; i++) { const a = turn + i * golden, r = o.room * .8 * Math.sqrt(i / 9); strands(bed, [r * Math.sin(a), hub * (1 - .45 * (r / o.room) ** 2), r * Math.cos(a)], 2, hub * .5, .2) }
}, p => woody(p).sway(.08), p => crowned(o.tint)(p).sway(.12)))
// #endregion

// #region bottletree
// A trunk that is a sack full of water, with a small crown. It stands alone, where others would dry out.
export const bottletree = asks('kit.bottletree', { height: 5, tint: 'straw' }, o => plant('bottletree', 4, o, bed => {
  const { rng } = bed, H = o.height, w = H * rng(.12, .17), bow = rng(-.12, .12) * H, turn = rng(TAU), steps = bed.pieces(8, 5), at = u => [bow * Math.sin(2.2 * u) * Math.sin(turn), .74 * H * u - .12, bow * Math.sin(2.2 * u) * Math.cos(turn)]
  bed.dye(o.tint).stem(Array.from({ length: steps + 1 }, (_, j) => at(j / steps)), u => w * (.62 + .55 * Math.sin(Math.PI * Math.min(1, u * 1.35 + .1)) ** 1.5 - .42 * u + .4 * Math.exp(-14 * u)) * (bed.level ? 1 : 1 + .03 * Math.sin(50 * u)), { sides: 9 })
  const top = at(.97), n = bed.count(8, 4); for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rng(-.3, .3), d = towards(a, rng(.3, 1.1)), l = H * rng(.14, .27), mid = add(add(top, d, l * .55), [0, -.02 * H, 0]), end = add(top, d, l); bed.dye(o.tint).stem([top, mid, end], u => H * (.02 - .014 * u))
    const m = [9, 6, 3, 2][bed.level]; for (let k = 0; k < m; k++) bed.dye(k % 3 === 1 ? 'flower' : k % 2 ? 'under' : 'moss').leaf(end, a + (k / m - .4) * 3.8, rng(.1, 1.2), H * rng(.12, .2) * (6 / m) ** .3, H * .06 * (6 / m) ** .5, { bend: 1.5, fold: .4, rows: 2 })
  }
}, p => p.marks('leaf').tint(o.tint).shade('stain').fade('lawn').sway(.2)))
// #endregion

// #region spire
// A tower of cups, each smaller than the one below it. It stands stiff in every wind.
export const spire = asks('kit.spire', { height: 4.5, rings: 9, tint: 'mint' }, o => plant('spire', 3, o, bed => {
  const { rng } = bed, H = o.height, n = bed.count(o.rings, 4), lean = [rng(-.07, .07), rng(-.07, .07)], at = u => [lean[0] * H * u, H * u, lean[1] * H * u]; bed.dye('stain').stem([[0, -.2, 0], at(.5), at(1)], u => H * (.028 - .02 * u), { sides: 4 })
  for (let i = 0; i < n; i++) { const u = .12 + .84 * i / (n - 1), w = H * mix(.17, .035, u) * rng(.85, 1.15) * (o.rings / n) ** .4; bed.dye(i % 3 === 1 ? 'petal' : i % 3 ? 'under' : o.tint).spun(at(u), bed.level > 1 ? [[w * .15, -.012 * H], [w, .045 * H], [w * .12, .012 * H]] : [[w * .15, -.012 * H], [w * .55, 0], [w * .86, .014 * H], [w, .045 * H], [w * .55, .03 * H], [w * .12, .012 * H]], { sides: 9, turn: i, wild: .22 }) }
  bed.dye('flower').spun(at(1), [[.012 * H, -.01 * H], [.03 * H, .02 * H], [0, .075 * H]], { sides: 5, along: [1, 1, 1] })
}, p => p.marks('leaf').tint(o.tint).shade('deep').fade('petal').sway(.15)))
// #endregion

// What another file needs to write plants of its own in the same way (growths.js).
export { Bed, plant, twofold, frond, towards, unit, cross, add, leafy, golden, TAU }
export const undergrown = { tussock, broadleaf, fernlet, bramble, blooms, oats, reedbed, thicket, fernpalm, mosscushion, litter, shingle, toadring, tubes, stump, fallenbranch, creeproot, climber, hangroot, vinespan, crag, crack, mossrock, umbrella, greattree, stilttree, bottletree, spire }
