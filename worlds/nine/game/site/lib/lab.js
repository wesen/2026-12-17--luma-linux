// The lab turns <demo-view> elements into live scenes with code that can be edited.
import * as Reverie from './reverie.js'
import { compile, stateOf, kindOf, Stage, prints, Session, place, reader, lookup, manual, hit, meant, listen, scribe, instant } from './reverie.js'
import { origins } from './core.js'
import { namesIn } from './same.js'
import { Journal } from './journal.js'
import { Asker } from './asker.js'
import { here, missing, fetched } from './later.js'
import { Finder } from './finder.js'
import { slidersOf } from './light.js'
import { partAndPlace, ahead } from './judge.js'
import { scenesOf, worldOf } from './sceneof.js'
import { sessionFor } from './tables.js'
import { expose } from './trace.js'
import { compiler, compilerReady } from './kernel.js'
import { engrave } from './press.js'
import { watch } from './watch.js'
import { Company } from './company.js'
import { Listening } from './listen.js'
import { struck } from './touch.js'
import { stamp } from './stamps.js'
import { powers } from './exact.js'
import { helpers } from './helpers.js'
import { letGo } from './held.js'
// A whole island takes some seconds, and more memory than anything else in the book. So a program that makes one waits until somebody asks for it (offer).
const ISLAND = /\bisland\s*\(/
// A program can name something that is loaded only then: the compiler for the card, or the large island (later.js). then: what to do when it is there. The answer says what everybody is waiting for, or false.
const late = (text, then) => { const cards = !compilerReady() && /\b(kernel|carve|engine|tables)\s*\(/.test(text), names = missing(text); if (!cards && !names.length) return false; Promise.all([cards && compiler(), fetched(names)]).then(then).catch(e => console.error(e)); return names.length ? 'Loading the floor' : 'Loading the compiler' }

export const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const k in attrs) k.startsWith('on') ? e.addEventListener(k.slice(2), attrs[k]) : attrs[k] !== undefined && e.setAttribute(k, attrs[k]); e.append(...kids.filter(k => k !== null && k !== undefined)); return e }
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

// ---------------------------------------------------------------- reading code

const TOKEN = /(\/\/[^\n]*)|('(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|((?<=[(\[,:=?]\s*)-\d+\.?\d*|\b\d+\.?\d*|\.\d+)|(\b(?:const|let|return|for|of|if|else|new|true|false|null|function)\b)|(\.?[A-Za-z_$][\w$]*)|([^\s\w'`.]+|.)/g
export function highlight(code) {
  const escape = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  // The description of a print goes on up to an empty line. In it, gray and dots are pictures and tones.
  const spans = [...code.matchAll(/\b(?:press|record|draw(?=\(\(\{))\([\s\S]*?(?=\n\s*\n|$)/g)].map(m => [m.index, m.index + m[0].length, 'press'])
  // The words in the lambdas of .light(), .air(), .water() and .sky() are pictures as well, also if such a lambda has a name of its own or calls another one.
  const todo = []
  for (const m of code.matchAll(/\.(light|air|water|sky)\((.*)/g)) if (m[2].includes('=>')) spans.push([m.index + m[1].length, m.index + m[0].length, m[1]]); else todo.push(...(m[2].match(/\b[a-z]\w*/gi) ?? []).map(name => [name, m[1]]))
  for (const [name, kind] of todo) {
    const own = code.match(new RegExp(`const ${name} = (?:\\(|\\w+ =>)[\\s\\S]*?(?=\\n(?![ })])|$)`))
    if (own && !spans.some(q => q[0] === own.index + 6)) { spans.push([own.index + 6, own.index + own[0].length, kind]); todo.push(...(own[0].match(/\b[a-z]\w*(?=\()/gi) ?? []).map(word => [word, kind])) }
  }
  let out = '', last = 0
  for (const m of code.matchAll(TOKEN)) {
    out += escape(code.slice(last, m.index)); last = m.index + m[0].length
    const t = escape(m[0])
    if (m[1]) out += `<i class="c">${t}</i>`
    else if (m[2]) out += `<i class="s">${t}</i>`
    else if (m[3]) out += `<i class="n" data-at="${m.index}">${t}</i>`
    else if (m[4]) out += `<i class="k">${t}</i>`
    else if (m[5]) { const method = m[0][0] === '.', word = method ? m[0].slice(1) : m[0], where = method && code.slice(Math.max(0, m.index - 6), m.index) === 'voices' ? 'voices' : spans.find(([a, b]) => m.index > a && m.index < b)?.[2] ?? ''; out += lookup(word, method, where) ? `<i class="${method ? 'm' : 'f'}" data-word="${method ? '.' : ''}${word}"${where && ` data-in="${where}"`}>${t}</i>` : t }
    else out += t
  }
  return out + escape(code.slice(last))
}

// ---------------------------------------------------------------- code that can be edited

// Highlighted text that the reader can type in. Its numbers can be dragged. `change(text, ms)` hears about it.
class Editor {
  constructor(label, change) {
    const c = this.code = el('code', { spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off', 'aria-label': label, tabindex: '0' })
    c.setAttribute('contenteditable', 'plaintext-only')
    if (c.contentEditable !== 'plaintext-only') c.contentEditable = 'true'
    let typed = false
    c.addEventListener('input', () => { const at = caret(c), text = this.text; this.write(text); caret(c, at); change(text, 320) })
    c.addEventListener('keydown', e => {
      if (e.key === 'Tab' && !e.shiftKey && getSelection().isCollapsed && document.activeElement === c && typed) { e.preventDefault(); document.execCommand('insertText', false, '  ') }
      if (e.key === 'Escape') c.blur()
      if (e.key.length === 1) typed = true
    })
    c.addEventListener('blur', () => typed = false)
    c.addEventListener('pointerdown', e => {
      const n = e.target.closest?.('.n')
      if (!n || e.button) return
      const at = +n.dataset.at, before = this.text, start = n.textContent
      scrub(e, start, value => {
        const text = before.slice(0, at) + value + before.slice(at + start.length)
        if (text === this.text) return
        this.write(text); c.querySelector(`[data-at="${at}"]`)?.classList.add('held'); change(text, 30)
      }, () => c.querySelector('.held')?.classList.remove('held'), () => c.blur())
    })
    c.addEventListener('pointerover', e => { const w = e.target.closest?.('[data-word]'); w ? tell(w) : tell(null) })
    c.addEventListener('pointerleave', () => tell(null))
  }
  write(text) { this.code.innerHTML = highlight(text) + '\n' }
  get text() { return this.code.textContent.replace(/\n$/, '') }
}
// Drag sideways to change a number. The new number keeps as many decimals as the old one.
function scrub(e, start, set, end, begin) {
  const places = (start.split('.')[1] ?? '').length, step = places ? 10 ** -places : Math.abs(+start) >= 40 ? 1 : .34, x0 = e.clientX
  let moved = false
  const move = ev => {
    const dx = ev.clientX - x0
    if (!moved && Math.abs(dx) < 4) return
    if (!moved) { moved = true; document.body.classList.add('dragging'); getSelection().removeAllRanges(); begin?.() }
    ev.preventDefault()
    set(Math.max(+start < 0 ? -Infinity : 0, +start + Math.round(dx / (places ? 2 : 3) * (places ? 1 : step)) * (places ? step : 1)).toFixed(places))
  }
  const stop = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); document.body.classList.remove('dragging'); end?.() }
  addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', stop); addEventListener('pointercancel', stop)
}

// ---------------------------------------------------------------- running code

// The code runs as a script of the page. The names of the library are its arguments, and extra adds some or puts others in their place.
const names = Object.keys(Reverie)
let runs = 0
// silent: the code does not have to show anything. slowly: whoever calls does the long work himself, in small steps (judge.js, ahead). Then he gets what the program has shown, and what it has said:
// its text, its names, and what they stand for. With that one can tell whether something has to grow again (same.js).
function run(code, id, extra = {}, { silent = false, slowly = false } = {}) {
  extra = { ...here, ...extra }
  const key = '__demo' + runs++, file = `${id}.js`
  let broken = null
  const onError = e => { broken = Object.assign(new Error(e.message.replace(/^Uncaught \w*Error: /, '')), { line: e.lineno - 1, code: 'JS', hint: '' }); e.preventDefault() }
  addEventListener('error', onError)
  const script = el('script'), grows = slowly && /\.grow\s*\(/.test(code), given = grows ? namesIn(code) : [], end = given.map(n => `${n}: typeof ${n} === 'undefined' ? undefined : ${n}`)
  script.textContent = `window.${key} = ({ ${[...new Set([...names, ...Object.keys(extra)])].join(', ')} }, show, end) => { {\n${/\bshare\s*\(/.test(code) ? powers(code) : code}\n${grows ? `;end(() => ({ ${end.join(', ')} }))` : ''}} }\n//# sourceURL=${file}`     // the inner block lets the reader reuse a library name
  document.head.append(script); script.remove()
  removeEventListener('error', onError)
  if (broken) throw broken
  const build = window[key]; delete window[key]
  let shown = null, said = null
  const call = fn => { try { return fn() } catch (e) { const m = (e.origin ?? e.stack ?? '').match(new RegExp(file.replace('.', '\\.') + ':(\\d+)')); if (m) e.line ??= +m[1] - 1; const early = e.message?.match(/^Cannot access '(\w+)' before/); if (early && early[1] in Reverie) e.hint = `${early[1]} is also a function of the library. Give your own value another name.`; e.hint ||= meant(e, code, names) ?? ''; if (e instanceof TypeError && /\bpiece\b/.test(code.split('\n')[e.line - 1])) { e.message = 'this part is no piece of a plant or a machine'; e.hint = 'piece is there for what a rule builds, for the parts in .dress(), and at the spots of between(). For a part that is used elsewhere, write piece?.wear.' } throw e } }
  // A scene brings its place along. listen: every part knows which line has said what about it.
  origins.on = grows; try { call(() => listen(scribe(file), () => build({ ...Reverie, ...extra }, (thing, where, says = null) => { shown = slowly ? { thing, where, says } : { ...partAndPlace(thing, where), says } }, values => { said = { code, names: given, values } }))) } finally { origins.on = false }
  if (!shown && !silent) throw Object.assign(new Error('nothing was shown'), { code: 'E170', hint: 'End with show(part, place), or with show(scene).' })
  return { ...shown, call, said }
}

