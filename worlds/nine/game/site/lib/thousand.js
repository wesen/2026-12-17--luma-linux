// The thousand who wait: small figures of stone with red bibs, row above row on a slope, and all of them look at the Heap.
// They are on one's side. Nothing here is wrong, and nothing has eyes that should not have any. Whoever stands among them can breathe again.
// They turn only while nobody looks (rows.js, unwatched). Whoever walks past them has them behind him, and when he turns round, they have turned to see whether he is still there. After a while they look at the Heap again.
// One of them does not look at the Heap, and never at the visitor either. He looks towards the next hidden place.
// In the hour of the ox all of them turn their backs to the Heap at once, so that nobody who stands between them is seen from there.
//   waiter({ cap: true })                       one of them, for a bench or the side of a stair
//   waiting([[x, y, z, turn], …], { world })    a host of them: one order for each of four forms, and only those in the picture are drawn
import { aloft, part, random } from './core.js'
import { shape } from './shapes.js'
import { bodyOf, Throng } from './throng.js'
import { keeper } from './tenants.js'
import { gridOf, Tool } from './figure.js'
import { hiddenNear, watches } from './rows.js'
import { helps } from './wake.js'

const TAU = 2 * Math.PI, RAD = Math.PI / 180, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, short = a => Math.atan2(Math.sin(a), Math.cos(a))

// ---------------------------------------------------------------- one of them

// #region stone
// He is 62 centimeters high. The head is round and a third of him, the eyes are closed, and he smiles a little. ROBE and SKULL: [how high, half the width, half the depth, how far forwards].
const ROBE = [[.045, .148, .118, 0], [.10, .152, .120, 0], [.20, .140, .110, .002], [.30, .128, .100, .004], [.37, .112, .088, .005], [.41, .078, .066, .006], [.43, .050, .048, .008]], SKULL = [[.418, .034, .036, .010], [.432, .062, .060, .012], [.462, .086, .082, .012], [.500, .097, .094, .010], [.540, .099, .097, .006], [.578, .088, .088, .002], [.605, .062, .064, 0], [.620, .026, .028, 0]]
// How far is it from the axis to the front of him, at a height and an angle (0 in front)?
const lookUp = (T, y) => { let i = 1; while (i < T.length - 1 && T[i][0] < y) i++; const a = T[i - 1], b = T[i], t = hold((y - a[0]) / (b[0] - a[0])); return a.map((v, k) => lerp(v, b[k], t)) }
const onStone = (T, y, a, lift = 0) => { const [, w, d, z] = lookUp(T, y), r = 1 / Math.hypot(Math.sin(a) / w, Math.cos(a) / d); return [(r + lift) * Math.sin(a), y, (r + lift) * Math.cos(a) + z] }
const ringed = (T, n, rows, how = {}) => gridOf(rows.map(y => Array.from({ length: n }, (_, i) => onStone(T, y, TAU * (i / n - .5) * -1, how.lift?.(y, TAU * (i / n - .5) * -1) ?? 0))), rows)
const levels = (T, n) => Array.from({ length: n }, (_, i) => lerp(T[0][0], T.at(-1)[0], i / (n - 1)))

