// The corridor of the School, without a page and without a picture. Somebody walks through it on the feet of the game, in the real valley, and we write down what he comes past: the six times, the free hook, who stays, and that nothing ever changes before his eyes.
// node checks/corridor.mjs ['{"seed":7,"shape":"any"}'] [more]     another night, as the game makes it. more: tell every single thing that has gone wrong
const kept = {}; Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = String(v) } } })
import * as T from '../site/vendor/three.module.min.js'
import { atlas } from '../site/lib/atlas.js'
import { reader } from '../site/lib/reverie.js'
import { Feet, handholds, solids, waysOver } from '../site/lib/feet.js'
import { corridorIn, corridorOn, FREE, HOOKS, THICK, timeOf } from '../site/lib/corridor.js'
import { again, END, EVERY, FLOOR, leaves, rounds, standsAt } from '../site/lib/school.js'
import { staysOf } from '../site/lib/stays.js'
import { Guest } from '../site/lib/tenants.js'
import { seenAt, shared, visitor } from '../site/lib/wake.js'

const given = JSON.parse(process.argv.find(a => a[0] === '{') ?? '{}'), more = process.argv.includes('more'), t0 = performance.now(), world = atlas({ seed: 1, ...given }), height = reader(world.land), RAD = Math.PI / 180, DT = 1 / 36, SPEED = 1.9, MIDDLE = -1.75
const w0 = world.wonders.find(q => q.key === 'tenpasttwo'); if (!w0) { console.log('there is no School in this night'); process.exit(0) } const [X, Z] = w0.at, base = w0.y + world.options.water, sn = Math.sin(w0.turn * RAD), cs = Math.cos(w0.turn * RAD), to = (u, w) => [X + u * cs + w * sn, Z - u * sn + w * cs], into = (x, z) => [(x - X) * cs - (z - Z) * sn, (x - X) * sn + (z - Z) * cs]
let failed = 0; const ok = (name, yes, says = '') => { if (!yes) failed++; console.log((yes ? 'ok   ' : 'FAIL ') + name, says) }, same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
standsAt([cs, 0, -sn, 0, 0, 1, 0, 0, sn, 0, cs, 0, X, base, Z, 1]); console.log(`the valley stands after ${Math.round(performance.now() - t0)} ms, and the School at ${w0.at.map(v => v.toFixed(1))}`)

