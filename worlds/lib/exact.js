// The same numbers on every computer. + - * / and Math.sqrt are rounded in one way only, and all browsers keep to it. Twelve other functions of Math are
// not: their last bit may differ, because the language does not say how it has to be worked out. Here they are built from what never differs.
// The constants of the sine, the cosine, the exponential, the logarithm and the arc tangent are those of fdlibm (Sun Microsystems, 1993, freely usable).

const F = new Float64Array(1), U = new Uint32Array(F.buffer), HALF = 1.5707963267948966          // U: the 64 bits of the number in F, as two whole numbers. HALF is half of pi
// x times 2 to the power of k, written straight into the bits of the number
const scale = (x, k) => { while (k > 1000) { x *= 1.0715086071862673e301; k -= 1000 } while (k < -1000) { x *= 9.332636185032189e-302; k += 1000 } F[0] = 1; U[1] = 1023 + k << 20; return x * F[0] }

// #region sine
// The curve of the sine between -45 and 45 degrees, as a sum of powers of r. z is r * r. The numbers are close to -1/6, 1/120, -1/5040 and so on.
const S = z => -1.66666666666666324348e-01 + z * (8.33333333332248946124e-03 + z * (-1.98412698298579493134e-04
  + z * (2.75573137070700676789e-06 + z * (-2.50507602534068634195e-08 + z * 1.58969099521155010221e-10))))
const C = z => 4.16666666666666019037e-02 + z * (-1.38888888888741095749e-03 + z * (2.48015872894767294178e-05
  + z * (-2.75573143513906633035e-07 + z * (2.08757232129817482790e-09 + z * -1.13596475577881948265e-11))))
// Take away quarter turns until less than half of one is left. Then it is a sine or a cosine, with or without a minus.
const wave = (x, turn) => {
  if (!(x - x === 0)) return NaN; if (x > 1e6 || x < -1e6) x %= 6.283185307179586                        // far out, a few digits are lost, but they are lost in the same way everywhere
  const n = Math.floor(x * .6366197723675814 + .5)                                          // how many quarter turns?
  const r = x - n * 1.57079632673412561417 - n * 6.07710050650619224932e-11, z = r * r      // a quarter turn in two parts, so that no digit is lost
  const q = ((n + turn) % 4 + 4) % 4, v = q % 2 ? 1 - (.5 * z - z * z * C(z)) : r + r * z * S(z)
  return q > 1 ? -v : v
}
const sin = x => x === 0 ? x : wave(x, 0), cos = x => wave(x, 1), tan = x => x === 0 ? x : wave(x, 0) / wave(x, 1)
// #endregion

