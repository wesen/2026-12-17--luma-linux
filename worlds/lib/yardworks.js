// The machines of the Rust Garden. Once they had one task between them: to catch the drift before the wind had it. Each of them did one step of it, and nobody has told them to stop.
// Every machine is a part that cast() can pour into one surface. It stands on the ground at height 0, and its front looks along z. What moves on it is a part of its own.
import { part, asks, random, aloft, noise, live, over } from './core.js'
import { shape, Sheet, tube, turned, orb, stone } from './shapes.js'
import { lathe, box, bars, weld, band, bolts, lattice } from './forge.js'
import * as kit from './kit.js'
import { blend } from './palettes.js'
import { cast } from './cast.js'
import { sound } from './sound.js'
import { struck, engine, drum } from './voices.js'
import { lerp, hold, soft, TAU } from './earth.js'

// ---------------------------------------------------------------- what all of them are made of

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), unit = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l] }, mid = (a, b, t = .5) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
const here = aloft([[0, 0, 0]])
// Three materials. Iron is dark and carries, plates are pale and rusty, and paint is what is left of a warm orange.
const iron = (name, tint = blend('ridge', 'bark', .55)) => part(name).marks('iron').tint(tint).shade('ink').fade(blend('ridge', 'bark', .3)).wear(.55).tone('black')
const plated = (name, tint = blend('slate', 'stain', .5)) => part(name).marks('metal').tint(tint).shade('bark').fade(blend('slate', 'stain', .25)).wear(.72)
const PAINT = blend('flower', 'stain', .3)
const poured = (name, made, triangles) => part(name).shape(cast(made, { triangles }))          // everything of a part as one surface, for one order

// #region rods
// Many thin rods as one surface: [from, to, how thick at the beginning, and at the end]. Their ends are open, because each of them is stuck in another one.
export const rods = asks('rods', { thick: .05, sides: 4 }, (list, { thick, sides }) => shape('rods', () => {
  const s = new Sheet()
  for (const [a, b, r = thick, q = r] of list) {
    const d = unit(sub(b, a)), x = unit(cross(Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], d)), y = cross(d, x), first = s.along.length
    for (const [p, w, u] of [[a, r, 0], [b, q, 1]]) for (let i = 0; i < sides; i++) { const t = (i + .5) / sides * TAU; s.vertex(add(add(p, x, w * Math.cos(t)), y, w * Math.sin(t)), u, i / sides) }
    s.weave(first, 2, sides, true)
  }
  return s
}))
// #endregion

// #region girder
// A beam of thin rods between two points, thicker in the middle than at its ends: three long rods, and a zigzag between them. wide(u) is how far they stand from the axis.
const girder = (a, b, { wide = u => .16 + .34 * Math.sin(Math.PI * u) ** .8, bays = 12, thick = .075, web = .04, turn = 0 } = {}) => {
  const d = unit(sub(b, a)), x = unit(cross(Math.abs(d[1]) > .95 ? [1, 0, 0] : [0, 1, 0], d)), y = cross(d, x), at = (q, u) => { const r = wide(u), t = (q / 3) * TAU + turn; return add(add(mid(a, b, u), x, r * Math.cos(t)), y, r * Math.sin(t)) }
  const posts = [], webs = []; for (let q = 0; q < 3; q++) for (let j = 0; j < bays; j++) { posts.push([at(q, j / bays), at(q, (j + 1) / bays), thick]); const k = (q + j) % 2; webs.push([at(q + k, j / bays), at(q + 1 - k, (j + 1) / bays), web]) }
  return { posts, webs }
}
// #endregion

// ---------------------------------------------------------------- the avenue of nets

// #region netting
// A net between any points. at(i, j) is the knot where thread i of one direction meets thread j of the other, and cells lists the meshes that are still there, as [i, j].
//   full: how many of them hold a skin of dried drift, specks: how many dry specks hang in it, loose: how long the torn threads are, in meters
const SKINS = [['straw', 'flower'], ['petal', 'straw'], ['flower', 'red']]
const netting = ({ at, cells, thick = .034, tint = 'bark', full = .5, specks = 40, loose = 1, seed = 1, sway = .05 }) => {
  const rng = random('net' + seed), there = new Set(cells.map(([i, j]) => (i + 1) * 256 + j + 1)), has = (i, j) => there.has((i + 1) * 256 + j + 1), knots = new Map(), knot = (i, j) => { const k = i * 256 + j; if (!knots.has(k)) knots.set(k, at(i, j)); return knots.get(k) }, cords = [], ends = [], skins = [], glints = []
  const done = new Set(), cord = (i, j, k, l) => { const key = `${i},${j},${k}`; if (!done.has(key)) { done.add(key); cords.push([knot(i, j), knot(k, l)]) } }
  const cornered = new Map(); for (const [i, j] of cells) { cord(i, j, i + 1, j); cord(i, j + 1, i + 1, j + 1); cord(i, j, i, j + 1); cord(i + 1, j, i + 1, j + 1); for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const k = (i + p) * 256 + j + q; cornered.set(k, (cornered.get(k) ?? 0) + 1) } }
  if (loose) for (const [k, n] of cornered) if (n === 1 && rng() < .5) { const p = knot(k >> 8, k & 255), l = loose * rng(.5, 1.7); ends.push([p, add(p, [rng(-.12, .12), -l * .5, rng(-.2, .1)]), add(p, [rng(-.3, .3), -l, rng(-.4, .1)])]) }
  for (const [i, j] of cells) { const [a, b, c, d] = [knot(i, j), knot(i + 1, j), knot(i + 1, j + 1), knot(i, j + 1)], m = mid(mid(a, c), mid(b, d)); if (rng() < full * (.5 + noise(i * .6 + 9 + seed, j * .6))) skins.push([a, b, c, d].map(p => mid(p, m, .06)).concat([add(m, [0, -.05, .09])])); if (rng() < specks / cells.length) glints.push(mid(mid(a, b, rng()), mid(d, c, rng()), rng())) }
  const skin = kind => shape('skins', () => { const s = new Sheet(); skins.forEach((p, q) => { if (q % 3 !== kind) return; const first = s.along.length; p.forEach((v, k) => k < 4 ? s.vertex(v, k > 1 ? .9 : .1, k % 3 ? .9 : .1) : s.vertex(v, .5, .5)); for (let k = 0; k < 4; k++) s.index.push(first + k, first + (k + 1) % 4, first + 4) }); return s })
  return made => {
    made = made.emit(part('cord').marks('bark').tone('black').tint(tint).shade('ink').sway(sway).shape(rods(cords, { thick, sides: 3 })), here); void has
    if (ends.length) made = made.emit(part('loose').marks('bark').tint(tint).shade('ink').sway(.35).shape(weld(...ends.map(p => tube(p, thick).sides(3).steps(3)))), here)
    SKINS.forEach(([tint, shade], k) => { if (skins.length > k) made = made.emit(part('skin' + k).marks('veil').tint(tint).shade(shade).fade(tint).grain(.5).tone('white').sway(sway).shape(skin(k)), here) })
    return glints.length ? made.emit(part('speck').tint('light').fade('light').shade('straw').glow(.75).shape(({ i }) => FLAKES[i % FLAKES.length]).turn(({ i }) => 67 * i), aloft(glints)) : made
  }
}
// A dry speck: two small pyramids, foot to foot.
const FLAKES = [.07, .10, .055, .125].map((r, k) => lathe([[0, -r * 1.2], [r, 0], [0, r * 1.3]], { sides: 4 + k % 2, edge: 0 }).facets())
// #endregion

// #region catcher
// A long yard leans over the way, a shorter prop holds it, and the net hangs between the two. A stone on a rope pulls at the upper end of the yard: it kept the net up. Where the rope has snapped, the stone lies in the grass.
// What flew against the net stuck, dried, and closed many of its meshes with a skin like amber.
//   high   the upper end of the yard, in meters. The two cross at .7 of it, and stand .67 times as far apart
//   built  'girder', 'stayed' or 'trunk': three ages of one idea. The oldest ones are trunks that somebody has tied together
//   mesh   so many meshes from the crossing down to the ground
//   hem    how far down the net reaches, as a share of the way to the ground
//   torn   how much of the net is gone, and full: how many of its meshes hold a skin, both from 0 to 1
//   belly  how far the wind has pushed it out, in meters. pitch: how far the whole thing leans forwards, in degrees
//   stone  how high the stone hangs, in meters, or 0: it has fallen
//   vines  how far the creepers have come: 1 after 160 years, and 0 on the first day
const YARD = .40, PROP = .27, CROSS = [.10, .70]
export const catcher = asks('catcher', { high: 16, built: 'girder', mesh: 15, hem: .62, torn: .25, full: .5, belly: 1.6, pitch: 0, stone: 4, specks: 60, vines: 1, seed: 1 }, ({ high, built, mesh: n, hem, torn, full, belly, pitch, stone: hung, specks, vines, seed }) => {
  const rng = random('catcher' + seed), lean = y => Math.tan(pitch / 360 * TAU) * y, at_ = (x, y, z = 0) => [x * high, y * high, z + lean(y * high)], left = at_(-YARD, 0), right = at_(PROP, 0), top = at_(...CROSS), tip = add(left, sub(top, left), 1 / CROSS[1])
  const old = built === 'trunk', off = old ? .26 : .36, yard = [add(left, [0, -.3, off]), add(tip, [0, 0, off])], prop = [add(right, [0, -.3, -off]), add(mid(right, top, 1.05), [0, 0, -off])], spars = [yard, prop]
  // A place in the net: a counts along the yard and b along the prop, from the crossing downwards. Both together are 1 at the ground.
  const bent = (a, b) => { const s = a + b, r = s ? b / s : .5, k = 4 * r * (1 - r), slack = s * k; return add(add(add(top, sub(left, top), a), sub(right, top), b), [0, -.35 * slack * soft(.2, .8, s), belly * slack * soft(0, .7, s)]) }
  const edge = r => hem * (1 - .08 * Math.sin(Math.PI * r)) + .06 * (noise(r * 5 + seed * 3.1, 2) - .5), gone = (i, j) => { const s = (i + j + 1) / n, r = (j + .5) / (i + j + 1); return s > edge(r) || s < .1 || noise(i * .42 + seed * 7.7, j * .42 + 3) < torn * (.55 + .75 * s) }
  const cells = []; for (let i = 0; i < n; i++) for (let j = 0; i + j < n; j++) if (!gone(i, j)) cells.push([i, j])
  const wood = name => part(name).marks('bark').tint(blend('stain', 'bark', .5)).shade('ink').fade('stain'), thick = old ? .05 : .034
  let made = part('catcher')
  if (built === 'girder') { const g = [girder(...yard, { bays: Math.round(high * .9), wide: u => .17 + .46 * Math.sin(Math.PI * hold(u * .96 + .02)) ** .7, thick: .095, web: .05 }), girder(...prop, { bays: Math.round(high * .6), wide: u => .15 + .26 * Math.sin(Math.PI * u) ** .7, thick: .08, web: .042 })]; made = made.emit(iron('chord').shape(rods(g.flatMap(q => q.posts), { sides: 5 })), here).emit(iron('web').shape(rods(g.flatMap(q => q.webs))), here) }
  else if (built === 'stayed') {
    const stays = spars.flatMap(([a, b], k) => { const out = [k ? 1 : -1, .45, 0], q = [.3, .62].map(u => mid(a, b, u)), o = q.map(p => add(p, unit(out), k ? .6 : 1.05)); return [[a, o[0]], [o[0], o[1]], [o[1], b], [q[0], o[0], .05], [q[1], o[1], .05]] })
    made = made.emit(iron('spar', blend('ridge', 'stain', .45)).shape(weld(...spars.map(([a, b], k) => tube([a, mid(a, b), b], u => (k ? .11 : .14) + .13 * Math.sin(Math.PI * u)).sides(8).steps(8)))), here).emit(iron('stay').shape(rods(stays, { thick: .034 })), here)
      .emit(plated('sleeve', PAINT).shape(weld(...spars.flatMap(([a, b], k) => (k ? [.4] : [.18, .46, .82]).map(u => { const p = mid(a, b, u), d = unit(sub(b, a)); return tube([add(p, d, -.45), add(p, d, .45)], .31).sides(8).steps(1) })))), here)
  } else {
    const bow = ([a, b], k) => { const p = mid(a, b, .45); return [add(a, [0, -.4, 0]), mid(a, p, .5), add(p, [(k ? .3 : -.35), 0, .15]), mid(p, b, .55), b] }
    made = made.emit(wood('trunk').shape(weld(...spars.map((q, k) => tube(bow(q, k), u => (k ? .24 : .32) - .19 * u).rough(.12, .7).sides(8).steps(14)))), here)
      .emit(wood('stub').shape(rods(spars.flatMap(([a, b], k) => [.34, .52, .71].map(u => { const p = mid(a, b, u); return [p, add(p, [(k ? 1 : -1) * rng(.4, .9), rng(.2, .7), rng(-.4, .4)]), .09, .03] })))), here)
  }
  // Where the two cross, a rope is wound around them, or there is a collar.
  made = old ? made.emit(part('lashing').marks('bark').tint('wood').shade('stain').shape(weld(...[0, 1, 2, 3, 4].map(k => tube(u => { const a = u * TAU; return [top[0] + .44 * Math.cos(a), top[1] - .5 + .22 * k + .18 * Math.sin(a + k), top[2] + .56 * Math.sin(a)] }, .07).sides(4).steps(12)))), here)
    : made.emit(iron('collar').shape(weld([lathe([[0, -.66], [.46, -.66], [.46, .66], [0, .66]], { sides: 10 }), { at: top, tilt: 90 }])), here)
  // The stone, and the wheel at the end of the yard over which its rope ran.
  const wheel = add(tip, [.1, -.35, off]), drop = hung > 0 ? hung + 1.5 : high * rng(.45, .6), down = [wheel[0] + .3, drop, wheel[2]]
  if (!old) made = made.emit(iron('wheel').shape(weld([lathe([[0, -.1], [.42, -.1], [.32, 0], [.42, .1], [0, .1]], { sides: 14, edge: .02 }), { at: wheel, tilt: 90 }])), here)
  made = made.emit(part('rope').marks('bark').tone('black').tint('bark').shade('ink').sway(hung > 0 ? 0 : .5).shape(hung > 0 ? tube([add(wheel, [.3, 0, 0]), down], .05).sides(4).steps(2) : tube([add(wheel, [.3, 0, 0]), add(down, [.05, 1.2, 0]), add(down, [-.15, .4, .2]), down], .05).sides(4).steps(8)), here)
  if (hung > 0) made = made.emit(weight({ size: high / 13, seed }), aloft([[down[0], hung, down[2], 40 * seed]]))
  // The hem hangs free, and what is left of the net hangs from both spars.
  const hang = [bent(edge(0), 0), ...[.2, .4, .6, .8].map(r => { const s = edge(r) + .02; return add(bent(s * (1 - r), s * r), [0, -.12, 0]) }), bent(0, edge(1))]
  made = made.emit(part('hem').marks('bark').tone('black').tint('bark').shade('ink').sway(.05).shape(tube(hang, .05).sides(4).steps(14)), here)
  if (vines > 0) made = made.emit(creep([[mid(...yard, .02), mid(...yard, Math.min(.62, .09 + .17 * vines))], [mid(...prop, .02), mid(...prop, Math.min(.7, .06 + .2 * vines))]], { leaves: 5 + 2.5 * vines, strands: 9 * vines, long: 1.1 + .35 * vines, size: high / 42, wide: .42, seed: 80 + seed }), here)
  return netting({ at: (i, j) => bent(i / n, j / n), cells, thick, tint: old ? blend('stain', 'bark', .35) : 'bark', full, specks, loose: high / 14, seed })(made)
})
// #endregion

