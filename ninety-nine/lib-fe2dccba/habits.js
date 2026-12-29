import { asks, clamp, told } from './core.js'
import { seek } from './ground.js'

const TURN = Math.PI / 180
const own = (x, z) => ({ x, z, own: true })
const towards = (value, goal, dt, rate = 2) => value + (goal - value) * (1 - Math.exp(-rate * dt))

export const onLand = (lift = 0) => told(({ self: { at }, world }) => ({ x: at.x, y: world.height(at.x, at.z) + lift, z: at.z }), { lift })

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
    const ahead = clamp(Math.cos(way - (self.heading ?? way))), k = self.goal ? .12 + .88 * ahead * ahead : 1               // it turns before it walks
    return { x: push.x * k, z: push.z * k }
  }
})

export const eat = asks('eat', { within: 1, seconds: 4, feeds: .35, lasts: 60 }, (name, { within, seconds, feeds, lasts }) => ({ self, near, dt }) => {
  const food = self.full < .98 && near(name, within).find(({ self: o }) => o?.full > 0 && o.ripe !== 0)?.self, bite = food ? Math.min(food.full, dt / seconds) : 0
  if (food) food.full -= bite
  self.full = clamp((self.full ?? .5) + feeds * bite - dt / lasts)
  self.eating = towards(self.eating ?? 0, food ? 1 : 0, dt, 5)
  return food ? 1 : 0
})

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

export const habit = asks('habit', { speed: 1.1, near: .35, until: null, then: [] }, (list, { speed, near, until, then }) => {
  const walk = seek({ speed, near: .6, firm: 4 }), WORDS = ['sends', 'faces'], names = [...new Set([...list, ...then].flatMap(([, , does = {}]) => Object.keys(does)))].filter(k => !WORDS.includes(k))
  return c => {
    const { self, t, dt, send } = c, h = self.habit ??= { at: 0, since: null, round: 0 }
    if (until && !self.free && until(c)) { self.free = true; self.goal = null; Object.assign(h, { at: 0, since: null }) }
    const rows = self.free ? then : list, row = rows[h.at]; if (!row) { for (const k of names) self[k] = towards(self[k] ?? 0, 0, dt, 2.4); return null }
    const [where, long, does = {}] = row, [x, z] = where, there = Math.hypot(x - self.at.x, z - self.at.z) < near
    if (there && h.since === null) { h.since = t; if (does.sends) send(does.sends) }
    if (!there) { self.goal = own(x, z); h.since = null }
    const value = k => there && k in does ? does[k] : self.free ? then.slice(0, h.at).findLast(r => k in (r[2] ?? {}))?.[2][k] ?? 0 : 0
    for (const k of names) { const v = value(k); self[k] = typeof v === 'number' ? towards(self[k] ?? 0, v, dt, 2.4) : v }
    if (there && (typeof long === 'function' ? long(c) : t - h.since > long) && !(self.free && h.at === rows.length - 1)) { h.at = (h.at + 1) % rows.length; h.since = null; if (!h.at) h.round++ }
    if (there) { self.goal = null; const face = does.faces; if (face) { const a = Math.atan2(face[0] - self.at.x, face[1] - self.at.z) - self.heading; self.heading += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-4 * dt)) } }
    return walk(c)
  }
})

export const trust = asks('trust', { within: 14, seconds: 12, close: 1.3, wide: 7, slow: .35, fast: 1.2, speed: 2.6, then: null }, (name, { within, seconds, close, wide, slow, fast, speed, then }) => {
  const step = seek({ speed, near: .5 }), feel = trusting(name, { within, seconds, close, wide, slow, fast })
  return c => { const { self } = c; feel(c); if (then && (self.friend ||= self.trust > .98)) { self.trust = 1; then(c) } return step(c) }
})
const trusting = (name, { within, seconds, close, wide, slow, fast }) => ({ self, near, dt }) => {
  const [who] = near(name, within); self.trust ??= 0; if (!who) { self.trust = Math.max(0, self.trust - dt / seconds / 4); return null }
  const p = who.self?.at ?? null, was = self.met, speed = p && was && dt > 0 ? Math.hypot(p.x - was.x, p.z - was.z) / dt : 0; self.met = p ? { x: p.x, z: p.z } : null; self.pace = (self.pace ?? 0) + (speed - (self.pace ?? 0)) * Math.min(1, 6 * dt)
  self.trust = clamp(self.trust + (self.pace < slow ? dt / seconds : self.pace > fast ? -4 * dt / seconds : 0))
  const want = wide + (close - wide) * self.trust, far = who.far, off = far - want; if (Math.abs(off) < .4 || off > 0 && self.trust < .02) { self.goal = null; return null }          // it does not run after a stranger
  self.goal = own(self.at.x + who.to.x * off, self.at.z + who.to.z * off); return null
}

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

export const sitOn = asks('sitOn', { rest: [5, 14], speed: 4, high: 1.6 }, (name, { rest, speed, high }) => c => {
  const { self, near, t, dt, rng } = c
  if (!self.seat || t > self.until) {
    const taken = new Set(near(self.name, 60).map(n => n.self?.seat)), seats = near(name, 40).filter(n => !taken.has(n.node))
    if (!seats.length) return null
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

export const sail = asks('sail', { reach: 3, seconds: 70, turn: 70 }, ({ reach, seconds, turn }) => ({ self, t }) => {
  const { at, velocity: v } = self, home = self.home ??= { ...at }, q = 2 * Math.PI * t / seconds, a = turn * TURN
  const far = reach * Math.sin(q), side = reach / 3 * Math.sin(2 * q)
  const x = home.x + far * Math.sin(a) + side * Math.cos(a), z = home.z + far * Math.cos(a) - side * Math.sin(a)
  return { x: 2 * (x - at.x) - 1.5 * v.x, z: 2 * (z - at.z) - 1.5 * v.z }
})
export const afloat = (level = 0, deep = .1) => ({ self: { at }, from, world }) => world.height(at.x, at.z) < level - deep ? { ...at } : { ...from }

export const roam = asks('roam', { radius: 5, strength: 1.2, firm: 2 }, ([x, y, z], { radius, strength, firm }) => told(({ self: { at } }) =>
  ({ x: strength * (x - at.x) / radius, y: firm * (y - at.y), z: strength * (z - at.z) / radius }), { x, y, z, radius, strength, firm }))
