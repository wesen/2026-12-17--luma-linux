// What one hears in the valley of Ninety-Nine: nearly nothing. Rain, softly, on whatever is near: on water, on a roof, on leaves. And then one sound, by itself, and for a long time none.
// Far away somebody strikes two sticks together, so that nobody forgets the fire. A door of paper slides in a house in which nobody lives. In the wood somebody combs very long hair. Frogs stop when one comes near, and one of them is too slow. Behind one there are steps, always a little late, and when one stands still there is one step more.
// In the hour of the ox there is one stroke of the bell, the rain stops, and one hears the Hundred: a drum, a flute that has got out of tune, and three hundred small feet.
// Everything is made of the sources of sound.js. Whoever lives here says what happens to him (says, in tenants.js), and it is heard where he is. test/nightsound.mjs writes what comes out of the headphones into files, and test/undersound.py measures them.
import { aloft, live, part, random, stateOf } from './core.js'
import { source } from './sound.js'
import { cricket, drift, drops, struck, step, wind } from './voices.js'
import { clockOf, gaze } from './giants.js'
import { darkOf, glares, swapped } from './tenants.js'
import { rainAt } from './ninetynine.js'
import { hears, looms, OX, writes } from './wake.js'

const RATE = 48000, TAU = 2 * Math.PI, hold = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = hold((v - a) / (b - a)); return t * t * (3 - 2 * t) }, fract = v => v - Math.floor(v), lerp = (a, b, t) => a + (b - a) * t, towards = (v, goal, dt, rate) => v + (goal - v) * (1 - Math.exp(-rate * dt))
const SINE = Float32Array.from({ length: 8192 }, (_, i) => Math.sin(TAU * i / 8192)), wave = turns => SINE[Math.floor((turns - Math.floor(turns)) * 8192)]
// A list that is worked out when somebody hears it for the first time. fill writes numbers from -1 to 1, with every share-th number, and the ones in between lie on straight lines.
const list = (L, fill, share = 2) => { let made = null; return source('given', { data: () => made ??= (() => { const n = Math.round(L * RATE / share), low = new Float32Array(n), out = new Float32Array(share * n); fill(low, RATE / share, n); for (let k = 0, i = 0; k < n; k++) { const a = low[k], d = ((k + 1 < n ? low[k + 1] : low[0]) - a) / share; for (let j = 0; j < share; j++) out[i++] = a + d * j } return out })() }) }
// Noise that has gone through a door of a certain width: low and high in hertz.
const noise = (rng, R) => { let a = 0, b = 0, l = -1, h = -1, p = 0, q = 0; return (low, high) => { if (low !== l) q = 1 - Math.exp(-TAU * (l = low) / R); if (high !== h) p = 1 - Math.exp(-TAU * (h = high) / R); a += p * (rng(-1, 1) - a); b += q * (a - b); return a - b } }
// Something of wood, clay or iron is hit: a few tones that fade, each with its own pace. Written into a list, from a certain moment on.
const hit = (out, R, at, f, much, { tones = [[1, 1, 1], [2.76, .6, .4], [5.4, .35, .2]], lasts = .08, rng = null } = {}) => { const o = Math.floor(at * R), n = Math.min(out.length - o, Math.ceil(5 * lasts * R)); for (let i = 0; i < n; i++) { let y = 0; for (const [m, g, d] of tones) y += g * Math.exp(-i / R / (lasts * d)) * wave(f * m * i / R); out[o + i] += much * Math.min(1, i / 14) * (y + (rng ? .3 * rng(-1, 1) * Math.exp(-i / R / .004) : 0)) } }
const CLAY = [[1, 1, 1], [1.52, .7, .7], [2.31, .5, .45], [3.4, .3, .28]], IRON = [[1, 1, 1], [1.59, .8, .8], [2.33, .7, .6], [3.91, .5, .4], [6.3, .3, .2]]

// ---------------------------------------------------------------- what goes on all the time

// #region rain
// Rain that falls everywhere and on nothing in particular: a soft breath, and in it single drops.
export const falling = name => list(name === 'a' ? 13 : 17, (out, R, n) => { const rng = random('falling ' + name), far = noise(rng, R), near = noise(rng, R), slow = drift('falling ' + name, 2.6, n / R); let pop = 0; for (let i = 0; i < n; i++) { if (rng() < 90 / R) pop = rng(.2, 1); pop *= 1 - 900 / R; out[i] = (.75 + .25 * slow(i / R)) * (.8 * far(900, 4200) + .35 * near(3600, 9000)) + .5 * pop * near(2200, 8000) } }).forever(.5).far(40)
// On water one hears every drop: a small round note, always a little different.
export const pond = () => drops({ many: 150, small: .5, large: 2.2, rise: .16, lasts: 11 }).far(15)
// On straw and tiles it is a dull drumming, and then it runs from the edge.
export const roof = () => list(9, (out, R, n) => { const rng = random('roof'), body = noise(rng, R), run = noise(rng, R); let a = 0; for (let i = 0; i < n; i++) { if (rng() < 260 / R) a = Math.max(a, rng(.1, 1) ** 2); a *= 1 - 420 / R; out[i] = 2.2 * a * body(240, 1500) + .10 * run(900, 3800) } }).forever(.4).far(17)
// In the wood it falls on hair, and one hardly hears it. Now and then a heavy drop comes down from high up.
export const leaves = () => list(12, (out, R, n) => { const rng = random('leaves'), low = noise(rng, R), slow = drift('leaves', 1.7, 12); for (let i = 0; i < n; i++) out[i] = low(300, 1500 + 900 * slow(i / R)) * (.5 + .5 * slow(i / R)); for (let k = 0; k < 13; k++) hit(out, R, rng(0, 11.8), rng(190, 420), rng(.12, .4), { tones: [[1, 1, 1], [1.7, .3, .5]], lasts: .018, rng }) }).forever(.5).far(24)
// #endregion

