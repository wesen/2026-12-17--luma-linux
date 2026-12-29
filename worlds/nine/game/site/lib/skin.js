// The skin of a body, found quickly. lump.js explains how it is done, one point after the other. This file does the same with lists:
//   1. The tree of the body is written down once as a list of steps. Turned, moved and mirrored pieces are put where they belong,
//      so the steps need only the pieces themselves, and what joins them.
//   2. For every cube of the search, the list becomes shorter: what cannot matter inside of the cube is left out.
//   3. The smallest cubes are 4 cells wide. All of their 125 corners go through the list together, in programs that were compiled
//      from the lambdas in skin-words.js and compute four points at once.
// The points, the triangles and their order are the same as those of lump.js. Only the last digits differ, by less than a hundredth of a millimeter.
import { takes, bytes } from './skin-bytes.js'
import { kernelOf, compilerReady } from './kernel.js'

// ---------------------------------------------------------------- the machine

const BLOCK = 4, SIDE = BLOCK + 1, CORNERS = SIDE ** 3, ROOM = 128, NUMBERS = 131072, MOST = BLOCK ** 3
let W = null, F = null                                        // the compiled programs, and their memory as numbers
export function machine() {
  if (W !== null) return W
  try { const raw = Uint8Array.from(atob(bytes), c => c.charCodeAt(0)); W = new WebAssembly.Instance(new WebAssembly.Module(raw)).exports; F = new Float32Array(W.memory.buffer) } catch { W = false }          // an old browser: then lump.js does it alone
  return W
}

const BALL = 0, EGG = 1, TURNED = 2, LINE = 3, BAND = 4, OWN = 5, BOTH = 8, CUT = 9, INSIDE = 10, HOLLOW = 11, PLUS = 12, SWELL = 13
const FAR = 1e9, { max, min, abs, sqrt, hypot, floor, ceil, atan2, PI } = Math
const together = (a, b, soft) => { const close = soft > 0 ? max(0, 1 - abs(a - b) / soft) : 0; return max(a, b) + soft / 4 * close * close }
const share = (a, b, soft) => { const close = soft > 0 ? max(0, 1 - abs(a - b) / soft) : 0; return b > a ? 1 - close / 2 : close / 2 }
const crisp = k => { const t = min(1, max(0, (k - .25) * 2)); return t * t * (3 - 2 * t) }

// ---------------------------------------------------------------- 1. from the tree to the list

// Where a piece stands: L turns and scales, T moves, k is the scale alone.
const HOME = { L: [1, 0, 0, 0, 1, 0, 0, 0, 1], T: [0, 0, 0], k: 1 }
const seen = ({ L, T }, x, y, z) => [L[0] * x + L[3] * y + L[6] * z + T[0], L[1] * x + L[4] * y + L[7] * z + T[1], L[2] * x + L[5] * y + L[8] * z + T[2]]
const aimed = ({ L, k }, x, y, z) => [(L[0] * x + L[3] * y + L[6] * z) / k, (L[1] * x + L[4] * y + L[7] * z) / k, (L[2] * x + L[5] * y + L[8] * z) / k]
const inner = (M, m, k) => ({ L: [...aimed({ L: M.L, k: 1 }, m[0], m[1], m[2]), ...aimed({ L: M.L, k: 1 }, m[4], m[5], m[6]), ...aimed({ L: M.L, k: 1 }, m[8], m[9], m[10])], T: seen(M, m[12], m[13], m[14]), k: M.k * k })
const mirrored = M => ({ ...M, L: [-M.L[0], -M.L[1], -M.L[2], ...M.L.slice(3)] })

