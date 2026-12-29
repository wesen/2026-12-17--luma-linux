// Behind those who have stayed in this night, farther out on the white plain, stand those from all the other nights. So the valley gets fuller with every night, and it is always oneself.
// Everybody has his spot there, for good: a column for each night, one beside the other along the rails, and in it a row for each place in which one can stay. A night in which nobody has stayed leaves its column empty, and a place in which nobody has stood stays a gap. So they grow into rows, like the village in the rice field (villagers.js), as one plants rice, and like the village they stand with their backs to whoever looks at them.
// They are black at every distance. No word is said about them, and nothing counts them: whoever is here for the first time sees an empty plain.
// The lattice never moves, but the train does not always stop at the same place of it. In the first nights it goes on until the column of the night before lies just behind it. So one has all of them on one side, and on the other one everything is still empty. Later it does not get so far any more, and from the middle of all the nights on they stand on both sides, from one edge of the window to the other. Whoever is from last night can always be seen: he is the last one on that side.
//   spotOf(night, key)            the spot of somebody: [meters along the rails, meters away from them]. It depends on nothing else
//   othersOf(world)               everybody from the other nights: [{ night, key, high, me, at }], me: what is stored about him
//   fromOtherNights(world, car, rise)     for a keeper (lasttrain.js): they themselves. They are made only when somebody rides
// world.now.earlier: for photographs. So many other nights are full of people, and nothing is stored. 'each': there is one of every kind, each in a night of his own.
import * as T from '../vendor/three.module.min.js'
import { filmOf } from './films.js'
import { hairDown } from './hairdown.js'
import { Joinery } from './joinery.js'
import { finish } from './shapes.js'
import { crowdOf } from './smallones.js'
import { personOf, standingOn, turned } from './standing.js'
import { lookOf, read } from './stays.js'
import { FACEPAINTS } from './visage.js'

const TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }

// #region spots
// APART: from one night to the next. FRONT: from the rails to the first row, and BEHIND: from one row to the next.
// ROWS: in front the one from the platform, whom everybody has who has ever ridden the last train. Behind him whoever is small, and then whoever is tall, or nobody would see the small ones. All of them have their spots for good now, so a new district gets the row behind the last one.
export const NIGHTS = 99, APART = 1.2, FRONT = 28, BEHIND = 2.5, ROWS = ['rails', 'moor', 'hollow', 'whorl', 'terraces', 'landing', 'forest', 'sands', 'throat', 'fen', 'yard']
export const spotOf = (night, key) => [APART * night, FRONT + BEHIND * ROWS.indexOf(key)]
// Where the train stops, counted in columns. PAST: so many columns after that of this night, or the one before the window would hide the last of them. FULL: after so many nights there is no room left on this side of the window, and from then on every second night the field gets one column longer on the other side, until there is no room left there either (MORE).
const PAST = 3.4, FULL = 16, MORE = 20.4, stopsAt = present => present + PAST - Math.min(MORE, Math.max(0, present - FULL) / 2), presentOf = world => world.seed ?? 1
// How far a column is from the middle of the window when the train stands, in meters. What has been passed is negative.
export const asideOf = (world, night) => APART * (night - stopsAt(presentOf(world)))
// #endregion

// #region others
// A number between 0 and 1 for a night, always the same one.
const chance = (night, k) => { const s = Math.sin(night * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s) }
// For photographs: in each of these nights somebody has stayed on the platform, and in two to five other places.
const somebody = key => ({ high: 1.6, ...key === 'hollow' && { place: 2 } }), nightsBut = present => Array.from({ length: NIGHTS }, (_, i) => i + 1).filter(n => n !== present)
const invented = (many, present) => Object.fromEntries(many === 'each' ? nightsBut(present).slice(0, ROWS.length).map((n, i) => [n, { [ROWS[i]]: somebody(ROWS[i]) }]) : nightsBut(present).slice(0, many).map(n => {
  const free = ROWS.filter(k => k !== 'rails' && (k !== 'throat' || n === 1)).map((k, i) => [chance(n, 10 + i), k]).sort((a, b) => a[0] - b[0]).slice(0, 2 + Math.floor(4 * chance(n, 1))).map(q => q[1])          // the Throat is there only in the first night
  return [n, Object.fromEntries(['rails', ...free].map(k => [k, somebody(k)]))]
}))
// What a browser has kept can be missing, broken, or something else altogether. Whoever is not known, or has no height, does not stand there.
const isList = v => !!v && typeof v === 'object' && !Array.isArray(v), own = (v, k) => isList(v) && Object.hasOwn(v, k) ? v[k] : null
export function othersOf(world, kept = world.now.earlier ? invented(world.now.earlier, presentOf(world)) : read()) {
  return nightsBut(presentOf(world)).flatMap(night => { const list = own(kept, night); return ROWS.flatMap(key => { const me = own(list, key); return isList(me) && Number.isFinite(me.high) ? [{ night, key, high: hold(me.high, .9, 2.2), me, at: spotOf(night, key) }] : [] }) })
}
// #endregion

