// The rules, and nothing else: no graphics, no keys, no clock. The same steps with the same looks always give the same evening.
//
// Six lights have strayed over the island, and six lamps are dark. Look at a light and it comes along. Look at a dark lamp and a light goes to it.
// When all lamps burn, the old tree wakes.
import type {Vec} from '../../reverie/luma/pilot.ts'

export type Light = {home:Vec, at:Vec, state:'free' | 'carried' | 'flying' | 'given', lamp:number, seen:number}
export type Lamp = {at:Vec, promised:boolean, lit:number, seen:number}
/** Where the wearer is: the eye, the direction of the gaze (length 1), and which way it points on the ground. */
export type Gaze = {eye:Vec, way:Vec, turn:number}
export type Target = {kind:'light' | 'lamp', index:number}
export type News = 'taken' | 'given' | 'lit' | 'awake'

export const STEP = 1 / 60                                    // every step of the rules is this long, in seconds
const PATIENCE = .25                                          // a wish stays open this long, because a gaze slips off small things for a moment
const REACH = 6, CONE = 6 * Math.PI / 180, WIDE = .3          // how far one can point, and how precisely: within 6 degrees or 30 centimeters
const share = (rate:number, dt:number) => 1 - Math.exp(-rate * dt)
const shortWay = (a:number) => Math.atan2(Math.sin(a), Math.cos(a))

export class Game {
  lights:Light[]
  lamps:Lamp[]
  /** How awake the tree is, from 0 to 1. */
  awake = 0
  now = 0
  target:Target | null = null
  private heading = 0
  private asked = 0
  private floor:(x:number, z:number) => number
  private sees:(eye:Vec, at:Vec) => boolean
  /** floor: the height of the ground. sees: whether nothing large stands between the eye and a thing. */
  constructor(lights:Vec[], lamps:Vec[], floor:(x:number, z:number) => number, sees:(eye:Vec, at:Vec) => boolean = () => true) {
    this.floor = floor; this.sees = sees
    this.lights = lights.map(home => ({home, at: [...home], state: 'free', lamp: -1, seen: 0}))
    this.lamps = lamps.map(at => ({at, promised: false, lit: 0, seen: 0}))
  }
  get carried() { return this.lights.filter(l => l.state === 'carried') }
  get burning() { return this.lamps.filter(l => l.lit > .5).length }

  /** What the gaze rests on, among the things that can be used now. */
  aim({eye, way}:Gaze):Target | null {
    let best:Target | null = null, least = 1
    const ask = (kind:Target['kind'], index:number, at:Vec) => {
      const d = at.map((v, i) => v - eye[i]) as Vec, far = Math.hypot(...d)
      if (far > REACH || far < .01) return
      const off = Math.acos(Math.min(1, (d[0] * way[0] + d[1] * way[1] + d[2] * way[2]) / far)) / Math.max(CONE, Math.atan(WIDE / far))
      if (off < least && this.sees(eye, at)) { least = off; best = {kind, index} }
    }
    this.lights.forEach((l, i) => { if (l.state === 'free') ask('light', i, l.at) })
    if (this.carried.length) this.lamps.forEach((l, i) => { if (!l.promised) ask('lamp', i, l.at) })
    return best
  }

  step(gaze:Gaze, use:boolean):News[] {
    const news:News[] = [], dt = STEP; this.now += dt
    this.target = this.aim(gaze)
    this.asked = use ? PATIENCE : Math.max(0, this.asked - dt)
    const now = this.asked > 0 && this.target; if (now) this.asked = 0
    if (now && now.kind === 'light') { this.lights[now.index].state = 'carried'; this.target = null; news.push('taken') }
    else if (now) {
      const light = this.carried[0]; light.state = 'flying'; light.lamp = now.index
      this.lamps[light.lamp].promised = true; this.target = null; news.push('given')
    }
    this.lights.forEach((l, i) => { l.seen += (Number(this.target?.kind === 'light' && this.target.index === i) - l.seen) * share(8, dt) })
    this.lamps.forEach((l, i) => { l.seen += (Number(this.target?.kind === 'lamp' && this.target.index === i) - l.seen) * share(8, dt) })

    // Those who come along float beside the path, to the left and right of where the wearer faces, and light the ground.
    this.heading += shortWay(gaze.turn - this.heading) * share(1.2, dt)
    let k = 0
    for (const [i, l] of this.lights.entries()) {
      const sway = Math.sin(this.now * 1.3 + i * 2.1)
      let goal:Vec = [l.home[0] + .15 * Math.sin(this.now * .7 + i), l.home[1] + .12 * sway, l.home[2] + .15 * Math.cos(this.now * .6 + i)], rate = 2
      if (l.state === 'carried') {
        const a = this.heading + (k % 2 ? -1 : 1) * (.42 + .3 * Math.floor(k / 2)), x = gaze.eye[0] - 2.1 * Math.sin(a), z = gaze.eye[2] - 2.1 * Math.cos(a); k++
        goal = [x, this.floor(x, z) + .8 + .1 * sway, z]; rate = 3.5
      } else if (l.state !== 'free') { goal = this.lamps[l.lamp].at; rate = 5 }
      const s = share(rate, dt); l.at = l.at.map((v, n) => v + (goal[n] - v) * s) as Vec
      if (l.state === 'flying' && Math.hypot(...l.at.map((v, n) => v - goal[n])) < .12) { l.state = 'given'; news.push('lit') }
      if (l.state === 'given') this.lamps[l.lamp].lit = Math.min(1, this.lamps[l.lamp].lit + dt / .8)
    }
    if (this.awake < 1 && this.lamps.every(l => l.lit === 1)) { if (this.awake === 0) news.push('awake'); this.awake = Math.min(1, this.awake + dt / 8) }
    return news
  }
  /** How strongly a light glows. One that is looked at glows more, and one that has become a lamp is gone. */
  glowOf(i:number) { const l = this.lights[i]; return l.state === 'given' ? 0 : .62 + .1 * Math.sin(this.now * 2 + i * 1.7) + .28 * l.seen }
}
