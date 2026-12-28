// The Whorl: an empty shell as large as a mountain. A ledge winds up around it three and a half times, and whatever hangs over is a surface of its own.
// The first half of this file is its geometry, in plain numbers: where the ledge is, how high, and how wide. The second half makes the surfaces.
import { part, asks, random, noise, aloft, unit, cross, stateOf } from './core.js'
import { shape, Sheet, tube } from './shapes.js'
import { hold, lerp, soft, TAU } from './earth.js'
import { bundle } from './spans.js'
import { blend } from './palettes.js'

// #region spiral
// A place on the ledge is one number, t: so many turns since its beginning. In every turn all widths become smaller by the same factor.
// from: the direction in which it begins, in degrees. 0 is south (towards us), 90 east, 180 north, 270 west.
export const SPIRAL = { wide: 50, shrink: .7, turns: 3.5, from: 215, foot: 14.5, top: 84, lean: 7.5, towards: 45 }
const { wide, shrink, turns, foot, top } = SPIRAL, FROM = SPIRAL.from / 360, TILT = Math.tan(SPIRAL.lean * TAU / 360), A = SPIRAL.towards / 360 * TAU, LX = Math.sin(A) * TILT, LZ = Math.cos(A) * TILT, whole = 1 - shrink ** turns
export const outer = t => wide * shrink ** Math.max(t, 0)                                  // how far from the axis the ledge ends
export const inner = t => outer(t + 1)                                                    // and where the wall of the next turn begins
export const ledge = t => t >= turns ? top : foot + (top - foot) * (1 - shrink ** Math.max(t, 0)) / whole      // its height. So it is equally steep everywhere: 13 percent
export const axis = y => [LX * Math.max(0, y - foot), LZ * Math.max(0, y - foot)]                          // the middle leans over to the southeast
export const angleOf = t => (FROM + t) * TAU
// A point of the ledge: far runs from 0 at the wall to 1 at the edge. up: meters above it.
export const onLedge = (t, far = .5, up = 0) => { const y = ledge(t), [x, z] = axis(y), a = angleOf(t), r = lerp(inner(t), outer(t), far); return [x + r * Math.sin(a), y + up, z + r * Math.cos(a)] }
// The number t of a direction, in degrees, on turn k.
export const turnAt = (degrees, k = 0) => ((degrees / 360 - FROM) % 1 + 1) % 1 + k
// Inside stands a column, and a stair winds around it two times. How thick both are, the door to which the stair leads (direction, turn), where it begins, and how often it goes around. And the hall: how high its floor lies, and how wide it is.
export const COLUMN = { r: 3.4, stair: 5, door: [12, 1], from: 288, turns: 2.233 }
export const HALL = { floor: 6, wide: 30 }
// #endregion

// #region broken
// Here and there a piece of the lip has broken off. At these places the way comes close to the edge, and one looks straight down.
export const BREAKS = [.17, .297, .42, .68, .93, 1.27, 1.6, 1.99, 2.42, 2.92, 3.26]
const GAPS = BREAKS.map(b => [b, outer(b), 5.5 * shrink ** (b * .4)])          // where it is, how far from the axis, and how wide
export const broken = t => { let k = 0; for (const [b, far, w] of GAPS) { const d = Math.abs(t - b) * TAU * far; if (d < 2 * w) k = Math.max(k, soft(1.7 * w, w, d)) } return k }
// #endregion

// #region standing
// What stands at x, z? Turn by turn from above: the first ledge that reaches so far out is the one. null: this point lies outside of the shell.
// far: how far it is to the edge, and wall: how far to the wall of the next turn. The answer is written into one object, so read it at once.
// The land ends a little inside of the skin, so that no corner of it looks out.
const INSIDE = 1.5
const seen = { t: 0, y: 0, far: 0, wall: 0 }
export function standing(x, z) {
  if (x * x + z * z > 3600) return null
  for (let k = Math.floor(turns); k >= 0; k--) {
    let t = k + .5, r = 0
    for (let n = 0; n < 3; n++) { const y = ledge(t), dx = x - LX * (y - foot), dz = z - LZ * (y - foot); let a = Math.atan2(dx, dz) / TAU - FROM; a -= Math.floor(a); t = k + a; r = Math.sqrt(dx * dx + dz * dz) }
    const end = outer(t); if (r > end - INSIDE * shrink ** (t * .5) * (1 - .8 * broken(t))) continue
    seen.t = t; seen.y = ledge(t); seen.far = end - r; seen.wall = k === Math.floor(turns) && (t >= turns || r < inner(t)) ? 99 : r - inner(t); if (seen.wall === 99) seen.y = top
    return seen
  }
  return null
}
// #endregion

