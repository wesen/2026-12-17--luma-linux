// Growths: what grows in a building that nobody ever told to stop. Every one of them is something between a cable and a plant.
// By lamp one sees what it is made of: hoses, flat cable, tags, glass and wire, all of it gray. In the dark one sees only where it lives: tips, seams, beads and gills (alive.js says how each of these lights behaves).
// So each is a drawing in black and white, and in it a sparse pattern of light. Most of it stays dark, because dark mass is as important as light.
// They are written like the undergrowth of the island: one surface each, colors at its corners, several variants, and four levels for near and far. A color such as 'mint@.8' glows.
import { asks, mix, clamp, noise } from './core.js'
import { plant, towards, unit, cross, add, golden, TAU } from './undergrowth.js'

// ---------------------------------------------------------------- the hands: what all of them are made of

// #region hands
const soft = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }, lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t))
const curve = (n, at) => Array.from({ length: n + 1 }, (_, j) => at(j / n))
// A flat cable: a strip along points. side: the direction in which its width lies, or a lambda from 0 to 1 for one that turns.
function flat(bed, pts, wide, side, along = [0, 1]) {
  const n = pts.length - 1; let was = null
  pts.forEach((p, j) => { const u = j / n, s = typeof side === 'function' ? side(u) : side, w = (typeof wide === 'function' ? wide(u) : wide) / 2, k = mix(...along, u), here = [bed.vertex(add(p, s, -w), k, 0), bed.vertex(add(p, s, w), k, 1)]; if (was) bed.index.push(was[0], was[1], here[0], was[1], here[1], here[0]); was = here })
  return pts[n]
}
// A cable that hangs, seen from any side: a tube with three sides from near, and from afar a strip that is a little wider.
const wire = (bed, pts, r, sides = 3) => bed.level > 1 ? flat(bed, [pts[0], pts[pts.length >> 1], pts.at(-1)], typeof r === 'function' ? u => 2.2 * r(u) : 2.2 * r, [Math.cos(pts[0][0] * 9), 0, Math.sin(pts[0][0] * 9)]) : bed.stem(pts, r, { sides })
// A bead: a drop of light, or a berry. Eight triangles, and six from afar.
function bead(bed, [x, y, z], r, high = 1, along = .5) {
  const n = bed.level > 1 ? 3 : bed.level ? 4 : 6, top = bed.vertex([x, y + r * high, z], along, .5), low = bed.vertex([x, y - r * high, z], along, .5), ring = Array.from({ length: n }, (_, i) => bed.vertex([x + r * Math.sin(i / n * TAU), y, z + r * Math.cos(i / n * TAU)], along, i / n))
  for (let i = 0; i < n; i++) { const q = (i + 1) % n; bed.index.push(ring[i], ring[q], top, ring[q], ring[i], low) }
}
// A tag, or a small plate: one corner is cut off, and it has a hole where it was tied on. It begins at a point and goes on in a direction.
function tag(bed, at, turn, rise, w, h, { hole = 'ink', cut = .3 } = {}) {
  const d = towards(turn, rise), s = [Math.cos(turn), 0, -Math.sin(turn)], P = (a, b, k = 0) => { const p = add(add(at, s, a * w / 2), d, b * h); return k ? add(p, cross(d, s), k) : p }, v = (a, b) => bed.vertex(P(a, b), b, a / 2 + .5)
  if (bed.level > 1) { const [a, b, c, e] = [v(-1, 0), v(1, 0), v(1, 1), v(-1, 1)]; bed.index.push(a, b, c, a, c, e); return }
  const [a, b, c, e, f] = [v(-1, 0), v(1, 0), v(1, 1 - cut), v(1 - 1.4 * cut, 1), v(-1, 1)]; bed.index.push(a, b, c, a, c, e, a, e, f)
  if (!bed.level && hole) { const own = bed.list[bed.now]; bed.dye(hole); for (const k of [-.004, .004]) { const q = [[-.16, .16], [0, .09], [.16, .16], [0, .25]].map(([a, b]) => bed.vertex(P(a, b, k), b, .5)); bed.index.push(q[0], q[1], q[2], q[0], q[2], q[3]) } bed.dye(own) }
}
// A box with sharp edges: every face has corners of its own. at: the middle of its floor. under: with a lower side, for whatever hangs above somebody's head. Without one, one sees into it from below, and a lamp shows the color of its shadow.
function box(bed, at, [w, h, d], { turn = 0, tilt = 0, roll = 0, under = false } = {}) {
  const c = Math.cos(turn), s = Math.sin(turn), ct = Math.cos(tilt), st = Math.sin(tilt), cr = Math.cos(roll), sr = Math.sin(roll), P = (a, b, e) => { let x = a * w / 2, y = b * h, z = e * d / 2; [y, z] = [y * ct - z * st, y * st + z * ct]; [x, y] = [x * cr - y * sr, x * sr + y * cr]; return [at[0] + x * c + z * s, at[1] + y, at[2] + z * c - x * s] }
  for (const q of [[[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]], [[1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1]], [[1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1]], [[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], ...under ? [[[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1]]] : []]) { const v = q.map((p, i) => bed.vertex(P(...p), i > 1 ? 1 : 0, i % 3 ? 1 : 0)); bed.index.push(v[0], v[1], v[2], v[0], v[2], v[3]) }
}
const GRAYS = ['slate', 'ridge', 'stain', 'slate', 'far']
// A small window or a lamp: two triangles that look to the front. And a smooth line through points in space.
function pane(bed, [x, y, z], w, h, along = .5) { const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => bed.vertex([x + a * w / 2, y + b * h / 2, z], along, .5)); bed.index.push(v[0], v[1], v[2], v[0], v[2], v[3]) }
const bend = (P, n) => curve(n, u => { const t = u * (P.length - 1), i = Math.min(P.length - 2, Math.floor(t)), f = t - i, [a, b, c, d] = [-1, 0, 1, 2].map(k => P[clamp(i + k, 0, P.length - 1)]); return b.map((_, q) => .5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f * f * f)) })
export { flat, wire, bead, tag, box, pane, curve, bend, soft, GRAYS }
// #endregion

// ---------------------------------------------------------------- Cable Wood

