// The last train. While a night is made, the visitor stands at a wet window. Stations go by, each with its name and one thing in the light of a lamp, and in the glass one sees the carriage behind oneself.
// There is a line of stations beside the window, and a ticket: every part of the valley that is ready punches a hole into it. The train stops once more than there are stations on the line.
// Everything that moves is moved by the browser itself (transforms), so it goes on while the page works. Outside there is one movement, the way of the train, and everything follows it at its own share.
import { el, calm } from './lab.js'
import { RIDE } from './underwords.js'
import { STATIONS, TICKET } from './signage.js'
import { cut } from './ninelook.js'
import { random } from './core.js'
import { bench, drops, hills, passenger, stationOf, wires } from './trainby.js'
import { Rails } from './rails.js'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = t => { const k = clamp(t); return k * k * (3 - 2 * k) }, sleep = ms => new Promise(done => setTimeout(done, ms)), sheet = (w, h) => el('canvas', { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) })
// How long this computer has taken for a night, in milliseconds: the middle between the last time and those before.
const KEY = 'ninety-nine.ride', usual = { ms: 40000 }; try { const v = +localStorage.getItem(KEY); if (v > 4000 && v < 600000) usual.ms = v } catch {}
const took = ms => { usual.ms = .6 * ms + .4 * usual.ms; try { localStorage.setItem(KEY, String(Math.round(usual.ms))) } catch {} }
const LEAST = 9000, ROUND = 1550          // nobody is there faster than in nine seconds. ROUND: one round of the wires takes so many milliseconds

// What one can do when it does not go on: [[words, what it stands for], …].
export const actsOf = (acts, done) => el('span', { class: 'n-acts' }, ...acts.map(([words, value]) => el('button', { type: 'button', 'aria-label': words, onclick: () => done(value) }, cut(words))))

