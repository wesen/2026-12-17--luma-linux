// What the net of ways needs besides the land (net.js, trails.js): stones in the water, caves, a hollow log, a trunk that leans on another one, and the signs that somebody has left along a trail.
// Every maker gets a run of points { x, y, z, … } around its own middle.
import { part, asks, random, noise, aloft, over, unit } from './core.js'
import { Sheet, shape, stone, tube } from './shapes.js'
import * as kit from './kit.js'
import { hold, lerp, soft, TAU } from './earth.js'
import { bundle } from './spans.js'
import { blend } from './palettes.js'

const once = aloft([[0, 0, 0]]), none = n => aloft(Array.from({ length: n }, () => [0, 0, 0]))

// #region stepstones
// Flat stones, one step apart, none of them quite in line. The points are the places where a foot stands.
const FLAT = Array.from({ length: 6 }, (_, i) => stone({ width: 1.05, height: .5, depth: .86, cuts: 9, block: 6, soft: .05, seed: 340 + i }).steps(1))
export const stepstones = asks('stepstones', { seed: 1, pale: false }, (list, { seed, pale }) => {
  const rng = random('stepstones' + seed), spots = []
  for (let i = 0; i < list.length; i++) { const p = list[i], q = list[Math.min(list.length - 1, i + 1)], o = list[Math.max(0, i - 1)], turn = Math.atan2(q.x - o.x, q.z - o.z), off = rng(-.16, .16); spots.push([p.x + off * Math.cos(turn), p.y - .47, p.z - off * Math.sin(turn), turn * 360 / TAU + rng(-28, 28)]) }
  return part('stepstones').emit(part('stepstone').shape(({ i }) => FLAT[(i * 5 + seed) % 6]).size(({ rng }) => [rng(.82, 1.08), 1, rng(.85, 1.1)]).marks('stone').tint(pale ? 'foam' : 'stone').shade(pale ? 'mint' : 'slate').fade(pale ? 'light' : 'foam'), aloft(spots))
})
// #endregion

