// Organs: parts for things that grow by rules.
// A grammar draws a part as long as its piece, so each of these is one meter long. The piece decides the size,
// and most of them also follow its width and its bend. Outside a grammar they use the usual values of their options.
import { part, asks, random, ring, stateOf, cross, compose, noise, mix, clamp } from './core.js'
import { shape, blade, orb, turned } from './shapes.js'

const DEGREE = Math.PI / 180, TAU = 2 * Math.PI, GOLDEN = 137.508
const between = (a, b) => ({ rng }) => rng(a, b)
// Building triangles is slow, so pieces that are nearly alike share one surface. Values are rounded to steps, and wide pieces get finer steps.
const kept = new Map()
const once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key) }
const steps = (value, ratio) => ratio ** Math.round(Math.log(Math.max(1e-4, value)) / Math.log(ratio))
const nearBend = (bend, wide = 0) => { const s = wide > 1 ? .01 : wide > .6 ? 1 : wide > .3 ? 3 : 6; return Math.round(bend / s) * s }
// What a part reads from its piece. The turn and the small tilt make up for the rounded bend.
const NONE = { bend: 0, aim: 0, width: .1, end: .06, length: 1, grown: 1, level: 0 }
const follow = p => p.turn(({ piece }) => piece?.aim ?? 0).tilt(({ piece }) => piece ? (piece.bend - nearBend(piece.bend, piece.width)) / 2 : 0)
const joined = p => part.from({ ...stateOf(p), joined: true })            // no ink line where such a part goes on in the next piece
const swayOf = k => ({ piece }) => piece ? Math.min(1.4, k * piece.length ** 2 / Math.max(.01, piece.width)) : k

// The middle line of a piece that is one meter long: a stretch of a circle.
const arc = bend => { const a = bend * DEGREE; return u => { const t = a * u; return { p: Math.abs(a) < 1e-4 ? [0, u, 0] : [0, Math.sin(t) / a, (1 - Math.cos(t)) / a], d: [0, Math.cos(t), Math.sin(t)], x: [1, 0, 0] } } }

// #region loft
// A surface around a middle line. ring(u, a) says how far it is from the line in the direction a: [sideways, forwards].
// The two ends are closed by surfaces of their own, so that pieces that follow each other look like one.
function loft({ line, ring, rows, sides, dome = .5, streaks = 1, skirt = 0 }) {
  const first = skirt ? -1 : 0, s = { position: [], along: [], across: [], index: [], nets: [[0, rows - first + 1, sides, true]] }
  const put = (p, u, v) => { s.position.push(...p); s.along.push(u); s.across.push(v); return s.along.length - 1 }
  const spot = (u, a) => { const { p, d, x } = line(u), z = cross(x, d), [w, t] = ring(Math.max(0, u), a), k = u < 0 ? .985 : 1; return [0, 1, 2].map(i => p[i] + x[i] * w * k + z[i] * t * k) }
  const share = j => j < 0 ? -skirt : j / rows              // a skirt reaches back into the piece before, and hides the seam
  for (let j = first; j <= rows; j++) for (let i = 0; i < sides; i++) put(spot(share(j), i / sides * TAU), Math.max(0, share(j)), i / sides * streaks)
  for (let j = 0; j < rows - first; j++) for (let i = 0; i < sides; i++) { const a = j * sides + i, b = j * sides + (i + 1) % sides, c = a + sides, d = b + sides; s.index.push(a, c, b, b, c, d) }
  for (const u of [share(first), 1]) {
    const from = s.along.length, { p, d } = line(u), r = Math.hypot(...ring(Math.max(0, u), 0)), end = u > .5
    for (let i = 0; i < sides; i++) put(spot(u, i / sides * TAU), end ? 1 : 0, i / sides)
    const top = put(p.map((v, k) => v + d[k] * r * dome * (end ? 1 : -1)), end ? 1 : 0, .5)
    for (let i = 0; i < sides; i++) end ? s.index.push(from + i, top, from + (i + 1) % sides) : s.index.push(from + (i + 1) % sides, top, from + i)
  }
  return s
}
const lofted = (label, bend, o) => shape(label, () => loft({ line: arc(bend), ...o }), arc(bend))
// #endregion

