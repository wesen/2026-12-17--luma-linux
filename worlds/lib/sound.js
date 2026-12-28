// Sounds. A sound is a list of numbers: how far the air is pushed or pulled, 48,000 times in every second.
// sound(({ t }) => …) asks a lambda for every one of them. The other sources are small models of things that move air: a string, a body
// that rings, noise, bubbles, small stones, and a throat. What comes after them (.only, .loud, .followed …) changes the list.
// Nothing here is a recording, and nothing here plays: samplesOf() makes the list, and ears.js brings it to the ears.
import { api, fail, kindOf, stateOf, random } from './core.js'

export const RATE = 48000, AIR = 343                                       // numbers in a second, and how many meters sound covers in air in this time
const TAU = 2 * Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k
const list = seconds => new Float32Array(Math.max(1, Math.round(seconds * RATE)))
const asked = v => typeof v === 'function' ? v : () => v                    // a number, or a lambda that is asked while the sound runs

// ---------------------------------------------------------------- the sources

// #region masses
// A string as a row of small weights. Each of them is pulled towards its two neighbors, and the ends are tied. The first number of y is one end, the last one the other.
// pull is how much of the distance to the neighbors becomes speed in one step. With 1, a bend runs from one weight to the next in every step.
export function masses(y, { pull = 1, keep = .9999, dull = .02, listen = 1 }) {
  const n = y.length - 1, v = new Float64Array(n + 1), a = new Float64Array(n + 1)
  return () => {
    for (let i = 1; i < n; i++) a[i] = pull * (y[i - 1] + y[i + 1] - 2 * y[i]) + dull * (v[i - 1] + v[i + 1] - 2 * v[i])          // dull: neighbors with different speeds rub against each other
    for (let i = 1; i < n; i++) { v[i] = keep * (v[i] + a[i]); y[i] += v[i] }
    return y[listen]
  }
}
// #endregion

// #region string
// The same string for hurried people. Every bend runs to the end and back, and then the string looks as it did before. So it is enough to remember one round,
// and to take a little away in every round, more from what goes up and down quickly. (Karplus and Strong, 1983)
function plucked({ tone, at, bright, lasts }, out, rng) {
  const round = RATE / tone, n = Math.floor(round - .5), part = round - .5 - n, line = new Float64Array(n), touch = Math.max(1, Math.round(at * n)), keep = .001 ** (1 / (tone * lasts)); let mean = 0
  for (let i = 0; i < n; i++) line[i] = rng(-1, 1)
  for (let pass = 0; pass < Math.round(2 + 14 * (1 - bright)); pass++) { let last = line[n - 1]; for (let i = 0; i < n; i++) { const w = line[i]; line[i] = (w + last) / 2; last = w } }          // a soft finger
  for (let i = 0; i < n; i++) mean += line[i] / n; for (let i = 0; i < n; i++) line[i] -= mean
  for (let i = 0, last = 0, hold = 0; i < out.length; i++) {
    const k = i % n, now = line[k], soft = (now + last) / 2; last = now
    out[i] = now - line[(k - touch + n) % n]                                // whoever is plucked at a third of the length has no third tone
    const next = keep * soft, whole = next * (1 - part) + hold * part; hold = next; line[k] = whole                                          // part: a round is not a whole number of steps
  }
}
// #endregion

// #region ring
// A body that rings. Every tone of it is a swing that gets smaller. [how high, how loud, how long], for each tone, times those of the lowest.
// A swing needs no sine: turn a hand by the same small angle in every step, and take its height.
function rings({ tone, tones, lasts, hard }, out) {
  for (const [high, loud, long] of tones) {
    const f = tone * high, w = TAU * f / RATE; if (w > 2.7) continue          // no ear hears it, and 48,000 numbers cannot hold it
    const d = lasts * long, fall = Math.exp(-6.908 / (d * RATE)), c = Math.cos(w) * fall, s = Math.sin(w) * fall, n = Math.min(out.length, Math.ceil(1.15 * d * RATE)); let x = 0, y = loud * Math.exp(-((f / hard) ** 2))
    for (let i = 0; i < n; i++) { const q = x * c + y * s; y = y * c - x * s; x = q; out[i] += x }
  }
}
// #endregion

