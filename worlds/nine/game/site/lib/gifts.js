// Four things that one gets for small deeds, and that change how everybody here behaves. There are no numbers and no levels, and nothing is closed to those who never find them.
//   bell     whoever rings it is listened to: for eight seconds everybody stands still, and whatever is hidden nearby rings back
//   mirror   shows what is behind one. They do not know that one can see them in it, so in it one sees them move
//   comb     hair lies down before it and lets one through, and whoever has long hair sits down
//   slips    nine strips of paper. Whatever wears one is a thing, also in the dark, also in the red hour
// What they do stands in world.now.dark, where everybody reads it: rung { at, t }, behind (true or false), combed { at, t }, bound [[x, y, z, r], …] (dark.js, wake.js, feel.js).
import { part, aloft, live, sound, orb } from './reverie.js'
import { instant, random } from './core.js'
import { inked } from './inked.js'
import { stepsOf } from './steps.js'
import { GIFTWORDS } from './smallwords.js'
import { el } from './lab.js'
import { play } from './listen.js'
import { INK, PAPER } from './inkpen.js'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }, RAD = Math.PI / 180, TAU = 2 * Math.PI
// How long they last: everybody listens for so many seconds, hair lies down for so many, and so many slips there are.
export const LISTENS = 8, LIES = 14, SLIPS = 9
export const GIFTS = {
  bell: { ...GIFTWORDS.bell, key: 'B', words: 'Ring the bell' }, mirror: { ...GIFTWORDS.mirror, key: 'Q', words: 'Hold up the mirror', off: 'Put the mirror away' }, comb: { ...GIFTWORDS.comb, key: 'C', words: 'Use the comb' }, slips: { ...GIFTWORDS.slips, key: 'N', words: 'Put a slip on it' },
}
// How they look on white paper: flat and black. pale: a line of paper on something black.
const pale = `fill="none" stroke="${PAPER}"`, LINES = {
  bell: `<path d="M24 5V14" fill="none"/><path d="M13 34C15 31 14 14 24 14S33 31 35 34Z"/><path d="M10 34.500H38" fill="none" stroke-width="3"/><circle cx="24" cy="39.500" r="3"/><path d="M19.500 29C20 23 20.500 19.500 23 18" ${pale}/>`,
  mirror: `<circle cx="24" cy="18" r="14"/><circle cx="24" cy="18" r="10.500" ${pale}/><path d="M24 33V44" stroke-width="5"/><path d="M18.500 21C19.500 15.500 22.500 12.500 27.500 12" ${pale}/>`,
  comb: `<path d="M6 23C10 8 38 8 42 23Z"/><path d="M9 22V36M13 22V38M17 22V39M21 22V40M29 22V40M33 22V39M37 22V38" fill="none"/>`,
  slips: `<path d="M14 5H27V41H14Z"/><path d="M20.500 11V17M17 20H24M20.500 20V34M17 27L24 31" ${pale}/><path d="M31 8L36 9L30 44L25.500 43.500" fill="none"/>`,
}
export const drawingOf = key => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); for (const [k, v] of Object.entries({ viewBox: '0 0 48 48', 'aria-hidden': 'true', fill: INK, stroke: INK, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'x-thing' })) s.setAttribute(k, v); s.innerHTML = LINES[key] ?? ''; return s }

// ---------------------------------------------------------------- where they lie