// form 0: as fine as one sees it from an arm's length, 1: from five meters on, 2: from fifteen, 3: from forty. what: which pieces, for a single figure.
export function stonework(form, { cap = true } = {}) {
  const c = new Tool(), line = (y0, pts, wide, name = 'line') => c.ribbon(name, pts.map(([a, y]) => onStone(SKULL, y, a, .0022)), pts.map(([a]) => [Math.sin(a), 0, Math.cos(a)]), { wide, taper: [.25, .25] })
  const [robeSides, robeRows, headSides, headRows] = [[12, 7, 14, 9], [8, 4, 8, 5], [5, 2, 5, 3], [3, 2, 4, 2]][form]
  const robe = ringed(ROBE, robeSides, robeRows > 5 ? ROBE.map(r => r[0]) : robeRows > 2 ? [.045, .20, .36, .43] : [.045, .42]); c.grid('stone', robe, { ends: [null, null] })
  if (form < 3) c.grid('head', ringed(SKULL, headSides, headRows > 8 ? SKULL.map(r => r[0]) : headRows > 4 ? [.418, .462, .530, .590, .620] : [.418, .50, .612]), { ends: [null, 'flat'] })
  else { const q = c.of('head'), o = q.along.length; for (const p of [[0, .41, 0], [.10, .52, 0], [0, .52, .10], [-.10, .52, 0], [0, .52, -.10], [0, .625, 0]]) q.vertex(p, p[1], 0); for (let i = 0; i < 4; i++) { const a = 1 + i, b = 1 + (i + 1) % 4; q.index.push(o, o + b, o + a, o + 5, o + a, o + b) } }
  // The bib: a piece of red cloth around the neck, which covers the hands. It gets wider downwards, and its hem is wavy.
  { const n = [10, 4, 2, 1][form], m = [5, 2, 1, 1][form], q = c.of('bib'), first = q.along.length, wide = u => lerp(.95, 1.28, u), at = (u, v) => { const a = v * wide(u), y = lerp(.436, .205, u) + .085 * u * Math.abs(v) ** 2.2, wave = form ? 0 : .007 * u * Math.cos(v * 9.5); return onStone(ROBE, Math.min(y, .43), a, .010 + .020 * u + wave) }; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) q.vertex(at(j / m, 2 * i / n - 1), j / m, i / n); q.weave(first, m + 1, n + 1, false); if (!form) { c.ribbon('stitch', Array.from({ length: 15 }, (_, i) => { const p = at(.90, 1.9 * i / 14 - .95); return [p[0] * 1.02, p[1], p[2] * 1.02] }), Array.from({ length: 15 }, (_, i) => { const a = (1.9 * i / 14 - .95) * 1.2; return [Math.sin(a), 0, Math.cos(a)] }), { wide: .0035, taper: [0, 0] }); c.ribbon('bib', Array.from({ length: 13 }, (_, i) => onStone(ROBE, .428, TAU * (i / 12 - .5), .012)), Array.from({ length: 13 }, (_, i) => { const a = TAU * (i / 12 - .5); return [Math.sin(a), 0, Math.cos(a)] }), { wide: .016, taper: [0, 0] }) } }
  if (form < 2) {
    // The face: two closed lids like two small bows, brows that go up a little, a short nose, and a mouth that is about to smile.
    const w = form ? .009 : .0055; for (const s of [1, -1]) { line(0, [[s * .16, .520], [s * .30, .512], [s * .46, .514], [s * .58, .523]], w); if (!form) line(0, [[s * .15, .552], [s * .34, .560], [s * .56, .551]], .0048) }
    line(0, form ? [[-.17, .474], [0, .469], [.17, .474]] : [[-.20, .477], [-.10, .471], [0, .4695], [.10, .471], [.20, .477]], w); if (!form) line(0, [[-.07, .491], [0, .488], [.07, .491]], .0045)
  }
  if (!form) {
    for (const s of [1, -1]) c.knob('head', [s * .097, .500, -.004], [s, .05, -.25], [[.020, -.010], [.024, .004], [.017, .010]], { sides: 7, flat: 2.0, front: [0, 0, 1] })          // long ears
  }
  if (form < 2) for (const q of [c.of('base')]) { const o = q.along.length, [w, d, h] = [.168, .145, .05]; for (const [x, z] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { q.vertex([x * w, -.02, z * d], 0, 0); q.vertex([x * w * .97, h, z * d * .97], h, 0) } for (let i = 0; i < 4; i++) { const a = o + 2 * i, b = o + 2 * ((i + 1) % 4); q.index.push(a, b, a + 1, b, b + 1, a + 1) } q.index.push(o + 1, o + 3, o + 5, o + 1, o + 5, o + 7) }
  // Some of them have a cap of red wool.
  if (cap && form < 3) { const rows = form ? [.548, .596, .632] : [.546, .552, .580, .608, .628, .640]; c.grid('cap', ringed([[.540, .108, .106, .004], [.552, .108, .106, .004], [.580, .098, .096, .001], [.608, .072, .072, 0], [.628, .042, .042, 0], [.645, .008, .008, 0]], form ? 6 : 14, rows), { ends: [null, 'flat'] }); if (!form) c.knob('cap', [0, .636, 0], [0, 1, 0], [[.014, 0], [.018, .010], [.010, .020]], { sides: 6 }) }
  return c.sheets
}
// #endregion

