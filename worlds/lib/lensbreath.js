// The lens "Breath": where the breath of the shell is at this moment, and how much of what it brings falls where. Both are functions of a place and of the time (breath.js), so the lens only has to ask them.
import { el } from './lab.js'
import { breathOf, NEVER } from './breath.js'
import { shortWay } from './session.js'
import { SmallMap } from './smallmap.js'
import { inked, ground, where, clamp, INK, PAPER, SUN, TEAL } from './lenskit.js'

const TAU = 2 * Math.PI, STEP = 1.7, NEAR = 24
// How far from the middle of the island has the front come in this direction, after so many seconds? delay() answers it the other way round, and it grows evenly along every ray.
const speedOf = breath => a => { const x = Math.sin(a), z = Math.cos(a), d = breath.delay(100 * x, 100 * z) - breath.delay(50 * x, 50 * z); return 50 / Math.max(.01, d) }, FOOT = 45
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`, minutes = s => { const all = Math.max(1, Math.round(s)), m = Math.floor(all / 60), r = all % 60; return [m && many(m, 'minute'), r && many(r, 'second')].filter(Boolean).join(' ') }

// #region breath
export const breath = {
  key: 'breath', title: 'Breath', chapter: 26, icon: 'M2 6h8a2.4 2.4 0 1 0-2.4-2.4M2 9.5h11.5a2.6 2.6 0 1 1-2.6 2.6M2 13h5.5a2 2 0 1 1-2 2',
  says: 'The great shell breathes out, and the wind carries it to the east. The dots show how much of it falls where. Whoever lives there opens when it arrives, and that is the yellow ring.',
  begin(k) { k.breath = breathOf(k.world); k.speed = speedOf(k.breath); k.asked = -1e9 },
  draw(k, g) {
    const { walk, W, H, eye: [ex, ey, ez], breath: B, speed } = k, t = walk.actor.who.clock, out = B.out(t), now = performance.now(), f = walk.height, turn = walk.at.turn, right = [-Math.cos(turn), Math.sin(turn)]
    // What falls here. The dots stand on fixed places of the land, and each of them is as large as its share.
    const row = STEP * .866, i0 = Math.round(ex / STEP), j0 = Math.round(ez / row), n = Math.ceil(NEAR / STEP), m0 = Math.ceil(NEAR / row), dots = []; for (let i = i0 - n; i <= i0 + n; i++) for (let j = j0 - m0; j <= j0 + m0; j++) {
      const x = (i + (j & 1) * .5) * STEP, z = j * row, d = Math.hypot(x - ex, z - ez); if (d > NEAR || d < 2 || (x - ex) * Math.sin(turn) + (z - ez) * Math.cos(turn) < .5) continue; const y = Math.max(f(x, z), k.level) + .05, p = k.paper([x, y, z]); if (p[2] < .8 || p[0] < -20 || p[0] > W + 20 || p[1] < 0 || p[1] > H + 20 || k.before(p, 1.4) !== null) continue
      const q = k.paper([x + right[0] * .5, y, z + right[1] * .5]); dots.push([p, Math.hypot(q[0] - p[0], q[1] - p[1]) * 2, clamp(Math.abs(ey - y) / d, .1, 1), B.drift(x, z), B.answer(x, z, t), d])
    }
    for (const [p, unit, flat, much, open, d] of dots.sort((a, b) => b[5] - a[5])) {
      const r = Math.min(.05 * H, (.04 + .52 * Math.sqrt(much)) * unit), alpha = clamp(1.6 - 1.6 * d / NEAR); g.globalAlpha = alpha; g.beginPath(); g.ellipse(p[0], p[1], r, r * flat, 0, 0, TAU); g.fillStyle = TEAL + 'c8'; g.fill(); g.lineWidth = clamp(unit * .035, .7, 1.8); g.strokeStyle = INK; g.stroke()
      if (open > .02) { const o = r * (.2 + .55 * open); g.beginPath(); g.ellipse(p[0], p[1], o, o * flat, 0, 0, TAU); g.lineWidth = clamp(unit * .09, 1.4, 5); g.strokeStyle = SUN; g.stroke() } g.globalAlpha = 1
    }
    // The front, and the end of the breath behind it: lines on the ground, and strokes above them that lean with the wind, because the breath is as high as the shell.
    const R = Math.hypot(ex, ez), A = Math.atan2(ex, ez), front = out === NEVER || out > 120 ? null : a => FOOT + out * speed(a), end = !front || out < B.lasts ? null : a => FOOT + (out - B.lasts) * speed(a); k.near = null
    for (const [ring, color, high] of [[end, PAPER, 5], [front, SUN, 11]]) {
      if (!ring) continue; const m = 72, span = Math.min(Math.PI, 125 / Math.max(30, R)), points = Array.from({ length: m + 1 }, (_, i) => { const a = A + (i / m * 2 - 1) * span, r = ring(a), x = r * Math.sin(a), z = r * Math.cos(a); return [x, Math.max(f(x, z), k.level), z] }); ground(k, g, points, 3.4, color, { far: 130 })
      points.forEach(([x, y, z], i) => { if (i % 2) return; const d = Math.hypot(x - ex, z - ez), h = high * (.6 + .4 * Math.sin(i * 2.4 + now / 900)), [wx, wz] = B.wind.to; if (d > 120 || d < 2) return; const a = k.paper([x, y + .1 * h, z]), c = k.paper([x + wx * h * .1, y + .75 * h, z + wz * h * .1]), b = k.paper([x + wx * h * .75, y + h, z + wz * h * .75]); if (a[2] < 1 || b[2] < 1 || c[2] < 1 || k.before(c, 2) !== null) return; inked(g, clamp(46 / d, 1.5, 3.6), color, g => { g.moveTo(a[0], a[1]); g.quadraticCurveTo(c[0], c[1], b[0], b[1]) }, { alpha: .9 * clamp(1.2 - d / 120), halo: 2 }) })
      if (ring === front) { const [x, y, z, d] = points.map(p => [...p, Math.hypot(p[0] - ex, p[2] - ez)]).sort((a, b) => a[3] - b[3])[0], since = B.since(ex, ez, t); if (since < 0) { k.near = [d, Math.atan2(x - ex, z - ez)]; const p = k.paper([x, y + 6, z]); if (p[2] > 1 && p[0] > 0 && p[0] < W && p[1] > 0 && p[1] < H) k.tag(g, `Here in ${minutes(-since)}`, p[0], p[1], { size: 13, ground: SUN }) } }
    }
    if (now - k.asked > 240) { k.asked = now; this.tell(k, t, out); this.face(k, front, end) }
  },
  tell(k, t, out) {
    if (!k.words) return; const { breath: B, eye: [x, , z], walk } = k, much = B.drift(x, z), since = B.since(x, z, t), strong = B.strength(x, z, t), out_ = out < B.lasts, parts = []
    if (out_) parts.push(el('b', {}, 'It breathes out.'), ' '); else parts.push(el('b', {}, 'It is quiet.'), ` It breathes again in ${minutes(B.next(t))}. `)
    if (since !== NEVER && since < 0) parts.push(`The front is ${k.near ? `${Math.round(k.near[0])}\u00a0m ${where(shortWay(k.near[1] - walk.at.turn))}` : 'on its way'}, and it is here in ${minutes(-since)}. `); else if (strong > .02) parts.push('It is all around you. '); else if (out < 100 && B.answer(x, z, t) > .1) parts.push('It has gone by, and everybody here is still open. ')
    parts.push(much < .04 ? 'Where you stand, almost nothing of it comes down.' : much < .3 ? 'Where you stand, only a little of it comes down.' : much < .65 ? 'Where you stand, a good part of it comes down.' : 'Where you stand, more of it comes down than nearly anywhere else.'); k.words.replaceChildren(el('p', {}, ...parts)); k.push.disabled = out_ && out < B.lasts
  },
  // The island from above: dots for the drift, and the front as it is now.
  face(k, front, end) {
    const { breath: B, eye: [x, , z], walk } = k; k.map?.draw((g, m) => {
      for (const [ring, color] of [[end, PAPER], [front, SUN]]) if (ring) for (const [w, c] of [[4, INK], [2.2, color]]) { g.beginPath(); for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU, r = ring(a); g[i ? 'lineTo' : 'moveTo'](...m.at(r * Math.sin(a), r * Math.cos(a))) } g.lineWidth = w; g.strokeStyle = c; g.stroke() }
    }, [x, z, walk.at.turn], (g, { size: S }) => {
      // The wind, at the edge where it comes from.
      const [wx, wz] = k.map.lies(B.wind.to), e = S / 2 - 13; g.save(); g.translate(S / 2 - wx * e, S / 2 - wz * e); g.rotate(Math.atan2(wz, wx)); g.beginPath(); g.moveTo(-8, 0); g.lineTo(7, 0); g.moveTo(2, -4.5); g.lineTo(7, 0); g.lineTo(2, 4.5); g.lineWidth = 2.4; g.strokeStyle = INK; g.stroke(); g.restore()
    })
  },
  controls(k) {
    k.words = el('div', {}); k.map = new SmallMap(k.world, 'The island from above: how much of the breath falls where, and how far it has come', { key: 'drift', more: (g, m) => { const { size: S } = m; g.fillStyle = '#23877e'; for (let j = 3; j < S; j += 4.4) for (let i = 3 + (Math.round(j / 4.4) % 2) * 2.2; i < S; i += 4.4) { const [x, z] = m.from(i, j), r = m.land(x, z) ? 2.2 * Math.sqrt(k.breath.drift(x, z)) : 0; if (r > .35) { g.beginPath(); g.arc(i, j, r, 0, 7); g.fill() } } } }); k.push = el('button', { type: 'button', class: 'x-push', onclick: () => { const { walk, breath: B } = k, t = walk.actor.who.clock, late = B.call(t) - t; k.asked = -1e9; walk.actor.touch(); if (late > 2) walk.say(`It has to catch its breath first. It begins in ${minutes(late)}.`, 5); walk.hold() } }, 'Let it breathe')
    return el('div', { class: 'x-says x-beside' }, k.map.el, el('div', {}, k.words, k.push))
  },
}
// #endregion

