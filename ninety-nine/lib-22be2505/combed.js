import { bigEar, OPENING } from './bigear.js'
import { random } from './core.js'
import { HEAD } from './combedwood.js'
import { hairsOn, headOfHair, lineOfHair } from './hairs.js'
import { Joinery } from './joinery.js'
import { FACE } from './necks.js'
import { metered } from './regions/forest.js'
import { headed } from './slide.js'
import { personOf, standingOn, turned } from './standing.js'
import { looksLike, staysAt, staysOf } from './stays.js'
import { keeper } from './tenants.js'

const STOOL = { r: 1.15, high: .44 }, TAU = 2 * Math.PI, DEG = 180 / Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const ends = new WeakMap()
function endOf(place, world, at) {
  if (ends.has(place)) return ends.get(place); const far = 52 * place.size, y = (s, r) => at(s, r)[1]; let best = null
  for (const side of [1, -1]) for (let back = 0; !back || far - back > HEAD.r + 5; back += .5) {
    const s = far - back - 1.2, [x, , z] = at(s, side * STOOL.r); let steep = 0, low = 99; for (const ds of [-.6, 0, .6]) for (let r = -.4; r < 1.7; r += .2) { const a = y(s + ds, side * r); steep = Math.max(steep, Math.abs(y(s + ds, side * (r + .2)) - a) / .2); low = Math.min(low, a) } for (let q = s - .8; q < s + .5; q += .4) steep = Math.max(steep, Math.abs(y(q + .4, 0) - y(q, 0)) / .4)
    const cost = .012 * back + 3 * Math.max(0, steep - .45) + (low < .3 ? 50 : 0) + (world.region(x, z) === place.key ? 0 : 5) + (side < 0 ? .3 : 0); if (!best || cost < best.cost) best = { cost, end: far - back, side }
  }
  ends.set(place, best); return best
}
export function layOf(place, world) {
  const sea = world.options.water, at = (s, r = 0) => { const [x, y, z] = metered(place, world, s, r); return [x, y - sea, z] }, [x0, , z0] = at(0), [x1, , z1] = at(10), [x2, , z2] = at(0, 10), e = [(x1 - x0) / 10, (z1 - z0) / 10], q = [(x2 - x0) / 10, (z2 - z0) / 10]
  return { at, way: (s, r) => Math.atan2(e[0] * s + q[0] * r, e[1] * s + q[1] * r), of: (x, z) => [(x - x0) * e[0] + (z - z0) * e[1], (x - x0) * q[0] + (z - z0) * q[1]], ...endOf(place, world, at), front: -Math.min(58, 61 * place.size - 5) }
}

