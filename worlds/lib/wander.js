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
import { pageOf, offPage, opening, signOf, markOf, shapeOf, thingOf, clockOf } from './logbook.js'
import { Lenses } from './lenses.js'
import { Feet, Net, solids, waysOver, handholds } from './feet.js'
import { Been } from './been.js'
import { Guide } from './guide.js'
import { finds as FINDS } from './finds.js'
import { Gifts, furnished, drawingOf } from './gifts.js'
import { airOver } from './drafts.js'
import { breathOf } from './breath.js'
import { Meals } from './meals.js'
import { sheetOf } from './drawnmap.js'
import { atlas } from './atlas.js'
import { difference, signOfOther } from './otherwise.js'
import { pastOf } from './whatwas.js'
import { whereabouts } from './foodweb.js'
import { chalkOn, chalkName } from './chalkmarks.js'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const share = (rate, dt) => 1 - Math.exp(-rate * dt), INK = '#1d1838', PAPER = '#fffdf4', RED = '#d23a22', DEGREE = Math.PI / 180

// ---------------------------------------------------------------- a world that is not part of a page

// What the large view wants to know about a scene: a canvas in a view, a stage, a graph and a session, and how to make the next picture.
export class Host {
  constructor() {
    this.id = 'world'; this.canvas = el('canvas', { role: 'img', 'aria-label': 'The world, as you see it while you walk through it' }); this.view = el('div', { class: 'view drawn' }, this.canvas)
    this.pointer = { at: { x: 999, y: 0, z: 999 }, on: false }; this.clock = 3; this.ear = new Listening(this)
  }
  // Make a world that has been prepared (world.prepare), step by step. tell hears what is ready: 'plants' and 'animals'. In between, the page draws what it has been told.
  async make(world, tell = () => {}) {
    const rest = () => new Promise(done => { let once = () => { once = () => {}; done() }; requestAnimationFrame(() => setTimeout(() => once())); setTimeout(() => once(), 120) }), t0 = performance.now(), built = {}; let since = t0; const lap = name => { built[name] = performance.now() - since; since = performance.now() }
    // The scene is put together in steps, and after 25 milliseconds of them the page gets a turn.
    const slowly = async work => { for (let from = performance.now();;) { const step = work.next(); if (step.done) return step.value; if (performance.now() - from > 25) { await new Promise(done => setTimeout(done)); from = performance.now() } } }
    await rest(); const [part, where] = furnished(world, await slowly(world.sceneSlowly())), shown = this.shown = partAndPlace(part, where), s = where.state, w = shown.where.state; lap('program')
    const graph = compile(shown.part, { seed: w.seed, ground: w.ground ?? w.base, habitat: w.habitat, first: w.budget ? 120 : Infinity }); lap('copies'); tell('plants'); await rest()
    this.stage?.dispose(); this.stage = new Stage(shown.where); this.graph = graph; this.world = world; this.clock = world.clock ?? 3; lap('ground'); this.stage.show(graph); lap('surfaces'); await rest()
    await this.begin(rest); lap('steps')
    // The card makes its programs before the first picture, and the page goes on in the meantime (stage.js, ready).
    const [w_, h_] = pixels({ width: innerWidth, height: innerHeight }, tempo.quality); try { this.stage.tick(this.clock, 0, this.pointer); built.missing = await this.stage.ready(this.canvas, w_, h_, rest) } catch (e) { console.warn('programs:', e.message) } lap('programs'); tell('animals'); this.built = { ...built, all: performance.now() - t0 }; await rest()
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
    const [w, h] = pixels(box, tempo.quality); Stage.fine = .3 + .7 * tempo.quality          // a slow computer gets fewer pixels, and fewer triangles of whatever has grown
    dt = Math.min(dt, .05); this.clock += dt; this.world.clock = this.clock; this.stage.tick(this.clock, dt, this.pointer); this.between?.(dt); const drawn = this.stage.draw(this.canvas, w, h) !== false; if (drawn) this.stale = false; this.ear.step(dt); return drawn
  }
  dispose() { this.ear.stop(); this.session?.stop?.(); this.stage?.dispose(); this.stage = this.graph = this.session = null; this.canvas.width = this.canvas.height = 1 }
}

// ---------------------------------------------------------------- the map as a sheet of paper