// One evening of somebody whose eyes are so high. He has the same world as the others, but what is true in it now belongs to him. night: he comes so many nights later, and nobody has stayed there yet.
class Visit {
  constructor({ high = 1.6, night = 0, hour = 22 } = {}) {
    Object.assign(this, { high, hour, t: 0, lamp: { on: false }, guest: new Guest(), dark: { stands: [], standing: [] }, look: [0, 0, -1], heard: [], past: [], wrong: [], was: new Map(), U: null, moves: 0, fresh: true }); this.world = { seed: (world.seed ?? 1) + night, now: { dark: this.dark, hour }, options: world.options }
    const stage = { scene: new T.Scene(), graph: {}, U: { eye: { value: new T.Vector3() }, perPixel: { value: .001 } } }; this.list = corridorOn(stage, this.world, { at: [X, Z], y: base + FLOOR + THICK, turn: w0.turn * RAD }); this.hooks = []; const wall = this.list[1].t; wall.put = ([b]) => { this.hooks = [...b] }; this.list[0].t.put = this.list[2].t.put = () => {}
    const rocks = solids(world.grown.layers, world.trunks); this.feet = new Feet({ land: world.land, height, level: 0, near: (x, z) => [...rocks(x, z), ...this.dark.stands], holds: handholds(world), holes: world.holes, roof: world.roofs, leads: waysOver(world) }); leaves(1e3, 0, 1e3)
  }
  get S() { return this.world.now.corridor }
  get at() { return into(this.feet.x, this.feet.z) }
  // One picture. The order is that of both pages: he takes a step, he is put back, and then everybody who lives here thinks.
  step(vx = 0, vz = 0, dt = DT) {
    const f = this.feet, { dark } = this; this.t += dt; f.go(dt, vx, vz); const d = again(f.x, f.z, f.y); if (d) { f.put(f.x + d[0], f.z + d[1], f.y + .1); this.moves++ } leaves(f.x, f.y, f.z); const eye = [f.x, f.y + this.high, f.z], says = []
    shared.hour = this.hour; shared.dark = this.dark; dark.lamp = this.lamp; dark.stands = dark.standing; dark.standing = []; Object.assign(visitor(), { at: eye, look: this.look, high: .80, wide: .80 }); this.guest.step(eye, eye.map((v, k) => v + this.look[k]), dt)
    for (const { t, tend } of this.list) tend(t, { t: this.t, dt: this.fresh ? 0 : dt, fresh: this.fresh, eye, guest: this.guest, dark, hour: this.hour, world: this.world, says }); this.fresh = false; for (const q of says) this.heard.push({ t: this.t, word: q[0], at: into(q[1], q[3]) }); this.proves()
  }
  // What hangs in every piece, by its number in the unrolled corridor: the time, and what is at the free place: nothing, a hook that is so high, or somebody.
  shown() { const { S } = this, out = new Map(); for (let i = 0; i < this.hooks.length; i += 4) { const [x, time, free] = this.hooks.slice(i, i + 4); out.set(Math.round(x / EVERY) - 1 + S.R, [time, free < 0 ? 'somebody' : +free.toFixed(3)]) } return out }
  people() { return this.list[2].who.filter(q => q.size > .01).map(q => ({ at: into(q.x, q.z), size: q.size, turn: q.turn })) }
  // Nothing may change before his eyes. The unrolled place of the visitor has no gap when he is put back, and every piece shows what it has shown before, or it is far away, or he does not look.
  proves() {
    const { S } = this, [u] = this.at; if (!S?.night || !S.inside) { this.was.clear(); this.U = null; return } const U = u + EVERY * S.R, now = this.shown(), say = (...q) => this.wrong.push([this.t.toFixed(2), `U ${U.toFixed(1)}`, ...q].join(' ')); if (this.U !== null && Math.abs(U - this.U) > .4) say('he has jumped from', this.U.toFixed(1)); this.U = U
    for (const [m, [time, free]] of now) { const x = EVERY * (m + 1 - S.R) + FREE, off = Math.abs(x - u); if (time !== Math.min(6, timeOf(m))) say(`piece ${m} shows time ${time}`); const old = this.was.get(m)?.[1]; if (old === undefined || old === free) continue; const [a, b] = to(x, -2.7), sees = seenAt(a, base + 1.6, b, .5)
      if (free === 'somebody' ? off < 90 && sees > .02 || off < 2 : old !== 0 && free !== 0 || off < 32) say(`piece ${m}, ${off.toFixed(0)} m away${sees > .02 ? ' and in view' : ''}: ${old} has become ${free}`) }
    this.was = now; const o = Math.round((u - HOOKS[3]) / EVERY), x = EVERY * o + HOOKS[3], side = Math.sign(u - x); if (this.side && this.side[0] === o + S.R && this.side[1] !== side) this.past.push(now.get(o - 1 + S.R)[0]); this.side = [o + S.R, side]
  }
  // Walk to a place in the house, by his feet, and look where he goes, or somewhere else. In the endless corridor u counts on, as if it had no end.
  walk(u, w = MIDDLE, { look = null, most = 90 } = {}) {
    for (let s = 0; s < most; s += DT) { const [a, b] = this.at, du = u - a - EVERY * rounds(), dw = w - b, l = Math.hypot(du, dw); if (l < .12) return true; const [x, z] = to(du / l, dw / l), v = [x - X, z - Z]; this.look = look ? this.towards(...look) : [v[0], 0, v[1]]; this.step(v[0] * SPEED, v[1] * SPEED) } return false
  }
  towards(du, dw) { const [x, z] = to(du, dw), l = Math.hypot(x - X, z - Z); return [(x - X) / l, 0, (z - Z) / l] }
  stand(seconds, look = null) { if (look) this.look = this.towards(...look); for (let s = 0; s < seconds; s += DT) this.step() }
  // From the yard through the door, by the feet.
  enter() { const [x, z] = to(0, 5); this.feet.put(x, z, height(x, z) + .5); return this.walk(0, 1.4) && this.walk(0) }
  end(name) { ok(name, !this.wrong.length, `${this.moves} times put back, ${Math.round(this.t)} s`); for (const q of this.wrong.slice(0, more ? 99 : 4)) console.log('       ' + q) }
}
const SOUTH = [-1, 0], NORTH = [1, 0], WALL = [0, -1], to_ = n => -EVERY * n          // the hooks lie to the south of the door, and there u is below zero

// ---- Which number is which? The corridor counts to the north with u, and the hooks of piece m hang to the south of door m + 1.
ok('it is in the valley', corridorIn(null, world).length === 1)

