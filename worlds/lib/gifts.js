// Four things that lie in hidden places of the island, and what one can do with them. Each is a mechanism of the book that somebody can hold in his hand. There are no numbers and no levels, and nothing is closed to those who never find them.
//   leaf      whoever jumps and holds the space bar glides (forces, a few lines in feet.js)
//   whistle   lets the great shell breathe (breath.js)
//   stone     hums and glows when something hidden is near, and does not say where (a field of distances)
//   seed      becomes a tree wherever it is planted, another one each time (a grammar with an age, chapters 6 and 9). The trees stay in the world, and in its code
import { part, aloft, cast, blade, tube, coil, orb, turned, stone, live, sound, voices } from './reverie.js'
import { treeOf, treeFrom, MOST } from './orchard.js'
import { guestsAt } from './guests.js'
import { foundIn } from './found.js'
import { breathOf } from './breath.js'
import { isMade } from './cast.js'
import { airOver } from './drafts.js'
import { el, calm } from './lab.js'
import { play } from './listen.js'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }, INK = '#1d1838'
export const GIFTS = {
  leaf: { title: 'The large leaf', key: 'Space', chapter: 10, says: 'Jump, and hold the space bar. It carries you, and where the wind goes up, you go up as well.', touch: 'Jump, and keep the button pressed. It carries you, and where the wind goes up, you go up as well.' },
  whistle: { title: 'The shell whistle', key: 'B', chapter: 24, says: 'Blow into it with B, and the island breathes.', touch: 'Blow into it, and the island breathes.' },
  stone: { title: 'The humming stone', key: '', chapter: 2, says: 'It hums and glows when something hidden is near. It does not say where.' },
  seed: { title: 'The seed', key: 'N', chapter: 6, says: 'Put it into the ground with N. In half a minute it is a tree, and never the same one twice.', touch: 'Put it into the ground. In half a minute it is a tree, and never the same one twice.' },
}
// How they look on paper.
const LINES = {
  leaf: `<path d="M5 41C8 20 24 5 44 5C44 25 30 41 11 40Z" fill="#5aa469"/><path d="M4 45C12 33 24 20 39 10M14 33C13 27 14 22 17 17M19 27C27 28 33 27 38 23M25 21C25 16 27 12 30 9M14 33C20 36 26 36 31 33" fill="none"/>`,
  whistle: `<path d="M5 30C4 16 15 7 27 9C39 11 45 22 40 32C35 42 22 43 16 37L6 43C3 44 2 41 4 39L10 34C7 34 5 32 5 30Z" fill="#f2c79b"/><path d="M29 25C29 21 23 20 21 25C19 31 27 36 32 32C39 27 35 15 26 15C18 15 13 21 13 27" fill="none"/><circle cx="34" cy="17" r="1.6" fill="${INK}"/><circle cx="28" cy="12.6" r="1.4" fill="${INK}"/>`,
  stone: `<path d="M10 28C10 17 17 12 25 12S39 18 39 27S33 40 24 40S10 37 10 28Z" fill="#8f86b8"/><path d="M17 25C19 20 23 18 28 19M6 20C7 13 11 9 17 7M43 21C42 14 39 10 34 7M2 27C2 24 2 22 3 20" fill="none"/><path d="M24 24L26 27L24 30L22 27Z" fill="#ffc04a"/>`,
  seed: `<path d="M24 5C35 17 38 27 32 36C28 43 18 43 14 36C9 27 13 16 24 5Z" fill="#b8553a"/><path d="M24 37C19 35 19 28 24 27C28 27 29 32 26 33M24 5C22 11 22 16 24 20" fill="none"/><path d="M24 43C24 45 26 46 29 46" fill="none"/>`,
}
export const drawingOf = key => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); for (const [k, v] of Object.entries({ viewBox: '0 0 48 48', 'aria-hidden': 'true', stroke: INK, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'x-thing' })) s.setAttribute(k, v); s.innerHTML = LINES[key] ?? ''; return s }

