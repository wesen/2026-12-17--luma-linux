import { api, asks, kindOf, fail, part, stateOf } from './core.js'
import { shape, Sheet } from './shapes.js'
import { surfacesOf, piecesFrom, parcel, opened, paintNumber, paints, sameAs } from './pieces.js'
import { Held } from './held.js'
import { glowOf } from './palettes.js'
export { paints }


export const FINE = .0013
export const PIXELS = { leaf: 7.5, stick: 1.6, thread: 2.4, error: 1.2, speck: 3, frond: 2.2, clump: 13, spark: 3 }
function decide(p, how) {
  const k = 1 + (how.k - 1) * Math.max(0, (p.close - .2) / .8), leaf = how.leaf * k ** .8, stick = how.stick * Math.min(k, 1.5 * how.small), thread = how.thread * k ** .8, speck = how.speck * Math.min(k, 2 * how.small); p.error = how.error * k ** (1.2 - .8 * p.bulk)
  p.wideAt = p.shines && !p.heart ? p.wide / how.spark : p.many ? p.wide / (p.long > 7 * p.wide ? thread : leaf) : p.slim || p.within ? p.wide / stick : 1e4; p.most = Math.max(1, Math.min(p.many ? p.hearty ? 1.5 : p.part.round ? 4 : 64 : 64, p.widest / p.wide))
  p.lastAt = p.many ? p.wideAt * (p.lost ? .7 : p.hearty ? (.35 + .65 * step(.4, .95, p.out)) * (.8 + 2.2 * (1 - p.rank) ** 2) : Math.min(400, Math.max(p.rank, 1e-4) ** (p.slim ? -1 : -.5))) : p.shines ? 1e4 : Math.max(p.long, p.within ?? 0) / speck
  if (p.heart) { p.wideAt = p.leaf / leaf * 1.1; p.most = p.grow; p.lastAt = p.long / speck }
}
export const EYE = 2.5
const finenessOf = (p, far, near) => { const up = Math.max(0, p.foot - EYE); return FINE * Math.max(near * p.close, Math.sqrt(far * far + up * up)) }
const goneAt = (p, near) => { const up = Math.max(0, p.foot - EYE), q = (p.lastAt / FINE) ** 2; return q <= (near * p.close) ** 2 || q <= up * up ? -1 : Math.sqrt(q - up * up) }
const inTurn = (p, far, { frond, clump, leaf, near, k }) => { if (!p.turns) return true; const { fine, foot, clumps } = p.turns, up = Math.max(0, foot - EYE), e = FINE * Math.max(near, Math.sqrt(far * far + up * up)), pixels = turn => !clumps ? frond * k ** .6 : turn ? clump : leaf * k ** .8 / 1.4; let turn = 0; while (turn < fine.length - 1 && fine[turn] < e * pixels(turn)) turn++; return p.turn === turn }
const leftOf = (p, far, { near, rough = 1, wall = Infinity }) => { const e = finenessOf(p, far, near), g = Math.min(p.most, Math.max(1, e / p.wideAt)), ball = p.part.round, most = p.turn ? p.turns.clumps ? .12 * p.wide : .35 * p.turns.fine[p.turn] : p.many ? (ball ? .13 : .36) * p.wide : p.slim ? .30 * p.wide : (p.heart ? .055 : .16) * p.long; return p.part.at(Math.min(wall, p.error * (p.heart ? 1.3 : p.many ? ball ? 1.1 : 2.5 : 1) * e / g, rough * most) / Math.max(1e-9, p.scale)) }

const oct = (x, y, z) => { const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= l; y /= l; return z >= 0 ? [x, y] : [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)] }
const halfOf = (() => { const f = new Float32Array(1), u = new Uint32Array(f.buffer); return v => { f[0] = v; const x = u[0], s = x >>> 16 & 0x8000, e = x >>> 23 & 255, m = x & 0x7fffff; if (e > 142) return s | 0x7bff; if (e < 103) return s; if (e < 113) return s | (0x800000 | m) >> 126 - e; const r = (e - 112 << 10 | m >> 13) + (m >> 12 & 1); return s | Math.min(r, 0x7bff) } })()          // a number in 16 bits, as the card reads it