// The ledge as land: a cove at the wall, a low rim at the edge, and worn in the middle. Pockets of soil lie along the wall.
export const ledgeLand = (x, z) => {
  const s = standing(x, z); if (!s) return null
  const size = shrink ** s.t, cove = hold((ledge(s.t + 1) - s.y - .8) / 5) * 1.7 * size ** .4 * (1 - soft(0, 2.2 * size ** .5, s.wall)), lip = 0, soil = .35 * soft(.1, .6, noise(x / 5 + 3, z / 5)) * soft(1.5, 3, s.wall) * soft(1.2, 2.6, s.far)
  return s.y + Math.max(0, cove) + lip + soil * size
}

// #region inside
// The room inside of the shell. Its wall follows the skin, INNER meters behind it, turn by turn, and the ledges are its ceilings. hallRim: how far out the floor goes in a direction (radians). Beyond that the sand rises to the wall.
export const INNER = 2.3
export const wallIn = t => { const r = outer(t) - INNER; return t < .16 ? lerp(outer(t + 1) - INNER, r, soft(0, .16, t)) : r }
export const hallRim = a => { const t = ((a / TAU - FROM) % 1 + 1) % 1; return Math.min(30, wallIn(t) - 3.2) }
// #endregion

// ---------------------------------------------------------------- the surfaces

// #region cut
// The land goes up to the ledges like a stair, and all of its steep sides are behind the skin. They would close every hole, so they are not drawn (chart.js, cut). The same spiral once more, for the card: is this point of the land in the wall, or in the room behind it?
const g = v => v.toFixed(5)
// Such a side stands below the edge of the ledge above it, so the axis counts at the height of that ledge. on: what it takes to find the turn and that height.
// The first round asks at the height of the point itself, and so whether it hangs in the room.
// Far away the land is drawn with cells of some meters. Then such a side does not stand upright any more: it leans out over the ledge, and would lie in front of the wall. On a ledge, nothing is higher than its cove, so whatever is higher is left out as well.
export const CUT = `if(dot(p.xz,p.xz)<3700.&&p.y>6.7)for(int k=0;k<5;k++){float t=float(k)+.5,h=p.y,r=0.,s=1.,l=0.;
for(int n=0;n<4;n++){vec2 d=p.xz-vec2(${g(LX)},${g(LZ)})*max(0.,h-${g(foot)});r=length(d);t=float(k)+fract(atan(d.x,d.y)/${g(TAU)}-${g(FROM)});s=pow(${g(shrink)},t);h=t>=${g(turns)}?${g(top)}:${g(foot)}+${g((top - foot) / whole)}*(1.-s);
l=k==0?6.7:t-1.>=${g(turns)}?${g(top)}:${g(foot)}+${g((top - foot) / whole)}*(1.-s/${g(shrink)})+.45;if(n==0&&t<${g(turns + 1)}&&p.y>l&&p.y<h-.95&&r<${g(wide)}*s-.4)return true;}
if(t>${g(turns + 1)})continue;if(k>0&&r<${g(wide / shrink)}*s-1.5&&p.y>l+1.8&&p.y<h-.95)return true;if(r>${g(wide)}*s+1.3-1.5*sqrt(s))continue;if(p.y>l&&p.y<h-.95)return true;}`
// #endregion

