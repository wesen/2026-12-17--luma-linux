// The pillars of a floor. They come out of the water, or stand on the land, and go up to the ceiling, 340 meters. Nobody has chosen where: a rule looks for places where they are in nobody's way, and where they make good pictures.
// Far away a pillar is a few plates with the marks of a wall (gloom.js). Close by it has a base with a door, pipes, boxes, ladders and a gallery, and something small and alive in its seams.
import { part, asks, aloft, random } from './core.js'
import { tiles } from './tiles.js'
import { railing } from './spans.js'
import { Steel, built, cable, shape, add, UP, hold, lerp } from './steel.js'

const TAU = 2 * Math.PI, once = aloft([[0, 0, 0]])
export const CEILING = 340, DEPTH = -20
// How far a base reaches beyond its shaft.
export const FOOT = 1.2

// #region rule
// What a pillar has to do, and what it must not do.
//   It keeps 2.6 meters away from every way, with its base, and leaves free whatever stands or lies somewhere for a reason.
//   It never stands between a composed view and what one is meant to see there, and never right behind a landmark, because black before black is nothing. But it likes to stand at the edge of such a picture, where it frames it.
//   From every place of the ring one should see two or three of them, at different distances.
//   Some stand on land, and some in the water.
// ways: [{ points: [{ x, z, wide }] }], views: [{ from, look, lens }], rooms: [[x, z, radius]], height(x, z): meters above the water, frame: { at, reach }, stem: the radius that belongs to the Stem. share: as many as usual are 1.
export function pillarsFor({ seed = 1, ways, views = [], rooms = [], height, frame, stem = 62, many = null, share = 1, key = () => null }) {
  const rng = random('pillars of floor ' + seed), S = 2, [ax, az] = frame.at, R = Math.ceil((frame.reach - 6) / S), N = 2 * R + 1, taken = new Uint8Array(N * N), want = Math.round((many ?? 6 + Math.floor(rng() * 3.99)) * share)
  const mark = (x, z, r) => { const i0 = Math.max(0, Math.floor((x - r - ax) / S + R)), i1 = Math.min(N - 1, Math.ceil((x + r - ax) / S + R)), j0 = Math.max(0, Math.floor((z - r - az) / S + R)), j1 = Math.min(N - 1, Math.ceil((z + r - az) / S + R)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (Math.hypot((i - R) * S + ax - x, (j - R) * S + az - z) <= r) taken[j * N + i] = 1 }
  for (const w of ways) for (const p of w.points) mark(p.x, p.z, 2.8 + (p.wide ?? 2.4) / 2); for (const [x, z, r] of rooms) mark(x, z, r + 2); mark(0, 0, stem)
  // How much of a rectangle is taken: asked of a table of sums, so that it takes no longer for a large one.
  const sum = new Uint32Array((N + 1) * (N + 1)); for (let j = 0; j < N; j++) for (let i = 0, row = 0; i < N; i++) { row += taken[j * N + i]; sum[(j + 1) * (N + 1) + i + 1] = sum[j * (N + 1) + i + 1] + row }
  const within = (x, z, a, b) => { const i0 = Math.floor((x - a - ax) / S + R), i1 = Math.ceil((x + a - ax) / S + R) + 1, j0 = Math.floor((z - b - az) / S + R), j1 = Math.ceil((z + b - az) / S + R) + 1; if (i0 < 0 || j0 < 0 || i1 > N || j1 > N) return 1e9; return sum[j1 * (N + 1) + i1] - sum[j0 * (N + 1) + i1] - sum[j1 * (N + 1) + i0] + sum[j0 * (N + 1) + i0] }
  // Every place where one can stand, in sizes from large to small. The largest one that fits is kept.
  const SIZES = [[26, 22], [22, 26], [24, 20], [20, 24], [20, 20], [22, 16], [16, 22], [18, 18], [16, 16], [14, 18], [18, 14], [14, 14]], all = []
  const span = frame.reach - 14, eyes = ways[0].points.filter((_, i) => i % 24 === 0)
  for (let x = Math.ceil((ax - span) / 4) * 4; x <= ax + span; x += 4) for (let z = Math.ceil((az - span) / 4) * 4; z <= az + span; z += 4) {
    if (Math.hypot(x - ax, z - az) > span) continue; const fit = SIZES.filter(([w, d]) => !within(x, z, w / 2 + FOOT, d / 2 + FOOT)); if (!fit.length) continue
    const [w, d] = fit[Math.floor(rng() ** 1.6 * Math.min(fit.length, 6))], ys = [-1, 0, 1].flatMap(i => [-1, 0, 1].map(j => height(x + i * w / 2, z + j * d / 2))), low = Math.min(...ys), top = Math.max(...ys), wet = ys[4] < -.3; if (!wet && top - low > 13 || wet && top > 2.4) continue
    // As seen from the composed views: in front of the goal it would be in the way, at the edge of the picture it is a frame. Whoever looks past the goal at the Stem, or through it (through), wants to see that as well.
    let good = 0, bad = false; for (const { from, look, lens = 55, through = false, wonder = null } of views) {
      const gx = look[0] - from[0], gz = look[2] - from[2], goal = Math.hypot(gx, gz) || 1, toStem = Math.hypot(...from.filter((_, i) => i !== 1)), D = toStem > goal + 20 && (through || -(gx * from[0] + gz * from[2]) / goal / toStem > .97) ? toStem - 40 : goal, half = Math.atan(Math.tan(lens / 2 / 360 * TAU) * 1.6), dx = x - from[0], dz = z - from[2], far = Math.hypot(dx, dz), r = Math.hypot(w, d) / 2 * .9; if (far < r + 5) { bad = true; break }
      const off = Math.abs(Math.atan2(dx * gz - dz * gx, dx * gx + dz * gz)), wide = Math.asin(Math.min(1, r / far)), inner = off - wide; if (inner < .20 && far < D * 1.12 + 12) { bad = true; break } if (wonder && inner < .05 && far < D * 3 + 60) { bad = true; break } if (inner < .07 && far < D * 3) { good -= .5; continue }
      if (inner > .30 * half && inner < half * .98 && far < 170) good += (1 - Math.abs(inner / half - .66)) * (far < 90 ? 1.3 : .8)
    }
    if (!bad) all.push({ x, z, w, d, low, top, wet, good: Math.min(3, good) })
  }
  // One after the other. Each takes the best place that is left, seen from where people walk: near, middle and far should each have one.
  const chosen = [], seen = eyes.map(() => [0, 0, 0]), belt = far => far < 14 ? -1 : far < 62 ? 0 : far < 135 ? 1 : far < 250 ? 2 : -1, need = [1, 1.2, 1.3]
  for (let n = 0; n < want; n++) {
    let best = null; const wet = chosen.filter(p => p.wet).length, dry = chosen.length - wet
    for (const c of all) {
      if (chosen.some(p => Math.max(Math.abs(p.x - c.x) - (p.w + c.w) / 2, Math.abs(p.z - c.z) - (p.d + c.d) / 2) < 34)) continue
      let gain = c.good * 5; eyes.forEach((e, i) => { const b = belt(Math.hypot(e.x - c.x, e.z - c.z)); if (b >= 0) gain += Math.max(0, need[b] - .62 * seen[i][b]) }); if (c.wet && wet >= Math.ceil(want * .55) || !c.wet && dry >= Math.ceil(want * .65)) gain *= .35; if (!c.wet) gain *= dry <= wet ? 1.6 : 1.1
      const own = key(c.x, c.z); if (own && chosen.some(p => p.region === own)) gain *= .72; gain *= 1 + .10 * rng(); if (!best || gain > best.gain) best = { ...c, gain, region: own }
    }
    if (!best) break; chosen.push(best); eyes.forEach((e, i) => { const b = belt(Math.hypot(e.x - best.x, e.z - best.z)); if (b >= 0) seen[i][b]++ })
  }
  // Which side has the door, and which one the number: the side that looks at the nearest way.
  return chosen.map((p, i) => {
    let near = null, least = 1e9; for (const w of ways) for (let k = 0; k < w.points.length; k += 2) { const q = w.points[k], d = Math.hypot(q.x - p.x, q.z - p.z); if (d < least) { least = d; near = q } } const dx = near.x - p.x, dz = near.z - p.z, side = Math.abs(dx) / p.w > Math.abs(dz) / p.d ? dx > 0 ? 1 : 3 : dz > 0 ? 0 : 2
    return { key: `pillar ${i}`, i, at: [p.x, p.z], wide: p.w, deep: p.d, base: p.wet ? 0 : p.low, top: p.wet ? 0 : p.top, wet: p.wet, side, near: least, region: p.region ?? null, kind: ['plain', 'bundle', 'plain', 'stepped', 'frame', 'plain', 'bundle', 'stepped', 'plain'][(i + seed) % 9], turn: rng(), seed: seed * 100 + i }
  })
}
// What feet cannot go through: circles along the base.
export const solidPillars = pillars => pillars.flatMap(({ at: [x, z], wide, deep }) => { const a = wide / 2 + FOOT - 1.1, b = deep / 2 + FOOT - 1.1, out = [], n = Math.ceil(2 * a / 1.5), m = Math.ceil(2 * b / 1.5); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) out.push([x - a + 2 * a * i / n, z + s * b, 1.1]); for (let i = 1; i < m; i++) for (const s of [-1, 1]) out.push([x + s * a, z - b + 2 * b * i / m, 1.1]); const r = Math.min(wide, deep) / 2, e = Math.abs(wide - deep) / 2; for (const s of e > 1 ? [-1, 1] : [0]) out.push(wide > deep ? [x + s * e, z, r] : [x, z + s * e, r]); return out })          // and the middle, for whoever is put down there
// And where nothing grows: one circle in the middle, and one for every corner.
export const underPillars = pillars => pillars.flatMap(({ at: [x, z], wide, deep }) => { const r = Math.min(wide, deep) / 2 + FOOT, a = wide / 2 + FOOT - r * .42, b = deep / 2 + FOOT - r * .42; return [[x, z, r + .6], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, j]) => [x + i * a, z + j * b, r * .5]), ...(Math.abs(wide - deep) > 3 ? [-1, 1].map(s => wide > deep ? [x + s * (wide - deep) / 2, z, r] : [x, z + s * (deep - wide) / 2, r]) : [])] })
// #endregion