// #region cave
// A way below the ground: a floor on which one can walk, walls that nobody has made straight, and a ceiling. Each point says how much room there is: round is half of its width, high the height of the ceiling.
// open: does it come out at its beginning and at its end? There it gets wider, and its edge disappears in the rock. Where it does not come out, it ends in a wall.
// land: a function of (x, z). Where the cave comes out, its walls end at the land, and there is no ceiling above that.
export const cave = asks('cave', { seed: 1, open: [true, true], land: null, tint: 'stone', shade: 'ridge', floor: 'wood', damp: 'moss' }, (list, { seed, open, land, tint, shade, floor, damp }) => {
  const n = list.length, FLOOR = 6, WALL = 18, m = FLOOR + WALL
  const ringAt = (k, wide = 1, low = 1) => {
    const p = list[hold(k, 0, n - 1)], a = list[Math.max(0, k - 1)], b = list[Math.min(n - 1, k + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, rx = -(b.z - a.z) / l, rz = (b.x - a.x) / l, high = (p.high + .4 * Math.max(0, p.round - 1.5)) * low, out = []
    for (let j = 0; j < m; j++) {
      let side, up, kind
      if (j < FLOOR) { side = (j / FLOOR * 2 - 1) * 1.02; up = .1 * (noise(k * .7 + seed, j * .8) - .5) + .35 * Math.max(0, Math.abs(side) - .72); kind = 0 }
      else { const u = (j - FLOOR) / WALL, w = Math.PI * u, r = 1 + .34 * (noise(k * .42 + 11 + seed, j * .55) - .5) + .12 * (noise(k * 1.7 + 3, j * 1.9 + seed) - .5); side = Math.cos(w) * 1.06 * r + .05 * Math.sin(3 * w); up = Math.sin(w) ** .8 * high * r; kind = u }
      const s = side * p.round * wide * 1.02 + .0; const x = p.x + rx * s, z = p.z + rz * s; let y = p.y + up - .02, bare = false; if (land && j >= FLOOR) { const most = Math.max(p.y - .3, land(x, z) + .05); if (y > most) { y = most; bare = true } } out.push([x, y, z, kind, bare])
    }
    return out
  }
  const skin = shape('cave', o => {
    const s = new Sheet(), share = [], names = [floor, damp, 'dark'], every = (o.share ?? 1) < .3 ? 2 : 1, ks = []; for (let k = 0; k < n; k += every) ks.push(k); if (ks.at(-1) !== n - 1) ks.push(n - 1)
    const rows = []
    // A closed end: the last rows draw together in the rock, about half as high as the room.
    const shut = (k, dx, dz) => { const c = list[k], l = Math.hypot(dx, dz) || 1, round = ringAt(k); return [[.86, .45], [.5, .85], [.02, 1]].map(([w, on]) => round.map(([x, y, z, kind, bare]) => [c.x + (x - c.x) * w + dx / l * on * c.round, c.y + c.high * .4 + (y - c.y - c.high * .4) * w, c.z + (z - c.z) * w + dz / l * on * c.round, kind, bare])) }
    if (open[0]) rows.push(ringAt(0, 1.45, 1.25)); else rows.push(...shut(0, list[0].x - list[1].x, list[0].z - list[1].z).reverse())
    for (const k of ks) rows.push(ringAt(k))
    if (open[1]) rows.push(ringAt(n - 1, 1.45, 1.25)); else rows.push(...shut(n - 1, list.at(-1).x - list.at(-2).x, list.at(-1).z - list.at(-2).z))
    rows.forEach((row, i) => { for (let j = 0; j <= m; j++) { const [x, y, z, kind] = row[j % m]; s.vertex([x, y, z], i / rows.length * n / 9, j / m * 2); const low = j % m < FLOOR ? 1 : 0, foot = low ? 0 : soft(.16, .02, Math.min(kind, 1 - kind)) * .8; share.push(low * (.75 + .25 * noise(x * .8, z * .8)), foot * soft(.35, .6, noise(x * .5 + 7, z * .5)), (1 - low) * .5 * soft(.25, .5, Math.min(kind, 1 - kind))) } })
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < m; j++) { if ([rows[i][j], rows[i][(j + 1) % m], rows[i + 1][j], rows[i + 1][(j + 1) % m]].every(q => q[4])) continue; const A = i * (m + 1) + j, B = A + 1, C = A + m + 1, D = C + 1; s.index.push(A, B, C, B, D, C) }
    s.hue = { list: names, share: Float32Array.from(share) }; return s
  })
  return part('cave').shape(skin).marks('stone').tint(tint).shade(shade).fade(tint).grain(.5)
})
// #endregion

// #region hollowlog
// A trunk that has been lying here for longer than the thicket around it. Its heart is gone, so one can walk through. long: in meters, wide: half of the room inside. It lies along z, and one walks on y = 0.
export const hollowlog = asks('hollowlog', { long: 18, wide: 1.5, seed: 1 }, ({ long, wide, seed }) => {
  const rng = random('hollowlog' + seed), middle = wide * .72, skin = out => shape('hollow', o => {
    const s = new Sheet(), n = Math.round(long * ((o.share ?? 1) < .3 ? .7 : 1.7)), m = 26, R = wide * (out ? 1.32 : 1)
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const u = i / n, a = j % m / m * TAU, end = Math.min(u, 1 - u) * long, torn = soft(1.7, 0, end) * 1.5 * noise(j % m * .55 + (u < .5 ? 2 : 9), seed), r = R * (1 + (out ? .09 : .05) * Math.sin(a * 7 + 4 * u + seed) + .12 * (noise(u * 9 + seed, Math.sin(a) * 1.3 + 5) - .5)) * (1 - .1 * u), z = (u - .5) * long + (u < .5 ? torn : -torn)
      s.vertex([r * Math.cos(a) + .35 * Math.sin(2.6 * u + seed), middle + r * Math.sin(a) - (out ? .05 : 0), z], u * long / 5, j / m * 3)
    }
    // Here and there its back has rotted through, and light falls in.
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = (i + .5) / n, a = (j + .5) / m * TAU; if (Math.sin(a) > .55 && noise(u * 5.5 + 3 + seed, a * .8) > .63 && u > .12 && u < .9) continue; const A = i * (m + 1) + j, B = A + 1, C = A + m + 1, D = C + 1; out ? s.index.push(A, B, C, B, D, C) : s.index.push(A, C, B, B, C, D) }
    return s
  })
  const fungi = Array.from({ length: 7 }, (_, i) => { const u = rng(.12, .9), side = i % 2 ? 1 : -1; return [side * wide * .93, middle + rng(-.1, .9), (u - .5) * long, side * 90] }), stubs = Array.from({ length: 4 }, () => { const a = rng(.2, Math.PI - .2), z = rng(-.36, .4) * long, l = rng(1, 2.6), c = Math.cos(a), d = Math.sin(a), r = wide * 1.2; return tube([[r * c, middle + r * d, z], [(r + l * .6) * c, middle + (r + l * .6) * d, z + .3], [(r + l) * c, middle + (r + l) * d + .3, z + .2]], u => .34 - .2 * u).sides(7).steps(8) })
  return part('hollowlog')
    .emit(part('bark').shape(skin(true)).marks('mossy').tint(blend('wood', 'barkHi', .4)).shade('dark').fade('moss').emit(kit.moss(), over('bark', 16)), once).emit(part('heart').shape(skin(false)).marks('bark').tint('stain').shade('dark').fade('wood'), once)
    .emit(part('stub').shape(bundle(stubs)).marks('mossy').tint(blend('wood', 'barkHi', .5)).shade('dark'), once).emit(kit.shelf({ size: .7 }), aloft(fungi))
})
// #endregion

