import { asks, fail, reader, kindOf, hash, nearest as nearestName, clamp } from './core.js'
import { still, floorOf, moving, lively, SCENES } from './found.js'
import { HIDDEN, SMALL } from './smallwords.js'
export { foundIn, grownAround, aroundSlowly, findScene, groundAt, groundsOf, viewsOf, decksOf, wispsOf } from './found.js'

const FAR = 99, TURN = 180 / Math.PI
const asked = v => typeof v === 'function' && kindOf(v) === 'function' && v.length > 1 ? v : reader(v)
const soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }


export const CLUES = {
  smoke: { reach: 70, high: 9 }, specks: { reach: 42, high: 5 }, midges: { reach: 30, high: 2.4 }, glint: { reach: 38, high: 1.2 }, sound: { reach: 30, high: 1, ear: true }, shape: { reach: 45, high: 0 },
}


const level = ({ slope }, most = .16) => soft(2 * most, .6 * most, slope), open = ({ wall, trunk }) => soft(3, 9, Math.min(wall, trunk + 3)), knoll = ({ hill }) => soft(-1.2, 1, hill)
const under = ({ foot }, own = .4) => own + (1 - own) * soft(9, 3.5, foot)

const ALL = ['landing', 'terraces', 'fen', 'yard', 'moor', 'throat', 'sands', 'forest', 'whorl', 'hollow'], from = (...first) => [...first, ...ALL.filter(k => !first.includes(k))]
export const finds = {}
for (const [i, region] of ['landing', 'fen', 'forest', 'terraces', 'hollow', 'yard', 'sands'].entries()) finds[`page${i + 1}`] = { title: 'A Page', lamp: 'Somebody has written down what one does.', dark: 'One cannot read it.', regions: from(region), room: 1.5, high: i % 5 ? 1.2 : 1.5, faces: 'way', clue: { kind: 'shape' }, needs: s => level(s, .14) * (.35 + .65 * soft(48, 16, s.way)), nine: true,
  why: () => 'It has come out of a small book, and somebody has hung it up again.' }