// What one sees at the stations. In the first night it is always the same. In every other night it stands at other stations.
const sights = night => { const list = STATIONS.slice(0, -1); if (night === 1) return list.map(s => ({ ...s })); const rng = random('sights ' + night), seen = list.map(({ on, sees }) => [rng(), on, sees]).sort((a, b) => a[0] - b[0]); return list.map((s, i) => ({ ...s, on: seen[i][1], sees: seen[i][2] })) }
export class Train {
  // parent: where it stands. night: its number. The third one is () => the world that is being made, which this ride does not need.
  constructor(parent, night) {
    Object.assign(this, { night, begun: performance.now(), told: new Set(), n: -1, said: -1e9 }); this.stops = sights(night); this.last = STATIONS.at(-1)
    this.view = el('div', { class: 'n-view' }); this.out = el('div', { class: 'n-out' }, this.view); this.mirror = el('div', { class: 'n-mirror' }); this.glass = el('div', { class: 'n-glass' }); this.window = el('div', { class: 'n-window' }, this.out, this.glass, this.mirror)
    this.line = el('ol', { class: 'n-line', 'aria-label': 'The line' }, ...this.stops.map(s => el('li', {}, s.name))); this.words = el('p', { class: 'n-told', role: 'status' }); this.ticket = el('div', { class: 'n-ticket', 'aria-hidden': 'true' }, el('small', {}, `${TICKET.one}, ${TICKET.to}`), el('b', {}, cut(`Night ${night}`)), el('span', {}, ...['land', 'water', 'plants', 'animals'].map(k => el('i', { 'data-of': k }))))
    this.el = el('div', { class: 'n-train', 'aria-label': `The last train to night ${night}` }, this.window, this.line, this.words, this.ticket); parent.append(this.el); this.builds(); this.heard = new Rails(); this.count = setInterval(() => this.step(), 90)
  }
  // All sheets are as large as the window needs them.
  builds() {
    const { out, view, window: w, mirror, glass } = this, W = this.W = w.clientWidth, H = this.H = w.clientHeight, k = this.k = Math.min(devicePixelRatio || 1, 1.5), T = this.tile = Math.round(Math.max(1.15 * W, 700)), far = Math.round(1.6 * W), layer = (c, wide, share, name) => { const url = c.toDataURL(), n = el('div', { class: `n-layer ${name}`, style: `width:${wide + W + 4}px;background:url(${url}) 0 0/${wide}px 100%` }); view.append(n); return { n, wide, share } }
    this.layers = [layer(hills(far * k, H * k, sheet), far, .06, 'n-hills'), layer(wires(T * k, H * k, sheet), T, 1, 'n-wires')]; this.post = el('div', { class: 'n-post' }); out.append(this.post)
    for (const s of [1, 2]) { const c = drops(W * k, H * k, sheet, s); c.className = `n-drops n-drops-${s}`; glass.append(c) } const b = bench(W * k, H * k, sheet); b.className = 'n-bench'; mirror.append(b); this.straps = Array.from({ length: 5 }, (_, i) => el('i', { class: 'n-strap', style: `left:${8 + 21 * i}%;animation-delay:${-.37 * i}s` })); mirror.append(...this.straps)
    if (calm || !out.animate) return; this.base = this.layers.map(({ n, wide, share }) => n.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-wide}px)` }], { duration: ROUND * wide / T / share, iterations: Infinity })); this.glides(t => .15 + .85 * soft(t / 1500), 1500)
  }
  // How far has the train gone, in pixels at the window? And how fast is it at this moment, 1 is as usual?
  get way() { const { glide: g, tile } = this; if (!g || g.runs[0].playState === 'finished') return (this.base?.[1].currentTime ?? 0) * tile / ROUND; const x = clamp((g.runs[0].currentTime ?? 0) / g.long) * (g.steps.length - 1), i = Math.min(g.steps.length - 2, Math.floor(x)); return g.from + g.steps[i] + (g.steps[i + 1] - g.steps[i]) * (x - i) }
  get rate() { const { glide: g } = this; return !g ? 1 : g.runs[0].playState === 'finished' ? g.stays ? 0 : 1 : g.rate(g.runs[0].currentTime ?? 0) }
  // A piece of the way on which it does not go as usual. rate(t): how fast it is after t milliseconds. long: when the piece is over. stays: it ends with a stop. boxes: what goes by, [node, where its left edge is at the beginning].
  // All of it is worked out before it begins, so nothing waits for a page that is busy, and all layers stay together. The usual movement goes on below it, and is set in such a way that it is at the right place at the end.
  glides(rate, long, { stays = false, boxes = [] } = {}) {
    if (!this.base) return null; const { tile, glide: old, layers } = this, fast = tile / ROUND, from = this.way, n = Math.max(8, Math.round(long / 45)), steps = [0]; for (let i = 1; i <= n; i++) steps.push(steps[i - 1] + fast * long / n * rate((i - .5) / n * long)); const how = { duration: long, fill: stays ? 'forwards' : 'none' }
    const runs = layers.map(({ n: node, wide, share }) => {
      const frames = []; let turns = Math.floor(from * share / wide); for (let i = 0; i <= n; i++) { const at = (from + steps[i]) * share, k = Math.floor(at / wide); if (k > turns) { const was = (from + steps[i - 1]) * share, offset = (i - 1 + (k * wide - was) / (at - was)) / n; frames.push({ offset, transform: `translateX(${-wide}px)` }, { offset, transform: 'translateX(0px)' }); turns = k } frames.push({ offset: i / n, transform: `translateX(${(turns * wide - at).toFixed(1)}px)` }) } return node.animate(frames, how)
    }).reverse(), then = (from + steps[n]) / fast - long; this.base.forEach((a, i) => { const round = ROUND * layers[i].wide / tile / layers[i].share; a.currentTime = then + round * Math.ceil(Math.max(0, -then) / round) })
    for (const [node, x] of boxes) node.animate(steps.map((v, i) => ({ offset: i / n, transform: `translateX(${(x - v).toFixed(1)}px)` })), { duration: long, fill: 'forwards' }); this.glide = { runs, rate, long, from, steps, stays }; for (const r of old?.runs ?? []) r.cancel(); return runs[0]
  }
  // A station goes by. The train is slow for a moment, so that one can look. The lamp goes out, one sees who stands there, the lamp is on again, and nobody does.
  async passes(k) {
    const { W, H, k: q, tile } = this, s = this.stops[k]; this.by = true; this.n = k; if (k === 5) setTimeout(() => this.empties(), 5200); const wide = Math.round(1.16 * W), light = stationOf(s, wide * q, H * q, sheet), dark = stationOf(s, wide * q, H * q, sheet, true); dark.className = 'n-dark'; const box = el('div', { class: 'n-stop', style: `width:${wide}px` }, light, dark); this.view.append(box); this.marks(k)
    if (!this.base) { dark.remove(); box.style.transform = 'none'; for (const o of this.out.querySelectorAll('.n-stop')) if (o !== box) o.remove(); this.says(s); this.sits(k); await sleep(5200); this.by = false; return }
    const fast = tile / ROUND, D = (W + wide) / 2 - .04 * W, slows = D / (.53 * fast), stay = 2500, rate = t => t < slows ? 1 - .94 * soft(t / slows) : .06 + .94 * soft((t - slows - stay) / 1000); let long = 0; for (let at = 0; at < W + wide + 40; long += 15) at += 15 * fast * rate(long)
    const at = ms => clamp((slows + ms) / long), blink = [[0, 0], [at(620), 0], [at(621), 1], [at(690), 1], [at(691), 0], [at(800), 0], [at(801), 1], [at(1880), 1], [at(1881), 0], [at(1950), 0], [at(1951), 1], [at(2010), 1], [at(2011), 0], [1, 0]]; dark.animate(blink.map(([offset, opacity]) => ({ offset, opacity })), { duration: long, fill: 'both' }); this.mirror.animate([[0, 1], [at(-900), .9], [at(-200), .12], [at(700), .12], [at(900), .8], [at(1880), .8], [at(2050), .12], [at(3000), .9], [1, 1]].map(([offset, opacity]) => ({ offset, opacity })), { duration: long })
    this.heard.station(s, slows / 1000); setTimeout(() => this.says(s), Math.max(0, slows - 700)); setTimeout(() => this.sits(k), slows + stay + 900); const run = this.glides(rate, long, { boxes: [[box, W]] }); try { await run?.finished } catch {} box.remove(); this.by = false; this.said = performance.now()
  }
  // One more stands behind one, in the glass, and all of them look the same way. Before the train stops, there is nobody.
  sits(k) { const c = passenger(this.H * this.k, sheet, k); c.className = 'n-sits'; c.style.left = `${[62, 20, 41, 79, 5, 52][k % 6]}%`; this.mirror.append(c); void c.offsetWidth; c.classList.add('on') }
  empties() { for (const c of this.mirror.querySelectorAll('.n-sits')) c.classList.remove('on') }
  marks(k) { [...this.line.children].forEach((l, i) => { l.classList.toggle('past', i < k); i === k ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current') }) }
  says({ name = null, sees }) { this.words.replaceChildren(...name ? [el('b', { 'aria-label': name }, cut(name))] : [], el('span', {}, sees)); this.words.classList.remove('on'); void this.words.offsetWidth; this.words.classList.add('on') }
  // land, water, plants, animals: this part is ready. The conductor punches a hole into the ticket.
  tell(name) { if (this.told.has(name)) return; this.told.add(name); const hole = this.ticket.querySelector(`[data-of=${name}]`), n = this.waits = (this.waits ?? 0) + 1; if (hole) setTimeout(() => { this.waits--; hole.classList.add('on'); this.heard.punch() }, 320 * (n - 1)) }
  // The next station comes when it is time for it. How long the ride takes, nobody knows, but this computer has made nights before: at that time most of the stations have gone by. If it takes longer, there is one more station, and one more. They are not on the line, and their name has been painted over.
  step() {
    this.heard.goes(this.rate); if (this.there || this.by || this.ready) return; const now = performance.now(), t = now - this.begun, next = this.n + 1, every = clamp(usual.ms / this.stops.length - 6500, 900, 9000); if (next < this.stops.length && t > 1300 && now - this.said > (next ? every : 0)) { this.passes(next).catch(e => { console.error(e); this.by = false }); return }
    if (next >= this.stops.length && now - this.said > every) { const n = this.more = (this.more ?? 0) + 1; this.stops.push({ name: '', sign: '', on: 'blank', sees: ['The name of this station has been painted over.', 'The same one again.', 'And again.'][n - 1] ?? RIDE.slow }); this.line.append(el('li', { class: 'n-more_' }, '')); this.passes(next).catch(e => { console.error(e); this.by = false }) }
  }
  // The night is there. The train slows down. The end of a wall goes by, and behind it lies the station where one gets out: the real one. face: the picture of the world. It comes along with the wall.
  async arrive() {
    took(performance.now() - this.begun); this.ready = true; const left = calm ? 0 : LEAST - (performance.now() - this.begun); if (left > 0) await sleep(left); while (this.by) await sleep(60); this.there = true; this.empties(); if (calm) { this.leave(); return } await sleep(1300)
    const { W, tile, face, out } = this, fast = tile / ROUND, wall = Math.round(.5 * W), D = W + wall, slows = D / (.40 * fast), rate = t => (1 - soft(t / slows)) * .8; this.post.style.cssText = `left:${W}px;width:${wall}px`; let sum = 0; const n = 60; for (let i = 0; i < n; i++) sum += fast * slows / n * rate((i + .5) / n * slows); const s = D / sum          // it stops exactly where the picture has its place
    const steps = [0]; for (let i = 0; i < n; i++) steps.push(steps[i] + s * fast * slows / n * rate((i + .5) / n * slows)); this.glides(t => s * rate(t), slows, { stays: true }); const how = { duration: slows, fill: 'forwards', easing: 'linear' }, moves = x => steps.map((v, i) => ({ offset: i / n, transform: `translateX(${(x - v).toFixed(1)}px)` }))
    out.animate(moves(0), how); face?.animate(moves(D), { ...how, fill: 'none' }); this.mirror.animate([{ opacity: 1 }, { opacity: 1, offset: .7 }, { opacity: 0 }], how); this.marks(this.stops.length); this.heard.brake(slows / 1000); await sleep(.62 * slows); this.line.append(el('li', { class: 'n-one', 'aria-current': 'step' }, this.last.name)); this.says(this.last); await sleep(.38 * slows + 700)
    this.heard.doors(); this.opened?.(); this.el.classList.add('n-opens'); await sleep(1250); this.leave()
  }
  // This night cannot be made. The train slows down in open country, where there is no station, and says so in one line. acts: [[words, what it stands for], …]. Gives what somebody has chosen. yields() answers for him, when another night has been asked for in the meantime.
  async stuck(line, acts) {
    this.ready = true; while (this.by) await sleep(60); this.there = true; this.empties(); if (this.base) { const slows = 4200; this.heard.brake(slows / 1000); this.glides(t => 1 - soft(t / slows), slows, { stays: true }); await sleep(slows + 500) }
    return new Promise(done => { this.yields = done; this.says({ sees: line }); this.words.append(actsOf(acts, done)); this.words.querySelector('button').focus({ preventScroll: true }) })
  }
  leave() { this.over = true; clearInterval(this.count); this.heard.end(); this.el.classList.add('n-gone'); setTimeout(() => { for (const a of [...this.base ?? [], ...this.glide?.runs ?? []]) a.cancel(); this.el.remove() }, calm ? 0 : 700) }
}