// The list of a body, or null if something in it has no program and no lambda.
export function listOf(node) {
  if (!machine()) return null
  const numbers = [], steps = [], pieces = [], joins = [], colors = []
  const piece = (kind, values, more) => { const at = numbers.length; for (const n of takes[kind][0]) numbers.push(values[n]); pieces.push({ at, ...more }); return pieces.length - 1 }
  const joint = values => { const at = numbers.length; numbers.push(...values); joins.push({ at, value: values[0] }); return joins.length - 1 }
  const colorOf = c => { if (c === undefined) return -1; const i = colors.indexOf(c); return i < 0 ? colors.push(c) - 1 : i }
  let known = true
  // Writes the steps of a node, and returns how fast its depth can change: 1 for every piece, and more only where a lambda has a say.
  const go = (t, M, color) => {
    const { k } = M
    switch (t.is) {
      case 'ball': { const [x, y, z] = seen(M, t.x, t.y, t.z); steps.push(BALL, piece('ball', { x, y, z, r: t.r * k }, { M, t, color: colorOf(color) })); return 1 }
      case 'egg': {
        const [x, y, z] = seen(M, t.x, t.y, t.z), a = t.a * k, b = t.b * k, c = t.c * k, u = aimed(M, 1, 0, 0), v = aimed(M, 0, 1, 0), w = aimed(M, 0, 0, 1), straight = abs(u[0]) > 1 - 1e-12 && abs(v[1]) > 1 - 1e-12
        steps.push(straight ? EGG : TURNED, straight ? piece('egg', { x, y, z, a, b, c }, { M, t, color: colorOf(color) }) : piece('turned', { x, y, z, a, b, c, ux: u[0], uy: u[1], uz: u[2], vx: v[0], vy: v[1], vz: v[2], wx: w[0], wy: w[1], wz: w[2] }, { M, t, color: colorOf(color) })); return 1
      }
      case 'line': case 'band': {
        const { s } = t, flat = t.is === 'band'; steps.push(flat ? BAND : LINE, t.list.length)
        for (const i of t.list) {
          const q = 3 * i, a = seen(M, s.a[q], s.a[q + 1], s.a[q + 2]), d = aimed(M, s.d[q], s.d[q + 1], s.d[q + 2]).map(v => v * k), f = aimed(M, s.front[q], s.front[q + 1], s.front[q + 2]), e = flat && aimed(M, s.side[q], s.side[q + 1], s.side[q + 2])
          const values = { ax: a[0], ay: a[1], az: a[2], dx: d[0], dy: d[1], dz: d[2], square: s.square[i] * k * k, r: s.r[i] * k, more: s.more[i] * k, lean: s.lean[i] * k, ...flat && { tall: s.tall[i] * k, taller: s.taller[i] * k, sx: e[0], sy: e[1], sz: e[2], fx: f[0], fy: f[1], fz: f[2], fair: s.fair[i] } }
          steps.push(piece(flat ? 'band' : 'stretch', values, { front: f, from: s.base + s.share * s.from[i], to: s.base + s.share * s.to[i], color: colorOf(color) }))
        }
        return 1
      }
      case 'both': case 'cut': case 'inside': case 'twin': {
        const j = joint([max(1e-6, t.soft * k)]), join = joins[j]; steps.push({ both: BOTH, twin: BOTH, cut: CUT, inside: INSIDE }[t.is], j); if (t.is === 'cut') join.own = t.b.color !== undefined
        join.sa = go(t.a, M, color); join.sb = t.is === 'twin' ? go(t.a, mirrored(M), color) : go(t.b, M, color); return max(join.sa, join.sb)
      }
      case 'flip': return go(t.a, mirrored(M), color)
      case 'moved': return go(t.a, inner(M, t.m, t.k), color)
      case 'hollow': steps.push(HOLLOW, joint([t.wall * k])); return go(t.a, M, color)
      case 'swell': if (typeof t.more === 'number') { steps.push(PLUS, joint([t.more * k])); return go(t.a, M, color) } steps.push(SWELL, joins.length); joins.push({ M, t, slant: t.slant ?? 1, ...compiled(t.more, M) }); return joins.at(-1).slant + go(t.a, M, color)
      case 'tint': return go(t.a, M, t.color)
      case 'ended': return go(t.a, M, color)
      case 'land': case 'rule': steps.push(OWN, pieces.length); pieces.push({ M, t, slant: t.slant ?? 1, color: colorOf(color), ...compiled(t.lambda, M) }); return t.slant ?? 1
      default: known = false; return 1
    }
  }
  const steep = go(node, HOME, node.color)
  return known && numbers.length < NUMBERS ? { numbers: Float64Array.from(numbers), steps, pieces, joins, colors, steep } : null
}

// A lambda that is a kernel, and asks for nothing but the point: then it has programs for ranges, for many points, and for its slopes.
function compiled(lambda, M) {
  const k = kernelOf(lambda); if (!k || !compilerReady()) return {}
  const names = k.needs(), plan = names.map(n => ['at.x', 'at.y', 'at.z'].indexOf(n)); if (plan.includes(-1)) return {}
  const ask = k.range(), { L: l, T: t, k: scale } = M, q = 1 / (scale * scale), wide = [0, 1, 2].map(i => (abs(l[3 * i]) + abs(l[3 * i + 1]) + abs(l[3 * i + 2])) * q / sqrt(3)), home = M === HOME
  return {
    // The cube as the lambda sees it, from its middle and the way to its corners.
    range: (x, y, z, h) => { local(M, x, y, z); const ends = []; for (const i of plan) ends.push(here[i] - h * wide[i], here[i] + h * wide[i]); const r = ask(...ends); LO = scale * r[0]; HI = scale * r[1] },
    // The lambda at all points in X, Y and Z, added to what stands at out, or written there.
    fill: (out, add, slopes) => {
      const p = k.program(slopes), m = p.memory, { place, outs } = p, many = n >> 2
      if (home) for (let i = 0; i < 3; i++) m.set(F.subarray(X + i * ROOM, X + i * ROOM + many), place[outs + i]); else for (let i = 0; i < many; i++) { local(M, F[X + i], F[Y + i], F[Z + i]); m[place[outs] + i] = here[0]; m[place[outs + 1] + i] = here[1]; m[place[outs + 2] + i] = here[2] }
      p.run(n, 0, ...place.map(v => 4 * v))
      for (let i = 0; i < many; i++) F[out + i] = (add ? F[out + i] : 0) + scale * m[place[0] + i]
      if (slopes) for (let d = 0; d < 3; d++) { const o = out + (d + 1) * ROOM, a = l[d] / scale, b = l[d + 3] / scale, c = l[d + 6] / scale; for (let i = 0; i < many; i++) F[o + i] = (add ? F[o + i] : 0) + (home ? m[place[d + 1] + i] : a * m[place[1] + i] + b * m[place[2] + i] + c * m[place[3] + i]) }
    },
  }
}

