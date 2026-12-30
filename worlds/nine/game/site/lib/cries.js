// What the crowds sound like. A throng belongs to the picture and has no copies, so there is nobody in it whom one could hear. Here are its mouths: one point for each kind, and it is wherever most of those are who are near.
// The sounds themselves are made of the sources of sound.js, like everything one hears in this book.
import { aloft, live, part, random } from './core.js'
import { source } from './sound.js'
import { cricket, drift, shore, wind } from './voices.js'
import { hold, soft, TAU } from './earth.js'

const RATE = 48000, SINE = Float32Array.from({ length: 8192 }, (_, i) => Math.sin(TAU * i / 8192)), wave = turns => SINE[Math.floor((turns - Math.floor(turns)) * 8192)]          // a sine from a table, because some of these need a few million of them

// A list that is worked out when somebody hears it for the first time. Together they take half a second and fifteen megabytes, and many a visitor walks without sound.
const when = make => { let list = null; return source('given', { data: () => list ??= make() }) }

// #region tone
// The tone of the breath, the deepest sound of the world. A shell is a tube that becomes wider, so its tones are the whole multiples of the lowest one, 43 swings in a second. Small loudspeakers cannot do that, but whoever hears the third and the fifth of them hears the lowest one as well.
// Each of them is there twice, a very little apart, so they swell and sink against each other. It is written down four times as fast, because nothing in it is high, and played slowly.
export const tone = () => {
  const L = 3, r = v => Math.round(v * L) / L, rows = [[1, .9], [2, .85], [3, .62], [4, .34], [5, .3], [6, .16], [8, .07], [9, .05]].flatMap(([k, a], i) => [[r(172 * k) / 172, a, 1], [(r(172 * k) + (1 + i % 3) / L) / 172, .6 * a, 1]])
  return source('ring', { tone: 172, tones: rows, lasts: 1e7, hard: 1e7 }, L).with(source('hiss', {}, L).only(280, 920), .3).higher(.25).forever(1).far(900)
}
// #endregion

// #region peeps
// Small calls from many throats, written into one list: [lowest, highest] tone, how long each of them is, and how far it bends. They go round.
export function peeps(name, { many, over, tones: [low, high], lasts = .06, bend = .3, beats = 0 }) {
  return when(() => {
    const rng = random('peeps ' + name), out = new Float32Array(Math.round(over * RATE)), n = out.length
    for (let k = 0; k < many; k++) { const f = low * (high / low) ** rng(), d = lasts * rng(.6, 1.5), m = Math.round(d * RATE), at = Math.floor(rng() * n), up = rng(-bend, bend), g = rng(.25, 1) ** 2; let p = 0; for (let i = 0; i < m; i++) { const u = i / m; p += f * (1 + up * u) / RATE; out[(at + i) % n] += g * wave(u / 2) ** 1.5 * (beats ? .55 + .45 * wave(beats * i / RATE) : 1) * (wave(p) + .3 * wave(2 * p)) } }
    return out
  })
}
// #endregion

// #region flight
// Some thousand wings. One beat is a soft puff, and all of them together are a rushing that swells whenever they turn. Leather claps in it, and here and there one of them calls.
export const flight = () => { const L = 7, turn = drift('flight', .42, L), slow = drift('flight slow', 1.5, L); return source('hiss', {}, L).only(({ t }) => 260 + 260 * turn(t), ({ t }) => 1300 + 2300 * slow(t)).loud(({ t }) => .4 + .6 * turn(t)).with(source('grains', { many: 210 * L, over: L, tone: [600, 3400], dry: 2.4, early: 1 }, L), .6).with(peeps('flight', { many: 70, over: L, tones: [2300, 4300], lasts: .055, bend: .35 }), .3).forever().far(130) }
// Midges beat their wings five hundred times in a second. Each of them is a thin tone that wavers, and a cloud of them is a sound that seems to stand inside of one's head.
export const hum = () => when(() => {
  const L = 3, rng = random('hum'), out = new Float32Array(L * RATE), whole = v => Math.round(v * L) / L
  for (let k = 0; k < 8; k++) { const f = whole(rng(430, 660)), g = whole(rng(.5, 3)), w = rng(.25, .8), p = rng(), a = rng(.4, 1); for (let i = 0; i < out.length; i++) { const t = i / RATE, q = f * t + w * wave(g * t + p); out[i] += a * (wave(q) + .5 * wave(2 * q) + .25 * wave(3 * q)) } }
  return out
}).forever(0).far(9)
// #endregion