// #region bunch
// Many copies of one surface, written into a single one. A tuft of forty leaves is then one copy, and quick to draw.
const bunch = (label, one, frames) => shape(label, () => {
  const m = one.mesh(), s = { position: [], along: [], across: [], index: [] }
  for (const f of frames) {
    const first = s.along.length
    for (let i = 0; i < m.along.length; i++) { const [x, y, z] = [m.position[3 * i], m.position[3 * i + 1], m.position[3 * i + 2]]; s.position.push(f[0] * x + f[4] * y + f[8] * z + f[12], f[1] * x + f[5] * y + f[9] * z + f[13], f[2] * x + f[6] * y + f[10] * z + f[14]); s.along.push(m.along[i]); s.across.push(m.across[i]) }
    for (const i of m.index) s.index.push(first + i)
  }
  return s
})
// #endregion
const at = (x, y, z, turn = 0, tilt = 0, size = 1, roll = 0) => compose([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], turn, tilt, roll, 0, 0, size)

// ---------------------------------------------------------------- what carries

// #region stem
// A stem bends like its piece and is as wide as the piece at both ends.
// Ridges and bumps follow the directions of the piece, so they run on from one piece to the next.
function stemShape({ bend, aim, width, end, length, level }, { ridges, depth, rough: bumps, twist, sides }) {
  const rough = width > .6 ? bumps : 0                      // nobody sees bumps on thin stems, and without them many stems share one surface
  const b = nearBend(bend, width), fine = width > .3, huge = width > 1, w = huge ? width / length : steps(width / length, fine ? 1.01 : 1.12), cuts = huge ? 1e5 : fine ? 100 : 10, e = clamp(Math.round(end / width * cuts) / cuts, .06, 1)
  const n = sides ?? (width > 1.2 ? Math.max(44, 8 * ridges) : width > .3 ? 20 : width > .07 ? 10 : 6), uneven = ridges || rough, rows = Math.max(2, Math.ceil(b / 8), fine && uneven ? Math.ceil(4 * length / width) : 0)
  const step = huge ? .01 : fine ? 2 : 6, back = uneven ? Math.round(aim / step) * step : 0, start = twist ? level : 0
  return once(['stem', b.toFixed(2), w.toFixed(5), e, n, rows, ridges, depth, rough, twist, back.toFixed(2), start].join(), () => lofted('stem', b, {
    rows: Math.min(30, rows), sides: n, skirt: .06 * w, streaks: Math.max(1, Math.round(3 * width / length)),
    ring: (u, a) => {
      const q = a - back * DEGREE, turn = twist * DEGREE * (start + u) * ridges
      const groove = ridges ? depth * (Math.abs(Math.cos(ridges * q / 2 + turn / 2)) ** .5 - .7 + .3 * Math.cos((2 * ridges + 1) * q + 2)) : 0
      const bump = rough ? rough * (noise(Math.cos(q) * 1.7 + 9, Math.sin(q) * 1.7 + u / w * .7 + 9) * 2 - 1) * Math.sin(Math.PI * clamp(u)) ** .5 : 0
      const r = w / 2 * (1 + (e - 1) * u) * (1 + groove + bump)
      return [r * Math.cos(a), r * Math.sin(a)]
    },
  }))
}
export const stem = asks('kit.stem', { ridges: 0, depth: .1, rough: 0, twist: 0, sides: null, plain: false }, ({ plain, ...how }) =>
  joined(follow(part('stem').shape(({ piece }) => stemShape(piece ?? NONE, how))))
    .marks(plain ? 'plain' : 'bark').tone('strokes').tint('wood').shade('stain').sway(swayOf(.02)))
// #endregion

// A plain stick with a ball where it starts. A grammar draws it for every name that has no part of its own, so that its skeleton shows.
export const twig = (tint = 'wood') => follow(part('twig').shape(({ piece }) => { const { bend, width, length } = piece ?? NONE; return stemShape({ ...NONE, bend, length, width: Math.min(width || length, .06 * length), end: .035 * length }, { ridges: 0, depth: 0, rough: 0, twist: 0, sides: 6 }) }))
  .tint(tint).tone('strokes').sway(swayOf(.004)).emit(part('joint').shape(once('joint', () => orb({ size: .11, detail: 1 }))).tint(tint).lift(-.055))

// ---------------------------------------------------------------- leaves

