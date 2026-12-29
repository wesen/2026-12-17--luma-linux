// The walk of the game view. It is a visit like the one in the large view (theater.js), and what one can do there, one can do here: walk, fly, follow somebody, take pictures and films.
// What is new: the visitor goes wherever feet can go, he finds things, somebody shows him the way if he likes, and nothing stands on the screen for longer than it is needed.
import * as T from '../vendor/three.module.min.js'
import { compile, reader, shortWay, walk as visit } from './reverie.js'
import { Stage } from './stage.js'
import { partAndPlace } from './judge.js'
import { sessionFor } from './tables.js'
import { Listening } from './listen.js'
import { Visit, actorOf } from './theater.js'
import { el, icon, calm, pixels, tempo, perform } from './lab.js'
import { Glance, owners, SKY } from './glance.js'
import { pageOf, offPage, KNOWN, opening, signOf, markOf, shapeOf, thingOf, clockOf } from './logbook.js'
import { Feet, Net, solids, waysOver, handholds, wayOut } from './feet.js'
import { again } from './school.js'
import { Been } from './been.js'
import { Guide } from './guide.js'
import { Gifts, furnished, drawingOf } from './gifts.js'
import { offersOf } from './found.js'
import { breathOf } from './breath.js'
import { Pointing } from './pointing.js'
import { Behind, CutIn, Words } from './seenheard.js'
import { shows } from './wake.js'
import { Fright } from './fright.js'
import { sheetOf } from './drawnmap.js'
import { atlas } from './atlas.js'
import { planOn } from './plandraw.js'
import { darkened, HandLamp, SHIFT, shiftLine, until } from './shift.js'
import { settings, applied } from './settings.js'
import { INK, PAPER, RED } from './inkpen.js'
import { Cues } from './cues.js'
import { shelf } from './shelf.js'
import { Parting, isOn } from './parting.js'
import { carried } from './ride.js'
import { nightName } from './nights.js'
import { COVER, END, LABELS, JOURNAL, PLAN } from './underwords.js'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const share = (rate, dt) => 1 - Math.exp(-rate * dt), DEGREE = Math.PI / 180

// ---------------------------------------------------------------- a world that is not part of a page

// What the large view wants to know about a scene: a canvas in a view, a stage, a graph and a session, and how to make the next picture.
export class Host {
  constructor() {
    this.id = 'world'; this.canvas = el('canvas', { role: 'img', 'aria-label': 'What you see while you walk' }); this.view = el('div', { class: 'view drawn' }, this.canvas)
    this.pointer = { at: { x: 999, y: 0, z: 999 }, on: false }; this.clock = 3; this.ear = new Listening(this)
  }
  // Make a world that has been prepared (world.prepare), step by step. tell hears what is ready: 'plants' and 'animals'. In between, the page draws what it has been told.
  async make(world, tell = () => {}) {
    const rest = () => new Promise(done => { let once = () => { once = () => {}; done() }; requestAnimationFrame(() => setTimeout(() => once())); setTimeout(() => once(), 120) }), t0 = performance.now(), built = {}; let since = t0; const lap = name => { built[name] = performance.now() - since; since = performance.now(); performance.mark?.(`nine ${name}`) }          // the marks are for whoever measures (test/)
    // The scene is put together in steps, and after 25 milliseconds of them the page gets a turn.
    const slowly = async work => { for (let from = performance.now();;) { const step = work.next(); if (step.done) return step.value; if (performance.now() - from > 25) { await new Promise(done => setTimeout(done)); from = performance.now() } } }
    await rest(); const [part, where_] = furnished(world, await slowly(world.sceneSlowly())), where = darkened(world, where_), shown = this.shown = partAndPlace(part, where), s = where.state, w = shown.where.state; lap('program')
    const graph = compile(shown.part, { seed: w.seed, ground: w.ground ?? w.base, habitat: w.habitat, first: w.budget ? 120 : Infinity }); lap('copies'); tell('plants'); await rest()
    this.stage?.dispose(); this.stage = new Stage(shown.where); this.stage.patient = true; this.graph = graph; this.world = world; this.clock = world.clock ?? 3; lap('ground'); this.stage.show(graph); lap('surfaces'); await rest()
    const programs = this.stage.compiled(); await this.begin(rest); lap('steps'); await programs; await this.stage.compiled(); lap('programs')          // the card makes its programs while the animals get their bodies. Then the crowds are there, and it makes theirs. The door opens when both are done
    const [w_, h_] = pixels({ width: innerWidth, height: innerHeight }, tempo.quality); try { this.stage.tick(this.clock, 0, this.pointer); built.missing = await this.stage.ready(this.canvas, w_, h_, rest) } catch (e) { console.warn('programs:', e.message) } lap('first'); tell('animals'); this.built = { ...built, all: performance.now() - t0 }; await rest()
    return this
  }
  // The first second of life goes by before anybody comes, in small steps with pauses. In these steps most of the animals get their bodies.
  async begin(rest) {
    const s = this.stage.settings; this.session?.stop?.()
    this.session = this.stage.session = sessionFor(this.shown, this.graph, { height: reader(s.ground ?? s.base ?? 0), land: s.ground ?? s.base ?? 0, water: s.water ?? -Infinity, onChange: () => { this.stage.show(this.graph); this.stale = true } })
    let since = performance.now(); for (let k = 0; k < 24 && this.session?.agents.length; k++) { this.session.warm(.05); if (performance.now() - since > 24) { await rest(); since = performance.now() } } this.ear.begin()
  }
  heard(on) { this.onHeard?.(on) }
  restart() {}
  // One step of the world, and its picture. The clock of the picture and that of those who live there are the same one, also on a slow computer.
  advance(dt) {
    if (!this.stage || !this.graph) return false
    const box = this.view.getBoundingClientRect(); if (!box.width) return false
    const [w, h] = pixels(box, tempo.quality); Stage.fine = .3 + .7 * tempo.quality; dt = Math.min(dt, .05);          // a slow computer draws fewer pixels, fewer triangles, and leaves out what costs most (gloom.js, tell)
    this.clock += dt; this.world.clock = this.clock; this.stage.tick(this.clock, dt, this.pointer); this.between?.(dt); const drawn = this.stage.draw(this.canvas, w, h) !== false; if (drawn) this.stale = false; this.ear.step(dt); return drawn
  }
  dispose() { this.ear.stop(); this.session?.stop?.(); this.stage?.dispose(); this.stage = this.graph = this.session = null; this.canvas.width = this.canvas.height = 1 }
}

// ---------------------------------------------------------------- the map as a sheet of paper

// Does the page lie in a frame of another one? Then the address that a visitor sees is not its own.
const framed = () => { try { return window.top !== window } catch { return true } }
// The letters and the signs on a map have the sizes that the style sheet gives them.
export const FONT = () => `400 ${innerWidth <= 700 ? 13 : clamp(innerWidth * .0135, 15, 21)}px Cut, serif`, SIGN = () => innerWidth <= 700 ? 21 : clamp(innerWidth * .024, 24, 36)
// The drawing of the atlas, and over it whatever belongs to the reader: signs, footsteps, and an arrow for himself. Places are given in meters.
export class MapSheet {
  constructor(label) { this.canvas = el('canvas', { role: 'img', 'aria-label': label }); this.ink = el('canvas', { class: 'x-ink', 'aria-hidden': 'true' }); this.marks = el('div', { class: 'x-marks' }); this.el = el('div', { class: 'x-map' }, this.canvas, this.ink, this.marks) }
  draw(world, { quick = false } = {}) { this.world = world; const k = Math.min(devicePixelRatio || 1, 2), side = Math.round(clamp((this.el.clientWidth || 600) * k, 200, 1400)); if (this.canvas.width !== side) this.canvas.width = this.canvas.height = side; planOn(this.canvas, world, { quick }) }
  // Where the names of the regions stand: as near as possible to the middle of their region, but not on a sign, and not on another name.
  spread(regions, wonders, font, sign) {
    const W = this.el.clientWidth || 600, g = this.canvas.getContext('2d'), size = parseFloat(font.match(/([\d.]+)px/)[1]), full = wonders.map(w => { const [u, v] = this.at(w.at); return [u * W - sign / 2 - 2, v * W - .78 * sign - 2, u * W + sign / 2 + 2, v * W + .22 * sign + 2] }), out = new Map(); g.save(); g.font = font
    for (const r of regions) {
      const w = g.measureText(r.title).width + 14, h = size * 1.25,
        [u, v] = this.at(r.at); let best = null
      for (let dy = -7; dy <= 7; dy++) for (let dx = -4; dx <= 4; dx++) { const x = clamp(u * W + dx * w / 5, w / 2 + 6, W - w / 2 - 6), y = clamp(v * W + dy * size * .8, h, W - h), b = [x - w / 2, y - h / 2, x + w / 2, y + h / 2], over = full.reduce((s, f) => s + Math.max(0, Math.min(b[2], f[2]) - Math.max(b[0], f[0])) * Math.max(0, Math.min(b[3], f[3]) - Math.max(b[1], f[1])), 0), cost = over * 4 + Math.hypot(x - u * W, 1.4 * (y - v * W)); if (!best || cost < best.cost) best = { cost, b, x, y } }
      full.push(best.b); out.set(r.key, [best.x / W, best.y / W])
    } g.restore(); return out
  }
  set(node, [u, v]) { node.style.left = `${(100 * u).toFixed(2)}%`; node.style.top = `${(100 * v).toFixed(2)}%`; return node }
  at(p) { return sheetOf(this.world).at(p) }
  place(e) { const b = this.canvas.getBoundingClientRect(); return sheetOf(this.world).from([(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]) }
  put(node, at) { return this.set(node, this.at(at)) }
  // Where one has been, as a row of small prints that get paler with the time, and where one stands and looks. been: the pieces of trails and hidden ways that he has walked (been.js). Nobody else has drawn them.
  trail(steps, me, been = null) {
    const c = this.ink, k = Math.min(devicePixelRatio || 1, 2), W = this.el.clientWidth; if (!W) return; if (c.width !== Math.round(W * k)) c.width = c.height = Math.round(W * k)
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, W); g.lineCap = 'round'; g.lineJoin = 'round'
    if (been) for (const { way } of been.ways.values()) { if (way.kind !== 'trail' && way.kind !== 'hidden') continue; for (const [from, to] of been.stretches(way.key)) for (const [wide, color, dash] of [[4.6, PAPER, null], [1.7, INK, way.kind === 'trail' ? [3.4, 3.2] : [.3, 3.4]]]) { g.setLineDash(dash ?? []); g.lineWidth = way.kind === 'hidden' && dash ? 2 : wide; g.strokeStyle = color; g.beginPath(); for (let i = from; i <= to; i++) { const [u, v] = this.at([way.points[i][0], way.points[i][2]]); i === from ? g.moveTo(u * W, v * W) : g.lineTo(u * W, v * W) } g.stroke() } } g.setLineDash([])
    const { reach, turn } = sheetOf(this.world), apart = 9 / W * 2 * reach; let last = null; const prints = steps.filter(p => { if (last && Math.hypot(last[0] - p[0], last[1] - p[1]) < apart) return false; last = p; return true })
    prints.forEach(([x, z], i) => { const [u, v] = this.at([x, z]), n = this.at(prints[i + 1] ?? prints[i - 1] ?? [x, z + 1]), a = Math.atan2(n[1] - v, n[0] - u), s = i % 2 ? 2.3 : -2.3, old = (prints.length - i) / 260; g.globalAlpha = .28 + .72 * Math.exp(-old * old); g.beginPath(); g.ellipse(u * W - s * Math.sin(a), v * W + s * Math.cos(a), 3, 1.7, a, 0, 7); g.lineWidth = 2; g.strokeStyle = PAPER; g.stroke(); g.fillStyle = RED; g.fill() }); g.globalAlpha = 1
    // The trees that somebody has planted.
    for (const [, x, z] of this.world.options?.trees ?? []) { const [u, v] = this.at([x, z]), X = u * W, Y = v * W; for (const [w, c] of [[4.500, PAPER], [1.600, INK]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(X, Y); g.lineTo(X, Y - 6); g.stroke(); g.beginPath(); g.arc(X, Y - 9.500, 4.200, 0, 7); g.stroke() } g.fillStyle = '#5aa469'; g.fill() }
    if (me) { const [u, v] = this.at(me.at); g.save(); g.translate(u * W, v * W); g.rotate(Math.PI - me.turn + turn * DEGREE); g.beginPath(); g.moveTo(0, -12); g.lineTo(8, 9); g.lineTo(0, 4.5); g.lineTo(-8, 9); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = PAPER; g.stroke(); g.fillStyle = RED; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); g.restore() }
  }
}

