// The hunter of the moor. It is long and low, its knees stand higher than its back, and its tail is longer than all the rest. At the end of the tail there is a tuft of feather grass, just like the backs of the herd.
// So it lies in the grass, puts the tuft on its back, and comes nearer. Whoever counts the herd at dusk finds one too many, and while they walk, that one stands on a single leg.
// It lives where the wind goes to, because there nobody smells it, and tries its luck when they sleep. The heads come up on its side, one after the other, and go down again. Mostly it goes hungry.
// Where it is and whether it gets somebody follows from the time, so nobody has to remember anything, and whoever clears away afterwards (remains.js) knows where somebody lies, and since when. Only what it thinks of a visitor is its own affair.
import { random } from './core.js'
import { orb, tube, turned } from './shapes.js'
import { bodyOf } from './throng.js'
import { SLEEPS, straw, tuft } from './herd.js'
import { hold, lerp, soft, TAU } from './earth.js'
import { breathOf } from './breath.js'

const towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt)), steps = (v, goal, most) => v + hold(goal - v, -most, most), short = a => Math.atan2(Math.sin(a), Math.cos(a)), wrap = (a, n) => ((a % n) + n) % n

// #region hunt
// One hunt, in seconds: it comes to its place, lies down, creeps nearer five times with four breaks, waits until the heads are down again, and leaps. Then it looks after them, and goes around in the dusk until it tries again. All distances in meters from the one whom it wants.
export const HUNT = { every: 150, lies: 22, creeps: 28, waits: 70, leaps: 81, lands: 82.1, looks: 86, goes: 95, far: 25, near: 6.2, luck: .2, eats: 65, lie: 1500 }
const { every: EVERY, lies, creeps, waits, leaps, lands, looks, goes, far, near } = HUNT, MOVE = (waits - creeps - 4 * 3.4) / 5, ROUND = MOVE + 3.4
// How far is it from him, q seconds after the hunt has begun?
const distance = q => q < creeps ? far : q < waits ? (k => far - (far - near) * (k + soft(0, MOVE, q - creeps - k * ROUND)) / 5)(Math.min(4, Math.floor((q - creeps) / ROUND))) : near
export const awake = hour => hour >= SLEEPS.from || hour < SLEEPS.until
// #endregion