// A thick leaf that stores water: hollow in front, round behind, with a point.
export const paddle = asks('kit.paddle', { thick: .3, hollow: .3, width: .4 }, ({ thick, hollow, width }) => follow(part('paddle')
  .shape(({ piece }) => {
    const b = nearBend(piece?.bend ?? 0), w = steps(piece ? piece.width / piece.length : width, 1.12)
    return once(['paddle', b, w.toFixed(3), thick, hollow].join(), () => lofted('paddle', b, { rows: 14, sides: 14, dome: .2, ring: (u, a) => {
      const wide = w / 2 * (u < .55 ? mix(.42, 1, Math.sin(u / .55 * Math.PI / 2)) : Math.cos((u - .55) / .45 * Math.PI / 2) ** .75 + .02), t = wide * thick * 2, x = wide * Math.cos(a)
      return [x, t / 2 * Math.sin(a) - hollow * wide * (1 - (x / wide) ** 2)]
    } }))
  }).marks('skin').tone('strokes').tint('moss').shade('under').fade('mint')))

// A small leaf of twelve triangles, for surfaces that hold a hundred of them.
const sliver = (length, width, curl) => shape('sliver', () => {
  const s = { position: [], along: [], across: [], index: [] }, line = arc(curl)
  for (const [u, w] of [[0, .3], [.35, 1], [.72, .74], [1, .04]]) { const { p, d } = line(u); for (const v of [-1, 0, 1]) { s.position.push(v * w * width / 2, p[1] * length + (v ? -d[2] * width * .1 : 0), p[2] * length + (v ? d[1] * width * .1 : 0)); s.along.push(u); s.across.push(v / 2 + .5) } }
  for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const a = 3 * j + i; s.index.push(a, a + 3, a + 1, a + 1, a + 3, a + 4) }
  return s
})
// A cushion of leaves, for the crowns of large trees: as high as its piece is long, and as wide as the piece.
export const crown = asks('kit.crown', { leaves: 100, leaf: .15, curl: 70, wide: 3 }, ({ leaves, leaf, curl, wide }) => part('crown')
  .shape(({ piece, rng }) => {
    const v = rng.int(0, 3), w = piece ? steps(piece.width / piece.length, 1.15) : wide
    return once(['crown', leaves, leaf, curl, w.toFixed(3), v].join(), () => shape('crown', () => {
      const r = random('crown' + v), bump = (x, z) => .30 * (noise(x * 2.1 / w * 3 + v * 7 + 20, z * 2.1 / w * 3 + 20) - .5), top = (x, z) => { const q = Math.min(1, Math.hypot(x, z) / (w / 2)); return .82 * Math.sqrt(Math.max(0, 1 - q * q)) * (1 + bump(x, z)) + .10 * (1 - q) }
      const spots = Array.from({ length: leaves }, (_, k) => { const q = Math.sqrt((k + .5) / leaves) * 1.02, t = k * GOLDEN + r(-20, 20), x = q * w / 2 * Math.sin(t * DEGREE), z = q * w / 2 * Math.cos(t * DEGREE); return at(x, q > 1 ? 0 : top(x, z) - .05, z, t + r(-30, 30), 20 + 92 * q * r(.8, 1.1), w * leaf * r(.7, 1.3)) })
      const m = bunch('leaves', sliver(1, .42, curl), spots).mesh(), core = lofted('core', 0, { rows: 5, sides: 14, dome: 0, ring: (u, a) => { const q = Math.sin(Math.PI * (.02 + .5 * (1 - u) ** .8)) * w / 2 * .93; return [q * Math.cos(a), q * Math.sin(a)] } }).mesh()
      const p = [...core.position]; for (let i = 0; i < p.length; i += 3) p[i + 1] = p[i + 1] < 1e-3 ? .10 * Math.hypot(p[i], p[i + 2]) / w : top(p[i], p[i + 2]) * .86
      const n = m.along.length
      return { position: [...m.position, ...p], along: [...m.along, ...core.along.map(() => 0)], across: [...m.across, ...core.across.map(() => .1)], index: [...m.index, ...Array.from(core.index, i => i + n)] }
    }))
  }).marks('leaf').tint('turf').shade('deep').fade('moss').sway(.4))

