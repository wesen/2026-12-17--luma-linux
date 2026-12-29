// The map of the long world: where the way leads, how high the ground is, which land one is in, and what time of the day it is there.
// Nothing here draws. The same numbers come out for the ground that is drawn, for the feet, for the plants, and for the tests.
import { noise } from '../lib/core.js'
import { NAMES, color, paletteBetween, palettes } from '../lib/palettes.js'
import { COLORS, COMPOSED, MOODS, keyed } from './compose.js'
import { places } from './places/index.js'

// A palette for the dark part of the way: the colors of the night, with almost all light taken out of them. What glows keeps its color.
{ const night = palettes['Night Bloom']; palettes['The Dark'] = Object.fromEntries(NAMES.map(n => { const [r, g, b] = color(n, night), grey = .3 * r + .59 * g + .11 * b, k = ['light', 'petal', 'flower'].includes(n) ? .8 : .16; return [n, [r, g, b].map((v, i) => (v * .55 + grey * .45) * k * [.9, .95, 1.15][i])] })) }

// The palettes of the composed chapters, and their moods.
Object.assign(palettes, COLORS)
const PLAIN = { sunHue: [0, 0, 0], shadeHue: [0, 0, 0], dusk: [0, 0, 0, 0], halo: [0, 0], leafy: 0, canopy: 0, mirror: 0, lowmist: 0, hills: 0, clouds: 0, starry: 0, still: 0 }, AIRS = { }
for (const [name, given] of Object.entries(MOODS)) { const m = { sunlight: [1, 1, 1], shade: [1, 1, 1], dusk: ['808080', 0], ...given }; palettes[name] = { ...palettes[m.of], ...m.colors }; AIRS[name] = { sunHue: m.sunlight.map(v => v - 1), shadeHue: m.shade.map(v => v - 1), dusk: [...color('#' + m.dusk[0], {}), m.dusk[1]], halo: m.halo, leafy: m.leafy ?? 0, canopy: m.canopy ?? 0, mirror: 0, lowmist: 0, hills: m.hills, clouds: m.clouds ?? 0, starry: m.starry ?? 0, still: m.still ?? 0 } }

/**
 * The twelve parts of the way. at: the middle, in meters. wide: how far the open land reaches to each side, before the walls of the valley rise. wall: their height.
 * rough: height and size of the hills. low: how the floor lies above the water, which is at 0 everywhere. hour: the time of the day. sun: [turn, height, strength].
 * trail: half the width of the trail, or false.
 * horizon: the height of the far hills, and the size of what grows on them. prints: how well the ground keeps the steps of those who have walked here, from 0 to 1. paved: a path of flat stones instead, and how many of them are still there. Inside, that is a number of prints below 0.
 * loud: how much is going on, from 0 to 1. The music and the animals read it. Quiet places are as important as loud ones.
 */