const free = s => .3 + .7 * soft(4, 12, Math.min(s.wall, s.foot, s.trunk)), beside = (s, a, b) => .3 + .7 * soft(b + 14, b, s.way) * soft(a - 5, a, s.way), PLACE = {
  umbrella: { where: ['landing', 'fen'], room: 1.6, high: 2.1, suits: s => level(s, .12) * free(s) * beside(s, 9, 20) }, case: { where: ['landing', 'fen', 'hollow'], room: 1.4, high: .8, suits: s => level(s, .1) * beside(s, 9, 22) },
  ladder: { where: ['sands', 'yard', 'fen'], room: 1.6, high: 6.4, suits: s => level(s, .12) * free(s) }, well: { where: ['terraces', 'yard', 'hollow'], room: 1.7, high: 1.2, suits: s => level(s, .1) }, shoes: { where: ['terraces', 'yard', 'hollow'], room: 2.8, high: 2.7, suits: s => level(s, .08) },
  pillow: { where: ['landing', 'yard', 'moor', 'hollow'], room: 3.8, high: .6, suits: s => level(s, .08) * free(s) }, camera: { where: ['yard', 'sands'], room: 2, high: 1.8, suits: s => level(s, .1) * free(s) }, wardrobe: { where: ['whorl', 'sands', 'hollow'], room: 1.9, high: 2.2, suits: s => level(s, .1) * free(s) },
  below: { where: ['fen'], room: 4.6, high: 2.9, hidden: true, suits: s => level(s, .14) * beside(s, 16, 40) }, net: { where: ['forest', 'moor', 'hollow'], room: 3.6, high: 2.8, hidden: true, suits: s => level(s, .12) * free(s) * beside(s, 14, 40) }, quilt: { where: ['terraces'], room: 3.4, high: 4, hidden: true, suits: s => level(s, .1) * beside(s, 14, 40) },
  hers: { where: ['throat', 'whorl'], room: 6, high: 7.6, hidden: true, suits: s => level(s, .16) * beside(s, 18, 60) }, least: { where: ['hollow'], room: 3, high: 2.1, hidden: true, suits: s => level(s, .1) * beside(s, 12, 40) },
  queue: { where: ['hollow', 'landing', 'yard'], room: 2.6, high: 4.6, suits: s => level(s, .08) * free(s) },
  desk: { where: ['fen', 'yard'], room: 1.8, high: 1.1, suits: s => level(s, .1) * free(s) * beside(s, 9, 30) },
  post: { where: ['fen'], room: 1.6, high: 1.5, suits: s => level(s, .14) * free(s) * beside(s, 12, 45) },
  string: { where: ['moor', 'sands', 'fen'], room: 1.6, high: 2, suits: s => level(s, .14) * free(s) },
  sewing: { where: ['moor', 'hollow'], room: 1.8, high: 1.2, suits: s => level(s, .12) * beside(s, 9, 25) },
  seesaw: { where: ['yard', 'landing'], room: 2.6, high: 1.2, suits: s => level(s, .08) * free(s) * beside(s, 9, 40) },
  lost: { where: ['landing'], room: 3, high: 2.8, faces: 'away', suits: s => level(s, .1) * soft(8, 20, s.way), hidden: true },
  drawers: { where: ['whorl', 'hollow'], room: 3.4, high: 2.2, faces: 'away', suits: s => level(s, .12) * soft(6, 18, s.way) * (.5 + .5 * soft(14, 4, s.foot)), hidden: true },
  lesson: { where: ['yard'], room: 4, high: 2.2, faces: 'away', suits: s => level(s, .08) * soft(10, 26, s.way), hidden: true },
  cards: { where: ['sands'], room: 2, high: 1.4, faces: 'away', suits: s => level(s, .14) * soft(10, 24, s.way), hidden: true },
}
for (const [key, { where, room, high, faces = 'way', suits, hidden = false }] of Object.entries(PLACE)) if (SCENES[key]) finds[key] = { ...(hidden ? HIDDEN : SMALL)[key], regions: where, room, high, faces, hidden, clue: { kind: high > 2.5 ? 'shape' : 'glint' }, needs: suits, nine: true, why: () => 'Somebody has left it here, in the ninety-ninth year.' }
if (SCENES.arms) finds.arms = { ...SMALL.arms, regions: [], room: 1.2, high: 2.8, faces: 'way', clue: { kind: 'shape' }, needs: () => 0, fork: true, nine: true, why: () => 'Where ways cross, somebody has to say where they go.' }
const KEYS = Object.keys(finds)
for (const key of KEYS) { const f = finds[key]; f.key = key; f.says ??= `${f.lamp} ${f.dark}`; f.level ??= Math.max(1, f.room - .4); f.home = f.regions[0]; f.clue = { ...CLUES[f.clue.kind], ...f.clue }; f.part = how => still(key, how); f.floor = how => floorOf(key, how); f.moves = how => moving(key, how); f.lives = how => lively(key, how); f.around = SCENES[key]?.around ?? []; f.done = !!SCENES[key] }


const scattered = side => {
  const cells = new Map(), key = (i, j) => i * 4096 + j
  return {
    add(x, z, r = 0) { const k = key(Math.floor(x / side), Math.floor(z / side)), list = cells.get(k); if (list) list.push(x, z, r); else cells.set(k, [x, z, r]) },
    far(x, z) { const i = Math.floor(x / side), j = Math.floor(z / side); let best = side; for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { const list = cells.get(key(a, b)); if (list) for (let k = 0; k < list.length; k += 3) { const dx = list[k] - x, dz = list[k + 1] - z, d = Math.sqrt(dx * dx + dz * dz) - list[k + 2]; if (d < best) best = d } } return best },
  }
}
function closest(n, marked) {
  const N = n * n, at = new Int32Array(N).fill(-1), far = new Float32Array(N).fill(1e9); for (let q = 0; q < N; q++) if (marked[q]) { at[q] = q; far[q] = 0 }
  const ask = (q, i, j, r) => { const s = at[r]; if (s < 0) return; const dx = s % n - i, dz = (s / n | 0) - j, d = dx * dx + dz * dz; if (d < far[q]) { far[q] = d; at[q] = s } }
  for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) { const q = j * n + i; if (i) ask(q, i, j, q - 1); if (j) { ask(q, i, j, q - n); if (i) ask(q, i, j, q - n - 1); if (i < n - 1) ask(q, i, j, q - n + 1) } } for (let i = n - 2; i >= 0; i--) ask(j * n + i, i, j, j * n + i + 1) }
  for (let j = n - 1; j >= 0; j--) { for (let i = n - 1; i >= 0; i--) { const q = j * n + i; if (i < n - 1) ask(q, i, j, q + 1); if (j < n - 1) { ask(q, i, j, q + n); if (i) ask(q, i, j, q + n - 1); if (i < n - 1) ask(q, i, j, q + n + 1) } } for (let i = 1; i < n; i++) ask(j * n + i, i, j, j * n + i - 1) }
  return at
}