// #region waiter
// One of them as a part, for a place of its own: beside a stair, or on a bench. high: in meters. bib: false for one who has lost it. moss: he has stood here for a long time.
export const STONES = { stone: { tint: 'foam', marks: 'stone' }, head: { tint: 'foam', marks: 'stone' }, base: { tint: 'stone', marks: 'stone' }, bib: { tint: 'red', tone: 'white' }, cap: { tint: 'red', tone: 'white' }, stitch: { tint: 'foam', tone: 'white' }, line: { tint: 'ink', tone: 'black' } }
export function waiter({ high = .62, cap = false, bib = true, form = 0 } = {}) {
  let p = part('waiter'); for (const [name, sheet] of stonework(form, { cap })) { if (!sheet.index.length || !bib && (name === 'bib' || name === 'stitch')) continue; const look = STONES[name]; let q = part(`waiter ${name}`).shape(shape(name, () => sheet)).tint(look.tint); if (look.marks) q = q.marks(look.marks); if (look.tone) q = q.tone(look.tone); p = p.emit(q.size(high / .62), aloft([[0, 0, 0]])) } return p
}
// #endregion

// ---------------------------------------------------------------- all of them

// #region motion
// rowA: x, z, which way he looks, how high he stands. rowB: luck, size, what is different about him (1 a cap, 2 no bib any more), how far he nods.
const WAITS = `
#define HAS(k) (mod(floor(rowB.z/k+.01),2.)>.5)
Body live(){Body b=Body(vec3(rowA.x,rowA.w,rowA.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=rowB.y;float l=rowB.x;vec2 lean=vec2(fract(l*17.3)-.5,fract(l*41.7)-.5)*.11;face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),normalize(vec3(lean.x,1.,lean.y)));return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  float l=rowB.x;
  if(limb<1.5){p.x*=1.+.10*(fract(l*7.9)-.5);return;}
  if(limb<2.5||limb>4.5){if(limb>4.5&&!HAS(1.)){p=vec3(0.,.5,0.);return;}turned(p,n,vec3(0.,.42,0.),vec3(1.,0.,0.),rowB.w+.10*(fract(l*23.1)-.5));turned(p,n,vec3(0.,.42,0.),vec3(0.,0.,1.),.16*(fract(l*31.9)-.5));return;}
  if(HAS(2.)){p=vec3(0.,.3,0.);return;}
  float low=clamp((.43-p.y)*4.,0.,1.);p.z+=low*low*(.006*sin(time*1.3+l*40.)+.004*sin(time*3.1+p.x*20.+l*90.));p.x*=1.+low*.08*(fract(l*53.)-.3);
}`
const LIMB = { stone: 1, base: 1, head: 2, line: 2, bib: 3, stitch: 3, cap: 5 }, ORDER = ['stone', 'head', 'base', 'bib', 'stitch', 'line', 'cap'], PAINTS = ORDER.map(n => { const { tint, marks, tone } = STONES[n]; return { tint, ...marks && { marks }, ...tone && { tone }, ...tint === 'red' && { shade: 'red', fade: 'red' } } })
let BODIES = null
export const waiterBodies = () => BODIES ??= [0, 1, 2, 3].map(form => bodyOf([...stonework(form, { cap: true })].filter(([, s]) => s.index.length).map(([name, sheet]) => ({ shape: shape(name, () => sheet), limb: LIMB[name], dye: ORDER.indexOf(name) })), PAINTS))
// #endregion

