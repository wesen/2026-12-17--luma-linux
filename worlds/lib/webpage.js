// "Who eats whom" in the journal: one drawing of the whole island, in which an arrow is drawn in full as soon as the reader has seen it, and below it where and when that was.
import { el } from './lab.js'
import { arrowsOf, lifeOf, eatsOf, during, WHO } from './foodweb.js'
import { sightingOf } from './sightings.js'
import { PAGES } from './meals.js'
import { web, signFor } from './websheet.js'
import { shapeOf, clockOf } from './logbook.js'

const hours = ([a, b]) => b - a >= 24 ? 'at any hour' : `between ${clockOf(a)} and ${clockOf(b)}`
// Quiet help for whoever looks for it, one arrow at a time: where and when one can watch it (sightings.js). Those that run at this hour come first, of these the ones in this region, and of these the ones that run for the shortest time. Whoever has no page yet stays a question mark. In the drawing, the arrow that is meant gets red.
function hintsFor(book, rest, knows, sheet) {
  const { world } = book, hour = world.now?.hour ?? 12, here = world.now?.at ? world.region(...world.now.at) : null, late = q => +!during(q.hours, hour), long = ({ hours: [a, b] }) => b > a ? b - a : b - a + 24, list = rest.map(a => ({ a, ...sightingOf(world, a.key) })).sort((p, q) => late(p) - late(q) || (p.region !== here) - (q.region !== here) || long(p) - long(q)); if (!list.length) return ''
  const face = k => knows(k) ? shapeOf(signFor(k), {}, true) : el('b', {}, '?'), box = el('div', { class: 'x-sought', role: 'status', hidden: '' }), ask = el('button', { type: 'button', class: 'x-link' }, 'Where could I see another one?')
  const show = ({ a, region, hours: when, says }) => {
    box.hidden = false; ask.textContent = 'Another hint'; ask.hidden = list.length < 2; for (const q of sheet.querySelectorAll('[data-arrow], [data-kind]')) q.classList.toggle('x-wanted', [a.key, a.from, a.to].includes(q.getAttribute('data-arrow') ?? q.getAttribute('data-kind')))
    box.replaceChildren(el('div', { class: 'x-pair' }, face(a.from), el('i', { 'aria-hidden': 'true' }, '→'), face(a.to)), el('div', {}, el('p', {}, says), el('p', { class: 'x-where' }, `${world.regions.find(r => r.key === region)?.title}, ${hours(when)}.${when[1] - when[0] >= 24 ? '' : during(when, hour) ? ' It is that time now.' : ` It is ${clockOf(hour)} now.`}`), el('p', { class: 'x-acts' }, book.lead ? el('button', { type: 'button', class: 'x-link', onclick: () => book.lead(a, region) }, 'Lead me there') : '', ask)))
  }
  // The last hint stays until somebody has seen what it is about, also when this page is written anew, because something else has just been seen, or opened again on the way.
  let n = list.findIndex(q => q.a.key === book.sought); if (n >= 0) show(list[n])
  ask.addEventListener('click', () => { const held = document.activeElement === ask; n = (n + 1) % list.length; book.sought = list[n].a.key; show(list[n]); if (held) ask.focus({ preventScroll: true }); box.scrollIntoView?.({ block: 'nearest' }) })
  return el('div', { class: 'x-seeks' }, box, n < 0 ? ask : '')
}
export function webPages(book) {
  // Only what somebody can watch on this island counts, so that this page can become complete.
  const { world } = book, life = lifeOf(world), all = arrowsOf(life).filter(a => book.eaten[a.key] || sightingOf(world, a.key)), seen = all.filter(a => book.eaten[a.key]), rest = all.filter(a => !book.eaten[a.key]), wide = book.pages.clientWidth > 760, met = new Set(seen.flatMap(a => [a.from, a.to])), knows = k => !!WHO[k].food || met.has(k) || book.saw(PAGES[k] ?? k)
  if (!all.length) return [el('p', { class: 'x-lead' }, 'On this island there is nobody whom one could watch while he eats.')]
  const sheet = web(all, wide ? { wide: 1120, high: 430, size: 60, seen: a => a.key in book.eaten, label: 'Everybody who lives on this island, and who eats whom' } : { wide: 560, high: 760, size: 58, seen: a => a.key in book.eaten })
  return [el('div', { class: 'x-webbed' }, sheet, el('p', { class: 'x-lead' }, rest.length ? `You have seen ${seen.length} of ${all.length}. An arrow is drawn as soon as you have watched somebody eat.` : 'You have seen all of them.'), hintsFor(book, rest, knows, sheet)),
    ...seen.map(a => el('article', { class: 'x-leaf x-small x-meal' }, el('div', { class: 'x-pair' }, shapeOf(signFor(a.from), {}, true), el('i', { 'aria-hidden': 'true' }, '→'), shapeOf(signFor(a.to), {}, true)), el('div', {}, el('h3', {}, eatsOf(life, a)), el('p', { class: 'x-where' }, book.where(book.eaten[a.key])))))]
}
