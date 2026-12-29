// Small places in which something is written: the seven pages of the small book (rulebook.js) that lie about in every night. How a scene is written stands in found.js and corner.js.
// Whoever reads one gets { rule, title, text } back from its deed (acts): the page shows it, and the register keeps it.
// A page is alone. It hangs on a nail or lies below a stone, at something that one sees from the way, and around it there is nothing.
import { part, aloft, live } from './core.js'
import { darkOf, fenced, form, guest, inWorld, kept, lit, soft, vapor } from './corner.js'
import { above } from './findkit.js'
import { Draft, turned } from './solids.js'
import { LOOKS, clock, clogs, cup, doll, kettle, lantern, sandals, telephone } from './wares.js'
import { bucket, mask, mirror, radio, suitcase } from './household.js'
import { bookpage, lostproperty, milestone, papertag } from './writings.js'
import { letter } from './lettering.js'
import { hair } from './visage.js'
import { pagesOf } from './rulebook.js'
import { EMPTY, FOUND } from './smallwords.js'
import { redlily } from './lilies.js'
import { Waker } from './wake.js'

const at = (...list) => aloft(list)
// Something that is built from scratch, in the looks of the things (wares.js).
const built = (name, draw) => kept(`nine ${name}`, () => { const h = new Draft(name); draw(h); return h.made(name, LOOKS) })
// A pole that leans, a little thicker below.
const pole = (h, x, z, high, lean, r = .042) => h.pipe('dark', [0, .3, .6, .85, 1].map(t => [x + lean[0] * t * high, high * t - .1 * (1 - t), z + lean[1] * t * high]), [1.15, 1.05, 1, .94, .86].map(k => k * r), 7)

// #region pages
// still: what the page hangs on or lies on. page: where it is, turn: how it lies. Whoever makes another place for a page adds a line here, and finds.js a row.
const PLACES = [
  // A post of a fence that is no longer there.
  { still: () => built('page post', h => { pole(h, 0, 0, 1.42, [.05, .02]); pole(h, .06, -2.3, .8, [-.09, .12], .036) }), page: [.045, 1.32, .075], turn: 4 },
  // A flat stone, and a small one on the page.
  { still: () => built('page stone', h => turned(h, 'clay', [[-.12, .40], [.10, .44], [.21, .40], [.25, .30], [.26, .12], [.26, 0]], { sides: 11 })), page: [.03, .263, .05], lies: true },
  // The stump of a tree, with one ring more than one counts.
  { still: () => built('page stump', h => { turned(h, 'dark', [[-.1, .52], [0, .44], [.18, .36], [.47, .34], [.48, .33]], { sides: 13 }); h.disc('paper', [0, .482, 0], [0, 1, 0], .325, 26); for (const r of [.06, .12, .19, .25, .30]) h.lathe('ink', [.012, .4826, -.01], [0, 1, 0], [[0, r], [.0006, r + .004]], 26) }), page: [-.02, .485, .02], lies: true },
  // A door post. It has kept its hinge.
  { still: () => built('page doorpost', h => h.at({ roll: 1.6 }, () => { h.box('dark', [-.055, -.1, -.055], [.055, 1.96, .055]); h.box('dark', [.055, 1.80, -.05], [.62, 1.91, .05]); h.box('iron', [.055, .92, .02], [.10, 1.04, .036]); h.pipe('iron', [[.105, .90, .028], [.105, 1.06, .028]], .010, 6) })), page: [-.01, 1.38, .062] },
  // A low table without a house. A cup stands on the page.
  { still: () => built('page table', h => { h.box('dark', [-.45, .26, -.28], [.45, .295, .28]); for (const x of [-.38, .38]) for (const z of [-.21, .21]) h.beam('dark', [x, 0, z], [x, .26, z], .045) }).emit(cup(), at([-.05, .297, -.055])), page: [0, .297, .05], lies: true },
  // The back of a milestone.
  { still: () => part('page milestone').emit(milestone({ seed: 4 }), at([0, 0, -.12, 180])), page: [.02, .66, .018] },
  // A dark stone. It is the only one.
  { still: () => built('page dark stone', h => turned(h, 'lacquer', [[-.1, .30], [.06, .34], [.16, .30], [.21, .19], [.22, 0]], { sides: 10 })), page: [.02, .222, .02], lies: true },
]
// Where a row of red lilies stands, there was a way. It ends at the page.
const ROW = [[.35, 2.1], [-.2, 3.0], [.3, 4.1], [-.1, 5.3], [.4, 6.8], [0, 8.5]], RED = ['hollow', 'moor', 'sands']
export const written = Object.fromEntries(PLACES.map(({ still, page: [x, y, z], turn = 0, lies = false }, i) => {
  const mine = night => pagesOf(night ?? 1)[i] ?? null
  return [`page${i + 1}`, {
    most: 700, still, solid: [[0, 0, .35, y > 1 ? 1.9 : y]], around: c => RED.includes(c.region) ? [[redlily(), { as: 'herb', stands: ROW.map(([a, b], k) => [a, null, b, 71 * k + c.seed, .85 + .07 * (k * 3 % 5)]) }]] : [],
    near: c => { const p = mine(c.floorNo); return p && part('page').emit(bookpage({ n: p.n, lies, tired: .4 }), at([x, y, z, turn])) },
    acts: [{ at: [x, y, z + .3], words: 'Read', does: (now, p, world) => { const r = mine(world?.seed); now.read = true; return r && { rule: r.n, title: `Page ${r.n}`, text: r.text } } }],
    views: { portrait: { from: [1.1, 1.6, 3.4], look: [0, y * .8, 0], lens: 42 }, close: { from: [x + .05, y + (lies ? .55 : .05), z + (lies ? .35 : .5)], look: [x, y, z], lens: 46 } },
  }]
}))
// #endregion