export const CHAPTERS = [
  { id: 'hollow', horizon: [0.35, 0.45], prints: 0.25, trail: 0.5, title: 'The Hollow', palette: 'Lantern Marsh', at: [0, 0], wide: 15, wall: 11, rough: [.5, 9], low: 1.2, hour: 4.6, sun: [-60, 12, .22], mist: 1.5, loud: .12, says: 'Something small is awake.' },
  { id: 'gorge', horizon: [0.5, 0.5], prints: 0.35, trail: 0.6, title: 'First Light', palette: 'First Light', at: [46, -165], wide: 8, wall: 24, rough: [.9, 12], low: 1.1, hour: 6.2, sun: [-52, 13, .75], mist: 1.25, loud: .3, says: 'The stone is still cold. The light is not.' },
  { id: 'pasture', horizon: [0.6, 1], prints: 0.12, trail: 0.75, title: 'The Open Pasture', palette: 'Spore Reach', at: [170, -440], wide: 125, wall: 15, rough: [2.8, 34], low: 3, hour: 8.5, sun: [-46, 28, 1], mist: .5, loud: .9, says: 'Everybody is already up.' },
  { id: 'cathedral', horizon: [0, 0], prints: 0.2, trail: 0.6, title: 'The Moss Cathedral', palette: 'Moss Cathedral', at: [440, -640], wide: 78, wall: 20, rough: [2.6, 21], low: 2.6, hour: 11.5, sun: [14, 46, 1], mist: .95, loud: .4, says: 'Speak softly, or not at all.' },
  { id: 'gardens', horizon: [0.5, 0.8], prints: 0.2, trail: 0.7, title: 'The Hanging Gardens', palette: 'Pollen Noon', at: [730, -585], wide: 62, wall: 17, rough: [3.4, 24], low: 3, hour: 13.5, sun: [30, 40, 1], mist: .55, loud: .75, says: 'Somebody planted this, and then let go.' },
  { id: 'shallows', horizon: [0.3, 0.55], prints: 0.5, trail: 0.55, title: 'The Opal Shallows', palette: 'Opal Shallows', at: [1010, -790], wide: 145, wall: 9, rough: [1.5, 17], low: .12, hour: 15.5, sun: [44, 24, 1], mist: .6, loud: .6, says: 'Knee-deep to the horizon.' },
  { id: 'white', horizon: [0.2, 0], prints: 1, trail: false, title: 'The Long White', palette: 'Glass Tundra', at: [1235, -1110], wide: 120, wall: 13, rough: [3, 46], low: 4.5, hour: 16.6, sun: [58, 17, .85], mist: 1.05, loud: .06, says: 'Listen.' },
  { id: 'basin', horizon: [0.6, 0.3], prints: 0.6, trail: 0.5, title: 'Where the Large Ones Lay Down', palette: 'Vermilion Basin', at: [1030, -1450], wide: 112, wall: 19, rough: [3, 29], low: 3.4, hour: 18.3, sun: [66, 9, .95], mist: .6, loud: .22, says: 'They came here on purpose.' },
  { id: 'dark', horizon: [0, 0], prints: 0, trail: 0.35, title: 'The Dark', palette: 'The Dark', at: [720, -1590], wide: 7, wall: 30, rough: [.6, 10], low: 1.4, hour: 20.5, sun: [10, 30, .05], mist: 2.6, loud: .02, says: '' },
  { id: 'bloom', horizon: [0.45, 0.5], prints: 0, trail: 0.4, title: 'The Night Bloom', palette: 'Night Bloom', at: [430, -1720], wide: 95, wall: 14, rough: [2.2, 19], low: 1.3, hour: 23, sun: [16, 26, .4], mist: .5, loud: 1, says: 'You were never alone.' },
  { id: 'ladder', horizon: [0.5, 0.35], prints: 0.2, trail: 0.7, title: 'Thirty Doors', palette: 'Lantern Marsh', at: [190, -1945], wide: 50, wall: 16, rough: [3.4, 26], low: 4, hour: 27, sun: [24, 22, .3], mist: .8, loud: .3, says: 'All of them are open.' },
  { id: 'shore', horizon: [0.1, 0], prints: 0.8, trail: 0.45, title: 'The Shore', palette: 'Coral Sky', at: [70, -2250], wide: 170, wall: 0, rough: [1.6, 24], low: 1.5, hour: 30.2, sun: [-8, 7, 1], mist: .5, loud: .95, says: 'The way ends where the day begins.' },
]
for (const c of CHAPTERS) { Object.assign(c, places[c.id].chapter); if (c.paved) c.prints = -c.paved; if (c.trail === false) c.trail = -.6 }          // what an artist wants otherwise. Without a trail the number lies below 0, so that the trail of the chapter before gets narrower and ends
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k) }

// ---------------------------------------------------------------- the way

