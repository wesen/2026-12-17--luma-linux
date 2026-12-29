// The page of Ninety-Nine. It draws its title at once and by itself, loads everything else behind it, and leads to the last train.
import { Picture } from './ninecover.js'
import { COVER, TROUBLE } from './underwords.js'
import { nightName } from './nights.js'
import { LOOK, cut } from './ninelook.js'
import { kanji } from './kanji.js'

// After the ninety-ninth night there is one more, for whoever has been there. In its picture nobody stands.
const told = () => { try { return JSON.parse(localStorage.getItem('ninety-nine-nights') ?? '[]').includes(99) } catch { return false } }, FIRST = 1, FULL = 99, LAST = told() ? 100 : FULL, stand = night => night === 100 ? 0 : Math.min(night, FULL), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), near = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt))
const kept = () => { try { return JSON.parse(localStorage.getItem('ninety-nine')) ?? {} } catch { return {} } }, keep = more => { try { localStorage.setItem('ninety-nine', JSON.stringify({ ...kept(), ...more })) } catch {} }
const el = (tag, how = {}, ...inside) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(how)) k.startsWith('on') ? n.addEventListener(k.slice(2), v) : n.setAttribute(k, v); n.append(...inside); return n }
const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) })

// ---------------------------------------------------------------- the picture of the title

// #region front
class Front {
  constructor(cover, night) {
    Object.assign(this, { cover, night, canvas: cover.querySelector('.n-picture'), picture: new Picture(sheet), t: 0, light: 0, at: null, goal: null, touched: -1e9, look: [innerWidth * .2, innerHeight * .6], open: Array(FULL).fill(0), slow: 0, share: 1, n: 0, nextLook: 2.4 })
    this.g = this.canvas.getContext('2d'); const here = e => { this.goal = [e.clientX, e.clientY]; this.touched = performance.now(); if (!this.at || this.light < .05) this.at = [...this.goal]; if (calm) this.once() }
    for (const n of ['pointermove', 'pointerdown']) cover.addEventListener(n, here, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { this.touched = -1e9 })
    this.seen = new ResizeObserver(() => this.fits()); this.seen.observe(cover); this.fits(); this.turn = now => { if (this.done) return; this.frame = requestAnimationFrame(this.turn); this.step(now) }; if (calm) this.once(); else this.frame = requestAnimationFrame(this.turn)
  }
  fits() { const W = this.cover.clientWidth, H = this.cover.clientHeight; if (!W || !H) return; const k = Math.min(devicePixelRatio || 1, 1.6) * this.share; this.canvas.width = Math.round(W * k); this.canvas.height = Math.round(H * k); this.picture.size(W, H, k); if (calm) this.once() }
  // So many stand there as the number says. Whoever is new opens his eye a moment later than the others.
  to(night) { this.night = night; if (calm) this.once() }
  once() { cancelAnimationFrame(this.frame); this.frame = requestAnimationFrame(() => { const [{ x, y, R }] = this.picture.all; this.t = 3; this.at = this.goal ?? [x - .9 * R, y + 1.9 * R]; this.look = this.at; this.light = 1; this.open.forEach((_, i) => { this.open[i] = i < stand(this.night) ? 1 : 0 }); this.draw() }) }
  step(now) {
    const dt = clamp((now - (this.last ?? now)) / 1000, 0, .1); this.last = now; this.t += dt; const { t, picture: { W, H, all }, open, night } = this, [{ x, y, R }] = all; this.n++
    // The page is black at first. Then an eye opens. Now and then one of them blinks.
    for (let i = 0; i < FULL; i++) { const on = i < stand(night) && !this.closes && t > .9 + (i && this.t < 6 ? .03 * i + .5 : 0) && (t * .8 + 2.7 * i) % (5.2 + i % 5) > .13; if (on || open[i] > .001) open[i] = near(open[i], on ? 1 : 0, on ? t < 3 ? 2.4 : 6 + i % 7 : 24, dt) }
    // The light follows the pointer and sways. If nobody holds it, it comes by itself after a while, goes over somebody, and goes out.
    const held = performance.now() - this.touched < 14000, s = (t - 4.2) % 16, alone = !held && t > 4.2 && s < 7; if (alone) { const q = s / 7; this.goal = [x + R * (3.4 - 5.4 * q), y + R * (1.9 + .8 * Math.sin(q * 5 + 1))]; if (s < .1 || !this.at) this.at = [...this.goal] } this.light = near(this.light, (held || alone) && !this.closes ? 1 : 0, held || alone ? 4.5 : 3, dt)
    if (this.goal && this.at) this.at = this.at.map((v, i) => near(v, this.goal[i] + (i ? 3 * Math.sin(2.1 * t) : 5 * Math.sin(1.3 * t)), 11, dt))
    // They look at the light. Without one they look here and there, and mostly at whoever sits in front of them.
    if (held || alone) this.eyed = this.at; else if (t > this.nextLook) { this.nextLook = t + 1.1 + 2.8 * Math.random(); this.eyed = Math.random() < .55 ? [x, y + .2 * R] : [W * Math.random(), H * (.1 + .85 * Math.random())] } if (this.eyed) this.look = this.look.map((v, i) => near(v, this.eyed[i], held || alone ? 7 : 14, dt))
    if (this.share < .7 && this.n % 3) return; const before = performance.now(); this.draw(); const took = performance.now() - before; this.slow = .9 * this.slow + .1 * took; if (this.n > 25 && this.slow > 19 && this.share > .5) { this.share *= .72; this.slow = 8; this.n = 0; this.fits() }          // a slow computer gets a coarser picture
  }
  draw() { const { picture: q } = this; if (q.W) q.draw(this.g, { t: this.t, look: this.look, light: this.at ? this.light : 0, lamp: this.at ?? this.look, eyes: this.open.slice(0, Math.max(stand(this.night) ? 1 : 0, this.open.findLastIndex(v => v > .01) + 1)) }) }
  // All eyes shut. Then one is on the train.
  async shuts() { this.closes = true; await new Promise(done => setTimeout(done, calm ? 0 : 520)) }
  end() { this.done = true; cancelAnimationFrame(this.frame); this.seen.disconnect(); this.canvas.width = this.canvas.height = 1 }
}
// #endregion

