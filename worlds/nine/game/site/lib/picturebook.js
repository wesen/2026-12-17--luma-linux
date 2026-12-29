// What somebody has seen, as drawings on white paper. The newest one stands first, and below each of them stands its name. A click shows it large, with one sentence, and the arrow keys lead to the next one.
// There are no chapters, no numbers, and no places that are still empty: only what is there is there.
//   new Album({ close }).draws(list)     list: { key, title, word, text, src, other, sign, drawing, act, film }, the newest one first
// src: a picture. other: a second one of the same thing, as it was by the light of a lantern. Without a picture there is its black shape (sign), a drawing, or only the sentence. act: [words, what to do].
import { el, icon } from './lab.js'
import { shapeOf } from './logbook.js'
import { JOURNAL } from './underwords.js'

// Old names stand beside the new one as people wrote them, and how one says them.
const old = word => { const m = String(word ?? '').match(/^([\u3040-\u30ff\u4e00-\u9fff]+)\s*(.*)$/); return m ? el('i', { lang: 'ja' }, m[1]) : '' }
const face = (q, large) => q.film ? el('video', { src: q.src, loop: '', muted: '', autoplay: '', playsinline: '', ...large && { controls: '' } }) : q.src ? el('img', { src: q.src, alt: '', ...!large && { loading: 'lazy' } }) : el('span', { class: 'n-shape' }, q.sign ? shapeOf(q.sign, {}, true) : q.drawing?.cloneNode(true) ?? '')

export class Album {
  constructor({ close = () => {} } = {}) {
    this.sheet = el('div', { class: 'n-sheet' }); this.large = el('div', { class: 'n-large', hidden: '' }); this.list = []
    this.el = el('section', { class: 'n-album', role: 'dialog', 'aria-label': JOURNAL.title, tabindex: '-1', hidden: '' }, this.sheet, this.large, el('button', { type: 'button', class: 'x-shut', 'aria-label': JOURNAL.shut, onclick: () => this.back() || close() }, icon('M4 4l10 10M14 4L4 14')))
    for (const n of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'click', 'dblclick']) this.el.addEventListener(n, e => e.stopPropagation(), { passive: true }); this.large.addEventListener('click', e => { if (!e.target.closest('button, video')) this.back() })
  }
  draws(list) {
    this.list = list; this.sheet.replaceChildren(...list.length ? list.map(q => el('button', { type: 'button', class: q.src || q.sign || q.drawing ? '' : 'n-slip', 'data-key': q.key, 'aria-label': q.title || q.text, onclick: () => this.opens(q.key) }, q.src || q.sign || q.drawing ? face(q) : el('span', { class: 'n-text' }, q.text), q.title ? el('span', { class: 'n-name' }, q.title) : '')) : [el('p', {}, JOURNAL.empty)])
    if (this.key !== undefined && !this.large.hidden) this.opens(this.key)
  }
  opens(key) {
    const q = this.list.find(q => q.key === key); if (!q) { this.back(); return } this.key = key; const say = el('span', { class: 'n-text' }, q.text)
    this.large.replaceChildren(el('div', { class: 'n-plates' }, ...q.src || q.sign || q.drawing ? [face(q, true)] : [], ...q.other ? [face({ src: q.other }, true)] : []), el('p', {}, q.title ? el('span', { class: 'n-name' }, q.title, old(q.word)) : '', say, q.act ? el('button', { type: 'button', onclick: () => q.act[1](words => { say.textContent = words }) }, q.act[0]) : '')); this.large.hidden = false; this.sheet.inert = true; this.el.focus({ preventScroll: true })
  }
  // Another picture: 1 the next one, -1 the one before.
  turns(by) { if (this.large.hidden || !by) return false; const k = this.list.findIndex(q => q.key === this.key); this.opens(this.list[(k + by + this.list.length) % this.list.length].key); return true }
  // From one picture back to all of them. Gives whether there was one.
  back() { if (this.large.hidden) return false; this.large.hidden = true; this.large.replaceChildren(); this.sheet.inert = false; this.sheet.querySelector(`[data-key="${CSS.escape(this.key)}"]`)?.focus({ preventScroll: true }); return true }
  show(on) { this.back(); this.el.hidden = !on; if (on) { this.el.scrollTop = 0; this.el.focus({ preventScroll: true }) } }
}