// #region cabletree
// A tree that is a bundle of cables. They come together out of the ground, wind around each other, and part again high above, where they lie over the wood like a roof. Tags and loose ends hang from it.
// In the seams between some of them run pulses, from the crown down into the ground, or the other way.
// spreads: how far its roots reach, 1 as usual. gap: half of the angle, in radians, in which no root lies in front of it (towards +z). stilts: it stands on its roots like on legs, so many meters above the ground, and a way of twice spread leads through below it, along z.
const treeOf = (bed, k, o) => {
  const { rng, level } = bed, H = o.height, R = o.wide / 2, n = o.strands, turn = rng(TAU), twist = rng(.8, 1.6) * (k % 2 ? 1 : -1), neck = .68 * H, lean = [rng(-.045, .045) * H, rng(-.045, .045) * H]
  const axis = y => { const u = Math.max(0, y) / neck; return [lean[0] * u * u + .010 * H * Math.sin(4 * u + k), lean[1] * u * u + .010 * H * Math.sin(3.3 * u + 2 * k)] }, wide = y => R * (1 + .75 * Math.exp(-Math.max(0, y) / (.9 * R)) - .22 * soft(0, .8 * neck, y) + .26 * soft(.86 * neck, neck, y))
  const each = Array.from({ length: n }, (_, i) => ({ a: turn + (i + rng(-.16, .16)) / n * TAU, r: rng(.9, 1.12), gray: rng.pick(GRAYS), out: rng(1.5, 3.4), high: rng(.35, 1), bow: rng(-1, 1) }))
  // The trunk is one surface with a ridge for every cable.
  const S = o.stilts ?? 0, rows = (S ? [[.96, 1, 1.12, 1.35, 1.7, 2.2], [.96, 1.05, 1.5], [1, 1.5], [1]][level].map(v => v * S).filter(y => y < .5 * H).concat([.56 * H, .63 * H, neck].slice(level ? 1 : 0)) : [[-.7, .25, .9, 1.9, 3.2, 5, 7.5, 11, .56 * H, .63 * H, neck], [-.7, .4, 1.5, 3.4, 7, .5 * H, neck], [-.7, .8, 3.4, neck], [-.7, 1.6, neck]][level]), m = [4, 3, 1, 1][level], cols = level > 2 ? 7 : n * m, first = bed.along.length
  for (const [j, y] of rows.entries()) { const [x, z] = axis(y), w = wide(y) * (S && !j ? .2 : 1); for (let i = 0; i <= cols; i++) { const q = level > 2 ? { a: turn + i / 7 * TAU, r: 1, gray: 'ridge' } : each[Math.floor(i / m) % n], f = level > 2 ? .5 : i % m / m, a = q.a + f / n * TAU * (level > 2 ? 0 : 1) + twist * Math.max(0, y) / neck, round = level > 1 ? .9 : Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2)), r = w * (level > 1 ? .95 : mix(.80, q.r, round)); bed.dye(f ? q.gray : level > 1 ? q.gray : 'dark').vertex([x + r * Math.sin(a), y, z + r * Math.cos(a)], y / 7, i / cols * 3) } }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < cols; i++) { const a = first + j * (cols + 1) + i, b = a + cols + 1; bed.index.push(a, a + 1, b, a + 1, b + 1, b) }
  const on = (i, y, more = 0) => { const [x, z] = axis(y), a = each[i % n].a + twist * Math.max(0, y) / neck, r = wide(y) * (.86 + more); return [x + r * Math.sin(a), y, z + r * Math.cos(a)] }
  // Seams with pulses: a thin strip in the groove between two cables. One tree has many of them, one has a single one, and the third stays dark.
  if (o.lit && k < 2 && level < 3) for (const i of (k ? [2] : [0, Math.floor(n * .25), Math.floor(n * .5), Math.floor(n * .8)]).slice(0, level > 1 ? 2 : 4)) { const pts = curve(bed.pieces(9, 5), u => on(i, mix(S * 1.1 + .2, neck * .96, u), .03)); bed.dye(k ? 'petal@2.85' : 'mint@2.85'); flat(bed, pts, (level > 1 ? .05 : .035) * o.wide, u => { const a = each[i].a + twist * mix(.2, neck, u) / neck; return [Math.cos(a), 0, -Math.sin(a)] }) }
  // Where the cables go into the ground, each of them finds its own way.
  if (S) for (let i = 0; i < n; i += level > 1 ? 3 : level ? 2 : 1) {
    const side = i % 2 ? 1 : -1, q = each[i], a = side * TAU / 4 + (i / n - .5) * 2.1 * (i % 4 > 1 ? 1 : -1), far = o.spread + (i * .618 % 1) * .55 * o.spread, r0 = wide(S * 1.7) * .8, at = (b, r, y) => [r * Math.sin(b), y, r * Math.cos(b)], fat = R * (.26 + .12 * (q.r - 1) * 5) * (level > 1 ? 1.6 : level ? 1.3 : 1)
    const pts = bend([at(a * .8, r0 * .8, S * 2), at(a * .9, r0 * 1.02, S * 1.5), at(a, mix(r0, far, .62), S * 1.08 + .8 * q.bow), at(a + .1 * q.bow, far * .98, S * .5), at(a + .16 * q.bow, far * 1.1, .2), at(a + .2 * q.bow, far * 1.5 + q.out, -.5)], level > 1 ? 4 : bed.pieces(9, 6)); bed.dye(q.gray).stem(pts, u => fat * (1.1 - .5 * u), { sides: 5, along: [0, 3] })
    if (o.lit && i % 3 === 0 && level < 2) { bed.dye(i % 2 ? 'mint@2.9' : 'petal@2.9'); flat(bed, pts.map(([x, y, z], j) => { const l = Math.hypot(x, z) || 1, r = fat * (1.13 - .5 * j / (pts.length - 1)); return [x - x / l * r * .75, y - r * .65, z - z / l * r * .75] }), .10, [0, 0, 1], [1, 0]) }
  } else if (level < 3) for (let i = 0; i < n; i += level > 1 ? 2 : 1) for (let two = 0; two < (level ? 1 : 2); two++) {
    if (o.gap && Math.cos(each[i].a) > Math.cos(o.gap)) continue
    const q = two ? { ...each[i], bow: each[(i + 3) % n].bow - .8, out: each[(i + 5) % n].out * 1.15, high: each[i].high * .7, gray: each[(i + 1) % n].gray } : each[i], a = q.a + (two ? .8 : .3) / n * TAU, L = R * q.out * (o.spreads ?? 1), pts = curve(level > 1 ? 2 : level ? 4 : 6, u => { const s = wide(.5) * .74 + L * u, b = a + q.bow * .5 * u * u; return [s * Math.sin(b), mix(.9 * R * q.high, -.16, u ** .5) + .10 * R * Math.sin(7 * u + 3 * q.a) * (1 - u) * u * 2, s * Math.cos(b)] }), fat = R * (level ? .20 : two ? .11 : .16); bed.dye(q.gray).stem(pts, u => fat * (1 - .5 * u), { sides: 4, along: [0, 2] })
    if (o.lit && k < 2 && !two && i % (k ? 6 : 3) === 1 && level < 2) { bed.dye(k ? 'petal@2.85' : 'mint@2.85'); flat(bed, pts.map((p, j) => add(p, [0, fat * (1.03 - .5 * j / (pts.length - 1)), 0])), .03 * o.wide, u => { const b = a + q.bow * .5 * u * u; return [Math.cos(b), 0, -Math.sin(b)] }, [1, 0]) }
  }
  // Straps that somebody, or something, has put around it, and a box on the bark in which a relay still works.
  if (level < 2) for (const y of S ? [rng(1.7, 2) * S] : [rng(1.7, 2.6), rng(6, 9)]) { const [x, z] = axis(y), w = wide(y) * 1.10; bed.dye('foam').spun([x, y, z], [[w, 0], [w * 1.015, .05], [w, .16]], { sides: 12 }) }
  if (level < 2 && !S) { const y = rng(1.2, 2.2), p = on(3, y, .16), a = each[3].a + twist * y / neck; bed.dye('stone'); box(bed, p, [.42, .6, .2], { turn: a }); bed.dye(k === 1 ? 'light@5.8' : 'mint@4.8'); box(bed, add(p, [Math.sin(a) * .11, .42, Math.cos(a) * .11]), [.07, .05, .03], { turn: a }) }
  // The crown: the cables part, go out and hang down again. Over them lies a mat of everything that has got caught there.
  const [tx, tz] = axis(neck), limbs = Array.from({ length: o.limbs }, (_, i) => { const a = turn + golden * i, L = H * rng(.17, .33) * (i < 2 ? .6 : 1), up = H * rng(.12, .24), sag = H * rng(.03, .12); return { a, L, at: u => [tx + (R * .5 + L * u ** .92) * Math.sin(a + .25 * u), neck - .02 * H + up * Math.sin(Math.min(1, u * 1.3) * Math.PI / 2) - sag * u ** 3, tz + (R * .5 + L * u ** .92) * Math.cos(a + .25 * u)] } }), few = limbs.slice(0, bed.count(o.limbs, 5))
  few.forEach(({ at }, i) => bed.dye(GRAYS[i % 5]).stem(curve(level > 2 ? 2 : bed.pieces(5, 3), at), u => R * (.30 - .20 * u) * (o.limbs / few.length) ** .5, { sides: 4, along: [0, 3] }))
  if (o.roof) for (let i = 0; i < few.length * (level > 2 ? 1 : 2); i++) { const p = few[i % few.length].at(rng(.55, 1)), q = few[(i * 2 + 1) % few.length].at(rng(.45, .98)), sag = H * rng(.015, .06), w = H * rng(.030, .062) * (level > 2 ? 1.5 : 1), d = unit([q[2] - p[2], 0, p[0] - q[0]]), roll = rng(-.5, .5); bed.dye(i % 3 ? 'dark' : i % 2 ? 'ridge' : 'ink'); flat(bed, curve(level > 1 ? 2 : 5, u => [mix(p[0], q[0], u), mix(p[1], q[1], u) - sag * 4 * u * (1 - u) + .01 * H, mix(p[2], q[2], u)]), u => w * (.8 + .4 * Math.sin(3 * u + i)), u => unit([d[0], roll + .3 * Math.sin(4 * u + i), d[2]]), [0, 4]) }
  if (o.roof) few.filter((_, i) => i % 2 === 0).forEach(({ a, L, at }, i) => { const p = at(i % 2 ? .95 : .62), w = H * rng(.09, .15) * (o.limbs / few.length) ** .5; bed.dye(i % 3 ? 'dark' : 'ink').spun([p[0], p[1] + .01 * H, p[2]], level > 1 ? [[w, 0], [w * .4, .035 * H]] : [[w * .35, -.012 * H], [w, -.004 * H], [w * .8, .02 * H], [w * .2, .05 * H]], { sides: 9, turn: a, wild: .42, lean: [rng(-.2, .2), rng(-.2, .2)] }) })
  // What hangs from it: loose ends, some with a plug and some with a tag, and in one tree of three small lights at their tips.
  const h = bed.count(34, 9); for (let i = 0; i < h; i++) {
    const { at } = few[i % few.length], p = at(.35 + .62 * ((i * .618) % 1)), l = H * (i % 7 === 3 ? rng(.18, .34) : rng(.04, .16)), end = [p[0] + rng(-.5, .5), p[1] - l, p[2] + rng(-.5, .5)]; bed.dye(GRAYS[(i * 3) % 5]); wire(bed, [p, [mix(p[0], end[0], .2) + .3 * Math.sin(i), p[1] - .55 * l, mix(p[2], end[2], .2) + .3 * Math.cos(i)], end], .035 * (34 / h) ** .5)
    if (level < 2 && i % 3 === 1) { bed.dye(i % 2 ? 'stone' : 'far'); tag(bed, end, rng(TAU), -1.4, .2, .34) } else if (o.lit && k !== 2 && i % 4 === 0 && level < 3) { bed.dye(i % 8 ? 'mint@3.85' : 'petal@3.85'); bead(bed, add(end, [0, -.05, 0]), (level ? .1 : .08) * (.6 + H / 75), 1.6) }
  }
}
const barked = p => p.marks('bark').tint('slate').shade('ink').fade('stain').sway(.06)
export const cabletree = asks('kit.cabletree', { height: 30, wide: 2.8, strands: 14, limbs: 9, roof: 1, lit: 1, spreads: 1 }, ({ spreads, ...o }) => plant('cabletree', 3, spreads === 1 ? o : { ...o, spreads }, (bed, k) => treeOf(bed, k, { ...o, spreads }), barked))
// The same tree on legs: a way can go through below it. And one that has grown against something, and has no roots on that side.
export const legtree = asks('kit.legtree', { height: 34, wide: 4.4, stilts: 6.6, spread: 4.9, strands: 18, limbs: 11 }, o => plant('legtree', 2, o, (bed, k) => treeOf(bed, k, { roof: 1, lit: 1, ...o }), barked))
export const leantree = asks('kit.leantree', { height: 37, wide: 8.4, strands: 26, limbs: 13, gap: 1.2 }, o => plant('leantree', 1, o, (bed, k) => treeOf(bed, k, { roof: 1, lit: 1, ...o }), barked))
// #endregion