// #region sides
// The four sides of a pillar. 0 looks to the south (+z), 1 to the east (+x), 2 to the north, 3 to the west. on(u, y, out) is a point of a side: meters from its middle to the right (as somebody sees it who stands in front of it), meters above the water, and meters out of the wall.
const sideOf = ({ at: [x, z], wide, deep }, s, grow = 0) => {
  const n = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]][s], r = [[1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 0, 1]][s], half = (s % 2 ? wide : deep) / 2 + grow, long = (s % 2 ? deep : wide) + 2 * grow
  return { s, n, r, long, on: (u, y, out = 0) => [x + r[0] * u + n[0] * (half + out), y, z + r[2] * u + n[2] * (half + out)] }
}
// A plate that stands out from a side: from u to v, from y to h, and from in to out.
const slab = (k, side, u, v, y, h, out, from = 0, how) => k.box(side.on((u + v) / 2, (y + h) / 2, (out + from) / 2), side.r.map(q => q * (v - u) / 2), [0, (h - y) / 2, 0], side.n.map(q => q * (out - from) / 2), how)
// A pipe through points, with as many sides as one can see.
export const pipe = (k, list, r, sides = 6, kind = null) => {
  const rings = list.map((p, i) => { const a = list[Math.max(0, i - 1)], b = list[Math.min(list.length - 1, i + 1)], d = b.map((v, j) => v - a[j]), l = Math.hypot(...d) || 1, w = d.map(v => v / l), x = Math.abs(w[1]) > .95 ? [1, 0, 0] : UP, c = [w[1] * x[2] - w[2] * x[1], w[2] * x[0] - w[0] * x[2], w[0] * x[1] - w[1] * x[0]], m = Math.hypot(...c) || 1, e = c.map(v => v / m), f = [w[1] * e[2] - w[2] * e[1], w[2] * e[0] - w[0] * e[2], w[0] * e[1] - w[1] * e[0]]; return Array.from({ length: sides }, (_, j) => { const t = j / sides * TAU; return k.corner(add(add(p, e, Math.cos(t) * r), f, Math.sin(t) * r), kind ?? .4, .5) }) })
  for (let i = 1; i < rings.length; i++) for (let j = 0; j < sides; j++) { const l = (j + 1) % sides, a = rings[i - 1], b = rings[i]; k.s.index.push(a[j], a[l], b[l], a[j], b[l], b[j]) } return k
}
// A pipe that goes round corners: every corner is cut off.
const bent = (list, r = .5) => list.flatMap((p, i) => { if (!i || i === list.length - 1) return [p]; const to = q => { const d = q.map((v, j) => v - p[j]), l = Math.hypot(...d) || 1, t = Math.min(r, l * .45) / l; return p.map((v, j) => v + d[j] * t) }; return [to(list[i - 1]), to(list[i + 1])] })
// #endregion

