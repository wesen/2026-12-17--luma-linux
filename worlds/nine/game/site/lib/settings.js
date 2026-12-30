// What the visitor has chosen for himself: how loud, how fine, how bright, how fast one turns, and what he does not want. It stays in the browser, for every floor. The words stand in underwords.js.
import { el, icon, tempo } from './lab.js'
import { volume } from './listen.js'
import { SETTINGS, HELP } from './underwords.js'
import { PRINT, setPrint, WHITE } from './shift.js'

const KEY = 'ninety-nine-settings', USUAL = { loud: 1, size: 1, swift: 1, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, rests: false, drawn: false }          // a computer that asks for less motion gets it, as long as nobody says otherwise
// calm: nothing swings and nothing flickers. rests: the lamp goes out by itself after a minute. drawn: what one hears is written into the picture as well, for whoever does not hear it. size: 0 small and quick, 1 as the page itself finds right, 2 sharp.
export const SET = { ...USUAL, ...(() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} } })() }
const SIZES = [.5, 0, 1], store = () => { try { localStorage.setItem(KEY, JSON.stringify(SET)) } catch {} }
export function applied(walk = null) { volume.set(SET.loud); tempo.fixed = SIZES[SET.size] ?? 0; if (walk) walk.wish.swift = SET.swift }

// #region panel
// A small sheet over the walk. A double click on a slider sets it back to what is usual.
export function settings(walk) {
  const change = more => { Object.assign(SET, more); store(); applied(walk); walk.actor.touch() }
  const slider = (words, get, set, { min = 0, max = 2 } = {}) => { const show = v => { i.value = v; i.style.setProperty('--fill', `${100 * (v - min) / (max - min)}%`) }, i = el('input', { type: 'range', min, max, step: .05, 'aria-label': words, oninput: () => { set(+i.value); show(+i.value) }, ondblclick: () => { set(1); show(1) } }); show(get()); return el('label', {}, el('span', {}, words), i) }
  const tick = (words, get, set) => { const i = el('input', { type: 'checkbox', onchange: () => set(i.checked) }); i.checked = get(); return el('label', { class: 'tick' }, i, el('span', {}, words)) }
  const sizes = el('div', { class: 'u-sizes', role: 'group', 'aria-label': SETTINGS.picture }), choose = n => { sizes.replaceChildren(...SETTINGS.pictures.map((w, k) => el('button', { type: 'button', 'aria-pressed': String(k === n), onclick: () => { change({ size: k }); choose(k) } }, w))) }; choose(SET.size)
  const press = k => [() => PRINT[k], v => { setPrint({ [k]: v }); walk.actor.touch() }], words = tick(SETTINGS.words, () => !walk.el.classList.contains('x-wordless'), on => walk.wordless(!on))
  const finger = +matchMedia('(pointer: coarse)').matches, help = el('div', { class: 'u-help' }, el('b', {}, finger ? HELP.touch : HELP.title), el('dl', {}, ...HELP.rows.filter(([, ...how]) => how[finger]).flatMap(([what, ...how]) => [el('dt', {}, what), el('dd', {}, how[finger])])), el('p', {}, HELP.safe))
  // Whoever wants to begin anew has to say so twice.
  const forget = el('button', { type: 'button', class: 'u-forget', onclick: () => { const n = +(forget.dataset.n ?? 0) + 1; if (n > 2) return; if (n === 2) { walk.book.forget(); try { for (const k of Object.keys(localStorage)) if (/^ninety-nine(?!-settings|-print)/.test(k) && !/register/.test(k)) localStorage.removeItem(k) } catch {} if (walk.world.now) walk.world.now.stays = {} } forget.dataset.n = n; forget.textContent = SETTINGS.forget[n] } }, SETTINGS.forget[0])
  const box = el('div', { class: 'u-print', role: 'group', 'aria-label': SETTINGS.title, hidden: '' }, el('button', { type: 'button', class: 'x-shut', 'aria-label': SETTINGS.shut, onclick: () => walk.sets(false) }, icon('M4 4l10 10M14 4L4 14')), help,
    el('b', {}, SETTINGS.sound), slider(SETTINGS.loud, () => SET.loud, v => change({ loud: v }), { max: 2 }), tick(SETTINGS.drawn, () => SET.drawn, v => change({ drawn: v })),
    el('b', {}, SETTINGS.picture), sizes, slider(SETTINGS.lines, ...press('lines')),
    el('b', {}, matchMedia('(pointer: coarse)').matches ? SETTINGS.drag : SETTINGS.turn), slider(SETTINGS.slow, () => SET.swift, v => change({ swift: v }), { min: .2, max: 2.6 }),
    el('hr'), finger ? '' : words, tick(SETTINGS.calm, () => SET.calm, v => change({ calm: v })), WHITE ? '' : tick(SETTINGS.lamp, () => SET.rests, v => change({ rests: v })), forget)
  box.words = () => { words.firstChild.checked = !walk.el.classList.contains('x-wordless'); delete forget.dataset.n; forget.textContent = SETTINGS.forget[0] }; return box
}
// #endregion