// #region heads
// From here on one sees nothing but an outline, so everything about them is black, also their hands and their necks. White is only a face, and nothing is in it. No line is drawn around it (bare), or there would be nothing left of it.
const BLACK = FACEPAINTS[2], FACE = { ...FACEPAINTS[1], tone: 'bare' }, INK = { skin: 'ink', button: 'ink', gleam: 'ink', sock: 'ink' }, FORMS = [.25]
const drawn = (make, name = 'with him') => { const h = new Joinery(); make(h); return [...h.sheets].map(([kind, s]) => ({ name, paint: kind === 'black' ? BLACK : FACE, pen: 1, shape: whole(finish(s, false)) })) }
// All corners at one point go the same way when everything gets a little thicker (stout, standing.js), or it would come apart there, and there would be white cracks in the black.
const whole = shape => { const { position: P, normal } = shape, N = Float32Array.from(normal), all = new Map(); for (let i = 0; i < P.length; i += 3) { const key = [P[i], P[i + 1], P[i + 2]].map(v => Math.round(2e4 * v)).join(), s = all.get(key) ?? [0, 0, 0]; all.set(key, s.map((v, k) => v + N[i + k])) } for (let i = 0; i < P.length; i += 3) { const s = all.get([P[i], P[i + 1], P[i + 2]].map(v => Math.round(2e4 * v)).join()), l = Math.hypot(...s) || 1; s.forEach((v, k) => { N[i + k] = v / l }) } return { ...shape, normal: N } }
// SKULL: [how high, half as wide, how far to the front, how far to the back], seen from the point around which it turns. OVAL: the face in it, [how high, half as wide].
const SKULL = [[-.085, .045, .050, .035], [-.050, .078, .088, .065], [.000, .094, .100, .095], [.050, .100, .102, .115], [.100, .097, .096, .118], [.142, .076, .070, .096], [.170, .036, .032, .050]], OVAL = [[-.062, .022], [-.043, .041], [-.012, .052], [.028, .055], [.062, .050], [.086, .034]]
const headOf = (big = 1) => { let made = null; return b => made ??= drawn(h => {
  const [X, Y, Z] = b.head.at, n = 14, at = (y, a, out = 0) => { let i = 1; while (i < SKULL.length - 1 && SKULL[i][0] < y) i++; const [p, q] = [SKULL[i - 1], SKULL[i]], t = hold((y - p[0]) / (q[0] - p[0])), [, w, f, r] = p.map((v, k) => v + (q[k] - v) * t), c = Math.cos(a); return [X + big * (w + out) * Math.sin(a), Y + big * y, Z + big * (c > 0 ? f + out : r) * c] }
  h.loft('black', SKULL.map(([y]) => Array.from({ length: n }, (_, i) => at(y, TAU * i / n))), { top: true, low: true })
  const P = (r, k) => { const [y, half] = OVAL[r], wide = at(y, TAU / 4)[0] - X; return at(y, Math.asin(hold(big * half * k / wide, -.98, .98)), .008) }; for (let r = 1; r < OVAL.length; r++) for (let i = -3; i < 3; i++) h.face('white', [P(r - 1, i / 3), P(r - 1, (i + 1) / 3), P(r, (i + 1) / 3), P(r, i / 3)], [0, 0, 1])
}, '') }
// #endregion

