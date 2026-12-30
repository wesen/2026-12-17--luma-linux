// Which of the browser's own functions give other last digits than Node does? From worlds/:
//   studio/far.sh studio/digits.mjs ../tmp/<folder> [firefox|chrome]
// Prints for each function how many of 20,000 results are different, and by how much at most, in units of the last digit.
import './help.mjs'
import {chromium, firefox} from 'playwright-core'
const [, which = 'firefox'] = process.argv.slice(2), N = 20000
const work = N => {
  let h = 123456789; const rnd = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296 }, X = Array.from({length: N}, () => 40 * (rnd() - .5)), Y = Array.from({length: N}, () => 40 * (rnd() - .5)), U = X.map(x => x / 20), P = X.map(x => Math.abs(x) + .001), E = Y.map(y => y / 12)
  const all = {sin: X.map(Math.sin), cos: X.map(Math.cos), tan: X.map(Math.tan), asin: U.map(Math.asin), acos: U.map(Math.acos), atan: X.map(Math.atan), atan2: X.map((x, i) => Math.atan2(x, Y[i])), exp: Y.map(y => Math.exp(y / 4)), log: P.map(Math.log), log2: P.map(Math.log2), tanh: U.map(Math.tanh), sinh: U.map(Math.sinh), cosh: U.map(Math.cosh), cbrt: X.map(Math.cbrt), hypot2: X.map((x, i) => Math.hypot(x, Y[i])), hypot3: X.map((x, i) => Math.hypot(x, Y[i], U[i])), pow: P.map((p, i) => Math.pow(p, E[i])), 'x ** 1.5': P.map(p => p ** 1.5), 'x ** .5': P.map(p => p ** .5), 'x ** 2': X.map(x => x ** 2), 'x ** 3': X.map(x => x ** 3), sqrt: P.map(Math.sqrt), expm1: U.map(Math.expm1), log10: P.map(Math.log10), log1p: P.map(Math.log1p)}
  return all
}
const here = work(N), browser = which === 'firefox' ? await firefox.launch() : await chromium.launch({channel: 'chrome', chromiumSandbox: true})
try {
  const page = await browser.newPage(), there = await page.evaluate(`(${work})(${N})`), F = new Float64Array(1), B = new BigInt64Array(F.buffer), bits = v => { F[0] = v; return B[0] }
  for (const [k, a] of Object.entries(here)) { let n = 0, most = 0n; a.forEach((v, i) => { const w = there[k][i]; if (Object.is(v, w)) return; n++; const d = bits(v) - bits(w), e = d < 0n ? -d : d; if (e > most) most = e }); console.log(`${k.padEnd(10)} ${String(n).padStart(6)} of ${N} different${n ? `, at most ${most} units` : ''}`) }
} finally { await browser.close() }