// ---------------------------------------------------------------- lights that fly ahead

// #region lights
// A few lights that know the way. They keep some meters ahead, wait when nobody comes, and when they have arrived they circle around the place and go out.
const LIGHTS = 9, TAILS = 7
class Lights {
  constructor(stage) {
    const n = LIGHTS * TAILS, g = new T.BufferGeometry(); g.setAttribute('position', this.spots = new T.BufferAttribute(new Float32Array(3 * n), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('much', this.much = new T.BufferAttribute(new Float32Array(n), 1).setUsage(T.DynamicDrawUsage))
    const { motes } = stage, m = new T.Points(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: motes.material.uniforms, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'in float much;out float k;uniform float pixel;void main(){k=much;vec4 q=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(pixel*(.09+.2*much)/-q.z,2.,64.)*step(.01,much);}',
      fragmentShader: 'precision highp float;layout(location=0) out vec4 outColor;layout(location=1) out vec4 outShape;layout(location=2) out vec4 outHint;in float k;void main(){float r=length(gl_PointCoord-.5)*2.,a=smoothstep(1.,.0,r);outColor=vec4(mix(vec3(1.,.5,.12),vec3(1.,.9,.55),smoothstep(.6,.1,r))*(a*a*1.3+step(r,.3)*.9)*k,a*k);outShape=outHint=vec4(0.);}' }))
    Object.assign(m, { frustumCulled: false, renderOrder: 6, onBeforeRender: motes.onBeforeRender, onAfterRender: motes.onAfterRender }); this.stage = stage; this.mesh = m; stage.scene.add(m); this.old = Array.from({ length: LIGHTS }, () => []); this.clock = 0; this.bright = 0
  }
  // goal: { at, near } and way: points [x, y, z] to it. Without a goal they go out.
  follow(way, goal) { const long = [0]; way.forEach((p, i) => { if (i) long.push(long[i - 1] + Math.hypot(p[0] - way[i - 1][0], p[2] - way[i - 1][2])) }); Object.assign(this, { way, long, goal, lead: 2, ends: null }) }
  spot(far) { const { way, long } = this; let i = 1; while (i < long.length - 1 && long[i] < far) i++; const k = clamp((far - long[i - 1]) / (long[i] - long[i - 1] || 1)); return [0, 1, 2].map(q => mix(way[i - 1][q], way[i][q], k)) }
  step(dt, [x, y, z]) {
    this.clock += dt; const t = this.clock; if (this.goal) {
      let best = 0, least = Infinity; for (let s = 0; s <= this.long.at(-1); s += 1) { const [a, c, b] = this.spot(s), d = Math.hypot(a - x, b - z) + .7 * Math.abs(c + 1.6 - y); if (d < least) { least = d; best = s } } const full = this.long.at(-1), want = Math.min(full, best + 7.5); this.lead += clamp(want - this.lead, -6 * dt, 7 * dt)
      const here = Math.hypot(this.goal.at[0] - x, this.goal.at[1] - z) < this.goal.near; if (here && !this.ends) this.ends = t + 5; this.bright += ((this.ends && t > this.ends ? 0 : 1) - this.bright) * share(1.4, dt); if (this.ends && this.bright < .02) this.goal = null
    } else this.bright += (0 - this.bright) * share(1.4, dt)
    this.mesh.visible = this.bright > .01; if (!this.mesh.visible || !this.way) return
    const [cx, floor, cz] = this.spot(this.lead), around = this.ends || this.lead > this.long.at(-1) - 2 ? 3.4 : 1.1, P = this.spots.array, M = this.much.array
    for (let i = 0; i < LIGHTS; i++) {
      const a = t * (.9 + .13 * i) + i * 2.4, r = around * (.5 + .5 * Math.sin(t * .7 + i * 1.7)), p = [cx + r * Math.cos(a), floor + 1.5 + .16 * i * .5 + .5 * Math.sin(t * 1.3 + i * 2.1) + (around > 2 ? 1.2 : 0), cz + r * Math.sin(a)], old = this.old[i]; const q = old[0] ? old[0].map((v, k) => v + (p[k] - v) * share(3.2, dt)) : p; old.unshift(q); if (old.length > 3 * TAILS) old.pop()
      for (let k = 0; k < TAILS; k++) { const o = old[Math.min(old.length - 1, 3 * k)], n = i * TAILS + k; P[3 * n] = o[0]; P[3 * n + 1] = o[1]; P[3 * n + 2] = o[2]; M[n] = this.bright * (k ? .42 * (1 - k / TAILS) ** 1.5 : .75 + .25 * Math.sin(t * 4 + i * 2)) }
    }
    this.spots.needsUpdate = this.much.needsUpdate = true
  }
  end() { this.stage.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose() }
}
// #endregion

// The journal keeps its pictures longer than a walk lasts, so what saves them may not hold on to the walk. says: where the answer is written.
const saverOf = ({ blob, file, url }) => says => Visit.prototype.save.call({ view: () => says('Use the right button of the mouse') }, { blob, file, url, says })
// What happens on a button does not reach the picture below it.
const keepsIt = e => e.stopPropagation()

// ---------------------------------------------------------------- the walk

// A lamp, somebody who goes ahead, a book and an eye are always there. Everything else is behind one button.
const FIRST = 5, TOOLS = { lamp: ['Lantern', 'F', 'M7 2h4M9 2v3M5.500 5h7l1.500 8H4zM6 16h6M9 13v3'], lead: ['Lead me', 'T', 'M3 16c0-5 9-3 9-8M12 8l-3.4 1.4M12 8l1.6 3.2M12 3.5a1.6 1.6 0 1 0 .01 0'], journal: ['Register', 'J', 'M4 2h10v14H4zM7 2v14M9.5 6h2.5M9.5 9h2.5'], shot: ['Picture', 'P', 'M1.500 9C4 5.200 6.500 3.500 9 3.500S14 5.200 16.500 9C14 12.800 11.500 14.500 9 14.500S4 12.800 1.500 9zM9 6.400a2.600 2.600 0 1 0 .01 0'], more: ['More', '', 'M4 9h.01M9 9h.01M14 9h.01'], map: ['Map', 'M', 'M2 4l5-2 4 2 5-2v12l-5 2-4-2-5 2zM7 2v12M11 4v12'], sit: ['Sit down', 'X', 'M2 12h14M4 12v4M14 12v4M6 9h6M9 3.5a1.8 1.8 0 1 0 .01 0'], camera: ['Camera', 'C', 'M1 5h4l1.500-2h5L13 5h4v10H1zM9 7a3 3 0 1 0 .01 0'], set: ['Settings', '', 'M2 5h14M2 9h14M2 13h14M6 3.4v3.2M12 7.4v3.2M8 11.4v3.2'], sound: ['Sound', '', 'M2 7v4h3l4 3V4L5 7zM12 6.5c1.4 1.4 1.4 3.6 0 5M14 4.5c2.6 2.6 2.6 6.4 0 9'], desk: ['Leave', 'Esc', 'M8 4L3 9l5 5M3 9h13'] }

export class Wander extends Visit {
  constructor(host, desk) { host.desk_ = desk; super(actorOf(host)); this.wish.speed = 2.4; this.paused = false;          // whoever wants less motion gets a lamp that does not swing, and not a world that stands still
    this.first = new Promise(done => { this.begun = done }); this.trouble = new Promise((_, no) => { this.breaks = no }); this.trouble.catch(() => {}); this.wrote = performance.now() + 1e6 }
  get street() { return this.explore.el }
  get world() { return this.actor.who.world }
  get explore() { return this.actor.who.desk_ }
  get height() { const s = this.stage.settings; return reader(s.ground ?? s.base ?? 0) }

  // ---------------------------------------------------------------- the house

