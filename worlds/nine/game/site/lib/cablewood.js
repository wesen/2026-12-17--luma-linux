// Cable Wood: what stands there only once. The Switchboard, the Nine-Minute Dish, cables that go over the way, trunks that have fallen, a roof of pipes, the one light in every clearing, and the long roots that lead to the board.
import { part, asks, points, ring, live, random, mix, clamp } from './core.js'
import { plant, add, unit, TAU } from './undergrowth.js'
import { orb } from './shapes.js'
import { flat, wire, bead, tag, box, pane, curve, bend, soft, GRAYS, leantree, cabletree } from './growths.js'

// A lamp that lights the ground around it: a grain of light with the name by which lamplight.js knows it.
const shines = ([x, y, z], tint = 'light', glow = .9) => part('lamp').shape(orb({ size: .03, detail: 0 })).tint(tint).shade(tint).glow(glow).follow([x, y, z])
const here = points([[0, 0]]), at = (x, z, turn = 0) => points([[x, z, turn]]), lit = (rng, list) => { let v = rng(); for (const [name, share] of list) if ((v -= share) < 0) return name; return list[0][0] }

// #region gate
// The way into the wood. Once it was a door in a wall, for something that was three times as high as we are. The wall is gone. Cables have wound themselves around both posts, and two trunks have pulled the frame apart. One lamp above it still burns.
const gateOf = (bed, o) => {
  const { rng, level } = bed, W = o.wide / 2, H = o.high, few = level > 1, LEAN = { [-1]: .09, 1: .17 }, axis = (s, y) => s * (W + .31 + y * Math.tan(LEAN[s]))
  for (const s of [-1, 1]) {
    bed.dye('stone'); box(bed, [axis(s, -.4), -.4, 0], [.62, H + .5, .95], { roll: -s * LEAN[s] }); if (few) continue
    bed.dye('ink'); box(bed, [axis(s, .1) - s * .33, .1, 0], [.05, H - .5, .34], { roll: -s * LEAN[s] }); bed.dye('ridge'); for (const y of [1.9, 4.4]) box(bed, [axis(s, y), y, 0], [.78, .16, 1.1], { roll: -s * LEAN[s] })
    for (let i = 0; i < 5; i++) { const y = .25 + .3 * i, x = axis(s, y), v = [[-.29, 0], [.29, .22], [.29, .37], [-.29, .15]].map(([a, b], k) => bed.dye(i % 2 ? 'ink' : 'foam').vertex([x + a, y + b, .485], .5, k / 4)); bed.index.push(v[0], v[1], v[2], v[0], v[2], v[3]) }
    if (!level) for (let i = 0; i < 9; i++) for (const a of [-.2, .2]) { const y = 2.2 + .52 * i; bed.dye('foam'); box(bed, [axis(s, y) + a, y, .49], [.055, .055, .04]) }
  }
  // The beam over the door has broken in the middle. One half hangs down, and the other one has been lifted.
  const halves = [[-1, axis(-1, H) * .5 - .38, H - .28, W + .75, .095], [1, axis(1, H) * .5 + .62, H + .42, W + .55, .24]]
  for (const [s, x, y, l, roll] of halves) {
    bed.dye('stone'); box(bed, [x, y, 0], [l, .78, 1.02], { roll: s < 0 ? -roll : roll * -1 }); if (few) continue; bed.dye('ridge'); box(bed, [x, y + .74, 0], [l * .96, .10, 1.16], { roll: s < 0 ? -roll : -roll }); bed.dye('ink'); box(bed, [x, y + .22, .5], [l * .8, .30, .03], { roll: -roll })
    const e = [x - s * l / 2 * Math.cos(roll), y + .4 + (s < 0 ? -1 : 1) * l / 2 * Math.sin(roll), 0]; for (let i = 0; i < 7; i++) { bed.dye(i % 2 ? 'foam' : 'stone'); const p = add(e, [0, rng(-.36, .36), rng(-.45, .45)]), q = add(p, [-s * rng(.25, .8), rng(-.35, .3), rng(-.2, .2)]), a = bed.vertex(add(p, [0, .09, 0]), 0, 0), b = bed.vertex(add(p, [0, -.09, .03]), 0, 1), c = bed.vertex(q, 1, .5); bed.index.push(a, b, c) }
  }
  { const x = -W * .62, y = H - .02; bed.dye('ridge'); box(bed, [x, y + .10, .68], [.86, .26, .34], { roll: -.095, under: true }); bed.dye('light@8.96'); box(bed, [x, y - .03, .70], [.72, .14, .26], { roll: -.095, under: true }) }
  // Its two wings: one hangs by a single hinge, and one lies on the ground, where a root has begun to lift it.
  const wing = (p, how) => { bed.dye('slate'); box(bed, p, [2.5, 5.7, .13], how) }; wing([axis(-1, .3) + .05 - .5, .22, -1.05], { turn: 1.2, roll: .10 }); bed.dye('ridge'); if (!few) for (let i = 0; i < 5; i++) box(bed, [axis(-1, .3) - .45 + .012 * i, .8 + 1.05 * i, -1.0], [2.46 - .02 * i, .09, .24], { turn: 1.2, roll: .10 })
  bed.dye('slate'); box(bed, [2.9, .10, -4.1], [2.5, .13, 5.7], { turn: .42, roll: -.07, tilt: .04 }); bed.dye('ridge'); if (!few) for (let i = 0; i < 5; i++) { const t = -2.2 + 1.1 * i; box(bed, [2.9 + t * Math.sin(.42), .22, -4.1 + t * Math.cos(.42)], [2.4, .08, .10], { turn: .42, roll: -.07 }) }
  // The cables: out of the ground, two or three times around the post, and then straight to the trunk that pulls.
  for (const s of [-1, 1]) for (let i = 0; i < (few ? 4 : s < 0 ? 8 : 10); i++) {
    const r = rng(.10, .27) * (few ? 1.5 : 1), round = .60 + .34 * r + .07 * (i % 3), y0 = rng(.1, 2.2), y1 = Math.min(H + .2, y0 + rng(2, 5)), turns = rng(1.2, 2.7) * (i % 2 ? 1 : -1), a0 = rng(TAU), pts = [[axis(s, 0) + s * rng(1.6, 4), -.35, rng(-2.4, 3.4)], [axis(s, 0) + s * rng(.9, 1.5), .06, rng(-.6, 1.2)]], n = Math.ceil(Math.abs(turns) * (few ? 4 : 7)), out = [[s, 0], [s, 0]]
    for (let j = 0; j <= n; j++) { const u = j / n, a = a0 + turns * TAU * u, y = mix(y0, y1, u); pts.push([axis(s, y) + round * Math.sin(a) * 1.02, y, round * Math.cos(a) * 1.22]); out.push([Math.sin(a), Math.cos(a)]) }
    const h = y1 + rng(1.6, 5.4); pts.push([axis(s, y1) + s * 1.9, mix(y1, h, .36), rng(-.7, .5)], [axis(s, 0) + s * 4.1, mix(y1, h, .74), -.9], [axis(s, 0) + s * 6.2, h, -1.1]); out.push([0, 1], [0, 1], [0, 1])
    const line = few ? pts : bend(pts, Math.round(pts.length * (level ? 1.2 : 2.2))); bed.dye(GRAYS[(i + (s > 0)) % 5]).stem(line, r, { sides: 5, along: [0, 5] })
    if (!few && (s < 0 ? i % 4 === 1 : i % 5 === 2)) { bed.dye(i % 2 ? 'mint@2.96' : 'petal@2.95'); flat(bed, line.map((p, j) => { const [a, b] = out[Math.min(out.length - 1, Math.round(j / (line.length - 1) * (out.length - 1)))]; return [p[0] + a * r, p[1], p[2] + b * r] }), .06, [0, 1, 0], [0, 2]) }
  }
  // Four that have grown over the break, from trunk to trunk, and what hangs from them.
  const over = Array.from({ length: few ? 2 : 5 }, (_, i) => { const y = H + .95 + .34 * i, P = [[-W - 6.4, y + rng(2.4, 4.6), -1], [-W - 1.4, y + .9, .2 - .2 * i], [-W * .3, y - .10, .45 - .22 * i], [W * .5, y + .42, .3 - .2 * i], [W + 1.9, y + 1.3, -.1], [W + 6.6, y + rng(2.2, 4.4), -1.5]], pts = bend(P, few ? 6 : bed.pieces(11, 8)); bed.dye(GRAYS[(i * 2) % 5]).stem(pts, rng(.12, .26), { sides: 5, along: [0, 4] }); return pts })
  for (let i = 0; i < bed.count(14, 5); i++) { const l = over[i % over.length], p = l[Math.round((.25 + .5 * ((i * .618) % 1)) * (l.length - 1))], q = rng(.8, 3.4), e = [p[0] + rng(-.2, .2), Math.max(3.2, p[1] - q), p[2] + rng(-.1, .5)]; bed.dye(GRAYS[i % 5]); wire(bed, [p, [p[0], mix(p[1], e[1], .5), p[2] + .1], e], .018); if (i % 4 === 3) { bed.dye('stone'); if (level < 2) tag(bed, e, rng(TAU), -1.45, .2, .34) } else { bed.dye(i % 5 === 2 ? 'petal@3.9' : 'mint@3.9'); bead(bed, e, .055, 1.8, i / 14) } }
}
export const cablegate = asks('kit.cablegate', { wide: 5.6, high: 7.2 }, o => part('cablegate')
  .emit(cabletree({ height: 35, wide: 4.6, strands: 19, limbs: 10 }), points([[-o.wide / 2 - 7.6, -1.2, 40], [o.wide / 2 + 8, -1.8, 200]])).emit(plant('gate', 1, o, bed => gateOf(bed, o), p => p.marks('metal').tint('slate').shade('ink')), here).emit(shines([-o.wide * .31, o.high - .2, .95]), here))
