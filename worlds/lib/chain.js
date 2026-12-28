// A chain of sentences, each of them the reason for the one before. Nobody gets them all at once: whoever wants to know more asks once more.
// Every sentence has a number and a place. The numbers stand on a small map and in the world, and a thread goes over the land from one to the next, so that one can walk along a chain of reasons.
import { el } from './lab.js'
import { shortWay } from './session.js'
import { SmallMap } from './smallmap.js'
import { inked, where, clamp, INK, PAPER, SUN, PINK } from './lenskit.js'

const DISC = 12
// A number on a disc. open: nobody knows yet what it says.
const disc = (g, n, x, y, r = DISC, color = SUN, open = false) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = open ? PAPER : color; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; if (open) g.setLineDash([3, 3]); g.stroke(); g.setLineDash([]); g.fillStyle = INK; g.font = `700 ${Math.round(r * 1.15)}px Syne, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(open ? '?' : n, x, y + .5) }

// Several numbers can lie at the same place. Whoever comes later moves to the right until there is room. list: [x, y, r, …] or null.
const apart = list => { const out = []; for (const p of list) { if (!p) { out.push(null); continue } const q = [...p]; for (let k = 0; k < 9; k++) { const o = out.find(o => o && Math.hypot(o[0] - q[0], o[1] - q[1]) < .95 * (o[2] + q[2])); if (!o) break; q[0] = o[0] + 1.06 * (o[2] + q[2]) } out.push(q) } return out }

export class Chain {
  // ask: what stands on the button. steps: [{ says, at: [x, z] or [x, y, z], high, small, open }], or a lambda that gives the next one after those that are there already, or null.
  // open: there is something, but one has to go there to know what it is. The chain ends there for now.
  // attempt: what to do with a step that names a change. Somebody wants to see the island on which it is different.
  // map: false if a large map is there already (deskwhy.js). told(): there is one sentence more, or another one. leads: what a click on a number does.
  constructor(walk, { ask = 'Why is that so?', label = 'Where all of this lies on the island', attempt = null, map = true, told = () => {}, leads = 'Lights lead there' } = {}) {
    const push = (words, act) => el('button', { type: 'button', class: 'x-push', onclick: () => { act(); walk.hold() } }, words)
    this.walk = walk; this.told = []; this.news = told; this.leads = leads; this.list = el('ol', { class: 'x-chain' }); this.map = map ? new SmallMap(walk.world, label) : null; this.button = push(ask, () => this.more()); this.second = push('', () => this.turn()); this.trial = push('Try it', () => attempt(this.last)); this.trial.classList.add('x-try'); this.attempt = attempt; this.trial.title = 'The island is made again with this one change, and you stand at the same place'
    this.el = el('div', { class: `x-says${map ? ' x-beside x-linked' : ''}` }, this.map?.el ?? '', el('div', {}, this.list, el('div', { class: 'x-acts' }, this.button, this.trial, this.second))); this.offer()
  }
  get last() { return this.told.at(-1) }
  // source: a lambda as above, or { next, other } if there may be several reasons for one thing. other(told) gives another one for the last sentence.
  begin(source) { this.el.closest('.x-card')?.classList.add('x-telling'); Object.assign(this, { other: null }, typeof source === 'function' ? { next: source } : source); this.told = []; this.list.replaceChildren(); this.more() }
  more() { const step = this.last?.open ? null : this.next?.(this.told); if (step) this.tell(step); this.offer() }
  // Most things have several reasons. Another one takes the place of the last sentence.
  turn() { const step = this.other?.(this.told); if (step) { this.told.pop(); this.list.lastElementChild.remove(); this.tell(step) } this.offer() }
  tell(step) {
    const { at } = step; this.told.push({ ...step, at: at && (at.length > 2 ? at : [at[0], null, at[1]]) }); const n = this.told.length, item = el('li', { class: step.open ? 'x-open' : '' }, at ? el('button', { type: 'button', class: 'x-number', title: this.leads, 'aria-label': `${this.leads}: ${n}`, onclick: () => { this.walk.leadTo(at); this.walk.hold() } }, step.open ? '?' : String(n)) : el('span', { class: 'x-number' }, String(n)), el('span', {}, step.says, step.small ? el('i', {}, ` ${step.small}`) : ''))
    this.list.append(item); this.list.scrollTop = Math.min(item.offsetTop - this.list.offsetTop, this.list.scrollHeight); this.since = performance.now(); this.walk.actor.touch(); this.news()
  }
  // Is there one more behind it, or beside it? The buttons know before anybody asks.
  offer() { const { last } = this; this.button.hidden = !last || !!last.open || !this.next?.(this.told); this.second.hidden = !(last?.of > 1); if (last?.of > 1) this.second.textContent = `${last.asks ? 'Something else about it' : 'Another reason'} (${last.turn + 1} of ${last.of})`; this.trial.hidden = !last?.change || !this.attempt }
  // On a map. at([x, y, z]): the point of the paper.
  paint(g, at, r = 7.5) {
    const P = apart(this.told.map(s => s.at ? [...at(s.at), r] : null)); let a = null; g.lineCap = 'round'; for (const [i, b] of P.entries()) { if (!b) continue; if (a) for (const [w, c] of [[r * .55, INK], [r * .27, this.told[i].open ? PAPER : PINK]]) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineWidth = w; g.strokeStyle = c; g.stroke() } a = b }
    P.forEach((b, i) => b && disc(g, i + 1, b[0], b[1], r, SUN, this.told[i].open))
  }
  // In the world: a number over every place, and threads between them. The newest thread grows from one place to the other.
  draw(k, g) {
    const { walk } = this, { W, H, eye: [ex, , ez] } = k, now = performance.now(), spots = this.told.map(s => { if (!s.at) return null; const [x, y, z] = s.at, ground = Math.max(walk.height(x, z), k.level); return [x, y === null || Math.abs(y - ground) < 2.5 ? ground + (s.high ?? 1.7) : y + (s.high ?? 1.7), z] })
    let from = null; spots.forEach((p, i) => {
      if (!p) return; const s = this.told[i]; if (from) {
        const far = Math.hypot(p[0] - from[0], p[2] - from[2]), grown = i === spots.length - 1 ? clamp((now - this.since) / clamp(far * 14, 500, 1600)) : 1, n = 30, line = []; if (far > 1) for (let t = 0; t <= n * grown; t++) { const u = t / n, q = k.paper([from[0] + (p[0] - from[0]) * u, from[1] + (p[1] - from[1]) * u + Math.sin(Math.PI * u) * clamp(far * .13, .6, 26), from[2] + (p[2] - from[2]) * u]); line.push(q) }
        for (let a = 0; a < line.length - 1; a++) { const [b, c] = [line[a], line[a + 1]]; if (b[2] < .4 || c[2] < .4) continue; inked(g, clamp(60 / Math.max(b[2], 8), 1.6, 3.6), s.open ? PAPER : PINK, g => { g.moveTo(b[0], b[1]); g.lineTo(c[0], c[1]) }, { dash: s.open ? [5, 7] : null, halo: 2.4 }) } if (grown < 1) walk.actor.touch()
      } from = p
    })
    const sides = [0, 0], P = spots.map(p => { if (!p) return null; const q = k.paper(p), d = Math.hypot(p[0] - ex, p[2] - ez); return [q[0], q[1], clamp(200 / Math.max(d, 8), 10, 17), d, q[2] > .6 && q[0] > 14 && q[0] < W - 14 && q[1] > 14 && q[1] < H - 14] }), free = apart(P.map(q => q?.[4] ? q : null)); spots.forEach((p, i) => {
      if (!p) return; const { open } = this.told[i], a = shortWay(Math.atan2(p[0] - ex, p[2] - ez) - walk.at.turn); if (free[i]) { const [x, y, r, d] = free[i]; disc(g, i + 1, x, y, r, SUN, open); if (d > 25 && x === P[i][0]) k.tag(g, null, x, y - 24, { size: 12, small: `${Math.round(d)} m` }); return }
      const left = a > 0, n = sides[+left]++; if (n > 3) return; const x = left ? 26 : W - 26, y = H * .34 + 44 * n; disc(g, i + 1, x, y, 14, SUN, open); const u = left ? -1 : 1; g.beginPath(); g.moveTo(x + 23 * u, y); g.lineTo(x + 16 * u, y - 6); g.lineTo(x + 16 * u, y + 6); g.closePath(); g.fillStyle = INK; g.fill()
    })
    if (this.map && now - (this.mapped ?? -1e9) > 260) { this.mapped = now; const { at } = walk; this.map.draw((g, m) => this.paint(g, ([x, , z]) => m.at(x, z)), [at.x, at.z, at.turn]) }
  }
}
// Where is that, for somebody who stands there? "60 m to your left"
export const wayTo = (walk, [x, z]) => { const { at: v } = walk, d = Math.hypot(x - v.x, z - v.z); return `${Math.max(1, Math.round(d))}\u00a0m ${where(shortWay(Math.atan2(x - v.x, z - v.z) - v.turn))}` }
