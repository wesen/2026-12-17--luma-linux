// The same valley for everybody. How exactly sin, hypot, pow and their like have to be is written down nowhere, so every browser has its own, and their last digits are not the same. Over flat ground two ways are often equally long, and then such a digit decides which one it is. In Firefox 20 of the 99 nights were other valleys than in Chrome.
// So the game brings its own. They are made of plus, minus, times, divided and the square root, and those are the same everywhere. All but pow say to the last digit what those of Node say, where every valley has been judged. (For pow V8 asks the computer it runs on, so there is nothing to follow. Here it is at most one unit of the last digit away from that.)
// Whoever plans a valley loads this file before all others: nine.js, worker.js, atlas.js. a ** b cannot be replaced from outside, so whatever takes part in the planning writes Math.pow(a, b). Only a square may stay a ** 2.
// studio/alike.mjs tells whether a browser, or a computer whose last digits are wrong by chance, sees the same 99 valleys. checks/samemath.mjs compares every function with that of Node.
//
// All but hypot come from fdlibm (licenses/fdlibm.txt):
// Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved. Developed at SunSoft, a Sun Microsystems, Inc. business. Permission to use, copy, modify, and distribute this software is freely granted, provided that this notice is preserved.
// Copyright 2016 the V8 project authors. All rights reserved.

const own = { sin: Math.sin, cos: Math.cos, tan: Math.tan }, { abs, sqrt } = Math

// #region halves
// A number as its two halves. The upper one holds the sign, how large it is, and the first digits.
const F = new Float64Array(1), I = new Int32Array(F.buffer)
const high = x => { F[0] = x; return I[1] }, low = x => { F[0] = x; return I[0] }, made = (h, l) => { I[1] = h; I[0] = l; return F[0] }, cut = x => { F[0] = x; I[0] = 0; return F[0] }, withHigh = (x, h) => { F[0] = x; I[1] = h; return F[0] }
// #endregion

