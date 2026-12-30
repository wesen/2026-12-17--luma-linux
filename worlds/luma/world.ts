// The page in the glasses, and in a window without them: a world for two eyes, or for one picture. One wanders, looks, takes photos and writes notes.
// Which world it is, the html says: data-world="six" for the six small lands, "long" for the long one and "visit" for an installed scene.
import '../lib/even.js'
import * as T from 'three'
import {compiler} from '../lib/reverie.js'
import {prints} from '../lib/prints.js'
import {BridgeGlasses, stereoControls} from '../../viture-web3d/web/xr.js'
import {Pilot, rotate, yawOf, type Quat, type Vec} from '../../reverie/luma/pilot.ts'
import {Budget, SIZES} from '../../reverie/luma/schedule.ts'
import {Dashboard} from './dashboard.ts'
import {watch as localHooks} from '../lib/watch.js'
import {Stopwatch} from '../../reverie/luma/stopwatch.ts'
import {BACK, Board, EDGE, INK, QUIET, WARM, letters, lines, panel, px} from './board.ts'
import {TwoEyes, type Head, type View} from './eyes.js'
import {Input, Keyboard, type Act} from './input.ts'
import {Browser, Files, Journal, now as today} from './journal.ts'
import {Lettering} from './lettering.ts'
import type {LongLand} from './long.ts'
import {LOOKS} from './looks.js'
import {Menu, next, type Row} from './menu.ts'
import type {Land, Realm, Spot} from './realm.ts'
import {Sound} from './sound.ts'
import {EYES, PINS} from './regions.js'
import {AHEAD, Guess, Turns} from './turns.ts'
import {beyond, goalOf, inFrame, lookedAt, through, toward, type Entry, type Goal, type Thing} from './wander.ts'
import {DIAGONAL, Gate, Growing, Mouse, WINDOW, opened, openNext} from './window.ts'

const params = new URLSearchParams(location.search)
const visiting = document.documentElement.dataset.world === 'visit'
const asked = WINDOW && !visiting ? opened() : null
const LONG = (asked?.world ?? document.documentElement.dataset.world) === 'long'
const pilot = new Pilot(EYES)
const trip = visiting ? await (import(new URL('build/visits.js', location.href).href) as Promise<typeof import('./visits.js')>).then(m=>m.visit(params,pilot)) : null
const gl = trip?.card ?? TwoEyes.card, canvas = gl.domElement
canvas.setAttribute('aria-label', trip?.land.title ?? (LONG ? 'A long world to walk through' : 'Six lands to wander through')); document.body.prepend(canvas)

// Every 3D mode of the glasses is two pictures side by side. The alignment is the one that the other programs for the glasses save.
const wide = () => !WINDOW && innerWidth > innerHeight * 3
const state = {stereo: wide(), ipdMm: Number(params.get('ipd')) || 63}, optics = WINDOW ? {calibrating: false, separation: 0, x: 0, y: 0, depth: 0, sync() {}} : stereoControls(state)
const view = ():View => ({
  width: Math.round(innerWidth * devicePixelRatio / (state.stereo ? 2 : 1)), height: Math.round(innerHeight * devicePixelRatio),
  ipd: state.stereo ? optics.separation : 0, x: state.stereo ? optics.x * devicePixelRatio : 0, y: state.stereo ? optics.y * devicePixelRatio : 0, ...(WINDOW ? {diagonal: DIAGONAL} : {}),
})
const bridge = new BridgeGlasses(`ws://${location.hostname}:${params.get('ws') || 8765}`, () => {}, () => {}); if (!WINDOW) bridge.start()

// What the wearer chose and wants to keep.
const KEPT = 'worlds.luma', names = Object.keys(LOOKS), TURNS = [15, 30, 45], PACES = [.7, 1, 1.4], PACE = ['slow', 'normal', 'fast'], MICE = [.5, .75, 1, 1.5, 2]
const mine = {look: 'ink', size: 0, turn: 30, pace: 1, region: '', sound: 80, smooth: true, lends: true, mouse: 1, sights: [] as number[]}
const FASTER = LONG ? 1.6 : 1                               // the long way is long: 2.2 metres a second, and 4.8 for whoever runs
try {
  const kept = JSON.parse(localStorage.getItem(KEPT) ?? '{}')
  if (names.includes(kept.look)) mine.look = kept.look
  if ([0, ...SIZES].includes(kept.size)) mine.size = kept.size
  if (TURNS.includes(kept.turn)) mine.turn = kept.turn
  if (PACES.includes(kept.pace)) mine.pace = kept.pace
  if (Array.isArray(kept.sights)) mine.sights = kept.sights
  if (typeof kept.smooth === 'boolean') mine.smooth = kept.smooth
  if (typeof kept.lends === 'boolean') mine.lends = kept.lends
  if (MICE.includes(kept.mouse)) mine.mouse = kept.mouse
  if (Number.isFinite(kept.sound)) mine.sound = Math.max(0, Math.min(100, kept.sound))
  if (typeof kept.region === 'string') mine.region = kept.region
} catch { /* A blocked or damaged store must not keep the world from opening. */ }
if (names.includes(params.get('look') ?? '')) mine.look = params.get('look')!
const store = (key:string, what:unknown) => { try { localStorage.setItem(key, JSON.stringify(what)) } catch { /* It still works until the page closes. */ } }
const keep = () => { budget.pinned = mine.size; store(KEPT, mine) }

// What the keys mean depends on what the wearer is doing.
type Mode = 'walk' | 'menu' | 'camera' | 'write' | 'journal' | 'map'
let mode:Mode = 'walk'
const turns = new Turns(WINDOW ? 1 : 2), budget = new Budget(), guess = new Guess()
const mouse = WINDOW ? new Mouse(canvas, () => !!gate && !gate.open) : null; let gate:Gate | null = null; if (mouse) mouse.speed = mine.mouse
const input = new Input([new Keyboard(window, () => optics.calibrating || !!gate?.open, key => { if (mode !== 'write') return false; type(key); return true }), ...(mouse ? [mouse] : [])])
budget.pinned = mine.size
const asHead = (h:{position:Vec, quaternion:number[]}):Head => ({position: new T.Vector3(...h.position), quaternion: new T.Quaternion(...h.quaternion as [number, number, number, number]).normalize()})