// #region number
// The number of the floor, as high as a house. Every digit is made of bars with gaps between them, as if somebody had sprayed it through a sheet of tin.
const BARS = { t: [0, 4, 3, 5], a: [0, 2, 1, 4.35], b: [2, 2, 3, 4.35], m: [0, 2, 3, 3], c: [0, .65, 1, 2.35], d: [2, .65, 3, 2.35], f: [0, 0, 3, 1] }, DIGIT = ['tabcdf', 'bd', 'tbmcf', 'tbmdf', 'abmd', 'tamdf', 'tamcdf', 'tbd', 'tabmcdf', 'tabmdf']
// down: one digit below the other. u, y: the middle of the lowest digit, and its foot.
function digits(k, side, text, u, y, high, { down = false, out = .05 } = {}) {
  const s = high / 5, step = 3.7 * s, n = text.length, from = down ? u - 1.5 * s : u - (n * step - .7 * s) / 2; k.in('foam')
  for (const [i, c] of [...text].entries()) for (const b of DIGIT[c] ?? []) { const [x0, y0, x1, y1] = BARS[b], g = .07, dx = down ? 0 : i * step, dy = down ? (n - 1 - i) * 5.6 * s : 0, A = [from + dx + (x0 + g) * s, y + dy + (y0 + g) * s], B = [from + dx + (x1 - g) * s, y + dy + (y1 - g) * s]; k.quad(side.on(A[0], A[1], out), side.on(B[0], A[1], out), side.on(B[0], B[1], out), side.on(A[0], B[1], out)) }
}
// Where the number stands: at one edge of the side that looks at the way, and higher up on the next one. Nothing else is built there.
const HIGH = 7.4, stripOf = (p, q) => { const side = sideOf(p, (p.side + q) % 4), edge = p.kind === 'bundle' ? Math.round(Math.min(p.wide, p.deep) * .27 * 2) / 4 : 3.3; return { side, u: (p.turn < .5 ? -1 : 1) * (q ? -1 : 1) * (side.long / 2 - edge), y: Math.max(p.base, 0) + (q ? 24.5 : 14.5) } }
const spare = (p, s, u, t) => [0, 1].some(q => (p.side + q) % 4 === s && Math.abs(u - stripOf(p, q).u) < t + 2.5)
// #endregion