const pointsOf = way => (Array.isArray(way) ? way : way.points ?? []).map(p => Array.isArray(p) ? p.length > 2 ? [p[0], p[2]] : p : [p.x, p.z])
const isTrodden = way => Array.isArray(way) || !['trail', 'hidden', 'ride'].includes(way.kind)
const isAt = w => Array.isArray(w) ? w.length > 2 ? [w[0], w[2]] : w : w.at ?? [w.x, w.z]

const CELL = 4          // the land is asked every four meters

const lot = (seed, i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k + 16 * seed, 1440662683); h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 15, 1911520717); return ((h ^ h >>> 16) >>> 0) / 4294967296 }
function survey({ height, region, wet, ways, wonders, trunk, reach, middle, sea, seed, off, clear, fine }) {
  const f = asked(height), damp = asked(wet), wood = trunk === null ? null : asked(trunk), n = Math.round(2 * reach / CELL) + 1, N = n * n, H = new Float64Array(N), water = new Uint8Array(N), steep = new Uint8Array(N), at = i => i * CELL - reach, own = hash(String(seed)) & 0xffffff
  for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) { const x = at(i), z = at(j); H[q] = f(x, z); if (H[q] < sea + .25 || damp(x, z) > .5) water[q] = 1 }
  let cliffs = false; const GX = new Float32Array(N), GZ = new Float32Array(N), most = .85 * CELL
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const q = j * n + i, h = H[q], r = H[q + 1] - h, l = h - H[q - 1], d = H[q + n] - h, u = h - H[q - n], gx = GX[q] = Math.abs(r) > Math.abs(l) ? r : l, gz = GZ[q] = Math.abs(d) > Math.abs(u) ? d : u; if (gx * gx + gz * gz > most * most && h > sea - 1) { steep[q] = 1; cliffs = true } }
  const shore = closest(n, water), wall = cliffs ? closest(n, steep) : null
  const near = scattered(Math.max(off, 20)), lines = [], paved = new Uint8Array(N), pointAt = new Int32Array(N); for (const way of ways) if (isTrodden(way)) for (const [x, z] of pointsOf(way)) { near.add(x, z); const i = Math.round((x + reach) / CELL), j = Math.round((z + reach) / CELL); if (i >= 0 && j >= 0 && i < n && j < n) { const q = j * n + i; if (!paved[q]) { paved[q] = 1; pointAt[q] = lines.push([x, z]) - 1 } } }
  const beside = lines.length ? closest(n, paved) : null, marks = wonders.map(w => [...isAt(w), Math.max(clear, (w.keep ?? 0) + 8) + .01]), spots = []
  for (let j = 2; j < n - 2; j++) for (let i = 2; i < n - 2; i++) {
    const q = j * n + i; if (water[q] || steep[q]) continue; const x = at(i) + 3 * (lot(own, i, j, 1) - .5), z = at(j) + 3 * (lot(own, i, j, 2) - .5)
    let free = true; for (const [a, b, r] of marks) if ((a - x) ** 2 + (b - z) ** 2 < r * r) { free = false; break } if (!free || near.far(x, z) < off + .01) continue; const where = region(x, z); if (!where) continue
    const h = H[q], e = H[q + 1], w = H[q - 1], s = H[q + n], o = H[q - n], gx = (e - w) / (2 * CELL), gz = (s - o) / (2 * CELL), bow = Math.max(Math.abs((e + w) / 2 - h), Math.abs((s + o) / 2 - h), Math.abs((H[q + n + 1] + H[q - n - 1]) / 2 - h), Math.abs((H[q + n - 1] + H[q - n + 1]) / 2 - h))
    const p = { x, z, at: { x, z }, region: where, height: h - sea, slope: Math.sqrt(gx * gx + gz * gz) + bow / CELL, gx, gz, wall: FAR, foot: FAR, rim: FAR, water: FAR, trunk: wood ? wood(x, z) : FAR, way: FAR, far: Math.sqrt((x - middle[0]) ** 2 + (z - middle[1]) ** 2), hill: 0, luck: lot(own, i, j, 3), gap: Infinity, from: null, seen: null, outX: 0, outZ: 0, seaX: 0, seaZ: 0 }          // out: away from the wall above, or over the edge. sea: to the next water
    if (fine) { const y = fine(x, z); let most = 0; for (let k = 0; k < 8; k++) most = Math.max(most, Math.abs(fine(x + 2.2 * Math.sin(k * Math.PI / 4), z + 2.2 * Math.cos(k * Math.PI / 4)) - y)); p.slope = most / 4 }
    if (wall && wall[q] >= 0) { const r = wall[q], dx = at(r % n) - x, dz = at(r / n | 0) - z, d = Math.sqrt(dx * dx + dz * dz), up = dx * GX[r] + dz * GZ[r] > 0; p.wall = d; if (up) p.foot = d; else p.rim = d; p.outX = (up ? -dx : dx) / d; p.outZ = (up ? -dz : dz) / d }
    if (shore[q] >= 0) { const r = shore[q], dx = at(r % n) - x, dz = at(r / n | 0) - z; p.water = Math.sqrt(dx * dx + dz * dz); p.seaX = dx / p.water; p.seaZ = dz / p.water }
    const up = j < 3 ? 0 : 3 * n, down = j > n - 4 ? 0 : 3 * n, left = i < 3 ? 0 : 3, right = i > n - 4 ? 0 : 3; p.hill = h - (H[q + right] + H[q - left] + H[q + down] + H[q - up] + H[q + 2 + 2 * n] + H[q - 2 + 2 * n] + H[q + 2 - 2 * n] + H[q - 2 - 2 * n]) / 8
    if (beside) { p.from = lines[pointAt[beside[q]]]; p.way = Math.sqrt((p.from[0] - x) ** 2 + (p.from[1] - z) ** 2) }
    spots.push(p)
  }
  const rough = (x, z) => { let a = (x + reach) / CELL, b = (z + reach) / CELL; a = a < 0 ? 0 : a > n - 1.001 ? n - 1.001 : a; b = b < 0 ? 0 : b > n - 1.001 ? n - 1.001 : b; const i = a | 0, j = b | 0, p = a - i, r = b - j, k = j * n + i; return (H[k] * (1 - p) + H[k + 1] * p) * (1 - r) + (H[k + n] * (1 - p) + H[k + n + 1] * p) * r }
  return { spots, rough }
}
export function sees(height, [ax, az], up, [bx, bz], high) {
  const f = asked(height), d = Math.hypot(bx - ax, bz - az), k = Math.ceil(d / 2), y0 = f(ax, az) + up, y1 = f(bx, bz) + high
  for (let i = 1; i < k; i++) { const t = i / k; if (f(ax + (bx - ax) * t, az + (bz - az) * t) > y0 + (y1 - y0) * t) return false } return true
}

