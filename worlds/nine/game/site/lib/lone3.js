// Small places in the valley, those with something to read or to work: a lesson, the dry desk, the pillar box, the card theater, the string, the long seam, the seesaw. The others stand in lone.js (E) and written9.js.
// What they are has been thought up by E (small.md), their words are in smallwords.js. How a scene is written stands in found.js and corner.js: the middle is 0, 0, one comes from +z.
// Every one is one thing and one wrong detail, alone. In the light of the lantern it is a thing.
import { part, aloft, live, random } from './core.js'
import { darkOf, guest, hold, inWorld, kept, lampOn, lit, slowly, soft } from './corner.js'
import { above } from './findkit.js'
import { Draft, turned } from './solids.js'
import { LOOKS, clock, doll, kettle, ware } from './wares.js'
import { bicycle, broom, bucket, desk, radio, sewing } from './household.js'
import { eyed, handed, toothed } from './wrongs.js'
import { limb } from './figure.js'
import { letter } from './lettering.js'
import { chalkboard } from './writings.js'
import { DOING, HIDDEN, LESSON, LETTERS, SMALL } from './smallwords.js'
import { Waker, writes } from './wake.js'

const at = (...list) => aloft(list), HERE = at([0, 0, 0]), sin = Math.sin, PI = Math.PI
const built = (name, draw) => kept(`nine ${name}`, () => { const h = new Draft(name); draw(h); return h.made(name, LOOKS) })
const said = (c, key, p, how) => writes(darkOf(c), key, inWorld(c, p), how), seen = (c, p, r = .3) => darkOf(c).seen?.(...inWorld(c, p), r) ?? 0, turnTo = (from, to, t) => from + (((to - from) % 360 + 540) % 360 - 180) * t
export const lone3 = {}

// #region lesson
// A class without a school. Things sit at five desks and look at the board. As soon as nobody looks they have turned round. They blink all at once, because that is what they have learned today. While somebody looks, nobody moves: that is the last line on the board.
{ const SEATS = [[-1.55, 0], [0, 0], [1.55, 0], [-1.55, 1.65], [1.55, 1.65]], PUPILS = [[() => kettle(), 1.75, 0], [() => clock(), .9, .0], [() => bucket({ seed: 5 }), 1.05, 0], [() => doll({ high: .5, seed: 3 }), 1, 0], [() => radio({ seed: 2 }), 1.1, 0]], Z = -2.5
  const board = () => part('board of the lesson').emit(chalkboard({ first: '', second: '', wide: 2.5, tired: 0 }), at([0, .82, Z])).emit(built('lesson board', h => { for (const s of [-1, 1]) h.box('dark', [s * 1.02 - .04, -.1, Z - .06], [s * 1.02 + .04, 2.02, Z - .005]); LESSON.forEach((t, i) => letter(h, 'chalk', t, { at: [-.02 + .03 * (i % 2), .82 + .96 - .235 * i, Z + .032], high: .082, wide: 2.3 })); h.quad('chalk', [-.92, 1.012, Z + .032], [.90, 1.020, Z + .032], [.90, 1.032, Z + .032], [-.92, 1.022, Z + .032]) }), HERE)
  lone3.lesson = { most: 5200, room: 4, high: 2.2, solid: [...SEATS.map(([x, z]) => [x, z + .1, .45, .8]), [-1, Z, .3, 2], [0, Z, .3, 2], [1, Z, .3, 2]], around: [], still: () => SEATS.reduce((g, [x, z], i) => g.emit(desk({ seed: i + 1 }), at([x, 0, z])), part('class').emit(board(), HERE)).emit(desk({ seed: 9 }), at([0, 0, 1.65])),
    moves: c => {
      const w = new Waker({ luck: 0, slow: .9 }), mood = { awake: 0, open: 1 }, how = { strength: () => mood.awake, open: () => mood.open, seed: 2 }
      const feel = q => { const { self, dt, t } = q, g = guest(q, 14); if (g) { self.x = g[0]; self.z = g[1] } mood.awake = w.step(dt, Math.max(lit(c, [0, .8, .6]), lit(c, [0, .8, 2])), 1); const looked = seen(c, [0, .8, .5], 1.6) > .3; slowly(self, 'away', !looked, dt, .6, .05); if (mood.awake < .3) self.to = Math.max(0, self.to - dt * 2); else if (self.away >= 1) self.to = 1
        const u = t % 4.3, shut = u < .22 ? sin(PI * u / .22) : 0; mood.open = looked && g?.[2] < 6 ? 1.08 : 1 - shut; const k = Math.floor(t / 4.3); if (k !== self.blinks) { self.blinks = k; if (mood.awake > .8 && self.to > .5 && !(looked && g?.[2] < 6) && k % 3 === 0) said(c, 'open', [0, 1.2, .5], { loud: .3 }) } }
      let g = part('pupils').state({ x: 0, z: 5, to: 0, away: 0 }).act(feel)
      SEATS.forEach(([x, z], i) => { const [make, size] = PUPILS[i], Z1 = z + .52, late = .12 * i; g = g.emit(part('pupil').turn(live(q => { const s = above(q, 'to') ?? {}; return turnTo(180, Math.atan2((s.x ?? 0) - x, (s.z ?? 5) - Z1) * 180 / PI, soft(late, 1, s.to ?? 0)) })).emit(eyed(make(), { ...how, many: 2, seed: i + 1 }), at([0, 0, 0, 0, size])), at([x, .378, Z1])) })
      return g.emit(handed(broom({ high: 1.3 }), { strength: () => mood.awake, many: 1, where: s => s.named('top') }), at([1.62, 0, Z + .5, -30]))
    },
    acts: [{ at: [0, .6, 2.3], words: 'Sit down', when: now => !now.sat, does: now => { now.sat = true; return { title: HIDDEN.lesson.title, text: 'Now they are complete.' } } }],
    views: { portrait: { from: [2.2, 1.7, 6.2], look: [0, .9, -.6], lens: 50 }, close: { from: [0, 1.5, 3.2], look: [0, 1.1, -2], lens: 56 } } } }