// #region waiting
// From how far away is each form good enough? BEHIND: how long nobody may have looked before one of them turns. NEAR: so near they turn round to him, REST: so many seconds after he has gone they look at the Heap again.
const FORMS = [4.5, 15, 42], BEHIND = .8, NEAR = 26, REST = 7, CONE = Math.cos(56 * RAD)
// spots: [[x, y, z, turn], …], turn in degrees, towards the Heap. odd: the number of the one who looks somewhere else. toward: [x, z] where to, or a lambda. far: farther away than this nobody is drawn.
export function waitingOn(stage, spots, { seed = 1, odd = null, toward = null, far = 260, kind = null, world = null } = {}) {
  const rng = random(`waiting ${seed}`), n = spots.length, A = new Float32Array(4 * n), B = new Float32Array(4 * n), home = new Float32Array(n), gone = new Float32Array(n), left = new Float32Array(n), to = () => typeof toward === 'function' ? toward() : toward, t = new Throng(stage, { name: 'waiters', bodies: waiterBodies(), many: n, motion: WAITS, rows: 2 })
  spots.forEach(([x, y, z, turn], i) => { const l = rng(), a = turn * RAD + rng(-.07, .07); home[i] = a; gone[i] = 9; A.set([x, z, a, y], 4 * i); B.set([l, (rng() < .06 ? rng(1.25, 1.6) : rng(.80, 1.12)), (rng() < .17 ? 1 : 0) + (rng() < .035 ? 2 : 0), rng(-.02, .12)], 4 * i) })
  // The one: he stands a hand further out than the others, so that whoever walks past has a chance.
  const point = () => { const q = odd === null ? null : to(); if (q) A[4 * odd + 2] = Math.atan2(q[0] - A[4 * odd], q[1] - A[4 * odd + 1]) }; if (odd !== null) B[4 * odd + 2] = 0; point()
  let turned = true, last = null, at = 0, wait = 0, was = false, bare = 0
  return { t, A, B, tend(_, { dt, fresh, guest, eye, hour, dark }) {
    const [ex, ey, ez] = eye, near = spots.length && Math.min(...[0, n >> 1, n - 1].map(i => Math.hypot(A[4 * i] - ex, A[4 * i + 1] - ez))) < far + 90; if (!near) return { on: false }
    if (kind && dark) { const k = kind(guest.x, guest.z); if (k > 0) helps(dark, k) }          // among them one is less afraid
    const oxen = hour > 3 && hour < 5; if (oxen !== was) { was = oxen; gone.fill(9) }
    // An eighth of them is asked in every picture whether somebody looks at him. Whoever has not been seen for a moment may turn.
    const share = Math.ceil(n / 8), step = 8 * dt; for (let k = 0; k < share && dt > 0; k++) { const i = at; at = (at + 1) % n; if (i === odd) continue; const j = 4 * i, dx = guest.x - A[j], dz = guest.z - A[j + 1], d2 = dx * dx + dz * dz, close = d2 < NEAR * NEAR
      if (d2 < 8100 && watches(guest, [A[j], A[j + 3] + .3, A[j + 1]])) { gone[i] = 0; continue } gone[i] += step; if (close) left[i] = REST * (.7 + .6 * B[j]); else left[i] = Math.max(0, left[i] - step); if (gone[i] < BEHIND) continue
      const wants = oxen && d2 > 9 ? home[i] + Math.PI : left[i] > 0 && (d2 < 81 || B[j] < .75) ? Math.atan2(dx, dz) : home[i]; if (Math.abs(short(wants - A[j + 2])) > .06) { A[j + 2] = wants; turned = true } }
    if ((wait -= dt) < 0) { wait = 2; point() }
    // Somebody has given him his cap back. As soon as nobody looks he has it on, and a small bell lies before him (gifts.js).
    if (odd !== null && world?.now?.cap && !world.now.capped) { const j = 4 * odd; if (watches(guest, [A[j], A[j + 3] + .4, A[j + 1]])) bare = 0; else if ((bare += dt) > 1.2) { B[j + 2] = 1; world.now.capped = 1; turned = true } }
    // Who is in the picture, and in which form? Only asked again when he has moved, or looked elsewhere, or somebody has turned.
    const f = guest.look; if (!turned && !fresh && last && Math.hypot(ex - last[0], ez - last[2]) < .2 && f[0] * last[3] + f[2] * last[4] > .9994) return { near: true }
    last = [ex, ey, ez, f[0], f[2]]; turned = false; const flat = Math.hypot(f[0], f[2]) || 1, fx = f[0] / flat, fz = f[2] / flat, up = Math.abs(f[1]) > .75
    t.put([A, B], i => { const dx = A[4 * i] - ex, dz = A[4 * i + 1] - ez, d = Math.hypot(dx, dz); if (d > far || d > 2.5 && !up && (dx * fx + dz * fz) / d < CONE) return -1; return d < FORMS[0] ? 0 : d < FORMS[1] ? 1 : d < FORMS[2] ? 2 : 3 }); return { near: true }
  } }
}
export const waiting = (spots, how = {}) => keeper('waiting', stage => [waitingOn(stage, spots, how)], how.world)
// #endregion