// ---------------------------------------------------------------- lost property

// #region lost
// A shed behind the waiting room, open in front. Eleven things on three shelves, each with a tag that says where it was found. One place is empty, and its tag has the number of this night.
// By lantern they stand as somebody has put them. Without it all of them have turned to whoever is there. And as soon as nobody looks, something lies in the empty place.
{ const X = [-1.30, -.44, .44, 1.30], Y = [.44, 1.02, 1.60], Z = -1.08, FREE = [2, 1]
  // [thing, column, shelf, how it was put down, size]
  const THINGS = [[() => suitcase({ wide: .56 }), 0, 0, 8], [() => bucket({ seed: 3 }), 1, 0, -20], [() => radio(), 2, 0, 14], [() => sandals({ seed: 2 }), 3, 0, 3], [() => clock(), 0, 1, -6, .84], [() => doll({ high: .34 }), 1, 1, 160], [() => kettle(), 3, 1, 40, 1.15], [() => lantern({ high: .34, wide: .24 }), 0, 2, 0], [() => mask({ high: .26 }), 1, 2, 180], [() => mirror(), 2, 2, 24], [() => telephone(), 3, 2, -14]]
  const hut = () => built('lost hut', h => {
    h.box('dark', [-2.0, -.12, -1.4], [2.0, .02, .62]); h.box('white', [-1.96, .02, -1.40], [1.96, 2.32, -1.34]); for (const s of [-1, 1]) h.box('white', [s * 1.96 - .03, .02, -1.38], [s * 1.96 + .03, 2.36, .52]); h.box('white', [-1.96, .02, .46], [-1.16, 2.36, .52])
    for (const x of [-1.96, -1.16, 1.96]) h.box('dark', [x - .05, 0, .44], [x + .05, 2.42, .54]); for (const y of Y) { h.box('dark', [-1.93, y - .035, -1.34], [1.93, y, -.86]) } for (const x of [-.87, 0, .87]) h.box('dark', [x - .018, .02, -1.33], [x + .018, 2.16, -.88])
    const P = (x, z) => 2.45 + .035 * z - .025 * Math.cos(1.5 * x); for (let i = 0; i < 8; i++) for (const [k, d] of [['black', 0], ['black', -.09]]) { const a = -2.5 + 5 * i / 8, b = a + 5 / 8, q = [[a, P(a, 1.2) + d, 1.2], [b, P(b, 1.2) + d, 1.2], [b, P(b, -1.7) + d, -1.7], [a, P(a, -1.7) + d, -1.7]]; h.quad(k, ...d ? q.reverse() : q) } h.box('black', [-2.5, P(0, 1.2) - .11, 1.17], [2.5, P(0, 1.2) + .01, 1.21])
  })
  const TAG = [.03, -.86], tags = night => { let i = 0; const out = []; for (let j = 0; j < 3; j++) for (let k = 0; k < 4; k++) { const free = k === FREE[0] && j === FREE[1]; out.push([free ? EMPTY(night) : FOUND[i++ % FOUND.length], X[k] + TAG[0], Y[j] - .012, TAG[1], free]) } return out }
  written.lost = { most: 1500, room: 3, high: 2.8, solid: [...fenced([-1.95, -1.4], [1.95, -1.4], .32, 2.4), ...fenced([-1.95, -1.3], [-1.95, .5], .22, 2.4), ...fenced([1.95, -1.3], [1.95, .5], .22, 2.4), ...fenced([-1.9, .5], [-1.2, .5], .2, 2.4)], around: [], still: () => hut().emit(lostproperty(), at([-1.56, 1.62, .522])),
    near: c => { let g = part('tags'); for (const [text, x, y, z, free] of tags(c.floorNo ?? 1)) g = g.emit(papertag({ text, seed: Math.round(10 * x + 7 * y) }), at([x, y, z, 0, free ? 1.25 : 1])); return g },
    moves: c => { const w = new Waker({ luck: 0, slow: 1.1 }), empty = [X[FREE[0]], Y[FREE[1]], Z]
      const feel = q => { const { self, dt } = q, g = guest(q, 9); if (g) { self.x = g[0]; self.z = g[1] } self.s = w.step(dt, lit(c, [0, 1.2, -.9]), 1); const seen = darkOf(c).seen?.(...inWorld(c, empty), .3) ?? 0; if (seen > 0 || !g) self.away = 0; else self.away = (self.away ?? 0) + dt; if (self.away > .7 && self.s > .5) self.in = 1 }
      let g = part('things').state({ s: 0, x: 0, z: 3, in: 0 }).act(feel)
      for (const [make, k, j, turn, size = 1] of THINGS) { const x = X[k], y = Y[j], to = live(q => { const o = above(q, 'in') ?? {}, face = Math.atan2((o.x ?? 0) - x, (o.z ?? 3) - Z) * 180 / Math.PI, d = ((face - turn) % 360 + 540) % 360 - 180; return turn + d * soft(0, 1, o.s ?? 0) }); g = g.emit(part('put').turn(to).emit(make(), at([0, 0, 0, 0, size])), at([x, y, Z])) }
      return g.emit(part('handed in').size(live(q => above(q, 'in')?.in ? 1 : .001)).emit(clogs({ seed: 5 }), at([0, 0, 0, 180])), at(empty)) },
    views: { portrait: { from: [1.3, 1.6, 4.4], look: [0, 1.15, -.6], lens: 48 }, close: { from: [.5, 1.5, .7], look: [.44, 1.0, -1], lens: 56 } } } }
