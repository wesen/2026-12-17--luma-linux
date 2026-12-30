// What one hears in the last train: wheels over the joints of the rails, two and two, the wind along the car, rain on its roof. A station is a hollow in it. Then the brake, the doors, and nothing.
// at: where it is, in meters, for a head that looks out of the window: to the right, up, and behind him. G may take all of this over.
import { say, shelved, wake } from './listen.js'
import * as voices from './voices.js'

let struck_ = 0
const strike = (make, { loud = .3, late = 0, at = [0, .2, -2.5], seed = 1, room = 1, higher = 1 } = {}) => { try { const id = `train ${struck_++}`, stop = () => say(['stop', id]); say(['start', id, { list: shelved(make(), seed).key, at, far: 90, late: .02 + late, loud, higher, room, along: true }]); stop.moves = (k, high = 1) => say(['move', id, { loud: loud * k, higher: higher * high }]); return stop } catch (e) { console.warn(e.message); return () => {} } }
const held = (sound, fast) => sound.loud(({ t }) => Math.exp(-fast * t)), JOINT = () => held(voices.struck({ size: .9, of: 'iron', hard: .22 }), 13), PUNCH = () => held(voices.struck({ size: .16, of: 'iron', hard: .8 }), 26), BRAKE = () => held(voices.plate({ size: 1.4, of: 'iron', hard: .2 }), .8), DOOR = () => held(voices.struck({ size: 1.2, of: 'wood', hard: .25 }), 9)
export class Rails {
  constructor() { try { wake(); say(['tail', { long: .7, much: .06, bright: .3, hall: null }], ['loud', 1], ['head', { at: [0, 0, 0], right: [1, 0, 0], up: [0, 1, 0], front: [0, 0, -1] }]) } catch {} this.runs = [strike(() => voices.wind({ strong: .55 }), { loud: .10, at: [.5, .6, -1.2] }), strike(() => voices.rain({ many: 900 }), { loud: .055, at: [0, 1.6, .4] }), strike(() => voices.engine({ tone: 37, turns: 2.1 }), { loud: .06, at: [0, -1.4, .6] })]; this.next = 0; this.gone = 0; this.last = performance.now() }
  // rate: how fast the train is. Every rail is as long as the other, so the wheels say it.
  goes(rate) { const now = performance.now(); this.gone += (now - this.last) / 1000 * rate; this.last = now; if (this.gone > this.next && rate > .03) { this.next = this.gone + .78; for (const [i, late] of [0, .13].entries()) strike(JOINT, { loud: .030 + .045 * rate, late, at: [-1.6 + 3.2 * i, -1.2, -.4], higher: .92 + .12 * i }) } if (Math.abs(rate - (this.rate ?? 1)) > .01) { this.rate = rate; const [wind, , motor] = this.runs; wind?.moves?.(.15 + .85 * rate, .75 + .25 * rate); motor?.moves?.(.35 + .65 * rate, .6 + .4 * rate) } }
  station() {}
  punch() { strike(PUNCH, { loud: .07, at: [1.1, -.2, .7] }) }
  brake(seconds) { strike(BRAKE, { loud: .05, late: .45 * seconds, at: [-1, -1.4, .5] }); setTimeout(() => { this.runs[2]?.(); this.runs[2] = null }, 1000 * seconds) }
  doors() { strike(DOOR, { loud: .10, at: [-.9, 0, -1.1] }); strike(DOOR, { loud: .13, late: .62, at: [1.1, 0, -1.1], higher: .8, room: 5 }) }
  end() { for (const stop of this.runs) stop?.(); this.runs = [] }
}
