// Two ears, and everything that happens to a sound on its way to them: the time that it needs, how it gets softer and duller, the head that
// stands in its way, and the walls that send it back. It is one program for all: in a browser it runs beside the picture (sounder.js), and
// the checks of this book run it without one. It imports nothing, because the place where it runs has nothing.
export const AIR = 343, HEAD = .0875                                       // meters that sound covers in a second, and half of the distance between two ears
const TAU = 2 * Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v

// ---------------------------------------------------------------- one ear

// #region shadow
// How the head changes a sound for one ear. angle is measured between the direction of the ear and the direction of the sound: 0 is straight in front of this ear, 180 degrees behind the head.
// later: how much later it arrives than in the middle of the head, in seconds. On the far side the sound goes around the head.
// lift: what becomes of the high tones. 2 is twice as much, and 0.1 a tenth. The deep ones do not notice the head at all. (Brown and Duda, 1998)
export const later = angle => HEAD / AIR * (angle < Math.PI / 2 ? -Math.cos(angle) : angle - Math.PI / 2)
export const lift = angle => 1.05 + .95 * Math.cos(angle * 180 / 150)
export const SHADOW = 2 * AIR / HEAD                                       // above this many turns in a second, times 2 pi, the head is large for a wave
// #endregion
// #region folds
// The outer ear is small and full of folds. Each of them sends a little of the sound into the ear once more, a few hundredths of a millisecond later. How much later depends on how high the sound comes
// from, and so we can hear that. Each row: how much of it, and the delay in millionths of a second: at least, more with the height, and how quickly it grows. (The numbers are those of Brown and Duda.)
export const FOLDS = [[.5, 45, 23, 1], [-1, 91, 113, .5], [.5, 159, 113, .5], [-.25, 249, 113, .5], [.25, 295, 113, .5]]
export const foldAt = ([, least, more, quick], side, height) => (least + more * Math.cos(side / 2) * Math.sin(quick * (Math.PI / 2 - height))) / 1e6
// #endregion
// #region air
// The air takes away high tones first. After d meters, whatever is higher than this has lost more than half of its strength. (It follows the tables of ISO 9613, for 20 degrees.)
export const airy = d => clamp(5200 * (Math.max(d, 1) / 100) ** -.58, 300, 24000)
// #endregion

// How loud is something that can be heard so many meters away? At that distance it is as soft as this, and at half the distance twice as loud.
const LOUD = .04
// A hall as large as a mountain does not answer to a step in the way it answers to a falling beam. Whatever is nearer than so many meters is heard by itself, and hardly wakes the hall. From there on the thing itself gets softer faster than its answer, so what is far away is nearly only hall.
const WIDE = 14
// Pictures come sixty times in a second, and numbers 48,000 times. So nobody hops from picture to picture: whoever moves glides to his new place, and so does the head. It takes about so many seconds. Otherwise every hum that one walks past would get the beat of the pictures.
// Whoever is suddenly more than so many meters away has not gone there. He becomes silent where he was, and begins again where he is now.
const GLIDE = .035, HOP = 3
const PAST = 4096                                                          // how many numbers of the past are kept for each of the eight ways