// #region turns
// sin, cos and tan: first the angle becomes one between -45 and 45 degrees, in two pieces A and B, so that nothing of it gets lost. rest() says how many quarters of a turn have been taken away. From 800,000 on it would take far more, and nobody here turns so far.
let A = 0, B = 0
const FAR = 0x413921fb, HALF = [0x3ff921fb, 0x400921fb, 0x4012d97c, 0x401921fb, 0x401f6a7a, 0x4022d97c, 0x4025fdbb, 0x402921fb, 0x402c463a, 0x402f6a7a, 0x4031475c, 0x4032d97c, 0x40346b9c, 0x4035fdbb, 0x40378fdb, 0x403921fb, 0x403ab41b, 0x403c463a, 0x403dd85a, 0x403f6a7a, 0x40407e4c, 0x4041475c, 0x4042106c, 0x4042d97c, 0x4043a28c, 0x40446b9c, 0x404534ac, 0x4045fdbb, 0x4046c6cb, 0x40478fdb, 0x404858eb, 0x404921fb]
const Q1 = 1.57079632673412561417e+00, Q1T = 6.07710050650619224932e-11, Q2 = 6.07710050630396597660e-11, Q2T = 2.02226624879595063154e-21, Q3 = 2.02226624871116645580e-21, Q3T = 8.47842766036889956997e-32
function rest(x) {
  const hx = high(x), ix = hx & 0x7fffffff
  if (ix < 0x4002d97c) {
    const s = hx > 0 ? 1 : -1; let z = x - s * Q1
    if (ix !== 0x3ff921fb) { A = z - s * Q1T; B = (z - A) - s * Q1T } else { z -= s * Q2; A = z - s * Q2T; B = (z - A) - s * Q2T } return s
  }
  let t = abs(x); const n = t * 6.36619772367581382433e-01 + .5 | 0; let r = t - n * Q1, w = n * Q1T; A = r - w
  if (n >= 32 || ix === HALF[n - 1]) {
    const j = ix >> 20
    if (j - (high(A) >> 20 & 0x7ff) > 16) {
      t = r; w = n * Q2; r = t - w; w = n * Q2T - ((t - r) - w); A = r - w
      if (j - (high(A) >> 20 & 0x7ff) > 49) { t = r; w = n * Q3; r = t - w; w = n * Q3T - ((t - r) - w); A = r - w }
    }
  }
  B = (r - A) - w; if (hx < 0) { A = -A; B = -B; return -n } return n
}
const nearCos = (x, y) => {
  const ix = high(x) & 0x7fffffff; if (ix < 0x3e400000) return 1
  const z = x * x, r = z * (4.16666666666666019037e-02 + z * (-1.38888888888741095749e-03 + z * (2.48015872894767294178e-05 + z * (-2.75573143513906633035e-07 + z * (2.08757232129817482790e-09 + z * -1.13596475577881948265e-11)))))
  if (ix < 0x3fd33333) return 1 - (.5 * z - (z * r - x * y))
  const q = ix > 0x3fe90000 ? .28125 : made(ix - 0x00200000, 0), h = .5 * z - q, a = 1 - q; return a - (h - (z * r - x * y))
}
const nearSin = (x, y, two) => {
  if ((high(x) & 0x7fffffff) < 0x3e400000) return x
  const z = x * x, v = z * x, r = 8.33333333332248946124e-03 + z * (-1.98412698298579493134e-04 + z * (2.75573137070700676789e-06 + z * (-2.50507602534068634195e-08 + z * 1.58969099521155010221e-10)))
  return two ? x - ((z * (.5 * y - v * r) - y) - v * -1.66666666666666324348e-01) : x + v * (-1.66666666666666324348e-01 + z * r)
}
const T = [3.33333333333334091986e-01, 1.33333333333201242699e-01, 5.39682539762260521377e-02, 2.18694882948595424599e-02, 8.86323982359930005737e-03, 3.59207910759131235356e-03, 1.45620945432529025516e-03, 5.88041240820264096874e-04, 2.46463134818469906812e-04, 7.81794442939557092300e-05, 7.14072491382608190305e-05, -1.85586374855275456654e-05, 2.59073051863633712884e-05]
const nearTan = (x, y, iy) => {
  const hx = high(x), ix = hx & 0x7fffffff; let z, w, v, s
  if (ix < 0x3e300000) { if ((ix | low(x) | iy + 1) === 0) return 1 / abs(x); if (iy === 1) return x; w = x + y; z = cut(w); v = y - (z - x); const a = -1 / w, t = cut(a); s = 1 + t * z; return t + a * (s + t * v) }
  if (ix >= 0x3fe59428) { if (hx < 0) { x = -x; y = -y } z = 7.85398163397448278999e-01 - x; w = 3.06161699786838301793e-17 - y; x = z + w; y = 0 }
  z = x * x; w = z * z; let r = T[1] + w * (T[3] + w * (T[5] + w * (T[7] + w * (T[9] + w * T[11])))); v = z * (T[2] + w * (T[4] + w * (T[6] + w * (T[8] + w * (T[10] + w * T[12]))))); s = z * x; r = y + z * (s * (r + v) + y); r += T[0] * s; w = x + r
  if (ix >= 0x3fe59428) { v = iy; return (1 - (hx >> 30 & 2)) * (v - 2 * (x - (w * w / (w + v) - r))) }
  if (iy === 1) return w; z = cut(w); v = r - (z - x); const a = -1 / w, t = cut(a); s = 1 + t * z; return t + a * (s + t * v)
}
function sin(x) {
  x = +x; const ix = high(x) & 0x7fffffff; if (ix <= 0x3fe921fb) return nearSin(x, 0, false); if (ix > FAR) return own.sin(x)
  const n = rest(x) & 3; return n === 0 ? nearSin(A, B, true) : n === 1 ? nearCos(A, B) : n === 2 ? -nearSin(A, B, true) : -nearCos(A, B)
}
function cos(x) {
  x = +x; const ix = high(x) & 0x7fffffff; if (ix <= 0x3fe921fb) return nearCos(x, 0); if (ix > FAR) return own.cos(x)
  const n = rest(x) & 3; return n === 0 ? nearCos(A, B) : n === 1 ? -nearSin(A, B, true) : n === 2 ? -nearCos(A, B) : nearSin(A, B, true)
}
function tan(x) { x = +x; const ix = high(x) & 0x7fffffff; if (ix <= 0x3fe921fb) return nearTan(x, 0, 1); if (ix > FAR) return own.tan(x); const n = rest(x); return nearTan(A, B, 1 - ((n & 1) << 1)) }
// #endregion