// A feather: a rib with leaflets on both sides, in one surface. It bends like its piece.
export const plume = asks('kit.plume', { leaflets: 11, width: .5, tilt: 62 }, ({ leaflets, width, tilt }) => follow(part('plume')
  .shape(({ piece }) => {
    const b = nearBend(piece?.bend ?? 30), w = steps(piece ? piece.width / piece.length : width, 1.12)
    return once(['plume', b, w.toFixed(3), leaflets, tilt].join(), () => {
      const line = arc(b), leaf = sliver(1, .26, 28), rib = lofted('rib', b, { rows: 5, sides: 3, ring: (u, a) => [.011 * (1.2 - u) * Math.cos(a), .011 * (1.2 - u) * Math.sin(a)] })
      const spots = Array.from({ length: 2 * leaflets }, (_, k) => { const u = .1 + .9 * Math.floor(k / 2) / (leaflets - 1), side = k % 2 ? 1 : -1, { p, d, x } = line(u), long = w * (.12 + Math.sin(Math.PI * (.12 + .86 * u)) ** .8) / 2 * 1.1; return compose([...x, 0, ...d, 0, ...cross(x, d), 0, ...p, 1], 90 * side, tilt, 0, 0, 0, long) })
      const a = bunch('leaflets', leaf, spots), r = rib
      return shape('plume', () => { const m = a.mesh(), q = r.mesh(), n = m.along.length; return { position: [...m.position, ...q.position], along: [...m.along, ...q.along], across: [...m.across, ...q.across], index: [...m.index, ...Array.from(q.index, i => i + n)] } }, line)
    })
  }).marks('leaf').tint('moss').shade('under').fade('mint').sway(.6)))

// Threads that hang from something old.
export const beard = asks('kit.beard', { threads: 16 }, ({ threads }) => part('beard')
  .shape(({ rng }) => { const v = rng.int(0, 3); return once(['beard', threads, v].join(), () => {
    const r = random('beard' + v), thread = lofted('thread', 14, { rows: 5, sides: 3, ring: (u, a) => [.012 * (1.15 - u) * Math.cos(a), .012 * (1.15 - u) * Math.sin(a)] })
    return bunch('beard', thread, Array.from({ length: threads }, () => at(r(-.12, .12), 0, r(-.04, .04), r(360), r(-3, 3), [1, r(.35, 1), 1])))
  }) }).tint('mint').shade('under').fade('foam').tone('black').sway(1.4))

// ---------------------------------------------------------------- buds, blossoms, fruit

const petal = (long, wide, curl, belly) => blade({ length: long, width: wide, curl, belly, fold: .18 }).steps(6)
// Rings of petals around a heart. They are closed on the day the piece is born, and open while it grows.
export const blossom = asks('kit.blossom', { petals: 8, rings: 2, open: 72, wide: .5, curl: .5, heart: true }, ({ petals, rings, open, wide, curl, heart }) => {
  const opened = from => ({ piece, i, k }) => (piece?.grown ?? 1) * from + 4
  let flower = part('blossom')
  for (let r = 0; r < rings; r++) {
    const share = 1 - r / rings * .42, tilt = open * (1 - r / rings * .5)
    flower = flower.emit(part('petal').shape(petal(share, wide * share, curl, .62)).marks('leaf').tone('white').tint(r % 2 ? 'petal' : 'flower').fade(r % 2 ? 'light' : 'petal').shade('red').tilt(opened(tilt)).turn(r * 180 / petals), ring(petals, { radius: .04 }))
  }
  return heart ? flower.emit(part('heart').shape(once('heart', () => turned([[.05, 0], [.13, .04], [.15, .14], [.08, .22], [0, .23]]).sides(12).steps(8))).tint('light').fade('sun').shade('flower').glow(.7)) : flower
})

// A light at the end of a stem.
export const bulb = asks('kit.bulb', { glow: 1, ribs: 7 }, ({ glow, ribs }) => part('bulb')
  .shape(once('bulb' + ribs, () => turned([[.03, 0], [.12, .06], [.30, .30], [.33, .52], [.22, .78], [.07, .94], [0, 1]]).ridges(ribs, .06).sides(ribs * 2).steps(10))).tint('flower').fade('light').shade('red').glow(glow))