// ---------------------------------------------------------------- one demo

// A small drawing for a button, 18 units wide and high.
export const icon = path => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 18 18'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = `<path d="${path}"/>`; return s }
// Every scene can be seen large, and there one can walk around, take pictures and film. The theater is loaded when somebody wants to go there.
export const large = who => el('button', { type: 'button', class: 'large', title: 'Large: walk around, take pictures, make a film', 'aria-label': 'See this scene large, walk around in it, take pictures or film it', onclick: () => import('./theater.js').then(m => m.enter(who)).catch(e => console.error(e)) },
  icon('M2 7V2h5M11 2h5v5M16 11v5h-5M7 16H2v-5'), el('span', {}, 'Large'))

const dials = []
const SHELF = {
  monolith: '.emit(kit.monolith(), scatter(5, { radius: 6, inner: 2 }))', boulder: '.emit(kit.boulder(), scatter(9, { radius: 7 }))', arch: '.emit(kit.arch(), points([[0, -4]]))', canopy: '.emit(kit.canopy(), points([[-3, -3]]))',
  pagoda: '.emit(kit.pagoda(), scatter(4, { radius: 7, inner: 3 }))', trumpet: '.emit(kit.trumpet(), scatter(5, { radius: 6, inner: 2 }))', fan: '.emit(kit.fan(), scatter(5, { radius: 5, inner: 2 }))', fiddlehead: '.emit(kit.fiddlehead(), scatter(8, { radius: 6 }))',
  medusa: '.emit(kit.medusa().lift(2.4), scatter(5, { radius: 5, apart: 2 }))', pod: '.emit(kit.pod(), scatter(6, { radius: 5 }))', toadstool: '.emit(kit.toadstool(), scatter(14, { radius: 5 }))', reed: '.emit(kit.reed(), scatter(24, { radius: 6 }))',
  grass: '.emit(kit.grass(), scatter(60, { radius: 7 }))', lantern: '.emit(kit.lantern(), scatter(9, { radius: 6 }))', traveler: '.emit(kit.traveler(), points([[0, 3]]))',
}
const demos = [], drawn = []           // demos have code; drawn holds everything that is drawn, playgrounds too
let active = null, tooltip = null

class Demo extends HTMLElement {
  connectedCallback() {
    if (this.ready) return
    this.ready = true
    const scripts = [...this.querySelectorAll('script[type="text/reverie"]')]
    this.tabs = scripts.map(s => { const code = s.textContent.replace(/^\n+|\s+$/g, ''), lines = code.split('\n'); return { name: s.dataset.tab ?? 'Code', note: s.dataset.note ?? '', print: s.dataset.print, curves: s.dataset.curves && JSON.parse(s.dataset.curves), code, idea: s.dataset.idea && new Set(s.dataset.idea.split(',').map(k => lines[k].trim())) } })
    this.tabs.forEach(t => t.start = t.code)
    this.poster = this.querySelector('img')
    const caption = this.querySelector('figcaption')
    scripts.forEach(s => s.remove())
    this.canvas = el('canvas', { role: 'img', 'aria-label': this.getAttribute('label') ?? caption?.textContent ?? 'A 3D scene' })
    this.chart = this.hasAttribute('map') ? el('canvas', { class: 'chart', 'aria-hidden': 'true' }) : null
    this.lamp = el('button', { type: 'button', class: 'truelight', 'aria-pressed': 'false', title: 'Follow the light for this picture, path by path. It takes a while', onclick: () => { activate(this); this.follow(this.wants = !this.follows) } }, 'True light')
    this.horn = el('button', { type: 'button', class: 'truelight', 'aria-pressed': 'false', title: 'Hear this scene. It is best with headphones', onclick: () => { activate(this); this.ear.on ? this.ear.stop() : this.ear.start() } }, 'Sound'); this.ear = new Listening(this)
    this.view = el('div', { class: 'view' }, this.poster, this.canvas, this.status = el('p', { class: 'status' }), this.chart, el('div', { class: 'corner' }, brightness(), this.lamp, this.horn, large(this)))
    this.editor = new Editor('Code of this scene. You can edit it.', (text, ms) => this.edited(text, ms)); this.code = this.editor.code
    this.problem = el('p', { class: 'problem', role: 'status', hidden: '' })
    this.sliders = el('div', { class: 'sliders' })
    this.note = el('p', { class: 'note' })
    this.reset = el('button', { type: 'button', class: 'reset', hidden: '', onclick: () => { const t = this.tabs[this.at]; t.code = t.start; this.open(this.at) } }, 'Undo edits')
    this.picker = this.tabs.length > 1 ? el('div', { class: 'tabs', role: 'tablist' }, ...this.tabs.map((t, i) => el('button', { type: 'button', role: 'tab', onclick: () => this.open(i) }, t.name))) : null
    this.blocks = this.hasAttribute('blocks') ? el('div', { class: 'blocks', role: 'group', 'aria-label': 'The blocks of this program' }) : null
    this.desk = el('div', { class: 'desk' }, el('div', { class: 'bar' }, this.picker, this.reset), this.note, this.blocks, el('pre', {}, this.code), this.problem)
    this.board = this.hasAttribute('graph') ? el('div', { class: 'graph scroll' }) : null
    if (this.hasAttribute('shelf')) this.shelf = this.stock()
    if (this.hasAttribute('ask') || this.hasAttribute('hands')) this.asker = new Asker(this, { hands: this.getAttribute('hands'), wake: () => { activate(this); this.stale = true }, write: lines => this.insert(lines), words: name => this.wordsFor(name) })
    // With the attribute trace, a click on anything says which line of the program has put it there.
    if (this.hasAttribute('trace')) this.finder = new Finder(this, { scene: () => ({ ...this.shown, text: this.text }), show: line => this.point_(line), wake: () => { activate(this); this.stale = true } })
    this.company = new Company(this, el)
    // With strip="open felt", the curves of the walk stand under the picture (strips.js).
    if (this.hasAttribute('strip')) import('./strips.js').then(m => { this.strip = new m.Strip(this, this.getAttribute('strip').split(' ')); this.view.after(this.strip.el); if (this.shown) this.curves() })
    this.view.append(this.company.board); this.append(this.view, this.company.el, this.desk, ...(this.asker ? [this.asker.el] : []), ...(this.finder ? [this.finder.el] : []), ...(this.shelf ? [this.shelf] : []), this.sliders, ...(this.board ? [this.board] : []), ...(caption ? [caption] : []))
    // With start="2" the scene opens at its second tab. Whoever stays there has changed nothing (see edits).
    this.at = this.first = +(this.getAttribute('start') ?? 1) - 1; this.write(this.tabs[this.at].code); this.note.innerHTML = this.tabs[this.at].note; this.mark(); this.contents()
    this.listen()
    demos.push(this); enroll(this)
  }