// ---------------------------------------------------------------- the lands

const front = new T.Scene()                                   // what stands in front of any land: boards, labels, letters, the frame of the camera
const journal = await new Journal(WINDOW ? new Browser() : new Files()).open()
if (!trip) await compiler()
const long = LONG ? await import('./long.ts') : null, realm:Realm = trip ? trip.realm : long ? long.long(front) : (await import('./six.ts')).six(front), ORDER = realm.names
if (trip) trip.land.stage.front = front
const TITLES = {...realm.titles,...(await import('./six.ts')).TITLES, ...(await import('./long.ts')).TITLES}
let land:Land
const watch = {dark: new Stopwatch(gl.getContext() as WebGL2RenderingContext), step: new Stopwatch(gl.getContext() as WebGL2RenderingContext), left: new Stopwatch(gl.getContext() as WebGL2RenderingContext), right: new Stopwatch(gl.getContext() as WebGL2RenderingContext), show: new Stopwatch(gl.getContext() as WebGL2RenderingContext)}

const dashboard = new Dashboard(gl,trip?.watch ?? localHooks,watch)
dashboard.toggle(params.get('perf')==='1')

// How bright the world is shown, from 0 to 1. One arrives in the dark, and then it gets light.
const light = {now: 0, quick: 1.2}
let coming:{name:string, to:{door:number} | Spot} | null = null, loaded = 0
// Keep a simulator's port and the selected eye spacing when changing documents.
function address(query:string, goal?:Goal) {
  const q = new URLSearchParams(query)
  for (const key of ['ws','ipd','tune','perf']) if (params.has(key)) q.set(key, params.get(key)!)
  return toward(q.toString(), goal)
}

const leave = (goal?:Goal) => {
  const [product, id] = goal?.region.split('/') ?? []
  const reader = WINDOW && location.protocol !== 'file:' && location.pathname.endsWith('/the-long-waking.html')
  if ((!WINDOW || trip || reader) && destinations.includes(product)) {
    const q = new URLSearchParams({product, [product === 'book' ? 'scene' : 'code']: id})
    if (WINDOW) q.set('mouse', '1')
    location.href = (reader ? 'walk/' : '') + 'visit.html' + address(q.toString(), goal)
    return
  }
  if (trip && WINDOW) {
    if (goal) return openNext({world: goal.region.startsWith('way/') ? 'long' : 'six', goal}, '../the-long-waking.html')
    location.href = trip.chapter ? '../book/#chapter-'+trip.chapter : '../'
    return
  }
  if (WINDOW) return openNext({world: LONG ? 'six' : 'long', goal})
  const six = trip ? goal && !goal.region.startsWith('way/') : LONG
  location.href = (six ? 'index.html' : 'long.html') + address(trip ? '' : location.search, goal)
}
/** Goes to a land: through one of its arches, or to a place in it. A land that needs time to get ready is entered as soon as it is. */
function enter(name:string, to:{door:number} | Spot = {door: 0}) {
  dashboard.reset()
  land = realm.open(name); if (land.load && loaded < 1) { coming = {name, to}; return }
  pinNotes(); const p = 'door' in to ? realm.start(name, to.door) : to, [x, z] = land.ground.constrain(p.x, p.z)
  land.arrive?.({...p, x, z}); land.clock ||= 1; pilot.place(x, z, p.turn, land.ground); pilot.recenter(); mouse?.level(); was = [x, z]
  land.stage.forget(); turns.restart(); owed = 0; reading = null; mine.region = name; keep(); light.now = 0; light.quick = LONG ? .4 : 1.6; signs.clear()
  growing = land.grow ? {then: () => { if (land.saying) note(land.title, land.saying, 6) }} : null; if (!growing && land.saying) note(land.title, land.saying, 6)
}
/** The land around the wearer grows in the dark, a piece for each picture, and a bar says how far it is. then: what happens when it is there. */
let growing:{then:() => void} | null = null
const bar = WINDOW ? new Growing() : null, titleAt = (to:{door:number} | Spot, name:string) => 'door' in to ? TITLES[name] : TITLES[land.region(to.x, to.z)] ?? TITLES[name]
function sprout(dt:number) {
  const {x, z} = pilot.body, part = land.grow!(WINDOW ? 90 : 20), title = TITLES[land.region(x, z)] ?? land.title, {position, quaternion} = pilot.head(), turn = yawOf(quaternion)
  if (bar) bar.show(title, fromStart ? .85 + .15 * part : part); else if (!signs.now) signs.say({title, text: '', at: [position[0] - 5.5 * Math.sin(turn), position[1] + .1, position[2] - 5.5 * Math.cos(turn)], turn, size: 1.2, seconds: 1e9})
  gate?.mark(false); signs.step(dt, position); show(0)
  if (part >= 1) { const {then} = growing!; growing = fromStart = null; bar ? bar.hide() : signs.end(); then() }
}
let fromStart:true | null = null

// ---------------------------------------------------------------- what stands in front of the world

