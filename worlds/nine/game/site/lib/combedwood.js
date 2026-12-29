// The Combed Wood. Its trees are as thick as houses, and what one takes for bark is hair: combed, parted, braided and tied, up into the dark, and down again on all sides like the branches of a willow. Somebody looks after it. The combs still stick in it.
// Every tree is planned first and drawn afterwards. The plan says where its hair is parted, where it is tied, and where a strand ends in the air. Others read it, too: eyes open in a parting, teeth stand along it, and heads hang from the strands (tresses.js).
import { asks, random, mix, clamp } from './core.js'
import { plant, add, unit, cross, golden, TAU } from './undergrowth.js'
import { lock, swell, braid, cords, comb, curve, bend } from './hair.js'

const soft = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }, bump = (x, wide) => Math.exp(-((x / wide) ** 2)), tip = u => Math.max(0, Math.cos(Math.PI / 2 * clamp(u))) ** .7
const haired = p => p.marks('hair').tint('ink').shade('ink').sway(.05)
const FORMS = ['parted', 'braided', 'tied']

// #region plan
// form 0: parted in front, and combed to both sides. 1: three strands as thick as rooms, braided. 2: tied in bundles, one above the other.
// The answer: axis(y) and radius(y) of the trunk, on(a, y, more): a point of its surface, front: which way the parting looks, ties: the heights of its cords, falls: the locks of its crown, arms: two braids, tresses: what ends in the air, combs, and anchors for others.
const plans = new Map()
export function planOf(o, k) {
  const key = JSON.stringify(o) + k; if (plans.has(key)) return plans.get(key)
  const rng = random('combed ' + key), H = o.height, R = o.wide / 2, form = (k + o.form) % 3, front = o.front === null ? rng(-.3, .3) : o.front, blown = rng(TAU), sway = rng(TAU), lean = [rng(-.05, .05) * H, rng(-.05, .05) * H], ties = [[.29, .52], [.10, .56], [.11, .30, .52]][form].map(t => t * H * rng(.96, 1.04)), last = ties.at(-1), flare = form === 0 ? .52 : .44
  const axis = y => { const u = Math.max(0, y) / (.6 * H); return [lean[0] * u * u + .016 * H * Math.sin(2.3 * u + sway), lean[1] * u * u + .016 * H * Math.sin(1.9 * u + sway + 2)] }
  // It is narrow where it is tied, it bulges above that, and at its foot the hair flows out over the ground.
  const radius = y => { const s = Math.max(0, y); let r = R * (1 + flare * Math.exp(-s / (.75 * R)) - .16 * soft(0, .5 * H, s)); for (const t of ties) r *= 1 - .38 * bump(s - t, .050 * H) + .13 * bump(s - t - .08 * H, .055 * H); return r }
  const on = (a, y, more = 0) => { const [x, z] = axis(y), r = radius(y) + more; return [x + r * Math.sin(a), y, z + r * Math.cos(a)] }, out = a => [Math.sin(a), 0, Math.cos(a)]
  // Out of the last cord it rises like a fountain, and falls again on all sides. at(u): u is 0 in the cord and 1 at the end of the lock. The outer ones reach farthest, every third one is thin and falls lower.
  const falls = Array.from({ length: o.falls }, (_, i) => {
    const q = (i + .5) / o.falls, slim = i % 3 === 2, a = front + golden * i + rng(-.2, .2), far = o.reach * mix(.34, 1, q ** .7) * rng(.82, 1.06), up = H * mix(.25, .12, q) * rng(.8, 1.15), low = H * (slim ? rng(.29, .40) : rng(.36, .47)), b = rng(-.35, .35), c = rng(TAU), t0 = rng(.30, .38), y0 = last - .012 * H, r0 = .5 * radius(last)
    return { a, slim, wide: R * (slim ? rng(.12, .20) : rng(.42, .74)), at: u => { const [x, z] = axis(last), d = r0 + far * (1 - (1 - u) ** 2.1), t = a + b * u * u, y = u < t0 ? y0 + up * (1 - (1 - u / t0) ** 2) : mix(y0 + up, low, ((u - t0) / (1 - t0)) ** 1.55), w = .010 * H * u; return [x + d * Math.sin(t) + w * Math.sin(6 * u + c), y, z + d * Math.cos(t) + w * Math.sin(5 * u + 2 * c)] } }
  })
  // One or two braids leave the trunk lower down, at the height at which one lifts a lantern.
  const arms = Array.from({ length: o.arms }, (_, i) => { const a = front + (i % 2 ? -1 : 1) * rng(.9, 1.6) + i * .4, y = H * rng(.30, .42), L = H * rng(.17, .27), sag = H * rng(.05, .10), up = H * rng(.03, .06), b = rng(-.6, .6), wide = R * rng(.34, .44); return { a, wide: u => wide * (1 - .5 * u), at: u => { const q = on(a, y, -.3 * R), d = L * u, t = a + b * u * u; return [q[0] + d * Math.sin(t), y + up * Math.sin(Math.min(1, u * 1.5) * Math.PI / 2) - sag * u ** 2.6, q[2] + d * Math.cos(t)] } } })
  // What ends in the air, at 6 to 14 m above the ground, cut off and not pointed: three to six in a group, out of the crown or from an arm. A head may hang there. One of them hangs alone.
  const tresses = [], hang = (from, group, u, low) => { const top = from.at(u), long = top[1] - low; if (long < .04 * H) return; const w = rng(TAU), d = [rng(-.02, .02) * H, rng(-.02, .02) * H], e = .010 * H * Math.min(1, long / 8); tresses.push({ group, top, long, thick: clamp(H * rng(.0030, .0042), .10, .16), at: v => [top[0] + d[0] * v + e * (Math.sin(4.6 * v + w) - Math.sin(w)) * (1 - .4 * v), top[1] - long * v, top[2] + d[1] * v + e * (Math.sin(3.7 * v + 2 * w) - Math.sin(2 * w)) * (1 - .4 * v)] }) }
  arms.forEach((b, g) => { const n = 3 + Math.floor(rng(0, 2)); for (let q = 0; q < n; q++) hang(b, g, mix(.42, .98, (q + rng(.2, .8)) / n), clamp(H * mix(.165, .25, rng()), 6.1, 13)) })
  if (falls.length) { let g = arms.length; for (const i of [4, 7, 10]) { const f = falls[i % falls.length], n = i === 10 ? 1 : 3 + Math.floor(rng(0, 3)); for (let q = 0; q < n; q++) { const s = q ? [rng(-1, 1) * .9, 0, rng(-1, 1) * .9] : [0, 0, 0]; hang({ at: u => add(f.at(u), s) }, g, rng(.52, .80), clamp(H * mix(.17, .36, rng()), 6.2, 13.8)) } g++ } }
  for (const t of tresses) { t.end = t.at(1); t.up = unit(add(t.at(.95), t.end, -1)) }
  // Combs, as large as doors. The first one stands beside the parting, low enough to be touched.
  const combs = Array.from({ length: o.combs }, (_, i) => { const a = front + (i ? .7 + golden * i : form === 0 ? -.52 : .30), y = i ? H * mix(o.rope ? .16 : .09, .48, (i * .618) % 1) : o.rope ? o.rope + .055 * H : Math.max(2.5, .068 * H), wide = o.comb * (i ? rng(.7, 1.1) : 1), n = out(a), up = unit(add([n[0] * .80, .62, n[2] * .80], [n[2], 0, -n[0]], rng(-.4, .4))), side = unit(cross(up, n)); return { a, y, wide, up, side, out: unit(cross(side, up)), at: add(on(a, y, .10 * R), up, -.10 * wide) } })
  const parting = form === 0 ? [.004 * H, ties[0] * .95] : null, line = parting && curve(12, u => on(front, mix(...parting, u), .012 * R)), each = Array.from({ length: 7 }, () => rng(.24, .46))
  const plan = { wisps: o.wisps ?? 12, H, R, form, front, blown, sway, each, axis, radius, on, out, ties, falls, arms, tresses, combs, parting, anchors: {
    knots: [...line ? [.2, .42, .63, .82].map(u => { const p = on(front, mix(...parting, u), .03 * R), n = out(front); return [...p, ...n, .10 * R + .16] }) : [], ...ties.map(t => { const a = front + .5, p = on(a, t + .10 * H, 0); return [...p, ...out(a), .14 * R] })],
    edges: [...line ? [line] : [], ...combs.map(c => [add(c.at, c.side, -.46 * c.wide), add(c.at, c.side, .46 * c.wide)])], ends: tresses.map(t => ({ at: t.end, up: t.up, long: t.long, thick: t.thick, group: t.group })) } }
  plans.set(key, plan); return plan
}
// #endregion

