import { FACE } from './necks.js'
import { headed } from './slide.js'
import { personOf, standingOn, turned } from './standing.js'
import { inPicture, looms, seenAt, visitor } from './wake.js'

const hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }

export const STAGES = [null, { far: 25, n: 0 }, { far: 19, n: 0 }, { far: 14, n: 5, wall: 5.4 }, { far: 10.5, n: 12, wall: 4.9 }, { far: 7, n: 20, wall: 4.5 }]
export const TALL = 5.3, LEAST = 4, SHOULDER = .205
const CLIMBED = 14, SEEN = .4, UNSEEN = .45, DUE = [0, 0, 130, 140, 150, 160], DOWN = 290, WALKS = 5, TWICE = .25, FOLLOWS = 4.5, TOP = 178, GOES = 2, FEET = 1.2, REACH = 2.6, BENDS = 10, DOOR = .66, HEAP = 58, REST = 90, ALONG = 8, LOOKS = 7

const LEGS = TALL - 1.7 + .82, MEASURES = { wear: 'coat', leg: LEGS, seed: 6, plain: false, cut: { seam: true }, face: { ...FACE, open: .34, brows: .30, old: .12, smile: .02, seed: 6 } }, POSES = [{ weight: .5, stoop: 9, feet: [[.17, 0, .02, 6], [-.17, 0, -.02, -6]] }, { hips: [0, LEGS - .27, -.3], feet: [[1.25, 0, .1, 12], [-1.25, 0, .1, -12]], lean: [66, 0], stoop: 28 }]
let him_ = null; const persons = () => him_ ??= POSES.map(pose => personOf(MEASURES, { pose, more: headed(MEASURES.face) }))

