// Ask an animal. A click on it opens a panel: what it feels, what it wants, and what becomes of all that. Its urges are drawn over the picture as arrows.
// With hands, everything that stands in the world can also be taken out, carried elsewhere and put down.
import { stateOf } from './core.js'
import { mindsOf } from './circuit.js'
import { el, calm, highlight } from './lab.js'

export const COLORS = ['#ffc04a', '#ff7fae', '#59b8d8', '#6fc79a', '#b9a5ff', '#ff8a6b', '#8ff0dd', '#e8e08a']
const INK = '#1d1838', PAPER = '#fffdf4', RATE = 1 / 6, KEPT = 120                     // the curves have six values for each second, and show the last 20 seconds
const two = v => (Math.abs(v) < .005 ? 0 : v).toFixed(2)

// #region arrow
// An arrow with an outline, for bright and for dark pictures.
export function arrow(g, [x, y], [u, v], color, wide = 4) {
  const far = Math.hypot(u - x, v - y), t = Math.atan2(v - y, u - x), r = Math.min(4 + wide * 1.8, .7 * far)
  if (far < 3) return
  g.lineCap = g.lineJoin = 'round'
  for (const [w, c] of [[wide + 3.5, INK], [wide, color]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.moveTo(u - r * Math.cos(t - .5), v - r * Math.sin(t - .5)); g.lineTo(u, v); g.lineTo(u - r * Math.cos(t + .5), v - r * Math.sin(t + .5)); g.stroke() }
}
export function plate(g, words, x, y, wide = Infinity) {
  g.font = '600 13px Mono, monospace'; g.textBaseline = 'middle'; g.textAlign = 'left'
  const w = g.measureText(words).width, a = Math.max(6, Math.min(wide - w - 6, x - w / 2))
  g.fillStyle = PAPER; g.fillRect(a - 5, y - 10, w + 10, 20); g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(a - 5, y - 10, w + 10, 20); g.fillStyle = INK; g.fillText(words, a, y + 1)
}
// #endregion

export class Asker {
  // host has a canvas in an element called view, a stage, a graph, a session and a pointer, and wake() makes it draw again.
  // hands: which parts can be put down, as names with commas. write takes lines into the program, and words says how the program writes a part.
  constructor(host, { view = host.view, hands = null, wake = () => {}, write = null, words = null, choose = () => {} } = {}) {
    Object.assign(this, { host, view, wake, write, words, choose, hands: hands?.split(',').map(h => h.trim()).filter(Boolean), node: null, past: [], since: 0, mode: null })
    this.sheet = el('canvas', { class: 'sheet', 'aria-hidden': 'true' }); view.append(this.sheet)
    this.title = el('p', { class: 'say', role: 'status' }); this.hint = 'Click an animal, and it says what it feels and what it wants.'
    this.next = el('button', { type: 'button', class: 'push', onclick: () => this.step() }, 'Ask somebody')
    this.end = el('button', { type: 'button', class: 'push', hidden: '', onclick: () => this.ask(null) }, 'Let it go')
    this.beat = calm ? el('button', { type: 'button', class: 'push', onclick: () => this.pass(1) }, 'Let one second pass') : null       // for readers who asked for less motion, the world stands still
    this.rose = el('canvas', { class: 'rose', role: 'img', 'aria-label': 'The animal and its urges, seen from above' })
    this.feels = el('div', {}); this.wants = el('div', {}); this.does = el('p', { class: 'deeds' })
    this.mind = el('div', { class: 'mind', hidden: '' }, this.rose, el('div', {}, el('b', {}, 'It feels'), this.feels, this.does), el('div', {}, el('b', {}, 'It wants'), this.wants))
    this.el = el('section', { class: 'asked', 'aria-label': 'Ask an animal of this scene' }, el('div', { class: 'asking' }, this.title, ...[this.beat, this.next, this.end].filter(Boolean)), this.mind)
    if (this.hands) this.el.append(this.tools())
    this.tell()
  }

  // ---------------------------------------------------------------- who

  // Everybody who lives by a circuit, and with hands everything else that stands there by itself.
  get animals() { return (this.host.session?.agents ?? []).filter(n => n.part.acts.some(a => a.circuit) && this.host.graph.find(n.name).includes(n)) }
  get things() { return (this.host.graph?.tree.lines ?? []).filter(l => l.spawned || l.kids.length <= 40).flatMap(l => l.kids) }
  placeOf(node) { const at = node.self?.at, m = node.matrix; return at ? [at.x, at.y, at.z] : [m[12], m[13], m[14]] }
  // Which of them is under this point of the picture, given in pixels? Those far away are small, so the reach becomes smaller with the distance, and never less than a finger.
  under(x, y) {
    const { stage } = this.host, w = this.view.clientWidth, h = this.view.clientHeight, animals = new Set(this.animals), list = this.bench ? [...animals, ...this.things.filter(n => !animals.has(n))] : [...animals]
    let best = null
    for (const node of list) {
      const [a, b, c] = this.placeOf(node), [u, v, far] = stage.onPaper([a, b + .35, c]); if (far < .2) continue
      const d = Math.hypot(u * w - x, v * h - y) / Math.max(24, Math.min(90, .55 * this.scale(far))) * (animals.has(node) ? 1 : 1.6)
      if (d < 1 && d < (best?.d ?? 1)) best = { node, d }
    }
    return best?.node ?? null
  }
  scale(far) { return this.view.clientHeight / 2 * this.host.stage.camera.projectionMatrix.elements[5] / far }          // pixels for each meter at this distance
  click(x, y) {
    if (this.mode) { const { at, on } = this.host.pointer; if (on) this.place(at); return true }
    const node = this.under(x, y); if (!node) return false
    this.ask(node === this.node ? null : node); return true
  }
  step() { const all = this.animals; if (!all.length) return; this.ask(all[(all.indexOf(this.node) + 1) % all.length]) }
  ask(node) {
    this.node = node; this.past = []; this.since = 1; this.drawn = null; this.path = node?.path ?? null
    this.mind.hidden = !node || !this.minds.length; this.end.hidden = !node; this.next.textContent = node ? 'Ask the next one' : 'Ask somebody'
    this.tell(); this.show(); this.choose(node); this.wake()
  }
  // A scene that is far away is let go. The address of the animal is enough to find it when the scene is built again.
  leave() { this.graph = this.node = null; this.past = [] }
  get minds() { return this.node ? mindsOf(this.node) : [] }
  tell() {
    const { node } = this
    if (this.mode) this.title.textContent = this.mode.says
    else if (!node) this.title.textContent = this.hint
    else { const all = this.host.graph.find(node.alias), name = `${node.alias}${all.length > 1 ? ` ${node.i + 1}` : ''}`; this.title.replaceChildren(el('b', {}, name), this.minds.length ? '' : node.part.acts.some(a => a.circuit) ? ' has not felt anything yet.' : ' has no circuit.') }
    for (const b of this.own ?? []) b.disabled = !node || !!this.mode
  }

  // ---------------------------------------------------------------- what it says

  // Once for every picture.
  look(dt) {
    const { host } = this
    if (host.graph !== this.graph) { this.graph = host.graph; if (this.path) { let same = null; host.graph?.each(n => { if (n.path === this.path) same = n }); this.ask(same) } this.shelve?.() }
    if (this.node && !host.graph.find(this.node.name).includes(this.node)) this.ask(null)
    if ((this.since += dt) >= RATE) { this.since = 0; if (this.node && this.mind.hidden && this.minds.length) this.ask(this.node); this.show() }
    this.over()
  }
  pass(seconds) { const { session } = this.host; for (let t = 0; t < seconds; t += 1 / 30) session?.tick(1 / 30, this.host.pointer); this.since = 1; this.wake() }

  // The rows of the panel: a name, a curve of the last 20 seconds, and the number of this moment.
  show() {
    const minds = this.minds; if (!minds.length) return
    const now = minds.flatMap(({ circuit: s, mind: m }) => [...s.senses.map(q => ({ kind: 'feels', name: q.name, value: m.now[q.name] ?? 0 })), ...m.urges.map(q => ({ kind: 'wants', name: q.name, value: q.size }))])
    const urges = now.filter(q => q.kind === 'wants'), sum = minds.reduce((a, { mind: m }) => a + m.sum.size, 0), speed = minds.reduce((a, { mind: m }) => a + Math.hypot(m.wants.x, m.wants.y, m.wants.z), 0)
    this.past.push(new Map([...now.map(q => [q.name, q.value]), ['\0', sum]])); if (this.past.length > KEPT) this.past.shift()
    const key = now.map(q => q.kind + q.name).join()
    if (key !== this.drawn) {
      this.drawn = key; this.rows = new Map()
      const row = (name, label, color) => { const line = el('span', { class: 'line' }), out = el('output'), p = el('p', { class: 'gauge' }, el('span', {}, color ? el('i', { 'aria-hidden': 'true', style: `background:${color}` }) : null, label), line, out); this.rows.set(name, { line, out, color }); return p }
      this.feels.replaceChildren(...now.filter(q => q.kind === 'feels').map(q => row(q.name, q.name)))
      this.wants.replaceChildren(...urges.map((q, i) => row(q.name, q.name, COLORS[i % COLORS.length])), row('\0', 'all together', PAPER))
      if (!now.some(q => q.kind === 'feels')) this.feels.replaceChildren(el('p', { class: 'gauge' }, 'Nothing. Its urges are always the same.'))
    }
    // All senses share one scale, and all urges another one. It ends at 1, or at the largest value of the last 20 seconds.
    const top = kind => Math.max(1, ...now.filter(q => q.kind === kind).flatMap(q => this.past.map(p => Math.abs(p.get(q.name) ?? 0)))), tops = { feels: top('feels'), wants: top('wants') }
    for (const [name, { line, out, color }] of this.rows) {
      const list = this.past.map(p => p.get(name) ?? 0), v = list.at(-1), most = color ? tops.wants : tops.feels, x = i => 100 * (KEPT - list.length + i) / (KEPT - 1), y = q => 23 - 22 * Math.min(1, Math.abs(q) / most)
      line.innerHTML = `<svg viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><path style="fill:${color ?? 'var(--soft)'}" d="M${x(0).toFixed(1)} 24${list.map((q, i) => `L${x(i).toFixed(1)} ${y(q).toFixed(1)}`).join('')}L100 24z"/></svg>`
      out.textContent = two(v)
    }
    const doing = minds.flatMap(({ circuit: s, mind: m }) => s.deeds.map(q => [q.name, m.does[q.name]]))
    this.does.replaceChildren(...doing.length ? ['It does: ', ...doing.map(([name, on]) => el('span', on ? { class: 'on' } : {}, name))] : [])
    this.speed = speed; this.drawRose(minds)
  }

  // The same from above. Up is where the camera looks.
  drawRose(minds) {
    const c = this.rose, k = Math.min(devicePixelRatio || 1, 2), W = c.clientWidth; if (!W) return
    if (c.width !== Math.round(W * k)) c.width = c.height = Math.round(W * k)
    const g = c.getContext('2d'), { stage } = this.host, cam = stage.camera.position, look = stage.view?.look ?? stage.settings.look, d = [look[0] - cam.x, look[2] - cam.z], far = Math.hypot(...d) || 1, [fx, fz] = [d[0] / far, d[1] / far]
    const [x0, , z0] = this.placeOf(this.node), R = W / 2, reach = 6, at = (x, z, s) => [R + s * (-fz * x + fx * z), R - s * (fx * x + fz * z)], css = getComputedStyle(this.el), ink = css.getPropertyValue('--ink') || INK
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, W)
    g.fillStyle = '#231b4d'; g.beginPath(); g.arc(R, R, R - 1.5, 0, 7); g.fill(); g.save(); g.clip()
    g.strokeStyle = '#ffffff30'; g.lineWidth = 1; for (const r of [2, 4]) { g.beginPath(); g.arc(R, R, r / reach * R, 0, 7); g.stroke() }
    const named = new Set()
    for (const n of [...this.things, ...this.host.session.agents]) {
      if (n === this.node || named.has(n)) continue; named.add(n)
      const [x, , z] = this.placeOf(n), q = Math.hypot(x - x0, z - z0); if (q > reach) continue
      const [u, v] = at(x - x0, z - z0, R / reach); g.fillStyle = n.name === this.node.name ? PAPER : '#b9a5ff'; g.beginPath(); g.arc(u, v, n.part.acts.length ? 3.5 : 2.5, 0, 7); g.fill()
      if (!named.has(n.name) && n.self) { named.add(n.name); g.font = '600 11px Mono, monospace'; g.textAlign = u > R ? 'right' : 'left'; g.textBaseline = 'middle'; g.fillStyle = '#d8cff5'; g.fillText(n.alias, u + (u > R ? -7 : 7), v) }
    }
    const urges = minds.flatMap(m => m.mind.urges), S = .42 * W
    urges.forEach((w, i) => { if (Math.hypot(w.x, w.z) > .01) arrow(g, [R, R], at(w.x, w.z, S * Math.min(1, 1.15 / Math.hypot(w.x, w.z))), COLORS[i % COLORS.length], 3.2) })
    const sum = minds.reduce((a, { mind: m }) => ({ x: a.x + m.sum.x, z: a.z + m.sum.z }), { x: 0, z: 0 }), long = Math.hypot(sum.x, sum.z)
    if (long > .01) arrow(g, [R, R], at(sum.x, sum.z, S / Math.max(1, long)), PAPER, 5)
    g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(R, R, 5, 0, 7); g.fill(); g.stroke()
    g.restore(); g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.arc(R, R, R - 1.5, 0, 7); g.stroke()
  }

  // The arrows over the picture. At any distance, an urge of size 1 is as long as a quarter of the picture is high.
  over() {
    const k = Math.min(devicePixelRatio || 1, 2), w = this.view.clientWidth, h = this.view.clientHeight, c = this.sheet
    if (!this.node && this.clean) return
    if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k) }
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); this.clean = !this.node
    if (!this.node) return
    const { stage } = this.host, [x, y, z] = this.placeOf(this.node), paper = p => { const [u, v, far] = stage.onPaper(p); return [u * w, v * h, far] }, middle = paper([x, y + .3, z]); if (middle[2] < .3) return
    const one = h / 3.6 / this.scale(middle[2]), ring = .55 + .012 * middle[2]
    for (const [wide, color] of [[5.5, INK], [2.5, PAPER]]) { g.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * 2 * Math.PI, p = paper([x + ring * Math.sin(a), y + .04, z + ring * Math.cos(a)]); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]) } g.strokeStyle = color; g.lineWidth = wide; g.stroke() }
    const minds = this.minds, tip = q => paper([x + one * q.x, y + .3 + one * q.y, z + one * q.z]), tags = []
    minds.flatMap(m => m.mind.urges).forEach((q, i) => { const long = Math.hypot(q.x, q.y, q.z); if (long < .02) return; const s = Math.min(1, 1.5 / long), end = tip({ x: q.x * s, y: q.y * s, z: q.z * s }); arrow(g, middle, end, COLORS[i % COLORS.length], 4); tags.push([q.name, end]) })
    const sum = minds.reduce((a, { mind: m }) => ({ x: a.x + m.sum.x, y: a.y + m.sum.y, z: a.z + m.sum.z }), { x: 0, y: 0, z: 0 }), long = Math.hypot(sum.x, sum.y, sum.z)
    if (long > .02) { const s = 1 / Math.max(1, long); arrow(g, middle, tip({ x: sum.x * s, y: sum.y * s, z: sum.z * s }), PAPER, 6) }
    // The names stand at the ends of their arrows, and make room for each other.
    const put = []
    for (const [name, [u, v]] of tags) { let q = v + (v < middle[1] ? -16 : 16); while (put.some(o => Math.abs(o[1] - q) < 21 && Math.abs(o[0] - u) < 90)) q += v < middle[1] ? -21 : 21; q = Math.max(12, Math.min(h - 12, q)); put.push([u, q]); plate(g, name, u, q, w) }
  }

  // ---------------------------------------------------------------- hands

  // #region tools
  tools() {
    const push = (words, act, more = {}) => el('button', { type: 'button', class: 'push', onclick: act, ...more }, words), hand = () => this.host.session.hand
    const by = (words, dx, dz) => push(words, () => { const [x, , z] = this.placeOf(this.node), { stage } = this.host, c = stage.camera.position, l = stage.settings.look, d = [l[0] - c.x, l[2] - c.z], far = Math.hypot(...d) || 1, [fx, fz] = [d[0] / far, d[1] / far]; hand().move(this.node, { x: x - fz * dx + fx * dz, z: z + fx * dx + fz * dz }); this.did() }, { class: 'push small', 'aria-label': `Move it one meter ${{ '←': 'to the left', '→': 'to the right', '↑': 'away from you', '↓': 'towards you' }[words]}` })
    this.own = [push('Take it out', () => { hand().take(this.node); this.ask(null); this.did() }), push('Carry it elsewhere', () => this.aim({ says: 'Click the place where it shall stand.', act: at => { hand().move(this.node, at); this.aim(null) } })), by('←', -1, 0), by('↑', 0, 1), by('↓', 0, -1), by('→', 1, 0)]
    this.stock = el('div', { class: 'puts' }); this.back = [push('Undo', () => { hand().undo(); this.did() }), push('Redo', () => { hand().redo(); this.did() })]
    this.lines = el('code'); this.print = push('Write it into the program', () => { const text = hand().print(); if (text) this.write?.(text) })
    this.bench = el('div', { class: 'bench' }, el('div', { class: 'asking' }, ...this.own), el('div', { class: 'asking' }, el('span', { class: 'say' }, 'Put down:'), this.stock, ...this.back), el('pre', { class: 'line' }, this.lines), this.write ? this.print : '')
    this.hint = 'Click anything that stands there. An animal says what it feels and what it wants, and everything can be moved.'
    return this.bench
  }
  // What the program itself puts into the world can be put down once more.
  shelve() {
    if (!this.stock || !this.host.graph) return
    const kinds = new Map()
    for (const { child } of this.host.graph.tree.part.emits) { const s = stateOf(child), name = s?.alias ?? s?.name; if (name && !kinds.has(name) && (!this.hands.length || this.hands.includes(name))) kinds.set(name, child) }
    const button = (name, child) => el('button', { type: 'button', class: 'push small', 'aria-pressed': 'false', onclick: e => {
      const b = e.currentTarget, on = b.getAttribute('aria-pressed') !== 'true'
      this.aim(on ? { says: `Every click on the ground puts down one more: ${name}.`, button: b, act: at => this.host.session.hand.put(child, at, { words: this.words?.(name) ?? name }) } : null)
    } }, name)
    this.stock.replaceChildren(...[...kinds].map(([name, child]) => button(name, child)))
    this.did()
  }
  aim(mode) { this.mode?.button?.setAttribute('aria-pressed', 'false'); this.mode = mode; mode?.button?.setAttribute('aria-pressed', 'true'); this.view.classList.toggle('aiming', !!mode); this.tell() }
  place(at) { this.mode.act(at); this.did() }
  did() {
    const { hand } = this.host.session ?? {}; if (!hand || !this.lines) return
    this.back[0].disabled = !hand.done.length; this.back[1].disabled = !hand.undone.length
    const text = hand.print(); this.lines.innerHTML = text ? highlight(text) : '// Nothing has been changed by hand.'; this.print.disabled = !text
    this.tell(); this.wake()
  }
  // #endregion
}
