// Where the wearer's head is in the world: the body walks with the keys, and the
// tracked head moves on top of it. No graphics here, so it can be tested alone.
export type Vec = [number, number, number]
export type Quat = [number, number, number, number]                    // x, y, z, w, as Three.js orders them
export type Pose = {t:number, p:number[], q:number[], s:number}        // as the bridge sends it: q is w, x, y, z
/** What the wearer wants, from any device. ahead and aside go from -1 to 1, rise lifts the body. */
export type Walk = {ahead:number, aside:number, rise:number, fast:boolean}
export const walkOf = (keys:ReadonlySet<string>):Walk => {
  const on = (k:string) => Number(keys.has(k))
  return {ahead: on('w') - on('s'), aside: on('d') - on('a'), rise: on('e') - on('q'), fast: keys.has('shift')}
}
export type Ground = {advance?(dt:number,east:number,south:number):[number,number], floorY(x:number, z:number):number, constrain(x:number, z:number, eye:number):[number, number]}

export const times = ([ax, ay, az, aw]:Quat, [bx, by, bz, bw]:Quat):Quat => [
  aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
  aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz]
export const inverse = ([x, y, z, w]:Quat):Quat => [-x, -y, -z, w]
export const rotate = (q:Quat, v:Vec):Vec => {
  const [x, y, z] = times(times(q, [...v, 0]), inverse(q))
  return [x, y, z]
}
export const turnY = (a:number):Quat => [0, Math.sin(a / 2), 0, Math.cos(a / 2)]
/** The horizontal direction something looks in. Zero is -z, and left is positive. */
export const yawOf = (q:Quat) => { const [x, , z] = rotate(q, [0, 0, -1]); return Math.atan2(-x, -z) }

export const EYE = 1.89205, WALK = 1.4, RUN = 3, LIFT = 2
const REACH = .04                                                       // seconds of history behind the turning rate
const MOST = .17                                                        // never foresee more than ten degrees
const FAR = .06                                                         // and six centimeters

export class Pilot {
  body = {x: 0, z: 0, turn: 0, lift: 0}
  private height:number
  private eye:number
  private speed:[number, number] = [0, 0]
  private going:Vec = [0, 0, 0]                                         // how the body really moves, in meters per second: a wall stops it, and the ground lifts it
  private home:Vec = [0, 0, 0]
  private facing = 0
  private trim:Quat = [0, 0, 0, 1]                                      // how crooked the glasses sit: a turn around the direction they look in
  private seen:{t:number, p:Vec, q:Quat}[] = [{t: 0, p: [0, 0, 0], q: [0, 0, 0, 1]}]

  /** eye: how high the eyes are above the ground, in meters of this world. */
  constructor(eye = EYE) { this.eye = this.height = eye }

  observe({t, p, q}:Pose) {
    const last = this.seen[this.seen.length - 1]
    if (t === last.t) return
    this.seen.push({t, p: p as Vec, q: [q[1], q[2], q[3], q[0]]})
    while (this.seen.length > 2 && t - this.seen[1].t > REACH || this.seen.length > 1 && t - this.seen[0].t > .25) this.seen.shift()
  }

  /** The head in the world, as it should be this many seconds from now if it keeps turning and moving. turn: as if the body stood in another direction. */
  head(ahead = 0, turn = this.body.turn):{position:Vec, quaternion:Quat} {
    const now = this.seen[this.seen.length - 1], then = this.seen[0]
    let q = now.q, p = now.p
    if (ahead > 0 && now.t - then.t > .004) {
      p = p.map((v, i) => v + Math.max(-FAR, Math.min(FAR, (v - then.p[i]) * ahead / (now.t - then.t)))) as Vec
      const [x, y, z, w] = times(inverse(then.q), now.q), sine = Math.hypot(x, y, z)
      if (sine > 1e-5) {
        const turned = 2 * Math.atan2(sine, Math.abs(w)) * Math.sign(w || 1)
        const more = Math.max(-MOST, Math.min(MOST, turned * ahead / (now.t - then.t))), k = Math.sin(more / 2) / sine
        q = times(q, [x * k, y * k, z * k, Math.cos(more / 2)])
      }
    }
    const around = turnY(turn - this.facing), [x, y, z] = this.going.map(v => v * ahead)
    const moved = rotate(around, [p[0] - this.home[0], p[1] - this.home[1], p[2] - this.home[2]])
    return {
      position: [this.body.x + x + moved[0], this.height + this.body.lift + y + moved[1], this.body.z + z + moved[2]],
      quaternion: times(around, times(q, this.trim)),
    }
  }

  /** Makes the present direction forward. Pitch and roll are kept, or the horizon would tilt.
      With level, the head also counts as upright from side to side. The tracker knows from gravity where up is, so the world itself must not be
      leaned to fit: that would look right in this one direction and tilt the horizon in every other. */
  recenter(level = false) {
    const {p, q} = this.seen[this.seen.length - 1]
    if (level) { const roll = Math.atan2(rotate(q, [1, 0, 0])[1], rotate(q, [0, 1, 0])[1]); this.trim = [0, 0, -Math.sin(roll / 2), Math.cos(roll / 2)] }
    this.home = p
    this.facing = yawOf(q)
  }

  place(x:number, z:number, turn:number, ground:Ground) {
    Object.assign(this.body, {x, z, turn, lift: 0})
    this.speed = [0, 0]; this.going = [0, 0, 0]
    this.height = ground.floorY(x, z) + this.eye
  }

  walk(dt:number, {ahead, aside, rise, fast:hurry}:Walk, ground:Ground, pace = 1) {
    const {body} = this, from = [body.x, this.height + body.lift, body.z]
    const fast = (hurry ? RUN : WALK) * pace / Math.max(1, Math.hypot(ahead, aside)), way = yawOf(this.head().quaternion)
    const want = [(aside * Math.cos(way) - ahead * Math.sin(way)) * fast, (-aside * Math.sin(way) - ahead * Math.cos(way)) * fast]
    const ease = 1 - Math.exp(-dt * 9)                                  // gets going and stops within a fifth of a second
    for (const i of [0, 1]) this.speed[i] += (want[i] - this.speed[i]) * ease
    const far = Math.hypot(...this.speed) * dt
    body.lift = Math.max(0, Math.min(30, body.lift + rise * LIFT * pace * dt))
    if (ground.advance) [body.x, body.z] = ground.advance(dt, ...this.speed)
    else if (far > 1e-5) {
      const steps = Math.ceil(far / .1)
      for (let i = 0; i < steps; i++) {
        const x = body.x + this.speed[0] * dt / steps, z = body.z + this.speed[1] * dt / steps
        const [X, Z] = ground.constrain(x, z, this.height + body.lift)
        body.x = X; body.z = Z
      }
    }
    this.height += (ground.floorY(body.x, body.z) + this.eye - this.height) * (1 - Math.exp(-dt * 8))
    this.going = [body.x, this.height + body.lift, body.z].map((v, i) => dt > .001 ? (v - from[i]) / dt : 0) as Vec
  }
}