// #region skin
// The skin of the shell between two places of its spiral, a and b. For every t there is a section: from the foot of the wall over its belly and its waist to the lip,
// which sticks out over the ledge below like the edge of a roof, and back under the ledge above. Every fifteenth of a turn a rib runs over it and ends in a horn on the lip.
export const RIBS = 24, MOUTHS = 41
const LAST = turns + 1, H = t => ledge(Math.min(t, turns)), floorAt = t => t < 1 ? 6.5 : H(t - 1)
// Round holes under the lip. at: turn, high: share of the wall, size: radius in meters. The largest one is the mouth from which the spring comes.
export const holes = (() => {
  const rng = random('holes'), list = []
  for (let t = .12; t < 3.4;) { const k = shrink ** t, size = rng(.7, 1.15) * (rng() < .22 ? 2 : 1.15) * k ** .5; if (Math.abs(t - 1.806) > .13 && Math.abs(t - 1.02) > .06) list.push({ t: Math.floor(t * RIBS) / RIBS, high: t < .5 ? .5 : rng(.6, .7), size }); t += (rng() < .3 ? 2 : 1) / RIBS }
  return list
})()
const horn = t => { const q = t * RIBS, f = q - Math.floor(q), d = Math.abs(f - .5); return Math.exp(-(d * d) / .007) }
// v runs from the foot (0) to below the upper ledge (1). The answer: how far out from the edge of the ledge, and how high.
// v, meters outwards, share of the height of the wall, meters upwards, and meters outwards for each meter of wall.
const SECTION = [[0, .9, 0, -1.8, 0], [.1, 1.1, .05, 0, .05], [.26, 1.2, .26, 0, .13], [.42, 1.1, .5, 0, .145], [.57, .9, .72, 0, .08], [.68, 1.1, .88, -.7, .015], [.77, 3.2, 1, -2, 0], [.835, 5.1, 1, -1.35, 0], [.87, 5.3, 1, -.75, 0], [.905, 4.3, 1, -.2, 0], [.94, 1.6, 1, .08, 0], [.975, -1.7, 1, .13, 0], [1, -3.3, 1, -.7, 0]]
const sectionAt = v => { let i = 1; while (i < SECTION.length - 1 && SECTION[i][0] < v) i++; const a = SECTION[i - 1], b = SECTION[i], p = SECTION[Math.max(0, i - 2)], q = SECTION[Math.min(SECTION.length - 1, i + 1)], t = hold((v - a[0]) / (b[0] - a[0])); return [1, 2, 3, 4].map(k => .5 * (2 * a[k] + (b[k] - p[k]) * t + (2 * p[k] - 5 * a[k] + 4 * b[k] - q[k]) * t * t + (3 * a[k] - p[k] - 3 * b[k] + q[k]) * t * t * t)) }
const rows = 26, SECTIONS = Array.from({ length: rows + 1 }, (_, i) => { const u = i / rows, v = u < .4 ? u * 1.5 : .6 + (u - .4) / .6 * .4; return [v, ...sectionAt(v)] })
// Three more openings: a crack in its foot, through which one can slip in, a hole at the back, where one comes out into the chamber beside it (inner: the wall is thick there, and its other end lies deeper), and a door that nobody has built, high up in the wall of the second turn.
// Each opening has a middle (t and y, meters above the sea), and edge(angle) says how far its edge is away from there: [to the side, upwards]. size: the half of its width and height.
const foldedIn = (t, high) => { const low = Math.min(floorAt(t), H(t) - .4); return low + (H(t) - low) * high }
export const openings = [
  ...holes.map(({ t, high, size }) => ({ key: 'hole', t, y: foldedIn(t, high), size: [size, size], edge: a => [size * Math.cos(a), size * Math.sin(a)] })),
  { key: 'crack', t: turnAt(354, 0), y: 10.9, size: [1.5, 3.4], edge: a => { const c = Math.cos(a), u = Math.sin(a), w = u > 0 ? 1.45 * (1 - u) ** .75 * (1 + .5 * u) : 1.45 * (1 - (-u) ** 5) ** .5; return [Math.sign(c) * w * (1 + .3 * Math.sin(5 * a + 1)) + .5 * hold(u) ** 2, u * (u > 0 ? 3.7 : 2.7)] } },
{ key: 'back', t: turnAt(203.6, 0), y: 16.1, inner: { t: turnAt(197.2, 0), y: 12.3 }, size: [1.35, 1.95], edge: a => { const c = Math.cos(a), u = Math.sin(a); return [Math.sign(c) * 1.35 * (1 - Math.abs(u) ** (u > 0 ? 1.7 : 6)) ** .6 * (1 + .1 * Math.sin(3 * a + 2)), u * 1.95] } },
  { key: 'door', t: turnAt(12, 2), y: ledge(turnAt(12, 1)) + 1.55, size: [1.15, 1.6], edge: a => { const c = Math.cos(a), u = Math.sin(a); return [Math.sign(c) * 1.15 * (1 - Math.abs(u) ** (u > 0 ? 2.6 : 7)) ** .5 * (1 + .08 * Math.sin(4 * a)), u * (u > 0 ? 1.65 : 1.6)] } },
]
// #endregion