// #endregion

// #region board
// A wall of switches, as high as a house and wider than one, and the oldest trunk of the wood has grown around it. Its cables lie over the edges like eyelids. A third of its lamps are on, and it is never the same third.
const LAMPS = [['mint@10.95', .60], ['light@10.9', .24], ['flower@10.95', .10], ['red@10.9', .06]]
const boardOf = (bed, o) => {
  const { rng, level } = bed, { wide: W, high: H, foot: Y } = o, Z = 3, cols = 12, rows = 9, w = W / cols, h = H / rows, few = level > 1, plugs = []; let n = 0
  bed.dye('ink'); box(bed, [0, Y - .3, Z - 1.25], [W + .6, H + .7, 2.3])
  const lamp = (x, y, z, s = .085) => { if (few && rng() < .55) return; const dead = rng() < .22; if (dead) { if (!level) { bed.dye('stone'); pane(bed, [x, y, z], s * .8, s * .8) } return } bed.dye(lit(rng, LAMPS)); pane(bed, [x, y, z], s * (few ? 1.5 : 1), s * (few ? 1.5 : 1), n + .02 + .96 * rng()) }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++, n++) {
    const x = (c + .5) * w - W / 2, y = Y + (r + .5) * h, l = rng(), out = Z + .02 + (rng() < .08 ? rng(.18, .5) : .1 * rng()), kind = rng(); if (l < .07) {          // a panel that has gone. Something has grown out of the hole
      if (!level) for (let k = 0; k < 3; k++) { const e = [x + rng(-.5, .5), y - rng(.5, 1.7), Z + rng(.35, .8)]; bed.dye(GRAYS[k]); wire(bed, bend([[x + rng(-.2, .2), y, Z - .1], [x + rng(-.2, .2), y + .1, Z + .45], e], 5), .022); bed.dye(k ? 'mint@3.9' : 'light@5.9'); bead(bed, e, .05, 1.7) } continue
    }
    if (!few) { bed.dye(rng.pick(['dark', 'ridge', 'dark', 'slate', 'dark'])); if (level) pane(bed, [x, y, out], w - .05, h - .05); else box(bed, [x, y - h / 2 + .025, out - .2], [w - .05, h - .05, .4], { roll: out > Z + .15 ? rng(-.05, .05) : 0 }) }
    const f = out + .012, a = w - .22, b = h - .24
    if (kind < .42) { const m = 4, q = rng.pick([2, 3, 4]); for (let j = 0; j < q; j++) for (let i = 0; i < m; i++) lamp(x + (i / (m - 1) - .5) * a, y + (j / (q - 1) - .5) * b, f) }
    else if (kind < .68) for (let i = 0; i < 5; i++) { const px = x + (i / 4 - .5) * a; lamp(px, y + .22, f, .07); if (!few) { bed.dye(i % 2 ? 'foam' : 'stone'); const up = rng() < .5 ? .55 : -.55; if (level) pane(bed, [px, y - .06, f], .05, .16); else box(bed, [px, y - .12, f + .02], [.05, .17, .05], { tilt: up }) } if (!level) { bed.dye('stain'); pane(bed, [px, y - .24, f], .11, .05) } }
    else if (kind < .79 && !few) for (const k of [-1, 1]) { const m = level ? 7 : 14, px = x + k * a * .28, c0 = (bed.dye('foam'), bed.vertex([px, y + .06, f], .5, .5)), rim = Array.from({ length: m }, (_, i) => bed.vertex([px + .155 * Math.sin(i / m * TAU), y + .06 + .155 * Math.cos(i / m * TAU), f], 1, i / m)); rim.forEach((v, i) => bed.index.push(c0, rim[(i + 1) % m], v)); if (!level) { const t = rng(-1.1, 1.1); bed.dye('ink'); flat(bed, [[px, y + .02, f + .012], [px + .13 * Math.sin(t), y + .02 + .13 * Math.cos(t), f + .012]], .022, [Math.cos(t), -Math.sin(t), 0]) } lamp(px, y - .22, f, .06) }
    else if (kind < .91) { plugs.push([x + rng(-.2, .2), y + rng(-.2, .2), f]); if (!level) for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { bed.dye('ink'); pane(bed, [x + (i / 4 - .5) * a, y + (j / 3 - .5) * b, f], .06, .06) } lamp(x + a * .5, y + b * .5, f + .01, .06) }
    else { bed.dye('ink'); pane(bed, [x, y, f], a, b); bed.dye(rng.pick(['mint@.9', 'flower@.9', 'light@.85'])); flat(bed, curve(few ? 4 : 14, u => [x + (u - .5) * a * .92, y + .13 * b * Math.sin(9 * u + n) * Math.sin(Math.PI * u) * 3, f + .012]), few ? .05 : .024, [0, 1, 0]) }
  }
  // Somebody has once plugged this into that. The cables still hang there.
  if (!few) plugs.forEach((p, i) => { const q = plugs[(i * 3 + 1) % plugs.length]; if (p === q || Math.abs(p[0] - q[0]) > 5) return; const sag = .4 + .22 * Math.hypot(p[0] - q[0], p[1] - q[1]); bed.dye(GRAYS[i % 5]); bed.stem(bend([p, [mix(p[0], q[0], .2), mix(p[1], q[1], .2) - sag * .7, p[2] + .28], [mix(p[0], q[0], .5), mix(p[1], q[1], .5) - sag, p[2] + .34], [mix(p[0], q[0], .8), mix(p[1], q[1], .8) - sag * .7, p[2] + .28], q], level ? 5 : 9), .026) })
  // A desk runs along its foot, and before the desk stands a chair.
  bed.dye('ridge'); box(bed, [0, Y - .55, Z + .55], [W * .84, .3, 1.25], { tilt: .16 }); bed.dye('ink'); box(bed, [0, -.3, Z + .35], [W * .76, Y - .2, .7])
  if (!few) for (let i = 0; i < 46; i++) { const x = (i / 45 - .5) * W * .8, row = i % 3; bed.dye(rng() < .3 ? lit(rng, [['light@10.85', .7], ['mint@10.9', .24], ['red@10.9', .06]]) : 'stone'); box(bed, [x, Y - .27 + .05 * (1 - row), Z + .35 + .27 * row], [.09, .035, .09], { tilt: .16 }) }
  if (level < 3) { const c = Math.cos(.62), s = Math.sin(.62), P = (x, y, z) => [1.3 + x * c + z * s, y, Z + 2.5 + z * c - x * s], B = (p, q, d = 'stone') => { bed.dye(d); box(bed, P(...p), q, { turn: .62 }) }; B([0, .46, 0], [.52, .07, .5], 'far'); B([0, .53, .26], [.52, .62, .06], 'stone'); if (!few) for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B([x * .22, 0, z * .21], [.045, .46, .045], 'far') }
  // The cables of the trunk: from the ground up along both sides, over the corners, together again above it, and into the tree.
  const N = few ? 8 : 14, cable = (P, r, name, seam) => { const pts = bend(P, few ? 6 : bed.pieces(10, 8)); bed.dye(name).stem(pts, u => r * (1.12 - .42 * u), { sides: 5, along: [0, 4] }); if (seam && !few) { bed.dye(seam); flat(bed, pts.map(([x, y, z], j) => { const q = r * (1.13 - .42 * j / (pts.length - 1)); return [x - Math.sign(x) * q * .35, y, z + q * .93] }), .085, [.94, 0, .34], [1, 0]) } }
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) {
    const u = i / (N - 1), over = i % 4 === 1 ? rng(.5, 1.5) : i % 4 === 3 ? rng(.1, .5) : 0, r = rng(.27, .52) * (few ? 1.25 : 1), x = W / 2 + .55 + .42 * (i % 5) - over, z = Z + .12 + r + .34 * ((i * 3) % 4)
    cable([[s * rng(6, 13), -.5, Z + rng(-3, 8.5)], [s * (x + rng(1.1, 2.6)), .15, Z + rng(.2, 2.6)], [s * (x + .35), 1.9, z], [s * (x - .25 * over), 5.1, z + .1], [s * (x - .5 - .7 * over), H + Y - 1.1, z - .1], [s * mix(1.1, 3.9, u), H + Y + 1.5 + .5 * (i % 3), Z - .1 - .3 * (i % 3)], [s * mix(.3, 3.1, u), 16.5, .7], [s * mix(.4, 3.2, 1 - u), 24, -1.6]], r, GRAYS[(i * 2 + (s > 0)) % 5], i % 3 === 0 ? (i % 2 ? 'petal@2.9' : 'mint@2.95') : null)
  }
  for (let i = 0; i < (few ? 2 : 5); i++) cable([[-W / 2 - rng(.4, 1.2), Y + H - rng(1.4, 3), Z + .5], [-W * .3, Y + H - .5 + .34 * i, Z + .75], [rng(-.8, .8), Y + H + .35 + .4 * i, Z + .7 - .1 * i], [W * .3, Y + H - .4 + .3 * i, Z + .7], [W / 2 + rng(.4, 1.2), Y + H - rng(1.4, 3), Z + .4]], rng(.22, .4), GRAYS[i % 5], i === 1 ? 'mint@2.95' : null)
  // Two that have let go hang down in front of it, with a tag on each.
  if (!few) for (const [x, y, l] of [[-2.7, 8.3, 3.2], [3.1, 8.6, 2.1], [.4, 8.9, 1.2]]) { const e = [x + .3, y - l, Z + 1.1]; bed.dye('slate'); bed.stem(bend([[x - .6, y + .4, Z + .5], [x, y - .2, Z + 1], [x + .1, y - l * .6, Z + 1.05], e], 7), .06); bed.dye('foam'); tag(bed, e, .3, -1.45, .3, .5) }
}
export const switchboard = asks('kit.switchboard', { wide: 9.6, high: 7.6, foot: 1.35 }, o => part('switchboard')
  .emit(leantree(), at(0, -4.1)).emit(plant('board', 1, o, bed => boardOf(bed, o), p => p.marks('metal').tint('slate').shade('ink')), here))
