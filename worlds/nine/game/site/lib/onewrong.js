// What one hears in each district of the white night: something ordinary, and one thing about it is wrong. Everybody who lives there has one wrong measure, and so has whatever sounds there. A sound has only one thing that can be measured, and that is its time.
//   The Last Stop    a loudspeaker: three friendly notes, and somebody breathes in, for so long that one waits with him. Then it is switched off
//   The Combed Wood  one stroke of a comb goes over the whole hill, and over whoever stands there
//   The Village      a door is closed, and another one, and the third one takes fourteen seconds. It is a wide door
//   The Throat       it breathes, very slowly. When one stops to listen, it holds its breath, for as long as it can
//   The Red Gates    everybody in the line knocks at his post, one after the other. Each is a tenth smaller than the last, and so is his knock
//   The Heap         a ball comes up the stairs, higher and higher, and at the top somebody catches it
//   The School       the bell for the lesson, four notes. The last one is a little longer each time
//   The Dry River    the river, in five pieces, sorted by size
// The frogs of the Black Fields have had their wrong measure from the beginning (nightsound.js), and the Thousand have none.
// Nothing of it says that anybody is there. It is played by nightsound.js, one thing at a time, with long pauses.
import { drift } from './voices.js'
import { random } from './core.js'
import { fract, hit, hold, lerp, list, noise, soft, wave } from './soundtools.js'

// ---------------------------------------------------------------- what can be heard

