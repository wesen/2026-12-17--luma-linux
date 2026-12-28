// The inside of the Whorl. From outside it is stone. From inside it is what the inside of every shell is: smooth, and of all colors that a pearl can have.
// Its walls follow the skin (whorl.js, wallIn), the ledges are its ceilings, and in the middle stands the column around which everything has grown. A stair has been laid on the fold that runs up around it.
import { part, asks, random, noise, aloft, live } from './core.js'
import { Sheet, shape, stone } from './shapes.js'
import { hold, lerp, soft, TAU } from './earth.js'
import { SPIRAL, RIBS, outer, ledge, axis, angleOf, wallIn, hallRim, openings, pierced, COLUMN, HALL } from './whorl.js'
import { blend } from './palettes.js'

const { shrink, turns, top } = SPIRAL, LAST = turns + 1, once = aloft([[0, 0, 0]]), H = t => ledge(Math.min(t, turns)), thick = t => 1.35 * shrink ** (t * .4)
const low = t => t < 1 ? HALL.floor - 1.2 : H(t - 1) - thick(t - 1), high = t => H(t) - thick(t)          // where the wall of a turn begins and ends
const at = (a, r, y) => { const [x, z] = axis(y); return [x + r * Math.sin(a), y, z + r * Math.cos(a)] }

// #region vault
// One net for wall and ceiling: rows from 0 to 1 climb the wall, and from 1 to 2 they go in along the ceiling, to the foot of the wall of the next turn. On every rib of the skin there is one inside.
const STEPS = [0, .2, .34, .42, .47, .5, .53, .58, .66, .8], ROWS = [0, .06, .14, .28, .46, .64, .8, .92, 1, 1.05, 1.2, 1.45, 1.75, 2]
const vault = shape('vault', o => {
  const s = new Sheet(), coarse = (o.share ?? 1) < .35, some = coarse ? [0, .5] : STEPS, cuts = openings.filter(h => h.t < LAST - .05).map(h => ({ ...h, ...h.inner })), rows = coarse ? [0, .14, .46, .8, 1, 1.45, 2] : ROWS, ts = [], list = [blend('petal', 'dark', .5), blend('mint', 'dark', .48), 'dark', blend('sun', 'dark', .3)], share = []
  for (let k = 0; k < LAST * RIBS; k++) for (const q of some) ts.push((k + q) / RIBS); ts.push(LAST)
  const put = (t, q) => {
    const k = shrink ** (t * .5), a = angleOf(t), f = t * RIBS - Math.floor(t * RIBS) - .5, rib = Math.exp(-f * f / .009) * (.8 + .5 * noise(Math.floor(t * RIBS) * 1.7, 3)), y0 = low(t), y1 = high(t), r0 = wallIn(t), r1 = t + 1 > LAST ? 0 : wallIn(t + 1), wave = .5 * (noise(t * 31, q * 3 + 5) - .5)
    let r = r0, y, up = hold(q)
    if (q <= 1) { y = lerp(y0, y1, q); r -= (1.05 * rib * k + wave) * soft(0, .1, q) + 1.5 * k * soft(.74, 1, q) ** 2 } else { const u = q - 1; r = lerp(r0 - 1.5 * k * (1 - u), r1, u); y = y1 - (.85 * rib * k + wave) * Math.sin(Math.PI * hold(.5 + u * .5)) - .5 * k * soft(.2, 0, u) }
    // The edge of every opening is thick and smooth, as if it had healed.
    let edge = 0; if (q < 1) for (const h of cuts) { if (Math.abs(t - h.t) > .06) continue; const dx = (t - h.t) * TAU * r0 / h.size[0], dy = (y - h.y) / h.size[1], d = Math.sqrt(dx * dx + dy * dy); if (d < 2.4) { r -= .5 * Math.min(1.5, h.size[0]) * Math.exp(-((d - 1.16) ** 2) / .05); edge = Math.max(edge, soft(1.75, 1.2, d)) } }
    s.vertex(at(a, Math.max(r, 0), y), t / LAST, q / 2)
    // Bands that have grown one after the other, along the spiral and across it, as on any shell.
    const band = noise(t * 5 + 40, q * 4.2) + .35 * (noise(t * 150, q * 1.4) - .5), pink = soft(.42, .7, band), green = soft(.44, .24, band), damp = t < 1 ? soft(.12, .0, q) : 0
    share.push(.75 * pink * (1 - damp), .8 * green * (1 - damp), Math.min(.8, .6 * damp + .55 * soft(1.6, 2, q) + .32 * Math.exp(-((Math.abs(f) - .13) ** 2) / .0016) + .3 * soft(.45, .7, noise(t * 13 + 9, q * 3))), .7 * edge)
  }
  pierced(s, { ts, rows, put, spot: (t, q) => q > 1 ? 200 + q : lerp(low(t), high(t), q), rowOf: (t, y) => hold((y - low(t)) / (high(t) - low(t))), radius: wallIn, cuts, inwards: true, round: coarse ? 1 : 3 })
  s.hue = { list, share: Float32Array.from(share) }; return s
})
// #endregion