// ---------------------------------------------------------------- 2. shorter lists

// All lists stand one after another in S. The list of a cube is made from the list of the larger cube around it. r reads, w writes.
let S = new Int32Array(1 << 16), r = 0, w = 0, P = null, L = null, D = new Float64Array(4096), at = 0, along = 0          // at and along: the last stretch that was asked, and where on it
const more = () => { const n = new Int32Array(S.length * 2); n.set(S); S = n }

const ball = (o, x, y, z) => { x -= P[o]; y -= P[o + 1]; z -= P[o + 2]; return P[o + 3] - sqrt(x * x + y * y + z * z) }
let T = 0
export function oval(x, y, z, a, b, c) {
  x = abs(x) + 1e-9; y = abs(y) + 1e-9; z = abs(z) + 1e-9
  const A = a * a, B = b * b, C = c * c, ax = a * x, by = b * y, cz = c * z, least = min(A, B, C)
  let t = max(sqrt(ax * ax + by * by + cz * cz) - max(A, B, C), ax - A, by - B, cz - C)
  for (let k = 0; k < 12; k++) {
    const u = 1 / (t + A), v = 1 / (t + B), q = 1 / (t + C), e = ax * u, f = by * v, g = cz * q, E = e * e, G = f * f, H = g * g, s = E + G + H, step = s * (sqrt(s) - 1) / (E * u + G * v + H * q)
    t += step
    if (step < 1e-5 * (t + least)) break
  }
  T = t; x /= t + A; y /= t + B; z /= t + C
  return -t * sqrt(x * x + y * y + z * z)
}
const egg = (o, x, y, z) => oval(x - P[o], y - P[o + 1], z - P[o + 2], P[o + 3], P[o + 4], P[o + 5])
const turned = (o, x, y, z) => { x -= P[o]; y -= P[o + 1]; z -= P[o + 2]; return oval(x * P[o + 6] + y * P[o + 7] + z * P[o + 8], x * P[o + 9] + y * P[o + 10] + z * P[o + 11], x * P[o + 12] + y * P[o + 13] + z * P[o + 14], P[o + 3], P[o + 4], P[o + 5]) }
const stretch = (o, x, y, z) => {
  x -= P[o]; y -= P[o + 1]; z -= P[o + 2]; const dx = P[o + 3], dy = P[o + 4], dz = P[o + 5], square = P[o + 6], lean = P[o + 9]; let t = x * dx + y * dy + z * dz
  if (lean !== 0) t += lean * sqrt(max(1e-12, x * x + y * y + z * z - t * t / square))
  t /= square; t = t < 0 ? 0 : t > 1 ? 1 : t; along = t; x -= t * dx; y -= t * dy; z -= t * dz
  return P[o + 7] + t * P[o + 8] - sqrt(x * x + y * y + z * z)
}
const band = (o, x, y, z) => {
  x -= P[o]; y -= P[o + 1]; z -= P[o + 2]; const dx = P[o + 3], dy = P[o + 4], dz = P[o + 5]; let t = (x * dx + y * dy + z * dz) / P[o + 6]; t = t < 0 ? 0 : t > 1 ? 1 : t; along = t; x -= t * dx; y -= t * dy; z -= t * dz
  const A = P[o + 7] + t * P[o + 8], B = P[o + 9] + t * P[o + 10], p = x * P[o + 11] + y * P[o + 12] + z * P[o + 13], q = x * P[o + 14] + y * P[o + 15] + z * P[o + 16]
  return P[o + 17] * oval(p, q, sqrt(max(0, x * x + y * y + z * z - p * p - q * q)), A, B, min(A, B))
}
// The point, as a piece with a lambda of its own sees it.
const here = new Float64Array(3)
const local = ({ L: l, T: t, k }, x, y, z) => { const q = 1 / (k * k); x -= t[0]; y -= t[1]; z -= t[2]; here[0] = q * (l[0] * x + l[1] * y + l[2] * z); here[1] = q * (l[3] * x + l[4] * y + l[5] * z); here[2] = q * (l[6] * x + l[7] * y + l[8] * z) }
const own = (p, x, y, z) => { local(p.M, x, y, z); return p.M.k * p.t.depth(here[0], here[1], here[2]) }
const swelling = (j, x, y, z) => { local(j.M, x, y, z); return j.M.k * j.t.extra(here[0], here[1], here[2]) }

