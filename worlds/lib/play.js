// Playgrounds: small instruments that sit between the paragraphs.
// Each one is a function in the plays folder. It receives `ui`, a kit of views and controls, and lays them out.
import * as Reverie from './reverie.js'
import { compile, reader, Stage } from './reverie.js'
import { partAndPlace } from './judge.js'
import { sessionFor } from './tables.js'
import { el, highlight, enroll, afresh, activate as first, pixels, calm, extras, count, run, Editor, large } from './lab.js'
import { Asker } from './asker.js'
import { touched } from './touch.js'
// Somebody has touched this instrument. It looks at itself at least once, also for readers who asked for less motion: its ticks may have something to do now.
const activate = play => { first(play); play.stale = true }
// What on the page belongs to a control or a view of the kit. These tell the instrument themselves what somebody has done with them (note, own).
const KNOWN = new WeakSet()

// ---------------------------------------------------------------- a 3D view

class View {
  constructor(play, { ratio = '16/10', label = 'A 3D scene' } = {}) {
    this.play = play
    this.canvas = el('canvas', { role: 'img', 'aria-label': label })
    this.sheet = el('canvas', { class: 'sheet', 'aria-hidden': 'true' })            // drawings on top of the scene
    this.el = el('div', { class: 'view drawn', style: `aspect-ratio:${ratio}` }, this.canvas, this.sheet, large(this))
    this.pointer = { at: { x: 99, y: 0, z: 99 }, on: false }; this.clock = 3; this.ons = {}
    this.listen(); KNOWN.add(this.el)
    play.scenes.push(this)
  }
  leave() { this.session?.stop?.(); this.stage?.dispose(); this.stage = this.graph = this.session = this.shown = this.asker = this.over = null; this.ons = {}; this.gone = true }
  show(thing, place, values = {}) {
    if (this.gone) return null          // something that was still under way when the instrument was let go
    const { part, where, tables } = this.shown = partAndPlace(thing, place), s = where.state
    this.graph = compile(part, { seed: s.seed, ground: s.ground ?? s.base, habitat: s.habitat, values, first: s.budget ? 120 : Infinity })
    if (this.stage) this.stage.set(where); else this.stage = Object.assign(new Stage(where), { news: () => { this.play.stale = true } })          // news: a helper has made something that was missing in the picture
    this.stage.show(this.graph); this.begin()
    this.play.stale = true
    return this.graph
  }
  begin() {
    const s = this.stage.settings
    this.session?.stop?.(); this.session = this.stage.session = sessionFor(this.shown, this.graph, { height: reader(s.ground ?? s.base ?? 0), land: s.ground ?? s.base ?? 0, water: s.water ?? -Infinity, diary: this.diary, onChange: () => { this.stage.show(this.graph); this.play.stale = true } })
    if (this.session.agents.length) this.session.warm(5)
  }
  on(name, fn) { this.ons[name] = fn; return this }                                 // click and brush on the ground, hover, and tap for whatever is under the finger
  draw(dt) {
    if (!this.stage) return
    const box = this.el.getBoundingClientRect()
    if (!box.width) return
    const [w, h] = pixels(box, this.share)          // share: an instrument may ask for fewer pixels than the page would give it
    if (!this.frozen) this.clock += dt
    this.stage.tick(this.clock, this.frozen ? 0 : dt, this.pointer); const drawn = this.stage.draw(this.canvas, w, h)
    if (this.over && drawn !== false) {          // where a picture was left out, the old drawing still belongs to the old picture
      const k = Math.min(devicePixelRatio || 1, 2), c = this.sheet
      if (c.width !== Math.round(box.width * k)) { c.width = Math.round(box.width * k); c.height = Math.round(box.height * k) }
      const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, box.width, box.height); g.lineJoin = g.lineCap = 'round'
      this.over(g, p => this.project(p, box))
    }
    this.asker?.look(dt)
    return drawn
  }
  // Where on the picture does a point of the world appear? The third number is negative behind the camera.
  project([x, y, z], box = this.el.getBoundingClientRect()) {
    const v = this.stage.camera.matrixWorldInverse.elements, p = this.stage.camera.projectionMatrix.elements
    const a = v[0] * x + v[4] * y + v[8] * z + v[12], b = v[1] * x + v[5] * y + v[9] * z + v[13], c = v[2] * x + v[6] * y + v[10] * z + v[14]
    return [(p[0] * a / -c * .5 + .5) * box.width, (.5 - p[5] * b / -c * .5) * box.height, -c]
  }
  // Where does the line from the eye through the pointer meet the ground?
  aim(e) { if (!this.stage) return null; const b = this.canvas.getBoundingClientRect(); return this.stage.spot((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height) }
  touched(e) { return touched(this, e) }
  asked(e) { if (!this.asker) return false; const b = this.canvas.getBoundingClientRect(), at = this.aim(e); this.pointer = { at: at ?? { x: 99, y: 0, z: 99 }, on: !!at }; return this.asker.click(e.clientX - b.left, e.clientY - b.top) }
  listen() {
    let drag = null
    const c = this.canvas
    c.addEventListener('pointerdown', e => {
      if (e.button || !this.stage) return
      activate(this.play); c.setPointerCapture(e.pointerId)
      const o = this.stage.orbit
      drag = { x: e.clientX, y: e.clientY, turn: o.turn, tilt: o.tilt, far: 0, brush: this.ons.brush && !e.shiftKey }
      if (drag.brush) { const at = this.aim(e); if (at) { this.play.own = true; this.ons.brush(at, 'down') } }
    })
    c.addEventListener('pointermove', e => {
      const at = this.aim(e); this.pointer = { at: at ?? { x: 99, y: 0, z: 99 }, on: !!at }; this.ons.hover?.(at)
      if (!drag) return
      if (drag.brush) { at && this.ons.brush(at, 'move'); return }
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y
      drag.far = Math.max(drag.far, Math.hypot(dx, dy))
      this.stage.orbit.turn = drag.turn - dx * .006; this.stage.orbit.tilt = Math.min(1.2, Math.max(-.5, drag.tilt + (e.pointerType === 'touch' && !c.closest('.theater') ? 0 : dy * .004))); this.play.stale = true
    })
    const end = e => { if (!drag) return; if (drag.brush) this.ons.brush(null, 'up'); else if (drag.far < 5 && e.type === 'pointerup' && !this.asked(e)) { const at = this.aim(e); if (this.ons.click || this.ons.tap) this.play.own = true; at && this.ons.click?.(at); if (this.ons.tap) { const b = this.canvas.getBoundingClientRect(); this.ons.tap(this.touched(e), [e.clientX - b.left, e.clientY - b.top]) } } drag = null; this.play.stale = true }
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end)
    c.addEventListener('pointerleave', () => { this.pointer.on = false; this.ons.hover?.(null) })
  }
}