// #region looks
// Every thing is simpler and larger here than it would be nearby, and nothing about it lies flat: from so far away the pen draws only a white line where one edge lies behind another one.
// How somebody looks who has stayed in one of the districts, that says the district itself (looksLike, stays.js). Here is what one needs besides to know him from the train. measure, pose: more numbers. thing: what is there with him, instead of what is there in his district.
//   whorl     a suitcase with a handle, and beside the handle there is a head
//   throat    a little less narrow, or he would be a post
//   landing   the seat is wider than whoever sits on it
//   fen       the long arm is still a little longer, and hangs away from his coat, or it would be a part of it. At its end there is one round piece, and not a hand with fingers
//   forest, yard     hair to the ground, and it gets wider there
const legs = (h, w, d, high, z = 0) => { for (const a of [-1, 1]) for (const b of [-1, 1]) h.box('black', [a * w - .03, 0, z + b * d - .03], [a * w + .03, high, z + b * d + .03]) }
const round = (h, [x, z], list) => h.loft('black', list.map(([r, y]) => Array.from({ length: 14 }, (_, i) => [x + r * Math.sin(TAU * i / 14), y, z + r * Math.cos(TAU * i / 14)])), { top: true, low: true }), flows = (h, r) => round(h, [0, 0], [[r, 0], [.82 * r, .03], [.68 * r, .09], [.32, .20], [.30, .38]])
const suitcase = (h, x, half = .50, deep = .33, top = .60) => { const ring = (y, k) => [[k - half, deep], [half - k, deep], [half, deep - k], [half, k - deep], [half - k, -deep], [k - half, -deep], [-half, k - deep], [-half, deep - k]].map(([u, v]) => [x + u, y, v]); h.loft('black', [ring(0, .05), ring(.05, .02), ring(top - .05, .02), ring(top, .05)], { top: true, low: true }); h.pipe('black', [[-.14, -.02], [-.13, .13], [.13, .13], [.14, -.02]].map(([u, y]) => [x + u, top + y, 0]), Array(4).fill(.020), 4) }
const AFAR = {
  whorl: { pose: { feet: [[.07, .05, .12, 5], [-.07, .05, .12, -5]], knees: [[.1, .4, .6], [-.1, .4, .6]], hands: [[.10, .26, .16], [-.10, .26, .16]] }, thing: h => suitcase(h, -.24) },
  landing: { thing: h => { h.box('black', [-.50, .37, -.27], [.50, .46, .13]); legs(h, .45, .15, .40, -.07) } },
  forest: { thing: h => flows(h, .55) },
  yard: { thing: h => flows(h, .52) },
  throat: { thin: .64 },
  fen: { measure: { arm: ({ side, usual }) => usual * (side > 0 ? 2.05 : 1) }, pose: { hands: [{ at: [.55, .14, .04], points: [.12, -1, .1], back: [1, .3, 0], curl: .25 }] }, thing: h => round(h, [.56, .04], [[.025, .02], [.050, .06], [.055, .14], [.045, .24]]) },
}
const people = new Map(), personFor = key => {
  if (!people.has(key)) { const { measure, pose, mane } = lookOf(key), far = AFAR[key] ?? {}, head = headOf(), hair = mane ? hairDown({ far: .01 }) : () => [], things = far.thing ? drawn(far.thing) : []; people.set(key, key === 'terraces' ? longNecks() : personOf({ wear: 'coat', seed: 5, ...measure, ...far.measure, dye: INK, plain: false }, { pose: { ...pose, ...far.pose }, forms: FORMS, more: (...of) => [...head(...of), ...hair(...of), ...things] })) }
  return people.get(key)
}
// Whoever has stayed at the window in the Village has his head high above all the others. NECKS: in so many ways these necks are bent, and never is one of them straight: a head on a pole is something else. The rings of a neck lie flat, so it is equally thick everywhere.
// UP: how high the head is. In the Village it is much higher, but there one stands below it. From the train that would be a thread with a knot in it.
const NECKS = 7, COLLAR = 1.40, UP = 2.70
const bent = (h, k, up) => { const l = up - COLLAR, n = 18, a = .07 * l * (2 * chance(k, 3) - 1), b = l * (.050 + .035 * chance(k, 4)) * (k % 2 ? 1 : -1); h.loft('black', Array.from({ length: n + 1 }, (_, i) => { const t = i / n, x = a * Math.sin(TAU / 2 * t) + b * Math.sin(TAU * t), r = .058 + .034 * Math.max(0, 1 - i / 6); return Array.from({ length: 7 }, (_, j) => [x + r * Math.sin(TAU * j / 7), COLLAR + l * t, -.02 - .01 * t + r * Math.cos(TAU * j / 7)]) })) }
function longNecks() {
  const head = headOf(1.12), at = UP - .06, z = -.03, film = filmOf(() => [{ eyes: false, wear: 'coat', seed: 5, dye: INK, plain: false }, {}], { frames: NECKS, forms: FORMS, tag: (name, _, y) => name === '' && y > at - .3 ? 1 : 0, more: (b, _, k) => [...head({ head: { at: [0, at, z] } }), ...drawn(h => bent(h, k, at + .02))] })
  return { ...film, high: at + .25, uniforms: { ...film.uniforms, neck_: new T.Vector2(at, z), hip_: new T.Vector4(.92, 0, 1.08, 1.52) } }
}
// #endregion