// A smooth line through the middles, with a point every two meters. It winds a little, so that nobody sees the end of a part from its beginning.
const STEP = 2, WAY = [], FROM = []
{
  const P = CHAPTERS.map(c => c.at), end = P.length - 1, q = i => i < 0 ? [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]] : i > end ? [2 * P[end][0] - P[end - 1][0], 2 * P[end][1] - P[end - 1][1]] : P[i]
  const raw = []
  for (let i = 0; i < end; i++) for (let k = 0; k < 200; k++) {
    const t = k / 200, [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)], at = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)
    const away = Math.sin(Math.PI * t) ** 2, dx = c[0] - b[0], dz = c[1] - b[1], l = Math.hypot(dx, dz), w = 16 * away * Math.sin(2 * Math.PI * t * 1.5 + i)
    raw.push([at(0) - dz / l * w, at(1) + dx / l * w, i + t])
  }
  raw.push([...P[end], end])
  let over = 0; WAY.push(raw[0])
  for (let i = 1; i < raw.length; i++) {
    const a = raw[i - 1], b = raw[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let u = STEP - over
    for (; u <= l; u += STEP) { const t = u / l; WAY.push([mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]) }
    over = (over + l) % STEP
  }
  for (let i = 0; i <= end; i++) FROM.push(WAY.findIndex(w => w[2] >= i - 1e-9) * STEP)
}
export const LENGTH = (WAY.length - 1) * STEP
/** How many meters of the way lie before the middle of each part. */
export const MIDDLES = FROM.map(v => v < 0 ? LENGTH : v)
/** The point after so many meters: x, z, the direction (as an angle for a head), and the part, as a number such as 2.4. */
export function wayAt(meters) {
  const u = clamp(meters / STEP, 0, WAY.length - 1), i = Math.min(WAY.length - 2, Math.floor(u)), t = u - i, a = WAY[i], b = WAY[i + 1]
  return { x: mix(a[0], b[0], t), z: mix(a[1], b[1], t), turn: Math.atan2(a[0] - b[0], a[1] - b[1]), part: mix(a[2], b[2], t) }
}
// For every square of 32 meters: the points of the way that can be the nearest one for some place in it. The list is made once, when somebody asks.
const CELL = 32, near = new Map()
function candidates(i, j) {
  const key = i * 65536 + j; let list = near.get(key); if (list) return list
  const x = (i + .5) * CELL, z = (j + .5) * CELL, far = WAY.map(([a, b]) => Math.hypot(a - x, b - z)), most = Math.min(...far) + CELL * Math.SQRT2 + .01
  list = []; far.forEach((d, k) => { if (d <= most) list.push(k) })
  if (near.size > 6000) near.clear()
  near.set(key, list); return list
}
/** The nearest point of the way: how far it is, on which side, after how many meters it comes, and in which part. */
export function toWay(x, z) {
  let best = Infinity, at = 0
  for (const k of candidates(Math.floor(x / CELL), Math.floor(z / CELL))) { const w = WAY[k], d = (w[0] - x) ** 2 + (w[1] - z) ** 2; if (d < best) { best = d; at = k } }
  const a = WAY[Math.max(0, at - 1)], b = WAY[Math.min(WAY.length - 1, at + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, [px, pz, part] = WAY[at], u = ((x - px) * dx + (z - pz) * dz) / l
  return { far: Math.abs(u) <= STEP ? Math.abs((x - px) * dz - (z - pz) * dx) / l : Math.sqrt(best), side: Math.sign((x - px) * dz - (z - pz) * dx) || 1, meters: clamp(at * STEP + clamp(u, -STEP, STEP), 0, LENGTH), part }
}

// ---------------------------------------------------------------- what changes along the way

// Between two middles, a value stays for a while, then goes over, and stays again.
const share = part => { const i = Math.min(CHAPTERS.length - 2, Math.floor(part)); return [i, smooth(.3, .7, part - i)] }
const between = (part, get) => { const [i, t] = share(part); return mix(get(CHAPTERS[i]), get(CHAPTERS[i + 1]), t) }
/** Which part of the way this is, for its name, its animals and its plants. */
export const chapterAt = part => CHAPTERS[Math.round(clamp(part, 0, CHAPTERS.length - 1))]
/** The two lands that meet here, and how much of the second there is. */
export const landsAt = part => { const [i, t] = share(part); return { a: CHAPTERS[i], b: CHAPTERS[i + 1], t } }
/** Light, air and time. They follow the way, and not the clock: nobody has to hurry. */
export function skyAt(part) {
  const sky = usualSky(part); sky.air = PLAIN
  for (const c of LIT) if (part >= c.from && part <= c.to) {
    const k = n => keyed(c.sky, part, n), i = Math.max(0, c.moods.findIndex(([p]) => p >= part) - 1), [from, a] = c.moods[i], [to, b] = c.moods[i + 1], t = smooth(from, to, part), A = AIRS[a] ?? PLAIN, B = AIRS[b] ?? PLAIN
    sky.sun = [k(1), k(2), k(3)]; sky.mist = k(4); Object.assign(sky, { a, b, t, air: Object.fromEntries(Object.keys(PLAIN).map(n => [n, Array.isArray(A[n]) ? A[n].map((v, q) => mix(v, B[n][q], t)) : mix(A[n], B[n], t)])) }); sky.air.mirror = c.mirror?.length ? keyed(c.mirror, part, 1) : 0; sky.air.lowmist = c.lowmist?.length ? keyed(c.lowmist, part, 1) : 0
  }
  return sky
}
// A mood that only changes the sky, the haze and the sun leaves everything else in the colors of its palette. So it needs no colors of its own for plants and things.
const AIRY = ['sky', 'haze', 'sun'], PAINT = Object.fromEntries(Object.entries(MOODS).map(([name, m]) => [name, Object.keys(m.colors ?? {}).every(c => AIRY.includes(c)) ? m.of : name]))
/** In which colors the ground, the plants and the things are painted: a goes over into b by the share t. It follows the moods where somebody has composed the light, and elsewhere the palettes of the chapters. */
export function paintAt(part) {
  for (const c of LIT) if (part >= c.from && part <= c.to) { const i = Math.max(0, c.moods.findIndex(([p]) => p >= part) - 1), [from, a] = c.moods[i], [to, b] = c.moods[i + 1]; return { a: PAINT[a] ?? a, b: PAINT[b] ?? b, t: smooth(from, to, part) } }
  const { a, b, t } = landsAt(part); return { a: a.palette, b: b.palette, t }
}
/** All palettes that one part of the way can be painted in. */
export const paintsIn = id => { const c = COMPOSED[id], own = CHAPTERS.find(q => q.id === id).palette; return [...new Set([own, ...(c?.moods ?? []).map(([, n]) => PAINT[n] ?? n)])] }
/** The same for a thing, which can only have one of both. */
export const paintOf = part => { const { a, b, t } = paintAt(part); return t < .5 ? a : b }
function usualSky(part) {
  const [i, t] = share(part), a = CHAPTERS[i], b = CHAPTERS[i + 1]
  return { part, a: a.palette, b: b.palette, t, sun: a.sun.map((v, k) => mix(v, b.sun[k], t)), mist: mix(a.mist, b.mist, t), hour: mix(a.hour, b.hour, t) % 24, loud: mix(a.loud, b.loud, t), hills: mix(a.horizon[0], b.horizon[0], t), growths: mix(a.horizon[1], b.horizon[1], t), prints: mix(a.prints, b.prints, t) }
}
/** Half the width of the trail, in meters. In the white there is none, only a line of steps. */
export const trailAt = part => between(part, c => c.trail)
/** How well the ground keeps footprints here. */
export const printsAt = part => between(part, c => c.prints)
const BOARDS = Object.values(COMPOSED).flatMap(c => c.boards ?? [])
/** boards: [[from, to, share]] in the land of a place. Here the trail is a walk of boards, and this is how many of them are left. 0: there is none. */
export const boardsAt = meters => BOARDS.find(([a, b]) => meters >= a && meters <= b)?.[2] ?? 0
/** How far the open land reaches to each side, in meters. */
export const wideAt = part => between(part, c => c.wide)

// ---------------------------------------------------------------- the ground

const hum = (x, z, size, seed) => { let v = 0, h = 1, s = size; for (let k = 0; k < 3; k++) { v += h * (noise(x / s + 17.3 * seed + 5 * k, z / s - 9.1 * seed) - .5) * 2; h *= .46; s *= .47 } return v }
/** A place beside the way: [x, z]. off: meters to the right. */
export function spotOf(meters, off = 0) { const w = wayAt(meters); return [w.x + off * Math.cos(w.turn), w.z - off * Math.sin(w.turn)] }
// The composed chapters, with all their places as points on the map. Their light is a list along the way as well. Here it is counted in parts, as skyAt() is asked for these.
const SHAPED = Object.values(COMPOSED).filter(c => c.floor).map(c => ({ ...c, ledges: c.ledges ?? 3, rooms: (c.rooms ?? []).map(r => { const a = spotOf(...r.at), k = (r.turn ?? 0) * Math.PI / 180, l = r.long ?? 0; return { ...r, on: [a, [a[0] + l * Math.sin(k), a[1] - l * Math.cos(k)]] } }), pools: (c.pools ?? []).map(p => ({ ...p, on: p.at.map(a => spotOf(...a)) })), mounds: (c.mounds ?? []).map(p => { const a = spotOf(...p.at), k = (p.turn ?? 0) * Math.PI / 180, l = (p.long ?? 0) / 2, x = l * Math.sin(k), z = -l * Math.cos(k); return { flat: .3 * p.r, ...p, on: [[a[0] - x, a[1] - z], [a[0] + x, a[1] + z]] } }) })).sort((a, b) => a.from - b.from)
// 'usual' in the light of a part: as it would be here if nobody had said anything. At the ends of the lists, so that nothing jumps there. Its colors may be a mixture of two palettes, so it becomes a palette of its own.
const usual = (id, m) => { const s = usualSky(wayAt(m).part), name = `${id}, as usual at ${m}`; palettes[name] ??= s.t <= 0 ? palettes[s.a] : s.t >= 1 ? palettes[s.b] : paletteBetween(palettes[s.a], palettes[s.b], s.t); return { name, light: [...s.sun, s.mist] } }
// The turn of the sun may also be 'ahead', then it stands above the end of the trail, or a place [meters, aside], then it stands above this place. Between two such lines it follows the bends of the trail, so there are more lines in between, one every eight meters.
const towards = ([x, z], [p, q]) => Math.atan2(p - x, z - q) * 180 / Math.PI, turnTowards = (m, to) => typeof to === 'number' ? to : to === 'ahead' ? towards(spotOf(m - 14), spotOf(m + 14)) : towards(spotOf(Math.min(m, to[0] - 14)), spotOf(...to))
const followed = lines => lines.flatMap(([m, to, ...v], i) => {
  const next = lines[i + 1], n = typeof to !== 'number' && next && String(next[1]) === String(to) ? Math.ceil((next[0] - m) / 8) : 1
  return Array.from({ length: n }, (_, k) => { const at = m + (k ? k / n * (next[0] - m) : 0); return [at, turnTowards(at, to), ...v.map((a, j) => k ? a + k / n * (next[2 + j] - a) : a)] })
})
for (const [id, c] of Object.entries(COMPOSED)) if (c.sky) { c.sky = followed(c.sky.map(([m, ...v]) => v[0] === 'usual' ? [m, ...usual(id, m).light] : [m, ...v])); c.moods = c.moods.map(([m, name]) => { const own = name === 'usual' ? usual(id, m).name : name; if (!palettes[own]) throw new Error(`places/${id}.js: at ${m} meters, 'moods' asks for '${name}'. There is no mood of this name in this file, and no palette either. A mood of another part is written as 'gorge/gate'.`); return [m, own] }) }
const LIT = Object.values(COMPOSED).filter(c => c.sky).map(c => { const [sky, moods, mirror, lowmist] = [c.sky, c.moods, c.mirror, c.lowmist].map(l => l?.map(([m, ...v]) => [wayAt(m).part, ...v])); return { sky, moods, mirror, lowmist, from: sky[0][0], to: sky.at(-1)[0] } })
/** Still water in the composed chapters: [x, z, radius], for whoever wants to know if it is in view. A floor that lies below the water is one large pool, so it gets a circle every thirty meters. */
export const POOLS = SHAPED.flatMap(s => [...s.pools.map(({ on: [[a, b], [c, d]], r }) => [(a + c) / 2, (b + d) / 2, Math.hypot(a - c, b - d) / 2 + r]), ...Array.from({ length: Math.ceil((s.to - s.from) / 30) }, (_, i) => s.from + 30 * i + 15).filter(m => keyed(s.floor, m, 5) < 0).map(m => [...spotOf(m), 40])])
/** Clearings in the composed chapters: [x, z, radius], as far as the light can read them (at most eight). */
export const CLEARINGS = SHAPED.flatMap(s => (s.open ?? []).map(({ at, r }) => [...spotOf(...at), r])).slice(0, 8)
/** The same water as lines on the map, for the mist that lies on it: [x, z, x, z, radius], at most eight. */
export const PONDS = SHAPED.flatMap(s => s.pools.map(({ on: [[a, b], [c, d]], r }) => [a, b, c, d, r])).slice(0, 8)
const share_ = (s, m) => smooth(s.from, s.from + s.fade, m) * (1 - smooth(s.to - s.fade, s.to, m))
/** The composed land at so many meters. Where two of them meet, it is the one that counts more there. planned() mixes both. */
const shapeAt = m => { let best, most = -1; for (const s of SHAPED) if (m > s.from && m < s.to) { const k = share_(s, m); if (k > most) { most = k; best = s } } return best }
/** The smaller of two distances, with a round corner of the size k where both are alike. */
const nearer = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k / 4 }
const toLine = (x, z, [[a, b], [c, d]]) => { const u = c - a, v = d - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v || 1)); return Math.hypot(x - a - t * u, z - b - t * v) }
/** How many meters beyond the edge of the floor this place lies, where the land is composed. Below 0 one stands on the floor. */
function beyondFloor(s, x, z, w) {
  let d = w.far - keyed(s.floor, w.meters, w.side < 0 ? 2 : 1) * (1 + .14 * hum(x, z, 17, 61))
  for (const r of s.rooms) d = nearer(d, toLine(x, z, r.on) - r.r * (1 + .1 * hum(x, z, 23, 67)), 9)
  return d
}
let climbed = 0, ledge = false                                                                // left behind by shaped(): see climbAt()
/**
 * For the edge between grass and rock in the composed land: how many meters a place lies above the floor, or above the next ledge below it. Rock begins at the same height everywhere, so its edge is a straight line on every wall.
 * (The slope would not do: it is only known at the corners of the ground, one meter apart, and at a steep wall the edge would have teeth as high as a person.)
 * Below 0 on the open floor and on top of the rock, more than 2 meters from the wall. There the slope decides, and also where nothing is composed. So the answer has two numbers: how much of the land is composed here, from 0 to 1, and that height.
 */
