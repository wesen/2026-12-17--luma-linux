// The page in the glasses: the night island for two eyes, following the head.
import '../lib/even.js'
import * as T from 'three'
import {compile, compiler} from '../lib/reverie.js'
import {BridgeGlasses, stereoControls} from '../../viture-web3d/web/xr.js'
import {Pilot, rotate, yawOf, type Vec} from '../../reverie/luma/pilot.ts'
import {Budget, SIZES} from '../../reverie/luma/schedule.ts'
import {Stopwatch} from '../../reverie/luma/stopwatch.ts'
import {BACK, Board, INK, QUIET, WARM, letters, panel, px} from './board.ts'
import {TwoEyes, type Head, type View} from './eyes.js'
import {Game, STEP, type News} from './game.ts'
import {Input, Keyboard, type Act} from './input.ts'
import {EYES, START, bells, ground, island, sees, strayed} from './island.js'
import {LOOKS} from './looks.js'
import {Menu, next} from './menu.ts'
import {Turns} from './turns.ts'

const params = new URLSearchParams(location.search)
const gl = TwoEyes.card, canvas = gl.domElement
canvas.setAttribute('aria-label', 'A night island'); document.body.prepend(canvas)

// Every 3D mode of the glasses is two pictures side by side. The alignment is the one that the other programs for the glasses save.
const wide = () => innerWidth > innerHeight * 3
const state = {stereo: wide(), ipdMm: Number(params.get('ipd')) || 63}, optics = stereoControls(state)
const view = ():View => ({
  width: Math.round(innerWidth * devicePixelRatio / (state.stereo ? 2 : 1)), height: Math.round(innerHeight * devicePixelRatio),
  ipd: state.stereo ? optics.separation : 0, x: state.stereo ? optics.x * devicePixelRatio : 0, y: state.stereo ? optics.y * devicePixelRatio : 0,
})
const bridge = new BridgeGlasses(`ws://${location.hostname}:${params.get('ws') || 8765}`, () => {}, () => {}); bridge.start()

// What the wearer chose and wants to keep.
const KEPT = 'worlds.luma', names = Object.keys(LOOKS), TURNS = [15, 30, 45], PACES = [.7, 1, 1.4], PACE = ['slow', 'normal', 'fast']
const mine = {look: 'ink', size: 0, turn: 30, pace: 1}
try {
  const kept = JSON.parse(localStorage.getItem(KEPT) ?? '{}')
  if (names.includes(kept.look)) mine.look = kept.look
  if ([0, ...SIZES].includes(kept.size)) mine.size = kept.size
  if (TURNS.includes(kept.turn)) mine.turn = kept.turn
  if (PACES.includes(kept.pace)) mine.pace = kept.pace
} catch { /* A blocked or damaged store must not keep the world from opening. */ }
if (names.includes(params.get('look') ?? '')) mine.look = params.get('look')!
const keep = () => { budget.pinned = mine.size; try { localStorage.setItem(KEPT, JSON.stringify(mine)) } catch { /* It still works until the page closes. */ } }

const pilot = new Pilot(EYES), turns = new Turns(), budget = new Budget(), input = new Input([new Keyboard(window, () => optics.calibrating)])
budget.pinned = mine.size

// The world. All of it is built here, before the first picture.
await compiler()
let game = new Game(strayed(), strayed(), ground.floorY)                // the parts ask about their lights while they are built, before anybody knows where the lamps hang
const made = island(() => game), graph = compile(made.part, {seed: made.where.state.seed, ground: made.where.state.ground} as never), stage = new TwoEyes(made.where)
const lamps = bells(graph), begin = () => { game = new Game(strayed(), lamps, ground.floorY, sees); pilot.place(START.x, START.z, START.turn, ground); pilot.recenter() }
begin(); stage.show(graph)

// What stands in front of the world: the menu, a note, and a ring around what the gaze rests on.
const WIDE = 1.3, ROW = .108, TOP = .13
const menu = new Menu([
  {label: 'Look', value: () => mine.look, change: way => { mine.look = next(names, mine.look, way); keep() }},
  {label: 'Sharpness', value: () => mine.size ? Math.round(mine.size * 100) + '%' : 'automatic', change: way => { mine.size = next([0, ...SIZES], mine.size, way); keep() }},
  {label: 'Depth', value: () => optics.depth + '%', change: way => { optics.depth += 10 * way }},
  {label: 'Turning', value: () => mine.turn + '°', change: way => { mine.turn = next(TURNS, mine.turn, way); keep() }},
  {label: 'Walking', value: () => PACE[PACES.indexOf(mine.pace)], change: way => { mine.pace = next(PACES, mine.pace, way); keep() }},
  {label: 'Look straight ahead from here', use: () => { pilot.recenter(); openMenu(true) }},
  {label: 'Begin the evening again', use: () => { begin(); menu.toggle(false); note('Six lights have strayed.', 'Look at one and press E.', 7) }},
])
const board = new Board(WIDE, TOP + menu.rows.length * ROW + .09), slip = new Board(1.1, .2)
const ring = new T.Mesh(new T.RingGeometry(.86, 1, 48), new T.MeshBasicMaterial({color: new T.Color().setHex(0xffd08a, T.LinearSRGBColorSpace), transparent: true, depthTest: false, toneMapped: false, side: T.DoubleSide})); ring.visible = false
stage.front.add(ring, slip.mesh, board.mesh)
const status = {fps: 0, worlds: 0, scale: 0, cost: {step: 0, eye: 0, show: 0}, tracking: 'missing' as 'missing' | 'unsteady' | 'steady'}