const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const SWAY = 8                                          // the largest sway that a corner can have. It is stored as a share of this
function levelOf(pieces, far, size, how) {
  const list = pieces.filter(p => p.goneAt > far && inTurn(p, far, how)).sort((a, b) => b.goneAt - a.goneAt), forms = list.map(p => leftOf(p, far, how)); let nc = 0, ni = 0; for (const f of forms) { nc += f.corners.length; ni += f.index.length }
  const place = new Int16Array(4 * nc), middle = new Int16Array(4 * nc), normal = new Int8Array(4 * nc), marks = new Uint16Array(4 * nc), when = new Uint16Array(2 * nc), who = new Uint16Array(2 * nc), index = nc > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), ends = new Float32Array(2 * list.length)
  const short = v => Math.max(-32767, Math.min(32767, Math.round(v * 32767)))
  let c = 0, i = 0
  list.forEach((p, k) => {
    const { corners, index: I, full, middle: ball } = forms[k], hue = p.tinge ?? p.hue, { mesh: { position: P, normal: N, along, across }, matrix: m, part, pace, bend, sway, wideAt, lastAt, most, scale, id } = p, first = c, w = halfOf(wideAt / size), l = halfOf(lastAt / size), sx = m[0] * m[0] + m[1] * m[1] + m[2] * m[2] || 1e-12, sy = m[4] * m[4] + m[5] * m[5] + m[6] * m[6] || 1e-12, sz = m[8] * m[8] + m[9] * m[9] + m[10] * m[10] || 1e-12
    for (const v of corners) {
      let x = P[3 * v], y = P[3 * v + 1], z = P[3 * v + 2]; if (full > 1 && !p.heart) { x = ball[0] + (x - ball[0]) * full; y = ball[1] + (y - ball[1]) * full; z = ball[2] + (z - ball[2]) * full }
      place[4 * c] = short((m[0] * x + m[4] * y + m[8] * z + m[12]) / size); place[4 * c + 1] = short((m[1] * x + m[5] * y + m[9] * z + m[13]) / size); place[4 * c + 2] = short((m[2] * x + m[6] * y + m[10] * z + m[14]) / size); place[4 * c + 3] = short((bend + sway * Math.max(0, along[v]) ** 1.5) / SWAY)
      const [a, b, d] = part.line.at(v); middle[4 * c] = short((m[0] * a + m[4] * b + m[8] * d + m[12]) / size); middle[4 * c + 1] = short((m[1] * a + m[5] * b + m[9] * d + m[13]) / size); middle[4 * c + 2] = short((m[2] * a + m[6] * b + m[10] * d + m[14]) / size); middle[4 * c + 3] = short(Math.log2(most) / 6)
      const u = N[3 * v] / sx, q = N[3 * v + 1] / sy, r = N[3 * v + 2] / sz, o = oct(m[0] * u + m[4] * q + m[8] * r, m[1] * u + m[5] * q + m[9] * r, m[2] * u + m[6] * q + m[10] * r); normal[4 * c] = Math.round(o[0] * 127); normal[4 * c + 1] = Math.round(o[1] * 127); normal[4 * c + 2] = Math.round(p.close * 127)
      marks[4 * c] = halfOf(along[v]); marks[4 * c + 1] = halfOf(across[v]); marks[4 * c + 2] = halfOf(pace[2 * v] * size / Math.max(scale, 1e-6)); marks[4 * c + 3] = halfOf(pace[2 * v + 1] * size / Math.max(scale, 1e-6))
      when[2 * c] = w; when[2 * c + 1] = l; who[2 * c] = hue && hue[v] >= 0 ? p.dyes[hue[v]] : p.paint; who[2 * c + 1] = id
      c++
    }
    for (const v of I) index[i++] = first + v
    ends[2 * k] = p.goneAt; ends[2 * k + 1] = i
  })
  return { from: far, near: how.near, place, middle, normal, marks, when, who, index, ends, triangles: ni / 3, corners: nc }
}
export function upTo({ ends }, far) { let a = 0, b = ends.length / 2; while (a < b) { const m = a + b >> 1; if (ends[2 * m] > far) a = m + 1; else b = m } return a ? ends[2 * a - 1] : 0 }