// #region shorter
// How deep can a point of this cube be? h is the way from the middle of the cube to its corners. The answer is a range, from LO to HI:
// the depth in the middle, and as much more or less as a depth can change on that way. The list is read from r on, and the part of it
// that matters inside of the cube is written at w. Two things make it shorter:
//   If one of two bodies is deeper everywhere, and by more than the soft place reaches, the steps of the other are taken back.
//   Nobody asks how far away the skin is, once it is farther than low. A body that is not even that deep anywhere is left out, too.
let LO = 0, HI = 0, SPARE = 0                                 // SPARE: so many meters around the cube, the list still has to be right
const around = (v, h) => { LO = v - h; HI = v + h }
function shorter(x, y, z, h, low, base = low, reach = 0) {
  const kind = S[r++]
  if (w + 8 > S.length) more()
  if (kind < LINE) { const i = S[r++], o = L.pieces[i].at; S[w++] = kind; S[w++] = i; around(kind === BALL ? ball(o, x, y, z) : kind === EGG ? egg(o, x, y, z) : turned(o, x, y, z), h); return }
  if (kind < OWN) {
    const n = S[r++], first = r, ask = kind === LINE ? stretch : band; let most = -FAR; r += n
    if (n > D.length) D = new Float64Array(2 * n); while (w + n + 8 > S.length) more()
    for (let k = 0; k < n; k++) { const v = D[k] = ask(L.pieces[S[first + k]].at, x, y, z); if (v > most) most = v }
    const head = w, least = max(most - 2 * (h + SPARE), low - h - SPARE); w += 2; for (let k = 0; k < n; k++) if (D[k] > least || D[k] === most) S[w++] = S[first + k]
    S[head] = kind; S[head + 1] = w - head - 2; around(most, h); return
  }
  if (kind === OWN) { const i = S[r++], p = L.pieces[i]; S[w++] = kind; S[w++] = i; if (p.range) p.range(x, y, z, h); else around(own(p, x, y, z), h * p.slant); return }
  const j = S[r++], head = w, join = L.joins[j], soft = join.value; S[w++] = kind; S[w++] = j
  if (kind === SWELL) { if (join.range) join.range(x, y, z, h); else around(swelling(join, x, y, z), h * join.slant); const lo = LO, hi = HI; shorter(x, y, z, h, low - hi - SPARE * join.slant, base - hi - SPARE * join.slant, reach); LO += lo; HI += hi; return }
  if (kind === PLUS) { shorter(x, y, z, h, low - soft, base - soft, reach); LO += soft; HI += soft; return }
  if (kind === HOLLOW) { shorter(x, y, z, h, low); const lo = min(LO, soft - HI); HI = min(HI, soft - LO, soft / 2); LO = lo; return }
  // Below which depth does a side not matter any more? For two that grow together it is low, and less by the reach of the soft place.
  // Where many have grown together, one after the other, these reaches would add up. But each of them passes on less than half of what
  // it gets. So three reaches are enough for all of them: what is still farther away moves the skin by less than a ten-thousandth of soft.
  const { sa, sb } = join; if (kind === BOTH) reach = max(reach, soft); const deepest = kind === BOTH ? max(low - 1.25 * soft, base - 3 * reach) : low; shorter(x, y, z, h, deepest, base, reach); const middle = w, lo = LO, hi = HI
  if (kind === CUT) shorter(x, y, z, h, -hi - soft - SPARE * sa); else shorter(x, y, z, h, deepest, base, reach)
  // For a cut and for what lies inside of both, it is the same question asked from the other side: the numbers change their sign.
  const a0 = kind === BOTH ? lo : -hi, a1 = kind === BOTH ? hi : -lo, b0 = kind === INSIDE ? -HI : LO, b1 = kind === INSIDE ? -LO : HI, enough = soft + SPARE * (sa + sb)
  if (a0 - b1 > enough || kind === BOTH && b1 + SPARE * sb < deepest && b1 <= a1) { S.copyWithin(head, head + 2, middle); w = head + middle - head - 2; LO = lo; HI = hi; return }          // only the first one is left
  if (kind !== CUT && (b0 - a1 > enough || kind === BOTH && a1 + SPARE * sa < deepest)) { S.copyWithin(head, middle, w); w = head + w - middle; return }                         // only the second
  const v0 = together(a0, b0, soft), v1 = together(a1, b1, soft); if (kind === BOTH) { LO = v0; HI = v1 } else { LO = -v1; HI = -v0 }
}
// #endregion
// The depth at one point, with all digits.
function depthAt(from, x, y, z) {
  let p = from
  const go = () => {
    const kind = S[p++]
    if (kind < LINE) { const o = L.pieces[S[p++]].at; return kind === BALL ? ball(o, x, y, z) : kind === EGG ? egg(o, x, y, z) : turned(o, x, y, z) }
    if (kind < OWN) { const n = S[p++]; let most = -FAR; for (let k = 0; k < n; k++) most = max(most, (kind === LINE ? stretch : band)(L.pieces[S[p++]].at, x, y, z)); return most }
    if (kind === OWN) return own(L.pieces[S[p++]], x, y, z)
    const join = L.joins[S[p++]], soft = join.value, a = go(); if (kind > INSIDE) return kind === HOLLOW ? min(a, soft - a) : kind === PLUS ? a + soft : a + swelling(join, x, y, z)
    const b = go(); return kind === BOTH ? together(a, b, soft) : kind === CUT ? -together(-a, b, soft) : -together(-a, -b, soft)
  }
  return go()
}

// ---------------------------------------------------------------- 3. many points at once