export function climbAt(x, z) { const w = toWay(x, z), s = shapeAt(w.meters), k = s ? share_(s, w.meters) : 0; if (!k) return [0, -1]; shaped(s, x, z, w); return [k, climbed > 0 || ledge ? k * climbed + (ledge ? 8 * (1 - k) : 0) : Math.max(-1, climbed)] }      // where the composed land begins, and at a pool below a wall, the ledges run down like cracks. No grass grows there
function shaped(s, x, z, w) {
  const k = n => keyed(s.floor, w.meters, n), d = beyondFloor(s, x, z, w), rise = k(3), wall = k(4), lane = 1 - smooth(1.5, 7, w.far)
  let y = k(5) + k(6) * hum(x, z, 12, 2) * (1 - .8 * lane)
  // Rock lies in layers. So the side goes up in steps, and each step has a ledge on which something can grow.
  const n = s.ledges, dug = s.terraces ?? 0, q = d + (dug ? .3 : .8) * hum(x, z, 5, 73), u = clamp(q / rise) * n, i = Math.min(n - 1, Math.floor(u)), step = smooth(dug || .28, 1, u - i), up = (i + step) / n          // terraces: somebody has dug these steps, so they are wide and flat, and their edges run straight
  ledge = i > 0 && q <= rise; climbed = q < -2 ? q + 2 : q > rise ? -1 : mix(-1, step / n * wall, smooth(.55, .9, wall / rise))          // a side that rises slowly is a hill and no wall. There the slope decides, and grass grows on it
  y += up * wall * (1 + .22 * hum(x, z, 21, 41)) + 1.3 * up * hum(x, z, 6, 43)
  for (const { on, r, flat, high } of s.mounds) { const e = toLine(x, z, on); if (e < 1.2 * r) y += high * (1 - smooth(flat, r, e * (1 + .12 * hum(x, z, 19, 79)))) }
  for (const p of s.pools) { const e = toLine(x, z, p.on) - p.r * (1 + .12 * hum(x, z, 6, 71)); if (e < p.bank) { const dry = smooth(-.15 * p.bank, p.bank, e); y = e < 0 ? -.03 - p.deep * smooth(0, .7 * p.r, -e) : Math.max(y, .1) * dry; climbed = Math.max(0, climbed) * dry + (ledge ? 8 * (1 - dry) : 0) } }
  return y
}
/**
 * What the composed land is like at a place, or null where nothing is composed: meters along the way, off to the right of it, beyond: how far behind the edge of the floor, below 0 on it,
 * shore: how far from the nearest water, below 0 in it, steep: from 0 on flat ground to nearly 1 at a wall.
 */