function openMenu(open:boolean) {
  menu.toggle(open)
  const {position, quaternion} = pilot.head(); board.stand(position, yawOf(quaternion), 2, .03)
}
function drawBoard() {
  board.mesh.visible = menu.open; if (!menu.open) return
  const foot = `${status.fps} pictures a second, world ${status.worlds}, at ${Math.round(status.scale * 100)}%`
  board.draw(JSON.stringify([menu.chosen, menu.rows.map(r => r.value?.()), foot]), c => {
    panel(c, .004, .004, WIDE - .008, board.tall - .008, BACK, '#35527a'); c.textBaseline = 'middle'
    c.font = letters(.044, 600); c.fillStyle = INK; c.textAlign = 'left'; c.fillText('Night island', px(.06), px(TOP / 2 + .008))
    c.font = letters(.026); c.fillStyle = QUIET; c.textAlign = 'right'; c.fillText('↑ ↓ choose   ← → change   E use   M close', px(WIDE - .06), px(TOP / 2 + .01))
    menu.rows.forEach((row, i) => {
      const y = TOP + i * ROW, on = i === menu.chosen
      if (on) panel(c, .03, y + .006, WIDE - .06, ROW - .012, '#24405f', WARM)
      c.font = letters(.040); c.fillStyle = INK; c.textAlign = 'left'; c.fillText(row.label, px(.06), px(y + ROW / 2))
      if (row.value) { c.fillStyle = on ? WARM : QUIET; c.textAlign = 'right'; c.fillText(on ? `‹  ${row.value()}  ›` : row.value(), px(WIDE - .06), px(y + ROW / 2)) }
    })
    c.font = letters(.026); c.fillStyle = QUIET; c.textAlign = 'left'; c.fillText(foot, px(.06), px(board.tall - .045))
  })
}
let until = 0, noteTurn = 0
function note(title:string, text = '', seconds = 4) {
  slip.draw(title + '\n' + text, c => {
    panel(c, .004, .004, 1.092, .192, BACK, '#35527a'); c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = letters(.042, 600); c.fillStyle = INK; c.fillText(title, px(.55), px(text ? .068 : .1)); c.font = letters(.034); c.fillStyle = QUIET; c.fillText(text, px(.55), px(.134))
  })
  if (performance.now() > until) noteTurn = yawOf(pilot.head().quaternion)
  until = performance.now() + seconds * 1000
}
const shortWay = (a:number) => Math.atan2(Math.sin(a), Math.cos(a))
function arrange(now:number) {
  const {position, quaternion} = pilot.head(), looking = yawOf(quaternion)
  if (menu.open) { const at = board.hit(position, quaternion), row = at ? Math.floor((at[1] - TOP) / ROW) : -1; menu.point(row >= 0 && row < menu.rows.length ? row : -1) }
  drawBoard()
  // A note follows the head only when the head has turned far away from it.
  slip.mesh.visible = now < until && !menu.open
  if (slip.mesh.visible) { const off = shortWay(noteTurn - looking); if (Math.abs(off) > .1) noteTurn = looking + Math.sign(off) * .1; slip.stand(position, noteTurn, 2, .17); slip.mesh.material.opacity = Math.min(1, (until - now) / 400) }
  const t = game.target, at = t && (t.kind === 'light' ? game.lights : game.lamps)[t.index].at
  ring.visible = !!at && !menu.open
  if (at) { const far = Math.hypot(...at.map((v, i) => v - position[i])); ring.position.set(...at); ring.scale.setScalar(Math.max(t!.kind === 'light' ? .16 : .32, far * .022)); ring.lookAt(...position); ring.updateMatrixWorld() }
}