const AWAY = [.001, 0, 0, 0, 0, .001, 0, 0, 0, 0, .001, 0, 0, -950, 0, 1], once = (x = 0, y = 0, z = 0, turn = 0) => aloft([[x, y, z, turn]])
// #region things
const slip = (p, seed = 1) => { const r = random(`slip ${seed}`); p.box('white', [-.034, .034], [-.11, .11], [0, .0012], { wild: .0015 }); p.strokes('line', [[[0, .085], [0, .05]], [[-.02, .045], [.02, .045]], [[0, .045], [r(-.004, .004), -.05]], [[-.018, .01], [.018, -.008]], [[-.016, -.03], [.02, -.055]], [[-.012, -.075], [.012, -.075]]], { at: [0, 0, .002], wide: .008 }) }
export const THINGS = {
  // A small bell on a cord. It lies on its side.
  bell: () => inked('small bell', p => { p.at({ at: [0, .034, 0], tilt: 82 }, p => { p.turned('white', [0, 0, 0], [[.040, -.02], [.034, .012], [.026, .040], [.012, .052], [0, .054]], { sides: 12 }); p.turned('black', [0, 0, 0], [[0, -.012], [.036, -.018]], { sides: 12 }); p.turned('black', [0, -.026, 0], [[0, -.010], [.010, 0], [0, .010]], { sides: 7 }); p.turned('line', [0, .004, 0], [[.0365, 0], [.0360, .006]], { sides: 12 }) }); p.rod('red', [[0, .034, -.054], [.03, .012, -.10], [.09, .008, -.11], [.12, .008, -.06], [.08, .008, -.02]], .0035, { sides: 4 }) }),
  // A hand mirror. It lies on its back, and there is only sky in it.
  mirror: () => inked('hand mirror', p => { p.disc('black', [0, .012, 0], .078, { sides: 26 }); p.turned('black', [0, 0, 0], [[.070, 0], [.078, .012]], { sides: 26 }); p.disc('white', [0, .0135, 0], .066, { sides: 26 }); p.box('black', [-.010, .010], [.002, .013], [.074, .190], { wild: .001 }); p.strokes('line', [[[-.03, .022], [.008, .040]], [[-.036, .004], [.026, .034]]], { at: [0, .014, 0], u: [1, 0, 0], v: [0, 0, -1], wide: .003 }) }),
  // A comb, half round, with one tooth less than it should have.
  comb: () => inked('comb', p => { const R = .062, arc = Array.from({ length: 13 }, (_, i) => { const a = (-80 + 160 * i / 12) * RAD; return [R * Math.sin(a), R * Math.cos(a) * .72 - .006] }); p.shape('black', arc, { at: [0, .009, 0], u: [1, 0, 0], v: [0, 0, -1] }); p.shape('white', arc.map(([a, b]) => [a * .86, b * .80]), { at: [0, .0100, 0], u: [1, 0, 0], v: [0, 0, -1] }); for (let i = 0; i < 19; i++) if (i !== 12) { const x = -.056 + .00622 * i; p.box('black', [x - .0014, x + .0014], [.004, .0095], [-.004, .046 - .1 * x * x * 18], { wild: 0 }) } p.box('black', [-.061, .061], [.003, .0098], [-.008, .002], { wild: 0 }) }),
  // Nine strips of paper below a stone.
  slips: () => inked('nine slips', p => { for (let i = 0; i < SLIPS; i++) p.at({ at: [.004 * i - .016, .002 + .0016 * i, .003 * i], turn: 3.4 * i - 12, tilt: -90 }, p => slip(p, i)); p.at({ at: [.01, .012, -.055] }, p => p.turned('gray', [0, 0, 0], [[.030, 0], [.036, .012], [.026, .026], [0, .030]], { sides: 7, flat: .8 })) }),
}
// #endregion