// The memory: first the numbers of all pieces, then X, Y and Z of the points, then room for results. Every list of results has room for 128 points.
const X = NUMBERS, Y = X + ROOM, Z = Y + ROOM, FREE = Z + ROOM
let MIDDLE = [0, 0, 0], REACH = 0, NEAR = 0                   // the block whose corners are asked: its middle, the way to its corners, and what counts as near
let n = 0, slot = FREE                                        // how many bytes of points there are, and the next free place
const NAMES = ['ball', 'egg', 'turned', 'stretch', 'band'], JOINT = { [BOTH]: 'both', [CUT]: 'cut', [INSIDE]: 'inside' }
const take = size => { const s = slot; slot += size; if (slot > F.length) throw new Error('this body is too deep for the memory of skin.js'); return s }

// #region deep
// The depth of all points in X, Y and Z, written to the place out. Every step of the list is one call for all points.
function deep(out) {
  const kind = S[r++], points = 4 * X, o = 4 * out
  if (kind < LINE) { W[NAMES[kind]](n, 4 * L.pieces[S[r++]].at, o, points, points + 4 * ROOM, points + 8 * ROOM); return }
  if (kind < OWN) {
    const many = S[r++], f = W[NAMES[kind]], keep = slot, t = many > 1 ? 4 * take(ROOM) : 0
    for (let k = 0; k < many; k++) { const at = 4 * L.pieces[S[r++]].at; if (!k) f(n, at, o, points, points + 4 * ROOM, points + 8 * ROOM); else { f(n, at, t, points, points + 4 * ROOM, points + 8 * ROOM); W.most(n, 0, o, o, t) } }
    slot = keep; return
  }
  if (kind === OWN) { const p = L.pieces[S[r++]]; if (p.fill) { p.fill(out, false, false); return } for (let i = 0; i < n >> 2; i++) F[out + i] = own(p, F[X + i], F[Y + i], F[Z + i]); return }
  const join = L.joins[S[r++]]; deep(out)
  if (kind === SWELL) {
    if (join.fill) { join.fill(out, true, false); return }
    // In the middle of the block the lambda gives e, and nowhere in it much more or less. Where that cannot bring the skin near, it is not asked.
    const m = n >> 2, e = swelling(join, MIDDLE[0], MIDDLE[1], MIDDLE[2]), much = REACH * join.slant + NEAR
    for (let i = 0; i < m; i++) { const v = F[out + i]; F[out + i] = v + (abs(v + e) > much ? e : swelling(join, F[X + i], F[Y + i], F[Z + i])) }
    return
  }
  if (kind > INSIDE) { W[kind === HOLLOW ? 'hollow' : 'plus'](n, 4 * join.at, o, o); return }
  const keep = slot, b = take(ROOM); deep(b); W[JOINT[kind]](n, 4 * join.at, o, o, 4 * b); slot = keep
}
// #endregion
// The same, with the way in: at out + 128, + 256 and + 384 stands how fast the depth grows along x, y and z. With KEEP, no result is
// written over another, and AT says where the depths of every step stand. tell() needs them.
let KEEP = false, AT = new Int32Array(256), NEXT = new Int32Array(256), TOP = 0
function ways(out, G) {
  const step = r - TOP; if (KEEP) { if (step >= AT.length) { const a = new Int32Array(2 * step), b = new Int32Array(2 * step); a.set(AT); b.set(NEXT); AT = a; NEXT = b } AT[step] = out }
  waysOf(out, G); if (KEEP) NEXT[step] = r - TOP
}
function waysOf(out, G) {
  const kind = S[r++], points = 4 * X, R4 = 4 * ROOM, o = 4 * out
  const call = (f, at, o) => f(n, at, o, o + R4, o + 2 * R4, o + 3 * R4, points, points + R4, points + 2 * R4)
  if (kind < LINE) { call(W[NAMES[kind] + 'S'], 4 * L.pieces[S[r++]].at, o); return }
  if (kind < OWN) {
    const many = S[r++], f = W[NAMES[kind] + 'S'], keep = slot, t = many > 1 ? 4 * take(4 * ROOM) : 0
    for (let k = 0; k < many; k++) { const at = 4 * L.pieces[S[r++]].at; if (!k) call(f, at, o); else { call(f, at, t); W.mostS(n, 0, o, o + R4, o + 2 * R4, o + 3 * R4, o, o + R4, o + 2 * R4, o + 3 * R4, t, t + R4, t + 2 * R4, t + 3 * R4) } }
    slot = keep; return
  }
  if (kind === OWN) { const p = L.pieces[S[r++]], { L: l, k } = p.M; if (p.fill) { p.fill(out, false, true); return } for (let i = 0; i < n >> 2; i++) { local(p.M, F[X + i], F[Y + i], F[Z + i]); F[out + i] = k * p.t.slope(here[0], here[1], here[2]); for (let d = 0; d < 3; d++) F[out + (d + 1) * ROOM + i] = (l[d] * G[0] + l[d + 3] * G[1] + l[d + 6] * G[2]) / k } return }
  const join = L.joins[S[r++]], first = KEEP ? take(4 * ROOM) : out, a = 4 * first; ways(first, G); if (KEEP && kind > INSIDE) F.copyWithin(out, first, first + 4 * ROOM)
  if (kind === SWELL && join.fill) { join.fill(out, true, true); return }
  if (kind === SWELL) {
    const { M: { L: l, k }, t } = join, e = 1e-4
    for (let i = 0; i < n >> 2; i++) { local(join.M, F[X + i], F[Y + i], F[Z + i]); const [x, y, z] = here, m = t.extra(x, y, z), a = (t.extra(x + e, y, z) - m) / e, b = (t.extra(x, y + e, z) - m) / e, c = (t.extra(x, y, z + e) - m) / e; F[out + i] += k * m; for (let d = 0; d < 3; d++) F[out + (d + 1) * ROOM + i] += (l[d] * a + l[d + 3] * b + l[d + 6] * c) / k }
    return
  }
  if (kind === PLUS) { W.plus(n, 4 * join.at, o, o); return }
  if (kind === HOLLOW) { W.hollowS(n, 4 * join.at, o, o + R4, o + 2 * R4, o + 3 * R4, o, o + R4, o + 2 * R4, o + 3 * R4); return }
  const keep = slot, b = take(4 * ROOM), t = 4 * b; ways(b, G); W[JOINT[kind] + 'S'](n, 4 * join.at, o, o + R4, o + 2 * R4, o + 3 * R4, a, a + R4, a + 2 * R4, a + 3 * R4, t, t + R4, t + 2 * R4, t + 3 * R4); if (!KEEP) slot = keep
}

