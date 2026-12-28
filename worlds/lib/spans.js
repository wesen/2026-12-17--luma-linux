// What the ways of the large world need where there is no ground: boards on posts, stairs that hang on a wall, a bridge that has grown, a pipe that one can walk on, and the ceilings of what lies below.
// All of it follows lines of points [x, y, z], as the atlas gives them.
import { part, asks, random, noise, aloft, unit, cross, points as spots } from './core.js'
import { shape, Sheet, tube, orb } from './shapes.js'
import { hold, lerp, soft, TAU } from './earth.js'

const once = aloft([[0, 0, 0]]), add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
// A smooth line through points, and at every place of it the way ahead, the way to the right and the way up.
const lineOf = list => {
  const last = list.length - 1, sum = [0]; for (let i = 1; i <= last; i++) sum.push(sum[i - 1] + Math.hypot(...list[i].map((v, k) => v - list[i - 1][k])))
  const long = sum[last], at = d => { const g = hold(d, 0, long); let i = 1; while (i < last && sum[i] < g) i++; const t = (g - sum[i - 1]) / Math.max(1e-9, sum[i] - sum[i - 1]); return list[i].map((v, k) => lerp(list[i - 1][k], v, t)) }
  return { long, at, frame: d => { const a = at(d - .6), b = at(d + .6), ahead = unit(b.map((v, k) => v - a[k])), right = unit([-ahead[2], 0, ahead[0]]); return { p: at(d), ahead, right, up: unit(cross(right, ahead)) } } }
}
// A box with six flat sides, around a middle, along three directions.
const crate = (s, p, a, b, c, u = 0, v = 0) => { for (const [n, e, f] of [[a, b, c], [a.map(q => -q), c, b], [b, c, a], [b.map(q => -q), a, c], [c, a, b], [c.map(q => -q), b, a]]) { const m = add(p, n), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => s.vertex(add(add(m, e, i), f, j), u, v)); s.index.push(q[0], q[1], q[2], q[0], q[2], q[3]) } }

// #region bundle
// Many surfaces as one, so that the card gets one order for all of them. tints: a color for each of them, if they are not all alike.
export const bundle = (list, tints = null) => shape('bundle', o => {
  const made = list.map(s => (o.share ?? 1) === 1 ? s.mesh() : s.detail(o.share).mesh()), nc = made.reduce((n, m) => n + m.along.length, 0), ni = made.reduce((n, m) => n + m.index.length, 0), names = tints && [...new Set(tints)]
  const out = { position: new Float32Array(3 * nc), normal: new Float32Array(3 * nc), along: new Float32Array(nc), across: new Float32Array(nc), index: new Uint32Array(ni), ...tints && { hue: { list: names, share: new Float32Array(nc * names.length) } } }; let c = 0, i = 0
  made.forEach((m, k) => { out.position.set(m.position, 3 * c); out.normal.set(m.normal, 3 * c); out.along.set(m.along, c); out.across.set(m.across, c); for (const v of m.index) out.index[i++] = v + c; const n = m.along.length; if (tints) for (let v = 0, q = names.indexOf(tints[k]); v < n; v++) out.hue.share[(c + v) * names.length + q] = 1; c += n })
  return { finished: out }
})
// #endregion

