// The Hundred. In the hour of the ox, when the paper turns red, everything that was ever thrown away goes once through the valley, one behind the other: two lanterns on poles as high as a house, which nobody carries, a drum that beats itself, shoes, cups and kettles on a run, umbrellas in step, chests, clocks, a bath, a piano, then a woman in a dark kimono who has no end, and very far behind her somebody small who is late.
// There are ninety-nine. In the row is one gap, as long as one person, and it stays open.
// When the gap comes to him they all stand still for some seconds and look at him. Somebody is missing (counting.js).
// It comes towards whoever is on his way, from so far that one sees it as a chain first. If a light falls on one of them, a wave of clatter runs through the row, and a hundred things lie in the road. In the dark they get up again. If somebody stands in the way they stop, one behind the other, and it is very quiet. After a while they lose patience and go around him. Whoever steps into the gap goes with them, and nobody looks at him any more.
import { random } from './core.js'
import { cloth } from './visage.js'
import { Throng } from './throng.js'
import { glares, keeper } from './tenants.js'
import { GAIT, kindsSlowly } from './gaits.js'
import { hears, helps, looks, looms, seenAt, shows as cuts, writes } from './wake.js'
import { FILM, filmOf, GAITS, walking } from './films.js'
import { headed } from './slide.js'
import { lastBodies, lastOn, swinging } from './lastone.js'
import { HOUSED, housedBodies } from './housed.js'
import * as W from './wares.js'
import * as H from './household.js'

const TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, lerp = (a, b, t) => a + (b - a) * t, short = a => Math.atan2(Math.sin(a), Math.cos(a)), towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt)), near_ = (v, goal, most) => v + hold(goal - v, -most, most)