// ---------------------------------------------------------------- the number of the night

// #region night
// It is turned with the arrows beside it, with the wheel, with the arrow keys, or by typing it.
class Night {
  constructor(value, change) {
    this.change = change; const arrow = (d, words, by) => el('button', { type: 'button', tabindex: '-1', 'aria-label': words, title: words, onclick: e => { e.stopPropagation(); this.set(this.value + by) } }); const [up, down] = [arrow('', COVER.more, 1), arrow('', COVER.less, -1)]; up.innerHTML = '<svg viewBox="0 0 20 16" aria-hidden="true"><path d="M10 1L19 15L10 11.500L1 15Z"/></svg>'; down.innerHTML = '<svg viewBox="0 0 20 16" aria-hidden="true"><path d="M10 15L1 1L10 4.500L19 1Z"/></svg>'
    this.big = el('b', { 'aria-hidden': 'true' }); this.sign = el('i', { lang: 'ja', 'aria-hidden': 'true' }); this.spin = el('div', { class: 'n-night', role: 'spinbutton', tabindex: '0', 'aria-label': COVER.floor, 'aria-valuemin': FIRST, 'aria-valuemax': LAST, title: COVER.same }, el('span', { 'aria-hidden': 'true' }, cut(COVER.floor)), this.big, this.sign); this.el = el('div', { style: 'display:flex;gap:12px' }, this.spin, el('div', { class: 'n-turn' }, up, down)); let typed = 0
    this.spin.addEventListener('wheel', e => { e.preventDefault(); if (performance.now() - (this.turned ?? 0) > 70) { this.turned = performance.now(); this.set(this.value + (e.deltaY < 0 ? 1 : -1)) } }, { passive: false }); this.spin.addEventListener('keydown', e => { const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key]; if (by) { e.preventDefault(); this.set(this.value + by) } else if (e.key === 'Home') this.set(FIRST); else if (e.key === 'End') this.set(LAST); else if (/^\d$/.test(e.key)) { const old = performance.now() - typed < 1500 ? this.value % 10 : 0; typed = performance.now(); this.set(10 * old + +e.key || FIRST) } else if (e.key === 'Enter') this.enter?.() })
    this.set(value, true)
  }
  // quiet: the page itself says which night it is, also one that nobody can reach with the arrows.
  set(v, quiet = false) { v = Math.round(v); if (!quiet) v = v > LAST ? FIRST : v < FIRST ? LAST : v; const old = this.value; this.value = v; this.big.textContent = v; this.sign.replaceChildren(...[...`第${kanji(v)}夜`].map(c => el('em', {}, c))); this.spin.setAttribute('aria-valuenow', v); this.spin.setAttribute('aria-valuetext', `${COVER.floor} ${v}, ${nightName(v)}`); if (old && old !== v && !calm) this.big.animate?.([{ transform: `translateY(${v > old ? 16 : -16}%) skewX(-7deg)`, opacity: .2 }, { transform: 'none', opacity: 1 }], 170); if (!quiet) this.change(v) }
}
// #endregion

// ---------------------------------------------------------------- the page

