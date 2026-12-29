// The strip under the picture of a walk: its seconds from left to right, some of its curves, and a red line where somebody is now. A click begins there.
// What there is to see is measured by outlook.js, little by little, so that the picture above goes on moving. For the programs as they are printed the numbers have come with the page.
import { felt } from './ways.js'
import { stripOf, unshut, stopsOf, visits } from './outlook.js'
import { stateOf, clamp } from './core.js'
import { placed } from './stage.js'
import { palettes, color } from './palettes.js'
import { inks } from './play.js'
import { el, activate } from './lab.js'

const L = 12, FONT = '600 11.5px Mono, monospace', line = (g, points, color, wide = 2, dash = []) => { g.strokeStyle = color; g.lineWidth = wide; g.setLineDash(dash); g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.setLineDash([]) }
const says = (g, words, x, y, color, align = 'left') => { g.font = FONT; g.textAlign = align; g.fillStyle = color; g.fillText(words, x, y) }
const plain = name => name.replace(/([A-Z])/g, ' $1').toLowerCase()

// Runs of ones in a list, as blocks.
const blocks = (g, list, X, y, high) => { for (let i = 0, from = -1; i <= list.length; i++) { if (list[i] && from < 0) from = i; if (!list[i] && from >= 0) { g.fillRect(X(from), y, X(Math.min(list.length - 1, i)) - X(from), high); from = -1 } } }
// #region rows
// What a strip can show. each: how high it is, and how it is drawn. X gives the place of a second, and y is the upper edge.
const ROWS = {
  // How far one sees ahead, up to 60 meters.
  open: { high: 58, draw(g, c, { open, every }, X, y, w) { const Y = v => y + 56 - 40 * v / 60, at = open.map((v, i) => [X(i * every), Y(v)]); g.fillStyle = c.sky; g.globalAlpha = .3; g.beginPath(); g.moveTo(at[0][0], Y(0)); at.forEach(p => g.lineTo(...p)); g.lineTo(at.at(-1)[0], Y(0)); g.fill(); g.globalAlpha = 1; line(g, at, c.sky, 2.6); line(g, [[L, Y(0)], [w - L, Y(0)]], c.soft, 1); says(g, 'one sees so far ahead, up to 60 m', L + 2, y + 11, c.ink) } },
  // How much more or less that is than what one is used to.
  felt: { high: 74, draw(g, c, { open, every }, X, y, w) { const list = felt(open, { seconds: 10 / every }), mid = y + 52, Y = v => mid - Math.max(-20, Math.min(34, v * .85)); list.forEach((v, i) => { if (i === list.length - 1) return; g.fillStyle = v > 0 ? c.pink : c.sky; g.globalAlpha = .5; const a = Math.round(X(i * every)); g.fillRect(a, Math.min(mid, Y(v)), Math.round(X((i + 1) * every)) - a, Math.abs(Y(v) - mid)) }); g.globalAlpha = 1; line(g, [[L, mid], [w - L, mid]], c.soft, 1); line(g, list.map((v, i) => [X(i * every), Y(v)]), c.red, 2.2)
    const most = Math.max(...list), at = list.indexOf(most); says(g, w < 520 ? 'more, or less, than usual' : 'more, or less, than one is used to', L + 2, y + 11, c.ink); if (most > 8) { const x = X(at * every), right = x > w - 90; says(g, `+${Math.round(most)} m`, x + (right ? -4 : 4), Y(most) - 4, c.red, right ? 'right' : 'left') } } },
  // How bright it is, from 0 to 1.
  light: { high: 46, draw(g, c, { light, every }, X, y, w) { const Y = v => y + 44 - 26 * v, at = light.map((v, i) => [X(i * every), Y(v)]); g.fillStyle = c.sun; g.globalAlpha = .4; g.beginPath(); g.moveTo(at[0][0], Y(0)); at.forEach(p => g.lineTo(...p)); g.lineTo(at.at(-1)[0], Y(0)); g.fill(); g.globalAlpha = 1; line(g, at, c.sun, 2.6); line(g, [[L, Y(0)], [w - L, Y(0)]], c.soft, 1); says(g, 'so bright is it, up to 1', L + 2, y + 11, c.ink) } },
  // The sky of every second: its colors, how high the sun stands, and how thick the air is.
  sky: { high: 74, draw(g, c, { place: s, seconds }, X, y, w) { if (!s) return; says(g, 'the sky, and the height of the sun', L + 2, y + 11, c.ink); const n = 90, top = y + 17, high = 53, spots = []; for (let i = 0; i < n; i++) { const now = placed(s, { walked: (i + .5) / n, t: 0, p: {} }), P = typeof now.palette === 'string' ? palettes[now.palette] : now.palette, css = v => `rgb(${color(v, P).map(q => Math.round(255 * clamp(q) ** (1 / 2.2))).join(' ')})`, x = Math.round(X(i / n * seconds)), wide = Math.round(X((i + 1) / n * seconds)) - x, air = clamp(now.mist / 1.6), f = g.createLinearGradient(0, top, 0, top + high); f.addColorStop(0, css('sky')); f.addColorStop(1, css('haze')); g.fillStyle = f; g.fillRect(x, top, wide, high); g.fillStyle = css('haze'); g.globalAlpha = .75 * air; g.fillRect(x, top, wide, high); g.globalAlpha = 1; spots.push([x + wide / 2, top + high - 5 - (high - 12) * clamp(now.sun[1] / 45)]) } line(g, spots, '#1d1838', 5); line(g, spots, '#ffc04a', 2.6) } },
  // Which things come into sight for the first time, and when.
  first: { high: 64, draw(g, c, { first }, X, y, w) { const ends = [-99, -99, -99]; says(g, 'one sees it first', L + 2, y + 11, c.ink); g.font = FONT; for (const [name, t] of Object.entries(first).sort((a, b) => a[1] - b[1])) { const words = plain(name), long = g.measureText(words).width, x = Math.min(X(t), w - L - long - 6), row = ends.findIndex(e => e < x - 9); if (row < 0) continue; ends[row] = x + long + 5; const Y = y + 27 + 15 * row; g.fillStyle = c.leaf; g.fillRect(X(t) - 1, y + 17, 2, Y - y - 14); says(g, words, x + 5, Y, c.ink) } } },
  // What one passes, and when.
  passes: { high: d => d.passes.length ? 52 : 0, draw(g, c, { passes }, X, y, w) { if (!passes.length) return; const ends = [-99, -99]; says(g, 'one comes by', L + 2, y + 11, c.ink); g.font = FONT; for (const [name, t] of passes) { const words = plain(name), long = g.measureText(words).width, x = X(t), row = ends.findIndex(e => e < x - long / 2 - 5); if (row < 0) continue; ends[row] = x + long / 2 + 4; const Y = y + 29 + 15 * row; g.fillStyle = c.leaf; g.beginPath(); g.arc(x, y + 50, 4, 0, 7); g.fill(); says(g, words, x, Y, c.ink, 'center') } } },
  // Lists that the program itself has given to .walk(way, { curves }).
  own: { high: d => 40 * Object.keys(d.own).length, draw(g, c, { own }, X, y, w) { Object.entries(own).forEach(([words, list], k) => { const Y = y + 40 * k, most = Math.max(1, ...list), n = list.length - 1, end = X(n), bars = list.every(v => v === 0 || v === 1); says(g, words, L + 2, Y + 11, c.ink); g.fillStyle = c.tint; g.fillRect(X(0), Y + 17, end - X(0), 17); g.fillStyle = c.sun; if (bars) blocks(g, list, X, Y + 17, 17); else { g.beginPath(); g.moveTo(X(0), Y + 34); list.forEach((v, i) => g.lineTo(X(i), Y + 34 - 17 * Math.max(0, v) / most)); g.lineTo(end, Y + 34); g.fill() } }) } },
  // The questions of the story, each from the second in which it comes up until it is answered.
  questions: { high: d => 22 + 17 * d.questions.length, draw(g, c, { questions, seconds }, X, y, w) { says(g, 'open questions', L + 2, y + 11, c.ink); questions.forEach(({ words, from, to }, i) => { const Y = y + 19 + 17 * i, never = from > seconds; g.font = FONT; const a = never ? L : X(from), b = X(Math.min(seconds, to)); g.fillStyle = never ? 'transparent' : c.sun; g.fillRect(a, Y, Math.max(3, b - a), 14); if (!never && to > seconds) { g.beginPath(); g.moveTo(b - 9, Y); g.lineTo(b, Y + 7); g.lineTo(b - 9, Y + 14); g.strokeStyle = '#1d1838'; g.lineWidth = 1.5; g.stroke() }
      // The words stand in the bar if they fit, or behind it, or in front of it, or wherever there is room.
      const text = never ? `nobody asks: ${words}` : to < from ? `answered too early: ${words}` : words, wide = g.measureText(text).width, inside = !never && b - a > wide + 12, x = inside ? a + 5 : b + 5 + wide < w - L ? b + 5 : a - 5 - wide > 0 ? a - 5 - wide : Math.max(L, w - L - wide)
      says(g, text, never ? L + 5 : x, Y + 11, never || to < from ? c.red : inside ? '#1d1838' : c.ink) }) } },
  // Where the reader stood still, and the pictures that they took: known after a visit in the large view.
  you: { high: d => d.visit?.pictures?.length ? 104 : d.visit ? 56 : 20, draw(g, c, { visit, seconds }, X, y, w) {
    says(g, visit ? 'here somebody stood still, and took pictures' : w < 520 ? 'stops and pictures, after a visit' : 'where somebody stands still, after a visit in the large view', L + 2, y + 11, c.ink); if (!visit) return; const shots = visit.pictures ?? [], foot = y + (shots.length ? 98 : 50), ends = [-99, -99]
    for (const { second, image } of shots) { const wide = 58, high = wide * image.height / image.width, x = Math.max(L, Math.min(w - L - wide, X(second) - wide / 2)), row = ends.findIndex(e => e < x); if (row < 0) continue; ends[row] = x + wide + 3; const Y = y + 18 + 6 * row; line(g, [[X(second), Y + high], [X(second), foot - 6]], c.ink, 1.3); g.fillStyle = '#fffdf4'; g.fillRect(x - 2, Y - 2, wide + 4, high + 4); g.strokeStyle = '#1d1838'; g.lineWidth = 1.4; g.strokeRect(x - 2, Y - 2, wide + 4, high + 4); g.drawImage(image, x, Y, wide, high) }
    let last = -99; for (const { second, long } of stopsOf(visit)) { const r = Math.min(11, 3 + 1.4 * Math.sqrt(long)), x = X(second); g.fillStyle = c.red; g.beginPath(); g.arc(x, foot - 8, r, 0, 7); g.fill(); const words = `${Math.round(long)} s`, right = x > w - 60; if (x - last > 44) { says(g, words, x + (right ? -r - 4 : r + 4), foot - 4, c.red, right ? 'right' : 'left'); last = x } } } },
  // Is this thing in sight?
  sees: { high: 38, draw(g, c, d, X, y, w, name) { const list = d.sees[name], seconds = list.length - 1; says(g, `the ${plain(name)} is in sight`, L + 2, y + 11, c.ink); g.fillStyle = c.tint; g.fillRect(X(0), y + 17, X(seconds) - X(0), 15); g.fillStyle = c.sun; blocks(g, list, X, y + 17, 15) } },
}
// #endregion