// #region pierced
// A net of columns (t) and rows, with openings in it. Every opening takes some meshes out of the net, and rings lead from their border to its edge. through(t, row, k) can lead on into the depth of the wall, k = 1, 2.
// round: each mesh at the border of an opening gets so many pieces of its edge, so that the edge is round although the net is coarse.
// inwards: the side that one sees is the one towards the axis. put(t, row) makes one corner. rowOf(t, y): the row that lies at height y, spot(t, row): its height.
export function pierced(s, { ts, rows, put, rowOf, spot, radius, cuts, through = null, inwards = false, round = 1 }) {
  const n = ts.length, m = rows.length, at = (i, j) => i * m + j, gone = new Set(), quad = (a, b, c, d) => inwards ? s.index.push(a, b, c, b, d, c) : s.index.push(a, c, b, b, c, d), blocks = []; let count = 0
  const corner = (...p) => { put(...p); return count++ }
  for (const t of ts) for (const r of rows) corner(t, r)
  for (const o of cuts) {
    const meters = TAU * radius(o.t), more = .3 + .22 * o.size[0], [w, h] = o.size, i0 = ts.findLastIndex(t => (t - o.t) * meters < -w - more), i1 = ts.findIndex(t => (t - o.t) * meters > w + more), ys = rows.map(r => spot(o.t, r)), j0 = ys.findLastIndex((y, j) => j < m * .7 && y < o.y - h - .2), j1 = ys.findIndex(y => y > o.y + h + .3)
    if (i0 < 0 || i1 < 0 || j0 < 0 || j1 < 0) continue
    const cells = []; for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) cells.push(at(i, j)); if (cells.some(c => gone.has(c))) continue; for (const c of cells) gone.add(c)
    blocks.push([o, i0, i1, j0, j1, meters])
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) if (!gone.has(at(i, j))) quad(at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1))
  for (const [o, i0, i1, j0, j1, meters] of blocks) {
    const loop = []; for (let j = j0; j < j1; j++) loop.push([i0, j]); for (let i = i0; i < i1; i++) loop.push([i, j1]); for (let j = j1; j > j0; j--) loop.push([i1, j]); for (let i = i1; i > i0; i--) loop.push([i, j0])
    const N = loop.length, many = N * round, border = Array.from({ length: many }, (_, q) => { const k = Math.floor(q / round), f = q / round - k, [i, j] = loop[k], [c, d] = loop[(k + 1) % N]; return [lerp(ts[i], ts[c], f), lerp(rows[j], rows[d], f)] })
    const edge = border.map(([t0, r0]) => { const x = (t0 - o.t) * meters / (o.size[0] + 1), y = (spot(t0, r0) - o.y) / (o.size[1] + 1), [a, b] = o.edge(Math.atan2(y, x)), t = o.t + a / meters; return [t, rowOf(t, o.y + b)] }), ring = u => border.map(([t, r], q) => corner(lerp(t, edge[q][0], u), lerp(r, edge[q][1], u)))
    // From the border of the net to the first ring: every mesh holds on to several points of it, half of them at its beginning and half of them at its end.
    let before = ring(round > 1 ? .5 : .62); const start = loop.map(([i, j]) => at(i, j)), half = round >> 1, tri = (a, b, c) => inwards ? s.index.push(a, c, b) : s.index.push(a, b, c)
    for (let k = 0; k < N; k++) { const a = start[k], b = start[(k + 1) % N], r = q => before[(k * round + q) % many]; if (round === 1) { quad(a, b, r(0), r(1)); continue } for (let q = 0; q < half; q++) tri(a, r(q), r(q + 1)); tri(a, r(half), b); for (let q = half; q < round; q++) tri(b, r(q), r(q + 1)) }
    const step = next => { for (let k = 0; k < many; k++) { const l = (k + 1) % many; quad(before[k], before[l], next[k], next[l]) } before = next }
    for (const u of round > 1 ? [.8, 1] : [.93, 1]) step(ring(u))
    if (through && !o.inner) for (const k of [1, 2]) step(edge.map(([t, r]) => { through(t, r, k); return count++ }))
  }
}
// #endregion

