// The print settings: with which press are the pictures of this page printed, and how is it set?
//
// Everything here is a press, the value of chapter 17. A ready-made print is one. What a slider changes is written as more words behind it,
// such as .set({ light: 0.3 }), and the text of the whole press can be read and changed. So the sliders and the script are two views of the same thing.
import { kindOf, prints, compile, Session, reader } from './reverie.js'
import { Stage } from './stage.js'
import { SETTINGS, MARKS, TONES, USUAL, engrave } from './press.js'
import { palettes, color } from './palettes.js'
import { el, icon, setStyle, pressOf, run, Editor, brightness } from './lab.js'

// ---------------------------------------------------------------- what is remembered

const read = name => { try { return localStorage.getItem(name) } catch { return null } }, write = (name, value) => { try { localStorage.setItem(name, value); return true } catch { return false } }
const parsed = text => { try { return JSON.parse(text) } catch { return null } }
// chosen: the name of a ready-made print, or 'own' and a number. texts: what the reader has changed about ready-made ones. own: the prints of the reader.
const room = { chosen: 'ink', texts: {}, own: [], always: false, ...parsed(read('press-room')) ?? former() }
// What an earlier version of this page has kept: a name, one number for each print, and one press.
function former() {
  const chosen = read('print'), amounts = parsed(read('print-amounts')) ?? {}, code = read('print-own'), was = {}
  if (code) was.own = [{ id: 1, name: 'My print', code }]
  if (chosen === 'own' && code) was.chosen = 'own1'; else if (chosen in prints) was.chosen = chosen
  was.texts = Object.fromEntries(Object.entries(amounts).filter(([n]) => prints[n]?.state.slider).map(([n, v]) => [n, `draw(prints.${n}\n  .slider('${prints[n].state.slider[0]}', ${v}))`]))
  return was
}
const store = () => write('press-room', JSON.stringify(room))
const ownOf = name => name.startsWith('own') ? room.own.find(o => 'own' + o.id === name) : null
// The text of a ready-made print is cut out of the library, once it has arrived. Before that, its name has to do.
let source = null
const plain = name => `draw(prints.${name})`
const written = name => {
  const body = source?.split(`// #region ${name}\n`)[1]?.split('// #endregion')[0]?.trim(); if (!body) return plain(name)
  const called = [...body.matchAll(/^const (\w+) = press\(/gm)].at(-1)[1]; return `${body.replace(`const ${called} = press(`, 'const mine = press(')}\ndraw(mine)`
}
const textOf = name => ownOf(name)?.code ?? room.texts[name] ?? written(name)
const nameOf = name => ownOf(name)?.name ?? prints[name].name

// ---------------------------------------------------------------- a press as text

// The last line of a script is draw(…). In its brackets stands a press, and behind it may stand lines that the sliders have written.
const LAST = /^((?:[\s\S]*\n)?)draw\(([\s\S]*?)((?:\n  \.(?:slider|paper|ink|gap|tones|set)\([^\n]*\))*)\)\s*$/
const split = text => { const m = text.match(LAST); return m && { before: m[1], base: m[2], more: m[3] } }
const known = new Map()
const baseOf = ({ before, base }) => { const key = `${before}draw(${base})`; if (!known.has(key)) { known.clear(); known.set(key, pressOf(key)) } return known.get(key) }

// #region changes
// What is different about a press, compared with the one that it began as?
const changes = (base, now) => {
  const a = base.state, b = now.state, other = (x, y) => Object.fromEntries(Object.entries(y).filter(([k, v]) => v !== x[k]))
  return {
    slider: b.slider && b.slider[1] !== a.slider?.[1] ? b.slider[1] : null, paper: b.paper !== a.paper && typeof b.paper === 'string' ? b.paper : null, gap: b.gap !== a.gap ? b.gap : null,
    inks: Object.fromEntries(b.plates.flatMap((q, i) => typeof q.ink === 'string' && q.ink !== a.plates[i]?.ink ? [[i + 1, q.ink]] : [])), tones: other(a.tones, b.tones), set: other({ ...SETTINGS, ...a.turns }, { ...SETTINGS, ...b.turns }),
  }
}
// The same changes as calls: once as text for the script, and once done to the press.
const calls = (base, c) => [
  c.slider !== null && ['slider', base.state.slider[0], c.slider],
  c.paper !== null && ['paper', c.paper, base.state.look],
  ...Object.entries(c.inks).map(([n, ink]) => ['ink', +n, ink]),
  c.gap !== null && ['gap', c.gap],
  Object.keys(c.tones).length && ['tones', c.tones],
  Object.keys(c.set).length && ['set', c.set],
].filter(Boolean)
const said = v => typeof v === 'string' ? `'${v}'` : typeof v === 'number' ? String(+v.toFixed(3)) : `{ ${Object.entries(v).map(([k, q]) => `${k}: ${said(q)}`).join(', ')} }`
const asText = (base, c) => calls(base, c).map(([name, ...args]) => `\n  .${name}(${args.map(said).join(', ')})`).join('')
const asPress = (base, c) => calls(base, c).reduce((p, [name, ...args]) => p[name](...args), base)
// #endregion

// ---------------------------------------------------------------- dice

const WORDS = ['Quiet Loud Cold Warm Bitter Early Late Lost Slow Hollow Electric Dusty Drowned Second Blind'.split(' '), 'moss copper lichen harbor signal thunder orchard violet engine lantern desert comet marsh coral anvil'.split(' ')]
const hex = (h, s, l) => '#' + [0, 8, 4].map(n => { const k = (n + h / 30) % 12, v = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(255 * v).toString(16).padStart(2, '0') }).join('')
// #region dice
// A press from a grammar: a kind of picture, colors that belong together, and one or two additions. The same number gives the same press.
export function dice(number) {
  let s = number * 2654435761 >>> 0; const next = () => { s = s + 0x6d2b79f5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  const pick = list => list[Math.floor(next() * list.length)], range = (a, b, digits = 2) => +(a + (b - a) * next()).toFixed(digits)
  const hue = next() * 360, turn = pick([25, 40, 150, 180, 205]), at = (t, sat, light) => hex((hue + t + 360) % 360, sat, light), night = next() < .34
  const paper = night ? at(0, .45, .09) : at(pick([0, 30, 180]), .45, .92), ink = night ? at(turn, .75, .8) : at(turn, .5, .13), second = at(turn + pick([90, 150, 200]), .75, night ? .62 : .58), third = at(pick([20, 60]), .8, night ? .7 : .7)
  const line = `far.band(3, 26).mix(${range(1, 2.8, 1)}, ${range(.5, 1.2, 1)})`, size = range(3.6, 7, 1), angle = pick([0, 15, 30, 45, 75])
  const kinds = {
    'one plate': () => [`  .paper('${paper}', { tooth: ${range(.02, .09)}, corners: ${range(0, .3)} })`,
      night ? `  .plate('${ink}', ({ measured, tone, edge }) =>\n    tone(measured.ramp(-0.4, 2.6).times(0.85), { size: ${size} }).over(edge))`
        : `  .plate('${ink}', ({ dark, tone, edge }) =>\n    tone(dark.clamp().times(${range(.6, .95)}), { size: ${size}, angle: ${angle} }).over(edge))`],
    'two plates': () => [`  .paper('${at(30, .4, .94)}', { tooth: 0.06 })`,
      `  .plate('${at(turn, .85, .62)}', ({ exposed, dots }) =>\n    dots(exposed.${pick(['green', 'red'])}().flip().ramp(0.15, 1), { size: ${size}, angle: ${angle} }), { clear: true })`,
      `  .plate('${at(turn + 150, .8, .36)}', ({ exposed, ${night ? 'lines' : 'dots'}, edge }) =>\n    ${night ? 'lines' : 'dots'}(exposed.blue().flip().ramp(0.3, 1.05), { size: ${size}, angle: ${angle + 60} }).over(edge),\n    { clear: true, shift: [${range(-3, 3, 1)}, ${range(-2, 2, 1)}] })`],
    'a new light': () => [`  .paper(({ exposed }) => {\n    const light = exposed.gray()${next() < .4 ? `.terrace(${pick([.125, .167, .2])}, 0.85)` : ''}\n    const low = light.ramp(0, 0.45).mix('${at(0, .6, .1)}', '${at(turn, .65, .42)}')\n    const high = light.ramp(0.45, 1).mix('${at(turn + 20, .8, .6)}', '${at(turn + 60, .85, .88)}')\n    return light.band(0.35, 0.55).mix(low, high)\n  }, { tooth: ${range(.02, .08)}, corners: ${range(0, .3)} })`,
      `  .plate('${at(0, .6, .08)}', ({ edge }) => edge.times(${range(.6, 1)}))`],
    'sheets': () => [`  .paper(({ far, sky, y }) => {\n    const back = far.per(${range(3, 5, 1)}).root().ramp(1, 4.5).terrace(${pick([.1, .125, .167])}, 0.92)\n    const sheet = back.mix('${at(0, .6, .15)}', '${at(turn, .7, .75)}')\n    return sky.mix(sheet, y.per(625).mix('${at(turn, .7, .8)}', '${at(turn + 40, .7, .92)}'))\n  })`,
      `  .plate('${at(0, .6, .1)}', ({ dark, edge }) => dark.band(0.3, 1).times(0.4).over(edge.times(${range(0, .6)})))`],
    'a brush': () => [`  .paper(({ brush }) => brush({ size: ${range(4, 14, 1)} }).richer(${range(.6, 1.7)}).mix('${at(turn, .7, .07)}', '${at(turn + 30, .6, .97)}'),\n    { tooth: ${range(0, .08)}, rich: ${range(1, 1.5)} })`,
      `  .plate('${at(turn, .5, .1)}', ({ edge }) => edge.times(${range(.4, 1)}))`],
  }
  const kind = pick(Object.keys(kinds)), rows = kinds[kind]()
  const more = [
    () => `  // What stands out gets an ink of its own.\n  .plate('${third}', ({ accent }) => accent.times(0.9))`,
    () => `  // Lines through the air, closer together near the ground.\n  .plate('${second}', ({ sky, y, lines }) =>\n    lines(y.per(625).flip().times(0.6), { size: ${range(5, 11, 1)}, angle: ${pick([0, 0, 30, 90])} }).times(sky)${kind === 'two plates' ? ', { clear: true }' : ''})`,
    () => `  // Creases, drawn in another color.\n  .plate('${second}', ({ crease }) => crease.times(0.8))`,
    () => `  // Far things fade into a haze.\n  .plate('${second}', ({ far, sky }) => far.band(14, 90).times(sky.flip()).times(0.6))`,
  ]
  for (let k = pick([0, 1, 1, 2]); k > 0; k--) rows.push(more.splice(Math.floor(next() * more.length), 1)[0]())
  const tones = ['stone', 'bark', 'leaf', 'cap', 'skin', 'land'].filter(() => next() < .5).map(m => `${m}: '${pick(['dots', 'lines', 'rings', 'strokes', 'cross', 'specks'])}'`), name = `${pick(WORDS[0])} ${pick(WORDS[1])}`
  return `// Thrown with the dice: ${kind}. Number ${number}.\nconst mine = press('${name}').gap(${range(3.4, 6.5, 1)})\n${tones.length && kind === 'one plate' ? `  .tones({ ${tones.join(', ')} })\n` : ''}  .pen(({ far }) => ${line})\n${rows.join('\n')}\ndraw(mine)`
}
// #endregion

// ---------------------------------------------------------------- the sheet that is printed again and again

// Printers try an ink on a sheet that shows everything at once. This one has stone, bark, leaves, skin, a cap, iron, agate, water and light.
export const PROOF = `const land = hills({ size: 13, height: 0.8, seed: 5 }).plus(mound({ at: [3.4, 3.4], height: -2, radius: 4.2 })).plus(0.75)
const shell = part('shell').shape(coil({ turns: 3.2, growth: 2.2, size: 1.5, open: 0.5 })).marks('agate').grain(0.5).tint('petal').fade('foam').shade('wine')
const dry = plant => plant.where(({ at }) => at.y > 0.12)
show(part('proof')
  .emit(part('gate').emit(kit.arch({ span: 9, height: 5.6, thick: 0.8 }), points([[0, 0]]))
    .emit(kit.moss({ size: 0.6 }), over('arch', 70)).emit(kit.lantern({ drop: [0.6, 1.8] }), over('arch', 9, { face: 'down', above: 3.4 })), points([[-1.2, -4.4, 12]]))
  .emit(shell.lift(1.2).tilt(-14).roll(20), points([[-3.9, 0.4, 40]]))
  .emit(kit.ponderling(), points([[1, -1.6, 200]]))
  .emit(kit.parasol(), points([[5.1, -1.4, 30], [6.3, -0.2, 100]]))
  .emit(kit.trumpet({ height: 3 }), points([[-6.6, -2.4], [-5.8, -3.6]]))
  .emit(kit.boulder({ size: 1.1 }), points([[-1.4, 1.6, 20], [6.2, 3.4, 80], [-6.4, 2.6, 10]]))
  .emit(kit.traveler().turn(160), points([[-1.7, 2.5]]))
  .emit(dry(kit.toadstool()), points([[-3.2, 3], [-3.7, 3.4], [-2.9, 3.7], [-5.3, 2.7]]))
  .emit(kit.lily(), scatter(16, { radius: 2.8, apart: 0.7 }).move(3.6, 0, 3.4))
  .emit(kit.hull(), points([[11, -17, 60]]))
  .emit(kit.monolith(), points([[-12, -16, 70]]))
  .emit(dry(kit.grass({ length: 0.6 })), scatter(70, { radius: 9, inner: 2, apart: 0.8 })),
  place('Vermilion Basin').ground(land).water(0).from(-0.6, 2.5, 10.2).look(0.2, 2.1, -1).lens(46).sun(-70, 34).mist(0.7).motes(40).planet(24, 26, 0.12).extent(13))`
class Proof {
  constructor(canvas) {
    this.canvas = canvas; let drag = null
    canvas.addEventListener('pointerdown', e => { if (!this.stage) return; drag = [e.clientX, e.clientY, this.stage.orbit.turn, this.stage.orbit.tilt]; canvas.setPointerCapture(e.pointerId) })
    canvas.addEventListener('pointermove', e => { if (drag) { this.stage.orbit.turn = drag[2] - (e.clientX - drag[0]) * .008; this.stage.orbit.tilt = Math.min(1.2, Math.max(-.3, drag[3] + (e.clientY - drag[1]) * .005)); this.soon() } })
    for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { drag = null })
  }
  wake() {
    if (this.stage) return
    const { part, where } = run(PROOF, 'proof'), s = where.state, graph = compile(part, { seed: s.seed, ground: s.ground, habitat: s.habitat })
    this.stage = new Stage(where); this.stage.session = new Session(graph, { height: reader(s.ground), water: s.water }); this.stage.show(graph); this.stage.tick(3.4, 0, { at: { x: 99, y: 0, z: 99 }, on: false })
  }
  soon() { this.wait ??= requestAnimationFrame(() => { this.wait = null; this.draw() }) }
  draw() { if (!this.stage || !this.canvas.clientWidth) return; const k = Math.min(devicePixelRatio || 1, 2), w = 2 * Math.round(this.canvas.clientWidth * k / 2), h = 2 * Math.round(w * .28); this.stage.done = -1e9; this.stage.draw(this.canvas, w, h * 1) }
  // A small picture for a print of the reader's own, as text that fits into the memory of the browser.
  face() { this.wake(); const c = el('canvas'), { turn, tilt, zoom } = this.stage.orbit; Object.assign(this.stage.orbit, { turn: 0, tilt: 0, zoom: 1 }); this.stage.done = -1e9; this.stage.draw(c, 240, 150); Object.assign(this.stage.orbit, { turn, tilt, zoom }); return c.toDataURL('image/webp', .8) }
}

// ---------------------------------------------------------------- the panel

const ORDER = Object.keys(prints), COLUMNS = 3          // the small pictures lie side by side in one file, in this order
const ABOUT = { light: ['Light', -1.5, 1.5, 'darker', 'lighter'], lines: ['Width of the lines', 0, 3], size: ['Size of dots and strokes', .5, 2.5], colors: ['Strength of the colors', 0, 2.5], grain: ['Grain of the paper', 0, 4], corners: ['Dark corners', 0, 3] }
let panel = null
class Panel {
  constructor() {
    const tab = (key, name) => el('button', { type: 'button', role: 'tab', id: `room-${key}`, 'aria-controls': `room-${key}-page`, onclick: () => this.turn(key) }, name)
    this.tabs = { prints: tab('prints', 'Prints'), settings: tab('settings', 'Settings'), script: tab('script', 'Script') }
    this.pages = Object.fromEntries(Object.keys(this.tabs).map(k => [k, el('section', { role: 'tabpanel', id: `room-${k}-page`, 'aria-labelledby': `room-${k}`, class: `page-${k}` })]))
    this.title = el('b'); this.undo = el('button', { type: 'button', class: 'push small', onclick: () => this.reset() }, 'As it was')
    this.canvas = el('canvas', { role: 'img', 'aria-label': 'A still life with stone, bark, leaves, skin, iron and water, printed with the chosen press' }); this.proof = new Proof(this.canvas)
    this.always = el('input', { type: 'checkbox', onchange: e => { room.always = e.target.checked; store(); this.print() } }); this.always.checked = room.always
    this.el = el('aside', { class: 'printer-panel', 'aria-label': 'How the pictures are printed', hidden: '' },
      el('header', {}, el('h2', {}, 'Print'), this.title, this.undo, el('button', { type: 'button', class: 'push small', 'aria-label': 'Close the print settings', onclick: () => this.show(false) }, icon('M4 4l10 10M14 4L4 14'))),
      this.canvas, el('div', { class: 'tabs', role: 'tablist' }, ...Object.values(this.tabs)), ...Object.values(this.pages))
    this.el.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.target.closest('[contenteditable]')) { e.stopPropagation(); this.show(false) } })
    // the script
    this.editor = new Editor('The press as a program. You can edit it.', (text, ms) => { clearTimeout(this.timer); this.timer = setTimeout(() => this.edited(text), ms) })
    this.problem = el('p', { class: 'problem', role: 'status', hidden: '' }); this.name = el('input', { class: 'field', type: 'text', maxlength: 40, 'aria-label': 'Name of your print', placeholder: 'Name' }); this.told = el('p', { class: 'say', role: 'status' })
    const push = (name, act) => el('button', { type: 'button', class: 'push small', onclick: act }, name)
    this.pages.script.append(el('p', { class: 'say' }, 'A print is a program. It says what the paper is like, how wide the pen is, and which ink goes where. ', el('a', { href: '#ink-paint-manga' }, 'Chapter 17'), ' explains every word, and pointing at one tells you what it does. Numbers can be dragged.'),
      el('div', { class: 'desk small' }, el('pre', { 'data-code': '' }, this.editor.code), this.problem),
      el('div', { class: 'controls' }, push('Copy', () => this.copy()), push('Begin with an empty press', () => this.adopt(EMPTY, 'New print'))),
      el('div', { class: 'controls keep-it' }, this.name, push('Keep it as a print of your own', () => this.keepIt())), this.told)
    document.body.append(this.el); this.turn('prints')
  }

  // ---------------------------------------------------------------- choose

  shelf() {
    const card = (name, face, label) => el('button', { type: 'button', class: 'print-card', 'aria-pressed': String(room.chosen === name), 'data-print': name, onclick: () => this.choose(name) }, face, el('span', {}, label))
    const small = i => el('i', { style: `background-position:${(i % COLUMNS) * 50}% ${Math.floor(i / COLUMNS) / (Math.ceil(ORDER.length / COLUMNS) - 1) * 100}%` })
    const own = room.own.map(o => el('div', { class: 'mine' }, card('own' + o.id, o.face ? el('img', { src: o.face, alt: '' }) : el('i', { class: 'blank' }), o.name), el('button', { type: 'button', class: 'drop', 'aria-label': `Throw ${o.name} away`, title: 'Throw it away', onclick: () => this.drop(o) }, '×')))
    this.pages.prints.replaceChildren(
      ...own.length ? [el('h3', {}, 'Yours'), el('div', { class: 'prints' }, ...own), el('h3', {}, 'Ready-made')] : [],
      el('div', { class: 'prints' }, ...ORDER.map((n, i) => card(n, small(i), prints[n].name + (room.texts[n] ? ' *' : '')))),
      el('div', { class: 'controls' }, el('button', { type: 'button', class: 'push', onclick: () => this.adopt(dice(Math.floor(Math.random() * 1e6))) }, 'Throw the dice')),
      el('label', { class: 'tick' }, this.always, 'Print those scenes like this, too, that have chosen a print themselves'))
  }
  choose(name) { room.chosen = name; store(); this.told.textContent = ''; this.load(); this.pages.prints.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }) }
  drop(o) { room.own = room.own.filter(q => q !== o); if (room.chosen === 'own' + o.id) room.chosen = 'ink'; store(); this.load() }
  // Show the press that is chosen: print with it, and fill all three pages.
  load() { const text = textOf(room.chosen); this.editor.write(text); this.use(text); this.shelf(); this.dials() }
  // Another press comes in: from chapter 17, from the dice, or an empty one. It gets a place among the reader's own prints.
  adopt(code, name) {
    let made; try { made = pressOf(code) } catch (e) { this.fail(e); return false }
    const id = Math.max(0, ...room.own.map(o => o.id)) + 1, entry = { id, name: name ?? made.name, code }
    if (room.own.length > 23) room.own.shift()
    room.own.push(entry); room.chosen = 'own' + id; this.use(code); this.paint(entry); this.load(); return true
  }
  paint(entry) { try { entry.face = this.proof.face() } catch (e) { console.error(e) } if (!store()) { delete entry.face; store() } }
  reset() { const own = ownOf(room.chosen); if (own) { if (own.first) own.code = own.first } else delete room.texts[room.chosen]; store(); this.load() }

  // ---------------------------------------------------------------- set

  dials() {
    const page = this.pages.settings, text = textOf(room.chosen), parts = split(text)
    this.title.textContent = nameOf(room.chosen); const own = ownOf(room.chosen); this.undo.hidden = own ? !own.first || own.first === own.code : !(room.chosen in room.texts)
    if (!parts || !this.press) { page.replaceChildren(el('p', { class: 'say' }, 'The script has a mistake, or it does not end with draw(…). When it runs again, its settings appear here.')); return }
    const base = baseOf(parts), s = this.press.state, alter = act => { const c = changes(base, this.press); act(c); this.rewrite(parts, base, c) }
    const slider = (label, value, min, max, change, usual) => {
      const out = el('output', {}, String(+value.toFixed(2))), input = el('input', { type: 'range', min, max, step: (max - min) / 60, value, oninput: () => { const v = Math.abs(+input.value - usual) < (max - min) / 90 ? usual : +input.value; out.textContent = String(+v.toFixed(2)); change(+v.toFixed(3)) } })
      return el('label', { class: 'dial-row', ondblclick: () => { input.value = usual; out.textContent = String(+usual.toFixed(2)); change(usual) } }, el('span', {}, label, ' ', out), input)
    }
    const well = (label, value, change) => { const fixed = typeof value === 'function'; return el('label', { class: 'well' }, el('input', { type: 'color', value: fixed ? '#888888' : shown(value), ...fixed ? { disabled: '' } : {}, oninput: e => change(e.target.value) }), el('span', {}, label, fixed ? el('small', {}, 'made by a lambda') : typeof value === 'string' && value[0] !== '#' ? el('small', {}, `${value}, from the colors of each scene`) : typeof value === 'object' ? el('small', {}, 'mixed with a color of each scene') : '')) }
    const turns = { ...SETTINGS, ...s.turns }, first = { ...SETTINGS, ...base.state.turns }, patterned = /\b(hatch|tone)\(/.test(engrave(this.press).shown)
    page.replaceChildren(
      ...s.slider ? [slider(s.slider[0], s.slider[1], 0, 1, v => alter(c => { c.slider = v === base.state.slider?.[1] ? null : v }), base.state.slider?.[1] ?? .5)] : [],
      ...Object.entries(ABOUT).map(([k, [label, min, max]]) => slider(label, turns[k], min, max, v => alter(c => { if (v === first[k]) delete c.set[k]; else c.set[k] = v }), first[k])),
      el('h3', {}, 'Colors'), el('div', { class: 'wells' }, well('Paper', s.paper, v => alter(c => { c.paper = v })), ...s.plates.map((q, i) => well(`Ink ${i + 1}`, q.ink, v => alter(c => { c.inks[i + 1] = v })))),
      ...patterned ? [el('h3', {}, 'Patterns'), slider('Distance of the strokes', s.gap, 2.5, 12, v => alter(c => { c.gap = v === base.state.gap ? null : v }), base.state.gap),
        el('p', { class: 'say' }, 'Which pattern does each kind of surface get where it is dark?'),
        el('div', { class: 'tones' }, ...SURFACES.map(m => { const now = s.tones[m] ?? USUAL[m] ?? (m === 'land' ? '' : 'dots'), pick = el('select', { onchange: e => alter(c => { if (e.target.value === (base.state.tones[m] ?? '')) delete c.tones[m]; else c.tones[m] = e.target.value }) }, ...(m === 'land' && !s.tones.land ? ['by its slope'] : []).map(o => el('option', { value: '' }, o)), ...Object.keys(TONES).map(t => el('option', { value: t }, t))); pick.value = now; return el('label', {}, el('span', {}, m), pick) }))] : [],
      el('h3', {}, 'True light'), brightness('How bright pictures in true light are, whatever the print'))
  }
  // A slider has moved. The press gets the changes at once, and the script gets them as words.
  rewrite(parts, base, c) {
    const text = `${parts.before}draw(${parts.base}${asText(base, c)})`
    this.keepText(text); this.editor.write(text); this.problem.hidden = true; this.press = asPress(base, c); this.print(); this.mark()
  }
  keepText(text) { const own = ownOf(room.chosen); if (own) { own.first ??= own.code; own.code = text } else if (text === written(room.chosen) || text === plain(room.chosen)) delete room.texts[room.chosen]; else room.texts[room.chosen] = text; clearTimeout(this.saving); this.saving = setTimeout(store, 300) }
  mark() { const own = ownOf(room.chosen); this.undo.hidden = own ? !own.first || own.first === own.code : !(room.chosen in room.texts); const card = this.pages.prints.querySelector(`[data-print="${room.chosen}"] span`); if (card && !own) card.textContent = prints[room.chosen].name + (room.texts[room.chosen] ? ' *' : '') }

  // ---------------------------------------------------------------- write

  use(text) { try { this.press = pressOf(text); this.problem.hidden = true; this.print(); return true } catch (e) { this.fail(e); return false } }
  fail(e) { this.problem.hidden = false; this.problem.replaceChildren(el('b', {}, `${e.line > 0 ? `Line ${e.line}: ` : ''}${e.message}`), ...e.hint ? [el('br'), e.hint] : []) }
  edited(text) { this.keepText(text); if (this.use(text)) this.dials(); this.mark() }
  print() { const as = room.chosen in prints && !room.texts[room.chosen] ? room.chosen : this.press; setStyle(as, room.always); if (!this.el.hidden) { this.proof.wake(); this.proof.soon() } dispatchEvent(new CustomEvent('print-changed', { detail: { name: nameOf(room.chosen) } })) }
  async copy() {
    const text = this.editor.text; let done = true
    try { await navigator.clipboard.writeText(text) } catch { const t = Object.assign(document.createElement('textarea'), { value: text, style: 'position:fixed;opacity:0' }); this.el.append(t); t.select(); try { done = document.execCommand('copy') } catch { done = false } t.remove() }
    this.told.textContent = done ? 'Copied. Send it to somebody, or put it into the brackets of .print(…) in a scene: the press without draw().' : 'The browser does not allow it. Select the text by hand.'
  }
  keepIt() {
    const text = this.editor.text, name = this.name.value.trim(), own = ownOf(room.chosen)
    if (!this.use(text)) return
    if (own && (!name || name === own.name)) { own.first = own.code = text; this.paint(own); this.load(); this.told.textContent = `${own.name} is kept.`; return }
    if (!own) { delete room.texts[room.chosen] }
    if (this.adopt(text, name || `My ${prints[room.chosen]?.name.toLowerCase() ?? 'print'}`)) { this.name.value = ''; this.told.textContent = `${nameOf(room.chosen)} now stands among your prints.` }
  }

  // The texts of the ready-made prints.
  async bring() { if (source) return; try { source = await (await fetch(new URL('./prints.js', import.meta.url))).text() } catch { return } if (!room.texts[room.chosen] && !ownOf(room.chosen)) { this.editor.write(textOf(room.chosen)); this.dials() } }

  // ---------------------------------------------------------------- open and close

  turn(key) { document.documentElement.classList.toggle('writes', key === 'script'); for (const k in this.tabs) { this.tabs[k].setAttribute('aria-selected', String(k === key)); this.pages[k].hidden = k !== key } }
  show(on) {
    if (on === !this.el.hidden) return
    // The page makes room for the panel. What the reader was looking at stays where it is: the scene in the middle, or else the text at the top.
    const high = b => Math.min(b.bottom, innerHeight) - Math.max(b.top, 60), all = [...document.querySelectorAll('demo-view, play-ground')].map(e => [high(e.getBoundingClientRect()), e]).filter(q => q[0] > 160 && q[1].offsetParent).sort((a, b) => b[0] - a[0])
    const mark = all[0]?.[1] ?? document.elementFromPoint(Math.min(innerWidth / 3, 400), 150)?.closest('p, h2, h3, li, pre, figure, table'), y = mark?.getBoundingClientRect().top
    const root = document.documentElement, small = innerWidth <= 760, goal = small && on && all[0] ? 66 : y; root.style.overflowAnchor = 'none'          // otherwise the browser corrects the place as well, and it is moved twice
    this.el.hidden = !on; root.classList.toggle('with-panel', on)
    const back = () => { if (mark && !document.querySelector('.theater')) scrollBy({ top: (small && mark.view?.getBoundingClientRect ? mark.view : mark).getBoundingClientRect().top - goal, behavior: 'instant' }) }
    back(); requestAnimationFrame(() => { back(); root.style.overflowAnchor = '' })
    if (on) { this.before = document.activeElement; if (!this.press) this.load(); this.proof.wake(); this.proof.soon(); this.tabs.prints.focus({ preventScroll: true }); this.bring() } else this.before?.focus?.({ preventScroll: true })
    dispatchEvent(new CustomEvent('print-panel', { detail: on }))
  }
}
const SURFACES = Object.keys(MARKS).filter(m => !['film', 'veil', 'beam', 'glass', 'crown'].includes(m))
const EMPTY = `// The shortest press: gray dots where it is dark, and lines.\nconst mine = press('Mine')\n  .plate('#1d1838', ({ dark, edge, tone }) =>\n    tone(dark.clamp().times(0.7)).over(edge))\ndraw(mine)`
// A color that a well can show. Names stand for the colors of a scene, and here one palette stands for all of them.
const shown = value => '#' + color(value, palettes['Vermilion Basin']).map(v => Math.round(255 * Math.min(1, Math.max(0, v)) ** (1 / 2.2)).toString(16).padStart(2, '0')).join('')

const here = () => panel ??= new Panel()
export const open = () => here().show(true)
export const toggle = () => here().show(here().el.hidden)
// A press of the reader's own, as text. Chapter 17 sends one.
export const adopt = code => here().adopt(code)
// When the page begins: print as the last time.
export const wake = () => { const p = here(); if (!(room.chosen in prints) && !ownOf(room.chosen)) room.chosen = 'ink'; p.load() }
export const memory = room
