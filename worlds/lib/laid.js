// Where the traces of a history lie on an island. The history (saga.js) says in which region something is, and what one sees there. Here everything gets a place that suits it: at the wall of the shell, at the shore, on a hill, or somewhere in the grass, off all ways.
// If one of the small places of the island (finds.js) shows already what a trace says, it gets no second scene: then this place belongs to the history. Their scenes stand in relics.js.
import { asks, clamp, fail, random } from './core.js'
import { SCENES } from './found.js'
import { sceneOf } from './relics.js'
import { told, TAU, cos, sin } from './findkit.js'
import { chalkName } from './chalkmarks.js'
import { surroundings } from './secrets.js'
import { angleOf, openings, outer, skin, turnAt } from './whorl.js'

// #region fits
// Traces that are a small place of the island: [kind of the trace, place, which of its sentences].
const FITS = [['shells', 'shells'], ['gaze', 'gaze'], ['jar', 'jar'], ['pane', 'pane'], ['notches', 'notches'], ['drawing', 'drawing'], ['wheels', 'wheels'], ['table', 'table', /as large as a boat\.$/], ['hat', 'hat', /two round holes\.$/], ['coat', 'coat', /sits on a log/], ['boat', 'boat', /High up in a tree/], ['balance', 'balance', /on the other side nothing/], ['camp', 'camp', /cups one stands/], ['listeners', 'listeners', /horn/], ['door', 'door', /ajar/], ['prints', 'prints', /Two rows of prints/]]
export const findFor = t => FITS.find(([kind, , says]) => kind === t.key && (!says || says.test(t.says)))?.[1] ?? null
// What stands at a wonder and is told by the wonder itself needs nothing. These few stand beside it.
const BESIDE = new Set(['bells', 'door', 'trees', 'crack'])
export const silent = t => !!t.wonder && !BESIDE.has(t.key)
const eighth = t => t.key === 'chalk' && !!t.sentence?.flat().includes('hat')          // two of them have drawn an eighth sign on the rock with the seven
// #endregion

// #region wall
// The wall of the shell is uneven, and ribs run over it. So it is read from its surface, once: for every degree and every half meter of height, how far away from the middle it is.
const HIGH = 48; let rim = null
const rimOf = () => rim ??= (() => { const out = new Float32Array(360 * HIGH), { position: P } = skin(0, 1, .5).mesh(); for (let i = 0; i < P.length; i += 3) { const h = Math.floor(2 * (P[i + 1] - 4)); if (h < 0 || h >= HIGH) continue; const k = (Math.round(Math.atan2(P[i], P[i + 2]) * 360 / TAU) + 360) % 360 * HIGH + h, r = Math.hypot(P[i], P[i + 2]); if (r > out[k]) out[k] = r } return out })()
// How far away is it in a direction, for something that is so wide and so high and stands on this ground (meters above the usual sea)? Gives [the farthest point, how uneven it is], or null.
const wallAt = (degrees, ground, wide, high) => { const m = rimOf(), a = Math.max(1, Math.round(wide / 2 / 47 * 360 / TAU)), from = Math.max(0, Math.floor(2 * (ground - 4.6))), to = Math.min(HIGH - 1, Math.floor(2 * (ground + high - 4))); let far = 0, least = Infinity; for (let d = -a; d <= a; d++) { let here = 0; for (const e of [d, d + 1]) for (let h = from; h <= to; h++) here = Math.max(here, m[((Math.round(degrees) + e) % 360 + 360) % 360 * HIGH + h]); if (!here) continue; far = Math.max(far, here); least = Math.min(least, here) } return far ? [far, far - least] : null }
const bearing = o => angleOf(o.t) * 360 / TAU % 360, CRACK = bearing(openings.find(o => o.key === 'crack')), BACK = bearing(openings.find(o => o.key === 'back')), LOWEST = bearing(openings.filter(o => o.key === 'hole').reduce((a, b) => a.y < b.y ? a : b)), apart = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180)
// #endregion