// #region leaningtrunk
// A trunk that has fallen against another one. Its bark is worn on the upper side, because somebody goes up there. The points are where the feet stand.
export const leaningtrunk = asks('leaningtrunk', { thick: 1.05, seed: 1 }, (list, { thick, seed }) => {
  const rng = random('leaning' + seed), at = u => { const q = u * (list.length - 1), i = Math.min(list.length - 2, Math.floor(q)), t = q - i, a = list[i], b = list[i + 1]; return [lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t)] }, r = u => thick * (1.16 - .5 * u + .3 * Math.exp(-9 * u))
  const middle = Array.from({ length: 13 }, (_, i) => { const u = i / 12, [x, y, z] = at(u); return [x, y - r(u) * .97, z] }), a = at(0), b = at(.2), way = unit([b[0] - a[0], 0, b[2] - a[2]]), side = [-way[2], 0, way[0]]
  middle.unshift([a[0] - way[0] * 2.2, a[1] - r(0) * 1.6, a[2] - way[2] * 2.2]); const last = at(1), far = at(.92); middle.push(last.map((v, i) => v + (v - far[i]) * 1.6 - (i === 1 ? .6 : 0)))
  // The plate of roots that came out of the ground with it.
  const roots = Array.from({ length: 11 }, (_, i) => { const t = i / 11 * TAU + rng(-.2, .2), l = rng(1.6, 3.4), c = Math.cos(t), s = Math.sin(t), o = [a[0] - way[0] * 1.6, a[1] - r(0), a[2] - way[2] * 1.6], p = (d, back, up = 0) => [o[0] + side[0] * c * d - way[0] * back, o[1] + s * d + up, o[2] + side[2] * c * d - way[2] * back]; return tube([p(.3, 0), p(l * .5, .5), p(l * .85, .4, rng(-.3, .3)), p(l, 0, rng(-.5, .2))], u => .4 * (1 - .8 * u)).sides(6).steps(12) })
  const limbs = Array.from({ length: 5 }, (_, i) => { const u = .35 + .13 * i, [x, y, z] = at(u), s = i % 2 ? 1 : -1, l = rng(1.2, 3.2); return tube([[x, y - r(u), z], [x + side[0] * s * l * .6, y - r(u) + .5 * l, z + side[2] * s * l * .6], [x + side[0] * s * l, y - r(u) + .7 * l + .5, z + side[2] * s * l]], v => .3 - .2 * v).sides(6).steps(9) })
  return part('leaningtrunk').emit(part('stem').shape(tube(middle, u => r(hold((u - .07) / .86))).ridges(6, .1, 4).rough(.12, .9).sides(16).steps(60)).marks('mossy').tint(blend('wood', 'barkHi', .35)).shade('dark').fade('stain').emit(kit.moss(), over('stem', 14)), once)
    .emit(part('rootplate').shape(bundle([...roots, ...limbs])).marks('bark').tint('barkHi').shade('dark'), once).emit(kit.curtain({ length: [1, 3.4] }), aloft([.5, .68, .84].map(u => { const [x, y, z] = at(u); return [x, y - 1.7 * r(u), z] })))
})
// #endregion