// #region fallen
// One of them has come down. It lies across the dock, from the terrace (high, at -z) to the floor of the yard (low, at z), and its net hangs from it like a curtain that somebody has pulled aside. long: how far it reaches, drop: how much lower its far end lies.
export const fallen = asks('fallen', { long: 17, drop: 3.2, seed: 1 }, ({ long, drop, seed }) => {
  const L = long / 2, y = z => -drop * (z / long + .5), a = [[-.4, y(-L) + .3, -L], [.5, y(L) + .3, L]], b = [[2.9, y(-L + 1) + 1.6, -L + 1], [-2.2, y(L - 2.4) + .9, L - 2.4]], g = [girder(...a, { bays: 15, wide: u => .2 + .42 * Math.sin(Math.PI * u) ** .7, thick: .095, web: .05 }), girder(...b, { bays: 12, wide: u => .16 + .26 * Math.sin(Math.PI * u) ** .7, thick: .08, web: .042 })]
  // The net is held by the beam, and hangs down on one side. It is short in the middle, where one goes through.
  const n = 17, m = 7, at = (i, j) => { const u = .06 + .84 * i / n, p = mid(...a, u), open = 1 - .62 * soft(.30, .16, Math.abs(u - .5)), k = j / m; return add(p, [-.4 - .5 * Math.sin(k * 2.2) - .25 * Math.sin(u * 19) * k, -.2 - 4.4 * k * open, .25 * Math.sin(k * 3 + u * 11)]) }, cells = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if (noise(i * .5 + 4 * seed, j * .5 + 2) > .28 + .16 * j / m) cells.push([i, j])
  let made = part('fallen').emit(iron('chord').shape(rods(g.flatMap(q => q.posts), { sides: 5 })), here).emit(iron('web').shape(rods(g.flatMap(q => q.webs))), here)
  made = netting({ at, cells, full: .75, specks: 40, loose: .8, seed: 30 + seed, sway: .12 })(made)
  return made.emit(creep([[mid(...a, .02), mid(...a, .4)], [mid(...a, .55), mid(...a, .98)], [mid(...b, .1), mid(...b, .9)]], { leaves: 9, strands: 15, long: 2, wide: .5, size: .4, seed: 40 + seed }), here)
})
// #endregion

// #region handnet
// The first one of all: a hoop on two sticks, as high as whoever made it. Its net is whole.
export const handnet = asks('handnet', { seed: 1 }, ({ seed }) => { const n = 9, R = .62, at = (i, j) => { const x = (i / n * 2 - 1), y = (j / n * 2 - 1), r = Math.min(1, Math.hypot(x, y)); return [x * R, 1.55 + y * R, -.05 + .42 * (1 - r * r)] }, cells = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (Math.hypot((i + .5) / n * 2 - 1, (j + .5) / n * 2 - 1) < .98) cells.push([i, j])
  return netting({ at, cells, thick: .009, full: 1, specks: 26, loose: 0, seed: 50 + seed, sway: .02 })(part('handnet').emit(part('stick').marks('bark').tint('wood').shade('bark').shape(weld(tube([[-.05, -.3, 0], [.02, .6, .02], [0, 1, 0]], .035).sides(6).steps(6), tube(u => { const a = u * TAU; return [R * 1.02 * Math.sin(a), 1.55 - R * 1.02 * Math.cos(a), 0] }, .024).sides(5).steps(26), tube([[.3, -.3, -.55], [.1, .5, -.2], [.02, .92, 0]], .028).sides(5).steps(4))), here)) })
// #endregion

// #region footing
// What a spar stands on: a block that was poured where it lies, with an iron shoe on it. And what holds a cable: a larger block with a ring.
export const footing = asks('footing', { size: 1 }, ({ size }) => part('footing').size(size).emit(part('block').marks('stone').tint('stone').shade('slate').shape(lathe([[0, -.7], [.95, -.7], [.88, .22], [.66, .4], [0, .4]], { sides: 6, edge: .05 }).facets()), here).emit(iron('shoe').shape(weld(lathe([[0, .3], [.42, .3], [.36, .62], [.2, .7], [0, .7]], { sides: 8 }), bolts({ n: 6, radius: .52, size: .07, high: .1, at: .4 }))), here))
export const anchorblock = asks('anchorblock', { size: 1 }, ({ size }) => part('anchorblock').size(size).emit(part('block').marks('stone').tint('stone').shade('slate').shape(box({ width: 2.1, height: 2, depth: 1.7, edge: .12, taper: .18 })).lift(-1.2), here).emit(iron('eye').shape(weld([band(.28, .08, { sides: 6 }), { at: [0, 1, 0], tilt: 90 }], [box({ width: .8, height: .12, depth: .8 }), { at: [0, .72, 0] }])), here))
// One of them has been dragged out of its hole. It lies on its edge, its ring points to what has pulled at it, along z, and earth still sticks to it.
export const PULLED = { tilt: 52, ring: [0, 1.36, .95] }          // where its ring is, in meters from the place where it lies
export const pulled = asks('pulled', {}, () => part('pulled').emit(anchorblock().tilt(PULLED.tilt).lift(.62), here).emit(part('clod').marks('bark').tint(blend('bark', 'stain', .4)).shade('ink').fade('stain').shape(shape('clod', () => {
  // Earth that still sticks to its lower side: a cap of clods, thick in the middle, and thin at its edge.
  const s = new Sheet(), n = 14, a = PULLED.tilt / 360 * TAU, c = Math.cos(a), q = Math.sin(a), at = (x, y, z) => [x, y * c - z * q + .62, y * q + z * c]; for (const [r, deep] of [[1.12, .0], [1.06, .24], [.72, .5], [.3, .62], [0, .6]]) for (let i = 0; i < n; i++) { const t = i / n * TAU, k = r * (1 + .22 * (noise(Math.sin(t) * 2 + 4, Math.cos(t) * 2 + r * 3) - .5)), x = Math.sin(t), z = Math.cos(t), square = 1 / Math.max(Math.abs(x), Math.abs(z)); s.vertex(at(k * x * Math.min(square, 1.2), -1.2 - deep * (.7 + .6 * noise(x * 3 + r * 5, z * 3)), .82 * k * z * Math.min(square, 1.2)), r, i / n) } s.weave(0, 5, n, true); s.index.reverse(); return s
}).facets()), here)
  .emit(part('root').marks('bark').tint('stain').shade('bark').shape(weld(...[-.7, -.2, .35, .8].map((x, i) => tube([[x, .35 + .1 * (i % 2), -1.15], [x * 1.25, .75 - .25 * (i % 3), -1.75], [x * 1.6, .2 + .2 * (i % 2), -2.2 + .2 * i]], u => .055 * (1 - .8 * u)).sides(4).steps(6)))), here))
// #endregion

// #region weight
// The stones that keep the nets up, and that the crane still lifts: thick round slices with three notches in their rim, so that a claw with three fingers can hold them, and an iron ring on top. Its lower side lies at height 0.
export const weight = asks('weight', { size: 1, seed: 1 }, ({ size, seed }) => part('weight').size(size)
  .emit(part('slice').marks('stone').tint('stone').shade('slate').fade('haze').shape(shape('slice', () => {
    const s = new Sheet(), rng = random('weight' + seed), n = 30, notch = a => { const q = Math.abs(((a / TAU * 3) % 1) - .5); return 1 - .30 * soft(.16, .07, q) }, chip = Array.from({ length: n }, () => 1 - .06 * rng() ** 2)
    const rings = [[.0, 0], [.86, 0], [1, .12], [1.02, .55], [.98, .92], [.84, 1.04], [.34, 1.04], [0, 1.04]]; rings.forEach(([r, y], j) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, k = r > .5 ? notch(a) * chip[i] : 1; s.vertex([r * k * Math.sin(a), y, r * k * Math.cos(a)], j / 7, i / n) } })
    s.weave(0, rings.length, n, true); s.index.reverse(); return s
  }).facets()), here)
  .emit(iron('eye').shape(weld(lathe([[0, 1.02], [.3, 1.02], [.3, 1.1], [0, 1.1]], { sides: 10 }), [band(.2, .06, { sides: 6 }), { at: [0, 1.28, 0], tilt: 90 }])), here))
// #endregion

// ---------------------------------------------------------------- what grows on them

// #region creep
// Red creepers along lines: leaves close to each line, and strands that hang down from it. Nothing else on the island has this red.
//   leaves   so many on a meter. strands: so many hanging ones on ten meters, long: how far they hang down, in meters
export const creep = asks('creep', { leaves: 7, size: .34, wide: .28, strands: 5, long: 1.6, tint: 'red', seed: 1 }, (lines, { leaves, size, wide, strands, long, tint, seed }) => part('creep').marks('leaf').tint(tint).shade('wine').fade('flower').sway(.25).shape(shape('creep', () => {
  const s = new Sheet(), rng = random('creep' + seed)
  // A leaf: a foot, two shoulders and a tip, folded a little along its middle.
  const leaf = (p, turn, rise, l) => { const d = [Math.sin(turn) * Math.cos(rise), Math.sin(rise), Math.cos(turn) * Math.cos(rise)], x = [Math.cos(turn), 0, -Math.sin(turn)], up = cross(d, x), first = s.along.length; s.vertex(p, 0, .5); for (const q of [-1, 1]) s.vertex(add(add(add(p, d, .42 * l), x, .36 * l * q), up, .1 * l), .45, .5 + .5 * q); s.vertex(add(p, d, l), 1, .5); s.index.push(first, first + 2, first + 1, first + 1, first + 2, first + 3) }
  const stem = (a, b, w) => { const x = unit(cross([0, 1, 0], sub(b, a).map((v, k) => v + (k ? 0 : 1e-3)))), first = s.along.length; for (const [p, u] of [[a, .1], [b, .2]]) for (const q of [-1, 1]) s.vertex(add(p, x, w * q), u, .5 + .4 * q); s.index.push(first, first + 1, first + 2, first + 1, first + 3, first + 2) }
  for (const line of lines) for (let k = 1; k < line.length; k++) {
    const a = line[k - 1], b = line[k], l = far(a, b), n = l * leaves; for (let i = rng(); i < n; i++) { const p = mid(a, b, i / n), t = rng(TAU); leaf([p[0] + wide * Math.sin(t) * rng(.4, 1), p[1] + wide * rng(-.5, 1), p[2] + wide * Math.cos(t) * rng(.4, 1)], t, rng(-.7, .3), size * rng(.7, 1.3)) }
    for (let i = rng(1.4); i < l * strands / 10; i++) { let p = mid(a, b, i / Math.max(1, l * strands / 10)); const m = Math.max(2, Math.round(long * rng(.4, 1.5) / .42)), t = rng(TAU); for (let j = 0; j < m; j++) { const q = add(p, [.10 * Math.sin(t + j), -.42, .10 * Math.cos(t + 1.3 * j)]); stem(p, q, .025); for (const o of [0, 1]) leaf(mid(p, q, .5 * o + .2), t + 2.4 * j + 3.1 * o, rng(-.9, -.1), size * rng(.7, 1.1) * (1 - .4 * j / m)); p = q } }
  }
  return s
})))
// #endregion

// ---------------------------------------------------------------- the mast