class Page {
  constructor() {
    document.head.append(el('style', {}, LOOK)); this.cover = document.getElementById('cover'); this.given = this.asked() ?? kept().given ?? { seed: FIRST }; const { seed = FIRST } = this.given; this.front = new Front(this.cover, seed)
    this.night = new Night(seed, n => { this.given = this.code?.floorOf(n) ?? { seed: n }; this.front?.to(n); this.name(); this.view?.soon(this.given, 1100) }); this.night.enter = () => this.goIn(); this.go = el('button', { type: 'button', class: 'n-go', 'aria-label': COVER.go(seed), onclick: () => this.goIn() }, cut(COVER.go(1))); const link = (words, act, title = words) => el('button', { type: 'button', class: 'n-link', title, onclick: act }, words)
    this.cover.querySelector('.n-words').append(this.night.el, this.called = el('p', { class: 'n-called' }, nightName(seed)), this.go, el('p', { class: 'n-more' }, link(COVER.any, () => this.night.set(1 + Math.floor(Math.random() * LAST))), link(COVER.map, () => this.drawing()), link(COVER.store, () => this.storeroom(), COVER.storeSays))); document.title = COVER.tab(seed)
    addEventListener('hashchange', () => { const given = this.asked(); if (given && JSON.stringify(given) !== JSON.stringify(this.given)) this.other(given) }); const store = location.hash.match(/^#storeroom(?:-(\w+))?$/); setTimeout(() => (store ? this.storeroom(store[1] ?? null) : this.ahead()).catch(e => { console.error(e); this.fails(e) }), 500)
  }
  // The address says which night it is: #night-7. The rest of a code can be read as soon as the library is there.
  asked() { const m = location.hash.match(/^#(?:night|floor)-0*(\d{1,4})/); return m ? { seed: Math.max(1, +m[1]) } : null }
  // The program of the walk is loaded while somebody looks at the title, and helpers load theirs.
  ahead() {
    return this.coming ??= (async () => {
      await import('./reverie.js'); const [lab, code, listen, explore] = await Promise.all([import('./lab.js'), import('./floorcode.js'), import('./listen.js'), import('./explore.js')]); Object.assign(this, { lab, code, listen }); lab.start(); explore.soon(); const all = code.readFloor(location.hash); if (all) this.given = all
      this.view ??= explore.floorView({ leave: () => this.back(), changed: given => { this.given = given; this.name() } }); this.view.soon(this.given); return this.view
    })()
  }
  name() { const { seed = FIRST } = this.given; document.title = COVER.tab(seed); this.called.textContent = nightName(seed); this.go.setAttribute('aria-label', COVER.go(seed)); try { history.replaceState(history.state, '', '#' + (this.code ? this.code.floorCode(this.given) : `night-${seed}`)) } catch {} keep({ given: this.given }) }
  async goIn() { if (this.busy) return; this.busy = true; this.go.disabled = true; this.name(); try { this.listen?.wake() } catch {} try { const shut = this.front?.shuts(), view = await this.ahead(); await shut; this.away(); await view.enter(this.given) } catch (e) { console.error(e); this.back(); this.fails(e) } finally { this.busy = false; this.go.disabled = false } }
  // The second way in: the kit itself lies open (storeroom.js). It needs the same library as the walk, so it is loaded after it. The night that has been begun behind the title is not gone on with.
  async storeroom(key = null) { if (this.busy) return; this.busy = true; try { const shut = this.front?.shuts(), view = await this.ahead(), { Storeroom } = await import('./storeroom.js'); view.quiet(); await shut; this.away(); this.store ??= new Storeroom({ leave: () => { this.name(); this.back() } }); await this.store.enter(key) } catch (e) { console.error(e); this.back(); this.fails(e) } finally { this.busy = false } }
  async drawing() { if (this.busy) return; this.busy = true; try { const view = await this.ahead(); this.away(); view.drawing(this.given) } finally { this.busy = false } }
  away() { this.cover.classList.add('gone'); this.lab?.perform(null); setTimeout(() => { if (!this.cover.classList.contains('gone')) return; this.cover.hidden = true; this.front?.end(); this.front = null }, 1000) }
  back() { this.cover.hidden = false; this.cover.classList.remove('gone'); const { seed = FIRST } = this.given; this.lab?.perform(null); this.front?.end(); this.front = new Front(this.cover, seed); this.night.set(seed, true); this.go.focus({ preventScroll: true }) }
  other(given) { this.given = given; document.title = COVER.tab(given.seed); if (this.view?.on) this.view.enter(given); else { this.night.set(given.seed, true); this.front?.to(given.seed) } }
  fails(e) { this.note ??= this.cover.appendChild(el('p', { class: 'n-note', role: 'alert' })); this.note.textContent = /webgl|context/i.test(e.message) ? TROUBLE.webgl : `${TROUBLE.made} (${e.message})` }
}
window.ninetynine = new Page()