// #region hunts
// The hunts of a world. herd: grassbacks(world). near(x, z, reach): everything solid around a point. wind: in which direction the wind goes, as an angle. It hunts while the herd sleeps (Evening in herd.js), one hunt after the other.
//   goal(t, up, off) where it wants to be, and what it does there: { x, z, turn, does, p, q }. up: is it the hour for it? off: a set of hunts that somebody has spoiled. Then it goes around them until the next one
//   prize(night, k)  the hunt number k of a night: whom it wants, where he lies, from which side it comes, and whether it gets him
//   kills(t)         whoever lies somewhere now: [{ key, who, at, turn, since }], since: seconds after the leap
export function hunts(world, herd, { near: solid = () => [], seed = 1, wind = Math.PI / 2 } = {}) {
  const { naps, round, evening } = herd, height = (x, z) => world.tables.height.at(x, z), spot = { x: 0, z: 0, turn: 0, up: 0, still: 0 }, all = herd.herd, dry = (world.options.water ?? 0) + .3, mids = naps.map(([a, b]) => (a + b) / 2), beds = mids.map(q => herd.middleAt(q)), key = world.region(beds[0][0], beds[0][2])
  // Whom could it get at this place? Somebody at the edge, with nobody else and nothing solid between the two, and from the side to which the wind goes, or not far from it.
  const chances = mids.map(mid => {
    const at = all.map(m => { herd.where(m, mid, spot); return [spot.x, spot.z, spot.turn] }), good = []
    at.forEach(([x, z, turn], i) => { if (i === herd.bell || all[i].size < .7) return; let best = null
      for (let q = -4; q <= 4; q++) {
        const angle = wind + .16 * q, dx = Math.sin(angle), dz = Math.cos(angle), y = height(x, z); let price = .5 * Math.abs(q); at.forEach(([p, r], j) => { if (j === i) return; const ahead = (p - x) * dx + (r - z) * dz, side = Math.abs((p - x) * dz - (r - z) * dx); if (ahead > -.5 && side < 2.4) price += 3 * (2.4 - side); price += Math.max(0, near + 1 - Math.hypot(p - x - dx * near, r - z - dz * near)) })
        for (let d = 1; d <= far + 2; d += 1.5) { const p = x + dx * d, r = z + dz * d, h = height(p, r); price += (h < dry ? 9 : 0) + .25 * Math.max(0, Math.abs(h - y) - .3 * d) + 5 * solid(p, r, .5).length + (world.region(p, r) !== key ? 1.5 : 0) } if (!best || price < best.price) best = { who: i, at: [x, z], turn, angle, price }
      } good.push(best) })
    return good.sort((p, q) => p.price - q.price).slice(0, 5)
  })
  // Where it goes while it does not hunt: about thirty meters away from them, on the side to which the wind goes, and nearer where the moor ends. smoothed: nobody walks in a zigzag.
  const spotNear = ([x, y, z], angle) => { let best = null, least = 1e9; for (let r = 30; r >= 17; r -= 1.5) for (const da of [0, .12, -.12]) { const p = x + r * Math.sin(angle + da), q = z + r * Math.cos(angle + da), h = height(p, q), price = .12 * (30 - r) + 2 * Math.abs(da) + (h < dry ? 20 : 0) + .5 * Math.max(0, Math.abs(h - y) - 4) + (world.region(p, q) !== key ? 6 : 0) + 4 * solid(p, q, .8).length; if (price < least) { least = price; best = [p - x, q - z] } } return best }
  const smoothed = (list, closed) => { const n = list.length, at = (l, k) => l[closed ? (k + n) % n : hold(k, 0, n - 1)]; for (let pass = 0; pass < 4; pass++) { const was = list.map(p => [...p]); list.forEach((p, k) => { const a = at(was, k - 1), b = at(was, k + 1); p[0] = (a[0] + 2 * p[0] + b[0]) / 4; p[1] = (a[1] + 2 * p[1] + b[1]) / 4 }) } return list }
  const TICK = 3, n = Math.ceil(round / TICK), beside = smoothed(Array.from({ length: n }, (_, k) => { const u = TAU * k / n; return spotNear(herd.middleAt(k * TICK), wind + .4 * Math.sin(3 * u + 1) + .2 * Math.sin(7 * u)) }), true), SIDE = 1.5, around = beds.map(b => smoothed(Array.from({ length: 25 }, (_, k) => spotNear(b, wind + SIDE * (k / 12 - 1))), false))
  const between = (list, q) => { const i = Math.floor(q), f = q - i, a = list[i % list.length], b = list[(i + 1) % list.length]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)] }
  const follows = t => { const [a, b] = between(beside, wrap(evening.of(t), round) / round * n), [x, , z] = herd.middle(t); return [x + a, z + b] }, prowls = (nap, angle) => { const [a, b] = between(around[nap], hold(((angle - wind) / SIDE + 1) * 12, 0, 23.999)), [x, , z] = beds[nap]; return [x + a, z + b] }

  // Every hunt has a number. Whoever has eaten sleeps through the next two.
  const kept = new Map(), lucky = (night, k) => k >= 0 && random(`hunt ${seed} ${night.n} ${k}`)() < HUNT.luck, full = (night, k) => lucky(night, k - 1) || lucky(night, k - 2)
  const prize = (night, k) => { const id = `${night.n} ${night.nap} ${k}`; if (!kept.has(id)) { const list = chances[night.nap], pick = list[Math.floor(random(`whom ${seed} ${id}`)(0, Math.min(3, list.length)))]; if (kept.size > 60) kept.clear(); kept.set(id, { key: id, k, ...pick, full: full(night, k), won: lucky(night, k) && !full(night, k) }) } return kept.get(id) }

  const out = { x: 0, z: 0, turn: 0, does: 'sleeps', p: null, q: 0 }, put = ([x, z], turn, does, p = null, q = 0) => Object.assign(out, { x, z, turn, does, p, q }), going = (at, soon, turn) => Math.hypot(soon[0] - at[0], soon[1] - at[1]) > .1 ? Math.atan2(soon[0] - at[0], soon[1] - at[1]) : turn
  function goal(t, up = true, off = null) {
    const { night } = evening; if (!up || !night || night.until !== null) return put(home, home[2], 'sleeps'); if (t < night.since) { const at = follows(t); return put(at, going(at, follows(t + 1), wind + Math.PI), 'follows') }          // they are still on their way to bed
    const k = Math.floor((t - night.since) / EVERY), q = t - night.since - k * EVERY, p = prize(night, k), [x, z] = p.at, dx = Math.sin(p.angle), dz = Math.cos(p.angle), from = d => [x + dx * d, z + dz * d], to = p.angle + Math.PI
    if (p.full) return put(home, home[2], 'sleeps', p, q); if (p.won && !off?.has(p.key) && q > lands) return q < leaps + HUNT.eats ? put(from(.95), to, 'eats', p, q) : put(home, home[2], 'sleeps', p, q)
    if (q < goes && !off?.has(p.key)) {
      if (q < lies) return put(from(far), to, 'comes', p, q); if (q < creeps) return put(from(far), to, 'lies', p, q); if (q < waits) return put(from(distance(q)), to, 'creeps', p, q); if (q < leaps) return put(from(near), to, 'waits', p, q)
      if (q < lands) { const u = (q - leaps) / (lands - leaps); return put(from(lerp(near, p.won ? .95 : -.4, u * (.35 + .65 * u))), to, 'leaps', p, q) } return q < looks ? put(from(lerp(-.4, -4.2, 1 - (1 - (q - lands) / (looks - lands)) ** 3)), to, 'slides', p, q) : put(from(-4.2), to, 'looks', p, q)
    }
    // Around them, to one side and to the other, and at last to where the next hunt begins.
    const next = prize(night, k + 1), at = s => { const u = hold((s - goes) / (EVERY - goes)); return prowls(night.nap, lerp(p.angle, next.angle, u) + 1.05 * Math.sin(TAU * u) * (k % 2 ? 1 : -1)) }, here = at(q); return put(here, going(here, at(q + 1), to), 'prowls', p, q)
  }
  const kills = t => { const { night } = evening, list = []; if (night) for (let k = Math.floor((t - night.since - lands) / EVERY); k >= 0; k--) { const begins = night.since + k * EVERY, since = t - begins - lands; if (since > HUNT.lie) break; const p = prize(night, k); if (p.won && (night.until === null || begins + lands < night.until)) list.push({ key: p.key, who: p.who, at: p.at, turn: p.turn, since }) } return list }

  // Where it sleeps by day: beside a rock, far from the way of the herd, and not so far from a way of ours that nobody would ever see it.
  const home = (() => {
    const { middle: [cx, cz], radius } = world.places.find(p => p.key === key), ours = world.ways.flatMap(w => w.points.filter((_, i) => i % 3 === 0)).filter(p => Math.hypot(p[0] - cx, p[2] - cz) < radius + 20), theirs = herd.way.points.filter((_, i) => i % 6 === 0); let best = [cx, cz, 0], least = 1e9
    for (let j = -14; j <= 14; j++) for (let i = -14; i <= 14; i++) {
      const x = cx + i * 3.6, z = cz + j * 3.6, y = height(x, z); if (Math.hypot(x - cx, z - cz) > radius - 6 || y < dry + .3 || world.region(x, z) !== key || solid(x, z, 1.2).length) continue; let rough = 0; for (let a = 0; a < TAU; a += .8) rough = Math.max(rough, Math.abs(height(x + 1.6 * Math.sin(a), z + 1.6 * Math.cos(a)) - y)); const by = Math.min(...solid(x, z, 4).map(s => Math.hypot(s[0] - x, s[1] - z) - s[2]), 4), way = Math.min(99, ...ours.map(p => Math.hypot(p[0] - x, p[2] - z))), herdway = Math.min(...theirs.map(p => Math.hypot(p[0] - x, p[1] - z)))
      const price = 2 * rough + 1.2 * Math.max(0, by - 1.5) + 1.5 * Math.max(0, 9 - way) + .5 * Math.max(0, way - 17) + .8 * Math.max(0, 15 - herdway); if (price < least) { least = price; best = [x, z] }
    } return [...best.slice(0, 2), random('bed' + seed)(TAU)]
  })()
  return { goal, prize, kills, follows, home, chances, wind, region: key }
}
// #endregion