// #region angles
const PI = 3.14159265358979311600e+00, P2 = 1.57079632679489655800e+00, P2L = 6.12323399573676603587e-17
const bow = z => z * (1.66666666666666657415e-01 + z * (-3.25565818622400915405e-01 + z * (2.01212532134862925881e-01 + z * (-4.00555345006794114027e-02 + z * (7.91534994289814532176e-04 + z * 3.47933107596021167570e-05))))) / (1 + z * (-2.40339491173441421878e+00 + z * (2.02094576023350569471e+00 + z * (-6.88283971605453293030e-01 + z * 7.70381505559019352791e-02))))
function acos(x) {
  x = +x; const hx = high(x), ix = hx & 0x7fffffff; if (ix >= 0x3ff00000) return (ix - 0x3ff00000 | low(x)) === 0 ? hx > 0 ? 0 : PI + 2 * P2L : NaN
  if (ix < 0x3fe00000) return ix <= 0x3c600000 ? P2 + P2L : P2 - (x - (P2L - x * bow(x * x)))
  if (hx < 0) { const z = (1 + x) * .5, s = sqrt(z), w = bow(z) * s - P2L; return PI - 2 * (s + w) }
  const z = (1 - x) * .5, s = sqrt(z), d = cut(s), c = (z - d * d) / (s + d), w = bow(z) * s + c; return 2 * (d + w)
}
function asin(x) {
  x = +x; const hx = high(x), ix = hx & 0x7fffffff; if (ix >= 0x3ff00000) return (ix - 0x3ff00000 | low(x)) === 0 ? x * P2 + x * P2L : NaN
  if (ix < 0x3fe00000) return ix < 0x3e400000 ? x : x + x * bow(x * x)
  let t = (1 - abs(x)) * .5; const s = sqrt(t), r = bow(t)
  if (ix >= 0x3fef3333) t = P2 - (2 * (s + s * r) - P2L); else { const w = cut(s), c = (t - w * w) / (s + w), p = 2 * s * r - (P2L - 2 * c), q = 7.85398163397448278999e-01 - 2 * w; t = 7.85398163397448278999e-01 - (p - q) } return hx > 0 ? t : -t
}
const HI = [4.63647609000806093515e-01, 7.85398163397448278999e-01, 9.82793723247329054082e-01, 1.57079632679489655800e+00], LO = [2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17]
const AT = [3.33333333333329318027e-01, -1.99999999998764832476e-01, 1.42857142725034663711e-01, -1.11111104054623557880e-01, 9.09088713343650656196e-02, -7.69187620504482999495e-02, 6.66107313738753120669e-02, -5.83357013379057348645e-02, 4.97687799461593236017e-02, -3.65315727442169155270e-02, 1.62858201153657823623e-02]
function atan(x) {
  x = +x; const hx = high(x), ix = hx & 0x7fffffff; if (ix >= 0x44100000) return x !== x ? x : hx > 0 ? HI[3] + LO[3] : -HI[3] - LO[3]
  let i = -1; if (ix < 0x3fdc0000) { if (ix < 0x3e400000) return x } else { x = abs(x); if (ix < 0x3ff30000) { if (ix < 0x3fe60000) { i = 0; x = (2 * x - 1) / (2 + x) } else { i = 1; x = (x - 1) / (x + 1) } } else if (ix < 0x40038000) { i = 2; x = (x - 1.5) / (1 + 1.5 * x) } else { i = 3; x = -1 / x } }
  const z = x * x, w = z * z, s = z * (AT[0] + w * (AT[2] + w * (AT[4] + w * (AT[6] + w * (AT[8] + w * AT[10]))))), q = w * (AT[1] + w * (AT[3] + w * (AT[5] + w * (AT[7] + w * AT[9]))))
  if (i < 0) return x - x * (s + q); const a = HI[i] - ((x * (s + q) - LO[i]) - x); return hx < 0 ? -a : a
}
const PL = 1.2246467991473531772e-16, INF = 0x7ff00000
function atan2(y, x) {
  y = +y; x = +x; if (x !== x || y !== y) return NaN; const hx = high(x), lx = low(x), ix = hx & 0x7fffffff, hy = high(y), iy = hy & 0x7fffffff; if (x === 1) return atan(y)
  const m = hy >> 31 & 1 | hx >> 30 & 2; if (y === 0) return m < 2 ? y : m === 2 ? PI : -PI; if ((ix | lx) === 0) return hy < 0 ? -P2 : P2
  if (ix === INF) { if (iy === INF) return m === 0 ? PI / 4 : m === 1 ? -PI / 4 : m === 2 ? 3 * (PI / 4) : -3 * (PI / 4); return m === 0 ? 0 : m === 1 ? -0 : m === 2 ? PI : -PI } if (iy === INF) return hy < 0 ? -P2 : P2
  const k = iy - ix >> 20; let q = m, z; if (k > 60) { z = P2 + .5 * PL; q &= 1 } else z = hx < 0 && k < -60 ? 0 : atan(abs(y / x)); return q === 0 ? z : q === 1 ? -z : q === 2 ? PI - (z - PL) : (z - PL) - PI
}
// #endregion