// #endregion

// #region desk
// A school desk that is dry in the rain. A book lies on it, and its last line says what one is doing just now. In the dark one sees who writes: a hand, and a sleeve that ends after a while.
{ const Y = .664, KEYS = Object.keys(DOING), LINE = [.082, Y + .009, .062]
  const book = () => built('dry book', h => { for (const s of [-1, 1]) { const N = 5, bow = u => .012 * sin(PI * Math.min(1, u * 1.15)) ** .8, X = u => s * (.004 + .150 * u); for (let i = 0; i < N; i++) { const [a, b] = [i / N, (i + 1) / N], q = [[X(a), Y + bow(a), .13], [X(b), Y + bow(b), .13], [X(b), Y + bow(b), -.09], [X(a), Y + bow(a), -.09]]; h.quad('paper', ...s > 0 ? q : q.reverse()) } h.box('dark', [Math.min(s * .002, s * .160), Y - .004, -.095], [Math.max(s * .002, s * .160), Y + .001, .135])
      const rng = random('dry book' + s); for (let j = 0; j < (s > 0 ? 6 : 11); j++) { let u = .10; const z = -.070 + .0165 * j; while (u < .86) { const l = rng(.05, .16), e = Math.min(.9, u + l); h.quad('ink', [X(s > 0 ? u : e), Y + bow((u + e) / 2) + .0022, z + .0045], [X(s > 0 ? e : u), Y + bow((u + e) / 2) + .0022, z + .0045], [X(s > 0 ? e : u), Y + bow((u + e) / 2) + .0022, z], [X(s > 0 ? u : e), Y + bow((u + e) / 2) + .0022, z]); u = e + .035 } } } })
  const line = key => built(`dry line ${key}`, h => h.at({ at: LINE, tilt: -90 }, () => letter(h, 'ink', DOING[key], { high: .0088, wide: .118, leading: 1.6 })))
  lone3.desk = { most: 1700, room: 1.8, high: 1.1, solid: [[0, 0, .34, .8], [0, .5, .22, .8]], around: [], still: () => part('dry desk').emit(desk({ high: .66, seed: 4 }), HERE).emit(book(), HERE),
    moves: c => {
      const w = new Waker({ luck: 0, slow: 1.4 }), now = c.now, feel = q => {
        const { self, dt, t } = q, g = guest(q, 22), on = !!lampOn(c); self.s = w.step(dt, lit(c, [0, .8, 0]), 1); if (!g) return
        const v = self.last ? Math.hypot(g[0] - self.last[0], g[1] - self.last[1]) / Math.max(dt, 1e-3) : 0; self.last = [g[0], g[1]]; self.v = (self.v ?? 0) + (v - (self.v ?? 0)) * Math.min(1, 6 * dt); const looks = seen(c, [0, .7, 0], .4) > 0; self.gone = looks ? self.gone ?? 0 : (self.gone ?? 0) + dt
        if (on !== self.on) { if (self.on !== undefined) { self.say = on ? 'lights' : 'darkens'; self.until = t + 2.8 } self.on = on } else if (looks && self.gone > 1.2) { self.say = 'turns'; self.until = t + 3.2 } if (looks) self.gone = 0
        const usual = self.v > 3.4 ? 'runs' : self.v > .45 ? 'walks' : g[2] < 1.5 ? 'reads' : 'stands', next = t < (self.until ?? 0) ? self.say : usual; if (next !== self.key && t - (self.wrote ?? -9) > .7) { self.key = next; self.wrote = t } now.doing = self.key
      }
      let g = part('who writes').state({ s: 0, key: 'stands', wrote: -9 }).act(feel); for (const key of KEYS) g = g.emit(part('last line').size(live(q => above(q, 'key')?.key === key ? 1 : .001)).emit(line(key), HERE), HERE)
      const pen = q => { const o = above(q, 'key') ?? {}; return hold((q.t - (o.wrote ?? -9)) / 1.1) }          // while it writes it goes along the line, then it waits
      return g.emit(part('hand').size(live(q => .001 + soft(.1, .9, above(q, 'key')?.s ?? 0))).push(live(q => .006 * sin(31 * q.t) * (pen(q) < 1 ? 1 : 0))).emit(limb([[.62, 1.10, .16], [.40, .82, .16], [.205, Y + .055, .075]], { wear: 'uniform', side: -1, hand: { curl: .62, points: [-.86, -.32, -.12], back: [-.15, .9, .2] }, seed: 3 }), HERE).emit(built('pen', h => { h.pipe('lacquer', [[.108, Y + .013, .066], [.150, Y + .115, .096]], .0036, 6); h.pipe('iron', [[.104, Y + .004, .063], [.109, Y + .015, .0665]], [.0006, .003], 5) }), HERE), HERE)
    },
    acts: [{ at: [0, .75, .5], words: 'Read', does: now => ({ title: 'The last line', text: DOING[now.doing] ?? DOING.reads }) }],
    views: { portrait: { from: [1.5, 1.55, 2.6], look: [.05, .55, 0], lens: 44 }, close: { from: [.05, 1.18, .62], look: [.05, .66, .02], lens: 48 } } } }