// #region boards
// Boards from one point to the next, none of them quite like the others, with posts below and a rope on one side. foot: how far the posts reach down. rail: which side has the rope, 1 right, -1 left, 0 none.
export const boards = asks('boards', { wide: 2.2, foot: 2.4, rail: 1, seed: 1, stair: false }, (list, { wide, foot, rail, seed, stair }) => {
  const line = lineOf(list), step = stair ? .4 : .36, n = Math.floor(line.long / step)
  const plank = shape('boards', o => {
    const s = new Sheet(), rng = random('boards' + seed), every = (o.share ?? 1) < .3 ? 3 : 1
    for (let i = 0; i < n; i += every) { const f = line.frame((i + .5) * step), w = wide / 2 * (1 + .12 * (rng() - .5)), up = stair ? [0, 1, 0] : f.up, ahead = unit(add(f.ahead, f.right, .1 * (rng() - .5))), right = unit(cross(ahead, up)); if (rng() < .03) continue; crate(s, add(add(f.p, right, .12 * (rng() - .5)), up, -.05 + .02 * rng()), right.map(v => v * -w), up.map(v => v * .035), (stair ? unit([ahead[0], 0, ahead[2]]) : ahead).map(v => v * step * every * .44), rng(), rng()) }
    // Two beams below them.
    for (const side of [-.33, .33]) for (let d = 0; d < line.long; d += 1.5) { const a = line.frame(d), b = line.frame(Math.min(line.long, d + 1.5)), p = add(add(a.p, a.right, side * wide), [0, 1, 0], -.16), q = add(add(b.p, b.right, side * wide), [0, 1, 0], -.16), m = p.map((v, k) => (v + q[k]) / 2), h = q.map((v, k) => (v - p[k]) / 2); crate(s, m, h, [0, .07, 0], a.right.map(v => v * .05), .5, .5) }
    return s
  }).facets()
  const posts = Math.max(1, Math.round(line.long / 3.2)), post = (i, side) => { const f = line.frame((i + .5) / posts * line.long); return add(f.p, f.right, side * wide * .5) }
  const legs = shape('posts', () => { const s = new Sheet(), rng = random('posts' + seed); for (let i = 0; i < posts; i++) for (const side of [-1, 1]) { const p = post(i, side), high = side === rail ? 1.05 : .16, lean = [.06 * (rng() - .5), 0, .06 * (rng() - .5)]; crate(s, add(p, [0, (high - foot) / 2, 0]), [lean[0], (high + foot) / 2, lean[2]], [.065, 0, 0], [0, 0, .065], .4, .5) } return s }).facets()
  const rope = []; if (rail && posts > 1) for (let i = 0; i < posts; i++) { rope.push(add(post(i, rail), [0, 1, 0])); if (i < posts - 1) { const a = post(i, rail), b = post(i + 1, rail); rope.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .78, (a[2] + b[2]) / 2]) } }
  return part('boards').shape(bundle([plank, legs, ...rope.length ? [tube(rope, .028).sides(4).steps(rope.length * 3)] : []], ['wood', 'barkHi', 'straw'].slice(0, rope.length ? 3 : 2))).marks('bark').tint('wood').shade('stain')
})
// #endregion

// #region rootway
// A bridge that nobody has built: thick roots that have found the other side, wound around each other. Earth has gathered between them, and one walks on it.
export const rootway = asks('rootway', { wide: 2.6, strands: 6, thick: .62, seed: 1, hang: 26 }, (list, { wide, strands, thick, seed, hang }) => {
  const line = lineOf(list), rng = random('rootway' + seed), L = line.long
  const strand = i => { const turns = 1.2 + .8 * rng(), from = i / strands * TAU, wild = rng(.75, 1.3); return Array.from({ length: 17 }, (_, k) => { const u = k / 16, f = line.frame(lerp(-3, L + 3, u)), out = u < 0 || u > 1 ? 1 : 1 - Math.sin(Math.PI * u) ** .5, a = from + turns * TAU * u, r = wide * .47 * wild; return add(add(f.p, f.right, Math.cos(a) * r * (1 + .9 * out)), [0, 1, 0], -.95 + Math.min(.55, Math.sin(a) * r * .75) - 2.6 * out ** 3) }) }
  const floor = shape('earth', () => { const s = new Sheet(), n = Math.round(L / .9), m = 6; for (let i = 0; i <= n; i++) { const f = line.frame(i / n * L); for (let j = 0; j <= m; j++) { const v = j / m * 2 - 1, w = wide * .56 * (1 + .16 * (noise(i * .6 + 5, j * .1 + seed) - .5)); s.vertex(add(add(f.p, f.right, v * w), [0, 1, 0], -.02 - .55 * Math.max(0, Math.abs(v) - .62) ** 1.2 * 2 + .1 * (noise(i * .7, j * .9 + 3) - .5)), 1, 0) } } s.weave(0, n + 1, m + 1, false); s.index.reverse(); return s })
  const drops = Array.from({ length: hang }, () => { const f = line.frame(rng(.06, .94) * L), long = rng() ** 2 * 6.5 + 1.2, side = rng(-1, 1) * wide * .6, p = add(add(f.p, f.right, side), [0, 1, 0], -.9), q = rng(-.5, .5); return [p, add(p, [q * .4, -long * .4, .2]), add(p, [q, -long * .75, -.2]), add(p, [q * .7, -long, 0])] })
  return part('rootway')
    .emit(part('root').shape(bundle(Array.from({ length: strands }, (_, i) => tube(strand(i), u => thick * (1.45 - .85 * Math.sin(Math.PI * u) ** .7)).ridges(5, .1, 9).rough(.1, 1.2).sides(9).steps(44)))).marks('mossy').tint('barkHi').shade('dark'), once)
    .emit(part('earth').shape(floor).marks('mossy').tint('moss').shade('under').fade('moss'), once)
    .emit(part('drop').shape(bundle(drops.map(p => tube(p, u => .07 * (1 - .8 * u)).sides(4).steps(7)))).marks('bark').tint('bark').shade('dark'), once)
})
// #endregion