const exp = x => {
  if (x !== x) return x; if (x > 709.782712893384) return Infinity; if (x < -745.1332191019411) return 0
  const k = Math.floor(x * 1.4426950408889634 + .5), hi = x - k * 6.93147180369123816490e-01, lo = k * 1.90821492927058770002e-10, r = hi - lo, t = r * r
  const c = r - t * (1.66666666666666019037e-01 + t * (-2.77777777770155933842e-03 + t * (6.61375632143793436117e-05 + t * (-1.65339022054652515390e-06 + t * 4.13813679705723846039e-08))))
  return scale(1 - (lo - r * c / (2 - c) - hi), k)
}
const log = x => {
  if (x !== x || x < 0) return NaN; if (x === 0) return -Infinity; if (x === Infinity) return x
  let k = 0; if (x < 2.2250738585072014e-308) { x *= 18014398509481984; k = -54 }
  F[0] = x; k += (U[1] >>> 20) - 1023; U[1] = U[1] & 1048575 | 1072693248; let m = F[0]; if (m > 1.4142135623730951) { m /= 2; k++ }
  const f = m - 1, s = f / (2 + f), z = s * s, w = z * z, h = .5 * f * f
  const R = w * (3.999999999940941908e-01 + w * (2.222219843214978396e-01 + w * 1.531383769920937332e-01)) + z * (6.666666666666735130e-01 + w * (2.857142874366239149e-01 + w * (1.818357216161805012e-01 + w * 1.479819860511658591e-01)))
  return k * 6.93147180369123816490e-01 - (h - (s * (h + R) + k * 1.90821492927058770002e-10) - f)
}
const pow = (a, b) => {
  if (b === 0) return 1; if (b !== b || a !== a) return NaN; const size = Math.abs(a)
  if (b === Infinity || b === -Infinity) return size === 1 ? NaN : size > 1 === b > 0 ? Infinity : 0; if (size === Infinity) return (b % 2 === 1 || b % 2 === -1) && a < 0 ? (b > 0 ? a : -0) : b > 0 ? Infinity : 0
  if (b === .5 && a >= 0) return Math.sqrt(a); if (a === 1) return 1
  if (Number.isInteger(b) && Math.abs(b) <= 64) { let n = Math.abs(b), r = 1, q = a; while (n) { if (n & 1) r *= q; q *= q; n >>= 1 } return b < 0 ? 1 / r : r }          // a few multiplications
  if (a < 0) return Number.isInteger(b) ? (b % 2 ? -1 : 1) * exp(b * log(-a)) : NaN; if (a === 0) return b > 0 ? 0 : Infinity
  return exp(b * log(a))
}
const T = [3.33333333333329318027e-01, -1.99999999998764832476e-01, 1.42857142725034663711e-01, -1.11111104054623557880e-01, 9.09088713343650656196e-02, -7.69187620504482999495e-02, 6.66107313738753120669e-02, -5.83357013379057348645e-02, 4.97687799461593236017e-02, -3.65315727442169155270e-02, 1.62858201153657823623e-02]
const atan = x => {
  if (x !== x) return x; const s = x < 0 ? -1 : 1; let a = Math.abs(x), hi = 0, lo = 0; if (a > 1e17) return s * HALF
  if (a >= .4375) {
    if (a < .6875) { a = (2 * a - 1) / (2 + a); hi = 4.63647609000806093515e-01; lo = 2.26987774529616870924e-17 } else if (a < 1.1875) { a = (a - 1) / (a + 1); hi = 7.85398163397448278999e-01; lo = 3.06161699786838301793e-17 }
    else if (a < 2.4375) { a = (a - 1.5) / (1 + 1.5 * a); hi = 9.82793723247329054082e-01; lo = 1.39033110312309984516e-17 } else { a = -1 / a; hi = HALF; lo = 6.12323399573676603587e-17 }
  }
  const z = a * a, w = z * z, p = z * (T[0] + w * (T[2] + w * (T[4] + w * (T[6] + w * (T[8] + w * T[10]))))) + w * (T[1] + w * (T[3] + w * (T[5] + w * (T[7] + w * T[9]))))
  return x === 0 ? x : s * (hi - (a * p - lo - a))
}
const atan2 = (y, x) => {
  if (x !== x || y !== y) return NaN; if (Math.abs(x) === Infinity && Math.abs(y) === Infinity) return Math.sign(y) * (x > 0 ? HALF / 2 : 3 * HALF / 2); const m = Object.is(y, -0) || y < 0 ? -1 : 1
  if (y === 0) return x > 0 || Object.is(x, 0) ? y : m * Math.PI; if (x === 0) return m * HALF
  const a = atan(Math.abs(y / x)); return m * (x > 0 ? a : Math.PI - (a - 1.2246467991473532e-16))
}
const asin = x => Math.abs(x) > 1 ? NaN : atan2(x, Math.sqrt((1 - x) * (1 + x))), acos = x => Math.abs(x) > 1 ? NaN : atan2(Math.sqrt((1 - x) * (1 + x)), x)
const hypot = (...l) => { let s = 0; for (const v of l) s += v * v; return s < 1e-290 || s === Infinity || s !== s ? far(l) : Math.sqrt(s) }
const far = l => { const most = Math.max(...l.map(Math.abs)); if (l.some(v => Math.abs(v) === Infinity)) return Infinity; if (!(most > 0)) return most === 0 ? 0 : l.length ? NaN : 0; let s = 0; for (const v of l) s += v / most * (v / most); return most * Math.sqrt(s) }          // numbers whose squares would be too large or too small to be written down
const cbrt = x => { if (x === 0 || x - x !== 0) return x; const a = Math.abs(x); let y = exp(log(a) / 3); y -= (y * y * y - a) / (3 * y * y); y -= (y * y * y - a) / (3 * y * y); return x < 0 ? -y : y }

