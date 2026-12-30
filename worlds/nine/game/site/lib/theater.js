// The theater: one scene, as large as the window. A visitor can turn it, walk through it, fly over it and follow a creature,
// take pictures of it and film it. In true light (lightbox.js) the picture holds still, and a film waits until each of its pictures is finished.
//
// The scene stays what it is. It is lifted out of the page, together with its program, and put back when the visitor leaves.
import { hit, shortWay } from './reverie.js'
import { Stage } from './stage.js'
import { el, icon, perform, forced, calm, activate, brightness } from './lab.js'
import { visits } from './outlook.js'
import { recorder } from './clips.js'
import { taped, streamed } from './listen.js'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), even = v => 2 * Math.round(v / 2)
const share = (rate, dt) => 1 - Math.exp(-rate * dt)
const kept = (name, usual) => { try { return JSON.parse(localStorage.getItem(name)) ?? usual } catch { return usual } }, keep = (name, value) => { try { localStorage.setItem(name, JSON.stringify(value)) } catch {} }

const FRAMES = { 'the whole window': null, 'wide, 16 : 9': 16 / 9, 'cinema, 2.39 : 1': 2.39, 'square': 1, 'tall, 4 : 5': 4 / 5, 'phone, 9 : 16': 9 / 16 }
const PACES = { 'a quarter': .25, 'half': .5, 'as usual': 1, 'double': 2 }
const PICTURES = { 'as on the screen': 0, 'large, 1920': 1920, 'very large, 3840': 3840 }
const CLIPS = { 'small, 1280': 1280, 'large, 1920': 1920 }
// What the camera does by itself while it films. u runs from 0 to 1, and o is where the camera was at the beginning.
const MOVES = {
  'by hand': null,
  'one whole turn': (o, u) => ({ ...o, turn: o.turn + 2 * Math.PI * u }),
  'from left to right': (o, u) => ({ ...o, turn: o.turn + mix(-.55, .55, ease(u)) }),
  'coming closer': (o, u) => ({ ...o, zoom: o.zoom * mix(1.3, .62, ease(u)) }),
  'going away': (o, u) => ({ ...o, zoom: o.zoom * mix(.62, 1.3, ease(u)) }),
  'rising': (o, u) => ({ ...o, tilt: o.tilt + mix(-.08, .6, ease(u)), zoom: o.zoom * mix(.9, 1.25, ease(u)) }),
}
export const HINTS = {
  turn: ['Drag to turn the scene, and use the wheel to come closer.', 'Drag to turn the scene, and move two fingers apart to come closer.'],
  walk: ['W A S D or the arrow keys walk, and dragging looks around. Shift runs. A click catches the mouse, and Esc lets it go.', 'The ring at the left walks. Drag anywhere else to look around.'],
  way: ['W A S D or the arrow keys walk, and dragging looks around. Or let yourself be led: press L.', 'The ring at the left walks, and dragging anywhere else looks around. Or let yourself be led.'],
  fly: ['W A S D or the arrow keys fly where you look, E goes up and Q goes down. Shift is faster.', 'The ring at the left flies where you look.'],
  follow: ['The camera stays behind somebody. Drag to see them from another side, and N chooses the next one.', 'The camera stays behind somebody. Drag to see them from another side.'],
}

// What a scene of a page can do for the theater. A demo has a program and sliders. The view of an instrument has neither, but the instrument goes on.
export const actorOf = who => who.play?.scenes
  ? { who, box: who.el, name: who.play.id, step: dt => { who.play.ticks.forEach(f => f(dt)); who.play.stale = false; return who.draw(dt) }, stale: () => who.play.stale, touch: () => { who.play.stale = true }, busy: () => false, over: () => who.over ? who.sheet : null, desk: [] }
  : { who, box: who.view, name: who.id || 'scene', step: dt => who.advance(dt), stale: () => who.stale, touch: () => { who.stale = true }, busy: () => who.follows && who.busy, over: () => null, desk: [who.desk, who.asker?.el, who.journal?.el, who.sliders].filter(Boolean), click: e => who.click(e) }

let visit = null
export const inside = () => visit
// Go in with a scene: an element demo-view, or the view of an instrument.
export function enter(who) {
  if (visit) return
  if (who.view && (!who.stage || who.stage.source?.walk && !who.ahead)) { who.near = true; who.restart(true) }          // a walk begins at its beginning, or at the stretch that the reader has chosen
  who.alive?.()          // a finished print stays on the page, and here is the scene itself
  visit = new Visit(actorOf(who))
}

// The game view (wander.js) is a visit as well. It has another house, and everything else from here.
export class Visit {
  constructor(actor) {
    Object.assign(this, { actor, canvas: actor.who.canvas, mode: 'turn', paused: calm, last: performance.now(), held: new Set(), stick: null, at: null, way: { x: 0, y: 0, z: 0 }, items: [], film: null, before: document.activeElement })
    this.wish = { frame: 'the whole window', pace: 'as usual', picture: 'large, 1920', clip: 'large, 1920', rate: 30, move: 'by hand', seconds: 8, paths: 32, lens: 55, high: 1.6, speed: 3, ...kept('theater', {}) }
    this.rig = { turn: 0, tilt: 0, zoom: 1 }
    // A place with a walk says itself how fast one goes there, and how high the eyes are. That is not kept for other scenes.
    const { walk, eyes } = this.stage?.source ?? {}; if (walk) { this.usual = { speed: this.wish.speed, high: this.wish.high }; Object.assign(this.wish, { speed: walk.speed, high: eyes ?? 1.6 }) }
    this.build(); this.listen(); this.arrange()
    perform(t => this.drive(t), actor.who); this.mode_(walk ? 'walk' : 'turn')
  }
  get street() { return document.body }          // where the house stands in the page
  get stage() { return this.actor.who.stage }
  get session() { return this.actor.who.session }

  // ---------------------------------------------------------------- the house

