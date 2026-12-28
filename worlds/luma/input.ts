// What the wearer wants, whatever they hold in their hands. The game knows only these wishes, never a key, a button or a finger.
import {walkOf, type Walk} from '../../reverie/luma/pilot.ts'

/** left, right, up and down turn the body, or move through a menu while one is open. The page decides. */
export type Act = 'use' | 'left' | 'right' | 'up' | 'down' | 'menu' | 'back' | 'recenter' | 'level' | 'look' | 'camera' | 'note' | 'journal' | 'map' | 'jump'
export interface Device {
  /** Where to walk at this moment. */
  walk():Walk
  /** What was asked for since the last time, in order. */
  acts():Act[]
}

const KEYS:Record<string, Act> = {e: 'use', enter: 'use', arrowleft: 'left', arrowright: 'right', arrowup: 'up', arrowdown: 'down', m: 'menu', escape: 'back', r: 'recenter', l: 'look', p: 'camera', n: 'note', j: 'journal', g: 'map', ' ': 'jump'}
export class Keyboard implements Device {
  private held = new Set<string>()
  private asked:Act[] = []
  /** busy: somebody else wants the keys now, such as the alignment of the two pictures. typed: takes every key while a note is written, and says whether it did. */
  constructor(on:EventTarget, busy:() => boolean = () => false, typed:(key:string) => boolean = () => false) {
    // Whoever writes gets the keys before anybody else, also before the alignment of the two pictures, which listens for letters by itself.
    on.addEventListener('keydown', event => { const e = event as KeyboardEvent; if (!e.ctrlKey && !e.altKey && !e.metaKey && typed(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); this.held.clear() } }, {capture: true})
    on.addEventListener('keydown', event => {
      const e = event as KeyboardEvent, key = e.key.toLowerCase(), act = KEYS[key]
      if (e.ctrlKey || e.altKey || e.metaKey) return
      if ('wasd'.includes(key) || key === 'shift') this.held.add(key)
      else if (act && !busy()) { e.preventDefault(); if (!e.repeat) this.asked.push(act === 'recenter' && e.shiftKey ? 'level' : act) }
    })
    on.addEventListener('keyup', e => this.held.delete((e as KeyboardEvent).key.toLowerCase()))
    on.addEventListener('blur', () => this.held.clear())
  }
  walk() { return walkOf(this.held) }
  acts() { const all = this.asked; this.asked = []; return all }
}

/** Several devices at once. A gamepad and hands join here. */
export class Input implements Device {
  devices:Device[]
  constructor(devices:Device[]) { this.devices = devices }
  walk() {
    const all = this.devices.map(d => d.walk()), sum = (k:'ahead' | 'aside' | 'rise') => Math.max(-1, Math.min(1, all.reduce((a, w) => a + w[k], 0)))
    return {ahead: sum('ahead'), aside: sum('aside'), rise: sum('rise'), fast: all.some(w => w.fast)}
  }
  acts() { return this.devices.flatMap(d => d.acts()) }
}