// #endregion

// #region ninedish
// A dish on a stalk of cables, as high as a house. It opens and closes once in nine minutes. When it is shut, one takes it for a bundle that somebody has left standing.
const NINE = 540, open = t => .5 - .5 * Math.cos(TAU * (t / NINE + .3)), late = (i, n) => .06 * Math.abs(i / n - .5)
const stalkOf = (bed, o) => {
  const { level } = bed, H = o.height, n = 7
  for (let i = 0; i < n; i++) { const a = i / n * TAU, r = .30 + .05 * (i % 3), far = 2.4 + 1.9 * ((i * .618) % 1), pts = bend([[far * Math.sin(a), -.4, far * Math.cos(a)], [far * .55 * Math.sin(a + .2), .25, far * .55 * Math.cos(a + .2)], [.62 * Math.sin(a + .6), 1.7, .62 * Math.cos(a + .6)], [.40 * Math.sin(a + 1.9), H * .45, .40 * Math.cos(a + 1.9) + .25], [.36 * Math.sin(a + 3.2), H * .78, .36 * Math.cos(a + 3.2) + .2], [.24 * Math.sin(a + 4), H, .24 * Math.cos(a + 4)]], level > 1 ? 5 : bed.pieces(12, 8)); bed.dye(GRAYS[i % 5]).stem(pts, u => r * (.9 - .35 * u), { sides: 5, along: [0, 4] }); if (i % 2 === 0 && level < 2) { bed.dye('flower@2.95'); flat(bed, pts.map(([x, y, z]) => { const l = Math.hypot(x, z) || 1, q = r * .72; return [x + x / l * q, y + (y < 1 ? q : 0), z + z / l * q] }), .06, [Math.cos(a), 0, -Math.sin(a)], [1, 0]) } }
  bed.dye('stone').spun([0, H - .35, 0], [[.42, 0], [.62, .2], [.62, .5], [.3, .8]], { sides: 10 })
}
// One panel of it, standing: two ribs, and between them a skin. Its gills glow on the inner side.
const panelOf = (bed, o) => {
  const { level } = bed, L = o.wide, m = level > 1 ? 3 : bed.pieces(6, 5), wide = u => (.16 + 1.25 * u ** .85 - .25 * u ** 6), P = (u, x) => [x * wide(u), L * u, .36 * L * u * u + .10 * x * x], half = u => [u, -1]
  bed.dye('slate'); const grid = curve(m, u => [-1, -.33, .33, 1].map(x => bed.vertex(P(u, x), u, x))); for (let j = 0; j < m; j++) for (let i = 0; i < 3; i++) bed.index.push(grid[j][i], grid[j][i + 1], grid[j + 1][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i])
  bed.dye('foam'); for (const x of [-1, 1]) bed.stem(curve(m, u => P(u, x)), u => .055 * (1.2 - .6 * u), { sides: 3 }); bed.dye('stain').stem(curve(m, u => add(P(u, 0), [0, 0, .06])), .07, { sides: 3 })
  for (const x of [-.8, -.48, -.16, .16, .48, .8]) { bed.dye(Math.abs(x) > .7 ? 'petal@.85' : 'flower@.95'); flat(bed, curve(m, u => add(P(mix(.20 + .24 * Math.abs(x), .93, u), x), [0, .02, -.05])), u => (level > 1 ? .10 : .05) * (1.2 - .5 * u), [1, 0, 0], [0, .4]) }
  for (const x of [-.55, .55]) { bed.dye('flower@.9'); flat(bed, curve(m, u => add(P(mix(.34, .97, u), x), [0, -.02, .05])), u => (level > 1 ? .09 : .045) * (1.3 - .7 * u), [1, 0, 0], [0, .4]) }
  for (const x of [-1, 0, 1]) { bed.dye('petal@4.9'); bead(bed, P(1, x), .075, 1.3, .2 * x) }
}
const feedOf = (bed, o) => {
  const L = o.wide * .62; bed.dye('foam'); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; bed.stem([[.5 * Math.sin(a), .2, .5 * Math.cos(a)], [.10 * Math.sin(a), L, .10 * Math.cos(a)]], .035) } bed.dye('stone').spun([0, L - .1, 0], [[.10, 0], [.26, .12], [.26, .34], [.12, .5]], { sides: 9 }); bed.dye('light@5.95').spun([0, L - .42, 0], [[0, 0], [.13, .08], [.13, .3], [.06, .36]], { sides: 7 })
  for (let i = 0; i < 9; i++) { const a = i * 2.4, l = .5 + .09 * i; bed.dye('stain'); bed.stem([[.2 * Math.sin(a), .2, .2 * Math.cos(a)], [.55 * Math.sin(a), l * .8, .55 * Math.cos(a)], [.62 * Math.sin(a), l * 1.5, .62 * Math.cos(a)]], .018); bed.dye('petal@4.9'); bead(bed, [.62 * Math.sin(a), l * 1.5, .62 * Math.cos(a)], .06, 1.4, i / 9) }
}
const metal = p => p.marks('metal').tint('slate').shade('ink')
export const ninedish = asks('kit.ninedish', { height: 8.4, wide: 5.6, panels: 13 }, o => {
  const panel = plant('panel', 1, o, bed => panelOf(bed, o), metal).tilt(live(({ t, i, n }) => mix(4, 71, open(t - NINE * late(i, n)))))
  return part('ninedish').emit(plant('dishstalk', 1, o, bed => stalkOf(bed, o), p => p.marks('bark').tint('slate').shade('ink')), here)
    .emit(part('head').emit(panel, ring(o.panels, { radius: .5 })).emit(plant('feed', 1, o, bed => feedOf(bed, o), metal), here).follow([0, o.height + .1, 0]).tilt(44), here)
})
// #endregion