// #region floor
// Sand that has been blown in, in low waves around the middle, and drifts of it at the wall. A film of water lies in one hollow of it.
const POOL = { at: [9.5, 7.5], r: 8.4 }, wet = (x, z) => { const a = Math.atan2(x - POOL.at[0], z - POOL.at[1]); return Math.hypot(x - POOL.at[0], z - POOL.at[1]) / (POOL.r * (1 + .22 * Math.sin(3 * a + 1) + .1 * Math.sin(5 * a))) }
const sand = shape('hallsand', o => {
  const s = new Sheet(), n = (o.share ?? 1) < .35 ? 36 : 96, share = [], rings = [0, 2, 4, 5.6, 7.5, 9.5, 12, 14.5, 17, 19.5, 22, 24.5, 27, 30], more = [0, .25, .5, .75, 1]
  for (let i = 0; i <= n; i++) {
    const a = i / n * TAU, rim = hallRim(a), t = ((a / TAU - SPIRAL.from / 360) % 1 + 1) % 1, end = wallIn(t) + .2, pile = noise(Math.sin(a) * 2.4 + 5, Math.cos(a) * 2.4 + 5)
    for (const [j, q] of [...rings, ...more].entries()) {
      const out = j >= rings.length, r = out ? lerp(rim, end, q) : q / 30 * rim, x = r * Math.sin(a), z = r * Math.cos(a), w = wet(x, z), y = HALL.floor - .05 + (out ? 2.6 * q ** 1.3 * (.35 + pile) : .05 * Math.sin(r * 2.1 + 3 * noise(x * .1, z * .1)) - .06 * soft(1.25, .85, w))
      s.vertex([x, y, z], a / TAU * 8, r / 30 * 3.2); share.push(.7 * soft(1.4, 1, w), .16 * soft(.45, .75, noise(x * .16 + 9, z * .16)) * (1 - soft(1.6, 1.1, w)), .75 * soft(.35, 1, out ? q : 0))
    }
  }
  s.weave(0, n + 1, rings.length + more.length, false); s.index.reverse(); s.hue = { list: ['slate', 'petal', 'dark'], share: Float32Array.from(share) }; return s
})
const film = shape('film', () => { const s = new Sheet(), n = 40; s.vertex([POOL.at[0], HALL.floor + .012, POOL.at[1]], .5, .74); for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = POOL.r * .97 * (1 + .22 * Math.sin(3 * a + 1) + .1 * Math.sin(5 * a)); s.vertex([POOL.at[0] + r * Math.sin(a), HALL.floor + .012, POOL.at[1] + r * Math.cos(a)], .5, .74); if (i) s.index.push(0, i, i + 1) } return s })
// #endregion