// #region places
// Where are the four? Each of them belongs to a place, and wants a small deed first (first): then it can be taken. A night in which such a place is missing has the thing at another one.
//   bell     at the feet of the one of the thousand who looks elsewhere. Somebody has lost his cap there: give it back
//   mirror   on a shelf of the lost property (written9.js)
//   comb     in front of the oldest tree. Whoever picks up a comb picks up trouble, so one steps on it first
//   slips    in front of the doors of paper behind the gates
export function placesOf(world) {
  const H = (x, z) => world.tables.height.at(x, z), out = [], put = (gift, x, z, turn = 0, up = 0, first = null) => out.push({ gift, at: [x, H(x, z) + up, z, turn], first }), found = key => (world.finds ?? []).find(f => f.key === key), at = (f, [a, b, c]) => { const s = Math.sin(f.turn * RAD), k = Math.cos(f.turn * RAD); return [f.at[0] + a * k + c * s, H(...f.at) + b, f.at[1] + c * k - a * s] }, wonder = (...keys) => keys.map(k => (world.wonders ?? []).find(w => w.key === k)).find(Boolean)
  // Before a landmark, towards the way: the nearest place there that is level and free.
  const before = (w, least = 3) => { const ways = (world.ways ?? []).flatMap(q => q.points.map(p => [p[0], p.at(-1)])); let best = null, d = 1e9; for (const p of ways) { const q = Math.hypot(p[0] - w.at[0], p[1] - w.at[1]); if (q < d && q > least) { d = q; best = p } } if (!best) return [w.at[0], w.at[1] + least]; const l = Math.hypot(best[0] - w.at[0], best[1] - w.at[1]) || 1, k = Math.min(l - .6, least + 1.2); return [w.at[0] + (best[0] - w.at[0]) / l * k, w.at[1] + (best[1] - w.at[1]) / l * k] }
  const moor = world.places?.find(p => p.key === 'moor'); if (!world.waiting) moor?.moves?.(moor, world)
  const { one, empty } = world.waiting ?? {}; if (one) { const a = one.turn * RAD; put('bell', one.x + .34 * Math.sin(a) + .10, one.z + .34 * Math.cos(a), 20, .01, { does: 'cap', at: [empty ? empty.x : one.x + .5, H(empty ? empty.x : one.x + .5, empty ? empty.z : one.z), empty ? empty.z : one.z], words: 'Put it back on' }) }
  const lost = found('lost'); if (lost) { const [x, y, z] = at(lost, [.44, 1.60, -1.08]); out.push({ gift: 'mirror', at: [x, y, z, lost.turn], first: null }) }
  const tree = wonder('grandmother', 'eldest'); if (tree) put('comb', ...before(tree, 5), 30, .004, { does: 'step', says: 'Whoever picks up a comb picks up trouble. Step on it first.' })
  const doors = wonder('paperdoors', 'doors'); if (doors) put('slips', ...before(doors, 3.4), 0, .01)
  const spare = (world.finds ?? []).filter(f => f.hidden && f.key !== 'lost'); for (const gift of Object.keys(GIFTS)) if (!out.some(o => o.gift === gift) && spare.length) { const f = spare.splice(Math.abs(gift.length * 7 + (world.seed ?? 1)) % spare.length, 1)[0], [x, , z] = at(f, [.9, 0, (f.room ?? 3) - .8]); put(gift, x, z, 15, .01) }
  return out
}
// The cap that somebody has lost, until it is back on its head.
const capLying = () => inked('a cap', p => p.at({ at: [0, .0, 0], roll: 12 }, p => { p.turned('red', [0, 0, 0], [[.108, 0], [.104, .034], [.080, .068], [.046, .092], [0, .102]], { sides: 14 }); p.turned('red', [0, .10, 0], [[.014, 0], [.016, .010], [0, .020]], { sides: 6 }) }))
const lying = ({ gift, first }, now) => part('gift').state({ here: 1 }).act(({ self }) => { self.frame = now.has?.[gift] || first?.does === 'cap' && !now.capped ? AWAY : null }).emit(THINGS[gift](), once())
// #endregion