const WIDE = 1.3, ROW = .108, TOP = .13
let chosenLand = 0
const destinations = ['book', 'understorey', 'ninety-nine']
let destination = destinations.indexOf(ORDER[0].split('/')[0])
const travel:Row[] = trip ? [
  {label: 'Next visit', use: () => { location.search = address(trip.next + (WINDOW ? '&mouse=1' : '')) }},
  {label: 'Visit', value: () => ['Textbook', 'Understorey', 'Ninety-Nine'][destination],
    change: way => { destination = (destination + way + destinations.length) % destinations.length },
    use: () => { location.search = address('?product=' + destinations[destination] + (WINDOW ? '&mouse=1' : '')) }},
] : [
  {label: 'Look', value: () => mine.look, change: way => { mine.look = next(names, mine.look, way); keep() }},
  {label: LONG ? 'Go on from' : 'Go to', value: () => TITLES[ORDER[chosenLand]], change: way => { chosenLand = (chosenLand + way + ORDER.length) % ORDER.length }, use: () => { set('walk'); enter(ORDER[chosenLand]) }},
]
const menu = new Menu([
  ...travel,
  {label: 'Smooth walking', value: () => mine.smooth ? 'on' : 'off', change: () => { mine.smooth = !mine.smooth; keep() }},
  ...(WINDOW ? [{label: 'Mouse', value: () => Math.round(mine.mouse * 100) + '%', change: (way:1 | -1) => { mine.mouse = mouse!.speed = next(MICE, mine.mouse, way); keep() }}] as Row[] : [
  ...(trip ? [] : [{label: 'Right eye', value: () => mine.lends ? 'from the left' : 'drawn alone', change: () => { mine.lends = !mine.lends; keep() }}] as Row[]),
  {label: 'Sharpness', value: () => mine.size ? Math.round(mine.size * 100) + '%' : 'automatic', change: way => { mine.size = next([0, ...SIZES], mine.size, way); keep() }},
  {label: 'Depth', value: () => optics.depth + '%', change: way => { optics.depth += 10 * way }},
  {label: 'Turning', value: () => mine.turn + '°', change: way => { mine.turn = next(TURNS, mine.turn, way); keep() }}] as Row[]),
  {label: 'Walking', value: () => PACE[PACES.indexOf(mine.pace)], change: way => { mine.pace = next(PACES, mine.pace, way); keep() }},
  ...(LONG ? [{label: 'Sound', value: () => mine.sound ? mine.sound + '%' : 'off', change: (way:1 | -1) => { mine.sound = Math.max(0, Math.min(100, mine.sound + 20 * way)); if (sound) sound.volume = mine.sound / 100; keep() }}] as Row[] : []),
  ...(WINDOW ? [] : [{label: 'Look straight ahead from here', use: () => { pilot.recenter(); set('menu') }}] as Row[]),
  {label: trip && WINDOW ? (trip.chapter ? 'Back to chapter' : 'Back to collection') : LONG ? 'Leave for the six small lands' : 'Leave for the long world', use: () => leave()},
])
const KEYS_LINE = trip ? trip.land.saying : WINDOW ? 'E or click about it   P camera   N note   J journal   L look' : 'E about it   P camera   N note   J journal   L look   R straight ahead'
const board = new Board(WIDE, TOP + menu.rows.length * ROW + .15), slip = new Board(1.1, .2), tag = new Board(.9, .1), card = new Board(1.05, .74), paper = new Board(1.1, .42), album = new Board(1.5, 1.1), print = new Board(.74, .53), signs = new Lettering()
const edge = new T.MeshBasicMaterial({color: new T.Color().setHex(0xffe2b0, T.LinearSRGBColorSpace), transparent: true, depthTest: false, toneMapped: false}), frame = new T.Group()
for (const [x, y, w, h] of [[0, .5, 1, .006], [0, -.5, 1, .006], [-.5, 0, .004, 1], [.5, 0, .004, 1], [0, 0, .03, .003], [0, 0, .002, .045]]) { const bar = new T.Mesh(new T.PlaneGeometry(w, h), edge); bar.position.set(x, y, 0); frame.add(bar) }
frame.visible = false
front.add(signs.board.mesh, frame, tag.mesh, slip.mesh, card.mesh, print.mesh, paper.mesh, album.mesh, board.mesh)
const status = {fps: 0, worlds: 0, scale: 0, cost: {step: 0, eye: 0, show: 0}, busy: {} as Record<string, [number, number]>, tracking: 'missing' as 'missing' | 'unsteady' | 'steady'}

const ASPECT = .625, SHARP = 1280, shooter = {wide: .5, q: new T.Quaternion(), taken: 0}
// A window shows more of the world than the glasses, so everything in it looks smaller. What one reads stands nearer there.
const NEARER = WINDOW ? .7 : 1
let target:Thing | null = null, resting = 0, reading:{thing:Thing, at:Vec} | null = null, draft = '', leaf = 0