  mark() { this.picker && [...this.picker.children].forEach((b, i) => b.setAttribute('aria-selected', i === this.at)); const t = this.tabs[this.at]; this.reset.hidden = t.code === t.start }
  // On a phone, not all tabs fit side by side. The open one has to be in sight, also in a scene that opens at its last one.
  aim() { const row = this.picker, tab = row?.children[this.at]; if (!tab || row.scrollWidth <= row.clientWidth) return; const a = row.getBoundingClientRect(), b = tab.getBoundingClientRect(); row.scrollLeft += b.left + b.width / 2 - a.left - a.width / 2 }
  // With begins="0,57,home,rim", whoever opens a tab of a walk stands where one can see what this tab adds: at a second of it, or at a stretch. The scene itself opens at the beginning, and so does the large view.
  open(i) { this.at = i; const t = this.tabs[i]; this.write(t.code); this.note.innerHTML = t.note; this.mark(); this.aim(); this.contents(true); this.values = {}; this.wants = undefined; this.sprout = null; const from = this.getAttribute('begins')?.split(',')[i]?.trim(); this.restart(false, () => { if (from && from !== '0' && this.stage?.source?.walk) this.goTo(from, false) }) }
  // With the attribute blocks, the headings of a long program stand above it as buttons. A heading is a comment with four dashes: // ---- 4. Places and roads (3.5).
  // Those that do not stand in any tab before are marked, and the tab opens at the first of them.
  contents(jump = false) {
    if (!this.blocks) return
    const before = this.at > 0 ? new Set(this.tabs.slice(0, this.at).flatMap(t => t.start.split('\n')).map(l => l.trim())) : null
    const heads = this.text.split('\n').map((l, k) => ({ k, line: l.trim(), title: l.match(/^\s*\/\/ ---- (.+)$/)?.[1].replace(/ \(\d[^()]*\)/g, '').split(',')[0] })).filter(h => h.title).map(h => ({ ...h, fresh: !!before && !before.has(h.line) }))
    const go = (k, behavior = 'smooth') => { const pre = this.code.parentElement; pre.scrollTo({ top: k * 1.62 * parseFloat(getComputedStyle(this.code).fontSize), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : behavior }) }
    this.blocks.replaceChildren(...heads.map(h => el('button', { type: 'button', class: h.fresh ? 'fresh' : '', onclick: () => go(h.k) }, h.title)))
    if (jump) go(heads.find(h => h.fresh)?.k ?? 0, 'auto')
  }
  write(code) { this.editor.write(code); this.bars(); dials.forEach(d => d.dataset.for === this.id && d.sync()) }
  // With the attribute fresh, a bar at the left marks the lines to read first. They are those that do not stand in the tab before.
  // A program can also name them itself. Then the other lines are dimmed.
  bars() {
    if (!this.hasAttribute('fresh')) return
    const { idea } = this.tabs[this.at], before = this.at > 0 && new Set(this.tabs[this.at - 1].start.split('\n').map(l => l.trim())), says = l => /\w/.test(l)
    const lines = this.text.split('\n'), is = lines.map(l => says(l) && (idea ? idea.has(l.trim()) : before && !before.has(l.trim()))), runs = []
    lines.forEach((l, k) => { if (!says(l)) is[k] = !!is[k - 1] && (l.trim() !== '' || is[lines.findIndex((m, q) => q > k && says(m))]) })          // brackets go with the line above
    is.forEach((yes, k) => { if (yes) is[k - 1] ? runs.at(-1)[1]++ : runs.push([k, 1]) })
    // 1.62 is the height of a line in the program, as in the style of the page.
    this.code.style.background = runs.map(([k, n]) => `linear-gradient(#8ff0dd,#8ff0dd) 0 ${(1.62 * k + .1).toFixed(2)}em/3px ${(1.62 * n - .2).toFixed(2)}em no-repeat`).join()
    const em = k => (1.62 * k).toFixed(2) + 'em'
    this.code.style.setProperty('--dim', idea ? `linear-gradient(#0009 0 ${em(runs[0]?.[0] ?? 0)},${runs.map(([k, n], r) => `#000 ${em(k)} ${em(k + n)},#0009 ${em(k + n)} ${em(runs[r + 1]?.[0] ?? lines.length + 2)}`).join()})` : 'none')
  }
  edited(text, ms) { this.tabs[this.at].code = text; this.mark(); this.bars(); dials.forEach(d => d.dataset.for === this.id && d.sync()); clearTimeout(this.timer); this.timer = setTimeout(() => this.restart(), ms) }
  get text() { return this.editor.text }
  // The number that follows a piece of the code, and a way to change it. The dials in the text use both.
  number(find) { const i = this.text.indexOf(find), m = i < 0 ? null : this.text.slice(i + find.length).match(/^-?\d*\.?\d+/); return m && { at: i + find.length, value: m[0] } }
  put(find, value) { const n = this.number(find), t = this.text; if (!n || n.value === value) return; const text = t.slice(0, n.at) + value + t.slice(n.at + n.value.length); this.editor.write(text); this.edited(text, 30) }

  listen() {
    // Drag the picture to look around it. A short click is a click on the world.
    let drag = null
    this.canvas.addEventListener('pointerdown', e => { if (e.button) return; if (this.classList.contains('printed') && !this.dark) { this.alive(); return } drag = { x: e.clientX, y: e.clientY, turn: this.stage?.orbit.turn, tilt: this.stage?.orbit.tilt, far: 0 }; this.canvas.setPointerCapture(e.pointerId); activate(this) })
    this.canvas.addEventListener('pointermove', e => {
      this.point(e)
      if (!drag || !this.stage) return
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y
      drag.far = Math.max(drag.far, Math.hypot(dx, dy))
      this.stage.orbit.turn = drag.turn - dx * .006; this.stage.orbit.tilt = Math.min(1.2, Math.max(-.5, drag.tilt + (e.pointerType === 'touch' && !this.canvas.closest('.theater') ? 0 : dy * .004))); this.stale = true
    })
    this.canvas.addEventListener('pointerup', e => { if (drag && drag.far < 5) this.click(e); drag = null })
    this.canvas.addEventListener('pointercancel', () => drag = null)
    this.canvas.addEventListener('pointerleave', () => { this.pointer.on = false })
    // The arrow keys steer whoever seeks a goal, as seen from the camera. Other scenes leave the keys to the page.
    const held = new Set(), keys = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }
    const steer = () => {
      let right = 0, ahead = 0
      for (const k of held) { right += keys[k][0]; ahead += keys[k][1] }
      const c = this.stage.camera.position, l = this.stage.view?.look ?? this.stage.settings.look, d = [l[0] - c.x, l[2] - c.z], far = Math.hypot(...d) || 1, [x, z] = [d[0] / far, d[1] / far]
      this.pointer.steer = held.size ? { x: x * ahead - z * right, z: z * ahead + x * right } : null; this.touched = this.clock; this.session?.steer?.(this.pointer.steer)
    }
    this.canvas.tabIndex = 0; this.steer = () => held.size && steer()
    this.canvas.addEventListener('keydown', e => { if (!keys[e.key] || !this.session?.agents.some(a => a.part.keeps.length)) return; e.preventDefault(); held.add(e.key); activate(this); steer() })
    this.canvas.addEventListener('keyup', e => { if (held.delete(e.key)) steer() }); this.canvas.addEventListener('blur', () => { held.clear(); this.pointer.steer = null; this.session?.steer?.(null) })
    this.canvas.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); this.stage.orbit.zoom = Math.min(1.8, Math.max(.35, this.stage.orbit.zoom * Math.exp(e.deltaY * .004))); this.stale = true }, { passive: false })
  }

  pointer = { at: { x: 99, y: 0, z: 99 }, on: false }
  // Where does the line from the eye through the pointer meet the ground?
  point(e) {
    if (!this.stage) return
    const b = this.canvas.getBoundingClientRect(), { from, to } = this.stage.ray((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height)
    const s = this.stage.settings, ground = reader(s.ground ?? s.base ?? 0), at = hit(({ at: { x, z } }) => Math.max(ground(x, z), s.water ?? -99), from, to)
    if (at) Object.assign(this.pointer, { at: { x: at.x, y: at.y, z: at.z }, on: true }); else this.pointer.on = false
  }
  // Mark one line of the program, and scroll to it.
  point_(line) {
    const pre = this.code.parentElement; this.band ??= pre.appendChild(el('i', { class: 'band', 'aria-hidden': 'true' })); this.band.hidden = !line; if (!line) return
    const em = parseFloat(getComputedStyle(this.code).fontSize) * 1.62, top = (line - 1) * em
    this.band.style.top = `${top + this.code.offsetTop}px`; this.band.style.height = `${em}px`
    if (top < pre.scrollTop || top > pre.scrollTop + pre.clientHeight - 3 * em) pre.scrollTo({ top: Math.max(0, top - pre.clientHeight / 3) })
  }
  click(e) {
    this.point(e); this.touched = this.clock
    if (this.finder && this.graph) { const b = this.canvas.getBoundingClientRect(); if (this.finder.click(e.clientX - b.left, e.clientY - b.top)) { this.stale = true; return } }
    if (this.asker && this.session) { const b = this.canvas.getBoundingClientRect(); if (this.asker.click(e.clientX - b.left, e.clientY - b.top)) { this.stale = true; return } }
    if (this.session && this.struck(e)) { this.stale = true; return }
    if (!this.pointer.on || !this.session) return
    if (this.session.do) { this.company.act(this.pointer.at); this.stale = true; return }          // in a shared world, a click is something that everybody has to hear about
    const say = c => c.part.ons.click?.({ __proto__: c.context, at: this.pointer.at, world: this.session, self: c.self })
    try { this.graph.each(say) } catch (err) { this.fail(err) }
    this.stale = true
  }

  // A click on the ground is told to everybody. A hit is told only to the copy under the finger, and heard if it has a voice for that, also if the reader has not asked for sound before.
  struck(e) {
    const hit = this.graph.hits ? struck(this, e) : null; if (!hit) return false; const { node, at } = hit
    if (this.session.do) { if (this.ear.says(node, 'hit') && !this.ear.on) this.ear.start(); this.session.do('hit', { path: node.path, at }); this.touched = this.clock; return true }          // in a shared world everybody has to hear about it
    node.part.ons.hit?.({ __proto__: node.context, at, world: this.session, self: node.self, t: this.session.now }); this.touched = this.clock; if (!this.ear.says(node, 'hit')) return true
    if (!this.ear.on) this.ear.start(); this.session.ear?.(node, 'hit', at); return true
  }
  // The button Sound says what is the case.
  heard(on) { this.horn.setAttribute('aria-pressed', on) }

  // now: all at once, for whoever cannot wait. Usually, what grows and its land are worked out in small steps, some milliseconds in every picture (loop), and until then one sees what was there before. then: what to do when the scene stands.
  // If the reader has changed the program again before it has grown, this one is finished first. Otherwise nothing would ever be seen while somebody drags a number.
  restart(now = false, then = null) {
    if (!this.near) return
    if (ISLAND.test(this.tabs[this.at].code) && !this.asked && !window.__rest) { this.offer(); return }
    const waits = late(this.tabs[this.at].code, () => this.restart(now, then)); if (waits) { this.report(waits); return }
    if (this.sprout && !now) { this.sprout.again = { then }; return }
    const t0 = performance.now(); watch.clock?.begin()
    try { const got = run(this.tabs[this.at].code, this.id || 'demo', {}, { slowly: true }); this.given = got.where; this.sprout = { ...got, work: ahead(got.thing, got.where, got.said ?? undefined, Reverie, this.values), then, t0, program: performance.now() - t0 }; this.sprouts(now ? Infinity : 10) } catch (e) { this.sprout = null; this.fail(e) }
  }
  // A whole island takes some seconds, and more memory than anything else in the book. So its picture stands there until somebody asks for it.
  offer() {
    if (this.gate?.isConnected) return; this.gate = el('button', { type: 'button', class: 'offer', onclick: () => { this.asked = true; this.gate.remove(); activate(this); this.restart() } }, 'Make this night'); this.view.append(this.gate); this.report('It takes some seconds')
  }
  sprouts(ms) {
    const s = this.sprout, end = performance.now() + ms; if (!s) return
    try {
      for (;;) { const step = s.call(() => s.work.next()); if (step.done) { this.sprout = null; if (s.page) this.turned(s, ...step.value); else this.build(s, ...step.value); s.then?.(); break } if (performance.now() > end) { if (!this.graph) this.status.textContent = 'growing'; return } }
    } catch (e) { this.sprout = null; this.fail(e) }
    if (s.again) this.restart(false, s.again.then); else if (s.next) this.turnPage()
  }
  // A param of a page (systems.js) has another value. The new world is worked out in small steps, between the pictures, and until it is there one sees the old one. Whatever has not changed is taken from the store.
  // Who drags a slider asks for many worlds. The one that is being made is finished first, or nothing would ever be seen, and then the newest wish comes next.
  turnPage() {
    if (this.sprout) { if (this.sprout.page) this.sprout.next = true; return } const world = worldOf(this.shown.part), chosen = Object.fromEntries(Object.entries(this.values).filter(([n]) => world.lines[n]?.kind === 'param')); if (Object.entries(chosen).every(([n, v]) => world.get(n) === v)) return
    this.sprout = { call: this.guard, page: true, t0: performance.now(), work: scenesOf(world.change(chosen), this.shown.given, { was: this.shown.part }) }; this.sprouts(4)
  }
  turned({ t0 }, part, where) {
    const s = where.state; this.shown = { ...this.shown, part, where }; this.guard(() => { this.graph = compile(part, { seed: s.seed, ground: s.ground, habitat: s.habitat, values: this.values }); this.stage.set(where); this.stage.show(this.graph) }); this.begin()
    const world = worldOf(part), many = world.log.length, made = world.made.length; this.problem.hidden = true; this.report(`${made} of ${many} lines worked out again, in ${Math.max(1, Math.round(performance.now() - t0))} ms`); this.stale = true; this.dispatchEvent(new CustomEvent('turned', { detail: world }))
  }
  build({ says, call, t0, program }, thing, place) {
    const built = { program, grows: performance.now() - t0 - program }; let since = performance.now(); const done = name => { const now = performance.now(); built[name] = now - since; since = now }          // how long did each part of the work take? stats.js shows it
    const { part, where, exposure, film, tables } = call(() => partAndPlace(thing, place)), s = where.state; this.shown = { part, where, tables, given: worldOf(part) ? this.given : null }
    this.follow(false); this.exposure = exposure ?? null; this.film = film ?? null
    this.graph = call(() => compile(part, { seed: s.seed, ground: s.ground ?? s.base, habitat: s.habitat, values: this.values ?? {}, first: s.budget ? 120 : Infinity })); done('copies')
    const orbit = this.stage?.orbit ?? this.orbit
    call(() => { if (this.stage) this.stage.set(where); else this.stage = Object.assign(new Stage(where), { news: () => { this.stale = true } }) })
    if (orbit) this.stage.orbit = orbit; done('ground')
    this.guard = call; this.says = says; this.diary = new Map(); this.told = this.keeps = null; this.keep(s.journal ?? (this.hasAttribute('journal') ? 'traveler' : undefined))
    call(() => this.stage.show(this.graph)); done('surfaces')
    this.begin(); done('steps'); built.all = performance.now() - t0; built.lines = watch.clock?.detail() ?? null; this.built = built
    this.panel(); this.legs(); this.curves(); this.ahead = false
    this.problem.hidden = true; this.repaired(); this.hint()
    this.report(`${count(this.graph.total)} ${this.graph.total === 1 ? 'copy' : 'copies'}, built in ${Math.max(1, Math.round(performance.now() - t0))} ms`)
    this.drawGraph([])
    this.stale = true
    const t = this.tabs[this.at], whole = exposure && !film && t.code === t.start && t.print; this.classList.remove('printed')
    // wants: true or false after the reader has used the button. Before that, the program decides, and a small screen shows the finished print.
    if (this.wants === undefined && whole && innerWidth < 700) this.finished(); else if (this.wants ?? (exposure && !film && innerWidth >= 700 && !window.__rest)) this.follow(true)
  }
  // #region follow
  // True light for this picture (lightbox.js). The world holds still meanwhile. A program can ask for it, with show(expose(…)), and every scene of the book has a button for it.
  // rest: wait so many milliseconds, because a slider that moves has not arrived yet.
  async follow(on, rest = 0) {
    const was = this.dark; was?.dispose(); this.dark = null; this.lamp.setAttribute('aria-pressed', on); this.view.classList.toggle('lit', on); this.busy = on; this.stale = true; this.classList.remove('printed')
    if (!on) { if (was) this.status.textContent = 'the drawn picture'; return }
    const token = this.lit = {}, { Darkroom } = await import('./lightbox.js'); if (rest) await new Promise(done => setTimeout(done, rest))
    if (this.lit !== token || !this.stage || !this.follows) return
    this.dark = new Darkroom({ stage: this.stage, canvas: this.canvas, how: this.exposed, tell: words => { if (words !== this.status.textContent) this.status.textContent = words }, calm, fail: () => this.finished() })
  }
  get follows() { return this.lamp.getAttribute('aria-pressed') === 'true' }
  // How is the light followed? As the program says, or as usual.
  get exposed() { return this.exposure ?? expose(Reverie.part('none')).state }
  // The finished print of this program, as it came with the page: for small screens, and for cards that cannot follow the light. A touch brings the drawn picture.
  finished() {
    const t = this.tabs[this.at]; if (!t.print || t.code !== t.start || !this.exposure?.press && (Stage.style ?? 'ink') !== 'ink') return          // it was printed in ink, and the reader may have chosen another press
    if (this.poster && !this.poster.src.endsWith(t.print)) this.poster.src = t.print; this.classList.add('printed'); this.status.textContent = 'finished print. Touch it'
  }
  // The print goes away, and the scene itself is there.
  alive() { if (this.classList.contains('printed')) { this.classList.remove('printed'); this.status.textContent = 'the drawn picture'; this.stale = true } }
  // #endregion
  // A place can ask for a journal, with .journal('traveler'). It stands below the program, as long as the program asks for it.
  // In the text of a chapter, the option journal of a demo asks for one in all of its tabs.
  keep(who) {
    if (this.journal?.who === who) return
    this.journal?.el.remove(); this.journal = who ? new Journal(this, who) : null
    if (who) this.sliders.before(this.journal.el)
  }
  // Let go of the world. The program, the sliders, the tab and the direction of the view stay, and the scene is built again when it comes near.
  leave() {
    if (!(this.near || this.sprout || this.stage || this.shown)) return
    this.sprout = this.playing = this.hurries = null; this.ear.leave(); this.session?.stop?.(); this.follow(false); this.orbit = this.stage?.orbit ?? this.orbit; this.stage?.dispose(); this.asker?.leave(); this.finder?.leave(); this.journal?.leave()
    for (const k of ['stage', 'graph', 'session', 'shown', 'given', 'guard', 'says', 'diary', 'exposure', 'film', 'built', 'slip']) this[k] = null
    for (const c of this.view.querySelectorAll('canvas')) c.width = c.height = 1; this.classList.remove('drawn'); this.near = false; afresh(this)
  }
  begin() {
    const s = this.stage.settings; this.session?.stop?.(); this.slip = null
    this.session = this.stage.session = sessionFor(this.shown, this.graph, { onSlip: (name, like) => { this.slip = { name, like }; this.hint() }, height: reader(s.ground ?? s.base ?? 0), land: s.ground ?? s.base ?? 0, water: s.water ?? -Infinity, diary: this.diary, onChange: () => { this.stage.show(this.graph); this.stale = true } })
    if (this.session.agents.length) this.guard(() => this.session.warm(5)); this.company.begin(); this.graph.hits = false; this.graph.each(n => { if (n.part.voices?.hit || n.part.ons.hit) this.graph.hits = true }); this.horn.hidden = this.ear.mute; this.guard(() => this.ear.begin())
  }
  // #region stretches
  // A scene with a walk gets one button for each stretch of it. The world runs there without being drawn, so that everything has happened that happens on the way.
  legs() {
    const walk = this.stage?.source?.walk, list = walk?.stretches ?? [], names = list.map(q => q.name).join(' '); if (names === (this.stretches?.names ?? '')) return
    this.stretches?.remove(); this.stretches = null; if (list.length < 2 || this.hasAttribute('strip')) return
    this.stretches = el('div', { class: 'choice legs', role: 'group', 'aria-label': 'Begin at a stretch of the walk' }, el('span', {}, 'Begin at'), el('div', {}, ...list.map(({ name }) => el('button', { type: 'button', onclick: () => { activate(this); this.goTo(name) } }, name)))); this.stretches.names = names; this.view.after(this.stretches)
  }
  curves() { const t = this.tabs[this.at]; this.strip?.load(t.code === t.start ? t.curves : null) }
  // where: the name of a stretch, or a second of the walk. chosen: the reader has asked for it, so the large view begins there as well.
  async goTo(where, chosen = true) {
    const { walk } = this.stage.source, named = Number.isNaN(+where), second = named ? walk.when(where) + (where === walk.stretches[0].name ? 0 : .6) : +where, name = named ? where : walk.where(second) ?? `second ${Math.round(second)}`, token = this.hurries = {}, far = { at: { x: 999, y: 0, z: 999 }, on: false }, mark = () => this.stretches?.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', chosen && b.textContent === name)); mark()
    const self = () => this.graph?.find(this.stage.source.walker)[0]?.self; if ((self()?.gone ?? 0) > second || !self()) this.restart(true); this.ahead = chosen && second > 0; if (!self()) { this.hurries = null; return }
    const { session, graph, stage } = this, decks = stateOf(stage.settings.ground ?? stage.settings.base)?.decks?.filter(d => d.name).flatMap(d => graph.find(d.name)) ?? [], were = decks.map(n => n.matrix); const ear = session.ear; session.ear = null; let clock = performance.now(), n = 0; const before = session.now
    // What moves on a deck asks for its place at every step, so these few parts are put where they are now. All others wait for the next picture.
    while ((self().gone ?? 0) < second && n++ < 12000) { instant.walked = (self().gone ?? 0) / stage.source.walk.seconds; session.tick(.05, far); for (const d of decks) d.matrix = graph.settle(d); if (performance.now() - clock > 70) { this.status.textContent = `on the way: second ${Math.round(self().gone)} of ${Math.round(second)}`; await new Promise(done => setTimeout(done)); if (this.hurries !== token || this.session !== session) { session.ear = ear; return } clock = performance.now() } }
    decks.forEach((d, i) => { d.matrix = were[i] }); session.ear = ear; this.touched = this.clock = (this.clock ?? 3) + session.now - before; stage.walked = stage.reached = second / stage.source.walk.seconds; if (stage.turning) stage.weather(); stage.view = null; this.hurries = null; this.report(name); this.stale = true
  }
  // #endregion
  // An endless scene counts what exists right now.
  tally() {
    const t = this.session?.tiler
    if (!t || t.made + t.forgotten + t.count === this.told) return
    this.told = t.made + t.forgotten + t.count; this.keeps ||= this.session.agents.some(n => n.part.remembers); const lines = this.diary.size
    this.report(`${count(t.count)} tiles, ${count(this.graph.total)} copies. ${count(t.made)} made, ${count(t.forgotten)} forgotten${this.keeps ? `. The diary has ${lines} ${lines === 1 ? 'line' : 'lines'}` : ''}`)
  }
  // A small map in the corner: the tiles that exist, those that wait, and whoever they are made around. The view points up.
  drawChart() {
    const c = this.chart, t = this.session?.tiler, k = Math.min(devicePixelRatio || 1, 2), W = c.clientWidth
    c.hidden = !t; if (!t || !W) return
    if (c.width !== Math.round(W * k)) c.width = c.height = Math.round(W * k)
    const lines = [...this.graph.roaming].sort((a, b) => b.roams.near - a.roams.near), eye = lines[0]?.eye(this.session.now); if (!eye) return
    const g = c.getContext('2d'), s = W / 2 / (lines[0].roams.far + lines[0].roams.side * .6), cam = this.stage.camera.position, look = this.stage.view?.look ?? this.stage.settings.look, turn = Math.atan2(look[0] - cam.x, look[2] - cam.z)
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, W); g.save(); g.translate(W / 2, W / 2); g.rotate(turn + Math.PI); g.scale(s, s); g.translate(-eye[0], -eye[1])
    lines.forEach((l, n) => {
      const { side } = l.roams, edge = 1 / s
      for (const { tile, kids } of l.tiles.values()) { g.fillStyle = kids.length ? ['#ffc04a', '#ff7fae', '#8ff0dd', '#b9a5ff'][n % 4] : '#fffdf4'; g.globalAlpha = lines.length > 1 ? .34 : .88 - .3 * (tile.zone ?? 0); g.fillRect(tile.i * side + edge * .6, tile.j * side + edge * .6, side - 1.2 * edge, side - 1.2 * edge) }
      g.globalAlpha = .9; g.strokeStyle = '#fffdf4'; g.lineWidth = edge
      for (const q of [...t.queue, ...t.work ? [t.work] : []]) if (q.line === l) g.strokeRect(q.tile.i * side + edge, q.tile.j * side + edge, side - 2 * edge, side - 2 * edge)
    })
    g.restore(); g.globalAlpha = 1; g.translate(W / 2, W / 2)
    g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 7); g.lineTo(0, 3.5); g.lineTo(-6, 7); g.closePath(); g.fillStyle = '#d23a22'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#1d1838'; g.stroke()
  }
  // On a repair bench, a tab is ticked once its code runs.
  repaired() { if (!this.hasAttribute('repair') || !this.picker) return; const b = this.picker.children[this.at]; if (!b.dataset.ok) { b.dataset.ok = '1'; b.setAttribute('aria-label', `${b.textContent}, repaired`) } }
  // More lines for the part that is shown. They go behind its last .emit().
  insert(lines) {
    const rows = this.text.split('\n'), i = rows.findLastIndex(r => /^\s*(\.emit\(|show\(part\()/.test(r))
    if (i < 0) return
    const end = /,\s*$/.test(rows[i]) ? ',' : ''
    rows[i] = rows[i].replace(/,\s*$/, ''); rows.splice(i + 1, 0, ...lines.split('\n').map(l => '  ' + l)); rows[i + lines.split('\n').length] += end
    const text = rows.join('\n'); this.editor.write(text); this.edited(text, 30)
  }
  // How does this program write the part with this name? Look at what every .emit( receives first: a name of its own, or a call such as kit.wick().
  wordsFor(name) {
    const text = this.text, found = []
    for (const m of text.matchAll(/\.emit\(/g)) { let deep = 0, k = m.index + 6; for (; k < text.length; k++) { const c = text[k]; if ('([{'.includes(c)) deep++; else if (')]}'.includes(c)) { if (!deep) break; deep-- } else if (c === ',' && !deep) break } found.push(text.slice(m.index + 6, k).trim()) }
    return found.find(w => w === name) ?? found.find(w => new RegExp(`\\b${name}\\b`).test(w)) ?? (name in Reverie.kit ? `kit.${name}()` : name)
  }
  // The shelf of a sandbox: click a picture, and its part joins the scene.
  stock() {
    const add = line => this.insert(line)
    return el('div', { class: 'shelf' }, ...Object.entries(SHELF).map(([name, line]) => el('button', { type: 'button', title: line, onclick: () => add(line) }, stamp('kit', name), name)))
  }
  // A name that nobody has, and that is nearly the name of somebody. The scene runs, and only this one rule finds nobody.
  hint() {
    if (!this.slip) return; const { name, like } = this.slip; this.problem.hidden = false; this.problem.classList.add('hint')
    this.problem.replaceChildren(el('b', {}, `Nobody here is called '${name}'.`), ` The scene runs, but whoever looks for '${name}' finds nobody. Did you mean '${like}'?`)
  }
  fail(e) {
    this.problem.hidden = false; this.problem.classList.remove('hint')
    this.problem.replaceChildren(el('b', {}, `${e.line > 0 ? `Line ${e.line}: ` : ''}${e.message}`), ...(e.hint ? [document.createElement('br'), e.hint] : []))
  }
  // The line in the corner of the picture. A program can say something there itself: the third argument of show() returns amounts, or a sentence.
  report(text) {
    const got = this.says && this.guard(() => this.says({ p: slidersOf(this.graph.values), t: this.clock ?? 0, walked: this.stage?.walked ?? 0, sent: 0, orders: 0, ...this.stage?.told })), short = v => typeof v === 'number' ? String(+v.toFixed(Math.abs(v) < 10 ? 2 : 1)) : v
    this.status.classList.toggle('says', !!this.says)
    const line = got ? typeof got === 'object' ? Object.entries(got).map(([name, v]) => `${name} ${short(v)}`).join(', ') : String(got) : text
    if (this.status.textContent !== line) this.status.textContent = line
  }

  panel() {
    const params = Object.entries(this.graph.params), key = params.map(([n, p]) => n + JSON.stringify([stateOf(p).min, stateOf(p).max, stateOf(p).options])).join()
    if (key === this.panelKey) return
    this.panelKey = key
    this.sliders.replaceChildren(...params.map(([name, p]) => {
      const s = stateOf(p), id = `${this.id}-${name}`, about = Object.assign({}, ...(s.docs ?? []).map(d => typeof d === 'function' ? d({ ...s }) : d)).summary
      if (s.options) return el('label', { for: id }, el('span', {}, name), el('select', { id, onchange: e => this.slide(name, e.target.value) }, ...s.options.map(o => { const x = el('option', { value: o }, o); if (o === this.graph.values[name]) x.selected = true; return x })), about ? el('small', {}, about) : null)
      const play = s.play ? el('button', { type: 'button', class: 'play', 'aria-label': `Play ${name}`, onclick: () => this.play(name, s) }, '▶') : null
      const whole = Number.isInteger(s.min) && Number.isInteger(s.max) && s.max - s.min > 2, out = el('output', { for: id }, String(this.graph.values[name]))
      return el('label', { for: id }, el('span', {}, play, name, ' ', out), el('input', { id, type: 'range', min: s.min, max: s.max, step: s.step ?? (whole ? 1 : (s.max - s.min) / 100), value: this.graph.values[name], oninput: e => { out.textContent = String(+(+e.target.value).toFixed(2)); this.slide(name, +e.target.value) } }), about ? el('small', {}, about) : null)
    }))
  }
  // Move a slider from one end to the other by itself.
  play(name, s) {
    const input = this.sliders.querySelector(`#${CSS.escape(this.id + '-' + name)}`), t0 = performance.now(), token = this.playing = {}
    const step = () => {
      const u = Math.min(1, (performance.now() - t0) / 1000 / s.play), grain = s.step ?? 1, v = +(Math.round((s.min + (s.max - s.min) * u) / grain) * grain).toFixed(6)
      if (this.playing !== token || !this.isConnected) return
      input.value = v; input.dispatchEvent(new Event('input')); this.playing = token
      if (u < 1) requestAnimationFrame(step)
    }
    step()
  }
  slide(name, value) {
    this.playing = null
    this.values = { ...this.values, [name]: value }
    activate(this); if (!this.graph) return          // it has been let go, or it is broken. The next world gets this value
    if (this.shown && worldOf(this.shown.part)?.lines[name]?.kind === 'param') { if (name === 'wind') this.stage.source.windy = this.stage.settings.windy = value; this.turnPage(); this.alive(); return }          // what blows in the wind follows at once
    try {
      const t0 = performance.now(), r = this.guard(() => this.graph.update({ [name]: value }))
      if (r.stale.length) { this.guard(() => this.stage.show(this.graph)); this.begin() }          // a slider that only the place or a live lambda reads changes no copy, and the world goes on
      this.problem.hidden = true
      this.report(`${count(r.rebuilt)} of ${count(r.total)} copies rebuilt, in ${Math.max(1, Math.round(performance.now() - t0))} ms`)
      this.drawGraph(r.stale, name); this.stale = true; this.alive(); if (this.follows) this.follow(true, 350)
    } catch (e) { this.fail(e) }
  }

  // The graph: one box per .emit() line. Boxes that had to run again light up.
  drawGraph(stale, moved) {
    if (!this.board) return
    const sites = this.graph.sites, rows = {}, depth = s => { const up = sites.find(o => o.id === s.up), refs = sites.filter(o => s.refs.has(o.name)); return 1 + Math.max(-1, up ? depth(up) : -1, ...refs.map(depth)) }
    const params = Object.keys(this.graph.params)
    sites.forEach(s => (rows[depth(s) + 1] ??= []).push({ id: s.id, name: s.name, copies: s.copies, reads: [...s.reads], up: s.up, refs: [...s.refs], live: [...s.live] }))
    rows[0] = params.map(p => ({ id: 'p:' + p, name: p, param: true, reads: [], refs: [] }))
    const W = 118, H = 42, gx = 46, gy = 12, cols = Object.keys(rows).length, tall = Math.max(...Object.values(rows).map(r => r.length)), spot = {}
    Object.values(rows).forEach((r, c) => r.forEach((s, i) => spot[s.id] = [12 + c * (W + gx), 12 + (tall - r.length) * (H + gy) / 2 + i * (H + gy)]))
    const find = name => sites.find(s => s.name === name)?.id, all = Object.values(rows).flat(), hot = new Set([...stale.flatMap(n => sites.filter(s => s.name === n).map(s => s.id)), ...(moved ? ['p:' + moved] : [])])
    const wire = (a, b, cls) => { if (!spot[a] || !spot[b]) return ''; const [x, y] = spot[a], [u, v] = spot[b], x1 = x + W, y1 = y + H / 2, y2 = v + H / 2, m = (x1 + u) / 2, on = hot.has(a) && hot.has(b); return `<path class="${cls}${on ? ' hot' : ''}" marker-end="url(#${this.id}-${on ? 'hot' : 'tip'})" d="M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${u - 7} ${y2}"/>` }
    const w = 24 + cols * W + (cols - 1) * gx, h = 24 + tall * (H + gy) - gy
    const safe = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';')
    this.board.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="The graph of this scene"><defs>${['tip', 'hot'].map(k => `<marker id="${this.id}-${k}" class="${k}" viewBox="0 0 8 8" refX="1" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0 8 4 0 8z"/></marker>`).join('')}</defs>${all.map(s => s.reads.map(p => wire('p:' + p, s.id, 'reads')).join('') + s.refs.map(r => wire(find(r), s.id, 'refs')).join('') + (s.up ? wire(s.up, s.id, 'inside') : '')).join('')}${all.map(s => { const [x, y] = spot[s.id]; return `<g class="${s.param ? 'param' : 'site'}${hot.has(s.id) ? ' hot' : ''}"><rect x="${x}" y="${y}" width="${W}" height="${H}" rx="${s.param ? 21 : 7}"/><text x="${x + W / 2}" y="${y + (s.param ? 26 : 18)}">${safe(s.name)}</text>${s.param ? '' : `<text class="n" x="${x + W / 2}" y="${y + 33}">${count(s.copies)} ${s.copies === 1 ? 'copy' : 'copies'}${s.live.length ? ', live' : ''}</text>`}</g>` }).join('')}</svg>`
  }

  frame(now) {
    const t = now / 1000, dt = Math.min(.05, t - (this.last ?? t)); this.last = t
    if (!this.hurries) this.advance(dt, calm && !this.stale ? 0 : dt)
  }
  // The clock goes on. A film is shown as it will be shot: picture after picture, with its own camera, and over again from the start. Returns the time that the picture shows.
  moment(on) {
    this.clock = (this.clock ?? 3) + on; this.steer()
    const shot = this.film?.picture(Math.floor((this.clock - 3) * this.film.state.rate + 1e-6) % this.film.count); if (shot) this.stage.view = { ...shot.view, exact: true }
    return shot?.t ?? this.clock
  }
  // One step of the world without a picture: for a film in true light (theater.js).
  silently(dt) { const t = this.moment(dt); this.guard(() => { this.stage.tick(t, dt, this.pointer); this.ear.step(dt) }) }
  // One step of the world, and its picture. dt: how much time passes for whoever acts. on: how far the clock goes on that moves everything else.
  advance(dt, on = dt) {
    if (!this.stage || !this.graph) return
    const box = this.view.getBoundingClientRect()
    if (!box.width) return
    const [w, h] = pixels(box, this.dark ? 1 : tempo.quality); Stage.fine = forced.size ? 1 : .3 + .7 * tempo.quality          // what has grown gets fewer triangles, too, and small things end sooner
    if (this.classList.contains('printed') && !this.dark) { this.busy = this.stale = false; this.classList.add('drawn'); return }
    if (this.dark) { held = performance.now(); this.dark.most = forced.most ? 1.1e6 : 3e5; try { this.busy = this.dark.frame(w, h, this.stale); this.stale = false; this.classList.add('drawn') } catch (e) { console.error(e); this.follow(false) } return }
    const t = this.moment(on)
    let skipped; const begun = performance.now()
    try { this.guard(() => { this.stage.tick(t, dt, this.pointer); this.journal?.look(dt); skipped = this.stage.draw(this.canvas, w, h) === false; this.asker?.look(dt); this.finder?.look(); this.ear.step(dt) }); this.classList.add('drawn'); if (this.built && !skipped) this.built.picture ??= performance.now() - begun } catch (e) { this.fail(e); this.graph = null; console.error(e) }
    this.stale = !!skipped && this.stale; this.tally(); if (this.strip && this.stage.source.walk) this.strip.now(this.graph.find(this.stage.source.walker)[0]?.self?.gone ?? this.stage.reached * this.stage.source.walk.seconds); this.company.look(); this.company.signs(this.stage); if (this.session?.do && (!calm || this.session.stirring)) this.stale = true; if (this.says && !skipped) { const words = String(this.says), lately = /\bwalked\b/.test(words) ? Math.floor(this.stage.walked * (this.stage.source.walk?.seconds ?? 100)) : /\bsent\b/.test(words) ? this.stage.told?.sent : this.lately; if (this.lately !== lately) { this.lately = lately; this.report('') } } if (this.chart) this.drawChart()
    // Less motion: whoever was sent on a way may arrive, and whoever has not finished its work may finish it. But some walk up and down for ever, and they rest after a minute.
    const sent = this.clock - (this.touched ?? 0) < 60
    if (calm && (this.session?.tiler?.waiting || this.session?.agents.some(a => sent && a.self.goal && !a.self.goal.own || a.self.busy || this.pointer.steer))) this.stale = true
  }
}
export const count = n => n.toLocaleString('en-US')
// How many pixels a picture has. forced: the theater asks for a certain size, for a photograph or a film, or for more pixels than usual.
export const forced = { size: null, most: 0 }
// share: fewer pixels for a computer that is slow. A picture that stands still has all of them.
export const pixels = (box, share = tempo.quality) => {
  if (forced.size) return forced.size
  const scale = Math.min(devicePixelRatio || 1, 2) * share * (window.__size ?? 1), want = box.width * box.height * scale * scale, k = scale * Math.min(1, Math.sqrt((forced.most || 1.7e6) / want))
  return [Math.max(200, Math.round(box.width * k / 2) * 2), Math.max(140, Math.round(box.height * k / 2) * 2)]
}

// Find or restore the position of the caret, counted in characters.
function caret(root, at) {
  const sel = getSelection()
  if (at === undefined) { if (!sel.rangeCount) return 0; const r = sel.getRangeAt(0).cloneRange(); r.selectNodeContents(root); r.setEnd(sel.focusNode, sel.focusOffset); return r.toString().length }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let node, left = at
  while ((node = walker.nextNode())) { if (left <= node.length) { sel.collapse(node, left); return } left -= node.length }
}

function tell(word) {
  tooltip ??= document.body.appendChild(el('div', { class: 'tip', role: 'tooltip', hidden: '' }))
  if (!word) { tooltip.hidden = true; return }
  const w = word.dataset.word, info = lookup(w.replace(/^\./, ''), w[0] === '.', word.dataset.in)
  if (!info) return
  tooltip.replaceChildren(el('b', {}, info.title), document.createElement('br'), info.text); tooltip.hidden = false
  const b = word.getBoundingClientRect(), t = tooltip.getBoundingClientRect()
  tooltip.style.left = Math.max(8, Math.min(innerWidth - t.width - 8, b.left)) + 'px'
  tooltip.style.top = (b.top - t.height - 8 > 4 ? b.top - t.height - 8 : b.bottom + 8) + scrollY + 'px'
}

// ---------------------------------------------------------------- numbers inside a sentence

// <num-dial data-for="demo" data-find="ring(">11</num-dial> shows a number of the demo's code. Drag it, and the code follows.
class Dial extends HTMLElement {
  connectedCallback() {
    if (this.ready) return
    this.ready = true; dials.push(this); this.tabIndex = 0; this.setAttribute('role', 'slider'); this.setAttribute('aria-label', this.getAttribute('label') ?? this.dataset.find)
    this.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); this.focus({ preventScroll: true }); const d = this.demo; scrub(e, this.textContent, v => { d.put(this.dataset.find, v); activate(d) }) })
    this.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!k) return; e.preventDefault(); const t = this.textContent, p = (t.split('.')[1] ?? '').length; this.demo.put(this.dataset.find, (Math.max(0, +t + k * 10 ** -p)).toFixed(p)) })
    this.sync()
  }
  get demo() { return document.getElementById(this.dataset.for) }
  sync() { const n = this.demo?.number?.(this.dataset.find); if (n) { this.textContent = n.value; this.setAttribute('aria-valuenow', n.value) } }
}

// ---------------------------------------------------------------- cells: a value beside every line

const round = v => Number.isFinite(v) ? String(+v.toFixed(4)) : String(v)
function describe(v, deep = 0) {
  if (typeof v === 'number') return round(v)
  if (typeof v === 'string') return `'${v}'`
  if (v === null || v === undefined || typeof v === 'boolean') return String(v)
  const kind = typeof v === 'object' || typeof v === 'function' ? kindOf(v) : null
  if (kind === 'atlas') { const names = Object.keys(stateOf(v).lines); return `a page of ${names.length} line${names.length === 1 ? '' : 's'}: ${names.slice(0, 6).join(', ')}${names.length > 6 ? ' …' : ''}` }
  if (kind && 'inShort' in v) return v.inShort          // whoever can say in a few words what he is: a world, a map, a life. A part or a kernel complains if somebody reads a word that it does not know, but not about 'in'
  if (kind === 'field') return curveOf(v)
  if (kind === 'trace') return curvesOf(v)
  if (kind === 'arrangement') { let n = 0; compile(Reverie.part('cell').emit(Reverie.part('dot'), v)).each(c => c.name === 'dot' && n++); return `${n} spots` }
  if (kind === 'shape') return `a shape of ${count(v.mesh().index.length / 3)} triangles`
  if (kind === 'part' && stateOf(v).table) return `a grammar with the names ${v.names.join(', ')}`
  if (kind === 'part') { const s = stateOf(v), set = Object.entries(s.set).filter(([k]) => k !== 'shape').map(([k, x]) => `${k} ${typeof x === 'function' ? 'ƒ' : describe(x, 1)}`); return `part '${s.name}'${s.set.shape ? ', a shape' : ''}${set.length ? ', ' + set.join(', ') : ''}${s.emits?.length ? `, emits ${s.emits.length}` : ''}` }
  if (kind === 'picture') return `a picture: ${v.formula}`
  if (kind === 'tables') return v.names.length ? `a world with ${v.names.length === 1 ? "one table" : `${v.names.length} tables`}` : "a world without tables"
  if (kind === 'sites') return `sites, one in each cell of ${stateOf(v).spacing} m`
  if (kind === 'silhouette') return deep ? 'a silhouette' : shapeOf(v)
  if (kind && !['function', 'object', 'array', 'list'].includes(kind)) return `a ${kind}`
  if (typeof v === 'function') return 'a function'
  if (Array.isArray(v) || ArrayBuffer.isView(v)) { const a = [...v].slice(0, 6).map(x => describe(x, deep + 1)); return `[${a.map(x => x.textContent ?? x).join(', ')}${v.length > 6 ? ', …' : ''}]` }
  if (v && typeof v === 'object') return deep ? '{…}' : `{ ${Object.entries(v).slice(0, 5).map(([k, x]) => `${k}: ${describe(x, 1)}`).join(', ')} }`
  return String(v)
}
// A silhouette is shown as what it is, 20 dots high, and black in both themes.
function shapeOf(v) {
  const s = el('span', { class: 'spark' }), n = v.cells, d = v.rows.map((r, j) => [...r].map((c, i) => c === '#' ? `M${i} ${j}h1.05v1.05h-1.05z` : '').join('')).join('')
  s.innerHTML = `<svg viewBox="-1 -1 ${n + 2} ${n + 2}" width="22" height="22"style="background:#fffdf4" role="img" aria-label="A black shape of ${v.black} squares"><path style="fill:#1d1838;stroke:none" d="${d}"/></svg>`
  return s
}
// A field is shown as a curve: its values along x, from -8 to 8.
function curveOf(f) {
  const v = Array.from({ length: 81 }, (_, i) => f.at(-8 + i * .2, 0)), lo = Math.min(...v), hi = Math.max(...v), y = q => 18 - (hi - lo < 1e-9 ? .5 : (q - lo) / (hi - lo)) * 16
  const s = el('span', { class: 'spark' }); s.innerHTML = `<svg viewBox="0 0 120 20" width="120" height="20" role="img" aria-label="Values from ${round(lo)} to ${round(hi)}"><path d="M${v.map((q, i) => `${(i * 1.5).toFixed(1)} ${y(q).toFixed(1)}`).join('L')}"/></svg> ${round(lo)} to ${round(hi)}`
  return s
}
// A worksheet is worked out when it comes near. Some of them let it rain, and a page that did all of them at the start would open late.
const sheets = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { sheets.unobserve(e.target); e.target.work() } }), { rootMargin: '900px 0px' })
// What a circuit has felt and wanted while it ran alone: one curve for each name, over the whole time.
function curvesOf(v) {
  const s = el('span', { class: 'spark' })
  s.innerHTML = v.names.map(name => { const list = v.of(name), n = Math.min(80, list.length), pick = Array.from({ length: n }, (_, i) => list[Math.round(i / (n - 1) * (list.length - 1))]), hi = Math.max(1, ...pick.map(Math.abs)); return `<span class="curve">${name} <svg viewBox="0 0 80 20" width="80" height="20" role="img" aria-label="${name}, from ${round(list[0])} to ${round(list.at(-1))}"><path d="M${pick.map((q, i) => `${(i * 79 / (n - 1)).toFixed(1)} ${(18 - 16 * Math.abs(q) / hi).toFixed(1)}`).join('L')}"/></svg></span>` }).join(' ')
  return s
}
class Cell extends HTMLElement {
  connectedCallback() {
    if (this.ready) return
    this.ready = true
    const src = this.querySelector('script'), start = src.textContent.replace(/^\n+|\s+$/g, '')
    src.remove()
    let timer
    this.editor = new Editor('A worksheet: lines of code with their values. You can edit them.', (_, ms) => { this.reset.hidden = this.editor.text === start; clearTimeout(timer); timer = setTimeout(() => this.work(), ms) })
    this.out = el('div', { class: 'values', role: 'log', 'aria-live': 'off' })
    this.reset = el('button', { type: 'button', class: 'reset', hidden: '', onclick: () => { this.editor.write(start); this.reset.hidden = true; this.work() } }, 'Undo edits')
    this.prepend(el('div', { class: 'cell' }, el('pre', {}, this.editor.code), this.out, this.reset))
    this.editor.write(start); sheets.observe(this)
  }
  work() {
    if (late(this.editor.text, () => this.work())) return
    const rows = this.editor.text.split('\n'), groups = []
    rows.forEach((r, i) => /^(\s|[.)\]}]|$)/.test(r) && groups.length ? groups.at(-1).to = i : groups.push({ from: i, to: i }))
    for (const g of groups) while (g.to > g.from && !rows[g.to].trim()) g.to--
    const lines = rows.slice(), values = []
    for (const g of groups) {
      const text = rows.slice(g.from, g.to + 1).join('\n'), name = text.match(/^(?:const|let)\s+(\w+)\s*=/)?.[1]
      if (!text.trim() || /^\/\//.test(text)) continue
      if (name) { const [, code, note] = rows[g.to].match(/^(.*?)(\s+\/\/.*)?$/); lines[g.to] = `${code};__out(${g.to}, () => ${name})${note ?? ''}` }      // a comment at the end stays at the end
      else if (!/^(const|let|for|if|function|while)\b/.test(text)) { const tail = rows[g.to].match(/^(.*?)(\s*\/\/.*)?$/); lines[g.from] = `__out(${g.from === g.to ? g.to : g.to}, () => (` + (g.from === g.to ? tail[1] : lines[g.from]); if (g.from !== g.to) lines[g.to] = tail[1]; lines[g.to] += '))' }
    }
    this.out.replaceChildren()
    const put = (line, v, bad) => { const p = el('p', { style: `--line:${line}`, class: bad ? 'bad' : '' }); p.append(v); this.out.append(p) }
    try { run(`const __out = (l, f) => { try { __put(l, f()) } catch (e) { __put(l, e, 1) } }\n${lines.join('\n')}\nshow(part('none'))`, (this.id || 'cell') + '-cell', { __put: (l, v, bad) => put(l, bad ? `${v.message}${v.hint ? '. ' + v.hint : ''}` : describe(v), bad) }) } catch (e) { put(Math.max(0, (e.line ?? 1) - 2), `${e.message}${e.hint ? ' ' + e.hint : ''}`, true) }
    const all = [...this.out.children], line = p => +p.style.getPropertyValue('--line'); all.sort((a, b) => line(a) - line(b)).at(-1)?.classList.add('last')          // nothing stands below the last answer, so it may need several lines
  }
}

// ---------------------------------------------------------------- which demo is drawn

// Scenes are built as they come near. Only the one in the middle of the window moves. A long page would fill the memory,
// so no more than this many are kept, and fewer on a phone: beyond that, those that were left longest ago are let go.
const KEPT = window.__kept ?? (innerWidth < 700 ? 4 : 8), queue = []
const near = new IntersectionObserver(list => {
  for (const e of list) {
    const d = e.target; d.close = e.isIntersecting; if (e.boundingClientRect.height) d.tall = e.boundingClientRect.height
    if (d.close) {
      if (!d.near) { d.near = true; queue.push(d); d.aim?.() } else if (d.blank) { d.blank = false; d.stale = true; d.flats.forEach(f => f.draw()) }
      continue
    }
    d.left = performance.now()
    // An instrument keeps its world and what the reader has done with it. Only its pictures and its meshes on the graphics card are given back, and made again later.
    if (d.set) { d.blank = true; for (const v of d.scenes) v.stage?.rest?.(); for (const c of [...d.scenes.flatMap(v => [v.canvas, v.sheet]), ...d.flats.map(f => f.canvas)]) c.width = c.height = 1 }
  }
  const built = demos.filter(d => d.stage), far = built.filter(d => !d.close).sort((a, b) => a.left - b.left)
  far.slice(0, Math.max(0, built.length - KEPT)).forEach(d => d.leave())
}, { rootMargin: '900px 0px' })
const seen = new IntersectionObserver(list => list.forEach(e => { e.target.visible = e.isIntersecting ? e.intersectionRatio : 0; if (e.boundingClientRect.height) e.target.tall = e.boundingClientRect.height }), { threshold: [0, .1, .3, .6, 1] })
let quality = 1, slow = 0, fast = 0, before = 0, patience = 240, raised = -1e9
// How fast is the page? fixed: how many of the pixels somebody has chosen in stats.js, or 0 if the page may decide by itself. begin and look hear about every picture.
export const tempo = { fixed: 0, begin: null, look: null, get quality() { return tempo.fixed || quality } }
export const enroll = d => { drawn.push(d); near.observe(d); seen.observe(d) }
// Whoever has been let go wants to hear anew when he comes near, also if he has never been away in between.
export const afresh = d => { near.unobserve(d); near.observe(d) }

// #region chapters
// A page that shows one chapter at a time says which one it is, with the event 'chapter'. Whoever leaves a chapter keeps what he has written into it: programs, numbers, sliders. What has been worked out from them is let go, with worlds, copies, meshes and pictures.
// When he comes back, a scene shows its still and wakes up as on the first visit. The chapter before stays awake, so that going back and forth costs nothing.
const OPEN = 2, OWN = 16, lately = [], pageOf = e => e.closest('[data-page]')?.dataset.page; let over = false
addEventListener('chapter', ({ detail: page }) => { lately.splice(0, Infinity, ...[page, ...lately.filter(p => p !== page)].slice(0, OPEN)); clear() })
function clear() {
  const left = drawn.filter(d => { const page = pageOf(d); return page && (over || !lately.includes(page)) })          // a scene in the theater stands on no page
  const island = left.some(d => d.stage && d.tabs && ISLAND.test(d.text)); for (const d of left) { d.asked = false; d.leave() } if (island && !over) here.island?.forget()          // the next island would have taken over a lot from this one (island.js)
  // An instrument that nobody can set up again for its reader stays (play.js). Of these, only the last few are kept as they are. The others lose what buttons and brushes have done, and nothing else.
  left.filter(d => d.set).sort((a, b) => b.left - a.left).slice(OWN).forEach(d => d.leave(true)); letGo()
}
// The large world takes the whole window (explore.js), and it needs the memory more than what lies behind it.
export const covered = yes => { over = yes; if (yes) clear() }
// #endregion
export const activate = d => { active = d; pinned = performance.now() }
let pinned = -1e9, stand = null, standing = null, held = -1e9          // held: when a picture of true light was last worked on
// While a scene is in the theater, nothing else on the page moves. drive(now) is called for every picture instead.
export const perform = (drive, who = null) => { stand = drive; standing = who; before = performance.now() }

function loop(now) {
  requestAnimationFrame(loop)
  if (document.hidden) { before = now; return }
  const young = drawn.filter(d => d.sprout); if (young.length) { for (const d of young) if (!d.close && !d.graph) { d.sprout = null; d.near = false } young.filter(d => d.sprout).sort((a, b) => Math.abs(middle(a)) - Math.abs(middle(b))).slice(0, 1).forEach(d => d.sprouts(Math.min(d.sprout.page ? 160 : 24, Math.max(8, .4 * (now - before))))) }          // something grows, and the picture does not wait for it
  if (stand) { const took = now - before; before = now; tempo.begin?.(); stand(now); tempo.look?.(took, standing); adapt(took); return }
  if (queue.length) { queue.sort((a, b) => Math.abs(middle(a)) - Math.abs(middle(b))); const d = queue.shift(); if (!d.close) { d.near = false; return } d.restart(); if (!d.graph) return; d.frame(now); before = now; return }
  const shown = drawn.filter(d => d.visible && d.graph && d.offsetParent)
  if (now - pinned > 4000 || !shown.includes(active)) active = shown.sort((a, b) => Math.abs(middle(a)) - Math.abs(middle(b)))[0] ?? null
  for (const d of shown) if (d !== active && d.stale) d.frame(now)
  if (!active || calm && !active.stale && !active.busy) { before = now; return }
  tempo.begin?.(); active.frame(now)
  const took = now - before; before = now
  tempo.look?.(took, active); adapt(took)
}
// Too slow? Then the pictures get fewer pixels, and more again when there is time. If more was too much soon after, we wait three times as long before we try it again. Otherwise the pictures would go up and down for ever.
function adapt(took) {
  if (window.__steady || forced.size || performance.now() - held < 1000) return          // a picture of true light would begin again with every new size
  if (took > 42) { if (++slow > 12) { if (before - raised < 9000) patience = Math.min(7200, 3 * patience); quality = Math.max(.45, quality * .85); slow = 0 } fast = 0 } else if (took < 20) { if (++fast > patience) { if (quality < 1) raised = before; quality = Math.min(1, quality * 1.1); fast = 0 } slow = 0 }
}
const middle = d => { const b = d.view.getBoundingClientRect(); return b.top + b.height / 2 - innerHeight / 2 }

// The library decides for every picture of true light how much light is white (chapter 22). A reader may want it brighter or darker. That is one number for all pictures: how often the light is doubled.
const BRIGHT = 'true-light'; Stage.brighter = (() => { try { return Math.max(-2, Math.min(3, +localStorage.getItem(BRIGHT) || 0)) } catch { return 0 } })()
export function brightness(words = 'Brightness') {
  const input = el('input', { type: 'range', min: -2, max: 3, step: .1, 'aria-label': 'Brightness of true light', oninput: () => brighten(+input.value) }); input.value = Stage.brighter
  return el('label', { class: 'brightness', title: 'How bright true light is, for all pictures. A double click sets it back', ondblclick: () => brighten(0) }, el('span', {}, words), input)
}
function brighten(stops) {
  Stage.brighter = Math.abs(stops) < .06 ? 0 : stops; try { localStorage.setItem(BRIGHT, Stage.brighter) } catch {}
  document.querySelectorAll('.brightness input').forEach(i => { i.value = Stage.brighter }); drawn.forEach(d => { if (d.follows) d.stale = true })
}

// Reprint every scene: the name of a print, or a press. always: also those scenes that bring a print of their own.
export function setStyle(style, always = false) {
  Stage.style = kindOf(style) === 'press' || Object.hasOwn(prints, String(style)) ? style : undefined; Stage.always = always
  drawn.forEach(d => { d.stale = true; if (!d.exposure?.press && Stage.style !== 'ink') d.alive?.() })
}
// The press that a text describes. The text ends with draw(…). What is wrong with it is said by the error.
export function pressOf(code) {
  let made; run(code, 'own-print', { draw: p => { made = p } }, { silent: true })
  if (kindOf(made) !== 'press') throw Object.assign(new Error(made === undefined ? 'nothing was drawn' : 'draw() needs a press'), { hint: 'End with draw(…), and put a press between the brackets.' })
  engrave(made); return made          // a mistake in one of its lambdas shows only here
}

// What a reader has changed, as plain data, so that a new version of the page can put it back.
export const edits = () => Object.fromEntries(demos.filter(d => d.at !== d.first || d.tabs.some(t => t.code !== t.start) || Object.keys(d.values ?? {}).length).map(d => [d.id, { at: d.at, values: d.values ?? {}, code: Object.fromEntries(d.tabs.map((t, i) => [i, t.code]).filter(([i, c]) => c !== d.tabs[i].start)) }]))
function restore(saved) {
  for (const d of demos) {
    const s = saved?.[d.id]
    if (!s || !d.tabs[s.at]) continue
    for (const i in s.code) if (d.tabs[i]) d.tabs[i].code = s.code[i]
    d.open(s.at); d.values = s.values ?? {}
    if (d.near) d.restart()
  }
}

export const extras = []                 // other modules add their own elements here
export function start(saved) {
  document.querySelectorAll('pre[data-code]').forEach(p => { const c = p.querySelector('code'); c.innerHTML = highlight(c.textContent) })
  document.addEventListener('pointerover', e => { const w = e.target.closest?.('pre[data-code] [data-word]'); if (w) tell(w); else if (!e.target.closest?.('demo-view')) tell(null) })
  let can = true
  // Without a card that can draw exact numbers into a picture, the page shows its stills.
  try { const c = document.createElement('canvas').getContext('webgl2'); can = !!c?.getExtension('EXT_color_buffer_float') } catch { can = false }
  if (!can) { document.documentElement.classList.add('flat'); return }
  customElements.define('demo-view', Demo); customElements.define('num-dial', Dial); customElements.define('live-cell', Cell)
  extras.forEach(add => add()); const open = document.querySelector('html.paged [data-page].on'); if (open && !lately.length) lately.push(open.dataset.page)
  restore(saved)
  addEventListener('resize', () => drawn.forEach(d => d.stale = true))
  requestAnimationFrame(loop)
}
Stage.calm = Session.calm = calm
helpers.many = Math.max(1, Math.min(4, (navigator.hardwareConcurrency ?? 4) - 2))          // so many workers make casts (cast.js) while the page goes on
export { demos, drawn, run, Editor }
