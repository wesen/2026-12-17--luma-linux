// What stands in the flooded fields instead of rice. It has been planted in rows, a hand apart, by people who know how to do it, and it is hair: it grows out of the black water as high as one's hip, and all of it nods the same way.
// The rest is what people do with rice. They tie it into sheaves when it is long enough, hang it over bars to dry, and pile it up around a pole. Whatever is left of a row is stubble.
import { asks, mix, clamp } from './core.js'
import { plant, add, unit, golden, TAU } from './undergrowth.js'
import { lock, swell, cords, curve, bend } from './hair.js'

const haired = sway => p => p.marks('hair').tint('ink').shade('ink').sway(sway)

// #region row
// A piece of a row, along x. long: in meters, apart: from one tuft to the next. nod: how far all of it leans over, and way: in which direction, in degrees. 0 is along the row, and 90 is across it.
export const hairrow = asks('kit.hairrow', { height: .85, long: 2.4, apart: .30, nod: .62, way: 0, thick: 1 }, o => plant('hairrow', 4, o, (bed, k) => {
  bed.steps([.020, .052, .13, .4]); const { rng, level } = bed, n = Math.round(o.long / o.apart), H = o.height, C = Math.cos(o.way * Math.PI / 180), S = Math.sin(o.way * Math.PI / 180); bed.dye('ink')
  for (let t = 0; t < n; t++) {
    const x = ((t + .5) / n - .5) * o.long + rng(-.03, .03), z = rng(-.035, .035), h = H * rng(.86, 1.12), many = [6, 3, 1, 1][level]
    if (level > 2) { const w = o.apart * .42 * o.thick, a = [[x - w, -.04, z], [x + w, -.04, z], [x + w * .9 + .30 * o.nod * h * C, .62 * h, z + .30 * o.nod * h * S], [x + o.nod * h * C, .74 * h, z + o.nod * h * S]].map((p, q) => bed.vertex(p, p[1], q / 3)); bed.index.push(a[0], a[1], a[2], a[0], a[2], a[3], a[1], a[0], a[2], a[2], a[0], a[3]); continue }
    for (let q = 0; q < many; q++) {
      const a = q * golden + t, d = many > 1 ? .035 * Math.sqrt(q) : 0, l = h * rng(.84, 1.08), nod = o.nod * rng(.8, 1.25), fan = many > 1 ? .13 * Math.sqrt(q / many) : 0, w = o.thick * (many > 3 ? rng(.060, .095) : many > 1 ? .13 : .24)
      lock(bed, curve([7, 5, 3, 2][level], u => [x + d * Math.sin(a) + l * (nod * C * u ** 1.8 + fan * Math.sin(a) * u), -.05 + l * (1.28 * u - .56 * u * u), z + d * Math.cos(a) + l * (nod * S * u ** 1.8 + fan * 1.3 * Math.cos(a) * u)]), swell(w, { root: .62, belly: .4 }), .24 * w, [Math.sin(a) * .5, .2, Math.cos(a)], { i: t * 3 + q, sides: 4, fine: level ? 40 : 6 })
    }
  }
}, haired(1.6)))
// After the harvest: short, cut off straight, and a few long ones that somebody has missed.
export const hairstubble = asks('kit.hairstubble', { height: .16, long: 2.4, apart: .30 }, o => plant('hairstubble', 3, o, (bed, k) => {
  bed.steps([.018, .045, .12, .4]); const { rng, level } = bed, n = Math.round(o.long / o.apart); bed.dye('ink'); for (let t = 0; t < n; t++) { const x = ((t + .5) / n - .5) * o.long, many = [7, 4, 1, 1][level]; for (let q = 0; q < many; q++) { const a = q * golden + t, d = .030 * Math.sqrt(q + .3), long_ = level < 2 && rng() < .03, h = long_ ? .7 : o.height * rng(.8, 1.2), s = long_ ? .5 : .22; lock(bed, curve(long_ ? 5 : 1, u => [x + (d + s * h * u * u) * Math.sin(a), -.04 + (h + .04) * u, (d + s * h * u * u) * Math.cos(a)]), long_ ? swell(.03) : u => (many > 1 ? .026 : .11) * (1 + .3 * u), many > 1 ? .012 : .05, [Math.sin(a), 0, Math.cos(a)], { i: q, sides: 3, fine: level ? 40 : 6 }) } }
}, haired(.2)))
// #endregion