// #region things
// A small loudspeaker on a pole lets only the middle of a sound through.
const horn = (sound, low = 420, high = 3100) => sound.only(low, high)
// Three notes as before every train, and each one still sounds when the next one comes.
export const notes = () => horn(list(3.4, (out, R) => { const rng = random('notes'); for (const [at, f] of [[.05, 659], [.62, 523], [1.19, 784]]) hit(out, R, at, f, .6, { tones: [[1, 1, 1], [2, .35, .6], [3.01, .16, .35], [5.2, .05, .1]], lasts: .72, rng }) }, 1), 300, 4200).fade(0, .7).far(90).vary(0)
// The switch clicks, and somebody draws breath. He does not stop. After eleven seconds it clicks again.
export const inhales = () => horn(list(12.4, (out, R, n) => {
  const rng = random('inhales'), air = noise(rng, R), thin = noise(rng, R), hum = drift('inhales', .7); hit(out, R, .02, 1750, .5, { lasts: .004, rng }); hit(out, R, .05, 900, .3, { lasts: .006 })
  for (let i = 0; i < n; i++) { const t = i / R, u = hold((t - .55) / 10.9), w = soft(0, .05, u) * (u < 1 ? 1 : 0) * (.55 + .45 * u) * (.9 + .2 * hum(t)); out[i] += .022 * wave(100 * t) * (t < 11.95 ? 1 : 0) + w * (.75 * air(500 + 500 * u, 1300 + 1500 * u) + .30 * thin(2100 + 500 * u, 4300)) } hit(out, R, 11.95, 1500, .6, { lasts: .004, rng }); hit(out, R, 11.985, 800, .35, { lasts: .007 })
})).far(80).vary(0)
// A comb with teeth as thick as fingers. One hears each of them.
export const teeth = () => list(5, (out, R, n) => { const rng = random('teeth'), dry = noise(rng, R), low = noise(rng, R), lots = Array.from({ length: 45 }, () => rng(.55, 1)); for (let i = 0; i < n; i++) { const u = 9 * i / R, k = Math.floor(u), v = u - k, g = lots[k % 45]; out[i] = g * Math.exp(-v * 7) * soft(0, .04, v) * dry(700 + 900 * g, 4600) + .35 * g * Math.exp(-v * 4) * low(110, 420) } }).forever(0).far(46)
// A single hair stands up. It is as thin as it looks, and the longer it is, the lower (hairs.js).
export const rises = () => list(.85, (out, R, n) => { const rng = random('rises'), air = noise(rng, R); let p = 0; for (let i = 0; i < n; i++) { const u = i / n, f = 250 + 560 * u ** 1.7, w = soft(0, .3, u) * soft(1, .55, u); p += f / R; out[i] = w * (.5 * wave(p) + .2 * wave(2.01 * p) + .9 * air(3.2 * f, 5.5 * f)) } }).far(26).vary(.12)
// A sliding door of wood and paper runs in its groove, and on, and on. At the end the frame, as with any door.
export const widedoor = () => list(14.4, (out, R, n) => { const rng = random('widedoor'), rub = noise(rng, R), thin = noise(rng, R), way = drift('widedoor', 1.1); for (let i = 0; i < n; i++) { const t = i / R, u = hold(t / 13.6), w = soft(0, .02, u) * (u < 1 ? 1 : 0) * (.8 + .35 * way(t)), f = way(t + 40); out[i] = w * (1.1 * rub(190 + 120 * f, 760 + 260 * f) * (.7 + .3 * wave((23 + 9 * f) * t)) + .20 * thin(2400, 5200)) } for (const [at, g] of [[3.1, .30], [6.9, .42], [7.05, .22], [10.8, .34]]) hit(out, R, at, 205, g, { lasts: .03, rng }); hit(out, R, 13.62, 168, 1.1, { lasts: .05, rng }); hit(out, R, 13.645, 240, .4, { lasts: .04 }) }).far(46).vary(0)
// Air in a gorge, as in a throat: two tones of the mouth in it, and it goes round and round. How loud and how high it is, the gorge says itself.
export const gorge = () => list(11, (out, R, n) => { const rng = random('gorge'), deep = noise(rng, R), mouth = noise(rng, R), teeth_ = noise(rng, R), slow = drift('gorge', .55, 11); for (let i = 0; i < n; i++) { const s = slow(i / R); out[i] = (.8 + .3 * s) * (1.1 * deep(90, 330) + .85 * mouth(430, 820 + 160 * s) + .12 * teeth_(1700, 3300)) } }).forever(.5).far(70)
// Knuckles on a post of wood, once.
export const knock = () => list(.34, (out, R) => { const rng = random('knock'); hit(out, R, .004, 176, 1, { tones: [[1, 1, 1], [2.32, .55, .6], [4.1, .22, .35]], lasts: .045, rng }) }, 1).far(48).vary(0)
// A ball of rubber: a dull blow, and the air in it rings for a moment.
export const ball = () => list(.42, (out, R) => { const rng = random('ball'); hit(out, R, .002, 118, 1, { tones: [[1, 1, 1], [1.9, .4, .5]], lasts: .04, rng }); hit(out, R, .003, 612, .28, { tones: [[1, 1, 1], [1.43, .5, .7]], lasts: .07 }) }, 1).far(52).vary(0)
// Two hands close around it.
export const caught = () => list(.3, (out, R, n) => { const rng = random('caught'), skin = noise(rng, R); for (let i = 0; i < n; i++) { const t = i / R; out[i] = soft(0, .003, t) * (Math.exp(-t * 60) + .45 * Math.exp(-(((t - .055) / .014) ** 2))) * skin(260, 1900) } hit(out, R, .002, 196, .4, { lasts: .02 }) }).far(46).vary(0)
// One note of the bell for the lesson. It hangs in a loudspeaker, too, and in all schools of this country it is the same.
export const chime = () => horn(list(2.6, (out, R) => { const rng = random('chime'); hit(out, R, .003, 349.2, .7, { tones: [[1, 1, 1], [2, .5, .8], [2.76, .22, .4], [4.1, .10, .2]], lasts: .62, rng }) }, 1), 260, 3600).fade(0, .5).far(150).vary(0)
// Its last note, for as long as somebody lets it sound. Two bells have it, and they do not quite agree.
export const longnote = () => list(4, (out, R, n) => { for (let i = 0; i < n; i++) { const t = i / R; out[i] = .6 * (wave(261.5 * t) + .7 * wave(262 * t)) + .28 * wave(523.25 * t) + .10 * wave(785 * t) } }, 1).forever(0).far(150).vary(0)
// A piece of the river, cut off at both ends. How long it is, and how high, is the same thing: size.
export const slice = () => list(1.05, (out, R, n) => {
  const rng = random('slice'), bed = noise(rng, R); for (let i = 0; i < n; i++) out[i] = .16 * bed(260, 1500); for (let k = 0; k < 150; k++) { const o = Math.floor(rng() * n), f = rng(420, 1900), l = rng(.012, .05), m = Math.min(n - o, Math.floor(5 * l * R)), g = rng(.08, .5); let p = 0; for (let i = 0; i < m; i++) { const t = i / R; p += f * (1 + 6 * t) / R; out[o + i] += g * Math.min(1, i / 20) * Math.exp(-t / l) * wave(p) } }
  const e = Math.round(.004 * R); for (let i = 0; i < e; i++) { out[i] *= i / e; out[n - 1 - i] *= i / e }
}).far(40).vary(0)
// #endregion

// ---------------------------------------------------------------- where it happens, and when

export const THINGS = { notes, inhales, rises, widedoor, knock, ball, caught, chime, slice }
// How often, in seconds: the first time after one has come, and then again and again, from … to.
export const OFTEN = { landing: [9, 70, 120], forest: [20, 60, 100], terraces: [16, 60, 100], hollow: [12, 45, 80], whorl: [14, 50, 90], yard: [10, 48, 70], sands: [11, 45, 80] }

