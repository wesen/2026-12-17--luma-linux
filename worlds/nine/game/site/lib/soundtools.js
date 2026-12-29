// What the sounds of Ninety-Nine are made with: lists of numbers that are worked out once, noise that has gone through a door of a certain width, and something of wood, clay or iron that is hit (nightsound.js, onewrong.js).
import { source } from './sound.js'

export const RATE = 48000, TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, fract = v => v - Math.floor(v), lerp = (a, b, t) => a + (b - a) * t, towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt))
const SINE = Float32Array.from({ length: 8192 }, (_, i) => Math.sin(TAU * i / 8192))
// A sine that is asked in turns, and not in radians.
export const wave = turns => SINE[Math.floor((turns - Math.floor(turns)) * 8192)]
// A list that is worked out when somebody hears it for the first time. fill writes numbers from -1 to 1, with every share-th number, and the ones in between lie on straight lines.
export const list = (L, fill, share = 2) => { let made = null; return source('given', { data: () => made ??= (() => { const n = Math.round(L * RATE / share), low = new Float32Array(n), out = new Float32Array(share * n); fill(low, RATE / share, n); for (let k = 0, i = 0; k < n; k++) { const a = low[k], d = ((k + 1 < n ? low[k + 1] : low[0]) - a) / share; for (let j = 0; j < share; j++) out[i++] = a + d * j } return out })() }) }
// Noise that has gone through a door of a certain width: low and high in hertz.
export const noise = (rng, R) => { let a = 0, b = 0, l = -1, h = -1, p = 0, q = 0; return (low, high) => { if (low !== l) q = 1 - Math.exp(-TAU * (l = low) / R); if (high !== h) p = 1 - Math.exp(-TAU * (h = high) / R); a += p * (rng(-1, 1) - a); b += q * (a - b); return a - b } }
// Something of wood, clay or iron is hit: a few tones that fade, each with its own pace. Written into a list, from a certain moment on.
export const hit = (out, R, at, f, much, { tones = [[1, 1, 1], [2.76, .6, .4], [5.4, .35, .2]], lasts = .08, rng = null } = {}) => { const o = Math.floor(at * R), n = Math.min(out.length - o, Math.ceil(5 * lasts * R)); for (let i = 0; i < n; i++) { let y = 0; for (const [m, g, d] of tones) y += g * Math.exp(-i / R / (lasts * d)) * wave(f * m * i / R); out[o + i] += much * Math.min(1, i / 14) * (y + (rng ? .3 * rng(-1, 1) * Math.exp(-i / R / .004) : 0)) } }
export const CLAY = [[1, 1, 1], [1.52, .7, .7], [2.31, .5, .45], [3.4, .3, .28]], IRON = [[1, 1, 1], [1.59, .8, .8], [2.33, .7, .6], [3.91, .5, .4], [6.3, .3, .2]]
