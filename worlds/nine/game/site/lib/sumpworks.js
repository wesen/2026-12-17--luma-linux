// The Sump: what stands in its black water only once. The Pumps, a mast that has sunk to its knees, and the stumps of pillars.
import { part, asks, points, live, random, mix, clamp } from './core.js'
import { plant, add, unit, golden, TAU } from './undergrowth.js'
import { flat, wire, bead, tag, box, pane, curve, bend, soft, GRAYS } from './growths.js'

const here = points([[0, 0]]), cast_ = p => p.marks('metal').tint('slate').shade('ink'), stone_ = p => p.marks('stone').tint('stone').shade('ink')
// A ring that lies around a pipe, seen from every side: a short piece of a wider pipe. d: the direction of the pipe.
const flange = (bed, p, d, r, l = .12) => bed.stem([add(p, d, -l / 2), add(p, d, l / 2)], r, { sides: 7, cap: true })

// #region pumps
// Eight pumps stand around a well and hum, each of them a little higher than the one before. They lift the water that runs down there, and nobody knows from where. Caps grow on them, and their gills glow one after the other, once around the ring.
// One of them is out of step.
const pumpOf = (bed, o, k) => {
  const { rng, level } = bed, few = level > 1, S = few ? 7 : 12, H = 3.3 + .22 * ((k * 5) % 4), wet = -1.5, up = .42, ring = (r, y0, y1, dye) => { bed.dye(dye); bed.spun([0, 0, 0], [[r, y0], [r, y1]], { sides: S }) }
  bed.dye('stone'); box(bed, [0, wet, 0], [2.2, up - wet, 2.2]); if (!few) { bed.dye('ridge'); box(bed, [0, up - .02, 0], [2.36, .12, 2.36]) }
  bed.dye('slate').spun([0, up, 0], few ? [[.95, 0], [.78, .4], [.78, H * .55], [.6, H * .8], [.3, H]] : [[1, .10], [1, .28], [.76, .36], [.76, H * .46], [.92, H * .48], [.92, H * .55], [.70, H * .58], [.62, H * .80], [.80, H * .82], [.80, H * .88], [.40, H * .95], [.36, H]], { sides: S })
  if (!few) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, p = r => [r * Math.sin(a), 0, r * Math.cos(a)]; bed.dye('ridge').stem([add(p(.79), [0, up + .3, 0]), add(p(.79), [0, up + H * .46, 0])], .045); if (!level) for (const y of [.12, H * .49, H * .83]) { bed.dye('foam'); box(bed, add(p(y < 1 ? .93 : y < H * .6 ? .86 : .74), [0, up + y + (y < 1 ? .16 : .12), 0]), [.07, .06, .07], { turn: a }) } }
  // The pipe: out of its head, over to the well, and down.
  const T = up + H, P = [[0, T - .1, 0], [0, T + .7, 0], [0, T + 1.15, .5], [0, T + 1.18, 1.6], [0, T + 1.12, o.far - .9], [0, T + .85, o.far - .15], [0, T, o.far + .06], [0, 1.2, o.far + .06], [0, -.4, o.far + .06]], R = .27 + .03 * (k % 3)
  bed.dye(GRAYS[k % 5]).stem(few ? [P[0], P[2], P[4], P[6], P[8]] : bend(P, level ? 12 : 24), R, { sides: 7, along: [0, 4] }); if (!few) for (const [y, z] of [[T + 1.17, 1.3], [T + 1.15, o.far * .5], [T + 1.12, o.far - 1.2]]) { bed.dye('ridge'); flange(bed, [0, y, z], [0, 0, 1], R * 1.42) } if (!few) { bed.dye('ridge'); flange(bed, [0, T + .32, 0], [0, 1, 0], R * 1.45); flange(bed, [0, 2.1, o.far + .06], [0, 1, 0], R * 1.42) }
  // What one of us would touch: a wheel, a dial, and a lamp that says that it runs.
  if (!few) { const y = up + H * .30, at = a => [-.80 - .30, y + .36 * Math.sin(a), .36 * Math.cos(a)]; bed.dye('foam'); bed.stem(Array.from({ length: 13 }, (_, i) => at(i / 12 * TAU)), .032); for (let i = 0; i < 3; i++) bed.stem([at(i * TAU / 6), at(i * TAU / 6 + TAU / 2)], .02); bed.dye('stone').stem([[-.7, y, 0], [-1.14, y, 0]], .05) }
  bed.dye('dark'); box(bed, [.36, up + H * .60, -.72], [.44, .52, .22]); bed.dye('foam'); pane_(bed, [.36, up + H * .60 + .32, -.845], .24, .2); bed.dye(k === o.late ? 'red@8.9' : 'light@8.9'); pane_(bed, [.36, up + H * .60 + .10, -.845], .13, .07)
  // Caps: on the head, on the shoulders, along the pipe. along: the place in the round.
  const round = k / 8 * TAU / 12, caps = few ? 3 : 7, tint = 'wine'; for (let i = 0; i < caps; i++) {
    const a = i * golden + k, on = i < 4 ? [(.30 + .62 * (i > 0)) * Math.sin(a), up + H * [1.02, .86, .54, .30][i], (.30 + .62 * (i > 0)) * Math.cos(a)] : [.16 * Math.sin(a), T + 1.28, .9 + (i - 4) * 1.45 + rng(.5)], W = [1.05, .74, .60, .48, .56, .40, .5][i] * rng(.85, 1.2) * (few ? 1.25 : 1), c = [on[0] * 1.35, on[1] + .22 + .3 * rng(), on[2] * 1.12], l = [.22 * Math.sin(a), .22 * Math.cos(a)]
    if (!few) { bed.dye('stain').stem([on, [mix(on[0], c[0], .8), mix(on[1], c[1], .45), mix(on[2], c[2], .8)], c], u => .10 * W + .05 * (1 - u), { sides: 5 }) } bed.dye(i % 2 ? 'ridge' : 'stain').spun(c, few ? [[W, 0], [W * .5, W * .32], [0, W * .4]] : [[W, 0], [W * .97, W * .10], [W * .72, W * .27], [W * .34, W * .38], [0, W * .42]], { sides: few ? 7 : 12, lean: l, turn: a, wild: .09 })
    bed.dye(`${tint}@4.97`).spun(c, [[W * .14, -.10 * W], [W * .60, -.035 * W], [W * .95, 0]], { sides: few ? 7 : 12, lean: l, turn: a, wild: .09, along: [round, round, round] }); if (!few) bed.dye(`${tint}@4.9`).spun(c, [[W * .97, -.012 * W], [W * 1.02, .02 * W]], { sides: 12, lean: l, turn: a, wild: .09, along: [round, round] })
  }
  // Threads hang from the pipe, and the hoses that lead to the next pump have fallen into the water.
  if (level < 3) for (let i = 0; i < bed.count(8, 3); i++) { const z = mix(.8, o.far - .6, (i * .618 + .2 * k) % 1), l = rng(.4, 2.3), e = [rng(-.12, .12), T + .9 - l, z + rng(-.1, .1)]; bed.dye(GRAYS[i % 5]); wire(bed, [[0, T + .92, z], [e[0] * .4, T + .9 - l * .5, z + .05], e], .014); bed.dye(i % 4 === 3 ? 'petal@3.9' : 'mint@3.9'); bead(bed, e, .045, 1.8, i / 8) }
  if (level < 2) for (const s of [-1, 1]) { bed.dye(s > 0 ? 'slate' : 'ridge'); const pts = bend([[s * .7, up + .8, -.5], [s * 1.5, up + .5, -.8], [s * 2.2, -.1, -.5], [s * 3.4, -.5, 0]], 9); bed.stem(pts, .11, { sides: 5 }); if (s > 0 && k % 2) { bed.dye('mint@2.9'); flat(bed, pts.map(p => add(p, [0, .115, 0])), .05, [0, 0, 1]) } }
}
function pane_(bed, [x, y, z], w, h) { const v = [[1, -1], [-1, -1], [-1, 1], [1, 1]].map(([a, b]) => bed.vertex([x + a * w / 2, y + b * h / 2, z], .5, .5)); bed.index.push(v[0], v[1], v[2], v[0], v[2], v[3]) }
// The well: a ring of concrete that stands out of the water. Inside of it, the light of the building comes up every nine seconds.
const wellOf = (bed, o) => {
  const { rng, level } = bed, R = o.well, S = 32, up = 1.35
  bed.dye('stone').spun([0, 0, 0], [[R + .55, -1.6], [R + .55, up - .3], [R + .70, up - .3], [R + .70, up], [R, up], [R, .02]], { sides: S }); bed.dye('ink').spun([0, .03, 0], [[0, 0], [R + .02, .0]].reverse(), { sides: S })
  bed.dye('flower@9.95').spun([0, 0, 0], [[R - .02, .10], [R - .03, .42]], { sides: S }); bed.dye('mint@4.9').spun([0, 0, 0], [[R - .02, up - .36], [R - .03, up - .29]], { sides: S })
  if (level < 2) for (let i = 0; i < 24; i++) { const a0 = i / 24 * TAU, a1 = (i + .5) / 24 * TAU, q = (a, y) => bed.dye('ink').vertex([(R + .715) * Math.sin(a), y, (R + .715) * Math.cos(a)], .5, .5), v = [q(a0, up - .27), q(a1, up - .27), q(a1 + .07, up - .03), q(a0 + .07, up - .03)]; bed.index.push(v[0], v[1], v[2], v[0], v[2], v[3]) }          // stripes around its rim
}
// The arm of a pump goes up and down. rock: how far, in degrees.
const armOf = bed => { bed.dye('ridge'); box(bed, [0, -.14, .2], [.24, .28, 3.7]); bed.dye('stone'); box(bed, [0, -.46, -1.5], [.62, .92, .5]); bed.dye('slate').stem([[0, 0, 2], [0, -2.1, 2.02]], .06, { sides: 5 }); bed.dye('light@8.8'); box(bed, [0, .15, 1.96], [.09, .08, .09]) }
export const pumps = asks('kit.pumps', { count: 8, radius: 9.6, well: 3.4, late: 5 }, o => {
  const each = Array.from({ length: o.count }, (_, k) => plant(`pump${k}`, 1, { ...o, far: o.radius - o.well + .5 }, bed => pumpOf(bed, { ...o, far: o.radius - o.well + .5 }, k), cast_)), arm = plant('pumparm', 1, {}, armOf, cast_), at = k => { const a = (k + .5) / o.count * 360; return { a, x: o.radius * Math.sin(a / 360 * TAU), z: o.radius * Math.cos(a / 360 * TAU) } }
  let all = part('pumps').emit(plant('well', 1, o, bed => wellOf(bed, o), stone_), here); each.forEach((p, k) => { const { a, x, z } = at(k); all = all.emit(p, points([[x, z, a + 180]])) })
  // Post and arm stand on the outer side of every second pump.
  return all.emit(part('arms').emit(plant('armpost', 1, {}, bed => { bed.dye('stone'); box(bed, [0, -1.5, 0], [.9, 1.9, .9]); bed.dye('slate'); for (const s of [-1, 1]) bed.stem([[s * .34, .3, .3], [s * .16, 3.3, 0]], .07, { sides: 5 }); for (const s of [-1, 1]) bed.stem([[s * .34, .3, -.3], [s * .16, 3.3, 0]], .07, { sides: 5 }) }, cast_), here)
    .emit(arm.follow([0, 3.35, 0]).tilt(live(({ t, up }) => { const k = up.i * 2, late = k === o.late - 1; return 11 * Math.sin(TAU * (t / (late ? 9.4 : 8) - k / o.count)) })), here), points([0, 2, 4, 6].map(k => { const { a } = at(k + .5), r = o.radius + .4; return [r * Math.sin(a / 360 * TAU), r * Math.cos(a / 360 * TAU), a + 90] })))
})
// #endregion