const SINE = Float32Array.from({ length: 4096 }, (_, i) => Math.sin(2 * Math.PI * i / 4096))
// #region drops
// Bubbles. When a drop closes over a little air, this air swings like a ball on a spring: 3.26 / r times in a second, if r is its radius in meters (Minnaert, 1933).
// While the bubble comes up, it becomes higher. A brook is nothing but a thousand of them in every second. wild: how unequal they are. In a brook most of them are soft.
function bubbles({ many, small, large, rise, wild = 3 }, out, rng) {
  const much = asked(many), end = out.length / RATE - .02
  for (let t = rng(.01); t < end; t -= Math.log(1 - rng()) / Math.max(.05, much({ t, k: t * RATE / out.length }))) {
    const r = small / 1000 * (large / small) ** rng(), d = .13 / r + .0072 * r ** -1.5, up = rng() < .4 ? rise : .1 * rise          // d: how quickly it loses its swing (van den Doel, 2005)
    const loud = (r * 300) ** .9 * rng() ** wild, from = Math.floor(t * RATE), n = Math.min(Math.round(6 / d * RATE), out.length - from), fall = Math.exp(-d / RATE); let p = 0, step = 4096 * 3.26 / r / RATE, g = loud; const more = step * up * d / RATE
    for (let i = 0; i < n; i++) { p += step; step += more; out[from + i] += g * SINE[p & 4095] * (i < 10 ? i / 10 : 1); g *= fall }          // one turn is 4,096 long here, and its heights are known beforehand
  }
}
// #endregion

// #region grains
// Many small bodies that ring for a moment: gravel under a foot, rain on leaves, a fire. tone goes from the largest to the smallest of them, and dry says for how many swings each of them rings.
function grains({ many, over, tone, dry, early }, out, rng) {
  for (let g = 0; g < many; g++) {
    const f = tone[0] * (tone[1] / tone[0]) ** rng(), from = Math.floor(over * RATE * rng() ** early), w = TAU * f / RATE, fall = Math.exp(-f / (dry * RATE)), c = Math.cos(w) * fall, s = Math.sin(w) * fall, n = Math.min(out.length - from, Math.ceil(7 * dry / f * RATE)); let x = 0, y = rng() ** 2.5
    for (let i = 0; i < n; i++) { const q = x * c + y * s; y = y * c - x * s; x = q; out[from + i] += x }
  }
}
// #endregion

// #region throat
// A throat is a tube. At its beginning, two folds let a little air through, again and again. Their pushes run through the tube, one piece further in every step.
// Where the tube becomes wider or narrower, a part of them turns back. At the open end nearly everything turns back, and the rest is what one hears.
function calls({ long, pitch, open, wide, breath, tense, rough }, out, rng) {
  const slow = long > .9 ? 2 : 1, rate = RATE / slow, n = Math.max(6, Math.round(long * rate / AIR)), R = new Float64Array(n + 1), L = new Float64Array(n + 1), A = new Float64Array(n), turn = new Float64Array(n)          // a long throat has only deep tones, so half of the steps are enough
  const P = asked(pitch), O = asked(open), W = asked(wide), B = asked(breath), T = asked(tense), H = asked(rough), all = out.length; let p = 0, shake = 0, was = 0, hiss = 0, hoarse = 0, f = 0, o = 0, b = 0, te = 0, h = 0, last = 0
  for (let s = 0; s * slow < all; s++) {
    if (s % 48 === 0) {                                                     // the lambdas are asked a thousand times in a second
      const t = s / rate, k = s * slow / all, q = { t, k }; f = Math.max(1, P(q)); o = clamp(O(q), 0, 4); b = B(q); te = clamp(T(q)); h = clamp(H(q)); shake += (rng() - .5) * .012 - shake * .06
      for (let i = 0; i < n; i++) A[i] = Math.max(1e-4, W({ ...q, x: (i + .5) / n })) ** 2
      for (let i = 1; i < n; i++) turn[i] = (A[i - 1] - A[i]) / (A[i - 1] + A[i])
    }
    p += f * (1 + shake) / rate; if (p >= 1) { p -= 1; hoarse = 1 - h * rng() }          // rough: not every push is as strong as the last one
    const up = mix(.42, .2, te), down = mix(.24, .07, te), flow = p < up ? .5 - .5 * Math.cos(Math.PI * p / up) : p < up + down ? Math.cos(Math.PI / 2 * (p - up) / down) : 0, push = (flow - was) * 24 / Math.sqrt(f / 100); was = flow
    hiss += .35 * (rng(-1, 1) - hiss); const y = tube(R, L, turn, n, o * (hoarse * push + b * hiss * (.3 + flow)))
    for (let j = 0; j < slow && s * slow + j < all; j++) out[s * slow + j] = mix(last, y, (j + 1) / slow); last = y
  }
}
// One step of the tube. R runs towards the mouth, and L back to the folds. What comes in at the folds joins them, and what arrives at the mouth is the answer.
export function tube(R, L, turn, n, push) {
  const mouth = R[n - 1]; let r = R[0]; R[0] = push + .75 * L[0]
  for (let i = 1; i < n; i++) { const w = turn[i] * (r + L[i]), next = R[i]; R[i] = (r - w) * .9995; L[i - 1] = (L[i] + w) * .9995; r = next }
  L[n - 1] = -.86 * mouth; return mouth
}
// #endregion