// The others are needed less often, so they are put together from those above. Close to 0, exp(x) - 1 would lose most of its digits, and x / log(exp(x)) brings them back.
const log1p = x => { const u = 1 + x; return u === 1 || u === Infinity ? x : log(u) * (x / (u - 1)) }, expm1 = x => { const u = exp(x); return u === 1 || u === Infinity || x !== x ? (u === Infinity ? u : x) : u < 1e-16 ? -1 : u > 1e16 ? u : (u - 1) * (x / log(u)) }
const odd = f => x => x < 0 || Object.is(x, -0) ? -f(-x) : f(x), tanh = odd(x => { if (x > 22) return 1; const m = expm1(2 * x); return m / (m + 2) }), sinh = odd(x => { const m = expm1(x); return m === Infinity ? m : (m + m / (m + 1)) / 2 }), cosh = x => { const e = exp(Math.abs(x)); return (e + 1 / e) / 2 }
const asinh = odd(x => x === Infinity ? x : log1p(x + x * x / (1 + Math.sqrt(1 + x * x)))), acosh = x => { const t = x - 1; return x < 1 ? NaN : log1p(t + Math.sqrt(2 * t + t * t)) }, atanh = odd(x => .5 * log1p(2 * x / (1 - x)))
const log2 = x => { const r = log(x) / Math.LN2, n = Math.round(r); return Math.abs(n) < 1023 && scale(1, n) === x ? n : r }, log10 = x => { const r = log(x) / Math.LN10, n = Math.round(r); return n >= 0 && n < 23 && pow(10, n) === x ? n : r }

export const OWN = { sin, cos, tan, exp, log, pow, atan, atan2, asin, acos, hypot, cbrt, tanh, log2, log10, log1p, expm1, sinh, cosh, asinh, acosh, atanh }
// #region exact
// From now on, the whole page computes with our own functions. exact(false) brings the usual ones back.
export const usual = Object.fromEntries(Object.keys(OWN).map(k => [k, Math[k]]))
export const exact = (on = true) => { Object.assign(Math, on ? OWN : usual); return on }
export const isExact = () => Math.sin === sin
// #endregion

// #region powers
// The sign ** is one of the twelve as well, and nobody can give it another meaning. So a program for a shared world is rewritten: a ** b becomes Math.pow(a, b).
// Go through the words from the end to the beginning. What stands on the left of the sign is a value with everything that hangs on it, such as p.list[3](x).
const WORD = /\s+|\/\/[^\n]*|\/\*[^]*?\*\/|'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`|\d[\w.]*|\.\d\w*|[A-Za-z_$][\w$]*|\*\*=|\*\*|\?\.|[^]/g
export function powers(text) {
  const all = text.match(WORD) ?? [], blank = w => /^(\s|\/[/*])/.test(w), open = '([{', shut = ')]}', value = w => /^[\w$.'"`]/.test(w) && w !== '.' || shut.includes(w)
  if (!all.includes('**')) return text
  const back = i => { do i--; while (i >= 0 && blank(all[i])); return i }, on = i => { do i++; while (i < all.length && blank(all[i])); return i }
  const match = (i, step) => { let deep = 0; for (; i >= 0 && i < all.length; i += step) { if (all[i].length === 1 && (step < 0 ? shut : open).includes(all[i])) deep++; if (all[i].length === 1 && (step < 0 ? open : shut).includes(all[i]) && !--deep) return i } return i }
  for (let i = all.length - 1; i > 0; i--) {
    if (all[i] !== '**') continue
    let a = back(i); for (;;) { if (')]'.includes(all[a])) { a = match(a, -1); const b = back(a); if (b >= 0 && (/^[\w$]/.test(all[b]) && !/^(return|const|let|in|of|typeof|case)$/.test(all[b]) || ')]'.includes(all[b]))) { a = b; continue } } const b = back(a); if (b >= 0 && (all[b] === '.' || all[b] === '?.')) { a = back(b); continue } break }
    let b = on(i); while (/^[-+!~]$/.test(all[b])) b = on(b)
    for (;;) { if (all[b].length === 1 && open.includes(all[b])) b = match(b, 1); const c = on(b); if (c < all.length && (all[c] === '(' || all[c] === '[')) { b = c; continue } if (c < all.length && (all[c] === '.' || all[c] === '?.')) { b = on(c); continue } break }
    all.splice(a, b - a + 1, `Math.pow(${powers(all.slice(a, i).join("")).trimEnd()}, ${all.slice(i + 1, b + 1).join('').trimStart()})`); i = a
  }
  return all.join('')
}
// #endregion