// #region cablestump
// What is left when somebody has cut such a tree: a bundle of cable ends, and in each of them one sees its cores.
export const cablestump = asks('kit.cablestump', { high: .9, wide: 1.7, cables: 11 }, o => plant('cablestump', 3, o, (bed, k) => {
  const { rng, level } = bed, n = bed.count(o.cables, 5), R = o.wide / 2, spots = Array.from({ length: n }, (_, i) => { const a = golden * i + k, r = R * .82 * Math.sqrt((i + .3) / n); return { a, x: r * Math.sin(a), z: r * Math.cos(a), w: R * rng(.24, .36) * (11 / n) ** .4, h: o.high * rng(.55, 1.15) * (1 - .25 * r / R) } })
  spots.forEach(({ a, x, z, w, h }, i) => {
    const s = level > 1 ? 5 : level ? 7 : 9, l = [.12 * Math.sin(a), .12 * Math.cos(a)]; bed.dye(GRAYS[i % 5]).spun([x, -.15, z], [[w * 1.25, 0], [w, .3 * h], [w, h + .15], [w * .8, h + .16]], { sides: s, lean: l, turn: a }); bed.dye('ink').spun([x + l[0] * (h + .16), h + .005, z + l[1] * (h + .16)], [[w * .8, 0], [0, .003]], { sides: s, turn: a })
    if (level < 2) for (let j = 0; j < (level ? 3 : 5); j++) { const b = golden * j, r = w * .5 * Math.sqrt((j + .3) / 5), at = [x + l[0] * (h + .16) + r * Math.sin(b), h - .01, z + l[1] * (h + .16) + r * Math.cos(b)]; bed.dye(i % 4 === k && j < 2 ? 'light@4.6' : j % 2 ? 'foam' : 'stone'); bead(bed, at, w * .15, .8 + rng(.6)) }
  })
  if (level < 3) for (let i = 0; i < 5; i++) { const a = k + i * 1.27, l = R * rng(1.4, 2.6); bed.dye(GRAYS[i % 5]).stem(curve(level > 1 ? 2 : 4, u => [(R * .7 + l * u) * Math.sin(a + .3 * u), mix(.22, -.16, u ** .7) + .06 * Math.sin(9 * u + i), (R * .7 + l * u) * Math.cos(a + .3 * u)]), u => R * (.17 - .08 * u), { sides: 4 }) }
}, p => p.marks('bark').tint('slate').shade('ink')))
// #endregion