// ---------------------------------------------------------------- what can be done to a list

// #region band
// Take away what is higher than high and lower than low. The list is followed by two numbers: lo goes after it slowly, and mid is what is left between fast and slow.
// Both borders can be lambdas, and then the filter moves.
function band(data, low, high, every = 32) {
  const A = asked(low), Z = asked(high), n = data.length; let a = 0, z = 0, y1 = 0, y2 = 0, h1 = 0, h2 = 0
  for (let i = 0; i < n; i++) {
    if (i % every === 0) { const q = { t: i / RATE, k: i / n }; a = 1 - Math.exp(-TAU * clamp(A(q), .01, 2e4) / RATE); z = 1 - Math.exp(-TAU * clamp(Z(q), 1, 2.4e4) / RATE) }
    y1 += z * (data[i] - y1); y2 += z * (y1 - y2)                           // twice follow, so what is too high gets lost
    h1 += a * (y2 - h1); const v = y2 - h1; h2 += a * (v - h2); data[i] = v - h2          // and twice subtract what goes slowly
  }
  return data
}
// #endregion
// How loud is it for an ear? The loudest 60 milliseconds count, and what lies below 150 hertz counts less.
export function loudness(data) {
  const W = Math.round(.06 * RATE), k = 1 - Math.exp(-TAU * 150 / RATE); let low = 0, sum = 0, best = 0, n = 0
  for (let i = 0; i < data.length; i++) { low += k * (data[i] - low); const v = data[i] - low; sum += v * v; if (++n === W || i === data.length - 1) { best = Math.max(best, sum / Math.max(n, W / 4)); sum = n = 0 } }
  return Math.sqrt(best)
}
// A list that can go round and round: its end fades into its beginning.
function round(data, seam = .4) {
  const n = data.length, m = Math.min(Math.floor(n / 3), Math.round(seam * RATE)), out = data.slice(0, n - m)
  for (let i = 0; i < m; i++) { const k = i / m; out[i] = data[i] * Math.sqrt(k) + data[n - m + i] * Math.sqrt(1 - k) } return out
}
const at = (data, x) => { const i = Math.floor(x); return i < 0 || i >= data.length - 1 ? 0 : mix(data[i], data[i + 1], x - i) }