// #region shaft
// What one sees of a pillar from everywhere. k gets the walls, and s what is made of steel. Both stand in the world as it is, so that the marks of the wall are measured in meters.
const LEVELS = p => { const rng = random('levels' + p.seed), out = [], low = Math.max(p.base, 0); for (let y = low + 12 + 3 * Math.floor(rng() * 2); y < 150; y += 18 + 6 * Math.floor(rng() * 4)) out.push(y); return out }
function shaftOf(k, s, p) {
  const rng = random('shaft' + p.seed), { at: [x, z], wide: w, deep: d, kind } = p, block = (x0, x1, y0, y1, z0, z1) => k.box([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0, (z1 - z0) / 2]), core = (g, y0, y1, e = g, a = 0, b = 0) => block(x - w / 2 - g + a, x + w / 2 + g + a, y0, y1, z - d / 2 - e + b, z + d / 2 + e + b), levels = LEVELS(p), steel = (...q) => s.in('stone').box(...q); k.in('stone')
  if (kind === 'frame') {          // a frame of beams, with rooms hanging in it here and there: one sees through it
    const t = 2.4, legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * (w / 2 - t / 2), z + j * (d / 2 - t / 2)]); for (const [a, b] of legs) block(a - t / 2, a + t / 2, DEPTH, CEILING, b - t / 2, b + t / 2)
    core(-1.2, DEPTH, 13.5); for (let y = 13.5; y < CEILING - 12;) { const h = 9 + 3 * Math.floor(rng() * 4), full = rng() < (y < 110 ? .42 : .6); if (full) { const g = -rng(.6, 2.2); core(g, y + 3, y + 3 + h, -rng(.6, 2.2), rng(-.5, .5) * (-g), 0) } y += full ? h + 3 : 12 }
    for (let y = 13.5, n = 0; y < CEILING; y += y < 140 ? 12 : 24, n++) legs.forEach(([a, b], i) => { const [c, e] = legs[(i + 1) % 4]; s.in('stone').beam([a, y, b], [c, y, e], .8, 1); if (y < 150) { const [f, g] = n % 2 ? [y, y + 12] : [y + 12, y]; s.in('slate').beam([a, f, b], [c, g, e], .45, .45) } })
  } else if (kind === 'bundle') {          // a core, and four columns around it
    const t = Math.round(Math.min(w, d) * .27 * 2) / 2; core(-t * .72, DEPTH, CEILING); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const a = x + i * (w - t) / 2, b = z + j * (d - t) / 2, top = rng() < .3 ? 60 + 12 * Math.floor(rng() * 9) : CEILING; block(a - t / 2, a + t / 2, DEPTH, top, b - t / 2, b + t / 2) }
    core(0, DEPTH, 9); for (let y = 9 + 22; y < CEILING - 10; y += 22 + 6 * Math.floor(rng() * 5)) core(.3, y, y + 2.4)
  } else if (kind === 'stepped') {          // blocks that nobody has set quite above each other, and some of them jut out
    let y = DEPTH, last = 51 + 3 * Math.floor(rng() * 5); core(0, y, last); y = last; while (y < CEILING) { const h = 18 + 6 * Math.floor(rng() * 6), top = Math.min(CEILING, y + h), q = () => Math.round((rng() - .5) * 6) / 2; core(q() * .7 + .3, y, top, q() * .7 + .3, q(), q()); y = top }
  } else {          // one shaft, with strips that stand out of it, and a deck here and there
    const cut = 72 + 12 * Math.floor(rng() * 6), cut2 = cut + 60 + 12 * Math.floor(rng() * 5); core(0, DEPTH, cut); core(rng() < .5 ? 1.2 : -1.2, cut, cut2); core(rng() < .5 ? .6 : -2, cut2, CEILING)
    for (let i = 0; i < 4; i++) { const side = sideOf(p, i), n = 1 + Math.floor(rng() * 2.4); for (let j = 0; j < n; j++) { const u = Math.round((rng() - .5) * (side.long - 4)), t = 1.2 + .4 * Math.floor(rng() * 4); if (spare(p, i, u, t)) continue; slab(k, side, u - t, u + t, Math.max(0, p.base) + 13 + 3 * Math.floor(rng() * 5), cut - 6 * Math.floor(rng() * 5), .9) } }
  }
  // Decks with a railing. From below one sees their dark undersides, and that says how high all of this is.
  for (const [i, y] of levels.entries()) {
    const deep = i ? 1.4 + .4 * Math.floor(rng() * 3) : 1.8, all = rng() < .6 || !i; for (let q = 0; q < 4; q++) {
      if (!all && rng() < .45) continue; const side = sideOf(p, q), h = side.long / 2 + (all ? deep : 0), n = Math.max(2, Math.round(2 * h / 4.8)); slab(s.in('slate'), side, -h, h, y - .35, y, deep, -.4); s.in('foam'); slab(s, side, -h, h, y - .28, y + .06, deep + .06, deep)
      s.in('stone').beam(side.on(-h, y + 1.1, deep - .06), side.on(h, y + 1.1, deep - .06), .06, .06).beam(side.on(-h, y + .58, deep - .06), side.on(h, y + .58, deep - .06), .04, .04); for (let j = 0; j <= n; j++) { const u = lerp(-h, h, j / n); s.beam(side.on(u, y, deep - .06), side.on(u, y + 1.1, deep - .06), .06, .06, { up: side.n }); if (i < 3) s.in('slate').beam(side.on(u, y - .3, deep - .1), side.on(u, y - 1.5, 0), .14, .14, { up: side.r }).in('stone') }
    }
  }
  // Large ducts that come out of the wall and go up along it.
  const ducts = 1 + Math.floor(rng() * 2.2); for (let i = 0; i < ducts; i++) { const side = sideOf(p, Math.floor(rng() * 3.99)), u = Math.round((rng() - .5) * (side.long - 5)), t = .7 + .3 * Math.floor(rng() * 3), y = Math.max(p.base, 0) + 5 + 2 * Math.floor(rng() * 4), to = 90 + 30 * Math.floor(rng() * 6); if (spare(p, side.s, u, t)) continue; s.in('slate'); slab(s, side, u - t, u + t, y, to, 2 * t + .5, .4); slab(s, side, u - t, u + t, y, y + 2 * t, .5, -.2); s.in('stone'); for (let h = y + 6; h < Math.min(to, 130); h += 9) slab(s, side, u - t - .14, u + t + .14, h, h + .35, 2 * t + .64, .2) }
}
// #endregion