// #region span
// Cables that go over the way, from one side to the other. In one of them runs light, and what hangs from them has beads.
export const cablespan = asks('kit.cablespan', { span: 13, height: 5.2, strands: 7 }, o => plant('cablespan', 3, o, (bed, k) => {
  const { rng, level } = bed, S = o.span / 2, n = bed.count(o.strands, 4)
  const lines = Array.from({ length: n }, (_, i) => { const a = rng(TAU), r = rng(.15, .75), h = o.height * rng(.86, 1.12), out = rng(.92, 1.25); return { fat: rng(.12, .34) * (o.strands / n) ** .4, at: u => { const v = 2 * u - 1, y = h * (1 - Math.abs(v) ** 2.5) - .5 * Math.abs(v) ** 9; return [S * v * (1 + .18 * out * Math.abs(v)), y + r * Math.cos(a + 3 * u) * (1 - v * v), r * 1.5 * Math.sin(a + 3 * u) + (Math.abs(v) ** 3) * rng.pick([-1, 1]) * 0] } } })
  lines.forEach((l, i) => { const pts = curve(level > 1 ? 6 : bed.pieces(12, 9), l.at); bed.dye(GRAYS[(i + k) % 5]).stem(pts, l.fat, { sides: 5, along: [0, 4] }); if (i < 2 && level < 2) { bed.dye(i ? 'petal@2.9' : 'mint@2.95'); flat(bed, pts.map(p => add(p, [0, -l.fat * .7, l.fat * .75])), .07, [0, .7, .7], [0, 1]) } })
  if (level < 3) for (let i = 0; i < bed.count(15, 5); i++) { const u = .2 + .6 * ((i * .618 + .1 * k) % 1), p = lines[i % n].at(u), l = rng(.5, 1.9), e = [p[0] + rng(-.15, .15), p[1] - l, p[2] + rng(-.15, .15)]; bed.dye(GRAYS[i % 5]); wire(bed, [p, [p[0], p[1] - l * .5, p[2] + .08], e], .016); if (i % 3 === 2) { bed.dye('stone'); tag(bed, e, rng(TAU), -1.4, .16, .28) } else { bed.dye(i % 5 ? 'mint@3.9' : 'light@3.9'); bead(bed, e, .05, 1.8, i / 15) } }
}, p => p.marks('bark').tint('slate').shade('ink').sway(.05)))
// #endregion