// ---------------------------------------------------------------- a flat drawing

// Colors of the page, so that drawings follow the light and the dark theme.
const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
export function inks() {
  const s = getComputedStyle(document.body), read = n => { probe.clearRect(0, 0, 1, 1); probe.fillStyle = '#000'; const e = el('i', { style: `color:var(--${n})` }); document.body.append(e); probe.fillStyle = getComputedStyle(e).color; e.remove(); probe.fillRect(0, 0, 1, 1); const d = probe.getImageData(0, 0, 1, 1).data; return `rgb(${d[0]} ${d[1]} ${d[2]})` }
  const c = { font: s.fontFamily }
  for (const n of ['ink', 'bg', 'soft', 'red', 'teal', 'tint']) c[n] = read(n)
  c.paper = read('panel'); c.sun = '#ffc04a'; c.pink = '#ff7fae'; c.sky = '#59b8d8'; c.leaf = '#5fb88a'; c.violet = '#8a7be0'
  return c
}
class Flat {
  constructor(play, { ratio = '1/1', label = 'A drawing' } = {}, paint) {
    this.play = play; this.paint = paint
    this.canvas = el('canvas', { role: 'img', 'aria-label': label })
    this.el = el('div', { class: 'flat-view', style: `aspect-ratio:${ratio}` }, this.canvas)
    new ResizeObserver(() => this.draw()).observe(this.el)
    play.flats.push(this)
  }
  draw() {
    const box = this.el.getBoundingClientRect()
    if (!box.width) return
    const k = Math.min(devicePixelRatio || 1, 2), w = this.el.clientWidth, h = this.el.clientHeight, c = this.canvas
    if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k) }
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); g.lineJoin = g.lineCap = 'round'
    this.w = w; this.h = h
    this.paint(g, { w, h, ...(this.play.colors ??= inks()) })
  }
  place(e) { const b = this.canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] }
  // Handles that can be dragged. `all()` lists them as [x, y]; `move(i, x, y)` puts one somewhere else.
  handles({ all, move, reach = 22, done }) {
    let held = -1
    this.at = 0; KNOWN.add(this.el)
    const note = this.play.knows(`drawing ${this.play.flats.indexOf(this)}`, this.el, ([i, u, v]) => { if (!this.w) this.draw(); move(i, u * this.w, v * this.h); this.draw(); done?.() }, true), put = (i, x, y) => { note([i, x / this.w, y / this.h], i); move(i, x, y) }
    const c = this.canvas
    c.tabIndex = 0; c.style.touchAction = 'none'
    const nearest = (x, y) => all().map(([a, b], i) => [Math.hypot(a - x, b - y), i]).sort((p, q) => p[0] - q[0])[0] ?? [99, -1]
    c.addEventListener('pointerdown', e => { const [d, i] = nearest(...this.place(e)); if (d > reach) return; held = this.at = i; c.setPointerCapture(e.pointerId); activate(this.play); this.draw() })
    c.addEventListener('pointermove', e => { const p = this.place(e); c.style.cursor = held >= 0 ? 'grabbing' : nearest(...p)[0] <= reach ? 'grab' : 'default'; if (held >= 0) { put(held, ...p); this.draw() } })
    const end = () => { if (held >= 0) { held = -1; done?.() } }
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end)
    c.addEventListener('keydown', e => {
      const step = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key], list = all()
      if (step) { e.preventDefault(); const [x, y] = list[this.at]; put(this.at, x + step[0], y + step[1]); this.draw(); done?.() }
      if (e.key === ' ') { e.preventDefault(); this.at = (this.at + 1) % list.length; this.draw() }
    })
    return this
  }
  on(name, fn) { const does = /down|click|key/.test(name); this.canvas.addEventListener(name, e => { if (does && e.key !== 'Tab') this.play.own = true; fn(...this.place(e), e) }); return this }
}