export function groundAt(x, z) {
  const w = toWay(x, z), s = shapeAt(w.meters); if (!s) return null
  const dx = planned(x + .7, z) - planned(x - .7, z), dz = planned(x, z + .7) - planned(x, z - .7)
  return { meters: w.meters, off: -w.side * w.far, beyond: beyondFloor(s, x, z, w), shore: s.pools.reduce((d, p) => Math.min(d, toLine(x, z, p.on) - p.r), 1e9), steep: 1 - 1 / Math.hypot(1, dx / 1.4, dz / 1.4) }
}
/**
 * For the dry stone walls of a composed land that says `walls` (places/): how far up the side a point lies in ledges, from 0 at the floor edge to ledges at the top,
 * and how much of that land holds here. Null where no wall is asked for. It uses the same numbers as shaped().
 */
export function wallField(x, z) {
  const w = toWay(x, z), s = shapeAt(w.meters); if (!s?.walls) return null
  const d = beyondFloor(s, x, z, w), dug = s.terraces ?? 0, rise = keyed(s.floor, w.meters, 3), n = s.ledges
  return { s, w, k: share_(s, w.meters), u: clamp((d + (dug ? .3 : .8) * hum(x, z, 5, 73)) / rise) * n, n, rise, dug, wall: keyed(s.floor, w.meters, 4) }
}
/**
 * Where something hangs that grows at the edge of a step with a wall of dry stone: [x, height, z, turn], right in front of its top stones, turned away from the wall.
 * Null where no wall stands, or a low one. The land behind such a wall goes up in a slope, so the edge that one finds there lies a meter too far back.
 */