// #region pillar
// The column: three strands that turn around each other, wide at its foot and wide again below the roof. On it runs the fold that carries the stair. Above the stair it goes on, as a narrow edge.
const SLOPE = COLUMN.turns / (ledge(((COLUMN.door[0] / 360 - SPIRAL.from / 360) % 1 + 1) % 1 + COLUMN.door[1]) - .3 - HALL.floor), turnOf = y => COLUMN.from / 360 * TAU + (y - HALL.floor) * SLOPE * TAU, END = HALL.floor + COLUMN.turns / SLOPE
const pillar = shape('columella', o => {
  const s = new Sheet(), coarse = (o.share ?? 1) < .35, n = coarse ? 26 : 74, m = coarse ? 14 : 30, share = []
  for (let i = 0; i <= n; i++) { const y = lerp(HALL.floor - .4, top - .8, i / n), thickness = 2.35 - .7 * i / n + 1.5 * Math.exp(-(y - HALL.floor + .4) / 1.6) + 6 * soft(top - 11, top, y) ** 2; for (let j = 0; j <= m; j++) { const a = j / m * TAU, f = 1.5 * (a - turnOf(y)), strand = Math.abs(Math.sin(f)), r = thickness * (.84 + .3 * strand ** .6) + .16 * (noise(Math.sin(a) * 2 + 7, y * .5) - .5); s.vertex(at(a, r, y), i / n * 9, j / m * 3); share.push(.75 * soft(.4, .7, noise(y * .12, strand * 1.2)), .75 * soft(.45, .05, strand), .5 * soft(.55, .8, noise(y * .3 + 20, a % TAU < 3 ? 1 : 2))) } }
  s.weave(0, n + 1, m + 1, false); s.index.reverse(); s.hue = { list: ['petal', 'dark', 'mint'], share: Float32Array.from(share) }; return s
})
const EDGE = [[1.7, .02], [4.1, .0], [5.75, -.05], [5.98, -.24], [5.7, -.62], [4.3, -1.7], [2.7, -2.9], [1.6, -3.5]]
// Its upper side is a stair, as far as one can go up: somebody has cut the steps into it, and many have worn them.
const fold = shape('fold', o => {
  const s = new Sheet(), rise = top - 3 - HALL.floor, coarse = (o.share ?? 1) < .35, share = [], m = EDGE.length, STEP = .34, steps = Math.round((END - HALL.floor) / STEP); let count = 0
  // One row across the fold: y is the height of its middle line, and flat the height of the step there.
  const row = (y, flat = y) => { const a = turnOf(y), wide = lerp(.5, 1, soft(END + 6, END + 1.2, y)) * soft(HALL.floor - 2, HALL.floor + .4, y), worn = .05 * noise(y * 3, 2); EDGE.forEach(([r, dy], j) => { const R = 1.9 + (r - 1.9) * (r > 1.9 ? wide : 1); s.vertex(at(a, R, (j < 3 ? flat - .04 - (j === 1 ? worn : 0) : y - .12) + dy * (.5 + .5 * wide)), (y - HALL.floor) / rise * 30, j / m * 2); share.push(j > 3 ? .6 : 0, j === 2 || j === 3 ? .7 : .25) }); return count++ }
  const strip = (a, b) => { for (let j = 0; j < m - 1; j++) { const A = a * m + j, C = b * m + j; s.index.push(A, A + 1, C, A + 1, C + 1, C) } }
  if (!coarse) for (let i = 0; i < steps; i++) { const y = HALL.floor + (END - HALL.floor) * i / steps, z = HALL.floor + (END - HALL.floor) * (i + 1) / steps, h = (y + z) / 2; strip(row(y, h), row(z - .001, h)); if (i < steps - 1) strip(row(z - .001, h), row(z, h + z - y)) }
  const from = coarse ? HALL.floor : END, n = Math.round((HALL.floor + rise - from) / (coarse ? 1.1 : .5)); let last = null; for (let i = 0; i <= n; i++) { const r = row(lerp(from, HALL.floor + rise, i / n)); if (last !== null) strip(last, r); last = r }
  s.hue = { list: ['dark', 'petal'], share: Float32Array.from(share) }; return s
})
// #endregion