// #region frogs
// Four frogs at the edge of a field. Three of them take turns. The fourth says the same, but half as fast and much too low.
export const frogs = () => list(14, (out, R, n) => {
  const rng = random('frogs'); for (const [f, first, every, slow, g] of [[1180, .4, 2.35, 1, .8], [1320, 1.1, 2.8, 1, .6], [1050, 1.9, 3.5, 1, 1], [470, 5.2, 7, 2.6, .8]]) for (let t = first; t < 13; t += every * rng(.94, 1.06)) for (let k = 0; k < 3; k++) { const o = Math.floor((t + .17 * slow * k) * R), l = .105 * slow, m = Math.floor(l * R); for (let i = 0; i < m && o + i < n; i++) { const u = i / m, s = i / R, beat = Math.max(0, wave(46 / slow * s)) ** 1.5; out[o + i] += g * .5 * Math.sin(Math.PI * u) ** .7 * beat * (wave(f * (1 + .10 * u) * s) + .5 * wave(2.02 * f * s) + .25 * wave(3.1 * f * s)) } }
}).forever(.2).far(48)
// #endregion

// #region march
// The Hundred go past: small bare feet, wood on wood, a lid that rattles, and somewhere a bell as large as a thumb.
export const march = () => list(8.4, (out, R, n) => {
  const rng = random('march'), dust = noise(rng, R); for (let i = 0; i < n; i++) out[i] = .16 * dust(180, 900) * (.6 + .4 * wave(2.3 * i / R)); for (let k = 0; k < 330; k++) hit(out, R, rng(0, 8.2), rng(120, 260), rng(.03, .14), { tones: [[1, 1, 1], [2.1, .3, .5]], lasts: .022, rng }); for (let k = 0; k < 70; k++) hit(out, R, rng(0, 8.2), rng(500, 1500), rng(.03, .15), { lasts: .03 }); for (let k = 0; k < 26; k++) hit(out, R, rng(0, 8.2), rng(900, 2400), rng(.02, .08), { tones: CLAY, lasts: .09 }); for (let k = 0; k < 13; k++) hit(out, R, k * .646 + rng(-.05, .05), 3150, .05, { tones: IRON, lasts: .16 })
}).forever(.3).far(120)
// A flute that somebody has thrown away because it had a crack. It knows one tune of nine notes, and the last one is always missing.
export const flute = () => list(16.8, (out, R, n) => {
  const rng = random('flute'), air = noise(rng, R), T = [[.2, 587, .8], [1.05, 622, .35], [1.45, 587, .5], [2.1, 440, 1.5], [4.4, 466, .7], [5.15, 440, .4], [5.6, 392, .5], [6.2, 311, 2.1], [9.8, 587, .7], [10.55, 622, .3], [10.9, 784, 1.7], [12.9, 740, .3], [13.25, 587, 1.9]]; let p = 0, f = 587; for (let i = 0; i < n; i++) { const t = i / R; let w = 0; for (const [at, tone, d] of T) { const u = (t - at) / d; if (u >= 0 && u < 1) { f += (tone * (1 + .022 * soft(.75, 1, u) - .03 * soft(.12, 0, u)) - f) * 34 / R; w = soft(0, .10, u) * soft(1, .72, u) } } p += f * (1 + .007 * wave(5.3 * t) + .0018 * rng(-1, 1)) / R; out[i] = w * (.8 * wave(p) + .16 * wave(2 * p) + .05 * wave(3 * p) + .55 * air(f * .9, f * 3.2)) }
}).forever(0).far(170)
// #endregion

// ---------------------------------------------------------------- what happens once