function set(to:Mode) {
  if (mode === 'menu' || to === 'menu') menu.toggle(to === 'menu')
  mode = to; const {position, quaternion} = pilot.head(), turn = yawOf(quaternion); if (to === 'menu' || to === 'journal' || to === 'write') mouse?.level()
  if (to === 'menu') { chosenLand = Math.max(0, ORDER.indexOf(LONG ? land.region(position[0], position[2]) : mine.region)); board.stand(position, turn, 2.4 * NEARER, .01) }
  if (to === 'map' && trip?.map) {
    album.stand(position, turn, 2.6 * NEARER, .01)
    album.draw('map ' + performance.now(), trip.map)
  }
  if (to === 'journal') { leaf = 0; album.stand(position, turn, 2.6 * NEARER, .01) }
  if (to === 'write') { draft = ''; paper.stand(position, turn, 1.8 * NEARER, .1) }
  if (to === 'camera') { shooter.q.set(...quaternion as [number, number, number, number]); note('E takes the photo', '↑ ↓ closer and wider   P puts the camera away', 5) }
  if (to !== 'walk') reading = null
}
const foot = (c:CanvasRenderingContext2D, on:Board, text:string) => { c.font = letters(.026); c.fillStyle = QUIET; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(text, px(.06), px(on.tall - .05)) }
function drawBoard() {
  const rate = `${status.fps} pictures a second, world ${status.worlds}, at ${Math.round(status.scale * 100)}%`
  board.draw(JSON.stringify([menu.chosen, menu.rows.map(r => r.value?.()), rate]), c => {
    panel(c, .004, .004, WIDE - .008, board.tall - .008, BACK, EDGE); c.textBaseline = 'middle'
    c.font = letters(.044, 600); c.fillStyle = INK; c.textAlign = 'left'; c.fillText(land.title, px(.06), px(TOP / 2 + .008))
    c.font = letters(.026); c.fillStyle = QUIET; c.textAlign = 'right'; c.fillText('↑ ↓ choose   ← → change   E use   M close', px(WIDE - .06), px(TOP / 2 + .01))
    menu.rows.forEach((row, i) => {
      const y = TOP + i * ROW, on = i === menu.chosen
      if (on) panel(c, .03, y + .006, WIDE - .06, ROW - .012, '#24405f', WARM)
      c.font = letters(.040); c.fillStyle = INK; c.textAlign = 'left'; c.fillText(row.label, px(.06), px(y + ROW / 2))
      if (row.value) { c.fillStyle = on ? WARM : QUIET; c.textAlign = 'right'; c.fillText(on ? `‹  ${row.value()}  ›` : row.value(), px(WIDE - .06), px(y + ROW / 2)) }
    })
    c.font = letters(.026); c.fillStyle = INK; c.textAlign = 'left'; c.fillText(KEYS_LINE, px(.06), px(board.tall - .1)); foot(c, board, rate)
  })
}
function drawCard({page}:Thing) {
  card.draw(page.id + page.text, c => {
    panel(c, .004, .004, card.wide - .008, card.tall - .008, BACK, EDGE); c.textAlign = 'left'; c.textBaseline = 'middle'
    c.font = letters(.052, 600); c.fillStyle = INK; c.fillText(page.title, px(.06), px(.075)); c.font = letters(.028); c.fillStyle = WARM; c.fillText(page.group, px(.06), px(.13))
    c.font = letters(.03); c.fillStyle = QUIET; let y = .185; for (const l of lines(c, page.lives, card.wide - .12)) { c.fillText(l, px(.06), px(y)); y += .042 }
    c.fillStyle = INK; c.font = letters(.031); y += .018; for (const l of lines(c, page.text, card.wide - .12)) { c.fillText(l, px(.06), px(y)); y += .044 }
  })
}
function drawPaper() {
  paper.draw(draft, c => {
    panel(c, .004, .004, paper.wide - .008, paper.tall - .008, BACK, WARM); c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = letters(.036); c.fillStyle = INK
    let y = .075; for (const l of lines(c, draft + '▏', paper.wide - .12).slice(-6)) { c.fillText(l, px(.06), px(y)); y += .05 }
    foot(c, paper, 'Write.   Enter leaves the note here   Esc throws it away')
  })
}
const pictures = new Map<string, HTMLImageElement>()
function drawAlbum() {
  const pages = journal.pages; leaf = Math.max(0, Math.min(pages.length - 1, leaf)); const e = pages[leaf], at = e && journal.pictureOf(e)
  let image = at ? pictures.get(at) : undefined
  if (at && !image) { image = new Image(); image.src = at; pictures.set(at, image); if (pictures.size > 12) pictures.delete(pictures.keys().next().value!) }
  const ready = !!image?.complete && image.naturalWidth > 0
  album.draw(JSON.stringify([leaf, pages.length, e, ready]), c => {
    panel(c, .004, .004, album.wide - .008, album.tall - .008, BACK, EDGE); c.textBaseline = 'middle'; c.textAlign = 'left'
    if (!e) { c.font = letters(.044, 600); c.fillStyle = INK; c.fillText('The journal is empty.', px(.08), px(.12)); c.font = letters(.034); c.fillStyle = QUIET; c.fillText('P raises the camera, N writes a note, E tells about what you look at.', px(.08), px(.2)); return foot(c, album, 'J close') }
    if (e.kind === 'photo') { if (ready) c.drawImage(image!, px(.06), px(.06), px(1.38), px(1.38 * ASPECT)) } else { c.font = letters(.046); c.fillStyle = INK; let y = .14; for (const l of lines(c, e.text ?? '', album.wide - .2)) { c.fillText(l, px(.1), px(y)); y += .064 } }
    c.font = letters(.034); c.fillStyle = WARM; c.fillText(e.kind === 'photo' ? e.subjects?.join(', ') || TITLES[e.region] || e.region : 'Note', px(.06), px(.965))
    c.fillStyle = QUIET; c.textAlign = 'right'; c.fillText(`${TITLES[e.region] ?? e.region}   ${e.when.slice(0, 16).replace('T', ' ')}`, px(album.wide - .06), px(.965))
    foot(c, album, `${leaf + 1} of ${pages.length}   ← → leaf through   E go there   J close${journal.kept ? '' : WINDOW ? '   (not saved)' : '   (not saved: start with luma.sh)'}`)
  })
}
let until = 0, noteTurn = 0
function note(title:string, text = '', seconds = 4) {
  slip.draw(title + '\n' + text, c => {
    panel(c, .004, .004, 1.092, .192, BACK, EDGE); c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = letters(.042, 600); c.fillStyle = INK; c.fillText(title, px(.55), px(text ? .068 : .1)); c.font = letters(.034); c.fillStyle = QUIET; c.fillText(text, px(.55), px(.134), px(1.02))
  })
  if (performance.now() > until) noteTurn = yawOf(pilot.head().quaternion)
  until = performance.now() + seconds * 1000
}
const shortWay = (a:number) => Math.atan2(Math.sin(a), Math.cos(a)), gazeOf = (position:Vec, q:Quat) => ({eye: position, way: rotate(q, [0, 0, -1])})
function arrange(now:number, dt:number) {
  const {position, quaternion} = pilot.head(), looking = yawOf(quaternion), gaze = gazeOf(position, quaternion)
  board.mesh.visible = mode === 'menu'; album.mesh.visible = mode === 'journal' || mode === 'map'; paper.mesh.visible = mode === 'write'; frame.visible = mode === 'camera'
  if (mode === 'menu') { const at = board.hit(position, quaternion), row = at ? Math.floor((at[1] - TOP) / ROW) : -1; menu.point(row >= 0 && row < menu.rows.length ? row : -1); drawBoard() }
  if (mode === 'journal') drawAlbum()
  if (mode === 'write') drawPaper()
  // The name of what the gaze rests on, after a moment, just in front of the thing.
  const seen = mode === 'walk' && !reading ? lookedAt(gaze, land.things) : null
  if (seen !== target) { target = seen; resting = 0 } else resting += dt
  tag.mesh.visible = !!target && resting > (LONG ? .7 : .35)
  if (target && tag.mesh.visible) {
    const {title, id} = target.page; tag.draw(title, c => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = letters(.038, 600); const w = Math.min(.88, c.measureText(title).width / px(1) + .15); panel(c, .45 - w / 2, .012, w, .076, BACK, id === 'door' ? WARM : EDGE); c.fillStyle = INK; c.fillText(title, px(.45 - .03), px(.052)); c.font = letters(.03, 600); c.fillStyle = WARM; c.textAlign = 'right'; c.fillText('E', px(.45 + w / 2 - .025), px(.052)) })
    const far = Math.max(1.6, Math.min(7, Math.hypot(...target.at.map((v, i) => v - position[i])) - target.radius)); tag.stand(position, looking, far, -Math.asin(gaze.way[1]) + .11); tag.mesh.scale.setScalar(far / 2); tag.mesh.updateMatrixWorld()
  }
  // The page about a thing stands beside it, until one walks away.
  if (reading && Math.hypot(position[0] - reading.at[0], position[2] - reading.at[2]) > 3) reading = null
  card.mesh.visible = !!reading; if (WINDOW && reading) card.face(position, quaternion, .56, .06, 1.6)
  if (mode === 'camera') {
    shooter.q.slerp(asHead({position, quaternion}).quaternion, 1 - Math.exp(-dt * 7))                           // it is held in the hands, and follows a little later
    const w = 4 * Math.tan(shooter.wide / 2); frame.position.set(0, 0, -2).applyQuaternion(shooter.q).add(new T.Vector3(...position)); frame.quaternion.copy(shooter.q); frame.scale.set(w, w * ASPECT, 1); frame.updateMatrixWorld()
  }
  // The finished photo is shown for a moment.
  print.mesh.visible = now - shooter.taken < 2000 && mode === 'camera'; if (print.mesh.visible) { frame.visible = false; if (WINDOW) print.face(position, quaternion, 0, 0, 1.2); else print.stand(position, looking, 1.7, .02) }
  // A note follows the head only when the head has turned far away from it.
  slip.mesh.visible = now < until && !reading && (mode === 'walk' || mode === 'camera')
  if (slip.mesh.visible) { const off = shortWay(noteTurn - looking); if (Math.abs(off) > .1) noteTurn = looking + Math.sign(off) * .1; if (WINDOW) slip.face(position, quaternion, 0, -.53, 1.5); else slip.stand(position, noteTurn, 2, .17); slip.mesh.material.opacity = Math.min(1, (until - now) / 400) }
}

