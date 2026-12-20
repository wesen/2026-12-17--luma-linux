// The page in the glasses: Reverie's world for two eyes, following the head.
import * as T from 'three'
import {createReverieEngine, invent, lands, recipe, type Frame, type Settings, type View} from 'engine'
import {BridgeGlasses, stereoControls} from '../../viture-web3d/web/xr.js'
import {EYE, Pilot} from './pilot.ts'
import {Menu} from './menu.ts'
import {Budget, Schedule} from './schedule.ts'
import {channel, type Status, type ToWorld} from './talk.ts'
import {LOOKS, ROWS, allowed, rowOf, type Key, type Values} from './tune.ts'
import './world.css'
import '../../viture-web3d/web/optics.css'

const params = new URLSearchParams(location.search), $ = (s:string) => document.querySelector<HTMLElement>(s)!
const canvas = document.querySelector('canvas')!
const gl = canvas.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'high-performance'})!
const engine = createReverieEngine(T, canvas, gl), {eyes} = engine
const pilot = new Pilot(), schedule = new Schedule(), budget = new Budget()

// Every 3D mode of the glasses is two pictures side by side.
const wide = () => innerWidth > innerHeight * 3
const state = {stereo: wide(), ipdMm: Number(params.get('ipd')) || 63}
const optics = stereoControls(state)
const view = ():View => ({
  width: Math.round(innerWidth * devicePixelRatio / (state.stereo ? 2 : 1)), height: Math.round(innerHeight * devicePixelRatio),
  ipd: state.stereo ? optics.separation : 0, x: state.stereo ? optics.x * devicePixelRatio : 0, y: state.stereo ? optics.y * devicePixelRatio : 0,
})

let noteTimer = 0
function note(title:string, text = '', seconds = 4) {
  const box = $('#note'), one = document.createElement('section')
  const b = document.createElement('b'), p = document.createElement('p')
  b.textContent = title; p.textContent = text; one.append(b, p)
  box.replaceChildren(one, ...state.stereo ? [one.cloneNode(true)] : [])
  box.classList.add('on'); clearTimeout(noteTimer)
  noteTimer = window.setTimeout(() => box.classList.remove('on'), seconds * 1000)
}

const bridge = new BridgeGlasses(`ws://${location.hostname}:${params.get('ws') || 8765}`, () => {}, () => {})
bridge.start()
const tracking = ():Status['tracking'] => !bridge.open || !bridge.last || performance.now() - bridge.lastAt > 500 ? 'missing' : bridge.last.s ? 'unsteady' : 'steady'

let settings:Settings, clock = 10, paused = false, seenPose = false
let growing:'' | 'here' | 'elsewhere' = ''

// What the wearer changed and wants to keep. Worlds bring their own values for the rest.
const KEPT = 'reverie.luma'
let mine:Partial<Values> = {}, sown:Partial<Values> = {}, sowing = 0
try {
  for (const [key, value] of Object.entries(JSON.parse(localStorage.getItem(KEPT) ?? '{}'))) {
    const row = ROWS.find(r => r.key === key && r.lasting), good = row && allowed(row, value)
    if (good !== undefined) mine = {...mine, [key]: good}
  }
} catch { /* A blocked or damaged store must not keep the world from opening. */ }
const value = <K extends Key>(key:K) => (key === 'depth' ? optics.depth : sown[key] ?? settings[key]) as Values[K]
function change(key:Key, to:unknown) {
  const row = rowOf(key), good = row && allowed(row, to)
  if (good === undefined) return
  if (key === 'depth') optics.depth = good as number
  else if (row.regrow) {                                                // wait until the wearer stops turning it
    sown = {...sown, [key]: good}
    clearTimeout(sowing)
    sowing = window.setTimeout(() => { settings = {...settings, ...sown}; sown = {}; growing ||= 'here'; schedule.restart() }, 700)
  } else settings = {...settings, [key]: good}                          // a new object: both eyes of a pair keep the old one
  if (row.lasting) {
    mine = {...mine, [key]: good}
    try { localStorage.setItem(KEPT, JSON.stringify(mine)) } catch { /* It still works until the page closes. */ }
  }
  budget.pinned = value('size')
  drawMenu()
}
/** Everything as this world came, with nothing of the wearer's. The place and the alignment stay. */
function reset() {
  for (const {key} of ROWS) if (key !== 'depth' && value(key) !== came[key]) change(key, came[key])
  mine = {}
  try { localStorage.removeItem(KEPT) } catch { /* as above */ }
  optics.depth = 100
  drawMenu()
}
let came:Settings, going = '', hinted = false
function drawMenu() {
  const focal = Math.hypot(innerWidth / 2, innerHeight) / 2 / Math.tan(26 * Math.PI / 180)
  $('#menu').style.setProperty('--near', (state.stereo ? focal * optics.separation / 2 * (1 / 2.5 - 1 / 4) : 0) + 'px')
  menu.draw(state.stereo ? 2 : 1, going)
}
const menu = new Menu($('#menu'), value, change, reset)
function arrive(to:Settings) {
  came = {...to, ...LOOKS}
  clearTimeout(sowing); sown = {}
  settings = {...came, ...mine}
  budget.pinned = value('size')
  growing = 'elsewhere'
  schedule.restart()
  const land = lands[settings.realm]
  note(land.name, (settings.seed === land.seed ? land.description : `Grown from seed ${settings.seed}.`) + (hinted ? '' : ' Press M for the menu.'), 5)
  hinted = true
}
const visit = (realm:number, seed?:number) => arrive(recipe((realm + lands.length) % lands.length, seed))