// #region once
// A door of paper in its groove of wood, and at the end the frame.
export const slide = () => list(1.25, (out, R, n) => { const rng = random('slide'), rub = noise(rng, R), thin = noise(rng, R); for (let i = 0; i < n; i++) { const u = i / (.92 * R), v = Math.sin(Math.PI * hold(u)) ** .6 * (u < 1 ? 1 : 0); out[i] = v * (1.1 * rub(170 + 200 * u, 700 + 900 * u) * (.7 + .3 * wave(31 * i / R)) + .22 * thin(2400, 5200)) } hit(out, R, .93, 168, 1.0, { lasts: .05, rng }); hit(out, R, .955, 240, .35, { lasts: .04 }) }).far(46).vary(.18)
// Two sticks of hard wood, far away: once, and after a breath once more.
export const clapper = () => list(1.5, (out, R) => { const rng = random('clapper'); hit(out, R, .01, 1190, .9, { lasts: .045, rng }); hit(out, R, .78, 1175, 1, { lasts: .05, rng }) }, 1).far(330).vary(.05)
export const hinge = () => list(2.3, (out, R, n) => { const rng = random('hinge'); let p = 0; for (let i = 0; i < n; i++) { const u = i / n, f = 210 + 230 * soft(.05, .75, u) - 60 * soft(.75, 1, u) + 14 * wave(9 * u); p += f / R; out[i] = soft(0, .15, u) * soft(1, .8, u) * Math.abs(wave(p)) ** 6 * (.75 + .25 * rng(-1, 1)) * (.35 + .65 * Math.abs(wave(3.5 * u))) } }).only(240, 3200).far(36).vary(.2)
// Something as heavy as a wall is pushed over stones.
export const push = () => list(2.0, (out, R, n) => { const rng = random('push'), low = noise(rng, R), grit = noise(rng, R); let stick = 0; for (let i = 0; i < n; i++) { const u = i / n; if (rng() < 26 / R) stick = rng(.4, 1); stick *= 1 - 16 / R; const w = soft(0, .08, u) * soft(1, .82, u); out[i] = w * ((.6 + stick) * 1.6 * low(45, 260) + (.25 + stick) * .5 * grit(500, 2300)) } hit(out, R, 1.72, 62, .8, { lasts: .09 }) }).far(54).vary(.12)
// An eye opens: small and wet.
export const opens = () => list(.12, (out, R, n) => { let p = 0; for (let i = 0; i < n; i++) { const u = i / n; p += (300 + 700 * u * u) / R; out[i] = wave(p) * Math.sin(Math.PI * u) ** 2 * (1 - u) } hit(out, R, .002, 1900, .5, { lasts: .003 }); hit(out, R, .055, 2600, .35, { lasts: .002 }) }, 1).far(10).vary(.4)
// Oiled paper, or a wing: one push of air, and then a smaller one.
export const clap = () => list(.62, (out, R, n) => { const rng = random('clap'), air = noise(rng, R), thin = noise(rng, R); for (let i = 0; i < n; i++) { const t = i / R, a = Math.exp(-(((t - .07) / .035) ** 2)) + .55 * Math.exp(-(((t - .34) / .05) ** 2)); out[i] = a * (1.6 * air(120, 1100) + .5 * thin(1800, 5200)) } }).far(24).vary(.2)
export const flap = () => list(1.5, (out, R, n) => { const rng = random('flap'), air = noise(rng, R); for (let i = 0; i < n; i++) { const t = i / R, a = fract(t / .47); out[i] = soft(1.5, 1.1, t) * Math.exp(-(((a - .3) / .15) ** 2)) * air(90, 620) } }).far(26).vary(.2)
// One bare foot in shallow water.
export const hop = () => list(.5, (out, R, n) => { const rng = random('hop'), wet = noise(rng, R); for (let i = 0; i < n; i++) { const t = i / R; out[i] = .9 * Math.exp(-t * 26) * soft(0, .012, t) * wet(420, 3400) } hit(out, R, .0, 88, .8, { lasts: .05 }); for (let k = 0; k < 6; k++) hit(out, R, rng(.06, .4), rng(700, 1900), rng(.05, .2), { tones: [[1, 1, 1]], lasts: .012 }) }).far(20).vary(.25)
export const fall = () => list(.9, (out, R) => { const rng = random('fall'); for (const [at, g] of [[0, 1], [.13, .5], [.21, .3], [.40, .35], [.47, .15]]) hit(out, R, at, rng(180, 420), g, { lasts: .06, rng }) }).far(30).vary(.3)
// Somebody lets down a rope, and it is made of hair.
export const pull = () => list(3.2, (out, R, n) => { const rng = random('pull'); let p = 0; for (let i = 0; i < n; i++) { const u = i / n, f = 64 + 22 * wave(1.3 * u) + 12 * u; p += f / R; out[i] = soft(0, .2, u) * soft(1, .7, u) * Math.abs(wave(p)) ** 12 * (.6 + .4 * rng(-1, 1)) } }).only(180, 1900).far(26).vary(.15)
export const snap = () => list(.7, (out, R, n) => { const rng = random('snap'), air = noise(rng, R); for (let i = 0; i < n; i++) { const u = i / n; out[i] = Math.sin(Math.PI * u) ** 2 * air(300 + 900 * u, 1200 + 2600 * u) } }).far(26).vary(.2)
// Soles of straw, one after the other.
export const patter = () => list(.16, (out, R, n) => { const rng = random('patter'), a = noise(rng, R); for (let i = 0; i < n; i++) { const t = i / R; out[i] = soft(0, .004, t) * Math.exp(-t * 58) * a(260, 2600) } hit(out, R, 0, 120, .5, { lasts: .018 }) }).far(20).vary(.3)
// A hundred things fall over, one after the other.
export const clatter = () => list(3.4, (out, R) => { const rng = random('clatter'); for (let k = 0; k < 150; k++) { const u = rng(), at = 3.0 * u ** 1.5, g = .34 * rng(.15, 1) * (1 - .7 * u), q = rng(); if (q < .55) hit(out, R, at, rng(150, 900), g, { lasts: rng(.03, .08), rng }); else if (q < .85) hit(out, R, at, rng(700, 2600), .7 * g, { tones: CLAY, lasts: rng(.05, .16) }); else hit(out, R, at, rng(500, 1700), .5 * g, { tones: IRON, lasts: rng(.12, .4) }) } }).far(130).vary(.05)
export const drum = () => list(1.7, (out, R, n) => { const rng = random('drum'), skin = noise(rng, R); let p = 0, q = 0; for (let i = 0; i < n; i++) { const t = i / R, f = 58 + 26 * Math.exp(-t * 22); p += f / R; q += 1.59 * f / R; out[i] = Math.min(1, i / 30) * (Math.exp(-t * 3.4) * wave(p) + .4 * Math.exp(-t * 7) * wave(q) + .9 * Math.exp(-t * 70) * skin(200, 1800)) } }).far(100).vary(.03)
// Twenty meters slide into a river.
export const dive = () => list(3.6, (out, R, n) => { const rng = random('dive'), body = noise(rng, R), edge = noise(rng, R); for (let i = 0; i < n; i++) { const u = i / n; out[i] = soft(0, .06, u) * soft(1, .55, u) * (1.5 * body(70, 420 + 500 * wave(.25 * u)) + .5 * edge(900, 3600) * (.5 + .5 * wave(11 * u))) } for (let k = 0; k < 26; k++) hit(out, R, 1.2 + 2.2 * rng() ** .7, rng(220, 900), rng(.06, .3), { tones: [[1, 1, 1]], lasts: .03 }) }).far(90)
export const scales = () => list(4.2, (out, R, n) => { const rng = random('scales'), dry = noise(rng, R); for (let i = 0; i < n; i++) { const u = i / n, t = i / R; out[i] = Math.sin(Math.PI * u) ** 1.4 * (.35 + .65 * Math.max(0, wave(27 * t + 1.5 * wave(.7 * t)))) * dry(1500, 5200) } }).far(34).vary(.1)
// The bell: one beam against bronze that is older than the valley. Two of its tones are nearly the same, and they go around each other.
export const stroke = () => list(11.5, (out, R, n) => { const rng = random('stroke'), wood = noise(rng, R), T = [[.5, .75, 5.5], [1, 1, 4.6], [1.0135, .8, 4.6], [1.61, .5, 2.3], [2.02, .5, 1.9], [2.74, .34, 1.1], [3.76, .22, .7], [5.1, .12, .4]]; for (let i = 0; i < n; i++) { const t = i / R; let y = 0; for (const [m, g, d] of T) y += g * Math.exp(-t / d) * wave(98 * m * t); out[i] = Math.min(1, t / .012) * y * .5 + 1.2 * Math.exp(-t * 34) * wood(60, 700) } }).far(1500)
// Somebody combs hair that is as long as a street.
export const comb = () => list(2.9, (out, R, n) => { const rng = random('comb'), teeth = noise(rng, R), low = noise(rng, R); for (let i = 0; i < n; i++) { const u = i / n, t = i / R, w = soft(0, .12, u) * soft(1, .72, u), k = Math.abs(wave(34 * t * (1 + .4 * u))) ** 3; out[i] = w * (k * teeth(1300 + 700 * u, 5200) + .25 * low(200, 700)) } }).far(38).vary(.12)
// One of the Thousand clears his throat.
export const cough = () => list(.75, (out, R, n) => { const rng = random('cough'), a = noise(rng, R); let p = 0; for (let i = 0; i < n; i++) { const t = i / R, w = Math.exp(-(((t - .10) / .045) ** 2)) + .7 * Math.exp(-(((t - .43) / .06) ** 2)); p += (104 - 20 * t) / R; out[i] = w * (.5 * Math.abs(wave(p)) ** 3 * (.6 + .4 * rng(-1, 1)) + .9 * a(320, 1700)) } }).far(34).vary(.16)
// They gather. Small stones are put down on the ground, one after the other and with care, and nobody has heard a step before.
export const stones = () => list(1.05, (out, R) => { const rng = random('stones'); for (const [at, g] of [[0, .8], [.19, .5], [.31, .75], [.58, .45], [.66, .3]]) { hit(out, R, at, rng(560, 880), .7 * g, { tones: CLAY, lasts: .020, rng }); hit(out, R, at + .004, rng(140, 205), .6 * g, { lasts: .034 }) } }).far(26).vary(.2)
// Somebody tells somebody else something, close to the ear. One hears that it is words, and not which.
export const whisper = () => list(2.4, (out, R, n) => { const rng = random('whisper'), high = noise(rng, R), low = noise(rng, R), S = []; for (let t = .06; t < 2.15;) { const long = rng(.07, .19); S.push([t + long / 2, long * .42, rng(.35, 1), rng(1500, 3400), rng() < .3]); t += long + (rng() < .18 ? rng(.16, .30) : rng(.01, .05)) } for (let i = 0; i < n; i++) { const t = i / R; let y = 0; for (const [at, w, g, f, sharp] of S) { const e = Math.abs(t - at) / w; if (e < 2.4) y += g * Math.exp(-e * e) * (sharp ? 1.1 * high(3800, 7600) : high(f, f + 1500) + .5 * low(500, 1100)) } out[i] = y } }).far(20).vary(.14)
export const windbell = () => list(3.2, (out, R) => { hit(out, R, 0, 2630, .5, { tones: [[1, 1, 1], [1.006, .7, .97], [2.71, .45, .4], [5.0, .2, .2]], lasts: .75 }); hit(out, R, .31, 2630, .28, { tones: [[1, 1, 1], [1.006, .7, .97], [2.71, .4, .4]], lasts: .6 }) }, 1).far(34).vary(.02)
// Wheels of paper turn in a wind that one does not feel.
export const pinwheel = () => list(2.6, (out, R, n) => { const rng = random('pinwheel'), a = noise(rng, R); let p = 0; for (let i = 0; i < n; i++) { const u = i / n; p += (9 + 34 * Math.sin(Math.PI * u) ** 1.5) / R; out[i] = Math.sin(Math.PI * u) * Math.exp(-fract(p) * 7) * a(1100, 5200) } }).far(20).vary(.15)
// The Heap settles. Something slides, and finds a new place.
export const settle = () => list(2.8, (out, R, n) => { const rng = random('settle'), low = noise(rng, R); for (let i = 0; i < n; i++) { const u = i / n; out[i] = .7 * soft(0, .1, u) * soft(.62, .3, u) * low(60, 420) } for (let k = 0; k < 11; k++) { const u = rng(); hit(out, R, .2 + 2.2 * u ** 1.3, rng(130, 700), .5 * rng(.2, 1) * (1 - .5 * u), { tones: rng() < .3 ? CLAY : undefined, lasts: rng(.03, .12), rng }) } }).far(80).vary(.15)
// A piano that has stood in the rain: one key, and two of its three strings still agree.
export const key = () => list(4.6, (out, R, n) => { for (let i = 0; i < n; i++) { const t = i / R; let y = 0; for (let k = 1; k < 9; k++) { const f = 155.6 * k * Math.sqrt(1 + .0006 * k * k), g = Math.exp(-t * (.7 + .5 * k)) / k; y += g * (wave(f * t) + .8 * wave(1.0065 * f * t)) } out[i] = Math.min(1, i / 60) * y * .5 } }).far(72).vary(.12)
// Wooden soles in wet earth. There is nobody in them.
export const sole = () => list(.34, (out, R, n) => { const rng = random('sole'), wet = noise(rng, R); for (let i = 0; i < n; i++) { const t = i / R; out[i] = .55 * soft(0, .02, t) * Math.exp(-t * 19) * wet(240, 1700) } hit(out, R, 0, 146, .9, { lasts: .035, rng }); hit(out, R, .068, 171, .5, { lasts: .03 }) }).far(24).vary(.12)
// The last train, one car on two pairs of axles. leaves: the air goes out of its brakes, and then its wheels go over the joints of the rails, faster and faster, into the tunnel. arrives: the same the other way around, and at the end the brake.
const rolls = (name, long, place, ends) => list(long, (out, R, n) => { const rng = random(name), low = noise(rng, R), air = noise(rng, R); let was = place(0), last = was; for (let i = 0; i < n; i++) { const t = i / R, x = place(t), v = Math.abs(x - was) * R, away = Math.exp(-Math.abs(x) / 55); was = x; out[i] = .55 * away * hold(v / 11) * low(45, 160 + 340 * away); if (i % 48 === 0) { for (const axle of [-7.9, -6.0, 6.0, 7.9]) { const a = Math.floor((last + axle) / 12.5), b = Math.floor((x + axle) / 12.5); if (a !== b && v > .6) hit(out, R, t, 96 + 12 * (axle > 0), away * lerp(.35, .8, hold(v / 9)), { tones: [[1, 1, 1], [2.3, .5, .5], [7.1, .28 * away, .18]], lasts: .055, rng }) } last = x } } ends(out, R, air, rng) })
export const leaves_ = () => rolls('leaves', 17, t => { const a = Math.max(0, t - 1.4); return a < 11 ? .5 * a * a : 60.5 + 11 * (a - 11) }, (out, R, air, rng) => { for (let i = 0; i < 1.3 * R; i++) { const t = i / R; out[i] += .5 * soft(0, .03, t) * Math.exp(-t * 3.4) * air(1500, 7000) } hit(out, R, 1.42, 64, .7, { lasts: .10, rng }) }).far(150)
export const arrives = () => rolls('arrives', 14, t => { const a = Math.max(0, 11 - t); return -(a < 8 ? .6 * a * a : 38.4 + 9.6 * (a - 8)) }, (out, R, air, rng) => { let p = 0; for (let i = 0; i < 14 * R; i++) { const t = i / R, u = (t - 6.2) / 4.8; if (u > 0 && u < 1) { p += (1730 - 240 * u + 9 * wave(6.1 * t)) / R; out[i] += .085 * Math.sin(Math.PI * u) ** .8 * (.7 + .3 * wave(23 * t)) * (wave(p) + .4 * wave(2.01 * p)) } if (t > 11.9 && t < 13.6) out[i] += .32 * soft(11.9, 12, t) * Math.exp(-(t - 11.9) * 2.8) * air(1500, 7000) } hit(out, R, 11.02, 58, .8, { lasts: .12, rng }); hit(out, R, 11.16, 84, .4, { lasts: .07, rng }) }).far(150)
// A finger as long as a car nods. There is only a little cloth and much air to hear.
export const counts = () => list(.62, (out, R, n) => { const rng = random('counts'), air = noise(rng, R), cloth = noise(rng, R); for (let i = 0; i < n; i++) { const t = i / R; out[i] = Math.exp(-(((t - .16) / .07) ** 2)) * (1.3 * air(60, 330) + .12 * cloth(900, 2600)) } hit(out, R, .20, 71, .5, { lasts: .07 }) }).far(70).vary(.12)
export const plop = () => source('drops', { many: 9, small: 3, large: 7, rise: .34, wild: .3 }, .16).fade(0, .07).far(34).vary(.5)
// #endregion