// ---------------------------------------------------------------- photos and notes

const here = ():Pick<Entry, 'floor' | 'when' | 'region' | 'x' | 'z' | 'turn'> => { const {position: [x, , z], quaternion} = pilot.head(), r = (v:number) => +v.toFixed(2); return {...(trip?.feet && {floor:trip.feet.y}),when: today(), region: land.region(x, z), x: r(x), z: r(z), turn: r(yawOf(quaternion))} }
// A photo is a still picture, so it gets what the world in the glasses must not have: the paper, the canvas and the dark corners.
const STILL:Record<string, unknown> = {ink: prints.ink, paint: (prints as Record<string, unknown>).paint, manga: (prints as Record<string, unknown>).manga, woodcut: (prints as Record<string, unknown>).woodcut, papercut: (prints as Record<string, unknown>).papercut}
let shooting = false
async function shoot() {
  if (shooting) return
  shooting = true
  try {
    const head = {position: new T.Vector3(...pilot.head().position), quaternion: shooter.q.clone()}, way = new T.Vector3(0, 0, -1).applyQuaternion(shooter.q)
    const subjects = inFrame({eye: head.position.toArray() as Vec, way: way.toArray() as Vec}, shooter.wide, land.things.filter(t => t.page.id !== 'door' && t.page.id !== 'pin' && t.page.id !== 'note')), entry:Entry = {kind: 'photo', ...here(), subjects}
    const picture = land.stage.photo(head, shooter.wide, SHARP, SHARP * ASPECT, trip ? land.stage.settings.style : STILL[mine.look] ?? LOOKS[mine.look])
    print.draw('photo ' + performance.now(), c => { panel(c, 0, 0, .74, .53, '#fbf7ea'); c.drawImage(picture, px(.015), px(.015), px(.71), px(.71 * ASPECT)); c.font = letters(.03, 600); c.fillStyle = '#26313f'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(subjects.length ? subjects.join(', ') : land.title, px(.37), px(.494), px(.7)) })
    shooter.taken = performance.now(); until = 0
    const blob = await new Promise<Blob | null>(done => picture.toBlob(done, 'image/jpeg', .92)); if (blob) await journal.photo(entry, blob)
  } finally { shooting = false; moved = performance.now() }
}
function type(key:string) {
  if (key === 'Escape') return set('walk')
  if (key === 'Backspace') draft = [...draft].slice(0, -1).join('')
  else if (key === 'Enter') { const text = draft.trim(); set('walk'); if (text) { void journal.add({kind: 'note', ...here(), text}); pinNotes(); note('The note stays here.', 'J opens the journal', 3) } }
  else if ([...key].length === 1 && draft.length < 280) draft += key
}
/** The newest notes of this land stand where they were written, a step ahead of the writer. */
function pinNotes() {
  const all = journal.entries.filter(e => e.kind === 'note' && (LONG ? ORDER.includes(e.region) : e.region === land.region(0, 0))).slice(-PINS)
  land.pin(all.map(e => { const x = e.x - 1.2 * Math.sin(e.turn), z = e.z - 1.2 * Math.cos(e.turn); return {at: [x, e.floor ?? land.high(x, z), z] as Vec, page: {id: 'pin', title: 'A note', group: 'By your own hand', lives: e.when.slice(0, 16).replace('T', ' '), text: e.text ?? ''}} }))
}
function about(thing:Thing) {
  const {position, quaternion} = pilot.head(), {id, title, group} = thing.page; reading = {thing, at: position}
  drawCard(thing); card.stand(position, yawOf(quaternion), 1.9, .02)
  if (id === 'wick') (land as LongLand).greet?.()
  if (id !== 'pin' && id !== 'door' && id !== 'note' && !journal.met(id)) void journal.add({kind: 'met', ...here(), text: id, subjects: [title, group]})
}

