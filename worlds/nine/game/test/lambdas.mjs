// Lambdas that a kernel has to understand: every word, every sign, loops, lists, helpers and early returns. checks/ch19.mjs runs them on the processor, and test/card.mjs on the graphics card.
const balls = [[0, 1, 0, 1], [1, 0, 0, .5], [-1, 0, 2, .7]], tall = 3, ridge = x => 1 - Math.abs(2 * (x - Math.floor(x + .5))), mix = (a, b, t) => a + (b - a) * t, clamp = (x, lo = 0, hi = 1) => x < lo ? lo : x > hi ? hi : x
export const LAMBDAS = {
  sum: [({ at }) => at.x + 2 * at.y - at.z / 4 + 3],
  ball: [({ at }) => 2 - Math.hypot(at.x - 1, at.y, at.z + .5)],
  waves: [({ at }) => Math.sin(at.x) * Math.cos(3 * at.y) + Math.tanh(at.z) + Math.exp(-at.x * at.x)],
  noise: [({ at, noise }) => noise(at.x * 1.3, at.z * .7) + .5 * noise(at.x * 2.6 + 9, at.z * 1.4)],
  space: [({ at, noise }) => noise(at.x * 1.3, at.y, at.z * .7) - .5],
  ifs: [({ at }) => { let v = at.x; if (at.y > 0) { v += 2; if (at.z > at.x) v *= 2 } else v = -v; return v }],
  early: [({ at }) => { if (at.x > 1) return 5; if (at.y > at.x && at.z < 2) return at.y; return at.z }],
  loop: [({ at }) => { let s = 0, w = 1; for (let k = 0; k < 6; k++) { s += w * Math.abs(Math.sin(at.x * 2 ** k + k)); w /= 2 } return s }],
  list: [({ at }) => { let d = 9; for (const [x, y, z, r] of balls) d = Math.min(d, Math.hypot(at.x - x, at.y - y, at.z - z) - r); return -d }, { balls }],
  helper: [({ at }) => { const f = (a, b) => a * a + b, g = q => f(q, 1) - 2; return g(at.x) + f(at.y, at.z) }],
  outer: [({ at }) => ridge(at.x * .5) + tall, { tall, ridge }],
  ease: [({ at, ease }) => ease(-1, 1, at.x) * ease(0, 2, at.y) + clamp(at.z, -1, 1) + mix(at.x, at.y, .3), { clamp, mix }],
  rest: [({ at }) => at.x % 1.5 + Math.round(at.y * 2) + Math.trunc(at.z) + Math.ceil(at.x) + Math.sign(at.y)],
  powers: [({ at }) => at.x ** 2 + Math.abs(at.y) ** 1.7 + at.z ** 3 + (at.x * at.x + 1) ** -1 + Math.abs(at.y) ** .5],
  angle: [({ at }) => Math.atan2(at.x, at.z) + Math.acos(clamp(at.y / 3, -1, 1)), { clamp }],
  logs: [({ at }) => Math.log(1 + at.x * at.x) + Math.cbrt(at.y) + Math.log2(2 + Math.abs(at.z))],
  truths: [({ at }) => (at.x > 0 && !(at.y > 1) || at.z === 0 ? 1 : 0) + (at.x > at.y) * 2],
  plain: [(x, y, z) => x * y - z],
  arrays: [({ at }) => { const v = [at.x, at.y, at.z].map(q => q * q); let s = 0; for (const q of v) s += q; v[1] = 7; return s + v[1] + v.reduce((a, b) => a + b, 0) }],
  objects: [({ at }) => { const p = { x: at.x, y: at.y }; p.x += 1; return p.x * p.y }],
}
// The same points everywhere.
export const points = n => { let s = 5; const next = () => (s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x6d2b79f5 | 0) / 2147483648 * 4; return Array.from({ length: n }, () => [next(), next(), next()]) }