// ---------------------------------------------------------------- what the pieces tell

// How far along the body a point lies, how far around it, and which colors it has: each piece says it with its share (chapter 12).
let told = [0, 0], dyes = null
const lay = (piece, w, c, u, v) => { told[0] += w * u; told[1] += w * v; if (piece.color >= 0 && c > 0) dyes[piece.color] += c }
function tell(p, i, x, y, z, w, c) {          // p is the step, and i the number of the point
  const kind = S[TOP + p]
  if (kind === LINE || kind === BAND) {
    const n = S[TOP + p + 1]; let most = -FAR, best = 0, t = 0; for (let k = 0; k < n; k++) { const q = S[TOP + p + 2 + k], v = (kind === LINE ? stretch : band)(L.pieces[q].at, x, y, z); if (v > most) { most = v; best = q; t = along } }
    const piece = L.pieces[best], o = piece.at, dx = P[o + 3], dy = P[o + 4], dz = P[o + 5], a = x - P[o] - t * dx, b = y - P[o + 1] - t * dy, e = z - P[o + 2] - t * dz, l = hypot(dx, dy, dz) || 1, [f, g, h] = piece.front, u = (dy * h - dz * g) / l, v = (dz * f - dx * h) / l, q = (dx * g - dy * f) / l
    lay(piece, w, c, piece.from + (piece.to - piece.from) * t, abs(atan2(a * u + b * v + e * q, a * f + b * g + e * h)) / PI); return
  }
  if (kind < LINE) { const piece = L.pieces[S[TOP + p + 1]], { t, M } = piece; local(M, x, y, z); const [a, b, e] = here; if (kind === BALL) lay(piece, w, c, .12 * min(1, max(0, (b - t.y) / t.r * .5 + .5)), abs(atan2(a - t.x, e - t.z)) / PI); else lay(piece, w, c, .12 * min(1, max(0, (b - t.y) / t.b * .5 + .5)), abs(atan2((a - t.x) / t.a, (e - t.z) / t.c)) / PI); return }
  if (kind === OWN) { const piece = L.pieces[S[TOP + p + 1]]; lay(piece, w, c, piece.t.is === 'land' ? .1 : .5, .5); return }
  if (kind > INSIDE) { tell(p + 2, i, x, y, z, w, c); return }
  const join = L.joins[S[TOP + p + 1]], a = p + 2, b = NEXT[a], u = F[AT[a] + i], v = F[AT[b] + i], k = share(kind === BOTH ? u : -u, kind === INSIDE ? -v : v, join.value === 1e-6 ? 0 : join.value), q = crisp(k), mine = kind !== CUT || join.own
  if (k < 1 || !mine) tell(a, i, x, y, z, mine ? w * (1 - k) : w, mine ? c * (1 - q) : c)
  if (k > 0 && mine) tell(b, i, x, y, z, w * k, c * q)
}

// For those who want to know: with work.on, the search counts its smallest cubes, the pieces that were left in them, and the corners that were asked.
export const work = { on: false, cubes: 0, pieces: 0, corners: 0 }
const piecesIn = (p, end) => { let n = 0; while (p < end) { const kind = S[p++]; if (kind < LINE || kind === OWN) { p++; n++ } else if (kind < OWN) { const many = S[p++]; n += many; p += many } else p++ } return n }

// ---------------------------------------------------------------- the search

// Lists that grow while they are written.
const grown = (list, size) => { if (size <= list.length) return list; const n = new list.constructor(max(size, 2 * list.length)); n.set(list); return n }