// #endregion

// #region post
// A pillar box, red, and nothing else in the whole field has a color. Its slot is wet. Whoever posts something gets an answer, and it is for tomorrow.
export const pillarbox = ware('pillarbox', 'A pillar box. The last collection is at ten past two.', { high: [1.34, .8, 2, .02] }, 1.2, (h, { high: H }) => {
  const k = H / 1.34, r = .185 * k; turned(h, 'lacquer', [[-.05, r * 1.16], [.13 * k, r * 1.16], [.15 * k, r * 1.05], [.15 * k, 0]], { sides: 22 }); turned(h, 'red', [[.13 * k, r], [1.10 * k, r]], { sides: 26 }); turned(h, 'red', [[1.10 * k, r], [1.105 * k, r * 1.22], [1.15 * k, r * 1.24], [1.22 * k, r * 1.02], [1.29 * k, r * .52], [1.33 * k, r * .1], [1.33 * k, 0]], { sides: 26 }); for (const y of [.17, 1.075]) turned(h, 'red', [[y * k, r], [(y + .006) * k, r * 1.06], [(y + .022) * k, r * 1.06], [(y + .028) * k, r]], { sides: 26 })
  const F = (x, y, out = 0) => [(r + out) * sin(x / r), y * k, (r + out) * Math.cos(x / r)], wrap = (kind, x0, x1, y0, y1, out, n = 5) => { for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; h.quad(kind, F(a, y0, out), F(b, y0, out), F(b, y1, out), F(a, y1, out)) } }
  wrap('hole', -.088, .088, .965, .995, .0015); wrap('red', -.10, .10, .998, 1.018, .016); wrap('ink', -.10, .10, .9955, .9985, .016)
  wrap('white', -.075, .075, .665, .80, .002); for (const [t, y, high] of [['Last collection', .765, .013], ['26:10', .708, .034]]) letter(h, 'ink', t, { at: [0, y * k, r + .0032], high: high * k, round: r + .0032 }); wrap('ink', -.095, -.091, .30, .60, .002, 1); wrap('ink', .091, .095, .30, .60, .002, 1); wrap('ink', -.095, .095, .597, .60, .002); wrap('ink', -.095, .095, .30, .303, .002); wrap('hole', -.070, .070, .375, .40, .0022)
  for (const [x, l, w] of [[-.062, .10, .005], [-.018, .21, .007], [.031, .07, .004], [.056, .26, .006]]) wrap('ink', x - w / 2, x + w / 2, .963 - l, .965, .0018, 1)
  const L = (y, n = 9) => Array.from({ length: n }, (_, i) => F(-.082 + .164 * i / (n - 1), y, .004)); h.edge('slot', L(.996), [0, -1, .1], { mouth: true, face: [0, 0, 1] }).edge('slot below', L(.964), [0, 1, .1], { mouth: true, face: [0, 0, 1] }).gap('slot', L(.98), [0, -.3, 1], { hair: true }).gap('flap', [F(-.06, .388, .003), F(.06, .388, .003)], [0, -.4, 1]).flat('body', F(0, .50), [0, 0, 1], .2 * k, .2 * k).flat('cap', [0, 1.26 * k, .10 * k], [0, .8, .6], .16 * k, .1 * k).seam('collar', [0, 1.09 * k, 0], [0, 1, 0]).end('foot', [0, 0, 0], [0, -1, 0], r).end('top', [0, H, 0], [0, 1, 0], .03).limb('body', [0, .3 * k, 0], [0, .6 * k, 0])
})
{ const letterOf = () => built('a letter', h => { h.box('paper', [-.056, -.003, -.10], [.056, .003, .10]); h.quad('ink', [-.05, .0036, .09], [.05, .0036, .09], [.05, .0036, .0885], [-.05, .0036, .0885]); h.quad('red', [.026, .0038, -.062], [.047, .0038, -.062], [.047, .0038, -.088], [.026, .0038, -.088]) })
  lone3.post = { most: 900, room: 1.6, high: 1.5, solid: [[0, 0, .3, 1.3]], around: [], still: () => built('ground of the box', h => h.disc('dark', [0, .006, 0], [0, 1, 0], .34, 18)),
    moves: c => {
      const w = new Waker({ luck: 0, slow: 1.8 }), now = c.now, mood = { s: 0 }, feel = ({ self, dt, t }) => { mood.s = w.step(dt, lit(c, [0, 1, .2]), 1); if (now.posted) { now.posted = false; self.due = t + 2.4; said(c, 'hinge', [0, 1, .3], { loud: .3 }) } if (self.due && t > self.due) { self.due = null; now.waits = true; now.n = (now.n ?? c.seed) + 1 } self.out = hold(self.out + dt * (now.waits ? 1.4 : -4)) }
      return part('box').state({ out: 0 }).act(feel).emit(toothed(pillarbox({ seed: 2 }), { strength: () => mood.s, where: s => [...s.named('slot').filter(p => p.kind === 'edge'), ...s.named('slot below')], worn: 0 }), HERE).emit(part('letter').push(live(q => -.10 + .17 * soft(0, 1, above(q, 'out')?.out ?? 0))).emit(letterOf(), at([0, .388, .185 - .07])), HERE)
    },
    acts: [{ at: [0, 1, .5], words: 'Post something', when: now => !now.waits, does: now => { now.posted = true } }, { at: [0, .5, .5], words: 'Take the letter', when: now => !!now.waits, does: now => { now.waits = false; return { title: 'For tomorrow', text: LETTERS[(now.n ?? 0) % LETTERS.length] } } }],
    views: { portrait: { from: [.9, 1.5, 3.2], look: [0, .72, 0], lens: 36 }, close: { from: [.12, 1.25, .95], look: [0, .9, .1], lens: 44 } } } }
