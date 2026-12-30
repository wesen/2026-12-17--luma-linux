// The storeroom of Ninety-Nine: the kit itself lies open, on white paper. First a sheet with everything on it, and whatever one points at is somebody for as long as one looks. Then one thing alone on a blank page, and beside it whatever can be done to it here, in any order, as strongly as one likes. Below stands the program that makes exactly this, and whoever writes into it has everything that the valley is made of.
//   const store = new Storeroom({ leave: () => {} }); await store.enter()          enter('chest'): at once with this one
// What there is: stock.js. The text of the program is the only truth, and all switches and numbers are read out of it (recipe.js).
import { part, aloft, compile, kindOf } from './core.js'
import { place, Stage } from './stage.js'
import { cast } from './cast.js'
import { darkness, passing } from './dark.js'
import { page, empty } from './blankpage.js'
import { partAndPlace } from './judge.js'
import { sessionFor } from './tables.js'
import { Editor, perform, pixels } from './lab.js'
import { once, hold } from './solids.js'
import { stock, itemOf, wrongOf, wrongKeys, SCOPE } from './stock.js'
import { recordOf } from './wrongs.js'
import { shared } from './wake.js'
import { read, write, numberIn, withNumber, strengthOf, withStrength } from './recipe.js'
import { STORE } from './underwords.js'
import { STORELOOK } from './storelook.js'

const el = (tag, how = {}, ...inside) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(how)) if (v === true) n.setAttribute(k, ''); else if (typeof v === 'function') n.addEventListener(k.slice(2), v); else if (v !== null && v !== undefined && v !== false) n.setAttribute(k, v); n.append(...inside.filter(q => q !== null && q !== undefined)); return n }
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, near = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt)), later = () => new Promise(done => { let over = () => { over = () => {}; done() }; requestAnimationFrame(() => setTimeout(() => over())); setTimeout(() => over(), 120) })
const kept = () => { try { return JSON.parse(localStorage.getItem('ninety-nine store')) ?? [] } catch { return [] } }, keep = list => { try { localStorage.setItem('ninety-nine store', JSON.stringify(list.slice(0, 24))) } catch { /* then it is only there for today */ } }
const address = to => { try { history.replaceState(history.state, '', to) } catch { /* a page that has no address */ } }

// #region sheet
// What happens to whom, while one points at it on the sheet. Whoever is not in this list gets one of the nine by his place.
const OWN = { chest: ['haired'], mirror: ['eyed'], lantern: ['faced'], piano: ['handed', { many: 2 }], kettle: ['stretched', { much: 1.6 }], clock: ['melted'], doll: ['nested'], umbrella: ['haired'], bath: ['handed', { many: 2 }], screen: ['faced'], suitcase: ['handed'], mask: ['haired'], radio: ['eyed', { many: 6 }], cup: ['toothed'], jar: ['handed'], bicycle: ['sliced', { many: 7 }], cart: ['handed', { many: 4 }], sewing: ['eyed'], stove: ['toothed'], drum: ['faced'], zither: ['haired'], broom: ['stretched'], bucket: ['haired'], bedding: ['faced'], paperdoor: ['faced'], desk: ['handed', { many: 4 }], abacus: ['toothed'], telephone: ['stretched'], sandals: ['eyed', { many: 2 }], clogs: ['toothed'], fish: ['sliced', { many: 9, along: 'side' }] }, OTHERS = ['eyed', 'sliced', 'haired', 'stretched', 'handed', 'nested', 'melted']
// A cell of the sheet is so many meters wide, and a thing fills this share of it. One looks at it from the left and a little from above.
// It is small, and drawn with all its corners all the same: how many pixels a leaf, a stick and an error may have (cast.js).
const CELL = .4, FILLS = .74, TURN = 26, TILT = 11, FINER = { leaf: 3, stick: .9, thread: 1.1, error: .45, speck: .9, frond: 1.1, clump: 5 }
// #endregion