// #region balcony
// High up on every pillar there is one balcony with a light. Somebody lives there, or has lived there.
export const balconyOf = p => { const rng = random('balcony' + p.seed), side = sideOf(p, p.side), y = Math.max(p.base, 0) + 27 + 3.2 * Math.floor(rng() * 11), u = Math.round((rng() - .5) * (side.long - 7)); return { side, y, u, at: side.on(u, y + 1.5, 1.2), out: side.n } }
function balcony(s, p) {
  const { side, y, u } = balconyOf(p), a = u - 2.6, b = u + 2.6, deep = 2.2; slab(s.in('slate'), side, a, b, y - .3, y, deep, -.3); slab(s.in('foam'), side, a, b, y - .22, y + .08, deep + .06, deep); s.in('stone'); for (const q of [a + .3, b - .3]) s.beam(side.on(q, y - .2, deep - .2), side.on(q, y - 2.2, 0), .16, .16, { up: side.r })
  const rail = [side.on(a, y, 0), side.on(a, y, deep), side.on(b, y, deep), side.on(b, y, 0)]; for (let i = 0; i < 3; i++) for (const h of [.55, 1.1]) s.beam(add(rail[i], UP, h), add(rail[i + 1], UP, h), .05, .05); for (const q of [a, a + 1.7, b - 1.7, b]) s.beam(side.on(q, y, deep), side.on(q, y + 1.1, deep), .06, .06, { up: side.n })
  // A door, a roof of tin, a line with washing, and a chair at the railing.
  slab(s.in('foam'), side, u - 1.0, u - .82, y, y + 2.5, .16); slab(s, side, u + .82, u + 1.0, y, y + 2.5, .16); slab(s, side, u - 1.0, u + 1.0, y + 2.4, y + 2.58, .16); s.in('slate').quad(side.on(a, y + 3.5, 0), side.on(a, y + 2.9, 1.7), side.on(b, y + 2.9, 1.7), side.on(b, y + 3.5, 0)); s.in('stone').beam(side.on(a + .1, y, 1.7), side.on(a + .1, y + 2.9, 1.7), .06, .06, { up: side.n }).beam(side.on(b - .1, y, 1.7), side.on(b - .1, y + 2.9, 1.7), .06, .06, { up: side.n })
  s.in('dark'); cable(s, side.on(a, y + 2.2, 1.9), side.on(b, y + 2.2, 1.9), .14, .02, { pieces: 4 }); s.in('stone'); for (let i = 0; i < 4; i++) { const q = lerp(a + .5, b - .6, i / 3.4), h = .7 + .25 * ((i * 7) % 3); s.quad(side.on(q, y + 2.1 - h, 1.9), side.on(q + .5, y + 2.1 - h, 1.9), side.on(q + .5, y + 2.1, 1.9), side.on(q, y + 2.1, 1.9)) }
}
// #endregion