// #endregion

// #region cards
// A bicycle with a small theater for pictures on card. Every card is a place where one has been tonight. The last but one shows somebody who stands before a bicycle, and the last one shows the same from nearer.
{ const W = .42, H = .30, ON = [-.57, .80, .03], P = (h, kind, pts, z = .002) => { for (let i = 2; i < pts.length; i++) h.tri(kind, [(pts[0][0] - .5) * W, pts[0][1] * H, z], [(pts[i - 1][0] - .5) * W, pts[i - 1][1] * H, z], [(pts[i][0] - .5) * W, pts[i][1] * H, z]) }, R = (h, kind, x0, y0, x1, y1, z) => P(h, kind, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z)
  // Somebody from behind. x, y: where the feet are, s: how high, as a share of the card.
  const back = (h, x, y, s, z = .004) => { const low = Math.max(0, y); P(h, 'ink', [[x - .13 * s, low], [x + .13 * s, low], [x + .15 * s, y + .62 * s], [x + .10 * s, y + .80 * s], [x - .10 * s, y + .80 * s], [x - .15 * s, y + .62 * s]], z); P(h, 'ink', Array.from({ length: 10 }, (_, i) => [x + .075 * s * Math.cos(i / 10 * 2 * PI), y + .90 * s + .10 * s * sin(i / 10 * 2 * PI)]), z) }
  const booth = (h, x, y, s, z = .005) => { R(h, 'ink', x - .20 * s, y + .30 * s, x + .20 * s, y + .62 * s, z); R(h, 'paper', x - .16 * s, y + .34 * s, x + .16 * s, y + .58 * s, z + .001); for (const q of [-.22, .24]) for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, b = (i + 1) / 10 * 2 * PI, c = [x + q * s, y + .13 * s]; P(h, 'ink', [[c[0] + .09 * s * Math.cos(a), c[1] + .125 * s * sin(a)], [c[0] + .09 * s * Math.cos(b), c[1] + .125 * s * sin(b)], [c[0] + .075 * s * Math.cos(b), c[1] + .104 * s * sin(b)], [c[0] + .075 * s * Math.cos(a), c[1] + .104 * s * sin(a)]], z) } P(h, 'ink', [[x - .22 * s, y + .12 * s], [x + .24 * s, y + .12 * s], [x + .24 * s, y + .145 * s], [x - .22 * s, y + .145 * s]], z) }
  const DRAWN = [
    h => { R(h, 'ink', 0, 0, 1, .30); R(h, 'ink', .10, .30, .13, .86); R(h, 'ink', .52, .30, .55, .86); R(h, 'paper', .07, .60, .58, .86, .003); R(h, 'ink', .07, .60, .58, .62, .004); R(h, 'ink', .07, .84, .58, .86, .004); letter(h, 'ink', '九十九', { at: [(.325 - .5) * W, .73 * H, .005], high: .045 }); R(h, 'ink', .80, .30, .815, .92); P(h, 'ink', [[.75, .92], [.865, .92], [.84, .98], [.775, .98]]) },
    h => { R(h, 'ink', 0, 0, 1, .56); R(h, 'ink', .69, .50, .70, .80); R(h, 'ink', .63, .70, .76, .72); R(h, 'paper', .0, .20, 1, .215, .003) },
    h => { for (const [a, b] of [[0, .16], [.22, .38], [.60, .80], [.87, 1]]) R(h, 'ink', a, .12, b, 1); P(h, 'ink', [[0, 0], [1, 0], [1, .16], [.56, .20], [.44, .20], [0, .15]]); P(h, 'paper', [[.38, 0], [.62, 0], [.52, .20], [.48, .20]], .003); R(h, 'paper', .485, .20, .515, .94, .003) },
    h => { for (const [x, y, s] of [[.72, .60, .30], [.30, .50, .36], [.60, .28, .44], [.20, .12, .46], [.84, .06, .40]]) { P(h, 'ink', [[x - .62 * s, y], [x + .62 * s, y], [x + .36 * s, y + .62 * s], [x - .36 * s, y + .62 * s]], .002 + .002 * (.7 - y)); R(h, 'ink', x - .44 * s, y - .5 * s, x + .44 * s, y, .002 + .002 * (.7 - y)) } R(h, 'paper', .54, .13, .61, .24, .006); R(h, 'ink', .573, .13, .577, .24, .007) },
    h => { for (let i = 0; i < 6; i++) { const s = .78 ** i, x = .5 + .03 * i, y = .06 + .035 * i, z = .002 + .0006 * i; for (const q of [-1, 1]) R(h, 'red', x + q * .34 * s - .028 * s, y, x + q * .34 * s + .028 * s, y + .80 * s, z); R(h, 'red', x - .46 * s, y + .80 * s, x + .46 * s, y + .88 * s, z); R(h, 'red', x - .37 * s, y + .64 * s, x + .37 * s, y + .69 * s, z) } R(h, 'ink', 0, 0, 1, .06) },
    h => { P(h, 'ink', [[0, 0], [1, 0], [1, .10], [.86, .22], [.74, .52], [.62, .72], [.54, .80], [.46, .80], [.36, .66], [.27, .40], [.14, .20], [0, .12]]); R(h, 'ink', .47, .80, .53, .85); R(h, 'paper', .487, .805, .513, .84, .003) },
    h => { R(h, 'ink', 0, 0, 1, .10); booth(h, .60, .10, .52); back(h, .36, .06, .62) },
    h => { booth(h, .56, .02, 1.25, .003); back(h, .34, -.95, 1.72, .009); },
  ]
  const card = i => built(`card ${i}`, h => { h.box('paper', [-W / 2, 0, -.001], [W / 2, H, .001]); DRAWN[i](h) }), frame = () => built('card frame', h => { const w = W / 2, F = (a, b) => h.box('dark', a, b); F([-w - .05, -.045, -.06], [w + .05, 0, .06]); F([-w - .05, H, -.06], [w + .05, H + .05, .07]); F([-w - .05, 0, -.06], [-w, H, .06]); F([w, 0, -.06], [w + .05, H, .06]); h.box('hole', [-w, 0, -.06], [w, H, -.045]); h.at({ at: [w + .05, 0, .06], turn: -62 }, () => { h.box('dark', [0, -.045, -.012], [.27, H + .05, 0]); h.box('paper', [.02, -.02, 0], [.25, H + .02, .002]) }); h.at({ at: [-w - .05, 0, .06], turn: 62 }, () => { h.box('dark', [-.27, -.045, -.012], [0, H + .05, 0]); h.box('paper', [-.25, -.02, 0], [-.02, H + .02, .002]) }) })
  lone3.cards = { most: 2600, room: 2, high: 1.4, solid: [[-.3, 0, .35, 1], [.4, 0, .35, 1]], around: [], still: () => part('card theater').emit(bicycle({ seed: 2 }), HERE).emit(frame(), at(ON)),
    moves: c => {
      const now = c.now, feel = q => { const { self, dt, t } = q; const goal = now.card ?? 0; if (goal !== self.card && self.go <= 0) { self.from = self.card; self.card = goal; self.go = 1; said(c, 'slide', [-.5, 1, .2], { loud: .3 }) } self.go = Math.max(0, self.go - dt / .55); void t }
      let g = part('cards').state({ card: 0, from: 0, go: 0 }).act(feel); DRAWN.forEach((_, i) => { const of = q => above(q, 'go') ?? { card: 0, from: 0, go: 0 }; g = g.emit(part('card').size(live(q => { const s = of(q); return i === s.card || i === s.from && s.go > 0 ? 1 : .001 })).follow(live(q => { const s = of(q); return [i === s.from && s.go > 0 && s.from !== s.card ? -.52 * soft(0, 1, 1 - s.go) : 0, 0, i === s.card && s.go > 0 ? -.02 : 0] })).emit(card(i), HERE), at(ON)) }); return g
    },
    acts: [{ at: [ON[0], 1, .6], words: 'Next card', does: now => { now.card = ((now.card ?? 0) + 1) % DRAWN.length } }],
    views: { portrait: { from: [.4, 1.5, 3.0], look: [-.15, .75, 0], lens: 44 }, close: { from: [-.5, 1.15, .95], look: [-.57, .95, .03], lens: 44 } } } }