export const poured_ = new Held(400); const shared = s => poured_.get(`${sameAs(s.made, s.seed)} ${s.triangles} ${s.near} ${JSON.stringify(s.pixels)}`, () => ({}))
const kept_ = new WeakMap(), keptOf = s => { let k = kept_.get(s); if (!k) kept_.set(s, k = s.given ? {} : shared(s)); return k }
const pour = s => { const kept = keptOf(s); return kept.whole ??= pourOf(s.given ?? surfacesOf(s.made, s.seed), !!s.given, whoIn(s)) }
const whoIn = s => { try { return s.given ? `a square of the floor: ${[...new Set(s.given.map(q => q.name ?? q.label ?? q.dyed?.marks))].slice(0, 5).join(', ') || 'nothing in it'}` : stateOf(s.made)?.alias ?? stateOf(s.made)?.name ?? 'this part' } catch { return 'this part' } }
const grain = () => surfacesOf(part('dust').shape(shape('dust', () => { const q = new Sheet(); q.vertex([0, 0, 0], 0, 0); q.vertex([.002, 0, 0], 1, 0); q.vertex([0, 0, .002], 0, 1); q.index.push(0, 2, 1); return q })), 1)
function pourOf(surfaces, block = false, who = 'this part') {
  let pieces = piecesFrom(surfaces, block); if (!pieces.length) { if (globalThis.process?.versions?.node) fail('E190', `cast() found no surface in ${who}`, 'Give the part, or something that it emits, a .shape().'); console.warn(`no surface in ${who}`); pieces = piecesFrom(grain(), true) }
  const dyes = new Map(); let size = 1e-6, own = 0, wide = 0, low = Infinity, high = -Infinity, full = 0
  for (const p of pieces) {
    p.shines = (p.dyed.glow ?? 0) > .05 || !!p.hue && p.hue[p.part.corners[0]] >= 0 && (glowOf(p.hue.list[p.hue[p.part.corners[0]]]) ?? 0) > .05; p.foot = p.y - (p.many ? 0 : .5 * p.long); p.close = 1; if (!p.turn) full += p.part.triangles.length
    if (p.tinge) p.dyes = p.tinge.list.map(mix => { const key = `${p.paint} ${JSON.stringify(mix)}`; if (!dyes.has(key)) dyes.set(key, paintNumber({ ...p.dyed, ...tinged(p.dyed, mix) }, p.wish)); return dyes.get(key) })
    else if (p.hue) p.dyes = p.hue.list.map(tint => { const key = `${p.paint} ${JSON.stringify(tint)}`; if (!dyes.has(key)) dyes.set(key, paintNumber({ ...p.dyed, tint, shade: undefined, fade: undefined, glow: glowOf(tint) ?? p.dyed.glow }, p.wish)); return dyes.get(key) })
    const { mesh: { position: P }, matrix: m, part } = p; for (let k = 0; k < part.corners.length; k += Math.max(1, part.corners.length >> 6)) { const c = part.corners[k], x = m[0] * P[3 * c] + m[4] * P[3 * c + 1] + m[8] * P[3 * c + 2] + m[12], y = m[1] * P[3 * c] + m[5] * P[3 * c + 1] + m[9] * P[3 * c + 2] + m[13], z = m[2] * P[3 * c] + m[6] * P[3 * c + 1] + m[10] * P[3 * c + 2] + m[14]; size = Math.max(size, Math.abs(x), Math.abs(y), Math.abs(z)); if (p.turn) continue; own = Math.max(own, Math.abs(x), Math.abs(y), Math.abs(z)); wide = Math.max(wide, Math.hypot(x, z)); low = Math.min(low, y); high = Math.max(high, y) }
  }
  for (const p of pieces) { p.widest = p.many && !p.hearty && !p.turns && !block && p.label !== 'bed' ? .1 * own : Infinity; p.bulk = block || p.turn ? 0 : step(.3, .7, p.long / own) }
  if (block) for (const p of pieces) { p.foot = 0; if (p.turns) p.turns.foot = 0 } else if (high > 4) for (const p of pieces) if (p.long < .2 * high) p.close = Math.min(1, .2 + .8 * Math.max(0, p.foot) / (.4 * high))
  return { pieces, size: size * 1.06, own: own * 1.06, wide, low, high, full }          // own: how large it is without the surfaces for far away
}
function tinged({ tint = 'stone', shade, fade }, mix) {
  let light = tint, dark = shade ?? { shadow: tint }, end = fade ?? tint, left = 1; const lit = mix.map(([c, share]) => [glowOf(c) ?? 0, share]).sort((a, b) => b[1] - a[1])[0]; const parts = mix.slice().reverse().map(([c, share]) => { const t = left > 0 ? share / left : 0; left -= share; return [c, t] }).reverse()
  for (const [c, t] of parts) { light = { a: light, b: c, t }; dark = { a: dark, b: { shadow: c }, t }; end = { a: end, b: c, t } } return { tint: light, shade: dark, fade: end, ...lit?.[0] && { glow: lit[0] } }
}
const trianglesAt = (w, far, how) => { let n = 0; for (const p of w.pieces) if (p.goneAt > far && inTurn(p, far, how)) n += leftOf(p, far, how).index.length / 3; return n }
const set = (w, how) => { if (w.how !== how) { w.how = how; for (const p of w.pieces) { decide(p, how); p.goneAt = goneAt(p, how.near) } } return w }          // the pieces belong to one way of getting simpler at a time
function formsOf(s, w = pour(s)) {
  let rough = 1, small = 1; const usual = { ...PIXELS, ...s.pixels }, most = s.triangles ?? Infinity, hows = (near, k) => ({ ...usual, near, k, rough, small }), fits = how => trianglesAt(set(w, how), 0, how) <= most
  const halved = (a, b, good) => { for (let i = 0; i < 11; i++) { const m = Math.sqrt(a * b); if (good(m)) b = m; else a = m } return b }
  let near = s.near ?? Math.min(20, Math.max(2, 2.6 * w.own)), k = 1
  if (!fits(hows(near, 1))) {
    const large = w.pieces.filter(p => p.bulk), bulks = large.map(p => p.bulk), solve = () => halved(1, 64, k => fits(hows(near, k))), spare = by => large.forEach((p, i) => { p.bulk = by * bulks[i] }), cost = () => { const how = hows(near, k); set(w, how); return large.reduce((n, p) => p.goneAt > 0 ? n + leftOf(p, 0, how).index.length / 3 : n, 0) }; spare(0); k = solve()
    const over = share => { const how = hows(near, k); return trianglesAt(set(w, how), 0, how) > share * most }; if (most < 120) while (small < 32 && over(1)) { small *= 2; k = solve() } else while (rough < 2 && over(1.4)) { rough *= 1.08; k = solve() }
    if (large.length && k > 1.3) { const by = [1, .7, .45, .25].find(by => { spare(by); return cost() < .3 * most }); if (by) k = solve(); else spare(0) }
  } else if (s.near === null) near = halved(Math.min(near, Math.max(1.2, .3 * near)), near, near => fits(hows(near, 1)))          // too many: decide everything for more pixels. Some to spare: stay fine until one is nearer
  const how = hows(near, k)
  const list = []; let last = Infinity
  for (let far = 0, i = 0; i < 9; far = far ? 2 * far : 2 * near, i++) { const n = trianglesAt(set(w, how), far, how); if (n < 3 && i) break; if (n > .75 * last) continue; last = n; list.push(lazily({ far, n }, () => levelOf(set(w, how).pieces, far, w.size, how))) }
  return Object.assign(list, { coarser: k, near })
}

