// The lens "Ways": which ways one knows, where one has walked, and what calls from here. Nobody tells a visitor where to go, so this is what decides it (chapter 25).
import { el } from './lab.js'
import { shortWay } from './session.js'
import { calls, finds as FINDS } from './finds.js'
import { signOf, markOf } from './logbook.js'
import { inked, ground, where, clamp, INK, PAPER, SUN, RED, TEAL } from './lenskit.js'

const DEGREE = Math.PI / 180, FAR = 75, WORDS = { smoke: 'smoke', specks: 'specks that rise', midges: 'midges over one spot', glint: 'something that shines', sound: 'a sound', shape: 'a shape' }, HIGH = { smoke: 5, specks: 2, midges: 1.7, glint: .9, sound: .7, shape: 1 }, LOUD = .06
const known = (k, c) => c.what === 'wonder' ? k.walk.book.has('wonders', c.key) : k.walk.book.has('finds', c.key), titleOf = (k, c) => c.what === 'wonder' ? k.world.wonders.find(w => w.key === c.key)?.title : FINDS[c.key]?.title
const Big = t => t[0].toUpperCase() + t.slice(1), sightIn = world => (x, z) => world.region(x, z) === 'forest' ? 24 : 200

// #region ways
export const ways = {
  key: 'ways', title: 'Ways', chapter: 25, icon: 'M5 16c0-4 8-3 8-7S6 6 6 2M13 12l3 1M4 7l-3 1',
  says: 'Nobody tells you where to go. What is large, what moves, what shines and what can be heard calls you, and what is nearer calls louder. Lines on the ground are ways that you know, yellow where you have walked.',
  begin(k) { k.list = []; k.asked = -1e9 },
  draw(k, g) {
    const { walk, world, eye: [ex, ey, ez], W, H } = k, { been } = walk, now = performance.now()
    // The ways. A trail is dashed, a hidden one dotted, and where nobody goes on foot the line is thin.
    for (const w of world.ways) {
      if (!been.knows(w.key)) continue; const P = w.points, near = P.map(([x, , z], i) => Math.hypot(x - ex, z - ez) < FAR ? i : -1).filter(i => i >= 0); if (!near.length) continue; const from = near[0], to = near.at(-1), dash = { trail: [9, 7], hidden: [2, 7], ride: [1, 9] }[w.kind] ?? null
      const pieces = been.stretches(w.key), walked = i => pieces.some(([a, b]) => i >= a && i <= b); for (let i = from; i < to;) { const yes = walked(i); let j = i; while (j < to && walked(j) === yes) j++; ground(k, g, P.slice(i, j + 1), w.kind === 'trodden' ? 2.6 : 2, yes ? SUN : PAPER, { dash, far: FAR }); i = j }
    }
    // Where something can be decided: a plate a few steps into every branch.
    for (const f of world.forks ?? []) {
      const d = Math.hypot(f.at[0] - ex, f.at[2] - ez); if (d > 34 || Math.abs(f.at[1] - ey) > 9) continue; const p = k.paper([f.at[0], f.at[1] + .1, f.at[2]]); if (p[2] > .6 && p[0] > 0 && p[0] < W && p[1] < H) { g.beginPath(); g.arc(p[0], p[1], clamp(60 / d, 3, 8), 0, 7); g.fillStyle = RED; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke() }
      for (const { way: key } of f.branches) { const w = world.ways.find(q => q.key === key); if (!w || w.ring || !been.knows(key)) continue; const P = w.points, start = Math.hypot(P[0][0] - f.at[0], P[0][2] - f.at[2]) < Math.hypot(P.at(-1)[0] - f.at[0], P.at(-1)[2] - f.at[2]), q = P[start ? Math.min(P.length - 1, 7) : Math.max(0, P.length - 8)], t = k.paper([q[0], q[1] + 1.1, q[2]]); if (t[2] < 1 || t[0] < 0 || t[0] > W || k.before(t, 2) !== null) continue; const s = been.share(key); k.tag(g, w.title ?? key, t[0], t[1], { size: 13, small: s > .6 ? 'You know it' : s > .1 ? 'You have been there for a while' : 'Not walked yet' }) }
    }
    // What calls from here? Asked three times a second, because every answer looks over the hills.
    if (now - k.asked > 330) { k.asked = now; k.list = calls({ at: [ex, ez], finds: world.finds ?? [], wonders: world.wonders.map(w => ({ key: w.key, at: w.at, near: w.near, high: w.high })), height: walk.height, sight: sightIn(world), within: 60 }).filter(c => c.strength > LOUD).slice(0, 8); this.tell(k); this.rose(k) }
    const turn = walk.at.turn, sides = [0, 0]; for (const c of k.list) {
      const a = c.turn * DEGREE, x = ex + Math.sin(a) * c.far, z = ez + Math.cos(a) * c.far, mine = known(k, c), w = c.what === 'wonder' && world.wonders.find(q => q.key === c.key), y = Math.max(walk.height(x, z), k.level) + (w ? w.high * .6 : HIGH[c.by] ?? 1), p = k.paper([x, y, z]), color = mine ? SUN : TEAL, small = `${Math.round(c.far)} m, ${loud(c.strength)}`, says = mine ? titleOf(k, c) : w ? '' : Big(WORDS[c.by] ?? c.by), sign = mine ? signOf(c.key) : w ? markOf(w) : null
      if (p[2] > .6 && p[0] > 8 && p[0] < W - 8 && p[1] > 0 && p[1] < H) {
        // Rings that go out from it, as many as it is loud.
        const n = 1 + Math.round(3 * c.strength); for (let i = 0; i < n; i++) { const t = (i + now / 1900 % 1) / n; inked(g, 1.8, color, g => g.arc(p[0], p[1], 9 + t * (14 + 46 * c.strength), 0, 7), { alpha: (1 - t) * .95, halo: 1.8 }) } g.beginPath(); g.arc(p[0], p[1], 5, 0, 7); g.fillStyle = color; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke()
        k.tag(g, says, p[0], p[1] - 30 - 16 * c.strength, { size: 13, sign, small }); continue
      }
      const left = shortWay(a - turn) > 0, n = sides[+left]++; if (n > 1) continue; const [bx, by, bw, bh] = k.tag(g, says, left ? 34 : W - 34, H * (.3 + .11 * n), { size: 13, sign, small, align: left ? 'left' : 'right' }), s = left ? -1 : 1, u = left ? bx - 8 : bx + bw + 8, v = by + bh / 2
      g.beginPath(); g.moveTo(u + 13 * s, v); g.lineTo(u, v - 9); g.lineTo(u, v + 9); g.closePath(); g.fillStyle = color; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke()
    }
  },
  tell(k) {
    if (!k.words) return; const { list, walk } = k, c = list.find(q => !known(k, q)) ?? list[0], turn = c && shortWay(c.turn * DEGREE - walk.at.turn), key = c ? `${list.length} ${c.key} ${Math.round(c.far / 3)} ${where(turn)}` : 'none'; if (key === k.told) return; k.told = key
    k.words.replaceChildren(el('p', {}, ...c ? [el('b', {}, list.length === 1 ? 'One thing calls' : `${Big(['No', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][list.length])} things call`), ' from here. ', known(k, c) ? `You know all of them. The loudest is ${titleOf(k, c)}, ` : `The loudest that you do not know is ${c.what === 'wonder' ? 'something large' : WORDS[c.by] ?? c.by}, `, `${Math.max(1, Math.round(c.far))} m ${where(turn)}.`] : [el('b', {}, 'Nothing calls'), ' from here. That is rare on this island. A few steps farther something does.']))
  },
  // Seen from above, and turned as the reader looks: the ways around him, and for everything that calls a leaf that is as long as the call is loud.
  rose(k) {
    const c = k.face; if (!c) return; const g = c.getContext('2d'), S = 132, q = Math.min(devicePixelRatio || 1, 2), R = S / 2 - 3, { walk, world, eye: [ex, , ez] } = k, turn = walk.at.turn, { been } = walk; if (c.width !== S * q) c.width = c.height = S * q; g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, S, S); g.save(); g.translate(S / 2, S / 2); g.lineCap = g.lineJoin = 'round'
    const at = (x, z) => { const u = x - ex, v = z - ez, a = Math.atan2(u, v) - turn, d = Math.hypot(u, v) / 60 * R; return [-Math.sin(a) * d, -Math.cos(a) * d] }
    g.beginPath(); g.arc(0, 0, R, 0, 7); g.fillStyle = '#f3ecd9'; g.fill(); g.save(); g.clip()
    for (const e of k.list) { const a = shortWay(e.turn * DEGREE - turn), l = R * (.24 + .76 * e.strength), w = .2; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-Math.sin(a - w) * l * .7, -Math.cos(a - w) * l * .7, -Math.sin(a) * l, -Math.cos(a) * l); g.quadraticCurveTo(-Math.sin(a + w) * l * .7, -Math.cos(a + w) * l * .7, 0, 0); g.fillStyle = known(k, e) ? '#ffc04acc' : '#59c9bccc'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = INK; g.stroke() }
    for (const w of world.ways) { if (!been.knows(w.key)) continue; const P = w.points; let on = false; g.beginPath(); P.forEach(([x, , z]) => { if (Math.hypot(x - ex, z - ez) > 66) { on = false; return } const p = at(x, z); on ? g.lineTo(...p) : g.moveTo(...p); on = true }); g.setLineDash(w.kind === 'trail' ? [3, 3] : w.kind === 'trodden' ? [] : [1, 3]); g.lineWidth = w.kind === 'trodden' ? 2 : 1.4; g.strokeStyle = '#a5432f'; g.stroke() } g.setLineDash([])
    for (const [x, z] of been.steps) { if (Math.hypot(x - ex, z - ez) > 60) continue; const p = at(x, z); g.beginPath(); g.arc(p[0], p[1], 1.4, 0, 7); g.fillStyle = INK; g.fill() } g.restore()
    g.beginPath(); g.arc(0, 0, R, 0, 7); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke(); { const a = Math.PI - turn, x = -Math.sin(a) * (R - 1), y = -Math.cos(a) * (R - 1); g.beginPath(); g.arc(x * .9, y * .9, 7.5, 0, 7); g.fillStyle = RED; g.fill(); g.lineWidth = 1.6; g.stroke(); g.fillStyle = PAPER; g.font = '700 10px Literata, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', x * .9, y * .9 + .5) }
    g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 6); g.lineTo(0, 3); g.lineTo(-5, 6); g.closePath(); g.fillStyle = RED; g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke(); g.restore()
  },
  controls(k) { k.words = el('div', {}); k.face = el('canvas', { class: 'x-rose', role: 'img', 'aria-label': 'What calls from here, seen from above' }); k.told = null; return el('div', { class: 'x-says x-beside' }, k.face, k.words) },
}
// #endregion
const loud = s => s > .7 ? 'very loud' : s > .4 ? 'loud' : s > .2 ? 'quiet' : 'very quiet'