// The same things happen whichever device asked for them.
let use = false
const DO:Partial<Record<Act, () => void>> = {
  use: () => { use = true }, left: () => { pilot.body.turn += mine.turn * Math.PI / 180 }, right: () => { pilot.body.turn -= mine.turn * Math.PI / 180 },
  recenter: () => { pilot.recenter(); note('Straight ahead is here', '', 1.5) }, level: () => { pilot.recenter(true); note('This is level', '', 1.5) },
  look: () => { mine.look = next(names, mine.look, 1); keep(); note(mine.look, '', 1.5) },
}
function act(all:Act[]) { for (const a of all) if (a === 'menu') openMenu(!menu.open); else if (!menu.act(a)) DO[a]?.() }
const SAY:Record<News, () => void> = {
  taken: () => { if (game.burning === 0 && game.carried.length === 1) note('It comes along.', 'Look at a dark lamp and press E.', 6) },
  given: () => {}, lit: () => { if (game.burning < lamps.length) note(`${game.burning} of ${lamps.length} lamps burn`, '', 2.5) },
  awake: () => note('The old tree is awake.', '', 8),
}

// One moment of the world: move everything, then draw it for the left and the right eye.
const away = {at: {x: 99, y: 0, z: 99}, on: false}, watch = {step: new Stopwatch(gl.getContext() as WebGL2RenderingContext), eye: new Stopwatch(gl.getContext() as WebGL2RenderingContext), show: new Stopwatch(gl.getContext() as WebGL2RenderingContext)}
const asHead = (h:{position:Vec, quaternion:number[]}):Head => ({position: new T.Vector3(...h.position), quaternion: new T.Quaternion(...h.quaternion as [number, number, number, number]).normalize()})
let clock = 0, owed = 0, moved = 0, pairs = 0
function step(now:number) {
  const dt = Math.min(.1, (now - moved) / 1000); moved = now
  const {position, quaternion} = pilot.head(), gaze = {eye: position, way: rotate(quaternion, [0, 0, -1]), turn: yawOf(quaternion)}
  for (owed += dt; owed >= STEP; owed -= STEP) { for (const n of game.step(gaze, use)) SAY[n](); use = false }
  clock += dt
  stage.settings.style = LOOKS[mine.look]
  stage.tick(clock, dt, away)
  aim()
  if (turns.shadows) stage.sun()
}
// Where the head will be when the pair is in front of the eyes: about three refreshes from now.
const aim = () => stage.hold(asHead(pilot.head(3 * (period || 16.7) / 1000 / budget.jobs)), view(), budget.scale)
function work(now:number) {
  const job = turns.next()
  if (job === 'step') return watch.step.run(() => step(now))
  if (job === 'left') aim()
  watch.eye.run(() => stage.world(job === 'left' ? 0 : 1)); if (job === 'right') pairs++
}

let period = 0, quiet:number[] = [], last = 0, refreshes = 0, toldAt = 0, seenPose = false
addEventListener('resize', () => { state.stereo = wide(); optics.sync(); period = 0; quiet = [] })
function refresh(now:number) {
  requestAnimationFrame(refresh)
  const gap = now - last, dt = Math.min(.1, gap / 1000); last = now; refreshes++
  if (bridge.last) { pilot.observe(bridge.last); if (!seenPose && !bridge.last.s) { seenPose = true; pilot.recenter() } }       // wherever the wearer looks first is forward
  act(input.acts())
  if (!menu.open) pilot.walk(dt, input.walk(), ground, mine.pace)
  if (!stage.ready) { moved = now; do work(now); while (!stage.ready); turns.restart() }                                          // the first pair also builds the programs of the graphics chip
  else if (!period) { quiet.push(gap); if (quiet.length > 24) period = quiet.sort((a, b) => a - b)[quiet.length >> 1]; moved = now }
  else for (let i = 0; i < budget.jobs; i++) work(now)
  arrange(now)
  watch.show.run(() => stage.present(asHead(pilot.head()), view(), state.stereo))
  if (now - toldAt > 1000) tell(now)
}
function tell(now:number) {
  const seconds = (now - toldAt) / 1000, cost = {step: watch.step.read(), eye: watch.eye.read(), show: watch.show.read()}
  if (period && pairs > 4) budget.judge(cost.eye, cost.show, period)
  const fresh = bridge.open && bridge.last && performance.now() - bridge.lastAt < 500
  Object.assign(status, {fps: Math.round(refreshes / seconds), worlds: Math.round(pairs / seconds), scale: budget.scale, cost, tracking: !fresh ? 'missing' : bridge.last.s ? 'unsteady' : 'steady'})
  if (status.tracking === 'missing' && now > 6000 && !params.has('still')) note('No head tracking', 'Check the cable and the tracking window.', 2)
  refreshes = pairs = 0; toldAt = now
}
note('Six lights have strayed.', 'Look at one and press E.   M is the menu.', 9)
// For tests and for a look from the console.
Object.assign(window, {worlds: {ground, get game() { return game }, get period() { return period }, get noted() { return slip.mesh.visible }, pilot, stage, budget, menu, mine, optics, status, ring, board, slip, begin, T, view}})
requestAnimationFrame(refresh)