// #region shore
// Gliders talk all the time, in short high tones that go up a little, and when they fly all of them talk at once.
export const chatter = () => { const L = 5; return peeps('gliders', { many: 46, over: L, tones: [1900, 3100], lasts: .10, bend: .28, beats: 38 }).forever().far(42) }
// #endregion

// #region sands
// Thousands of small feet on sand. From near one hears single ones, and from farther away it is like rain.
export const feet = () => { const L = 6, slow = drift('feet', 1.1, L); return source('grains', { many: 330 * L, over: L, tone: [1500, 6200], dry: 1.3, early: 1 }, L).loud(({ t }) => .55 + .45 * slow(t)).with(source('hiss', {}, L).only(900, 3600).loud(({ t }) => .4 + .6 * slow(t)), .3).forever().far(20) }
// Somebody very heavy moves below the sand. It is more felt than heard, until he comes out and it runs down from him.
export const rumble = () => { const L = 7, beat = drift('rumble', .33, L), slow = drift('rumble slow', 1.4, L); return source('hiss', {}, L).only(28, ({ t }) => 80 + 70 * beat(t)).loud(({ t }) => .35 + .65 * beat(t)).with(source('hiss', {}, L).only(700, 3200).loud(({ t }) => slow(t) ** 2), .35).forever().far(75) }
// #endregion

// #region herd
// Many mouths that tear off grass. Each bite is a short rip that ends with a snap, and between two bites they chew.
export const grazing = () => when(() => {
  const L = 8, rng = random('grazing'), out = new Float32Array(L * RATE), n = out.length; let low = 0
  for (let k = 0; k < 44; k++) { const at = Math.floor(rng() * n), m = Math.round(rng(.07, .15) * RATE), g = rng(.3, 1), dull = rng(.10, .34); for (let i = 0; i < m; i++) { const u = i / m; low += dull * (rng(-1, 1) - low); out[(at + i) % n] += 2.2 * g * u ** .7 * Math.min(1, 9 * (1 - u)) * (.35 + .65 * Math.abs(wave(26 * u + g))) * low } if (rng() < .7) for (let c = 1; c < 5; c++) { const from = at + Math.floor((.34 * c + rng(-.04, .04)) * RATE), q = Math.round(.05 * RATE); let l2 = 0; for (let i = 0; i < q; i++) { l2 += .06 * (rng(-1, 1) - l2); out[(from + i) % n] += 1.5 * g * wave(.5 * i / q) * l2 } } }
  return out
}).only(420, 6200).forever().far(30)
// So that everybody knows where the others are: something deep, with a closed mouth. No two of them say it equally high.
export const lowing = () => when(() => {
  const L = 11, rng = random('lowing'), out = new Float32Array(L * RATE), n = out.length
  for (let k = 0; k < 5; k++) { const f = rng(82, 148), d = rng(.45, .95), m = Math.round(d * RATE), at = Math.floor((k + rng(.1, .7)) / 5 * n), g = rng(.5, 1); let p = 0; for (let i = 0; i < m; i++) { const u = i / m, up = f * (1 + .16 * wave(.5 * u) - .10 * u + .006 * wave(5.5 * i / RATE)); p += up / RATE; out[(at + i) % n] += g * wave(.5 * u) ** .8 * (wave(p) + .62 * wave(2 * p) + .34 * wave(3 * p + .1) + .16 * wave(4 * p) + .07 * wave(6 * p)) } }
  return out
}).forever().far(75)
// All of them run at once.
export const hooves = () => when(() => {
  const L = 3, rng = random('hooves'), out = new Float32Array(L * RATE), n = out.length
  for (let k = 0; k < 96; k++) { const at = Math.floor(rng() * n), f = rng(48, 92), g = rng(.3, 1), m = Math.round(.13 * RATE); let l = 0; for (let i = 0; i < m; i++) { const t = i / RATE, fall = Math.exp(-t * 34); l += .22 * (rng(-1, 1) - l); out[(at + i) % n] += g * fall * (wave(f * t * (1 - 1.2 * t)) + .5 * wave(3.1 * f * t) * Math.exp(-t * 40) + 1.6 * l * Math.exp(-t * 50)) } }
  return out
}).forever().far(90)
// A small bell of beaten metal that somebody has hung around one neck. It has no beat: it says how the animal moves its head.
export const neckbell = () => when(() => {
  const L = 11, out = new Float32Array(L * RATE), n = out.length
  for (const [at, g] of [[.2, 1], [.55, .35], [2.1, .7], [2.35, .5], [4.4, .9], [6.7, .4], [7, .8], [7.4, .3], [9.5, .65]]) for (const [k, a, d] of [[1, 1, .62], [1.007, .5, .55], [1.51, .8, .40], [2.05, .5, .30], [2.66, .42, .22], [3.94, .25, .12], [5.6, .14, .06]]) { const o = Math.floor(at * RATE), m = Math.round(4 * d * RATE), f = 742 * k; for (let i = 0; i < m; i++) out[(o + i) % n] += g * a * Math.min(1, i / 40) * Math.exp(-i / RATE / d * 1.7) * wave(f * i / RATE) }
  return out
}).forever().far(95)
// #endregion

