// Follow a copy. A click on anything in a picture opens a panel that says what it is on every level of the language: its address, the line of the
// program that has put it there, who has said each of its settings, its order to the graphics card, and its row of numbers.
import { stateOf } from './core.js'
import { meaning } from './meaning.js'
import { el, highlight } from './lab.js'

const INK = '#1d1838', PAPER = '#fffdf4', SUN = '#ffc04a'
const short = v => typeof v === 'number' ? String(+v.toFixed(2)) : v

// Which copy is at this point of the picture (0 to 1 from the left and from the top)? The nearest triangle that the line from the eye goes through belongs to it.
export function copyAt(stage, graph, right, down) {
  const { from, to } = stage.ray(right, down); let far = Infinity, found = null
  graph.each(node => {
    if (!node.shape || node.paint.marks === 'beam') return
    const { position: P, index: I } = node.shape.mesh(), m = node.matrix, n = P.length / 3, w = new Float64Array(3 * n), c = [m[12], m[13], m[14]], mid = c.reduce((s, v, k) => s + (v - from[k]) * to[k], 0); let r = 0
    for (let i = 0; i < n; i++) { const [x, y, z] = [P[3 * i], P[3 * i + 1], P[3 * i + 2]]; for (let k = 0; k < 3; k++) w[3 * i + k] = m[k] * x + m[k + 4] * y + m[k + 8] * z + m[k + 12]; r = Math.max(r, Math.hypot(w[3 * i] - c[0], w[3 * i + 1] - c[1], w[3 * i + 2] - c[2])) }
    if (Math.hypot(...c.map((v, k) => v - from[k] - mid * to[k])) > r) return
    for (let t = 0; t < I.length; t += 3) {
      const [a, b, d] = [3 * I[t], 3 * I[t + 1], 3 * I[t + 2]], e = [w[b] - w[a], w[b + 1] - w[a + 1], w[b + 2] - w[a + 2]], f = [w[d] - w[a], w[d + 1] - w[a + 1], w[d + 2] - w[a + 2]]
      const p = [to[1] * f[2] - to[2] * f[1], to[2] * f[0] - to[0] * f[2], to[0] * f[1] - to[1] * f[0]], det = e[0] * p[0] + e[1] * p[1] + e[2] * p[2]; if (Math.abs(det) < 1e-12) continue
      const s = [from[0] - w[a], from[1] - w[a + 1], from[2] - w[a + 2]], u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det; if (u < 0 || u > 1) continue
      const q = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]], v = (to[0] * q[0] + to[1] * q[1] + to[2] * q[2]) / det; if (v < 0 || u + v > 1) continue
      const way = (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / det; if (way > .1 && way < far) { far = way; found = node }
    }
  })
  return found
}