/** Stands a few steps from the closest animals, facing them. */
function animals() {
  const {x, z} = pilot.body
  const near = engine.sightings.map(g => ({...g.center, y: g.members.reduce((sum, m) => sum + m.position.y, 0) / g.members.length, away: Math.hypot(g.center.x - x, g.center.z - z)})).filter(g => g.away > 6).sort((a, b) => a.away - b.away)[0]
  if (!near) return note('No other animals near here', 'Walk on, or press L again later')
  // Try places around them, starting on this side, until nothing stands in between.
  const from = Math.atan2(x - near.x, z - near.z), ray = new T.Raycaster(), middle = new T.Vector3(near.x, near.y, near.z)
  const bodies = new Set<T.Object3D>(engine.sightings.flatMap(g => g.members.map(m => m.rig.mesh)))       // they may hide each other
  let best = {x, z, clear: -1}
  for (const turn of [0, .6, -.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6, Math.PI]) {
    const [X, Z] = engine.constrain(near.x + Math.sin(from + turn) * 5, near.z + Math.cos(from + turn) * 5, 2)
    const eye = new T.Vector3(X, engine.floorY(X, Z) + EYE, Z), way = middle.clone().sub(eye), far = way.length()
    ray.set(eye, way.normalize()); ray.far = far - 1.2
    const hit = ray.intersectObject(engine.world, true).find(h => h.object instanceof T.Mesh && !bodies.has(h.object))
    const clear = hit ? hit.distance / far : 1
    if (clear > best.clear) best = {x: X, z: Z, clear}
    if (clear === 1) break
  }
  pilot.place(best.x, best.z, Math.atan2(best.x - near.x, best.z - near.z), engine)
  pilot.recenter()
}

const held = new Set<string>()
addEventListener('keydown', e => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  const key = e.key.toLowerCase()
  if (!optics.calibrating && menu.key(key)) { e.preventDefault(); return drawMenu() }
  if ('wasdeq'.includes(key) || key === 'shift') { held.add(key); return }
  if (e.repeat) return
  const acts:Record<string, () => void> = {
    arrowleft: () => { pilot.body.turn += value('turn') * Math.PI / 180 }, arrowright: () => { pilot.body.turn -= value('turn') * Math.PI / 180 },
    m: () => { if (!optics.calibrating) { menu.toggle(); drawMenu() } },
    c: () => menu.toggle(false),
    r: () => { pilot.recenter(e.shiftKey); note(e.shiftKey ? 'This is level' : 'Recentered', '', 1.2) },
    x: () => change('room', value('room') ? 0 : 1), n: () => visit(settings.realm + 1), b: () => visit(settings.realm - 1),
    l: animals, ' ': () => { paused = !paused },
    f: () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()),
  }
  if (acts[key]) { e.preventDefault(); acts[key]() }
})
addEventListener('keyup', e => held.delete(e.key.toLowerCase()))
addEventListener('blur', () => held.clear())

const air = channel()
air.onmessage = ({data}:MessageEvent<ToWorld>) => {
  switch (data.do) {
    case 'visit': return visit(data.realm, data.seed)
    case 'invent': return arrive(invent(Math.floor(Math.random() * 1e6)))
    case 'set': return change(data.key, data.value)
    case 'reset': return reset()
    case 'recenter': pilot.recenter(); return note('Recentered', '', 1.2)
    case 'animals': return animals()
    case 'pause': paused = !paused; return
    case 'key': dispatchEvent(new KeyboardEvent(data.down ? 'keydown' : 'keyup', {key: data.key, code: data.code, shiftKey: data.shift, repeat: data.repeat, cancelable: true}))
  }
}