export function afoot(height, ways, { reach = 256, sea = 0, step = .62 } = {}) {
  const f = asked(height), m = Math.ceil(reach), n = 2 * m + 1, H = new Float32Array(n * n), been = new Uint8Array(n * n), list = []; for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) { const h = f(i - m, j - m); H[q] = h < sea + .15 ? NaN : h }
  const begin = (x, y, z) => { const i = Math.round(x) + m, j = Math.round(z) + m; if (i < 5 || j < 5 || i > n - 6 || j > n - 6) return; const put = q => { if (been[q]) return true; if (!(Math.abs(H[q] - y) < .8)) return false; been[q] = 1; list.push(q); return true }; if (!put(j * n + i)) for (const r of [2, 4]) for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) put((j + b) * n + i + a) }
  for (const w of ways) if (w.kind !== 'ride') for (const p of w.points ?? w) Array.isArray(p) ? p.length > 2 ? begin(...p) : begin(p[0], f(p[0], p[1]), p[1]) : begin(p.x, p.y === undefined ? f(p.x, p.z) : p.y - (w.sea ?? 0), p.z)
  for (let k = 0; k < list.length; k++) { const q = list[k], i = q % n, j = q / n | 0; if (i < 1 || j < 1 || i > n - 2 || j > n - 2) continue; for (const d of [1, -1, n, -n]) if (!been[q + d] && Math.abs(H[q + d] - H[q]) <= step) { been[q + d] = 1; list.push(q + d) } }
  return Object.assign((x, z) => { const i = Math.round(x) + m, j = Math.round(z) + m; return i >= 0 && j >= 0 && i < n && j < n && been[j * n + i] === 1 }, { share: list.length / (n * n) })
}