// ---------------------------------------------------------------- who says what, and when

// #region events
// says.push([word, x, y, z]) in a keeper, or says(word) in a brain (somebody.js).
const WORDS = { slide, clapper, hinge, push, open: opens, opens, clap, flap, hop, fall, pull, snap, patter, clatter, drum, dive, scales, stroke, comb, cough, whisper, stones, windbell, pinwheel, settle, key, sole, plop, leaves: leaves_, arrives, counts }
// What can be heard in a district, how often, and how far away: [word, [seconds from, to], [meters from, to], how high]. At any moment there is only one of them, and then a pause.
const HERE = {
  landing: [['hinge', [50, 120], [14, 26], 4]], fen: [['plop', [9, 28], [5, 14], 0]], forest: [['comb', [34, 90], [18, 34], 6], ['pull', [40, 110], [10, 22], 7]], terraces: [['slide', [26, 70], [9, 24], 1], ['windbell', [18, 60], [7, 18], 2.4], ['hinge', [60, 140], [10, 26], 1]],
  throat: [['plop', [4, 13], [4, 16], 0]], hollow: [['hinge', [45, 120], [12, 30], 3]], whorl: [['settle', [16, 48], [10, 36], 5]], yard: [['key', [34, 90], [22, 50], 1], ['slide', [60, 140], [14, 30], 1]], moor: [['cough', [30, 80], [9, 24], 1.4]], sands: [['pinwheel', [8, 26], [5, 14], .5]],
}
// #endregion

