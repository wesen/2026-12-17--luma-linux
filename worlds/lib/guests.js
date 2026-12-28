// Whoever plants a tree feeds somebody. Fruit falls from every tree that a visitor has planted (orchard.js), and somebody finds it: he sleeps beside the trunk, gets up, goes around the tree once, from one fruit to the next, eats them, and lies down again. While he sleeps, the next ones fall.
// Nobody has to remember anything for that. The number of the tree says how many there are and where they lie, and the time says how far he has come. So he is still there when somebody comes back after a year, and he is the same for everybody who has the code of this world.
import { part, live, clamp, mix, random } from './core.js'
import { orb, tube, turned, blade } from './shapes.js'
import { times } from './forms.js'
import { weld } from './forge.js'
import { above, bundle, kept, soft, spots, stub } from './findkit.js'
import { around } from './roomkit.js'
import { treeOf } from './orchard.js'
import { watching } from './hideouts.js'
import * as voices from './voices.js'

// #region roundOf
// The round of the one who lives below tree number n: how many fruits there are, where they lie, and at(t), where he is after t seconds and what he does there. It is a list of pieces of time, one after the other, and after the last one it begins again.
const WALKS = .42, EATS = 8, FALL = 2.4
export function roundOf(n) {
  const rng = random('guest ' + n), { wide, high } = treeOf(n), many = 4 + n % 4, start = rng(360), home = { a: start, r: clamp(.34 * wide, .95, 1.6) }
  // Their angles go around the trunk once, so his way does not lead through it.
  const fruits = Array.from({ length: many }, (_, i) => ({ a: start + 360 * (i + 1) / (many + 1) + rng(-13, 13), r: clamp(wide * rng(.3, .62), 1, 2.9), turn: rng(360) })), stops = [home, ...fruits, { a: start + 360, r: home.r }], pieces = []; let t = 0
  const add = (kind, long, more) => { pieces.push({ kind, from: t, long, ...more }); t += long }; add('sleeps', 9 + FALL * many, { i: -1, at: home })
  for (let i = 1; i < stops.length; i++) { const p = stops[i - 1], q = stops[i], far = Math.hypot(q.r - p.r, (q.a - p.a) * Math.PI / 180 * (p.r + q.r) / 2); add('walks', far / WALKS, { i: i - 1, at: p, to: q }); if (i < stops.length - 1) add('eats', EATS, { i: i - 1, at: q }) }
  const lasts = t, spot = ({ a, r }) => around(r, a), at = time => {
    const s = (time % lasts + lasts) % lasts, k = pieces.findLastIndex(q => q.from <= s), { kind, from, long, i, at: p, to } = pieces[k], u = (s - from) / long
    if (kind !== 'walks') { const [x, , z] = spot(p); return { kind, i, u, x, z, turn: kind === 'sleeps' ? p.a + 90 : p.a + 58, s } }
    const place = v => spot({ a: mix(p.a, to.a, v), r: mix(p.r, to.r, soft(0, 1, v)) }), [x, , z] = place(u), [a, , b] = place(Math.min(1, u + .02)), [c, , d] = place(Math.max(0, u - .02)); return { kind, i, u, x, z, turn: Math.atan2(a - c, b - d) * 180 / Math.PI, s }
  }
  // When does somebody arrive at fruit i, and when has it fallen? Both are moments of the round.
  const eaten = i => pieces.find(q => q.kind === 'eats' && q.i === i).from, falls = i => 3 + FALL * i
  return { many, lasts, high, home, fruits: fruits.map((q, i) => ({ at: spot(q), turn: q.turn, eaten: eaten(i), falls: falls(i) })), at }
}
// #endregion

// #region guestsAt
// Rows for foundIn(): one for each planted tree that stands on land. planted: [[number, x, z], …].
export const guestsAt = (planted, { region = () => null, height = () => 1 } = {}) => (planted ?? []).filter(([, x, z]) => height(x, z) > .1).map(([n, x, z], i) => ({ key: 'guest', title: 'guest', at: [x, z], turn: 0, seed: n, room: 3.2, level: 0, region: region(x, z), front: [x, z + 7], nth: i, small: true }))
export const eatsHere = n => { const { many, lasts } = roundOf(n); return `Somebody has planted it, and has fed somebody else with it. ${many} fruits fall down in ${Math.round(lasts / 10) * 10} seconds, and one small animal can live on that.` }
// #endregion