// #region knot
// Roots of cable that lie half in the ground. Pulses run through some of them, all in one direction: from the far end to the beginning.
export const knot = asks('kit.knot', { long: 5, strands: 3, thick: .2, lit: 1 }, o => plant('knot', 3, o, (bed, k) => {
  const { rng, level } = bed; for (let i = 0; i < o.strands; i++) {
    const a = (i - (o.strands - 1) / 2) * .5 + rng(-.2, .2), bow = rng(6), long = o.long * rng(.65, 1.1), w = rng(.07, .13) * long, r = o.thick * rng(.7, 1.1), at = u => { const s = long * (u - .05), x = w * Math.sin(5.2 * u + bow) * Math.min(1, 2 * u); return [s * Math.sin(a) + x * Math.cos(a), r * (.62 * Math.sin(8.5 * u + bow) + .12 - 2.3 * u ** 5), s * Math.cos(a) - x * Math.sin(a)] }, pts = curve(bed.pieces(8, 4), at)
    bed.dye(GRAYS[(i + k) % 5]).stem(pts, u => r * (1 - .45 * u) * (level ? 1 : 1 + .05 * Math.sin(60 * u) ** 2), { sides: 5, along: [0, 2] })
    if (o.lit && (i + k) % 2 === 0 && level < 3) { bed.dye(`${i % 2 ? 'petal' : 'mint'}@2.85`); flat(bed, pts.map((p, j) => add(p, [0, r * (1.02 - .45 * j / (pts.length - 1)), 0])), o.thick * (level > 1 ? .5 : .3), [Math.cos(a), 0, -Math.sin(a)], [0, 1]) }
  }
}, p => p.marks('bark').tint('slate').shade('ink')))
// #endregion

// #region fusefruit
// Fuses that have ripened. They hang from the crowns on long wires, a glass between two caps, and a thread glows in some of them. The spot is where the wire begins.
export const fusefruit = asks('kit.fusefruit', { long: 3.2, count: 4, tint: 'light' }, o => plant('fusefruit', 4, o, (bed, k) => {
  const { rng, level } = bed, n = bed.count(o.count, 2); for (let i = 0; i < n; i++) {
    const a = golden * i + k, r = .32 * Math.sqrt(i), x = r * Math.sin(a), z = r * Math.cos(a), l = o.long * mix(1, .45, i / n) * rng(.85, 1.1), s = (.075 + .018 * o.long) * rng(.85, 1.25) * (o.count / n) ** .5, y = -l; bed.dye('stain'); wire(bed, [[x * .2, .05, z * .2], [x * .8, -.5 * l, z * .8], [x, y + 2 * s, z]], .012)
    const on = i === 0 || (i + k) % 3 === 0; bed.dye('stone').spun([x, y + 1.3 * s, z], [[s * .72, 0], [s * .72, .55 * s], [.02, .8 * s]], { sides: 6 }); bed.dye(on ? `${o.tint}@5.85` : 'far').spun([x, y - 1.25 * s, z], [[s * .56, 0], [s * .62, 1.25 * s], [s * .56, 2.55 * s]], { sides: 6, along: [.2, .5, .8] }); if (level < 3) bed.dye('stone').spun([x, y - 1.8 * s, z], [[.01, 0], [s * .72, .1 * s], [s * .72, .6 * s]], { sides: 6 })
  }
}, p => p.marks('plain').tint('stain').shade('ink').sway(.25)))
// #endregion

// #region tagbush
// A bush whose leaves are tags and small plates. Each of them once belonged to something, and says a number.
export const tagbush = asks('kit.tagbush', { size: 1.5, tags: 34 }, o => plant('tagbush', 4, o, (bed, k) => {
  const { rng, level } = bed, S = o.size, stems = bed.count(9, 4), m = bed.count(o.tags, 10), more = (o.tags / m) ** .5, ends = []
  for (let i = 0; i < stems; i++) { const a = golden * i + k, l = S * rng(.55, 1), out = rng(.35, .75), at = u => [l * out * u ** 1.3 * Math.sin(a), l * (1.15 * u - .35 * u * u) - .05, l * out * u ** 1.3 * Math.cos(a)]; ends.push(at); bed.dye(i % 2 ? 'stain' : 'ridge'); wire(bed, curve(level > 1 ? 2 : 4, at), u => .02 * S * (1 - .6 * u)) }
  for (let i = 0; i < m; i++) { const u = .3 + .7 * ((i * .7549) % 1), p = ends[i % stems](u), w = S * rng(.09, .16) * more; bed.dye(i % 5 === 2 ? 'stone' : i % 3 ? 'slate' : 'far'); tag(bed, p, golden * i + rng(-.4, .4), rng(-1.2, .5), w, w * rng(1.3, 1.9)) }
  if (k % 4 < 2 && level < 3) for (let i = 0; i < 4; i++) { const p = ends[(2 * i + 1) % stems](1); bed.dye(k ? 'petal@4.8' : 'mint@4.8'); bead(bed, add(p, [0, .03 * S, 0]), .024 * S * more, 1.5, i * .23) }
}, p => p.marks('plain').tint('slate').shade('ink').sway(.5)))
// #endregion

// ---------------------------------------------------------------- where it is wet

// #region aerial
// Aerials that stand in the water like reeds: thin masts with rods to both sides, and a light at the tip that blinks. A wave of blinking goes over a whole field of them.
export const aerial = asks('kit.aerial', { height: 2.4, masts: 5, tint: 'petal' }, o => plant('aerial', 4, o, (bed, k) => {
  const { rng, level } = bed, n = bed.count(o.masts, 3), more = (o.masts / n) ** .4
  for (let i = 0; i < n; i++) {
    const a = golden * i + k, r = .46 * Math.sqrt((i + .2) / n), h = o.height * rng(.62, 1.12), lean = [rng(-.07, .07), rng(-.07, .07)], at = u => [r * Math.sin(a) + lean[0] * h * u, mix(-.5, h, u), r * Math.cos(a) + lean[1] * h * u], top = at(1), b = rng(TAU), s = [Math.cos(b), 0, -Math.sin(b)]; bed.dye(i % 3 ? 'slate' : 'stain')
    if (level > 1) flat(bed, [at(0), top], .03 * more, s); else bed.stem([at(0), at(.6), top], u => .020 - .011 * u)
    const rods = level > 2 ? 1 : level > 1 ? 1 + i % 2 : i % 5 === 1 ? 5 : 1 + i % 3; for (let j = 0; j < rods; j++) { const p = at(1 - .055 - .085 * j), w = o.height * (.085 + .035 * j) * (level > 1 ? 1.2 : 1); bed.dye('stain'); if (level) flat(bed, [add(p, s, -w), add(p, s, w)], .013 * more * (level > 1 ? 1.7 : 1), [0, 1, 0]); else { bed.stem([add(p, s, -w), add(p, s, w)], .006); if (j % 2) bed.stem([add(p, cross(s, [0, 1, 0]), -w * .6), add(p, cross(s, [0, 1, 0]), w * .6)], .005) } }
    if (i % 3 !== 1 || level > 1) { bed.dye(`${i % 4 === 2 ? 'mint' : o.tint}@1.95`); bead(bed, add(top, [0, .03, 0]), .026 * o.height ** .5 * more, 1.7) }
  }
}, p => p.marks('metal').tint('slate').shade('ink').sway(.35)))
// #endregion