// #region nightsound
// places: { bell: [x, y, z], village: [x, y, z] (where the sticks are), water: (x, z) => the nearest open water [x, y, z] or null, roof: (x, z) => the nearest roof [x, y, z] or null, frogs: (x, z) => a place at the edge of a field [x, y, z] or null }.
export function nightsound({ world, places = {}, seed = 1 } = {}) {
  const mute = 1e4, rng = random('nightsound ' + seed), here = aloft([[0, 0, 0]]), S = { last: null, due: {}, pause: 6, clap: rng(20, 40), rain: 1, bed: 0, hush: 1, frogs: 1, x: 0, y: 0, z: 0, still: 0, pace: 0, walks: 0, struck: null, steps: null, next: rng(100, 150), trail: [], croaks: null, on: false }
  const near = (stage, x, y, z) => { const { from } = gaze(stage); return Math.hypot(from[0] - x, from[1] - y, from[2] - z) }, one = (key_, voice, where) => part('mouth ' + key_).state({ loud: 0, high: 1, open: false }).act(({ self, world: session, t }) => { const stage = session.audience; if (!stage?.graph || !stage.scene) return; swapped(stage, clockOf(session, t)); const h = where(stage), on = self.open = !!h && h[3] > .004 && stateOf(voice).far * h[3] / Math.max(1, near(stage, h[0], h[1], h[2])) > (self.open ? .04 : .07); self.at.x = on ? h[0] : 0; self.at.y = on ? h[1] : -mute; self.at.z = on ? h[2] : 0; self.loud = on ? h[3] : 0; self.high = h?.[4] ?? 1 }).voice(voice.loud(live(({ self }) => self?.loud ?? 0)).higher(live(({ self }) => self?.high ?? 1)))
  let mind = part('nightsound').state({}); for (const [word, make] of Object.entries(WORDS)) mind = mind.voice(word, make()); let all = mind.act(({ self, world: session, t: own }) => {
    const stage = session.audience; if (!stage?.graph || !stage.scene) return; const t = clockOf(session, own); if (t === S.last) return; const dt = S.last === null ? 0 : hold(t - S.last, 0, .2); S.last = t; swapped(stage, t); const dark = darkOf(world), { from: [x, y, z], look } = gaze(stage), say = (word, a, b, c) => session.ear?.(self.node, word, { x: a, y: b, z: c }), hour = world.now?.hour ?? 0, h = ((hour % 24) + 24) % 24
    const far = Math.hypot(x - S.x, z - S.z), pace = dt && far < 3 ? far / dt : 0; const R = world.now?.ride, cabin = !R ? 1 : R.y || R.phase === 'tunnel' ? 0 : .4; S.pace = R ? 0 : towards(S.pace, pace, dt, 5); if (R) S.steps = null; S.still = S.pace < .25 ? S.still + dt : 0; S.walks = S.pace > .5 ? S.walks + dt : 0; S.x = x; S.y = y; S.z = z; const listens = !!session.ear; if (listens && !S.on) Object.assign(S, { bed: 0, pause: 7 }); S.on = listens
    // The hour of the ox begins with one stroke, and then the rain has stopped.
    const ox = h > OX[0] - .02 && h < OX[1]; if (ox && S.struck !== Math.floor(hour / 24)) { S.struck = Math.floor(hour / 24); if (h < OX[0] + .4) { const p = places.bell ?? [x + 90, y + 20, z - 90]; say('stroke', ...p); writes(dark, 'bell', p, { loud: 1, long: 3.4 }) } } S.rain = towards(S.rain, ox ? 0 : rainAt(h) * (1 - (dark?.clear ?? 0)), dt, ox ? .9 : .25)
    // The more he should be afraid, the less there is to hear, until there is only rain and his own steps.
    const dread = dark.dread ?? 0; S.hush = towards(S.hush, soft(.95, .55, dread) * (hears(dark, x, z) ? .1 : 1), dt, .8); S.bed = towards(S.bed, cabin, dt, R ? 1.4 : .35);          // in the last train one hears the night only from far away, and behind the mountain there is none
    for (const [word, a, b, c] of stage.saysLast ?? []) { const d = Math.hypot(a - x, c - z), k = word === 'drum' && d < 9 ? 9 / Math.max(.5, d) : 1; say(word, x + (a - x) * k, b, z + (c - z) * k) }          // nobody puts his ear to the drum
    // One thing at a time.
    S.pause -= dt; if (!ox && !R && !dark.parade && S.hush > .5) {
      S.clap -= dt; if (S.clap < 0 && S.pause < 0 && h > 14 | h < 10) { const [a, b, c] = places.village ?? [x + 120, y + 10, z - 60], q = rng(TAU), r = rng(0, 45), p = [a + r * Math.sin(q), b + 2, c + r * Math.cos(q)], d = near(stage, ...p); say('clapper', ...p); if (d < 170) writes(dark, 'clapper', p, { loud: .35 * soft(170, 30, d), long: 1.5 }); S.clap = rng(45, 105); S.pause = rng(5, 10) }
      const region = world.region?.(x, z); for (const [i, [word, [least, most], [r0, r1], up]] of (HERE[region] ?? []).entries()) { const key_ = region + word; S.due[key_] = (S.due[key_] ?? rng(.25, .8) * most) - dt; if (S.due[key_] > 0 || S.pause > 0) continue; S.due[key_] = rng(least, most); S.pause = rng(4, 9); void i
        // Behind him rather than before him, where he does not see that there is nothing.
        const face = look ? Math.atan2(look[0] - x, look[2] - z) : 0, q = face + Math.PI + rng(-1.9, 1.9), r = rng(r0, r1); let p = [x + r * Math.sin(q), 0, z + r * Math.cos(q)]; if (word === 'plop') { const w = places.water?.(p[0], p[2]) ?? places.water?.(x, z); if (!w || near(stage, ...w) > 24) continue; p = w } else if (word === 'slide' || word === 'windbell') { const w = places.roof?.(p[0], p[2]); if (!w || near(stage, ...w) > 34) continue; p = [w[0], w[1] - (word === 'slide' ? 2 : .4), w[2]] } else p[1] = (world.tables?.height?.at?.(p[0], p[2]) ?? y - 1.6) + up; say(word, ...p); const DRAWN = { slide: 'slide', hinge: 'hinge' }[word]; if (DRAWN) writes(dark, DRAWN, p, { loud: .3, long: 1.3 }) }
    }
    // Steps behind him, in his own rhythm, and a little late. When he stands still there is one step more. When he turns round they stop at once, and there is nobody.
    S.trail.push([x, y - 1.55, z]); if (S.trail.length > 400) S.trail.shift(); const lamp = glares(dark.lamp); if (!S.steps) { S.next -= S.walks > 3 && !ox && !dark.parade && !lamp ? dt : 0; if (S.next < 0 && S.walks > 4) { S.steps = { left: rng(16, 30), due: .3, one: 0, goes: 0 }; S.next = rng(90, 170) } }
    if (S.steps) { const q = S.steps; q.left -= dt; let i = S.trail.length - 1, back = 0; while (i > 0 && back < 4.4) { back += Math.hypot(S.trail[i][0] - S.trail[i - 1][0], S.trail[i][2] - S.trail[i - 1][2]); i-- } const p = S.trail[i], l = look ? [look[0] - x, look[2] - z] : [0, 0], n = Math.hypot(...l) || 1, d = Math.hypot(p[0] - x, p[2] - z) || 1, turns = d > .8 && ((p[0] - x) * l[0] + (p[2] - z) * l[1]) / n / d > .15; dark.followed = true; looms(dark, .25)
      if (turns || lamp || q.left < 0) { S.steps = null; dark.followed = false } else if (S.pace > .4) { q.due -= dt; q.one = 1; if (q.due < 0) { q.due = hold(.78 / Math.max(.6, S.pace), .28, .8) + rng(-.02, .02); say('sole', p[0], p[1], p[2]) } } else if (q.one > 0 && S.still > .42) { q.one = 0; say('sole', p[0] + .35 * (x - p[0]) / d, p[1], p[2] + .35 * (z - p[2]) / d) } }
    // Frogs are silent as soon as somebody comes near, or a light.
    const c = S.croaks; if (c) { const d = near(stage, ...c); S.frogs = d < 11 || lamp && d < 26 || ox || dark.parade ? Math.min(S.frogs, 0) : S.frogs; if (S.frogs <= 0) { S.frogs -= dt; if (S.frogs < -9 && d > 14 && !ox && !dark.parade) S.frogs = 1e-3 } else S.frogs = towards(S.frogs, 1, dt, .5) }
  })
  const own = (key_, voice, where) => { all = all.emit(one(key_, voice, where), here) }, by = (side, up, front, much) => stage => { const { from: [x, y, z] } = gaze(stage); return [x + side, y + up, z + front, much * S.rain * S.bed] }, glide = { water: null, roof: null }, slowly = (k, p) => { const g = glide[k]; if (!p) return glide[k] = null; return glide[k] = !g || Math.hypot(g[0] - p[0], g[2] - p[2]) > 9 ? [...p] : g.map((v, i) => v + (p[i] - v) * .06) }
  own('falling', falling('a'), by(-8, 7, -3, .085)); own('falling 2', falling('b'), by(9, 6, 4, .075))
  if (places.water) own('pond', pond(), stage => { const { from: [x, , z] } = gaze(stage), p = slowly('water', places.water(x, z)); return p && [p[0], p[1], p[2], .32 * S.rain * S.bed] }); if (places.roof) own('roof', roof(), stage => { const { from: [x, , z] } = gaze(stage), p = slowly('roof', places.roof(x, z)); return p && [p[0], p[1], p[2], .30 * S.rain * S.bed] })
  own('leaves', leaves(), stage => { const { from: [x, y, z] } = gaze(stage); return world.region?.(x, z) === 'forest' ? [x + 3, y + 9, z - 4, .24 * S.rain * S.bed] : null }); own('wind', wind({ strong: .35, where: 'open', lasts: 19 }).far(30), stage => { const { from: [x, y, z] } = gaze(stage), k = world.region?.(x, z), much = { hollow: .22, whorl: .16, moor: .20, throat: .14 }[k] ?? .05; return [x - 6, y + 8, z - 7, much * S.bed * S.hush] })
  if (places.frogs) own('frogs', frogs(), stage => { const { from: [x, , z] } = gaze(stage); if (!S.croaks || near(stage, ...S.croaks) > 70) S.croaks = places.frogs(x, z); return S.croaks && [...S.croaks, .8 * Math.max(0, S.frogs) * S.bed * S.hush] })
  own('cricket', cricket({ tone: 4100, beats: 4, every: 1.15, lasts: 9.2 }).far(20), stage => { const { from: [x, , z] } = gaze(stage), k = world.region?.(x, z), p = places.cricket; return (k === 'terraces' || k === 'landing') && p && S.still > -1 ? [...p(x, z), .30 * S.bed * S.hush * (1 - S.rain * .5) * soft(.4, 0, S.pace)] : null })          // one cricket, and it stops as soon as one walks
  // The Hundred. One hears those who are nearest, the flute from the middle of the row, and all of it is loud only for as long as they pass.
  own('march', march(), stage => { const q = darkOf(world).parade; if (!q || q.down) return null; const { from: [x, y, z] } = gaze(stage), [a, b, c] = q.near ?? q.at, d = Math.hypot(a - x, c - z), k = Math.max(1, 5.5 / Math.max(.5, d)); return [x + (a - x) * k, b + .4, z + (c - z) * k, .62 * soft(110, 12, d) * hold(q.pace ?? 1)] }); own('flute', flute(), stage => { const q = darkOf(world).parade; if (!q || q.down) return null; const [a, b, c] = q.gap; return [a, b + 1.6, c, .55 * hold(q.pace ?? 1)] })
  return all
}
// #endregion
export { lerp, step, struck }