// ---------------------------------------------------------------- wishes, whichever device they came from

const DO:Partial<Record<Act, () => void>> = {
  use: () => { if (reading) reading = null; else if (target) about(target) }, back: () => { if (reading) reading = null; else if (mode === 'walk') gate?.show(true) },
  left: () => { if (!mouse) pilot.body.turn += mine.turn * Math.PI / 180 }, right: () => { if (!mouse) pilot.body.turn -= mine.turn * Math.PI / 180 },          // in a window, the arrows turn the head evenly
  recenter: () => { if (mouse) return mouse.level(); pilot.recenter(); note('Straight ahead is here', '', 1.5) }, level: () => { if (mouse) return mouse.level(); pilot.recenter(true); note('Your head is level', '', 1.5) },
  look: () => { if (trip) { trip.lamp?.toggle(); return } mine.look = next(names, mine.look, 1); keep(); note(mine.look, '', 1.5) },
}
/** Another place worth seeing, by chance. */
function somewhere():Spot {
  const all = long!.SIGHTS, here = coming ? NaN : (land as LongLand).moment.meters; let left = mine.sights.filter(m => all.includes(m)); if (!left.length) left = [...all]
  const far = left.filter(m => !(Math.abs(m - here) < 150)), from = far.length ? far : left, m = from[Math.floor(Math.random() * from.length)]; mine.sights = left.filter(o => o !== m); keep(); return long!.spotAt(m)
}
/** Goes there. The display gets dark first, since the land around it has to grow. */
function elsewhere() {
  if (coming || leaving) return; reading = null
  leaving = LONG ? {region: ORDER[0], to: somewhere()} : {region: ORDER.filter(o => o !== land.name)[Math.floor(Math.random() * (ORDER.length - 1))], to: {door: 0}}; land.stage.forget(); show(0)
}
/** As soon as the land is there, or at once. */
function after(then:() => void) { if (growing) growing.then = then; else then() }
/** Says where one is now. */
function arrived() { light.quick = 1.4; const {x, z} = pilot.body; note(TITLES[land.region(x, z)] ?? land.title, 'Space takes you somewhere else', 4) }
const TOOL:Partial<Record<Act, Mode>> = {menu: 'menu', camera: 'camera', note: 'write', journal: 'journal'}
function act(a:Act) {
  if (mode === 'map') return set('walk')
  if (mode === 'walk' && trip?.map && a === 'map') return set('map')
  if (mode === 'walk' && a === 'jump') return trip ? trip.feet?.jump() : elsewhere()
  const tool = TOOL[a]
  if (tool) return set(mode === tool ? 'walk' : tool)
  if (mode === 'menu') { if (menu.act(a)) { if (!menu.open) mode = 'walk'; return } }
  else if (mode === 'camera') { if (a === 'use') return void shoot(); if (a === 'up' || a === 'down') { shooter.wide = Math.max(.12, Math.min(.7, shooter.wide * (a === 'up' ? .84 : 1.19))); return } if (a === 'back') return set('walk') }
  else if (mode === 'journal') {
    if (a === 'left' || a === 'right') { leaf += a === 'left' ? -1 : 1; return } if (a === 'back') return set('walk')
    if (a === 'use') { const e = journal.pages[leaf]; if (e && ORDER.includes(e.region)) { set('walk'); enter(e.region, e) } else if (e) leave(e); return }
  }
  DO[a]?.()
}

// ---------------------------------------------------------------- time