export const parcelOf = c => { const s = stateOf(c); return { ...parcel(s.given ?? surfacesOf(s.made, s.seed)), how: { triangles: s.triangles, near: s.near, pixels: s.pixels, block: !!s.given } } }
export const isMade = c => !!keptOf(stateOf(c)).levels
export function madeElsewhere({ how, ...packed }) {
  const w = pourOf(opened(packed), how.block), levels = formsOf(how, w), { pieces, ...whole } = w, looks = [], number = new Map(), forms = levels.map(l => { const { form } = l, who = form.who; for (let i = 0; i < who.length; i += 2) { let n = number.get(who[i]); if (n === undefined) { number.set(who[i], n = looks.length); looks.push(paints[who[i]]) } who[i] = n } return { far: l.far, n: l.n, form } })
  return { whole, forms, looks, near: levels.near, coarser: levels.coarser }
}
export function adopt(c, { whole, forms, looks, near, coarser }) {
  const kept = keptOf(stateOf(c)); if (kept.levels) return; const numbers = looks.map(p => paintNumber(p)); for (const { form: { who } } of forms) for (let i = 0; i < who.length; i += 2) who[i] = numbers[who[i]]
  kept.whole = { ...whole, pieces: [] }; kept.levels = Object.assign(forms, { near, coarser })
}
export const listsOf = ({ forms }) => forms.flatMap(({ form: f }) => [f.place, f.middle, f.normal, f.marks, f.when, f.who, f.index, f.ends].map(a => a.buffer))