// #region sheaves
// A sheaf that hangs over a bar: tied near its thick end, and split in two, so that one half hangs on each side.
function sheaf(bed, at, long, wide, i) {
  const { rng, level } = bed, [x, y, z] = at, n = [3, 2, 1, 1][level]; bed.dye('ink')
  for (const s of [-1, 1]) for (let q = 0; q < n; q++) { const o = (q - (n - 1) / 2) / n * wide, l = long * rng(.86, 1.1), w = wide / n * (n > 1 ? 1.5 : 1.1), sway = rng(-.05, .05); lock(bed, bend([[x + o * .5, y + .17, z - s * .02], [x + o * .7, y + .10, z + s * .07], [x + o, y - .10, z + s * .10], [x + o * 1.25 + sway, y - l * .55, z + s * .12], [x + o * 1.1 + 2 * sway, y - l, z + s * .09]], [7, 5, 3, 2][level]), u => w * (u < .15 ? .55 + 3 * u : 1 - .25 * u - .7 * clamp((u - .82) / .18) ** 2), .05, [0, .25, s], { i: i + q, sides: level ? 4 : 5, open: true, fine: level ? 40 : 6 }) }
  if (level < 2) { bed.dye('straw'); const w = wide * .34; bed.stem(Array.from({ length: 9 }, (_, j) => { const a = j / 8 * TAU; return [x + w * Math.cos(a), y + .11, z + .075 * Math.sin(a)] }), .014, { sides: 3 }) }
}
// Two or three bars on crossed poles, one above the other, and everything that has been cut this week hangs over them. From afar it is a black wall with a frayed lower edge.
export const hairrack = asks('kit.hairrack', { long: 5.4, bars: 2, apart: .34, high: 1.25, drop: .95, gaps: .10 }, o => plant('hairrack', 3, o, (bed, k) => {
  bed.steps([.035, .09, .22, .6]); const { rng, level } = bed, posts = Math.max(2, Math.round(o.long / 2.2)), top = o.high * o.bars + .12, L = o.long, sag = (x, b) => -.05 * Math.cos(Math.PI * x / L) + .02 * Math.sin(3 * x + b), bow = rng(-.06, .06)
  bed.dye('wood'); for (let p = 0; p < posts; p++) { const x = mix(-.5, .5, p / (posts - 1)) * (L - .3), t = rng(-.04, .04); for (const s of level > 2 ? [1] : [-1, 1]) bed.stem([[x + t, -.35, s * .52], [x, top * .97, -s * .06], [x - t * .4, top + .26, -s * .14]], .040, { sides: 5, along: [0, 2] }) }
  for (let b = 0; b < o.bars; b++) { const y = o.high * (b + 1), z = .10 * (b % 2 ? 1 : -1) * (o.bars > 1 ? .4 : 0); bed.dye('wood').stem(Array.from({ length: 6 }, (_, j) => { const x = mix(-.52, .52, j / 5) * L; return [x, y + sag(x, b), z + bow * Math.sin(j)] }), .032, { sides: 5, along: [0, L] })
    const n = Math.round(L / o.apart * [1, 1, .6, .3][level]); for (let q = 0; q < n; q++) { if (rng() < o.gaps) continue; const x = mix(-.48, .48, (q + .5) / n) * L; sheaf(bed, [x, y + sag(x, b) + .03, z], o.drop * rng(.88, 1.1), L / n * 1.12, b * 7 + q * 2) } }
}, haired(.35)))
// What does not fit onto the bars is piled up around a pole, the cut ends outwards, and gets a hat of straw against the rain. In the fog one takes it for somebody who stands there.
export const hairstack = asks('kit.hairstack', { height: 2.5, wide: 1.5, hat: 1 }, o => plant('hairstack', 3, o, (bed, k) => {
  bed.steps([.035, .09, .22, .6]); const { rng, level } = bed, H = o.height, R = o.wide / 2, lean = [rng(-.10, .10), rng(-.10, .10)], r = y => R * (1 - .30 * (y / H) ** 2 + .05 * Math.sin(7 * y)), n = [22, 14, 8, 5][level], P = (a, y, m = 0) => [lean[0] * y + (r(y) + m) * Math.sin(a), y, lean[1] * y + (r(y) + m) * Math.cos(a)]
  bed.dye('wood').stem([[0, -.3, 0], [lean[0] * (H + .5), H + .5, lean[1] * (H + .5)]], .045, { sides: 5 }); bed.dye('ink'); bed.spun([0, 0, 0], [[R * .8, 0], [R * .85, H * .45], [R * .55, H * .85], [.05, H]], { lean })
  for (let t = 0; t < 3; t++) for (let q = 0; q < n; q++) { const a = (q + .5 * (t % 2) + rng(-.2, .2)) / n * TAU, y0 = H * [.36, .68, .97][t], y1 = H * [-.02, .26, .56][t] + rng(-.05, .05), b = rng(-.12, .12); lock(bed, curve([8, 5, 3, 2][level], u => P(a + b * u, mix(y0, y1, u), .03 + .10 * Math.sin(Math.PI * Math.min(1, u * 1.1)) + (t < 2 ? 0 : .02))), u => TAU * R / n * (.7 + .9 * u - .5 * clamp((u - .85) / .15)), .06, [Math.sin(a), .1, Math.cos(a)], { i: t * 5 + q, sides: 4, open: true, fine: level ? 40 : 6 }) }
  if (level < 3) cords(bed, [lean[0] * H * .62, H * .62, lean[1] * H * .62], (a, dy) => r(H * .62) + .09, { count: 3, thick: .022, ends: .45, turn: rng(-.5, .5), dye: 'straw' })
  // The hat: straw, tied at its tip, and hanging down over the edge all around.
  if (o.hat) { bed.dye('straw'); const m = [26, 14, 8, 6][level]; for (let q = 0; q < m; q++) { const a = (q + rng(-.2, .2)) / m * TAU, s = [Math.cos(a), 0, -Math.sin(a)], w = TAU * R / m, p = [[lean[0] * (H + .55), H + .55, lean[1] * (H + .55)], P(a, H + .16, -.30 * R), P(a, H * .90, .05 * R + .10), P(a, H * .80 + rng(-.07, .07), .05 * R + .20)].map((v, j) => [add(v, s, -w * [.03, .36, .56, .62][j]), add(v, s, w * [.03, .36, .56, .62][j])]), v = p.map(([x, y], j) => [bed.vertex(x, j * .5, q), bed.vertex(y, j * .5, q + .9)]); for (let j = 0; j < 3; j++) bed.index.push(v[j][0], v[j + 1][0], v[j][1], v[j][1], v[j + 1][0], v[j + 1][1]) } bed.stem([[lean[0] * (H + .42), H + .42, lean[1] * (H + .42)], [lean[0] * (H + .85), H + .85, lean[1] * (H + .85)]], u => .06 + .05 * u, { sides: 6 }) }
}, haired(.2)))
// #endregion
export const works = { hairrow, hairstubble, hairrack, hairstack }
