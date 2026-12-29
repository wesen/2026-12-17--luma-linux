import { asks, told, ease } from './core.js'

export const WIND = [.977, .212]
export const windIn = world => world?.chart?.wind ?? WIND
export const blownBy = ([x, z]) => (Math.atan2(x, z) - Math.atan2(...WIND)) / Math.PI * 180
export const NEVER = 1e6
const FOOT = 45          // so far from its middle the shell itself ends. Within, the breath is there at once

export const breathing = asks('breathing', { wind: 1, to: null, every: 180, lasts: 25, first: 45 }, ({ wind, to, every, lasts, first }) => {
  const plan = { first }, [wx, wz] = to ?? WIND, ahead = Math.max(2, 6 * wind), calm = Math.min(1, wind / .6)

  const delay = told((x, z) => {
    const r = Math.max(1, Math.hypot(x, z)), lee = (x * wx + z * wz) / r          // lee: 1 where the wind goes, -1 where it comes from
    return Math.max(0, r - FOOT) / (2 + (ahead - 2) * (1 + lee) / 2)
  }, { wx, wz, ahead, FOOT })
  const out = told(t => { const gone = t - plan.first; return gone < 0 ? NEVER : gone - every * Math.floor(gone / every) }, { plan, every, NEVER })
  const since = told((x, z, t) => { const gone = out(t); return gone === NEVER ? NEVER : gone - delay(x, z) }, { out, delay, NEVER })

  const drift = told((x, z) => {
    const r = Math.max(1, Math.hypot(x, z)), lee = ease(-.45, .75, (x * wx + z * wz) / r), much = .5 + (lee - .5) * calm, near = ease(55, 25, r)
    return (much + (.75 - much) * near) * (1 - ease(90 + 40 * wind, 200 + 50 * wind, r))
  }, { ease, wx, wz, calm, wind })

  const strength = told((x, z, t) => { const s = since(x, z, t); return drift(x, z) * ease(0, 4, s) * (1 - ease(lasts, lasts + 14, s)) }, { ease, since, drift, lasts })
  const answer = told((x, z, t) => { const s = since(x, z, t); return ease(.03, .15, drift(x, z)) * ease(0, 4, s) * (1 - ease(40, 62, s)) }, { ease, since, drift })

  const next = t => t < plan.first ? plan.first - t : every - out(t)
  const call = t => { const gone = t < plan.first ? NEVER : out(t); return plan.first = t + (gone < REST ? REST - gone : 0) }
  return { kind: 'breath', wind: { to: [wx, wz], speed: 6 * wind }, every, lasts, get first() { return plan.first }, delay, since, drift, strength, answer, out, next, call }
})
const REST = 85

const known = new WeakMap()
export const breathOf = world => { if (!known.has(world)) known.set(world, breathing({ wind: world.options?.wind ?? 1, to: windIn(world) })); return known.get(world) }