// #region pipeline
// A pipe as thick as a room, with flanges, on legs that reach down to the land. Somebody has laid boards on it. land(x, z) says where the legs have to end.
export const pipeline = asks('pipeline', { round: 1.55, wear: .75, seed: 1 }, (list, land, { round, wear, seed }) => {
  const line = lineOf(list), L = line.long, low = list.map(([x, y, z]) => [x, y - round - .12, z]), rng = random('pipe' + seed), rings = Math.round(L / 6.5), legs = []
  for (let d = 7; d < L - 6; d += rng(11, 15)) { const f = line.frame(d), y = land(f.p[0], f.p[2]); if (f.p[1] - y > 3.2) legs.push({ f, y, high: f.p[1] - y }) }
  const flange = shape('flange', () => { const s = new Sheet(); for (let i = 0; i <= rings; i++) { const f = line.frame(i / rings * L), c = add(f.p, [0, 1, 0], -round - .12), n = 14, first = s.along.length; for (const [r, d] of [[1.02, -.16], [1.2, -.16], [1.2, .16], [1.02, .16]]) for (let k = 0; k < n; k++) { const a = k / n * TAU; s.vertex(add(add(add(c, f.right, Math.cos(a) * round * r), f.up, Math.sin(a) * round * r), f.ahead, d), .5, k / n) } s.weave(first, 4, n, true) } return s }).facets()
  const frame = shape('legs', () => { const s = new Sheet(); for (const { f, high } of legs) { const c = add(f.p, [0, 1, 0], -round - .4); for (const side of [-1, 1]) { const top = add(c, f.right, side * round * .8), foot = add(add(f.p, f.right, side * (1.4 + high * .16)), [0, 1, 0], -high - 1), m = top.map((v, k) => (v + foot[k]) / 2), h = top.map((v, k) => (v - foot[k]) / 2); crate(s, m, h, f.right.map(v => v * .16), f.ahead.map(v => v * .16), .5, .5) } for (const k of [.3, .62]) if (high > 5) crate(s, add(f.p, [0, 1, 0], -high * k - round), f.right.map(v => v * (1.3 + high * .12 * k)), [0, .1, 0], f.ahead.map(v => v * .1), .5, .5) } return s }).facets()
  const walk = lineOf(list.map(([x, y, z]) => [x, y, z])), deck = shape('deck', () => { const s = new Sheet(); for (let d = .3; d < L - .3; d += .62) { const f = walk.frame(d); if (rng() < .07) continue; crate(s, add(f.p, f.up, -.05), f.right.map(v => v * -(.95 + .2 * rng())), f.up.map(v => v * .04), f.ahead.map(v => v * .25), rng(), .5) } return s }).facets()
  return part('pipeline')
    .emit(part('pipe').shape(tube(low, round).sides(16).steps(Math.round(L / 1.6))).marks('metal').grain(.6).tint('flower').shade('wine').fade('stone').wear(wear), aloft([[0, 0, 0]]))
    .emit(part('flange').shape(flange).marks('iron').tint('slate').shade('ridge').wear(wear), aloft([[0, 0, 0]]))
    .emit(part('legs').shape(frame).marks('iron').tint('slate').shade('ink').wear(wear), aloft([[0, 0, 0]]))
    .emit(part('deck').shape(deck).marks('bark').tint('wood').shade('stain'), aloft([[0, 0, 0]]))
})
// #endregion