// #region sunkmast
// A mast that once stood upright. Now it leans, and half of it is under water. Its lamp still blinks, and nobody comes any more to see what it means.
export const sunkmast = asks('kit.sunkmast', { height: 17, lean: 17 }, o => plant('sunkmast', 2, o, (bed, k) => {
  const { rng, level } = bed, H = o.height, w = y => mix(1.5, .34, clamp(y / H)), tan = Math.tan(o.lean / 360 * TAU), P = (s, q, y) => [s * w(y) / 2 + y * tan, y - 1.6, q * w(y) / 2], n = level > 1 ? 5 : 11, legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  for (const [s, q] of legs) { bed.dye('slate'); bed.stem([P(s, q, 0), P(s, q, H * .5), P(s, q, H)], level > 1 ? .09 : .06, { sides: 4 }) }
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { if (level > 1 && j % 2) continue; const a = legs[j], b = legs[(j + 1) % 4], y0 = H * i / n, y1 = H * (i + 1) / n; bed.dye(j % 2 ? 'ridge' : 'slate'); bed.stem([P(...a, y0), P(...b, y1)], .028); if (level < 2) bed.stem([P(...a, y1), P(...b, y1)], .028) }
  const top = [H * tan, H - 1.6, 0]; bed.dye('ridge'); for (const [i, l] of [2.4, 1.7, 1.1].entries()) bed.stem([add(top, [-l * .5, -.5 - .55 * i, -.2]), add(top, [l * .5, -.42 - .55 * i, .2])], .03); bed.dye('stone').spun(add(top, [0, .05, 0]), [[.17, 0], [.2, .1], [.05, .14]], { sides: 8 }); bed.dye('red@5.9'); bead(bed, add(top, [0, .32, 0]), .15, 1.25)
  for (let i = 0; i < 3; i++) { const e = [top[0] + rng(-9, 9), -1.4, rng(-9, 9)]; bed.dye('stain'); wire(bed, [add(top, [0, -1.4 - i, 0]), [mix(top[0], e[0], .5), H * .36, mix(0, e[2], .5)], e], .018) }
  if (level < 3) for (let i = 0; i < bed.count(20, 6); i++) { const u = .12 + .8 * ((i * .618) % 1), y = u * H, s = i % 2 ? 1 : -1, p = P(s, i % 3 ? 1 : -1, y), l = rng(.3, 1.8), e = add(p, [rng(-.1, .1), -l, rng(-.1, .1)]); bed.dye(GRAYS[i % 5]); wire(bed, [p, add(p, [.03, -l / 2, 0]), e], .014); bed.dye(i % 5 === 4 ? 'petal@3.9' : 'mint@3.9'); bead(bed, e, .045, 1.8, i / 20) }
}, cast_))
// #endregion