// #region ropeway
// Boards that hang on two ropes, with two more for the hands. Here and there a board is missing, and one is of another wood.
export const ropeway = asks('ropeway', { wide: 1.3, seed: 1, hands: true }, (list, { wide, seed, hands }) => {
  const rng = random('ropeway' + seed), P = list.map(p => [p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]]), sum = [0]; for (let i = 1; i < P.length; i++) sum.push(sum[i - 1] + Math.hypot(...P[i].map((v, k) => v - P[i - 1][k])))
  const long = sum.at(-1), frame = d => { let i = 1; while (i < P.length - 1 && sum[i] < d) i++; const t = hold((d - sum[i - 1]) / (sum[i] - sum[i - 1] || 1)), p = P[i].map((v, k) => lerp(P[i - 1][k], v, t)), a = P[Math.max(0, i - 2)], b = P[Math.min(P.length - 1, i + 1)], ahead = unit(b.map((v, k) => v - a[k])), l = Math.hypot(ahead[0], ahead[2]) || 1; return { p, ahead, right: [-ahead[2] / l, 0, ahead[0] / l] } }
  const off = ({ p, right }, side, up) => [p[0] + right[0] * side, p[1] + up, p[2] + right[2] * side], n = Math.floor(long / .34)
  const boards = shape('hung', o => {
    const s = new Sheet(), rng = random('hung' + seed), every = (o.share ?? 1) < .3 ? 3 : 1
    for (let i = 0; i < n; i += every) { const f = frame((i + .5) * .34), w = wide / 2 * (1 + .16 * (rng() - .5)), turn = .12 * (rng() - .5), roll = .05 * (rng() - .5), gone = rng() < .05, a = f.ahead, q = off(f, .06 * (rng() - .5), -.045); if (gone) continue; box(s, q, [-f.right[0] * w + a[0] * turn, roll, -f.right[2] * w + a[2] * turn], [0, .028, 0], a.map(v => v * .13 * every)) }
    return s
  }).facets()
  const lines = [], many = Math.max(2, Math.round(long / 1.6)); for (const side of [-1, 1]) { lines.push(tube(Array.from({ length: many + 1 }, (_, i) => off(frame(long * i / many), side * wide * .42, -.09)), .035).sides(4).steps(many * 2)); if (hands) { const top = i => off(frame(long * i / many), side * (wide * .5 + .06), .98 - .12 * Math.sin(Math.PI * 1 * (i % 2))); lines.push(tube(Array.from({ length: many + 1 }, (_, i) => top(i)), .03).sides(4).steps(many * 2)); for (let i = 0; i <= many; i++) { const a = off(frame(long * i / many), side * wide * .42, -.09), b = top(i); lines.push(tube([a, a.map((v, k) => (v + b[k]) / 2 + (k === 1 ? .02 : 0)), b], .014).sides(3).steps(2)) } } }
  // Rags for whoever comes at night.
  return part('ropeway').shape(bundle([boards, ...lines], ['wood', ...lines.map(() => 'straw')])).marks('bark').tint('wood').shade('stain')
})
function box(s, m, x, y, z) { const c = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(([a, b, d]) => m.map((v, k) => v + a * x[k] + b * y[k] + d * z[k])); for (const f of [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [1, 2, 6, 5], [0, 4, 7, 3]]) { const i = f.map((q, k) => s.vertex(c[q], k > 1 ? 1 : 0, k % 3 ? 1 : 0)); s.index.push(i[0], i[1], i[2], i[0], i[2], i[3]) } }
// #endregion