// #region stalker
// The hunter as numbers, for the card. tend() writes its three rows, and says what the herd can notice of it: { x, z, stirs, seen, leapt, from, who, won }.
// stirs: how much it gives itself away now, from 0 to 1. seen: how much they see it as it is, without the tuft. leapt: seconds since its last leap, or null.
export function stalker(world, herd, { near: solid, seed = 1, wind = Math.atan2(...breathOf(world).wind.to) } = {}) {
  const plan = hunts(world, herd, { near: solid, seed, wind }), rows = [0, 1, 2].map(() => new Float32Array(4)), size = 1.18, spoiled = new Set()
  const s = { x: 0, z: 0, gx: 0, gz: 0, ox: 0, oz: 0, bx: 0, bz: 0, turn: 0, low: 0, tail: 0, eyes: 0, stretch: 0, phase: 0, step: 0, curve: 0, look: 0, neck: 0, v: 0, alarm: 0, does: 'sleeps', size }, says = { x: 0, z: 0, stirs: 0, seen: 0, leapt: null, from: null, who: -1, won: false }
  // What it looks like while it does something: how high it stands, where the tail is (0 behind it, 1 with the tuft on its back, 2 high up), how high the head is, and how wide its eyes are open.
  const LOOKS = { sleeps: [0, 1, 0, 0], comes: [.32, 1, .2, .7], lies: [.05, 1, .1, .8], creeps: [.10, 1, .12, .9], waits: [.03, 1, .05, 1], leaps: [.5, 0, .5, 1], slides: [.3, 0, .4, 1], looks: [1, 0, 1, 1], follows: [.45, 2, .3, .7], prowls: [.5, .15, .35, .8], eats: [.18, 0, .1, .5] }
  function tend({ t, dt, fresh, guest = null, hour = 19 }) {
    const g = plan.goal(t, awake(hour), spoiled), { p, q, does } = g, jump = Math.hypot(g.x - s.gx, g.z - s.gz); if (fresh) { s.ox = s.oz = s.alarm = 0; s.x = g.x; s.z = g.z; s.turn = g.turn } else if (jump > .6 + 11 * dt) { s.ox += s.gx - g.x; s.oz += s.gz - g.z } s.gx = g.x; s.gz = g.z; s.does = does; const asleep = does === 'sleeps'
    // A visitor who walks is something to go away from, and whoever stands still for a while is a stone. Whoever comes between the two has spoiled the hunt.
    const e = guest ? guest.far(s.x, s.z) : 1e6, bold = asleep ? 4.5 : 13; if (guest && (e < bold && guest.speed > .7 || e < .55 * bold && guest.still < 7)) s.alarm = Math.min(1, s.alarm + 4 * dt); else s.alarm = Math.max(0, s.alarm - .11 * dt); if (p && s.alarm > .5 && ['comes', 'lies', 'creeps', 'waits'].includes(does)) { spoiled.add(p.key); if (spoiled.size > 40) spoiled.delete(spoiled.values().next().value) }
    const room = 19 * s.alarm, wx = g.x + s.ox, wz = g.z + s.oz; let ax = 0, az = 0, go = 2.6; if (guest && s.alarm > .05 && Math.hypot(wx - guest.x, wz - guest.z) < room) { const ex = wx - guest.x, ez = wz - guest.z, l = Math.hypot(ex, ez) || 1e-3; ax = s.ox + ex / l * (room - l); az = s.oz + ez / l * (room - l); go = 6.5 } else if (s.alarm > .3) { ax = s.ox; az = s.oz }
    const px = ax - s.ox, pz = az - s.oz, l = Math.hypot(px, pz) || 1, off = Math.min(go * dt, l); s.ox += px / l * off; s.oz += pz / l * off; let nx = g.x + s.ox, nz = g.z + s.oz
    // Around every rock, and never through it: it makes room before it is there.
    let bx = 0, bz = 0; for (const [a, b, r] of solid?.(nx, nz, 1.1) ?? []) { const d = Math.hypot(nx - a, nz - b) || 1e-3, over = (r + .45) * soft(r + 1.1, r + .2, d); bx += (nx - a) / d * over; bz += (nz - b) / d * over } s.bx = fresh ? bx : steps(s.bx, bx, 2.4 * dt); s.bz = fresh ? bz : steps(s.bz, bz, 2.4 * dt); nx += s.bx; nz += s.bz
    const vx = dt > 0 && !fresh ? (nx - s.x) / dt : 0, vz = dt > 0 && !fresh ? (nz - s.z) / dt : 0, v = s.v = Math.hypot(vx, vz); s.x = nx; s.z = nz; const runs = soft(3, 6, v)
    const course = v > .3 ? Math.atan2(vx, vz) : g.turn, was = s.turn; if (!fresh) s.turn += short(course - s.turn) * (1 - Math.exp(-(v > .3 ? 4 + 5 * runs : 1.6) * dt)); const bend = dt > 0 && !fresh ? hold(short(s.turn - was) / dt * .35, -.7, .7) : 0
    // Where it looks: at the one whom it wants, at a visitor who is near, or after those who have run away.
    const [low, tail, neck, eyes] = LOOKS[does], at = guest && e < 24 && (guest.still < 20 || asleep && e < 9) ? [guest.x, guest.z] : asleep ? null : p && !['looks', 'prowls'].includes(does) ? p.at : herd.middle(t).filter((_, i) => i !== 1), side = at ? hold(short(Math.atan2(at[0] - s.x, at[1] - s.z) - s.turn), -1.3, 1.3) : 0, met = asleep && e < 9 ? 1 : 0
    const to = (key, goal, rate) => { s[key] = fresh ? goal : towards(s[key], goal, dt, rate) }, flees = s.alarm > .3 && v > .5; to('low', flees ? .42 : Math.max(low, asleep && v > .5 ? .45 : 0), does === 'leaps' ? 14 : 3.2); to('neck', flees ? .2 : met ? .55 : neck, 4); to('look', side, does === 'looks' ? 1.4 : 3); to('eyes', Math.max(met, asleep && v < .5 ? 0 : eyes), 3); to('stretch', runs, 9); to('step', soft(.08, .7, v), 8); to('curve', asleep && v < .4 && s.alarm < .3 ? 1 : bend, asleep ? 1.1 : 5)
    s.tail = fresh ? tail : steps(s.tail, flees ? 0 : tail, (does === 'leaps' || flees ? 5 : .75) * dt); s.phase = (s.phase + v * dt / (lerp(1.3, 3.1, s.stretch) * size)) % 1
    rows[0].set([s.x, s.z, s.turn, s.low]); rows[1].set([s.phase, s.step, s.look, s.neck]); rows[2].set([s.curve, s.tail, s.eyes * (guest && Math.sin(.9 * t) > .985 ? 0 : 1), s.stretch])
    const good = !!p && !p.full && !spoiled.has(p.key); says.x = s.x; says.z = s.z; says.stirs = asleep ? 0 : soft(.1, .6, v) * soft(1.6, 1, s.tail) * soft(.35, 0, s.alarm - .6); says.seen = asleep ? 0 : soft(.8, .3, s.tail); says.leapt = good && q > leaps && q < goes + 12 ? q - leaps : null; says.from = p?.at ?? null; says.who = good && q > leaps - .4 && q < goes ? p.who : -1; says.won = !!p?.won
    return { rowA: rows[0], rowB: rows[1], rowC: rows[2], herd: says }
  }
  return { key: 'stalker', of: plan.region, bodies: stalkerBodies(), many: 1, motion: STALKER, rows: 3, luck: null, plan, state: s, tend, spoiled, kills: t => plan.kills(t).filter(k => !spoiled.has(k.key)) }
}
// #endregion

