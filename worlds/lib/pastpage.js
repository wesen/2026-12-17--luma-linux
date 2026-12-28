// What a visitor knows of the history of an island, on paper: a band of years for the card of the lens "Story", and a page for the journal.
import { el } from './lab.js'
import { pastOf, knows, asksItself, ago } from './whatwas.js'
import { chalkOn, chalkName, crest, tintOf } from './chalkmarks.js'
import { drawingOf } from './relics.js'
import { chalksvg } from './chalkrock.js'

// #region years
// A band of years. What somebody knows of stands there as a disc in the color of whoever has done it, and everything else as a gap. Gives the places of the discs, for whoever points at them.
export function band(canvas, h, seen, mark = null) {
  const q = Math.min(devicePixelRatio || 1, 2), W = canvas.clientWidth || 390, H = canvas.clientHeight || 86; if (canvas.width !== Math.round(W * q) || canvas.height !== Math.round(H * q)) { canvas.width = Math.round(W * q); canvas.height = Math.round(H * q) }
  const g = canvas.getContext('2d'); g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H); const INK = getComputedStyle(canvas).color, R = 5.5, base = H - 19, from = 34, to = W - 10, x = y => from + (to - from) * y / h.years, out = [], used = []
  g.strokeStyle = g.fillStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(4, base); g.lineTo(to, base); g.stroke(); g.font = '500 12px Literata, serif'; g.textBaseline = 'top'; const step = h.years > 220 ? 100 : 50; for (let a = 0; a <= h.years; a += step) { const X = x(h.years - a); if (X < from - 1) break; g.fillRect(X - 1, base - 1, 2, 6); g.textAlign = a ? 'center' : 'right'; g.fillText(a ? a : 'now', a ? X : to, base + 7) } g.textAlign = 'left'; if (h.years % step > step * .35) g.fillText('years ago', 2, base + 7)
  let n = 0
  for (const e of h.events) {
    // In some years a lot happens. Then the discs stand on top of each other, and when there is no room any more, beside each other.
    let X = e.year < 0 ? 8 + Math.floor(n / 4) * 12 : x(e.year), Y = base - 9; if (e.year < 0) Y -= n++ % 4 * 12; else { const X0 = X, high = Math.floor((base - 6) / 11.6); search: for (const side of [0, 1, -1, 2, -2, 3]) for (let k = 0; k < high; k++) { X = X0 + side * 11.6; Y = base - 9 - 11.6 * k; if (!used.some(([a, b]) => Math.abs(a - X) < 11 && Math.abs(b - Y) < 11)) break search } } used.push([X, Y]); const yes = knows(h, seen, e), who = h.peoples[e.who?.[0]]
    if (yes) crest(g, who, X, Y, R); else { g.beginPath(); g.arc(X, Y, e.secret ? R : 2.4, 0, 7); g.lineWidth = 1.3; g.strokeStyle = INK; g.stroke(); if (e.secret) { g.font = '700 9px Syne, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', X, Y + .5) } }
    if (mark === e.id) { g.beginPath(); g.arc(X, Y, R + 3.5, 0, 7); g.lineWidth = 2; g.strokeStyle = '#d23a22'; g.stroke() } out.push({ x: X, y: Y, e })
  } return out
}
// #endregion

// #region page
// Some traces are drawings on a rock. The journal shows them as they stand there, or null if a trace is something else.
export function rockOf(t) { if (t.key !== 'chalk' || !t.sentence) return null; try { const d = el('div', { class: 'x-rock' }); d.innerHTML = chalksvg(drawingOf(t)); return d } catch (e) { console.warn(e.message); return null } }
// The page of the journal: what one has seen, and what must have happened, with gaps. Nobody says how many there are, only that something is missing.
export function pastPages(world, seen) {
  const h = pastOf(world); if (!seen.size) return [el('p', { class: 'x-rest' }, 'Something has happened on this island, but you have not seen anything of it yet. Take the lens "Story": it draws with chalk where something lies, or where it has been.')]
  const sees = h.traces.map((t, i) => [t, i]).filter(([, i]) => seen.has(i)), rows = []; let gap = false; for (const e of [...h.events].sort((a, b) => a.year - b.year)) { if (!knows(h, seen, e)) { gap = true; continue } if (gap) rows.push(el('li', { class: 'x-gap', 'aria-label': 'Something is missing here' }, '· · ·')); gap = false; const who = e.who.map(i => h.peoples[i]).filter(Boolean); rows.push(el('li', {}, el('b', {}, ago(h, e)), el('span', {}, ...who.map(p => { const c = el('canvas', { width: 40, height: 40, class: 'x-crest', role: 'img', 'aria-label': `the people with ${p.of}` }); crest(c.getContext('2d'), p, 20, 20, 17); return c }), e.says))) } if (gap) rows.push(el('li', { class: 'x-gap', 'aria-label': 'Something is missing here' }, '· · ·'))
  const band_ = el('canvas', { class: 'x-years' }); requestAnimationFrame(() => band_.isConnected && band(band_, h, seen)); const habits = h.customs ?? []
  return [el('div', { class: 'x-pastband' }, band_), el('div', { class: 'x-seen' }, el('h3', {}, 'What you have seen'), el('ul', {}, ...sees.map(([t]) => { const rock = rockOf(t); if (rock) return el('li', { class: 'x-drawn' }, rock, el('span', {}, t.says ?? chalkName(t.key))); const d = chalkOn(t.key); d.style.setProperty('--of', tintOf(h.peoples.find(p => p.sign === t.sign))); return el('li', {}, d, el('span', {}, t.says ?? chalkName(t.key))) }))),
    el('div', { class: 'x-was' }, el('h3', {}, 'What must have happened'), el('ol', {}, ...rows), ...sees.length > 3 && habits.length ? [el('h3', {}, 'What people still do'), ...habits.map(c => el('p', {}, c.says))] : [], ...asksItself(h, seen) ? [el('h3', {}, h.question.words), el('p', {}, h.question.says ?? '')] : [])]
}
// #endregion