// ---------------------------------------------------------------- controls

const icon = { first: 'M2.5 3h2v10h-2zM13 3 5.5 8l7.5 5z', back: 'M11 3 4 8l7 5z', play: 'M4 2.5 13 8l-9 5.5z', pause: 'M4 3h3v10H4zM9 3h3v10H9z', next: 'M5 3l7 5-7 5z', last: 'M11.5 3h2v10h-2zM3 3l7.5 5L3 13z' }
const glyph = name => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = `<path d="${icon[name]}"/>`; return s }
let ids = 0

// Every control notes what the reader has set with it. When an instrument has been let go and comes back, all of it is set once more (Play.again).
function kit(play) {
  const id = () => `${play.id}-c${ids++}`
  const ui = {
    ...Reverie, el, count, play, activate: () => activate(play),                  // activate: for buttons of your own, so that this playground wakes up
    view: options => new View(play, options),
    flat: (options, paint) => new Flat(play, options, paint),
    // A panel on which any animal of a view says what it feels and what it wants. Options as in asker.js.
    asker: (view, options = {}) => view.asker = new Asker(view, { view: view.el, wake: () => { activate(play); play.stale = true }, ...options }),
    add: (...kids) => { play.board.append(...kids.map(k => k.el ?? k)); return ui },
    row: (columns, ...kids) => el('div', { class: 'row', style: `--cols:${columns}` }, ...kids.map(k => k.el ?? k)),
    col: (...kids) => el('div', { class: 'col' }, ...kids.map(k => k.el ?? k)),
    bar: (...kids) => el('div', { class: 'controls' }, ...kids.map(k => k.el ?? k)),
    slider(name, { min = 0, max = 1, value, step, unit = '' }, change) {
      const i = id(), out = el('output', { for: i }), show = v => +(+v).toFixed(2) + unit
      const input = el('input', { id: i, type: 'range', min, max, step: step ?? (max - min) / 100, value, oninput: () => { out.textContent = show(input.value); activate(play); note(+input.value); change(+input.value) } })
      out.textContent = show(value)
      const state = { el: el('label', { for: i, class: 'dial-row' }, el('span', {}, name, ' ', out), input), get value() { return +input.value }, set(v) { input.value = v; out.textContent = show(input.value) }, limit(m) { input.max = m; out.textContent = show(input.value) } }
      const note = play.knows(name, state.el, v => { state.set(v); change(v) }, true); return state
    },
    choice(name, options, value, change) {
      const buttons = options.map(o => { const [v, label] = Array.isArray(o) ? o : [o, o]; const b = el('button', { type: 'button', onclick: () => { set(v); activate(play); note(v); change(v) } }, label); b.value = v; return b })
      const set = v => { state.value = v; buttons.forEach(b => b.setAttribute('aria-pressed', b.value === String(v))) }, state = { value, set }
      state.el = el('div', { class: 'choice', role: 'group', 'aria-label': name }, el('span', {}, name), el('div', {}, ...buttons)); set(value)
      const note = play.knows(name, state.el, v => { set(v); change(v) }); return state
    },
    toggle(name, value, change) {
      const i = id(), input = el('input', { id: i, type: 'checkbox', onchange: () => { activate(play); note(input.checked); change(input.checked) } }); input.checked = value
      const state = { el: el('label', { for: i, class: 'tick' }, input, name), get value() { return input.checked }, set(v) { input.checked = v } }, note = play.knows(name, state.el, v => { input.checked = v; change(v) }); return state
    },
    // One of many named values.
    menu(name, options, value, change) {
      const i = id(), input = el('select', { id: i, onchange: () => { activate(play); note(input.value); change(input.value) } }, ...options.map(o => el('option', { value: o }, o))); input.value = value
      const state = { el: el('label', { for: i, class: 'menu' }, el('span', {}, name), input), get value() { return input.value }, set(v) { input.value = v } }, note = play.knows(name, state.el, v => { input.value = v; change(v) }); return state
    },
    // The 29 colors of a palette, by name. A click chooses one.
    swatches(palette, choose) {
      const box = el('div', { class: 'swatches' }), s = { el: box, set(name) { box.replaceChildren(...Object.entries(ui.palettes[name]).map(([word, hex]) => { const chip = el(choose ? 'button' : 'span', choose ? { type: 'button', onclick: () => { activate(play); note(word); choose(word) } } : {}, el('i', { style: `background:#${hex}` }), word); chip.dataset.color = word; return chip })) }, mark(words) { [...box.children].forEach(c => c.setAttribute('aria-pressed', words.includes(c.dataset.color))) } }
      s.set(palette); const note = play.knows('colors', box, word => choose?.(word)); return s
    },
    // Code that the reader can change. `use` receives what the code gave to draw(…), or the part and the place that it gave to show(…). Behind them stands everything that show() was given, such as a film.
    // more(): names that only this program knows, made anew for every run, such as () => ({ points }).
    editor(text, use, more = () => ({})) {
      const fault = el('p', { class: 'problem', hidden: '' }); let timer = 0, before = text
      const go = now => {
        let given
        try { const out = run(now, play.id, { ...more(), draw: x => { given = x } }, { silent: true }); given ??= out.part; if (given === undefined) throw Object.assign(new Error('nothing was drawn'), { hint: 'End with draw(…).' }); use(given, out.where, out); fault.hidden = true } catch (e) { fault.hidden = false; fault.textContent = `${e.line ? `Line ${e.line}: ` : ''}${e.message}${e.hint ? '. ' + e.hint : ''}` }
      }
      const ed = new Editor('A small program. You can edit it.', (now, ms) => { activate(play); note(now); clearTimeout(timer); timer = setTimeout(() => go(now), ms) })
      const box = el('div', { class: 'desk small' }, el('pre', { class: 'scroll' }, ed.code), fault)
      const state = { el: box, set(t) { before = t; ed.write(t); go(t) }, get text() { return ed.text }, get start() { return before } }
      state.set(text); const note = play.knows('program', box, t => { ed.write(t); go(t) }); return state
    },
    // Put a text on the clipboard. Gives whether the browser has allowed it.
    async copy(text) {
      try { await navigator.clipboard.writeText(text); return true } catch {
        const t = Object.assign(document.createElement('textarea'), { value: text, style: 'position:fixed;opacity:0' }), was = document.activeElement; document.body.append(t); t.select()
        try { return document.execCommand('copy') } catch { return false } finally { t.remove(); was?.focus() }
      }
    },
    // The part and the place that a program shows, without an editor.
    evaluate: text => run(text, play.id, {}, { silent: true }),
    // Drawings: an arrow with an outline, and a word on a small plate.
    arrow(g, [x, y], [u, v], color, wide = 3.5, outline = '#1d1838') {
      const t = Math.atan2(v - y, u - x), r = 4 + wide * 1.6
      if (Math.hypot(u - x, v - y) < 2) return
      for (const [w, c] of [[wide + 3.5, outline], [wide, color]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.moveTo(u - r * Math.cos(t - .5), v - r * Math.sin(t - .5)); g.lineTo(u, v); g.lineTo(u - r * Math.cos(t + .5), v - r * Math.sin(t + .5)); g.stroke() }
    },
    tag(g, words, x, y, { color = '#1d1838', ground = '#fffdf4', size = 13, align = 'left' } = {}) {
      g.font = `600 ${size}px Mono, monospace`; g.textBaseline = 'middle'
      const w = g.measureText(words).width, a = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x
      g.fillStyle = ground; g.fillRect(a - 5, y - size * .75, w + 10, size * 1.5); g.strokeStyle = color; g.lineWidth = 1.5; g.strokeRect(a - 5, y - size * .75, w + 10, size * 1.5)
      g.fillStyle = color; g.textAlign = 'left'; g.fillText(words, a, y + 1); g.textBaseline = 'alphabetic'
    },
    // A picture computed dot by dot, to be drawn with g.drawImage. color(i, j) gives [red, green, blue, opacity], each up to 255, or null.
    raster(wide, tall, color) { const c = el('canvas', { width: wide, height: tall }), g = c.getContext('2d'), d = g.createImageData(wide, tall); for (let j = 0, q = 0; j < tall; j++) for (let i = 0; i < wide; i++, q += 4) { const v = color(i, j); if (v) { d.data[q] = v[0]; d.data[q + 1] = v[1]; d.data[q + 2] = v[2]; d.data[q + 3] = v[3] ?? 255 } } g.putImageData(d, 0, 0); return c },
    rgb: color => color[0] === '#' ? [1, 3, 5].map(k => parseInt(color.slice(k, k + 2), 16)) : color.match(/\d+/g).slice(0, 3).map(Number),
    button: (name, act) => el('button', { type: 'button', class: 'push', onclick: () => { activate(play); act() } }, name),
    code(text = '') { const c = el('code'), p = el('pre', { class: 'line', 'data-code': '' }, c); const set = t => { c.innerHTML = highlight(t) }; set(text); return { el: p, set } },
    say(html = '') { const p = el('p', { class: 'say' }); p.innerHTML = html; return { el: p, set(h) { p.innerHTML = h } } },
    // What the colors of a drawing mean: a row of patches with words. A third value of true makes the patch round.
    legend(...pairs) {
      const tone = { sun: '#ffc04a', pink: '#ff7fae', sky: '#59b8d8', leaf: '#5fb88a', violet: '#8a7be0', ink: 'var(--ink)', paper: 'var(--panel)', red: 'var(--red)', teal: 'var(--teal)', soft: 'var(--soft)' }
      return el('p', { class: 'legend' }, ...pairs.map(([color, words, round]) => el('span', {}, el('i', { 'aria-hidden': 'true', style: `background:${tone[color] ?? color}${round ? ';border-radius:50%' : ''}` }), words)))
    },
    // A small goal. The box is ticked when the reader reaches it, and stays ticked.
    task(text) { const p = el('p', { class: 'task' }, el('i', { 'aria-hidden': 'true' }), el('span', {}, text)), k = play.goals++, t = { el: p, done(yes) { if (yes && !t.ok) { t.ok = true; play.done.add(k); p.classList.add('done'); p.setAttribute('role', 'status') } } }; if (play.done.has(k)) t.done(true); return t },
    // Buttons and a scrubber for a sequence of states.
    timeline({ n, at = 0, rate = 2, name = 'step', names }, change) {
      let playing = false, clock = 0
      const input = el('input', { type: 'range', min: 0, max: n, step: 1, value: at, 'aria-label': name, oninput: () => { stop(); go(+input.value); note(t.k) } }), out = el('output')
      const button = (g, label, act) => el('button', { type: 'button', 'aria-label': label, onclick: () => { activate(play); act(); note(t.k) } }, glyph(g))
      const run = button('play', 'Play', () => playing ? stop() : start())
      const label = () => { out.textContent = names ? names[t.k] : `${name} ${t.k} of ${t.n}` }
      const go = k => { t.k = Math.max(0, Math.min(t.n, k)); input.value = t.k; label(); play.stale = true; change(t.k) }
      const start = () => { playing = true; clock = 0; if (t.k >= t.n) go(0); run.replaceChildren(glyph('pause')); run.setAttribute('aria-label', 'Pause') }
      const stop = () => { playing = false; run.replaceChildren(glyph('play')); run.setAttribute('aria-label', 'Play') }
      const t = { k: at, n, go, start, stop, rate, limit(m) { t.n = m; input.max = m; if (t.k > m) go(m); label() } }
      play.ticks.push(dt => { if (!playing) return; clock += dt; if (clock < 1 / t.rate) return 'more'; const jump = Math.max(1, Math.floor(clock * t.rate)); clock = 0; go(t.k + jump); if (t.k >= t.n) stop(); return 'more' })          // whoever presses Play has asked for it, also with less motion
      t.el = el('div', { class: 'timeline' }, button('first', 'First', () => { stop(); go(0) }), button('back', 'Back', () => { stop(); go(t.k - 1) }), run, button('next', 'Next', () => { stop(); go(t.k + 1) }), button('last', 'Last', () => { stop(); go(t.n) }), input, out)
      label(); const note = play.knows(name, t.el, go)
      return t
    },
    tick: fn => play.ticks.push(fn),
    gone: fn => play.ends.push(fn),                                                // for whatever this instrument has started outside of its board, such as a worker: what to do when it is let go
    // Run a function soon, and only once, however often it is asked for.
    soon(fn, ms = 60) { let timer = 0, last = 0; return () => { if (timer) return; timer = setTimeout(() => { timer = 0; last = performance.now(); fn() }, Math.max(0, ms - (performance.now() - last))) } },
    // The edges of a mesh, drawn over a view: only triangles that face the camera.
    wire(g, project, mesh, m, { normals = false, color = '#1d1838' } = {}) {
      const P = mesh.position, N = mesh.normal, I = mesh.index, at = (i, k = 0) => { const x = P[i * 3] + k * N[i * 3], y = P[i * 3 + 1] + k * N[i * 3 + 1], z = P[i * 3 + 2] + k * N[i * 3 + 2]; return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]] }
      const seen = new Map(), spot = i => { let s = seen.get(i); if (!s) seen.set(i, s = project(at(i))); return s }, front = new Set()
      g.beginPath()
      for (let t = 0; t < I.length; t += 3) {
        const [a, b, c] = [I[t], I[t + 1], I[t + 2]], A = spot(a), B = spot(b), C = spot(c)
        if (A[2] < 0 || (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) >= 0) continue
        g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(C[0], C[1]); g.lineTo(A[0], A[1]); front.add(a).add(b).add(c)
      }
      g.strokeStyle = color; g.lineWidth = 1; g.stroke()
      if (normals) { g.beginPath(); for (const i of front) { const a = spot(i), b = project(at(i, .16)); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]) } g.strokeStyle = '#d23a22'; g.lineWidth = 1.6; g.stroke() }
    },
  }
  return ui
}

