// The last train. While a night is made, the visitor looks out of a window: white paper, poles that go by, pale hills, and now and then a station, with its name and one thing in the light of a lamp.
// Nothing says how long it will take. As soon as the valley is there, the train stops at the real one, and the window becomes as large as the page.
// Everything that moves is moved by the browser itself (transforms), so it goes on while the page works. Outside there is one movement, the way of the train, and everything follows it at its own share.
import { el, calm } from './lab.js'
import { STATIONS } from './signage.js'
import { cut } from './ninelook.js'
import { drops, hills, stationOf, wires } from './trainby.js'
import { Rails } from './rails.js'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = t => { const k = clamp(t); return k * k * (3 - 2 * k) }, sleep = ms => new Promise(done => setTimeout(done, ms)), sheet = (w, h) => el('canvas', { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) })
// LEAST: a ride takes so many milliseconds, also when the valley is there already. ROUND: one round of the wires. HURRY: so many times faster goes a station that is still in the window when the valley is ready.
const LEAST = 2200, ROUND = 1300, HURRY = 2.6
// The first ride begins shortly before the end of the line, and every other one at another station.
const KEY = 'ninety-nine.rides', first = () => { let n = 0; try { n = +localStorage.getItem(KEY) || 0; localStorage.setItem(KEY, n + 1) } catch {} return [3, 0, 1, 2][n % 4] }

// What one can do when it does not go on: [[words, what it stands for], …].
export const actsOf = (acts, done) => el('span', { class: 'n-acts' }, ...acts.map(([words, value]) => el('button', { type: 'button', 'aria-label': words, onclick: () => done(value) }, cut(words))))