export function rootsOf(lay, world) {
  const rng = random('roots ' + (world.seed ?? 1)), out = [], put = (s, r, long, thick, down) => { const [x, y, z] = lay.at(s, r); if (y < .25 || world.region(x, z) !== 'forest') return; const a = (28 + 34 * soft(16, 2, Math.abs(r))) / DEG + rng(-.13, .13) + .16 * Math.sin(.21 * s + .3 * r); out.push([x, z, lay.way(-Math.cos(a) * down, Math.sign(r) * Math.sin(a)), long, thick]) }
  for (let s = lay.front; s < -HEAD.r - 1; s += .8) for (const side of [-1, 1]) for (const [r, share] of [[1.6, 1], [3.2, .92], [5.2, .84], [7.8, .72], [11, .58], [15, .42], [20, .28]]) if (rng() < share * soft(lay.front - 6, -36, s) ** .5) put(s + rng(-.4, .4), side * (r + rng(-.5, 1.1)), rng(5.2, 10.8), rng(.017, .030), 1)
  for (let s = -HEAD.r + 1; s < HEAD.r - 2; s += 1.5) for (const side of [-1, 1]) if (rng() < .62) put(s + rng(-.6, .6), side * rng(1.0, 6.5), rng(3.6, 7.4), rng(.014, .022), rng(-.5, .5)); return out
}
const THICKET = { at: [-46, 24], from: -4, to: 17, many: 96, r: [1.3, 7] }
export function thicketOf(place, world) {
  const P = world.trails.all.find(w => w.key === 'above')?.points ?? [], [gx, gz] = place.place(...THICKET.at), rng = random('the thicket ' + (world.seed ?? 1)), out = []; if (P.length < 6) return out
  const k = P.reduce((best, p, i) => Math.hypot(p.x - gx, p.z - gz) < Math.hypot(P[best].x - gx, P[best].z - gz) ? i : best, 0); if (Math.hypot(P[k].x - gx, P[k].z - gz) > 14) return out
  const free = (x, z) => !(world.finds ?? []).some(f => Math.hypot(f.at[0] - x, f.at.at(-1) - z) < (f.room ?? 1) + 1.2)
  for (let j = 0; j < THICKET.many; j++) {
    const side = j % 2 ? 1 : -1, s = rng(THICKET.from, THICKET.to), r = THICKET.r[0] + (THICKET.r[1] - THICKET.r[0]) * rng() ** 1.7, on = Math.sign(s); let i = k, d = Math.abs(s); while (d > 0 && P[i + on]) { d -= Math.hypot(P[i + on].x - P[i].x, P[i + on].z - P[i].z); i += on }
    const a = P[Math.max(0, i - 2)], b = P[Math.min(P.length - 1, i + 2)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, q = [(b.z - a.z) / l, -(b.x - a.x) / l], f = rng(-.6, .6), x = P[i].x + side * r * q[0] + f * (b.x - a.x) / l, z = P[i].z + side * r * q[1] + f * (b.z - a.z) / l, long = rng(8.4, 12.6), thick = rng(.011, .021)
    if (free(x, z)) out.push([x, z, Math.atan2(-side * q[0], -side * q[1]) + rng(-.45, .45), long, thick])
  }
  return out
}

const INK = { robe: 'ink', fold: 'ink', collar: 'ink', belt: 'ink' }, face = (how = {}) => ({ ...FACE, ...how })
const TELLS = { lean: [13, 0], weight: .5, hands: [{ at: [.105, 1.475, .27], points: [-.25, .75, .6], back: [.9, .1, .35], curl: .35, elbow: [.9, -.6, .2] }, { at: [-.13, .98, .20], points: [.2, -.7, .5], back: [-.7, 0, .7], curl: .3 }] }
const TELLERS = [{ side: 1, m: { wear: 'kimono', dye: INK, high: 1.62, face: face({ hair: 'knot', nose: .7, seed: 8 }) } }, { side: -1, m: { wear: 'coat', high: 1.72, face: face({ hair: 'cap', old: .12, seed: 4 }) } }]
const known = new Map(), personFor = (key, m, pose) => { if (!known.has(key)) known.set(key, personOf({ seed: 44, ...m, plain: false }, { pose, more: headed(m.face) })); return known.get(key) }
const EAR = { s: -.5, r: 23.6, high: 10.6 }, SPOT = { s: EAR.s + OPENING[0] * EAR.high, r: EAR.r + 1.45 }, besideEar = (lay, side) => lay.at(SPOT.s, side * SPOT.r)
const earsOf = (lay, sea) => [1, -1].map(side => { const [x, , z] = lay.at(EAR.s, side * EAR.r), [, y] = besideEar(lay, side); return { key: 'ear', at: [x, z], y: y + 1.5 - OPENING[1] * EAR.high + sea, turn: lay.way(0, side) * DEG, part: bigEar({ high: EAR.high, side, name: side > 0 ? 'her right ear' : 'her left ear' }) } })
function telling(world, lay, side) {
  let seen = 0, says = 0; return (q, now) => {
    const { guest: g, dt } = now, [x, y, z] = besideEar(lay, side), d = Math.hypot(g.x - x, g.z - z), looks = d < 60 && g.ahead(x, y + 1.4, z) > (d < 12 ? .80 : .93); seen = hold(seen + (looks ? dt : -.7 * dt), 0, 1.6); q.x = x; q.y = y; q.z = z; q.turn = lay.way(0, -side) - side * .10
    const a = turned(Math.atan2(g.x - x, g.z - z) - q.turn), stops = seen > .7, k = now.fresh ? 1 : 1 - Math.exp(-(stops ? 3.2 : 1.4) * dt), yaw = stops ? hold(a, -1.9, 1.9) : .05 * Math.sin(5.1 * now.t + side) * Math.max(0, Math.sin(.9 * now.t + side)), nod = stops ? hold(-Math.atan2(g.y - y - 1.5, Math.max(1, d)), -.4, .4) : .06 * Math.sin(6.3 * now.t + 2 * side) * Math.max(0, Math.sin(.9 * now.t + side)); q.yaw += (yaw - q.yaw) * k; q.nod += (nod - q.nod) * k
    if (!stops && d < 40 && now.t > says) { says = now.t + 3.4 + 1.7 * Math.abs(Math.sin(now.t)); now.says.push(['whisper', x, y + 1.5, z]) }
  }
}
const laid = (lay, from, back, high, to) => { const [x, y, z] = lay.at(...from), [bx, bz] = [Math.sin(back), Math.cos(back)], P = [[x + .075 * bx, y + high, z + .075 * bz], [x + .15 * bx, y + high * .72, z + .15 * bz], [x + .19 * bx, y + high * .36, z + .19 * bz], [x + .27 * bx, y + .10, z + .27 * bz], [x + .55 * bx, y + .02, z + .55 * bz]]; let last = from; for (const q of to) { const n = Math.max(2, Math.ceil(Math.hypot(q[0] - last[0], q[1] - last[1]) / .5)); for (let i = 1; i <= n; i++) { const u = i / n, [a, b, c] = lay.at(last[0] + (q[0] - last[0]) * u, last[1] + (q[1] - last[1]) * u); if (Math.hypot(a - P.at(-1)[0], c - P.at(-1)[2]) > .3) P.push([a, b + .025, c]) } last = q } return P }

const stoolAt = lay => [lay.end - 1.2, lay.side * STOOL.r]
const stoolWork = () => { const h = new Joinery(), H = STOOL.high, a = .21, b = .15, line = (p, q, w = .011) => h.beam('black', p, q, w); h.box('bone', [-a, H - .035, -b], [a, H, b]); for (const y of [H - .035, H]) { for (const z of [-b, b]) line([-a, y, z], [a, y, z]); for (const x of [-a, a]) line([x, y, -b], [x, y, b]) } for (const x of [-a, a]) for (const z of [-b, b]) { line([x, H - .035, z], [x, H, z]); line([x * .88, 0, z * .86], [x * .88, H - .03, z * .86], .024) } h.box('black', [-.095, H, .012], [.095, H + .009, .036]); for (let i = 0; i <= 20; i++) line([-.09 + .009 * i, H + .005, .012], [-.09 + .009 * i, H + .005, -.052], .0034); return h }
let stool = null; const stoolPart = () => stool ??= stoolWork().made('a stool with a comb')
const SITS = { hips: [0, STOOL.high + .13, -.05], lean: [5, 0], feet: [[.09, 0, .34, 5], [-.09, 0, .32, -5]], hands: [[.14, .66, .24], [-.14, .66, .24]] }
const LOOKS = looksLike('forest', () => ({ pose: SITS, size: high => hold(high / 1.6, .86, 1.12), measure: { face: face({ hair: 'long', hang: 1.0, seed: 5 }) }, thing: stoolPart, mane: { far: 2.4 } }))

const silent = (world, lay) => { const [x, , z] = lay.at(0); return { t: { tend() {} }, who: [], tend(_, now) { const { guest: g } = now, dark = world.now?.dark; if (dark && !world.now.ride) dark.clear = soft(72, 46, Math.hypot(g.x - x, g.z - z)); return {} } } }
export function combedIn(place, world) {
  const lay = layOf(place, world), sea = world.options.water, [mx, my, mz] = lay.at(0), [s, r] = stoolAt(lay), [x, y, z] = lay.at(s, r), away = lay.way(-1, 0), e = lay.side, P = laid(lay, [s, r], away + Math.PI, 1.02, [[s + .7, r + .5 * e], [s - .6, r + 1.1 * e], ...[[s - 6, r + .4 * e], [s - 14, e]].filter(q => q[0] > HEAD.r + 6), ...(s > HEAD.r + 8 ? [[HEAD.r + 5, .9 * e]] : []), [HEAD.r - 3, 1.5 * e]])
  const hers = stage => TELLERS.flatMap(({ side, m }, i) => { const [a, b, c] = besideEar(lay, side), turn = lay.way(0, -side); return [standingOn(stage, [[a, b, c, turn * DEG]], { person: personFor(`tells ${i}`, m, TELLS), name: `tells ${i}`, near: 9, middle: 28, far: 260, does: telling(world, lay, side) })] })
  return [
    { key: 'hairs', at: [mx, mz], y: my + sea, turn: 0, part: keeper('hairs', stage => [hairsOn(stage, world, rootsOf(lay, world)), hairsOn(stage, world, thicketOf(place, world), { name: 'thicket', stands: true }), headOfHair(stage, { at: lay.at, r: HEAD.r }), silent(world, lay)], world) },
    ...earsOf(lay, sea),
    { key: 'who tells her', at: [mx, mz], y: my + sea, turn: 0, part: keeper('who tells her', hers, world) },
    { key: 'stool', at: [x, z], y: y + sea, turn: away * DEG, part: stoolPart() },
    { ...staysAt(world, { key: 'forest', at: [x, z], y, facing: away, wide: .75, ...LOOKS() }), y: y + sea },
    { key: 'whose hair it is', at: [x, z], y: y + sea, turn: 0, part: keeper('whose hair it is', stage => [lineOfHair(stage, P, { seed: 9, wide: [.17, 1.2], many: 19, shows: () => !!(staysOf(world).forest || world.now.stayed) })], world) },
  ]
}
export function solidWood(place, world) { const lay = layOf(place, world), flat = (s, r, w) => { const [x, , z] = lay.at(s, r); return [x, z, w] }; return [flat(...stoolAt(lay), .22), ...TELLERS.flatMap(({ side }) => [flat(SPOT.s, side * SPOT.r, .28), ...Array.from({ length: 10 }, (_, i) => flat(EAR.s - .8 + .55 * i, side * (EAR.r + .75 + .17 * i), .36))])] }