// #region scores
// One of them, as a list of [seconds from now, word, x, y, z, how loud, how many times as high]. Together with it comes how long it takes. places: soundsIn in world-life.js. Null: nothing here that could sound.
// has: how often it has been heard here in this night.
export const SCORES = {
  landing({ places }) { const p = places.speaker; return p && { long: 15.2, list: [[0, 'notes', ...p], [2.7, 'inhales', ...p, .45]] } },
  terraces({ places, x, z }) {
    const near = places.roofs?.(x, z) ?? []; if (near.length < 3) return null; const at = i => [near[i][0], near[i][1] - 2, near[i][2]]
    return { long: 20, list: [[0, 'slide', ...at(1), .7], [2.6, 'slide', ...at(2), .7], [5.4, 'widedoor', ...at(0), 1.3]] }
  },
  hollow({ places }) { if (!places.line) return null; let t = 0; const list = []; for (let i = 0; i < 26; i++) { const [x, y, z, size] = places.line(i); list.push([t, 'knock', x, y + 1.2 * size, z, .5 + .1 * size, Math.min(12, 1 / size)]); t += .11 + .33 * size } return { long: t + 1, list } },
  whorl({ places, x, y, z }) {
    const way = places.uphill?.(x, z, y); if (!way) return null; const list = []; let t = 0, s = 0; for (let k = 0; k < 15; k++) { const u = k / 14, p = way(s); if (!p) break; list.push([t, 'ball', p[0], p[1], p[2], .14 + .36 * u ** 1.4, 1 + .10 * u]); t += .13 + .78 * u ** 1.35; s += .35 + 1.9 * u } const [a, b, c] = list.at(-1).slice(2); list.push([t - .12, 'caught', a, b + 1.2, c, 1.2]); return { long: t + 1, list }
  },
  yard({ places, has }) { const p = places.school; if (!p) return null; const lasts = Math.min(240, 2.2 * 2 ** has); return { long: 3 + Math.min(9, lasts), list: [[0, 'chime', ...p, 1.7, 1], [.82, 'chime', ...p, 1.7, 1.2599], [1.64, 'chime', ...p, 1.7, 1.1225], [2.46, 'chime', ...p, 1.9, .7492]], holds: [2.5, ...p, lasts] } },
  sands({ places, x, z, look }) {
    // They lie beside him, in a row, the largest one first.
    const f = Math.hypot(look[0], look[2]) || 1, [a, b] = [look[0] / f, look[2] / f], list = []; let t = 0; for (let i = 0; i < 5; i++) { const g = -5 + 3.1 * i, w = 6.5, px = x + a * g - b * w, pz = z + b * g + a * w; const high = .5 * 1.41 ** i; list.push([t, 'slice', px, places.high(px, pz) + .3, pz, .55 - .03 * i, high]); t += 1.05 / high + .42 } return { long: t + .5, list }
  },
}
// #endregion

// #region mouths
// What goes on and moves: where it is, how loud, and how high. Each keeps a memory of its own (S), and is asked in every picture.
// The gorge: in for eight seconds, a moment, and out for nine. It breathes only as long as one walks. Whoever stands still hears it hold its breath, and after a while it cannot do that any more.
export function breath(S, { dt, still, x, y, z, places }) {
  S.u ??= 0; S.held ??= 0; S.much ??= 0; const holds = still > .5 && S.held < 13; if (holds) S.held += dt; else if (still < .1) S.held = 0; if (!holds) S.u += dt / 19.5; const u = fract(S.u), into = u < .41, k = into ? u / .41 : hold((u - .46) / .46), w = Math.sin(Math.PI * hold(k)) ** .8 * (into ? .7 : 1), goal = holds ? 0 : w; S.much += (goal - S.much) * (1 - Math.exp(-dt * (holds ? 9 : 5)))
  const p = places.throat?.(x, z) ?? [x, y + 6, z - 20]; return [p[0], p[1], p[2], .42 * S.much, into ? 1.16 + .12 * k : .92 - .16 * k]
}
// One stroke of the comb: from far on one side to far on the other, in sixteen seconds, and over his head.
export function stroked(S, { dt, x, y, z, places }) {
  if (!S.goes) return null; S.t += dt; const u = S.t / 16; if (u > 1) { S.goes = false; return null } const s = lerp(-46, 46, u), px = S.x + S.a * s, pz = S.z + S.b * s; return [px, Math.max(y + 1.5, places.high(px, pz) + 3.5), pz, .7 * soft(0, .06, u) * soft(1, .94, u), .86 + .1 * Math.sin(5 * u)]
}
export const strokes = (S, { x, z, rng }) => { const q = rng(6.283); Object.assign(S, { goes: true, t: 0, x: x + 5 * Math.cos(q), z: z - 5 * Math.sin(q), a: Math.sin(q), b: Math.cos(q) }) }
// The last note of the bell for the lesson, which is a little longer each time.
export function held(S, { dt }) { if (!S.at) return null; S.t += dt; const v = S.t < 0 ? 0 : Math.exp(-3 * S.t / S.lasts) * soft(0, .25, S.t); if (S.t > S.lasts) { S.at = null; return null } return [...S.at, 1.8 * v, 1] }
// #endregion