export class Train {
  // parent: where it stands. night: its number. The third one is () => the world that is being made, which this ride does not need.
  constructor(parent, night) {
    Object.assign(this, { night, begun: performance.now(), left: -1e9 }); this.stops = STATIONS.slice(first(), -1)
    this.view = el('div', { class: 'n-view' }); this.out = el('div', { class: 'n-out' }, this.view); this.glass = el('div', { class: 'n-glass' }); this.window = el('div', { class: 'n-window' }, this.out, this.glass); this.words = el('p', { class: 'n-told', role: 'status' })
    this.el = el('div', { class: 'n-train', 'aria-label': 'The last train' }, this.window, this.words); parent.append(this.el); this.builds(); this.heard = new Rails(); this.count = setInterval(() => this.step(), 90)
  }
  // All sheets are as large as the window needs them.
  builds() {
    const { out, view, window: w, glass } = this, W = this.W = w.clientWidth, H = this.H = w.clientHeight, k = this.k = Math.min(devicePixelRatio || 1, 1.5), T = this.tile = Math.round(Math.max(1.15 * W, 700)), far = Math.round(1.6 * W), layer = (c, wide, share, name) => { const url = c.toDataURL(), n = el('div', { class: `n-layer ${name}`, style: `width:${wide + W + 4}px;background:url(${url}) 0 0/${wide}px 100%` }); view.append(n); return { n, wide, share } }
    this.layers = [layer(hills(far * k, H * k, sheet), far, .06, 'n-hills'), layer(wires(T * k, H * k, sheet), T, 1, 'n-wires')]; this.post = el('div', { class: 'n-post' }); out.append(this.post)
    for (const s of [1, 2]) { const c = drops(W * k, H * k, sheet, s); c.className = `n-drops n-drops-${s}`; glass.append(c) } glass.append(...Array.from({ length: 4 }, (_, i) => el('i', { class: 'n-strap', style: `left:${14 + 24 * i}%;animation-delay:${-.37 * i}s` })))
    if (calm || !out.animate) return; this.base = this.layers.map(({ n, wide, share }) => n.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-wide}px)` }], { duration: ROUND * wide / T / share, iterations: Infinity })); this.glides(t => .3 + .7 * soft(t / 900), 900)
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
    const { W, H, k: q, tile } = this, s = this.stops[k] ?? { name: '', sign: '', on: 'blank' }; this.by = true; this.n = k; const wide = Math.round(1.16 * W), light = stationOf(s, wide * q, H * q, sheet), dark = stationOf(s, wide * q, H * q, sheet, true); dark.className = 'n-dark'; const box = el('div', { class: 'n-stop', style: `width:${wide}px` }, light, dark); this.view.append(box)
    if (!this.base) { dark.remove(); box.style.transform = 'none'; for (const o of this.out.querySelectorAll('.n-stop')) if (o !== box) o.remove(); for (let t = 0; t < 52 && !this.ready; t++) await sleep(100); this.by = false; return }
    const fast = tile / ROUND, D = (W + wide) / 2 - .04 * W, slows = D / (.53 * fast), stay = 2300, rate = t => t < slows ? 1 - .94 * soft(t / slows) : .06 + .94 * soft((t - slows - stay) / 1000); let long = 0; for (let at = 0; at < W + wide + 40; long += 15) at += 15 * fast * rate(long)
    const at = ms => clamp((slows + ms) / long), blink = [[0, 0], [at(420), 0], [at(421), 1], [at(490), 1], [at(491), 0], [at(600), 0], [at(601), 1], [at(1780), 1], [at(1781), 0], [at(1850), 0], [at(1851), 1], [at(1910), 1], [at(1911), 0], [1, 0]]; dark.animate(blink.map(([offset, opacity]) => ({ offset, opacity })), { duration: long, fill: 'both' })
    this.heard.station(s, slows / 1000); const run = this.glides(rate, long, { boxes: [[box, W]] }); try { await run?.finished } catch {} box.remove(); this.by = false; this.left = performance.now()
  }
  // Everything goes faster, or as usual again.
  hurries(by) { for (const a of this.window.getAnimations?.({ subtree: true }) ?? []) if (!a.animationName) a.playbackRate = by }
  tell() {}          // which part of the valley is ready (explore.js). Nobody on the train hears of it
  // The next station comes when it is time for it. How long the ride takes, nobody knows. When all stations have gone by, there is one more, and one more. Their name has been painted over.
  step() {
    this.heard.goes(this.rate); if (this.there || this.by || this.ready) return; const now = performance.now(), next = (this.n ?? -1) + 1; if (now - this.begun > 700 && now - this.left > 900) this.passes(next).catch(e => { console.error(e); this.by = false })
  }
  // The night is there. The train slows down. The end of a white wall goes by, and behind it lies the station where one gets out: the real one. face: the picture of the world. It comes along with the wall. When the window becomes large, nothing of what was drawn is left in it.
  async arrive() {
    this.ready = true; if (this.by) this.hurries(HURRY); const left = calm ? 0 : LEAST - (performance.now() - this.begun); if (left > 0) await sleep(left); while (this.by) await sleep(30); this.hurries(1); this.there = true; if (calm) { this.leave(); return }
    const { W, tile, face, out } = this, fast = tile / ROUND, wall = Math.round(.12 * W), D = W + wall, slows = D / (.60 * fast), rate = t => (1 - soft(t / slows)) * 1.2; this.post.style.cssText = `left:${W}px;width:${wall}px`; let sum = 0; const n = 60; for (let i = 0; i < n; i++) sum += fast * slows / n * rate((i + .5) / n * slows); const s = D / sum          // it stops exactly where the picture has its place
    const steps = [0]; for (let i = 0; i < n; i++) steps.push(steps[i] + s * fast * slows / n * rate((i + .5) / n * slows)); this.glides(t => s * rate(t), slows, { stays: true }); const how = { duration: slows, fill: 'forwards', easing: 'linear' }, moves = x => steps.map((v, i) => ({ offset: i / n, transform: `translateX(${(x - v).toFixed(1)}px)` }))
    out.animate(moves(0), how); face?.animate(moves(D), { ...how, fill: 'none' }); this.heard.brake(slows / 1000); await sleep(slows + 350)
    this.heard.doors(); this.opened?.(); this.el.classList.add('n-opens'); setTimeout(() => this.leave(), 1000); await sleep(420)          // while the door opens one may go already
  }
  // This night cannot be made. The train slows down in open country, where there is no station, and says so in one line. acts: [[words, what it stands for], …]. Gives what somebody has chosen. yields() answers for him, when another night has been asked for in the meantime.
  async stuck(line, acts) {
    this.ready = true; while (this.by) await sleep(60); this.there = true; if (this.base) { const slows = 3200; this.heard.brake(slows / 1000); this.glides(t => 1 - soft(t / slows), slows, { stays: true }); await sleep(slows + 300) }
    return new Promise(done => { this.yields = done; this.words.replaceChildren(el('span', {}, line), actsOf(acts, done)); this.words.classList.add('on'); this.words.querySelector('button').focus({ preventScroll: true }) })
  }
  leave() { if (this.over) return; this.over = true; clearInterval(this.count); this.heard.end(); this.el.classList.add('n-gone'); setTimeout(() => { for (const a of [...this.base ?? [], ...this.glide?.runs ?? []]) a.cancel(); this.el.remove() }, calm ? 0 : 500) }
}