// One moment of the world: move everything, then draw it for the left and the right eye.
const away = {at: {x: 99, y: 0, z: 99}, on: false}
let owed = 0, moved = 0, pairs = 0, ended = false, was:[number, number] = [0, 0], leaving:{region:string, to:{door:number} | Spot} | null = null
function step(now:number) {
  const dt = Math.min(trip ? .05 : .1, (now - moved) / 1000); moved = now; land.clock += dt
  const {position, quaternion} = pilot.head(); land.step(dt, position, yawOf(quaternion), rotate(quaternion, [0, 0, -1])); if (land.over && !ended) { ended = true; travel[0].use!() } if (LONG) hear(land as LongLand, dt)
  if (!trip) land.stage.settings.style = LOOKS[mine.look]
  land.stage.tick(land.clock, dt, away)
  trip?.ear.step(dt)
  aim()
  if (turns.shadows) {
    if (!trip && dashboard.active) watch.dark.lap('sun')
    land.stage.sun()
  }
}
// A browser makes no sound before the first key is pressed, unless the launcher allows it.
const speaker = LONG ? new AudioContext({latencyHint: 'balanced', sampleRate: 32000}) : null, sound = speaker && new Sound(speaker)
if (speaker) { const on = () => { if (!document.hidden && speaker.state === 'suspended') void speaker.resume() }; addEventListener('keydown', on); addEventListener('pointerdown', on); document.addEventListener('visibilitychange', () => document.hidden ? void speaker.suspend() : on()) }
/** What the story says stands as large letters over the way, and what it does can be heard. */
function hear(land:LongLand, dt:number) {
  const {position, quaternion} = pilot.head(), ear = {position, ahead: rotate(quaternion, [0, 0, -1]), moment: land.moment, where: land.where}, news = land.news()
  if (sound && speaker!.state === 'running') { for (const h of news) sound.play(h, ear); sound.step(dt, ear) }
  for (const h of news) if ((h.title || h.text) && h.at) { const {x, z, heading} = h.at; signs.say({title: h.title ?? '', text: h.text ?? '', at: [x, Math.max(land.high(x, z), pilot.head().position[1] - 1.9) + 3.5, z], turn: heading}) }
}
// Where the head will be while the pair is in front of the eyes.
const aim = () => { const {stage} = land; stage.single = WINDOW; stage.lends = !trip && mine.lends && !WINDOW; stage.hold(asHead(pilot.head((budget.jobs === 2 ? WINDOW ? 0 : AHEAD / 2 : turns.ahead) * (period || 16.7) / 1000)), view(), budget.scale, pilot.body.turn) }
// The last finished pair, from where the head is now. After a turn of the body, the old pair is shown as if nothing had happened, until the first new one is ready.
const show = (dim:number) => { const {stage} = land; stage.moves = mine.smooth; stage.present(asHead(pilot.head(0, stage.pairReady ? stage.turn : undefined)), view(), state.stereo, dim) }
const REST = {ahead: 0, aside: 0, rise: 0, fast: false}
// Milliseconds on the processor for each kind of work, since the last report: the usual time, and the longest.
const spent:Record<string, number[]> = {}
const timed = (name:string, run:() => void) => { const from = performance.now(); run(); (spent[name] ??= []).push(performance.now() - from) }
function work(now:number, jobs = [turns.next()]) { for (const job of jobs) timed(job, () => toil(now, job)) }
function toil(now:number, job:'step' | 'left' | 'right') {
  const stage = land.stage
  if (job === 'step') return dashboard.run(job,watch[turns.shadows ? 'dark' : 'step'],stage.scene,() => step(now))
  if (job === 'left') aim()
  if (job === 'left') dashboard.source(stage.pairs[1],now)
  dashboard.run(job,watch[job],stage.scene,() => stage.world(job === 'left' ? 0 : 1))
  if (job === 'right' || WINDOW) pairs++
}