export class Strip {
  constructor(demo, rows) {
    this.demo = demo; this.rows = rows; this.canvas = el('canvas'); this.mark = el('i', { 'aria-hidden': 'true' }); this.data = null
    this.el = el('div', { class: 'walkstrip', role: 'slider', tabindex: 0, 'aria-label': 'The seconds of this walk. A click begins there, and the arrow keys go on or back by five seconds', 'aria-valuemin': 0 }, this.canvas, this.mark)
    this.el.addEventListener('pointerdown', e => { if (e.button || !this.data) return; const b = this.el.getBoundingClientRect(); this.go((e.clientX - b.left - this.el.clientLeft - L) / (this.el.clientWidth - 2 * L) * this.data.seconds) })
    this.el.addEventListener('keydown', e => { const by = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[e.key]; if (!by || !this.data) return; e.preventDefault(); this.go((this.second ?? 0) + by) })
    // Somebody has been there, in the large view.
    addEventListener('visited', e => { if (e.detail === demo.id && this.data && rows.includes('you')) { this.data.visit = visits.get(demo.id); this.draw() } })
    new ResizeObserver(() => this.draw()).observe(this.el); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => this.draw())
  }
  // The numbers of a program that has not run yet.
  tell(told, visit = null) { this.data = { ...unshut(told, null), visit }; this.draw() }
  go(second) { activate(this.demo); this.demo.goTo(Math.max(0, Math.min(this.data.seconds - .1, second))) }
  // A program has run. Its numbers have come with the page, or they are measured now, a hundredth of a second at a time.
  async load(told) {
    const { part, where } = this.demo.shown, way = stateOf(where).walk, token = this.run = {}; this.way = way; this.el.hidden = !way; if (!way) return
    const place = stateOf(where), own = place.curves ?? {}, whole = this.rows.every(r => r === 'own' || r === 'sky') ? {} : told; if (whole) { this.data = { ...unshut(whole, way), own, place, visit: visits.get(this.demo.id) }; this.el.classList.remove('old'); this.draw(); return }
    this.el.classList.add('old'); await new Promise(done => setTimeout(done, 500)); if (this.run !== token) return
    const rest = async () => { await new Promise(done => setTimeout(done)); return this.run === token }
    try {
      const data = await stripOf(way, { part, place: where }, this.rows, rest); if (!data) return
      this.data = { ...data, own, place, visit: visits.get(this.demo.id) }; this.el.classList.remove('old'); this.draw()
    } catch (e) { console.warn(e) }
  }
  // The red line: where is somebody now?
  now(second) { if (Math.abs(second - (this.second ?? -9)) < .1 || !this.data) return; this.second = second; this.el.setAttribute('aria-valuenow', Math.round(second)); this.mark.style.transform = `translateX(${(L + (this.el.clientWidth - 2 * L) * Math.min(1, second / this.data.seconds)).toFixed(1)}px)` }
  draw() {
    const w = this.el.clientWidth, d = this.data; if (!w || !d) return; const high = r => { const { high: h } = ROWS[r.split(':')[0]]; return typeof h === 'function' ? h(d) : h }, h = this.rows.reduce((n, r) => n + high(r), 8) + 34, k = Math.min(devicePixelRatio || 1, 2), c = this.canvas
    c.width = Math.round(w * k); c.height = Math.round(h * k); c.style.height = h + 'px'; const g = c.getContext('2d'), C = inks(), X = t => L + (w - 2 * L) * Math.min(1, t / d.seconds); g.setTransform(k, 0, 0, k, 0, 0); g.lineJoin = g.lineCap = 'round'; this.el.setAttribute('aria-valuemax', Math.round(d.seconds))
    const foot = h - 32; for (const { from } of d.stretches) if (from) line(g, [[X(from), 5], [X(from), foot]], C.tint, 2)
    let y = 6; for (const r of this.rows) { const [name, of] = r.split(':'); ROWS[name].draw(g, C, d, X, y, w, of); y += high(r) }
    line(g, [[L, foot], [w - L, foot]], C.ink, 1.6); const step = [5, 10, 20, 30, 60].find(s => (w - 2 * L) * s / d.seconds > 38) ?? 60; for (let t = 0; t <= d.seconds; t += step) { line(g, [[X(t), foot], [X(t), foot + 4]], C.ink, 1.4); says(g, t || X(step) < 96 ? String(t) : 'second 0', X(t), foot + 15, C.soft, t ? 'center' : 'left') }
    g.font = FONT; d.stretches.forEach(({ name, from, to }) => { const wide = X(to) - X(from); if (g.measureText(name).width < wide - 4) says(g, name, (X(from) + X(to)) / 2, h - 5, C.ink, 'center') }); const was = this.second; this.second = null; this.now(was ?? 0)
  }
}