// #region answers
// What rings back: a small light at the place of something hidden, for three seconds. One sees it behind a corner before one sees the place itself.
const ANSWERS = 3, answers = now => { const of = i => now.answers?.[i], age = i => { const a = of(i); return a ? instant.t - a.t : 99 }; return part('answers').emit(part('answer').act(({ self, i }) => { const a = of(i), k = age(i); self.frame = a && k > 0 && k < 3.4 ? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, a.at[0], a.at[1] + 1.1, a.at[2], 1] : AWAY }).emit(inked('rings back', p => p.turned('white', [0, 0, 0], [[0, -.05], [.05, 0], [0, .05]], { sides: 8 })), once()).emit(part('lamp').shape(orb({ size: .04, detail: 1 })).tint('light').shade('light').tone('white').glow(live(q => .9 * ease(0, .25, age(q.i ?? 0)) * (1 - ease(1.2, 3.3, age(q.i ?? 0))))), once()), aloft(Array.from({ length: ANSWERS }, () => [0, 0, 0]))) }
// The slips that he has put on things. They hang where he has put them until the night is over.
const worn = now => part('worn').emit(part('slip').act(({ self, i }) => { const b = now.dark?.bound?.[i]; self.frame = b ? [Math.cos(b[4]), 0, -Math.sin(b[4]), 0, 0, 1, 0, 0, Math.sin(b[4]), 0, Math.cos(b[4]), 0, b[0], b[1], b[2], 1] : AWAY }).emit(inked('slip', p => slip(p)), once()), aloft(Array.from({ length: SLIPS }, () => [0, 0, 0])))
// #endregion

// The world with what belongs to the visitor: the things that wait for him, the slips that he has put on something, and what answers him.
export function furnished(world, [all, where]) {
  let out = all.emit(answers(world.now), once()).emit(worn(world.now), once()); for (const p of placesOf(world)) { const [x, y, z, turn = 0] = p.at; out = out.emit(lying(p, world.now), once(x, y, z, turn)); if (p.first?.does === 'cap') out = out.emit(part('cap').act(({ self }) => { self.frame = world.now.cap ? AWAY : null }).emit(capLying(), once()), once(...p.first.at, 0)) } return [out, where]
}

// ---------------------------------------------------------------- how they sound

// #region tone
// A small bell: five tones that do not quite fit together, and gone after three seconds. What rings back is the same one, softer and from far away.
const ring = (f, far = false) => sound(({ t }) => (far ? ease(0, .05, t) : 1 - Math.exp(-900 * t)) * [[1, .5, 1.6], [2.01, .28, 2.4], [2.76, .24, 3.1], [5.42, .16, 5.5], [8.1, .07, 9]].reduce((s, [k, a, d]) => s + a * Math.sin(TAU * f * k * t) * Math.exp(-d * t), 0) * (1 - ease(2.6, 3.2, t))).long(3.2)
const rung = ring(1240), REPLY = { find: ring(1180, true).far(40), secret: ring(1560, true).far(45), gift: ring(2080, true).far(40) }
const pop = sound(({ t, k }) => Math.sin(TAU * (150 + 420 * k) * t) * Math.exp(-7 * k)).long(.35), paper = sound(({ t, k, rng }) => (rng?.(-1, 1) ?? 0) * .4 * Math.exp(-16 * t) * (1 - k)).long(.18), teeth = sound(({ t }) => { const n = Math.floor(t * 26), a = t * 26 - n; return n < 14 ? Math.sin(TAU * (900 + 60 * n) * t) * Math.exp(-9 * a) * .35 : 0 }).long(.6)
// #endregion

// ---------------------------------------------------------------- in the hands of the visitor