// #region order
// People go with them, too: five who dance and have nothing in their faces but eyes, two in ordinary coats whose legs are far too long, and at the end two with their houses on their backs.
const TALL = { high: 1.72, leg: 2.25, wear: 'coat', hat: 'cap' }, DANCE = { high: 1.52, wear: 'kimono', dye: { robe: 'ink', fold: 'foam' } }, PEOPLE = {
  dance: { film: () => filmOf(u => [DANCE, walking(u, { ...GAITS.dance, high: 1.52 })], { frames: 9, more: headed({ bare: 1, open: .95, hair: 'knot', brows: 0, seed: 9 }) }), stride: walking.stride({ ...GAITS.dance, high: 1.52 }) },
  tall: { film: () => filmOf(u => [TALL, walking(u, { ...GAITS.stride, leg: 2.25, step: 1.7, high: 1.72 })], { frames: 9, more: headed({ long: .85, blank: .55, open: .5, hair: 'cap', old: .6, seed: 27 }) }), stride: walking.stride({ ...GAITS.stride, leg: 2.25, step: 1.7, high: 1.72 }) },
}
// Who goes in it, in this order. many: how many of them there are, wide: how many go beside each other, room: how much of the way one row of them needs. The rest is for gaits.js: how large, which gait, how many legs and how long, how large the eye.
const pole = near => [{ shape: cloth('pole', (u, v) => { const a = -TAU * v, r = .030 - .008 * u; return [.36 + r * Math.sin(a), lerp(-2.7, 1.5, u), r * Math.cos(a)] }, 4, near ? 7 : 4, { closed: true }), limb: 70, dye: 2 }, { shape: cloth('arm', (u, v) => { const a = -TAU * v; return [lerp(.40, -.02, u), 1.44 + .018 * Math.cos(a), .018 * Math.sin(a)] }, 2, 4, { closed: true }), limb: 70, dye: 2 }, { shape: cloth('cord', (u, v) => { const a = -TAU * v; return [.006 * Math.sin(a), lerp(1.0, 1.45, u), .006 * Math.cos(a)] }, 1, 3, { closed: true }), limb: 70, dye: 2 }]
export const ORDER = () => [
  { key: 'pole', thing: W.lantern({ high: .86, wide: .56 }), size: 1.15, gait: 'drift', float: 2.5, eye: .50, eyeAt: .5, extra: pole, many: 2, wide: 2, room: 5.4, stride: 1.1 },
  { key: 'drum', thing: H.drum({ wide: 1.05, long: .9 }), size: 1.2, gait: 'waddle', legs: 2, long: .34, eye: 0, many: 1, wide: 1, room: 4.4 },
  { key: 'shoes', thing: W.sandals(), size: 1.6, gait: 'patter', many: 6, wide: 2, room: 1.0, stride: .20 },
  { key: 'cup', thing: W.cup(), size: 3, gait: 'waddle', legs: 2, long: .15, foot: .14, eye: .62, many: 6, wide: 3, room: .62 },
  { key: 'kettle', thing: W.kettle(), size: 1.7, gait: 'waddle', legs: 2, long: .20, foot: .19, eye: .42, eyeAt: .42, many: 4, wide: 2, room: .9 },
  { key: 'telephone', thing: W.telephone(), size: 1.7, gait: 'scuttle', legs: 4, long: .20, foot: .13, eye: 0, many: 3, wide: 3, room: .9 },
  { key: 'jar', thing: W.jar(), size: 1.05, gait: 'waddle', legs: 2, long: .26, foot: .26, eye: .40, many: 3, wide: 2, room: 1.0 },
  { key: 'umbrella', thing: W.umbrella({ open: .3, band: false }), size: 1.25, gait: 'hop', legs: 1, long: .001, foot: .30, eye: .34, eyeAt: .60, upright: true, many: 10, wide: 2, room: 1.05, stride: .62, float: .26 },
  { key: 'head', head: { ears: 2.5, hair: 'knot', old: .3, brows: .6 }, size: .36, gait: 'drift', float: 2.6, many: 8, wide: 3, room: .7, stride: .9, above: true },
  { key: 'chest', thing: W.chest(), size: 1, gait: 'scuttle', legs: 4, long: .30, foot: .28, eye: .34, eyeAt: .70, many: 3, wide: 1, room: 1.5 },
  { key: 'clock', thing: W.clock(), size: 1.5, gait: 'waddle', legs: 2, long: .34, foot: .28, many: 4, wide: 2, room: 1.1 },
  { key: 'suitcase', thing: H.suitcase(), size: 1.1, gait: 'waddle', legs: 2, long: .30, foot: .28, eye: .50, many: 4, wide: 2, room: 1.0 },
  { key: 'tall', film: 'tall', many: 2, wide: 1, room: 4.6 },
  { key: 'gap', many: 1, wide: 1, room: 1.7 },
  { key: 'broom', thing: H.broom(), size: 1.15, gait: 'hop', legs: 1, long: .001, foot: .26, many: 4, wide: 2, room: .9, stride: .55, float: .22 },
  { key: 'doll', thing: W.doll({ high: .5 }), size: 1.3, gait: 'hop', legs: 0, many: 5, wide: 3, room: .8, stride: .4, float: .16 },
  { key: 'dancer', film: 'dance', many: 5, wide: 1, room: 1.9 },
  { key: 'mask', thing: H.mask({ high: .5 }), size: 1.15, gait: 'drift', float: 1.25, many: 3, wide: 2, room: 1.0, wrong: [.007, .03], stride: 1.2 },
  { key: 'stove', thing: H.stove(), size: 1, gait: 'waddle', legs: 2, long: .30, foot: .32, eye: .40, eyeAt: .30, many: 2, wide: 1, room: 1.3 },
  { key: 'bucket', thing: H.bucket(), size: 1.35, gait: 'waddle', legs: 2, long: .24, foot: .24, eye: .42, eyeAt: .45, many: 4, wide: 2, room: .8 },
  { key: 'door', thing: H.paperdoor(), size: 1, gait: 'waddle', legs: 2, long: .30, foot: .30, many: 3, wide: 1, room: 1.2 },
  { key: 'desk', thing: H.desk(), size: 1.05, gait: 'scuttle', legs: 0, many: 3, wide: 1, room: 1.4 },
  { key: 'mirror', thing: H.mirror(), size: 1.7, gait: 'waddle', legs: 2, long: .26, foot: .24, eye: .5, eyeAt: .62, many: 3, wide: 2, room: .9 },
  { key: 'bath', thing: H.bath(), size: 1.15, gait: 'scuttle', legs: 4, long: .34, foot: .32, many: 1, wide: 1, room: 1.9 },
  { key: 'bicycle', thing: H.bicycle(), size: 1, gait: 'push', turn: -TAU / 4, many: 2, wide: 1, room: 2.4 },
  { key: 'sewing', thing: H.sewing(), size: 1, gait: 'scuttle', legs: 0, many: 1, wide: 1, room: 1.5 },
  { key: 'piano', thing: H.piano(), size: 1.1, gait: 'push', many: 1, wide: 1, room: 1.9 },
  { key: 'radio', thing: H.radio(), size: 1.5, gait: 'scuttle', legs: 4, long: .22, foot: .18, eye: .40, many: 2, wide: 2, room: 1.6 },
  { key: 'housed', film: 'housed', many: 2, wide: 1, room: 5.2 },
  { key: 'last', film: 'last', many: 1, wide: 1, room: 17 },
  { key: 'late', thing: W.cup({ seed: 5 }), size: 2.6, gait: 'waddle', legs: 2, long: .15, foot: .15, eye: .66, many: 1, wide: 1, room: 9 },
]
// So many meters is it long, and who stands where in it: [{ kind, lag, side, … }]. The gap has a place, too, and nobody in it.
export function rowOf(order, seed = 1) {
  const rng = random('parade ' + seed), out = []; let at = 0, gap = null, n = 0; const kinds = order.filter(k => k.key !== 'gap' && !k.film)
  for (const k of order) { if (k.key === 'gap') { gap = at + k.room / 2; at += k.room; continue } if (k.key === 'late') at += k.room; const beside = k.above ? at - 6 : at; for (let i = 0; i < k.many; i++) { const row = Math.floor(i / k.wide), col = i % k.wide, all = Math.min(k.wide, k.many - row * k.wide); out.push({ i: n++, kind: kinds.indexOf(k), k, lag: beside + (row + .5) * k.room + (all > 1 ? rng(-.16, .16) * k.room : 0), side: (all > 1 ? (col / (all - 1) - .5) * (k.above ? 2.6 : 1.45) : 0) + rng(-.09, .09), size: rng(.92, 1.1), luck: rng(), late: rng() }) } if (!k.above) at += Math.ceil(k.many / k.wide) * k.room } return { row: out, gap, long: at }
}
// #endregion