// ---------------------------------------------------------------- what they are in the world

// #region wing
// The leaf: a blade with veins as wide as a door, and its stalk.
const AWAY = [.001, 0, 0, 0, 0, .001, 0, 0, 0, 0, .001, 0, 0, -950, 0, 1], once = (x = 0, y = 0, z = 0, turn = 0) => aloft([[x, y, z, turn]])
const leaf = part('leaf').emit(part('sail').shape(blade({ length: 3.9, width: 2.5, curl: .55, fold: .22, belly: .52 }).steps(16)).marks('leaf').tint('moss').fade('mint').shade('deep').glow(.16).tilt(84), once(0, 0, -1.75))
  .emit(part('stalk').shape(tube([[0, .02, -2.1], [0, .06, -1.2], [0, .05, 0], [0, -.05, .95]], u => .05 - .032 * u).sides(7)).marks('skin').tint('petal').shade('stain'), once())
// It hangs over the head of the visitor, and now.wing says where: a frame of sixteen numbers, or nothing. It is a thing like all others, so it has a pen line around it, and a shadow that runs over the land below.
const wing = now => part('wing').state({ open: 0 }).act(({ self }) => { self.frame = now.wing ?? AWAY; self.at.x = self.frame[12]; self.at.y = self.frame[13]; self.at.z = self.frame[14] }).emit(leaf, once(0, 1.22, -.1))
// The frame of the leaf for somebody whose eyes are here. turn: where it flies, rise: how steeply upwards, roll: how far it leans into a curve, open: 0 to 1.
export function wingAt([x, y, z], turn, rise, roll, open) {
  const s = mix(.15, 1, open), cy = Math.cos(turn), sy = Math.sin(turn), cp = Math.cos(rise), sp = Math.sin(rise), cr = Math.cos(roll), sr = Math.sin(roll), F = [sy * cp, sp, cy * cp], R0 = [cy, 0, -sy], U0 = [F[1] * R0[2] - F[2] * R0[1], F[2] * R0[0] - F[0] * R0[2], F[0] * R0[1] - F[1] * R0[0]], R = R0.map((v, i) => v * cr + U0[i] * sr), U = U0.map((v, i) => v * cr - R0[i] * sr)
  return [...R.map(v => v * s), 0, ...U.map(v => v * s), 0, ...F.map(v => v * s), 0, x, y - (1 - open) * .8, z, 1]
}
// #endregion

// #region lying
// As long as nobody has taken them, they lie on a stone. The stone stays there afterwards.
const table = part('table').shape(stone({ width: .62, height: .46, depth: .5, cuts: 9, block: 3, soft: .06, seed: 31 }).steps(4)).marks('stone').tint('foam').shade('ridge').fade('petal')
const THINGS = {
  leaf: part('lying').emit(leaf.tilt(-24), once(0, .62, .2)),
  whistle: part('lying').shape(coil({ turns: 2.7, growth: 2.3, size: .15, open: .5, rise: .5 })).marks('skin').tint('foam').shade('petal').fade('sun').glow(.22),
  stone: part('lying').shape(orb({ size: .17, squash: .78, bumps: .1, detail: 3, seed: 4 })).marks('stone').tint('flower').shade('stain').fade('light').glow(live(({ t }) => .3 + .3 * Math.sin(2.1 * t) ** 2)),
  seed: part('lying').shape(turned([[.001, 0], [.07, .015], [.125, .08], [.135, .15], [.1, .24], [.045, .33], [.012, .4], [.001, .42]])).marks('skin').tint('red').shade('stain').fade('sun').glow(.25),
}
const lying = (key, now, bare = false) => (bare ? part('gift') : part('gift').emit(table, once(0, key === 'leaf' ? -.1 : 0, 0))).emit(part('waits').state({ here: 1 }).act(({ self }) => { self.frame = now.has?.[key] ? AWAY : null }).emit(THINGS[key], once(0, key === 'leaf' || bare ? 0 : key === 'stone' ? .56 : .47, 0)), once())
// Where are the four? The secrets of the world say so (secrets.js: a secret with gift, and with thing: [x, y, z, turn] for the place of the thing itself). As long as a world has none, they lie at the ends of four ways that one has to find.
const ENDS = { leaf: 'cap', whistle: 'crack', stone: 'pale', seed: 'log' }
export function placesOf(world) {
  const secrets = world.secrets ?? [], out = secrets.filter(s => s.gift).map(s => ({ gift: s.gift, at: s.thing ?? s.at, secret: s.key, bare: !!s.thing }))
  for (const [gift, key] of Object.entries(ENDS)) { if (out.some(o => o.gift === gift)) continue; const way = world.ways.find(w => w.key === key) ?? world.ways.filter(w => w.kind === 'hidden')[Object.keys(ENDS).indexOf(gift)]; if (!way) continue; const [p, q] = [way.points.at(-1), way.points.at(-3)], l = Math.hypot(p[0] - q[0], p[2] - q[2]) || 1; const x = p[0] + (p[0] - q[0]) / l * .5, z = p[2] + (p[2] - q[2]) / l * .5, low = world.tables.height.at(x, z); out.push({ gift, way: way.key, at: [x, Math.abs(low - p[1]) < 1.2 ? low - .04 : p[1], z, Math.atan2(q[0] - p[0], q[2] - p[2]) * 180 / Math.PI] }) }
  return out
}
// #endregion