// #region ceilings
// What closes a passage from above: the land as it was before the way was cut, and below it a rough vault. over(x, z) is the old height.
// The triangles of a sheet without those that lie in a gap: a ball, [x, y, z, radius].
const pierce = ({ index, position: P }, gaps) => { const out = []; for (let k = 0; k < index.length; k += 3) { const m = [0, 1, 2].map(q => (P[3 * index[k] + q] + P[3 * index[k + 1] + q] + P[3 * index[k + 2] + q]) / 3); if (!gaps.some(([x, y, z, r]) => Math.hypot(m[0] - x, .7 * (m[1] - y), m[2] - z) < r)) out.push(index[k], index[k + 1], index[k + 2]) } return out }
// gaps: [x, y, z, radius], where somebody can go out through the wall.
export const covered = asks('covered', { wide: 3.2, high: 3, tint: 'stone', land: ['lawn', 'under', 'stone'], gaps: [] }, (list, over, { wide, high, tint, land, gaps }) => {
  const line = lineOf(list), n = Math.max(2, Math.round(line.long / .8)), lid = shape('lid', () => { const s = new Sheet(), m = 8; for (let i = 0; i <= n; i++) { const f = line.frame(i / n * line.long); for (let j = 0; j <= m; j++) { const v = (j / m * 2 - 1) * wide * .8, p = add(f.p, f.right, v); s.vertex([p[0], Math.max(over(p[0], p[2]) + .05, f.p[1] + high + .7), p[2]], 1, 0) } } s.weave(0, n + 1, m + 1, false); s.index.reverse(); return s })
  const vault = shape('vault', () => { const s = new Sheet(), m = 10; for (let i = 0; i <= n; i++) { const f = line.frame(i / n * line.long); for (let j = 0; j <= m; j++) { const a = Math.PI * j / m, r = 1 + .16 * (noise(i * .7 + 9, j * .8) - .5); s.vertex(add(add(f.p, f.right, -Math.cos(a) * wide * .56 * r), [0, 1, 0], Math.sin(a) ** .7 * high * r - .25), i / n, j / m) } } s.weave(0, n + 1, m + 1, false); if (gaps.length) s.index = pierce(s, gaps); return s })
  return part('covered').emit(part('lid').shape(lid).marks('land').tint(land[0]).shade(land[1]).fade(land[2]), aloft([[0, 0, 0]])).emit(part('vault').shape(vault).marks('stone').tint(tint).shade('ridge'), aloft([[0, 0, 0]]))
})

// The roof of the Hollow: a mat of roots, earth and moss over the pit, with holes. In its middle is the largest one, and there the light comes in.
export const rootroof = asks('rootroof', { wide: 25, y: 29.5, eye: 4.6, holes: .3, seed: 4, hang: 60, ground: null }, (at, { wide, y, eye, holes, seed, hang, ground }) => {
  const rng = random('rootroof' + seed), sag = d => y + 2.2 * (1 - (d / wide) ** 2) - 1.6 * soft(eye + 5, eye, d), open = (x, z, d) => d < eye * (1 + .25 * (noise(x * .5 + 7, z * .5) - .5)) || d < wide * .93 && noise(x * .17 + 3, z * .17 + seed) > 1 - holes * (1 - .5 * d / wide)
  // At its edge it runs out into the land around it.
  const edge = (d, x, z) => ground ? lerp(sag(d), ground(x, z) + .12, soft(.6 * wide, .97 * wide, d)) : sag(d), u_ = (x, z) => noise(x * .11 + 5, z * .11)
  const mat = low => shape('mat', () => { const s = new Sheet(), rings = 26, n = 64, id = []; for (let i = 0; i <= rings; i++) for (let j = 0; j < n; j++) { const d = wide * (i / rings) ** .8, a = j / n * TAU, x = d * Math.sin(a), z = d * Math.cos(a); id.push(s.vertex([at[0] + x, edge(d, x, z) + (low ? -.9 - .8 * noise(x * .6, z * .6 + 4) : .9 * (noise(x * .3 + 2, z * .3) - .2)) * soft(1, .8, d / wide), at[1] + z], u_(x, z), (a / TAU * 9) % 1)) }
    for (let i = 0; i < rings; i++) for (let j = 0; j < n; j++) { const d = wide * ((i + .5) / rings) ** .8, a = (j + .5) / n * TAU; if (open(d * Math.sin(a), d * Math.cos(a), d)) continue; const A = i * n + j, B = i * n + (j + 1) % n, C = A + n, D = B + n; low ? s.index.push(A, B, C, B, D, C) : s.index.push(A, C, B, B, C, D) } return s })
  const beam = i => { const a = i / 15 * TAU + rng(-.2, .2), b = a + Math.PI * rng(.62, 1.38), p = Array.from({ length: 9 }, (_, k) => { const u = k / 8, x = lerp(Math.sin(a), Math.sin(b), u) * (wide + 2), z = lerp(Math.cos(a), Math.cos(b), u) * (wide + 2), d = Math.hypot(x, z), push = d < eye + 1.5 ? (eye + 1.5) / Math.max(d, .4) : 1; return [at[0] + x * push + rng(-.8, .8), sag(Math.min(wide, d * push)) - .7 - 3.4 * soft(wide - 1, wide + 2, d) + rng(-.5, .5), at[1] + z * push + rng(-.8, .8)] }); return tube(p, u => .34 + .55 * Math.abs(u - .5) + .1).ridges(4, .12, 7).rough(.12, 1).sides(8).steps(30) }
  const threads = Array.from({ length: hang }, () => { const a = rng(TAU), d = Math.sqrt(rng(.02, .95)) * wide, x = at[0] + d * Math.sin(a), z = at[1] + d * Math.cos(a), long = 1.5 + 11 * rng() ** 2.2, w = rng(-.7, .7); return [[x, sag(d) - .8, z], [x + w * .5, sag(d) - long * .4, z + .3], [x + w, sag(d) - long * .8, z - .2], [x + w * .8, sag(d) - long, z]] })
  return part('rootroof')
    .emit(part('top').shape(mat(false)).marks('bark').tint('ridge').shade('dark').fade('under').grain(.5), aloft([[0, 0, 0]])).emit(part('below').shape(mat(true)).marks('bark').tint('bark').shade('ink'), aloft([[0, 0, 0]]))
    .emit(part('beam').shape(bundle(Array.from({ length: 15 }, (_, i) => beam(i)))).marks('mossy').tint('barkHi').shade('dark'), once)
    .emit(part('thread').shape(bundle(threads.map(p => tube(p, u => .085 * (1 - .8 * u)).sides(4).steps(8)))).marks('bark').tint('bark').shade('dark'), once)
})