// #endregion

// #region string
// A stone with a string around it. The string goes straight up into the fog, and it is tight. Whoever pulls brings down the moon by the width of a hand (`pull`, which the sky reads).
{ const TOP = 64
  lone3.string = { most: 500, room: 1.6, high: 2, solid: [[0, 0, .42, .4]], around: [], still: () => built('stone on a string', h => { turned(h, 'clay', [[-.12, .30], [.04, .38], [.20, .37], [.31, .26], [.36, .12], [.37, 0]], { sides: 12 }); for (const [r, y] of [[.386, .10], [.392, .115]]) h.lathe('ink', [0, y, 0], [.12, 1, .05], [[0, r], [.007, r + .004], [.014, r]], 22) }),
    moves: c => { const now = c.now, feel = ({ self, dt, t }) => { if (now.pulls) { now.pulls = false; self.pull = t + 1.6; said(c, 'hinge', [0, 1.4, 0], { loud: .3 }) } self.v = hold((self.v ?? 0) + dt * (t < (self.pull ?? -9) ? 1.1 : -.35)); darkOf(c).pull = soft(0, 1, self.v) }
      return part('string').state({ v: 0 }).act(feel).lift(live(q => -.34 * soft(0, 1, q.self?.v ?? 0))).emit(part('line').turn(live(({ t }) => .3 * sin(9 * t))).emit(built('line to the moon', h => { h.pipe('ink', [[.02, .36, 0], [.024, 2.4, 0]], .0034, 5); for (const [a, b, w] of [[2.3, 9, .005], [9, 26, .009], [26, TOP, .020]]) for (const s of [0, 1]) h.quad('ink', s ? [.024, a, -w] : [.024 - w, a, 0], s ? [.024, a, w] : [.024 + w, a, 0], s ? [.03, b, w] : [.03 + w, b, 0], s ? [.03, b, -w] : [.03 - w, b, 0]) }), HERE), HERE) },
    acts: [{ at: [0, 1.2, .4], words: 'Pull', does: now => { now.pulls = true } }],
    views: { portrait: { from: [1.2, 1.5, 3.6], look: [0, 1.4, 0], lens: 58 }, close: { from: [.4, 1.3, 1.3], look: [0, .3, 0], lens: 44 } } } }