// #region base
// The lowest twelve meters, for whoever is near: a base of concrete with a few steps, a door with a lamp above it, pipes that come out of the ground, boxes, slats, a ladder up to the gallery, and stripes along the edge. land(x, z) says how high the ground is, in meters above the water.
export const plinthOf = (p, land) => { const side = sideOf(p, p.side, FOOT); return p.wet ? 1.2 : Math.max(...[-1.5, 0, 1.5].map(u => { const q = side.on(u, 0, .8); return land(q[0], q[2]) })) + .9 }
// note(side, u, y, out, wide, high, kind): every dark gap in which something could sit is told to whoever wants to know.
function baseOf(s, p, land, share, note = () => {}) {
  const rng = random('base' + p.seed), near = share > .5, L = plinthOf(p, land), low = Math.min(p.base, 0) - 2.5, [x, z] = p.at, w = p.wide / 2 + FOOT, d = p.deep / 2 + FOOT, top = LEVELS(p)[0], front = sideOf(p, p.side), D = Math.round((rng() - .5) * (front.long - 7)), door = [D - 1.6, D + 1.6]
  for (let q = 0; q < 4; q++) {
    // The base, left out where the steps are.
    const side = sideOf(p, q), h = side.long / 2 + FOOT, parts = q === p.side ? [[-h, door[0]], [door[1], h]] : [[-h, h]]
    for (const [a, b] of parts) { slab(s.in('under'), side, a, b, low, L, FOOT, -.2, { kind: 700 }); s.in('foam').quad(side.on(a, L - .32, FOOT + .015), side.on(b, L - .32, FOOT + .015), side.on(b, L, FOOT + .015), side.on(a, L, FOOT + .015), [[500, 0], [500 + b - a, 0], [500 + b - a, .32], [500, .32]]) }
    // Pipes, boxes and slats. No side is full: they stand together, and leave the rest of the wall alone.
    let u = -side.long / 2 + rng(.4, 2.2); while (u < side.long / 2 - 1) {
      const what = rng(), clear = q === p.side && u > door[0] - 1.4 && u < door[1] + .3; if (clear) { u = door[1] + .5; continue }
      if (what < .30) { const n = 2 + Math.floor(rng() * 4), r = rng(.09, .20), high = rng() < .5 ? top - .4 : L + rng(3, 9), turn = rng() < .5 ? 1 : -1; for (let i = 0; i < n; i++) { const v = u + i * r * 2.9, o = r + .16, up = high - i * r * 3 * (high < top - 1 ? 1 : 0), end = high < top - 1 ? [side.on(v + turn * rng(1, 3.4), up, o), side.on(v + turn * rng(3.5, 3.9), up, -.2)] : []; if (Math.abs(v) > side.long / 2 - .3) continue; if (i === 0) note(side, v + n * r * 1.45 - r, L + .04, r + .1, n * r * 2.2, .8, 'pipe'); s.in(i % 2 ? 'stone' : 'slate'); pipe(s, bent([side.on(v, low, o), side.on(v, up, o), ...end], r * 2.4), r, near ? 7 : 4); if (near) { s.in('foam'); for (let y = L + .5 + i * .1; y < up - .5; y += 2.9) slab(s, side, v - r - .05, v + r + .05, y, y + .10, o + r + .04, 0) } } u += n * r * 2.9 + rng(.4, 2.6) }
      else if (what < .58) { const n = 1 + Math.floor(rng() * 3); let y = L + rng(.3, 1.2); for (let i = 0; i < n; i++) { const a = rng(.5, 1.3), b = rng(.5, 1.5), o = rng(.18, .5); s.in(rng() < .5 ? 'slate' : 'stone'); if (!i && y - L > .45) note(side, u + a / 2, L + .04, .06, a * .9, y - L - .06, 'crate'); slab(s, side, u, u + a, y, y + b, o, 0); if (near) { s.in('foam'); slab(s, side, u - .02, u + a + .02, y + b - .05, y + b, o + .03, 0); s.in('dark'); slab(s, side, u + a * .2, u + a * .5, y + b * .25, y + b * .6, o + .02, o - .02); if (rng() < .7) { const c = u + a * rng(.3, .7); s.in('dark'); pipe(s, bent([side.on(c, y, o * .5), side.on(c, y - rng(.2, .5), o * .5), side.on(c + rng(-1.4, 1.4), L, o * .6)], .2), .035, 4) } } y += b + rng(.15, .6); if (y > top - 2) break } u += rng(1.4, 3.8) }
      else if (what < .74) { const a = rng(1.2, 2.4), b = rng(1, 2.2), y = L + rng(1.6, 5); s.in('stone'); for (const [c, e, f, g] of [[u - .1, u, y - .1, y + b + .1], [u + a, u + a + .1, y - .1, y + b + .1], [u, u + a, y - .1, y], [u, u + a, y + b, y + b + .1]]) slab(s, side, c, e, f, g, .22, 0); s.in('ink').quad(side.on(u, y, .02), side.on(u + a, y, .02), side.on(u + a, y + b, .02), side.on(u, y + b, .02)); note(side, u + a / 2, y + .05, .04, a * .85, b * .8, 'window'); s.in('slate'); if (near) for (let i = 0; i < 6; i++) { const h = y + (i + .5) * b / 6; s.quad(side.on(u, h - b / 22, .16), side.on(u + a, h - b / 22, .16), side.on(u + a, h + b / 22, .06), side.on(u, h + b / 22, .06)) } u += a + rng(1, 4) }
      else u += rng(2, 6)
    }
  }
  // The steps up to the door, the door in its frame, a roof above it, and a number that nobody has kept in mind.
  const gate = sideOf(p, p.side), [a, b] = door, foot = side => { const q = gate.on((a + b) / 2, 0, FOOT + .3); return p.wet ? -.4 : land(q[0], q[2]) }, g = foot(), n = Math.max(2, Math.ceil((L - g) / .24)); for (let i = 0; i < n; i++) { const y = L - (i + 0) * (L - g) / n, o = FOOT * (i + 1) / n; slab(s.in('stone'), gate, a, b, low, y, o, FOOT * i / n - .02, { kind: 700 }); slab(s.in('foam'), gate, a, b, y - .05, y + .012, o + .02, o - .05) }
  s.in('ink').quad(gate.on(D - .95, L, .03), gate.on(D + .95, L, .03), gate.on(D + .95, L + 2.6, .03), gate.on(D - .95, L + 2.6, .03)); s.in('foam'); slab(s, gate, D - 1.2, D - .95, L, L + 2.8, .42); slab(s, gate, D + .95, D + 1.2, L, L + 2.8, .42); slab(s, gate, D - 1.2, D + 1.2, L + 2.6, L + 2.85, .5); s.in('slate'); const leaf = rng() < .4 ? .5 : 0; if (leaf) note(gate, D + .3, L + .03, .05, .55, 2, 'window'); slab(s, gate, D - .92, D + .9 - 1.3 * leaf, L, L + 2.56, .12, .06); s.in('stone'); if (near) for (const y of [.5, 1.3, 2.1]) slab(s, gate, D - .84, D + .8 - 1.3 * leaf, L + y - .04, L + y + .04, .16, .1); slab(s, gate, D - 1.7, D + 1.7, L + 3.3, L + 3.42, 1.3); digits(s, gate, String(1 + Math.floor(rng() * 98)).padStart(2, '0'), D + 2.0, L + 1.5, .8)
  // A ladder up to the gallery, in a cage.
  const l = sideOf(p, (p.side + 1) % 4), v = l.long / 2 - 1.6; s.in('foam'); for (const c of [-.24, .24]) s.beam(l.on(v + c, L, .34), l.on(v + c, top + 1.2, .34), .045, .045, { up: l.n }); if (near) { for (let y = L + .3; y < top + .4; y += .42) s.beam(l.on(v - .24, y, .34), l.on(v + .24, y, .34), .03, .03); s.in('slate'); for (let y = L + 2.6; y < top; y += 1.5) { const c = Array.from({ length: 6 }, (_, i) => { const t = Math.PI * i / 5; return l.on(v - .42 * Math.cos(t), y, .34 + .62 * Math.sin(t)) }); for (let i = 0; i < 5; i++) s.beam(c[i], c[i + 1], .03, .03) } }
  // In the water: a landing of gratings all around, with a railing that somebody has bent.
  if (p.wet) for (let q = 0; q < 4; q++) { const side = sideOf(p, q, FOOT), h = side.long / 2 + 1.5; s.in('slate').quad(side.on(-h, .55, 0), side.on(h, .55, 0), side.on(h, .55, 1.5), side.on(-h, .55, 1.5), [[100, 0], [100 + 2 * h, 0], [100 + 2 * h, 1.5], [100, 1.5]].map(([a, b]) => [a, b]).reverse()); slab(s.in('foam'), side, -h, h, .34, .60, 1.56, 1.5); for (let i = 0; i <= Math.round(h / 2.4); i++) { const u = lerp(-h + .1, h - .1, i / Math.round(h / 2.4)); s.in('slate').beam(side.on(u, .4, 1.4), side.on(u, -3, 1.4), .14, .14, { up: side.n }) } }
}
// The dark gaps of one pillar, and where its lamp hangs. land(x, z): meters above the water. { niches: [{ at, out, wide, high, kind }], lamp: [x, y, z] }
export function gapsOf(p, land) {
  const niches = [], rng = random('base' + p.seed), front = sideOf(p, p.side), D = Math.round((rng() - .5) * (front.long - 7)), L = plinthOf(p, land); baseOf(new Steel(), p, land, 0, (side, u, y, out, wide, high, kind) => niches.push({ at: side.on(u, y, out), out: [...side.n], wide, high, kind }))
  return { niches, lamp: front.on(D, L + 3, .8) }
}
// Something small and alive sits where the wall meets the base, and has climbed up along a corner. It is brightest where nobody goes. Rosettes lie flat on the wall, and above them grow small shelves.
function crustOf(k, p, land, share) {
  const rng = random('crust' + p.seed), L = plinthOf(p, land), many = Math.round(130 * share), spots = [[p.side, 1], [p.side, 0], [(p.side + 1) % 4, 1], [(p.side + 3) % 4, 1], [(p.side + 2) % 4, 0], [(p.side + 1) % 4, 0]]
  for (const [c, [s, corner]] of spots.entries()) {
    const side = sideOf(p, s), h = side.long / 2, u = corner ? (c % 2 ? -1 : 1) * (p.turn < .5 ? -1 : 1) * (h - .1) : rng(-h * .8, h * .8), up = rng(1.6, 7), hue = rng() < .7 ? 'mint' : 'petal'
    for (let i = 0; i < many; i++) {
      const t = rng() ** 2.1, y = L + .02 + t * up, v = u + (rng() - .5) * 3.2 * (1 - t) ** .8, what = rng(), tone = rng() < .85 ? hue : hue === 'mint' ? 'petal' : 'mint'; if (Math.abs(v) > h - .1) continue
      if (what < .62) { const r = .012 + .035 * rng() ** 2, q = side.on(v, y, .03); k.in(tone).quad(side.on(v - r, y, .03), side.on(v, y - r, .03), side.on(v + r, y, .03), side.on(v, y + r, .03)); void q }          // a speck
      else if (what < .88) { const r = (.05 + .13 * rng() ** 1.6) * (1.1 - .6 * t), n = 11, turn = rng() * TAU, m = k.in('moss').corner(side.on(v, y, .04), 0, .5), e = []; k.in(tone); for (let j = 0; j < n; j++) { const a = turn + j / n * TAU, q = r * (j % 2 ? .62 : 1) * (.75 + .5 * rng()); e.push(k.corner(side.on(v + Math.cos(a) * q, Math.max(L + .01, y + Math.sin(a) * q), .02), 1, .5)) } for (let j = 0; j < n; j++) k.s.index.push(m, e[j], e[(j + 1) % n]) }          // a rosette: old and dark in its middle, young at its edge
      else { const r = (.05 + .12 * rng()) * (1.1 - .5 * t), m = k.in('moss').corner(side.on(v, y - r * .3, 0), 0, .5), e = []; k.in(tone); for (let j = 0; j < 6; j++) { const a = Math.PI * j / 5; e.push(k.corner(side.on(v - Math.cos(a) * r, y + r * .3 * Math.sin(a), Math.sin(a) * r * .9), 1, .5)) } for (let j = 0; j < 5; j++) k.s.index.push(m, e[j], e[j + 1]) }          // a shelf
    }
    // And some of it has fallen onto the base.
    for (let i = 0; i < many * .25; i++) { const v = u + (rng() - .5) * 4, o = rng(.1, FOOT - .1), r = .02 + .09 * rng() ** 2; if (Math.abs(v) > h) continue; const m = k.corner(side.on(v, L + .05, o), 0, .5), e = Array.from({ length: 6 }, (_, j) => k.corner(side.on(v + Math.cos(j / 6 * TAU) * r, L + .015, o + Math.sin(j / 6 * TAU) * r), 1, .5)); k.in(hue); for (let j = 0; j < 6; j++) k.s.index.push(m, e[j], e[(j + 1) % 6]) }
  }
}
// #endregion

