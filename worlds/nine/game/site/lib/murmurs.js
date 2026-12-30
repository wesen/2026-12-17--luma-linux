// Wherever one stands in the wild land, something calls, and it is not farther away than forty meters. The finds and the wonders do most of it (finds.js, calls and quiet).
// This counts what else can be noticed: what lies over the ravines, what stands at the ends of the hidden ways. Where still nothing calls, it puts a small sign of its own.
import { calls, quiet } from './finds.js'

// What a region puts into a silent place, how high it is, and in what it makes itself noticed.
export const SIGN = { landing: ['post', 4.6], fen: ['lamp', 2.6], forest: ['ring', 4.5], terraces: ['trumpet', 4.8], throat: ['steam', 8], whorl: ['horn', 5], moor: ['holed', 3.2], sands: ['leg', 5.4], yard: null, hollow: null }
const SIGHT = 24, sightOf = world => (x, z) => world.region(x, z) === 'forest' ? SIGHT : 200          // so far one sees between the trunks

// #region callers
// What can be noticed besides finds and wonders: { key, at, high, near }.
export const callers = world => {
  const end = key => world.trails.all.find(w => w.key === key)?.points, cap = end('cap')?.find(p => p.mid), noon = end('noon')?.find(p => p.dug || p.under), log = end('log')?.filter(p => p.how === 'log'), out = world.crossings.map(({ at, of }, i) => ({ key: `crossing ${i} ${of}`, at, high: 2, near: 8 }))
  if (cap) out.push({ key: 'water tower', at: cap.mid, high: 23, near: 6 }); if (noon) out.push({ key: 'open hatch', at: [noon.x, noon.z], high: 1.2, near: 3 }); if (log?.length) { const p = log[log.length >> 1]; out.push({ key: 'hollow log', at: [p.x, p.z], high: 4, near: 16 }) }
  return out
}
// #endregion

// #region murmurs
// The small signs, each where it can be noticed from as many silent places as possible: [{ key, kind, at, high, turn }].
export function murmurs(world, most = 20) {
  const height = (x, z) => world.tables.height.at(x, z), wonders = [...world.wonders, ...callers(world)], ask = { height, sight: sightOf(world), within: 40 }, ways = world.trails.all.flatMap(w => w.points.filter((_, i) => i % 3 === 0)), out = []
  let { silent } = quiet({ ...ask, region: world.region, wet: (x, z) => world.tables.wet.at(x, z), ways: world.ways, finds: world.finds, wonders, step: 8 })
  const good = ([x, z]) => { const y = height(x, z), slope = Math.hypot(height(x + 1.5, z) - height(x - 1.5, z), height(x, z + 1.5) - height(x, z - 1.5)) / 3, of = world.region(x, z); return y > .4 && slope < .45 && !!SIGN[of] && world.tables.wet.at(x, z) < .3 && ways.every(p => (p.x - x) ** 2 + (p.z - z) ** 2 > 42) && [...world.finds, ...world.hideouts].every(f => Math.hypot(f.at[0] - x, f.at[1] - z) > f.room + 6) && world.wonders.every(w => Math.hypot(w.at[0] - x, w.at[1] - z) > (w.free || w.near * .5) + 4) }
  const hears = (at, one) => Math.hypot(at[0] - one.at[0], at[1] - one.at[1]) < 5 || calls({ ...ask, at, finds: [], wonders: [one] }).length > 0
  // Around every silent place five spots for a sign are tried. Who would notice a sign there does not change while signs are put up, so it is asked once. What changes is who is still silent.
  const spots = silent.flatMap(([x, z]) => [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]].map(([a, b]) => ({ x, z, at: [x + a, z + b] })).filter(({ at }) => good(at)).map(q => { const of = world.region(...q.at), [kind, high] = SIGN[of]; return { ...q, one: { key: '', kind, at: q.at, high, near: 1, region: of, turn: (q.at[0] * 37 + q.at[1] * 91) % 360 }, bonus: .04 * Math.min(6, height(...q.at) - height(q.x, q.z)) } })), still = new Set(silent)
  const place = new Map(silent.map(q => [`${q}`, q])); for (const q of spots) { q.from = place.get(`${[q.x, q.z]}`); q.heard = silent.filter(p => hears(p, q.one)) }
  while (still.size && out.length < most) {
    let best = null, many = 0; for (const q of spots) { if (!still.has(q.from) || out.some(o => Math.hypot(o.at[0] - q.at[0], o.at[1] - q.at[1]) < 20)) continue; const n = q.heard.reduce((n, p) => n + still.has(p), 0) + q.bonus; if (n > many) { many = n; best = q } }
    if (many < 1) break; out.push({ ...best.one, key: `sign ${out.length}` }); for (const p of best.heard) still.delete(p)
  }
  silent = [...still]
  return Object.assign(out, { silent })
}
// #endregion