// #region mast
// The highest thing in the yard stands on a single point, and only its cables have ever held it. One of its anchors has come out of the ground, so it leans with the wind.
// Half way up is the cabin of whoever looked at the shell from here. When it breathed, the ball fell. Then it was wound up again, slowly, and everybody in the yard could see how much time was left until the next breath.
export const MAST = { high: 38, lean: 9.5, towards: [-.76, -.65], cabin: 18.6, wide: 1.05, track: [23.6, 35], stair: { r: 2.85, turns: 1.6, from: .9 } }
// A place on its axis, s meters from its foot, and one beside it.
export const onMast = (s, out = 0, turn = 0) => { const a = MAST.lean / 360 * TAU, [lx, lz] = MAST.towards, c = Math.cos(a), n = Math.sin(a), up = [lx * n, c, lz * n], x = unit(cross(up, [0, 0, 1])), z = cross(x, up); return add(add(up.map(v => v * s), x, out * Math.sin(turn)), z, out * Math.cos(turn)) }
const mastWide = s => MAST.wide * soft(.1, 3.4, s) * (1 - .55 * soft(21, 24, s)) + .06
// The stair winds around the mast. Because the mast leans, equal turns are not equally long, so its height follows the way that one has gone, and it is equally steep everywhere: .64 meters up for each meter forwards.
// stairAt(u), from 0 at the ground to 1 at the cabin: how far up the mast, and in which direction.
const stairs = () => {
  const { r, turns, from } = MAST.stair, n = 160, table = steep => { const list = [0]; let p = onMast(0, r, from); for (let i = 1; i <= n; i++) { const a = from + turns * TAU * i / n; let s = list[i - 1]; for (let k = 0; k < 5; k++) { const q = onMast(s, r, a); s += p[1] + steep * Math.hypot(q[0] - p[0], q[2] - p[2]) - q[1] } list.push(s); p = onMast(s, r, a) } return list }
  let low = .3, high = 1.2; for (let k = 0; k < 30; k++) { const m = (low + high) / 2; if (table(m)[n] > MAST.cabin) high = m; else low = m } const list = table(low)
  return u => { const q = hold(u) * n, i = Math.min(n - 1, Math.floor(q)); return [lerp(list[i], list[i + 1], q - i), from + turns * TAU * hold(u)] }
}
let stair = null; export const stairAt = u => (stair ??= stairs())(u)          // found when somebody asks for the first time
export const mastStair = (n = 34) => Array.from({ length: n + 1 }, (_, i) => { const [s, a] = stairAt(i / n); return onMast(s, MAST.stair.r, a) })
// The way up, for whoever lays ways: the stair, and then around the cabin on its balcony, to the side from which one sees the shell. In meters from the foot of the mast: [to its left, up, ahead].
export const cabinWay = () => { const { r, turns, from } = MAST.stair, gate = from + turns * TAU; return [...mastStair(22), ...Array.from({ length: 7 }, (_, i) => onMast(MAST.cabin + .04, 2.72, gate + .2 + i * .42))] }
export const mast = asks('mast', { anchors: [], cable: .06 }, ({ anchors, cable }) => {
  const { high, cabin, track } = MAST, rng = random('mast'), post = (q, s) => onMast(s, mastWide(s), q / 3 * TAU), posts = [], webs = [], bays = 26
  const at = j => j < 3 ? [0, 1.4, 3.2][j] : lerp(3.2, high - .6, (j - 2) / (bays - 2)); for (let q = 0; q < 3; q++) for (let j = 0; j < bays; j++) { const a = at(j), b = at(j + 1), k = (q + j) % 2; posts.push([post(q, a), post(q, b), a < 21 ? .10 : .07]); webs.push([post(q + k, a), post(q + 1 - k, b), a < 21 ? .05 : .036]); if (j > 1 && a < 23) webs.push([post(q, a), post(q + 1, a), .042]) }
  const flat = (s, tall = 0) => { const p = onMast(s), up = unit(sub(onMast(s + 1), p)); return { at: p, turn: Math.atan2(up[0], up[2]) * 360 / TAU, tilt: Math.acos(up[1]) * 360 / TAU, tall } }          // something round that sits on the axis
  // The cabin: a floor with a rail, a round room with a band of windows, and a roof like a hat, of which a piece is missing.
  const { r: R, turns, from } = MAST.stair, gate = from + turns * TAU
  const ringAt = (s, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => onMast(s, r, lerp(a0, a1, i / n))), rail = [], open = .34
  for (const [s, r] of [[cabin + 1.05, 3.3], [cabin + .55, 3.3]]) { const p = ringAt(s, r, gate + open, gate + TAU - open, 22); for (let i = 1; i < p.length; i++) if (!(s > cabin + 1 && i > 14 && i < 17)) rail.push([p[i - 1], p[i], .035]) }
  for (let i = 0; i <= 11; i++) { const a = lerp(gate + open, gate + TAU - open, i / 11); rail.push([onMast(cabin - .1, 3.3, a), onMast(cabin + 1.08, 3.3, a), .04]) }
  // The floor: a ring around the mast, and a wider one that is open where the stair comes up.
  const floor = shape('floor', () => { const s = new Sheet(), n = 30, wide = i => { const a = i / n * TAU; return a > TAU - 1.55 && a < TAU - .06 ? 2.08 : 3.35 }; for (const [r, y] of [[0, .04], [1, .04], [1, -.12], [0, -.12]]) for (let i = 0; i <= n; i++) s.vertex(onMast(cabin + y, r ? wide(i) : .9, gate + i / n * TAU), r, i / n); for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; s.index.push(a, c, b, b, c, d) } return s }).facets()
  const braces = [0, 1, 2, 3, 4, 5].flatMap(i => { const a = i / 6 * TAU + .3; return [[onMast(cabin - .15, 3.2, a), onMast(cabin - 2.6, mastWide(cabin) * .9, a), .06]] })
  const roof = shape('roof', () => { const s = new Sheet(), n = 26, rows = [[.5, 3.75], [1.4, 3.32], [2.5, 2.66], [2.95, 2.3], [2.9, 2.2], [1.7, 2.6]]; rows.forEach(([r, y], j) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, sag = j > 1 && j < 5 ? .22 * soft(.5, 1, Math.cos(a - 2.2)) + .05 * Math.sin(7 * a) : 0; s.vertex(onMast(cabin + y - sag, r, a), j / 5, i / n) } }); s.weave(0, rows.length, n, true); s.index = s.index.filter((_, t) => { const v = s.index[t - t % 3] % n; return !(v > 17 && v < 20 && s.index[t - t % 3] >= n) }); return s })
  // The stair: two rails that wind around the mast, and arms that carry them.
  const steps = n => Array.from({ length: n + 1 }, (_, i) => i / n), wind = r => steps(44).map(u => { const [s, a] = stairAt(u); return onMast(s - .12, r, a) }), arms = steps(14).slice(1).map(u => { const [h, a] = stairAt(u), s = h - .14; return [onMast(s - .5, mastWide(s) * .8, a), onMast(s, R + .75, a), .045] })
  // The head: a long arm across, held by two rods, with a wheel at each end.
  const arm = (k, s = high - .4) => { const p = onMast(s); return add(p, [.86 * k, .16 * Math.abs(k) * (k > 0 ? 1 : -.4), .5 * k]) }, head = [[arm(-4.2), arm(0), .05, .1], [arm(0), arm(5), .1, .05], [arm(-3.6), onMast(high - 5.4), .03], [arm(4.4), onMast(high - 5.4), .03], [onMast(high - .8), onMast(high + 2.6), .06, .02]]
  // Cables: taut ones, one that hangs, and what is left of those that have snapped. kind: 'taut' | 'slack' | 'snapped'. from: how far up the mast it is tied. to: the anchor, [x, y, z].
  const taut = [], slack = [], ends = []
  for (const { kind = 'taut', from: s, to } of anchors) {
    const a = onMast(s, .3); if (kind === 'taut') taut.push([a, to]); else if (kind === 'slack') slack.push(steps(16).map(u => add(mid(a, to, u), [0, -.3 * far(a, to) * 4 * u * (1 - u) * (1 - .35 * u), 0])))
    else { const d = unit([to[0] - a[0], 0, to[2] - a[2]]); ends.push([a, add(a, [d[0] * 1.2, -4, d[2] * 1.2]), add(a, [d[0] * 1.5, -9, d[2] * 1.5]), add(a, [d[0] * 1.2, -13, d[2] * 1.2])]); slack.push([to, ...[[.16, .5], [.3, -.4], [.42, .35], [.5, -.2], [.56, .5]].map(([u, o]) => { const p = mid(to, [0, to[1], 0], u); return [p[0] - d[2] * 5 * o, to[1] - .55 + .1 * o, p[2] + d[0] * 5 * o] })]) }
  }
  const glow = name => part(name).tint('flower').fade('light').shade('red')
  return part('mast')
    .emit(iron('post').shape(rods(posts, { sides: 5 })), here).emit(iron('web').shape(rods(webs)), here).emit(iron('head').shape(rods(head, { sides: 6 })), here)
    .emit(part('footing').marks('stone').tint('stone').shade('slate').shape(lathe([[0, -1.6], [2.5, -1.6], [2.3, .1], [1.5, .5], [.7, .62], [.5, .42], [0, .4]], { sides: 7, edge: .06 }).facets()), here).emit(iron('ball').shape(orb({ size: .8, detail: 2 }).steps(2)).lift(-.05), here)
    .emit(plated('floor').shape(floor), here).emit(part('step').marks('bark').tint(blend('wood', 'stain', .5)).shade('bark').shape(shape('steps', () => { const s = new Sheet(), n = 46; for (let i = 0; i < n; i++) { if ([9, 10, 23, 37].includes(i)) continue; const [h, a] = stairAt((i + .5) / n), w = .5 * turns * TAU / n * .82; for (const y of [.03, -.05]) { const first = s.along.length; for (const [r, d] of [[R - .78, -w], [R + .78, -w], [R + .78, w], [R - .78, w]]) s.vertex(onMast(h + y, r, a + d), r > R ? 1 : 0, d > 0 ? 1 : 0); y > 0 ? s.index.push(first, first + 1, first + 2, first, first + 2, first + 3) : s.index.push(first, first + 2, first + 1, first, first + 3, first + 2) } } return s })), here)
    .emit(plated('room', PAINT).grain(.8).shape(weld([lathe([[1.7, 0], [2.02, .12], [2.02, 1.02], [1.9, 1.06], [1.9, 1.86], [2.02, 1.9], [2.02, 2.36], [1.2, 2.9]], { sides: 26, edge: .03 }), flat(cabin)])), here)
    .emit(glow('window').glow(.85).shape(weld(...Array.from({ length: 9 }, (_, i) => { const a = gate + 1.2 + i * .5, p = onMast(cabin + 1.46, 1.93, a); return [box({ width: .62, height: .7, depth: .06, edge: .01 }), { at: add(p, [0, -.35, 0]), turn: a * 360 / TAU }] }))), here)
    .emit(iron('door', 'dark').shape(weld([box({ width: .95, height: 1.9, depth: .12, edge: .02 }), { at: onMast(cabin + .05, 1.98, gate + .5), turn: (gate + .5) * 360 / TAU }])), here)
    .emit(plated('roof', blend('stain', 'red', .3)).shape(roof), here).emit(iron('rail').shape(rods([...rail, ...braces])), here)
    .emit(iron('stringer').shape(weld(tube(wind(R - .75), .05).sides(4).steps(60), tube(wind(R + .75), .05).sides(4).steps(60))), here).emit(iron('arm').shape(rods(arms)), here)
    .emit(iron('wheel').shape(weld(...[-4.1, 4.9].map(k => [lathe([[0, -.09], [.5, -.09], [.38, 0], [.5, .09], [0, .09]], { sides: 16, edge: .02 }), { at: add(arm(k), [0, -.4, 0]), turn: 60, tilt: 90 }]))), here)
    .emit(iron('cable', 'bark').shape(rods(taut.map(([a, b]) => [a, b, cable]), { sides: 4 })), here).emit(iron('slack', 'bark').shape(weld(...slack.map(p => tube(p, cable).sides(4).steps(26)))), here)
    .emit(iron('loose', 'bark').sway(.5).shape(weld(...ends.map(p => tube(p, cable).sides(4).steps(12)))), here)
    .emit(creep([...taut.map(([a, b]) => [mid(a, b, .62), b]), ...[0, 1, 2].map(q => [post(q, 1.6), post(q, 9 + 3 * q)])], { leaves: 5, strands: 7, long: 2, seed: 3 }), here)
})
// #endregion

// ---------------------------------------------------------------- the crane

// #region crane
// It once put the stones onto the ropes of the nets. Now it lifts the same stone again and again, turns by a third of a circle, and puts it down: three hollows, and a ring that is worn into the ground.
// Where everything is follows from the time alone, so nobody has to remember anything. turn: in degrees, high: how far the stone is above the ground, in meters, open: how far the claw is open, from 0 to 1.
export const CRANE = { hub: 10.2, reach: 11, boom: [[0, .9, -5.4], [0, 8.1, 11]], cycle: 40, lift: 6.4, stone: 1.35 }
export const craneAt = t => {
  const k = Math.floor(t / CRANE.cycle), s = t - k * CRANE.cycle, ease = (a, b) => { const q = hold((s - a) / (b - a)); return q * q * q * (q * (6 * q - 15) + 10) }          // begins and ends slowly, as something heavy does
  const swing = s > 11 && s < 34 ? Math.exp(-Math.max(0, s - 24) / 5) * Math.sin((s - 11) * .95) * 2.4 * soft(11, 15, s) : 0
  return { turn: 120 * (k + ease(11, 24)) % 360, high: CRANE.lift * (ease(3.4, 11.5) - ease(24.5, 32)) + .03 * Math.sin(s * 9) * soft(3.4, 4, s) * soft(5, 4.2, s), open: soft(2.2, 3.2, s) * soft(34.5, 33, s) < .5 ? 1 - soft(2, 3.2, s) * soft(34.6, 33, s) : 1 - soft(2, 3.2, s) * soft(34.6, 33, s), swing }
}
const craneStand = asks('craneStand', {}, () => {
  const { hub } = CRANE, legs = [0, 1, 2].map(k => { const a = k / 3 * TAU + .5; return [[3.7 * Math.sin(a), -.6, 3.7 * Math.cos(a)], [.75 * Math.sin(a), hub, .75 * Math.cos(a)]] }), g = legs.map(([a, b], k) => girder(a, b, { bays: 8, wide: u => .2 + .3 * Math.sin(Math.PI * hold(.15 + .8 * u)), thick: .1, web: .05, turn: k })), tie = y => legs.map(([a, b]) => mid(a, b, y)), ring = p => p.map((q, k) => [q, p[(k + 1) % 3], .07])
  return part('craneStand').emit(iron('chord').shape(rods(g.flatMap(q => q.posts), { sides: 5 })), here).emit(iron('web').shape(rods([...g.flatMap(q => q.webs), ...ring(tie(.36)), ...ring(tie(.7)), ...tie(.36).map((q, k) => [q, tie(.7)[(k + 1) % 3], .04])])), here)
    .emit(plated('table', PAINT).shape(lathe([[0, hub - .5], [.9, hub - .5], [1.25, hub - .1], [1.25, hub + .25], [0, hub + .25]], { sides: 18 })), here)
    .emit(part('block').marks('stone').tint('stone').shade('slate').shape(weld(...legs.map(([a], k) => [lathe([[0, -1.2], [1.05, -1.2], [.95, .3], [.7, .5], [0, .5]], { sides: 6 }), { at: [a[0], 0, a[2]], turn: 40 * k }]))), here)
    .emit(creep([legs[0], legs[2]].map(([a, b]) => [mid(a, b, .06), mid(a, b, .62)]), { leaves: 8, strands: 6, long: 1.4, seed: 5 }), here)
})
// What turns: the boom, a post that holds it up with two rods, three old stones as a weight at its other end, and the seat of somebody who has gone, with a lever.
const craneHead = asks('craneHead', {}, () => {
  const [a, b] = CRANE.boom, post = [0, 6.2, -.5], g = girder(a, b, { bays: 13, wide: u => .2 + .42 * Math.sin(Math.PI * hold(.08 + .84 * u)) ** .8, thick: .1, web: .05, turn: Math.PI / 2 })
  return part('craneHead').emit(iron('chord', blend('ridge', 'stain', .35)).shape(rods([...g.posts, [[.7, .3, 0], post, .09], [[-.7, .3, 0], post, .09], [post, b, .04], [post, mid(a, b, .62), .035], [post, a, .04]], { sides: 5 })), here).emit(iron('web').shape(rods(g.webs)), here)
    .emit(plated('base', PAINT).shape(lathe([[0, .25], [1.1, .25], [1.1, .5], [.8, .75], [0, .75]], { sides: 18 })), here).emit(iron('wheel').shape(weld([lathe([[0, -.1], [.5, -.1], [.38, 0], [.5, .1], [0, .1]], { sides: 16, edge: .02 }), { at: add(b, [0, -.1, .1]), roll: 90 }], [lathe([[0, -.5], [.42, -.5], [.42, .5], [0, .5]], { sides: 12 }), { at: [0, 1.5, -2.4], roll: 90 }])), here)
    .emit(weight({ size: .95, seed: 41 }), aloft([[0, .15, -5.3, 20], [.12, 1.13, -5.2, 90]])).emit(creep([[mid(a, b, .3), mid(a, b, .86)]], { leaves: 6, strands: 9, long: 2.2, wide: .4, seed: 6 }), here)
})
// The claw: a head, and three fingers that hold the stone by its notches.
const claw = part('claw').emit(iron('knob').shape(lathe([[0, 1.75], [.3, 1.75], [.42, 1.95], [.3, 2.35], [0, 2.4]], { sides: 12 })), here)
  .emit(iron('finger').shape(({ i }) => { const a = i / 3 * TAU + TAU / 6, o = (r, y) => [r * Math.sin(a), y, r * Math.cos(a)]; return tube([o(.3, 2), o(1.05, 1.9), o(1.5, 1.35), o(1.42, .5), o(1.2, .1)], u => .11 - .04 * u).sides(6).steps(10) }), aloft([[0, 0, 0], [0, 0, 0], [0, 0, 0]]))
export const crane = asks('crane', {}, () => {
  const tip = add(CRANE.boom[1], [0, -.1, .6]), at = c => craneAt(c.t), rope = c => CRANE.hub + tip[1] - at(c).high - CRANE.stone * 2.2
  return part('crane').emit(poured('stand', craneStand(), 2400), here).emit(part('turning').lift(CRANE.hub).turn(live(c => at(c).turn)).emit(poured('head', craneHead(), 3000), here)
    .emit(part('line').follow(tip).tilt(live(c => .25 * at(c).swing)).roll(live(c => at(c).swing)).emit(part('rope').marks('bark').tone('black').tint('bark').shade('ink').shape(tube([[0, 0, 0], [0, -1, 0]], .06).sides(4).steps(1)).size(live(c => [1, rope(c), 1])), here)
      .emit(part('load').lift(live(c => -rope(c) - CRANE.stone * 2.2)).size(CRANE.stone).emit(poured('gripped', part('gripped').emit(claw, here).emit(weight({ seed: 7 }), here), 800), here), here), here), here)
})
// #endregion