// #region rafts
// Mats that float: a plate of foam or tin, and what lives on it has grown over its edge. Only the rim glows, so from afar one sees a ring on the black water.
export const raft = asks('kit.raft', { wide: 1.2, tint: 'mint' }, o => plant('raft', 4, o, (bed, k) => {
  const { rng, level } = bed, n = level > 2 ? 1 : 2 + k % 3; for (let i = 0; i < n; i++) {
    const a = i * golden + k, d = i ? o.wide * rng(.5, .9) : 0, r = o.wide * (i ? rng(.18, .34) : rng(.42, .6)), at = [d * Math.sin(a), .035, d * Math.cos(a)], m = [15, 10, 7, 6][level], gap = rng(TAU), P = (q, y, s) => [at[0] + r * s * (1 + .08 * Math.sin(3 * q + k)) * Math.sin(q), at[1] + y, at[2] + r * s * (1 + .08 * Math.sin(3 * q + k)) * Math.cos(q)]
    const c = bed.dye(i % 2 ? 'ridge' : 'dark').vertex(at, 0, .5), rim = Array.from({ length: m + 1 }, (_, j) => bed.vertex(P(gap + (TAU - .5) * j / m, .0, 1), 1, j / m)); for (let j = 0; j < m; j++) bed.index.push(c, rim[j], rim[j + 1])
    if ((i + k) % 2 === 0 || !i) { bed.dye(`${o.tint}@4.42`); flat(bed, curve(m, u => P(gap + (TAU - .5) * u, .03, 1)), level > 1 ? .07 : .04, [0, 1, 0], [0, .3]) }
    if (level < 2 && i === 0 && k % 2) for (let q = 0; q < 4; q++) { const b = q * golden, p = [at[0] + r * .4 * Math.sin(b), at[1], at[2] + r * .4 * Math.cos(b)], h = rng(.10, .26); bed.dye('stain').stem([p, add(p, [.02, h, 0])], .012); bed.dye('petal@4.9'); bead(bed, add(p, [.02, h + .03, 0]), .034, 1.5, q / 4) }
  }
}, p => p.marks('plain').tint('ridge').shade('ink')))
// #endregion
// #region sticklamp
// A lamp of the people who live here: a bent rod, and on it a tin with a light in it. They stick it into whatever holds, one every few steps, so that nobody goes into the water.
export const sticklamp = asks('kit.sticklamp', { height: 1.9 }, o => plant('sticklamp', 3, o, (bed, k) => {
  const { rng, level } = bed, H = o.height, l = rng(.24, .34), top = [0, H * .93, l]; bed.dye('slate').stem(bend([[0, -.4, 0], [.02, H * .5, -.02], [0, H * .97, .03], [0, H * 1.03, l * .5], top], level > 1 ? 3 : 7), .022, { sides: 4 }); if (level < 2) { bed.dye('stone'); box(bed, [0, -.02, 0], [.16, .10, .16]) }
  bed.dye('stain'); wire(bed, [top, add(top, [0, -.07, 0])], .008); bed.dye(k % 2 ? 'stone' : 'ridge').spun(add(top, [0, -.24, 0]), level > 1 ? [[.13, 0], [0, .17]] : [[.14, 0], [.125, .03], [.075, .11], [.03, .17]], { sides: 9 }); bed.dye('light@5.95').spun(add(top, [0, -.33, 0]), [[.02, 0], [.062, .03], [.062, .10], [.03, .13]], { sides: 7 }); if (level < 2) { bed.dye('ridge').spun(add(top, [0, -.355, 0]), [[0, 0], [.075, .01], [.075, .03], [.0, .035]], { sides: 7 }); if (k === 1) { bed.dye('foam'); tag(bed, [0, H * .62, .025], .2, -1.4, .1, .16) } }
}, cast_))
// #endregion
export const works = { pumps, sunkmast, raft, sticklamp }