// #region draw
// From far away it is one black shape, with a white line in it where the hair is parted: three hundred triangles. Its strands lie so close together (across) that nobody can draw them any more, and it stays black.
function outline(bed, o, p) {
  const { H, R, front, on, ties, radius } = p, last = ties.at(-1), sheet = (pts, wide, face) => { const n = pts.length - 1; let was = null; pts.forEach((q, j) => { const d = unit(add(pts[Math.min(n, j + 1)], pts[Math.max(0, j - 1)], -1)), s = unit(cross(face, d)), w = wide(j / n) / 2, now = [bed.vertex(add(q, s, -w), j, 0), bed.vertex(add(q, s, w), j, 14)]; if (was) bed.index.push(was[0], now[0], was[1], was[1], now[0], now[1]); was = now }) }
  const tubes = (ys, more, m) => { const first = bed.along.length; for (const y of ys) for (let q = 0; q <= m; q++) bed.vertex(on(q / m * TAU, y, more(y)), y, q / m * 60); for (let j = 0; j < ys.length - 1; j++) for (let q = 0; q < m; q++) { const a = first + j * (m + 1) + q, b = a + m + 1; bed.index.push(a, a + 1, b, a + 1, b + 1, b) } }
  bed.dye('ink'); tubes([-.02 * H, .02 * H, .06 * H, ...ties.flatMap(t => [t - .055 * H, t, t + .06 * H]), last + .13 * H].sort((a, b) => a - b), y => y > last + .1 * H ? -.8 * radius(y) : .06 * R, 6)
  p.falls.forEach((f, q) => { if (q % 3) return; sheet(curve(4, v => f.at(v ** 1.1)), u => f.wide * 2.3 * (u < .3 ? .6 + u : tip((u - .3) / .7) + .05), [Math.sin(f.a), .3, Math.cos(f.a)]) })
  { const [x, z] = p.axis(last), S = Math.sin(p.blown), C = Math.cos(p.blown); if (p.wisps) for (const [q, y1] of [1.02, .94, .88, .80, .74].entries()) { const a = q * golden, b = .035 + .012 * q; sheet(curve(4, u => [x + H * (S * .10 * u ** 2 + b * Math.sin(a) * u), mix(last, y1 * H, u), z + H * (C * .10 * u ** 2 + b * Math.cos(a) * u)]), u => R * .60 * (1 - u) + .06, q % 2 ? [S, 0, C] : [C, 0, -S]) } }
  for (const l of p.arms) sheet(curve(4, l.at), u => 1.1 * l.wide(u), [Math.sin(l.a), .2, Math.cos(l.a)].map((v, i, a) => i === 1 ? 1 : v)); p.tresses.forEach((t, q) => { if (q % 3 === 0) sheet(curve(1, t.at), () => 3 * t.thick, [Math.sin(q), 0, Math.cos(q)]) })
  bed.dye('foam'); if (p.parting) sheet(curve(5, u => on(front, mix(...p.parting, u), .13 * R + .06)), u => (.060 * R + .05) * (1 - .5 * u), [Math.sin(front), 0, Math.cos(front)])
}
function treeOf(bed, o, k) {
  const p = planOf(o, k); if (bed.steps([.085, .25, .60, 2]) > 2) return outline(bed, o, p); const { H, R, form, front, on, out, ties, radius } = p, { rng, level } = bed, last = ties.at(-1), few = (n, least) => Math.max(least, Math.round(n * [1, .72, .5, .34][level])), long = n => Math.max(3, Math.round(n * [1, .6, .38, .24][level])); let i = 0; bed.dye('ink')
  // Under everything lies a dark body, so that nobody sees through a gap.
  { const ys = [-.02 * H, .02 * H, .07 * H, ...ties.flatMap(t => [t - .06 * H, t, t + .05 * H]), last + .10 * H].filter((y, j, all) => y <= last + .101 * H).sort((a, b) => a - b), m = [14, 10, 8, 6][level], first = bed.along.length; ys.forEach((y, j) => { for (let q = 0; q <= m; q++) bed.vertex(on(q / m * TAU, y, j === ys.length - 1 ? -.8 * radius(y) : -.10 * R), y, q / m * TAU * R) }); for (let j = 0; j < ys.length - 1; j++) for (let q = 0; q < m; q++) { const a = first + j * (m + 1) + q, b = a + m + 1; bed.index.push(a, a + 1, b, a + 1, b + 1, b) } }
  // A lock that lies on the trunk, along a path of angle and height. It is thin where a cord ties it down.
  const lies = (path, wide, thick, { pieces = 13, sides = 5, flat = 0 } = {}) => lock(bed, curve(long(pieces), path).map(([a, y, m = 0]) => on(a, y, m)), wide, u => thick * (1 - flat * (1 - Math.sin(Math.PI * u))), u => out(path(u)[0]), { i: i++, sides, open: true })
  if (form === 0) {
    // Parted: from the line in front, the hair is combed to both sides and up, one lock over the other, like the feathers of a wing.
    const n = few(16 * o.locks, 7), top = ties[0]; for (let q = 0; q < n; q++) for (const s of [-1, 1]) { const y0 = mix(.004, .90, q / (n - 1)) * top, w = 1.6 * top / n * (1 + .3 * rng()), reach = rng(2.3, 2.9); lies(u => { const v = u ** .85; return [front + s * (.045 + reach * v), Math.min(top, y0 + (top - y0) * (.25 * u + .75 * u * u) + .05 * top * Math.sin(Math.PI * u)), .10 * R * (1 - u)] }, swell(w, { root: .55, belly: .3 }), .02 * R + .05, { pieces: 15 }) }
    if (level < 3) { bed.dye('foam'); const w = .026 * R + .03, s = [Math.cos(front), 0, -Math.sin(front)]; let was = null; curve(long(16), u => on(front + .012 * Math.sin(9 * u), mix(...p.parting, u), .125 * R)).forEach((q, j, all) => { const u = j / (all.length - 1), a = w * (.25 + .75 * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, u * 1.02))))), now = [bed.vertex(add(q, s, -a), u * 20, 0), bed.vertex(add(q, s, a), u * 20, 1)]; if (was) bed.index.push(was[0], was[1], now[0], was[1], now[1], now[0]); was = now }); bed.dye('ink') }
  } else {
    // From the ground up into the first cord, close together.
    const n = few(18 * o.locks, 9), top = ties[0]; for (let q = 0; q < n; q++) { const a = q / n * TAU + rng(-.1, .1), b = rng(-.35, .35), y0 = rng(-.01, .10) * top; lies(u => [a + b * u * (1 - u) * 2, mix(y0, top * 1.01, u), .06 * R * Math.sin(Math.PI * u)], u => TAU * R / n * mix(1.75, .95, u), .12 * R, { pieces: 11, flat: .7 }) }
  }
  // Braided: the axis of the braid is the trunk itself. Tied: from cord to cord, some of the locks over the others, and a few have come loose.
  if (form === 1) { const top = last, y0 = ties[0], line = curve(26, u => { const y = mix(y0 - .005 * H, top + .005 * H, u), [x, z] = p.axis(y); return [x, y, z] }); braid(bed, line, u => 2.25 * R * (1 - .16 * u) * (1 - .34 * bump(u, .05) - .34 * bump(u - 1, .05)), out(front), { i: i += 3, turns: 3.1 / (top - y0), pieces: 20, sides: 10 }); i += 3 }
  else for (let t = 0; t + 1 < ties.length; t++) {
    const n = few(16 * o.locks, 8), [y0, y1] = [ties[t], ties[t + 1]]; for (let q = 0; q < n; q++) { const a = q / n * TAU + rng(-.12, .12), b = rng(-.5, .5) + .25, w = TAU * R / n; lies(u => [a + b * u, mix(y0 - .008 * H, y1 + .008 * H, u), .12 * R * Math.sin(Math.PI * u)], u => w * (.85 + .75 * Math.sin(Math.PI * u)), .13 * R, { pieces: 12, flat: .7 }) }
    if (level < 2) for (let q = 0; q < few(7, 3); q++) { const a = rng(TAU), from = rng(y0, mix(y0, y1, .5)), s = rng(.5, 1.1) * (q % 2 ? 1 : -1), l = (y1 - y0) * rng(.45, .8); lies(u => [a + s * u, from + l * u, .18 * R + .5 * R * soft(.7, 1, u)], swell(.30 * R), .06 * R, { pieces: 10, sides: 5 }) }
  }
  crown(bed, p, few, long, () => i++); foot(bed, o, p, few, long, () => i++)
  // Two braids, and whatever hangs in the air.
  for (const l of p.arms) { if (level > 1) lock(bed, curve(5, l.at), l.wide, u => .3 * l.wide(u), [0, 1, 0], { i: i++, sides: 5 }); else { braid(bed, curve(12, l.at), l.wide, () => unit([.25 * Math.sin(l.a), 1, .25 * Math.cos(l.a)]), { i, pieces: 8, sides: 6 }); i += 3 }
    const e = l.at(1), d = unit(add(e, l.at(.94), -1)), w = l.wide(1); for (let q = 0; q < (level ? 2 : 5); q++) { const a = q * 2.4, s = [Math.sin(a), 0, Math.cos(a)]; lock(bed, bend([l.at(.97), add(e, d, .4 * w), add(add(e, s, .5 * w), [0, -1.1 * w, 0]), add(add(e, s, .8 * w), [0, -(3 + rng(0, 2)) * w, 0])], long(7)), swell(.6 * w), .16 * w, s, { i: i++, sides: 4 }) } }
  for (const [q, t] of p.tresses.entries()) { if (level > 2 && q % 2) continue; const n = level ? 1 : 2, e = t.thick; for (let s = 0; s < n; s++) { const a = s * Math.PI + q, d = n > 1 ? .45 * e : 0; lock(bed, curve(long(10), u => { const c = t.at(u), b = a + 2.6 * u, m = d * (1 + .8 * (1 - u)); return [c[0] + m * Math.sin(b), c[1], c[2] + m * Math.cos(b)] }), u => (n > 1 ? 1.5 : 2) * e * (1 + 1.4 * (1 - u) ** 3), u => (n > 1 ? .75 : 1) * e * (1 + .8 * (1 - u) ** 3), [Math.sin(a), 0, Math.cos(a)], { i: i++, sides: 4 }) } }
  // Cords, combs, and a few single hairs, so that its outline is that of hair and not that of wood.
  // White things are drawn only from near. From farther away they would be nothing but dashes in the dark, and there the parting is the one white line.
  if (!level) for (const [t, y] of ties.entries()) { const [x, z] = p.axis(y); cords(bed, [x, y, z], (a, dy) => radius(y + dy) + .10 * R, { count: 5, thick: .020 * R + .05, tilt: [rng(-.07, .07), rng(-.07, .07)], ends: .62 * R, turn: front + (form === 0 ? .1 : .5) }) }
  if (level < 2) for (const c of p.combs) comb(bed, c)
  if (o.rope && level < 2) rope(bed, p, o.rope)
  if (!level) { bed.dye('ink'); for (let q = 0; q < 22; q++) { const a = rng(TAU), y = rng(.05, .50) * H, l = H * rng(.05, .13), far = R * rng(.25, .85), down = rng() < .6 ? -1 : .6, b = rng(-.6, .6); lock(bed, curve(long(9), u => on(a + b * u, y + down * l * u + .03 * H * Math.sin(Math.PI * u), .05 * R + far * Math.sin(Math.PI * .62 * u))), swell(.009 * R + .02, { belly: .2 }), .008 + .003 * R, [Math.cos(a), 0, -Math.sin(a)], { i: i++, sides: 3 }) } }
}
// The fountain: out of the last cord it rises, the largest part of it falls to all sides, and some of it goes on up, thinner and thinner, to where the wind takes it.
function crown(bed, p, few, long, next) {
  const { H, R, ties } = p, { rng, level } = bed, last = ties.at(-1), [cx, cz] = p.axis(last), skip = [1, 1, 2, 2][level]
  p.falls.forEach((f, q) => { if (skip > 1 && q % skip) return; lock(bed, curve(long(14), v => f.at(v ** 1.15)), u => f.wide * (level > 1 ? 1.5 : 1) * (u < .3 ? mix(.55, 1, soft(0, .3, u)) : tip((u - .3) / .7) ** (f.slim ? 2 : 1.35)), u => .05 + .16 * f.wide * (1 - .5 * u), u => unit([Math.sin(f.a), 1.3 * (1 - u) ** 2, Math.cos(f.a)]), { i: next(), sides: 5 }) })
  const n = p.wisps ? few(p.wisps, Math.min(p.wisps, 5)) : 0, S = Math.sin(p.blown), C = Math.cos(p.blown); for (let q = 0; q < n; q++) { const a = q * golden, d = R * .34 * Math.sqrt((q + .5) / n), y1 = H * mix(1.22, .82, (q / n) ** .8) * rng(.96, 1.04), bow = H * .15 * rng(.6, 1.3), w = rng(TAU), at = u => { const side = bow * soft(.25, 1, u) ** 1.5, wave = .012 * H * Math.sin(8 * u + w) * u, r = d * (1 + .9 * Math.sin(Math.PI * Math.min(1, u * 1.4))) * (1 - .55 * u); return [cx + r * Math.sin(a) + side * S + wave * C, mix(last - .01 * H, y1, u ** .9) - .02 * H * soft(.5, 1, u), cz + r * Math.cos(a) + side * C - wave * S] }
    lock(bed, curve(long(14), at), swell(R * rng(.26, .46), { root: .9, belly: .15 }), u => .10 * R * (1 - .85 * u), p.out(a), { i: next(), sides: 4 }) }
}
// Where other trees have roots, long hair falls down along the trunk and has spread over the ground.
function foot(bed, o, p, few, long, next) {
  const { H, R, form, front, radius } = p, { rng } = bed, n = few(o.roots, 8), [fx, fz] = p.axis(0); for (let q = 0; q < n; q++) {
    const a = (q + rng(-.35, .35)) / n * TAU, b = rng(-.9, .9), L = R * rng(.6, 1.45), y0 = o.rope ? o.rope * rng(.34, .62) : H * rng(.045, .13), slim = Math.abs(((a - front + 3 * Math.PI) % TAU) - Math.PI); if (o.gap && slim < o.gap || form === 0 && slim < .30) continue
    const r0 = radius(.10 * R), lies = v => { const r = r0 + .20 * R + L * v ** 1.1, t = a + b * v * v + .20 * Math.sin(5.5 * v + 3 * q) * v; return [fx + r * Math.sin(t), .07 * R * (1 - v) ** 2 + .015 * R * (1 - v) * (1 + Math.sin(9 * v + q)), fz + r * Math.cos(t)] }
    lock(bed, bend([p.on(a, y0, 0), p.on(a + .06, mix(y0, .22 * R, .5), .09 * R), p.on(a + .08, .20 * R, .13 * R), lies(.06), lies(.28), lies(.52), lies(.76), lies(1)], long(16)), u => R * p.each[q % 7] * (u < .3 ? mix(.30, 1, soft(0, .3, u)) : tip((u - .3) / .7)), u => .02 + .10 * R * soft(0, .2, u) * (1 - .8 * u), u => unit(add([Math.sin(a), 0, Math.cos(a)], [0, 1, 0], 2.6 * soft(.16, .42, u))), { i: next(), sides: 4, open: true })
  }
}
// The oldest one wears a rope of straw, twisted to the left and as thick as a man, with tassels, and with strips of white paper folded into a zigzag. It says: from here on nothing belongs to us.
export function strip(bed, at, side, out, size, folds = 4) {
  let [x, y, z] = at, s = 1; bed.dye('foam'); for (let q = 0; q < folds; q++) { const w = size * (1 + .06 * q), P = (a, b, c) => add(add([x, y - b, z], side, a), out, c), v = [P(-w / 2, 0, .02 * s), P(w / 2, 0, -.02 * s), P(w / 2, w * .98, .05 * s), P(-w / 2, w * .98, .09 * s)].map((p, k) => bed.vertex(p, q + (k > 1 ? 1 : 0), k % 3 ? 1 : 0)); bed.index.push(v[0], v[2], v[1], v[0], v[3], v[2]); const m = add([x, y - w * .80, z], side, s * w * .58); [x, y, z] = m; s = -s }
}
function rope(bed, p, high) {
  const { R, front } = p, { level, rng } = bed, thick = u => .062 * R * (1 + 1.3 * Math.sin(Math.PI * u) ** 1.5) + .06, n = [84, 44, 20, 10][level], ring = (u, m) => { const a = front + Math.PI + u * TAU, y = high - .16 * R * Math.sin(Math.PI * u) ** 2; return { a, y, r: p.radius(y) + .16 * R + m } }, turns = Math.round(TAU * R / (.30 * R))
  bed.dye('straw'); for (let s = 0; s < (level > 1 ? 1 : 2); s++) bed.stem(curve(n, u => { const t = thick(u), b = -turns * TAU * u + s * Math.PI, { a, y, r } = ring(u, .5 * t + (level > 1 ? 0 : .46 * t * Math.cos(b))), [x, z] = p.axis(y); return [x + r * Math.sin(a), y + (level > 1 ? 0 : .46 * t * Math.sin(b)), z + r * Math.cos(a)] }), u => thick(u) * (level > 1 ? .95 : .60), { sides: 6, along: [0, 40] })
  for (const [q, u] of [.18, .30, .42, .58, .70, .82].entries()) { const t = thick(u), { a, y, r } = ring(u, .5 * t), [x, z] = p.axis(y), out = [Math.sin(a), 0, Math.cos(a)], side = [out[2], 0, -out[0]], at = [x + r * out[0], y - .7 * t, z + r * out[2]]
    if (q % 2) { bed.dye('straw'); const m = [11, 7, 4, 3][level], l = .30 * R; for (let i = 0; i < m; i++) { const b = i / m * TAU, e = [Math.cos(b), Math.sin(b)]; bed.stem([add(add(at, side, .03 * R * e[0]), out, .03 * R * e[1]), add(add(add(at, side, .05 * R * e[0]), out, .05 * R * e[1]), [0, -l * .5, 0]), add(add(add(at, side, .09 * R * e[0]), out, .08 * R * e[1]), [0, -l * rng(.92, 1.05), 0])], .012 * R + .006, { sides: 3, along: [0, 3] }) } }
    else if (!level) strip(bed, add(at, out, .62 * t + .12), side, out, .11 * R, 4) }
}
export const combtree = asks('kit.combtree', { height: 38, wide: 5.4, form: 0, falls: 40, reach: 9.5, arms: 2, combs: 2, comb: 2.6, roots: 22, locks: 1, gap: 0, rope: 0, front: null, wisps: 12 }, o => plant('combtree', 3, o, (bed, k) => treeOf(bed, o, k), haired))
// The oldest of all. Whoever has combed the others began with this one, and nobody has taken a comb out of it since.
export const eldest = asks('kit.eldest', { height: 46, wide: 9.6, form: 0, falls: 64, reach: 15, arms: 4, combs: 9, comb: 2.9, roots: 44, locks: 1.5, gap: 0, rope: 4.4, front: 0 }, o => plant('eldest', 1, o, (bed, k) => treeOf(bed, o, k), haired))
// #endregion