// #region pillars
// All pillars of a floor. land(x, z): meters above the water. The shafts are one surface for all of them, and the bases are made for whoever comes near.
export const pillars = asks('pillars', { about: 'traveler', number: 7 }, (list, land, { about, number }) => {
  const steel = made => part('steel').shape(built('steel', made)).marks('steel').tint('slate').shade('dark'), far = p => Math.hypot(...p.at)
  // One of them has a number that is not right: the one that is farthest away from the Stem.
  const text = p => String(p === [...list].sort((a, b) => far(b) - far(a))[0] && list.length > 3 ? number + 1 : number).padStart(3, '0'), bones = []
  const walls = shape('shafts', () => { const k = new Steel(['stone']), s = new Steel(); for (const p of list) { shaftOf(k, s, p); const side = sideOf(p, p.side), other = sideOf(p, (p.side + 1) % 4), b = balconyOf(p), t = text(p); void side; void other; void b; if (p.kind === 'frame') for (const q of [0, 1]) { const { side, u, y } = stripOf(p, q); slab(k, side, u - 2.9, u + 2.9, y - .8, y + t.length * HIGH * 1.12 + .2, .02, -.5) } balcony(s, p) } bones[0] = s; return k.done() })
  let all = part('pillars').emit(part('shafts').shape(walls).marks('wall').tint('stone').shade('slate'), once).emit(part('decks').shape(shape('decks', () => { if (!bones[0]) walls.mesh(); return bones[0].done() })).marks('steel').tint('slate').shade('dark'), once)
    // The number has been painted with something that still remembers the last light that fell on it.
    .emit(part('number').marks('steel').tint('foam').shade('stone').glow(.16).shape(built('number', k => { for (const p of list) for (const q of [0, 1]) { const { side, u, y } = stripOf(p, q); digits(k, side, text(p), u, y, HIGH, { down: true, out: .06 }) } })), once)
    // The light on the balcony, and the one in the door behind it.
    .emit(part('homelight').marks('plain').tint('light').fade('sun').glow(1).shape(built('homelight', k => { for (const p of list) { const { side, y, u } = balconyOf(p); slab(k.in('light'), side, u - .16, u + .16, y + 2.0, y + 2.34, 1.36, 1.04); k.quad(side.on(u - .82, y, .05), side.on(u + .82, y, .05), side.on(u + .82, y + 2.4, .05), side.on(u - .82, y + 2.4, .05)) } }, ['light'])), once)
  const side = 32, at = c => list.filter(p => Math.floor(p.at[0] / side) === c.tile.i && Math.floor(p.at[1] / side) === c.tile.j)
  const foot = c => { let g = part('foot'); for (const p of at(c)) { const [ox, oz] = [p.at[0] - c.at.x, p.at[1] - c.at.z], home = { ...p, at: [0, 0] }, ground = (x, z) => land(x + p.at[0], z + p.at[1]), share = c.tile.zone ? .3 : 1, put = aloft([[ox, 0, oz]]), front = sideOf(home, p.side), rng = random('base' + p.seed); g = g.emit(steel(k => baseOf(k, home, ground, share)).as('base'), put).emit(part('scales').marks('leaf').tint('mint').shade('moss').glow(.75).shape(built('scales', k => crustOf(k, home, ground, share), ['mint', 'petal', 'moss'])), put)
    const D = Math.round((rng() - .5) * (front.long - 7)), L = plinthOf(home, ground); g = g.emit(part('doorlight').marks('plain').tint('sun').glow(.9).shape(built('doorlight', k => slab(k.in('sun'), front, D - .3, D + .3, L + 3.12, L + 3.28, .9, .5), ['sun'])), put) } return g }
  return all.emit(part('plot').emit(foot), tiles({ side, near: 150, zones: [64], about }))
})
// #endregion
export { sideOf, slab, digits, LEVELS }
