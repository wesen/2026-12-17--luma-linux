// The register of the valley, as one reads it. One thing has a whole page: at the left what one has seen, at the right its name and the few sentences about it, and around it paper. Below stand the names of all others in this chapter, and a dot for each that nobody has met.
//   leaves(list, { chapter, missing })     list: { key, title, thing, word, told, lamp, dark, does, text, src, by, other, sign, act, where, film, when }. Gives the elements of a chapter
// Everything has two halves: how it looks in the light of a lantern, and what is there without it. If one has seen both, one can put the light out on the page as well.
import { el } from './lab.js'
import { shapeOf } from './logbook.js'
import { JOURNAL } from './underwords.js'

const open = new Map()          // which page lies open in each chapter
// Old names stand on the page as people wrote them, from above to below, and beside them how one says it: "地蔵 jizo".
const old = word => { const m = String(word ?? '').match(/^([\u3040-\u30ff\u4e00-\u9fff]+)\s*(.*)$/); return m ? el('p', { class: 'n-old' }, el('span', { lang: 'ja' }, m[1]), el('i', {}, m[2])) : word ? el('p', { class: 'n-old' }, el('i', {}, word)) : '' }

// #region leaf
function leafOf(p) {
  const half = by => !p.by || (p.by === 'dark') === (by === 'dark') ? { src: p.src, has: !!p.by || !p.other } : { src: p.other?.src, has: !!p.other }, both = !!p.other?.src && !!p.src, plate = el('figure', { class: 'n-seen' }), said = el('div', { class: 'n-said' }), name = el('h3', {}), halves = el('p', { class: 'n-halves' })
  let by = p.by === 'dark' ? 'dark' : 'lamp'; const show = () => {
    const { src } = half(by); plate.replaceChildren(p.film ? el('video', { src: p.src, loop: '', muted: '', autoplay: '', playsinline: '', controls: '' }) : src ? el('img', { src, alt: '' }) : shapeOf(p.sign, {}, true)); plate.classList.toggle('n-black', !src && !p.film)
    // By lantern it has the name of a thing. Whoever has seen it without one knows who it is.
    name.textContent = by === 'lamp' && p.thing ? p.thing : p.title; for (const b of halves.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.by === by))
  }
  const seen = { lamp: !p.by || p.by !== 'dark' || !!p.other, dark: p.by === 'dark' || p.other?.by === 'dark' }, line = (title, text) => text ? el('p', {}, el('b', {}, title), text) : '', two = p.dark !== undefined && p.dark !== null && p.by !== undefined
  if (both) halves.append(...[['lamp', JOURNAL.lamp], ['dark', JOURNAL.dark]].map(([k, words]) => el('button', { type: 'button', 'data-by': k, onclick: () => { by = k; show() } }, words))); else if (two) halves.append(el('span', {}, seen.dark ? JOURNAL.dark : JOURNAL.lamp), el('i', {}, seen.dark ? JOURNAL.noLamp : JOURNAL.noDark)); show()
  said.append(old(p.word), name, p.told ? el('p', { class: 'n-tale' }, p.told) : '', p.text && !p.told && !p.lamp && !p.dark ? el('p', {}, p.text) : '', seen.lamp ? line(JOURNAL.lamp, p.lamp) : '', seen.dark ? line(JOURNAL.dark, p.dark) : '', seen.dark && p.does ? line(JOURNAL.does, p.does) : '', el('p', { class: 'n-where' }, p.where ?? ''), p.act ? el('button', { type: 'button', class: 'n-act', onclick: e => p.act[1](e) }, p.act[0]) : ''); return el('article', { class: 'n-leaf' }, el('div', {}, plate, halves), said)
}
// #endregion

// #region chapter
export function leaves(list, { chapter = '', missing = 0 } = {}) {
  if (!list.length) return [el('p', { class: 'n-nobody' }, JOURNAL.rest), missing ? el('p', { class: 'n-names' }, dots(missing)) : '']; const box = el('div', { class: 'n-page' }), names = el('nav', { class: 'n-names' })
  const turn = key => { const k = Math.max(0, list.findIndex(p => p.key === key)), p = list[k]; open.set(chapter, p.key); box.replaceChildren(leafOf(p)); for (const b of names.querySelectorAll('button')) b.dataset.key === p.key ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current') }
  names.append(...list.map(p => el('button', { type: 'button', 'data-key': p.key, onclick: () => turn(p.key) }, p.by !== 'dark' && !p.other && p.thing ? p.thing : p.title)), missing ? dots(missing) : '')
  names.addEventListener('keydown', e => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!by) return; e.preventDefault(); const k = list.findIndex(p => p.key === open.get(chapter)), p = list[(k + by + list.length) % list.length]; turn(p.key); names.querySelector('[aria-current]')?.focus() }); turn(open.has(chapter) && list.some(p => p.key === open.get(chapter)) ? open.get(chapter) : list.at(-1).key); return [box, names]          // the newest one lies open
}
const dots = n => el('span', { class: 'n-dots', role: 'img', 'aria-label': `${n} not met yet` }, '·'.repeat(Math.min(n, 60)))
// #endregion