export class Gifts {
  constructor(walk) {
    const { world, book } = walk; Object.assign(this, { walk, behind: false, trees: [], waits: [], places: placesOf(world), steps: stepsOf(world), rang: -99, combed: -99 }); Object.defineProperty(world.now, 'has', { configurable: true, get: () => book.gifts }); Object.defineProperty(world.now, 'gifts', { configurable: true, get: () => book.gifts }); this.el = el('div', { class: 'x-gift', hidden: '', role: 'status' }) }
  has(key) { return key in this.walk.book.gifts }
  get list() { return Object.keys(GIFTS).filter(k => this.has(k)) }
  get left() { return SLIPS - (this.walk.world.now.dark?.bound?.length ?? 0) }
  // What has a button and a key: [{ key, letter, words, act, on }].
  tools() { const all = { bell: { act: () => this.ring() }, mirror: { words: this.behind ? GIFTS.mirror.off : GIFTS.mirror.words, act: () => this.hold(), on: this.behind }, comb: { act: () => this.comb() }, slips: { words: GIFTS.slips.words, act: () => this.stick() } }; return this.list.filter(k => all[k]).map(k => ({ key: k, letter: GIFTS[k].key, words: GIFTS[k].words, ...all[k] })) }
  key(letter) { const it = this.walk.mode === 'walk' && this.tools().find(q => q.letter.toLowerCase() === letter); if (!it) return false; it.act(); return true }
  // Somebody has got one of them. quiet: without a word, for tests and for the next visit.
  receive(key, quiet = false) {
    const g = GIFTS[key]; if (!g || this.has(key)) return; const { walk } = this; walk.book.gifts[key] = Date.now(); walk.book.store(); walk.tools_?.(); if (quiet) return; const coarse = matchMedia('(pointer: coarse)').matches
    this.el.replaceChildren(drawingOf(key), el('h2', {}, g.title), el('p', {}, coarse ? g.touch ?? g.says : g.says), coarse ? '' : el('kbd', {}, g.key)); this.el.hidden = false; this.el.classList.remove('gone'); clearTimeout(this.shown); this.shown = setTimeout(() => this.put(), 9000); this.since = performance.now(); this.hear(pop, .5)
  }
  put() { if (this.el.hidden) return; clearTimeout(this.shown); this.el.classList.add('gone'); setTimeout(() => { this.el.hidden = true }, 700) }
  // at: where it sounds, [x, y, z]. always: also when somebody has not asked for sound, because he has struck something himself.
  hear(what, loud = .6, always = false, at = null) { const { walk } = this, { ear } = walk.actor.who, [x, y, z] = at ?? [walk.at.x, walk.at.y, walk.at.z]; if (ear.on && ear.news) ear.news.push({ node: null, word: 'gift', sound: what, at: { x, y, z } }); else if (always) try { play(what, { loud }) } catch (e) { console.error(e) } }