// The world of the atlas with what belongs to the visitor: the leaf over his head, and the things that wait for him.
export function furnished(world, [all, where]) { let out = all.emit(wing(world.now), once()); for (const { gift, bare, at: [x, y, z, turn = 0] } of placesOf(world)) out = out.emit(lying(gift, world.now, bare), once(x, y, z, turn)); return [out, where] }

// ---------------------------------------------------------------- how they sound

const TAU = 2 * Math.PI
const whistle = sound(({ t, k, self }) => { const f = 560 - 130 * k + 9 * Math.sin(TAU * 5.2 * t) * k; self.p = (self.p ?? 0) + f / 48000; const air = (Math.random() * 2 - 1), n = self.n = .86 * (self.n ?? 0) + .14 * air; return (.5 * Math.sin(TAU * self.p) + .13 * Math.sin(TAU * 2 * self.p) + .3 * n) * ease(0, .06, k) * (1 - ease(.62, 1, k)) }).long(1.7)
const hum = sound(({ t, k }) => (.5 * Math.sin(TAU * 98 * t) + .32 * Math.sin(TAU * 147 * t + 1) + .12 * Math.sin(TAU * 392 * t)) * Math.sin(Math.PI * k) ** 2).long(1.5)
const pop = sound(({ t, k }) => Math.sin(TAU * (150 + 420 * k) * t) * Math.exp(-7 * k)).long(.35)

// ---------------------------------------------------------------- in the hands of the visitor

export class Gifts {
  constructor(walk) { const { world, book } = walk; Object.assign(this, { walk, open: 0, roll: 0, rush: 0, near: 0, beat: 0, trees: [], places: placesOf(world) }); Object.defineProperty(world.now, 'has', { configurable: true, get: () => book.gifts }); this.el = el('div', { class: 'x-gift', hidden: '', role: 'status' }); this.sense = el('div', { class: 'x-sense', hidden: '', 'aria-hidden': 'true' }, el('i'), drawingOf('stone')) }
  has(key) { return key in this.walk.book.gifts }
  get list() { return Object.keys(GIFTS).filter(k => this.has(k)) }
  // Somebody has found one of them. quiet: he gets it without a word, for tests and for the next visit.
  receive(key, quiet = false) {
    const g = GIFTS[key]; if (!g || this.has(key)) return; const { walk } = this; walk.book.gifts[key] = Date.now(); walk.book.store(); walk.tools_?.(); if (quiet) return; const coarse = matchMedia('(pointer: coarse)').matches
    this.el.replaceChildren(drawingOf(key), el('h2', {}, g.title), el('p', {}, coarse ? g.touch ?? g.says : g.says)); this.el.hidden = false; this.el.classList.remove('gone'); clearTimeout(this.shown); this.shown = setTimeout(() => this.put(), 11000); this.since = performance.now(); this.hear(pop, .5)
  }
  put() { if (this.el.hidden) return; clearTimeout(this.shown); this.el.classList.add('gone'); setTimeout(() => { this.el.hidden = true }, 700) }
  hear(what, loud = .6, always = false) { const { walk } = this, { ear } = walk.actor.who, { x, y, z } = walk.at; if (ear.on && ear.news) ear.news.push({ node: null, word: 'gift', sound: what, at: { x, y, z } }); else if (always) try { play(what, { loud }) } catch (e) { console.error(e) } }