// #region line
// The way around the valley, as somebody walks it: at(s) gives [x, y, z, direction], and near(x, z) the place on it that is nearest.
export function roundOf(points) {
  const n = points.length, far = [0]; for (let i = 0; i < n; i++) far.push(far[i] + Math.hypot(points[(i + 1) % n][0] - points[i][0], points[(i + 1) % n][2] - points[i][2])); const long = far[n]
  const at = s => { const q = ((s % long) + long) % long; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (far[m] <= q) a = m; else b = m } const u = (q - far[a]) / (far[a + 1] - far[a] || 1), p = points[a], r = points[(a + 1) % n]; return [lerp(p[0], r[0], u), lerp(p[1], r[1], u), lerp(p[2], r[2], u), Math.atan2(r[0] - p[0], r[2] - p[2])] }
  return { long, at, near(x, z, from = null, reach = 0) { let best = 0, least = 1e9; for (let i = 0; i < n; i++) { if (from !== null && Math.abs(((far[i] - from + 1.5 * long) % long) - long / 2) > reach) continue; const [a, , b] = points[i], [c, , d] = points[(i + 1) % n], l2 = (c - a) ** 2 + (d - b) ** 2 || 1, u = hold(((x - a) * (c - a) + (z - b) * (d - b)) / l2), e = Math.hypot(a + u * (c - a) - x, b + u * (d - b) - z); if (e < least) { least = e; best = far[i] + u * Math.sqrt(l2) } } return { s: best, far: least } } }
}
// #endregion