// ---------------------------------------------------------------- the element

const plays = []
class Play extends HTMLElement {
  connectedCallback() {
    if (this.ready) return
    this.ready = true; this.view = this; this.log = []; this.done = new Set(); this.empty()
    this.board = el('div', { class: 'board' })
    this.querySelector('img')?.remove()
    this.append(this.board); for (const kind of ['click', 'input', 'change', 'keydown']) this.addEventListener(kind, e => this.heed(e), true)
    plays.push(this); enroll(this)
  }
  empty() { this.scenes = []; this.flats = []; this.ticks = []; this.ends = []; this.controls = []; this.goals = 0 }
  async restart() {
    if (this.graph) return
    const mine = this.graph = {}
    const kind = this.getAttribute('kind'), pack = this.getAttribute('pack')          // on the published page, the instruments of a chapter are one file
    const setup = pack ? (await import(`../plays/${pack}.js`))['p_' + kind.replace(/\W/g, '_')] : (await import(`../plays/${kind}.js`)).default
    try { await setup(kit(this)) } catch (e) { console.error(e); this.board.append(el('p', { class: 'problem' }, String(e.message))) }
    this.set = true; this.stale = true; if (this.log.length) await this.again(mine); this.style.minHeight = ''
  }

  // #region log
  // An instrument is a program that runs once, and nobody can look into it. So it is let go as a whole and made anew (leave), and what the reader has written into it comes from this log: which control, and the value.
  // name, el: the control. again(v): set it to v, as the reader has done it. leaf: it is a number that changes nothing about the other controls. Gives the function that notes a value.
  knows(name, el, again, leaf = false) {
    const c = { name, el, again, leaf }; this.controls.push(c); KNOWN.add(el); if (this.controls.length > 160) this.controls = this.controls.filter((q, i, all) => q.el.isConnected || i > all.length - 40)
    return (v, part = null) => this.note(c, v, part)
  }
  alike(name) { return this.controls.filter(c => c.name === name && c.el.isConnected) }
  // Whoever drags a slider sends many values, and only the last one counts. If he has chosen something in between, the slider can mean something else from then on, and its older value is kept as well.
  note(c, v, part) {
    const { log } = this, q = { name: c.name, n: Math.max(0, this.alike(c.name).indexOf(c)), part, v, leaf: c.leaf }
    for (let i = log.length - 1; i >= 0; i--) { const p = log[i]; if (p.name === q.name && p.n === q.n && p.part === q.part) { log.splice(i, 1); break } if (!q.leaf || !p.leaf) break }
    log.push(q); if (log.length > 60) log.shift()
  }
  // Everything is set once more in the same order, one thing for every picture, so that the page goes on.
  async again(mine) {
    this.board.inert = true
    for (const { name, n, v } of [...this.log]) { if (this.graph !== mine) return; const all = this.alike(name), c = all[n] ?? all.at(-1); if (c) try { c.again(v) } catch (e) { console.error(e) } this.stale = true; await new Promise(done => requestAnimationFrame(done)) }
    if (this.graph === mine) this.board.inert = false
  }
  // Somebody has done something that no control has noted: he has painted, pressed a button, or chosen a place in a drawing. Nobody can do that again for him, so such an instrument stays as it is.
  heed({ type, key, target }) {
    if (this.own || !this.set || type === 'keydown' && (key === 'Tab' || !target.matches('canvas, [tabindex]'))) return
    for (let e = target; e && e !== this; e = e.parentElement) if (KNOWN.has(e)) return
    if (type !== 'click' || target.closest('button, input, select, textarea, canvas, svg, [tabindex]')) this.own = true
  }
  // all: also what no log knows.
  leave(all = false) {
    if (!this.set || this.own && !all) return false
    for (const end of this.ends) try { end() } catch (e) { console.error(e) }
    for (const v of this.scenes) v.leave(); if (this.tall) this.style.minHeight = `${Math.round(this.tall)}px`          // as high as before, so that nothing on the page moves while it is made again
    this.board.replaceChildren(); this.board.inert = false; this.empty(); this.graph = this.probe = this.colors = this.last = null; this.set = this.near = this.blank = this.busy = this.stale = this.own = false; afresh(this); return true
  }
  // #endregion
  frame(now) {
    if (!this.set) return
    const t = now / 1000, dt = Math.min(.05, t - (this.last ?? t)); this.last = t
    this.busy = this.ticks.map(f => f(dt)).includes('more')          // a tick that returns 'more' has work left, such as a search. It goes on, also for readers who asked for less motion
    // Readers who asked for less motion see time pass only while somebody whom they have sent is on the way.
    const sent = calm && this.scenes.some(s => s.pointer.steer || s.session?.do && s.session.stirring || s.session?.agents.some(a => a.self.goal && !a.self.goal.own))
    const owed = this.stale, still = calm && !owed && !sent
    this.stale = sent
    if (!still && this.scenes.map(s => s.draw(calm && !sent ? 0 : dt)).includes(false)) this.stale ||= owed
  }
}
extras.push(() => customElements.define('play-ground', Play))
const recolor = () => plays.forEach(p => { p.colors = null; p.flats.forEach(f => f.draw()) })
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', recolor)
new MutationObserver(recolor).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
document.fonts?.ready.then(recolor)
