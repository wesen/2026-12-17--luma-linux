// The breath of the great shell: one event for everybody who lives on the island, as a function of the time. Every three minutes a deep tone, and then, for 25 seconds, pale specks stream out of its holes.
// The wind carries them away, and whatever lives in the lee lives on them. Nobody keeps a list of who has been told: each place asks how long ago the breath has come by. No drawing (plume.js draws it).
import { asks, told, ease } from './core.js'

// Which way the wind goes, seen from above: x to the east, z to the south. The specks that drift around the eye go the same way (adrift.js).
// This is the west wind of the usual island. Every other island has a wind of its own (layout.js, seated.js), and whoever wants to know it asks breathOf(world).wind.to, or windIn(world).
export const WIND = [.977, .212]
export const windIn = world => world?.chart?.wind ?? WIND
// By how many degrees another wind is turned against the usual one, seen from above. For whatever has been written for a wind from the west.
export const blownBy = ([x, z]) => (Math.atan2(x, z) - Math.atan2(...WIND)) / Math.PI * 180
// No breath has come here yet: so long ago that nobody remembers it.
export const NEVER = 1e6
const FOOT = 45          // so far from its middle the shell itself ends. Within, the breath is there at once

// #region breathing
// breathing({ wind: 1 }) gives one breath, for a world or for a scene of your own whose shell stands in the middle.
// wind: 1 is usual, and carries it 6 meters in a second. to: where the wind goes, as [x, z] of length one. every and lasts: seconds. first: when it breathes for the first time.
//   since(x, z, t)     how many seconds ago has it reached this point? Below zero it is still on its way. NEVER: none has begun yet
//   drift(x, z)        how much of the drift falls here, from 0 to 1. Nearly nothing in the west
//   strength(x, z, t)  how strongly one feels it here at this moment, from 0 to 1
//   answer(x, z, t)    how far somebody here has opened to it, from 0 to 1: up in four seconds, open for forty, and slowly down again
//   out(t)             how many seconds ago has the shell begun to breathe out? Whoever only hears it asks this, because the tone is everywhere at once
//   next(t)            how many seconds until it begins again
//   call(t)            let it breathe now, or as soon as the last one is over. Gives the moment at which it begins. From then on it goes on from there, every three minutes
// t is the time of the lambda that asks. All of them but the last can be read by a table: told(({ self, t }) => …, { since: breath.since }).
export const breathing = asks('breathing', { wind: 1, to: null, every: 180, lasts: 25, first: 45 }, ({ wind, to, every, lasts, first }) => {
  const plan = { first }, [wx, wz] = to ?? WIND, ahead = Math.max(2, 6 * wind), calm = Math.min(1, wind / .6)

  // How long does it take to come here? It runs with the wind. Across it comes slowly, and against the wind it creeps with 2 meters in a second.
  const delay = told((x, z) => {
    const r = Math.max(1, Math.hypot(x, z)), lee = (x * wx + z * wz) / r          // lee: 1 where the wind goes, -1 where it comes from
    return Math.max(0, r - FOOT) / (2 + (ahead - 2) * (1 + lee) / 2)
  }, { wx, wz, ahead, FOOT })
  const out = told(t => { const gone = t - plan.first; return gone < 0 ? NEVER : gone - every * Math.floor(gone / every) }, { plan, every, NEVER })
  const since = told((x, z, t) => { const gone = out(t); return gone === NEVER ? NEVER : gone - delay(x, z) }, { out, delay, NEVER })

  // What the wind carries comes down in the lee. In still air it falls evenly around the shell, and on the shell itself there is always some of it.
  const drift = told((x, z) => {
    const r = Math.max(1, Math.hypot(x, z)), lee = ease(-.45, .75, (x * wx + z * wz) / r), much = .5 + (lee - .5) * calm, near = ease(55, 25, r)
    return (much + (.75 - much) * near) * (1 - ease(90 + 40 * wind, 200 + 50 * wind, r))
  }, { ease, wx, wz, calm, wind })

  const strength = told((x, z, t) => { const s = since(x, z, t); return drift(x, z) * ease(0, 4, s) * (1 - ease(lasts, lasts + 14, s)) }, { ease, since, drift, lasts })
  const answer = told((x, z, t) => { const s = since(x, z, t); return ease(.03, .15, drift(x, z)) * ease(0, 4, s) * (1 - ease(40, 62, s)) }, { ease, since, drift })

  const next = t => t < plan.first ? plan.first - t : every - out(t)
  // Somebody has opened to the last one. So a new one waits until the farthest have closed again.
  const call = t => { const gone = t < plan.first ? NEVER : out(t); return plan.first = t + (gone < REST ? REST - gone : 0) }
  return { kind: 'breath', wind: { to: [wx, wz], speed: 6 * wind }, every, lasts, get first() { return plan.first }, delay, since, drift, strength, answer, out, next, call }
})
const REST = 85
// #endregion

// A world has one breath, and everybody who asks for it gets the same one.
const known = new WeakMap()
export const breathOf = world => { if (!known.has(world)) known.set(world, breathing({ wind: world.options?.wind ?? 1, to: windIn(world) })); return known.get(world) }