// #region crossing
// What lies over a ravine, so that one can go across: a trunk, a bone, or slabs that a glacier or somebody has put there. from and to are the places on both banks where a foot steps on it.
export const crossing = asks('crossing', { kind: 'trunk', seed: 1 }, ([from, to], { kind, seed }) => {
  const rng = random('crossing' + seed), long = Math.hypot(to[0] - from[0], to[2] - from[2]), ahead = [(to[0] - from[0]) / long, 0, (to[2] - from[2]) / long], at = (u, side = 0, up = 0) => [lerp(from[0], to[0], u) - ahead[2] * side, lerp(from[1], to[1], u) + up, lerp(from[2], to[2], u) + ahead[0] * side]
  if (kind === 'slab') { const n = Math.max(2, Math.round(long / 4.5)); return part('crossing').emit(part('slab').shape(({ i }) => stone({ width: 1.7, height: .5, depth: long / n + .7, cuts: 10, block: 7, soft: .04, seed: 90 + (seed + i) % 5 }).steps(2)).marks('stone').tint('stone').shade('slate').fade('moss'), aloft(Array.from({ length: n }, (_, i) => [...at((i + .5) / n, rng(-.12, .12), -.47), Math.atan2(ahead[0], ahead[2]) * 360 / TAU + rng(-3, 3)]))) }
  const bone = kind === 'bone', r = bone ? .5 : .72, sag = bone ? .5 : -.12, points = Array.from({ length: 9 }, (_, i) => { const u = -.16 + 1.32 * i / 8, over = hold(-u * 6, 0, 1) + hold((u - 1) * 6, 0, 1); return at(u, .3 * Math.sin(2.6 * u + seed), -r * .96 + sag * Math.sin(Math.PI * hold(u)) * .3 - .75 * over) })
  const trunk = tube(points, u => bone ? r * (.8 + .4 * Math.abs(2 * u - 1) ** 3) : r * (1.15 - .4 * u)).ridges(bone ? 3 : 7, bone ? .08 : .1, bone ? .3 : 2).rough(.1, .9).sides(12).steps(34)
  if (bone) return part('crossing').emit(part('bone').shape(trunk).marks('stone').tint('foam').shade('range').fade('foam'), once)
  // At its thicker end the roots still hold a piece of the ground, and small ferns have found the trunk before anybody else.
  const o = points[0], roots = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * TAU + rng(-.2, .2), l = rng(1.2, 2.5), c = Math.cos(a), s = Math.sin(a), p = (d, back) => [o[0] - ahead[2] * c * d - ahead[0] * back, o[1] + .5 + s * d, o[2] + ahead[0] * c * d - ahead[2] * back]; return tube([p(.2, 0), p(l * .5, .4), p(l * .9, .3), p(l, -.1)], u => .28 * (1 - .8 * u)).sides(5).steps(9) })
  return part('crossing').emit(part('trunk').shape(trunk).marks('mossy').tint(blend('wood', 'barkHi', .4)).shade('dark').fade('stain').emit(kit.moss({ size: .4 }), over('trunk', 9)), once).emit(part('roots').shape(bundle(roots)).marks('bark').tint('barkHi').shade('dark'), once)
    .emit(kit.fernlet({ height: .55 }), aloft(Array.from({ length: 5 }, () => [...at(rng(.1, .9), rng() < .5 ? -.62 : .62, -.4), rng(0, 360)])))
})
const KINDS = { forest: 'trunk', fen: 'trunk', terraces: 'trunk', landing: 'bone', sands: 'bone' }
export const kindOfCrossing = of => KINDS[of] ?? 'slab'
// #endregion