// ---------------------------------------------------------------- what kept the drift

// #region keeper
// A tank as large as a house. Its lid was a round stone with three notches, and it stood upright then. Now one side of it is torn open, its roof has fallen in, and a tree grows out of it.
// Whoever stands before the tear looks through the dark, and through the round hole on the other side, at the shell from which everything came.
//   tear   how wide the tear is, in degrees, around z. hole: [degrees, height of its middle, radius]
export const keeper = asks('keeper', { wide: 13, high: 11.5, tear: 74, hole: [180, 5.4, 2.7], gone: .3, seed: 1 }, ({ wide, high, tear, hole: [away, hy, hr], gone, seed }) => {
  const R = wide / 2, rng = random('keeper' + seed), at = (a, y, r = R) => [r * Math.sin(a), y, r * Math.cos(a)], deg = a => ((a * 360 / TAU + 540) % 360) - 180, center = away / 360 * TAU
  const holed = (a, y, k = 1) => Math.hypot((((a - center + 3 * Math.PI) % TAU) - Math.PI) * R, y - hy) < hr * k, ragged = a => .5 * tear * (1 + .25 * (noise(a, 3 + seed) - .5)), top = a => Math.max(high * (1 - gone * soft(.45, .8, noise(a * 1.4 + 7 * seed, 5)) - .12 * noise(a * 6, 9)), (hy + hr * 1.45) * soft(1.5, 1.1, Math.abs(((a - center + 3 * Math.PI) % TAU) - Math.PI) * R / hr)), torn = (a, y) => { const d = Math.abs(deg(a)), w = tear * .5 * (soft(9.5, 6.4, y) * .9 + .18 * noise(y * 1.1 + seed, a * 5)) + 4 * noise(y * 2.4, seed); return d < w }
  // The wall: plates that overlap a little, some of them bent outwards at the tear.
  const n = 78, m = 16, wall = shape('wall', () => {
    const s = new Sheet(), H = j => high * j / m; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, y = H(j) - (j ? 0 : .5), d = Math.abs(deg(a)), bend = soft(tear * .5 + 13, tear * .5, d) * soft(9, 5, y) * (.5 + 1.1 * noise(y * .8, a * 3 + seed)); s.vertex(at(a, y, R + bend + .05 * Math.cos(a * 26)), y / high, i / n) }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) for (const [p, q, r, u, v] of [[0, 1, 2, .33, .33], [2, 1, 3, .67, .67]]) { const a = (i + u) / n * TAU, y = H(j + v); if (torn(a, y) || holed(a, y) || y > top(a) || noise(i * .31 + 20 * seed, j * .5) > .86) continue; const id = [j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1]; s.index.push(id[p], id[q], id[r]) }
    return s
  })
  // The frame of the hole: a thick ring with three notches.
  const notch = b => 1 + .14 * soft(.86, .97, Math.cos(3 * (b - Math.PI / 2))), rim = (k, thick) => tube(u => { const b = u * TAU, r = hr * k * notch(b), a = center + Math.cos(b) * r / R; return at(a, hy + Math.sin(b) * r, R + .05) }, thick).sides(7).steps(54), screws = Array.from({ length: 18 }, (_, i) => { const b = (i + .5) / 18 * TAU, r = hr * 1.2, a = center + Math.cos(b) * r / R; return [at(a, hy + Math.sin(b) * r, R - .1), at(a, hy + Math.sin(b) * r, R + .28), .11] })
  // Bands around it, posts on its outside, and what is left of the roof.
  const bands = [.3, 3.3, high - 1.6].flatMap(y => { const cut = Math.abs(y - hy) < hr * 1.2 ? 360 / TAU * Math.sqrt((hr * 1.2) ** 2 - (y - hy) ** 2) / R : 0, end = 180 - (y < 8.4 ? tear * .5 + 6 : 0); return (cut ? [[-end, away - 360 - cut + 180], [away + cut - 180, end]] : [[-end, end]]).map(([a, b]) => tube(u => at((180 + lerp(a, b, u)) / 360 * TAU, y, R + .24), .12).sides(5).steps(Math.ceil((b - a) / 6))) }), posts = Array.from({ length: 12 }, (_, i) => (i + .5) / 12 * TAU).filter(a => Math.abs(deg(a)) > tear * .55).flatMap(a => holed(a, hy, 1.1) ? [[at(a, -.6, R + .16), at(a, hy - hr * 1.2, R + .16), .11], [at(a, hy + hr * 1.2, R + .16), at(a, top(a) + .4, R + .16), .11]] : [[at(a, -.6, R + .16), at(a, top(a) + rng(.1, .9), R + .16), .11]])
  const crown = high + 2.3, ribs = Array.from({ length: 9 }, (_, i) => i).filter(i => ![0, 1, 5].includes(i)).map(i => { const a = i / 9 * TAU + .2, long = i % 4 === 2 ? .55 : 1; return tube(u => { const q = u * long; return at(a, high - .2 + 2.5 * Math.sin(q * Math.PI / 2) - (long < 1 ? 1.6 * u * u : 0), R * (1 - q * .93)) }, .11).sides(5).steps(9) })
  const plates = shape('lid', () => { const s = new Sheet(); [[2, .02, .62], [3, .05, .95], [6, .02, .5], [7, .1, .8]].forEach(([i, u0, u1]) => { const first = s.along.length; for (let j = 0; j <= 4; j++) for (let k = 0; k <= 3; k++) { const q = lerp(u0, u1, j / 4), a = (i + k / 3 * (.95 - .2 * (j % 2))) / 9 * TAU + .2; s.vertex(at(a, high - .1 + 2.5 * Math.sin(q * Math.PI / 2), R * (1 - q * .93)), j / 4, k / 3) } s.weave(first, 5, 4, false) }); return s })
  const drip = Array.from({ length: 9 }, (_, i) => at(center - 1.5 + i * .38 + (i > 3 ? .7 : 0), top(center - 1.5 + i * .38) - .1, R + .1))
  return part('keeper').emit(plated('wall').grain(1.5).shape(wall), here).emit(iron('rim').shape(weld(rim(1.05, .26), rim(1.24, .10))), here).emit(iron('screw').shape(rods(screws, { sides: 6 })), here).emit(iron('band').shape(weld(...bands)), here).emit(iron('post').shape(rods(posts, { sides: 4 })), here)
    .emit(iron('rib').shape(weld(...ribs, tube(u => at(u * TAU, crown, R * .1), .16).sides(6).steps(12))), here).emit(plated('plate', blend('stain', 'red', .25)).shape(plates), here)
    .emit(part('floor').marks('film').tint('stain').shade('bark').fade('flower').shape(lathe([[R - 1.6, .06], [0, .07]], { sides: 22 })), here)
    .emit(creep([[at(center - 1.2, top(center - 1.2)), at(center - .55, top(center - .55)), at(center + .5, hy + hr * 1.5)], [at(center + .9, top(center + .9)), at(center + 1.7, top(center + 1.7))], drip.slice(0, 2)], { leaves: 9, strands: 22, long: 2.6, size: .4, seed: 8 }), here)
})
// #endregion

// #region lid
// The lid of the tank: a round stone with three notches. Whoever has seen the hole, and the stones of the nets, knows what it is, and who could lift it. It leans against the wall, with its upper side forwards.
export const lid = asks('lid', { size: 3.05, thick: .8 }, ({ size: r, thick }) => part('lid').emit(part('slice').marks('stone').tint('stone').shade('slate').fade('haze').shape(shape('lid', () => {
  const s = new Sheet(), rng = random('lid'), n = 48, notch = a => 1 - .14 * soft(.10, .045, Math.abs(((a / TAU * 3) % 1) - .5)), chip = Array.from({ length: n }, () => 1 - .03 * rng() ** 3), rings = [[0, 0], [.9, 0], [1, .12], [1, .8], [.95, 1], [.62, 1], [.58, .82], [.26, .82], [.22, 1], [0, 1]]
  rings.forEach(([q, y], j) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, k = q > .8 ? notch(a) * chip[i] : 1; s.vertex([r * q * k * Math.sin(a), thick * y, r * q * k * Math.cos(a)], j / 9, i / n) } }); s.weave(0, rings.length, n, true); s.index.reverse(); return s
}).facets()), here).emit(iron('ring').shape(weld([band(.52, .11, { sides: 6 }), { at: [0, thick + .45, 0], tilt: 90 }], [lathe([[0, 0], [.6, 0], [.6, .1], [0, .12]], { sides: 12 }), { at: [0, thick, 0] }])), here).tilt(66).lift(r * .84))
// #endregion

// ---------------------------------------------------------------- the dish

// #region ear
// It listened for the breath of the shell. It has slipped from its foot, its lower edge lies in the ground, and the rain has filled it. Soil came with the wind, and then a tree.
// It faces along z, towards what it listened to. tilt: how far it leans, in degrees. EAR.pool is the place in it where the tree stands.
export const EAR = { wide: 18, deep: 4.2, tilt: 25, low: .5 }
const inEar = ([x, y, z]) => { const a = EAR.tilt / 360 * TAU, c = Math.cos(a), n = Math.sin(a), up = EAR.low + EAR.wide / 2 * n; return [x, up + y * c - z * n, y * n + z * c] }          // from the measures of the bowl to those of the ground: its rim lies .5 meters above the ground at the front
EAR.pool = (() => { const R = EAR.wide / 2, z = Math.tan(EAR.tilt / 360 * TAU) * R * R / (2 * (EAR.deep)), y = EAR.deep * (z / R) ** 2 - EAR.deep; return inEar([0, y, z]) })()
export const ear = asks('ear', { seed: 1 }, ({ seed }) => {
  const R = EAR.wide / 2, D = EAR.deep, rng = random('ear' + seed), at = (a, r, off = 0) => { const q = r / R; return inEar([r * Math.sin(a), D * q * q - D - off, r * Math.cos(a)]) }, n = 54, m = 9
  // The bowl: plates between twelve ribs, some of them gone at its upper edge.
  const missing = (a, r) => r > R * .55 && noise(a * 2.1 + 3, r * .33 + seed) > .60 + .22 * soft(.4, -.6, -Math.cos(a)), bowl = off => shape('bowl', () => { const s = new Sheet(); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = R * (.02 + .98 * j / m); s.vertex(at(a, r, off), j / m, i / n) } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = (Math.floor((i + .5) / n * 24) + .5) / 24 * TAU, r = R * (Math.floor((j + .5) / m * 4.5) + .5) / 4.5; if (missing(a, r)) continue; const A = j * (n + 1) + i, B = A + 1, C = A + n + 1, E = C + 1; off ? s.index.push(A, C, B, B, C, E) : s.index.push(A, B, C, B, E, C) } return s })
  const ribs = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU; return tube([at(a, .8, .5), at(a, R * .5, .62), at(a, R * .99, .12)], u => .20 - .11 * u).sides(5).steps(8) }), hoops = [.36, .7, 1].map((q, k) => tube(u => at(u * TAU, R * q, k > 1 ? 0 : .34), k > 1 ? .16 : .1).sides(6).steps(44))
  // Three spars that hold the horn at the point where every sound came together. One of them has let go.
  const focus = [0, 3.6, 0], spar = i => { const a = i / 3 * TAU + .55, from = at(a, R * .9); return i === 1 ? tube([from, add(from, [-1, 1.2, .8]), add(from, [-2.6, 1, 2.2])], .08).sides(5).steps(6) : tube([from, mid(from, inEar(focus), .5), inEar(focus)], .09).sides(5).steps(4) }
  const [px, py, pz] = EAR.pool, back = inEar([0, -D - .5, 0])
  return part('ear').emit(plated('bowl', blend('water', 'slate', .42)).shade('deep').fade(blend('water', 'foam', .5)).grain(1.4).wear(.55).shape(bowl(0)), here).emit(plated('under', blend('stain', 'bark', .35)).shape(bowl(.12)), here)
    .emit(iron('rib').shape(weld(...ribs)), here).emit(iron('hoop').shape(weld(...hoops)), here).emit(iron('spar').shape(weld(...[0, 1, 2].map(spar))), here)
    .emit(plated('horn', PAINT).shape(weld([lathe([[.1, -.5], [.6, -.6], [.5, -.2], [.25, .15], [.22, .7], [0, .75]], { sides: 16 }), { at: inEar(focus), tilt: EAR.tilt }])), here)
    .emit(plated('foot').shape(lathe([[2.6, -.8], [2.3, .2], [1.35, .8], [1.15, back[1] - .8], [1.5, back[1] - .3], [0, back[1] - .2]], { sides: 12 })).follow([back[0], 0, back[2] - .8]).tilt(-7), here)
    .emit(part('water').marks('film').tint('water').shade('deep').fade('sky').shape(lathe([[3.1, 0], [0, .01]], { sides: 26 })).follow([px, py + .55, pz]), here)
    .emit(part('soil').marks('mossy').tint('moss').shade('under').fade('turf').shape(orb({ size: 4.6, squash: .38, bumps: .24, detail: 3, seed: 4 })).follow([px + .2, py - .45, pz - 1.2]), here)
    // Roots that have found a gap between the plates and the way down to the ground.
    .emit(part('root').marks('mossy').tint('barkHi').shade('dark').shape(weld(...Array.from({ length: 7 }, (_, i) => { const a = -1.1 + i * .37, from = [px + .5 * Math.sin(a), py + .9, pz - .8], r = R * rng(.72, .98), over_ = at(a, r, -.1), down = at(a, r + .5, .7); return tube([from, mid(from, over_, .5).map((v, k) => v + (k === 1 ? .35 : 0)), over_, down, [down[0] * 1.03, down[1] * .5, down[2] + .3], [down[0] * 1.08, -.4, down[2] + .7]], u => .26 - .18 * u).rough(.15, .5).sides(6).steps(18) }))), here)
    .emit(creep([[at(2.2, R), at(2.7, R), at(3.2, R), at(3.7, R)], [at(4.6, R), at(5.1, R)]], { leaves: 7, strands: 16, long: 2.2, seed: 9 }), here)
})
// #endregion

// ---------------------------------------------------------------- pipes and boilers