// #region thousand
// The whole slope. rows: where one of them can stand, in the measures of the district (regions/moor.js). Nobody stands on a way, on a stair, or right before a point of view.
// It gives the host, the places, the number of the one who looks elsewhere, and the empty place in the row beside him: { part, spots, odd, empty, kind }. kind(x, z): 1 among them, 0 far from them. There the dread goes down.
export function thousand(place, world, places, { seed = world.options?.seed ?? 1, apart = 1.6 } = {}) {
  const { height, trail } = world.tables, large = (world.wonders ?? []).filter(w => w.region === place.key), eyes = (place.views ?? []).map(q => q.from).filter(Array.isArray).map(([u, v]) => place.place(u, v)), all = []
  for (const q of places) { const [x, z] = place.place(q.u, q.v); if (world.region(x, z) !== place.key || trail.at(x, z) > .06 || large.some(w => Math.hypot(w.at[0] - x, w.at[1] - z) < (w.room || 3) + 1.5) || eyes.some(([a, b]) => Math.hypot(a - x, b - z) < 1.6)) continue; const y = height.at(x, z), e = .22, steep = Math.max(Math.abs(height.at(x + e, z) - y), Math.abs(height.at(x - e, z) - y), Math.abs(height.at(x, z + e) - y), Math.abs(height.at(x, z - e) - y)); if (y < .1 || steep > .13) continue; all.push({ x, y, z, turn: q.turn + (place.turn ?? 0), way: wayNear(world, x, z) }) }
  const rng = random(`the one of ${seed}`), beside = all.map((q, i) => [q, i]).filter(([q]) => q.way > 1 && q.way < 4.5), [one, odd] = beside.length ? beside[Math.floor(rng() * beside.length)] : [null, null], spots = all.map(q => [q.x, q.y, q.z, q.turn]), cells = new Set(all.map(q => `${Math.floor(q.x / 4)} ${Math.floor(q.z / 4)}`))
  const empty = one && beside.map(([q]) => q).filter(q => q !== one).sort((a, b) => Math.hypot(a.x - one.x, a.z - one.z) - Math.hypot(b.x - one.x, b.z - one.z))[0]
  const kind = (x, z) => { let n = 0; for (const [a, b] of [[0, 0], [apart, 0], [-apart, 0], [0, apart], [0, -apart]]) if (cells.has(`${Math.floor((x + a) / 4)} ${Math.floor((z + b) / 4)}`)) n++; return n / 5 }
  return { part: waiting(spots, { seed, odd, toward: () => one && hiddenNear(world, [one.x, one.z]), kind, world }), spots, odd, one, empty, kind }
}
function wayNear(world, x, z) { const ways = world.walked ??= (world.ways ?? []).flatMap(w => w.points.map(p => p.length > 2 ? [p[0], p[2]] : p)), map = world.walkedMap ??= ways.reduce((m, p) => { const k = `${Math.floor(p[0] / 6)} ${Math.floor(p[1] / 6)}`; (m.get(k) ?? m.set(k, []).get(k)).push(p); return m }, new Map()); let best = 99; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of map.get(`${Math.floor(x / 6) + i} ${Math.floor(z / 6) + j}`) ?? []) best = Math.min(best, Math.hypot(p[0] - x, p[1] - z)); return best }
// #endregion
