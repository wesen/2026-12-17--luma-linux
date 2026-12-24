// Habits: small pieces of behavior for .act() and .keep(). Legs are in limbs.js.
// A habit gives a body something to do. What it remembers it writes on self, where the parts of the body can read it.
import { asks, clamp, told } from './core.js'
import { seek } from './ground.js'

const TURN = Math.PI / 180
// A goal that the animal has set itself. For readers who asked for less motion, only goals that somebody else set keep a scene running.
const own = (x, z) => ({ x, z, own: true })
const towards = (value, goal, dt, rate = 2) => value + (goal - value) * (1 - Math.exp(-rate * dt))

// For .keep(): stand on the ground of the place, wherever it rises or falls.
export const onLand = (lift = 0) => told(({ self: { at }, world }) => ({ x: at.x, y: world.height(at.x, at.z) + lift, z: at.z }), { lift })

// #region graze
// Eat for a while, walk a few steps, and eat again, inside a circle around the place where it all began.
// self.eating is 1 while the head is down and 0 on the way, and it changes slowly.
export const graze = asks('graze', { speed: .5, range: 7, eat: [7, 15] }, ({ speed, range, eat }) => {
  const walk = seek({ speed, near: 1.5, firm: 2 })
  return c => {
    const { self, t, dt, rng } = c, home = self.home ??= { ...self.at }
    if (!self.goal && t > (self.until ??= t + rng(...eat))) {
      const a = rng(2 * Math.PI), r = range * Math.sqrt(rng())
      self.goal = own(home.x + r * Math.sin(a), home.z + r * Math.cos(a))
      self.until = Infinity
    }
    if (!self.goal && self.until === Infinity) self.until = t + rng(...eat)
    self.eating = towards(self.eating ?? 1, self.goal ? 0 : 1, dt, 1.2)
    if (self.goal && self.eating > .35) return null               // first the head comes up, then the feet move
    const push = walk(c), way = self.goal && Math.atan2(self.goal.x - self.at.x, self.goal.z - self.at.z)
    const k = self.goal ? .12 + .88 * clamp(Math.cos(way - (self.heading ?? way))) ** 2 : 1               // it turns before it walks
    return { x: push.x * k, z: push.z * k }
  }
})
// #endregion

// #region eat
// Eat from the nearest of these that has something left and stands within reach. One of them lasts for so many seconds, and fills this share of the stomach.
// self.full runs from 0 to 1, and a full stomach is empty again after lasts seconds. self.eating goes to 1 while the head is down.
export const eat = asks('eat', { within: 1, seconds: 4, feeds: .35, lasts: 60 }, (name, { within, seconds, feeds, lasts }) => ({ self, near, dt }) => {
  const food = self.full < .98 && near(name, within).find(({ self: o }) => o?.full > 0 && o.ripe !== 0)?.self, bite = food ? Math.min(food.full, dt / seconds) : 0
  if (food) food.full -= bite
  self.full = clamp((self.full ?? .5) + feeds * bite - dt / lasts)
  self.eating = towards(self.eating ?? 0, food ? 1 : 0, dt, 5)
  return food ? 1 : 0
})
// #endregion

// #region stay
// Stay near somebody, such as a mother: run after her as soon as she is further away than within, and otherwise potter about.
export const stay = asks('stay', { within: 2.5, speed: .9, around: 75 }, (name, { within, speed, around }) => {
  const walk = seek({ speed, near: .8, firm: 3 })
  return c => {
    const { self, near, t, dt, rng } = c, her = near(name)[0]
    if (!her) return null
    const x = self.at.x + her.to.x * her.far, z = self.at.z + her.to.z * her.far                       // where she is
    const coming = self.goal && Math.hypot(self.goal.x - x, self.goal.z - z) < within                 // on the way to a place beside her
    if (her.far > within && !coming || t > (self.until ??= 0)) {
      const a = Math.atan2(self.at.x - x, self.at.z - z) + rng(-around, around) * Math.PI / 180       // on the side where it is already, or some degrees around her
      self.goal = own(x + within * .7 * Math.sin(a), z + within * .7 * Math.cos(a))
      self.until = t + rng(5, 12)
    }
    self.eating = towards(self.eating ?? 1, self.goal ? 0 : 1, dt, 3)
    return walk(c)
  }
})
// #endregion