// The hour lies over the drawing as a wash: rose in the morning, orange in the evening, blue at night. At night the wonders have a small light.
const WASH = [[0, 78, 84, 168], [4.6, 96, 96, 176], [6.2, 255, 206, 190], [8.4, 255, 255, 255], [16, 255, 255, 255], [18.4, 255, 196, 142], [20.2, 158, 124, 186], [21.8, 78, 84, 168], [24, 78, 84, 168]]
export function light(canvas, world) {
  const h = world.now?.hour ?? 12, { at: on } = sheetOf(world), i = Math.max(1, WASH.findIndex(k => k[0] >= h)), a = WASH[i - 1], b = WASH[i], k = (h - a[0]) / (b[0] - a[0] || 1), c = [1, 2, 3].map(q => Math.round(mix(a[q], b[q], k))), g = canvas.getContext('2d'), W = canvas.width; if (world.map.lit || c.every(v => v > 253)) return canvas
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, W, W); const dark = clamp(1.6 - (c[0] + c[1]) / 230)
  if (dark > 0) { g.globalCompositeOperation = 'screen'; for (const { at } of world.wonders) { const [x, y] = on(at).map(v => v * W), r = W * .07, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,196,96,${.85 * dark})`); q.addColorStop(.35, `rgba(255,150,70,${.32 * dark})`); q.addColorStop(1, 'rgba(255,120,60,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r) } } g.restore(); return canvas
}
// The letters and the signs on a map have the sizes that the style sheet gives them.
export const FONT = () => `800 ${innerWidth <= 700 ? 11.5 : clamp(innerWidth * .0105, 12, 16)}px Syne, sans-serif`, SIGN = () => innerWidth <= 700 ? 30 : clamp(innerWidth * .031, 30, 44)
// The drawing of the atlas, and over it whatever belongs to the reader: signs, footsteps, and an arrow for himself. Places are given in meters.
export class MapSheet {
  constructor(label) { this.canvas = el('canvas', { role: 'img', 'aria-label': label }); this.ink = el('canvas', { class: 'x-ink', 'aria-hidden': 'true' }); this.marks = el('div', { class: 'x-marks' }); this.el = el('div', { class: 'x-map' }, this.canvas, this.ink, this.marks) }
  draw(world, { quick = false } = {}) { this.world = world; const k = Math.min(devicePixelRatio || 1, 2), side = Math.round(clamp((this.el.clientWidth || 600) * k, 200, 1400)); if (this.canvas.width !== side) this.canvas.width = this.canvas.height = side; world.map(this.canvas, { quick, names: false }); light(this.canvas, world) }
  // Where the names of the regions stand: as near as possible to the middle of their region, but not on a sign, and not on another name.
  spread(regions, wonders, font, sign) {
    const W = this.el.clientWidth || 600, g = this.canvas.getContext('2d'), size = parseFloat(font.match(/([\d.]+)px/)[1]), full = wonders.map(w => { const [u, v] = this.at(w.at); return [u * W - sign / 2 - 2, v * W - .78 * sign - 2, u * W + sign / 2 + 2, v * W + .22 * sign + 2] }), out = new Map(); g.save(); g.font = font
    for (const r of regions) {
      const w = g.measureText(r.title).width + 8, h = size * 1.25, [u, v] = this.at(r.at); let best = null
      for (let dy = -5; dy <= 5; dy++) for (let dx = -3; dx <= 3; dx++) { const x = clamp(u * W + dx * w / 5, w / 2 + 6, W - w / 2 - 6), y = clamp(v * W + dy * size * .8, h, W - h), b = [x - w / 2, y - h / 2, x + w / 2, y + h / 2], over = full.reduce((s, f) => s + Math.max(0, Math.min(b[2], f[2]) - Math.max(b[0], f[0])) * Math.max(0, Math.min(b[3], f[3]) - Math.max(b[1], f[1])), 0), cost = over * 4 + Math.hypot(x - u * W, 1.4 * (y - v * W)); if (!best || cost < best.cost) best = { cost, b, x, y } }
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
    if (been) for (const { way } of been.ways.values()) { if (way.kind !== 'trail' && way.kind !== 'hidden') continue; for (const [from, to] of been.stretches(way.key)) for (const [wide, color, dash] of [[3.6, '#fffaf0c0', null], [1.35, '#a5432f', way.kind === 'trail' ? [3.4, 3.2] : [.3, 3.4]]]) { g.setLineDash(dash ?? []); g.lineWidth = way.kind === 'hidden' && dash ? 2 : wide; g.strokeStyle = color; g.beginPath(); for (let i = from; i <= to; i++) { const [u, v] = this.at([way.points[i][0], way.points[i][2]]); i === from ? g.moveTo(u * W, v * W) : g.lineTo(u * W, v * W) } g.stroke() } } g.setLineDash([])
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

const TOOLS = { map: ['Map', 'M', 'M2 4l5-2 4 2 5-2v12l-5 2-4-2-5 2zM7 2v12M11 4v12'], journal: ['Journal', 'J', 'M4 2h10v14H4zM7 2v14M9.5 6h2.5M9.5 9h2.5'], lens: ['Lenses', 'L', 'M8 3a5 5 0 1 0 .01 0M11.8 11.8L16 16'], light: ['Show me', 'G', 'M9 6a2.4 2.4 0 1 0 .01 0M9 1.5v2M3 8.5H1M17 8.5h-2M4.4 4L3 2.6M13.6 4L15 2.6M9 13v4'], lead: ['Lead me', 'T', 'M3 16c0-5 9-3 9-8M12 8l-3.4 1.4M12 8l1.6 3.2M12 3.5a1.6 1.6 0 1 0 .01 0'], sit: ['Sit', 'X', 'M2 12h14M4 12v4M14 12v4M6 9h6M9 3.5a1.8 1.8 0 1 0 .01 0'], shot: ['Picture', 'P', 'M1 5h4l1.5-2h5L13 5h4v10H1zM9 7a3 3 0 1 0 .01 0'], sound: ['Sound', '', 'M2 7v4h3l4 3V4L5 7zM12 6.5c1.4 1.4 1.4 3.6 0 5M14 4.5c2.6 2.6 2.6 6.4 0 9'], more: ['Camera', 'C', 'M2 5h14M2 9h14M2 13h14M6 3.4v3.2M12 7.4v3.2M8 11.4v3.2'], desk: ['Desk', 'Esc', 'M8 4L3 9l5 5M3 9h13'] }

// The evening in hours of the island, and how many seconds one of them takes.
export const EVENING = { from: 17.42, breath: 18.7, till: 20.6, pace: 110 }

export class Wander extends Visit {
  constructor(host, desk) { host.desk_ = desk; super(actorOf(host)); this.wish.speed = 2.4; this.first = new Promise(done => { this.begun = done }); this.wrote = performance.now() + 1e6 }
  get street() { return this.explore.el }
  get world() { return this.actor.who.world }
  get explore() { return this.actor.who.desk_ }
  get height() { const s = this.stage.settings; return reader(s.ground ?? s.base ?? 0) }

  // ---------------------------------------------------------------- the house

  // The house of the large view, with all of its buttons in a bar that is folded away, and over the picture what a walk needs.
  build() {
    super.build(); const { explore } = this; this.el.classList.add('x-walk'); this.el.setAttribute('aria-label', 'A walk through the world'); this.quiet.forEach(k => { k.inert = false }); this.quiet = []          // the page behind it rests already
    const tool = key => { const [name, letter, path] = TOOLS[key]; return el('button', { type: 'button', class: `x-tool x-tool-${key}`, title: letter ? `${name} (${letter})` : name, onclick: () => { this.use(key); if (key !== 'journal') this.hold() } }, icon(path), el('span', {}, name)) }
    this.tools = Object.fromEntries(Object.keys(TOOLS).map(k => [k, tool(k)])); for (const k of ['map', 'journal', 'lens', 'lead', 'sit', 'sound', 'more']) this.tools[k].setAttribute('aria-pressed', 'false')
    this.belt = el('div', { class: 'x-belt', role: 'toolbar', 'aria-label': 'What you can do here' }, ...Object.values(this.tools))
    this.compass = el('canvas', { class: 'x-compass', role: 'img', 'aria-label': 'Compass' }); this.over = el('canvas', { class: 'x-over', 'aria-hidden': 'true' }); this.veil = el('canvas', { class: 'x-veil', 'aria-hidden': 'true' })
    this.title = el('div', { class: 'x-title', role: 'status' }); this.news = el('div', { class: 'x-news', role: 'log', 'aria-live': 'polite' }); this.hint = el('p', { class: 'x-hint', role: 'status' }); this.dial = new Dial(this)
    this.sheetmap = new MapSheet('The map of this world, with your footsteps'); this.mapping = el('section', { class: 'x-folded', role: 'dialog', 'aria-label': 'Map', hidden: '' }, el('div', { class: 'x-sheet' }, this.sheetmap.el, el('button', { type: 'button', class: 'x-shut', 'aria-label': 'Fold the map', onclick: () => this.use('map') }, icon('M4 4l10 10M14 4L4 14'))), el('p', { class: 'x-legend' }))
    this.book = explore.book; Object.assign(this.book, { go: w => this.goTo(w), close: () => this.use('journal'), chapter: n => explore.chapter(n), map: () => this.journalMap(), lead: ({ to }, region) => { this.use('journal'); this.sightsOf(to, region).some(p => this.leadTo(p)) } }); this.book.begin(this.world); this.book.place = explore.place
    this.lenses = new Lenses(this); this.glance = new Glance(undefined, undefined, this.canvas); this.point = new Glance(3, 3, this.canvas); this.rocks = solids(this.world.grown?.layers ?? [], this.world.trunks); this.net = new Net(this.world, this.height, this.rocks); this.been = new Been(this.world, this.net, explore.place); this.book.been = this.been; this.gifts = new Gifts(this); this.meals = new Meals(this); this.book.forgot = () => this.tools_(); this.firsts = new Map(); this.heard = null; this.actor.who.onHeard = on => this.tools.sound.setAttribute('aria-pressed', on)
    this.deed = el('button', { type: 'button', class: 'x-deed', hidden: '', onclick: () => { this.act_(); this.hold() } }); this.hud = el('div', { class: 'x-hud' }, this.compass, this.title, this.news, this.hint, this.deed, this.dial.el, this.lenses.el, this.belt); this.house.append(this.over, this.veil, this.hud, this.mapping, this.gifts.el, this.book.el)
    const press = this.leap = el('button', { type: 'button', class: 'x-leap', 'aria-label': 'Jump' }, icon('M9 15V4M4 9l5-5 5 5')); press.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); press.setPointerCapture(e.pointerId); this.held.add('Space'); this.jump() }); for (const n of ['pointerup', 'pointercancel']) press.addEventListener(n, () => this.held.delete('Space'))
    this.pocket = el('div', { class: 'x-pocket', role: 'group', 'aria-label': 'What you have found' }); this.hud.append(this.leap, this.pocket, this.gifts.sense); this.tools_()
    for (const n of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'click', 'dblclick']) for (const p of [this.belt, this.dial.el, this.lenses.el, this.mapping, this.deed, this.pocket]) p.addEventListener(n, keepsIt, { passive: true })
    this.modes.turn.hidden = this.shot.hidden = true; if (this.horn) this.horn.hidden = true; this.stirred = performance.now()
  }
  // The things that one can use have a button each, for whoever has no keys.
  tools_() { this.pocket.replaceChildren(...[['whistle', 'Blow', () => this.gifts.blow()], ['seed', 'Plant', () => this.gifts.sow()]].filter(([k]) => this.gifts.has(k)).map(([k, words, act]) => el('button', { type: 'button', class: 'x-use', title: `${words} (${k === 'seed' ? 'N' : 'B'})`, 'aria-label': words, onclick: () => { act(); this.hold() } }, drawingOf(k)))) }
  // Words of the large view come here, too. They stand below, in one line, and go.
  say(text, seconds = 6) { if (!this.hint) return; this.hint.textContent = text; this.hint.classList.toggle('on', !!text); clearTimeout(this.hush); this.hush = setTimeout(() => this.hint.classList.remove('on'), seconds * 1000) }
  welcome() {
    this.wrote = performance.now() + 4500; const { world } = this, coarse = matchMedia('(pointer: coarse)').matches, r = world.regions.find(q => q.key === world.region(this.at.x, this.at.z)); this.region = r?.key ?? null; if (r) this.announce(r.title, opening(r.says), 'x-large')
    const words = coarse ? 'The ring at the left walks. Drag anywhere else to look around.' : 'W A S D walks, and the mouse looks around: click once, or drag. Shift runs, and the space bar jumps.'
    this.say(this.paused ? `${words} Everything stands still, because your computer asks for less motion. ${coarse ? 'The camera has a button that' : 'The key K'} lets time pass.` : words, this.paused ? 16 : 9)
  }
  // Somebody tries out what would be different, and stands at the same place of another island (otherwise.js). The lens says whether it is so.
  arrived(trial) { this.other(); this.lenses.ask(); this.lenses.active?.arrived?.(this.lenses.kit, trial) }
  // The small sign above says that this is not his own island, as long as that is so.
  other() { this.sign_?.remove(); this.sign_ = null; const { explore: x } = this; if (!x.tried) return; this.sign_ = signOfOther(difference(x.tried.home, x.given, atlas, this.world), () => x.back(), () => { x.stay(); this.hold() }); for (const n of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'click', 'dblclick']) this.sign_.addEventListener(n, keepsIt, { passive: true }); this.hud.append(this.sign_) }
  use(key) {
    const act = { map: () => this.unfoldMap(this.mapping.hidden), journal: () => this.openBook(this.book.el.hidden), lens: () => this.lenses.open(!this.lenses.on), light: () => this.show_(), lead: () => this.lead_(!this.led_), sit: () => this.sit(!this.sits), shot: () => this.picture(), sound: () => { const { ear } = this.actor.who; ear.on ? ear.stop() : ear.start() }, more: () => { const on = !this.el.classList.contains('x-camera'); this.el.classList.toggle('x-camera', on); this.tools.more.setAttribute('aria-pressed', on); this.fit() }, desk: () => this.leave() }[key]; this.stir(); act?.()
  }
  // A click on the scene asks the lens first. If it has no use for it, the click catches the mouse, as always.
  tapped(e) { const { active, kit } = this.lenses; if (!active?.click) return false; if (!document.pointerLockElement) this.aim = [e.clientX, e.clientY]; return active.click(kit, e) }
  stir() { this.stirred = performance.now(); this.el.classList.remove('x-idle') }
  // A large quiet name, as at the beginning of a chapter.
  // Somebody has found a secret. Everything else on the screen goes away for some seconds, and only its name is there.
  quiet_(name) { this.title.className = 'x-title'; void this.title.offsetWidth; this.title.replaceChildren(el('h2', {}, name)); this.title.className = 'x-title on x-hushed'; this.el.classList.add('x-calm'); clearTimeout(this.unname); this.unname = setTimeout(() => { this.title.className = 'x-title'; this.el.classList.remove('x-calm') }, 7200); this.wrote = performance.now() + 4000 }
  announce(name, words, kind = '') { if (this.el.classList.contains('x-calm')) { clearTimeout(this.later_); this.later_ = setTimeout(() => this.world && this.announce(name, words, kind), 7400); return } this.title.className = 'x-title'; void this.title.offsetWidth; this.title.replaceChildren(el('h2', {}, name), el('p', {}, words)); this.title.className = `x-title on ${kind}`; clearTimeout(this.unname); this.unname = setTimeout(() => { this.title.className = 'x-title' }, 6600) }
  // sign: a black shape as a path, or a drawing.
  line(sign, title, words) { const p = el('p', {}, typeof sign === 'string' ? shapeOf(sign, {}, true) : sign ?? '', el('span', {}, el('b', {}, title), words)); this.news.append(p); while (this.news.children.length > 3) this.news.firstChild.remove(); setTimeout(() => { p.classList.add('gone'); setTimeout(() => p.remove(), 900) }, Math.max(5200, 2600 + 55 * p.textContent.length)) }          // a long sentence stays until one has read it

  // ---------------------------------------------------------------- paper

  unfoldMap(on) {
    if (on) this.fold(); this.mapping.hidden = !on; this.tools.map.setAttribute('aria-pressed', on); if (!on) { this.hold(); return }
    const { world, sheetmap: m, book } = this; m.draw(world); this.sign(m); m.trail(this.been.steps, { at: [this.at.x, this.at.z], turn: this.at.turn }, this.been); const n = world.wonders.filter(w => book.has('wonders', w.key)).length
    this.mapping.querySelector('.x-legend').textContent = n ? `${n} of ${world.wonders.length} wonders found. Click one to stand there again.` : 'What you find gets a sign here.'; this.mapping.querySelector('.x-shut').focus({ preventScroll: true })
  }
  sign(m) {
    const { world, book } = this, found = world.wonders.filter(w => book.has('wonders', w.key)), names = m.spread(world.regions, found, FONT(), SIGN()); m.marks.replaceChildren(...world.regions.map(r => m.set(el('span', { class: 'x-region' }, r.title), names.get(r.key))), ...found.map(w => m.put(el('button', { type: 'button', class: 'x-sign', 'aria-label': `Go back to ${w.title}`, title: w.title, onclick: () => this.goTo(w) }, shapeOf(markOf(w))), w.at)), ...[...world.finds ?? [], ...(world.hideouts ?? []).filter(q => q.key === 'lastcarrier')].filter(f => book.has('finds', f.key)).map(f => m.put(el('span', { class: 'x-spot', title: offPage(f.key)?.title ?? '' }, shapeOf(signOf(`find ${f.key}`) ?? signOf(f.key), {}, true)), f.at)))
  }
  journalMap() { const m = new MapSheet('Where you have been'); requestAnimationFrame(() => { m.draw(this.world); this.sign(m); m.trail(this.been.steps, { at: [this.at.x, this.at.z], turn: this.at.turn }, this.been) }); return m.el }
  openBook(on) { if (on) this.fold(); this.book.show(on); this.el.classList.toggle('x-reads', on); this.tools.journal.setAttribute('aria-pressed', on); if (!on) this.hold() }
  // Put all papers away. Gives whether there was one.
  fold() { let any = false; if (!this.mapping.hidden) { this.unfoldMap(false); any = true } if (!this.book.el.hidden) { this.openBook(false); any = true } return any }
  get papers() { return !this.mapping.hidden || !this.book.el.hidden }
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
    const { world } = this; if (!this.at && world) { const { at: [x, z], turn } = world.start, a = turn * DEGREE, y = this.floor(x, z) ?? 0, rise = (this.floor(x + 10 * Math.sin(a), z + 10 * Math.cos(a)) ?? y) - y; this.at = { x, z, y: y + this.wish.high, turn: a, tilt: .03 + clamp(.8 * Math.atan2(rise, 10), 0, .23) } }
    const at = this.at && (name === 'walk' || name === 'fly') && this.mode !== 'follow' ? { ...this.at } : null; super.mode_(name); if (at) this.at = at; this.lead.hidden = true; if (this.hint) this.say('')
  }
  // The feet know how somebody goes over rough land (feet.js). Whoever has been put somewhere else, by a click or by a wing, begins to stand there anew.
  get feet() {
    const { at: v, stage } = this, s = stage.settings, F = this.feet_ ??= new Feet({ land: s.ground ?? s.base ?? 0, height: this.height, level: s.water, near: this.rocks, holds: this.world.holds ?? handholds(this.world), holes: this.world.holes, roof: this.world.roofs, leads: waysOver(this.world), find: n => this.actor.who.graph?.find(n) })
    if (v && Math.hypot(v.x - F.x, v.z - F.z) > 1.5) F.put(v.x, v.z, v.y - this.wish.high); return F
  }
  floor(x, z, feet = 1e9) { return this.feet_ ? this.feet_.floor(x, z, feet) : Math.max(this.stage.footing(x, z, feet) ?? 0, (this.stage.settings.water ?? -1e9) - .95) }
  move(dt) {
    if (this.mode === 'turn' || this.mode === 'follow') return super.move(dt)
    if (this.shows) return this.slide(dt)
    const { stage, wish, held, stick, world } = this, v = this.at, flies = this.mode === 'fly', on = (...keys) => +keys.some(k => held.has(k)), fast = on('ShiftLeft', 'ShiftRight') ? 2.3 : 1, F = this.feet
    v.turn += (on('ArrowLeft') - on('ArrowRight')) * 1.7 * dt
    let ahead = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown') + (stick ? -stick[1] : 0), side = on('KeyD') - on('KeyA') + (stick ? stick[0] : 0); const up = on('KeyE') - on('KeyQ'), long = Math.hypot(ahead, side); if (long > 1) { ahead /= long; side /= long }
    if (long > .1) { if (this.led_ && !this.led_.rides) this.lead_(false); if (this.sits) this.sit(false); this.moved = performance.now() }
    let y; if (this.led_) this.goAlong(dt); else {
      const pace = wish.speed * fast * (flies ? 3 : 1), [dx, dz] = [Math.sin(v.turn), Math.cos(v.turn)], flat = flies ? Math.cos(v.tilt) : 1, want = { x: (dx * ahead * flat - dz * side) * pace, y: flies ? (Math.sin(v.tilt) * ahead + up) * pace : 0, z: (dz * ahead * flat + dx * side) * pace }
      for (const k in want) this.way[k] += (want[k] - this.way[k]) * share(k === 'y' ? 6 : F.air ? 1.6 : 9, dt); if (flies) { for (const k in want) v[k] += this.way[k] * dt } else {
        // With the large leaf over his head he glides as long as he holds the space bar. The keys to the left and to the right turn him then.
        const { gifts } = this, holds = F.air && (F.wing || F.rise < 3) && held.has('Space') && gifts.has('leaf'); if (holds) { v.turn -= side * 1.25 * dt; F.fast = Math.hypot(this.way.x, this.way.z); F.soar(dt, v.turn, v.tilt + ahead * -.12, airOver(world, this.height, this.actor.who.clock)); this.way.x = F.speed[0]; this.way.z = F.speed[1] } else { if (F.wing) F.fold(); F.go(dt, this.way.x, this.way.z) } v.x = F.x; v.z = F.z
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
  gaze({ from, turn, tilt, floor }) { const d = [Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(turn) * Math.cos(tilt)], ahead = clamp(from[1] - floor, 2, 14) + 5; this.stage.eyes = { from, look: from.map((q, i) => q + d[i] * ahead), lens: this.wish.lens + this.gifts.rush, exact: true, roll: this.gifts.roll * .4 } }
  jump() { if (this.led_?.rides) this.lead_(false); if (this.mode !== 'walk' || this.led_) return; if (this.sits) this.sit(false); this.feet.jump(); this.actor.touch() }

  // ---------------------------------------------------------------- being led, and sitting

  // Somebody goes ahead (guide.js): along other branches each time, now and then off the ring, and he stops where something can be seen. Whoever turns his head may do so, and whoever presses a key goes alone again.
  lead_(on) {
    if (!!this.led_ === !!on || !this.tools) return; if (on) { this.sit(false); if (this.mode !== 'walk') this.mode_('walk') } this.tools.lead.setAttribute('aria-pressed', !!on); this.actor.touch(); const { feet: F, world, been } = this; if (!on) { const { rides } = this.led_; this.led_ = null; if (rides) F.air = F.y > F.floor(F.x, F.z, F.y) + .6; return }
    const guide = this.guide_ ??= new Guide(world, been), far = guide.begin([F.x, F.y, F.z]), to = guide.at; this.led_ = { guide, route: far > 2.5 ? this.net.way([F.x, F.y, F.z], to, { near: 1.4, high: 1.4 }) : null, k: 1, since: 0 }; this.say('Somebody goes ahead. Look around as you like. Any key that walks lets you go alone.', 5)
  }
  // Get into the boat, or into the basket.
  ride(way, from) { this.lead_(false); this.sit(false); const guide = new Guide(this.world, this.been); guide.ride(way, from); this.led_ = { guide, rides: true, route: null }; this.say(way.how.includes('ride') && way.points.some(p => p[1] > 20) ? 'Hold on. The space bar lets go.' : 'Look around. The space bar lets you get out.', 5); this.actor.touch() }
  goAlong(dt) {
    const { at: v, led_: L, feet: F, wish } = this, free = performance.now() - (this.turned ?? -1e9) > 2600; if (this.paused) return
    // He is not on a way yet: over the land to the nearest one, on his own feet.
    if (L.route) { const p = L.route[L.k], d = Math.hypot(p[0] - F.x, p[2] - F.z); L.since += dt; if (d < .9 || L.since > 6) { L.k++; L.since = 0; if (L.k >= L.route.length) L.route = null } else { F.go(dt, (p[0] - F.x) / d * 2, (p[2] - F.z) / d * 2); v.x = F.x; v.z = F.z; if (free) v.turn += shortWay(Math.atan2(p[0] - F.x, p[2] - F.z) - v.turn) * share(1.2, dt) } return }
    const s = L.guide.step(dt, wish.speed / 2.4), [x, y, z] = s.at, k = share(L.rides ? 14 : 8, dt); v.x += (x - v.x) * k; v.z += (z - v.z) * k; F.x = v.x; F.z = v.z; F.air = false; const f = F.floor(v.x, v.z, y + .3); F.y += ((s.rides || Math.abs(f - y) > .7 ? y : f) - F.y) * share(12, dt)
    if (s.says) this.say(s.says, 6.5); if (s.view) this.line(signOf(s.view.key), s.view.title, ''); if (L.guide.over) { this.lead_(false); return } if (!free) return
    const to = s.look ? [s.look[0], s.look[1] ?? this.height(s.look[0], s.look[2]) + 1.2, s.look[2]] : null, turn = to ? Math.atan2(to[0] - v.x, to[2] - v.z) : Math.atan2(s.ahead[0] - v.x, s.ahead[2] - v.z), rise = to ? Math.atan2(to[1] - v.y, Math.hypot(to[0] - v.x, to[2] - v.z)) : clamp(Math.atan2(s.ahead[1] - y, 5.5) * .6, -.4, .4) + .03
    v.turn += shortWay(turn - v.turn) * share(to ? 1.1 : .95, dt); v.tilt += (rise - v.tilt) * share(.9, dt)
  }
  sit(on) { if (!!this.sits === !!on) return; this.sits = on ? { since: performance.now() } : null; this.tools.sit.setAttribute('aria-pressed', !!on); if (on) { this.lead_(false); this.way = { x: 0, y: 0, z: 0 }; this.say((this.world.finds ?? []).some(f => Math.hypot(f.at[0] - this.at.x, f.at[1] - this.at.z) < f.room + 7) ? 'You sit. Here it is worth waiting for a while.' : 'You sit. After a while you see other places. Any key that walks, and you stand up.', 5) } else if (this.shows) { this.blend(); this.shows = null; this.el.classList.remove('x-shows') } this.actor.touch() }
  // While somebody sits there, the picture goes from one view to the next, and in each of them it moves a little.
  slide(dt) {
    const S = this.shows, views = S.list; S.since += dt; if (S.since > 15) { this.blend(2.4); S.n = (S.n + 1) % views.length; S.since = 0; const w = views[S.n]; if (this.world.now) this.world.now.at = [w.from[0], w.from[2]] }
    const { from, look, lens } = views[S.n], k = calm ? 0 : (S.since / 15 - .5) * 1.6, d = [0, 1, 2].map(i => look[i] - from[i]), l = Math.hypot(...d) || 1, side = [-d[2] / l, 0, d[0] / l], s = S.n % 2 ? 1 : -1; this.stage.eyes = { from: from.map((q, i) => q + (d[i] / l * .9 + side[i] * s * .7) * k), look: look.map((q, i) => q + side[i] * s * .25 * k), lens: lens ?? 52, exact: true }; return !calm || S.since < dt * 2
  }

  // ---------------------------------------------------------------- somebody shows the way

  // Lights fly ahead to the nearest thing that is not in the journal: a wonder or a small place that no way leads to, and when all of them are known, a plant or an animal. They say nothing about secrets.
  show_() {
    if (this.lights?.goal) { this.lights.goal = null; this.say(''); return }
    const { world, book, at: v, feet: F } = this, near = list => list.sort((a, b) => a.d - b.d), far = (x, z) => Math.hypot(x - v.x, z - v.z), { net } = this, here = [F.x, F.y, F.z]; let goal = null, way = null
    const open = [...world.wonders.filter(w => !book.has('wonders', w.key)).map(w => ({ at: w.at, y: w.y, near: w.near, stop: w.near * .8, high: Math.max(6, w.high * .6), d: far(...w.at) - w.near })), ...(world.finds ?? []).filter(f => !book.has('finds', f.key)).map(f => ({ at: f.at, near: f.room + 2, stop: f.room + 1, high: 3, d: far(...f.at) }))]
    for (const q of near(open).slice(0, 6)) { goal = { at: q.at, near: q.near }; way = net.way(here, [q.at[0], q.y ?? this.height(...q.at), q.at[1]], { near: q.stop, high: q.high }); if (way) break }
    // Then whatever lives or grows here and has no page yet, the nearest first.
    if (!way) {
      const list = this.creatures_().filter(q => !book.has('things', q.name)).map(q => ({ at: q.at, d: far(q.at[0], q.at[2]) })); for (const l of world.grown?.layers ?? []) { const { name } = thingOf({ grown: true, name: l.name, kind: l.forms[0]?.name ?? l.name }); if (!pageOf(name) || book.has('things', name)) continue; let best = null, least = Infinity; for (let q = 0; q < l.rows.length; q += 10) { const d = far(l.rows[q], l.rows[q + 2]); if (d < least) { least = d; best = q } } if (best !== null) list.push({ at: [...l.rows.subarray(best, best + 3)], d: least }) }
      for (const { at: [x, y, z] } of near(list).slice(0, 6)) { goal = { at: [x, z], near: 6 }; way = net.way(here, [x, y, z], { near: 5 }); if (way) break }
    }
    if (!way) { this.say(goal ? 'The lights do not know a way from here. Go on a little, and ask again.' : 'You have seen everything that there is. Some of it looks different at night.', 6); return }
    this.lights ??= new Lights(this.stage); this.lights.follow(way, goal); this.say('Follow the lights.', 4)
  }

  // Where can one watch somebody of this kind, in this region? Where he is now, if he is there, and otherwise (or if no way leads there) from the view that is nearest to its middle.
  sightsOf(kind, region) {
    const { world, at: v } = this, [mx, mz] = world.regions.find(r => r.key === region).at, near = (list, x, z) => list.filter(p => world.region(...p) === region).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z))[0]
    return [near((whereabouts(this)[kind] ?? []).map(({ at: [x, , z] }) => [x, z]), v.x, v.z), near((world.vistas ?? []).map(q => [q.from[0], q.from[2]]), mx, mz), [mx, mz]].filter(Boolean)
  }
  // The same lights, to a place that somebody has asked for: [x, z] or [x, y, z].
  leadTo(at) {
    const [x, y, z] = at.length > 2 ? at : [at[0], null, at[1]], { feet: F, net } = this, floor = y ?? this.height(x, z); if (Math.hypot(x - F.x, z - F.z) < 7) { this.say('You are there.', 3); return true }
    let way = null; for (const [near, high] of [[4, 4], [9, 7], [18, 24]]) if (way = net.way([F.x, F.y, F.z], [x, floor, z], { near, high })) break; if (!way) { this.say('The lights do not know a way there from here.', 5); return false }
    this.lights ??= new Lights(this.stage); this.lights.follow(way, { at: [x, z], near: 6 }); this.say('Follow the lights.', 4); return true
  }

  // ---------------------------------------------------------------- finding

  // Some times in a second: what does the picture show? A wonder is found by whoever comes near it, and everything else by whoever sees it large enough, twice in a row.
  notice(now) {
    if (now - (this.met_ ?? -1e9) > 900) { this.met_ = now; for (const { name } of this.creatures_()) this.book.meets(name) }
    const { stage, world, book, at: v } = this, got = this.glance.answer; if (got) this.recognize(got)
    if (now - (this.looked ?? 0) > (this.lenses.active ? 160 : 420) && this.glance.ask(stage)) this.looked = now
    if (this.shows || this.mode === 'follow') return; this.meals.step(now)
    const key = world.region(v.x, v.z); if (key && key !== this.region && !this.led_?.rides) { if (this.edge === key) { if (now - this.edged > 1600) { this.region = key; const r = world.regions.find(q => q.key === key); if (!(this.met ??= new Set()).has(key)) { this.met.add(key); this.announce(r.title, opening(r.says), 'x-land') } } } else { this.edge = key; this.edged = now } }
    for (const w of world.wonders) if (Math.hypot(w.at[0] - v.x, w.at[1] - v.z) < w.near && Math.abs((w.y ?? v.y) + w.high / 2 - v.y) < w.high / 2 + 14 && !book.has('wonders', w.key)) { const a = Math.atan2(w.at[0] - v.x, w.at[1] - v.z); if (Math.abs(shortWay(a - v.turn)) > 1.1 && Math.hypot(w.at[0] - v.x, w.at[1] - v.z) > 5) continue; this.find(w); break }
    const { been, feet: F } = this; if (now - (this.paced ?? -1e9) > 180 && this.mode === 'walk' && !F.air) { this.paced = now; for (const k of been.visit(v.x, F.y, v.z)) this.learn(k); if (now - (this.saved ??= now) > 12000) { this.saved = now; been.store() } }
    // Small places that no way leads to. Whoever stands in front of one and looks at it has found it.
    for (const f of world.finds ?? []) { const d = Math.hypot(f.at[0] - v.x, f.at[1] - v.z); if (d > f.room + 2.4 || book.has('finds', f.key) || !FINDS[f.key]) continue; if (d > 2 && Math.abs(shortWay(Math.atan2(f.at[0] - v.x, f.at[1] - v.z) - v.turn)) > 1) continue; this.meet(f); break }
    // What others have left behind (relics.js). Whoever stands in front of it for a moment and looks at it has seen it, and from then on the journal and the lens "Story" know of it.
    const read = this.read ??= book.traces(this.explore.place), here = now - (this.wrote ?? -1e9) < 3600 ? null : (world.relics ?? []).find(r => { if (read.has(r.of)) return false; const d = Math.hypot(r.at[0] - v.x, r.at[1] - v.z); return d < (r.room ?? 1.5) + 2.6 && Math.abs(this.height(...r.at) - F.y) < 3.5 && (d < 1.2 || Math.abs(shortWay(Math.atan2(r.at[0] - v.x, r.at[1] - v.z) - v.turn)) < .8) })
    if (here !== this.before_?.r) this.before_ = here && { r: here, since: now }; else if (here && now - this.before_.since > 700) this.reads(here)
    // The oldest of the rain carriers can be seen from the boards. Whoever stands in the garden on its back has found it.
    const old = this.old ??= world.hideouts?.find(q => q.key === 'lastcarrier') ?? {}; if (old.at && offPage(old.key) && !book.has('finds', old.key) && F.y > 1.3 && Math.hypot(old.at[0] - v.x, old.at[1] - v.z) < 6.5) this.meet({ ...old, room: 8, high: 6.4, from: old.front && [old.front[0], 3.4, old.front[1]] })
    // Is there something that one can get into?
    let offer = null; if (this.mode === 'walk' && !this.led_?.rides) for (const w of this.boats ??= world.ways.filter(w => w.kind === 'ride')) for (const end of [false, true]) { const p = end ? w.points.at(-1) : w.points[0]; if (Math.hypot(p[0] - v.x, p[2] - v.z) < 3.2 && Math.abs(p[1] - F.y) < 2.4) offer = { key: w.key, words: { boat: 'Get into the boat', basket: 'Get into the basket' }[w.key] ?? w.title, act: () => this.ride(w, end) } }
    this.offer(offer ?? (this.mode === 'walk' && !this.led_?.rides ? this.gifts.look() : null))
  }
  // A thing that one can do here and nowhere else: one button, and the key E.
  offer(it) { if (it?.key === this.offered?.key) { this.offered = it; return } this.offered = it; this.deed.hidden = !it; if (it) { this.deed.replaceChildren(el('kbd', {}, 'E'), el('span', {}, it.words)); this.stir() } }
  act_() { const it = this.offered; if (!it) return false; this.offer(null); it.act(); return true }
  // One knows a way from now on that is not on everybody's map.
  learn(key) { const w = this.world.ways.find(q => q.key === key); if (!w || w.kind === 'trodden' || w.kind === 'ride') return; const { gift } = w; this.line(signOf('trail'), w.title, w.kind === 'hidden' && gift ? `${gift[0].toUpperCase()}${gift.slice(1)}.` : 'It is on your map from now on.'); this.saved = -1e9 }
  // The sentence of a trace. What it was, and why, somebody can ask with the lens.
  reads(r) { const t = pastOf(this.world).traces[r.of], { read, book } = this; read.add(r.of); book.store(); this.before_ = null; if (!t?.says) return; this.line(chalkOn(t.key), chalkName(t.key), t.says + (read.size === 1 ? ' With the lens "Story" you can ask what that was.' : '')); this.wrote = performance.now() + 1500 }
  meet(f) {
    for (const [i, q] of this.world.relics?.same ?? []) if (q.key === f.key) (this.read ??= this.book.traces(this.explore.place)).add(i)          // some of the small places show what a history has left
    const page = offPage(f.key), y = this.height(...f.at), high = Math.max(1, f.high ?? page.high ?? 1.6), ball = { at: [f.at[0], y + high * .5, f.at[1]], r: Math.max(high * .62, Math.min(3, f.room * .5)) }
    this.book.add('finds', f.key, { region: f.region, hour: this.hour, at: f.at, picture: this.snap(ball, 1.1, false, f.from) }); this.line(signOf(`find ${f.key}`) ?? signOf(f.key), page.title, page.says); this.wrote = performance.now() + 2500; if (f.from) return
    // Whoever has come quickly sees it before all of it is there. So a second picture is taken a little later, if he still stands there.
    setTimeout(() => { if (this.world && this.mode === 'walk' && Math.hypot(f.at[0] - this.at.x, f.at[1] - this.at.z) < f.room + 6 && !this.shows) this.book.face_('finds', f.key, this.snap(ball, 1.1)) }, 2600)
  }
  recognize(seen) {
    const { stage, book } = this, many = new Map(); seen.who.forEach((n, k) => { if (seen.far[k] < SKY) many.set(n, (many.get(n) ?? 0) + 1) }); const who = owners(stage, many.keys()), things = new Map()
    for (const [n, cells] of many) { const node = who.get(n), thing = node && thingOf(node.node ?? node); if (!thing) continue; const q = things.get(thing.node) ?? things.set(thing.node, { ...thing, cells: 0, numbers: [] }).get(thing.node); q.cells += cells; q.numbers.push(n) } this.sees = { seen, things, who }
    const now = performance.now(); if (this.shows || now - (this.wrote ?? -1e9) < 3600 || this.lenses.active?.key === 'growth') return          // while everything is growing once more, nothing looks as it does
    let best = null; for (const q of things.values()) { const page = q.name !== 'landmark' && !q.title && !this.world.wonders.some(w => w.name === q.name || w.key === q.name) && pageOf(q.name); if (!page || q.name === 'traveler' && q.node === this.guest_ || book.has('things', q.name)) continue; if (q.cells < (page.group === 'lives' ? 7 : 14)) continue; const ball = this.ballOf(q.node), away = Math.hypot(ball.at[0] - this.at.x, ball.at[1] - this.at.y, ball.at[2] - this.at.z); if (away > 12 + 5 * ball.r) continue; const worth = q.cells * (page.group === 'lives' ? 5 : 1); if (!best || worth > best.worth) best = { ...q, page, worth } }
    if (!best) { this.nearly = null; return } if (this.nearly !== best.name) { this.nearly = best.name; return }
    this.wrote = now; this.nearly = null; const picture = this.portrait(best.node, 1.45, true); book.add('things', best.name, { region: this.region, hour: this.hour, at: [this.at.x, this.at.z], picture }); this.line(best.page.sign, best.page.title, best.page.text.match(/^[^.]*\./)[0])
  }
  find(w) {
    this.announce(w.title, opening(w.says)); const node = this.nodeOf(w), picture = node ? this.portrait(node, 1.3) : null; this.book.add('wonders', w.key, { region: w.region, hour: this.hour, at: w.at, picture }); this.wrote = performance.now() + 2500
  }
  // Which copy is this wonder? The one with its name that stands nearest to where the atlas has put it.
  nodeOf(w) { let best = null; for (const n of this.actor.who.graph.find(w.name)) { const d = Math.hypot(n.matrix[12] - w.at[0], n.matrix[14] - w.at[1]); if (!best || d < best.d) best = { n, d } } return best && best.d < 12 ? best.n : null }
  // The ball around a thing with everything on it: its middle, and how large it is. Some hundred corners of its surfaces are enough.
  ballOf(node) {
    if (node.grown) { const { matrix: m, high, low, wide } = node; return { at: [m[12], m[13] + (high + low) / 2, m[14]], r: Math.max(.08, Math.max(high - low, 1.6 * wide) / 2), low: [m[12] - wide, m[13] + low, m[14] - wide], high: [m[12] + wide, m[13] + high, m[14] + wide] } }
    const pieces = []; visit(node, n => { if (n.shape && n.paint.marks !== 'beam') pieces.push(n) }); const each = Math.max(3, Math.floor(400 / Math.max(1, pieces.length))), low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity], skip = Math.max(1, Math.floor(pieces.length / 130))
    for (let q = 0; q < pieces.length; q += skip) { const { matrix: m, shape } = pieces[q], p = shape.mesh().position, n = p.length / 3, step = Math.max(1, Math.floor(n / each)); for (let i = 0; i < n; i += step) { const x = p[3 * i], y = p[3 * i + 1], z = p[3 * i + 2]; for (let k = 0; k < 3; k++) { const v = m[k] * x + m[k + 4] * y + m[k + 8] * z + m[k + 12]; if (v < low[k]) low[k] = v; if (v > high[k]) high[k] = v } } }
    if (!(high[0] >= low[0])) { const m = node.matrix; return { at: [m[12], m[13] + .5, m[14]], r: .8 } } return { at: low.map((v, k) => (v + high[k]) / 2), r: Math.max(.08, Math.max(high[1] - low[1], .8 * Math.hypot(high[0] - low[0], high[2] - low[2])) / 2), low, high }
  }
  // A picture for the journal. A wonder is taken from where one stands. For everything else the camera goes nearer, along the line on which one has seen it, until the thing fills the picture.
  portrait(node, room = 1.5, near = false) { return this.snap(this.ballOf(node), room, near) }
  // from: another place for the camera. Whoever stands in the middle of something large cannot take a picture of it.
  snap(b, room = 1.5, near = false, from_ = null) {
    try {
      const { stage, at: v } = this, eye = from_ ?? [v.x, v.y, v.z], d = b.at.map((q, k) => eye[k] - q), far = Math.max(.6, Math.hypot(...d)), want = Math.max(.7, b.r * room / Math.tan(17 * DEGREE)), c = this.album ??= el('canvas'); let from = eye
      if (near && far > want) { from = b.at.map((q, k) => q + d[k] / far * want); from[1] = Math.max(from[1] + .12 * want, this.height(from[0], from[2]) + .3) }
      const gone = Math.max(.5, Math.hypot(...b.at.map((q, k) => q - from[k]))); stage.still(c, 432, 288, { from, look: b.at, lens: clamp(2 * Math.atan(b.r * room / gone) / DEGREE, 9, 70) }); Stage.forget(432, 288, this.canvas); this.actor.touch()
      const url = c.toDataURL('image/webp', .78); return url.startsWith('data:image/webp') ? url : c.toDataURL('image/jpeg', .8)          // Safari writes no WebP
    } catch (e) { console.error(e); return null }
  }
  put(item) {
    super.put(item); const { book } = this; book.picture(item.url, { region: this.region, hour: this.hour, at: [this.at.x, this.at.z], film: item.kind !== 'png', save: saverOf(item) }); item.el.querySelector('figcaption .push:last-child').addEventListener('click', () => book.drop(item.url))
  }

  // ---------------------------------------------------------------- every picture

  get hour() { return this.world.now?.hour ?? 12 }
  // The evening: the hours pass by themselves, slowly at first, and when the sun is low the island breathes.
  // An evening: from half past five until it is dark, in six minutes. First the flock leaves the gorge (flock.js), then the shell breathes out, shortly before the sun goes down, and what it breathes out glows.
  evening() { this.dial.set(EVENING.from); this.dusk = this.passing = true; this.tone = { at: null, said: false }; this.dial.pass.setAttribute('aria-pressed', 'true'); this.actor.touch() }
  // Nobody who has opened to the last breath shall be shut for this one. So its moment is set as soon as everybody has closed again.
  tone_(t) {
    const B = breathOf(this.world), { hour } = this.world.now, { tone } = this; if (tone.at === null && B.out(t) > 62) tone.at = hour < EVENING.breath + .5 ? B.call(t + Math.max(0, (EVENING.breath - hour) * EVENING.pace)) : -1
    if (!tone.said && tone.at > 0 && t >= tone.at) { tone.said = true; this.say('The sun goes down, and something very large breathes out.', 7) }
  }
  drive(t) {
    const before = this.last, dt = clamp((t - before) / 1000, 0, .1); if (this.passing && this.world.now && !this.paused) { this.world.now.hour = (this.world.now.hour + dt / (this.dusk ? EVENING.pace : 25)) % 24; if (this.dusk) this.tone_(this.actor.who.clock); if (this.dusk && this.world.now.hour > EVENING.till) { this.dusk = this.passing = false; this.dial.pass.setAttribute('aria-pressed', 'false') } this.actor.touch() }
    if (this.sits && !this.shows && performance.now() - this.sits.since > 11000 && !(this.world.finds ?? []).some(f => Math.hypot(f.at[0] - this.at.x, f.at[1] - this.at.z) < f.room + 7)) { const list = [...this.world.vistas ?? [], ...this.world.wonders.map(w => w.look)]; if (list.length) { this.blend(2.4); this.shows = { list, n: Math.floor(Math.random() * list.length), since: 0 }; this.el.classList.add('x-shows') } }
    if (this.lights) this.lights.step(dt, [this.at.x, this.at.y, this.at.z])
    this.lenses.before(dt); super.drive(t); if (this.film || !this.stage) return; if (this.drew) this.begun?.()
    const now = performance.now(); this.notice(now); if (now - this.stirred > 4200 && !this.papers && !this.lenses.on && !window.__steady) this.el.classList.add('x-idle')
    this.draw(dt); this.dial.look()
  }
  // Everything that is drawn over the picture: the compass, and what a lens shows.
  draw(dt) {
    const c = this.over, k = Math.min(devicePixelRatio || 1, 2), W = this.house.clientWidth, H = this.house.clientHeight, busy = this.lenses.active
    if (busy || this.inked) { if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k) } const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round'; this.inked = !!busy; if (busy) this.lenses.draw(g, W, H, dt) }
    this.needle()
  }
  // A strip of the horizon. North is where the map has its upper edge, and off is by how much the island has been turned against its map.
  needle() {
    const off = sheetOf(this.world).turn * DEGREE, c = this.compass, W = c.clientWidth, H = c.clientHeight, k = Math.min(devicePixelRatio || 1, 2), v = this.at, turn = this.shows ? 0 : v.turn, found = this.world.wonders.filter(w => this.book.has('wonders', w.key)), key = `${W} ${turn.toFixed(3)} ${v.x.toFixed(1)} ${v.z.toFixed(1)} ${found.length} ${this.lights?.goal ? this.lights.lead.toFixed(1) : ''}`; if (!W || key === this.pointed) return; this.pointed = key
    const to = ['north', 'northwest', 'west', 'southwest', 'south', 'southeast', 'east', 'northeast'][((Math.round((turn - off - Math.PI) / (Math.PI / 4)) % 8) + 8) % 8]; if (to !== this.facing_) { this.facing_ = to; c.setAttribute('aria-label', `Compass. You look ${to}.`) }
    if (c.width !== Math.round(W * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k) } const g = c.getContext('2d'), wide = 118 * DEGREE, at = a => W / 2 - shortWay(a - turn) / wide * W, fade = x => clamp(1 - Math.abs(x / W * 2 - 1) ** 3 * 1.05); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle'
    const base = H - 13, line = (x, y, X, Y, wide) => { for (const [w, c] of [[wide + 3, INK], [wide, PAPER]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke() } }
    for (let x = 0; x < W; x += 8) { g.globalAlpha = fade(x + 4); g.lineCap = 'butt'; g.fillStyle = INK; g.fillRect(x, base - 2.6, 8.5, 5.2); g.fillStyle = PAPER; g.fillRect(x, base - 1.1, 8.5, 2.2) } g.lineCap = 'round'
    for (let d = 0; d < 360; d += 15) { const x = at(Math.PI + off - d * DEGREE); if (x < 0 || x > W) continue; g.globalAlpha = fade(x); const name = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[d]; if (name) { g.beginPath(); g.arc(x, base, 9.5, 0, 7); g.fillStyle = d ? PAPER : RED; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); g.font = '700 13px Literata, serif'; g.fillStyle = d ? INK : PAPER; g.fillText(name, x, base + 1) } else line(x, base - (d % 45 ? 4 : 7), x, base + (d % 45 ? 4 : 7), 1.8) }
    for (const w of found) { const x = at(Math.atan2(w.at[0] - v.x, w.at[1] - v.z)), far = Math.hypot(w.at[0] - v.x, w.at[1] - v.z); if (x < 8 || x > W - 8) continue; const s = mix(27, 16, ease(10, this.world.reach * 1.3, far)); g.globalAlpha = fade(x); const p = (this.paths ??= {})[w.key] ??= new Path2D(markOf(w) ?? ''); g.save(); g.translate(x - s / 2, base - 11 - s); g.scale(s / 48, s / 48); g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = INK; g.stroke(p); g.fillStyle = PAPER; g.fill(p, 'evenodd'); g.restore() }
    if (this.lights?.goal) { const [a, , b] = this.lights.spot(this.lights.lead), x = clamp(at(Math.atan2(a - v.x, b - v.z)), 8, W - 8); g.globalAlpha = 1; g.beginPath(); g.arc(x, base, 5.5, 0, 7); g.fillStyle = '#ffc04a'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke() }
    g.globalAlpha = 1
  }

  // ---------------------------------------------------------------- hands

  listen() {
    // Keys of the walk come first. What nobody takes here goes on to the large view.
    this.el.addEventListener('keydown', e => {
      const writes = e.target.closest?.('[contenteditable], input:not([type=range]):not([type=checkbox]), select, textarea'); this.stir(); if (this.sits && !this.shows) this.sits.since = performance.now()
      if (e.key === 'Escape') { const inner = this.house.querySelector('.viewer') || !this.sheet.hidden || this.film; if (inner || writes) return; e.stopImmediatePropagation(); e.preventDefault(); if (performance.now() - (this.freed ?? -1e9) < 400) return; if (this.fold()) return; if (this.lenses.on) { this.lenses.open(false); return } if (this.sits) { this.sit(false); return } this.leave(); return }
      if (e.ctrlKey || e.metaKey || e.altKey || writes || e.target.closest?.('button, a, [role=tabpanel]') && [' ', 'Enter'].includes(e.key)) return
      if (this.papers && /^(Arrow|Page|Home|End)/.test(e.key)) { e.stopImmediatePropagation(); return }
      const key = e.key.toLowerCase(), act = { m: 'map', j: 'journal', l: 'lens', g: 'light', t: 'lead', x: 'sit', p: 'shot', c: 'more' }[key]
      if (act && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); this.use(act); return }
      if (key === 'y' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); if (this.lenses.active?.key !== 'why') this.lenses.ask(); else this.lenses.key(e); return }
      if (key === ',' || key === '.') { e.preventDefault(); e.stopImmediatePropagation(); this.dial.turn(key === '.' ? .25 : -.25); return }
      if (key === 'e' && !e.repeat && this.offered) { e.preventDefault(); e.stopImmediatePropagation(); this.act_(); return }
      if (key === ' ' && (this.mode === 'walk' || this.led_)) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) { this.held.add('Space'); this.jump() } return }
      if (key === 'b' && !e.repeat && this.gifts.blow() || key === 'n' && !e.repeat && this.mode !== 'follow' && this.gifts.sow()) { e.preventDefault(); e.stopImmediatePropagation(); return }
      if (key === 'k' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); this.pause(!this.paused); return }
      if (key === 'h' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); this.el.classList.toggle('bare'); return }
      if ('1n'.includes(key) && this.mode !== 'follow') { e.stopImmediatePropagation(); return }
      if (this.lenses.key(e)) { e.preventDefault(); e.stopImmediatePropagation() }
    }, { capture: true })
    super.listen(); const { signal } = this.ends, wake = () => this.stir(); for (const n of ['pointermove', 'pointerdown', 'focusin']) this.el.addEventListener(n, e => { if (!document.pointerLockElement) wake(); if (n === 'pointermove') this.aim = document.pointerLockElement ? null : [e.clientX, e.clientY]; if (n === 'pointerdown' && this.shows) this.sit(false) }, { signal, capture: true })
    document.addEventListener('pointerlockchange', () => { wake(); if (document.pointerLockElement) this.aim = null }, { signal })
    // A button that disappears takes the focus along. The keys belong to the walk again then.
    this.el.addEventListener('focusout', () => setTimeout(() => { if (document.activeElement === document.body && this.explore.at === 'walk' && !this.papers) this.hold() }), { signal })
  }
  // Back to the desk. The walk waits there, exactly where it is.
  leave() { if (document.pointerLockElement) document.exitPointerLock(); this.held.clear(); this.fold(); this.explore.toDesk() }
  rest() { this.been.store(); perform(() => {}) }
  wake() { this.last = performance.now(); this.book.begin(this.world); perform(t => this.drive(t), this.actor.who); this.actor.touch(); this.stir(); this.fit(); this.hold() }
  // The walk is over: another world is made, or the reader goes back to the book.
  end() {
    const { book } = this; this.gifts.end(); this.lenses.end(); this.lights?.end(); this.glance.dispose(); this.point.dispose(); clearTimeout(this.later_); clearTimeout(this.unname); clearTimeout(this.hush); this.items.length = 0; this.been.store(); book.show(false); book.el.remove(); book.leave(); this.y = scrollY; this.before = null; super.leave()          // the page stays where it is, and the pictures stay in the journal
  }
}

// ---------------------------------------------------------------- the hour

// A small wheel with a day on it. Drag it, or let the day pass by itself.
class Dial {
  constructor(walk) {
    this.walk = walk; this.canvas = el('canvas', { 'aria-hidden': 'true' }); this.out = el('output', {}); this.input = el('input', { type: 'range', min: 0, max: 24, step: .25, 'aria-label': 'The hour of the day', oninput: () => this.set(+this.input.value) })
    this.pass = el('button', { type: 'button', 'aria-pressed': 'false', title: 'Let the day pass by itself', 'aria-label': 'Let the day pass by itself', onclick: () => { walk.passing = !walk.passing; walk.dusk = false; this.pass.setAttribute('aria-pressed', walk.passing) } }, icon('M4 2h10M4 16h10M5 2c0 5 8 5 8 7s-8 2-8 7M13 2c0 5-8 5-8 7')); this.el = el('div', { class: 'x-hour' }, this.canvas, this.out, this.pass, this.input)
    let from = null; const c = this.canvas, angle = e => { const b = c.getBoundingClientRect(); return Math.atan2(e.clientX - b.left - b.width / 2, b.top + b.height / 2 - e.clientY) }
    c.addEventListener('pointerdown', e => { from = angle(e); c.setPointerCapture(e.pointerId); walk.stir() }); c.addEventListener('pointermove', e => { if (from === null) return; const a = angle(e); this.turn(-shortWay(a - from) / Math.PI * 12); from = a; walk.stir() }); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { from = null })
  }
  set(h) { const { now } = this.walk.world; if (!now) return; now.hour = ((h % 24) + 24) % 24; this.walk.actor.touch(); this.walk.stir() }
  turn(by) { this.set(this.walk.hour + by) }
  look() {
    const h = this.walk.hour, key = h.toFixed(2); if (key === this.shown || !this.canvas.clientWidth) return; this.shown = key; this.out.textContent = clockOf(h); this.input.value = h
    const c = this.canvas, W = c.clientWidth, k = Math.min(devicePixelRatio || 1, 2); if (c.width !== Math.round(W * k)) c.width = c.height = Math.round(W * k); const g = c.getContext('2d'), R = W / 2; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, W); g.translate(R, R); g.lineCap = g.lineJoin = 'round'
    // The wheel turns below a fixed mark at the top. Its bright part is the day.
    g.beginPath(); g.arc(0, 0, R - 2, 0, 7); g.fillStyle = PAPER; g.fill(); g.save(); g.clip(); g.rotate(-h / 12 * Math.PI); const slice = (a, b, color) => { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, a / 12 * Math.PI - Math.PI / 2, b / 12 * Math.PI - Math.PI / 2); g.closePath(); g.fillStyle = color; g.fill() }
    slice(0, 24, '#2f2a69'); slice(4.6, 20.4, '#8a5f94'); slice(5.6, 19.2, '#ff9a6b'); slice(6.8, 18, '#ffe3a3'); g.fillStyle = '#ffc04a'; g.strokeStyle = INK; g.lineWidth = 1.6; g.save(); g.rotate(12.4 / 12 * Math.PI); g.translate(0, -R * .6); g.beginPath(); g.arc(0, 0, R * .17, 0, 7); g.fill(); g.stroke(); g.restore(); g.save(); g.rotate(.4 / 12 * Math.PI); g.translate(0, -R * .6); g.beginPath(); g.arc(0, 0, R * .16, .6, 5.2); g.quadraticCurveTo(-R * .02, 0, R * .13, R * .09); g.fillStyle = PAPER; g.fill(); g.stroke(); g.restore()
    for (let i = 0; i < 24; i++) { g.save(); g.rotate(i / 12 * Math.PI); g.beginPath(); g.moveTo(0, -R + 3); g.lineTo(0, -R + (i % 6 ? 6 : 10)); g.lineWidth = i % 6 ? 1 : 2; g.strokeStyle = i > 6 && i < 18 ? INK : PAPER; g.stroke(); g.restore() } g.restore()
    g.beginPath(); g.arc(0, 0, R - 2, 0, 7); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.moveTo(-5.5, -R); g.lineTo(5.5, -R); g.lineTo(0, -R + 9); g.closePath(); g.fillStyle = RED; g.fill(); g.lineWidth = 1.8; g.stroke(); g.setTransform(1, 0, 0, 1, 0, 0)
  }
}
