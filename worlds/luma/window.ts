// The page without glasses, for any computer with a mouse and a keyboard. The mouse is the head, a click is E, and one picture fills the window.
// The worlds, the story and the way everything is drawn are the same program. Which of the two pages this is, the html says: data-for="window".
import {times, turnY, type Pose, type Quat} from '../../reverie/luma/pilot.ts'
import type {Act, Device} from './input.ts'
import type {Goal} from './wander.ts'

export const WINDOW = document.documentElement.dataset.for === 'window'
/** From corner to corner a window shows this much of the world, in radians. The glasses show 52 degrees. */
export const DIAGONAL = 85 * Math.PI / 180
const STEEP = 1.35, LOCK = .0021, DRAG = .0042                // how far up and down one can look, and radians for each pixel of the mouse

/** Which world opens, and where. An address cannot carry this everywhere that a single file may be shown, so it is left for the page that opens next. */
const NEXT = 'worlds.next'
export type Next = {world:'long' | 'six', goal?:Goal}
export function opened():Next {
  let next:Next | null = null
  try { next = JSON.parse(sessionStorage.getItem(NEXT) ?? 'null') } catch { /* Then the long one opens. */ }
  if (next?.goal) try { sessionStorage.setItem(NEXT, JSON.stringify({world: next.world})) } catch { /* It opens at that place again. */ }
  return next?.world === 'six' ? next : {world: 'long', goal: next?.goal}
}
export function openNext(next:Next, url?:string) { try { sessionStorage.setItem(NEXT, JSON.stringify(next)) } catch { /* The same world opens again. */ } if (url) location.href = url; else location.reload() }

/** The mouse as a head that only turns. Where the browser does not let a page have the mouse, one drags the world around. */
export class Mouse implements Device {
  yaw = 0
  pitch = 0
  speed = 1
  private held = new Set<string>()
  private asked:Act[] = []
  private leveling = false
  private rolled = 0
  private drag:{id:number, x:number, y:number, far:number, at:number} | null = null
  private had = false
  private on:HTMLElement
  /** live: false while the world waits behind the title. */
  constructor(on:HTMLElement, live:() => boolean) {
    this.on = on
    on.addEventListener('pointerdown', e => {
      if (!live()) return
      if (this.locked) { if (e.button === 0) this.asked.push('use'); return }
      if (this.had && e.pointerType === 'mouse') return void this.take()          // a browser refuses for a second after Esc
      this.drag = {id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, at: e.timeStamp}; on.setPointerCapture(e.pointerId)
    })
    on.addEventListener('pointermove', e => {
      if (this.locked) return live() && Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400 ? this.look(-e.movementX * LOCK, -e.movementY * LOCK) : undefined          // some browsers report one huge step now and then
      const d = this.drag; if (!d || d.id !== e.pointerId) return
      const x = e.clientX - d.x, y = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; d.far += Math.hypot(x, y); this.look(x * DRAG, y * DRAG)
    })
    const end = (e:PointerEvent) => { const d = this.drag; if (d?.id !== e.pointerId) return; this.drag = null; if (e.type === 'pointerup' && d.far < 6 && e.timeStamp - d.at < 400) this.asked.push('use') }
    on.addEventListener('pointerup', end); on.addEventListener('pointercancel', end)
    on.addEventListener('wheel', e => { e.preventDefault(); if (!live()) return; this.rolled += e.deltaMode ? e.deltaY * 30 : e.deltaY; while (Math.abs(this.rolled) >= 60) { this.asked.push(this.rolled < 0 ? 'up' : 'down'); this.rolled -= 60 * Math.sign(this.rolled) } }, {passive: false})
    addEventListener('keydown', e => { if (live() && e.key.startsWith('Arrow')) this.held.add(e.key) })
    addEventListener('keyup', e => this.held.delete(e.key)); addEventListener('blur', () => { this.held.clear(); this.drag = null })
  }
  get locked() { return document.pointerLockElement === this.on }
  /** Asks for the mouse. false: this browser, or the page around this one, does not give it. */
  async take() { try { await (this.on.requestPointerLock() as unknown as Promise<void> | undefined); return this.had = true } catch { return false } }
  look(yaw:number, pitch:number) { this.leveling = false; this.yaw += yaw * this.speed; this.pitch = Math.max(-STEEP, Math.min(STEEP, this.pitch + pitch * this.speed)) }
  /** Brings the eyes back to the horizon, where menus and pages stand. */
  level() { this.leveling = true }
  /** Moves on by dt seconds. arrows: which of them turn the head now, since some modes use them for something else. */
  step(dt:number, arrows:'all' | 'sides' | 'none') {
    const on = (k:string) => Number(this.held.has(k))
    if (arrows !== 'none') { const yaw = (on('ArrowLeft') - on('ArrowRight')) * 1.7 * dt, pitch = arrows === 'all' ? (on('ArrowUp') - on('ArrowDown')) * 1.1 * dt : 0; if (yaw || pitch) { this.yaw += yaw; this.pitch = Math.max(-STEEP, Math.min(STEEP, this.pitch + pitch)); this.leveling = false } }
    if (this.leveling) { this.pitch *= Math.exp(-dt * 9); if (Math.abs(this.pitch) < .002) { this.pitch = 0; this.leveling = false } }
  }
  /** The head as the tracker would tell it. seconds: the time of now. */
  pose(seconds:number):Pose {
    const [x, y, z, w] = times(turnY(this.yaw), [Math.sin(this.pitch / 2), 0, 0, Math.cos(this.pitch / 2)] as Quat)
    return {t: seconds, p: [0, 0, 0], q: [w, x, y, z], s: 0}
  }
  walk() { return {ahead: 0, aside: 0, rise: 0, fast: false} }
  acts() { const all = this.asked; this.asked = []; return all }
}