export const placeFinds = asks('placeFinds', { seed: 1, count: 30, height: null, region: null, wet: 0, ways: [], wonders: [], trunk: null, reach: 204, middle: [0, 0], sea: 0, off: 12, apart: 17, clear: 20, only: null, without: [], seen: 6, afoot: null, fine: null, uneven: 1.1, taken: [] }, how => {
  const { seed, count, apart, off, only, without } = how; if (how.height === null || typeof how.region !== 'function') fail('E620', 'placeFinds() needs a land: height and region', 'For example placeFinds({ seed: 7, height: (x, z) => 2, region: () => \'moor\' }).')
  for (const k of [only ?? [], without].flat()) if (!finds[k]) fail('E621', `there is no find called '${k}'`, nearestName(k, KEYS) ? `Did you mean '${nearestName(k, KEYS)}'?` : `There are ${KEYS.join(', ')}.`)
  const { spots, rough } = survey(how), wanted = KEYS.filter(k => (!only || only.includes(k)) && !without.includes(k))
  const parted = {}; spots.forEach((p, i) => (parted[p.region] ??= []).push(i))
  const offers = wanted.map(key => { const d = finds[key], fits = new Float32Array(spots.length); let some = false, good = 0; d.regions.forEach((r, k) => { for (const i of parted[r] ?? []) { const v = d.needs(spots[i]); if (v > .12) { fits[i] = v * (1 - .07 * k); some = true; if (v > .5) good++ } } }); return { key, d, fits, some, good, luck: hash(`${seed} ${key}`) / 4294967296 } })
  const come = offers.filter(o => o.some).sort((a, b) => !!b.d.tells - !!a.d.tells || a.luck - b.luck), left = offers.filter(o => !o.some).map(o => o.key), out = []
  const chosen = come.slice(0, count), rest = come.slice(count); chosen.sort((a, b) => !!b.d.tells - !!a.d.tells || a.good - b.good || a.luck - b.luck); let shown = 0
  const f = asked(how.height), damp = asked(how.wet), dry = ({ x, z }, r) => { for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, q = k % 2 ? r + .5 : r / 2, X = x + q * Math.sin(a), Z = z + q * Math.cos(a); if (f(X, Z) < how.sea + .2 || damp(X, Z) > .5) return false } return true }
  const settle = ({ key, d, fits }) => {
    let best = null, most = 0, own = 0; const tall = !d.hidden && (d.clue.kind === 'shape' || d.high > 3.5)
    for (let i = 0; i < fits.length; i++) {
      if (fits[i] <= most) continue; const p = spots[i]; if (p.gap < apart + .01 || p.water < d.room + 2) continue          // the whole room stands on dry land
      let score = fits[i] * (.72 + .28 * p.luck) * (.45 + .55 * soft(apart, 60, Math.min(p.gap, 60))); if (score <= most) continue
      if (d.looks && !(p.free ??= facing(rough, p, how)) || how.afoot && !(p.go ??= how.afoot(p.x, p.z)) || how.taken.some(([a, b, r]) => (a - p.x) ** 2 + (b - p.z) ** 2 < (r + d.room) ** 2)) continue
      if (p.from && p.seen === null) p.seen = p.way < 48 && sees(rough, p.from, 1.6, [p.x, p.z], 2.4)
      if (d.hidden && p.seen) score *= .2; else if (p.seen !== (tall && shown < how.seen)) score *= .62; if (score > most) { most = score; best = p; own = i }
    }
    if (!best) return false
    const no = () => { fits[own] = 0; return settle({ key, d, fits }) }; if (!dry(best, d.room)) return no()          // a pool so small that the grid has not seen it
    const row = placed(key, d, best, how), h0 = how.fine?.(best.x, best.z); if (how.afoot && !how.afoot(...row.front)) return no()          // nobody could stand in front of it
    if (how.fine && d.faces !== 'rim') for (let k = 0; k < 16; k++) for (const q of [.5, .92]) if (!(Math.abs(how.fine(best.x + q * d.room * Math.sin(k * Math.PI / 8), best.z + q * d.room * Math.cos(k * Math.PI / 8)) - h0) < how.uneven)) return no()          // half of it would stand in a wall
    for (const p of spots) { const dx = p.x - best.x, dz = p.z - best.z, g = Math.sqrt(dx * dx + dz * dz); if (g < p.gap) p.gap = g }
    if (best.seen) shown++; out.push(row); return true
  }
  for (const o of chosen) if (!settle(o)) left.push(o.key)
  for (const o of rest) if (out.length < count) { if (!settle(o)) left.push(o.key) } else left.push(o.key)
  return Object.assign(out, { left })          // left: those that have found no place
})
function facing(f, { x, z }, { middle: [mx, mz], sea }) { const far = Math.hypot(x - mx, z - mz), eye = f(x, z) + 1.6, goal = sea + 20, end = far - 52; for (let d = 6; d < end; d += 4) { const t = d / far; if (f(x + (mx - x) * t, z + (mz - z) * t) > eye + (goal - eye) * d / end - .5) return false } return end > 0 }
function placed(key, d, p, { middle, sea }) {
  const unit = ([x, z]) => { const l = Math.hypot(x, z); return l > 1e-6 ? [x / l, z / l] : [0, 0] }, add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k], down = unit([-p.gx, -p.gz]), to = p.from ? unit([p.from[0] - p.x, p.from[1] - p.z]) : unit([p.x - middle[0], p.z - middle[1]])
  let come = add([0, 0], to, 1); come = add(come, down, clamp(p.slope / .2)); if (p.wall < 14) come = add(come, [p.outX, p.outZ], .9 * (p.foot < FAR ? 1 : -.6)); come = unit(come)
  const inner = unit([middle[0] - p.x, middle[1] - p.z]), side = inner[0] * come[1] - inner[1] * come[0] < 0 ? 1 : -1
  const look = { way: come, away: [-come[0], -come[1]], middle: inner, along: [inner[1] * side, -inner[0] * side], sea: p.water < 60 ? [p.seaX, p.seaZ] : unit([p.x - middle[0], p.z - middle[1]]), rim: p.rim < FAR ? [p.outX, p.outZ] : down, open: p.foot < 16 ? [p.outX, p.outZ] : come }[d.faces] ?? come
  const turn = 90 * Math.round(Math.atan2(...look) * TURN / 90), round = v => Math.round(v * 100) / 100          // what is built stands on the grid of the building
  if (d.faces === 'away' || d.faces === 'open' || d.faces === 'rim') come = [Math.sin(turn / TURN), Math.cos(turn / TURN)]
  return { key, at: [round(p.x), round(p.z)], turn, room: d.room, level: d.level, region: p.region, ...d.hidden && { hidden: true }, front: [round(p.x + come[0] * (d.room + 1.5)), round(p.z + come[1] * (d.room + 1.5))], seen: p.seen ? p.from.map(round) : null, seed: hash(`${key} ${round(p.x)} ${round(p.z)}`) % 1000 }
}