// #region aqueduct
// A pipe on arches, all the way up to a hole in the shell. In its middle some arches have fallen, and where it broke, corals and ferns have found the last drops.
// It is written in the measures of the yard: from [u, height, v] to the next point. spans: which arches are still there, gap: the length of one, in meters.
export const aqueduct = asks('aqueduct', { from: [0, 20, -34], to: [0, 30, -122], n: 9, standing: [0, 1, 2, 7, 8], piers: [0, 1, 2, 3, 5, 7, 8], thick: 1.15, seed: 1 }, ({ from, to, n, standing: up, piers, thick: R, seed }) => {
  const d = unit([to[0] - from[0], 0, to[2] - from[2]]), side = [d[2], 0, -d[0]], at = (u, y = 0, x = 0) => add(add(mid(from, to, u), [0, 1, 0], y), side, x), rng = random('aqueduct' + seed), low = R + .55, span = far([from[0], 0, from[2]], [to[0], 0, to[2]]) / n
  // One arch: a wall between two piers with a round opening below. It is cut into columns, each from the vault to its upper edge.
  const arch = k => shape('arch', () => { const s = new Sheet(), m = 12, w = .8; for (const x of [-w, w]) { const first = s.along.length; for (let i = 0; i <= m; i++) { const q = i / m, u = (k + q) / n, o = Math.abs(q * 2 - 1), vault = -low - .7 - (span * .5 - .9) * (1 - Math.sqrt(Math.max(0, 1 - Math.min(1, o * 1.12) ** 2))); s.vertex(at(u, vault, x), .2, q); s.vertex(at(u, -low + .5, x), 1, q) } for (let i = 0; i < m; i++) { const a = first + 2 * i; x > 0 ? s.index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) : s.index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) } }
    for (const [row, up_] of [[0, 0], [1, 1]]) { const first = s.along.length; for (let i = 0; i <= m; i++) for (const c of [0, 1]) { const v = (c * (m + 1) + i) * 2 + row; s.vertex([0, 1, 2].map(q => s.position[3 * v + q]), .5, i / m) } for (let i = 0; i < m; i++) { const a = first + 2 * i; up_ ? s.index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) : s.index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) } } return s })
  const pier = k => { const p = at(k / n), h = p[1] - low + .4 + 3, broken = !up.includes(k) && !up.includes(k - 1); return [box({ width: 2.4, height: broken ? h * .82 : h, depth: 1.9, edge: .12, taper: .16 }), { at: [p[0], -3, p[2]], turn: Math.atan2(d[0], d[2]) * 360 / TAU }] }
  // The pipe runs over the arches that stand, and a little farther. Its ends are open.
  const runs = []; for (const k of up) { const last = runs.at(-1); if (last && last[1] === k) last[1] = k + 1; else runs.push([k, k + 1]) }
  const pipe = runs.map(([a, b]) => { const u0 = a / n - (a ? .034 : .012), u1 = b / n + (b < n ? .036 : .01); return tube([at(u0, a ? -.12 : 0), at(lerp(u0, u1, .1)), at(lerp(u0, u1, .9)), at(u1, b < n ? -.28 : 0)], R).sides(14).steps(Math.round((b - a) * 3)).hollow() })
  const collars = runs.flatMap(([a, b]) => Array.from({ length: Math.round((b - a) * 2) + 1 }, (_, i) => { const p = at((a + .06 + i / 2) / n), q = at((a + .06 + i / 2) / n + .001); return tube([p, add(p, unit(sub(q, p)), .34)], R * 1.16).sides(14).steps(1) }))
  const ends = runs.flatMap(([a, b]) => [...a ? [[at(a / n - .034, -.12), -1]] : [], ...b < n ? [[at(b / n + .036, -.28), 1]] : []]), corals = ends.flatMap(([p, q]) => Array.from({ length: 11 }, () => { const a = rng(-2.2, 2.2), r = R * 1.02, back = rng(0, 2.6) ** 1.2; return { at: add(add(add(p, side, r * Math.sin(a)), [0, 1, 0], r * Math.cos(a)), d, -q * back), way: add(side.map(v => v * Math.sin(a)), [0, Math.cos(a), 0]), size: rng(.35, .95) } }))
  const mouth = ({ at: p, way, size }) => { const out = unit(add(way, [0, .5, 0])); return [0, 1, 2, 3].map(i => { const t = add(out, [rng(-.5, .5), rng(0, .4), rng(-.5, .5)]), b = add(p, unit(t), size * (i ? .8 : 1.2)); return tube([p, mid(p, b), b], u => size * (.07 + .10 * u)).sides(6).steps(3).hollow() }) }
  return part('aqueduct').emit(part('pier').marks('stone').tint('slate').shade('ridge').fade('stone').shape(weld(...piers.map(pier))), here).emit(part('arch').marks('stone').tint('slate').shade('ridge').fade('stone').shape(weld(...up.map(arch))), here)
    .emit(plated('pipe', PAINT).grain(.9).shape(weld(...pipe)), here).emit(iron('collar').shape(weld(...collars)), here).emit(part('dark').tint('dark').shade('ink').shape(weld(...ends.map(([p, q]) => tube([add(p, d, -q * .12), add(p, d, -q * .1)], R * .82).sides(12).steps(1)))), here)
    .emit(part('coral').marks('skin').tint('petal').shade('red').fade('light').shape(weld(...corals.flatMap(mouth))), here)
    .emit(creep(up.flatMap(k => rng() < .8 ? [[at((k + .1) / n, R * .4, 1.2), at((k + .75) / n, R * .4, 1.2)]] : []), { leaves: 5, strands: 9, long: 2.6, size: .42, seed: 11 }), here)
})
// #endregion

// #region boiler
// A boiler that lies on its side, as long as a hut, with a manhole in its front. Whoever is small enough can live in it. nest: somebody does.
export const boiler = asks('boiler', { long: 7, wide: 3.4, nest: false, seed: 1 }, ({ long: L, wide, nest, seed }) => {
  const R = wide / 2, y = R * .82, dome = [[0, -L / 2 - .55], [R * .5, -L / 2 - .42], [R * .86, -L / 2 - .1], [R, -L / 2 + .3], [R, 0], [R, L / 2 - .3], [R * .86, L / 2 + .1], [R * .56, L / 2 + .4], ...nest ? [[R * .5, L / 2 + .46], [R * .47, L / 2 + .3]] : [[0, L / 2 + .55]]], lying = { at: [0, y, 0], tilt: 90 }, r = R * .5
  let made = part('boiler').emit(plated('shell', seed % 2 ? PAINT : blend('slate', 'stain', .6)).grain(1.2).shape(weld([lathe(dome, { sides: 22, edge: .05 }), lying])), here)
    .emit(iron('hoop').shape(weld(...[-.36, -.05, .3].map(q => [band(R + .03, .07, { at: L * q, sides: 5 }), lying]), [band(r + .05, .1, { at: L / 2 + .44, sides: 6 }), lying], [lathe([[.42, 0], [.42, .5], [.56, .55], [.56, .68], [0, .7]], { sides: 12 }), { at: [0, y + R - .1, -L * .2] }], ...[-.32, .28].map(q => [box({ width: wide * .9, height: .9, depth: .5, taper: .2 }), { at: [0, -.35, L * q] }]))), here)
  if (nest) made = made.emit(part('dark').tint('dark').shade('ink').tone('black').shape(weld([lathe([[r, 0], [0, .01]], { sides: 18 }), { at: [0, y, L / 2 - .6], tilt: 90 }])), here).emit(iron('door').shape(weld([lathe([[0, 0], [r * 1.05, 0], [r * 1.05, .1], [.3, .22], [0, .24]], { sides: 18 }), { at: [r * 2 + .3, r * .9, L / 2 + .6], turn: 38, tilt: 78 }])), here)
    .emit(part('straw').marks('leaf').tint('straw').shade('stain').shape(weld(orb({ size: r * 1.7, squash: .28, bumps: .4, detail: 2 }), [orb({ size: r * 1.2, squash: .25, bumps: .5, detail: 2, seed: 3 }), { at: [.3, -.05, .7] }])).follow([0, y - r * .98, L / 2 - .25]), here).emit(part('lamp').tint('flower').fade('light').shade('red').glow(.9).shape(turned([[.02, 0], [.12, .04], [.16, .2], [.1, .36], [.03, .4]]).sides(10)).follow([-r * .55, y + r * .1, L / 2 - .1]), here)
  else made = made.emit(iron('lid').shape(weld([lathe([[0, 0], [r, 0], [r, .1], [0, .16]], { sides: 18 }), { at: [0, y, L / 2 + .44], tilt: 90 }], [band(.32, .05, { sides: 6 }), { at: [0, y, L / 2 + .72], tilt: 90 }])), here)
  return made.emit(creep([[[-R * .7, y + R * .72, -L * .45], [-R * .9, y + R * .5, 0], [-R * .7, y + R * .7, L * .3]]], { leaves: 8, strands: 14, long: 1.3, seed: 12 + seed }), here)
})
// #endregion

// #region piles
// A wall of folded iron that once held back the earth. It has rusted through in places, and the earth behind it leans on it.
export const piles = asks('piles', { long: 5.4, high: 5.2, gone: .3, seed: 1 }, ({ long, high, gone, seed }) => part('piles').emit(plated('sheet', blend('stain', 'slate', .35)).grain(1.6).wear(.85).shape(shape('piles', () => {
  const s = new Sheet(), fold = [[0, 0], [.18, 0], [.3, .24], [.48, .24]], unit_ = .6, n = Math.round(long / unit_) * 4, m = 5, rng = random('piles' + seed), tops = Array.from({ length: n / 4 + 1 }, () => high * (1 - .16 * rng() - (rng() < gone * .5 ? .3 * rng() : 0)))
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const [x, z] = fold[i % 4], k = Math.floor(i / 4), top = tops[k], y = lerp(-.8, top, j / m), bow = .16 * Math.sin(k * 1.7 + seed) * (y / high) ** 2; s.vertex([k * unit_ + x - long / 2, y, z - .07 * y + bow], j / m, i / n) }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { if (noise(i * .22 + 13 * seed, j * .9) > 1.02 - gone * .75) continue; const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; s.index.push(a, b, c, b, d, c) }
  return s
}).facets()), here).emit(iron('waler').shape(weld([box({ width: long * .98, height: .26, depth: .2 }), { at: [0, high * .66, .24] }], ...[-.34, 0, .34].map(q => [lathe([[0, 0], [.16, 0], [.16, .1], [0, .14]], { sides: 6 }), { at: [q * long, high * .66 + .13, .34], tilt: 90 }]))), here))
// #endregion

// #region mouth
// The largest of all pipes ends here, and one can walk into it: a collar with bolts, a second one behind it, and the rest of the pipe, which goes into the hill. Its lid still hangs on one hinge. Whoever comes looks along -z into it.
export const mouth = asks('mouth', { r: 1.95, long: 3.4, seed: 1 }, ({ r, long, seed }) => {
  const y = r * .62, ring = (z, k, t) => tube(u => { const a = u * TAU; return [r * k * Math.sin(a), y - r * k * Math.cos(a), z] }, t).sides(6).steps(30), heads = Array.from({ length: 14 }, (_, i) => { const a = (i + .5) / 14 * TAU; return [[r * 1.17 * Math.sin(a), y - r * 1.17 * Math.cos(a), .02], [r * 1.17 * Math.sin(a), y - r * 1.17 * Math.cos(a), .2], .085] })
  const skin = shape('pipe', () => { const s = new Sheet(), n = 26, m = 4; for (const q of [1, .93]) for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, w = 1 + .02 * noise(i * .7, j + q); s.vertex([r * q * w * Math.sin(a), y - r * q * w * Math.cos(a), -long * j / m], j / m, i / n) } for (const side of [0, 1]) for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { if (noise(i * .34 + 5 * seed, j * .8) > .83 && j) continue; const a = side * (m + 1) * (n + 1) + j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; side ? s.index.push(a, b, c, b, d, c) : s.index.push(a, c, b, b, c, d) } return s })
  const lid = { at: [r * 1.34, y - .1, .62], turn: 68, roll: -7 }
  return part('mouth').emit(plated('pipe', PAINT).grain(1).wear(.8).shape(skin), here).emit(iron('collar').shape(weld(ring(0, 1.12, .2), ring(-.42, 1.06, .1), ring(-long * .62, 1.05, .11))), here).emit(iron('bolt').shape(rods(heads, { sides: 6 })), here)
    .emit(plated('lid', blend('stain', 'slate', .3)).shape(weld([lathe([[0, -.1], [r * .98, -.1], [r * 1.02, 0], [r * .98, .1], [r * .5, .2], [0, .24]], { sides: 22, edge: .03 }), { ...lid, tilt: 90 }])), here)
    .emit(iron('hinge').shape(weld(tube([[r * 1.05, y + .5, .1], [r * 1.3, y + .45, .35], [r * 1.36, y + .3, .62]], .09).sides(5).steps(4))), here)
    .emit(creep([[0, 1, 2, 3, 4].map(i => { const a = Math.PI * (.62 + .19 * i); return [r * 1.2 * Math.sin(a), y - r * 1.2 * Math.cos(a), .05] })], { leaves: 9, strands: 26, long: 1.1, size: .3, wide: .3, seed: 90 + seed }), here)
})
// #endregion

// #region portal
// The gate in the iron wall. Somebody has lifted it, for the last time, and then one of its chains broke. So it hangs there askew, and whoever comes goes through below it.
// It bears the sign of those who have built all this: a round hole with three notches, like the stones, the lid, and the mouth of the tank.
//   hangs   how high its lower edge hangs in the middle, askew: how far it has turned, in degrees
export const portal = asks('portal', { wide: 5.8, high: 10.6, hangs: 6.7, askew: 8, seed: 1 }, ({ wide, high, hangs, askew, seed }) => {
  const w = wide / 2, tops = [[-w + .15, high, .15], [w - .3, high - .2, -.1]], posts = tops.map((b, k) => girder([k ? w : -w, -.9, 0], b, { bays: 9, wide: () => .36, thick: .085, web: .042, turn: k ? 0 : Math.PI })), beam = girder(add(tops[0], [-1.7, .1, 0]), add(tops[1], [1.9, .1, 0]), { bays: 9, wide: u => .2 + .24 * Math.sin(Math.PI * u), thick: .08, web: .042, turn: Math.PI / 6 })
  // The leaf of the gate: from its edge to the hole, and back on its other side.
  const X = w - .42, Y = 1.55, R = .86, hole = b => { const r = R * (1 + .42 * soft(.80, .90, Math.cos(3 * (b - Math.PI / 2)))); return [r * Math.cos(b), r * Math.sin(b)] }, leaf = shape('leaf', () => {
    const s = new Sheet(), corner = Math.atan2(Y, X), n = 22, side = [[-corner, corner], [corner, Math.PI - corner], [Math.PI - corner, Math.PI + corner], [Math.PI + corner, TAU - corner]], turns = side.flatMap(([a, b]) => Array.from({ length: n }, (_, i) => lerp(a, b, i / n)))
    const rim = b => { const c = Math.cos(b), q = Math.sin(b), k = Math.min(X / Math.abs(c || 1e-9), Y / Math.abs(q || 1e-9)); return [k * c, k * q] }
    for (const [who, z, u] of [[rim, .07, 1], [hole, .07, 0], [hole, -.07, 0], [rim, -.07, 1], [rim, .07, 1]]) turns.forEach((b, i) => { const [x, y] = who(b); s.vertex([x, y, z], .5 + .5 * y / Y, (x + X) / 2 / X) }); s.weave(0, 5, turns.length, true); return s
  }).facets()
  const hung = { at: [0, hangs + Y, 0], roll: askew }, on = ([x, y, z = 0]) => { const a = askew / 360 * TAU, c = Math.cos(a), q = Math.sin(a); return [x * c - y * q, hangs + Y + x * q + y * c, z] }, bar = (a, b, r = .07) => [[...a, .13], [...b, .13], r], bars_ = [bar([-X, Y - .2], [X, Y - .2]), bar([-X, -Y + .2], [X, -Y + .2]), bar([-X * .62, -Y + .1], [-X * .62, Y - .1]), bar([X * .62, -Y + .1], [X * .62, Y - .1])].map(([a, b, r]) => [on(a), on(b), r])
  const wheel = k => [k * (w - 1.1), high - .45, .55], loop = (p, q) => tube([p, mid(p, q), q], .055).sides(4).steps(2)
  return part('portal').emit(iron('chord').shape(rods([...posts, beam].flatMap(g => g.posts), { sides: 5 })), here).emit(iron('web').shape(rods([...posts, beam].flatMap(g => g.webs))), here)
    .emit(part('block').marks('stone').tint('stone').shade('slate').shape(weld(...[-w, w].map((x, k) => [box({ width: 1.5, height: 1.7, depth: 1.5, edge: .1, taper: .16 }), { at: [x, -1.1, 0], turn: 8 - 14 * k }]))), here)
    .emit(plated('leaf', PAINT).grain(1.2).wear(.8).shape(weld([leaf, hung])), here).emit(iron('bar').shape(weld(rods(bars_, { sides: 4 }), tube(u => { const [x, y] = hole(u * TAU); return on([x * 1.04, y * 1.04, 0]) }, .1).sides(5).steps(48))), here)
    .emit(iron('wheel').shape(weld(...[-1, 1].map(k => [lathe([[0, -.09], [.44, -.09], [.34, 0], [.44, .09], [0, .09]], { sides: 14, edge: .02 }), { at: wheel(k), tilt: 90 }]))), here)
    // One chain still holds. The other one has broken: a piece of it hangs from the wheel, and one from the leaf.
    .emit(part('chain').marks('bark').tone('rings').tint('bark').shade('ink').shape(weld(loop(add(wheel(1), [.4, 0, 0]), on([X * .82, Y, .12])), loop(add(wheel(1), [-.3, .3, 0]), add(tops[1], [1.5, -.1, .2])), loop(add(tops[1], [1.5, -.1, .2]), [w + 1.25, 4.6, .3]), tube([add(wheel(-1), [-.4, 0, 0]), add(wheel(-1), [-.42, -1.2, .05]), add(wheel(-1), [-.36, -2.3, 0])], .055).sides(4).steps(3), tube([on([-X * .82, Y, .12]), on([-X * .84, Y - .3, .42]), on([-X * .84, .1, .36]), on([-X * .8, -Y - 1.1, .3])], .055).sides(4).steps(6))), here)
    .emit(weight({ size: .82, seed: 61 }), aloft([[w + 1.25, 3.3, .3, 20]])).emit(weight({ size: .82, seed: 62 }), aloft([[-w - 1.1, -.12, 1.3, 70]]))
    .emit(creep([[add(tops[0], [-1.5, .3, 0]), add(tops[1], [.6, .3, 0])], [[-w, 1, .2], add(tops[0], [0, -1.5, .2])], [on([-X, Y]), on([X * .2, Y])]], { leaves: 9, strands: 15, long: 1.7, size: .36, wide: .4, seed: 70 + seed }), here)
})
// #endregion