// #region choirs
// In the evening the small ones call, everywhere others. Each of them has a tone and a pace of its own, and they never come out together.
const callers = (name, { many, over: L, tones: [low, high], notes: [few, most], pace: [slow, fast], lasts, every, rise = 0, soft: smooth_ = .5, more = .25 }) => when(() => {
  const rng = random('callers ' + name), out = new Float32Array(L * RATE), n = out.length
  for (let k = 0; k < many; k++) { const f = low * (high / low) ** ((k + rng(.2, .8)) / many), p0 = rng(slow, fast), turns = Math.max(1, Math.round(L / (every * rng(.8, 1.25)))), g = rng(.35, 1); for (let q = 0; q < turns; q++) { const from = (q + rng(0, .55)) / turns * n, m = Math.round(rng(few, most)); for (let j = 0; j < m; j++) { const at = Math.floor(from + j / p0 * RATE), d = Math.round(lasts * RATE), v = f * (1 + rise * j / Math.max(1, m - 1)); let p = 0; for (let i = 0; i < d; i++) { const u = i / d, w = Math.min(1, u * 14) * (1 - u) ** (3 - 2.4 * smooth_); p += v * (1 + .05 * u) / RATE; out[(at + i) % n] += g * w * (wave(p) + more * wave(2 * p) + .4 * more * wave(3 * p)) } } } }
  return out
})
// Over the pools: small ones that say "tock" three or four times, as if somebody were knocking on glass, and one or two deep ones.
export const pools = () => callers('pools', { many: 7, over: 9, tones: [560, 1240], notes: [2, 5], pace: [6.5, 9.5], lasts: .075, every: 2.6, soft: .1, more: .35 }).with(callers('deep', { many: 2, over: 9, tones: [128, 176], notes: [1, 1], pace: [1, 1], lasts: .42, every: 4.4, soft: .8, more: .5 }), .8).forever().far(62)
// In the grass of the moor: threads of sound, each at another height.
export const stems = () => [[3900, 3, .62, 7], [4400, 4, .91, 7], [5050, 2, .47, 7]].map(([tone, beats, every, lasts]) => cricket({ tone, beats, every, lasts })).reduce((a, b) => a.with(b, .7)).forever().far(34)
// Under the great trees: two soft notes, and from somewhere else the answer, a fourth below.
export const flutes = () => when(() => { const L = 13, out = new Float32Array(L * RATE), rng = random('flutes'); for (const [at, f, d, g] of [[.6, 392, .62, 1], [1.35, 523, .95, .9], [4.1, 294, .62, .5], [4.85, 392, .95, .45], [7.4, 392, .5, .8], [7.95, 440, .4, .7], [8.4, 523, 1.1, .85], [11.1, 294, .9, .4]]) { const m = Math.round(d * RATE), o = Math.floor(at * RATE); let p = 0, l = 0; for (let i = 0; i < m; i++) { const u = i / m, w = soft(0, .16, u) * soft(1, .55, u); p += f * (1 - .03 * soft(.16, 0, u) + .004 * wave(5.2 * i / RATE) * u) / RATE; l += .25 * (rng(-1, 1) - l); out[(o + i) % out.length] += g * w * (wave(p) + .12 * wave(2 * p) + .05 * wave(3 * p) + .10 * l) } } return out }).forever().far(80)
// The row of the small ones with their lamps: glass that touches glass at every other step.
export const glasses = () => callers('glasses', { many: 6, over: 7, tones: [1760, 3520], notes: [1, 2], pace: [2.2, 3.4], lasts: .34, every: 1.5, soft: 0, more: .5 }).forever().far(26)
// #endregion