// #region powers
const LN2H = 6.93147180369123816490e-01, LN2L = 1.90821492927058770002e-10
const curve = t => t * (1.66666666666666019037e-01 + t * (-2.77777777770155933842e-03 + t * (6.61375632143793436117e-05 + t * (-1.65339022054652515390e-06 + t * 4.13813679705723846039e-08))))
function exp(x) {
  x = +x; const h = high(x), down = h >> 31 & 1, hx = h & 0x7fffffff; let hi = 0, lo = 0, k = 0
  if (hx >= 0x40862e42) { if (x !== x) return x; if (hx >= INF) return down ? 0 : x; if (x > 7.09782712893383973096e+02) return Infinity; if (x < -7.45133219101941108420e+02) return 0 }
  if (hx > 0x3fd62e42) { if (hx < 0x3ff0a2b2) { if (x === 1) return Math.E; hi = down ? x + LN2H : x - LN2H; lo = down ? -LN2L : LN2L; k = 1 - down - down } else { k = 1.44269504088896338700e+00 * x + (down ? -.5 : .5) | 0; hi = x - k * LN2H; lo = k * LN2L } x = hi - lo } else if (hx < 0x3e300000) return 1 + x
  const c = x - curve(x * x); if (k === 0) return 1 - ((x * c) / (c - 2) - x); const y = 1 - ((lo - (x * c) / (2 - c)) - hi)
  return k === 1024 ? y * 2 * 8.988465674311579539e307 : k >= -1021 ? y * made(0x3ff00000 + (k << 20), 0) : y * made(0x3ff00000 + (k + 1000 << 20), 0) * 9.33263618503218878990e-302
}
// log and log2 begin alike: x is 2 to the power K, times 1 + f
let K = 0
const parted = x => { K = 0; let hx = high(x); if (hx < 0x00100000) { K = -54; x *= 1.80143985094819840000e+16; hx = high(x) } K += (hx >> 20) - 1023; hx &= 0x000fffff; const i = hx + 0x95f64 & 0x100000; K += i >> 20; return [withHigh(x, hx | i ^ 0x3ff00000) - 1, hx] }
const LG = [0, 6.666666666666735130e-01, 3.999999999940941908e-01, 2.857142874366239149e-01, 2.222219843214978396e-01, 1.818357216161805012e-01, 1.531383769920937332e-01, 1.479819860511658591e-01], lower = (z, w) => { const t1 = w * (LG[2] + w * (LG[4] + w * LG[6])), t2 = z * (LG[1] + w * (LG[3] + w * (LG[5] + w * LG[7]))); return t2 + t1 }
function log(x) {
  x = +x; if (x === 0) return -Infinity; if (!(x > 0)) return NaN; if (x === Infinity) return x; const [f, hx] = parted(x), k = K
  if ((0x000fffff & 2 + hx) < 3) { if (f === 0) return k === 0 ? 0 : k * LN2H + k * LN2L; const R = f * f * (.5 - .33333333333333333 * f); return k === 0 ? f - R : k * LN2H - ((R - k * LN2L) - f) }
  const s = f / (2 + f), z = s * s, R = lower(z, z * z); if ((hx - 0x6147a | 0x6b851 - hx) > 0) { const h = .5 * f * f; return k === 0 ? f - (h - s * (h + R)) : k * LN2H - ((h - (s * (h + R) + k * LN2L)) - f) } return k === 0 ? f - s * (f - R) : k * LN2H - ((s * (f - R) - k * LN2L) - f)
}
function log2(x) {
  x = +x; if (x === 0) return -Infinity; if (!(x > 0)) return NaN; if (x === Infinity) return x; if (x === 1) return 0; const [f] = parted(x), y = K, h = .5 * f * f, s = f / (2 + f), z = s * s, r = s * (h + lower(z, z * z)), hi = cut(f - h), lo = (f - hi) - h + r, up = hi * 1.44269504072144627571e+00, w = y + up
  return (lo + hi) * 1.67517131648865118353e-10 + lo * 1.44269504072144627571e+00 + ((y - w) + up) + w
}
// The first half of the work is the logarithm of x, in two pieces, and it does not ask for y. The spiral of the Heap takes powers of the same two numbers a million times, so the last two of them are kept.
let x1 = NaN, u1 = 0, v1 = 0, x2 = NaN, u2 = 0, v2 = 0
function pow(x, y) {
  if (y > -1e5 && y < 1e5 && y !== 0 && y !== 1 && y !== -1 && y !== 2 && y !== .5) { if (x === x1) return raised(1, y, u1, v1); if (x === x2) return raised(1, y, u2, v2) }
  x = +x; y = +y; if (y === 0) return 1; if (x !== x || y !== y) return NaN; const hx = high(x), lx = low(x), hy = high(y), ly = low(y), iy = hy & 0x7fffffff; let ix = hx & 0x7fffffff, whole = 0          // whole: 1 for an odd number, 2 for an even one
  if (hx < 0) { if (iy >= 0x43400000) whole = 2; else if (iy >= 0x3ff00000) { const k = (iy >> 20) - 0x3ff; if (k > 20) { const j = ly >>> 52 - k; if (j << 52 - k === ly) whole = 2 - (j & 1) } else if (ly === 0) { const j = iy >> 20 - k; if (j << 20 - k === iy) whole = 2 - (j & 1) } } }
  if (ly === 0) { if (iy === INF) return (ix - 0x3ff00000 | lx) === 0 ? NaN : ix >= 0x3ff00000 ? hy >= 0 ? y : 0 : hy < 0 ? -y : 0; if (iy === 0x3ff00000) return hy < 0 ? 1 / x : x; if (hy === 0x40000000) return x * x; if (hy === 0x3fe00000 && hx >= 0) return sqrt(x) }
  let ax = abs(x); if (lx === 0 && (ix === INF || ix === 0 || ix === 0x3ff00000)) { let z = hy < 0 ? 1 / ax : ax; if (hx < 0) { if ((ix - 0x3ff00000 | whole) === 0) z = NaN; else if (whole === 1) z = -z } return z }
  let n = (hx >> 31) + 1; if ((n | whole) === 0) return NaN; const s = (n | whole - 1) === 0 ? -1 : 1; let t1, t2
  if (iy > 0x41e00000) {
    if (iy > 0x43f00000) { if (ix <= 0x3fefffff) return hy < 0 ? Infinity : 0; if (ix >= 0x3ff00000) return hy > 0 ? Infinity : 0 } if (ix < 0x3fefffff) return hy < 0 ? s * Infinity : s * 0; if (ix > 0x3ff00000) return hy > 0 ? s * Infinity : s * 0
    const t = ax - 1, w = (t * t) * (.5 - t * (.3333333333333333333333 - t * .25)), u = 1.44269502162933349609e+00 * t, v = t * 1.92596299112661746887e-08 - w * 1.44269504088896338700e+00; t1 = cut(u + v); t2 = v - (t1 - u)
  } else {
    n = 0; if (ix < 0x00100000) { ax *= 9007199254740992; n -= 53; ix = high(ax) } n += (ix >> 20) - 0x3ff; const j = ix & 0x000fffff; ix = j | 0x3ff00000; let k = 0; if (j <= 0x3988e) k = 0; else if (j < 0xbb67a) k = 1; else { n += 1; ix -= 0x00100000 } ax = withHigh(ax, ix); const b = k ? 1.5 : 1
    let u = ax - b, v = 1 / (ax + b); const ss = u * v, sh = cut(ss); let th = made((ix >> 1 | 0x20000000) + 0x00080000 + (k << 18), 0), tl = ax - (th - b); const sl = v * ((u - sh * th) - sh * tl); let s2 = ss * ss, r = s2 * s2 * (5.99999999999994648725e-01 + s2 * (4.28571428578550184252e-01 + s2 * (3.33333329818377432918e-01 + s2 * (2.72728123808534006489e-01 + s2 * (2.30660745775561754067e-01 + s2 * 2.06975017800338417784e-01))))); r += sl * (sh + ss); s2 = sh * sh
    th = cut(3 + s2 + r); tl = r - ((th - 3) - s2); u = sh * th; v = sl * th + tl * ss; const ph = cut(u + v), pl = v - (ph - u), zh = 9.61796700954437255859e-01 * ph, zl = -7.02846165095275826516e-09 * ph + pl * 9.61796693925975554329e-01 + (k ? 1.35003920212974897128e-08 : 0), dh = k ? 5.84962487220764160156e-01 : 0; t1 = cut(((zh + zl) + dh) + n); t2 = zl - (((t1 - n) - dh) - zh); if (hx > 0) { x2 = x1; u2 = u1; v2 = v1; x1 = x; u1 = t1; v1 = t2 }
  }
  return raised(s, y, t1, t2)
}
// The second half: 2 to the power y * (t1 + t2), and its sign
function raised(s, y, t1, t2) {
  let n = 0; const y1 = cut(y), pl = (y - y1) * t1 + y * t2; let ph = y1 * t1, z = pl + ph; const j = high(z), i = low(z)
  if (j >= 0x40900000) { if ((j - 0x40900000 | i) !== 0 || pl + 8.0085662595372944372e-17 > z - ph) return s * Infinity } else if ((j & 0x7fffffff) >= 0x4090cc00 && ((j - (0xc090cc00 | 0) | i) !== 0 || pl <= z - ph)) return s * 0
  const e = j & 0x7fffffff; if (e > 0x3fe00000) { let k = (e >> 20) - 0x3ff; n = j + (0x00100000 >> k + 1); k = ((n & 0x7fffffff) >> 20) - 0x3ff; const t = made(n & ~(0x000fffff >> k), 0); n = (n & 0x000fffff | 0x00100000) >> 20 - k; if (j < 0) n = -n; ph -= t }
  let t = cut(pl + ph); const u = t * 6.93147182464599609375e-01, v = (pl - (t - ph)) * 6.93147180559945286227e-01 + t * -1.90465429995776804525e-09; z = u + v; const w = v - (z - u); t = z * z; t1 = z - curve(t); const r = z * t1 / (t1 - 2) - (w + z * w); z = 1 - (r - z)
  const h = high(z) + (n << 20) | 0; return s * (h >> 20 <= 0 ? z * made(n + 1077 << 20, 0) * 2 ** -54 : withHigh(z, h))
}
// #endregion

