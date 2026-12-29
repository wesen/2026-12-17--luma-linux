// What the visitor has chosen for himself: how loud, how fine, how bright, how fast one turns, and what he does not want. It stays in the browser, for every floor. The words stand in underwords.js.
import { el, tempo } from './lab.js'
import { volume } from './listen.js'
import { SETTINGS, HELP } from './underwords.js'
import { PRINT, setPrint } from './shift.js'

const KEY = 'ninety-nine-settings', USUAL = { loud: 1, size: 1, swift: 1, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, rests: false }          // a computer that asks for less motion gets it, as long as nobody says otherwise
// calm: nothing swings and nothing flickers. rests: the lamp goes out by itself after a minute. size: 0 small and quick, 1 as the page itself finds right, 2 sharp.
export const SET = { ...USUAL, ...(() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} } })() }
const SIZES = [.5, 0, 1], store = () => { try { localStorage.setItem(KEY, JSON.stringify(SET)) } catch {} }
export function applied(walk = null) { volume.set(SET.loud); tempo.fixed = SIZES[SET.size] ?? 0; if (walk) walk.wish.swift = SET.swift }

// #region panel
// The panel over the walk. A double click on a slider sets it back to what is usual.
export function settings(walk) {
  const change = more => { Object.assign(SET, more); store(); applied(walk); walk.actor.touch() }
  const slider = (words, get, set, { min = 0, max = 2 } = {}) => { const show = v => { i.value = v; i.style.setProperty('--fill', `${100 * (v - min) / (max - min)}%`) }, i = el('input', { type: 'range', min, max, step: .05, 'aria-label': words, oninput: () => { set(+i.value); show(+i.value) }, ondblclick: () => { set(1); show(1) } }); show(get()); return el('label', {}, el('span', {}, words), i) }
  const tick = (words, get, set) => { const i = el('input', { type: 'checkbox', onchange: () => set(i.checked) }); i.checked = get(); return el('label', { class: 'tick' }, i, el('span', {}, words)) }
  const sizes = el('div', { class: 'u-sizes', role: 'group', 'aria-label': SETTINGS.picture }), choose = n => { sizes.replaceChildren(...SETTINGS.pictures.map((w, k) => el('button', { type: 'button', 'aria-pressed': String(k === n), onclick: () => { change({ size: k }); choose(k) } }, w))) }; choose(SET.size)
  const press = k => [() => PRINT[k], v => { setPrint({ [k]: v }); walk.actor.touch() }], words = tick(SETTINGS.words, () => !walk.el.classList.contains('x-wordless'), on => walk.wordless(!on))
  const finger = +matchMedia('(pointer: coarse)').matches, help = el('details', { class: 'u-help' }, el('summary', {}, HELP.title), el('dl', {}, ...HELP.rows.flatMap(([what, ...how]) => [el('dt', {}, what), el('dd', {}, how[finger])])), el('p', {}, HELP.safe))
  const box = el('div', { class: 'u-print', role: 'group', 'aria-label': SETTINGS.title, hidden: '' }, help,
    el('b', {}, SETTINGS.sound), slider(SETTINGS.loud, () => SET.loud, v => change({ loud: v }), { max: 2 }),
    el('b', {}, SETTINGS.picture), sizes, slider(SETTINGS.lines, ...press('lines')),
    el('b', {}, matchMedia('(pointer: coarse)').matches ? SETTINGS.drag : SETTINGS.turn), slider(SETTINGS.slow, () => SET.swift, v => change({ swift: v }), { min: .2, max: 2.6 }),
    el('hr'), words, tick(SETTINGS.calm, () => SET.calm, v => change({ calm: v })), tick(SETTINGS.lamp, () => SET.rests, v => change({ rests: v })))
  box.words = () => { words.firstChild.checked = !walk.el.classList.contains('x-wordless') }; return box
}
// #endregion