// #region shy
// Keep away from somebody, and come home when nobody is near. self.fear goes up quickly and comes down slowly.
export const shy = asks('shy', { within: 3.5, speed: 2.4, calm: .5 }, (name, { within, speed, calm }) => {
  const home = seek({ speed: speed * .3, near: 1, firm: 2 })
  return c => {
    const { self, near, dt } = c, from = near(name, within)[0]
    self.home ??= { ...self.at }
    self.fear = towards(self.fear ?? 0, from ? 1 : 0, dt, from ? 9 : calm)
    if (from) { self.goal = null; self.fled = true; return { x: -from.to.x * speed * 5, z: -from.to.z * speed * 5 } }
    if (!self.fled || self.fear > .3) return null                 // nothing has happened, or the fright is still there
    if (Math.hypot(self.at.x - self.home.x, self.at.z - self.home.z) < .4) { self.fled = false; return null }
    self.goal ??= own(self.home.x, self.home.z)
    return home(c)
  }
})
// #endregion

// #region sitOn
// Fly to a back, sit there for a while, and fly to the next. A sitting animal is carried along.
// self.flying is 1 in the air and 0 on a back.
export const sitOn = asks('sitOn', { rest: [5, 14], speed: 4, high: 1.6 }, (name, { rest, speed, high }) => c => {
  const { self, near, t, dt, rng } = c
  if (!self.seat || t > self.until) {
    const taken = new Set(near(self.name, 60).map(n => n.self?.seat)), seats = near(name, 40).filter(n => !taken.has(n.node))
    if (!seats.length) return null
    // Of a few free seats that it looks at, it takes the highest.
    self.seat = Array.from({ length: 6 }, () => seats[Math.floor(rng(seats.length))].node).sort((a, b) => c.world.spotOf(b).y - c.world.spotOf(a).y)[0]
    self.until = t + 3 + rng(...rest); self.sitting = false
  }
  const seat = c.world.spotOf(self.seat), to = { x: seat.x - self.at.x, y: seat.y - self.at.y, z: seat.z - self.at.z }, far = Math.hypot(to.x, to.z)
  if (far < .25 && Math.abs(to.y) < .3) self.sitting = true
  self.flying = towards(self.flying ?? 0, self.sitting ? 0 : 1, dt, 5)
  if (self.sitting) { Object.assign(self.at, seat); self.velocity.x = self.velocity.y = self.velocity.z = 0; return null }
  const k = speed * 1.5 / Math.max(1, far), rise = to.y + high * clamp(far / 3 - .2)                 // a bow through the air
  return { x: to.x * k * 1.6, y: rise * 5 - 2 * self.velocity.y, z: to.z * k * 1.6 }
})
// #endregion

// #region sail
// Go with the wind. There is only one wind, so everybody goes the same way and turns at the same moment:
// out as far as reach, around in a narrow loop, and back to where they began, once in so many seconds.
export const sail = asks('sail', { reach: 3, seconds: 70, turn: 70 }, ({ reach, seconds, turn }) => ({ self, t }) => {
  const { at, velocity: v } = self, home = self.home ??= { ...at }, q = 2 * Math.PI * t / seconds, a = turn * TURN
  const far = reach * Math.sin(q), side = reach / 3 * Math.sin(2 * q)
  const x = home.x + far * Math.sin(a) + side * Math.cos(a), z = home.z + far * Math.cos(a) - side * Math.sin(a)
  return { x: 2 * (x - at.x) - 1.5 * v.x, z: 2 * (z - at.z) - 1.5 * v.z }
})
// For .keep(): stay where the water is deep enough. Whoever comes too close to the shore waits there.
export const afloat = (level = 0, deep = .1) => ({ self: { at }, from, world }) => world.height(at.x, at.z) < level - deep ? { ...at } : { ...from }
// #endregion

// Stay in a part of the sky: a force back to a point that grows with the distance. radius is where it equals strength.
export const roam = asks('roam', { radius: 5, strength: 1.2, firm: 2 }, ([x, y, z], { radius, strength, firm }) => told(({ self: { at } }) =>
  ({ x: strength * (x - at.x) / radius, y: firm * (y - at.y), z: strength * (z - at.z) / radius }), { x, y, z, radius, strength, firm }))