// #region sheet
export const skin = (a, b, fine = 1) => shape.from({ ...stateOf(skinOf(a, b, fine)), plain: true })          // all pieces count as one thing, so the pen draws no line between them
const INTO = 2.3          // so thick is the wall
const rowAt = share => { let i = 1; while (i < SECTION.length - 1 && SECTION[i][2] < share) i++; const a = SECTION[i - 1], b = SECTION[i]; return lerp(a[0], b[0], hold((share - a[2]) / (b[2] - a[2] || 1))) }
const skinOf = (a, b, fine) => shape('whorl', o => {
  const s = new Sheet(), dense = Math.max(5, Math.round(12 * Math.sqrt(fine * (o.share ?? 1)))), n = Math.max(2, Math.round((b - a) * RIBS * dense)), pick = SECTIONS.filter((_, i) => dense > 7 || i % 2 === 0 || i === rows).map(q => q[0]), list = ['dark', 'stain', 'cliff', 'moss'], share = []
  const near = openings.filter(h => h.t > a - .1 && h.t < b + .1), memo = new Map(), section = v => memo.get(v) ?? memo.set(v, sectionAt(v)).get(v)
  // One corner of the skin. deep: so far behind it, for the sides of an opening.
  const put = (t, v, deep = 0) => {
    const [out, share_, up, belly] = section(v), k = shrink ** t, r = outer(t), top = H(t), low = Math.min(floorAt(t), top - .4), tall = top - low, small = hold(tall / 7) * k ** .55, rib = horn(t), ang = angleOf(t), sin = Math.sin(ang), cos = Math.cos(ang), mouth = MOUTH_AT(t), gone = broken(t), torn = gone * (.75 + .5 * noise(t * 160, 5))
    let far = out * small * (out > 0 && v > .7 ? 1 - .84 * hold(torn) : 1) + belly * tall, y = low + tall * share_ + up * small
    const lip = soft(.72, .84, v) * soft(1, .93, v) * (1 - gone), wall = soft(0, .15, v) * soft(.86, .7, v)
    far += rib * (.9 * wall + .9 * lip) * small; y += rib * .5 * soft(.8, .87, v) * soft(1, .885, v) * (1 - gone) * small
    far += wall * .45 * small * (noise(t * 90, v * 5 + 3) - .5) + wall * .9 * small * (noise(t * 17, v * 2.4 + 9) - .5)
    // Around every opening stands a rim, and rust runs down below it.
    let dark = 0, run = 0
    for (const h of near) { const dx = (t - h.t) * TAU * r / h.size[0], dy = (y - h.y) / h.size[1], d = Math.sqrt(dx * dx + dy * dy); if (d < 2.6) { far += .45 * Math.exp(-((d - 1.18) ** 2) / .05) * Math.min(1.6, h.size[0]) * .6; dark = Math.max(dark, .7 * soft(1.12, 1, d)) } if (h.key === 'hole' && Math.abs(dx) < 1.1 && dy < -1) run = Math.max(run, (1 - Math.abs(dx) / 1.1) * soft(-7, -1.2, dy)) }
    if (mouth) { const dx = (t - mouth.t) * TAU * r / mouth.wide, dy = (y - mouth.y) / mouth.high, d = Math.sqrt(dx * dx + dy * dy); far += 2.4 * Math.exp(-((d - 1.12) ** 2) / .03) - 6 * soft(1.05, .45, d); dark = Math.max(dark, soft(1.02, .86, d)); if (Math.abs(dx) < .5 && dy < -.6) run = Math.max(run, .6) }
    if (deep) { far = lerp(far, -INTO, deep); dark = .55 + .4 * deep }
    const [x0, z0] = axis(y), R = r + far
    s.vertex([x0 + R * sin, y, z0 + R * cos], t / LAST, v)
    // Colors: dark in the openings, rust that runs down below them, bands of growth, and moss on the lip.
    const band = soft(.5, .85, noise(t * 110, 2.5 + v * 1.5)) * .42 * wall, green = soft(.8, .93, v) * soft(.3, .6, noise(t * 60, 7)) * .85
    share.push(dark, (1 - dark) * .55 * run, (1 - dark) * (1 - run) * band, (1 - dark) * green)
  }
  const height = (t, v) => { const top = H(t), low = Math.min(floorAt(t), top - .4), tall = top - low; return low + tall * section(v)[1] + section(v)[2] * hold(tall / 7) * shrink ** (t * .55) }
  pierced(s, { ts: Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)), rows: pick, put, spot: height, rowOf: (t, y) => { const top = H(t), low = Math.min(floorAt(t), top - .4); return rowAt((y - low) / (top - low)) }, radius: outer, cuts: near.filter(h => h.t >= a && h.t <= b), through: (t, v, k) => put(t, v, k / 2), round: dense > 9 ? 3 : 1 })
  s.hue = { list, share: Float32Array.from(share) }
  return s
})
// A point of the wall below ledge t, without its small unevenness: v from the foot (0) to the lip (.87 is as far out as it goes). Something can hang there.
export const skinAt = (t, v, off = 0) => { const k = shrink ** t, top = H(t), low = Math.min(floorAt(t), top - .4), tall = top - low, small = hold(tall / 7) * k ** .55, [out, share, up, belly] = sectionAt(v), y = low + tall * share + up * small, [x, z] = axis(y), r = outer(t) + out * small + belly * tall + off, a = angleOf(t); return { at: [x + r * Math.sin(a), y, z + r * Math.cos(a)], turn: a, tall } }
let mouthAt = null
export const setMouth = m => { mouthAt = m }
const MOUTH_AT = t => mouthAt && Math.abs(t - mouthAt.t) < .1 ? mouthAt : null
setMouth({ t: turnAt(145, 1), wide: 6.4, high: 8.2, y: ledge(turnAt(145, 0)) + 7.4 })
// #endregion