export function between(place, world, who, { kind = () => 1 } = {}) {
  const H = world.tables.height, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), rOf = (x, z) => { const [u, v] = place.local(x, z); return Math.hypot(u, v + 155) }
  const him = { x: NaN, y: 0, z: NaN, turn: 0, size: 0, nod: 0, yaw: 0, bends: false }, S = { stage: 0, seen: 0, hid: 9, calm: 0, inside: 0, from: null, trail: [], side: 0, late: null, wall: null, mid: null, door: false, stood: 0, said: 0, lost: 0, out: 0, last: null, forced: null }
  const sees = (x, y, z) => Math.max(seenAt(x, y + .3, z, .4), seenAt(x, y + 2, z, .4), seenAt(x, y + 3.6, z, .5), seenAt(x, y + TALL - .3, z, .5)) >= .02, shown = (x, y, z) => [.05, 1.4, 2.8, 4.1, TALL].some(h => inPicture(x, y + h, z))

  const ago = (g, d) => { for (let i = S.trail.length - 1; i >= 0; i--) if (far(S.trail[i], g) >= d) return S.trail[i]; return null }
  const along = (g, d) => { const q = ago(g, d), a = S.trail[0]; if (q) return Math.atan2(q.x - g.x, q.z - g.z); return a && far(a, g) > 5 ? Math.atan2(a.x - g.x, a.z - g.z) : Math.atan2(-g.x, -g.z) }
  const back = (g, d) => { const a = along(g, d), last = along(g, Math.min(d, BENDS)); return Math.abs(turned(a - last)) < 1 ? a : last }
  function place_(g, d, foot = false) {
    const heap = Math.atan2(-g.x, -g.z), least = Math.asin(hold(HEAP / Math.max(1, Math.hypot(g.x, g.z)), 0, .95)) + .10, a = back(g, d), off = turned(a - heap), side = S.side ||= Math.abs(off) > .06 ? Math.sign(off) : sideOf(g, heap), from = Math.abs(off) < least ? heap + side * least : a, turns = Math.abs(off) < least ? side : 0
    if (foot && Math.abs(turned(from - heap)) < 1.4) { const f = [Math.sin(from), Math.cos(from)]; while (d < 34 && rOf(g.x + d * f[0], g.z + d * f[1]) > 110) d += .5 }
    let best = null, least_ = 1e9; for (const k of [0, 1, 2, 3, 4, 5, 6]) for (const s of turns ? [turns] : [1, -1]) for (const e of [0, .5, -.5, 1]) { const q = from + s * .05 * k, x = g.x + (d + e) * Math.sin(q), z = g.z + (d + e) * Math.cos(q), y = H.at(x, z), room = Math.min(...who.map(o => Math.hypot(o.home.x - x, o.home.z - z))), costs = k + 2 * Math.abs(e) + (room < .45 ? 30 : 0) + (y < .3 ? 200 : 0) + ((world.wonders ?? []).some(w => Math.hypot(w.at[0] - x, w.at[1] - z) < 4) ? 90 : 0) + (clear([g.x, g.y, g.z], [x, y + 3, z]) ? 0 : 60); if (costs < least_) { least_ = costs; best = { x, y, z } } } return best
  }
  const sideOf = (g, heap) => { const [a, b] = place.place(20, -45); return Math.sign(turned(Math.atan2(a - g.x, b - g.z) - heap)) || 1 }
  const clear = (a, b) => { for (let t = .15; t < .95; t += .1) if (H.at(a[0] + t * (b[0] - a[0]), a[2] + t * (b[2] - a[2])) > a[1] + t * (b[1] - a[1])) return false; return true }

  function gather(g, n, d) {
    const a = Math.atan2(him.x - g.x, him.z - g.z), [fx, fz] = [Math.sin(a), Math.cos(a)], mx = g.x + d * fx, mz = g.z + d * fz, near = who.filter(q => !q.fixed && !q.home.own && q.looks === undefined).map(q => [Math.hypot(q.home.x - mx, q.home.z - mz) + (!S.forced && !q.to && seenAt(q.x, q.y + .25, q.z, .35) >= .02 ? 60 : 0), q]).sort((p, q) => p[0] - q[0]), list = near.slice(0, n).map(q => q[1])
    if (n > 5 && !list.some(q => q.red)) { const red = near.slice(n).find(([r, q]) => q.red && r < 16); if (red) list[n - 1] = red[1] }
    for (const q of who) if (q.to && !list.includes(q)) q.to = null
    const across = q => (q.home.x - mx) * fz - (q.home.z - mz) * fx; list.sort((p, q) => across(p) - across(q)).forEach((q, i) => { const s = (i - (n - 1) / 2) * SHOULDER + .014 * Math.sin(5.1 * q.i), t = .022 * Math.sin(3.7 * q.i), x = mx + s * fz + t * fx, z = mz - s * fx + t * fz; q.to = { x, y: H.at(x, z), z, turn: a + .65 * turned(Math.atan2(him.x - x, him.z - z) - a) + .05 * Math.sin(2.3 * q.i), s } }); Object.assign(S, { wall: list, mid: { x: mx, z: mz, f: [fx, fz] }, door: false, stood: 0 })
  }
  const guards = g => { if (!S.wall?.length) return false; const m = S.mid, d = far(him, g) || 1, fx = (him.x - g.x) / d, fz = (him.z - g.z) / d; return (m.x - g.x) * fx + (m.z - g.z) * fz > .2 && Math.abs((m.x - g.x) * fz - (m.z - g.z) * fx) < Math.max(.15, S.wall.length * SHOULDER / 2 - .36) }
  const feet = g => { const d = far(him, g) || 1, most = Math.min(REACH, d - LEAST - 1); for (let w = most; w > FEET; w -= .1) { const x = g.x + w * (him.x - g.x) / d, z = g.z + w * (him.z - g.z) / d; if (!inPicture(x, H.at(x, z) + .55, z)) return w } return FEET }
  function opens(g) {
    const { x, z, f: [fx, fz] } = S.mid, most = Math.max(0, (S.wall.length - 1) / 2 * SHOULDER - DOOR), mid = hold((g.x - x) * fz - (g.z - z) * fx, -most, most), n = [0, 0]; S.door = true
    for (const q of S.wall) { const s = q.to.s - mid; if (Math.abs(s) > DOOR + .02) continue; const k = s < 0 ? 0 : 1, a = mid + (k ? 1 : -1) * (DOOR + .07 + .02 * Math.sin(3.7 * q.i)), t = .16 + .215 * n[k]++, px = x + a * fz + t * fx, pz = z - a * fx + t * fz, lx = x + mid * fz + (t - .75) * fx, lz = z - mid * fx + (t - .75) * fz; q.to = { x: px, y: H.at(px, pz), z: pz, turn: Math.atan2(lx - px, lz - pz), s: q.to.s } }
  }
  const home = (late, g = null) => {
    for (const q of who) if (q.to) q.to = null; const { wall } = S; let m = S.mid; Object.assign(S, { wall: null, door: false }); if (!late || !wall?.length) return; if (g && far(m, g) > ALONG + 4) for (const q of S.trail) if (far(q, g) >= ALONG) m = q; const q = S.late = wall.find(p => p.red) ?? wall[wall.length >> 1], w = wayAt(m), p = w && far(w, m) < 4.5 ? w : m, l = Math.hypot(p.x, p.z) || 1, s = Math.sign((q.home.x - p.x) * p.z - (q.home.z - p.z) * p.x) || 1
    const x = p.x + .3 * s * p.z / l, z = p.z - .3 * s * p.x / l; q.to = { x, y: H.at(x, z), z, turn: Math.atan2(x, z) + .1 * s }
  }
  const wayAt = p => { let best = null, least = 1e9; for (const w of world.ways ?? []) for (const q of w.points) { const d = Math.hypot(q[0] - p.x, q.at(-1) - p.z); if (d < least) { least = d; best = { x: q[0], z: q.at(-1) } } } return best }

  const stands_ = (g, stage) => {
    const p = place_(g, STAGES[stage].far, stage === 1); if (!p) return false; if (!S.forced && (sees(p.x, p.y, p.z) || him.size && sees(him.x, him.y, him.z))) return false
    Object.assign(him, p, { size: 1, bends: stage === 5, turn: Math.atan2(g.x - p.x, g.z - p.z) }); him.nod = hold(Math.atan2(p.y + TALL - .2 - g.y, far(p, g)), .20, .7); Object.assign(S, { ...stage !== S.stage && { seen: 0, from: { x: g.x, z: g.z } }, stage, hid: 0, placed: far(p, g) }); const { n, wall } = STAGES[stage]; S.lost = 0; if (n) gather(g, n, wall); else home(false); return true
  }, leaves = (g, comes = false) => { if (S.stage && S.stage < 6) comes && S.wall?.length ? opens(g) : home(true, g); him.size = 0; S.stage = 6; S.out = 0 }
  function think(now) {
    if (S.last === now.t) return; S.last = now.t; const { guest: g, dt } = now, asked = world.now?.between; S.forced = asked !== undefined && asked !== null
    const last = S.trail.at(-1); if (now.fresh || last && far(last, g) > 9) { S.trail.length = 0; if (!S.forced) { him.size = 0; home(false); Object.assign(S, { stage: 0, late: null }) } } if (!last || !S.trail.length || far(last, g) > .8) { S.trail.push({ x: g.x, z: g.z }); if (S.trail.length > 110) S.trail.shift() }
    if (S.forced) { const at = `${asked} ${g.x.toFixed(1)} ${g.z.toFixed(1)}`; if (S.shown !== at) { S.shown = at; S.side = 0; S.trail.length = 0; if (asked >= 6 || asked < 1) { if (asked >= 6) { const k = asked < 7 ? 1 - LOOKS / Math.hypot(g.x, g.z) : 1; stands_({ x: g.x * k, y: H.at(g.x * k, g.z * k) + 1.6, z: g.z * k }, 5); if (asked < 7) leaves(g); else { gather(g, 20, asked < 8 ? 2.4 : FEET); if (asked < 8) leaves(g, true) } } else { home(false); him.size = 0; S.stage = 0 } } else stands_(g, Math.floor(asked)) } return }
    const r = rOf(g.x, g.z), among = kind(g.x, g.z) > .4; S.inside = among ? S.inside + dt : 0
    if (him.size) { if (sees(him.x, him.y, him.z)) { S.seen += dt; S.hid = 0 } else S.hid += dt; S.lost = shown(him.x, him.y, him.z) ? 0 : S.lost + dt; S.stood += dt; looms(now.dark, .8 * soft(30, 8, far(him, g))) }
    const { stage } = S, d = him.size ? far(him, g) : 0
    if (!stage) { const first = S.trail[0]; if (among && S.inside > 5 && first && far(first, g) > CLIMBED && r < TOP - 12) { S.side = 0; stands_(g, 1) } return }
    if (stage === 6) { if (S.door && far(S.mid, g) > 6) home(true); const away = !S.late || far(S.late, g) > 55; if (away && S.late) { S.late.to = null; S.late = null } S.out = among || r < 200 && r > 100 ? 0 : S.out + dt; if (S.out > REST && !S.late) S.stage = 0; return }
    if (S.seen > SEEN && d < S.placed - GOES) { if (S.lost > .1) { if (S.wall) leaves(g, true); else { him.size = 0; S.stage = S.inside = 0 } } else if (d < 13 && d > LEAST + 1 && !guards(g)) gather(g, 20, feet(g)); return }
    if (S.hid < UNSEEN) return
    if (r > TOP || d > 34 && stage > 1 || !among && far(S.from, g) > 12) { leaves(g); return }
    const { far: least, n, wall } = STAGES[stage], was = ago(g, BENDS) ?? S.trail[0], high = rOf(was.x, was.z) > r ? DOWN - r : r; if (stage < 5 && (S.seen > SEEN || high > DUE[stage + 1]) && far(S.from, g) > (high > DUE[stage + 1] + 5 ? WALKS / 2 : WALKS)) { if (stands_(g, stage + 1)) now.says.push(['sole', him.x, him.y + .1, him.z]) } else if (stage < 5 && (d > S.placed + FOLLOWS || d < least - GOES)) stands_(g, stage); else if (n && S.stood > TWICE && !guards(g)) gather(g, n, d * wall / least)
  }

  const people = stage => persons().map((person, k) => standingOn(stage, [[0, 0, 0, 0, 0]], { person, name: k ? 'he bends over them' : 'the one with the legs', far: 200, near: 13, middle: 32, solid: () => LEAST + (k ? .8 : 0) - .32, does(q, now) { think(now); const { high } = visitor(); Object.assign(q, { stout: Math.min(.12, .0039 * Math.tan(high) * q.far * (1.45 - .75 * soft(4, 40, q.far))), x: him.x, y: him.y, z: him.z, turn: him.turn, nod: him.nod, yaw: him.yaw, size: him.size && him.bends === !!k ? 1 : 0 }) } }))
  return { S, him, think, people, get forced() { return S.forced } }
}