// A bell that hangs open, with a light inside. Its piece should point down.
export const bell = asks('kit.bell', { mouth: .42, ribs: 9 }, ({ mouth, ribs }) => part('bell')
  .shape(once(['bell', mouth, ribs].join(), () => turned([[.02, 0], [.10, .05], [.19, .28], [.24, .55], [mouth, .96], [mouth * .92, .93], [.17, .56], [.10, .3], [0, .24]]).ridges(ribs, .07).sides(ribs * 3).steps(16))).marks('skin').tone('strokes').tint('flower').shade('wine').fade('petal').sway(.5)
  .emit(part('clapper').shape(once('clapper', () => orb({ size: .2, detail: 1 }))).tint('light').fade('sun').glow(1).lift(.62)))

// A sac filled with something lighter than air.
export const bladder = asks('kit.bladder', { ribs: 8, fat: 1 }, ({ ribs, fat }) => part('bladder')
  .shape(({ piece }) => { const w = piece ? steps(piece.width / piece.length, 1.12) : .62; return once(['bladder', w.toFixed(3), ribs, fat].join(), () => lofted('bladder', 0, { rows: 14, sides: ribs * 3, dome: .8, ring: (u, a) => {
    const r = w / 2 * fat * (.09 + .91 * Math.sin(Math.PI * clamp(u * 1.04 - .02, 0, 1) ** 1.35) ** .72) * (1 - .10 * Math.abs(Math.sin(ribs * a / 2)) ** .5 * Math.sin(Math.PI * u))
    return [r * Math.cos(a), r * Math.sin(a)]
  } })) }).marks('film').tint('petal').shade('water').fade('foam').sway(.4)
  .emit(part('spout').shape(once('spout', () => turned([[.05, 0], [.035, .06], [.07, .12], [.05, .11], [0, .09]]).sides(10))).tint('flower').shade('wine').fade('light').lift(.98)))

// A ball of threads, each with a light at its end.
export const puff = asks('kit.puff', { threads: 90, glow: .9 }, ({ threads, glow }) => {
  const way = k => { const y = 1 - 2 * (k + .5) / threads; return { turn: k * GOLDEN, tilt: Math.acos(y) / DEGREE } }
  const thread = once('puffthread', () => lofted('thread', 0, { rows: 1, sides: 3, ring: (u, a) => [.006 * Math.cos(a), .006 * Math.sin(a)] })), dot = once('puffdot', () => orb({ size: .055, detail: 0 }))
  return part('puff')
    .shape(once('puff' + threads, () => bunch('puff', thread, Array.from({ length: threads }, (_, k) => at(0, .5, 0, way(k).turn, way(k).tilt, [1, .47, 1]))))).tint('light').shade('petal').fade('foam').tone('white').glow(.55).sway(.5)
    .emit(part('lights').shape(once('puffs' + threads, () => bunch('lights', dot, Array.from({ length: threads }, (_, k) => { const { turn, tilt } = way(k), s = Math.sin(tilt * DEGREE); return at(.47 * s * Math.sin(turn * DEGREE), .5 + .47 * Math.cos(tilt * DEGREE) - .027, .47 * s * Math.cos(turn * DEGREE)) })))).tint('light').fade('sun').glow(glow))
    .emit(part('core').shape(once('puffcore', () => orb({ size: .16, bumps: .2, detail: 2 }))).tint('flower').shade('wine').fade('petal').lift(.42))
})

// A jug with a lid. Something small may have fallen in.
export const jug = asks('kit.jug', { ribs: 6 }, ({ ribs }) => part('jug')
  .shape(once('jug' + ribs, () => turned([[.03, 0], [.13, .06], [.25, .26], [.27, .46], [.19, .70], [.21, .84], [.27, .90], [.25, .885], [.16, .82], [.14, .68], [.20, .46], [0, .40]]).ridges(ribs, .05).sides(ribs * 3).steps(22))).marks('agate').grain(.8).tint('moss').shade('wine').fade('flower')
  .emit(part('lid').shape(once('jugalid', () => blade({ length: .5, width: .46, curl: .9, belly: .55, fold: .1 }).steps(7))).marks('leaf').tint('flower').fade('petal').shade('wine').push(-.24).lift(.86).tilt(34)))

// A thorn that points a little back.
export const thorn = asks('kit.thorn', { wide: .16 }, ({ wide }) => part('thorn')
  .shape(once('thorn' + wide, () => lofted('thorn', 24, { rows: 3, sides: 5, ring: (u, a) => { const r = wide * (1 - u) ** 1.3 + .004; return [r * Math.cos(a), r * Math.sin(a)] } })))
  .tint('straw').shade('stain').fade('light').tone('black'))
