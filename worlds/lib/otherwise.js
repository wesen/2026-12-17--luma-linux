// The same island, with one thing changed. Whoever has asked "Why?" until he came to something that can be chosen may want to see it otherwise (lenswhy.js).
// Here stands what is different between two descriptions of an island, in words, and the sheet that one sees while the second one is made. Whoever goes there stands at the same place as before, and the way back stays on the screen.
import { el, icon, calm } from './lab.js'
import { clockOf } from './logbook.js'
import { sideOf } from './deskplan.js'

const said = (n, v, { unit = '' }) => n === 'hour' ? clockOf(v) : `${+(+v).toFixed(2)}${unit}`, both = list => list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`, same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
// The names of the lines on the page of the island that belong to an option (island.js).
const LINES = { water: 'sea', regions: 'exchanged', wonders: 'moved', trees: 'planted' }

// #region difference
// was, next: what somebody has chosen, as in atlas({ … }). atlas: for the ranges and the usual values. world: one of the two islands, for the names of its places.
export function difference(was, next, { ranges, options: usual }, world) {
  const out = [], titleOf = k => world.regions.find(r => r.key === k)?.title ?? k, moved = Object.keys({ ...was.regions, ...next.regions }).filter(k => (was.regions?.[k] ?? k) !== (next.regions?.[k] ?? k)), carried = Object.keys({ ...was.wonders, ...next.wonders }).filter(k => !same(was.wonders?.[k], next.wonders?.[k]))
  if ((was.seed ?? usual.seed) !== (next.seed ?? usual.seed)) out.push(`This is world number ${next.seed ?? usual.seed}`); if ((was.shape ?? null) !== (next.shape ?? null)) out.push(`It has another shape${next.shape && next.shape !== 'any' ? `: ${next.shape}` : ''}`); if ((was.from ?? null) !== (next.from ?? null)) out.push(next.from === null || next.from === undefined ? 'The wind comes from where it usually comes' : `The wind comes from the ${sideOf(next.from)}`); for (const n in ranges) { const a = was[n] ?? usual[n], b = next[n] ?? usual[n]; if (a !== b) out.push(`${ranges[n].title}: ${said(n, a, ranges[n])} → ${said(n, b, ranges[n])}`) }
  if (moved.length) out.push(`${both(moved.map(titleOf))} have changed places`); for (const k of carried) out.push(`“${world.wonders.find(w => w.key === k)?.title ?? k}” ${next.wonders?.[k] === false ? 'is not there' : next.wonders?.[k] ? 'has been carried away' : 'stands in its usual place'}`)
  return out
}
// How much of it has to be made again, and how much is kept? Only an island that knows its own graph can say it.
export function again(world, was, next) {
  if (!world.follows || !world.graph) return ''; const names = new Set(); try { for (const n of new Set([...Object.keys(was), ...Object.keys(next)])) if (!same(was[n], next[n])) { if (n === 'seed') return 'Nothing of your island can be kept for it, because chance has another number there.'; for (const l of world.follows(LINES[n] ?? n).names) names.add(l) } } catch { return '' }
  const all = world.graph().filter(l => l.kind !== 'param' && l.asked).length, n = names.size; return n ? `${n} of the ${all} lines of the island have to be made again. ${all - n ? `The other ${all - n} are kept.` : ''}` : 'Nothing has to be made again for it.'
}
// #endregion

// #region between
// The last picture stays and gets pale, like something that one remembers. On it stands what will be different, and what is ready already.
export class Between {
  constructor(still, title, says, note) {
    const c = el('canvas', { 'aria-hidden': 'true' }); if (still?.width) { c.width = still.width; c.height = still.height; c.getContext('2d').drawImage(still, 0, 0) }
    this.stages = el('ol', { class: 'x-stages' }, ...['land', 'water', 'plants', 'animals'].map(n => el('li', { 'data-of': n }, `The ${n}`))); this.el = el('section', { class: 'x-between', role: 'status' }, c, el('div', {}, el('h2', {}, title), ...says.map(s => el('p', { class: 'x-other-is' }, s)), note ? el('p', {}, note) : '', this.stages))
  }
  tell(name) { this.stages.querySelector(`[data-of=${name}]`)?.classList.add('done') }
  leave() { this.el.classList.add('gone'); setTimeout(() => this.el.remove(), calm ? 0 : 1300) }
}
// #endregion

// #region sign
// On another island a small sign stands above, so that nobody takes it for his own one. home: back. stay: from now on, this is his.
export const signOfOther = (says, home, stay) => el('div', { class: 'x-other', role: 'group', 'aria-label': 'You are on another island' }, el('p', {}, el('b', {}, 'Another island'), el('span', {}, says.join('. '))), el('button', { type: 'button', class: 'x-push', onclick: home }, icon('M8 4L3 9l5 5M3 9h13'), 'Back to yours'), el('button', { type: 'button', class: 'x-push', onclick: stay }, 'Keep this one'))
// #endregion