// The first chamber of the shell: a round room with a vault of nacre and three windows. windows: [degrees, height, radius].
export const chamber = asks('chamber', { wide: 7.4, high: 10.5, doors: [], windows: [], ribs: 14 }, (at, { wide, high, doors, windows, ribs }) => {
  const [x0, y0, z0] = at, shut = (a, h, r) => { const deg = a / TAU * 360, off = (d, w) => Math.abs(((deg - d) % 360 + 540) % 360 - 180) / 360 * TAU * r / w; return doors.some(([d, w, t]) => Math.hypot(off(d, w), h < t - w ? 0 : (h - t + w) / w) < 1 && h < t) || windows.some(([d, y, w]) => Math.hypot(off(d, w), (h - y) / w) < 1) }
  const skin = out => shape('chamber', () => { const s = new Sheet(), n = 190, m = 52; for (let i = 0; i <= m; i++) { const u = i / m, h = high * Math.sin(u * Math.PI / 2) ** 1.05 - 1.2 * (1 - u) ** 4, r = (wide + (out ? .9 : 0)) * Math.cos(u * Math.PI / 2) ** .62; for (let j = 0; j < n; j++) { const a = j / n * TAU, k = 1 + (out ? .055 : -.03) * Math.cos(ribs * a) ** 9; s.vertex([x0 + r * k * Math.sin(a), y0 + h + (out ? .7 * u : 0), z0 + r * k * Math.cos(a)], u, j / n) } }
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const u = (i + .5) / m, h = high * Math.sin(u * Math.PI / 2) ** 1.05, a = (j + .5) / n * TAU; if (shut(a, h, wide)) continue; const A = i * n + j, B = i * n + (j + 1) % n, C = A + n, D = B + n; out ? s.index.push(A, B, C, B, D, C) : s.index.push(A, C, B, B, C, D) } return s })
  const rim = windows.map(([d, y, w]) => { const a = d / 360 * TAU; return Array.from({ length: 15 }, (_, k) => { const b = k / 14 * TAU, h = y + Math.sin(b) * w, q = a + Math.cos(b) * w / wide, u = Math.asin(hold(h / high)) / (Math.PI / 2), r = (wide + .4) * Math.cos(u * Math.PI / 2) ** .62; return [x0 + r * Math.sin(q), y0 + h, z0 + r * Math.cos(q)] }) })
  return part('chamber').emit(part('nacre').shape(skin(false)).marks('stone').tint('foam').shade('petal').fade('light').grain(.4), aloft([[0, 0, 0]])).emit(part('hull').shape(skin(true)).marks('stone').tint('stone').shade('slate').fade('foam').grain(.35), aloft([[0, 0, 0]]))
    .emit(part('rim').shape(bundle(rim.map(p => tube(p, .5).sides(8).steps(40)))).marks('stone').tint('foam').shade('slate'), once)
})
// #endregion
export { lineOf, crate, orb, spots }