// #region valve
// Valves that have come up like mushrooms: a foot with pins, a glass in the shape of a drop, and in it a thread that glows. The glass is drawn by its ribs, so one looks into it.
export const valve = asks('kit.valve', { height: .46, count: 6, tint: 'light' }, o => plant('valve', 4, o, (bed, k) => {
  const { rng, level } = bed, n = bed.count(o.count, 2), H = o.height
  for (let i = 0; i < n; i++) {
    const a = golden * i + k, r = H * 1.05 * Math.sqrt(i / n), h = H * mix(1.2, .42, i / n) * rng(.85, 1.12), w = h * rng(.24, .32) * (o.count / n) ** .3, x = r * Math.sin(a), z = r * Math.cos(a), l = [rng(-.12, .12), rng(-.12, .12)], at = y => [x + l[0] * y, y, z + l[1] * y], on = (i + k) % 3 !== 1, glass = [[.72, .30], [1.05, .52], [.95, .78], [.42, .96], [0, 1.02]]
    bed.dye('ridge').spun([x, -.03, z], [[w * .8, 0], [w * .82, h * .26], [w * .66, h * .32]], { sides: 7, lean: l }); if (level < 2) bed.dye('foam').spun([x + l[0] * h * .26, h * .235, z + l[1] * h * .26], [[w * .85, 0], [w * .85, h * .035]], { sides: 7 })
    if (level > 2) { bed.dye(on ? `${o.tint}@5.8` : 'far').spun(at(h * .3), [[w * .6, 0], [w * .85, h * .3], [0, h * .7]], { sides: 4 }); continue }
    const ribs = level > 1 ? 3 : level ? 4 : 6; for (let j = 0; j < ribs; j++) { const b = a + j / ribs * TAU; bed.dye(j % 2 ? 'foam' : 'stone'); flat(bed, glass.map(([q, y]) => { const p = at(h * y); return [p[0] + w * q * Math.sin(b), p[1], p[2] + w * q * Math.cos(b)] }), u => w * (level > 1 ? .22 : .13) * (1 - .6 * u), [Math.cos(b), 0, -Math.sin(b)]) }
    bed.dye('stain'); const mid = at(h * .3); flat(bed, [mid, at(h * .56)], w * .5, [Math.cos(a), 0, -Math.sin(a)]); bed.dye(on ? `${i % 4 === 3 ? 'mint' : o.tint}@5.9` : 'slate'); const y0 = h * .52, wave = curve(level ? 3 : 6, u => { const p = at(y0 + h * .26 * Math.sin(Math.PI * u)), s = w * .34 * (2 * u - 1); return [p[0] + s * Math.cos(a), p[1], p[2] - s * Math.sin(a)] }); flat(bed, wave, w * .26, [Math.sin(a), 0, Math.cos(a)]); flat(bed, wave, w * .2, [0, 1, 0]); if (!level) bed.dye('foam').spun(at(h * 1.0), [[w * .07, 0], [w * .06, h * .05], [0, h * .1]], { sides: 4 })
  }
}, p => p.marks('metal').tint('ridge').shade('ink')))
// #endregion

// #region ribbonfern
// A fern of flat cable. Its fronds are gray and broad, bend over, and come apart at the end into single wires. Some of these still carry something, and glow at the tip.
export const ribbonfern = asks('kit.ribbonfern', { height: 1.1, fronds: 8, tint: 'mint' }, o => plant('ribbonfern', 4, o, (bed, k) => {
  const { rng, level } = bed, n = bed.count(o.fronds, 5), H = o.height, more = (o.fronds / n) ** .6
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rng(-.3, .3), rise = rng(1.05, 1.42), bend = rng(1, 1.65), long = H * rng(1, 1.45), wide = H * rng(.13, .2) * more, side = [Math.cos(a), 0, -Math.sin(a)], steps = level > 2 ? 2 : bed.pieces(5, 3), pts = [[.05 * Math.sin(a), -.04, .05 * Math.cos(a)]]; for (let j = 1; j <= steps; j++) pts.push(add(pts.at(-1), towards(a, rise - bend * (j - .5) / steps), long * .74 / steps))
    bed.dye(GRAYS[(i + k) % 5]); const curl = rng(-.5, .5), across = u => unit(add(side, cross(towards(a, rise - bend * u), side), curl * u)); flat(bed, pts, u => wide * (.55 + .6 * Math.sin(Math.PI * Math.min(1, u * .8 + .12))), across)
    // The end: five wires, or three, or one leaf from far away.
    const p = pts.at(-1), w = [5, 4, 2, 1][level], lit = (i + k) % 3 === 0; for (let j = 0; j < w; j++) {
      const q = w > 1 ? j / (w - 1) - .5 : 0, s = across(1), d = unit(add(towards(a, rise - bend * 1.05 - .15 * (j % 2)), s, q * 1.1)), l = long * rng(.2, .34), from = add(p, s, q * wide * .75), mid = add(from, d, l * .55), end = add(mid, unit(add(d, [0, -.55, 0])), l * .5); bed.dye(j % 2 ? 'stain' : 'far'); flat(bed, [from, mid, end], u => wide * (w > 2 ? .10 : .34) * (1 - .5 * u), s)
      if (lit && level < 3 && j % 2 === 0) { bed.dye(`${o.tint}@4.8`); bead(bed, end, wide * (level > 1 ? .14 : .09), 1.4, (i * .21) % 1) }
    }
  }
}, p => p.marks('bark').tint('slate').shade('ink').sway(.5)))
// #endregion

// #region dish
// A flower that is a dish. It turns to where light comes from, and in the middle of it sits a small horn that glows.
export const dish = asks('kit.dish', { height: 1.5, wide: .62, stalks: 3, tint: 'flower' }, o => plant('dish', 4, o, (bed, k) => {
  const { rng, level } = bed, n = bed.count(o.stalks, 1); for (let i = 0; i < n; i++) {
    const a = 2.1 * i + k, r = .2 * i, h = o.height * mix(1, .5, i / Math.max(1, o.stalks)) * rng(.9, 1.1), W = o.wide / 2 * mix(1.1, .7, i / o.stalks), foot = [r * Math.sin(a), -.05, r * Math.cos(a)], top = [foot[0] + .08 * h * Math.sin(a), h, foot[2] + .08 * h * Math.cos(a) - .06 * h], up = rng(.35, .9), t = rng(-.35, .35), face = towards(t, up), s = [Math.cos(t), 0, -Math.sin(t)], v = cross(face, s), m = level > 1 ? 6 : level ? 9 : 13
    bed.dye('stain'); wire(bed, [foot, [foot[0], .55 * h, foot[2] + .02], top], u => .028 - .010 * u)
    const ring = (q, d, name) => { bed.dye(name); return Array.from({ length: m + 1 }, (_, j) => { const b = j / m * TAU; return bed.vertex(add(add(add(top, s, W * q * Math.cos(b)), v, W * q * Math.sin(b)), face, W * d), q, j / m) }) }, join = (p, q) => { for (let j = 0; j < m; j++) bed.index.push(p[j], p[j + 1], q[j], p[j + 1], q[j + 1], q[j]) }
    // The bowl, light inside and dark behind, a rim that glows a little, and three arms that carry the horn.
    const low = bed.dye('slate').vertex(top, 0, .5), mid = ring(.60, .11, 'far'), out = ring(1, .38, 'stone'); for (let j = 0; j < m; j++) bed.index.push(low, mid[j + 1], mid[j]); join(mid, out); const edge = ring(1, .38, `${o.tint}@4.55`), lip = ring(1.07, .43, `${o.tint}@4.55`); join(edge, lip); const horn = add(top, face, W * .86)
    if (level < 2) for (let j = 0; j < 3; j++) { const b = j / 3 * TAU + .5, from = add(add(add(top, s, W * Math.cos(b)), v, W * Math.sin(b)), face, W * .38); bed.dye('foam'); flat(bed, [from, horn], .012, s) }
    bed.dye(`${o.tint}@.9`); bead(bed, horn, W * .13, 1.5)
  }
}, p => p.marks('metal').tint('slate').shade('ink').sway(.3)))
// #endregion

// ---------------------------------------------------------------- on the ground