let period = 0, quiet:number[] = [], last = 0, refreshes = 0, toldAt = 0, seenPose = false
addEventListener('resize', () => { state.stereo = wide(); optics.sync(); period = 0; quiet = [] })
function refresh(now:number) {
  requestAnimationFrame(refresh)
  const gap = now - last, dt = Math.min(.1, gap / 1000); last = now; refreshes++
  if (leaving) { const {region, to} = leaving; leaving = null; enter(region, to); if (!('door' in to)) after(arrived) }                                          // the display is dark since the refresh before
  if (mouse) { mouse.step(dt, mode === 'walk' ? 'all' : mode === 'camera' ? 'sides' : 'none'); pilot.observe(mouse.pose(now / 1000)) }
  if (bridge.last) { pilot.observe(bridge.last); if (!seenPose && !bridge.last.s) { seenPose = true; pilot.recenter() } }       // wherever the wearer looks first is forward
  for (const a of input.acts()) act(a)
  pilot.walk(dt, (mode === 'walk' || mode === 'camera') && !gate?.open && !growing ? input.walk() : REST, land.ground, mine.pace * FASTER)
  const {x, z} = pilot.body, door = through(land.doors, was, [x, z]); was = [x, z]
  if (door >= 0) { const {region, door: other} = beyond(ORDER, land.name, door); leaving = {region, to: {door: other}}; land.stage.forget(); show(1); return }
  if (coming) return wait(dt)
  if (growing) return sprout(dt)
  if (!land.stage.pairReady) { moved = now; do work(now); while (!land.stage.pairReady); turns.restart() }                               // the first pair also builds the programs of the graphics chip
  else if (!period) { quiet.push(gap); if (quiet.length > 24) period = quiet.sort((a, b) => a - b)[quiet.length >> 1]; moved = now }
  else if (budget.jobs === 2) { work(now); work(now) }
  else work(now, turns.refresh())
  gate?.mark(mode === 'walk' && !reading); timed('front', () => arrange(now, dt)); signs.step(dt, pilot.head().position); light.now = Math.min(1, light.now + dt * light.quick)
  dashboard.run('show',watch.show,land.stage.scene,() => show(light.now * light.now * (3 - 2 * light.now)))
  dashboard.frame(now,period,land.stage.pairs[0],budget.scale)
  if (land.spare && period) { gl.getContext().flush(); timed('spare', () => land.spare!(mode === 'walk' ? 1.6 : .8, x, z, WINDOW ? 5 : 2.5)) }                          // the land ahead, after the picture is on its way
  if (now - toldAt > 1000) tell(now)
}
/** The land gets ready, in the dark, behind its name. */
function wait(dt:number) {
  const {position, quaternion} = pilot.head(), turn = yawOf(quaternion)
  gate?.ready(loaded); if (!signs.now && !loaded && !WINDOW) signs.say({title: 'The Long Waking', text: 'a walk from before dawn to the next morning', at: [position[0] - 5.5 * Math.sin(turn), position[1] + .1, position[2] - 5.5 * Math.cos(turn)], turn, size: 1.7, seconds: 1e9})
  gate?.mark(false); signs.step(dt, position); show(0)
  if (loaded < 1) { if (WINDOW || signs.board.mesh.material.opacity > .97) loaded = land.load!(WINDOW ? 90 : 24); if (loaded >= 1) signs.end() }
  else if (!signs.now && (!gate || gate.begun)) { const {name, to} = coming!; coming = null; fromStart = true; enter(name, to); if (LONG && surprised) after(arrived); else if (LONG && fresh) after(() => note('Nothing has to be done here.', WINDOW ? 'W A S D walk   Shift: run   Space: somewhere else' : 'W A S D walk   ← → turn   Space: somewhere else', 9)) }
  if (coming && gate?.begun) bar?.show(titleAt(coming.to, coming.name), .85 * loaded)
}
function tell(now:number) {
  const disjoint = watch.left.disjoint()
  const seconds = (now - toldAt) / 1000, cost = {step: watch.step.read(disjoint), eye: watch.left.read(disjoint), right: watch.right.read(disjoint), show: watch.show.read(disjoint)}
  watch.dark.read(disjoint)
  dashboard.report({name:land.name, stereo:state.stereo, single:WINDOW, borrowed:!!land.stage.pairs[0].borrowed,
    pinned:!!budget.pinned, jobs:budget.jobs, level:turns.level, tracking:WINDOW?'mouse':status.tracking},period,disjoint)
  // The left eye is the longest job and decides how sharp the pictures are.
  if (period && pairs > 4 && WINDOW) {
    // A display with many refreshes a second does not need all of them. Where the chip does not tell its time, the late refreshes do.
    const pace = Math.max(period, 15), kept = Math.min(1, refreshes / seconds * pace / 1000), world = watch.left.chip ? cost.eye : guess.cost(budget.scale, SIZES[budget.size + 1] ?? 9, kept, pace)
    budget.judge(world, cost.show, pace, watch.left.chip || world)
  } else if (period && pairs > 4) { budget.judge(cost.eye, cost.show, period, watch.left.chip || cost.eye); turns.judge([watch.right.slow, watch.show.slow], watch.step.slow, watch.dark.slow, period, refreshes / seconds * period / 1000) }
  const busy:Record<string, [number, number]> = {}; for (const [k, v] of Object.entries(spent)) { if (v.length) { v.sort((a, b) => a - b); busy[k] = [+v[v.length >> 1].toFixed(1), +v[v.length - 1].toFixed(1)] } v.length = 0 }
  const fresh = bridge.open && bridge.last && performance.now() - bridge.lastAt < 500
  Object.assign(status, {chip: +watch.left.chip.toFixed(1), quick: turns.level, fps: Math.round(refreshes / seconds), worlds: Math.round(pairs / seconds), scale: budget.scale, cost, busy, tracking: !fresh ? 'missing' : bridge.last.s ? 'unsteady' : 'steady'})
  if (LONG && !coming && (!gate || gate.begun)) { const {x, z} = pilot.body; store('worlds.long', {x, z, turn: yawOf(pilot.head().quaternion), over: (land as LongLand).moment.meters > long!.END}) }
  if (!WINDOW && status.tracking === 'missing' && now > 6000 && !params.has('still')) note('No head tracking', 'Check the cable and the tracking window.', 2)
  refreshes = pairs = 0; toldAt = now
}
if (sound) sound.volume = mine.sound / 100
// Where to begin: where the address says, or where one was the last time.
let fresh = true, surprised = false
{
  const region = params.get('region') ?? '', at = Number(params.get('at') ?? NaN), goal = asked ? asked.goal ?? null : goalOf(location.search); let kept:Spot & {over?:boolean} | null = null
  try { kept = JSON.parse(localStorage.getItem('worlds.long') ?? 'null') } catch { /* Then one begins at the beginning. */ }
  if (goal && !WINDOW) history.replaceState(null, '', location.pathname + toward(location.search))
  if (goal && (WINDOW || trip) && ORDER.includes(goal.region)) { fresh = false; enter(goal.region, goal) }
  else if (ORDER.includes(region)) { fresh = false; enter(region, goal ?? undefined) }
  else if (long && Number.isFinite(at)) { fresh = false; enter(ORDER[0], long.spotAt(at)) }
  else if (long && kept && [kept.x, kept.z, kept.turn].every(Number.isFinite) && !kept.over) { fresh = false; enter(ORDER[0], {x: kept.x, z: kept.z, turn: kept.turn}) }
  else enter(!LONG && ORDER.includes(mine.region) ? mine.region : ORDER[0])
  if (mouse) {
    const words = trip ? {title:trip.land.title,text:trip.land.saying,other:trip.chapter ? "Back to chapter" : "Collection", visit:true} : LONG ? {title: 'The Long Waking', text: 'A walk from before dawn to the next morning. Nothing has to be done.', other: 'Six small lands'} : {title: 'Six Small Lands', text: 'Each one leads to the next through an arch.', other: 'The Long Waking'}
    gate = new Gate(words, !fresh && LONG, how => { if (how === 'on') return; fresh = how === 'dawn'; surprised = how === 'chance'; const to = surprised ? somewhere() : {door: 0}; if (coming) coming = {name: ORDER[0], to}; else { enter(ORDER[0], to); if (surprised) after(arrived) } }, () => leave(), LONG)
    if (!LONG) gate.ready(1)
  }
}
// For tests and for a look from the console.
Object.assign(window, {worlds: {dashboard, get land() { return land }, get mode() { return mode }, get target() { return target }, get reading() { return reading }, get growing() { return !!growing || !!leaving }, get period() { return period }, get leaf() { return leaf }, shooter, journal, pilot, budget, turns, menu, mine, optics, status, slip, tag, card, album, print, enter, mouse, get gate() { return gate }, ORDER, spotAt: long?.spotAt, sound, speaker, T, view, signs, light, get coming() { return coming }, get loaded() { return loaded }}})
requestAnimationFrame(refresh)