// #region guest
// He is a cousin of those who have the rooms of the finds, and each region has its own color of them.
const COATS = { landing: ['sun', 'stain', 'water'], fen: ['mint', 'deep', 'sun'], forest: ['flower', 'stain', 'mint'], terraces: ['foam', 'wine', 'flower'], throat: ['stone', 'slate', 'red'], hollow: ['haze', 'deep', 'mint'], whorl: ['straw', 'stain', 'water'], yard: ['wood', 'ink', 'mint'], moor: ['foam', 'slate', 'flower'], sands: ['straw', 'stain', 'red'] }
const FRUIT = [['red', 'wine'], ['flower', 'red'], ['sun', 'flower'], ['petal', 'wine'], ['water', 'deep']], FORMS = [
  () => weld(orb({ size: .15, squash: .94, detail: 1 }), tube([[0, .06, 0], [.01, .1, 0]], .008).sides(4).steps(1)), () => weld([turned([[0, -.07], [.05, -.06], [.068, -.02], [.045, .04], [.026, .075], [0, .085]]).sides(10).steps(7), {}], tube([[0, .08, 0], [.015, .115, 0]], .007).sides(4).steps(1)), () => weld(...[[0, 0, 0], [.055, .012, .03], [-.03, .01, .055], [.012, .06, .02]].map(([x, y, z]) => [orb({ size: .082, detail: 1 }), { at: [x, y, z] }]), tube([[.01, .09, .02], [.02, .14, .02]], .006).sides(3).steps(1)),
]
export const guests = { guest: { home: 'moor', most: 500, still: c => {
  const { home, fruits } = roundOf(c.seed), [hx, , hz] = around(home.r, home.a)
  return part('bed').emit(part('leaves').marks('leaf').tint('straw').shade('stain').fade('wood').shape(kept('a bed of leaves', () => bundle(...Array.from({ length: 15 }, (_, i) => { const [x, , z] = around(.08 + .3 * Math.sqrt(i / 15), 137.5 * i); return [blade({ length: .3, width: .13, curl: .35, belly: .5 }).steps(2), { at: [x, .015, z], turn: 137.5 * i + 60, tilt: 82 }] })))), c.on([hx, hz])).emit(part('stone').tint('stain').shade('ink').shape(kept('a small stone', () => orb({ size: .035, squash: .8, detail: 0 }))), c.on(...fruits.flatMap(({ at: [x, , z] }, i) => Array.from({ length: 2 + i % 2 }, (_, k) => [x + .16 * Math.sin(2.4 * k + i), z + .16 * Math.cos(2.4 * k + i), 0, .012]))))
}, moves: c => {
  const round = roundOf(c.seed), { fruits, high, lasts } = round, [tint, shade] = FRUIT[c.seed % FRUIT.length], night = () => { const h = c.hour(); return h !== null && (h > 20.6 || h < 5.8) }
  // Where is fruit i? Up in the tree, on its way down, on the ground, or in somebody's hands.
  const fruit = ({ t, i }) => { const { at: [x, , z], falls, eaten } = fruits[i], y = c.high(x, z) + .1; if (night()) return [[x, y, z], 1]; const { s } = round.at(t); if (s > eaten + EATS) return [[x, y, z], .001]; if (s > eaten) { const u = (s - eaten) / EATS, [a, , b] = [x * .86, 0, z * .86], up = soft(0, .12, u); return [[mix(x, a, up), y + .3 * up, mix(z, b, up)], 1 - .85 * u] } if (s > falls && s < falls + 1.4) { const d = s - falls, top = Math.max(1, .62 * high), hit = Math.sqrt(top / 4.9); return [[x, y + (d < hit ? top - 4.9 * d * d : .16 * Math.max(0, Math.sin(Math.PI * (d - hit) / .32)) * (d < hit + .32 ? 1 : 0)), z], 1] } return [[x, y, z], s < falls ? .001 : 1] }
  void lasts; return part('crop').emit(part('fruit').marks('skin').tint(tint).shade(shade).fade('sun').shape(kept(`fruit ${c.seed % 3}`, FORMS[c.seed % 3])).follow(live(q => fruit(q)[0])).size(live(q => 1.45 * fruit(q)[1])).turn(({ i }) => fruits[i].turn), times(fruits.length))
}, lives: c => {
  const round = roundOf(c.seed), [tint, shade, scarf] = COATS[c.region] ?? COATS.moor, w = watching(4.5, 80), night = () => { const h = c.hour(); return h !== null && (h > 20.6 || h < 5.8) }, is = (q, kind) => above(q, 'kind')?.kind === kind ? 1 : 0
  const feel = q => { w.feel(q); const p = night() ? { ...round.at(0), kind: 'sleeps' } : round.at(q.t), { self, dt } = q; self.x = p.x; self.z = p.z; self.kind = p.kind; const d = ((p.turn - (self.turn ?? p.turn)) % 360 + 540) % 360 - 180; self.turn = (self.turn ?? p.turn) + d * (1 - Math.exp(-5 * dt)) }
  return part('guest').state({ sees: 0, kind: 'sleeps' }).act(feel).emit(part('goes').follow(live(q => { const s = above(q, 'kind') ?? {}, [x, , z] = s.x === undefined ? around(round.home.r, round.home.a) : [s.x, 0, s.z]; return [x, c.high(x, z), z] })).turn(live(q => above(q, 'kind')?.turn ?? 0)).emit(stub({ size: 1.05, tint, shade, scarf, step: q => is(q, 'walks'), look: q => w.look(0)(q) * (1 - is(q, 'sleeps')), nod: q => is(q, 'eats') ? 12 + 7 * Math.sin(6.5 * q.t) : is(q, 'sleeps') ? 46 + 3 * Math.sin(1.1 * q.t) : 3, arms: q => is(q, 'eats') ? 98 + 6 * Math.sin(6.5 * q.t) : 14, lean: q => is(q, 'sleeps') ? 12 : 0 }), once()), once())
}, heard: [[voices.call({ long: .24, says: 'ask' }).far(16), { every: 19 }, [0, .5, 0]]], around: [],
views: { portrait: { from: [2.6, 1.7, 4.8], look: [0, .5, 0], lens: 48 }, close: { from: [1.4, 1.3, 2.9], look: [0, .4, 0], lens: 48 }, far: { from: [6, 2.4, 18], look: [0, 1, 0], lens: 26 } } } }
function once() { return spots([0, 0, 0]) }
// #endregion