  // #region blow
  blow() {
    const { walk } = this; if (!this.has('whistle')) return false; const t = walk.actor.who.clock, breath = breathOf(walk.world), was = breath.out(t); this.hear(whistle, .45, true); const at = breath.call(t), late = at - t
    walk.say(was < breath.lasts ? 'It is breathing already.' : late > 3 ? 'It has to catch its breath first. In a while it will answer.' : 'Far away, something very large breathes out.', 5); walk.actor.touch(); return true
  }
  // #endregion
  // #region plant
  // Put a seed into the ground, two steps ahead.
  sow() {
    const { walk } = this; if (!this.has('seed')) return false; const { at: v, explore } = walk, a = v.turn, x = v.x + 2.4 * Math.sin(a), z = v.z + 2.4 * Math.cos(a), y = walk.height(x, z), level = walk.stage.settings.water ?? -99
    if (walk.mode !== 'walk' || walk.feet.air || Math.abs(y - walk.feet.y) > 1.6 || y < level + .02) { walk.say('Here it would not grow. It wants to stand on land.', 4); return true } if (this.trees.length > 5 || (explore.given.trees?.length ?? 0) >= MOST) { walk.say('Let these grow first.', 4); return true }
    const number = 1 + Math.floor(Math.random() * 9998); this.plant(number, x, y, z); this.hear(pop, .5, false)
    walk.say('It is in the ground. Wait for it.', 5); walk.actor.touch(); explore.planted([number, Math.round(x * 10) / 10, Math.round(z * 10) / 10]); return true
  }
  // #endregion