// #region hypot
// As V8 does it: everything as a part of the largest one, and what the last sum has lost is given back to the next one.
function hypot(a, b, c) {
  const n = arguments.length
  if (n === 2) { a = abs(a); b = abs(b); if (a === Infinity || b === Infinity) return Infinity; const m = a > b ? a : b; if (a !== a || b !== b) return NaN; if (m === 0) return 0; a /= m; b /= m; return sqrt(a * a + b * b) * m }
  if (n === 3) { a = abs(a); b = abs(b); c = abs(c); if (a === Infinity || b === Infinity || c === Infinity) return Infinity; if (a !== a || b !== b || c !== c) return NaN; const m = Math.max(a, b, c); if (m === 0) return 0; a /= m; b /= m; c /= m; const p = a * a, q = b * b, lost = (p + q) - p - q; return sqrt(p + q + (c * c - lost)) * m }
  let m = 0, none = false; for (let i = 0; i < n; i++) { const v = abs(arguments[i]); if (v !== v) none = true; else if (v > m) m = v } if (m === Infinity) return m; if (none) return NaN; if (m === 0) return 0
  let sum = 0, lost = 0; for (let i = 0; i < n; i++) { const v = abs(arguments[i]) / m, s = v * v - lost, t = sum + s; lost = (t - sum) - s; sum = t } return n === 1 ? abs(a) : sqrt(sum) * m
}
// #endregion

export const same = { sin, cos, tan, asin, acos, atan, atan2, exp, log, log2, pow, hypot }
if (!Math.same) { for (const [name, f] of Object.entries(same)) Object.defineProperty(Math, name, { value: f, writable: true, configurable: true }); Object.defineProperty(Math, 'same', { value: true }) }