// #region alone
// Somebody walks ahead on the shell, and one hears him before one sees him: hard ground, and a little cloth.
export const soles = () => { const L = 5.6, out = new Float32Array(L * RATE), n = out.length, rng = random('soles'); for (let k = 0; k < 8; k++) { const at = Math.floor((k / 8 + rng(-.006, .006)) * n), g = k % 2 ? .8 : 1; for (const [late, f, d, a] of [[0, 310, .030, 1], [.018, 760, .012, .5], [.115, 240, .026, .55], [.125, 1250, .008, .3]]) { const o = at + Math.round(late * RATE), m = Math.round(8 * d * RATE); let l = 0; for (let i = 0; i < m; i++) { const t = i / RATE; l += .35 * (rng(-1, 1) - l); out[(o + i) % n] += g * a * Math.exp(-t / d) * (wave(f * t) * .6 + l) } } } return source('given', { data: out }).forever().far(46) }
// Those who come nearer behind one's back: something drags over sand. As soon as one turns around, it is silent.
export const shuffle = () => { const L = 4, out = new Float32Array(L * RATE), n = out.length, rng = random('shuffle'); for (let k = 0; k < 9; k++) { const at = Math.floor((k + rng(.1, .7)) / 9 * n), m = Math.round(rng(.22, .42) * RATE), g = rng(.4, 1); let l = 0, h = 0; for (let i = 0; i < m; i++) { const u = i / m, x = rng(-1, 1); l += .16 * (x - l); h += .5 * (x - h); out[(at + i) % n] += g * wave(.5 * u) ** 1.6 * (1.5 * l + .25 * (x - h)) } } return source('given', { data: out }).only(240, 5200).forever().far(26) }
// A thorn that is drawn through dry sand.
export const scratch = () => { const L = 6, slow = drift('scratch', .7, L), quick = drift('scratch quick', .13, L); return source('hiss', {}, L).only(({ t }) => 1100 + 500 * slow(t), ({ t }) => 2700 + 1300 * quick(t)).loud(({ t }) => (.3 + .7 * quick(t)) * (.35 + .65 * slow(t))).with(source('grains', { many: 60 * L, over: L, tone: [2200, 6800], dry: 2.2, early: 1 }, L).only(1500, 7000), .35).forever().far(12) }
// Small sails: cloth that flaps when it loses the wind, and a rope that runs over wood.
export const sails = () => { const L = 9, gust = drift('sails', 1.6, L); return source('hiss', {}, L).only(({ t }) => 180 + 140 * gust(t), ({ t }) => 620 + 900 * gust(t)).loud(({ t }) => (.25 + .75 * gust(t)) * (.55 + .45 * Math.abs(wave((4 + Math.round(3 * gust(t))) * t / 2)))).with(peeps('ropes', { many: 14, over: L, tones: [210, 480], lasts: .20, bend: .5, beats: 46 }), .22).forever().far(44) }
// #endregion