// #region quick
// The skin of a body in a grid (see gridOf in lump.js). steep is how fast its depth can change. G is where the pieces with a lambda put
// their way in. first says which corner is the first that belongs to this grid, for a grid that is one of many (carve.js). moves says how often a point goes to the skin, and tells whether the pieces are asked for along, across and their colors.
export function skinOf(node, grid, steep, G, { moves = 2, tells = true } = {}) {
  const list = listOf(node)
  if (!list) return null
  const { cell, n: [nx, ny, nz], X: xOf, Y: yOf, Z: zOf, first = [0, 0, 0] } = grid, { colors } = list, dye = colors.length
  L = list; P = list.numbers; steep = list.steep; F.set(P, 0); while (S.length < 2 * list.steps.length) more(); S.set(list.steps, 0); w = list.steps.length; slot = FREE; dyes = new Float64Array(dye)
  const home = new Int32Array(nx * ny * nz), step = [1, nx, nx * ny], worst = 4e-6 * (1 + max(...grid.box.map(abs)))          // home: the number of the point in a cell, plus one
  const wide = nx + BLOCK, high = ny + BLOCK, depths = new Float32Array(wide * high * (nz + BLOCK)), C = new Float32Array(CORNERS), ASK = new Int32Array(CORNERS)          // the depth at every corner that was asked, and 0 where nobody asked. C holds those of one cube
  let position = new Float32Array(6144), normal = new Float32Array(6144), alongs = new Float32Array(2048), acrosses = new Float32Array(2048), hue = new Float32Array(2048 * dye), edges = new Int32Array(8192), count = 0, crossed = 0
  const out = take(4 * ROOM), E = new Float64Array(MOST * 3)

  const visit = (i, j, k, side, from) => {
    if (i >= nx - 1 || j >= ny - 1 || k >= nz - 1) return
    const half = side / 2, last = side <= BLOCK, far = half * cell * sqrt(3), keep = w; r = from
    SPARE = last ? 1.5 * cell : 0                             // from the smallest cubes, points may stray a little on their way to the skin
    shorter(xOf(i + half), yOf(j + half), zOf(k + half), far, -2 * cell * steep)
    if (LO <= 0 && HI >= 0) { if (last) { if (work.on) { work.cubes++; work.pieces += piecesIn(keep, w) } block(i, j, k, keep) } else for (let c = 0; c < 8; c++) visit(i + (c & 1) * half, j + (c >> 1 & 1) * half, k + (c >> 2) * half, half, keep) }
    w = keep
  }
  const block = (i, j, k, steps) => {
    // Corners that a neighbor has asked for already are known.
    let q = 0, corner = 0; for (let c = 0; c < SIDE; c++) for (let b = 0; b < SIDE; b++) for (let a = 0; a < SIDE; a++, corner++) if ((C[corner] = depths[i + a + wide * (j + b + high * (k + c))]) === 0) { F[X + q] = xOf(i + a); F[Y + q] = yOf(j + b); F[Z + q] = zOf(k + c); ASK[q++] = corner }
    const asked = q; if (work.on) work.corners += asked; for (; q & 3; q++) { F[X + q] = F[X]; F[Y + q] = F[Y]; F[Z + q] = F[Z] }
    MIDDLE = [xOf(i + BLOCK / 2), yOf(j + BLOCK / 2), zOf(k + BLOCK / 2)]; REACH = BLOCK / 2 * cell * sqrt(3); NEAR = 2 * cell * steep; n = 4 * q; if (q) { r = steps; deep(out) }
    // Whether a corner lies inside must not depend on the last digit. If it is close, it is asked again with all digits.
    for (q = 0; q < asked; q++) { corner = ASK[q]; const a = corner % SIDE, b = floor(corner / SIDE) % SIDE, c = floor(corner / SIDE / SIDE); let v = F[out + q]; if (abs(v) < worst) v = depthAt(steps, xOf(i + a), yOf(j + b), zOf(k + c)) || -1e-30; depths[i + a + wide * (j + b + high * (k + c))] = C[corner] = v }
    let some = 0; for (q = 0; q < CORNERS; q++) if (C[q] > 0) some++
    if (some === 0 || some === CORNERS) return
    // One point for every cell with crossings, in the order of lump.js: eight blocks of 2, and the cells of each.
    let m = 0
    for (let part = 0; part < 8; part++) for (let c2 = 0; c2 < 2; c2++) for (let b2 = 0; b2 < 2; b2++) for (let a2 = 0; a2 < 2; a2++) {
      const a = (part & 1) * 2 + a2, b = (part >> 1 & 1) * 2 + b2, c = (part >> 2) * 2 + c2; if (i + a >= nx - 1 || j + b >= ny - 1 || k + c >= nz - 1) continue
      const o = a + SIDE * (b + SIDE * c), d0 = C[o], d1 = C[o + 1], d2 = C[o + SIDE], d3 = C[o + SIDE + 1], d4 = C[o + SIDE * SIDE], d5 = C[o + SIDE * SIDE + 1], d6 = C[o + SIDE * SIDE + SIDE], d7 = C[o + SIDE * SIDE + SIDE + 1]
      const s0 = d0 > 0, s1 = d1 > 0, s2 = d2 > 0, s3 = d3 > 0, s4 = d4 > 0, s5 = d5 > 0, s6 = d6 > 0, s7 = d7 > 0
      if (s0 === s1 && s0 === s2 && s0 === s3 && s0 === s4 && s0 === s5 && s0 === s6 && s0 === s7) continue
      let x = 0, y = 0, z = 0, f = 0
      if (s0 !== s1) { x += d0 / (d0 - d1); f++ } if (s2 !== s3) { x += d2 / (d2 - d3); y++; f++ } if (s4 !== s5) { x += d4 / (d4 - d5); z++; f++ } if (s6 !== s7) { x += d6 / (d6 - d7); y++; z++; f++ }
      if (s0 !== s2) { y += d0 / (d0 - d2); f++ } if (s1 !== s3) { y += d1 / (d1 - d3); x++; f++ } if (s4 !== s6) { y += d4 / (d4 - d6); z++; f++ } if (s5 !== s7) { y += d5 / (d5 - d7); x++; z++; f++ }
      if (s0 !== s4) { z += d0 / (d0 - d4); f++ } if (s1 !== s5) { z += d1 / (d1 - d5); x++; f++ } if (s2 !== s6) { z += d2 / (d2 - d6); y++; f++ } if (s3 !== s7) { z += d3 / (d3 - d7); x++; y++; f++ }
      const corner = i + a + nx * (j + b + ny * (k + c)); home[corner] = count + m + 1; E[3 * m] = xOf(i + a + x / f); E[3 * m + 1] = yOf(j + b + y / f); E[3 * m + 2] = zOf(k + c + z / f); m++
      // The three edges that begin at this corner. Later, each that is crossed becomes a patch.
      if (crossed + 3 > edges.length) edges = grown(edges, crossed + 3)
      if (i + a < first[0] || j + b < first[1] || k + c < first[2]) continue
      if (s0 !== s1) edges[crossed++] = corner * 8 + (s0 ? 4 : 0); if (s0 !== s2) edges[crossed++] = corner * 8 + 1 + (s0 ? 4 : 0); if (s0 !== s4) edges[crossed++] = corner * 8 + 2 + (s0 ? 4 : 0)
    }
    if (!m) return
    // All of them go to the skin, twice, and then say which way is out.
    n = 4 * m
    for (let round = 0; round <= moves; round++) {
      for (q = 0; q < m; q++) { F[X + q] = E[3 * q]; F[Y + q] = E[3 * q + 1]; F[Z + q] = E[3 * q + 2] }
      for (; q & 3; q++) { F[X + q] = F[X]; F[Y + q] = F[Y]; F[Z + q] = F[Z] }
      r = steps; if (round === moves && tells) { KEEP = true; TOP = steps } const free = slot; ways(out, G); KEEP = false; slot = free
      for (q = 0; q < m; q++) {
        const d = F[out + q], a = F[out + ROOM + q], b = F[out + 2 * ROOM + q], c = F[out + 3 * ROOM + q], l = sqrt(a * a + b * b + c * c)
        if (round < moves) { const falls = max(.2236, l), way = (d > 0 ? 1 : d < 0 ? -1 : 0) * min(abs(d) / falls, .7 * cell) / falls; E[3 * q] -= way * a; E[3 * q + 1] -= way * b; E[3 * q + 2] -= way * c }
        else { if (3 * (count + m) > normal.length) { position = grown(position, 3 * (count + m)); normal = grown(normal, 3 * (count + m)) } const o = 3 * (count + q), s = l || 1; position[o] = E[3 * q]; position[o + 1] = E[3 * q + 1]; position[o + 2] = E[3 * q + 2]; normal[o] = -a / s; normal[o + 1] = -b / s; normal[o + 2] = -c / s }
      }
    }
    if (tells) {
      alongs = grown(alongs, count + m); acrosses = grown(acrosses, count + m); hue = grown(hue, (count + m) * dye); 
      for (q = 0; q < m; q++) { const x = E[3 * q], y = E[3 * q + 1], z = E[3 * q + 2]; told[0] = told[1] = 0; dyes.fill(0); tell(0, q, x, y, z, 1, 1); alongs[count + q] = min(1, max(0, told[0])); acrosses[count + q] = min(1, max(0, told[1])); for (let c = 0; c < dye; c++) hue[(count + q) * dye + c] = dyes[c] }
    }
    count += m
  }
  let side = BLOCK
  while (side < max(nx, ny, nz)) side *= 2
  visit(0, 0, 0, side, 0)

  // Every crossed edge has four cells around it, and their points are the corners of a patch (chapter 12). Seen from outside, they run against the clock.
  const patches = new Uint32Array(4 * crossed); let many = 0
  for (let e = 0; e < crossed; e++) {
    const code = edges[e], corner = floor(code / 8), axis = code & 3, s = step[(axis + 1) % 3], t = step[(axis + 2) % 3], a = home[corner], b = home[corner - s], c = home[corner - s - t], d = home[corner - t]
    if (!a || !b || !c || !d) continue
    const o = 4 * many++; if (code & 4) { patches[o] = a - 1; patches[o + 1] = b - 1; patches[o + 2] = c - 1; patches[o + 3] = d - 1 } else { patches[o] = d - 1; patches[o + 1] = c - 1; patches[o + 2] = b - 1; patches[o + 3] = a - 1 }
  }
  return { count, position: position.slice(0, 3 * count), normal: normal.slice(0, 3 * count), along: alongs.slice(0, count), across: acrosses.slice(0, count), patches: patches.slice(0, 4 * many), hue: dye ? { list: colors, share: hue.slice(0, count * dye) } : null }
}
// #endregion