// ---------------------------------------------------------------- its body

// #region body
// Along the body, z goes from the hips at -1 to the shoulders at .9. limb: 1 to 4 legs, 5 head, 6 tail, 7 tuft, 8 the grass on its back, 9 the back itself, 10 neck, 11 ears.
const PAINTS = [{ tint: 'ink', shade: 'ink', fade: 'stain', marks: 'skin', tone: 'strokes' }, { tint: 'straw', shade: 'stain', fade: 'foam', marks: 'plain', tone: 'white' }, { tint: 'stain', shade: 'ink', fade: 'slate', marks: 'bark', tone: 'black' }, { tint: 'ink', shade: 'ink', fade: 'ink', marks: 'plain', glow: [0, 1], lit: true }]
// Long blades that lie along the back, all with their tips behind them.
const mane = (n, seed) => { const rng = random('mane' + seed), out = []; for (let i = 0; i < n; i++) { const u = (i + .5) / n, z = lerp(.95, -1.0, u), side = rng(-1, 1), x = .20 * side, y = .16 * (1 - .5 * side * side), long = rng(.5, .85), w = rng(.018, .034), rise = rng(.10, .26), at = (q, k) => [x + .14 * side * q + w * k, y + rise * Math.sin(2.2 * q), z - long * q]; out.push([at(0, -1), at(0, 1), at(.55, 1)], [at(0, -1), at(.55, 1), at(.55, -1)], [at(.55, -1), at(.55, 1), at(1, 0)]) } return { triangles: out, along: ([, , z]) => hold(.5 - z / 2.4) } }
export const stalkerBodies = () => [[14, 13, 7, 8, 46, 30], [8, 8, 4, 5, 24, 14], [5, 5, 3, 3, 10, 0]].map(([sides, rings, around, long, blades, back]) => bodyOf([
  { shape: tube([[0, .02, -1.12], [0, .05, -.95], [0, .03, -.5], [0, .0, 0], [0, .04, .5], [0, .07, .80], [0, .07, 1.0]], u => .055 + .20 * Math.sin(Math.PI * hold(u * .98 + .02)) ** .7 * (1 - .28 * Math.exp(-(((u - .46) / .13) ** 2)))).sides(sides).steps(rings), size: [1.08, .74, 1], limb: 9, dye: 0 },
  ...back ? [{ shape: mane(back, 1), limb: 8, dye: 1 }] : [],
  ...[[.19, .06, .78], [-.19, .06, .78], [.18, .04, -.86], [-.18, .04, -.86]].map((hip, i) => ({ shape: straw(.074, .026, around, long), limb: 1 + i, hip, dye: 2 })),
  // The head is a long wedge, and on each side of it a line of light: that is where it sees.
  { shape: turned([[0, -.10], [.115, -.04], [.135, .10], [.10, .34], [.055, .56], [0, .66]]).sides(sides).steps(rings), size: [1.05, 1, .62], tilt: 90, at: [0, .02, .02], limb: 5, dye: 0 },
  { shape: { triangles: [1, -1].flatMap(k => { const p = [[.143, .035, .06], [.150, .055, .20], [.124, .050, .36], [.080, .030, .50], [.124, .028, .36], [.150, .020, .20]].map(([x, y, z]) => [x * k, y, z]); return [[p[0], p[1], p[5]], [p[1], p[2], p[4]], [p[1], p[4], p[5]], [p[2], p[3], p[4]]] }), along: ([, , z]) => hold(z / .5) }, limb: 5, dye: 3 },
  { shape: straw(.150, .088, around, long), limb: 10, dye: 0 },
  // Its ears are two more blades. They lie back while it creeps, and stand up when it listens.
  ...[1, -1].map(k => ({ shape: { triangles: [[[-.035, 0, 0], [.035, 0, 0], [.055, .20, .02]], [[-.035, 0, 0], [.055, .20, .02], [-.045, .20, .02]], [[-.045, .20, .02], [.055, .20, .02], [0, .52, -.03]]], along: ([, y]) => y / .52 }, limb: 11, hip: [.075 * k, .055, -.02], dye: 2 })),
  { shape: straw(.052, .024, Math.max(3, around - 1), 2 * long), limb: 6, dye: 0 },
  { shape: tuft(blades, 1), limb: 7, dye: 1 },
], PAINTS))
// #endregion