// #endregion

// ---------------------------------------------------------------- ninety-nine drawers

// #region drawers
// A black chest with ninety-nine drawers, each with a number and some with a word. Six of them can be opened. The last one has no end: in the dark it comes out by itself, a finger's width a second, and it has done so for a long time.
{ const N = 11, M = 9, W = .275, H = .168, X0 = -N * W / 2, Y0 = .24, D = .46, at_ = n => { const i = (n - 1) % N, j = M - 1 - Math.floor((n - 1) / N); return [X0 + (i + .5) * W, Y0 + (j + .5) * H] }
  // number: [what stands on it, what is in it]
  const WORDS = { 3: 'left gloves', 8: 'keys, no doors', 14: 'one sock', 20: 'last year', 25: 'string, used', 31: 'lids', 38: 'rain, 1 cup', 42: 'corners', 47: 'hair, not ours', 50: 'echo, shut quickly', 54: 'smoke', 57: 'not for later', 61: 'empty (heavy)', 66: 'for later', 72: 'doors, no keys', 79: 'the other half', 86: 'handles', 93: 'do not mix', 98: 'the rest', 99: 'the rest of it' }, OPENS = { 38: 'rain', 47: 'hair', 50: 'echo', 54: 'smoke', 61: 'empty' }, LONG = 5.2
  const label = (h, n, x, y, z) => { h.box('dark', [x - .062, y + .004, z], [x + .062, y + .062, z + .003]); h.box('white', [x - .058, y + .008, z], [x + .058, y + .058, z + .0045]); const t = WORDS[n]; letter(h, 'ink', String(n), { at: [x, y + (t ? .043 : .033), z + .0055], high: t ? .017 : .026 }); if (t) letter(h, 'ink', t, { at: [x, y + .020, z + .0055], high: Math.min(.0115, .11 / (t.length * .062) * .1), gap: .8 }) }
  const knob = (h, x, y, z) => { h.pipe('iron', [[x - .022, y - .014, z], [x - .022, y - .040, z + .010], [x, y - .050, z + .013], [x + .022, y - .040, z + .010], [x + .022, y - .014, z]], .0034, 5); for (const s of [-1, 1]) h.lathe('iron', [x + s * .022, y - .013, z], [0, 0, 1], [[0, .007], [.004, .005], [.006, 0]], 7) }
  const front = (h, n, x, y, z) => { h.box('lacquer', [x - W / 2 + .007, y - H / 2 + .007, z - .02], [x + W / 2 - .007, y + H / 2 - .007, z]); label(h, n, x, y, z); knob(h, x, y, z) }
  const chest = () => built('drawers chest', h => {
    const w = N * W / 2, y1 = Y0 + M * H; for (const [a, b] of [[[-w - .05, .06, -D], [-w, y1 + .02, .012]], [[w, .06, -D], [w + .05, y1 + .02, .012]], [[-w - .09, y1 + .02, -D - .02], [w + .09, y1 + .085, .05]], [[-w - .07, .06, -D], [w + .07, Y0, .03]], [[-w, Y0, -D], [w, y1 + .02, -D + .02]]]) h.box('black', a, b); for (const s of [-1, 1]) for (const z of [-D + .06, -.03]) h.box('black', [s * (w - .04) - .05, -.05, z - .05], [s * (w - .04) + .05, .08, z + .05])
    for (let n = 1; n <= N * M; n++) { const [x, y] = at_(n); if (OPENS[n] || n === 99) h.quad('hole', [x - W / 2, y - H / 2, -.03], [x + W / 2, y - H / 2, -.03], [x + W / 2, y + H / 2, -.03], [x - W / 2, y + H / 2, -.03]); else front(h, n, x, y, 0) }
  })
  // A drawer of its own: closed at the front and open above. deep: how far it goes back.
  const tray = (n, deep) => built(`drawer ${n}`, h => { const w = W / 2 - .012, y = -H / 2 + .014; front(h, n, 0, 0, 0); h.box('white', [-w, y, -deep], [w, y + .006, -.02]); for (const s of [-1, 1]) h.box('white', [s * w - .004, y, -deep], [s * w + .004, H / 2 - .028, -.02]); h.quad('black', [-w, y + .007, -.022], [w, y + .007, -.022], [w, y + .007, -deep], [-w, y + .007, -deep]) }), open = (q, n) => soft(0, 1, above(q, 'opened')?.opened[n] ?? 0)
  const INSIDE = {
    rain: n => part('rain in it').shape(form('drop in a drawer', h => h.quad('ink', [-.0012, 0, 0], [.0012, 0, 0], [.0012, .035, 0], [-.0012, .035, 0]))).marks('plain').tint('ink').shade('ink').tone('bare').size(live(q => open(q, n) > .8 ? 1 : .001)).lift(live(q => .20 * (1 - (1.6 * q.t + .618 * q.i) % 1))),
    hair: n => part('hair in it').size(live(q => [1, .02 + .98 * open(q, n), 1])).emit(hair({ from: [[-.10, 0, -.03], [.10, 0, -.03]], out: [0, .35, 1], long: .95, thick: 60, wide: .03, wet: .8, seed: 4 }), at([0, 0, 0])),
    smoke: n => vapor({ n: 4, high: .5, wide: .03 }).size(live(q => .001 + open(q, n))),
  }
  written.drawers = { most: 5200, room: 3.4, high: 2.2, solid: [...fenced([-1.5, -.2], [1.5, -.2], .3, 1.9)], around: [], still: () => chest(),
    moves: c => {
      const w = new Waker({ luck: 0, slow: .8 }), numbers = Object.keys(OPENS).map(Number), now = c.now, feel = ({ self, dt, t, send }) => { self.s = w.step(dt, lit(c, [1.3, .4, 1]), 1); for (const n of numbers) { const goal = now.open === n ? 1 : 0, was = self.opened[n]; self.opened[n] = was < goal ? Math.min(1, was + dt / .7) : Math.max(0, was - dt / .4) } self.out = Math.min(LONG, (self.out ?? .3) + (self.s > .5 ? .018 * dt : 0) + (now.pull ? .9 * dt * (now.pull > t ? 1 : 0) : 0)); if (now.pulled) { now.pulled = false; now.pull = t + .8; send('pull') } }
      let g = part('six drawers').state({ s: 0, out: .3, opened: Object.fromEntries(numbers.map(n => [n, 0])) }).act(feel)
      for (const n of numbers) { const [x, y] = at_(n), inside = INSIDE[OPENS[n]]; let d = part('drawer').push(live(q => .30 * open(q, n))).emit(tray(n, .40), at([0, 0, 0])); if (inside) d = d.emit(inside(n), OPENS[n] === 'rain' ? aloft(Array.from({ length: 14 }, (_, i) => [-.10 + .20 * ((i * .7548) % 1), -.06, -.05 - .22 * ((i * .5698) % 1)])) : at([0, -.05, OPENS[n] === 'smoke' ? -.16 : -.04])); g = g.emit(d, at([x, y, 0])) }
      const [x, y] = at_(99), out = q => above(q, 'out')?.out ?? .3; return g.emit(part('the last one').emit(part('its front').push(live(out)).emit(built('drawer 99', h => front(h, 99, 0, 0, 0)), at([0, 0, 0])), at([0, 0, 0])).emit(part('its length').size(live(q => [1, 1, out(q)])).emit(built('drawer without an end', h => { const w = W / 2 - .012, b = -H / 2 + .014; h.box('white', [-w, b, 0], [w, b + .006, 1]); for (const s of [-1, 1]) h.box('white', [s * w - .004, b, 0], [s * w + .004, H / 2 - .028, 1]); h.quad('black', [-w, b + .007, 1], [w, b + .007, 1], [w, b + .007, 0], [-w, b + .007, 0]) }), at([0, 0, 0])), at([0, 0, 0])), at([x, y, 0]))
    },
    acts: [...Object.keys(OPENS).map(Number).flatMap(n => { const [x, y] = at_(n), at = [x, y, .35]; return [{ at, words: `Open ${n}`, when: now => now.open !== n, does: now => { now.open = n } }, { at, words: `Close ${n}`, when: now => now.open === n, does: now => { now.open = null } }] }), { at: [at_(99)[0], .8, .6], words: 'Pull', does: now => { now.pulled = true } }],
    views: { portrait: { from: [1.4, 1.6, 4.2], look: [0, .95, 0], lens: 48 }, close: { from: [.2, 1.5, .8], look: [.1, 1.1, 0], lens: 50 } } } }
// #endregion