  // The house of the large view, with all of its buttons in a bar that is folded away, and over the picture what a walk needs.
  build() {
    super.build(); const { explore } = this; this.el.classList.add('x-walk'); this.el.setAttribute('aria-label', 'A walk'); this.quiet.forEach(k => { k.inert = false }); this.quiet = []          // the page behind it rests already
    const tool = key => { const [name, letter, path] = TOOLS[key]; return el('button', { type: 'button', class: `x-tool x-tool-${key}`, title: letter ? `${name} (${letter})` : name, onclick: () => { this.use(key); if (key !== 'journal') this.hold() } }, icon(path), el('span', {}, name)) }
    this.tools = Object.fromEntries(Object.keys(TOOLS).map(k => [k, tool(k)])); for (const k of ['map', 'journal', 'lead', 'sit', 'sound', 'more', 'camera', 'set']) this.tools[k].setAttribute('aria-pressed', 'false'); this.tools.lamp.setAttribute('aria-pressed', 'true'); Object.values(this.tools).forEach((b, i) => b.classList.toggle('second', i >= FIRST))
    this.belt = el('div', { class: 'x-belt', role: 'toolbar', 'aria-label': 'What you can do here' }, ...Object.values(this.tools))
    // A finger that stays on the lamp asks the lights for a way.
    const holds = b => { let wait = null; const off = () => { clearTimeout(wait); wait = null }; b.addEventListener('pointerdown', () => { wait = setTimeout(() => { wait = null; this.asked_ = performance.now(); this.show_() }, 650) }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, off); b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('click', e => { if (performance.now() - (this.asked_ ?? -1e9) < 900) { e.stopImmediatePropagation(); this.asked_ = null } }, { capture: true }) }
    this.compass = el('canvas', { class: 'x-compass', role: 'img', 'aria-label': 'Compass' }); this.over = el('canvas', { class: 'x-over', 'aria-hidden': 'true' }); this.veil = el('canvas', { class: 'x-veil', 'aria-hidden': 'true' })
    this.title = el('div', { class: 'x-title', role: 'status' }); this.news = el('div', { class: 'x-news', role: 'log', 'aria-live': 'polite' }); this.hint = el('p', { class: 'x-hint', role: 'status' }); this.passing = true; this.lamp = new HandLamp(this); this.cues = new Cues(this)
    // The name of a place stands above the small messages, however high they are.
    this.sized = new ResizeObserver(() => this.el.style.setProperty('--news', `${Math.round(this.news.offsetHeight)}px`)); this.sized.observe(this.news)
    this.shift = el('canvas', { class: 'x-shift', role: 'img', 'aria-label': 'The hour' }); this.lampkey = el('button', { type: 'button', class: 'u-lamp', 'aria-pressed': 'true', 'aria-label': 'Lamp', onclick: () => this.light_() }, icon('M7 2h4M9 2v3M5.500 5h7l1.500 8H4zM6 16h6M9 13v3')); this.lampkey.addEventListener('pointerdown', e => e.stopPropagation()); holds(this.lampkey); holds(this.tools.lamp)
    this.sheetmap = new MapSheet('The map of this night, with your footsteps'); this.mapping = el('section', { class: 'x-folded', role: 'dialog', 'aria-label': 'Map', hidden: '' }, el('div', { class: 'x-sheet' }, this.sheetmap.el, el('button', { type: 'button', class: 'x-shut', 'aria-label': 'Fold the map', onclick: () => this.use('map') }, icon('M4 4l10 10M14 4L4 14'))), el('p', { class: 'x-legend' }))
    this.book = explore.book; Object.assign(this.book, { go: w => this.goTo(w), close: () => this.use('journal'), map: () => this.journalMap() }); this.book.saves = (item, says) => Visit.prototype.save.call({ view: () => says('Use the right button of the mouse') }, { ...item, says }); this.book.begin(this.world); this.book.place = explore.place
    this.glance = new Glance(undefined, undefined, this.canvas); this.point = new Glance(3, 3, this.canvas); this.rocks = solids(this.world.grown?.layers ?? [], this.world.trunks); this.net = new Net(this.world, this.height, this.rocks); this.been = new Been(this.world, this.net, explore.place); this.book.been = this.been; this.gifts = new Gifts(this); this.pointing = new Pointing(this); this.heard_ = new Words(this); this.cuts = new CutIn(this); this.behind = new Behind(this); this.fright = new Fright(this); this.book.forgot = () => this.tools_(); this.firsts = new Map(); this.heard = null; this.actor.who.onHeard = on => this.tools.sound.setAttribute('aria-pressed', on)
    this.press_ = settings(this); applied(this); this.deed = el('button', { type: 'button', class: 'x-deed', hidden: '', onclick: () => { this.act_(); this.hold() } }); this.hud = el('div', { class: 'x-hud' }, this.shift, this.lampkey, this.cues.el, this.compass, this.title, this.news, this.hint, this.deed, this.press_, this.belt); this.house.append(this.over, this.veil, this.cuts.el, this.behind.el, this.hud, this.mapping, this.gifts.el, this.book.el)
    const press = this.leap = el('button', { type: 'button', class: 'x-leap', 'aria-label': 'Jump' }, icon('M9 15V4M4 9l5-5 5 5')); press.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); press.setPointerCapture(e.pointerId); this.held.add('Space'); this.jump() }); for (const n of ['pointerup', 'pointercancel']) press.addEventListener(n, () => this.held.delete('Space'))
    this.pocket = el('div', { class: 'x-pocket', role: 'group', 'aria-label': 'What you have found' }); this.hud.append(this.leap, this.pocket); this.tools_()
    for (const n of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'click', 'dblclick']) for (const p of [this.belt, this.press_, this.mapping, this.deed, this.pocket]) p.addEventListener(n, keepsIt, { passive: true })
    this.modes.turn.hidden = this.shot.hidden = true; if (this.horn) this.horn.hidden = true; this.stirred = performance.now()
  }
  sets(on) { this.press_.hidden = !on; if (on) { this.press_.words(); this.frees() } this.tools.set.setAttribute('aria-pressed', on) }
  // The hand lamp, on and off.
  light_(on = !this.lamp.on) { this.cues.lit(this.lamp.on); this.lamp.toggle(on); for (const b of [this.lampkey, this.tools.lamp]) b.setAttribute('aria-pressed', on) }
  wordless(on = !this.el.classList.contains('x-wordless')) { clearTimeout(this.hides); if (!on) { this.el.classList.remove('x-wordless'); return } this.say(LABELS.hidden[+matchMedia('(pointer: coarse)').matches], 2.4); this.hides = setTimeout(() => this.el.classList.add('x-wordless'), 2700) }
  // The things that one can use have a button each, for whoever has no keys.
  tools_() { this.pocket.replaceChildren(...this.gifts.tools().map(({ key, letter, words, act, on }) => el('button', { type: 'button', class: 'x-use', title: `${words} (${letter})`, 'aria-label': words, ...on !== undefined && { 'aria-pressed': on }, onclick: () => { act(); this.hold() } }, drawingOf(key)))) }
  // Words of the large view come here, too. They stand below, in one line, and go.
  say(text, seconds = 6) { if (!this.hint) return; this.hint.textContent = text; this.hint.classList.toggle('on', !!text); clearTimeout(this.hush); this.hush = setTimeout(() => this.hint.classList.remove('on'), seconds * 1000) }
  welcome() {
    this.welcomed = this.world.now.met = true; isOn(this.world.seed ?? 7);    this.wrote = performance.now() + 4500; const { world } = this, r = world.regions.find(q => q.key === world.region(this.at.x, this.at.z)); this.region = r?.key ?? null; if (r) this.announce(r.title, opening(r.says), 'x-large', this.nth(r))
    this.cues.begin()
  }
  use(key) {
    const act = { lamp: () => this.light_(), map: () => this.unfoldMap(this.mapping.hidden), journal: () => this.openBook(this.book.el.hidden), light: () => this.show_(), lead: () => this.lead_(!this.led_), sit: () => this.sit(!this.sits), shot: () => this.picture(), sound: () => { const { ear } = this.actor.who; ear.on ? ear.stop() : ear.start() }, more: () => { const on = !this.el.classList.contains('x-more'); this.el.classList.toggle('x-more', on); this.tools.more.setAttribute('aria-pressed', on) }, set: () => this.sets(this.press_.hidden), camera: () => { const on = !this.el.classList.contains('x-camera'); this.el.classList.toggle('x-camera', on); this.tools.camera.setAttribute('aria-pressed', on); this.fit() }, desk: () => this.leave() }[key]; this.stir(); act?.()
  }
  // While the mouse is caught or somebody walks with the keys, no button can be needed, so none is there. now: something has to be seen all the same, such as a picture that has just been taken.
  stir(now = false) { if (!now && document.pointerLockElement) { this.el.classList.add('x-idle'); return } this.stirred = performance.now(); this.el.classList.remove('x-idle') }
  // A large quiet name, as at the beginning of a chapter.
  // Somebody has found a place that nobody sees from a way. Everything else on the screen goes away for some seconds, and only its name is there.
  quiet_(name) { this.title.className = 'x-title'; void this.title.offsetWidth; this.title.replaceChildren(el('h2', {}, name)); this.title.className = 'x-title on x-hushed'; this.el.classList.add('x-calm'); clearTimeout(this.unname); this.unname = setTimeout(() => { this.title.className = 'x-title'; this.el.classList.remove('x-calm') }, 7200); this.wrote = performance.now() + 4000 }
  // over: a small line above it, such as the number of a district.
  announce(name, words, kind = '', over = null) { this.noted = performance.now(); this.wrote = Math.max(this.wrote ?? 0, performance.now() + 1800); if (this.el.classList.contains('x-calm')) { clearTimeout(this.later_); this.later_ = setTimeout(() => this.world && this.announce(name, words, kind, over), 7400); return } this.title.className = 'x-title'; void this.title.offsetWidth; this.title.replaceChildren(...over ? [el('small', {}, over)] : [], el('h2', {}, name), el('p', {}, words)); this.title.className = `x-title on ${kind}`; clearTimeout(this.unname); this.unname = setTimeout(() => { this.title.className = 'x-title' }, 6600) }
  // Above the name of a place stands the number of the night.
  nth() { return `${COVER.floor} ${this.world.seed ?? 1}` }
  // sign: a black shape as a path, or a drawing.
  // of: the thing that it is about, { at, r }, or a function that says where it is now. Then a line runs from the message to it (pointing.js).
  line(sign, title, words, of = null) { const p = el('p', {}, typeof sign === 'string' ? shapeOf(sign, {}, true) : sign ?? '', el('span', {}, el('b', {}, title), words)); this.news.append(p); while (this.news.children.length > 3) this.news.firstChild.remove(); setTimeout(() => { p.classList.add('gone'); setTimeout(() => p.remove(), 900) }, Math.max(5200, 2600 + 55 * p.textContent.length)); if (of) this.pointing.at(p, of) }          // a long sentence stays until one has read it

  // ---------------------------------------------------------------- paper

  // A caught mouse has no arrow, and its clicks go to the picture. So whoever opens a paper gets his mouse back.
  frees() { if (document.pointerLockElement) document.exitPointerLock() }
  unfoldMap(on) {
    if (on) { this.fold(); this.frees() } this.mapping.hidden = !on; this.tools.map.setAttribute('aria-pressed', on); if (!on) { this.hold(); return }
    const { world, sheetmap: m, book } = this; m.draw(world); this.sign(m); m.trail(this.been.steps, { at: [this.at.x, this.at.z], turn: this.at.turn }, this.been); const n = world.wonders.filter(w => book.has('wonders', w.key)).length
    this.mapping.querySelector('.x-legend').replaceChildren(el('b', {}, PLAN.title(world.seed ?? 7)), ' ', PLAN.says, n ? ' A click on a sign takes you back there.' : ''); this.mapping.querySelector('.x-shut').focus({ preventScroll: true })
  }
  sign(m) {
    const { world, book } = this, found = world.wonders.filter(w => book.has('wonders', w.key)), names = m.spread(world.regions, [...found, { at: [this.at.x, this.at.z] }], FONT(), 1.3 * SIGN()); m.marks.replaceChildren(...world.regions.map(r => m.set(el('span', { class: 'x-region' }, el('i', {}, String(world.regions.indexOf(r) + 1).padStart(2, '0')), r.title), names.get(r.key))), ...found.map(w => m.put(el('button', { type: 'button', class: 'x-sign', 'aria-label': `Go back to ${w.title}`, title: w.title, onclick: () => this.goTo(w) }, shapeOf(markOf(w))), w.at)), ...[...world.finds ?? [], ...(world.hideouts ?? []).filter(q => q.key === 'lastcarrier')].filter(f => book.has('finds', f.key)).map(f => m.put(el('span', { class: 'x-spot', title: offPage(f.key)?.title ?? '' }, shapeOf(signOf(`find ${f.key}`) ?? signOf(f.key), {}, true)), f.at)))
  }
  // The places that have a name since somebody read what has been left there. Two that lie close together would stand on each other, so only one of them gets it, and none that lies under a sign.
  journalMap() { const m = new MapSheet('Where you have been'); requestAnimationFrame(() => { m.draw(this.world); this.sign(m); m.trail(this.been.steps, { at: [this.at.x, this.at.z], turn: this.at.turn }, this.been) }); return m.el }
  openBook(on) { if (on) { this.fold(); this.frees() } this.book.show(on); this.el.classList.toggle('x-reads', on); this.tools.journal.setAttribute('aria-pressed', on); if (!on) this.hold() }
  // Put all papers away. Gives whether there was one.
  fold() { let any = false; if (this.parts) { this.parts.end(); this.parts = null; this.el.classList.remove('x-parts'); any = true } if (!this.mapping.hidden) { this.unfoldMap(false); any = true } if (!this.book.el.hidden) { this.openBook(false); any = true } if (this.press_?.hidden === false) { this.sets(false); any = true } return any }
  get papers() { return !this.mapping.hidden || !this.book.el.hidden || !!this.parts }
  // Stand where somebody has been before, and look at it.
  goTo(w) { this.fold(); this.lead_(false); this.sit(false); const { from, look } = w.look; this.blend(); Object.assign(this.at, { x: from[0], z: from[2], y: from[1], turn: Math.atan2(look[0] - from[0], look[2] - from[2]), tilt: Math.atan2(look[1] - from[1], Math.hypot(look[0] - from[0], look[2] - from[2])) }); this.way = { x: 0, y: 0, z: 0 }; this.actor.touch() }
  // The old picture stays for a moment and fades, so that the new one does not jump at anybody.
  blend(seconds = .9) { const c = this.veil, from = this.canvas; if (!from.width || calm) return; c.width = from.width; c.height = from.height; c.getContext('2d').drawImage(from, 0, 0); c.style.transition = 'none'; c.style.opacity = 1; void c.offsetWidth; c.style.transition = `opacity ${seconds}s ease-in-out`; c.style.opacity = 0 }

  // Everybody who lives here and has a page: the copy, its name, and where it is.
  creatures_() { const { session, guest_ } = this; return [...session?.agents ?? []].flatMap(n => { if (!n.self || n === guest_ || n.self.at.y < -500) return []; const t = thingOf(n), page = t?.node === n && pageOf(t.name); return page?.group === 'lives' ? [{ n, name: t.name, title: page.title, at: [n.self.at.x, n.self.at.y, n.self.at.z] }] : [] }) }
  // Whom can one follow? The nearest one first, and those who sit still after those who are on their way.
  arrange() {
    const v = this.at ?? { x: 0, z: 0 }, near = this.creatures_().map(q => ({ ...q, far: Math.hypot(q.at[0] - v.x, q.at[2] - v.z), sits: Math.hypot(q.n.self.velocity?.x ?? 0, q.n.self.velocity?.z ?? 0) < .02 })).sort((a, b) => a.far + 25 * a.sits - b.far - 25 * b.sits).slice(0, 60)
    this.creatures = near.map(q => q.n); this.who.replaceChildren(...near.map((q, i) => el('option', { value: i }, `${q.title}, ${Math.round(q.far)} m`))); this.modes.follow.hidden = !near.length; this.alive = this.session
  }

  // ---------------------------------------------------------------- going

  mode_(name) {
    if (name === 'turn' && !this.at) name = 'walk'
    // Whoever arrives at the foot of a dune looks up along the way, or the first picture would be nothing but ground.
    // The first view of all has been composed: out of the lift, through the open gate (regions/landing.js). Whoever arrives stands where it was taken from, and looks where it looks.
    const { world } = this, first = world?.vistas?.find(v => v.key === 'arrival'); if (!this.at && first) { const { from: [x, , z], look: [a, b, c] } = first, y = (this.floor(x, z) ?? 0) + this.wish.high; this.at = { x, z, y, turn: Math.atan2(a - x, c - z), tilt: clamp(Math.atan2(b - y, Math.hypot(a - x, c - z)), -.12, .20) } }
    if (!this.at && world) { const { at: [x, z], turn } = world.start, a = turn * DEGREE, y = this.floor(x, z) ?? 0, rise = (this.floor(x + 10 * Math.sin(a), z + 10 * Math.cos(a)) ?? y) - y; this.at = { x, z, y: y + this.wish.high, turn: a, tilt: .03 + clamp(.8 * Math.atan2(rise, 10), 0, .23) } }
    const at = this.at && (name === 'walk' || name === 'fly') && this.mode !== 'follow' ? { ...this.at } : null; super.mode_(name); if (at) this.at = at; this.lead.hidden = true; if (this.hint) this.say('')
  }
  // The feet know how somebody goes over rough land (feet.js). Whoever has been put somewhere else, by a click or by a wing, begins to stand there anew.
  get feet() {
    const { at: v, stage } = this, s = stage.settings, F = this.feet_ ??= new Feet({ land: s.ground ?? s.base ?? 0, height: this.height, level: s.water, near: (x, z) => { const own = this.rocks(x, z), more = this.world.now.dark?.stands?.filter(q => Math.abs(q.x - x) < 3 && Math.abs(q.z - z) < 3); return more?.length ? [...own, ...more] : own }, holds: this.world.holds ?? handholds(this.world), holes: this.world.holes, roof: this.world.roofs, leads: waysOver(this.world), out: s.water === undefined || s.water === null ? null : wayOut(this.world, this.height, { level: s.water }), find: n => this.actor.who.graph?.find(n) })
    if (v && Math.hypot(v.x - F.x, v.z - F.z) > 1.5) F.put(v.x, v.z, v.y - this.wish.high); return F
  }
  floor(x, z, feet = 1e9) { return this.feet_ ? this.feet_.floor(x, z, feet) : Math.max(this.stage.footing(x, z, feet) ?? 0, (this.stage.settings.water ?? -1e9) - .95) }
  move(dt) {
    if (this.mode === 'turn' || this.mode === 'follow') return super.move(dt)
    if (this.shows) return this.slide(dt)
    const ride = carried(this.world, dt); if (ride) return this.rides(ride, dt)
    const { stage, wish, held, stick, world } = this, v = this.at, flies = this.mode === 'fly', on = (...keys) => +keys.some(k => held.has(k)), fast = on('ShiftLeft', 'ShiftRight') ? 2.3 : 1, F = this.feet
    v.turn += (on('ArrowLeft') - on('ArrowRight')) * 1.7 * dt
    let ahead = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown') + (stick ? -stick[1] : 0), side = on('KeyD') - on('KeyA') + (stick ? stick[0] : 0); const up = on('KeyE') - on('KeyQ'), long = Math.hypot(ahead, side); if (long > 1) { ahead /= long; side /= long }
    if (long > .1) { if (this.led_) this.lead_(false); if (this.sits) this.sit(false); this.moved = performance.now() }
    let y; if (this.led_) this.goAlong(dt); else {
      const pace = !flies && world.now?.dark?.parade?.keeps || wish.speed * fast * (flies ? 3 : 1), [dx, dz] = [Math.sin(v.turn), Math.cos(v.turn)], flat = flies ? Math.cos(v.tilt) : 1, want = { x: (dx * ahead * flat - dz * side) * pace, y: flies ? (Math.sin(v.tilt) * ahead + up) * pace : 0, z: (dz * ahead * flat + dx * side) * pace }
      for (const k in want) this.way[k] += (want[k] - this.way[k]) * share(k === 'y' ? 6 : F.air ? 1.6 : 9, dt); if (flies) { for (const k in want) v[k] += this.way[k] * dt } else {
        F.go(dt, this.way.x, this.way.z); v.x = F.x; v.z = F.z; const again_ = again(v.x, v.z, F.y); if (again_) { v.x += again_[0]; v.z += again_[1]; F.put(v.x, v.z, F.y + .1) }          // the corridor of the School comes back to where it began
      }
      const r = Math.hypot(v.x, v.z), most = world.reach * 1.02; if (r > most) { v.x *= most / r; v.z *= most / r }
    }
    y = flies ? F.floor(v.x, v.z, v.y) : F.y; this.low = (this.low ?? 0) + ((this.sits ? .75 : 0) - (this.low ?? 0)) * share(3, dt); const eyes = y + wish.high - Math.max(this.low, F.low) - F.dip
    if (flies) { v.y = clamp(v.y, y + .4, 130); F.put(v.x, v.z, v.y) } else v.y += (eyes - v.y) * share(F.air ? 45 : Math.abs(eyes - v.y) > 1.5 ? 5 : 13, dt)
    if (!flies && !F.air) this.actor.who.ear?.walked(v.x, y, v.z, stage.underfoot(v.x, v.z, y))
    // Everybody in the world sees the visitor where he is: he goes in the place of the traveler.
    const { session } = this, node = this.guest_ ??= this.actor.who.graph.find(stage.source.walker ?? 'traveler').find(n => n.self); if (session && node) { if (session.guest?.node !== node) session.guest = { node, at: null, heading: v.turn }; session.guest.at = flies ? null : { x: v.x, y, z: v.z }; session.guest.heading = v.turn }
    if (world.now) world.now.at = [v.x, v.z]; this.gifts.step(dt)
    if (!flies && !F.air) this.been.step(v.x, v.z)
    this.gaze({ from: [v.x, v.y, v.z], turn: v.turn, tilt: v.tilt, floor: y ?? 0 }); const now = [v.x, v.y, v.z, v.turn, v.tilt, wish.lens].map(q => q.toFixed(4)).join(), moved = now !== this.stood; this.stood = now; return moved || !!this.lights?.bright
  }
  // Whoever sits in the last train is carried by it (ride.js). He can look around, and that is all. When the last light is out, it is another night.
  rides({ eye: [x, y, z], turned, over }, dt) {
    const { world, held, session, wish } = this, v = this.at, on = k => +held.has(k), F = this.feet; if (turned) { v.turn += Math.PI; this.offer(null); this.lead_(false); this.sit(false); } this.el.classList.add('x-wordless'); v.turn += (on('ArrowLeft') - on('ArrowRight')) * 1.7 * dt
    Object.assign(v, { x, y, z }); Object.assign(F, { x, z, y: y - wish.high, air: false, rise: 0, dip: 0, low: 0 }); this.way = { x: 0, y: 0, z: 0 }; this.low = 0; if (world.now) world.now.at = [x, z]; if (session?.guest) Object.assign(session.guest, { at: { x, y: y - wish.high, z }, heading: v.turn })
    if (over && !this.ends_) { this.ends_ = true; setTimeout(() => { this.el.classList.remove('x-wordless'); this.explore.further() }) } this.gaze({ from: [x, y, z], turn: v.turn, tilt: v.tilt, floor: y - wish.high, under: true }); return true
  }
  gaze({ from, turn, tilt, floor, under = false }) { const d = [Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(turn) * Math.cos(tilt)], ahead = clamp(from[1] - floor, 2, 14) + 5; this.stage.eyes = { from, look: from.map((q, i) => q + d[i] * ahead), lens: this.wish.lens * (1 - .6 * this.close), exact: true, under } }
  // To look closely: as long as the right button is held, or two fingers lie on the glass. What the wheel has done stays until one walks on.
  close = 0; peers = false; pulled = 0
  zoom(k) { if (this.mode !== 'walk' && this.mode !== 'fly') return super.zoom(k); this.pulled = clamp(this.pulled + 1.3 * (1 - k)); this.drawn = performance.now(); this.actor.touch() }
  peer(dt) { if (this.moved > (this.drawn ?? 0) + 250 || this.fingers_ && !this.fingers_()) this.pulled = 0; const want = this.peers ? 1 : this.pulled; if (Math.abs(want - this.close) < .002) { this.close = want; return } this.close += (want - this.close) * share(want > this.close ? 6 : 8, dt); this.fine = 1 - .6 * this.close; this.actor.touch() }
  jump() { if (this.mode !== 'walk' || this.led_) return; if (this.sits) this.sit(false); this.feet.jump(); this.actor.touch() }

  // ---------------------------------------------------------------- being led, and sitting

  // Somebody goes ahead (guide.js): along other branches each time, now and then off the ring, and he stops where something can be seen. Whoever turns his head may do so, and whoever presses a key goes alone again.
  lead_(on) {
    if (!!this.led_ === !!on || !this.tools) return; if (on) { this.sit(false); if (this.mode !== 'walk') this.mode_('walk') } this.tools.lead.setAttribute('aria-pressed', !!on); this.actor.touch(); const { feet: F, world, been } = this; if (!on) { this.led_ = null; return }
    const guide = this.guide_ ??= new Guide(world, been), far = guide.begin([F.x, F.y, F.z]), to = guide.at; this.led_ = { guide, route: far > 2.5 ? this.net.way([F.x, F.y, F.z], to, { near: 1.4, high: 1.4 }) : null, k: 1, since: 0 }; this.say(LABELS.led[+matchMedia('(pointer: coarse)').matches], 5)
  }
  goAlong(dt) {
    const { at: v, led_: L, feet: F, wish } = this, free = performance.now() - (this.turned ?? -1e9) > 2600; if (this.paused) return
    // He is not on a way yet: over the land to the nearest one, on his own feet.
    if (L.route) { const p = L.route[L.k], d = Math.hypot(p[0] - F.x, p[2] - F.z); L.since += dt; if (d < .9 || L.since > 6) { L.k++; L.since = 0; if (L.k >= L.route.length) L.route = null } else { F.go(dt, (p[0] - F.x) / d * 2, (p[2] - F.z) / d * 2); v.x = F.x; v.z = F.z; if (free) v.turn += shortWay(Math.atan2(p[0] - F.x, p[2] - F.z) - v.turn) * share(1.2, dt) } return }
    const s = L.guide.step(dt, wish.speed / 2.4), [x, y, z] = s.at, k = share(8, dt); v.x += (x - v.x) * k; v.z += (z - v.z) * k; F.x = v.x; F.z = v.z; F.air = false; const f = F.floor(v.x, v.z, y + .3); F.y += ((Math.abs(f - y) > .7 ? y : f) - F.y) * share(12, dt)
    if (s.view) this.line(signOf(s.view.key), s.view.title, ''); if (L.guide.over) { this.lead_(false); return } if (!free) return
    const to = s.look ? [s.look[0], s.look[1] ?? this.height(s.look[0], s.look[2]) + 1.2, s.look[2]] : null, turn = to ? Math.atan2(to[0] - v.x, to[2] - v.z) : Math.atan2(s.ahead[0] - v.x, s.ahead[2] - v.z), rise = to ? Math.atan2(to[1] - v.y, Math.hypot(to[0] - v.x, to[2] - v.z)) : clamp(Math.atan2(s.ahead[1] - y, 5.5) * .6, -.4, .4) + .03
    v.turn += shortWay(turn - v.turn) * share(to ? 1.1 : .95, dt); v.tilt += (rise - v.tilt) * share(.9, dt)
  }
  sit(on) { if (!!this.sits === !!on) return; this.sits = on ? { since: performance.now() } : null; this.tools.sit.setAttribute('aria-pressed', !!on); if (on) { this.lead_(false); this.way = { x: 0, y: 0, z: 0 }; this.say(LABELS.sits[+matchMedia('(pointer: coarse)').matches], 5) } else if (this.shows) { this.blend(); this.shows = null; this.el.classList.remove('x-shows') } this.actor.touch() }
  // While somebody sits there, the picture goes from one view to the next, and in each of them it moves a little.
  slide(dt) {
    const S = this.shows, views = S.list; S.since += dt; if (S.since > 15) { this.blend(2.4); S.n = (S.n + 1) % views.length; S.since = 0; const w = views[S.n]; if (this.world.now) this.world.now.at = [w.from[0], w.from[2]] }
    const { from, look, lens } = views[S.n], k = calm ? 0 : (S.since / 15 - .5) * 1.6, d = [0, 1, 2].map(i => look[i] - from[i]), l = Math.hypot(...d) || 1, side = [-d[2] / l, 0, d[0] / l], s = S.n % 2 ? 1 : -1; this.stage.eyes = { from: from.map((q, i) => q + (d[i] / l * .9 + side[i] * s * .7) * k), look: look.map((q, i) => q + side[i] * s * .25 * k), lens: lens ?? 52, exact: true }; return !calm || S.since < dt * 2
  }

  // ---------------------------------------------------------------- somebody shows the way

  // Lights fly ahead to the nearest thing that is not in the journal: a wonder or a small place that no way leads to, and when all of them are known, a plant or an animal. They say nothing about places that nobody sees from a way.
  show_() {
    if (this.lights?.goal) { this.lights.goal = null; this.say(''); return }
    const { world, book, at: v, feet: F } = this, near = list => list.sort((a, b) => a.d - b.d), far = (x, z) => Math.hypot(x - v.x, z - v.z), { net } = this, here = [F.x, F.y, F.z]; let goal = null, way = null
    const open = [...world.wonders.filter(w => !book.has('wonders', w.key)).map(w => ({ at: w.at, y: w.y, near: w.near, stop: w.near * .8, high: Math.max(6, w.high * .6), d: far(...w.at) - w.near })), ...(world.finds ?? []).filter(f => !book.has('finds', f.key) && !offPage(f.key)?.hidden).map(f => ({ at: f.at, near: f.room + 2, stop: f.room + 1, high: 3, d: far(...f.at) }))]
    for (const q of near(open).slice(0, 6)) { goal = { at: q.at, near: q.near }; way = net.way(here, [q.at[0], q.y ?? this.height(...q.at), q.at[1]], { near: q.stop, high: q.high }); if (way) break }
    // Then whatever lives or grows here and has no page yet, the nearest first.
    if (!way) {
      const list = this.creatures_().filter(q => !book.has('things', q.name)).map(q => ({ at: q.at, d: far(q.at[0], q.at[2]) })); for (const l of world.grown?.layers ?? []) { const { name } = thingOf({ grown: true, name: l.name, kind: l.forms[0]?.name ?? l.name }); if (!pageOf(name) || book.has('things', name)) continue; let best = null, least = Infinity; for (let q = 0; q < l.rows.length; q += 10) { const d = far(l.rows[q], l.rows[q + 2]); if (d < least) { least = d; best = q } } if (best !== null) list.push({ at: [...l.rows.subarray(best, best + 3)], d: least }) }
      for (const { at: [x, y, z] } of near(list).slice(0, 6)) { goal = { at: [x, z], near: 6 }; way = net.way(here, [x, y, z], { near: 5 }); if (way) break }
    }
    if (!way) { this.say(goal ? LABELS.nowhere : LABELS.all, 6); return }
    this.lights ??= new Lights(this.stage); this.lights.follow(way, goal); this.say(LABELS.follow, 4)
  }

  // The same lights, to a place that somebody has asked for: [x, z] or [x, y, z].
  leadTo(at) {
    const [x, y, z] = at.length > 2 ? at : [at[0], null, at[1]], { feet: F, net } = this, floor = y ?? this.height(x, z); if (Math.hypot(x - F.x, z - F.z) < 7) { this.say(LABELS.there, 3); return true }
    let way = null; for (const [near, high] of [[4, 4], [9, 7], [18, 24]]) if (way = net.way([F.x, F.y, F.z], [x, floor, z], { near, high })) break; if (!way) { this.say(LABELS.nowhere, 5); return false }
    this.lights ??= new Lights(this.stage); this.lights.follow(way, { at: [x, z], near: 6 }); this.say(LABELS.follow, 4); return true
  }

  // ---------------------------------------------------------------- finding

  // Some times in a second: what does the picture show? A wonder is found by whoever comes near it, and everything else by whoever sees it large enough, twice in a row.
  notice(now) {
    if (!this.welcomed || this.world.now?.ride) return          // the gate is still shut, or he sits in the last train
    if (now - (this.met_ ?? -1e9) > 900) { this.met_ = now; for (const { name } of this.creatures_()) this.book.meets(name) }
    const { stage, world, book, at: v } = this, got = this.glance.answer; if (got) this.recognize(got)
    if (now - (this.looked ?? 0) > 420 && this.glance.ask(stage)) this.looked = now
    if (this.shows || this.mode === 'follow') return; this.halves(now); this.improves(now); this.wakes()
    // One name after the other: while the name of a district stands there, a large thing waits, and the other way round.
    const named = this.title.classList.contains('on'), key = world.region(v.x, v.z); if (key && key !== this.region && !named) { if (this.edge === key) { if (now - this.edged > 1600) { this.region = key; const r = world.regions.find(q => q.key === key); if (!(this.met ??= new Set()).has(key)) { this.met.add(key); this.announce(r.title, opening(r.says), 'x-land') } } } else { this.edge = key; this.edged = now } }
    if (!named) for (const w of world.wonders) if (!(w.key === 'train' && world.now.train?.here === false) && Math.hypot(w.at[0] - v.x, w.at[1] - v.z) < w.near && Math.abs((w.y ?? v.y) + w.high / 2 - v.y) < w.high / 2 + 14 && !book.has('wonders', w.key)) { const a = Math.atan2(w.at[0] - v.x, w.at[1] - v.z); if (Math.abs(shortWay(a - v.turn)) > 1.1 && Math.hypot(w.at[0] - v.x, w.at[1] - v.z) > 5) continue; const seen = this.asSeen(w); if (!seen && now - ((this.waited ??= new Map()).get(w.key) ?? this.waited.set(w.key, now).get(w.key)) < 9000 || !seen && Math.hypot(w.at[0] - v.x, w.at[1] - v.z) > Math.min(12, w.near)) continue; this.find(w); break }          // behind a wall it is not found yet. Whoever stays inside of it for a while has found it, too
    const { been, feet: F } = this; if (now - (this.paced ?? -1e9) > 180 && this.mode === 'walk' && !F.air) { this.paced = now; for (const k of been.visit(v.x, F.y, v.z)) this.learn(k); if (now - (this.saved ??= now) > 12000) { this.saved = now; been.store() } }
    // Small places that no way leads to. Whoever stands in front of one and looks at it has found it.
    for (const f of world.finds ?? []) { const d = Math.hypot(f.at[0] - v.x, f.at[1] - v.z); if (d > f.room + 2.4 || book.has('finds', f.key) || !offPage(f.key)) continue; if (d > 2 && Math.abs(shortWay(Math.atan2(f.at[0] - v.x, f.at[1] - v.z) - v.turn)) > 1) continue; if (d > 2 && !this.pointing.sees(this.ballAt(f), { hidden: false })) continue; this.meet(f); break }
    this.offer(this.mode === 'walk' ? this.gifts.look() ?? offersOf(world, [v.x, F.y, v.z]) ?? this.leads_on() : null)          // what one can do at a small place stands in its scene (found.js)
  }
  // From one night to the next. When the white morning is nearly over, the page says what people called this night afterwards, and for a minute one can stay for another one. And whoever comes back to the halt can show his ticket.
  leads_on() {
    const { world, at: v, hour } = this, n = world.seed ?? 1, train = world.wonders.find(w => w.key === 'train'), late = this.walked > 240 && hour > 12.2 && hour < SHIFT.from - .1
    if (late && !this.over_ && !this.title.classList.contains('on')) { this.over_ = true; this.announce(nightName(n), END.called, 'x-land', this.nth()) } if (!late) this.over_ = false; if (late) return { key: 'stay', words: END.down(n), act: () => { this.explore.further() } }
    if (!train) return null; const dx = v.x - train.at[0], dz = v.z - train.at[1], far = Math.hypot(dx, dz), t = (train.turn ?? 0) * DEGREE, along = Math.abs(dx * Math.cos(t) - dz * Math.sin(t)), aside = Math.abs(dx * Math.sin(t) + dz * Math.cos(t)); if (far > 40) this.gone_ = true
    return this.gone_ && world.now.train?.here !== false && along < 8.6 && aside < 5.6 && Math.abs(shortWay(Math.atan2(-dx, -dz) - v.turn)) < 1.3 ? { key: 'ticket', words: LABELS.do.ride, act: () => { this.leave() } } : null
  }
  // A thing that one can do here and nowhere else: one button, and the key E.
  offer(it) { if (it?.key === this.offered?.key) { this.offered = it; return } this.offered = it; this.deed.hidden = !it; if (it) { this.deed.replaceChildren(el('kbd', {}, 'E'), el('span', {}, it.words)); this.stir() } }
  act_() { const it = this.offered; if (!it) return false; this.offer(null); const told = it.act(); if (told?.text) this.line(null, told.title ?? '', told.text); if (told?.rule) this.book.rule?.(told.rule); return true }          // a deed can answer with something to read: { title, text, rule }
  // One knows a way from now on that is not on everybody's map.
  learn(key) { const w = this.world.ways.find(q => q.key === key); if (!w || w.kind === 'trodden' || w.kind === 'ride') return; const { gift } = w; this.saved = -1e9; if (this.learned) return; this.learned = true; this.line(signOf('behind'), w.title, w.kind === 'hidden' && gift ? `${gift[0].toUpperCase()}${gift.slice(1)}.` : LABELS.known) }          // said once. After that one finds them on the map
  // The same sentence is not written twice in one night: seven pages lie about, and all of them are pages.
  once(words) { const said = this.said ??= new Set(); if (!words || said.has(words)) return ''; said.add(words); return words }
  meet(f) {
    const page = offPage(f.key), ball = this.ballAt(f), by = this.by ?? (this.lamp.on ? 'lamp' : 'dark')
    this.book.add('finds', f.key, { region: f.region, hour: this.hour, at: f.at, shot: this.bestOf(f, by), by }); if (page.hidden) this.quiet_(page.title); else this.line(signOf(`find ${f.key}`) ?? signOf(f.key), page.title, this.once(opening(by === 'dark' && page.dark ? page.dark : page.lamp ?? page.says)), ball); this.wrote = performance.now() + 2500; if (f.from) return
    // Whoever has come quickly sees it before all of it is there. So a second picture is taken a little later, if he still stands there and has not touched his lamp.
    setTimeout(() => { if (this.world && this.mode === 'walk' && Math.hypot(f.at[0] - this.at.x, f.at[1] - this.at.z) < f.room + 6 && !this.shows && (this.by ?? by) === by) this.book.better('finds', f.key, by, this.snap(ball, 1.1)) }, 2600)
  }
  recognize(seen) {
    const { stage, book } = this, many = new Map(); seen.who.forEach((n, k) => { if (seen.far[k] < SKY) many.set(n, (many.get(n) ?? 0) + 1) }); const who = owners(stage, many.keys()), things = new Map()
    for (const [n, cells] of many) { const node = who.get(n), thing = node && thingOf(node.node ?? node); if (!thing) continue; const q = things.get(thing.node) ?? things.set(thing.node, { ...thing, cells: 0, numbers: [] }).get(thing.node); q.cells += cells; q.numbers.push(n) } this.sees = { seen, things, who }
    const now = performance.now(); if (!KNOWN.kinds || this.shows || now - (this.wrote ?? -1e9) < 5200) return
    let best = null; for (const q of things.values()) {
      const page = q.name !== 'landmark' && !q.title && !this.world.wonders.some(w => w.name === q.name || w.key === q.name) && pageOf(q.name), by = page && this.sideOf(q.node); if (!page || !by || q.name === 'traveler' && q.node === this.guest_ || by === 'dark' && q.node.grown && page.thing) continue; const had = page.key in book.things; if (had && !(page.dark && book.half('things', page.key, by))) continue
      if (q.cells < (page.group === 'lives' ? 7 : 14)) continue; const ball = this.ballOf(q.node), away = Math.hypot(ball.at[0] - this.at.x, ball.at[1] - this.at.y, ball.at[2] - this.at.z); if (away > 12 + 5 * ball.r) continue; const worth = q.cells * (page.group === 'lives' ? 5 : 1) * (had ? .3 : 1); if (!best || worth > best.worth) best = { ...q, page, worth, had, by }
    }
    if (!best) { this.nearly = null; return } if (this.nearly !== best.name) { this.nearly = best.name; return }
    this.wrote = now; this.nearly = null; this.record(best.page, () => this.snap(this.ballOf(best.node), 1.45, true), best.had, this.spotOf(best.numbers, seen), best.by)
  }
  // Is it a thing now, or somebody? Whoever lives here says it himself (state, from 0 to 1), and everything else follows the light. null: it is just changing. What only lies in the rows of the Dry River (grown) stays a thing, also without the lantern.
  sideOf(node) { const s = node?.self?.state; return typeof s !== 'number' ? this.by === 'pass' ? 'lamp' : this.by : s > .62 ? 'dark' : s < .12 ? 'lamp' : null }
  // Somebody wakes up. If it is not in the middle of the picture, the page may show it from near, in a panel that cuts in (seenheard.js).
  wakes() {
    const dark = this.world.now?.dark, { x, z } = this.at, all = this.states ??= new Map(); if (!dark) return; for (const { n } of this.creatures_()) { const s = n.self.state; if (typeof s !== 'number') continue; const was = all.get(n) ?? s; all.set(n, s); if (!(was < .45 && s >= .45) || Math.hypot(n.self.x - x, n.self.z - z) > 26) continue; const b = this.ballOf(n); if (this.pointing.sees({ at: b.at, r: b.r }, { least: 0 })) shows(dark, thingOf(n)?.name ?? n.name, b.at, { r: Math.min(b.r, .75) }) }
  }
  // By which light does one see now? null: the lamp has just been switched.
  get by() { const { dark } = this.lamp; if ((dark?.flare ?? 0) > .25) return 'pass'; return this.lamp.since < 1.4 ? null : this.lamp.on ? 'lamp' : 'dark' }
  // Everything has two halves, one by lamp and one in the dark. Whoever has found a thing and looks at it once more by the other light gets the other half of its picture, and of its page.
  halves(now) {
    const { by, world, book, at: v } = this; if (!by || by === 'pass' || now - (this.wrote ?? -1e9) < 2600 || now - (this.halved ?? -1e9) < 700) return; this.halved = now
    const seen = q => { const d = Math.hypot(q.at[0] - v.x, q.at[1] - v.z); return d < (q.near ?? q.room + 6) && (d < 4 || Math.abs(shortWay(Math.atan2(q.at[0] - v.x, q.at[1] - v.z) - v.turn)) < .6) }, tells = (kind, key, sign, title, words, shot, of) => { if (!shot) return; book.other(kind, key, shot, by); this.wrote = now; if (words = this.once(words)) this.line(sign, title, words, of) }
    const w = world.wonders.find(w => book.half('wonders', w.key, by) && seen(w)); if (w) { const at = this.asSeen(w); if (at) tells('wonders', w.key, markOf(w), w.title, by === 'dark' ? w.dark : null, this.best(w, by), this.outside(w) ? { at: at.at, r: Math.min(at.r, 4) } : null); return }
    const f = (world.finds ?? []).find(f => offPage(f.key)?.dark && book.half('finds', f.key, by) && seen(f)); if (f) tells('finds', f.key, signOf(`find ${f.key}`) ?? signOf(f.key), offPage(f.key).title, opening(offPage(f.key)[by]), this.bestOf(f, by), this.ballAt(f))
  }
  // The middle of a small place, and how large it is.
  ballAt(f) { const y = this.height(...f.at), high = Math.max(1, f.high ?? offPage(f.key)?.high ?? 1.6); return { at: [f.at[0], y + high * .5, f.at[1]], r: Math.max(high * .62, Math.min(3, f.room * .5)) } }
  // Something hidden has been found (gifts.js). Its picture is taken a moment later, when the visitor has looked around. The other half comes like all others.
  // Silence is part of it. Most pages are written without a word: of things that lie about nobody hears, of what grows once in two minutes, and of somebody once in forty seconds.
  mayTell(group) { const now = performance.now(), rest = { left: Infinity, grows: 120, lives: 40, marks: 60 }[group] ?? 60, may = now - (this.noted ?? -1e9) > 1000 * rest; if (may) this.noted = now; return may }
  // A page about a kind: for the first time, or its other half. picture: () => what one sees of it at this moment. of: where it is. If he has turned away in the meantime, the page is written without a word.
  record(page, picture, half, of = null, by = this.by ?? (this.lamp.on ? 'lamp' : 'dark')) {
    const { book } = this, shot = picture(), text = by === 'dark' && page.dark ? page.dark : page.lamp; if (!shot) return; if (half) book.other('things', page.key, shot, by); else book.add('things', page.key, { region: this.region, hour: this.hour, at: [this.at.x, this.at.z], shot, by })
    if (this.mayTell(page.group) && (!of || this.pointing.sees(typeof of === 'function' ? of() ?? { at: [0, -1e4, 0] } : of, { hidden: false }))) this.line(page.sign ?? '', by === 'lamp' && page.thing || page.title, opening(text), of)
  }
  // A landmark is entered without its sentence. Its name stands small beside the picture, and only if nothing has been written for a minute: whoever stands before it shall look at it, and not read.
  find(w) {
    const seen = this.asSeen(w), by = this.by ?? (this.lamp.on ? 'lamp' : 'dark'); this.book.add('wonders', w.key, { region: w.region, hour: this.hour, at: w.at, shot: this.best(w, by), by }); this.wrote = performance.now() + 2500
    if (w.title !== this.world.regions.find(r => r.key === w.region)?.title && this.mayTell('marks')) this.line(markOf(w), w.title, '', seen && this.outside(w) ? { at: seen.at, r: Math.min(seen.r, 4) } : null)
  }
  // Whoever stands in a large thing, as in the lift, needs nobody to point at it.
  outside(w) { return Math.hypot(w.at[0] - this.at.x, w.at[1] - this.at.z) > 6 }
  // Which copy is this wonder? The one with its name that stands nearest to where the atlas has put it.
  nodeOf(w) { let best = null; for (const n of this.actor.who.graph.find(w.name)) { const d = Math.hypot(n.matrix[12] - w.at[0], n.matrix[14] - w.at[1]); if (!best || d < best.d) best = { n, d } } return best && best.d < 12 ? best.n : null }
  // Where a large thing stands in the picture that one sees at this moment: a ball around the part of it that is visible, for snap(). The last glance knows in which cells it is, and how far away. null: nothing of it can be seen, or only a corner.
  asSeen(w) {
    const { seen, things } = this.sees ?? {}; if (!seen || performance.now() - seen.at > 1600) return null; const own = this.nodeOf(w), q = [...things.values()].find(t => t.node === own || t.name === w.name || t.title === w.title); return !q || q.cells < .02 * seen.who.length ? null : this.spotOf(q.numbers, seen)
  }
  // The same for any thing: numbers are those of its copies in the glance (glance.js).
  spotOf(numbers, seen) {
    const mine = new Set(numbers), { wide, high, view: { from, m, p } } = seen, far = [], box = [Infinity, Infinity, -Infinity, -Infinity]; for (let k = 0; k < seen.who.length; k++) if (mine.has(seen.who[k])) { const i = k % wide, j = (k - i) / wide; far.push(seen.far[k]); box[0] = Math.min(box[0], i); box[1] = Math.min(box[1], j); box[2] = Math.max(box[2], i + 1); box[3] = Math.max(box[3], j + 1) }
    const at = far.sort((a, b) => a - b)[far.length >> 1], x = ((box[0] + box[2]) / wide - 1) / p[0], y = (1 - (box[1] + box[3]) / high) / p[5], half = Math.max((box[3] - box[1]) / high / p[5], .75 * (box[2] - box[0]) / wide / p[0]), l = Math.hypot(x, y, 1), dir = [0, 1, 2].map(k => (m[4 * k] * x + m[4 * k + 1] * y - m[4 * k + 2]) / l); return { at: dir.map((d, k) => from[k] + at * d), r: Math.max(.4, at * half / l), cut: box[0] < 1 || box[1] < 1 || box[2] > wide - 1 || box[3] > high - 1 }
  }
  // The ball around a thing with everything on it: its middle, and how large it is. Some hundred corners of its surfaces are enough.
  ballOf(node) {
    if (node.grown) { const { matrix: m, high, low, wide } = node; return { at: [m[12], m[13] + (high + low) / 2, m[14]], r: Math.max(.08, Math.max(high - low, 1.6 * wide) / 2), low: [m[12] - wide, m[13] + low, m[14] - wide], high: [m[12] + wide, m[13] + high, m[14] + wide] } }
    const pieces = []; visit(node, n => { if (n.shape && n.paint.marks !== 'beam') pieces.push(n) }); const each = Math.max(3, Math.floor(400 / Math.max(1, pieces.length))), low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity], skip = Math.max(1, Math.floor(pieces.length / 130))
    for (let q = 0; q < pieces.length; q += skip) { const { matrix: m, shape } = pieces[q], p = shape.mesh().position, n = p.length / 3, step = Math.max(1, Math.floor(n / each)); for (let i = 0; i < n; i += step) { const x = p[3 * i], y = p[3 * i + 1], z = p[3 * i + 2]; for (let k = 0; k < 3; k++) { const v = m[k] * x + m[k + 4] * y + m[k + 8] * z + m[k + 12]; if (v < low[k]) low[k] = v; if (v > high[k]) high[k] = v } } }
    if (!(high[0] >= low[0])) { const m = node.matrix; return { at: [m[12], m[13] + .5, m[14]], r: .8 } } return { at: low.map((v, k) => (v + high[k]) / 2), r: Math.max(.08, Math.max(high[1] - low[1], .8 * Math.hypot(high[0] - low[0], high[2] - low[2])) / 2), low, high }
  }
  // #region pictures
  // A picture for the journal is a shot, { url, mark }, or null if there is nothing to be seen. mark, from 0 to 1, says how good it is: how many tones it has, how little of it is one flat surface, how many edges there are, and whether something glows in a color. A better one takes the place of a worse one.
  photo({ from, look, lens }) {
    try {
      const { stage } = this, c = this.album ??= el('canvas'), [W, H] = shelf.works ? [704, 528] : [528, 396]; stage.still(c, W, H, { from, look, lens }); Stage.forget(W, H, this.canvas); this.actor.touch(); const mark = this.mark_(c); if (!mark) return null
      const url = c.toDataURL('image/webp', .78); return { url: url.startsWith('data:image/webp') ? url : c.toDataURL('image/jpeg', .8), mark }          // Safari writes no WebP
    } catch (e) { console.error(e); return null }
  }
  mark_(c) {
    const W = 48, H = 36, n = W * H, s = this.speck ??= Object.assign(el('canvas'), { width: W, height: H }), g = s.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0, W, H); const { data } = g.getImageData(0, 0, W, H), v = new Float32Array(n), tones = new Float32Array(12); let sum = 0, squares = 0, edges = 0, glows = 0
    for (let i = 0; i < n; i++) { const r = data[4 * i], q = data[4 * i + 1], b = data[4 * i + 2], a = v[i] = Math.max(r, q, b); sum += a; squares += a * a; tones[Math.min(11, a * 12 >> 8)]++; if (a - Math.min(r, q, b) > 60) glows++ } if (Math.sqrt(squares / n - (sum / n) ** 2) < 5) return 0          // a wall right before the camera
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) { const k = y * W + x; if (Math.abs(v[k] - v[k + 1]) + Math.abs(v[k] - v[k + W]) > 14) edges++ } let mixed = 0, flat = 0; for (let i = 0; i < 12; i++) { const t = tones[i] / n; if (t) mixed -= t * Math.log(t) / Math.log(12); if (i < 11) flat = Math.max(flat, (tones[i] + tones[i + 1]) / n) }
    return clamp(.45 * clamp(mixed / .7) + .3 * clamp((1 - flat) / .7) + .25 * clamp(edges / n / .45) + .12 * clamp(glows / n / .08), .01)
  }
  // A shot of a ball around something. room: how much air there is around it. near: the camera goes nearer, along the line on which one has seen it, until it fills the picture. from_: another place for the camera.
  snap(b, room = 1.5, near = false, from_ = null) {
    const { at: v } = this, eye = from_ ?? [v.x, v.y, v.z], d = b.at.map((q, k) => eye[k] - q), far = Math.max(.6, Math.hypot(...d)), want = Math.max(.7, b.r * room / Math.tan(17 * DEGREE)); let from = eye; if (near && far > want) { from = b.at.map((q, k) => q + d[k] / far * want); from[1] = Math.max(from[1] + .12 * want, this.height(from[0], from[2]) + .3) }
    const gone = Math.max(.5, Math.hypot(...b.at.map((q, k) => q - from[k]))); return this.photo({ from, look: b.at, lens: clamp(2 * Math.atan(b.r * room / gone) / DEGREE, 9, 70) })
  }
  // The gate opens when whatever stands close by has its form: the cage, the gate, the quay. Helpers make the nearest things first. Nobody waits longer for it than twenty seconds.
  async settled(r = 36, most = 20000) { const { x, z } = this.at, t0 = performance.now(); while (this.stage?.lateAt(x, z, r) && performance.now() - t0 < most) await new Promise(done => setTimeout(done, 150)) }
  // Of a large thing: from where one stands, if one sees all of it from there and is far enough away, and else from its own view, which somebody has composed. The black shape stands on its page until there is a good one.
  best(w, by) {
    if (this.stage.lateAt(w.at[0], w.at[1], Math.max(9, .5 * (w.high ?? 8)))) return null; const { at: v } = this, seen = Math.hypot(w.at[0] - v.x, w.at[1] - v.z) > 1.2 * (w.high ?? 8) ? this.asSeen(w) : null, mine = seen && !seen.cut ? this.snap(seen, 1.12) : null, { from, look, lens = 56 } = w.look ?? {}
    return this.good([mine, mine?.mark > .66 || !from ? null : this.photo({ from, look, lens })], by)
  }
  // Of a small place: from where one stands, or from the side from which one comes.
  bestOf(f, by) { if (this.stage.lateAt(f.at[0], f.at[1], f.room + 2)) return null; const ball = this.ballAt(f), mine = this.snap(ball, 1.1, false, f.from), [x, z] = f.front ?? []; return this.good([mine, mine?.mark > .62 || f.from || x === undefined ? null : this.snap(ball, 1.1, false, [x, this.height(x, z) + 1.6, z])], by) }
  // In the dark a picture has fewer tones, and is good all the same.
  good(shots, by) { const best = shots.filter(Boolean).sort((a, b) => b.mark - a.mark)[0]; return best && best.mark > (by === 'dark' ? .34 : .5) ? best : null }
  // A page about a large thing that has no picture yet, or a bad one, gets a better one when the visitor comes by once more and stands still. A few times, not for ever.
  improves(now) {
    const { by, world, book, at: v } = this; if (!by || now - (this.wrote ?? -1e9) < 1500 || now - (this.tried ?? -1e9) < 5000 || Math.hypot(this.way?.x ?? 0, this.way?.z ?? 0) > 2) return; const tries = this.tries ??= new Map()
    for (const w of world.wonders) { const e = book.side('wonders', w.key, by), n = tries.get(w.key) ?? 0; if (!e || (e.mark ?? 0) > .5 || n > 3 || this.stage.lateAt(w.at[0], w.at[1], Math.max(9, .5 * w.high)) || Math.hypot(w.at[0] - v.x, w.at[1] - v.z) > 1.6 * w.near + w.high) continue; tries.set(w.key, n + 1); this.tried = now; book.better('wonders', w.key, by, this.best(w, by)); return }
  }
  // #endregion
  put(item) {
    super.put(item); this.stir(true); const { book } = this; book.picture(item.url, { region: this.region, hour: this.hour, at: [this.at.x, this.at.z], film: item.kind !== 'png', save: saverOf(item) }); item.el.querySelector('figcaption .push:last-child').addEventListener('click', () => book.drop(item.url))
  }

  // ---------------------------------------------------------------- every picture

  get hour() { return this.world.now?.hour ?? 12 }
  // Go on, or back, in the shift: by hours.
  turnShift(by) { const { now } = this.world; if (now) { now.hour = ((this.hour + by) % 24 + 24) % 24; this.actor.touch() } }
  walked = 0          // so many seconds somebody was here
  // One picture can go wrong. After three in a row nobody will see this place any more, and whoever waits for it hears of it (explore.js).
  faults = 0
  drive(t) { try { this.picture_(t); this.faults = 0 } catch (e) { if (!this.faults++) console.error(e); if (this.faults === 3) this.breaks(e) } }
  picture_(t) {
    const before = this.last, dt = clamp((t - before) / 1000, 0, .1); if (this.welcomed && !this.parts) this.walked += dt; if (this.passing && this.world.now && !this.paused) { this.world.now.hour = (this.world.now.hour + dt / SHIFT.pace * (this.world.now.dark?.slow ?? 1)) % 24; this.actor.touch() }
    if (this.sits && !this.shows && performance.now() - this.sits.since > 11000 && !(this.world.finds ?? []).some(f => Math.hypot(f.at[0] - this.at.x, f.at[1] - this.at.z) < f.room + 7)) { const list = [...this.world.vistas ?? [], ...this.world.wonders.map(w => w.look)]; if (list.length) { this.blend(2.4); this.shows = { list, n: Math.floor(Math.random() * list.length), since: 0 }; this.el.classList.add('x-shows') } }
    if (this.lights) this.lights.step(dt, [this.at.x, this.at.y, this.at.z]); this.lamp.step(dt); this.cues.step(dt); this.peer(dt); const h = this.hour.toFixed(2); if (h !== this.lined) { this.lined = h; shiftLine(this.shift, this.hour, this.bright_); this.el.classList.toggle('x-passing', until(this.hour) < SHIFT.sings) }
    super.drive(t); if (this.film || !this.stage) return; if (this.drew) this.begun?.()
    const now = performance.now(); this.notice(now); if (now - this.stirred > 4200 && !this.papers && this.press_.hidden && !window.__steady) this.el.classList.add('x-idle')
    const bright = (this.lamp.dark?.flare ?? 0) > .45; if (bright !== this.bright_) { this.bright_ = bright; this.el.classList.toggle('x-bright', bright) }          // while the great lamp passes, letters are black
    this.draw(dt)
  }
  // Everything that is drawn over the picture: the compass, and what a lens shows.
  draw(dt) {
    const c = this.over, k = Math.min(devicePixelRatio || 1, 2), W = this.house.clientWidth, H = this.house.clientHeight, points = this.pointing.list.length > 0, heard = this.heard_.active; this.cuts.step(dt); this.behind.step(dt); this.fright.step(dt)
    if (points || heard || this.inked) { if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k) } const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round'; this.inked = points || heard; if (heard) this.heard_.draw(g, W, H); if (points) this.pointing.draw(g, W, H, dt) }
    this.needle()
  }
  // A strip of the horizon. North is where the map has its upper edge, and off is by how much the island has been turned against its map.
  needle() {
    const off = sheetOf(this.world).turn * DEGREE, c = this.compass, W = c.clientWidth, H = c.clientHeight, k = Math.min(devicePixelRatio || 1, 2), v = this.at, turn = this.shows ? 0 : v.turn, found = this.world.wonders.filter(w => this.book.has('wonders', w.key)), key = `${W} ${turn.toFixed(3)} ${v.x.toFixed(1)} ${v.z.toFixed(1)} ${found.length} ${this.lights?.goal ? this.lights.lead.toFixed(1) : ''}`; if (!W || key === this.pointed) return; this.pointed = key
    const to = ['north', 'northwest', 'west', 'southwest', 'south', 'southeast', 'east', 'northeast'][((Math.round((turn - off - Math.PI) / (Math.PI / 4)) % 8) + 8) % 8]; if (to !== this.facing_) { this.facing_ = to; c.setAttribute('aria-label', `Compass. You look ${to}.`) }
    if (c.width !== Math.round(W * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k) } const g = c.getContext('2d'), wide = 118 * DEGREE, at = a => W / 2 - shortWay(a - turn) / wide * W, fade = x => clamp(1 - Math.abs(x / W * 2 - 1) ** 3 * 1.05); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle'
    const base = H - 13, line = (x, y, X, Y, wide) => { for (const [w, c] of [[wide + 3, INK], [wide, PAPER]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke() } }
    for (let x = 0; x < W; x += 8) { g.globalAlpha = fade(x + 4); g.lineCap = 'butt'; g.fillStyle = INK; g.fillRect(x, base - 2.6, 8.5, 5.2); g.fillStyle = PAPER; g.fillRect(x, base - 1.1, 8.5, 2.2) } g.lineCap = 'round'
    for (let d = 0; d < 360; d += 15) { const x = at(Math.PI + off - d * DEGREE); if (x < 0 || x > W) continue; g.globalAlpha = fade(x); const name = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[d]; if (name) { g.beginPath(); g.arc(x, base, 9.5, 0, 7); g.fillStyle = d ? PAPER : RED; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); g.font = '700 13px Narrow, sans-serif'; g.fillStyle = d ? INK : PAPER; g.fillText(name, x, base + 1) } else line(x, base - (d % 45 ? 4 : 7), x, base + (d % 45 ? 4 : 7), 1.8) }
    for (const w of found) { const x = at(Math.atan2(w.at[0] - v.x, w.at[1] - v.z)), far = Math.hypot(w.at[0] - v.x, w.at[1] - v.z); if (x < 8 || x > W - 8) continue; const s = mix(27, 16, ease(10, this.world.reach * 1.3, far)); g.globalAlpha = fade(x); const p = (this.paths ??= {})[w.key] ??= new Path2D(markOf(w) ?? ''); g.save(); g.translate(x - s / 2, base - 11 - s); g.scale(s / 48, s / 48); g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = INK; g.stroke(p); g.fillStyle = PAPER; g.fill(p, 'evenodd'); g.restore() }
    if (this.lights?.goal) { const [a, , b] = this.lights.spot(this.lights.lead), x = clamp(at(Math.atan2(a - v.x, b - v.z)), 8, W - 8); g.globalAlpha = 1; g.beginPath(); g.arc(x, base, 5.5, 0, 7); g.fillStyle = '#ffc04a'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke() }
    g.globalAlpha = 1
  }

  // ---------------------------------------------------------------- hands

  listen() {
    // The right button looks closely. The second button of a mouse says itself only as a mouse, not as a pointer.
    const press = on => e => { if (e.button !== 2 || e.target !== this.canvas) { if (!on) this.peers = false; return } e.preventDefault(); this.peers = on; this.actor.touch() }; this.el.addEventListener('mousedown', press(true)); this.el.addEventListener('mouseup', press(false)); this.canvas.addEventListener('contextmenu', e => e.preventDefault())
    const down = new Set(); for (const [n, act] of [['pointerdown', 'add'], ['pointerup', 'delete'], ['pointercancel', 'delete']]) this.el.addEventListener(n, e => { if (e.pointerType === 'touch' && (act === 'delete' || e.target === this.canvas)) { down[act](e.pointerId); this.fingers_ = () => down.size > 1 } }, { capture: true })          // before the house hears it, because the house keeps it
    // Keys of the walk come first. What nobody takes here goes on to the large view.
    this.el.addEventListener('keydown', e => {
      const writes = e.target.closest?.('[contenteditable], input:not([type=range]):not([type=checkbox]), select, textarea'); if (!/^(Key[WASD]|Arrow|Shift|Space)/.test(e.code)) this.stir(); if (this.sits && !this.shows) this.sits.since = performance.now()
      if (e.key === 'Escape') { const inner = this.house.querySelector('.viewer') || !this.sheet.hidden || this.film; if (inner || writes) return; e.stopImmediatePropagation(); e.preventDefault(); if (performance.now() - (this.freed ?? -1e9) < 400) return; if (this.fold()) return; if (this.sits) { this.sit(false); return } this.leave(); return }
      if (e.ctrlKey || e.metaKey || e.altKey || writes || e.target.closest?.('button, a, [role=tabpanel]') && [' ', 'Enter'].includes(e.key)) return
      if (this.papers && /^(Arrow|Page|Home|End)/.test(e.key)) { e.stopImmediatePropagation(); return }
      if (!e.repeat && this.gifts.key(e.key.toLowerCase())) { e.preventDefault(); e.stopImmediatePropagation(); return }          // what one carries comes first: the comb has the key of the camera
      const key = e.key.toLowerCase(), act = { m: 'map', j: 'journal', l: 'light', g: 'light', t: 'lead', x: 'sit', p: 'shot', c: 'camera' }[key]
      if (act && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); this.use(act); return }
      // All words away, and back.
      if (key === 'h' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); this.wordless(); return }
      if (key === ',' || key === '.') { e.preventDefault(); e.stopImmediatePropagation(); this.turnShift(key === '.' ? .25 : -.25); return }
      if (key === 'e' && !e.repeat && this.offered) { e.preventDefault(); e.stopImmediatePropagation(); this.act_(); return }
      if (key === ' ' && (this.mode === 'walk' || this.led_)) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) { this.held.add('Space'); this.jump() } return }
      if (key === 'f' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); this.light_(); return }
      if (key === 'k' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); this.pause(!this.paused); return }
      if (key === 'h' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); this.el.classList.toggle('bare'); return }
      if ('1n'.includes(key) && this.mode !== 'follow') { e.stopImmediatePropagation(); return }
    }, { capture: true })
    super.listen(); const { signal } = this.ends, wake = () => this.stir(); for (const n of ['pointermove', 'pointerdown', 'focusin']) this.el.addEventListener(n, e => { if (!document.pointerLockElement) wake(); if (n === 'pointermove') this.aim = document.pointerLockElement ? null : [e.clientX, e.clientY]; if (n === 'pointerdown' && this.shows) this.sit(false) }, { signal, capture: true })
    document.addEventListener('pointerlockchange', () => { wake(); if (document.pointerLockElement) this.aim = null }, { signal })
    // A button that disappears takes the focus along. The keys belong to the walk again then.
    this.el.addEventListener('focusout', () => setTimeout(() => { if (document.activeElement === document.body && this.explore.at === 'walk' && !this.papers) this.hold() }), { signal })
  }
  // Back to the desk. The walk waits there, exactly where it is.
  // Whoever wants to go sees first where he was. leave: to the page that says it. toPlan: at once to the plan of the floor.
  leave(told = null) {
    if (document.pointerLockElement) document.exitPointerLock(); this.held.clear(); this.fold(); const { explore: x, world, book } = this, floor = world.seed ?? 7, [seen, all] = book.sum(), go = act => () => { this.fold(); act() }
    this.parts = new Parting(this.house, { floor, minutes: this.walked / 60, seen, all, told, link: `${framed() ? '' : location.href.replace(/#.*$/, '')}#${x.code}` }, { stay: () => { this.fold(); this.hold() }, down: go(() => x.further()), plan: go(() => x.toDesk()), out: go(() => x.leave()) }); this.el.classList.add('x-parts')
  }
  toPlan() { if (document.pointerLockElement) document.exitPointerLock(); this.held.clear(); this.fold(); this.explore.toDesk() }
  rest() { this.been.store(); perform(() => {}) }
  wake() { this.last = performance.now(); this.book.begin(this.world); perform(t => this.drive(t), this.actor.who); this.actor.touch(); this.stir(); this.fit(); this.hold() }
  // The walk is over: another world is made, or the reader goes back to the book.
  end() {
    const { book } = this; this.sized.disconnect(); this.pointing.end(); this.cuts.end(); this.behind.end(); this.fright.end(); this.gifts.end(); this.lights?.end(); this.glance.dispose(); this.point.dispose(); clearTimeout(this.later_); clearTimeout(this.unname); clearTimeout(this.hush); this.items.length = 0; this.been.store(); book.show(false); book.el.remove(); book.leave(); this.y = scrollY; this.before = null; super.leave()          // the page stays where it is, and the pictures stay in the journal
  }
}