export function wallEdge(x, z) {
  const here = wallField(x, z); if (!here || here.k < .05) return null
  const foot = Math.max(1, Math.min(here.n, Math.round(here.u))) - 1 + here.dug, e = .24, u = (a, b) => wallField(a, b)?.u ?? NaN; let gx, gz, m
  for (let k = 0; k < 5; k++) { gx = (u(x + e, z) - u(x - e, z)) / (2 * e); gz = (u(x, z + e) - u(x, z - e)) / (2 * e); m = Math.hypot(gx, gz); if (!(m > 1e-4)) return null; gx /= m; gz /= m; const d = Math.max(-2, Math.min(2, (u(x, z) - foot) / m)); x -= gx * d; z -= gz * d }
  const up = (1 - here.dug) / m, top = planned(x + gx * (up + .12), z + gz * (up + .12)); if (!(top - planned(x - .15 * gx, z - .15 * gz) > .8)) return null
  return [x + .1 * gx, top, z + .1 * gz, Math.atan2(-gx, -gz)]
}
/** Does somebody compose the land here (places/), or does it follow from the numbers of its chapter? */
export const composedAt = meters => !!shapeAt(meters)
/** Does an artist want one to wade here? Their floor lies below the water then, or it goes down to it within the next steps. */
export const wadesAt = meters => { const s = shapeAt(meters); return !!s && [-24, -12, 0, 12, 24].some(d => keyed(s.floor, meters + d, 5) < 0) }
/** How bright the lamp of the small one may be, 1 is as usual. It turns it down beside somebody who cannot bear light: living: { …: { at: [3266, -2.6], hush: 13 } }, so many meters before and after (places/). */
const HUSHED = Object.values(places).flatMap(p => Object.values(p.living ?? {})).filter(q => q.hush)
export const quietAt = meters => HUSHED.reduce((q, { at: [m], hush }) => Math.min(q, .36 + .64 * smooth(.4 * hush, hush, Math.abs(meters - m))), 1)
/** Where the small one waits, and what it looks at, while the visitor is between `from` and `to`: shows: [{ from: 1360, to: 1378, at: [1376.4, 2.9], looks: [1377.2, 1.75] }] in a file of places/. looks: 'ahead' is along the trail. light: how bright its lamp is there, 1 is as usual. Everywhere else it runs ahead and looks back at the visitor: then this is null. */
const SHOWS = Object.values(places).flatMap(p => p.shows ?? []).map(({ from, to, at, looks, light = 1 }) => { const [x, z] = spotOf(...at), [p, q] = looks === 'ahead' ? [] : spotOf(...looks); return { from, to, x, z, light, heading: looks === 'ahead' ? wayAt(at[0]).turn + Math.PI : Math.atan2(p - x, q - z) } })
export const showsAt = meters => SHOWS.find(s => meters >= s.from && meters <= s.to) ?? null
/** How thick plants stand between the groups here, from 0 to 1. In the groups it is always 1. */
export const thickAt = meters => shapeAt(meters)?.thick ?? .3
/** How many meters beyond the place where one can still walk this is. Below 0 everything is fine. sides: how far one gets up the sides of the usual land. */
export function beyond(x, z, sides) {
  const w = toWay(x, z), usual = w.far - wideAt(w.part) - sides, s = shapeAt(w.meters); return s ? mix(usual, beyondFloor(s, x, z, w) - .8, share_(s, w.meters)) : usual
}
/** The height as the plan has it. Everything else reads it from the grid of heights below. */
export function planned(x, z) {
  const w = toWay(x, z), m = w.meters; let y = null
  for (const s of SHAPED) if (m > s.from && m < s.to) { const k = share_(s, m); if (k > 0) y = k >= 1 ? shaped(s, x, z, w) : mix(y ?? usualLand(x, z, w), shaped(s, x, z, w), k) }      // one composed land goes over into the next. Without this, there was a step as high as a child where the first one ended
  return y ?? usualLand(x, z, w)
}
function usualLand(x, z, w) {
  const part = w.part, wide = between(part, c => c.wide), wall = between(part, c => c.wall), low = between(part, c => c.low)
  const [i, t] = share(part), h = c => c.rough[0] * hum(x, z, c.rough[1], CHAPTERS.indexOf(c) + 1), hills = mix(h(CHAPTERS[i]), h(CHAPTERS[i + 1]), t)
  const lane = 1 - smooth(1.5, Math.min(16, wide * .8), w.far)                 // the way itself is almost flat
  let y = low + hills * (1 - .72 * lane)
  const edge = wide * (1 + .22 * hum(x, z, 40, 31)), rim = smooth(edge, edge + 10 + wall * .7, w.far)
  y += rim * wall * (1 + .3 * hum(x, z, 15, 41)) + 1.6 * rim * hum(x, z, 6, 43)
  // The last part lies open: behind it the ground sinks into the sea.
  const out = smooth(CHAPTERS.length - 1.75, CHAPTERS.length - 1.2, part) * smooth(-2235, -2330, z)
  y = mix(y, -2.2 + .4 * hum(x, z, 14, 51), out)
  return Math.max(y, lane > 0 ? .28 * lane + Math.min(y, .28) * (1 - lane) : y)   // the way is never under water
}

