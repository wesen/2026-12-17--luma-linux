// The voices of the evening. In the fen small ones call from pool to pool, in the grass of the moor there are threads of sound, and under the great trees somebody plays two notes and waits for the answer. One never sees them.
// Whoever walks up to them hears it at once, because it becomes quiet around him. It begins again when he has stood still for a while, first one of them and then the others. So in the dark one can hear where somebody is walking.
// That holds for everybody. If it becomes quiet in the grass of the moor and the visitor has not moved, somebody else is there (stalker.js).
import { random } from './core.js'
import { hold, soft } from './earth.js'

// #region choirs
// where: which points of the land suit them. room: how many meters they are apart. from, full: the hours in which they begin and in which all of them have joined in. ends, over: the same for the end. by: how loud they still are in the middle of the night. dawn: whether they sing once more before the sun comes up. shy: within so many meters they become quiet. far: from so many meters on, nobody hears them.
export const CHOIRS = {
  pools: { region: 'fen', many: 16, room: 15, where: (y, slope) => y < -.12 && y > -1 && slope < .5, up: .2, from: 18.1, full: 19.6, ends: 22.6, over: 24, by: .5, dawn: true, shy: 9, far: 72 },
  stems: { region: 'moor', many: 16, room: 17, where: (y, slope) => y > 1 && slope < .45, up: .25, from: 18.7, full: 20.2, ends: 22.4, over: 23.8, by: .35, dawn: false, shy: 6, far: 44 },
  flutes: { region: 'forest', many: 9, room: 22, where: (y, slope) => y > 1 && slope < .6, up: 11, from: 17.6, full: 18.8, ends: 20.2, over: 21.2, by: 0, dawn: true, shy: 0, far: 92 },
}
export function choirs(world, list = CHOIRS) {
  const height = (x, z) => world.tables.height.at(x, z), trail = world.tables.trail?.at ?? (() => 0), all = {}
  for (const [key, how] of Object.entries(list)) {
    const place = world.places.find(p => p.key === how.region); if (!place) continue; const rng = random(`choir ${key} ${world.seed}`), spots = [], [mx, mz] = place.middle, r = place.radius ?? 50
    for (let n = 0; n < 900 && spots.length < how.many; n++) { const x = mx + rng(-1.1, 1.1) * r, z = mz + rng(-1.1, 1.1) * r, y = height(x, z), slope = Math.hypot(height(x + .6, z) - height(x - .6, z), height(x, z + .6) - height(x, z - .6)) / 1.2; if (world.region(x, z) !== how.region || !how.where(y, slope) || trail(x, z) > .1 || spots.some(s => Math.hypot(s.x - x, s.z - z) < how.room)) continue; spots.push({ x, y: Math.max(0, y) + how.up, z, high: rng(.9, 1.12), wait: rng(3, 8), calm: 1 }) }
    if (spots.length) all[key] = { how, spots, mouths: [null, null].map(() => ({ spot: null, loud: 0 })) }
  }
  // How many of them sing at this hour, from 0 to 1?
  const song = (how, hour) => { const h = hour < 12 ? hour + 24 : hour, evening = soft(how.from, how.full, h) * (1 - (1 - how.by) * soft(how.ends, how.over, h)), dawn = how.dawn ? soft(27.9, 29, h) * soft(30.7, 29.9, h) : 0; return hold(Math.max(evening * soft(29.4, 27.6, h), dawn)) }
  // Two mouths for each choir: the nearest spot, and the next one. Whoever has to go to another spot becomes quiet first.
  // others: whoever else walks there, as { x, z }.
  function tend({ eye, hour }, visitor, dt, others = []) {
    const heard = {}
    for (const [key, { how, spots, mouths }] of Object.entries(all)) {
      const much = song(how, hour); if (!much && mouths.every(m => m.loud < .01)) continue; const near = spots.map(s => ({ s, d: Math.hypot(s.x - eye[0], s.z - eye[2]) })).filter(q => q.d < how.far).sort((a, b) => a.d - b.d).slice(0, 2)
      for (const { s, d } of near) { const comes = how.shy && (d < how.shy && visitor.speed > .45 || others.some(o => Math.hypot(s.x - o.x, s.z - o.z) < 1.5 * how.shy)); s.calm = comes ? Math.max(0, s.calm - 3.5 * dt) : visitor.still > s.wait || d > 1.7 * how.shy ? Math.min(1, s.calm + .22 * dt) : s.calm }
      const want = near.map(q => q.s); mouths.forEach((m, k) => {
        if (m.spot && !want.includes(m.spot)) { m.loud = Math.max(0, m.loud - 1.6 * dt); if (m.loud < .02) m.spot = null } if (!m.spot) { const free = want.find(s => !mouths.some(o => o.spot === s)); if (free) { m.spot = free; m.loud = 0 } }
        if (m.spot && want.includes(m.spot)) { const goal = much * m.spot.calm * (want[0] === m.spot ? 1 : .8); m.loud += hold(goal - m.loud, -3 * dt, .7 * dt) } if (m.spot && m.loud > .004) heard[key + (k ? ' 2' : '')] = [m.spot.x, m.spot.y, m.spot.z, m.loud, m.spot.high]
      })
    }
    return heard
  }
  return { all, song, tend }
}
// #endregion