// ---- Six times to the south, and more, and then back again.
{
  const v = new Visit(); ok('through the door, out of the yard', v.enter() && v.S.inside, `at ${v.at.map(q => q.toFixed(1))}`); v.walk(to_(7) + 4); const there = v.past.splice(0); v.walk(6); const back = v.past.splice(0)
  console.log('       to the south:', there.join(' '), '  and back:', back.join(' ')); ok('the first time is like the others, and every time is later than the last one', same(there, [1, 2, 3, 4, 5, 6, 6].slice(0, there.length)) && there.length === 7); ok('whoever turns back finds the satchel again', same(back, [...there].reverse())); v.end('nothing changes before his eyes')
}
// ---- To the north he comes past the same things, in the same order.
{ const v = new Visit(); v.enter(); v.walk(EVERY * 7.2); console.log('       to the north:', v.past.join(' ')); ok('to the north it is the same', same(v.past, [1, 2, 3, 4, 5, 6, 6])); v.end('nothing changes before his eyes, to the north') }
// ---- From the sixth time on there is one hook more. It is as high as his own shoulder, and it stays so if he bends down later.
for (const high of [1.1, 1.6, 1.88]) {
  const v = new Visit({ high }), free = () => [...v.shown().values()].map(q => q[1]).filter(q => q); v.enter(); v.walk(to_(2)); const early = free(); v.walk(to_(5) + FREE + 3); const first = free(); v.high = .7 * high; v.walk(to_(6) + FREE); const later = free(), h = high - .25 - THICK
  ok(`a free hook for eyes that are ${high} m high`, !early.length && first.length && [...first, ...later].every(q => Math.abs(q - h) < .03), `not before, and then at ${first[0]} m`); v.end('it comes from far away, and never moves')
}

// ---- Whoever stands still before it stays there. Not if he only comes past, not after two seconds, and not before another hook.
const mine = v => staysOf(v.world).yard ?? null, stands_ = (v, m) => v.people().filter(q => Math.abs(q.at[0] - (EVERY * (m + 1 - v.S.R) + FREE)) < .1)
{
  const v = new Visit({ high: 1.72 }); v.enter(); v.walk(to_(5) + HOOKS[3], -2.4, { look: WALL }); v.stand(6, WALL); const other = mine(v); v.walk(to_(5) + FREE, -2.5, { look: WALL }); v.stand(2.4, WALL); const soon = mine(v); v.walk(to_(6) + 2); const past = mine(v); ok('nobody stays who only comes past, or does not wait', !other && !soon && !past)
  v.walk(to_(6) + FREE, -2.5, { look: WALL }); const m = Math.round((v.U - FREE) / EVERY) - 1; v.stand(4, WALL); const q = mine(v); ok('after three seconds he stays there', q && Math.abs(q.high - 1.72 + THICK) < .04, JSON.stringify(q))
  // In the picture in which it happens nothing is to be seen. The place where he stands himself stays empty until he has gone.
  const here = stands_(v, m).length; v.walk(to_(6) + FREE - 5); const near = stands_(v, m).length, next = stands_(v, m - 1); ok('where he stands himself nobody appears', !here && !near); ok('but in the next piece somebody stands', next.length === 1)
  const [p] = next, turn = p && Math.cos(p.turn - w0.turn * RAD); ok('as tall as he is, on his feet, with the face to the wall', p && Math.abs(p.size - q.high / 1.6) < 1e-6 && turn < -.99 && Math.abs(p.at[1] + 2.72) < .1, p && `size ${p.size.toFixed(2)}, ${(p.at[1] + 3.05).toFixed(2)} m from the wall`)
  v.walk(to_(7) + FREE + 12); v.look = v.towards(...NORTH); v.stand(1); ok('and when he looks back he stands there, too', stands_(v, m).length === 1)
  // One cannot walk through him.
  v.walk(to_(7) + FREE + 1.5, -2.75); v.walk(to_(7) + FREE - 1.5, -2.75, { most: 6 }); let least = 9; for (const o of v.people()) least = Math.min(least, Math.hypot(o.at[0] - v.at[0], o.at[1] - v.at[1])); ok('nobody walks through him', v.at[0] + EVERY * rounds() > to_(7) + FREE + .2 || Math.abs(v.at[1] + 2.72) > .3, `he comes as near as ${least.toFixed(2)} m`)
  v.walk(to_(7) + FREE - 2, -1.2); v.walk(to_(9)); v.walk(4); v.end('nobody appears before his eyes')
}
// He waits before the free hook, but he looks along the corridor. As long as he looks there nobody comes, and as soon as he looks at the wall somebody has come.
{ const v = new Visit({ night: 6 }); v.enter(); v.walk(to_(6) + FREE); v.stand(6, SOUTH); const q = mine(v), none = v.people().filter(p => p.at[0] < v.at[0] - 1 && p.at[0] > v.at[0] - 90).length; v.stand(1, WALL); v.stand(1, SOUTH); ok('nobody comes while he looks along the corridor', q && !none && v.people().some(p => Math.abs(p.at[0] - v.at[0] + EVERY) < 1)); v.end('and nobody comes before his eyes') }
// ---- It is remembered for this night, and only for this one. He is there from the first time on.
{ const v = new Visit(), other = new Visit({ night: 1 }); v.enter(); const first = v.people().length, m = stands_(v, -1).length; v.walk(to_(2)); ok('on a later visit he stands there from the first time on', first > 8 && m === 1, `${first} times`); v.end('and nothing changes before his eyes'); const w = new Visit(), [x, z] = to(3, MIDDLE); w.feet.put(x, z, base + FLOOR + .1); w.stand(.5); ok('also if he begins in there', w.S.inside && w.people().length > 8); other.enter(); other.walk(to_(2)); ok('in another night nobody stands there', !other.people().length) }