// #region signs
// What somebody has left beside a trail, so that others find it: three stones on top of each other, a rag on a branch, a twig that is broken and points ahead. Each of them is one form of a layer that grows.
const cairnlet = part('cairnlet').marks('stone').tint('foam').shade('slate').shape(bundle([[.46, .2, .4, 0, 0], [.34, .18, .3, .18, .03], [.24, .15, .22, .34, -.02], [.15, .12, .14, .47, .02]].map(([width, height, depth, y, x], i) => stoneAt(stone({ width, height, depth, cuts: 7, block: 6, seed: 370 + i }).steps(1), [x, y - .03, x * .6]))))
const ragstick = part('ragstick').emit(part('stick').marks('bark').tint('barkHi').shade('dark').shape(bundle([tube([[0, -.2, 0], [.03, .6, .02], [-.02, 1.25, 0]], .032).sides(5), tube([[0, .8, 0], [.16, 1.02, .05], [.28, 1.32, .04]], .02).sides(4)])), once)
  .emit(part('rag').marks('skin').tint('red').shade('wine').fade('flower').sway(.5).shape(shape('rag', () => { const s = new Sheet(); for (let i = 0; i <= 5; i++) for (let j = 0; j <= 2; j++) { const u = i / 5; s.vertex([.02 + .44 * u, 1.18 - .1 * u - j * .11 * (1 - .4 * u) - .05 * Math.sin(5 * u), .06 * Math.sin(6 * u + j)], u, j / 2) } s.weave(0, 6, 3, false); return s })), once)
const twigmark = part('twigmark').marks('bark').tint('stain').shade('dark').shape(bundle([tube([[-.1, .05, -.5], [0, .1, -.1], [.02, .16, .12]], .035).sides(5), tube([[.02, .16, .12], [.1, .52, .34], [.06, .74, .4]], .03).sides(5), tube([[0, .1, -.1], [.3, .05, .1], [.5, .06, .28]], .02).sides(4), tube([[-.03, .08, -.24], [-.3, .2, -.3]], .018).sides(4)]))
export const SIGNS = [cairnlet, ragstick, twigmark]
function stoneAt(s, [x, y, z]) { return shape('moved', o => { const m = s.detail(o.share ?? 1).mesh(), position = m.position.slice(); for (let i = 0; i < position.length; i += 3) { position[i] += x; position[i + 1] += y; position[i + 2] += z } return { finished: { ...m, position } } }) }
// Where they stand along a way: [x, z, turn, which of them], every 17 to 24 meters, once on this side and once on the other.
export function signsAlong(points, seed) {
  const rng = random('signs' + seed), out = []; let next = rng(5, 11), gone = 0
  for (let i = 1; i < points.length; i++) { const a = points[i - 1], b = points[i]; gone += Math.hypot(b.x - a.x, b.z - a.z); if (gone < next || b.deck || b.on === 'shell') continue; next = gone + rng(17, 24); const turn = Math.atan2(b.x - a.x, b.z - a.z), s = out.length % 2 ? 1 : -1, d = rng(.75, 1.05); out.push([b.x + s * d * Math.cos(turn), b.z - s * d * Math.sin(turn), turn, Math.floor(rng() * 2.999)]) }
  return out
}
// #endregion

