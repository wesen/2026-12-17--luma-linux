// Why is it here? Everything on the island can be asked this. Plants and machines have their answer in their layer, and a find or a secret has a lambda in its table (finds.js, secrets.js).
// It gets the facts of the spot where it stands on this island, so a sentence with a number in it is true wherever it is said. No drawing.
import { asks } from './core.js'
import { breathOf } from './breath.js'
import { finds } from './finds.js'
import { secrets } from './secrets.js'
import { eatsHere } from './guests.js'

const FAR = 60, STEP = 1.5, AROUND = 24, DROP = 3

// #region factsAt
// What is around a point? region, height above the sea, and hill: how much higher it lies than the land twelve meters away.
// water, rim, foot: meters to the next water, to an edge over which it goes down by at least three meters, and to a wall that goes up as much. Whatever is farther away than 60 meters is left out. way: meters to the next trodden way. shell: to the middle of the island.
// drift: how much of what the shell breathes out falls here, from 0 to 1. delay: so many seconds later the breath is here.
export function factsAt(world, [x, z]) {
  const { height, wet } = world.tables, breath = breathOf(world), y = height.at(x, z), near = {}, tell = (what, d) => { if (!(near[what] <= d)) near[what] = Math.round(d) }; let ring = 0
  for (let k = 0; k < AROUND; k++) {
    const a = 2 * Math.PI * k / AROUND, u = Math.sin(a), w = Math.cos(a); ring += height.at(x + 12 * u, z + 12 * w) / AROUND; let two = y, one = y
    for (let d = STEP; d <= FAR; d += STEP) { const h = height.at(x + d * u, z + d * w); if (h < .1 || wet.at(x + d * u, z + d * w) > .5) { tell('water', d); break } if (h - two > DROP) tell('foot', d); if (two - h > DROP) tell('rim', d); two = one; one = h }
  }
  let way = Infinity; for (const { kind, points } of world.trails.all) if (kind === 'trodden') for (const p of points) way = Math.min(way, Math.hypot(p.x - x, p.z - z))
  return { region: world.region(x, z), height: y, hill: y - ring, ...near, ...way < Infinity && { way: Math.round(way) }, shell: Math.round(Math.hypot(x, z)), drift: breath.drift(x, z), delay: Math.round(breath.delay(x, z)) }
}
// #endregion

// #region reasonsOf
// Everybody's answer: [{ key, kind: 'find' or 'secret', title, at: [x, y, z], region, why, event }]. events: { key: event }, for a history (saga.js): whatever is the trace of an event is here because of the event, and says so.
export const reasonsOf = asks('reasonsOf', { events: {} }, (world, { events }) => {
  const row = (key, kind, { title, why }, [x, z], y) => { const event = events[key] ?? null; return { key, kind, title, at: [x, y, z], region: world.region(x, z), why: event?.says ?? why?.(factsAt(world, [x, z])) ?? null, event: event?.id ?? null } }
  return [...world.finds.map(({ key, at }) => row(key, 'find', finds[key], at, world.tables.height.at(...at))), ...world.secrets.map(({ key, at: [x, y, z] }) => row(key, 'secret', secrets[key], [x, z], y)),
    ...(world.guests ?? []).map(({ seed, at }) => row(`guest ${seed}`, 'find', { title: 'A planted tree', why: () => eatsHere(seed) }, at, world.tables.height.at(...at)))]
})
// #endregion