// #region turning
// When the train stands, their heads turn round to it, from the oldest night to the newest, as wind goes through a field. FROM, TO: when it begins and when the last night begins, in seconds after the stop. One light after the other goes out in the train at that time, and the last one is out after ten seconds.
// APIECE: never longer than this from one night to the next. ROW: whoever stands farther away hears it a little later. TURNS: so long a head needs. SEEN: farther along the rails than this one does not see them, so nobody waits for those who stand there: they turn together with the first ones, or with the last ones.
const FROM = 1.5, TO = 5.9, APIECE = .6, ROW = .05, TURNS = 1.3, SEEN = 24
const waveOf = (world, all) => { const x = all.map(p => hold(asideOf(world, p.night), -SEEN, SEEN)), a = Math.min(...x), b = Math.max(...x), each = Math.min(APIECE, (TO - FROM) / Math.max(1, (b - a) / APART)); return p => TO - each * (b - hold(asideOf(world, p.night), a, b)) / APART + ROW * ROWS.indexOf(p.key) }
// #endregion

// #region people
const GROWN = 1.3, rides = world => typeof world.now.ride === 'object' && world.now.ride ? world.now.ride : null
// Everybody of one kind. begins: when somebody turns his head.
function standsFor(stage, { world, car, rise, begins }, key, list) {
  const { size = high => high / 1.6, thin = 0 } = { ...lookOf(key), ...AFAR[key] }, name = `earlier, ${key}`, R = () => rides(world), there = () => R()?.y > 0, at = p => car.at(asideOf(world, p.night) + R().end - R().glide, rise, p.at[1]), sizeOf = p => { const s = size(p.high, p.me); return s > .1 ? Math.min(s, 1.4) : .1 }, turns = p => soft(0, TURNS, R().stood - begins(p))
  // A child of stone cannot turn its head. It looks away, and then it looks here. It stands on the ground: on its low stone one took it for a pawn. GROWN: and it is a little larger than those in the moor, or there would be nothing left of its bib.
  if (key === 'moor') {
    const all = crowdOf(stage, list.length, { name }), who = list.map(p => ({ ...p, yaw: 0, size: 0 })); return { t: all.t, who, tend(_, now) {
      if (!there()) { for (const q of who) q.size = 0; return { on: false } } who.forEach((q, i) => { const [x, y, z] = at(q); all.set(i, Object.assign(q, { x, y, z, turn: turns(q) > .5 ? Math.atan2(now.eye[0] - x, now.eye[2] - z) : car.turn, size: GROWN * sizeOf(q), red: true })) }); all.t.put(all.rows, () => 3); return { near: false }
    } }
  }
  const all = standingOn(stage, list.map(() => [0, 0, 0, 0, 0]), { person: personFor(key), name, solid: false, near: 1e9, does(q, now) {
    if (!there()) { q.size = 0; return } const p = list[q.i]; [q.x, q.y, q.z] = at(p); Object.assign(q, { turn: car.turn, size: sizeOf(p), thin, stout: .012 }); const to = turned(Math.atan2(now.eye[0] - q.x, now.eye[2] - q.z) - q.turn); q.side ??= to < 0 ? -1 : 1; q.yaw = turns(p) * (to * q.side < 0 ? to + TAU * q.side : to)
    if (key === 'terraces') { q.left = q.right = Math.floor(NECKS * chance(p.night, 6)) / (NECKS - 1); q.size *= .88 + .20 * chance(p.night, 7) }
  } }); all.who.forEach((q, i) => Object.assign(q, { night: list[i].night, key })); return all
}
// They are made one kind after the other while the train is in the mountain, and nobody else has to wait for them.
export const fromOtherNights = (world, car, rise) => stage => {
  let made = [], waits = [], asked = NaN, n = 0, begins = null; const forget = () => { for (const m of made) m.t.dispose?.(); made = [] }
  return [{ t: { tend() {}, dispose: forget }, get who() { return made.flatMap(m => m.who) }, tend(_, now) {
    const R = rides(world); if (!R || !(R.phase === 'tunnel' && R.since > 3 || R.y)) return {}
    if (!Object.is(asked, world.now.earlier)) { asked = world.now.earlier; forget(); const all = othersOf(world); begins = waveOf(world, all); waits = ROWS.map(key => [key, all.filter(p => p.key === key)]).filter(q => q[1].length) }
    if (waits.length && !(n++ % 4)) made.push(standsFor(stage, { world, car, rise, begins }, ...waits.shift()))
    const [x, y, z] = now.eye; for (const m of made) m.t.tend({ hour: now.hour, guest: [x, y - 1.6, z], ...m.tend(m.t, now) }); return {}
  } }]
}
// #endregion