export class Storeroom {
  constructor({ leave = () => {} } = {}) {
    Object.assign(this, { leave, dark: darkness(), on: false, mode: null, t: 2, lamp: false, turn: -TURN / 57.3, tilt: TILT / 57.3, zoom: 1, held: new Map(), text: '', plain: new Map(), woken: new Map(), wake: new Map() }); this.dark.hour = 12; this.dark.lamp.on = false; this.dark.lit = () => this.mode === 'one' && this.lamp ? 1 : 0; this.dark.night = 1
    if (!document.getElementById('store-look')) document.head.append(el('style', { id: 'store-look' }, STORELOOK)); this.build()
  }

  // #region build
  build() {
    const button = (words, act, more = {}) => el('button', { type: 'button', onclick: act, ...more }, words)
    this.canvas = el('canvas', { role: 'img', 'aria-label': STORE.seen }); this.exit = button(STORE.leave, () => this.away(), { class: 's-exit' })
    // The sheet: a page that one can scroll. Every cell is a button with a name, and the things themselves are drawn behind it.
    this.cells = []; const cell = q => { const b = el('button', { type: 'button', class: 's-cell', title: q.says, onclick: () => q.text ? this.takeText(q.text) : this.take(q.key), onpointerenter: () => { this.over = q.key }, onpointerleave: () => { if (this.over === q.key) this.over = null }, onfocus: () => { this.over = q.key }, onblur: () => { if (this.over === q.key) this.over = null } }, el('span', {}, q.name)); this.cells.push({ q, b }); return b }
    this.sheet = el('div', { class: 's-sheet', onscroll: () => { this.moved = true } }, el('header', {}, el('h1', {}, STORE.title), el('p', {}, STORE.below)), this.mine = el('section', { class: 's-mine', hidden: true }), ...stock().map(g => el('section', {}, el('h2', {}, g.title), el('div', { class: 's-grid' }, ...g.items.map(cell)))))
    // One thing.
    this.name = el('h2'); this.says = el('p', { class: 's-says' }); this.scale = el('p', { class: 's-scale' }); this.numbers = el('div', { class: 's-numbers' }); this.wrongs = el('div', { class: 's-wrongs', role: 'group', 'aria-label': STORE.wrongs }); this.trouble = el('p', { class: 's-trouble', role: 'status' }); this.editor = new Editor(STORE.program, (text, wait) => { clearTimeout(this.waits); this.waits = setTimeout(() => this.written(text), wait) }); this.pad = el('div', { class: 's-pad', role: 'presentation' })
    this.about = el('section', { class: 's-about' }, button(STORE.back, () => this.all(), { class: 's-back' }), this.name, this.says, this.scale); this.lampButton = button(STORE.lamp, () => this.light(!this.lamp), { class: 's-lamp', 'aria-pressed': 'false', title: 'L' }); this.one = el('div', { class: 's-one', hidden: true }, this.pad, this.about, this.panel = el('div', { class: 's-panel' }, this.wrongs, this.desk = el('section', { class: 's-desk' }, el('pre', {}, this.editor.code), this.trouble)), el('div', { class: 's-tools' }, this.lampButton, button(STORE.another, () => this.another(), { title: 'N' }), button(STORE.keep, () => this.save(), { title: 'S' }))); const narrow = matchMedia('(max-width:820px)'), sorts = () => { this.narrow = narrow.matches; narrow.matches ? this.panel.insertBefore(this.numbers, this.desk) : this.about.append(this.numbers); this.laid = this.moved = true }; narrow.addEventListener('change', sorts); sorts()
    this.root = el('div', { class: 'storeroom', hidden: true }, this.canvas, this.sheet, this.one, this.exit); document.body.append(this.root)
    const c = this.pad, where = e => [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); this.held.set(e.pointerId, where(e)) }); const up = e => { this.held.delete(e.pointerId); this.span = null }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up)
    c.addEventListener('pointermove', e => { const h = this.held.get(e.pointerId), p = where(e); if (!h) return; this.held.set(e.pointerId, p); if (this.held.size > 1) { const [a, b] = [...this.held.values()], span = Math.hypot(a[0] - b[0], a[1] - b[1]); if (this.span) this.zoom = hold(this.zoom * this.span / span, .3, 2.6); this.span = span; return } this.turn -= (p[0] - h[0]) * 2.6; this.tilt = hold(this.tilt - (p[1] - h[1]) * 1.6, -.5, 1.4) }); c.addEventListener('wheel', e => { e.preventDefault(); this.zoom = hold(this.zoom * Math.exp(e.deltaY * .0011), .3, 2.6) }, { passive: false })
    addEventListener('keydown', e => {
      if (!this.on || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase(), at = document.activeElement, types = at?.isContentEditable || /TEXTAREA|SELECT/.test(at?.tagName) || at?.tagName === 'INPUT' && at.type === 'text'; if (types) return
      if (k === 'escape') this.mode === 'one' ? this.all() : this.away(); else if (this.mode === 'one') { if (k === 'l') this.light(!this.lamp); else if (k === 'n') this.another(); else if (k === 's') this.save(); else if (/^[1-9]$/.test(k)) this.toggle(wrongKeys()[+k - 1]); else if ((k === 'arrowleft' || k === 'arrowright') && at?.tagName !== 'INPUT') this.turn += k === 'arrowleft' ? .2 : -.2 }
    }); new ResizeObserver(() => { this.moved = this.laid = true }).observe(this.sheet)
  }
  // #endregion

  // #region doors
  async enter(key = null) { this.on = true; this.root.hidden = false; this.before = shared.dark; shared.dark = this.dark; this.strip(); await later(); perform(now => this.frame(now), this); if (key && itemOf(key)) await this.take(key); else this.all() }
  away() { this.on = false; this.root.hidden = true; perform(null); this.drop(); this.mode = null; if (shared.dark === this.dark) shared.dark = this.before ?? null; this.leave() }
  drop() { this.stage?.dispose(); this.stage = null; this.graph = null }
  // #endregion

  // #region all of them
  all() { this.drop(); this.mode = 'all'; this.one.hidden = true; this.sheet.hidden = false; address('#storeroom'); this.moved = this.laid = true; this.key_ = ''; if (this.item) this.cells.find(c => c.q.key === this.item.key)?.b.focus({ preventScroll: true }); this.over = null; if (this.from) this.sheet.scrollTop = this.from }
  // Where every cell lies on the page, in cells: the page is asked, because it knows how many of them stand side by side.
  measured() { const r = this.sheet.getBoundingClientRect(), y0 = r.top - this.sheet.scrollTop; this.unit = this.cells[0].b.offsetWidth || 200; for (const c of this.cells) { const b = c.b.getBoundingClientRect(); c.x = (b.left + b.width / 2) / this.unit; c.y = -(b.top - y0 + b.height * .45) / this.unit; c.h = b.height / this.unit } this.laid = false }
  // Only what can be seen is there, and it is made one after the other, from above to below. A cast knows by itself how fine it has to be.
  plainOf(q) { if (!this.plain.has(q.key)) this.plain.set(q.key, q.text ? made(q.text) : part(q.key).shape(cast(q.make({}), { triangles: 6000, near: 2, pixels: FINER }))); return this.plain.get(q.key) }
  wokenOf(q) { if (q.text) return null; if (!this.woken.has(q.key)) { const i = this.cells.findIndex(c => c.q === q), [name, how = {}] = OWN[q.key] ?? [OTHERS[i % OTHERS.length]]; let thing = null; try { thing = wrongOf(name).make(q.make({}), { ...how, strength: () => this.wake.get(q.key) ?? 0 }) } catch (e) { console.warn(q.key, name, e.message) } this.woken.set(q.key, thing) } return this.woken.get(q.key) }
  framed(q, thing) { const [a, b, c, d, e, f] = q.box ??= (({ lo, hi }) => [...lo, ...hi])(recordOf(q.text ? this.plainOf(q) : q.make({})).box), w = Math.hypot(d - a, (f - c) * .5), h = (e - b) + .19 * (f - c), k = CELL * FILLS / Math.max(w, h, 1e-3); return part('cell').tilt(TILT).size(k).emit(part('stands').turn(TURN).emit(thing, aloft([[-(a + d) / 2, -(b + e) / 2, -(c + f) / 2]])), once) }
  sheetOf() {
    if (this.laid) this.measured(); const H = innerHeight / this.unit, top = -this.sheet.scrollTop / this.unit, seen = this.cells.filter(c => c.y < top + .8 && c.y > top - H - .8), t0 = performance.now(); let waits = false; const list = []
    for (const c of seen) { if (!this.plain.has(c.q.key)) { if (performance.now() - t0 > 18) { waits = true; continue } try { this.plainOf(c.q) } catch (e) { console.warn(c.q.key, e.message); this.plain.set(c.q.key, part('nothing')) } } list.push(c) }
    const key = list.map(c => c.q.key + (this.awake?.has(c.q.key) ? '!' : '')).join() + this.unit; this.waits_ = waits; if (key === this.key_) return; this.key_ = key; let all = part('sheet'); for (const c of list) all = all.emit(this.framed(c.q, this.awake?.has(c.q.key) && this.wokenOf(c.q) || this.plainOf(c.q)), aloft([[c.x * CELL, 60 + c.y * CELL, 0]])); this.show(all)
  }
  // #endregion

  // #region one of them
  opens(q) { this.drop(); this.mode = 'one'; this.item = q; this.from = this.sheet.scrollTop; Object.assign(this, { turn: -TURN / 57.3, tilt: TILT / 57.3, zoom: 1, recipe_: null, box: null }); this.sheet.hidden = true; this.one.hidden = false; this.light(false); this.canvas.getContext('2d').clearRect(0, 0, this.canvas.width, this.canvas.height) }
  async take(key) { const q = itemOf(key); if (!q) return; this.opens(q); address(`#storeroom-${key}`); await later(); await this.tell(write({ thing: { name: key, options: new Map() }, wrongs: [] })) }
  async takeText(text) { const r = this.readsIt(text); this.opens(r ? itemOf(r.thing.name) : null); address('#storeroom'); await later(); await this.tell(text) }
  readsIt(text) { return read(text, { things: n => !!itemOf(n), wrongs: n => wrongKeys().includes(n) }) }
  // A new program, from a switch or a number: it is written down, and then it is made.
  async tell(text) { this.editor.write(text); await this.written(text) }
  change(work) { if (!this.recipe) return; const r = { thing: { ...this.recipe.thing }, wrongs: this.recipe.wrongs.map(w => ({ ...w })) }; work(r); const text = write(r); this.editor.write(text); this.recipe = r; clearTimeout(this.waits); this.waits = setTimeout(() => this.written(text), 30) }
  async written(text) {
    const r = this.readsIt(text), same = r && this.recipe_ && shapeOf(r) === shapeOf(this.recipe_); this.text = text; this.recipe = r; if (r) this.item = itemOf(r.thing.name); same ? this.turned() : this.switches(); this.recipe_ = r
    try { const thing = made(r ? write(this.staged(r, !same || this.lit !== this.lamp)) : text), { size, lo } = recordOf(thing).box, S = Math.max(...size), n = S > 9 ? [2, 3, 4, 5, 6, 8, 10, 12, 15, 20].find(n => S / n <= 9) ?? 20 : 1; this.box = [lo[0] + size[0] / 2, lo[1] + size[1] / 2, lo[2] + size[2] / 2, Math.hypot(size[0], size[2]), size[1]].map(v => v / n); this.scale.textContent = n > 1 ? STORE.model(n) : ''; this.show(part('model').size(1 / n).emit(thing, once)); this.trouble.textContent = ''; this.lit = this.lamp } catch (e) { this.trouble.textContent = [e.message, e.hint].filter(Boolean).join('. ').replace(/\.\.+/g, '.') }
  }
  // What is made is not quite what is written. By light only those operations are there that do not mind it. In the dark the last one comes slowly, as it does in the valley, and all before it have come already: so it finds the hair that it cuts. Whoever turns a number sees at once what it does.
  staged(r, comes) { const all = this.lamp ? r.wrongs.filter(w => strengthOf(w.options).always) : r.wrongs; return { ...r, wrongs: all.map((w, i) => { const { much, always } = strengthOf(w.options); return much === null || always || comes && i === all.length - 1 ? w : { ...w, options: withStrength(w.options, much, true) } }) } }
  another() { if (this.recipe) this.change(r => { r.thing.options = withNumber(r.thing.options, 'seed', 1 + Math.floor(Math.random() * 998), 1) }) }
  // By light it is a thing, and in the dark it is somebody. The page is white in both cases, because one wants to see it.
  light(on) { if (this.lamp === on) return; this.lamp = on; this.lampButton.setAttribute('aria-pressed', String(on)); if (this.mode === 'one' && this.recipe && this.box) this.written(this.text) }
  // #endregion

  // #region switches
  // The nine operations: those that are on, in their order and with their numbers, and below them the others.
  switches() {
    const q = this.item, r = this.recipe; this.name.textContent = r ? q.name : STORE.own; this.says.textContent = r ? q.says : STORE.ownSays; this.numbers.replaceChildren(...r ? Object.entries(q.numbers).filter(([k]) => k !== 'tired').map(([k, v]) => this.number(k, v, () => this.recipe.thing.options, o => this.change(r => { r.thing.options = o }))) : [])
    const on = r?.wrongs.map(w => w.name) ?? []; this.wrongs.replaceChildren(...on.map((key, i) => this.wrong(key, i)), ...wrongKeys().filter(k => !on.includes(k)).map(key => { const w = wrongOf(key); return el('button', { type: 'button', class: 's-off', disabled: !r, title: w.says, onclick: () => this.toggle(key) }, w.name) }))
  }
  toggle(key) { if (key) { if (this.lamp) { this.lamp = false; this.lampButton.setAttribute('aria-pressed', 'false') } this.change(r => { const i = r.wrongs.findIndex(w => w.name === key); if (i < 0) r.wrongs.push({ name: key, options: new Map() }); else r.wrongs.splice(i, 1) }) } }
  wrong(key, i) {
    const w = wrongOf(key), options = () => this.recipe.wrongs[i].options, put = o => this.change(r => { r.wrongs[i].options = o }), { much, always } = strengthOf(options()), n = this.recipe.wrongs.length, move = by => this.change(r => { const [a] = r.wrongs.splice(i, 1); r.wrongs.splice(i + by, 0, a) })
    const arrow = (sign, words, by) => el('button', { type: 'button', class: 's-move', 'aria-label': words, title: words, onclick: () => move(by) }, sign)
    return el('section', { class: 's-on' }, el('header', {}, el('button', { type: 'button', 'aria-pressed': 'true', title: STORE.takeOff, onclick: () => this.toggle(key) }, w.name), n > 1 && i ? arrow('↑', STORE.sooner, -1) : null, n > 1 && i < n - 1 ? arrow('↓', STORE.laterOn, 1) : null), el('label', { class: 's-number' }, el('span', {}, STORE.strength), el('input', { type: 'range', min: 0, max: 1, step: .02, value: much ?? 1, disabled: much === null, oninput: e => put(withStrength(options(), +e.target.value, strengthOf(options()).always)) }), el('output')), ...Object.entries(w.numbers).map(([k, v]) => this.number(k, v, options, put)), el('label', { class: 's-check', title: STORE.alwaysSays }, el('input', { type: 'checkbox', checked: always, onchange: e => put(withStrength(options(), strengthOf(options()).much ?? 1, e.target.checked)) }), el('span', {}, STORE.always)))
  }
  // One number: something to turn, to switch, to choose or to write. A lambda in its place cannot be turned.
  number(key, v, options, put) {
    const usual = usualOf(v), now = numberIn(options(), key, usual), set = x => put(withNumber(options(), key, x, usual)), name = el('span', {}, key), as = kind => ({ class: kind, 'data-key': key })
    if (typeof v === 'boolean') return el('label', as('s-check'), el('input', { type: 'checkbox', checked: now === true, disabled: now === null, onchange: e => set(e.target.checked) }), name)
    if (key === 'color') return el('label', as('s-pick'), name, el('select', { disabled: now === null, onchange: e => set(+e.target.value) }, ...['', 'red', 'yellow'].map((q, i) => el('option', { value: i, selected: i === now }, q || 'none'))))
    if (v?.of) return el('label', as('s-pick'), name, el('select', { disabled: now === null, onchange: e => set(e.target.value) }, ...v.of.map(q => el('option', { value: q, selected: q === now }, q))))
    if (typeof v === 'string') return el('label', as('s-pick'), name, el('input', { type: 'text', value: now ?? '', maxlength: 60, oninput: e => set(e.target.value.replace(/['\\\n]/g, '')) }))
    const [, a, b, step] = v, out = el('output', {}, now === null ? 'λ' : String(now)); return el('label', as('s-number'), name, el('input', { type: 'range', min: a, max: b, step, value: now ?? usual, disabled: now === null, oninput: e => { out.textContent = String(+e.target.value); set(+e.target.value) } }), out)
  }
  // Somebody has turned a number in the text: the switches follow.
  turned() {
    const show = (box, options, numbers) => { for (const l of box.querySelectorAll('[data-key]')) { const v = numbers[l.dataset.key]; if (v === undefined) continue; const now = numberIn(options, l.dataset.key, usualOf(v)), i = l.querySelector('input,select'), out = l.querySelector('output'); if (i && document.activeElement !== i && now !== null) i.type === 'checkbox' ? i.checked = now : i.value = now; if (out) out.textContent = now === null ? 'λ' : String(now) } }
    show(this.numbers, this.recipe.thing.options, this.item.numbers); [...this.wrongs.querySelectorAll('.s-on')].forEach((box, i) => { const w = this.recipe.wrongs[i]; if (w) show(box, w.options, wrongOf(w.name).numbers) })
  }
  // #endregion

  // #region keeping
  // What one has made stays at the top of the sheet, on this computer.
  save() { const c = this.canvas, w = 300, k = el('canvas', { width: w, height: w }), g = k.getContext('2d'), s = Math.min(c.width, c.height); this.stage?.draw(c, c.width, c.height); g.drawImage(c, (c.width - s) / 2, (c.height - s) / 2, s, s, 0, 0, w, w); keep([{ text: this.text, name: this.recipe ? this.item.name : STORE.own, picture: k.toDataURL('image/jpeg', .85) }, ...kept().filter(q => q.text !== this.text)]); this.strip(); this.root.classList.add('s-took'); setTimeout(() => this.root.classList.remove('s-took'), 260) }
  strip() { const list = kept(); this.mine.hidden = !list.length; this.mine.replaceChildren(el('div', { class: 's-grid' }, ...list.map(q => el('figure', {}, el('button', { type: 'button', onclick: () => this.takeText(q.text) }, el('img', { src: q.picture, alt: '' }), el('span', {}, q.name)), el('button', { type: 'button', class: 's-drop', 'aria-label': `${STORE.drop}: ${q.name}`, title: STORE.drop, onclick: () => { keep(kept().filter(o => o.text !== q.text)); this.strip(); this.laid = this.moved = true } }, '×'))))); this.laid = true }
  // #endregion

  // #region pictures
  show(thing) {
    const got = partAndPlace(thing, this.place ??= place('Ninety-Nine').gloom(page({ dark: this.dark })).day(12, { sun: passing, colors: () => 'Ninety-Nine', mist: () => 0 }).skyline(false).motes(0).water(null)), s = got.where.state, graph = compile(got.part, { seed: s.seed }); if (!this.stage) this.stage = new Stage(got.where); const st = this.stage; st.session = sessionFor(got, graph, { height: () => 0, water: -Infinity }); st.show(graph); empty(st); this.graph = graph
  }
  frame(now) {
    const dt = hold((now - (this.last ?? now)) / 1000, 0, .1); this.last = now; if (!this.on) return; this.t += dt; const [w, h] = pixels({ width: innerWidth, height: innerHeight }), c = this.canvas
    if (this.mode === 'all') {
      const over = this.over; for (const [k, v] of this.wake) { const to = k === over ? 1 : 0, q = hold(v + Math.sign(to - v) * dt / (to ? 1.1 : .5)); this.wake.set(k, q); if (!to && !q) { this.wake.delete(k); this.awake.delete(k); this.moved = true } }
      if (over && !this.wake.has(over)) { (this.awake ??= new Set()).add(over); this.wake.set(over, 0); this.moved = true } if (this.moved || this.waits_ || !this.stage) { this.moved = false; this.sheetOf() } if (!this.stage) return
      const H = innerHeight / this.unit * CELL, x = innerWidth / 2 / this.unit * CELL, y = 60 - (this.sheet.scrollTop + innerHeight / 2) / this.unit * CELL, far = 24; this.stage.eyes = { from: [x, y, far], look: [x, y, 0], lens: 2 * Math.atan(H / 2 / far) * 57.29578, exact: true }
    } else { if (!this.stage || !this.box) return; // It fills half of the page's height, or most of the width between the words: whatever comes first.
      const [x, y0, z, wide, high] = this.box, lens = 20, room = (this.narrow ? .84 * innerWidth : .84 * Math.max(300, innerWidth - 640)) / innerHeight, V = Math.max(high / (this.narrow ? .34 : .5), wide / room, .08) * this.zoom, far = V / 2 / Math.tan(lens / 114.6), y = y0 - (this.narrow ? .20 * V : 0), a = this.turn, b = this.tilt; this.stage.eyes = { from: [x + far * Math.sin(a) * Math.cos(b), y + far * Math.sin(b), z + far * Math.cos(a) * Math.cos(b)], look: [x, y, z], lens, exact: true } }
    { const e = this.stage.eyes, a = w / h; if (a < 1.25) e.lens /= Math.sqrt(1.5 / a) }          // a stage widens its lens on a narrow page. Here everything has been measured already
    const st = this.stage; st.tick(this.t, dt, { at: { x: 99, y: 0, z: 99 }, on: false }); empty(st); this.dark.eyes = 1; if (c.width !== w || c.height !== h) { c.width = w; c.height = h } st.draw(c, w, h)
  }
  // #endregion
}
const usualOf = v => Array.isArray(v) ? v[0] : v?.of ? v.of[0] : v, shapeOf = ({ thing, wrongs }) => [thing.name, ...wrongs.map(w => w.name)].join()

// #region made
// The text runs as a script of the page, with everything in reach that the valley is made of. It is an expression, or a program that ends with return.
let count = 0
export function made(text) {
  const key = `__store${count++}`, names = Object.keys(SCOPE).filter(n => /^[A-Za-z_$][\w$]*$/.test(n)); let broken = null; const hear = e => { broken = new Error(e.message.replace(/^Uncaught (?:\w+: )?/, '').replace(/^Failed to execute .*?: (?=\S)/, '')); e.preventDefault() }; addEventListener('error', hear)
  const run = body => { broken = null; const s = document.createElement('script'); s.textContent = `window.${key} = ({ ${names.join(', ')} }) => { ${body}\n}`; document.head.append(s); s.remove() }
  run(`return (${text.trim().replace(/;$/, '')}\n)`); if (broken) { const first = broken; run(`{ ${text} }`); if (broken) broken = first } removeEventListener('error', hear); if (broken) throw broken
  const f = window[key]; delete window[key]; const thing = f(SCOPE); if (kindOf(thing) !== 'part') throw Object.assign(new Error(STORE.noPart), { hint: STORE.noPartHint }); return thing
}
// #endregion