// #region make
// From the outside in: every step of a sound knows what it stands on, and asks that for its list first.
const MAKE = {
  lambda({ f, seconds }, rng) { const out = list(seconds), n = out.length, self = {}; for (let i = 0; i < n; i++) out[i] = f({ t: i / RATE, k: i / n, i, n, rng, self }); return out },
  hiss({ seconds }, rng) { const out = list(seconds); for (let i = 0; i < out.length; i++) out[i] = rng(-1, 1); return out },
  string(s, rng) { const out = list(s.seconds); plucked(s, out, rng); return out },
  ring(s, rng) { const out = list(s.seconds); rings(s, out, rng); return out },
  drops(s, rng) { const out = list(s.seconds); bubbles(s, out, rng); return out },
  grains(s, rng) { const out = list(s.seconds); grains(s, out, rng); return out },
  throat(s, rng) { const out = list(s.seconds); calls(s, out, rng); return out },
  airs({ tones, blows, seconds }, rng) {                                          // each tone sings when the wind behind the string turns about as often as it swings
    const out = list(seconds), n = out.length, g = tones.map(() => 0); tones.forEach((f, j) => { const w = TAU * f / RATE, c = Math.cos(w), s = Math.sin(w); let x = 0, y = 1, a = 0; for (let i = 0; i < n; i++) { if (i % 64 === 0) { const u = (blows({ t: i / RATE, k: i / n, rng }) / f - 1) / .11; g[j] = Math.exp(-u * u) / (1 + .25 * j) } a += .0004 * (g[j] - a); const q = x * c + y * s; y = y * c - x * s; x = q; out[i] += a * x } }); return out
  },
  given({ data }) { return Float32Array.from(listOf(data)) },
  only({ of, low, high }, rng) { return band(made(of, rng), low, high) },
  loud({ of, how }, rng) { const a = made(of, rng), f = asked(how), n = a.length; let g = 0; for (let i = 0; i < n; i++) { if (i % 32 === 0) g = f({ t: i / RATE, k: i / n, rng }); a[i] *= g } return a },
  fade({ of, into, out }, rng) { const a = made(of, rng), n = a.length, p = into * RATE, q = out * RATE; for (let i = 0; i < n; i++) a[i] *= Math.min(1, p ? i / p : 1, q ? (n - 1 - i) / q : 1); return a },
  higher({ of, times }, rng) { const a = made(of, rng), out = new Float32Array(Math.floor(a.length / times)); for (let i = 0; i < out.length; i++) out[i] = at(a, i * times); return out },
  both({ list: all }, rng) { const parts = all.map(([q, share, late]) => [even(made(q, rng)), share, Math.round(late * RATE)]), out = new Float32Array(Math.max(...parts.map(([a, , l]) => a.length + l))); for (const [a, share, l] of parts) for (let i = 0; i < a.length; i++) out[l + i] += share * a[i]; return out },
  again({ of, times, every, vary }, rng) { const starts = [0]; for (let i = 1; i < times; i++) starts.push(starts[i - 1] + every * (1 + rng(-vary, vary))); const parts = starts.map(t => [made(of, rng), Math.round(t * RATE), 1 - vary * rng()]), out = new Float32Array(Math.max(...parts.map(([a, l]) => a.length + l))); for (const [a, l, g] of parts) for (let i = 0; i < a.length; i++) out[l + i] += g * a[i]; return out },
}
// A list that is given, or a function that gives it, for whoever does not want to work it out before somebody hears it.
const listOf = data => typeof data === 'function' ? data() : data
const even = data => { const l = loudness(data); if (l > 0) for (let i = 0; i < data.length; i++) data[i] *= .2 / l; return data }
const made = (tree, rng) => MAKE[tree.is](tree, rng)
// The finished list of a sound. All sounds are brought to the same loudness, because how far one hears them is said with .far().
// seed: another seed gives another gust, other bubbles, and a call that is not quite the last one.
export function samplesOf(thing, seed = 1) {
  const s = stateOf(thing); if (kindOf(thing) !== 'sound') fail('E400', `this needs a sound, not a ${kindOf(thing)}`, 'For example voices.bell(), or sound(({ t }) => Math.sin(2 * Math.PI * 220 * t)).')
  const data = made(s.tree, random(`sound ${seed}`)); let worst = 0
  for (let i = 0; i < data.length; i++) { const v = data[i]; if (!Number.isFinite(v)) fail('E401', 'this sound is no longer a number', `It happens after ${(i / RATE).toFixed(3)} seconds. Is something divided by zero, or does a swing get larger and larger?`); worst = Math.max(worst, Math.abs(v)) }
  even(data); return s.forever === false || s.forever === 0 ? data : round(data, s.forever)
}
// #endregion

// ---------------------------------------------------------------- the words