// #region song
// What the people of the wheel sing in the evening. They have no other tones than those that the shell has given them: every note is a whole multiple of its lowest one, and when it breathes, they are in tune with it.
export const singing = () => {
  const L = 14, step = 1.75, R = RATE / 4, n = L * R, low = new Float32Array(n), rng = random('singing'), all = [[[3, 3, 3, 3, 3, 3, 3, 3], .8], [[5, 5, 6, 6, 5, 5, 6, 5], .62], [[8, 9, 10, 9, 8, 6, 9, 8], .6], [[0, 0, 0, 12, 12, 10, 12, 0], .3]], vowel = f => Math.exp(-(((f - 480) / 260) ** 2)) + .55 * Math.exp(-(((f - 900) / 240) ** 2)) + .10
  for (const [notes, g] of all) for (const apart of [-.0035, .0042]) {          // every voice is there twice, a little apart
    const late = rng(0, .16), own = rng(4.6, 5.8), loud = new Float32Array(6); let p = rng(), f = 43 * (notes.find(k => k) ?? 8)
    for (let i = 0; i < n; i++) {
      const t = i / R, q = ((t - late + L) % L) / step, j = Math.floor(q), note = notes[j % 8], u = q - j; f += (43 * (note || 10) - f) * .0009; if (i % 120 === 0) for (let k = 0; k < 6; k++) loud[k] = note ? vowel((k + 1) * f) / (k + 1) ** .35 : 0
      p += f * (1 + apart + .004 * wave(own * t) * soft(.2, .6, u)) / R; if (!note) continue; const w = g * soft(0, .16, u) * (j % 4 === 3 ? soft(1, .62, u) : .72 + .28 * soft(1, .9, u)); let y = 0; for (let k = 0; k < 6; k++) y += loud[k] * wave((k + 1) * p); low[i] += .5 * w * y
    }
  }
  // Nothing in it is high, so a quarter of the numbers is enough, and the ones in between lie on straight lines.
  return source('given', { data: Float32Array.from({ length: 4 * n }, (_, i) => { const k = i >> 2, u = (i & 3) / 4; return low[k] * (1 - u) + low[(k + 1) % n] * u }) }).forever().far(58)
}
// #endregion

// #region mouths
// world.now.heard = { slips: [x, y, z, how loud, how high], … }, written for every picture by the crowds (swarms.js). A mouth goes there. Whoever is not heard waits far below, so that he takes no voice from others.
const VOICES = { slips: flight, midges: hum, marchers: feet, coiler: rumble, gliders: chatter, surf: () => shore({ every: 6.4, lasts: 19.2 }).far(38), grazing, lowing, hooves, bell: neckbell, lanterns: glasses, pools, 'pools 2': pools, stems, 'stems 2': stems, flutes, 'flutes 2': flutes, folk: singing, echo: soles, strangers: shuffle, scribe: scratch, sailers: sails }
export function mouths(world, breath) {
  const mute = 1e4, one = (key, voice, where) => part('mouth ' + key).state({ loud: 0, high: 1 }).act(c => { const { self } = c, h = where ? where(c) : world.now.heard?.[key], on = h && h[3] > .004; self.at.x = on ? h[0] : 0; self.at.y = on ? h[1] : -mute; self.at.z = on ? h[2] : 0; self.loud = on ? h[3] : 0; self.high = h?.[4] ?? 1 }).voice(voice.loud(live(({ self }) => self?.loud ?? 0)).higher(live(({ self }) => self?.high ?? 1)))
  let all = part('mouths'); const here = aloft([[0, 0, 0]]); for (const [key, make] of Object.entries(VOICES)) all = all.emit(one(key, make()), here)
  // The shell itself: it takes four seconds to come up to its tone, and when its breath is over the tone sinks and goes out. A little later the wind arrives with everything that it carries, and wherever the visitor stands it moves the leaves.
  const time = c => c.world?.audience?.graph ? c.world.audience.time : c.t
  return all.emit(one('breath', tone(), c => { const s = breath.out(time(c)); return [0, 42, 0, soft(0, 4.5, s) * soft(31, 21, s), .93 + .07 * soft(0, 5, s) - .10 * soft(21, 31, s)] }), here)
    .emit(one('gust', wind({ strong: .85, where: 'leaves', lasts: 13 }).far(34), c => { const at = world.now.at, [wx, wz] = breath.wind.to; return at && [at[0] - 7 * wx, (world.now.eye?.[1] ?? 2) + 1, at[1] - 7 * wz, hold(1.1 * breath.strength(at[0], at[1], time(c)))] }), here)
}
// Where are they, for an ear? points: [x, y, z] of some of them, evenly spread. The answer is the middle of those who are near, and how much of all this is near. close: at this distance a whole crowd is as loud as it gets.
export function heardFrom(eye, points, { close = 9, full = 6 } = {}) {
  let sum = 0, x = 0, y = 0, z = 0; for (const p of points) { const w = 1 / (close * close + (p[0] - eye[0]) ** 2 + (p[1] - eye[1]) ** 2 + (p[2] - eye[2]) ** 2); sum += w; x += w * p[0]; y += w * p[1]; z += w * p[2] }
  return sum ? [x / sum, y / sum, z / sum, Math.min(1, Math.sqrt(sum * 2 * close * close / full))] : null
}
// #endregion