// ---- By lantern, and in the morning, the corridor has two ends, six satchels and nobody.
for (const [name, how] of [['by lantern', v => { v.lamp.on = true }], ['in the morning', v => { v.hour = 11.5 }]]) {
  const v = new Visit(); how(v); v.enter(); v.walk(to_(2), MIDDLE, { most: 30 }); const south = v.at[0]; v.walk(EVERY * 2, MIDDLE, { most: 40 }); const north = v.at[0], times = new Set([...v.shown()].map(q => q[1].join())); ok(`${name} it has two ends`, !v.moves && south > -END && south < -END + 1 && north < END && north > END - 1, `from ${south.toFixed(1)} to ${north.toFixed(1)}`); ok(`${name} six satchels and nobody`, times.size === 1 && times.has('1,0') && !v.people().length)
}
{ const v = new Visit({ night: 2 }); v.enter(); v.walk(to_(4)); const r = rounds(), was = v.shown(); v.lamp.on = true; v.stand(1); const lit = [...v.shown().values()].every(q => q[0] === 1); v.lamp.on = false; v.stand(1); ok('when the light goes out, everything is there again', lit && r === -4 && rounds() === r && same([...v.shown()], [...was])) }

// ---- Whoever goes out begins anew.
{ const v = new Visit({ night: 3 }); v.enter(); v.walk(to_(5)); const r = rounds(); v.walk(to_(5), .8); v.walk(0, 4); const out = rounds(); v.walk(0, 1.4); v.walk(0); v.walk(to_(1)); ok('whoever goes out begins anew', r === -5 && out === 0 && same(v.past.slice(-2), [5, 1]), `the fifth time, and then the ${v.past.at(-1)}st`) }

// ---- One step more, when he stops, and from where he has come from.
{
  const v = new Visit({ night: 4 }); v.enter(); v.walk(-9); v.heard = []; const t = v.t; v.stand(3); const one = v.heard.slice(), d = one[0] && one[0].at[0] - v.at[0]; v.stand(4, WALL); ok('one step more, and only one', v.heard.length === 1 && one[0].word === 'sole' && one[0].t - t > .3 && one[0].t - t < 1 && Math.abs(d - 2.3) < .3, one[0] && `${(one[0].t - t).toFixed(2)} s later, ${d.toFixed(1)} m behind him`)
  v.heard = []; v.walk(-14.5); const moved = v.moves; const some = v.heard.length; v.look = v.towards(...NORTH); v.stand(3, NORTH); ok('nothing when he is put back, and nothing when he looks there', moved === 1 && !some && !v.heard.length); const l = new Visit({ night: 4 }); l.lamp.on = true; l.enter(); l.walk(-9); l.stand(3); ok('and none by lantern', !l.heard.length)
}

// ---- The walls hold. He pushes against them everywhere, in the dark and by lantern.
{ let far = 0, n = 0; for (const on of [false, true]) { const v = new Visit({ night: 5 }); v.lamp.on = on; v.enter(); for (let u = -19; u <= 19; u += 1.9) for (const w of [-9, 9]) { if (Math.abs(u) < 1.2 && w > 0) continue; v.walk(u, MIDDLE); v.walk(u, w, { most: 2.5 }); const [, b] = v.at; far = Math.max(far, Math.abs(b - MIDDLE)); n++; if (Math.abs(b - MIDDLE) > 1.3 && more) console.log('       out at', v.at.map(q => q.toFixed(2)).join(' ')) } } ok('the walls hold', far < 1.31, `${n} times, at most ${far.toFixed(2)} m from the middle`) }

console.log(failed ? `${failed} things are wrong` : 'all of it is as it should be', `${Math.round(performance.now() - t0)} ms`); process.exit(failed ? 1 : 0)