const long = tree => tree.seconds ?? (tree.list ? Math.max(...tree.list.map(([q, , late]) => long(q) + late)) : tree.is === 'again' ? long(tree.of) + (tree.times - 1) * tree.every : tree.is === 'higher' ? long(tree.of) / tree.times : tree.data ? listOf(tree.data).length / RATE : long(tree.of))
const lasting = (tree, seconds) => 'seconds' in tree ? { ...tree, seconds } : tree.of ? { ...tree, of: lasting(tree.of, seconds) } : fail('E402', '.long() has to stand before .followed() and .with()', 'Say how long each of the sounds is, and put them together afterwards.')
export const treeOf = thing => stateOf(thing).tree
// Is there chance in it? Then every seed gives another list.
export const chancy = tree => ['hiss', 'string', 'drops', 'grains', 'throat'].includes(tree.is) || tree.is === 'again' && tree.vary > 0 || Object.values(tree).some(v => typeof v === 'function' ? /\brng\b/.test(v) : Array.isArray(v) ? v.some(w => Array.isArray(w) && w[0]?.is && chancy(w[0])) : v?.is ? chancy(v) : false)
const start = tree => ({ tree, far: 40, forever: false, vary: .03, live: {} })
// #region sound
export const sound = api('sound', {
  start: make => start(typeof make === 'function' ? { is: 'lambda', f: make, seconds: 1 } : make?.is ? make : fail('E403', `sound() takes a lambda, not a ${kindOf(make)}`, 'For example sound(({ t }) => Math.sin(2 * Math.PI * 220 * t)). Ready-made ones are in voices, such as voices.bell().')),
  methods: {
    long: (s, seconds) => ({ tree: lasting(s.tree, seconds) }),
    only: (s, low, high) => ({ tree: { is: 'only', of: s.tree, low, high } }),
    loud: (s, how) => kindOf(how) === 'live' ? { live: { ...s.live, loud: how } } : { tree: { is: 'loud', of: s.tree, how } },
    fade: (s, into, out = into) => ({ tree: { is: 'fade', of: s.tree, into, out } }),
    higher: (s, times) => kindOf(times) === 'live' ? { live: { ...s.live, higher: times } } : { tree: { is: 'higher', of: s.tree, times } },
    with: (s, other, share = 1) => ({ tree: { is: 'both', list: [[s.tree, 1, 0], [treeOf(other), share, 0]] } }),
    followed: (s, other, pause = 0) => ({ tree: { is: 'both', list: [[s.tree, 1, 0], [treeOf(other), 1, long(s.tree) + pause]] } }),
    again: (s, times, every, { vary = .1 } = {}) => ({ tree: { is: 'again', of: s.tree, times, every, vary } }),
    forever: (s, seam = .4) => ({ forever: seam }),
    far: (s, meters) => ({ far: meters }),
    vary: (s, share) => ({ vary: share }),
  },
  gives: { seconds: s => long(s.tree), list: (s, self) => (seed = 1) => samplesOf(self, seed), reach: s => s.far },
  docs: {
    $: 'A sound: a lambda that is asked for every one of 48,000 numbers in a second. t is the time in seconds, k goes from 0 to 1 while the sound runs, and self is a memory that is empty at the beginning', long: 'How many seconds it lasts', only: 'Let only a band of tones through, from low to high, in hertz. Both can be lambdas of { t, k }',
    loud: 'How loud it is while it runs: a lambda of { t, k }. With live() it is asked while the world runs, and gets { self, t }', fade: 'Seconds in which it comes and goes', higher: 'Play it so many times as fast. Everything becomes higher and shorter. With live() it is asked while the world runs',
    with: 'Another sound at the same time, and its share', followed: 'Another sound afterwards, after a pause in seconds', again: 'Repeat it: how often, and after how many seconds. vary: how uneven, from 0 to 1', forever: 'It never stops. The end goes over into the beginning, for so many seconds. With 0 it has to fit by itself',
    far: 'How many meters away one can still hear it. This is how loud it is in the world', vary: 'How different it is from copy to copy, and from one time to the next: a share of its height', seconds: 'How long it is', list: 'The numbers themselves: .list(seed)', reach: 'What .far() has said',
  },
})
// #endregion
// A source that is not a lambda. voices.js uses it.
export const source = (is, how, seconds) => sound({ is, ...how, seconds })