// #region wet
// One of them is wet, and nobody has tied it up. Its hair falls straight down from the last cord and lies on the ground around it, twelve meters far on all sides, combed, like the train of a dress. Whoever wants to pass has to walk over it.
// In front the white line does not end at the foot. It goes on over the ground, with the hair combed away from it to both sides, and it is the way.
// L: how far the hair reaches, gap: half of the opening in front, in radians.
function dressOf(bed, o, k) {
  const p = planOf({ ...o, falls: 6, arms: 0, combs: 1, roots: 0, reach: 3 }, 0), { H, R, front, radius, ties } = p, level = bed.steps([.085, .25, .60, 2]), { rng } = bed, last = ties.at(-1), [cx, cz] = p.axis(last), [fx, fz] = p.axis(0), n = [66, 40, 22, 12][level], twist = .35
  treeOf(bed, { ...o, falls: 6, arms: 0, combs: 1, roots: 0, reach: 3 }, 0)
  // Two layers of locks, the lower one longer. at(u): over the cord, down along the trunk, a soft bend, and outwards over the ground, all of them turned a little the same way, as somebody has combed it.
  bed.dye('ink'); for (let q = 0; q < n; q++) {
    const t = (q + .5) / n, a = front + mix(o.gap, TAU - o.gap, t), under = q % 2, r1 = R * (1.75 + .16 * under), far = o.train * (under ? 1 : .74) * rng(.86, 1.08), y0 = last + rng(-.004, .010) * H, w = TAU * r1 / n * 2.5, S = x => Math.sin(x), C = x => Math.cos(x), wave = rng(TAU), low = r => o.hill ? dome(r) - dome(0) : 0
    const P = (r, y, b) => [mix(fx, cx, y / last) + r * S(b), y, mix(fz, cz, y / last) + r * C(b)], floor = v => { const b = a + twist * Math.sin(Math.PI * t) ** .7 * v ** 1.4 + .04 * S(6 * v + wave) * v; const r = r1 + .55 * R + (far - r1) * v; return P(r, low(r) + .05 + .16 * (1 - v) + .05 * S(7 * v + wave) ** 2 * (1 - v), b) }
    const pts = [P(radius(last) * .9, y0, a), P(radius(last) * 1.35, y0 + .030 * H, a), P(R * 1.32, y0 - .02 * H, a), P(R * 1.46, .62 * last, a), P(R * 1.55, .32 * last, a), P(r1, .10 * last, a), P(r1 + .10 * R, .035 * last + low(r1), a), P(r1 + .32 * R, .30 + low(r1), a), floor(.05), floor(.3), floor(.55), floor(.8), floor(1)]
    lock(bed, bend(pts, [40, 22, 14, 8][level]), u => w * (u < .6 ? mix(.52, 1, soft(0, .6, u)) : (1 + 1.5 * soft(.6, .85, u)) * tip((u - .6) / .4)), u => .05 + .035 * R * soft(0, .1, u) * (1 - .6 * u), u => unit(add([S(a), .05, C(a)], [0, 1, 0], 3 * soft(.52, .70, u))), { i: q + 40, sides: 4, open: true })
  }
}
export const wettree = asks('kit.wettree', { height: 30, wide: 5.6, train: 13, gap: .34, form: 0, falls: 6, reach: 3, arms: 0, combs: 1, comb: 2.4, roots: 0, locks: 1, rope: 0, front: 0, hill: false }, o => plant('wettree', 1, o, (bed, k) => dressOf(bed, o, k), haired))
// A piece of the way that leads to it, along x: a white line on the ground, and hair combed away from it to both sides. long: in meters, wide: how far it reaches on each side.
export const partedway = asks('kit.partedway', { long: 3, wide: 5.5, line: .46 }, o => plant('partedway', 3, o, (bed, k) => {
  const level = bed.steps([.06, .16, .4, 1.2]), { rng } = bed, n = [7, 4, 3, 2][level]; bed.dye('foam'); { const m = 4; let was = null; for (let j = 0; j <= m; j++) { const x = mix(-.52, .52, j / m) * o.long, now = [bed.vertex([x, .012, -o.line / 2 * (1 + .10 * Math.sin(5 * x + k))], x, 0), bed.vertex([x, .012, o.line / 2 * (1 + .10 * Math.sin(4 * x + 2 * k))], x, 1)]; if (was) bed.index.push(was[0], was[1], now[0], was[1], now[1], now[0]); was = now } }
  bed.dye('ink'); for (const s of [-1, 1]) for (let layer = 0; layer < 2; layer++) for (let q = 0; q < n; q++) { const x0 = ((q + .5 + .5 * layer) / n - .5) * o.long + rng(-.1, .1), far = o.wide * (layer ? .8 : 1) * rng(.85, 1.1), w = o.long / n * (level ? 1.9 : 1.7), sweep = rng(.7, 1.3), b = rng(TAU); lock(bed, curve([11, 7, 4, 2][level], u => [x0 + sweep * u * u + .10 * Math.sin(5 * u + b) * u, .02 + .10 * Math.sin(Math.PI * Math.min(1, u * 1.6 + .1)) * (1 - u) + .03 * layer * (1 - u), s * (o.line * .42 + far * u)]), swell(w, { root: .8, belly: .3 }), .075, [0, 1, 0], { i: q + 3 * layer + (s > 0 ? 9 : 0), sides: 4, open: true }) }
}, haired))
// The ground itself is a head. One goes up a white line, and only from above, looking back, one sees where one has been. dome(d): how high it is, so far from its middle. The land and the hair on it use the same function.
export const HEAD = { r: 24, high: 6.6 }
export const dome = d => HEAD.high * Math.max(0, 1 - (d / HEAD.r) ** 2) ** .85
// Its edge is too steep to walk up. So where the line comes and where it goes, the head has a brow: a low ridge along the line, on which one gets up slowly. x: across the line, z: along it, from the middle. brow: how high the ridge is at the edge of the head.
export const BROW = 1.9
export const skull = (x, z) => { const a = Math.abs(z), ridge = a > 18 ? mix(BROW, dome(18), clamp((HEAD.r - a) / (HEAD.r - 18))) * soft(9, 3, Math.abs(x)) : 0; return Math.max(dome(Math.hypot(x, z)), ridge) }
// All hair on it is combed from the line to both sides, down to where the head goes into the ground. z runs along the line: +z is the side from which one comes. y is measured from the top of the dome.
// slope: how high the ground is in front of the head, for every two meters from its edge on, left of the line, on it, and right of it: [[-5 m, 0, 5 m], …], measured from the top of the dome. There the line begins, thin, and at first there are only a few hairs beside it.
const SIDE = 5, STEP_ = 2
export const headhair = asks('kit.headhair', { line: .80, knot: 6.2, every: 1.1, slope: null }, o => plant('headhair', 1, o, bed => {
  const level = bed.steps([.06, .16, .42, 1.4]), { rng } = bed, r = HEAD.r, y = (x, z, m = 0) => skull(x, z) - dome(0) + m, every = o.every * [1, 1.35, 2.1, 3.4][level], n = Math.round(2 * r / every)
  // The line itself, over the front and over the back, a little uneven, as a parting is.
  bed.dye('foam'); for (const s of [1, -1]) { const m = [26, 14, 8, 5][level], w = o.line / 2 * (level > 1 ? 1.25 : 1); let was = null; for (let j = 0; j <= m; j++) { const u = j / m, z = s * mix(o.knot * .82, r * 1.01, u), b = .10 * Math.sin(.9 * z) * (1 - u), a = w * (1 + .16 * Math.sin(2.3 * z)) * (u > .9 ? mix(1, .3, (u - .9) / .1) : 1), now = [bed.vertex([b - a, y(0, z, .035), z], z, 0), bed.vertex([b + a, y(0, z, .035), z], z, 1)]; if (was) s > 0 ? bed.index.push(was[0], now[0], was[1], was[1], now[0], now[1]) : bed.index.push(was[0], was[1], now[0], was[1], now[1], now[0]); was = now } }
  bed.dye('ink'); for (let layer = 0; layer < (level > 2 ? 1 : 2); layer++) for (let q = 0; q < n; q++) for (const s of [-1, 1]) {
    const z0 = ((q + .5 + .5 * layer) / n - .5) * 2 * r * .985 + rng(-.12, .12), edge = Math.sqrt(Math.max(1, (r * 1.03) ** 2 - z0 * z0)), x0 = Math.abs(z0) < o.knot ? Math.sqrt(o.knot ** 2 - z0 * z0) * .9 : o.line * .45, far = Math.max(1, (edge - x0) * (layer ? rng(.62, .84) : rng(.94, 1.04))), w = every * (level ? 2.3 : 2.05) * rng(.9, 1.15), sweep = rng(-.5, 1.1) - .10 * z0, b = rng(TAU)
    const at = u => { const x = s * (x0 + far * u), z = z0 + sweep * u * u + .14 * Math.sin(6 * u + b) * u; return [x, y(x, z, .015 + (.05 * layer + .15 * (1 - u)) * soft(0, .16, u)), z] }
    lock(bed, curve([13, 8, 5, 3][level], at), swell(w, { root: .82, belly: .4, blunt: .34 }), u => .03 + .09 * soft(0, .14, u), [0, 1, 0], { i: q + 3 * layer + (s > 0 ? 11 : 0), sides: 4, open: true })
  }
  // From farther away the ground is drawn with fewer corners, and its slopes come up a little. Whatever lies on it lies higher then, or it would be gone.
  if (o.slope) { const lift = [.05, .15, .34, .8][level]
    const S = o.slope, end = r + STEP_ * (S.length - 1), G = (x, z) => { const t = clamp((z - r) / STEP_, 0, S.length - 1.001), k = Math.floor(t), f = t - k, a = clamp(Math.abs(x) / SIDE), q = x < 0 ? 0 : 2; return mix(mix(S[k][1], S[k][q], a), mix(S[k + 1][1], S[k + 1][q], a), f) }, grown = z => soft(end, r + 4, z), m = [34, 18, 9, 5][level]; let was = null
    bed.dye('foam'); for (let j = 0; j <= m; j++) { const z = mix(r * .985, end, j / m), b = .16 * Math.sin(.42 * z + 1) * (1 - grown(z)), a = o.line / 2 * (level > 1 ? 1.25 : 1) * mix(.22, 1, grown(z)) * (1 + .14 * Math.sin(2.3 * z)), now = [bed.vertex([b - a, G(b - a, z) + lift, z], z, 0), bed.vertex([b + a, G(b + a, z) + lift, z], z, 1)]; if (was) bed.index.push(was[0], now[0], was[1], was[1], now[0], now[1]); was = now }
    bed.dye('ink'); const many = Math.round((end - r) / every * 1.15); for (let layer = 0; layer < (level > 2 ? 1 : 2); layer++) for (let q = 0; q < many; q++) for (const s of [-1, 1]) {
      const z0 = r + (end - r) * (q + .5 + .4 * layer) / many + rng(-.2, .2), k = grown(z0); if (rng() > .30 + .9 * k) continue; const far = mix(.7, SIDE, k) * (layer ? rng(.55, .8) : rng(.85, 1)), w = every * mix(.5, 1.9, k) * rng(.8, 1.15), sweep = rng(.1, 1) * mix(.5, 1.4, k), b = rng(TAU), x0 = o.line * .42 * mix(.3, 1, k)
      lock(bed, curve([10, 6, 4, 2][level], u => { const x = s * (x0 + far * u), z = Math.min(end, z0 + sweep * u * u + .10 * Math.sin(6 * u + b) * u); return [x, G(x, z) + lift + (.03 + .04 * layer + .10 * (1 - u)) * soft(0, .16, u), z] }), swell(w, { root: .7, belly: .35, blunt: .12 }), u => .02 + .07 * soft(0, .14, u), [0, 1, 0], { i: q + 3 * layer + (s > 0 ? 7 : 0), sides: 4, open: true })
    }
  }
}, haired))
// #endregion
export const works = { combtree, eldest, wettree, partedway, headhair }