  // A few times in every second: is there something to be taken, and has somebody come into a secret? A secret says its name, and nothing else. Meanwhile the picture is quiet.
  look() {
    const { walk } = this, { at: v, feet: F, book, world } = walk, by = ([x, y, z]) => Math.hypot(x - v.x, z - v.z) + 1.5 * Math.max(0, Math.abs(y - F.y) - 1)
    for (const s of world.secrets ?? []) if (!book.secrets[s.key] && by(s.at) < (s.room ?? 3)) { book.secrets[s.key] = { title: s.title, says: s.says, region: world.region(s.at[0], s.at[2]), world: walk.explore.place, when: Date.now() }; book.store(); walk.quiet_(s.title) }
    const p = this.places.find(p => !this.has(p.gift) && by(p.at) < 2.3); return p ? { key: `take ${p.gift}`, words: `Take ${GIFTS[p.gift].title.toLowerCase()}`, act: () => this.receive(p.gift) } : null
  }
  // For every picture, after the feet have gone: the leaf over the head, the stone, and the trees.
  step(dt) {
    const { walk } = this, { feet: F, world, at: v } = walk, W = F.wing; if (!this.el.hidden && walk.held.size && performance.now() - this.since > 2500) this.put()
    this.open = clamp(this.open + (W ? 3.2 : -4) * dt); const lean = W && !calm ? clamp(W.lean * .9, -.42, .42) : 0; this.roll += (lean - this.roll) * (1 - Math.exp(-3.4 * dt)); this.rush += ((W && !calm ? clamp((W.fast - 6) * 1.1, -3, 9) : 0) - this.rush) * (1 - Math.exp(-2 * dt))
    world.now.wing = this.open > .01 ? wingAt([v.x, v.y, v.z], W?.turn ?? v.turn, W ? W.path * .55 + .05 : 0, -this.roll, this.open) : null; if (W && !this.was) this.hear(voices.wings({ beats: 5, size: 1.1 }), .5); this.was = !!W
    // The stone: how near is something hidden that nobody has seen? It feels a secret from far away, and small places and the beginnings of hidden ways only when they are close.
    if (this.has('stone')) {
      let to = 0; const feel = (list, reach) => { for (const [x, y, z] of list) to = Math.max(to, ease(reach, reach * .1, Math.hypot(x - v.x, (y === null ? 0 : y - F.y) * 1.4, z - v.z))) }
      feel((world.secrets ?? []).filter(s => !walk.book.secrets[s.key]).map(s => s.at), 46); feel(this.places.filter(p => !this.has(p.gift)).map(p => p.at), 34); feel((world.finds ?? []).filter(f => !walk.book.finds[f.key]).map(f => [f.at[0], null, f.at[1]]), 19); feel(world.ways.filter(w => w.kind === 'hidden' && !walk.been.knows(w.key)).map(w => w.points[0]), 19)
      this.near += (to - this.near) * (1 - Math.exp(-1.5 * dt)); const says = this.near.toFixed(2); if (says !== this.told) { this.told = says; this.sense.hidden = this.near < .04; this.sense.style.setProperty('--near', says) } this.beat += dt * (.4 + 1.2 * this.near); if (this.beat > 1) { this.beat -= 1; if (this.near > .05) this.hear(hum.loud(.12 + .7 * this.near), .3) }
    }
    // A tree that has finished growing becomes one surface, which is cheaper to draw. That happens while nobody looks at it, and the world is put together again only once for it.
    for (const t of this.trees) { t.since += dt; if (t.since < 31 || !isMade(t.cast)) continue; const dx = t.x - v.x, dz = t.z - v.z, d = Math.hypot(dx, dz), sees = (dx * Math.sin(v.turn) + dz * Math.cos(v.turn)) / (d || 1); if (sees > .3 && d < 45 && t.since < 150) continue; this.finish(t); break }
  }
  // Plant the tree of a number. It is there twice: once as a grammar whose age goes on, and once as one surface, which waits below the island until a helper has made it.
  plant(number, x, y, z) {
    const { session } = this.walk, { onChange } = session, { plant, size, ripe } = treeOf(number), t = { number, x, y, z, since: 0, stands: false, cast: cast(treeFrom(number), { triangles: 7000, seed: 1 }) }, at = { x, y: y - .05, z }
    session.onChange = () => {}; try { t.grown = session.spawn(part('planted').state({ here: 0 }).act(({ self }) => { self.frame = t.stands ? null : AWAY }).emit(part('planted').shape(t.cast), once()), { at }) } finally { session.onChange = onChange }
    t.node = session.spawn(plant.size(size).age(live(({ since }) => since * ripe / 30)).as('planted'), { at }); this.trees.push(t); return t
  }
  // Then the first fruit falls, and somebody moves in below it, who eats it (guests.js). When one comes back to this island, he is still there: he follows from the number of the tree.
  finish(t) {
    this.trees.splice(this.trees.indexOf(t), 1); t.stands = true; const { session, world } = this.walk, { onChange } = session, high = (x, z) => this.walk.height(x, z), below = foundIn(guestsAt([[t.number, t.x, t.z]], { region: world.region, height: high }), high, { about: null, hour: () => world.now.hour })
    session.onChange = () => {}; try { session.spawn(below, { at: { x: 0, y: 0, z: 0 } }) } finally { session.onChange = onChange } session.remove(t.node)
  }
  end() { clearTimeout(this.shown); if (this.walk.world?.now) this.walk.world.now.wing = null }
}