const poured = asks('cast', { triangles: 4000, near: null, seed: 1, pixels: null }, (made, how) => {
  if (kindOf(made) !== 'part') fail('E190', `cast() takes a part, not a ${kindOf(made)}`, "For example part('bush').shape(cast(kit.berrybush(), { triangles: 600 })).")
  return casting(made, how)
})
export const cast = Object.assign((made, options = {}) => poured(made, options), { options: poured.options })
const casting = api('cast', {
  as: 'shape',
  start: (made, how) => ({ made, ...how }),
  gives: {
    label: () => 'cast', plain: () => false, ahead: () => [],
    levels: s => keptOf(s).levels ??= formsOf(s),
    size: s => pour(s).size, high: s => pour(s).high, low: s => pour(s).low, wide: s => pour(s).wide, full: s => pour(s).full, pieces: s => pour(s).pieces,
    triangles: s => casting.from(s).levels[0].n,
    left: s => meters => { const all = casting.from(s).levels; let l = all.length - 1; while (l > 0 && all[l].far > meters) l--; return Math.round(upTo(all[l].form, meters) / 3) },
    detail: s => share => casting.from({ ...s, triangles: Math.max(4, Math.round((s.triangles ?? casting.from(s).levels[0].n) * share))}),
    mesh: s => () => keptOf(s).mesh ??= plainOf(casting.from(s).levels[0].form, pour(s).size),
    spine: s => u => { const w = pour(s); return { p: [0, u * w.high, 0], d: [0, 1, 0], x: [1, 0, 0] } },
    bounds: () => undefined,
    parted: s => (k = 0) => { const all = casting.from(s).levels, level = all[Math.min(k, all.length - 1)]; return level.parted ??= partedOf(level.form, pour(s).size) },
  },
  docs: {
    $: 'All copies of a part as one surface, with all their colors and marks, and simpler forms of it for far away', levels: 'Its forms, from the best to the simplest', size: 'How large it is: no corner is farther from its foot along any direction, in meters', high: 'How high it is', wide: 'How far it reaches to the sides', low: 'Its lowest point', triangles: 'How many triangles its best form has', full: 'How many triangles the part had before', pieces: 'What it is made of',
    left: 'left(80): how many triangles are drawn when it stands 80 meters away, in a picture that is 800 pixels high', detail: 'The same with this share of its triangles', parted: 'One surface for each of its looks',
  },
})
const BLOCK = { leaf: 4, thread: 2, wall: .8 }
export const blockOf = (given, near = 1) => casting.from({ given, triangles: null, near, seed: 1, pixels: BLOCK })
const lazily = (about, make) => { let form = null; return Object.defineProperty(about, 'form', { get: () => form ??= make() }) }          // a form that nobody ever sees is never made