export const roomsOf = (list, more = 0) => list.flatMap(({ at: [x, z], front: [a, b], room }) => { const l = Math.hypot(a - x, b - z) || 1; return [[x, z, room + more, room - .5], ...[1.5, 4, 6.5].map(d => [x + (a - x) / l * (room + d), z + (b - z) / l * (room + d), 2 + more, .6])] })

export const calls = asks('calls', { at: null, finds: [], wonders: [], height: 0, sight: 200, within: 40, eyes: 1.6 }, ({ at, finds: list, wonders, height, sight, within, eyes }) => {
  if (!Array.isArray(at)) fail('E622', 'calls() needs a point: at: [x, z]', 'For example calls({ at: [40, -20], finds, wonders, height }).')
  const [x, z] = at.length > 2 ? [at[0], at[2]] : at, clear = asked(sight), here = clear(x, z), out = []
  const row = (key, what, by, far, X, Z, strength) => out.push({ key, what, by, far: Math.round(far * 10) / 10, turn: Math.round(Math.atan2(X - x, Z - z) * TURN), strength: Math.round(100 * clamp(strength)) / 100 })
  for (const p of list) {
    const d = finds[p.key], [X, Z] = p.at, far = Math.hypot(X - x, Z - z), { clue } = d; if (far > within) continue
    const view = Math.min(here, clear(X, Z)), rise = clue.kind === 'shape' ? d.high * .8 : clue.high          // what rises is seen above bushes, but not through a forest
    if (clue.ear) { if (far < clue.reach) row(p.key, 'find', clue.kind, far, X, Z, 1 - far / clue.reach); else if (far < Math.min(view, 12 * d.high) && sees(height, [x, z], eyes, [X, Z], d.high * .8)) row(p.key, 'find', 'shape', far, X, Z, .6 * (1 - far / (12 * d.high))); continue }
    const high = Math.max(rise, d.high * .8), reach = Math.max(clue.reach, clue.kind === 'shape' ? Math.min(60, 11 * d.high) : 0); if (far < Math.min(reach, Math.max(view, clue.high > 3 ? .8 * reach : 0)) && sees(height, [x, z], eyes, [X, Z], high)) row(p.key, 'find', clue.kind, far, X, Z, 1.1 - far / reach)
  }
  for (const w of wonders) { const [X, Z] = isAt(w), far = Math.hypot(X - x, Z - z) - (w.near ?? 0) * .4, high = w.high ?? 10; if (far < within && far < Math.max(here, high * 1.5) && sees(height, [x, z], eyes, [X, Z], high * .7)) row(w.key ?? null, 'wonder', 'shape', Math.max(0, far), X, Z, clamp(high / Math.max(8, far)) * .9) }
  return out.sort((a, b) => b.strength - a.strength)
})
export const quiet = asks('quiet', { height: null, region: null, wet: 0, ways: [], finds: [], wonders: [], sight: 200, within: 40, step: 10, reach: 200, sea: 0, off: 10 }, how => {
  const { height, region, wet, ways, step, reach, sea, off } = how, f = asked(height), damp = asked(wet), near = scattered(Math.max(12, off)), silent = []; let many = 0; for (const w of ways) if (isTrodden(w)) for (const [x, z] of pointsOf(w)) near.add(x, z)
  for (let z = -reach; z <= reach; z += step) for (let x = -reach; x <= reach; x += step) { if (!region(x, z) || f(x, z) < sea + .1 || damp(x, z) > .5 || near.far(x, z) < off) continue; many++; if (!calls({ at: [x, z], finds: how.finds, wonders: how.wonders, height: f, sight: how.sight, within: how.within }).length) silent.push([x, z]) }
  return { asked: many, silent, share: many ? 1 - silent.length / many : 1 }
})