// ---------------------------------------------------------------- what lies about

// #region scrap
// Large pieces, as high as a hut, half sunk. Each of them is one surface or two, and the rules of the region put them where something has been taken apart.
const gearShape = (r, teeth, { deep = .5, hub = .24, spokes = 6, from = 0, to = 1 } = {}) => shape('gear', () => {
  const s = new Sheet(), n = teeth * 4, near_ = Math.round(n * (to - from)), k = i => (i % 4 < 2 ? 1 : .86), row = (radius, z, own = () => 1) => { const first = s.along.length; for (let i = 0; i <= near_; i++) { const a = (from + i / n) * TAU; s.vertex([radius * own(i) * Math.sin(a), radius * own(i) * Math.cos(a), z], radius / r, i / n) } return first }, join = (a, b) => { for (let i = 0; i < near_; i++) s.index.push(a + i, b + i, a + i + 1, a + i + 1, b + i, b + i + 1) }
  const A = row(r * .68, -deep / 2), B = row(r, -deep / 2, k), B2 = row(r, -deep / 2, k), C2 = row(r, deep / 2, k), C = row(r, deep / 2, k), D = row(r * .68, deep / 2), D2 = row(r * .68, deep / 2), A2 = row(r * .68, -deep / 2); join(A, B); join(B2, C2); join(C, D); join(D2, A2)
  for (let q = 0; q < spokes; q++) { const a = (q + .5) / spokes; if (a < from + .02 || a > to - .02) continue; const c = Math.cos(a * TAU), n_ = Math.sin(a * TAU), w = r * .075, first = s.along.length; for (const [d, wide] of [[r * hub * .8, 1.5], [r * .7, 1]]) for (const [x, z] of [[-w, -deep * .3], [w, -deep * .3], [w, deep * .3], [-w, deep * .3]]) s.vertex([d * n_ + x * wide * c, d * c - x * wide * n_, z], d / r, .5); s.weave(first, 2, 4, true); const own = s.index.splice(-24).reverse(); s.index.push(...own) }
  return s
}).facets()
export const cog = asks('cog', { size: 2.5, teeth: 17, seed: 1 }, ({ size: r, teeth, seed }) => part('cog').emit(plated('rim', seed % 2 ? PAINT : blend('stain', 'slate', .4)).grain(.7).shape(weld([gearShape(r, teeth, { deep: r * .22, from: seed % 3 === 1 ? .07 : 0, to: seed % 3 === 1 ? .88 : 1 }), { at: [0, r * .55, 0], roll: 40 * seed }], [lathe([[0, -r * .2], [r * .25, -r * .2], [r * .25, r * .2], [r * .13, r * .22], [r * .13, r * .1], [0, r * .1]], { sides: 12 }), { at: [0, r * .55, 0], tilt: 90 }])).tilt(9 + 5 * (seed % 3)), here)
  .emit(creep([[[-r * .8, r * .9, .1], [-r * .3, r * 1.45, 0], [r * .4, r * 1.42, -.1]]], { leaves: 6, strands: 9, long: 1.1, seed: 20 + seed }), here))
// A drum for cables. Some of its cable is still wound around it.
export const spool = asks('spool', { size: 1.7, lies: false, seed: 1 }, ({ size: r, lies, seed }) => { const side = lies ? { at: [0, .1, 0], tilt: 6 } : { at: [0, r * .9, 0], roll: 90, tilt: 7 }, w = r * .62, disc = y => lathe([[r * .3, y - .07], [r, y - .07], [r, y + .07], [r * .3, y + .07]], { sides: 20 }), rng = random('spool' + seed), end = rng(1, 2)
  return part('spool').emit(part('wood').marks('bark').tint(blend('wood', 'stain', .55)).shade('bark').shape(weld([disc(w), side], [disc(-w), side])), here)
    .emit(part('cable').marks('bark').tone('rings').tint('bark').shade('ink').shape(weld([lathe([[r * .3, -w], ...Array.from({ length: 9 }, (_, i) => [r * (.56 + .05 * (i % 2)), -w + 2 * w * (i + .5) / 9]), [r * .3, w]], { sides: 18, edge: .02 }), side], tube([[r * .1, r * (lies ? .5 : 1.4), 0], [r * .7, r * .5, .3], [r * 1.4, .06, .5], [r * 2, .06, -.3 * end], [r * 2.6, .05, .5 * end]], .055).sides(4).steps(14))), here) })
// A bent pipe that comes out of the ground and ends in the air. Its mouth is full of soil, and something grows in it.
export const knee = asks('knee', { size: .75, high: 3, seed: 1 }, ({ size: r, high: h, seed }) => { const q = 1.3 * r, line = [[0, -.8, 0], [0, h * .5, 0], [0, h - q, 0], [0, h - q * .3, q * .45], [0, h, q * 1.4], [0, h + .1, q * 2.1 + .5]]
  return part('knee').emit(plated('pipe', seed % 2 ? blend('water', 'slate', .4) : PAINT).grain(1).shape(weld(tube(line, r).sides(12).steps(16).hollow(), tube([[0, h * .34, 0], [0, h * .34 + .28, 0]], r * 1.2).sides(12).steps(1), tube([line[4], add(line[4], unit(sub(line[5], line[4])), .24)], r * 1.2).sides(12).steps(1))), here)
    .emit(part('fern').marks('leaf').tint('under').shade('deep').fade('moss').sway(.3).shape(weld(...Array.from({ length: 8 }, (_, i) => { const a = i * 2.4, l = 1 + .5 * (i % 3) / 2, d = [.8 * Math.sin(a), .5, .7 + .5 * Math.cos(a)]; return frond(add(line[5], [0, r * .2, -.1]), d, l * (.7 + r * .6)) }))), here) })
// One leaf of a fern: a stalk that bends down, and points on both sides of it.
const frond = (from, way, long, wide = .24) => shape('frond', () => { const s = new Sheet(), d = unit(way), x = unit(cross([0, 1, 0], d)), n = 6; let before = null; for (let i = 0; i <= n; i++) { const u = i / n, p = add(add(from, d, long * u), [0, 1, 0], -long * .75 * u * u), w = long * wide * Math.sin(Math.PI * (.12 + .88 * u)) * (i % 2 ? 1 : .62), a = s.vertex(add(p, x, -w), u, 0), b = s.vertex(add(p, [0, 1, 0], .04), u, .5), c = s.vertex(add(p, x, w), u, 1); if (before) { const [e, f, g] = before; s.index.push(e, f, a, f, b, a, f, g, b, g, c, b) } before = [a, b, c] } return s })
// Plates that somebody has leaned against each other: bent, with ribs on their backs and rivets along their seams, and with corners that rust has eaten.
export const plates = asks('plates', { size: 2.6, seed: 1 }, ({ size: a, seed }) => {
  const rng = random('plates' + seed), all = [0, 1, 2].map(k => ({ w: a * rng(.7, 1.1), h: a * rng(.75, 1.25), bow: rng(-.3, .5), at: [rng(-.6, .6), -.25, (k - 1) * .5], tilt: (k - 1) * 13 + rng(-24, 14), turn: rng(-30, 30), roll: rng(-14, 14) })), n = 7, ribs = [], heads = []
  const sheets = all.map(({ w, h, bow, ...where }, k) => {
    const on = (u, v, z = 0) => [w * u, h * v, bow * (4 * u * u - .5) + .1 * v + z], gone = (u, v) => Math.abs(u) + Math.abs(v - .5) > .74 + .22 * noise(u * 3 + 7 * k + seed, v * 3) || noise(u * 4 + 3 * k, v * 4 + 9 * seed) > .84
    for (const v of [.28, .72]) ribs.push([rods([-.44, -.15, .15].map(u => [on(u, v, -.07), on(u + .3, v, -.07), .055]), { sides: 4 }), where]); for (let q = 0; q < 6; q++) heads.push([lathe([[0, .0], [.07, 0], [.05, .06], [0, .07]], { sides: 5, edge: 0 }), { ...where, at: where.at }, on(-.42 + .168 * q, .5, .01)])
    return [shape('plate', () => { const s = new Sheet(); for (const z of [.025, -.025]) for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) s.vertex(on(i / n - .5, j / n, z), j / n, i / n); for (const side of [0, 1]) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (gone((i + .5) / n - .5, (j + .5) / n)) continue; const p = side * (n + 1) ** 2 + j * (n + 1) + i, q = p + 1, r = p + n + 1, t = r + 1; side ? s.index.push(p, r, q, q, r, t) : s.index.push(p, q, r, q, t, r) } return s }), where]
  })
  return part('plates').emit(plated('plate', blend('slate', 'stain', .35)).grain(.8).shape(weld(...sheets)), here).emit(iron('rib').shape(weld(...ribs)), here)
    .emit(iron('rivet').shape(weld(...heads.map(([what, where, p]) => [weld([what, { at: p, tilt: 90 }]), where]))), here).emit(creep([[[-a * .42, a * .56, .3], [-.1, a * .74, .1], [a * .35, a * .52, -.1]]], { leaves: 7, strands: 14, long: 1.1, seed: 24 + seed }), here)
})
// A lattice post that carried wires. It leans, and its wires end in the grass.
export const pylon = asks('pylon', { high: 8, lean: 14, seed: 1 }, ({ high: h, lean, seed }) => { const rng = random('pylon' + seed), l = Math.tan(lean / 360 * TAU) * h, top = [l, h, 0], g = girder([0, -.6, 0], top, { bays: 9, wide: u => .42 - .3 * u, thick: .06, web: .034 }), arm = (k, y) => add(mid([0, 0, 0], top, y), [0, .06, k]), arms = [.78, .92].flatMap(y => [[arm(-1.5, y), arm(1.5, y), .055], [arm(-1.4, y), mid([0, 0, 0], top, y - .1), .03], [arm(1.4, y), mid([0, 0, 0], top, y - .1), .03]])
  const wire = (from, k) => { const x = rng(1.4, 3.2) * k; return tube([from, add(from, [.25 * x, -h * .32, .2]), add(from, [.7 * x, -h * .68, .5]), [from[0] + 1.2 * x, .05, from[2] + .8], [from[0] + 1.9 * x, .05, from[2] + rng(-.6, .8)]], .032).sides(3).steps(10) }
  return part('pylon').emit(iron('post').shape(rods([...g.posts, ...g.webs, ...arms])), here).emit(part('clay').marks('skin').tone('white').tint('foam').shade('water').shape(weld(...[.78, .92].flatMap(y => [-1.42, -.8, .8, 1.42].map(k => [lathe([[0, -.02], [.1, .02], [.12, .1], [.05, .2], [0, .2]], { sides: 7, edge: .01 }), { at: add(arm(k, y), [0, .05, 0]) }])))), here)
    .emit(iron('wire', 'bark').sway(.12).shape(weld(wire(arm(1.42, .92), 1), wire(arm(-1.42, .78), -1), wire(arm(-1.42, .92), .6))), here).emit(creep([[[0, .4, 0], mid([0, 0, 0], top, .55)]], { leaves: 8, strands: 5, long: 1, seed: 30 + seed }), here) })
// #endregion