export class Finder {
  // host has a canvas in an element called view, a stage and a graph. scene() gives { part, where, text }. show(line) marks a line of the program, and wake() draws again.
  constructor(host, { view = host.view, scene, show = () => {}, wake = () => {}, hint = 'Click anything in the picture, and it says who has put it there.' } = {}) {
    Object.assign(this, { host, view, scene, show, wake, hint, address: null, graph: null })
    this.sheet = el('canvas', { class: 'sheet', 'aria-hidden': 'true' }); view.append(this.sheet)
    const button = (words, act) => el('button', { type: 'button', class: 'push', onclick: act }, words)
    this.title = el('p', { class: 'say', role: 'status' }, hint)
    this.next = button('Take one', () => this.step()); this.up = button('Who has emitted it?', () => this.find(this.seen?.emitter)); this.end = button('Let it go', () => this.find(null))
    this.facts = el('dl', { class: 'facts', hidden: '' }); this.up.hidden = this.end.hidden = true
    this.el = el('section', { class: 'asked found', 'aria-label': 'Follow a copy through the levels' }, el('div', { class: 'asking' }, this.title, this.next, this.up, this.end), this.facts)
  }
  // A click, in pixels of the picture. Gives whether there was something.
  click(x, y) { const { stage, graph } = this.host, node = graph && copyAt(stage, graph, x / this.view.clientWidth, y / this.view.clientHeight); if (!node) return false; this.find(node.path === this.address ? null : node.path); return true }
  // The scene is let go. The address is enough to find the copy again.
  leave() { this.graph = this.node = this.seen = null }
  get open() { return this.scene && this.host.graph ? meaning(this.scene().part, this.scene().where, { text: this.scene().text, graph: this.host.graph }) : null }
  // The next copy that a line of this very program has put there.
  step() {
    const m = this.open; if (!m) return
    const all = m.copies.filter(a => a.split('/').length > 2), own = all.filter(a => { const k = a.lastIndexOf('/'), up = m.nodeAt(a.slice(0, k)); return (up.part.said ?? []).length && m.nodeAt(a).shape }), list = own.length ? own : all
    if (list.length) this.find(list[(list.indexOf(this.address) + Math.max(1, Math.floor(list.length / 7.3))) % list.length])
  }
  find(address) {
    this.address = address ?? null; this.seen = null
    const m = address && this.open
    if (m) try { this.seen = m.at(address); this.node = this.seen.node } catch { this.address = null }
    const seen = this.seen; this.up.hidden = !seen?.emitter; this.end.hidden = this.facts.hidden = !seen; this.next.textContent = seen ? 'Take another one' : 'Take one'
    this.show(seen?.line ?? null)
    if (!seen) this.title.textContent = this.hint; else { this.title.replaceChildren(el('b', {}, seen.address)); this.tell(m, seen) }
    this.chosen?.(seen); this.wake()
  }
  tell(m, seen) {
    const code = t => { const c = el('code'); c.innerHTML = highlight(t); return c }, row = (name, ...what) => [el('dt', {}, name), el('dd', {}, ...what)]
    const own = Object.keys(seen.settings).filter(k => k !== 'shape').map(k => m.why(seen.address, k)), value = w => typeof w.value === 'number' ? short(w.value) : typeof w.value === 'string' ? w.value : Array.isArray(w.value) ? w.value.slice(0, 3).map(short).join(', ') : w.value?.a !== undefined ? `${w.value.a} and ${w.value.b}, mixed` : String(w.value)
    const said = own.map(w => el('p', {}, el('b', {}, `${w.word} `), `${value(w)} `, el('small', {}, w.kind === 'a number' || w.kind === 'a name' || w.kind === 'a list' ? w.line ? `line ${w.line}` : '' : [w.kind, w.line && `line ${w.line}`, w.read.length && `has read ${w.read.map(r => w.from[r] ? `${r} from ${w.from[r]}` : r).join(', ')}`].filter(Boolean).join(', '))))
    const cells = (name, list) => el('span', { class: 'cells', title: name }, el('i', {}, name), ...list.map(v => el('b', {}, short(v)))), r = seen.row
    this.facts.replaceChildren(
      ...row('Line', seen.text ? code(seen.text.slice(0, 160)) : seen.line ? `line ${seen.line}` : 'inside of the library', seen.line ? el('small', {}, ` line ${seen.line}`) : ''),
      ...row('Copy', `number ${seen.i + 1} of ${seen.n}${seen.emitter ? `, emitted by ${seen.emitter}` : ''}${seen.host ? `, on ${seen.host}` : ''}. It stands at ${seen.stands.map(short).join(', ')}`),
      ...said.length ? row('Settings', ...said) : [],
      ...row('Order', seen.order ? `${seen.order[0]} of ${seen.orders}, row ${seen.order[1]}` : 'none, because it has no surface of its own'),
      ...r ? row('Row', el('div', { class: 'row31' }, cells('x of right, up, front, middle', r.x), cells('y', r.y), cells('z', r.z), cells('light', r.tint), cells('shade', r.shade), cells('far end', r.fade), cells('number, grain, glow, marks', r.marks), cells('wind', r.sway), cells('tile', r.rise))) : [])
  }
  // Once for every picture: the way from the first copy down to this one, and a ring around it.
  look() {
    const { graph, stage } = this.host
    if (graph !== this.graph) { this.graph = graph; if (this.address) this.find(this.address) }
    const k = Math.min(devicePixelRatio || 1, 2), W = this.view.clientWidth, H = this.view.clientHeight, c = this.sheet
    if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k) }
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); if (!this.seen || !graph?.tree || !stage) return
    let node = null; const by = new Map(); graph.each(n => by.set(n.path, n)); node = by.get(this.address); if (!node) return
    const chain = []; for (let a = this.address; a; a = a.lastIndexOf('/') > 0 ? a.slice(0, a.lastIndexOf('/')) : null) { const n = by.get(a); if (n) chain.unshift(n) }
    const at = n => { const [u, v, far] = stage.onPaper([n.matrix[12], n.matrix[13], n.matrix[14]]); return [u * W, v * H, far] }, spots = chain.map(at).filter(p => p[2] > .1)
    g.lineCap = g.lineJoin = 'round'
    for (const [w, s] of [[7, INK], [3.5, SUN]]) { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); spots.forEach(([x, y], i) => { if (!i) { g.moveTo(x, y); return } const [a, b] = spots[i - 1]; g.quadraticCurveTo((a + x) / 2, Math.min(b, y) - 18 - .12 * Math.hypot(x - a, y - b), x, y) }); g.stroke() }
    spots.forEach(([x, y], i) => { g.fillStyle = i === spots.length - 1 ? '#ff7fae' : PAPER; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fill(); g.stroke() })
    if (node.shape) {          // the box of its corners on the paper
      const { position: P } = node.shape.mesh(), m = node.matrix, step = 3 * Math.max(1, Math.floor(P.length / 900)); let [a, b, u, v] = [W, H, 0, 0]
      for (let i = 0; i < P.length; i += step) { const [x, y, far] = stage.onPaper([0, 1, 2].map(k => m[k] * P[i] + m[k + 4] * P[i + 1] + m[k + 8] * P[i + 2] + m[k + 12])); if (far < .1) continue; a = Math.min(a, x * W); b = Math.min(b, y * H); u = Math.max(u, x * W); v = Math.max(v, y * H) }
      if (u > a) for (const [w, s] of [[6, INK], [3, '#ff7fae']]) { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); g.roundRect(a - 5, b - 5, u - a + 10, v - b + 10, 7); g.stroke() }
    }
  }
}
