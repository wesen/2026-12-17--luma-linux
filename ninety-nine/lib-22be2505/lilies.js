import { asks, mix, clamp, random } from './core.js'
import { plant, add, unit, cross, golden, TAU } from './undergrowth.js'

function flower(bed, at, D, size, turn) {
  const { rng, level } = bed, X = unit(cross(Math.abs(D[1]) > .9 ? [1, 0, 0] : [0, 1, 0], D)), Y = cross(D, X), petals = [6, 5, 3, 2][level], pieces = [6, 2, 1, 1][level], wide = size * [.115, .17, .36, .62][level]
  for (let q = 0; q < petals; q++) {
    const a = turn + (q + rng(-.12, .12)) / petals * TAU, e = [0, 1, 2].map(k => Math.cos(a) * X[k] + Math.sin(a) * Y[k]), s = cross(D, e), r = size * .265 * rng(.92, 1.08), round = rng(3.7, 4.5) * [1, .86, .55, .5][level]; let was = null
    for (let j = 0; j <= pieces; j++) {
      const u = j / pieces, t = round * u, p = add(add(at, D, r * (1.25 * Math.sin(t) + .35 * u)), e, r * (1 - Math.cos(t)) * 1.05), out = unit(add(D.map(v => v * -Math.sin(t)), e, Math.cos(t))), w = wide / 2 * Math.sin(Math.PI * (.10 + .86 * u)) ** .7, f = level ? 0 : .42 * w * (j % 2 ? 1 : -1)
      const k = 1 + .12 * u, now = [bed.vertex(add(add(p, s, -w), out, f), k, 0), bed.vertex(add(add(p, s, w), out, -f), k, 1)]; if (was) bed.index.push(was[0], was[1], now[0], was[1], now[1], now[0]); was = now
    }
  }
  const threads = [7, 4, 2, 0][level], n = [5, 2, 1, 1][level]; for (let q = 0; q < threads; q++) {
    const a = turn + (q + .5) / threads * TAU, e = [0, 1, 2].map(k => Math.cos(a) * X[k] + Math.sin(a) * Y[k]), l = size * rng(1.35, 1.75), w = size * [.012, .020, .055, .1][level]; let was = null, p = at
    for (let j = 0; j <= n; j++) { const u = j / n, d = add(add(D, e, .42 * (1 - .5 * u)), [0, 1, 0], -.10 + 1.15 * u * u); p = j ? add(p, unit(d), l / n) : at; const s = unit(cross(d, [0, 1, 0])), k = j === n ? 1.5 : 1 - .3 * u, l_ = 1 + .16 * u, now = [bed.vertex(add(p, s, -w * k), l_, 0), bed.vertex(add(p, s, w * k), l_, 1)]; if (was) bed.index.push(was[0], was[1], now[0], was[1], now[1], now[0]); was = now }
    if (level < 1) { const d = unit(cross(add(D, e, .3), [0, 1, 0])), h = size * .05; bed.index.push(bed.vertex(add(p, d, -h), 1.16, 0), bed.vertex(add(p, d, h), 1.16, 1), bed.vertex(add(p, [0, 1, 0], .5 * h), 1.17, .5)); bed.index.push(bed.vertex(add(p, d, -h), 1.16, 0), bed.vertex(add(p, [0, 1, 0], -.5 * h), 1.17, .5), bed.vertex(add(p, d, h), 1.16, 1)) }
  }
}

export function lilyAt(bed, [x, y, z], { high = .55, size = .085, lean = [0, 0], bud = 0 } = {}) {
  const { rng, level } = bed, top = [x + lean[0] * high, y + high, z + lean[1] * high], n = 5 + Math.floor(rng(3)), turn = rng(TAU), many = level > 2 ? 3 : level > 1 ? Math.min(5, n) : n
  bed.dye('ink'); if (level > 2) { const w = size * .11, v = [[x - w, y, z], [x + w, y, z], add(top, [w, 0, 0]), add(top, [-w, 0, 0])].map((p, q) => bed.vertex(p, q > 1 ? 1 : 0, q % 3 ? 1 : 0)); bed.index.push(v[0], v[1], v[2], v[0], v[2], v[3]) } else bed.stem([[x, y - .03, z], [x + lean[0] * high * .3, y + high * .55, z + lean[1] * high * .3], top], u => size * .075 * (1 - .25 * u) * (level > 1 ? 1.4 : 1), { along: [0, 1] })
  bed.dye('red'); for (let q = 0; q < many; q++) {
    const a = turn + (q + rng(-.15, .15)) / many * TAU, rise = bud ? rng(1.1, 1.4) : rng(.02, .34), D = unit([Math.sin(a) * Math.cos(rise), Math.sin(rise), Math.cos(a) * Math.cos(rise)]), l = size * rng(.38, .5), p = add(top, D, l)
    if (level < (bud ? 2 : 1)) bed.stem([top, p], size * .03, { along: [1, 1.02] })          // a bud hides nothing, so one sees for longer what it hangs on
    if (bud) bed.stem([p, add(p, D, size * .5), add(p, D, size * 1.05)], u => size * (.075 * Math.sin(Math.PI * Math.min(1, .15 + u * .85))), { along: [1, 1.1] }); else flower(bed, p, D, size, rng(TAU))
  }
}
const red = p => p.marks('plain').tint('red').shade('red').tone('bare').sway(.6)
export const redlily = asks('kit.redlily', { height: .56, size: .088, buds: .1 }, o => plant('redlily', 4, o, (bed, k) => { bed.steps([.014, .04, .11, .3]); const { rng } = bed; lilyAt(bed, [0, 0, 0], { high: o.height * rng(.9, 1.12), size: o.size * rng(.92, 1.1), lean: [rng(-.07, .07), rng(-.07, .07)], bud: rng() < o.buds }) }, red))
export const redlilies = asks('kit.redlilies', { height: .54, size: .086, long: 1.7, deep: .7, many: 16, buds: .12 }, o => plant('redlilies', 4, o, (bed, k) => {
  bed.steps([.014, .04, .11, .3]); const { rng } = bed, clumps = Math.max(1, Math.round(o.many / 4)), at = Array.from({ length: clumps }, (_, i) => [((i + .5 + rng(-.3, .3)) / clumps - .5) * o.long, rng(-.32, .32) * o.deep])
  for (let i = 0; i < o.many; i++) { const [cx, cz] = at[i % clumps], a = i * golden, r = .07 * Math.sqrt(i / clumps + .5) + rng(.03); lilyAt(bed, [cx + r * Math.sin(a) * 1.4, 0, cz + r * Math.cos(a) * 1.2], { high: o.height * rng(.74, 1.16), size: o.size * rng(.86, 1.1), lean: [rng(-.10, .10) + .3 * r * Math.sin(a), rng(-.10, .10) + .3 * r * Math.cos(a)], bud: rng() < o.buds }) }
}, red))
export const works = { redlily, redlilies }