// #region ribs
// Some of the ribs go on in the air: from the wall over the way to the lip. One passes below them.
export const flyingRib = asks('flyingRib', { t: 1 }, ({ t }) => {
  const k = shrink ** t, y = ledge(t), wall = Math.min(ledge(t + 1) - y, 12), r0 = inner(t), r1 = outer(t), high = Math.min(wall * .75, 7.5 * k ** .5 + 1), w = r1 - r0, size = 1.1 * k ** .5
  const at = (r, up) => { const [x, z] = axis(y + up), a = angleOf(t); return [x + r * Math.sin(a), y + up, z + r * Math.cos(a)] }
  return part('flyingrib').shape(ribbed([at(r0 - 1, high * 1.05), at(r0 + w * .3, high * 1.14), at(r0 + w * .62, high * .98), at(r1 + .4, high * .62), at(r1 + 2.2 * k ** .5, high * .22), at(r1 + 2.6 * k ** .5, -.8)], size)).marks('stone').tint('foam').shade('range').fade('petal')
})
const ribbed = (points, size) => shape('rib', o => {
  const s = new Sheet(), n = (o.share ?? 1) < .4 ? 8 : 16, m = 7, last = points.length - 1, curve = u => { const q = u * last, i = Math.min(last - 1, Math.floor(q)), t = q - i, [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(j => points[hold(j, 0, last)]); return b.map((_, e) => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t)) }
  const side = unit(cross([points[last][0] - points[0][0], 0, points[last][2] - points[0][2]], [0, 1, 0]))
  for (let i = 0; i <= n; i++) { const u = i / n, p = curve(u), q = curve(Math.min(1, u + .02)), o2 = curve(Math.max(0, u - .02)), d = unit(q.map((v, e) => v - o2[e])), up = cross(side, d), w = size * (.55 + .5 * (1 - u) ** 1.4 + .25 * Math.sin(Math.PI * u)); for (let j = 0; j <= m; j++) { const a = j / m * TAU, c = Math.cos(a) * w * .62, e = Math.sin(a) * w; s.vertex([0, 1, 2].map(k => p[k] + side[k] * c + up[k] * e), u, j / m) } }
  s.weave(0, n + 1, m + 1, false)
  return s
})
// #endregion