// #region log
// A trunk that has come down. Where it is torn off one sees the cables that it is made of, and one of them is still alive. Valves sit on its back, and their light is what one sees of it from afar.
export const cablelog = asks('kit.cablelog', { long: 15, thick: 1.15, cables: 13 }, o => plant('cablelog', 3, o, (bed, k) => {
  const { rng, level } = bed, L = o.long / 2, R = o.thick, n = bed.count(o.cables, 6), low = R * .62, back = [], middle = x => [x, low + .05 * R * Math.sin(x + k), .5 * R * Math.sin(x * .19 + k)]
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, ends = [-L * rng(.80, 1.05), L * rng(.78, 1.08)], r = R * TAU / n * .52 * rng(.9, 1.15), pts = curve(level > 1 ? 3 : bed.pieces(8, 6), u => { const x = mix(...ends, u), m = middle(x), b = a + .9 * u, w = R * (.82 - .10 * Math.sin(3 * u + i)), droop = soft(.86, 1, Math.abs(x) / L) * R * .5; return [x, Math.max(r * .4, m[1] + w * Math.cos(b) - droop * (.5 + .5 * Math.cos(b))), m[2] + w * Math.sin(b)] })
    bed.dye(GRAYS[(i + k) % 5]).stem(pts, r, { sides: 5, along: [0, 5] }); if (Math.cos(a + .45) > .55) back.push(pts)
    for (const e of [0, pts.length - 1]) { const p = pts[e], s = e ? 1 : -1, live_ = i === 2 + k && s > 0, m = level > 1 ? 4 : 7, c = (bed.dye(live_ ? 'light@5.95' : 'foam'), bed.vertex([p[0] + s * .03, p[1], p[2]], .5, .5)), rim = Array.from({ length: m }, (_, j) => (bed.dye(live_ ? 'light@5.8' : 'stone'), bed.vertex([p[0] + s * .02, p[1] + r * .93 * Math.cos(j / m * TAU), p[2] + r * .93 * Math.sin(j / m * TAU)], 1, j / m))); rim.forEach((v, j) => s > 0 ? bed.index.push(c, v, rim[(j + 1) % m]) : bed.index.push(c, rim[(j + 1) % m], v)) }
  }
  bed.dye('dark'); bed.stem(curve(3, u => middle(mix(-L * .82, L * .82, u))), R * .72, { sides: 6 })
  for (const x of [-L * .5, L * .22]) if (level < 2) { const m = middle(x); bed.dye('foam'); const hoop = Array.from({ length: 13 }, (_, j) => { const a = j / 12 * TAU, q = R * 1.05; return [x + .02 * j, m[1] + q * Math.cos(a), m[2] + q * Math.sin(a)] }); flat(bed, hoop, .14, [1, 0, 0]) }
  // Valves in groups on its back, and fronds of flat cable.
  if (back.length) for (let g = 0; g < 4; g++) { const line = back[g % back.length], c = 1 + Math.floor(rng(line.length - 2)); for (let i = 0; i < bed.count(6, 3); i++) { const p = add(line[clamp(c, 0, line.length - 1)], [rng(-.6, .6), R * .16, rng(-.35, .35)]), h = rng(.12, .38), s = level > 1 ? 1.5 : 1; bed.dye('stain'); if (level < 2) bed.stem([p, add(p, [0, h, 0])], .02); bed.dye(g % 2 ? 'mint@4.9' : 'light@4.9').spun(add(p, [0, h, 0]), [[.02, 0], [.085 * s, .03], [.08 * s, .13 * s], [0, .19 * s]], { sides: 6, along: [i / 6, i / 6, i / 6, i / 6] }) } }
  if (level < 2) for (let i = 0; i < 9; i++) { const line = back[i % back.length], p = line[1 + Math.floor(rng(line.length - 2))]; bed.dye(i % 3 ? 'ridge' : 'stain'); bed.leaf(add(p, [0, R * .1, 0]), rng(TAU), rng(.5, 1.1), rng(.6, 1.3), .09, { bend: 1.7, fold: .2, rows: 4 }) }
}, p => p.marks('bark').tint('slate').shade('ink')))
// #endregion