// #region fibre
// Grass of glass fibre. It is nearly black, and only its tips are awake: they light up where somebody goes, and when the draught comes over the field.
export const fibre = asks('kit.fibre', { height: .5, blades: 15, tint: 'petal' }, o => plant('fibre', 4, o, (bed, k) => {
  const { rng, level } = bed, n = bed.count(o.blades, 5), more = (o.blades / n) ** .6
  for (let i = 0; i < n; i++) {
    const a = golden * i + k, r = .12 * Math.sqrt(i / n), h = o.height * rng(.55, 1.2), out = rng(.12, .55), side = [Math.cos(a), 0, -Math.sin(a)], at = u => [r * Math.sin(a) + h * out * u ** 1.8 * Math.sin(a), h * (u - .25 * out * u * u) - .04, r * Math.cos(a) + h * out * u ** 1.8 * Math.cos(a)]; bed.dye(i % 3 ? 'stain' : 'ridge'); flat(bed, level > 1 ? [at(0), at(.9)] : [at(0), at(.5), at(.9)], u => .011 * more * (1.5 - u), side)
    if (i % 3 !== 2) { bed.dye(`${i % 7 ? o.tint : 'mint'}@6.9`); flat(bed, [at(.86), at(1)], u => .017 * more * (1 - .35 * u), side) }
  }
}, p => p.marks('plain').tint('stain').shade('ink').sway(1)))
// #endregion

// #region mat
// The edge of a mat: something that creeps over plates and lives on what drips from the pipes. Its lobes are dark, and their rims glow.
export const mat = asks('kit.mat', { wide: 1.3, lobes: 8, tint: 'mint' }, o => plant('mat', 4, o, (bed, k) => {
  const { rng, level } = bed, n = bed.count(o.lobes, 3), R = o.wide / 2; for (let i = 0; i < n; i++) {
    const a = golden * i + k, r = R * .62 * Math.sqrt(i / n), w = R * rng(.34, .52) * (o.lobes / n) ** .5, y = .012 + .006 * i, m = [22, 13, 7, 5][level], x = r * Math.sin(a), z = r * Math.cos(a), f = rng(6), own = Array.from({ length: m }, (_, j) => { const b = j / m * TAU; return .86 + .20 * Math.sin(3 * b + f) + .11 * Math.sin(5 * b + 2 * f) + (level ? 0 : .13 * Math.sin(9 * b + 3 * f)) + rng(-.05, .05) }), ring = (q, h, name) => { bed.dye(name); return own.map((e, j) => bed.vertex([x + w * q * e * Math.sin(j / m * TAU), y + h, z + w * q * e * Math.cos(j / m * TAU)], q, j / m)) }
    const top = (bed.dye('dark'), bed.vertex([x, y + .05, z], 0, .5)), inner = ring(.93, .03, 'dark'); for (let j = 0; j < m; j++) bed.index.push(inner[j], inner[(j + 1) % m], top); if ((i + k) % 3 === 2) { const out = ring(1, .004, 'ridge'); for (let j = 0; j < m; j++) { const q = (j + 1) % m; bed.index.push(out[j], out[q], inner[j], out[q], inner[q], inner[j]) } continue }
    const lit = `${i % 4 === 1 ? 'petal' : o.tint}@4.7`, rim = ring(.93, .031, lit), out = ring(1.02, .004, lit); for (let j = 0; j < m; j++) { const q = (j + 1) % m; bed.index.push(out[j], out[q], rim[j], out[q], rim[q], rim[j]) }
  }
}, p => p.marks('skin').tint('dark').shade('ink')))
// #endregion

// #region crust
// The sickness: plates and small corals that grow on machines. They are violet, and brightest at the edge that grows. The spot lies on the surface, and up is away from it.
export const crust = asks('kit.crust', { wide: .9, plates: 9, tint: 'wine' }, o => plant('crust', 5, o, (bed, k) => {
  const { rng, level } = bed, n = bed.count(o.plates, 3), R = o.wide / 2; for (let i = 0; i < n; i++) {
    const a = golden * i + k, r = R * .7 * Math.sqrt(i / n), w = R * rng(.3, .5) * (o.plates / n) ** .4, x = r * Math.sin(a), z = r * Math.cos(a), h = R * rng(.12, .34), m = level > 1 ? 4 : level ? 6 : 8, lit = `${o.tint}@${i % 3 ? '4.85' : '.75'}`
    // A plate that has lifted its outer edge.
    const P = (q, b, y) => [x + w * q * Math.sin(b), y, z + w * q * Math.cos(b)], span = 3.9, start = a - span / 2; bed.dye('ridge'); const mid = bed.vertex([x - w * .3 * Math.sin(a), .015, z - w * .3 * Math.cos(a)], 0, .5), rim = Array.from({ length: m + 1 }, (_, j) => { const b = start + span * j / m; return bed.vertex(P(.88 + .16 * (j % 2), b, h * (.7 + .3 * Math.sin(3 * b + i))), .8, j / m) }); for (let j = 0; j < m; j++) bed.index.push(rim[j], rim[j + 1], mid)
    bed.dye(lit); const inner = [], outer = []; for (let j = 0; j <= m; j++) { const b = start + span * j / m, e = .88 + .16 * (j % 2), y = h * (.7 + .3 * Math.sin(3 * b + i)); inner.push(bed.vertex(P(e, b, y + .002), .8, j / m)); outer.push(bed.vertex(P(e + .13, b, y + .2 * h), 1, j / m)) } for (let j = 0; j < m; j++) bed.index.push(inner[j], inner[j + 1], outer[j], inner[j + 1], outer[j + 1], outer[j])
  }
  // Small branches between the plates, with a light at the end of some.
  if (level < 2) for (let i = 0; i < (level ? 4 : 8); i++) { const a = golden * i + 1 + k, r = R * rng(.1, .75), l = R * rng(.25, .6), p = [r * Math.sin(a), -.01, r * Math.cos(a)], end = [p[0] + .4 * l * Math.sin(a), l, p[2] + .4 * l * Math.cos(a)]; bed.dye('slate').stem([p, end], u => R * (.05 - .02 * u)); if (i % 2) { bed.dye(`${o.tint}@4.9`); bead(bed, end, R * .06, 1.1, (i * .17) % 1) } }
}, p => p.marks('skin').tint('ridge').shade('ink')))
// #endregion

// #region pods
// Sacks that sit in corners and swell slowly. Something moves behind their skin. They hang together by hoses.
export const podsac = asks('kit.podsac', { size: .6, count: 4, tint: 'mint' }, o => plant('podsac', 4, o, (bed, k) => {
  const { rng, level } = bed, n = bed.count(o.count, 2), S = o.size; let was = null; for (let i = 0; i < n; i++) {
    const a = golden * i + k, r = S * .55 * Math.sqrt(i), s = S * mix(.62, .3, i / n) * rng(.9, 1.1), x = r * Math.sin(a), z = r * Math.cos(a), h = s * rng(1.1, 1.5), sides = 8, l = [rng(-.2, .2), rng(-.2, .2)], at = y => [x + l[0] * y, y, z + l[1] * y]; bed.dye('ridge').spun([x, -.04, z], [[s * .36, 0], [s * .52, h * .22], [s * .54, h * .42]], { sides, lean: l, turn: a })
    // The seams between its leaves are open a little, and it is light inside.
    bed.dye((i + k) % 2 ? `${o.tint}@4.8` : 'slate').spun(at(h * .42 - .04), [[s * .50, 0], [s * .46, h * .26], [s * .2, h * .5]], { sides, lean: l, turn: a, along: [.3, .5, .7] }); const leaves = level > 1 ? 3 : 5; for (let j = 0; j < leaves; j++) { const b = a + j / leaves * TAU, w = [Math.cos(b), 0, -Math.sin(b)]; bed.dye(j % 2 ? 'ridge' : 'slate'); flat(bed, [[.58, .36], [.60, .60], [.42, .86], [.10, 1.02]].map(([q, y]) => { const p = at(h * y); return [p[0] + s * q * Math.sin(b), p[1], p[2] + s * q * Math.cos(b)] }), u => s * (3.4 / leaves) * (1.05 - .85 * u), w) }
    if (was && level < 2) bed.dye('stain').stem(curve(level ? 3 : 5, u => { const p = lerp(was, [x, .05, z], u); return [p[0], .06 + .22 * S * Math.sin(Math.PI * u), p[2]] }), .05 * S, { sides: 4 }); was = [x, .05, z]
  }
}, p => p.marks('skin').tint('slate').shade('ink').sway(.05)))
// #endregion

