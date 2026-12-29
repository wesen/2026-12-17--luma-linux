// The end of a visit: a black page with few words. It says how long one was here and how many one has met, and that one can stay another night.
import { el } from './lab.js'
import { END } from './underwords.js'
import { nightName } from './nights.js'
import { cut } from './ninelook.js'

// In which nights has somebody been? The title says it when he comes again.
const KEY = 'ninety-nine-nights', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? [] } catch { return [] } }
export const wasOn = n => read().includes(n)
export const isOn = n => { const all = read().filter(m => m !== n); all.push(n); try { localStorage.setItem(KEY, JSON.stringify(all.slice(-400))) } catch {} }

// #region parting
export class Parting {
  // told: what has gone wrong. Then nobody can stay in this night any more.
  // acts: { stay, down, plan, out }, what the buttons do. seen, all: so many of so many. link: the address of this night, or, where the page does not know its own address, only what comes behind it (#night-7).
  constructor(parent, { floor, minutes, seen, all, link, told = null }, acts) {
    const push = (words, act, kind = 'n-link') => el('button', { type: 'button', class: kind, onclick: act }, words), part = link.startsWith('#'), copy = push(part ? END.code : END.copy, async () => {
      let done = false; try { await navigator.clipboard.writeText(link); done = true } catch { const t = el('textarea', { class: 'n-copy' }); t.value = link; this.el.append(t); t.select(); try { done = document.execCommand('copy') } catch {} t.remove() }
      // Where a page may not write there, the address stands on the button, so that one can copy it by hand.
      copy.textContent = done ? part ? END.codes : END.copied : link; copy.classList.toggle('n-whole', !done)
    }), big = (words, act) => { const b = push(cut(words), act, 'n-go'); b.setAttribute('aria-label', words); return b }
    const down = big(END.down(floor), acts.down); this.go = told ? down : big(END.stay, acts.stay); this.el = el('section', { class: 'n-cover n-parting', role: 'dialog', 'aria-label': END.title(floor) }, el('h2', {}, cut(nightName(floor))), el('p', { class: 'n-says' }, ...told ? [told] : [seen + minutes > 0 ? END.was(minutes, seen, all) : END.none, ' ', END.stroke]), el('div', { class: 'n-words' }, this.go, ...told ? [] : [down], el('p', { class: 'n-more' }, push('The map', acts.plan), copy, push(END.out, acts.out))))
    for (const n of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'click', 'dblclick']) this.el.addEventListener(n, e => e.stopPropagation(), { passive: true }); parent.append(this.el); requestAnimationFrame(() => this.go.focus({ preventScroll: true }))
  }
  end() { this.el.remove() }
}
// #endregion