// #region roof
// The ceiling of the wood: pipes as wide as a street that lie side by side, and thin ones across, twelve meters of it. Nothing on it glows but a few lamps that somebody has forgotten to switch off.
export const piperoof = asks('kit.piperoof', { wide: 12.4 }, o => plant('piperoof', 4, o, (bed, k) => {
  const { rng, level } = bed, W = o.wide, H = W / 2; let x = -H
  while (x < H - .4) { const r = Math.min((H - x) / 2 + .1, rng.pick([.5, .9, 1.5, 2.1])), y = rng(-.3, .9) + r, gone = rng() < .10; if (!gone) { const pts = [[x + r, y, -H], [x + r, y + rng(-.12, .12), 0], [x + r, y, H]]; bed.dye(rng.pick(['ink', 'dark', 'ink', 'slate'])).stem(level > 1 ? [pts[0], pts[2]] : pts, r * (level ? 1.1 : 1), { sides: r > 1 ? 9 : 6, along: [0, 3] }); if (level < 2) for (const z of [rng(-5, -1), rng(1, 5)]) { bed.dye('ridge'); const m = level ? 7 : 12; flat(bed, Array.from({ length: m + 1 }, (_, i) => { const a = -TAU * .30 + i / m * TAU * .6; return [x + r + (r + .07) * Math.sin(a), y - (r + .07) * Math.cos(a), z] }), .3, [0, 0, 1]) } } x += 2 * r + rng(-.05, .25) }
  for (let i = 0; i < (level > 1 ? 1 : 4); i++) { const z = rng(-H, H), r = rng(.14, .4); bed.dye(rng.pick(['ridge', 'slate', 'dark'])); bed.stem([[-H, -.25 - r, z], [H, -.25 - r + rng(-.3, .3), z + rng(-1, 1)]], r, { sides: 5, along: [0, 3] }) }
  if (level < 2) for (let i = 0; i < 6; i++) { const p = [rng(-H, H), rng(-.4, .2), rng(-H, H)], l = rng(1, 5), e = add(p, [rng(-.6, .6), -l, rng(-.6, .6)]); bed.dye(GRAYS[i % 5]); wire(bed, [p, add(p, [.2, -l * .5, .2]), e], .04) }
  if (k === 1) { bed.dye('foam'); box(bed, [1.4, -1, 2.2], [.5, .22, .5], { under: true }); bed.dye('light@8.8'); box(bed, [1.4, -1.10, 2.2], [.34, .10, .34], { under: true }) }
}, p => p.marks('metal').tint('dark').shade('ink')))
// #endregion