// #region placeRelics
// placeRelics({ past, height, region, streams, ways, finds, hideouts, wonders, views, fixed, wind, water }) gives rows like those of the finds, with the trace that each of them shows: [{ key, trace, at: [x, z], turn, room, level, region, seed, front }].
// past: what saga() gives. The others are what placeSecrets() takes. wind: where the wind blows to. The same history on the same land gives the same places. Whoever has found no place is in left, as numbers of traces.
const clear = 1.6
export const placeRelics = asks('placeRelics', { past: null, height: null, region: null, wet: 0, streams: [], ways: [], finds: [], hideouts: [], wonders: [], views: [], fixed: [], reach: 204, sea: 0, water: 0, wind: [1, 0] }, ({ past, height, region, wet, streams, ways, finds, hideouts, wonders, views, fixed, reach, sea, water, wind }) => {
  if (!past?.traces) fail('E634', 'placeRelics() needs a history', 'For example placeRelics({ past: saga(world), height, region }).')
  const { high: f, nearest, uneven, inView } = surroundings({ height, wet, streams, ways, views, reach, sea }), rng = random(`relics ${past.seed}`), of = (v, c, or) => typeof v === 'function' ? v(c) : v ?? or
  // Every dry point, four meters apart, by region.
  const spots = {}; for (let i = -Math.floor(reach / 4); i <= reach / 4; i++) for (let j = -Math.floor(reach / 4); j <= reach / 4; j++) { const x = (i + rng(-.45, .45)) * 4, z = (j + rng(-.45, .45)) * 4, luck = rng(), y = f(x, z); if (y < sea + .5) continue; const key = region(x, z); if (key) (spots[key] ??= []).push({ x, z, y, luck, key }) }
  const full = [...finds.map(p => [...p.at, p.room + 1]), ...hideouts.map(p => [...p.at, p.room + 2]), ...wonders.map(w => [...w.at, Math.max(w.free ?? 0, w.room ?? 0, 8)]), ...fixed]
  const free = (x, z, r) => full.every(([a, b, q]) => (a - x) ** 2 + (b - z) ** 2 > (q + r + clear) ** 2), off = (x, z, r) => { const w = nearest(0, x, z, r + 2.4); if (w) return false; if (nearest(1, x, z, r + 1.2)) return false; const s = nearest(2, x, z, r + 5); return !s || s.far - s.at[2] > r + .6 }
  const hill = (x, z, y) => { let sum = 0; for (let k = 0; k < 10; k++) sum += f(x + 15 * sin(36 * k), z + 15 * cos(36 * k)); return y - sum / 10 }, seaward = (x, z, far = 90) => { for (let d = 6; d <= far; d += 6) for (let k = 0; k < 24; k++) if (f(x + d * sin(15 * k), z + d * cos(15 * k)) < sea) return { turn: 15 * k, far: d }; return null }
  const sees = ([x, z], [a, b], up = 1.7) => { const y0 = f(x, z) + up, y1 = f(a, b) + up, n = Math.ceil(Math.hypot(a - x, b - z) / 2); for (let i = 1; i < n; i++) if (f(x + (a - x) * i / n, z + (b - z) * i / n) > y0 + (y1 - y0) * i / n) return false; return true }
  const toward = (x, z, a, b) => Math.atan2(a - x, b - z) * 360 / TAU, wayFrom = (x, z) => { const a = nearest(0, x, z, 60), b = nearest(1, x, z, 40); const w = !b || a && a.far < b.far + 12 ? a : b; return w && toward(x, z, w.at[0], w.at[1]) }

  // From which side does one come? From the way, if the land lets one through there, and else from the nearest side that is open. null: it lies behind land or water on all sides.
  const side = (x, z, y, r) => { const way = wayFrom(x, z) ?? toward(x, z, 0, 0); for (const e of [0, 40, -40, 80, -80, 125, -125, 180]) if ([1, 2.6, 4.2].every(d => { const h = f(x + (r + d) * sin(way + e), z + (r + d) * cos(way + e)); return h > sea + .25 && Math.abs(h - y) < .3 * (r + d) })) return way + e; return null }

  const rows = [], left = [], same = new Map(), put = (t, i, key, c, s, x, z, turn, how = {}) => { const room = of(s.room, c, 2), l = room + 4, from = how.from ?? wayFrom(x, z) ?? turn; full.push([x, z, room]); rows.push({ key, title: chalkName(t.key), trace: t, of: i, at: [x, z], turn: (turn % 360 + 360) % 360, room, level: how.level ?? 0, soft: 1.6, region: region(x, z) ?? t.region, seed: t.seed + (how.second ? 1 : 0), front: [x + l * sin(from), z + l * cos(from)], small: room < 2.4 && of(s.tall, c, 2) < 1.9 }) }
  // Whoever needs the wall comes first, because there is least room, and then the large ones.
  const list = past.traces.map((t, i) => { const find = finds.find(p => p.key === findFor(t)); if (find) { same.set(i, find); return null } const key = eighth(t) ? 'key' : silent(t) ? null : sceneOf(t), s = SCENES[key]; if (!s || t.key === 'key' && past.traces.some(eighth)) return null; const c = told({ seed: t.seed, trace: t, region: t.region }); return { t, i, key, s, c, r: of(s.room, c, 2), leans: !!of(s.leans, c, false) } }).filter(Boolean).sort((a, b) => b.leans - a.leans || b.r - a.r || a.i - b.i)
  for (const { t, i, key, s, c, r, leans } of list) {
    const says = t.says ?? '', faces = of(s.faces, c, null), [ax, az] = t.at, tall = of(s.tall, c, 2), pair = !!of(s.pair, c, false); let best = null, most = -Infinity; const take = (score, spot) => { if (score > most) { most = score; best = spot } }
    // At the wall. What has to do with its lowest hole stands near it, and what has to do with a crack near the one in its foot, but never in front of them. Behind the hole at the back the land is a cave, so nothing leans there.
    if (leans) {
      const goal = /lowest hole|largest hole/.test(says) ? LOWEST : /crack|entrance/.test(says) && t.key !== 'crack' ? CRACK : null, own = toward(0, 0, ax, az)
      for (let d = 0; d < 360; d += 3) {
        if (apart(d, CRACK) < 5 + 1.2 * r || apart(d, LOWEST) < 2 + 1.2 * r || apart(d, BACK) < 20) continue; const e = outer(turnAt(d, 0)) + 4, y = f(e * sin(d), e * cos(d)), wall = y > sea + .5 && y < 24 ? wallAt(d, y + water, 2.1 * r, Math.min(tall, 4.5)) : null; if (!wall || wall[1] > 1.6) continue
        const R = wall[0] + .95, x = R * sin(d), z = R * cos(d), y0 = f(x, z), at = (u, v) => f(x + u * cos(d) + v * sin(d), z + v * cos(d) - u * sin(d)); if (!free(x, z, r) || !off(x + .3 * r * sin(d), z + .3 * r * cos(d), r)) continue
        const steep = Math.max(...[[0, .5], [-.6, .3], [.6, .3], [-.5, 1], [.5, 1], [0, 1.6]].map(([u, v]) => Math.abs(at(u * r, v * r) - y0) / Math.max(1, Math.hypot(u, v) * r))); if (!(steep < .2)) continue
        take((goal === null ? -apart(d, own) / 90 : -apart(d, goal) / 40) - 4 * steep - .6 * wall[1] + .3 * rng(), { x, z, turn: d, from: d })
      }
      if (best) { put(t, i, key, c, s, best.x, best.z, best.turn, best); continue } left.push(i); continue
    }
    const wonder = t.wonder && wonders.find(w => w.key === t.wonder), named = !wonder && /the skull/.test(says) ? wonders.find(w => w.key === 'skull') : null, beside = wonder ?? named, onHill = /\bhills?\b/.test(says), atWall = t.region === 'whorl' && /shell/.test(says) && !/path/.test(says), shore = !!t.shore || /at the water|out of the sea|on the beach/.test(says)
    const look = (from, strict) => { for (const { x, z, y, luck } of from) {
      let score = .5 * luck; const far = Math.hypot(x - (beside?.at[0] ?? ax), z - (beside?.at[1] ?? az)); score -= far / (beside ? 9 : 45); if (score + 1.6 <= most) continue
      if (atWall) { const d = Math.hypot(x, z) - 50; if (d < r + 3) continue; score -= Math.max(0, d - r - 8) / 14 } else if (Math.hypot(x, z) < 53 + r) continue
      if (score + 1.6 <= most || !free(x, z, r) || !off(x, z, r)) continue
      const way = nearest(0, x, z, 60); score -= way ? Math.max(0, way.far - r - 26) / 24 : 1.4; if (key === 'key') score -= way ? Math.max(0, way.far - 15) / 12 : 2; if (inView(x, z, r)) { if (tall > 1.6 && strict) continue; score -= .5 }
      if (onHill) score += 1.2 * clamp(hill(x, z, y) / 2.2); if (shore) { const s = seaward(x, z, 24); if (!s) { if (strict) continue; score -= 1.2 } else score += .9 - s.far / 28 }
      if (score <= most) continue; const slope = uneven(x, z, Math.max(1.2, r)); if (!(slope < (strict ? .3 : .45))) continue; const from = side(x, z, y, r); if (from === null && strict) continue; take(score - 2.2 * slope - (from === null ? 1 : 0), { x, z, y, slope, from }) } }
    look(spots[t.region] ?? [], true); if (!best) look(spots[t.region] ?? [], false); if (!best && !beside) look(Object.values(spots).flat().filter(q => !['hollow', 'throat'].includes(q.key) && Math.hypot(q.x - ax, q.z - az) < 110), false)
    if (!best) { left.push(i); continue }
    const turnAtSpot = ({ x, z, from }, other = null) => { const toWay = from ?? wayFrom(x, z) ?? toward(x, z, 0, 0), beach = seaward(x, z), across = toward(0, 0, ...wind); return other ? toward(x, z, other.x, other.z) : faces === 'shell' ? toward(x, z, 0, 0) : faces === 'out' && s.arc && of(s.arc, c, false) ? toward(0, 0, x, z) : faces === 'sea' ? beach?.turn ?? toward(0, 0, x, z) : faces === 'land' ? (beach?.turn ?? toward(0, 0, x, z)) + 180 : faces === 'wind' ? apart(across, toWay) < 90 ? across : across + 180 : toWay + 34 * (rng() - .5) }, level = p => p.slope > .05 ? Math.min(4, r * .95) : 0
    if (!pair) { put(t, i, key, c, s, best.x, best.z, turnAtSpot(best), { level: level(best), from: best.from }); continue }
    // Two that belong together: the second one stands where one sees it from the first.
    const one = best, [a, b] = t.key === 'lamps' ? [8, 13] : t.key === 'shelf' ? [12, 24] : [20, 70]; full.push([one.x, one.z, r]); best = null; most = -Infinity
    for (const { x, z, y, luck } of spots[t.region] ?? []) { const d = Math.hypot(x - one.x, z - one.z); if (d < a || d > b || !free(x, z, r) || !off(x, z, r)) continue; const slope = uneven(x, z, Math.max(1.2, r)); if (!(slope < .4)) continue; take(.5 * luck + (onHill ? clamp(hill(x, z, y) / 2.2) : 0) - Math.abs(d - (a + b) / 2) / b - 2 * slope + (sees([one.x, one.z], [x, z]) ? 1.5 : 0), { x, z, y, slope, from: side(x, z, y, r) }) }
    full.pop(); const two = best, facing = faces === 'other' && two; put(t, i, key, c, s, one.x, one.z, turnAtSpot(one, facing ? two : null), { level: level(one), from: one.from }); if (two) put(t, i, key, c, s, two.x, two.z, turnAtSpot(two, facing ? one : null), { level: level(two), from: two.from, second: true })
  }
  return Object.assign(rows, { left, same })
})
// #endregion