// #region ears
export class Ears {
  // rate: how many numbers the loudspeaker takes in a second. most: how many voices at once. pace: the lists have 48,000 numbers for a second.
  constructor(rate = 48000, most = 28) {
    Object.assign(this, { rate, most, pace: 48000 / rate, shelf: new Map(), voices: new Map(), clock: 0, gain: 0, wanted: 1, shut: 0, tail: null, folds: true, turned: null, k: 1 })
    this.head = { at: [0, 1.6, 0], right: [1, 0, 0], up: [0, 1, 0], front: [0, 0, -1] }
    // Eight ways from which echoes come: six around the horizon, one from above and one from below. They belong to the world, so they stay where they are when the head turns.
    this.ways = Array.from({ length: 8 }, (_, i) => ({ way: i < 6 ? [Math.sin(i * Math.PI / 3), 0, -Math.cos(i * Math.PI / 3)] : [0, i === 6 ? 1 : -1, 0], past: new Float32Array(PAST), at: 0, now: null, ears: [fresh(), fresh()], busy: 0 }))
  }
  // What the page says. Each order is a list: a word, and what belongs to it.
  take(orders) {
    for (const [word, a, b, c] of orders) {
      if (word === 'list') this.shelf.set(a, { data: b, round: !!c })                  // a name, the numbers, and whether they go round
      else if (word === 'drop') this.shelf.delete(a)
      else if (word === 'start') this.start(a, b)
      else if (word === 'move') { const v = this.voices.get(a); if (v) Object.assign(v.to, b) }
      else if (word === 'stop') { const v = this.voices.get(a); if (v) v.over = true }
      else if (word === 'head') { if (!this.turned || !this.voices.size || away(this.turned.at, a.at) > HOP) this.head = { at: [...a.at], right: [...a.right], up: [...a.up], front: [...a.front] }; this.turned = a }
      else if (word === 'tail') this.tail = a ? { ...this.tail && !!this.tail.hall === !!(a.hall ?? this.tail.hall) ? this.tail : this.lines(!!a.hall), ...a } : null
      else if (word === 'loud') this.wanted = a
      else if (word === 'silence') this.voices.clear()
    }
  }
  // list: the name on the shelf. at: where it is, or null for something inside of the head. far: how far one hears it. late: seconds from now until it begins. higher: how many times as fast it is played.
  // dull: only what is lower comes through, in hertz (a rock is in between). hush: how much of it. echoes: what the walls send back, each as [seconds on the way, how much, which way, how much of the high tones].
  // room: how much of it goes into the room. from: seconds into the list. along: he comes along with the head, and at says where he is seen from it: to the right, up, and behind.
  start(id, { list, at = null, far = 40, late = 0, higher = 1, loud = 1, dull = 20000, hush = 1, echoes = null, room = 1, from = 0, along = false }) {
    const { round } = this.shelf.get(list) ?? {}; if (round === undefined) return
    this.voices.set(id, { list, round, to: { at, far, higher, loud, dull, hush, echoes, room, along }, now: null, begins: this.clock + Math.round(late * this.rate), phase: from * 48000, swell: round || from ? 0 : 1, ears: [fresh(), fresh()], memo: [], over: false, out: false })
  }
  // How strongly is it heard? The budget goes to those who are heard best.
  heard({ at, far, loud, hush, along }) { return LOUD * far * loud * hush / (at ? Math.max(.5, along ? Math.hypot(...at) : away(at, this.head.at)) : 1) }

  // Fill two lists with the next numbers. The browser asks for 128 at a time.
  fill(L, R) { for (let i = 0; i < L.length; i += 128) this.some(L.subarray(i, i + 128), R.subarray(i, i + 128), Math.min(128, L.length - i)) }
  some(L, R, n) {
    const end = this.clock + n, list = [...this.voices].filter(([, v]) => v.begins < end), k = this.k = 1 - Math.exp(-n / this.rate / GLIDE); L.fill(0); R.fill(0)
    if (this.turned) for (const q of HEADS) { const a = this.head[q], b = this.turned[q]; for (let i = 0; i < 3; i++) a[i] += k * (b[i] - a[i]) }
    if (list.length > this.most) { const rank = new Map(list.map(([id, v]) => [id, this.heard(v.to)])); list.sort((a, b) => rank.get(b[0]) - rank.get(a[0])) } list.forEach(([, v], i) => { v.out = i >= this.most })
    for (const [id, v] of list) if (this.voice(v, L, R, n)) this.voices.delete(id)
    if (this.tail) this.rooms(n); for (const w of this.ways) this.way(w, L, R, n)
    // An ear closes a little when it is loud, and opens again slowly. So a giant nearby does not tear the loudspeaker, and right after it everything else is soft.
    for (let i = 0; i < n; i++) {
      this.gain += (this.wanted - this.gain) * .0006; const a = L[i] * this.gain, b = R[i] * this.gain, m = Math.max(Math.abs(a), Math.abs(b)); this.shut = m > this.shut ? this.shut + (m - this.shut) * .02 : this.shut * .99995
      const g = this.shut > .5 ? .18 + .82 * .5 / this.shut : 1; L[i] = soft(a * g); R[i] = soft(b * g)
    }
    this.clock = end
  }