// #region woodlight
// In every small clearing there is one light, and nobody knows who looks after it. 0 a lamp on a wire above a stool · 1 a locker in which a lamp burns · 2 a screen that still waits for an answer · 3 a bush on which fuses have ripened
export const woodlight = asks('kit.woodlight', { form: 0 }, o => plant('woodlight', 1, o, bed => {
  const { rng, level } = bed, stool = (x, z, h = .46) => { bed.dye('far').spun([x, h - .06, z], [[0, 0], [.19, 0], [.19, .06], [0, .07]], { sides: 10 }); for (let i = 0; i < 3; i++) { const a = i * 2.1 + .4; bed.dye('stone').stem([[x + .12 * Math.sin(a), h - .05, z + .12 * Math.cos(a)], [x + .19 * Math.sin(a), 0, z + .19 * Math.cos(a)]], .018) } }
  if (o.form === 0) {
    bed.dye('stain'); wire(bed, bend([[-.6, 24, .2], [-.1, 12, 0], [0, 3.3, 0]], 6), .022); bed.dye('stone').spun([0, 2.86, 0], [[.40, 0], [.36, .07], [.12, .27], [.05, .42]], { sides: 14 }); bed.dye('light@5.95').spun([0, 2.70, 0], [[0, 0], [.09, .05], [.10, .13], [.05, .2]], { sides: 9 }); stool(.55, .3)
    bed.dye('foam'); box(bed, [.62, .46, .28], [.15, .10, .11], { turn: .5 }); bed.dye('ridge'); for (let i = 0; i < 3; i++) box(bed, [-.7 - .1 * i, .09 * i, .5 - .05 * i], [.42 - .06 * i, .09, .30], { turn: .3 * i })
  } else if (o.form === 1) {
    bed.dye('slate'); box(bed, [0, 0, -.3], [1.3, 2.1, .08]); for (const s of [-1, 1]) { bed.dye('ridge'); box(bed, [s * .63, 0, 0], [.06, 2.1, .62]) } bed.dye('ridge'); box(bed, [0, 2.06, 0], [1.32, .07, .66]); for (const y of [.5, 1.05, 1.6]) { bed.dye('stain'); box(bed, [0, y, 0], [1.2, .04, .54]) }
    bed.dye('far'); box(bed, [-1.05, .02, .62], [.8, 2.04, .05], { turn: -.95 }); bed.dye('light@8.9'); bead(bed, [.22, 1.23, .05], .085, 1.5); bed.dye('foam'); for (const [x, y, w, h] of [[-.4, .54, .2, .26], [-.12, .54, .14, .34], [.3, .54, .34, .16], [-.36, 1.09, .3, .2], [.42, 1.64, .22, .3], [-.3, 1.64, .4, .14], [.1, .04, .5, .24]]) box(bed, [x, y, .02], [w, h, .22], { turn: .1 * x }); bed.dye('mint@4.9'); for (let i = 0; i < 5; i++) bead(bed, [-.5 + .12 * i, 2.17 + .03 * (i % 2), .1 * (i % 3)], .05, 1.6, i / 5)
  } else if (o.form === 2) {
    bed.dye('slate'); box(bed, [0, 0, 0], [.46, .95, .4]); bed.dye('ridge'); box(bed, [0, .95, .02], [.78, .62, .5], { tilt: -.12 }); bed.dye('flower@8.6'); const v = [[-.31, 1.04, .30], [.31, 1.04, .30], [.31, 1.47, .25], [-.31, 1.47, .25]].map((p, i) => bed.vertex(p, .5, i / 4)); bed.index.push(v[0], v[1], v[2], v[0], v[2], v[3])
    bed.dye('ink'); for (let i = 0; i < 4; i++) flat(bed, [[-.27, 1.41 - .08 * i, .262 + .009 * i], [-.27 + [.42, .3, .5, .08][i], 1.41 - .08 * i, .262 + .009 * i]], .028, [0, 1, 0]); bed.dye('foam'); box(bed, [0, .84, .42], [.6, .05, .26], { tilt: .2 })
    for (let i = 0; i < 7; i++) { const a = rng(TAU); bed.dye(GRAYS[i % 5]).stem(bend([[.2 * Math.sin(a), .5 * rng(), .2 * Math.cos(a) - .1], [.5 * Math.sin(a), .5, .5 * Math.cos(a) - .2], [rng(.9, 1.9) * Math.sin(a), .04, rng(.9, 1.9) * Math.cos(a) - .2]], 6), rng(.03, .08), { sides: 4 }) } stool(.5, 1.1)
  } else {
    for (let i = 0; i < bed.count(22, 9); i++) { const a = i * 2.4, r = .25 + .75 * ((i * .618) % 1), h = 1.9 - .8 * r + rng(-.2, .2), e = [r * Math.sin(a), h, r * Math.cos(a)]; bed.dye(GRAYS[i % 5]).stem(bend([[.08 * Math.sin(a), 0, .08 * Math.cos(a)], [r * .35 * Math.sin(a), h * .7, r * .35 * Math.cos(a)], [r * .8 * Math.sin(a), h * 1.12, r * .8 * Math.cos(a)], e], level > 1 ? 3 : 6), .022, { sides: 3 }); if (i % 2) { bed.dye('light@5.9'); bead(bed, add(e, [0, -.08, 0]), .062, 1.8, i / 22); bed.dye('foam').spun(add(e, [0, .0, 0]), [[.05, 0], [.055, .05], [.02, .08]], { sides: 6 }) } }
  }
}, p => p.marks('metal').tint('slate').shade('ink')).emit(shines(...[[[0, 2.66, 0]], [[.22, 1.3, .4]], [[0, 1.25, .62], 'flower', .8], [[0, 1.45, 0], 'light', .7]][o.form]), here))
// #endregion