// #region pastOn
// The history, as soon as everything lies where it lies: its traces and events have the places of the scenes, and a trace knows its scene (relic) or the small place that shows it (find). What stands at a wonder goes with it, if somebody carries it away.
export function pastOn(past, relics, wonders = []) {
  const moved = new Map(), key = ([x, z]) => `${x},${z}`, traces = past.traces.map((t, i) => { const row = relics.find(r => r.of === i), find = relics.same.get(i), shared = !row && t.key === 'key' ? relics.find(r => r.key === 'key') : null, p = row ?? find ?? shared; if (!p) { const w = t.wonder && wonders.find(w => w.key === t.wonder); if (!w || key(w.at) === key(t.at)) return t; moved.set(key(t.at), [...w.at]); return { ...t, at: [...w.at], region: w.region ?? t.region } } moved.set(key(t.at), p.at); return { ...t, at: p.at, region: p.region ?? t.region, ...find ? { find: find.key } : { relic: relics.indexOf(row ?? shared) } } }), now = at => at && (moved.get(key(at)) ?? at)
  return { ...past, traces, events: past.events.map(e => { const t = traces.find(q => q.event === e.id); return { ...e, at: t?.at ?? now(e.at) } }), wear: past.wear?.map(w => ({ ...w, from: now(w.from), to: now(w.to) })), ...past.question && { question: { ...past.question, hints: traces.filter(t => t.hint) } } }
}
// #endregion