/** Times a piece of drawing on the processor and, some refreshes later, on the graphics chip. */
class Stopwatch {
  private ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  private open:WebGLQuery[] = []
  private cpu:number[] = []
  private gpu:number[] = []
  run(work:() => void) {
    const query = this.ext && this.open.length < 8 ? gl.createQuery() : null, began = performance.now()
    if (query) gl.beginQuery(this.ext!.TIME_ELAPSED_EXT, query)
    work()
    if (query) { gl.endQuery(this.ext!.TIME_ELAPSED_EXT); this.open.push(query) }
    this.cpu.push(performance.now() - began)
  }
  /** The median of the slower of the two since the last time it was asked. */
  read() {
    while (this.open.length && gl.getQueryParameter(this.open[0], gl.QUERY_RESULT_AVAILABLE)) {
      const query = this.open.shift()!
      if (!gl.getParameter(this.ext!.GPU_DISJOINT_EXT)) this.gpu.push(gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6)
      gl.deleteQuery(query)
    }
    const middle = (v:number[]) => v.sort((a, b) => a - b)[v.length >> 1] ?? 0, cost = Math.max(middle(this.cpu), middle(this.gpu))
    this.cpu = []; this.gpu = []
    return cost
  }
}
const drawing = new Stopwatch(), showing = new Stopwatch()

// The refresh interval, learned while nothing else is going on.
let period = 0, quiet:number[] = []
addEventListener('resize', () => { state.stereo = wide(); period = 0; quiet = [] })

const turn = new T.Quaternion()
let moment:Frame, last = performance.now(), refreshes = 0, pairs = 0, toldAt = last
function begin() {
  const ahead = pilot.head(3 * (period || 16.7) / 1000 / budget.jobs)
  moment = {
    settings, time: clock, body: {x: pilot.body.x, z: pilot.body.z}, view: view(), scale: budget.scale,
    head: {position: new T.Vector3(...ahead.position), quaternion: new T.Quaternion(...ahead.quaternion).normalize()},
  }
}
let frozen = false
function refresh(now:number) {
  if (frozen) return
  requestAnimationFrame(refresh)
  const dt = Math.min(.1, (now - last) / 1000), gap = now - last
  last = now; refreshes++
  if (bridge.last) {
    pilot.observe(bridge.last)
    if (!seenPose && !bridge.last.s) { seenPose = true; pilot.recenter() }       // wherever the wearer looks first is forward
  }
  eyes.plan(settings, pilot.body)
  if (growing) {
    // Nothing to see yet: keep the glasses clear, and build the nearest tiles first.
    const until = performance.now() + 9
    while (eyes.bare && performance.now() < until) eyes.tile(settings)
    if (!eyes.bare) {
      const {x, z, turn} = growing === 'here' ? pilot.body : {x: settings.x, z: settings.z, turn: settings.yaw}
      pilot.place(x, z, turn, engine); growing = ''
    }
  } else if (!period) {
    quiet.push(gap)
    if (quiet.length > 24) period = quiet.sort((a, b) => a - b)[quiet.length >> 1]
  } else {
    pilot.walk(dt, held, engine, value('pace'))
    if (!paused) clock += dt
    for (let i = 0; i < budget.jobs; i++) {
      const job = schedule.next(eyes.waiting > 0)
      if (job === 'tile') eyes.tile(settings)
      else if (job === 'left') { begin(); drawing.run(() => eyes.world(0, moment)) }
      else { drawing.run(() => eyes.world(1, moment)); pairs++ }
    }
  }
  showing.run(() => eyes.show(turn.set(...pilot.head().quaternion).normalize(), view(), state.stereo))
  if (now - toldAt > 1000) tell((now - toldAt) / 1000, now)
}
function tell(seconds:number, now:number) {
  const cost = {world: drawing.read(), show: showing.read()}
  if (period && pairs > 4) budget.judge(cost.world, cost.show, period)
  const {x, z} = pilot.body
  const status:Status = {
    at: 'status', realm: settings.realm, name: lands[settings.realm].name, seed: settings.seed, paused,
    values: Object.fromEntries(ROWS.map(r => [r.key, value(r.key)])) as Values, stereo: state.stereo,
    fps: Math.round(refreshes / seconds), worlds: Math.round(pairs / seconds), scale: budget.scale, cost, tracking: tracking(), loading: eyes.waiting,
    nearby: engine.sightings.map(g => ({g, away: Math.hypot(g.center.x - x, g.center.z - z)})).filter(g => g.away < 24).sort((a, b) => a.away - b.away)
      .slice(0, 2).flatMap(({g, away}) => g.members.map(m => ({name: m.plan.name, task: m.task, away}))),
  }
  air.postMessage(status)
  going = `${status.fps} pictures a second, world ${status.worlds}, at ${Math.round(status.scale * 100)}%`
  drawMenu()
  if (tracking() === 'missing' && !params.has('still')) note('No head tracking', 'Check the cable and the tracking window', 2)
  refreshes = pairs = 0; toldAt = now
}

visit(Number(params.get('realm') ?? 4), params.has('seed') ? Number(params.get('seed')) : undefined)
// For tests and for a look from the console.
Object.assign(window, {luma: {engine, pilot, budget, optics, menu, value, change, T, view, get moment() { return moment }, get settings() { return settings }, get period() { return period }, freeze() { frozen = true }}})
requestAnimationFrame(refresh)