// #region horns
// On the lip, at the end of every rib, stands a horn: it leaves the shell level and bends up. Some have broken off, and where the lip is gone there is none.
const hornAt = q => { const t = q / RIBS, k = shrink ** t, r = outer(t) + 4.6 * k ** .55, y = ledge(t) - .9 * k ** .55, a = angleOf(t), rng = random('horn' + q), long = rng(4.4, 8.4) * k ** .45 * (Math.floor(q) % 2 ? .55 : 1), lift = rng(.75, 1.15), side = rng(-.25, .25), end = rng() < .16 ? .55 : 1
  const at = (out, up, off) => { const [x, z] = axis(y + up), R = r + out; return [x + R * Math.sin(a) + off * Math.cos(a), y + up, z + R * Math.cos(a) - off * Math.sin(a)] }
  return { gone: broken(t) > .2 || rng() < .1, end, points: [at(-2.4 * k ** .5, -.35, 0), at(0, 0, 0), at(long * .42 * lift, long * .1, side * long * .3), at(long * .72 * lift, long * .42 * lift, side * long * .7), at(long * .78 * lift, long * .86 * lift, side * long)], thick: 1.35 * k ** .5 * (Math.floor(q) % 2 ? .66 : 1) } }
export const horns = Array.from({ length: Math.floor(turns * RIBS + 14) }, (_, q) => q + .5).map(hornAt).filter(h => !h.gone)
// #endregion

// The whole shell, cut into pieces of an eighth of a turn, so that what lies behind is not drawn.
export const shell = asks('shell', { detail: 1, ribs: [.36, .52, .69, .94, 1.08, 1.27, 1.44, 1.6, 1.98, 2.15, 2.4, 2.62, 2.9, 3.1] }, ({ detail, ribs }) => {
  const ends = [0]; while (ends.at(-1) < LAST) ends.push(Math.min(LAST, (4 * ends.length + .5) / RIBS))          // a piece ends on a rib, never in the middle of a hole
  return part('shell')
    .emit(part('skin').shape(({ i }) => skin(ends[i], ends[i + 1], detail)).marks('stone').tint('stone').shade(blend('range', 'ridge', .55)).fade('foam').grain(.35), aloft(Array.from({ length: ends.length - 1 }, () => [0, 0, 0])))
    .emit(part('horn').shape(({ i }) => bundle(horns.slice(9 * i, 9 * i + 9).map(({ points: P, thick, end }) => tube(P, u => thick * (1 - Math.min(.97, (u * end) ** 1.25 * .98))).sides(8).steps(12)))).marks('stone').tint('foam').shade('range').fade('petal'), aloft(Array.from({ length: Math.ceil(horns.length / 9) }, () => [0, 0, 0])))
    .emit(part('ribs').emit(({ i }) => flyingRib({ t: ribs[i] }), aloft(ribs.map(() => [0, 0, 0]))))
})