  // #region bell
  // Ring. Everybody within hearing stands still and listens, and what is hidden nearby and not found yet rings back, one after the other, the nearest first.
  ring() {
    const { walk } = this; if (!this.has('bell')) return false; const t = instant.t; if (t - this.rang < 1) return true; this.rang = t; const { at: v, world, book } = walk, { dark } = world.now, H = (x, z) => world.tables.height.at(x, z), far = ([a, b, c]) => Math.hypot(a - v.x, (b - v.y + 1.4) * 1.5, c - v.z)
    if (dark) dark.rung = { at: [v.x, v.y, v.z], t, long: LISTENS }; this.hear(rung, .5, true)
    const all = [...(world.finds ?? []).filter(f => !book.finds[f.key]).map(f => [f.hidden ? 'secret' : 'find', [f.at[0], H(...f.at), f.at[1]]]), ...this.places.filter(p => !this.has(p.gift)).map(p => ['gift', p.at.slice(0, 3)])]
    const near = all.map(([kind, at]) => ({ kind, at, d: far(at) })).filter(q => q.d < (q.kind === 'secret' ? 110 : 60) && q.d > 4).sort((a, b) => (a.kind === 'secret' ? .5 : 1) * a.d - (b.kind === 'secret' ? .5 : 1) * b.d), out = near.slice(0, ANSWERS)
    world.now.answers = out.map((q, i) => ({ at: q.at, t: t + .7 + q.d / 40 + .6 * i })); this.waits = out.map((q, i) => ({ ...q, t: world.now.answers[i].t })); walk.actor.touch(); return true
  }
  // #endregion
  // #region mirror
  // Hold it up, or put it away. The page draws what is behind him into a round picture, as long as dark.behind says so.
  hold() { const { walk } = this; if (!this.has('mirror')) return false; this.behind = !this.behind; if (walk.world.now.dark) walk.world.now.dark.behind = this.behind; walk.tools_?.(); walk.actor.touch(); return true }
  // #endregion
  // #region comb
  comb() { const { walk } = this, { at: v, world } = walk, t = instant.t; if (!this.has('comb')) return false; if (t - this.combed < 1.5) return true; this.combed = t; if (world.now.dark) world.now.dark.combed = { at: [v.x, v.y, v.z], t, long: LIES }; this.hear(teeth, .4, true); walk.actor.touch(); return true }
  // #endregion
  // #region slips
  // Put a slip on whatever stands before him, an arm's length away. There are nine. Whoever wants one back has to wait for the next night.
  stick() {
    const { walk } = this, { at: v, world } = walk, { dark } = world.now; if (!this.has('slips') || !dark) return false; if (this.left < 1) { walk.say('That was the ninth.', 3); return true }
    const a = v.turn, p = this.reaches(), [x, y, z] = p ?? [v.x + 1.15 * Math.sin(a), v.y - .25, v.z + 1.15 * Math.cos(a)]; (dark.bound ??= []).push([x, y, z, p ? 2.2 : 1.6, Math.atan2(v.x - x, v.z - z)]); this.hear(paper, .4, true); walk.tools_?.(); walk.actor.touch(); return true
  }
  // Is there one of the small places before him? Then the slip hangs on its middle, at the height of his hand.
  reaches() { const { at: v, world } = this.walk, H = (x, z) => world.tables.height.at(x, z); let best = null, d = 4.5; for (const f of world.finds ?? []) { const dx = f.at[0] - v.x, dz = f.at[1] - v.z, l = Math.hypot(dx, dz); if (l < d && (dx * Math.sin(v.turn) + dz * Math.cos(v.turn)) / (l || 1) > .5) { d = l; best = [v.x + dx * Math.max(0, 1 - .55 / l), Math.min(v.y - .2, H(...f.at) + 1.25), v.z + dz * Math.max(0, 1 - .55 / l)] } } return best }
  // #endregion

  // A few times in every second: is there something to be taken, or to be done first?
  look() {
    const { walk } = this, { at: v, feet: F, world } = walk, by = ([x, y, z]) => Math.hypot(x - v.x, z - v.z) + 1.5 * Math.max(0, Math.abs(y - F.y) - 1.9), now = world.now
    for (const p of this.places) { if (this.has(p.gift)) continue; const { first } = p
      if (first?.does === 'cap' && !now.cap) { if (by(first.at) < 1.7) return { key: 'cap', words: first.words, act: () => { now.cap = 1; this.hear(paper, .3) } }; continue }
      if (first?.does === 'cap' && !now.capped) continue
      if (first?.does === 'step' && !first.done) { const d = by(p.at); if (d < .34 && !F.air) { first.done = true; this.hear(pop, .3) } else { if (d < 1.7) return { key: `look ${p.gift}`, words: 'Take', act: () => walk.say(first.says, 6) }; continue } }
      if (by(p.at) < 1.7) return { key: `take ${p.gift}`, words: 'Take', act: () => this.receive(p.gift) } }
    return null
  }
  // For every picture, after the feet have gone.
  step(dt) {
    const { walk } = this, { world } = walk, { dark } = world.now, t = instant.t; if (!this.el.hidden && walk.held.size && performance.now() - this.since > 2500) this.put()
    if (dark) { dark.behind = this.behind && this.has('mirror'); if (dark.rung && t - dark.rung.t > LISTENS) dark.rung = null; if (dark.combed && t - dark.combed.t > LIES) dark.combed = null }
    this.waits = this.waits.filter(w => { if (t < w.t) return true; this.hear(REPLY[w.kind], .3, false, [w.at[0], w.at[1] + 1.1, w.at[2]]); return false })
  }
  // The old building let one plant lights. A link from there may still ask for them.
  plant() { return null }
  end() { clearTimeout(this.shown) }
}