  build() {
    const { actor, wish } = this, button = (label, act, more = {}) => el('button', { type: 'button', class: 'push', ...more, onclick: () => { act(); this.hold() } }, label)
    this.modes = Object.fromEntries([['turn', 'Turn'], ['walk', 'Walk'], ['fly', 'Fly'], ['follow', 'Follow']].map(([k, name]) => [k, button(name, () => this.mode_(k))]))
    this.play = button('', () => this.pause(!this.paused), { class: 'push round' })
    this.shot = button('Picture', () => this.picture()); this.shot.prepend(icon('M1 5h4l1.5-2h5L13 5h4v10H1zM9 7a3 3 0 1 0 .01 0'))
    this.roll = button('Record', () => this.film ? this.cut() : this.record(), { class: 'push roll' })
    this.more = el('button', { type: 'button', class: 'push', 'aria-expanded': 'false', onclick: () => this.unfold(this.sheet.hidden) }, 'Settings')
    this.horn = actor.who.ear ? button('Sound', () => { const { ear } = actor.who; ear.on ? ear.stop() : ear.start() }) : null; this.light = actor.who.follow ? button('True light', () => this.shine()) : null; this.glow = brightness(); this.glow.hidden = !actor.who.follows
    this.code = actor.desk.length ? button('Program', () => this.open(this.drawer.hidden), { 'aria-expanded': 'false' }) : null
    const menu = (name, all, key, then = () => {}) => el('label', {}, el('span', {}, name), el('select', { onchange: e => { this.wish[key] = e.target.value; this.store(); then() } }, ...all.map(o => { const x = el('option', { value: o }, String(o)); if (String(o) === String(wish[key])) x.selected = true; return x })))
    const slider = (name, key, min, max, step, unit, then = () => {}) => { const out = el('output', {}, wish[key] + unit); return el('label', {}, el('span', {}, name, ' ', out), el('input', { type: 'range', min, max, step, value: wish[key], oninput: e => { this.wish[key] = +e.target.value; out.textContent = e.target.value + unit; this.store(); then() } })) }
    this.lead = button('Lead me', () => this.lead_(!this.led_)); this.lead.hidden = true
    this.who = el('select', { 'aria-label': 'Whom the camera follows', onchange: e => { this.follow(+e.target.value) } })
    this.sheet = el('div', { class: 'choices', hidden: '' },
      el('div', {}, el('b', {}, 'Picture'), menu('Frame', Object.keys(FRAMES), 'frame', () => this.fit()), menu('Size of a picture', Object.keys(PICTURES), 'picture')),
      el('div', {}, el('b', {}, 'Clip'), menu('Size of a clip', Object.keys(CLIPS), 'clip'), menu('Pictures in a second', [24, 30, 60], 'rate'), menu('The camera moves', Object.keys(MOVES), 'move', () => { this.long.hidden = wish.move === 'by hand' }), this.long = slider('For', 'seconds', 3, 40, 1, ' s'), ...this.light ? [menu('Paths of true light', [8, 16, 32, 64, 128, 256], 'paths')] : []),
      el('div', {}, el('b', {}, 'Camera'), slider('Width of the view', 'lens', 20, 100, 1, '°'), slider('Height of the eyes', 'high', .2, 8, .1, ' m'), slider('Speed of walking', 'speed', .5, 14, this.usual ? .1 : .5, ' m/s'), menu('Time passes', Object.keys(PACES), 'pace')))
    this.long.hidden = wish.move === 'by hand'
    this.note = el('p', { class: 'note', role: 'status' }); this.clock = el('p', { class: 'clock', hidden: '' }); this.tray = el('div', { class: 'tray' })
    this.ring = el('div', { class: 'ring', hidden: '', 'aria-hidden': 'true' }, el('i'))
    this.house = el('div', { class: 'house' }, this.note, this.clock, this.ring, this.tray, el('button', { type: 'button', class: 'shut', 'aria-label': 'Close', onclick: () => this.leave() }, icon('M4 4l10 10M14 4L4 14')))
    this.drawer = el('aside', { class: 'drawer', hidden: '', 'aria-label': 'The program of this scene' })
    this.bar = el('div', { class: 'desk-bar', role: 'toolbar', 'aria-label': 'Camera and film' },
      el('div', { class: 'modes', role: 'group', 'aria-label': 'Camera' }, ...Object.values(this.modes)), this.who, this.lead, this.play, this.shot, this.roll, this.more,
      el('span', { class: 'gap' }), ...this.horn ? [this.horn] : [], ...this.light ? [this.light, this.glow] : [], button('Print', () => import('./printer.js').then(m => m.open())), this.stats = button('Stats', () => this.count(), { 'aria-pressed': document.documentElement.classList.contains('with-stats') }), ...this.code ? [this.code] : [], this.wide = button('Full screen', () => this.fill()), button('Close', () => this.leave(), { class: 'push close' }))
    this.el = el('div', { class: 'theater', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'One scene, large' }, el('div', { class: 'hall' }, this.house, this.drawer), this.sheet, this.bar)
    // The scene leaves its place, and an empty box of the same size keeps the page as it is.
    const b = actor.box.getBoundingClientRect(); this.gap = el('div', { style: `width:${b.width}px;height:${b.height}px`, 'aria-hidden': 'true' })
    this.y = scrollY; actor.box.before(this.gap); this.house.prepend(actor.box); this.shape = actor.box.getAttribute('style') ?? ''
    this.street.append(this.el); document.documentElement.classList.add('in-theater')
    this.quiet = [...document.body.children].filter(k => !k.contains(this.el) && !k.inert && !k.matches('.tip, .printer-panel')); this.quiet.forEach(k => { k.inert = true })
    this.watch = new ResizeObserver(() => this.fit()); this.watch.observe(this.house)
    this.hold(); this.pause(this.paused)
  }
  store() { keep('theater', { ...this.wish, ...this.usual }); this.actor.touch() }
  count() { import('./stats.js').then(m => this.stats.setAttribute('aria-pressed', m.toggle())) }          // numbers about this scene
  hold() { if (!this.canvas.hasAttribute('tabindex')) this.canvas.tabIndex = -1; this.canvas.focus({ preventScroll: true }) }          // the keys belong to the scene
  // Where does the picture stand in the house? It keeps the chosen proportions, and what is left stays dark.
  fit() {
    const W = this.house.clientWidth, H = this.house.clientHeight, a = FRAMES[this.wish.frame], w = a ? Math.min(W, H * a) : W, h = a ? w / a : H
    this.actor.box.style.cssText = `aspect-ratio:auto;width:${w}px;height:${h}px`; this.actor.touch()
  }
  unfold(on) { this.sheet.hidden = !on; this.more.setAttribute('aria-expanded', on) }
  open(on) {
    if (on && !this.drawer.children.length) { this.places = this.actor.desk.map(k => { const mark = document.createComment(''); k.before(mark); return [k, mark] }); this.drawer.append(...this.actor.desk) }
    this.drawer.hidden = !on; this.code.setAttribute('aria-expanded', on); this.fit()
  }
  // Follow the light, or draw again.
  shine() { const { who } = this.actor; who.follow(who.wants = !who.follows); this.glow.hidden = !who.follows; this.say(who.follows ? 'The world holds still while its light is followed. “Record” makes a film in this light, one picture after another, as long as this page is in front.' : '') }
  say(text, seconds = 7) { this.note.textContent = text; clearTimeout(this.hush); this.hush = setTimeout(() => { this.note.textContent = '' }, seconds * 1000) }
  pause(on) { this.paused = on; this.play.replaceChildren(icon(on ? 'M5 3l10 6-10 6z' : 'M4 3h3.5v12H4zM10.5 3H14v12h-3.5z')); this.play.setAttribute('aria-label', on ? 'Let time pass' : 'Stop the time'); this.play.title = on ? 'Let time pass (space bar)' : 'Stop the time (space bar)' }
  async fill() {
    if (document.fullscreenElement) { document.exitFullscreen(); return }
    try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }) } catch { this.say('A page may not do this here. The browser can: in most of them F11 fills the screen.') }
  }
  leave() {
    if (this.film) { this.film.tape?.end(); this.film.cancel() } this.film = null; forced.size = null; forced.most = 0; perform(null); clearTimeout(this.hush)
    if (document.pointerLockElement) document.exitPointerLock(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    if (this.stage) { this.stage.eyes = null; Object.assign(this.stage.orbit, this.mode === 'turn' ? {} : this.home) } if (this.session) { this.session.visitor = null; const { guest } = this.session; if (guest) { Object.assign(guest.node.self, { gone: Math.max(this.gone ?? 0, guest.node.self.gone ?? 0), rests: 1, off: true }); this.session.guest = null } } if (this.visit?.length > 8) { visits.set(this.actor.name, this.visit); dispatchEvent(new CustomEvent('visited', { detail: this.actor.name })) }
    this.places?.forEach(([k, mark]) => mark.replaceWith(k)); this.actor.box.setAttribute('style', this.shape); this.gap.replaceWith(this.actor.box)
    this.ends.abort(); this.watch.disconnect(); this.items.forEach(i => URL.revokeObjectURL(i.url)); this.quiet.forEach(k => { k.inert = false }); document.documentElement.classList.remove('in-theater')
    this.el.remove(); visit = null; scrollTo({ top: this.y, behavior: 'instant' }); this.actor.touch(); activate(this.actor.who.play ?? this.actor.who); this.before?.focus?.({ preventScroll: true })
  }

  // ---------------------------------------------------------------- the visitor

  arrange() {          // who could be followed?
    const all = this.creatures = [...this.session?.agents ?? []], count = {}, many = {}; all.forEach(a => { many[a.alias] = (many[a.alias] ?? 0) + 1 })
    this.who.replaceChildren(...all.slice(0, 60).map((a, i) => { count[a.alias] = (count[a.alias] ?? 0) + 1; return el('option', { value: i }, a.alias + (many[a.alias] > 1 ? ` ${count[a.alias]}` : '')) }))
    this.modes.follow.hidden = !all.length; this.alive = this.session
  }
  mode_(name) {
    const { stage } = this; if (!stage) return
    const c = stage.camera, was = this.mode
    if (name !== 'turn' && was === 'turn') this.home = { ...stage.orbit }
    // The visitor begins where the camera is now, and looks where it looked.
    const e = c.matrixWorld.elements, d = [-e[8], -e[9], -e[10]]
    if (name === 'walk' || name === 'fly') {
      const { walk } = stage.source; if (name === 'walk' && walk && !this.at) { const self = this.actor.who.ahead ? this.actor.who.graph.find(stage.source.walker)[0]?.self : null, [x, z, turn] = self ? [self.at.x, self.at.z, self.heading * 180 / Math.PI] : walk.at(0); this.gone = self?.gone ?? 0; this.at = { x, z, y: (self?.at.y ?? walk.high(0) ?? stage.footing(x, z)) + this.wish.high, turn: turn * Math.PI / 180, tilt: 0 } }
      if (!this.at || (was === 'turn' && !walk) || was === 'follow') this.at = { x: c.position.x, y: c.position.y, z: c.position.z, turn: Math.atan2(d[0], d[2]), tilt: Math.asin(clamp(d[1], -1, 1)) }
      if (name === 'walk') { const y = this.floor(this.at.x, this.at.z); if (y === null) { this.say('There is no ground here to walk on, so you fly.'); name = 'fly' } else if (this.at.y > y + this.wish.high + 1) this.land = y }
    }
    if (name === 'follow') { this.rig = { turn: 0, tilt: .22, zoom: 1 }; this.arrange(); this.follow(+this.who.value || 0) }
    if (name === 'turn' && was !== 'turn') { stage.eyes = null; if (this.session) this.session.visitor = null }
    if (this.session && name !== 'walk') this.session.guest = null; this.lead.hidden = !(name === 'walk' && stage.source.walk); if (this.lead.hidden) this.lead_(false)
    this.mode = name; for (const k in this.modes) this.modes[k].setAttribute('aria-pressed', k === name)
    const coarse = matchMedia('(pointer: coarse)').matches; this.who.hidden = name !== 'follow'; this.ring.hidden = !(coarse && (name === 'walk' || name === 'fly')); this.say(HINTS[name === 'walk' && stage.source.walk ? 'way' : name][+coarse], stage.source.walk ? 12 : 7); this.held.clear(); this.actor.touch()
    this.canvas.style.cursor = name === 'turn' || name === 'follow' ? '' : 'crosshair'
  }
  // The height of the ground, or of the water if that is higher: whoever walks into a lake wades.
  // Let the program lead: one sees with the eyes of whoever goes along the walk. Whoever presses a key goes alone again.
  lead_(on) { if (!!this.led_ === on) return; this.led_ = on; this.lead.setAttribute('aria-pressed', on); const { session } = this, self = session?.guest?.node.self; if (self) { if (on) Object.assign(self, { gone: this.stage.source.walk.when([self.at.x, self.at.y, self.at.z], (this.gone ?? 0) + 1), rests: 0, lost: false, off: true }); else this.gone = Math.max(this.gone ?? 0, self.gone ?? 0) } this.actor.touch() }
  floor(x, z, feet) { const y = this.stage.footing(x, z, feet), w = this.stage.settings.water; return y === null ? null : Math.max(y, w === null || w === undefined ? -1e9 : w - .5) }
  follow(i) {
    const who = this.creatures[clamp(i, 0, this.creatures.length - 1)]; if (!who) return
    this.led = who; this.who.value = this.creatures.indexOf(who)
    // How large is it? As far as its parts reach.
    let far = .3; const m = who.matrix; this.actor.who.graph.each(n => { for (let a = n; a; a = a.up) if (a === who) { const q = n.matrix, s = Math.hypot(q[0], q[1], q[2]); far = Math.max(far, Math.hypot(q[12] - m[12], q[13] - m[13], q[14] - m[14]) + (n.shape?.bounds?.radius ?? .25) * s); break } })
    this.reach = clamp(far, .3, 30); this.look = this.facing = null
  }

  // One step of the camera. dt is time of the visitor, who can also move while the world stands still.
  move(dt) {
    const { stage, wish, held, stick } = this, s = stage.settings
    if (this.session !== this.alive) { this.arrange(); if (this.mode === 'follow') { const same = this.creatures.findIndex(a => a.alias === this.led?.alias); this.creatures.length ? this.follow(Math.max(0, same)) : this.mode_('turn') } }
    if (this.mode === 'turn') { if (stage.eyes) stage.eyes = null; return false }
    if (this.mode === 'follow') {
      const a = this.led, m = a.matrix, at = a.self?.at ?? { x: m[12], y: m[13], z: m[14] }, heading = a.self?.heading ?? Math.atan2(m[8], m[10]), size = this.reach, head = [at.x, at.y + Math.min(size * .75, 6), at.z]
      this.look ??= head; this.facing ??= heading
      this.look = this.look.map((q, i) => q + (head[i] - q) * share(5, dt)); if (!calm) this.facing += shortWay(heading - this.facing) * share(1.6, dt)
      const turn = this.facing + Math.PI + this.rig.turn, tilt = clamp(this.rig.tilt, -.25, 1.45), far = clamp(size * 3.4, 1.6, 60) * this.rig.zoom, back = [Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(turn) * Math.cos(tilt)], land = s.ground ?? s.base ?? null
      const hill = land === null ? null : hit(land, this.look, back, { reach: far }), free = hill ? Math.max(.3, (hill.far - .3) / far) : 1
      stage.eyes = { from: this.look.map((q, i) => q + back[i] * far * free), look: this.look, lens: wish.lens, exact: true }
      if (this.actor.who.graph.roaming?.size) this.session.visitor = null
      return true
    }
    const v = this.at, on = (...keys) => +keys.some(k => held.has(k)), fast = held.has('ShiftLeft') || held.has('ShiftRight') ? 3 : 1, walks = this.mode === 'walk' && stage.source.walk
    v.turn += (on('ArrowLeft') - on('ArrowRight')) * 1.7 * dt
    let ahead = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown') + (stick ? -stick[1] : 0), side = on('KeyD') - on('KeyA') + (stick ? stick[0] : 0); const up = on('KeyE') - on('KeyQ'), long = Math.hypot(ahead, side); if (long > 1) { ahead /= long; side /= long }
    const pace = wish.speed * fast * (this.mode === 'fly' ? 2 : 1), [dx, dz] = [Math.sin(v.turn), Math.cos(v.turn)], flat = this.mode === 'fly' ? Math.cos(v.tilt) : 1
    const want = { x: (dx * ahead * flat - dz * side) * pace, y: this.mode === 'fly' ? (Math.sin(v.tilt) * ahead + up) * pace : 0, z: (dz * ahead * flat + dx * side) * pace }
    if (walks && long > .1) this.lead_(false)
    for (const k in want) { this.way[k] += (want[k] - this.way[k]) * share(9, dt); if (!walks) v[k] += this.way[k] * dt }
    let y
    if (walks) y = this.along(dt); else {
      // A land that has an end is left at its edge. An endless one makes itself around the visitor.
      if (this.actor.who.graph.roaming?.size) this.session.visitor = [v.x, v.z]; else { const r = Math.hypot(v.x, v.z), most = stage.source.walk ? 140 : 62; if (r > most) { v.x *= most / r; v.z *= most / r } }
      y = this.floor(v.x, v.z)
    }
    const eyes = (y ?? 0) + wish.high + (this.lift ?? 0)
    if (this.mode === 'walk' && y !== null) v.y += (eyes - v.y) * share(this.land !== undefined && Math.abs(eyes - v.y) > .5 ? 3 : 14, dt); else { this.land = undefined; if (y !== null) v.y = Math.max(v.y, y + .4) }
    if (this.mode === 'fly') v.y = Math.min(v.y, 70); else if (y !== null) this.actor.who.ear?.walked(v.x, y, v.z, walks ? stage.underfoot(v.x, v.z, y) : null)
    const d = [dx * Math.cos(v.tilt), Math.sin(v.tilt), dz * Math.cos(v.tilt)], ahead_ = clamp(v.y - (y ?? 0), 2, 14) + 4
    const now = [v.x, v.y, v.z, v.turn, v.tilt, wish.lens].map(q => q.toFixed(4)).join(), moved = now !== this.stood; this.stood = now
    stage.eyes = { from: [v.x, v.y, v.z], look: [v.x + d[0] * ahead_, v.y + d[1] * ahead_, v.z + d[2] * ahead_], lens: wish.lens, exact: true }
    return moved
  }
  // #region along
  // On foot through a place with a walk. The visitor goes in the place of the traveler, so everybody there notices him. Nobody climbs what is steeper than a stair, or falls,
  // or wades deeper than to the knees: whoever comes to such a place goes along it. Gives the height of the floor under the feet.
  along(dt) {
    const { stage, session, wish, way } = this, v = this.at, { walk, walker } = stage.source, node = this.actor.who.graph.find(walker)[0], s = stage.settings, feet = v.y - wish.high
    if (session && node?.self && session.guest?.node !== node) session.guest = { node, at: null, heading: v.turn }
    const guest = session?.guest
    if (this.led_ && guest) {
      // With the eyes of whoever goes along. The head turns with the way, if nobody has just turned it.
      guest.at = null; const { at, gone = 0, faces, tilt = 0 } = node.self, turn = faces ? Math.atan2(faces[0] - v.x, faces.at(-1) - v.z) : walk.at(Math.max(gone, .5))[2] * Math.PI / 180, free = performance.now() - (this.turned ?? -1e9) > 2500
      v.x += (at.x - v.x) * share(12, dt); v.z += (at.z - v.z) * share(12, dt); if (free && !this.paused) { v.turn += shortWay(turn - v.turn) * share(.7, dt); v.tilt += ((faces ? tilt : .04) - v.tilt) * share(.4, dt) }
      this.note_(gone); return Math.max(at.y, (s.water ?? -1e9) - .5)
    }
    // How steep is it there? The slope over 80 centimeters. Beside a deck it is very steep, so nobody comes nearer to an edge than 40 centimeters.
    const bare = (x, z) => stage.footing(x, z, feet) ?? 0, e = .4, slope = (x, z) => [(bare(x + e, z) - bare(x - e, z)) / (2 * e), (bare(x, z + e) - bare(x, z - e)) / (2 * e)], here = Math.hypot(...slope(v.x, v.z)), high = bare(v.x, v.z), low = (s.water ?? -1e9) - .55
    const shut = (x, z) => { const l = Math.hypot(x, z); if (l < 1e-6) return false; const X = v.x + x / l * .3, Z = v.z + z / l * .3, to = Math.hypot(...slope(X, Z)), y = bare(X, Z); return to > 1.3 && to >= here - 1e-6 || y < low && y < high || walk.far([X, Z]) > 45 }
    let x = way.x * dt, z = way.z * dt
    if (shut(x, z)) { const [a, b] = slope(v.x + x / Math.hypot(x, z) * .3, v.z + z / Math.hypot(x, z) * .3), l = a * a + b * b || 1, into = (x * a + z * b) / l; x -= a * into; z -= b * into; if (shut(x, z)) { x = z = way.x = way.z = 0 } }          // along a wall, or not at all
    v.x += x; v.z += z; if (x || z) { const [a, b] = stage.aside(v.x, v.z, .35, feet); if (Math.hypot(...slope(a, b)) < 1.6) { v.x = a; v.z = b } } const y = this.floor(v.x, v.z, feet)          // trunks and rocks are solid
    if (guest) { guest.at = { x: v.x, y, z: v.z }; guest.heading = v.turn }
    this.gone = Math.max(this.gone ?? 0, walk.far([v.x, y, v.z], (this.gone ?? 0) + 25) < 25 ? walk.when([v.x, y, v.z], (this.gone ?? 0) + 25) : 0); this.note_(walk.when([v.x, y, v.z], this.gone + 1)); return y
  }
  // Two lines a second about this visit: when, at which second of the walk, and where. For whoever wants to know whether a walk has worked (chapter 25).
  note_(second) { const t = (performance.now() - (this.came ??= performance.now())) / 1000, list = this.visit ??= []; if (!this.paused && (!list.length || t - list.at(-1).t >= .5)) list.push({ t, second, x: this.at.x, y: this.at.y - this.wish.high, z: this.at.z }) }
  // #endregion

  // ---------------------------------------------------------------- time

  // Called for every picture of the screen.
  drive(t) {
    const real = Math.max(0, Math.min(.1, (t - this.last) / 1000)); this.last = t
    if (!this.stage || !this.actor.who.graph) { this.actor.step(0); return }
    if (this.film) { if (!this.busy) this.shoot(real).catch(e => this.fault(e)); return }
    forced.most = 4.2e6
    const loud = String(!!this.actor.who.ear?.on); if (this.horn && this.actor.who.horn) this.horn.hidden = this.actor.who.horn.hidden; if (this.horn && this.horn.getAttribute('aria-pressed') !== loud) this.horn.setAttribute('aria-pressed', loud)
    const lit = String(!!this.actor.who.follows); if (this.light && this.light.getAttribute('aria-pressed') !== lit) this.light.setAttribute('aria-pressed', lit)
    const moved = this.move(real); if (this.paused && !moved && !this.actor.stale() && !this.actor.busy() && this.drew) return
    this.drew = this.actor.step(this.paused ? 0 : Math.min(.05, real) * PACES[this.wish.pace]) !== false
  }

  // ---------------------------------------------------------------- pictures

  // long: how many pixels the longer side has, or 0 for as many as on the screen.
  sizeOf(long) { const b = this.actor.box, a = b.clientWidth / b.clientHeight; return !long ? [this.canvas.width, this.canvas.height] : a >= 1 ? [long, even(long / a)] : [even(long * a), long] }
  async picture() {
    if (this.film || this.taking) return
    this.taking = true
    try {
      const lit = this.actor.who.follows, [w, h] = this.sizeOf(lit ? 0 : PICTURES[this.wish.picture] ?? (+this.wish.picture || 1920)), c = el('canvas', { width: w, height: h }), over = this.actor.over()
      if (lit) c.getContext('2d').drawImage(this.canvas, 0, 0); else { this.move(0); this.stage.done = -1e9; this.stage.draw(c, w, h); Stage.forget(w, h, this.canvas) }          // light that has been followed so far is not followed again
      if (over?.width) c.getContext('2d').drawImage(over, 0, 0, w, h)
      this.house.classList.add('flash'); setTimeout(() => this.house.classList.remove('flash'), 260)
      const blob = await new Promise(r => c.toBlob(r, 'image/png')); if (!blob) throw new Error('the browser made no file of it')
      this.put({ kind: 'png', blob, w, h })
      // On a walk, a small copy stays with the visit. The strip below the scene shows it at its second (strips.js).
      if (this.mode === 'walk' && this.visit?.length) { const small = el('canvas', { width: 176, height: Math.round(176 * h / w) }); small.getContext('2d').drawImage(c, 0, 0, small.width, small.height); (this.visit.pictures ??= []).push({ second: this.gone ?? 0, image: small }) }
    } catch (e) { this.say(`The picture did not work out: ${e.message}. Try a smaller size.`) } finally { this.taking = false; this.actor.touch() }
  }

  // ---------------------------------------------------------------- clips

  async record() {
    if (this.film || this.taking) return
    // A program that shows a film says itself how long the film is, and where the camera stands.
    const { who } = this.actor, own = who.film, lit = !!who.follows, [w, h] = this.sizeOf(CLIPS[this.wish.clip] ?? (+this.wish.clip || 1920)).map(even), rate = own ? own.state.rate : +this.wish.rate, move = own ? o => o : MOVES[this.wish.move]
    const loud = !!who.ear?.on          // whoever hears the scene gets a film that can be heard
    this.roll.disabled = true; const film = await recorder({ width: w, height: h, rate, sound: loud, stream: loud ? streamed() : null }).catch(() => null); this.roll.disabled = false
    if (!film) { this.say('This browser cannot make films. A newer one can.'); return }
    if (lit && film.live) { film.cancel(); this.say('This browser films only what happens on the screen, and true light takes longer. A newer one can wait.'); return }
    if (own) { this.mode_('turn'); who.clock = 3 - 1 / rate }
    Object.assign(film, { w, h, rate, move, lit, own: !!own, began: performance.now(), until: own ? own.state.seconds : move ? this.wish.seconds : 180, from: this.mode === 'turn' ? { ...this.stage.orbit } : this.mode === 'follow' ? { ...this.rig } : { turn: 0, tilt: 0, zoom: 1, at: { ...this.at } } })
    film.tape = loud && film.heard && !film.live ? taped(who.ear) : null; this.film = film; this.owed = 0; this.roll.textContent = 'Stop'; this.roll.classList.add('on'); this.clock.hidden = false; this.unfold(false); this.el.classList.add('films'); this.say('')
    if (this.paused && !move) this.pause(false)
  }
  // One picture of the film. The world goes on by exactly one step. So the film runs smoothly, also if this computer needs longer to draw a step than the film to show it.
  async shoot(real) {
    const f = this.film, dt = 1 / f.rate
    this.owed += real; if (!f.live && !f.move && this.owed < dt) return; this.owed = Math.min(this.owed - dt, dt)
    this.busy = true
    try {
      if (f.move) {
        const u = Math.min(1, f.seconds / f.until), o = f.move(f.from, u)
        if (this.mode === 'turn') Object.assign(this.stage.orbit, o); else if (this.mode === 'follow') Object.assign(this.rig, o)
        else { const { at } = f.from, go = (1 - o.zoom) * 9, up = o.tilt > 0 ? o.tilt * 6 : 0; this.lift = up; Object.assign(this.at, { turn: at.turn + o.turn, x: at.x + Math.sin(at.turn) * go, z: at.z + Math.cos(at.turn) * go, ...this.mode === 'fly' ? { y: at.y + up } : {} }) }          // on foot: look around, go ahead, go back, or be lifted up
      }
      const step = f.live ? Math.min(.05, real) : dt
      this.move(step); this.stage.done = -1e9; forced.size = [f.w, f.h]
      const passes = f.own ? step : this.paused ? 0 : step * PACES[this.wish.pace]
      if (!f.lit) this.actor.step(passes); else if (await this.expose(f, passes) === null) return
      await f.add(this.canvas); if (f.tape) f.hear(...f.tape.more(step))
      const s = f.seconds, more = (performance.now() - f.began) / 1000 * (f.until - s) / s; this.clock.textContent = `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}${f.move ? ` of 0:${String(f.until).padStart(2, '0')}` : ''}${f.lit && f.move && s < f.until ? `, ready in ${more < 100 ? Math.ceil(more) + ' s' : Math.ceil(more / 60) + ' min'}` : ''}`
      if (s >= f.until && this.film === f) await this.cut()
    } finally { this.busy = false }
  }
  // One picture in true light. The world goes on by one step, and then it waits until all paths are followed. The first picture decides how bright all others are.
  async expose(f, dt) {
    const { who } = this.actor, { exposed } = await import('./lightbox.js'); who.silently(dt)
    const gain = await exposed(this.stage, this.canvas, { ...who.exposed, paths: +this.wish.paths, gain: f.gain ?? 0 }, f.w, f.h, () => this.film === f); f.gain ??= gain; return gain
  }
  async cut() {
    const f = this.film; if (!f) return
    f.tape?.end(); this.film = null; forced.size = null; this.roll.textContent = 'Record'; this.roll.classList.remove('on'); this.clock.hidden = true; this.el.classList.remove('films'); Stage.forget(f.w, f.h, this.canvas)
    if (f.move) { if (this.mode === 'turn') Object.assign(this.stage.orbit, f.from); else if (this.mode === 'follow') Object.assign(this.rig, f.from); else Object.assign(this.at, f.from.at); this.lift = 0 }
    if (f.lit) this.actor.who.follow(true)          // the world has moved, so its light is another
    this.actor.touch(); if (!f.seconds) { f.cancel(); this.say('That was too short: there is no picture in it.'); return }
    try { const { blob, kind, seconds, heard = f.heard } = await f.end(); this.put({ kind, blob, w: f.w, h: f.h, seconds, heard }) } catch (e) { this.fault(e) }
  }
  fault(e) { const f = this.film; f?.tape?.end(); this.film = null; forced.size = null; try { f?.cancel() } catch {} this.roll.textContent = 'Record'; this.roll.classList.remove('on'); this.clock.hidden = true; this.el.classList.remove('films'); this.say(`The film did not work out: ${e.message}`) }

  // ---------------------------------------------------------------- what was made

  put(item) {
    const d = new Date(), two = v => String(v).padStart(2, '0'), url = URL.createObjectURL(item.blob), film = item.kind !== 'png'
    Object.assign(item, { url, file: `${this.actor.name}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}.${item.kind}` })
    const face = film ? el('video', { src: url, muted: '', loop: '', playsinline: '', preload: 'metadata' }) : el('img', { src: url, alt: '' }), says = el('span', { role: 'status' }, film ? `${item.seconds.toFixed(1)} s${item.heard ? ', with sound' : ''}, ${size(item.blob.size)}` : `${item.w} × ${item.h}`)
    if (film) face.muted = true
    const save = el('button', { type: 'button', class: 'push', onclick: () => this.save(item) }, 'Save'), drop = el('button', { type: 'button', class: 'push', 'aria-label': `Throw ${film ? 'this clip' : 'this picture'} away`, onclick: () => { URL.revokeObjectURL(url); this.items = this.items.filter(i => i !== item); item.el.remove() } }, '×')
    item.says = text => { says.textContent = text }
    item.el = el('figure', {}, el('button', { type: 'button', class: 'face', 'aria-label': film ? 'Look at this clip' : 'Look at this picture', onclick: () => this.view(item) }, face), el('figcaption', {}, says, save, drop))
    if (film) { item.el.addEventListener('pointerenter', () => face.play().catch(() => {})); item.el.addEventListener('pointerleave', () => face.pause()) }
    this.items.push(item); this.tray.prepend(item.el); this.el.classList.add('has')
  }
  // The page may offer a file, and the reader decides. Where it may not even do that, the picture is shown so large that the browser's own menu can save it.
  async save(item) {
    const door = await Promise.race([downloads(), new Promise(r => setTimeout(r, 2500, null))])
    if (door) {
      try { await door.save({ filename: item.file, data: item.blob }); item.says('Saved.') } catch (e) {
        if (e.code === 'declined') item.says('Not saved.'); else if (e.code === 'rate_limited') item.says('One moment, then try again.'); else if (e.code === 'too_large') item.says('Too large for this app. Choose a smaller size.'); else this.view(item, true)
      }
    } else if (window.top === window) { el('a', { href: item.url, download: item.file }).click(); item.says('Saved.') } else this.view(item, true)
  }
  view(item, how = false) {
    const film = item.kind !== 'png', close = () => { box.remove(); this.hold() }
    const box = el('div', { class: 'viewer', onclick: e => { if (e.target === box) close() } }, film ? el('video', { src: item.url, controls: '', loop: '', autoplay: '', playsinline: '' }) : el('img', { src: item.url, alt: 'The picture that you have taken' }),
      el('p', {}, how ? `This page may not put a file on your disk by itself. ${matchMedia('(pointer: coarse)').matches ? 'Press the' : 'Click the'} ${film ? 'film' : 'picture'} ${matchMedia('(pointer: coarse)').matches ? 'and hold it' : 'with the right button of the mouse'}, and choose “Save”.` : `${item.file}, ${item.w} × ${item.h}, ${size(item.blob.size)}`, ' ', ...how ? [] : [el('button', { type: 'button', class: 'push', onclick: () => { close(); this.save(item) } }, 'Save'), ' '], this.shut = el('button', { type: 'button', class: 'push', onclick: close }, 'Back')))
    this.house.append(box); this.shut.focus()
  }

  // ---------------------------------------------------------------- hands

  listen() {
    this.ends = new AbortController(); const { signal } = this.ends, box = this.house, on = (target, name, act, more = {}) => target.addEventListener(name, act, { signal, ...more })
    const writes = e => e.target.closest?.('[contenteditable], input, select, textarea')
    on(this.el, 'keydown', e => {
      if (e.key === 'Escape') { if (writes(e) && !e.target.matches('select, input')) return; e.stopPropagation(); const v = this.house.querySelector('.viewer'); if (v) v.remove(); else if (!this.sheet.hidden) this.unfold(false); else if (performance.now() - (this.freed ?? -1e9) > 400) this.film ? this.cut() : this.leave(); return }
      if (e.ctrlKey || e.metaKey || e.altKey || writes(e) || e.target.closest?.('button') && (e.key === ' ' || e.key === 'Enter')) return
      const act = { ' ': () => this.pause(!this.paused), l: () => { if (this.mode === 'walk' && this.stage.source.walk) this.lead_(!this.led_) }, p: () => this.picture(), r: () => this.film ? this.cut() : this.record(), f: () => this.fill(), h: () => this.el.classList.toggle('bare'), n: () => { if (this.mode === 'follow') this.follow((this.creatures.indexOf(this.led) + 1) % this.creatures.length) }, 1: () => this.mode_('turn'), 2: () => this.mode_('walk'), 3: () => this.mode_('fly'), 4: () => this.creatures.length && this.mode_('follow') }[e.key.toLowerCase()]
      if (act && !e.repeat) { e.preventDefault(); act(); return }
      if (this.mode === 'walk' || this.mode === 'fly') { if (/^(Key[WASDQE]|Arrow\w+|Shift\w+)$/.test(e.code)) { e.preventDefault(); e.stopPropagation(); this.held.add(e.code) } }
    }, { capture: true })
    on(window, 'keyup', e => this.held.delete(e.code)); on(window, 'blur', () => this.held.clear())
    on(document, 'pointerlockchange', () => { if (!document.pointerLockElement) this.freed = performance.now() })
    // On foot and in the air, dragging looks around. Behind a creature it goes around it. While the scene is only turned, it hears everything itself.
    const fingers = new Map(); let drag = null, wide = 0
    const mine = e => e.target === this.canvas && !e.target.closest('.viewer')
    const look = (dx, dy, k) => {
      if (this.mode === 'follow') { this.rig.turn -= dx * .006; this.rig.tilt = clamp(this.rig.tilt + dy * .005, -.2, 1.4) } else { this.turned = performance.now(); const slow = k * (this.fine ?? 1) * (this.wish.swift ?? 1); this.at.turn += dx * slow; this.at.tilt = clamp(this.at.tilt + dy * slow, -1.5, 1.5) }
      this.actor.touch()
    }
    on(box, 'pointerdown', e => {
      if (!mine(e)) return
      fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) { const [a, b] = [...fingers.values()]; wide = Math.hypot(a[0] - b[0], a[1] - b[1]) }
      if (this.mode === 'turn') { if (fingers.size > 1) e.stopPropagation(); return }
      e.stopPropagation(); if (e.button) return; this.canvas.setPointerCapture(e.pointerId); this.hold(); drag = { x: e.clientX, y: e.clientY, far: 0, id: e.pointerId }
    }, { capture: true })
    on(box, 'pointermove', e => {
      if (document.pointerLockElement === this.canvas) { e.stopPropagation(); look(-e.movementX, -e.movementY, .0022); return }
      if (fingers.has(e.pointerId)) {
        fingers.set(e.pointerId, [e.clientX, e.clientY])
        if (fingers.size === 2) { e.stopPropagation(); const [a, b] = [...fingers.values()], now = Math.hypot(a[0] - b[0], a[1] - b[1]); this.zoom(wide / Math.max(20, now)); wide = now; return }
      }
      if (this.mode === 'turn' || this.ring.contains(e.target)) return          // the ring for the thumb hears its own finger. Once it was kept here, and on a phone nobody could push the ring, and nobody walked
      e.stopPropagation(); if (!drag || drag.id !== e.pointerId) return
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.far += Math.hypot(dx, dy); look(dx, dy, .0042)
    }, { capture: true })
    const up = e => {
      fingers.delete(e.pointerId); if (this.mode === 'turn') return
      if (mine(e)) e.stopPropagation(); if (!drag || drag.id !== e.pointerId) return
      const click = drag.far < 5 && e.type === 'pointerup'; drag = null
      if (click && this.mode === 'follow') this.actor.click?.(e)
      else if (click && e.pointerType === 'mouse' && document.pointerLockElement !== this.canvas) { try { this.canvas.requestPointerLock()?.catch?.(() => {}) } catch {} }
    }
    on(box, 'pointerup', up, { capture: true }); on(box, 'pointercancel', up, { capture: true })
    on(box, 'wheel', e => { if (!mine(e)) return; e.preventDefault(); e.stopPropagation(); this.zoom(Math.exp(clamp(e.deltaY, -120, 120) * .0016)) }, { capture: true, passive: false })
    // The ring for the thumb.
    const lean = e => { const b = this.ring.getBoundingClientRect(), r = b.width / 2; let x = (e.clientX - b.left - r) / r, y = (e.clientY - b.top - r) / r; const long = Math.hypot(x, y); if (long > 1) { x /= long; y /= long } this.stick = [x, y]; this.ring.firstChild.style.transform = `translate(${x * r * .55}px,${y * r * .55}px)` }
    on(this.ring, 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.ring.setPointerCapture(e.pointerId); lean(e) }); on(this.ring, 'pointermove', e => { if (this.stick) lean(e) })
    for (const n of ['pointerup', 'pointercancel']) on(this.ring, n, () => { this.stick = null; this.ring.firstChild.style.transform = '' })
  }
  // Closer or farther away. On foot, the lens does it.
  zoom(k) {
    if (this.mode === 'turn') this.stage.orbit.zoom = clamp(this.stage.orbit.zoom * k, .2, 2.4); else if (this.mode === 'follow') this.rig.zoom = clamp(this.rig.zoom * k, .3, 4); else this.wish.lens = clamp(this.wish.lens * k, 15, 100)
    this.actor.touch()
  }
}
const size = n => n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.round(n / 1000) + ' KB'
// The page asks once whether it may offer files. Outside of Claude, and for guests, the answer is null.
let door = null
export const downloads = () => door ??= (async () => { try { return await window.claude?.use?.('downloads') ?? null } catch { return null } })()