// #region light
// Every hole lets in as much sun as falls on it. Where the shaft ends, the room knows: it goes on until it meets the floor or a wall.
const within = ([x, y, z]) => { if (y < HALL.floor || y > top - 2) return false; const [ax, az] = axis(y), r = Math.hypot(x - ax, z - az), q = ((Math.atan2(x - ax, z - az) / TAU - SPIRAL.from / 360) % 1 + 1) % 1; let t = q; while (t < LAST && high(t) < y) t++; return r < wallIn(t) }
const towards = ([turn, height]) => { const a = turn / 360 * TAU, h = height / 360 * TAU; return [-Math.sin(a) * Math.cos(h), -Math.sin(h), Math.cos(a) * Math.cos(h)] }
// How long the shaft of a hole is when the sun stands there: 0 if it stands behind the wall.
const reachOf = (p, a, sun) => { const d = towards(sun), into = -(d[0] * Math.sin(a) + d[2] * Math.cos(a)); if (into < .3 || sun[1] < 4) return 0; let l = 1; while (l < 90 && within(p.map((v, i) => v + d[i] * l))) l += 1.5; return l }
// A beam stands where the light lands, and always points at the sun by itself (stage.js).
const spear = shape('spear', () => { const s = new Sheet(), n = 12; for (let i = 0; i <= 1; i++) for (let j = 0; j <= n; j++) { const a = j / n * TAU, r = 1.35 - .35 * i; s.vertex([r * Math.cos(a), i, r * Math.sin(a)], .04 + .42 * i, j / n) } s.weave(0, 2, n + 1, false); return s })
// sun: a lambda that gives the place of the sun, as .day() gets it.
export const shafts = asks('shafts', { strength: .7, least: 8 }, (sun, { strength, least }) => {
  const list = openings.filter(o => o.y > HALL.floor + least && o.t < LAST - .4).map(o => { const a = angleOf(o.t), r = wallIn(o.t) - .4; return { at: at(a, r, o.y), a, size: (o.size[0] + o.size[1]) / 2 } }); let key = '', known = []
  const now = i => { const s = sun(), k = `${s[0].toFixed(1)} ${s[1].toFixed(1)}`; if (k !== key) { key = k; const d = towards(s); known = list.map(h => { const l = reachOf(h.at, h.a, s); return { l, at: h.at.map((v, q) => v + d[q] * l), size: h.size } }) } return known[i] }
  return part('shafts').emit(part('shaft').shape(spear).marks('beam').tint(blend('#000000', 'sun', strength)).follow(live(({ i }) => now(i).at)).size(live(({ i }) => { const { l, size } = now(i); return l ? [size, l, size] : [0, 0, 0] })), aloft(list.map(() => [0, 0, 0])))
})
// #endregion

// #region room
// Pieces that have come down from the vault, some of them higher than a person.
const BLOCK = Array.from({ length: 5 }, (_, i) => stone({ width: 1.6, height: 1.1, depth: 1.2, cuts: 10, block: 5, soft: .05, seed: 610 + i }).steps(2))
const fallen = (() => { const rng = random('fallen'), out = []; for (let i = 0; i < 46; i++) { const a = rng(0, TAU), rim = hallRim(a), r = i < 30 ? rim + rng(-1.5, 2) : rng(8, rim - 1), x = r * Math.sin(a), z = r * Math.cos(a); if (Math.abs(x + 8.5) < 3.4 && z > -30 && z < 34 || wet(x, z) < 1.05 && rng() < .7 || r < 7.6) continue; out.push([x, HALL.floor + (r > rim ? .5 * (r - rim) : -.12), z, rng(0, 360)]) } return out })()
export const hall = asks('hall', { sun: null }, ({ sun }) => {
  const pearl = (p, grain, night = .5) => p.marks('opal').tint('foam').shade(blend('ridge', 'dark', night)).fade('petal').grain(grain)
  let room = part('hall').emit(part('vault').shape(vault).marks('stone').tint('foam').shade(blend('ridge', 'dark', .62)).fade('petal').grain(.3), once).emit(part('hallsand').shape(sand).marks('bark').tint(blend('foam', 'ridge', .3)).shade(blend('ridge', 'dark', .55)).fade(blend('foam', 'ridge', .3)).grain(.4), once).emit(part('film').shape(film).marks('land').tint('mint').shade('water').fade('foam'), once)
    .emit(pearl(part('pillar').shape(pillar), .16, .3), once).emit(pearl(part('fold').shape(fold), .2, .3), once)
    .emit(part('fallen').shape(({ i }) => BLOCK[i % 5]).size(({ rng }) => { const k = rng(.35, 1.5) ** 1.4; return [k, k * rng(.7, 1.2), k] }).marks('stone').tint('foam').shade(blend('ridge', 'dark', .35)).fade('petal'), aloft(fallen))
  if (sun) room = room.emit(shafts(sun)); return room
})
// #endregion