// #region capstack
// Caps that stand one on the shoulders of the other, on a stalk of old conduit. Their backs are dark, and the gills below them are violet.
export const capstack = asks('kit.capstack', { height: 3, caps: 5, tint: 'wine' }, o => plant('capstack', 4, o, (bed, k) => {
  const { rng, level } = bed, H = o.height, n = bed.count(o.caps, 2), turn = rng(TAU), bow = rng(.08, .16) * H, at = u => [bow * Math.sin(2.4 * u) * Math.sin(turn), H * .93 * u - .1, bow * Math.sin(2.4 * u) * Math.cos(turn)]; bed.dye('slate').stem(curve(bed.pieces(5, 3), at), u => H * (.036 - .014 * u + .03 * Math.exp(-12 * u)), { sides: 6, along: [0, 2] })
  for (let i = 0; i < n; i++) {
    const u = mix(1, .3, i / Math.max(1, n - 1)), p = at(u), a = turn + golden * i, W = H * mix(.17, .27, (i * .618) % 1) * (i ? 1 : 1.15), off = i ? W * .52 : 0, c = [p[0] + off * Math.sin(a), p[1], p[2] + off * Math.cos(a)], l = [rng(-.16, .16), rng(-.16, .16)], sides = level > 1 ? 7 : 11, on = (i + k) % 3 !== 2
    bed.dye(i % 2 ? 'ridge' : 'stain').spun(c, level > 1 ? [[W, 0], [W * .6, W * .3], [0, W * .42]] : [[W, 0], [W * .97, W * .10], [W * .72, W * .28], [W * .34, W * .39], [0, W * .43]], { sides, lean: l, turn: a, wild: .10 }); bed.dye(on ? `${o.tint}@4.85` : 'dark').spun(c, [[W * .14, -.10 * W], [W * .62, -.035 * W], [W * .95, .0]], { sides, lean: l, turn: a, wild: .10, along: [1, .6, 0] }); if (level < 2 && on) bed.dye(`${o.tint}@.8`).spun(c, [[W * .97, -.012 * W], [W * 1.015, .018 * W]], { sides, lean: l, turn: a, wild: .10 })
  }
}, p => p.marks('skin').tint('ridge').shade('ink').sway(.05)))
// #endregion

// ---------------------------------------------------------------- what climbs and what hangs

// #region hosevine
// A vine of thin hoses that climbs up a wall. The spot is the foot of the wall, and the air lies towards z. At its joints sit small nodes of light.
export const hosevine = asks('kit.hosevine', { high: 4.2, wide: 2.2, strands: 5, tint: 'mint' }, o => plant('hosevine', 4, o, (bed, k) => {
  const { rng, level } = bed, n = bed.count(o.strands, 2), more = (o.strands / n) ** .6; for (let i = 0; i < n; i++) {
    const x0 = o.wide * .16 * (i - (n - 1) / 2), out = o.wide * .5 * (2 * (i + .5) / n - 1) * rng(.7, 1.2), h = o.high * rng(.55, 1.05) * (1 - .3 * Math.abs(2 * (i + .5) / n - 1)), f = rng(6), at = u => [x0 + out * u ** .8 + .10 * Math.sin(8 * u + f) * o.wide * .5, h * u, .05 + .05 * Math.sin(5 * u + f)], r = .035 * more; bed.dye(GRAYS[(i + k) % 5]); level > 1 ? flat(bed, curve(3, at), 2.4 * r, [1, 0, 0]) : bed.stem(curve(bed.pieces(9, 5), at), u => r * (1.15 - .6 * u) * (level ? 1 : 1 + .16 * Math.sin(70 * u) ** 2), { sides: 4, along: [0, 3] })
    const m = [6, 4, 3, 1][level]; for (let j = 0; j < m; j++) { const u = (j + .7) / m * .95, p = at(u), b = (j % 2 ? 1 : -1), l = rng(.12, .3) * o.wide * .5, end = [p[0] + b * l, p[1] + l * rng(.2, .8), p[2] + .03]; bed.dye('stain'); if (level < 2) flat(bed, [p, end], .02, [0, 1, 0]); if ((i + j + k) % 3 === 0) { bed.dye(`${(i + j) % 2 ? 'petal' : o.tint}@4.85`); bead(bed, [end[0], end[1], end[2] + .02], .036 * more * (level > 1 ? 1.6 : 1), 1.2, (i * .37 + j * .13) % 1) } else if (level < 2) { bed.dye(j % 2 ? 'slate' : 'far'); tag(bed, end, b * 1.2, -.9, .09, .13, { hole: null }) } }
  }
}, p => p.marks('bark').tint('slate').shade('ink').sway(.08)))
// #endregion

// #region threads
// Threads that hang from every ceiling and every underside, with beads of light. The spot is where they begin. They go out when somebody is loud below them.
export const threads = asks('kit.threads', { long: 2.6, strands: 9, tint: 'mint' }, o => plant('threads', 4, o, (bed, k) => {
  const { rng, level } = bed, n = bed.count(o.strands, 3), more = (o.strands / n) ** .5; for (let i = 0; i < n; i++) {
    const a = golden * i + k, r = .5 * Math.sqrt(i / n), l = o.long * rng(.3, 1.05), x = r * Math.sin(a), z = r * Math.cos(a), at = u => [x + .05 * Math.sin(3 * u + i), .05 - l * u, z + .05 * Math.cos(2.6 * u + i)]; bed.dye('stain'); flat(bed, level > 1 ? [at(0), at(1)] : curve(3, at), .008 * more * (level > 1 ? 1.8 : 1), [Math.cos(a), 0, -Math.sin(a)]); if (!level) flat(bed, curve(3, at), .008, [Math.sin(a), 0, Math.cos(a)])
    if (i % 3 === 2) continue; const m = [7, 5, 3, 2][level]; for (let j = 0; j < m; j++) { const u = 1 - .13 * j * (7 / m) ** .8 * rng(.8, 1.15); if (u < .1) break; bed.dye(`${(i + j) % 5 ? o.tint : 'petal'}@3.${j ? 7 : 9}`); bead(bed, at(u), (j ? .016 : .026) * more * (level > 1 ? 1.5 : 1), j ? 1 : 1.6) }
  }
}, p => p.marks('plain').tint('stain').shade('ink').sway(.4)))
// #endregion

// ---------------------------------------------------------------- what lies around