const KEYS:[string, string][] = [
  ['W A S D', 'walk'], ['Mouse', 'look around'], ['Shift', 'run'], ['E or click', 'read about what you look at'], ['P', 'camera'],
  ['N', 'write a note'], ['J', 'journal'], ['L', 'change the look'], ['M', 'menu'], ['Esc', 'let go of the mouse'],
]
type Words = {title:string, text:string, other:string, visit?:boolean}
/** The title, and what one sees while the mouse is free. */
export class Gate {
  open = true
  begun = false
  private box = document.createElement('main')
  private go = document.createElement('button')
  private anew = document.createElement('button')
  private dot = document.createElement('i')
  private mouse:Mouse
  /** begin: called once, with true if one wants to start from the beginning. other: opens the other world. */
  constructor(mouse:Mouse, words:Words, known:boolean, begin:(anew:boolean) => void, other:() => void) {
    this.mouse = mouse; const make = (tag:string, text = '', parent:HTMLElement = this.box) => { const e = document.createElement(tag); e.textContent = text; parent.append(e); return e }
    this.box.id = 'gate'; this.dot.id = 'dot'
    make('h1', words.title); make('p', words.text)
    const row = make('div'), keys = make('dl'), third = make('button', words.other, row); row.prepend(this.go, this.anew); third.className = this.anew.className = 'quiet'
    for (const [key, what] of KEYS) { if (words.visit && key === 'L') continue; const pair = make('div', '', keys); make('dt', key, pair); make('dd', what, pair) }
    if (matchMedia('(hover: none)').matches) make('p', 'You need a keyboard to walk. On this device you can only look around.').className = 'small'
    this.anew.textContent = 'Start from the beginning'; this.anew.hidden = !known; this.go.textContent = known ? 'Go on where you were' : 'Begin'
    const start = (anew:boolean) => { if (!this.begun) { this.begun = true; begin(anew) } this.anew.hidden = true; this.show(false); void mouse.take() }
    this.go.onclick = () => start(false); this.anew.onclick = () => start(true); third.onclick = other
    document.addEventListener('pointerlockchange', () => { if (!mouse.locked) this.show(true); else this.show(false) })
    document.body.append(this.box, this.dot); this.show(true); this.go.focus()
  }
  show(open:boolean) { this.open = open; this.box.hidden = !open; document.body.classList.toggle('waiting', open); document.body.classList.toggle('begun', this.begun); if (open && this.begun) { this.go.textContent = 'Go on'; this.go.focus() } }
  /** part: how much of the land is there, from 0 to 1. */
  ready(part:number) { this.box.style.setProperty('--ready', String(part)); this.box.classList.toggle('ready', part >= 1) }
  /** aim: whether the middle of the picture is marked. */
  mark(aim:boolean) { this.dot.hidden = !aim || this.open }
}