// #region motion
// The card bends it. rowA: where it is, where it looks to, how high it stands. rowB: the phase and the length of its steps, where the head turns, how high it is. rowC: how much the back is curved, where the tail is, how far the eyes are open, and how far it stretches in a leap.
export const STALKER = `
const float LEGS=1.38,BIG=1.18;
Body live(){
  Body b=Body(vec3(0.),vec3(1.,0.,0.),vec3(0.,1.,0.),vec3(0.,0.,1.),1.,0.,1.,0.,0.,0.);b.size=BIG;vec2 f=vec2(sin(rowA.z),cos(rowA.z));float g=land(rowA.xy),slope=(land(rowA.xy+f*.9)-land(rowA.xy-f*.9))/1.8;
  b.at=vec3(rowA.x,g+BIG*(mix(.15,.70,rowA.w)+.035*sin(rowB.x*12.566)*rowB.y*(1.-rowC.w)+.13*(1.-cos(rowB.x*6.283-5.0))*rowB.y*rowC.w+.006*sin(time*1.1)),rowA.y);face(b,vec3(f.x,slope,f.y),vec3(0.,1.,0.));b.pose=rowA.w;b.glow=rowC.z;return b;
}
// A leg: a thigh, a knee and a shin, straight between them, and round only at the knee.
void leg_(inout vec3 p,inout vec3 n,vec3 a,vec3 k,vec3 d){
  float u=p.y,w=clamp((u-.39)/.22,0.,1.),v=1.-w,thick=mix(1.95,.86,smoothstep(.02,.44,u))+.42*exp(-150.*(u-.5)*(u-.5))+.75*exp(-70.*(u-1.)*(u-1.));vec3 e=mix(a,k,.78),f=mix(k,d,.22),m=u<.39?mix(a,k,2.*u):u>.61?mix(k,d,2.*u-1.):v*v*e+2.*v*w*k+w*w*f,t=normalize(mix(k-a,d-k,w)+vec3(1e-5)),s=normalize(cross(t,vec3(.02,.03,1.))),r=cross(s,t);
  n=normalize(s*n.x+r*n.z);p=m+(s*p.x+r*p.z)*thick;
}
// The back is a bow: a straight body goes over into half a ring when it sleeps.
void curved(inout vec3 p,inout vec3 n){float k=rowC.x*mix(1.75,1.3,smoothstep(.75,1.,rowC.x))+.0001,a=k*p.z,c=cos(a),s=sin(a);float x=p.x+.07*sin(p.z*2.6-rowB.x*6.283)*rowB.y*(1.-abs(rowC.x));p=vec3((1.-c)/k+x*c,p.y,s/k-x*s);n=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);}
void bend(inout vec3 p,inout vec3 n,vec3 hip,float limb,Body b){
  float run=rowC.w,sleep=smoothstep(.75,1.,rowC.x);
  if(limb<4.5){
    // Four legs: a walk with one foot in the air, and a gallop with two and two. While a foot stands, it goes back as fast as the body goes on.
    float front=step(limb,2.5),left=step(.5,mod(limb,2.)),q0=front>.5?(left>.5?.25:.75):(left>.5?0.:.5),q1=front>.5?(left>.5?.5:.6):(left>.5?0.:.1),q=fract(rowB.x+(run>.5?q1:q0)),duty=mix(.7,.42,run),wide=mix(1.3,3.1,run)*duty;
    float s=q<duty?.5-q/duty:-.5+smoothstep(0.,1.,(q-duty)/(1.-duty)),lift=q<duty?0.:sin(3.1416*(q-duty)/(1.-duty));
    vec3 h=hip;curved(h,n);h.y+=(front>.5?.05:.03)*sin(6.283*q)*rowB.y;vec3 foot=vec3(hip.x*2.1,0.,hip.z*(front>.5?1.12:.92)+s*wide*rowB.y);foot=mix(foot,vec3(hip.x>0.?.40:-.17,0.,hip.z*(front>.5?.70:.50)),sleep);vec3 dummy=n;curved(foot,dummy);
    vec3 w=b.at+b.size*(b.x*foot.x+b.z*foot.z);foot.y=(land(w.xz)-b.at.y)/b.size+.02+(.10+.34*run)*lift*rowB.y;vec3 d=foot-h;float far=length(d);if(far>LEGS*.985){foot=h+d/far*LEGS*.985;d=foot-h;far=LEGS*.985;}
    float out_=sqrt(max(0.,LEGS*LEGS*.25-far*far*.25));vec3 pole=normalize(vec3(sign(hip.x)*mix(.62,.35,b.pose),mix(1.,.12,run),mix(front>.5?-.22:.12,front>.5?-.75:.85,run)));pole=normalize(mix(pole,vec3(sign(hip.x)*.5,.34,front>.5?-.8:.9),sleep));pole=normalize(pole-d*dot(pole,d)/max(1e-3,far*far));vec3 knee=h+d*.5+pole*out_*mix(1.,.55,sleep);leg_(p,n,h,knee,foot);
  }else if(limb<5.5||limb>10.5){
    // The head goes ahead of everything else, and the ears go with it.
    if(limb>10.5){float e=mix(.22,1.15,rowB.w)*(1.-.6*run)*(1.-sleep);vec3 y_=normalize(vec3(sign(hip.x)*mix(.16,.42,rowB.w),sin(e),-cos(e))),x_=normalize(cross(y_,vec3(0.,.3,1.))),z_=cross(x_,y_);p=hip+x_*p.x+y_*p.y+z_*p.z;n=normalize(x_*n.x+y_*n.y+z_*n.z);}
    float a=rowB.z,c=cos(a),s=sin(a),t=mix(.10,-.30,rowB.w)*(1.-sleep);turned(p,n,vec3(0.),vec3(1.,0.,0.),t);p=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);n=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);p+=vec3(0.,mix(.02,.34,rowB.w)-.10*sleep,1.10+.12*run);curved(p,n);
  }else if(limb<7.5){
    // The tail: behind it (0), with the tuft on its back (1), or high up (2).
    float k=rowC.y,low_=clamp(1.-k,0.,1.),mid=1.-abs(k-1.);mid=max(0.,mid);float high=clamp(k-1.,0.,1.),wag=.10*sin(time*1.3)+.16*sin(rowB.x*6.283)*rowB.y;vec3 a0=vec3(0.,.04,-1.08),n0=n;curved(a0,n0);
    vec3 c=low_*vec3(wag*1.6,mix(-.02,.22,b.pose),-2.2)+mid*vec3(wag*.8,.98,-1.75)+high*vec3(wag*.5,.62,-1.92),d=low_*vec3(-wag*2.2,mix(-.05,.42,b.pose),-3.35)+mid*vec3(wag*.3,.20,-.42)+high*vec3(wag*1.8,1.86-.45*b.pose,-1.62);if(sleep>0.){c=mix(c,vec3(1.68,-.08,-.86),sleep);d=mix(d,vec3(1.66,-.11,.06),sleep);}
    if(limb<6.5)along_(p,n,a0,c,d,1.);
    else{
      float open=smoothstep(.35,.95,k),h=max(0.,p.y-.16);p.xz*=mix(.16,mix(mix(1.42,1.,high),.62,sleep),open);p.y=mix(.05+h*.72,.06+h,open);float gust=.30+.22*sin(time*1.5+b.at.x*.22+b.at.z*.17)+.10*sin(time*3.7+3.+p.x*4.);vec3 blow=vec3(b.x.x,0.,b.z.x);
      if(open<1.){vec3 back=normalize(d-c+vec3(0.,1e-3,0.));vec3 y_=normalize(mix(back,vec3(0.,1.,0.),open)),x_=normalize(cross(y_,vec3(.03,.02,1.))),z_=cross(x_,y_);p=x_*p.x+y_*p.y+z_*p.z;n=x_*n.x+y_*n.y+z_*n.z;}
      p+=d;p+=blow*gust*h*h*.55*open;p.y-=gust*h*h*.12*open;
    }
  }else if(limb<8.5){float a=.5*smoothstep(.6,1.,b.pose)*(1.-run),h=max(0.,p.y-.1);p.y+=h*1.6*a;p.x+=.02*sin(time*2.+p.z*9.);curved(p,n);
  }else if(limb>9.5){
    // The neck, from between the shoulders to the back of the head.
    float up=mix(.02,.34,rowB.w)-.10*sleep;vec3 a=vec3(0.,.06,.66),d=vec3(0.,up+.02,1.08+.12*run),c=vec3(0.,.09+.42*max(0.,up-.04),.93),n0=n;curved(a,n0);curved(c,n0);curved(d,n0);along_(p,n,a,c,d,1.);
  }else{float z=p.z;p.y*=1.+.10*sin(time*1.1)*sleep;p.y+=.045*exp(-20.*(z-.72)*(z-.72))*(1.+sin(rowB.x*12.566))*rowB.y;curved(p,n);}
}`
// #endregion