// #region small
// Small things, up to the height of a knee: a screw as large as a stool, a gear that lies flat, a chain, a spring, and a wheel that a hand could turn.
export const screw = asks('screw', { size: .42, seed: 1 }, ({ size: r, seed }) => part('screw').emit(plated('head', seed % 2 ? blend('slate', 'stain', .4) : PAINT).grain(1.3).shape(weld([lathe([[0, r * 1.15], [r * .92, r * 1.15], [r * 1.05, r * 1.02], [r * 1.05, r * .1], [r * .92, 0], [r * .5, 0]], { sides: 6, edge: .03 }).facets(), { at: [0, .16, 0], tilt: 5 }], [lathe([[r * .56, -1], ...Array.from({ length: 7 }, (_, i) => [r * (i % 2 ? .62 : .5), -.9 + i * .16]), [r * .5, .2]], { sides: 9, edge: 0 }), { at: [0, .16, 0], tilt: 5 }])), here))
export const flatcog = asks('flatcog', { size: 1, teeth: 13, seed: 1 }, ({ size: r, teeth, seed }) => part('flatcog').emit(plated('rim', blend('stain', 'slate', .3)).grain(1.2).shape(weld([gearShape(r, teeth, { deep: .26, spokes: 5 }), { at: [0, .05, 0], tilt: 90 }], [lathe([[0, .2], [r * .3, .2], [r * .3, -.2]], { sides: 9 }), {}])).tilt(3 * (seed % 3)), here))
export const links = asks('links', { n: 13, size: .3, seed: 1 }, ({ n, size: l, seed }) => { const rng = random('links' + seed), p = Array.from({ length: n }, (_, i) => { const u = i / (n - 1) - .5, a = seed * 1.3; return [2.1 * l * n * .42 * u * Math.cos(a) + .9 * Math.sin(5 * u + seed), .07 + .03 * (i % 2), 2.1 * l * n * .42 * u * Math.sin(a) + .8 * Math.sin(7 * u + 2 * seed)] }); return part('links').emit(iron('link', blend('ridge', 'stain', .4)).shape(weld(...p.map((q, i) => { const b = p[Math.min(n - 1, i + 1)], a = p[Math.max(0, i - 1)], t = Math.atan2(b[0] - a[0], b[2] - a[2]) * 360 / TAU; return [tube(u => { const w = u * TAU; return [l * .52 * Math.sin(w), 0, l * .95 * Math.cos(w)] }, l * .19).sides(4).steps(8), { at: q, turn: t, roll: i % 2 ? 78 + rng(-12, 12) : rng(-12, 12) }] }))), here) })
export const spring = asks('spring', { size: .3, turns: 5, seed: 1 }, ({ size: r, turns, seed }) => part('spring').emit(iron('coil', PAINT).shape(tube(u => { const a = u * turns * TAU, y = 2.7 * r * u, l = seed % 2 ? .35 : 0; return [r * Math.cos(a) + l * y, r * .2 + y * (seed % 2 ? .85 : 1), r * Math.sin(a)] }, r * .15).sides(5).steps(turns * 11)), here))
export const valve = asks('valve', { high: 1.1, seed: 1 }, ({ high: h, seed }) => part('valve').emit(iron('stem').shape(weld(lathe([[0, -.3], [.3, -.3], [.3, .2], [.16, .3], [.13, h * .8], [.2, h * .84], [.06, h * .9], [.05, h + .1], [0, h + .1]], { sides: 9 }), [lathe([[0, -.5], [.2, -.5], [.2, .5], [0, .5]], { sides: 9 }), { at: [0, .2, 0], tilt: 90, turn: 30 * seed }])), here)
  .emit(plated('wheel', PAINT).shape(weld([band(.38, .045, { sides: 5 }), { at: [0, h, 0], tilt: 8 }], rods([0, 1, 2].map(k => { const a = k / 3 * TAU + seed; return [[0, h, 0], [.38 * Math.sin(a), h - .05 * Math.cos(a), .38 * Math.cos(a)], .028] })))), here))
// Where something has come apart, its pieces lie together: two such groups, each of them one surface.
export const clutter = asks('clutter', { seed: 1 }, ({ seed }) => {
  const lay = list => list.reduce((made, [what, ...spots]) => made.emit(what, aloft(spots)), part('clutter'))
  return seed % 2 ? lay([[flatcog({ size: .92 }), [-.35, .02, -.3, 20]], [screw(), [.75, .02, .35, 50]], [spring({ size: .24 }), [-.55, .02, .95, 10]], [screw({ seed: 2, size: .2 }), [.35, .02, -.95, 0], [1.15, .02, -.35, 70]]])
    : lay([[links({ n: 11 }), [0, .02, .2, 30]], [valve({ high: .95 }), [-.7, .02, -.55, 0]], [spring({ seed: 2, size: .28 }), [.8, .02, -.35, 80]], [screw({ seed: 2, size: .26 }), [.25, .02, .85, 20]]])
})
// #endregion

// #region puddle
// Water that stands on iron has a skin with the colors of rust. And below the nets lies what the wind has broken out of them: shards like amber.
export const puddle = asks('puddle', { size: 1.5, seed: 1 }, ({ size, seed }) => { const disc = (k, y) => shape('puddle', () => { const s = new Sheet(), n = 15; s.vertex([0, y, 0], 0, .5); for (let i = 0; i < n; i++) { const a = i / n * TAU, r = size * k * (.62 + .62 * noise(Math.sin(a) * 1.3 + 7 * seed, Math.cos(a) * 1.3 + 3)); s.vertex([r * Math.sin(a), y, r * Math.cos(a)], 1, i / n) } for (let i = 0; i < n; i++) s.index.push(0, 1 + i, 1 + (i + 1) % n); return s }); return part('puddle').emit(part('mud').marks('bark').tint(blend('stain', 'bark', .45)).shade('bark').shape(disc(1.16, .02)), here).emit(part('skin').marks('film').tint('flower').fade('stain').shade('wine').shape(disc(1, .045)), here) })
export const shards = asks('shards', { n: 9, wide: 1.3, seed: 1 }, ({ n, wide, seed }) => { const lying = kind => shape('shards', () => { const s = new Sheet(), rng = random('shards' + seed); for (let i = 0; i < n; i++) { const a = rng(TAU), r = wide * Math.sqrt(rng()), l = rng(.12, .3), w = l * rng(.5, .8), t = rng(TAU), x = r * Math.sin(a), z = r * Math.cos(a), up = rng(.02, .14), c = Math.cos(t), e = Math.sin(t); if (i % 2 !== kind) continue; const o = s.along.length; for (const [p, q, h] of [[-l, 0, .02], [0, -w, .02 + up * .5], [l, 0, .02 + up], [0, w, .02 + up * .4]]) s.vertex([x + p * c + q * e, h, z - p * e + q * c], .5 + .5 * p / l, .5 + .4 * q / w); s.index.push(o, o + 1, o + 2, o, o + 2, o + 3) } return s }); return part('shards').emit(part('amber').marks('veil').tint('straw').shade('flower').fade('straw').tone('white').grain(.6).glow(.12).shape(lying(0)), here).emit(part('red').marks('veil').tint('flower').shade('red').fade('flower').tone('white').grain(.6).glow(.12).shape(lying(1)), here) })
// #endregion

// #region cord
// A piece of a cable as thick as an arm. It comes out of the ground and goes in again, so many of them in a row are one cable that lies in the grass. clamp: a stone with an iron strap holds it down.
export const cord = asks('cord', { long: 2.7, clamp: false, seed: 1 }, ({ long: l, clamp, seed }) => { const x = (seed % 3 - 1) * .16, made = part('cord').emit(iron('cable', 'bark').tone('rings').shape(tube([[0, -.14, -l / 2], [x, .04, -l * .3], [-.6 * x, .1, 0], [x, .05, l * .3], [0, -.14, l / 2]], .09).sides(6).steps(9)), here); return clamp ? made.emit(part('stone').marks('stone').tint('stone').shade('slate').shape(lathe([[0, -.3], [.46, -.3], [.42, .1], [.26, .2], [0, .2]], { sides: 6, edge: .03 }).facets()), here).emit(iron('strap').shape(tube([[-.3, .1, 0], [-.12, .27, 0], [.12, .27, 0], [.3, .1, 0]], .04).sides(4).steps(5)), here) : made })
// #endregion

// ---------------------------------------------------------------- traces of somebody

// #region traces
// The seat of whoever drove the crane. The lever is pushed all the way forwards, and a pair of gloves hangs on it. They are wet, and heavy enough. This is why it never stops.
export const lever = asks('lever', {}, () => part('lever').emit(plated('desk', PAINT).grain(1.4).shape(weld([box({ width: 1.5, height: .95, depth: .7, edge: .04, taper: .12 }), { at: [0, -.05, 0] }], [box({ width: 1.3, height: .5, depth: .08, edge: .02 }), { at: [0, .85, -.24], tilt: -24 }], [box({ width: .5, height: .5, depth: .5, edge: .05 }), { at: [.1, -.05, 1.15] }])), here)
  .emit(iron('stick').shape(weld(tube([[.32, .85, .05], [.34, 1.2, .3], [.36, 1.36, .62]], .035).sides(6).steps(6), [orb({ size: .13, detail: 1 }), { at: [.36, 1.31, .62] }], tube([[-.3, .85, .05], [-.31, 1.25, .02], [-.32, 1.52, -.08]], .035).sides(6).steps(6), [orb({ size: .13, detail: 1 }), { at: [-.32, 1.47, -.08] }], [lathe([[0, 0], [.16, 0], [.16, .04], [0, .05]], { sides: 14 }), { at: [-.3, 1.05, -.12], tilt: 66 }], [lathe([[0, 0], [.16, 0], [.16, .04], [0, .05]], { sides: 14 }), { at: [.1, 1.05, -.12], tilt: 66 }])), here)
  .emit(part('glove').marks('skin').tint('flower').shade('wine').fade('red').shape(weld(...[-1, 1].flatMap(k => { const x = .36 + .085 * k, z = .58 + .05 * k; return [tube([[x - .02 * k, 1.37, z], [x + .03 * k, 1.24, z + .05], [x + .05 * k, 1.06, z + .05]], u => [.055 + .035 * u, .035 + .02 * u]).sides(7).steps(5), ...[-1.5, -.5, .5, 1.5].map(f => tube([[x + .05 * k + f * .032, 1.08, z + .05], [x + .055 * k + f * .04, .99, z + .06], [x + .055 * k + f * .042, .9 + .02 * Math.abs(f), z + .05]], .019).sides(5).steps(3)), tube([[x + .02 * k, 1.17, z + .08], [x - .05 * k, 1.09, z + .13], [x - .06 * k, 1.02, z + .12]], .02).sides(5).steps(3)] }))), here))
// Somebody has counted. Every stroke is a breath that they caught, and every row is a year. The last row has no end.
export const tally = asks('tally', { seed: 1 }, ({ seed }) => { const rng = random('tally' + seed), tilt = -19, a = tilt / 360 * TAU, at = (x, y, z = .055) => [x, y * Math.cos(a) + z * -Math.sin(a), y * Math.sin(a) + z * Math.cos(a)], marks_ = []; for (let row = 0; row < 9; row++) { const n = row < 8 ? 22 - rng.int(0, 5) : 7; let x = -.62; for (let k = 0; k < n; k++) { const y = 1.62 - row * .155, w = rng(-.012, .012); if (k % 5 === 4) marks_.push([at(x - .25, y + .02), at(x - .01, y + .085), .009]); else marks_.push([at(x, y), at(x + w, y + .1), .009]); x += k % 5 === 4 ? .035 : .052 } }
  return part('tally').emit(plated('plate', blend('slate', 'stone', .4)).wear(.35).grain(.7).shape(weld([box({ width: 1.55, height: 1.95, depth: .06, edge: .02 }), { at: [0, -.1, 0], tilt }])), here).emit(part('stroke').tint('light').shade('stone').tone('white').shape(rods(marks_, { sides: 3 })), here).emit(iron('nail').shape(weld([lathe([[.012, .0], [.02, .2], [0, .34]], { sides: 5 }), { at: [.72, .02, .5], tilt: 80, turn: 30 }])), here) })
// What the gleaners have carried together: screws, lids, springs, glass, and whatever else shines.
export const heap = asks('heap', { size: 1, seed: 1 }, ({ size, seed }) => { const rng = random('heap' + seed), n = 36, spot = i => { const r = 1.05 * Math.sqrt((i + .5) / n), a = i * 2.4; return [r * Math.sin(a), .62 * (1 - r) ** 1.1 + .02, r * Math.cos(a)] }, bits = (from, make) => weld(...Array.from({ length: n }, (_, i) => i).filter(i => i % 4 === from).map(i => [make(i), { at: spot(i), turn: rng(360), tilt: rng(-60, 60), roll: rng(-50, 50), size: rng(.7, 1.3) }]))
  return part('heap').size(size).emit(plated('screws', blend('slate', 'stone', .5)).wear(.2).shape(bits(0, () => weld(lathe([[0, .1], [.09, .1], [.09, .16], [0, .16]], { sides: 6, edge: 0 }), lathe([[.04, -.14], [.04, .1]], { sides: 6, edge: 0 })))), here).emit(part('lids').marks('opal').tint('stone').shade('slate').fade('sky').shape(bits(1, () => lathe([[0, 0], [.13, 0], [.14, .03], [.09, .05], [0, .06]], { sides: 8, edge: 0 }))), here)
    .emit(iron('rings', PAINT).shape(bits(2, i => i % 8 === 2 ? tube(u => { const a = u * TAU; return [.11 * Math.cos(a), .02, .11 * Math.sin(a)] }, .02).sides(3).steps(9) : tube(u => { const a = u * 3 * TAU; return [.07 * Math.cos(a), .22 * u, .07 * Math.sin(a)] }, .014).sides(3).steps(13))), here).emit(part('glass').tint('mint').fade('light').shade('water').glow(.45).shape(bits(3, () => turned([[0, 0], [.05, .01], [.07, .07], [.03, .13], [.03, .17], [0, .17]]).sides(5).steps(4))), here) })
// #endregion

// ---------------------------------------------------------------- what still moves

// #region ball
// The ball on the mast. It falls when the shell begins to breathe, stays down as long as it breathes, and is wound up again, one tooth of the wheel after the other. When it has come to the top, the next breath is near.
// out: seconds since the last breath began (breath.js).
export const ballAt = out => { const [low, high] = MAST.track, fall = hold(out / 1.7), up = hold((out - 38) / 136), tooth = Math.floor(up * 68), step = up * 68 - tooth; return out < 38 ? high - (high - low) * fall * fall + (fall === 1 ? .7 * Math.exp(-(out - 1.7) * 1.5) * Math.abs(Math.sin((out - 1.7) * 4)) : 0) : lerp(low, high, (tooth + soft(.55, .9, step)) / 68) }
const ballBody = part('ball').emit(plated('skin', PAINT).grain(1).shape(orb({ size: 2.7, detail: 3 }).steps(3)).lift(-1.35), here).emit(iron('belt', 'dark').shape(weld(band(1.36, .1, { sides: 5 }), [band(1.36, .06, { sides: 5 }), { tilt: 90 }], [band(1.36, .06, { sides: 5 }), { tilt: 90, turn: 90 }], [lathe([[.62, -1.62], [.62, -1.1], [.75, -1.1], [.75, -1.62]], { sides: 12 }), {}], [lathe([[.62, 1.1], [.62, 1.62], [.75, 1.62], [.75, 1.1]], { sides: 12 }), {}])), here)
const up_ = unit(sub(onMast(1), onMast(0)))
export const ball = out => part('timeball').follow(live(c => onMast(ballAt(out(c.t))))).turn(Math.atan2(up_[0], up_[2]) * 360 / TAU).tilt(Math.acos(up_[1]) * 360 / TAU).emit(poured('ball', ballBody, 700), here)
// #endregion