/** Heights on a grid of one meter, worked out in squares when somebody asks for them, and kept. Ground, feet and plants all read them here. */
export class Heights {
  static SIDE = 32
  constructor(plan = planned, most = 700) { this.plan = plan; this.most = most; this.squares = new Map(); this.made = 0 }
  has(i, j) { return this.squares.has(i * 65536 + j) }
  square(i, j) { const s = this.squares.get(i * 65536 + j); if (s) return s; const run = this.fill(i, j); while (!run.next().done); return this.squares.get(i * 65536 + j) }
  /** Works out a square a few rows at a time, for whoever must not wait. */
  *fill(i, j) {
    const key = i * 65536 + j; if (this.squares.has(key)) return
    const N = Heights.SIDE, s = new Float32Array((N + 1) * (N + 1)); this.made++
    for (let v = 0; v <= N; v++) { for (let u = 0; u <= N; u++) s[v * (N + 1) + u] = this.plan(i * N + u, j * N + v); if (v % 6 === 5) yield }
    if (this.squares.size >= this.most) this.squares.delete(this.squares.keys().next().value)                // the oldest one goes
    this.squares.set(key, s)
  }
  at = (x, z) => {
    const N = Heights.SIDE, i = Math.floor(x / N), j = Math.floor(z / N), s = this.square(i, j), a = x - i * N, b = z - j * N, u = Math.min(N - 1, Math.floor(a)), v = Math.min(N - 1, Math.floor(b)), p = a - u, q = b - v, k = v * (N + 1) + u
    // The same two triangles that are drawn: feet stand on them, and not above.
    return p + q <= 1 ? s[k] + (s[k + 1] - s[k]) * p + (s[k + N + 1] - s[k]) * q : s[k + N + 2] + (s[k + N + 1] - s[k + N + 2]) * (1 - p) + (s[k + 1] - s[k + N + 2]) * (1 - q)
  }
}