// #region deadling
// Small machines that have stopped, as high as a knee. Three forms: one that walked, one that rolled, and one that carried. In one of many, a light has forgotten to go out.
export const deadling = asks('kit.deadling', { height: .5, form: 0 }, o => plant('deadling', 5, o, (bed, k) => {
  const { rng, level } = bed, H = o.height, tilt = rng(-.16, .16), fine = level < 2, eye = (at, r) => { bed.dye(k === 4 ? 'light@5.6' : 'ink'); bead(bed, at, r, 1) }
  if (o.form === 0) {                                       // it walked: a round back on four legs, and its head hangs
    bed.dye('stone').spun([0, H * .46, 0], [[H * .30, 0], [H * .40, H * .12], [H * .34, H * .34], [H * .16, H * .48], [0, H * .5]], { sides: 7, lean: [tilt, 0], turn: .4 }); if (fine) bed.dye('ridge').spun([0, H * .44, 0], [[H * .1, 0], [H * .42, H * .06], [H * .42, H * .12]], { sides: 7, turn: .4 }); for (const [x, z] of [[-1, .8], [1, .8], [-1, -.8], [1, -.8]]) { const b = rng(-.12, .12), knee = [x * H * (.48 + b), H * .42, z * H * (.42 + b)]; bed.dye('slate'); wire(bed, [[x * H * .26, H * .52, z * H * .24], knee, [x * H * (.56 + b), -.03, z * H * (.5 - b)]], .035 * H / .5) }
    bed.dye('slate'); box(bed, [H * .02, H * .34, H * .44], [H * .26, H * .2, H * .2], { tilt: .5 }); eye([H * .02, H * .40, H * .57], H * .045)
  } else if (o.form === 1) {                                // it rolled: a barrel between two wheels
    bed.dye('stone'); box(bed, [0, H * .32, 0], [H * .62, H * .5, H * .5], { tilt, roll: rng(-.1, .1) }); for (const x of [-1, 1]) { const m = level > 1 ? 6 : 10, ring = (r, out) => Array.from({ length: m }, (_, i) => bed.vertex([x * H * out, H * .3 + r * H * Math.sin(i / m * TAU), r * H * Math.cos(i / m * TAU)], r, i / m)); bed.dye('ridge'); const a = ring(.34, .36), b = ring(.34, .5); bed.dye('slate'); const c = ring(.24, .51), hub = bed.vertex([x * H * .47, H * .3, 0], 0, .5); for (let i = 0; i < m; i++) { const q = (i + 1) % m; bed.index.push(a[i], a[q], b[i], a[q], b[q], b[i], b[i], b[q], c[i], b[q], c[q], c[i], c[i], c[q], hub) } }
    if (fine) { bed.dye('stain').stem([[0, H * .8, -H * .1], [H * .05, H * 1.05, -H * .12], [H * .16, H * 1.14, -H * .1]], .018); bed.dye('foam'); tag(bed, [0, H * .4, H * .262], 0, 1.5, H * .22, H * .12, { hole: null }) } eye([H * .14, H * .62, H * .265], H * .05)
  } else {                                                  // it carried: a flat back with an arm that has fallen to the side
    bed.dye('stone'); box(bed, [0, H * .26, 0], [H * .9, H * .16, H * .6], { tilt }); for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { bed.dye('slate'); box(bed, [x * H * .36, 0, z * H * .24], [H * .12, H * .28, H * .12]) } const a = rng(-.8, .8), e = [H * .5 * Math.sin(a), H * .86, H * .1], w = [H * .95 * Math.sin(a + .3), H * .18, H * .52]; bed.dye('ridge'); wire(bed, [[0, H * .42, 0], e, w], H * .055, 4); if (fine) { bed.dye('stone'); bead(bed, e, H * .09, 1); bed.dye('slate'); for (const s of [-1, 1]) tag(bed, w, a + s * .5, -.6, H * .07, H * .2, { hole: null }) } eye([-H * .3, H * .46, H * .28], H * .05)
  }
}, p => p.marks('iron').tint('stone').shade('ink').matter?.('metal') ?? p))
// #endregion

// #region scrap
// Small things that have fallen from above: ends of wire, screws, splinters of glass, bits of plate and a tag. Nobody comes to fetch them.
export const scrap = asks('kit.scrap', { wide: 1.1, pieces: 13 }, o => plant('scrap', 5, o, (bed, k) => {
  const { rng, level } = bed, n = bed.count(o.pieces, 4), more = (o.pieces / n) ** .4; for (let i = 0; i < n; i++) {
    const a = rng(TAU), r = o.wide / 2 * Math.sqrt(rng()), x = r * Math.sin(a), z = r * Math.cos(a), b = rng(TAU), what = (i + k) % 5
    if (what === 0) { bed.dye(rng.pick(['stone', 'slate', 'far'])); tag(bed, [x, .02, z], b, rng(.02, .3), rng(.10, .2) * more, rng(.12, .26) * more, { hole: null, cut: .4 }) } else if (what === 1) { const l = rng(.12, .3) * more; bed.dye('stain'); wire(bed, [[x, .015, z], [x + .6 * l * Math.sin(b), .05, z + .6 * l * Math.cos(b)], [x + l * Math.sin(b + .7), .012, z + l * Math.cos(b + .7)]], .010 * more) } else if (what === 2) { bed.dye('foam').leaf([x, .01, z], b, rng(.2, .9), rng(.07, .15) * more, .05 * more, { bend: 0, fold: 0, rows: 1 }) } else if (what === 3) { bed.dye('slate'); box(bed, [x, 0, z], [rng(.05, .12) * more, rng(.02, .05), rng(.05, .10) * more], { turn: b }) } else { bed.dye('ridge').spun([x, 0, z], [[.03 * more, 0], [.03 * more, .03], [0, .032]], { sides: 5, turn: b }) }
  }
}, p => p.marks('plain').tint('stone').shade('ink')))
// #endregion

// #region rebar
// Rubble: broken concrete, and out of it stick rods of iron that are bent.
export const rebar = asks('kit.rebar', { wide: 1.8, blocks: 6 }, o => plant('rebar', 5, o, (bed, k) => {
  const { rng, level } = bed, n = bed.count(o.blocks, 3), W = o.wide; for (let i = 0; i < n; i++) {
    const a = golden * i + k, r = W * .36 * Math.sqrt(i / n), s = W * mix(.42, .16, i / n) * rng(.8, 1.2), x = r * Math.sin(a), z = r * Math.cos(a), t = [rng(-.4, .4), rng(-.35, .35)], h = s * rng(.45, .8); bed.dye(i % 3 ? 'stone' : 'slate'); box(bed, [x, -.12 * s, z], [s * rng(.9, 1.5), h, s * rng(.7, 1.1)], { turn: a, tilt: t[0], roll: t[1] })
    if (i < 3) for (let j = 0; j < (level > 1 ? 1 : 3); j++) { const b = a + rng(-.7, .7), l = W * rng(.25, .55), p = [x + s * rng(-.25, .25), h * .6, z + s * rng(-.25, .25)]; bed.dye('stain'); wire(bed, [p, [p[0] + .35 * l * Math.sin(b), p[1] + .65 * l, p[2] + .35 * l * Math.cos(b)], [p[0] + .85 * l * Math.sin(b + .4), p[1] + .85 * l, p[2] + .85 * l * Math.cos(b + .4)]], .014 * W / 1.8) }
  }
}, p => p.marks('stone').tint('stone').shade('ridge')))
// #endregion

export const growths = { cabletree, cablestump, knot, fusefruit, tagbush, aerial, valve, ribbonfern, dish, fibre, mat, crust, pod: podsac, capstack, hosevine, threads, deadling, scrap, rebar }
