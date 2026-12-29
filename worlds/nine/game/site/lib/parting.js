// Before one goes. Those who wait at the station look at whoever wants to leave, and there are two words: stay, or get out.
import { el } from './lab.js'
import { END } from './underwords.js'
import { cut } from './ninelook.js'

// #region parting
export class Parting {
  // told: what has gone wrong. Then nobody can stay, but the same valley can be made once more. acts: { stay, again, out }, what the buttons do.
  constructor(parent, { told = null }, acts) {
    const push = (words, act) => el('button', { type: 'button', class: 'n-go', 'aria-label': words, onclick: act }, cut(words)), page = this.el = el('section', { class: 'n-cover n-parting looks', role: 'dialog', 'aria-label': END.title }, told ? el('p', { class: 'n-note' }, told) : '', el('div', { class: 'n-row', 'aria-hidden': 'true' }, ...['waits', 'looks'].map(k => el('img', { src: `pictures/${k}.webp`, alt: '' }))), el('div', { class: 'n-words' }, this.go = push(told ? END.again : END.stay, told ? acts.again : acts.stay), push(END.out, acts.out)))
    // They turn round again as soon as he wants to stay.
    for (const [n, on] of [['pointerenter', false], ['pointerleave', true]]) this.go.addEventListener(n, () => page.classList.toggle('looks', on))
    for (const n of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'click', 'dblclick']) page.addEventListener(n, e => e.stopPropagation(), { passive: true }); parent.append(page); requestAnimationFrame(() => this.go.focus({ preventScroll: true }))
  }
  end() { this.el.remove() }
}
// #endregion