// #region longroots
// Roots as long as a street. They begin at the edge of the wood, go over every step on their way, and end at the Switchboard. Light runs along them, and only in this direction. So whoever does not know the way any more follows it.
export function longroots(world) {
  const wood = world.places.find(p => p.key === 'forest'), goal = world.wonders.find(w => w.key === 'elders'); if (!wood || !goal) return null
  const [bx, bz] = goal.at, high = world.tables.height.at, facing = goal.turn / 360 * TAU, options = { seed: world.seed, at: goal.at.map(v => Math.round(v)), many: 9 }
  return plant('longroots', 1, options, bed => {
    const { rng, level } = bed
    for (let i = 0; i < options.many; i++) {
      const a = facing + (i - (options.many - 1) / 2) / options.many * TAU * .92 + rng(-.12, .12); let far = 16; while (far < 92 && world.region(bx + far * Math.sin(a), bz + far * Math.cos(a)) === 'forest') far += 2; if (far < 22) continue
      const phase = rng(TAU), wave = rng(3, 6), n = Math.round(far / (level > 1 ? 3 : 1.1)), fat = rng(.13, .24), place = u => { const r = mix(far, 6.2, u), side = wave * Math.sin(phase + r * .085) * Math.sin(Math.PI * Math.min(1, u * 1.15)); return [bx + r * Math.sin(a) + side * Math.cos(a), bz + r * Math.cos(a) - side * Math.sin(a)] }
      const pts = curve(n, u => { const [x, z] = place(u), y = Math.max(high(x, z), high(x + .5, z), high(x - .5, z), high(x, z + .5), high(x, z - .5)); return [x - bx, y + fat * .45 + .10 * Math.sin(9 * u + phase), z - bz] }), wide = u => fat * (.75 + 1.1 * u)
      for (const [k, r, name] of [[0, 1, GRAYS[i % 5]], [1, .55, 'ridge'], [-1, .42, 'stain']]) { if (level > 1 && k) continue; bed.dye(name).stem(pts.map(([x, y, z], j) => { const t = 5 * j / n + phase; return [x + k * (fat * 1.6 + .25 * Math.sin(t)) * Math.cos(a), y - (k ? .04 : 0), z - k * (fat * 1.6 + .25 * Math.sin(t)) * Math.sin(a)] }), u => r * wide(u), { sides: 4, along: [0, 9] }) }
      bed.dye(i % 3 === 1 ? 'petal@2.95' : 'mint@2.98'); flat(bed, pts.map((p, j) => add(p, [0, wide(j / n) * 1.06, 0])), u => (level > 1 ? .16 : .085) * (1 + u), [Math.cos(a), 0, -Math.sin(a)], [0, 1])
    }
  }, p => p.marks('bark').tint('slate').shade('ink')).detail(.5).follow([bx, 0, bz])
}
// #endregion
export const works = { cablegate, switchboard, ninedish, cablespan, cablelog, piperoof, woodlight }