// #endregion

// #region sewing
// A sewing machine without any cloth. It sews all the same: a red seam begins at its needle and follows whoever comes by, one stitch for every half step, over the last sixty meters.
{ const MOST = 200, STEP = .30, NEEDLE = [-.165, .03]
  lone3.sewing = { most: 1500, room: 1.8, high: 1.2, solid: [[0, 0, .42, 1]], around: [], still: () => sewing({ seed: 3 }),
    moves: c => {
      const w = new Waker({ luck: 0, slow: .7 }), path = [[NEEDLE[0], NEEDLE[1] + .28]], now = c.now, feel = q => {
        const { self, dt, t } = q, g = guest(q, 80); self.s = w.step(dt, lit(c, [0, .9, 0]), 1); if (now.cut) { now.cut = false; path.length = 1; self.rest = t + 60 } if (!g || t < (self.rest ?? 0)) return; if (path.length < 2 && g[2] > 9) return
        const [x, z] = path.at(-1), d = Math.hypot(g[0] - x, g[1] - z); if (d > .85) { path.push([x + (g[0] - x) / d * STEP, z + (g[1] - z) / d * STEP]); if (path.length > MOST) path.splice(1, 1); self.sews = t } }
      const stitch = built('stitch', h => { const l = .085, n = 4; for (let i = 0; i < n; i++) { const a = -l + 2 * l * i / n, b = a + 2 * l / n, y = v => .006 + .016 * (1 - (v / l) ** 2); h.quad('red', [-.011, y(a), a], [-.011, y(b), b], [.011, y(b), b], [.011, y(a), a]) } }), FAR = [.001, 0, 0, 0, 0, .001, 0, 0, 0, 0, .001, 0, 0, -9, 0, 1]
      return part('long seam').state({ s: 0 }).act(feel).emit(part('stitches').follow(live(({ i }) => { const a = path[i], b = path[i + 1]; if (!a || !b) return FAR; const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = (b[0] - a[0]) / l, k = (b[1] - a[1]) / l, y = c.high(x, z); return [k, 0, -s, 0, 0, 1, 0, 0, s, 0, k, 0, x, y, z, 1] })).emit(stitch, HERE), aloft(Array.from({ length: MOST }, () => [0, 0, 0])))
        .emit(built('thread down', h => h.pipe('red', [[NEEDLE[0], .81, 0], [NEEDLE[0], .40, .16], [NEEDLE[0], .02, .30]], .0024, 4)), HERE)
    },
    acts: [{ at: [NEEDLE[0], .9, .5], words: 'Cut the thread', does: now => { now.cut = true; return { title: SMALL.sewing.title, text: 'It begins again at the needle.' } } }],
    views: { portrait: { from: [1.4, 1.6, 3.2], look: [0, .5, .2], lens: 48 }, close: { from: [-.1, 1.4, 1.2], look: [-.1, .7, 0], lens: 46 } } } }