// #region tram
// Two small cars on rails. They brought the nets' catch to the tank, stop where somebody used to load them, wait, nod, and go on with nothing on them.
// line: the points of their round, as [x, y, z], closed. stops: shares of the round.
const closed = list => { const n = list.length, sum = [0]; for (let i = 0; i < n; i++) sum.push(sum[i] + far(list[i], list[(i + 1) % n])); const long = sum[n]; return { long, at: s => { const g = ((s % long) + long) % long; let a = 0, b = n; while (b - a > 1) { const m = a + b >> 1; if (sum[m] <= g) a = m; else b = m } return mid(list[a], list[(a + 1) % n], (g - sum[a]) / (sum[a + 1] - sum[a] || 1)) } } }
export const rails = asks('rails', { gauge: .8, gone: [] }, (list, { gauge, gone }) => {
  const { long, at } = closed(list), n = Math.round(long / 1.1), m = Math.round(long / 1.6), out = (s, k, y = 0) => { const p = at(s), q = at(s + .4), d = unit(sub(q, p)); return [p[0] + d[2] * k, p[1] + y, p[2] - d[0] * k] }, lost = u => gone.some(([a, b]) => u > a && u < b), rail = []
  for (let i = 0; i < m; i++) for (const k of [-gauge / 2, gauge / 2]) if (!lost((i + (k > 0 ? .5 : 0)) / m)) rail.push([out(i / m * long, k, .11), out((i + 1) / m * long, k, .11), .045])
  return part('rails').emit(iron('rail', blend('stain', 'red', .2)).shape(rods(rail)), here).emit(part('sleeper').marks('bark').tint('bark').shade('ink').fade('barkHi').shape(shape('sleepers', () => { const s = new Sheet(), rng = random('sleepers'); for (let i = 0; i < n; i++) { if (lost(i / n) || rng() < .06) continue; const c = out(i / n * long, rng(-.08, .08), .015), a = out(i / n * long, .72, .015), d = unit(sub(a, c)), x = d.map(v => v * .72), z = [d[2] * .1, 0, -d[0] * .1], first = s.along.length; for (const [p, q, h] of [[-1, -1, -.12], [1, -1, -.12], [1, 1, -.12], [-1, 1, -.12], [-1, -1, .05], [1, -1, .05], [1, 1, .05], [-1, 1, .05]]) s.vertex([c[0] + p * x[0] + q * z[0], c[1] + h, c[2] + p * x[2] + q * z[2]], p * .5 + .5, q * .5 + .5); for (const [e, f, g, h] of [[4, 7, 6, 5], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) s.index.push(first + e, first + f, first + g, first + e, first + g, first + h) } return s }).facets()), here)
})
const tramBody = part('tram').emit(plated('bed', PAINT).grain(1.4).shape(weld([box({ width: 1.25, height: .16, depth: 2.1, edge: .03 }), { at: [0, .42, 0] }], [box({ width: 1, height: .42, depth: .34, edge: .04 }), { at: [0, .55, 1.0] }])), here)
  .emit(iron('cradle').shape(weld(...[-.75, -.35, .05, .45].map(z => tube(u => { const a = Math.PI * (.08 + .84 * u); return [-.82 * Math.cos(a), 1.12 - .56 * Math.sin(a), z] }, .035).sides(5).steps(10)), rods([[[-.8, 1.0, -.8], [-.8, 1.0, .5], .03], [[.8, 1.0, -.8], [.8, 1.0, .5], .03]]), tube([[0, .95, 1.02], [0, 1.5, 1.1], [0, 1.62, 1.3]], .035).sides(5).steps(6))), here)
  .emit(part('lamp').tint('flower').fade('light').shade('red').glow(.9).shape(orb({ size: .26, detail: 2 }).steps(2)).follow([0, 1.47, 1.36]), here)
const tramWheel = part('wheel').emit(iron('rim', blend('stain', 'ridge', .5)).shape(weld([lathe([[0, -.06], [.3, -.06], [.3, .03], [.36, .03], [.36, .07], [0, .07]], { sides: 14, edge: .01 }), { roll: 90 }])), here)
// Where a car is after t seconds: how far it has gone (s), how much of a pause is over (w), its place, and how it is turned.
export const tramAt = (list, { stops = [], speed = 1.15, wait = 5, late = 0 } = {}) => {
  const { long, at } = closed(list), marks_ = [...stops].sort((a, b) => a - b).map(q => q * long), round = long / speed + wait * marks_.length
  // How far has it gone after so many seconds? It rolls, brakes, waits, and rolls on. The way itself is a line of pieces, and every piece takes its own time.
  const gone = t => { let left = (((t + late * round) % round) + round) % round, from = 0; for (const stop of [...marks_, long]) { const d = stop - from, need = d / speed; if (left < need) { const u = left / need, edge = Math.min(.5, 2 / need); return [from + d * (u < edge ? u * u / (2 * edge) / (1 - edge) : u > 1 - edge ? 1 - (1 - u) ** 2 / (2 * edge) / (1 - edge) : (u - edge / 2) / (1 - edge)), 0] } left -= need; if (stop < long && left < wait) return [stop, left / wait]; if (stop < long) left -= wait; from = stop } return [long, 0] }
  return Object.assign(t => { const [s, w] = gone(t), a = at(s - .5), b = at(s + .5); return { s, w, p: mid(a, b), turn: Math.atan2(b[0] - a[0], b[2] - a[2]) * 360 / TAU, tilt: Math.asin(hold((a[1] - b[1]) / far(a, b), -1, 1)) * 360 / TAU } }, { round })
}
const CAR = poured('car', tramBody, 700), WHEEL = poured('wheel', tramWheel, 160)          // both cars share them
export const tram = asks('tram', { stops: [], speed: 1.15, wait: 5, late: 0 }, (list, how) => {
  const law = tramAt(list, how), kept = { t: null, v: null }, now = t => { if (kept.t !== t) { kept.t = t; kept.v = law(t) } return kept.v }
  return part('tram').follow(live(c => add(now(c.t).p, [0, .14, 0]))).turn(live(c => now(c.t).turn)).tilt(live(c => now(c.t).tilt)).emit(part('body').tilt(live(c => 5 * Math.sin(Math.PI * now(c.t).w) ** 2)).emit(CAR, here), here)
    .emit(part('axle').tilt(live(c => now(c.t).s / .3 * 360 / TAU % 360)).emit(WHEEL, here), aloft([[-.4, .34, .72], [.4, .34, .72], [-.4, .34, -.72], [.4, .34, -.72]]))
})
// #endregion

// #region watchers
// Posts with a bud of iron leaves. When somebody comes, the first one opens its eye. Each of the others looks at the one before it, and opens as well, so the message runs through the whole yard, faster than anybody can walk.
export const watchpost = asks('watchpost', { high: 7.4 }, ({ high }) => part('watchpost').emit(iron('post', blend('ridge', 'stain', .3)).shape(weld(tube([[0, -.8, 0], [.06, high * .4, .04], [-.03, high * .8, 0], [0, high, 0]], u => .22 - .10 * u).sides(7).steps(12), ...[0, 1, 2].map(k => { const a = k / 3 * TAU; return tube([[.08 * Math.sin(a), high * .42, .08 * Math.cos(a)], [.55 * Math.sin(a), high * .18, .55 * Math.cos(a)], [1.35 * Math.sin(a), -.4, 1.35 * Math.cos(a)]], .06).sides(5).steps(7) }))), here)
  .emit(plated('collar', PAINT).shape(weld([lathe([[.12, 0], [.5, .1], [.56, .22], [.36, .34], [.16, .4]], { sides: 12, edge: .02 }), { at: [0, high - .2, 0] }], [lathe([[1, -.6], [1, .05], [.8, .28], [.3, .4], [.3, .7]], { sides: 9 }), {}])), here).emit(creep([[[.1, .6, .1], [.05, high * .55, 0]]], { leaves: 9, strands: 6, long: .9, seed: 60 }), here))
const LEAF = shape('budleaf', () => { const s = new Sheet(), n = 6; for (let j = 0; j <= n; j++) { const u = j / n, w = .34 * Math.sin(Math.PI * (.14 + .86 * u)) ** .8, y = 1.42 * u, z = .34 * Math.sin(Math.PI * .92 * u); for (const q of [-1, 0, 1]) s.vertex([w * q, y, z - .10 * q * q], u, .5 + .5 * q) } s.weave(0, n + 1, 3, false); return s })
export const watchers = asks('watchers', { high: 7.4, near: 15 }, (list, { high, near: within }) => {
  // The first one looks for the visitor. Every other one asks when the one before it has opened, and needs a moment itself.
  const eyes = part('watcher').state({ open: 0 }).act(({ self, i, near, world, dt }) => {
    const all = world.watch ??= []; if (i === 0 && near('traveler', within).length) self.since ??= 0
    if (i && (all[i - 1] ?? 0) > .55) self.since ??= 0
    if (self.since !== undefined) self.open += (1 - self.open) * (1 - Math.exp(-2.4 * dt)); all[i] = self.open
  })
    .emit(part('eye').shape(orb({ size: .8, detail: 2 }).steps(2)).tint('flower').fade('light').shade('red').lift(-.36).glow(live(({ up, t }) => up.self.open * (.85 + .12 * Math.sin(2.1 * t + up.i)))), here)
    .emit(plated('leaf', blend('slate', 'stain', .3)).shape(LEAF).follow([0, 0, .40]).tilt(live(({ up, t, i }) => -9 + 82 * up.self.open + 1.5 * Math.sin(1.7 * t + i))), aloft(Array.from({ length: 7 }, (_, i) => [0, -.45, 0, i / 7 * 360])))
  return part('watch').emit(eyes, aloft(list.map(([x, y, z]) => [x, y + high + .45, z])))
})
// #endregion

// ---------------------------------------------------------------- who lives here

// #region burrower
// A porter has made a boiler its burrow, and looks out of it. When somebody comes near, it draws back into the dark. If he stays for a while, it comes out again and looks at him.
export const burrower = asks('burrower', { deep: 1.7 }, ({ deep }) => part('burrower').state({ out: 1, trust: 0 }).act(({ self, near, dt }) => {
  const [who] = near('traveler', 7); self.trust = hold(self.trust + (who ? dt / 9 : -dt / 40)); const want = who && self.trust < .8 ? 0 : 1; self.out += (want - self.out) * (1 - Math.exp(-(want ? .5 : 4) * dt))
}).emit(part('porter').push(live(({ up, t }) => deep * ((up.self?.out ?? 1) - 1) + .10 * Math.sin(.7 * t))).turn(live(({ t }) => 5 * Math.sin(.31 * t) + 3 * Math.sin(.83 * t))).tilt(live(({ t }) => 1.6 * Math.sin(.9 * t))).emit(poured('hide', kit.porter({ legs: false, load: false }), 2400), here), here))
// #endregion

// #region gleaners
// Small ones that carry shards from the nets to their heap, one behind the other, and come back with nothing. They wait if somebody stands in their way. line: [x, y, z] from the nets to the heap.
export const gleaners = asks('gleaners', { n: 6, speed: .55 }, (line, { n, speed }) => {
  const sum = [0]; for (let i = 1; i < line.length; i++) sum.push(sum[i - 1] + far(line[i], line[i - 1])); const long = sum.at(-1), at = s => { const g = hold(s, 0, long); let i = 1; while (i < line.length - 1 && sum[i] < g) i++; return mid(line[i - 1], line[i], (g - sum[i - 1]) / (sum[i] - sum[i - 1])) }
  // gone runs from 0 to twice the length: there with a load, and back without one.
  const spot = (self, i) => { const g = self.gone ?? i / n * 2 * long, there = g < long, s = there ? g : 2 * long - g, a = at(s - .15), b = at(s + .15), side = there ? .18 : -.18, d = unit(sub(b, a)); return { p: add(mid(a, b), [d[2] * side, 0, -d[0] * side]), turn: Math.atan2(b[0] - a[0], b[2] - a[2]) * 360 / TAU + (there ? 0 : 180), there } }
  return part('gleaners').emit(part('small').state({ duck: 0 }).follow(live(({ self, i }) => spot(self, i).p)).turn(live(({ self, i }) => spot(self, i).turn)).act(({ self, i, near, dt, rng }) => { self.gone ??= i / n * 2 * long; self.pace ??= rng(.85, 1.2); const stop = near('traveler', 1.5).length > 0; self.duck += ((stop ? 1 : 0) - self.duck) * (1 - Math.exp(-6 * dt)); self.moves = 1 - self.duck; self.gone = (self.gone + speed * self.pace * self.moves * dt) % (2 * long) })
    .emit(part('body').roll(live(({ up, t }) => 6 * Math.sin(11 * t + 2 * up.i) * (up.self?.moves ?? 1))).size(live(({ up }) => { const k = up.self?.duck ?? 0; return [1.5 + .25 * k, 1.5 - .6 * k, 1.5 + .25 * k] }))
      .emit(poured('laden', kit.gleaner({ seed: false }).emit(part('shard').marks('veil').tint('flower').shade('red').fade('straw').glow(.35).shape(shape('shard', () => { const s = new Sheet(); for (const p of [[-.16, .30, -.06], [.02, .27, -.16], [.19, .33, -.02], [.0, .36, .14]]) s.vertex(p, .5, .5); s.index.push(0, 1, 2, 0, 2, 3); return s })), here), 420).size(live(({ up }) => spot(up.up.self ?? {}, up.up.i).there ? 1 : .001)), here)
      .emit(poured('empty', kit.gleaner({ seed: false }), 380).size(live(({ up }) => spot(up.up.self ?? {}, up.up.i).there ? .001 : 1)), here), here), aloft(Array.from({ length: n }, () => [0, 0, 0])))
})
// #endregion

// ---------------------------------------------------------------- what one hears

// #region song
// Five pipes on a chest of wind. Once every minute they play four tones, and the last one breaks off.
export const pipes = asks('pipes', {}, () => { const rows = [[-.62, 3.3, .17], [-.24, 2.5, .15], [.1, 1.9, .13], [.4, 1.5, .11], [.66, 1.15, .10]]; return part('pipes').emit(plated('chest', PAINT).grain(1.3).shape(weld(box({ width: 1.8, height: .8, depth: .8, edge: .05 }), [band(.3, .04, { sides: 5 }), { at: [.3, .42, .44], tilt: 90 }])), here)
  .emit(plated('pipe', blend('water', 'slate', .35)).grain(.9).shape(weld(...rows.map(([x, h, r], i) => tube([[x, .7, 0], [x, h * .6 + .3, 0], [x + (i === 0 ? .1 : 0), h + .4, i === 1 ? .12 : 0]], r).sides(9).steps(4).hollow()))), here).emit(part('mouth').tint('dark').shade('ink').shape(weld(...rows.map(([x, , r]) => [box({ width: r * 1.3, height: .1, depth: .05, edge: .01 }), { at: [x, 1.05, r * .92] }]))), here).tilt(-5).roll(4) })
const tone = (f, long, breaks = 0) => sound(({ t, k }) => { const w = 2 * Math.PI * f * t * (1 - breaks * k * k); return (Math.sin(w) + .28 * Math.sin(2 * w) + .10 * Math.sin(3 * w)) * (.9 + .1 * Math.sin(31 * t)) }).long(long).fade(.09, .45)
const SONG = tone(294, 1.5).followed(tone(349, 1.5), .1).followed(tone(262, 1.5), .1).followed(tone(220, 2.2, .06), .1).far(75)
// Something that happens again and again, always at the same moment of its round, is heard then: every, at which second of it, and how it sounds.
export const heard = (name, every, second, voice) => part(name).act(({ self, t, send }) => { const k = Math.floor((t - second) / every); if (self.round !== undefined && k !== self.round) send('sounds'); self.round = k }).voice('sounds', voice)
export const songs = () => heard('song', 60, 22, SONG)
export const craneSounds = () => part('creaks').emit(heard('thud', CRANE.cycle, 31.4, drum({ size: .95 }).loud(.5).with(struck({ size: 2.1, of: 'stone', form: 'block', hard: .3, lasts: .4 }), .22).far(110)), here).emit(heard('groan', CRANE.cycle, 11.2, struck({ size: 3.2, of: 'iron', form: 'bar', hard: .15, lasts: 2.4 }).far(70)), here)
export const relay = () => heard('relay', 7, 3, struck({ size: .12, of: 'iron', form: 'plate', hard: .9, lasts: .12 }).far(16))
export const hum = () => part('hum').voice(engine({ tone: 46, turns: .5 }).far(34))
// #endregion

export { iron, plated, PAINT, girder, here, stone, orb, box, bars, bolts, lattice, band, turned, live, over, kit, hold, craneStand, craneHead }