const fromHalf = h => { const s = h & 0x8000 ? -1 : 1, e = h >> 10 & 31, m = h & 1023; return s * (e ? 2 ** (e - 15) * (1 + m / 1024) : m * 2 ** -24) }
const out = v => { let x = v[0], y = v[1], z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)]; const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l] }
export const grownAt = (e, wide, last, most) => Math.min(most, Math.max(1, e / wide)) * (1 - step(.68, 1, e / last))
export function posed(form, size, far = form.from, near = form.near, eye = EYE) {
  const { place, middle, normal, marks, when, who } = form, n = place.length / 4, position = new Float32Array(3 * n), N = new Float32Array(3 * n), along = new Float32Array(n), across = new Float32Array(n)
  for (let c = 0; c < n; c++) {
    const up = Math.max(0, middle[4 * c + 1] / 32767 * size - eye), e = FINE * Math.max(near * normal[4 * c + 2] / 127, Math.sqrt(far * far + up * up)) / size, g = grownAt(e, fromHalf(when[2 * c]), fromHalf(when[2 * c + 1]), 2 ** (6 * middle[4 * c + 3] / 32767))
    for (let k = 0; k < 3; k++) position[3 * c + k] = (middle[4 * c + k] + (place[4 * c + k] - middle[4 * c + k]) * g) / 32767 * size; N.set(out([normal[4 * c] / 127, normal[4 * c + 1] / 127]), 3 * c); along[c] = fromHalf(marks[4 * c]); across[c] = fromHalf(marks[4 * c + 1])
  }
  return { position, normal: N, along, across, who }
}
function plainOf(form, size) {
  const { position, normal, along, across, who } = posed(form, size), n = along.length, tints = [], number = new Map(), which = new Uint16Array(n); for (let c = 0; c < n; c++) { const t = paints[who[2 * c]].tint ?? 'stone', key = JSON.stringify(t); if (!number.has(key)) { number.set(key, tints.length); tints.push(t) } which[c] = number.get(key) }
  const share = new Float32Array(n * tints.length); for (let c = 0; c < n; c++) share[c * tints.length + which[c]] = 1
  return { position, normal, along, across, index: Uint32Array.from(form.index), hue: { list: tints, share } }
}
function partedOf(form, size) {
  const { position, normal, along, across, who } = posed(form, size), lists = new Map(); for (let t = 0; t < form.index.length; t += 3) { const k = who[2 * form.index[t]]; if (!lists.has(k)) lists.set(k, []); lists.get(k).push(form.index[t], form.index[t + 1], form.index[t + 2]) }
  return [...lists].map(([paint, list]) => { const number = new Map(), I = Uint32Array.from(list, v => { if (!number.has(v)) number.set(v, number.size); return number.get(v) }), old = [...number.keys()], pick = (a, w) => Float32Array.from({ length: w * old.length }, (_, i) => a[w * old[i / w | 0] + i % w]); return { paint: paints[paint], mesh: { position: pick(position, 3), normal: pick(normal, 3), along: pick(along, 1), across: pick(across, 1), index: I } } })
}