  // #region voice
  // One voice, for both ears. Both read the same list, each at the place that has just arrived there: whoever is farther away is further behind. Somebody who comes nearer is read faster, so he sounds higher.
  voice(v, L, R, n) {
    const got = this.shelf.get(v.list); if (!got) return true; const hops = this.follow(v)
    const { data } = got, { round, to } = v, size = data.length, h = v.is.higher * this.pace, lead = clamp(v.begins - this.clock, 0, n), next = this.reach(v.is), now = v.now ?? next, s0 = v.swell, s1 = v.swell = clamp(s0 + n / this.rate * (hops ? -60 : v.over || v.out ? -16 : round ? 4 : 60), 0, 1), dw = SHADOW / this.rate, p1 = (2 - dw) / (2 + dw), folds = this.folds ? next.folds : null
    for (let e = 0; e < 2; e++) {
      const a = now.ears[e], b = next.ears[e], g0 = a.gain * s0, g1 = b.gain * s1; if (g0 < 1e-5 && g1 < 1e-5) continue
      const S = e ? R : L, ear = v.ears[e], step = 1 / (n - lead || 1), dl = (b.late - a.late) * step, dg = (g1 - g0) * step, dz = (b.low - a.low) * step, da = (b.lift - a.lift) * step; let { x1, y1, y2, s1: q1 } = ear, late = a.late, g = g0, z = a.low, l = a.lift
      for (let i = lead; i < n; i++) {
        late += dl; g += dg; z += dz; l += da; let p = v.phase + (i - lead - late) * h, x = 0; if (round) { p %= size; if (p < 0) p += size }
        if (p >= 0) { const j = p | 0; if (j < size - 1) x = data[j] + (p - j) * (data[j + 1] - data[j]); else if (round) x = data[size - 1] + (p - size + 1) * (data[0] - data[size - 1]) }
        if (folds) for (let f = 0; f < 5; f++) { let q = p - folds[f] * h; if (q < 0 && round) q += size; if (q >= 0) { const j = q | 0; if (j < size - 1) x += MUCH[f] * (data[j] + (q - j) * (data[j + 1] - data[j])); else if (round) x += MUCH[f] * (data[size - 1] + (q - size + 1) * (data[0] - data[size - 1])) } }
        y1 += z * (x - y1); y2 += z * (y1 - y2)                                                          // the air, and a rock in between
        const y = ((2 * l + dw) * y2 + (dw - 2 * l) * x1) / (2 + dw) + p1 * q1; x1 = y2; q1 = y; S[i] += g * y          // the head
      }
      ear.x1 = x1; ear.y1 = y1; ear.y2 = y2; ear.s1 = q1
    }
    if (to.echoes && s1 > 0) { v.sent = Math.min(1, (v.sent ?? 0) + 40 * n / this.rate); to.echoes.forEach(([late, much, way, bright = .5], k) => this.echo(v, data, late * this.rate, much * next.strong * s1 * v.sent, way, bright, k, lead, n)) }
    if (this.tail && s0 + s1 > 0) {          // the room hears him where he is, and he glides for the room as well
      const T = this.tail.in, q = this.tail.hall ? 'wet' : 'plain', step = 1 / (n - lead || 1); let g = now[q] * to.room * s0, off = now.late; const dg = (next[q] * to.room * s1 - g) * step, dl = (next.late - off) * step
      for (let i = lead; i < n; i++) { g += dg; off += dl; let p = v.phase + (i - lead - off) * h; if (round) { p %= size; if (p < 0) p += size } if (p >= 0) { const j = p | 0; if (j < size) T[i] += g * (data[j] + (p - j) * ((j < size - 1 ? data[j + 1] : round ? data[0] : 0) - data[j])) } }
    }
    v.phase += (n - lead) * h; v.now = next; const longest = Math.max(next.late, ...(to.echoes ?? []).map(e => e[0] * this.rate)) + 60
    return v.over && s1 <= 0 || !round && v.phase - longest * h > size
  }
  // #endregion
  // How far have the ears followed him? The answer is yes if he has to begin again somewhere else.
  follow(v) {
    const { to } = v, { k } = this, is = v.is ??= { ...to, at: to.at && [...to.at] }; is.far = to.far; is.higher += k * (to.higher - is.higher); is.loud += k * (to.loud - is.loud); is.hush += k * (to.hush - is.hush); is.dull *= (to.dull / is.dull) ** k
    if (!to.at || !is.at) is.at = to.at && [...to.at]; else if (away(is.at, to.at) > HOP) { if (v.swell > 0) return true; is.at = [...to.at]; v.now = null } else for (let i = 0; i < 3; i++) is.at[i] += k * (to.at[i] - is.at[i]); return false
  }
  // Where is it, seen from this head? This is all that the two ears have to know.
  reach({ at: p, far, loud, dull, hush, along }) {
    const { at: me, right, up, front } = this.head, at = p && along ? me.map((v, k) => v + right[k] * p[0] + up[k] * p[1] - front[k] * p[2]) : p
    const strong = LOUD * far * loud, low = d => 1 - Math.exp(-TAU * Math.min(dull, d) / this.rate)
    if (!at) return { strong, plain: strong, wet: strong / WIDE, late: 0, folds: null, ears: [0, 1].map(() => ({ late: 0, gain: strong * hush, lift: 1, low: low(20000) })) }
    const d = Math.max(.12, away(at, me)), q = this.side([(at[0] - me[0]) / d, (at[1] - me[1]) / d, (at[2] - me[2]) / d]), plain = strong / Math.max(.5, d), z = low(airy(d)), late = d / AIR * this.rate
    return { strong, plain, wet: strong / Math.max(WIDE, Math.sqrt(WIDE * d)), late, folds: d < 80 ? FOLDS.map(f => foldAt(f, q.aside, q.high) * this.rate) : null, ears: q.ears.map(e => ({ late: late + e.late, gain: plain * hush, lift: e.lift, low: z })) }
  }
  // The same for a direction only. aside is how far it lies to the side, and high how far one would have to nod to see it: 0 is ahead, a quarter of a turn above, and half a turn behind.
  side(way) {
    const { right, up, front } = this.head, x = clamp(dot(way, right), -1, 1), y = dot(way, up), z = dot(way, front), back = z < 0 ? 1 - .3 * z * z : 1; let high = Math.atan2(y, z); if (high < -1.8) high += TAU
    return { aside: Math.asin(x), high: clamp(high, -1, 3.7), ears: [-1, 1].map(s => { const angle = Math.acos(s * x); return { late: later(angle) * this.rate, lift: lift(angle) * back } }) }
  }
  // One echo: the same list once more, as much later as its way is longer, into one of the eight ways.
  echo(v, data, off, much, way, bright, k, lead, n) {
    const w = this.ways[way], { past, at } = w, size = data.length, h = v.is.higher * this.pace; let y = v.memo[k] ?? 0; w.busy = 1
    for (let i = lead; i < n; i++) { let p = v.phase + (i - lead - off) * h; if (v.round) { p %= size; if (p < 0) p += size } const j = p | 0, x = p >= 0 && j < size ? data[j] : 0; y += bright * (x - y); past[at + i & PAST - 1] += much * y } v.memo[k] = y
  }
  // What comes from one of the eight ways goes through both ears, like a voice that is far away.
  way(w, L, R, n) {
    if (w.busy > 0) {
      const next = this.side(w.way).ears, now = w.now ?? next, dw = SHADOW / this.rate, p1 = (2 - dw) / (2 + dw), room = 60          // room: the near ear hears it earlier than the middle of the head, so nothing is read before it is written
      for (let e = 0; e < 2; e++) {
        const a = now[e], b = next[e], S = e ? R : L, ear = w.ears[e], dl = (b.late - a.late) / n, da = (b.lift - a.lift) / n; let { x1, s1 } = ear, late = a.late + room, l = a.lift
        for (let i = 0; i < n; i++) { late += dl; l += da; const p = w.at + i - late, j = Math.floor(p), u = w.past[j & PAST - 1], x = u + (p - j) * (w.past[j + 1 & PAST - 1] - u), y = ((2 * l + dw) * x + (dw - 2 * l) * x1) / (2 + dw) + p1 * s1; x1 = x; s1 = y; S[i] += y }
        ear.x1 = x1; ear.s1 = s1
      }
      w.now = next; w.busy -= n / 9600
    }
    w.at = w.at + n & PAST - 1; for (let i = 0; i < 128; i++) w.past[w.at + i & PAST - 1] = 0
  }
  // #region rooms
  // What is left when the first echoes are gone: so many of them that nobody can tell one from the other. Eight ways of different length feed each other. On each round a little is lost, and of the high tones more.
  // long: seconds until it is gone. bright: how long the high tones last, as a share of that. much: how loud it is.
  // wide: for a hall. Between its walls lie a hundred meters, so the ways are three times as long. That also keeps a hum from ringing: short ways that go round for seconds have a few tones of their own, and a machine that hits one of them would become ten times as loud.
  lines(wide = false) { const ms = wide ? [73.1, 89.9, 103.7, 127.3, 149.9, 173.3, 199.1, 229.7] : [31.3, 36.1, 41.9, 47.3, 53.9, 61.1, 68.7, 77.3]; return { long: 1.5, bright: .5, much: .2, in: new Float32Array(128), lines: ms.map(m => ({ data: new Float32Array(Math.round(m / 1000 * this.rate * 2)), n: Math.round(m / 1000 * this.rate), at: 0, y: 0 })) } }
  rooms(n) {
    const { lines, long, bright, much, in: x, hall } = this.tail; if (hall) this.halls(x, n, hall); const y = this.sums ??= new Float64Array(8), keep = lines.map(l => .001 ** (l.n / this.rate / long)), cut = 1 - clamp(.75 - .7 * bright, .02, .9), m0 = this.tail.now ?? much, dm = (this.tail.now = m0 + (much - m0) * (1 - Math.exp(-4 * n / this.rate)), (this.tail.now - m0) / n)          // another room answers louder or softer, but not from one number to the next
    for (let i = 0; i < n; i++) {
      let sum = 0; for (let k = 0; k < 8; k++) { const l = lines[k], v = l.data[l.at]; l.y += cut * (v - l.y); y[k] = l.y; sum += l.y } sum *= .25
      for (let k = 0; k < 8; k++) { const l = lines[k]; l.data[l.at] = (y[k] - sum) * keep[k] + x[i] * (k & 1 ? -.35 : .35); if (++l.at >= l.n) l.at = 0; const w = this.ways[k]; w.past[w.at + i & PAST - 1] += (m0 + dm * i) * y[k] }
    }
    x.fill(0); for (const w of this.ways) w.busy = 1
  }
  // A hall so large that its walls answer late. hall: { late, again: [[seconds, how much, which way], …] }. Whatever sounds goes into a long list first. So the tail begins only when the sound has come back from the nearest walls, and the far ones send it back once more, each by itself, duller than it was.
  halls(x, n, { late, again }) {
    const size = this.rate * 3 | 0, past = this.deep ??= new Float32Array(size), dull = this.dull ??= new Float32Array(8), read = s => (this.deepAt - Math.round(s * this.rate) + 2 * size) % size; this.deepAt ??= 0
    again.forEach(([s, share, way], k) => { const w = this.ways[way % 8]; let p = read(s), y = dull[k]; for (let i = 0; i < n; i++) { y += .13 * (past[p] - y); if (++p >= size) p = 0; w.past[w.at + i & PAST - 1] += share * y } dull[k] = y; w.busy = 1 })
    let p = read(late), q = this.deepAt; for (let i = 0; i < n; i++) { const v = x[i]; x[i] = .3 * v + .7 * past[p]; past[q] = v; if (++p >= size) p = 0; if (++q >= size) q = 0 } this.deepAt = q
  }
  // #endregion
}
// #endregion
const HEADS = ['at', 'right', 'up', 'front'], fresh = () => ({ x1: 0, y1: 0, y2: 0, s1: 0 }), MUCH = FOLDS.map(f => .6 * f[0]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], away = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const soft = v => v > .7 ? .7 + .3 * Math.tanh((v - .7) / .3) : v < -.7 ? -.7 - .3 * Math.tanh((-v - .7) / .3) : v          // no loudspeaker goes beyond 1
