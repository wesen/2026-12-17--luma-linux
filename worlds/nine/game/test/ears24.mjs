// The two ears, measured. node test/ears24.mjs
import { Ears, later, lift, AIR } from '../site/lib/ears.js'
import { fft } from './hear.mjs'
const RATE = 48000, clap = Float32Array.from({ length: 64 }, (_, i) => i === 20 ? 1 : 0)
// What do both ears get, if a click sounds at this place? The two answers, and what they say.
export function heard(at, { head, tail, echoes, far = 125, seconds = .05, list = clap, dull, hush, folds = true, skip = Math.floor(Math.hypot(...at) / AIR * RATE) - 60 } = {}) {
  const e = new Ears(RATE); e.gain = 1; e.folds = folds; const all = Math.ceil(seconds * RATE) + Math.max(0, skip), L = new Float32Array(all), R = new Float32Array(all)
  e.take([['list', 'clap', list], ['head', head ?? { at: [0, 0, 0], right: [1, 0, 0], up: [0, 1, 0], front: [0, 0, -1] }], ...tail ? [['tail', tail]] : [], ['start', 1, { list: 'clap', at, far, echoes, ...dull ? { dull } : {}, ...hush ? { hush } : {} }]]); e.fill(L, R); return { L, R, skip: Math.max(0, skip) }
}
export const strength = (data, f, from = 0, F = 2048) => { let a = 0, b = 0; for (let i = 0; i < F; i++) { const v = data[from + i] ?? 0; a += v * Math.cos(2 * Math.PI * f * i / RATE); b += v * Math.sin(2 * Math.PI * f * i / RATE) } return Math.hypot(a, b) }
export const db = v => 20 * Math.log10(v)
// When does the first sound arrive? Where it has reached a third of its largest value.
export const first = data => { let m = 0; for (const v of data) m = Math.max(m, Math.abs(v)); for (let i = 1; i < data.length; i++) if (Math.abs(data[i]) > m / 3) { const a = Math.abs(data[i - 1]), b = Math.abs(data[i]); return i - 21 + (m / 3 - a) / (b - a) } }
if (process.argv[1]?.endsWith('ears24.mjs')) {
  for (const turn of [0, 30, 60, 90, 120, 150, 180]) { const a = turn * Math.PI / 180, { L, R, skip } = heard([10 * Math.sin(a), 0, -10 * Math.cos(a)], { folds: false }), t = (first(L) - first(R)) / RATE * 1e6
    console.log(`${String(turn).padStart(4)} degrees to the right: left ear ${t.toFixed(0)} µs later, at 200, 1000, 4000, 10000 Hz the right one is ${[200, 1000, 4000, 10000].map(f => (db(strength(R, f, skip)) - db(strength(L, f, skip))).toFixed(1)).join(', ')} dB louder`) }
  for (const d of [1, 2, 10, 100, 400]) { const { L, skip } = heard([0, 0, -d], { folds: false }); console.log(`${d} m: ${[200, 1000, 4000, 8000].map(f => db(strength(L, f, skip)).toFixed(1)).join(', ')} dB, first after ${(first(L) / RATE * 1000).toFixed(2)} ms (${(d / AIR * 1000).toFixed(2)})`) }
  console.log('height: where is the deepest gap between 4 and 14 kHz?'); for (const h of [-40, -20, 0, 20, 45, 70, 90, 135, 180]) { const a = h * Math.PI / 180, { L, skip } = heard([0, 4 * Math.sin(a), -4 * Math.cos(a)]), row = Array.from({ length: 101 }, (_, i) => [4000 + 100 * i, db(strength(L, 4000 + 100 * i, skip))]), low = row.reduce((a, b) => b[1] < a[1] ? b : a), top = Math.max(...row.map(r => r[1])); console.log(`  ${h}: ${low[0]} Hz, ${(low[1] - top).toFixed(1)} dB`) }
  // How long does it take?
  const e = new Ears(RATE, 32), noise = Float32Array.from({ length: 48000 }, () => Math.random() - .5), L = new Float32Array(128), R = new Float32Array(128); e.take([['list', 'n', noise, true], ['tail', { long: 2 }], ...Array.from({ length: 32 }, (_, i) => ['start', i, { list: 'n', at: [i - 16, 1, -8 - i], far: 20 }])]); for (let i = 0; i < 400; i++) e.fill(L, R); const t0 = performance.now(); for (let i = 0; i < 1500; i++) { for (let k = 0; k < 32; k++) e.voices.get(k).to.at[0] += .001; e.fill(L, R) } const ms = performance.now() - t0; console.log(`32 voices and a room: ${(ms / (1500 * 128 / RATE * 1000) * 100).toFixed(1)}% of one processor`)
}