// #region parade
// points: the ring, [[x, y, z], …]. from, to: between which hours it comes. ahead: so many meters before him it begins. pace: meters in a second. slow: how fast the clock of the night goes as long as they are on their way. mark: so many meters before him they are counted, halt: and so many seconds they wait there for whoever is missing.
export function paradeOn(stage, { points, made, from = 3.25, to = 4.4, ahead = 90, pace = 1.55, slow = .36, mark = 5.5, halt = 7, world = null, seed = 1 }) {
  const rng = random('the hundred ' + seed), { bodies, list } = made, order = made.order, { row, gap, long } = rowOf(order, seed), many = row.length, t = new Throng(stage, { name: 'parade', bodies, many, motion: GAIT, rows: 4, luck: Float32Array.from({ length: 4 * many }, () => rng()) }), rows = [0, 1, 2, 3].map(() => new Float32Array(4 * many)), round = roundOf(points)
  const who = row.map(w => ({ ...w, d: list[w.kind] ?? { way: -1, long: 0, wide: .3, high: 1.7 }, phase: w.luck, tip: 0, tv: 0, up: 0, slips: 0, shy: 0, yaw: 0, pitch: 0, open: 1, rests: 0, far: 1e9, seen: false, p: [0, 0, 0, 0] })), P = { on: false, day: null, q: 0, v: 0, s0: 0, dir: 1, down: false, wave: 0, at: 0, dark: 9, still: 0, over: 0, beat: 0, with: 0, halt: 0, waits: 0, asked: false }
  const begins = guest => { const near = round.near(guest.x, guest.z), a = round.at(near.s)[3], ahead_ = guest.look[0] * Math.sin(a) + guest.look[2] * Math.cos(a) >= 0 ? 1 : -1; Object.assign(P, { on: true, q: 0, v: 0, s0: near.s + ahead_ * ahead, dir: -ahead_, down: false, over: 0, dark: 9, with: 0, him: near.s, halt: 0, waits: 0, asked: false }); for (const w of who) Object.assign(w, { tip: 0, tv: 0, up: 1, slips: 0, shy: 0, rests: 0 }); last?.lay(P) }
  let shows = false, last = null; const people = Object.entries(made.films ?? {}).flatMap(([key, film]) => {
    if (key === 'last') { const w = who.find(q => q.k.film === key), her = lastOn(stage), back = long + 24, far = ahead + long + 90; let on = false, turn = 0; last = { lay(P) { her.lay(swinging(Array.from({ length: Math.ceil((back + far) / .8) + 1 }, (_, i) => round.at(P.s0 + P.dir * (.8 * i - back)).slice(0, 3)))) } }; return [{ t: her.t, tend: () => ({ on: on && shows, near: true }), put(dt, time, dark) { on = w.seen && P.on; if (!on) return; turn = towards(turn, hold(w.to / 1.43, -1, 1), dt, 1.5); if (w.far < 8 && Math.abs(turn) > .4) { looks(dark); cuts(dark, 'last', [w.p[0], w.p[1] + 1.55, w.p[2]], { r: .3 }) } her.put({ out: (P.q - w.lag - w.slips + back) * her.way.long / (.8 * Math.ceil((back + far) / .8)), turn, fall: soft(0, 1, w.tip), near: w.far < 24, sways: Math.sin(.7 * time) }) } }, { t: her.b, tend: () => ({ on: on && shows, near: true }), put() {} }] }
    const own = who.filter(w => w.k.film === key), n = own.length, two = [0, 1, 2, 3].slice(0, key === 'housed' ? 4 : 2).map(() => new Float32Array(4 * n)), crowd = new Throng(stage, key === 'housed' ? { name: 'housed in a row', bodies: housedBodies(4), many: n, motion: HOUSED, rows: 4, uniforms: { slides_: housedBodies(4)[0].slides } } : { name: key, bodies: film.bodies, uniforms: film.uniforms, many: n, motion: WALKING, rows: 2 }); let on = false
    return [{ t: crowd, tend: () => ({ on: on && shows, near: true }), put() { on = own.some(w => w.seen && P.on); if (!on) return; own.forEach((w, i) => { const [x, y, z, a] = w.p, tip = w.tip, home = key === 'housed' ? soft(0, .8, tip) : 0; two[0].set([x, z, a, y], 4 * i); two[1].set(key === 'housed' ? [w.phase, home, 1 - home, .10 * Math.sin(TAU * w.phase) * (1 - home)] : [w.phase, w.size, soft(0, 1, tip), w.luck], 4 * i); if (key === 'housed') { two[2].set([.6, w.yaw * .4, w.pitch, soft(.2, 1, tip)], 4 * i); two[3].set([w.size, w.yaw, 0, 0], 4 * i) } }); crowd.put(two, i => !own[i].seen ? -1 : own[i].far < 13 ? 0 : 1) } }]
  })
  return [{ t, who, P, gap, long, tend(_, { t: time, dt: passed, fresh, dark, guest, hour, says }) { const dt = hears(dark, guest.x, guest.z) ? 0 : passed;
    const h = ((hour % 24) + 24) % 24, day = Math.floor(hour / 24); if (!P.on) { if (h > from && h < to && P.day !== day && !fresh) { P.day = day; begins(guest) } else { dark.parade = null; dark.slow = 1; return { on: false } } } dark.slow = P.over || h > 5 || h < 3 ? 1 : slow
    // Where he is, measured in the row: gone[0]: how far he is along its way, gone[1]: how far beside it.
    const g = round.near(guest.x, guest.z, P.him, 60), qg = P.dir * (((g.s - P.s0 + 1.5 * round.long) % round.long) - round.long / 2); if (g.far < 40) P.him = g.s; const lamp = dark.lamp, shines = glares(lamp), inGap = Math.abs(P.q - gap - qg) < 1.1 && g.far < 1.1; P.with = inGap ? P.with + dt : Math.max(0, P.with - 2 * dt); if (P.with > .4) helps(dark, 1)
    // A light on one of them, and all of them are things.
    let lit = -1; if (shines || dark.flare > .1) for (const w of who) { if (!(w.far < 13)) continue; const [x, y, z] = w.p, on = dark.lit ? dark.lit(x, y + .3, z) : seenAt(x, y + .3, z, .3); if (on > .15 || dark.flare > .1) { lit = w.i; break } } P.dark = lit >= 0 ? 0 : P.dark + dt
    if (lit >= 0 && !P.down) { P.down = true; P.at = who[lit].lag; P.wave = 0; for (const w of who) w.rests = .3 + 2.6 * w.late * w.late;  says?.push(['clatter', ...who[lit].p.slice(0, 3)]) } if (P.down) { P.wave += 24 * dt; if (P.dark > 1.8 && !P.over) P.down = false }
    // He stands in the way: they stop. He goes on, or steps aside, and so do they.
    const front = who.reduce((s, w) => { const d = qg - (P.q - w.lag); return w.k.above ? s : d > 0 && d < s ? d : s }, 99), here_ = g.far < .85 && guest.speed < .5 && P.with < .2 && front < 2.1; P.still = here_ ? P.still + dt : 0; const stands = here_ && P.still < 13, open = P.q - gap - qg + mark; if (!P.asked && open >= 0) { P.asked = true; if (open < 3 && g.far < 30 && !P.down && P.with < .2) { P.halt = halt; writes(dark, 'hush', [guest.x, guest.y + .4, guest.z], { loud: .6, long: 2.4 }) } } if (P.halt > 0) { const comes = dark.counting ?? 1; if (comes < .96 && P.waits < 26 && P.with < .8) P.waits += dt; else P.halt -= dt; if (P.with > .8) P.halt = Math.min(P.halt, .2); looms(dark, 1) } P.v = near_(P.v, P.down || stands || P.over || P.halt > 0 ? 0 : pace, (P.down ? 9 : 2.6) * dt); P.q += P.v * dt; if (P.still > .6 && P.still - dt <= .6) { writes(dark, 'hush', [guest.x, guest.y + .4, guest.z], { loud: .5, long: 2 }) } if (P.still > .3) looms(dark, .7)
    // At the end of the hour the light comes back, and they lie where they are. When nobody looks any more, they are gone.
    if (!P.over && (h > 5.05 && h < 12 || P.q > qg + long + 70)) { P.over = 1e-3; if (h > 5.05) { P.down = true; P.at = P.q - qg; P.wave = 0 } } if (P.over) { P.over += dt; if (P.over > 14 && who.every(w => w.far > 34 || seenAt(w.p[0], w.p[1], w.p[2], 1) <= 0)) { P.on = false; dark.parade = null; return { on: false } } }
    let seen = false, watch = 0; for (const w of who) {
      const { k, d } = w, i = w.i, q = P.q - w.lag, wants = P.down && Math.abs(w.lag - P.at) < P.wave; if (!wants && !P.down && w.rests > 0) w.rests -= dt * (P.dark > 1.8 ? 1 : 0); const falls = wants || w.rests > 0 && w.tip > .02 && !fresh
      if (falls) { w.up = towards(w.up, 0, dt, 11); w.tv += (5 + 16 * w.tip) * dt; w.tip += w.tv * dt; if (w.tip > 1) { w.tip = 1; w.tv = w.tv > .8 ? -.28 * w.tv : 0 } } else { w.tv = 0; w.tip = Math.max(0, w.tip - 1.5 * dt); if (w.tip < .35) w.up = towards(w.up, 1, dt, 5) }
      // Whoever has got up late runs after the others.
      const free = !falls && w.tip < .1, go = P.v * (free ? 1 : 0); if (free && w.slips > 0) w.slips = Math.max(0, w.slips - 1.6 * dt); if (!free && P.v > 0) w.slips += P.v * dt; const s = q - w.slips, ds = go * dt + (free && w.slips > 0 ? 1.6 * dt : 0), step = k.film ? k.film === 'housed' ? .46 : PEOPLE[k.film]?.stride ?? 1 : k.gait === 'hop' || k.gait === 'drift' ? k.stride ?? .6 : 2 * (d.long ? .42 * d.long : .16) / .6; w.phase += ds / (k.stride && k.gait !== 'patter' ? k.stride : step)
      const [x, y, z, a] = round.at(P.s0 + P.dir * s), turn = a + (P.dir < 0 ? Math.PI : 0), c = Math.cos(turn), e = Math.sin(turn); let side = w.side + w.shy, px = x + side * c, pz = z - side * e; const dx = guest.x - px, dz = guest.z - pz, far = Math.hypot(dx, dz)
      // Nobody runs into him. They make a bow around him, as water does around a stone.
      const beside = dx * c - dz * e, aside = far < 1.25 && P.with < .2 && !falls ? Math.sign(-beside || 1) * (1.25 - far) : 0; w.shy = towards(w.shy, hold(w.shy + aside, -1.1, 1.1) * (far < 2.4 ? 1 : 0), dt, 4); px = x + side * c; pz = z - side * e; w.p = [px, y, pz, turn]; w.far = far; w.seen = far < 190; if (!w.seen) continue; seen = true
      const sees = P.with < .2 && (far < 9 || P.halt > 0 && far < 70) && w.up > .8, at = short(Math.atan2(dx, dz) - turn - (k.turn ?? 0)); w.yaw = towards(w.yaw, sees ? hold(at, -.75, .75) : .3 * Math.sin(.7 * time + 9 * w.luck), dt, 6); w.pitch = towards(w.pitch, sees ? hold(-Math.atan2(guest.y - y - .5, far), -.5, .5) : 0, dt, 6); w.to = sees ? at : 0; w.open = Math.sin(1.1 * time + 20 * w.luck) > .97 ? .05 : sees ? 1 : .62; if (sees && Math.abs(at) < 1.2) watch++
      const wide = d.wide * (w.luck < .5 ? -1 : 1), jump = k.above ? k.float + 1.1 * w.late + (w.up < .99 ? 0 : .25 * Math.sin(.8 * time + 9 * w.luck)) : k.float ?? 0, lies = k.above || k.gait === 'drift' ? w.tip * .9 : w.tip; rows[0].set([px, pz, turn + (k.turn ?? 0), y], 4 * i); rows[1].set([w.phase, d.way, lies, w.size], 4 * i); rows[2].set([w.open * w.up, w.yaw, w.pitch, w.up], 4 * i); rows[3].set([wide, d.long, k.gait === 'patter' ? .16 : .42 * d.long, jump], 4 * i)
    }
    // The drum beats, as long as it goes.
    P.beat -= dt * (P.v > .5 ? 1 : 0); const drum = who.find(w => w.k.key === 'drum'); if (P.beat <= 0 && drum && P.v > .5) { P.beat = 1.32; if (drum.far < 60) writes(dark, 'drum', [drum.p[0], drum.p[1] + 1.6, drum.p[2]], { loud: soft(60, 8, drum.far), long: .7 }); says?.push(['drum', ...drum.p.slice(0, 3)]) }
    looks(dark, Math.min(8, watch)); const head = round.at(P.s0 + P.dir * P.q), next = who.reduce((a, w) => w.far < a.far ? w : a, who[0]); dark.parade = { at: head.slice(0, 3), near: next.p.slice(0, 3), pace: P.v / pace, s: hold(P.q / (long + 150)), long, gap: round.at(P.s0 + P.dir * (P.q - gap)).slice(0, 3), down: P.down, with: P.with > .4, many: who.length, gone: who.reduce((n, w) => n + (P.q - w.lag > qg - mark ? 1 : 0), 0) + (P.with > .4 ? 1 : 0), mark: round.at(P.s0 + P.dir * (qg - mark)).slice(0, 3), halt: P.halt > 0, stops: P.still > 1.5, soon: open / pace, keeps: P.with > .4 ? Math.max(.3, P.v + .9 * (P.q - gap - qg)) : null }
    people.forEach(p => p.put(dt, time, dark)); shows = seen; if (!seen) return { on: false }; t.put(rows, i => !who[i].seen || who[i].k.film ? -1 : 2 * who[i].kind + (who[i].far < 13 ? 0 : 1)); return { near: true }
  } }, ...people]
}
// The people of the row: a crowd for each film, which goes where the row says.
const WALKING = `${FILM}
Body live(){Body b=Body(vec3(rowA.x,rowA.w,rowA.y),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=rowB.y;b.beat=rowB.x;b.show=step(.01,b.size);face(b,vec3(sin(rowA.z),0.,cos(rowA.z)),vec3(0.,1.,0.));b.pose=rowB.z;return b;}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){filmed(p,n,b.beat,10.);float d=b.pose;p=vec3(p.x*(1.+.35*d),p.y*(1.-.95*d),p.z*(1.+.35*d));}`          // whatever falls when a light comes is only their clothes
// All bodies of the parade, made once, in small steps.
let bodies = null; export function* hundredSlowly() { if (!bodies) { const order = ORDER(); yield; bodies = { ...yield* kindsSlowly(order.filter(k => k.key !== 'gap' && !k.film)), order, films: {} }; for (const [k, p] of Object.entries(PEOPLE)) { yield; bodies.films[k] = p.film() } yield; housedBodies(4); bodies.films.housed = {}; yield; lastBodies(); bodies.films.last = {} } return bodies }
export const hundred = () => { const g = hundredSlowly(); let r = g.next(); while (!r.done) r = g.next(); return r.value }
export const parade = (points, { made = hundred(), ...how } = {}) => { return keeper('parade', stage => paradeOn(stage, { points, made, ...how }), how.world) }
// #endregion