// #endregion

// #region seesaw
// A seesaw, alone. The end on which nobody sits is down. Whoever waits at the other end for a while sees it come down as well, and the empty one goes up: one is offered a seat.
{ const L = 1.75, UP = 12.5
  lone3.seesaw = { most: 900, room: 2.6, high: 1.2, solid: [[0, 0, .3, .5]], around: [], still: () => built('trestle', h => { for (const z of [-.20, .20]) for (const s of [-1, 1]) h.beam('dark', [s * .26, -.05, z], [0, .50, z], .055); h.pipe('iron', [[0, .47, -.26], [0, .47, .26]], .018, 8); for (const [x, r] of [[-L + .14, .22], [L - .14, .20]]) h.disc('dark', [x, .006, 0], [0, 1, 0], r, 12) }),
    moves: c => {
      const w = new Waker({ luck: 0, slow: 1 }), feel = q => { const { self, dt } = q, g = guest(q, 12); self.s = w.step(dt, lit(c, [0, .6, 0]), 1); const side = g && Math.hypot(g[0] - self.high * L, g[1]) < 1.5; self.wait = side ? self.wait + dt : Math.max(0, self.wait - 2 * dt); if (self.wait > 2.2 && self.s > .4) { self.high *= -1; self.wait = -3; said(c, 'hinge', [0, .6, 0], { loud: .4 }) } const goal = self.high; self.at_ += (goal - self.at_) * Math.min(1, dt * 1.5) }
      return part('seesaw').state({ s: 0, high: 1, at_: 1, wait: 0 }).act(feel).emit(part('plank').lift(.50).roll(live(q => { const o = above(q, 'at_') ?? {}; return UP * (o.at_ ?? 1) + .9 * (o.s ?? 0) * sin(1.45 * q.t) })).emit(built('plank', h => { h.box('pale', [-L, -.012, -.13], [L, .024, .13]); for (const s of [-1, 1]) { h.beam('dark', [s * (L - .42), .02, -.13], [s * (L - .42), .20, -.13], .022); h.beam('dark', [s * (L - .42), .02, .13], [s * (L - .42), .20, .13], .022); h.pipe('dark', [[s * (L - .42), .20, -.15], [s * (L - .42), .20, .15]], .014, 7); h.box('dark', [s * (L - .16) - .13, .024, -.12], [s * (L - .16) + .13, .034, .12]) } }), HERE), HERE)
    },
    views: { portrait: { from: [1.6, 1.5, 4.0], look: [0, .4, 0], lens: 52 }, close: { from: [1.9, 1.5, 2.0], look: [.6, .5, 0], lens: 50 } } } }
// #endregion

