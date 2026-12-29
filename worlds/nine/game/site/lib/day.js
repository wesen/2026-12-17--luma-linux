// The day between two nights. Whoever stays another night does not take the train again: a white page, on which an umbrella leans in the sun, and its shadow goes around it. In the evening the shadow is too long, and it is not that of an umbrella.
// It has the same calls as the train (train.js): tell(what is ready), arrive(), leave(), opened, face. The shadow is moved by the browser itself, so it goes on while the page works.
import { el, calm } from './lab.js'
import { cut } from './ninelook.js'
import { nightName } from './nights.js'
import { TICKET } from './signage.js'
import { actsOf } from './train.js'

const sleep = ms => new Promise(done => setTimeout(done, ms)), KEY = 'ninety-nine.day', usual = { ms: 26000 }; try { const v = +localStorage.getItem(KEY); if (v > 3000 && v < 600000) usual.ms = v } catch {}
const LEAST = 6500
// Three drawings around the same point on the ground, 0/0: the umbrella, closed and tied, its shadow, and the shadow of the evening.
const UMBRELLA = '<path d="M-3 0L-2.200 -26L2.200 -26L3 0Z"/><path d="M-7 -30C-13 -62 -13 -118 -6.500 -168L-1.500 -190L1.500 -190L6.500 -168C12 -118 12 -62 7 -30C4 -25 -4 -25 -7 -30Z"/><path d="M-1.600 -188L-1.200 -205L1.200 -205L1.600 -188Z"/><path class="pale" d="M-4.500 -40C-8 -80 -7 -130 -3.500 -170M0 -36C.5 -80 .5 -130 .3 -176M5 -40C7.500 -80 7 -130 3.500 -170M-9.500 -98C-4 -94 4 -94 9.500 -98M-9.300 -92C-4 -88 4 -88 9.300 -92"/>'
const SHADOW = '<path d="M-3 0L-2 -26L-8 -32C-13 -64 -13 -118 -6.500 -168L-1.200 -205L1.200 -205L6.500 -168C12 -118 12 -64 8 -32L2 -26L3 0Z"/>'
const SOMEBODY = '<path d="M-9 0L-7 -52C-15 -58 -19 -84 -17 -112C-16 -130 -9 -137 -3.500 -139C-7.500 -143 -8.500 -151 -7 -158C-5 -166 5 -166 7 -158C8.500 -151 7.500 -143 3.500 -139C9 -137 16 -130 17 -112C24 -84 30 -52 29 -22C29 -14 25 -10 24 -16C23 -44 19 -66 15 -78L9 -52L10 0L3 0L1.500 -50L-1.500 -50L-3 0Z"/><g class="eyes"><ellipse cx="-2.700" cy="-152" rx="1.700" ry="1.150"/><ellipse cx="2.900" cy="-152" rx="1.700" ry="1.150"/></g>'

export class Day {
  constructor(parent, night) {
    Object.assign(this, { night, begun: performance.now(), told: new Set() }); const tall = parent.clientHeight > parent.clientWidth; this.sheet = el('div', { class: 'n-field' }); this.sheet.innerHTML = `<svg viewBox="${tall ? '-90 -250 640 500' : '-500 -330 1000 500'}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g class="n-shade">${SHADOW}</g><g class="n-shade n-late">${SOMEBODY}</g><g class="n-stands">${UMBRELLA}</g></svg>`
    this.ticket = el('div', { class: 'n-ticket', 'aria-hidden': 'true' }, el('small', {}, TICKET.good(night)), el('b', {}, cut(`Night ${night}`)), el('span', {}, ...['land', 'water', 'plants', 'animals'].map(k => el('i', { 'data-of': k }))))
    this.el = el('div', { class: 'n-train n-day', 'aria-label': `A day goes by. Then it is night ${night}` }, this.sheet, el('p', { class: 'n-told on', role: 'status' }, el('b', { 'aria-label': `Night ${night}` }, cut(`Night ${night}`)), el('span', {}, nightName(night))), this.ticket); parent.append(this.el)
    // From the morning to the late afternoon it takes twice as long as this computer usually needs, and the longer it takes, the slower it goes.
    const [day, late] = this.el.querySelectorAll('.n-shade'); if (!calm && day.animate) { const long = 2 * Math.max(9000, usual.ms), at = [[0, -76, 1.5], [.12, -52, 1.0], [.26, -14, .62], [.40, 22, .74], [.60, 48, 1.05], [.80, 61, 1.45], [1, 68, 1.75]]; this.runs = [day, late].map(n => n.animate(at.map(([offset, turn, s]) => ({ offset, transform: `rotate(${turn}deg) scale(1,${s})` })), { duration: long, fill: 'forwards' })) }
  }
  tell(name) { if (this.told.has(name)) return; this.told.add(name); const hole = this.ticket.querySelector(`[data-of=${name}]`), n = this.waits = (this.waits ?? 0) + 1; if (hole) setTimeout(() => { this.waits--; hole.classList.add('on') }, 320 * (n - 1)) }
  // Evening. The shadow grows, one sees whose it is, and it opens its eyes. Then it is night.
  async arrive() {
    const ms = performance.now() - this.begun; usual.ms = .6 * ms + .4 * usual.ms; try { localStorage.setItem(KEY, String(Math.round(usual.ms))) } catch {} if (calm) { this.leave(); return } if (LEAST > ms) await sleep(LEAST - ms)
    const from = getComputedStyle(this.el.querySelector('.n-shade')).transform; for (const [i, n] of [...this.el.querySelectorAll('.n-shade')].entries()) { this.runs?.[i]?.cancel(); n.animate([{ transform: from === 'none' ? 'rotate(60deg)' : from }, { transform: 'rotate(74deg) scale(1.25,2.7)' }], { duration: 2600, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'forwards' }) }
    this.el.classList.add('n-evening'); await sleep(2700); this.el.classList.add('n-wakes'); await sleep(900); this.el.classList.add('n-falls'); await sleep(1050); this.opened?.(); this.leave()
  }
  // This night cannot be made: the shadow stands still, and one line says so (as in train.js).
  async stuck(line, acts) {
    for (const r of this.runs ?? []) r.pause(); const words = this.el.querySelector('.n-told'); return new Promise(done => { this.yields = done; words.replaceChildren(el('span', {}, line), actsOf(acts, done)); words.querySelector('button').focus({ preventScroll: true }) })
  }
  leave() { this.over = true; this.el.classList.add('n-gone'); setTimeout(() => { for (const r of this.runs ?? []) r.cancel(); this.el.remove() }, calm ? 0 : 800) }
}
