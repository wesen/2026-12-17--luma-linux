// The large island as a page of lines (systems.js). A line makes one thing, and what its rule has to know stands in its brackets. The steps themselves stand in atlas.js and in its neighbors.
// Nobody writes down in which order they are done. So this page can be read in three ways, like the small ones of chapter 27: what comes first, what has to be made again after a change, and why something is as it is (because.js).
//   const world = island({ water: 1, regions: { moor: 'sands', sands: 'moor' } })
//   show(...world.scene())
// island({ … }) answers at once. Everything is worked out when somebody asks for it. Whatever has been worked out before, for this island or for the one before it, is kept. Nothing in here draws.
import { facesOf, tressesOf } from './tresses.js'
import { asks, field, fail, kindOf, stateOf } from './core.js'
import { atlas as page, World, Table, downhill } from './systems.js'
import { walk } from './ways.js'
import { hold, lerp, nearestTo, soft, REACH, TAU } from './earth.js'
import { tableOf, layOut, roughLand, roughTold, roughHeard, withRooms, wondersOf, spotIn, placed, shellSpot, bedrock, stripsOf, oneOf, rockAt, fineLand, floorsOf, hallFloor, capFloor } from './atlas.js'
import { waters } from './streams.js'
import { takenOf, journey } from './trails.js'
import { turnAt } from './whorl.js'
import { holesOf } from './holes.js'
import { decksOf as findDecks, afoot, finds as FINDS } from './finds.js'
import { reasonsOf } from './reasons.js'
import { nothingToTell } from './whatwas.js'
import { treeOf } from './orchard.js'
import { callers } from './murmurs.js'
import { breathing } from './breath.js'
import { groundOf } from './soils.js'
import { mapOn, drawnMap } from './drawnmap.js'
import { sceneOf, sceneSlowly } from './world-scene.js'
import { besides, growthSlowly, layersOf, forgetPieces, regionsOf, pieceFor } from './world-growth.js'
import { all } from './biotope.js'
import { awake, share } from './elsewhere.js'
import { checkTrees } from './orchard.js'
import { stamp } from './stamp.js'
import { family, seated } from './seated.js'
import { dwellers } from './islandlife.js'
import { layerOf, footOf } from './rules.js'
import { darkness } from './dark.js'
import { whyHere, region as regionHere } from './because.js'
import { solidOf } from './landmarks.js'
import { gateRoof } from './footways.js'
import { REGIONS } from './regions/index.js'
import { edgeOf } from './regions/landing.js'

// ---------------------------------------------------------------- what somebody can choose

// #region charts
// The plan of another island, or null for the one that we have laid out by hand. shape: null for the first island, 'any' if the number shall choose, or the name of a shape (layout.js). from: the direction from which the wind comes, in degrees of the compass, or null if the number shall choose it.
export const SHAPES = ['any', 'round', 'crescent', 'ring', 'ridge', 'twins', 'scatter', 'spiral']
// plan: a layout with regions, rules and a shape that somebody has written (layout.js, region.js), or one of its islands.
const charts = new Map(), numbers = new WeakMap(); let many = 0
// Nobody can see from outside whether two layouts say the same. So every one has a number, and whoever writes it again gets another island.
const numbered = plan => { const key = stateOf(plan) ?? plan; if (!numbers.has(key)) numbers.set(key, ++many); return numbers.get(key) }
export function chartOf(seed, shape = null, from = null, plan = null) {
  if (shape === null && plan === null) return null; const key = `${seed} ${shape} ${from} ${plan && numbered(plan)}`; if (charts.has(key)) return charts.get(key)
  const chart = seated(isOne(plan) ? plan : family({ plan, shape: shape === 'any' ? null : shape, wind: from }).at(seed)); charts.set(key, chart); if (charts.size > 24) charts.delete(charts.keys().next().value); return chart
}
const isOne = v => kindOf(v) === 'object' && v.kind === 'island plan', planOf = v => v === null || kindOf(v) === 'layout' ? v : isOne(v) ? v.places.some(p => ['throat'].includes(p.name)) ? fail('E608', 'one cannot walk through the Throat and the Hollow of this plan yet', 'Give the layout itself: island({ seed: 7, plan: layout() }). It leaves them out.') : v : fail('E608', `island({ plan }) takes a layout, not a ${kindOf(v)}`, "Such as island({ seed: 7, plan: layout().region(region('Glass Flats')) }).")
// #endregion

// #region options
// What the reader can change, and how far. group: where it stands on the desk. low and high: what is at the ends.
export const ranges = {
  water: { group: 'land', title: 'Water', min: -2, max: 4, step: .1, unit: ' m', says: 'How high the water stands, compared with the usual height', low: 'a dry year', high: 'a flood' },
  growth: { group: 'grows', title: 'Growth', min: .3, max: 1.5, step: .05, unit: '', says: 'How much grows, everywhere', low: 'bare', high: 'overgrown' },
  rhythm: { group: 'grows', title: 'Rhythm', min: 0, max: 1, step: .05, unit: '', says: 'How much thick and open places differ along the ways', low: 'even', high: 'thick, then wide open' },
  wind: { group: 'land', title: 'Wind', min: 0, max: 2.5, step: .1, unit: '', says: 'How strongly the wind blows', low: 'still air', high: 'a storm' },
  giants: { group: 'lives', title: 'Large ones', min: 0, max: 2, step: .1, unit: '', says: 'How many of the large ones there are', low: 'none', high: 'twice as many' },
  swarms: { group: 'lives', title: 'Small ones', min: 0, max: 2, step: .1, unit: '', says: 'How many of the small ones there are', low: 'none', high: 'twice as many' },
  years: { group: 'time', title: 'Years', min: 0, max: 400, step: 10, unit: ' years', says: 'How long nobody has lived here', low: 'since yesterday', high: 'nobody remembers' },
  hour: { group: 'time', title: 'Hour', min: 0, max: 24, step: .25, unit: ' h', says: 'When one arrives', low: 'close to midnight', high: 'close to midnight' },
}
const usual = { seed: 7, shape: null, from: null, plan: null, water: 0, pillars: 1, growth: 1, rhythm: .7, wind: 1, giants: 1, swarms: 1, years: 160, hour: 9, regions: {}, wonders: {}, trees: [] }
const checked = o => {
  if (o.shape !== null && !SHAPES.includes(o.shape)) fail('E606', `there is no shape of a valley called '${o.shape}'`, `There are ${SHAPES.join(', ')}.`); if (o.from !== null && !(typeof o.from === 'number' && Math.abs(o.from) <= 360)) fail('E607', `island({ from: ${o.from} }) is no direction`, 'Degrees of the compass: 0 is north, 90 east.'); planOf(o.plan)
  checkTrees(o.trees); if (!Number.isInteger(o.seed)) fail('E602', `island({ seed }) takes a whole number, not ${o.seed}`, 'For example { seed: 7 }.')
  for (const [name, { min, max }] of Object.entries(ranges)) if (typeof o[name] !== 'number' || !(o[name] >= min && o[name] <= max)) fail('E603', `island({ ${name}: ${o[name]} }) is out of its range`, `It goes from ${min} to ${max}: ${ranges[name].low} … ${ranges[name].high}.`)
  return o
}
// On the page, some of them have another name, because a line has the usual one: 'water' says there how much rain comes together, and 'wonders' is the list of them.
export const NAMES = { water: 'sea', pillars: 'pillared', regions: 'exchanged', wonders: 'moved', trees: 'planted', plan: 'layout' }
const chosenOf = ({ seed, plan, ...o }) => Object.fromEntries(Object.entries({ ...o, plan: plan && { plan, toJSON: () => numbered(plan) } }).map(([k, v]) => [NAMES[k] ?? k, v]))
// #endregion


// ---------------------------------------------------------------- helpers for the lines

// A world that knows only what stands in the brackets of a line. Most steps are older than this page, and they ask a world for what they need.
const only = known => new Proxy(known, { get: (t, k) => k in t || typeof k === 'symbol' ? t[k] : fail('E730', `a step of the floor asks for '${k}', and it does not stand in the brackets of its line`, 'Then nobody would notice that it has to be made again (island.js).') })
// A large answer is not looked through. Two of them are the same if the same was in the brackets. keep: so many of them are remembered.
const byKey = (_, key) => stamp().text(key).get(), large = (keep, says) => ({ print: byKey, keep, says: () => says })
const chosen = name => { const { min, max, step, says } = ranges[name]; return { min, max, step, says: () => `${says}.` } }
// What stands well on the finished land? It is level there, and one gets there from the ways (afoot, in finds.js). Whatever does not is left out.
const onGoodGround = (lists, { height }, ways) => { const H = (x, z) => height.at(x, z), go = afoot(H, ways), well = p => { const [x, z] = p.at, y = H(x, z), a = Math.atan2(p.front[0] - x, p.front[1] - z); if (!go(x + .85 * p.room * Math.sin(a), z + .85 * p.room * Math.cos(a))) return false; if (FINDS[p.key]?.faces !== 'rim') for (let k = 0; k < 16; k++) for (const r of [.45, .9]) if (!(Math.abs(H(x + r * p.room * Math.sin(k * Math.PI / 8), z + r * p.room * Math.cos(k * Math.PI / 8)) - y) < .62)) return false; return true }; return lists.map(l => { const stay = l.filter(well); return Object.assign(stay, { left: [...l.left ?? [], ...l.filter(p => !stay.includes(p)).map(p => p.key)] }) }) }
// Those that many others read are looked through after all: if a change makes the same ways again, nothing behind them has to be made again.
// Every small place knows where the next hidden one lies: whatever is odd in it looks there (rows.js).
const pointed = list => { const hidden = list.filter(f => f.hidden); return Object.assign(list.map(f => { const to = hidden.filter(h => h !== f).map(h => [Math.hypot(h.at[0] - f.at[0], h.at[1] - f.at[1]), h.at]).sort((a, b) => a[0] - b[0])[0]; return to ? { ...f, now: { ...f.now, toward: to[1] } } : f }), { left: list.left }) }
const printOfWays = ({ all, finds }) => { const s = stamp(); for (const w of all) { s.text(w.key); for (const p of w.points) s.number(p.x).number(p.y).number(p.z).number(p.wide ?? 0).text(`${p.how}${p.deck ? 1 : 0}${p.under ? 1 : 0}${p.high ?? 0}`) } for (const f of finds) s.text(f.key).number(f.at[0]).number(f.at[1]).number(f.turn).number(f.level ?? 0); return s.get() }
const printOfGround = t => { const s = stamp(); for (const k of ['height', 'wet', 'trail', 'region']) s.list(t[k].v); return s.get() }
const down = (list, sea) => list.map(p => ({ ...p, y: p.y - sea })), bareOf = rooms => (x, z) => rooms.shell(x, z) ?? rooms.base(x, z).y

// #region looking
// Where somebody stands who looks, and what there is to see.
const PACE = 2.2          // meters in a second: somebody who has time
// From where does one see something large? Every point of a way or a small path is asked how much of it one sees from there (straight lines over the land to five of its heights), how far away it is, and whether one stands before its front.
// want: the distance that is best, in meters. front: the direction in which it looks, in degrees. shell: it looks at the Stem, so one stands behind it and sees both, one behind the other. Gives { at, d }, or nothing if no way comes near it.
const beholder = ({ rooms, trails }) => {
  const H = rooms.height, all = trails.all.filter(w => w.kind === 'trodden' || w.kind === 'trail').flatMap(w => w.points.filter((p, i) => i % 3 === 0 && !p.under).map(p => [p, w.region, w.kind === 'trail' ? .25 : 0]))
  return ([x, z], high, { want = Math.max(12, high * 1.7), least = .5 * want, front = null, shell = false, home = null, foot = Math.max(0, H.near(x, z)) } = {}) => {
    const a = front === null ? null : front / 360 * TAU, fx = shell ? x : Math.sin(a), fz = shell ? z : Math.cos(a), l = shell ? Math.hypot(x, z) || 1 : 1; let best = null, most = -Infinity
    const seen = (px, eye, pz, d, dx, dz) => { const n = Math.ceil(d / 1.5); let share = 0; for (const h of [.12, .3, .5, .7, .95]) { let free = true; for (let k = 1; k < n - 1 && free; k++) { const t = k / n; free = Math.max(0, H.near(px - t * dx, pz - t * dz)) < lerp(eye, foot + h * high, t) } if (free) share += .2 } return share }
    for (const [p, region, less] of all) {
      const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d < least || d > 3.2 * want) continue
      const rest = (a === null && !shell ? 0 : .8 * (dx * fx + dz * fz) / d / l) - Math.abs(Math.log(d / want)) + (region === home ? .2 : 0) - (p.on === 'shell' ? .6 : 0) - (p.how === 'stair' ? .4 : 0) - less; if (rest + 2.4 <= most) continue
      const share = seen(p.x, p.y + 1.6, p.z, d, dx, dz); if (rest + 2.4 * share > most) { most = rest + 2.4 * share; best = { at: p, d, share } }
    }
    // If no way comes near it, or something stands before it wherever one walks, one leaves the way: to level, dry ground, about as high as it stands.
    if (!best || best.share < .7 || best.d > 1.8 * want) for (let q = 0; q < 72; q++) {
      const w = q % 24 / 24 * TAU, d = Math.max(least, [.7, .95, 1.25][q / 24 | 0] * want), dx = d * Math.sin(w), dz = d * Math.cos(w), px = x + dx, pz = z + dz, y = H.near(px, pz); if (y < .3 || Math.abs(y - foot) > 4 || [[2, 0], [-2, 0], [0, 2], [0, -2]].some(([e, f]) => Math.abs(H.near(px + e, pz + f) - y) > .7)) continue
      const good = (a === null && !shell ? 0 : .8 * (dx * fx + dz * fz) / d / l) - Math.abs(Math.log(d / want)) - .3, share = seen(px, y + 1.6, pz, d, dx, dz); if (good + 2.4 * share > most) { most = good + 2.4 * share; best = { at: { x: px, y, z: pz }, d, share } }
    }
    return best
  }
}
// A camera for a small picture of something: where one sees it best, and otherwise from the ring, about so far away as it should be.
const outlookOf = ({ rooms, trails, sea }) => { const bare = bareOf(rooms), sees = beholder({ rooms, trails }); return (at, high, how = {}) => { const { ring } = trails, [x, z] = at, want = how.want ?? Math.max(12, high * 1.7); let best = sees(at, high, how)?.at ?? null, least = Infinity; if (!best) for (let i = 0; i < ring.length; i += 3) { const p = ring[i], d = Math.abs(Math.hypot(p.x - x, p.z - z) - want) + (p.on === 'shell' ? 14 : 0); if (d < least) { least = d; best = p } } return { from: [best.x, best.y + 1.7 - sea, best.z], look: [x, (how.foot ?? Math.max(0, bare(x, z) > 60 ? 0 : bare(x, z))) + high * .42 - sea, z], lens: 56 } } }
// If somebody has composed a view of it, one stands there.
const shown = v => v ? { from: v.from, look: v.look, lens: v.lens } : null
// The composed views of all regions.
function viewsOf({ plan, marks, rooms, trails, ways, ring, sea }) {
  const bare = bareOf(rooms), of = key => plan.find(p => p.key === key), P = trails.ring
  // One stands on the way, if there is one near, and otherwise on the ground.
  const footing = (x, z) => { let best = null, far = 5; for (const p of P) { const d = Math.hypot(p.x - x, p.z - z); if (d < far) { far = d; best = p } } return Math.max(best ? best.y : bare(x, z), 0) - sea }
  const target = (place, look) => { if (look.shell) { const [x, y, z] = shellSpot(look.shell); return [x, y - sea, z] } if (look.world?.length === 3) return placed(place, look.world); const w = look.wonder && marks.find(q => q.key === look.wonder), p = w ? w.at : look.region ? of(look.region).middle : look.wonder ? place.middle : spotIn(place)(look); return [p[0], Math.max(0, bare(p[0], p[1]) > 40 && look.at === null ? 0 : bare(p[0], p[1])) + (look.up ?? 0) - sea, p[1]] }
  // The point of the ring that lies so many meters before the place where it passes [x, z].
  const ahead = ([x, z], back) => { let k = 0, far = Infinity; P.forEach((p, i) => { const d = Math.hypot(p.x - x, p.z - z); if (d < far) { far = d; k = i } }); for (let left = back; k > 0 && left > 0; k--) left -= Math.hypot(P[k].x - P[k - 1].x, P[k].z - P[k - 1].z); return [P[k].x, P[k].z] }
  // A view that nobody has composed, or one of something that has moved, because on this floor it could not stand where its district wants it: from where one sees it best, with a lens that holds all of it.
  const sees = beholder({ rooms, trails }), strayed = (place, w) => { const at = list => list?.find(o => o.key === w.key)?.at, was = at(REGIONS.find(r => r.key === place.name)?.wonders), now = at(place.wonders); return !!was && !!now && Math.hypot(was[0] - now[0], was[1] - now[1]) > 3 }
  const found = (place, v) => {
    const w = marks.find(q => q.key === (v.of ?? v.look.wonder)); if (v.from && !(plan.chart && w && strayed(place, w))) return v
    if (w) { const s = sees(w.at, w.high, { want: Math.max(w.near + 3, 1.5 * w.high), least: .8 * w.near, front: w.turn, shell: place.wonders?.find(o => o.key === w.key)?.faces === 'shell', home: place.key }); if (s) return { ...v, look: { wonder: w.key, up: .42 * w.high }, from: { here: [s.at.x, s.at.z], y: s.at.y }, lens: Math.round(hold(2.3 * Math.atan(.62 * w.high / s.d) * 180 / Math.PI, 46, 72)), calm: { here: [lerp(s.at.x, w.at[0], .4), lerp(s.at.z, w.at[1], .4)] } } }
    // Without a landmark one looks at the Stem, from the ring, where nothing stands before it.
    let best = null, most = -Infinity; if (!w) for (let i = 0; i < P.length; i += 2) {
      const p = P[i], d = Math.hypot(p.x, p.z); if (d < 55 || d > 380 || p.under || plan[rooms.first.near(p.x, p.z)] !== place) continue; const eye = Math.max(p.y, bare(p.x, p.z)) + 1.6, n = Math.ceil(d / 2); let share = 0
      for (const h of [.1, .3, .5, .7, .95]) { let free = true; for (let k = 1; k < n && free; k++) { const t = k / n, a = lerp(p.x, 0, t), b = lerp(p.z, 0, t); if (Math.hypot(a, b) > 54) free = bare(a, b) < lerp(eye, 14 + h * 72, t) } if (free) share += .2 }
      const good = 2.4 * share - Math.abs(Math.log(d / 95)) - (p.how === 'stair' ? .5 : 0); if (good > most) { most = good; best = { p, d } }
    }
    if (!best) { const at = place.route[place.route.length >> 1]; return { ...v, from: at, lens: v.lens ?? 58, calm: v.calm ?? at } }
    const { p, d } = best; return { ...v, from: place.local(p.x, p.z), lens: v.lens ?? Math.round(hold(2.3 * Math.atan(.62 * 72 / d) * 180 / Math.PI, 46, 72)), calm: v.calm ?? place.local(.6 * p.x, .6 * p.z) }
  }
  // On another island a hill can stand in front of a view that was composed for the first one. Then one looks from the nearest place on a way from which one sees what is meant. How much of the line from the eye to it is free, from 0 to 1? What is close to the eye counts more.
  const free = ([x, y, z], [a, b, c]) => { const n = Math.ceil(Math.hypot(a - x, c - z) / 1.5); let sum = 0, all = 0; for (let k = 1; k < .92 * n; k++) { const t = k / n, p = lerp(x, a, t), q = lerp(z, c, t); if (p * p + q * q < 3000) break; const w = 1 / (4 + k); all += w; if (Math.max(0, bare(p, q)) - sea < lerp(y, b, t) - (k < 5 ? .9 : .2)) sum += w } return all ? sum / all : 1 }
  const freed = v => {
    if (!plan.chart) return v; const now = v.from[1] + sea - 1.6 < .3 ? 0 : free(v.from, v.look); if (now > .97) return v; let best = null, most = now + .1          // nobody looks at anything out of the water
    for (const w of ways) if (w.kind === 'trodden') for (let i = 0; i < w.points.length; i += 2) { const [a, b, c] = w.points[i], d = Math.hypot(a - v.from[0], c - v.from[2]); if (d > 34 || Math.hypot(a, c) < 56) continue; const eye = [a, b + 1.7, c], good = free(eye, v.look) - d / 90; if (good > most) { most = good; best = eye } }
    return best ? { ...v, from: best, moved: true } : v
  }
  // From the ledge one looks over a region. On another island this region lies on another side of the shell, so one stands there. And the window of the first chamber stays where it is: it shows whoever lies in front of it now, or nobody.
  const aimed = (place, v) => {
    if (!plan.chart || place.key !== 'whorl' || !v.look.region) return v; const [cx, cz] = v.from.world ?? [0, 0], side = ([x, z]) => (Math.atan2(x - cx, z - cz) / TAU * 360 + 360) % 360, off = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180)
    if (v.from.shell) { const p = of(v.look.region); return p && { ...v, title: `The ledge: towards ${p.title.replace(/^The /, 'the ')}`, from: { shell: [turnAt(side(p.middle)), ...v.from.shell.slice(1)] }, calm: { shell: [turnAt(side(p.middle)) + .02, 1.4, -4] } } }
    const p = plan.filter(q => q !== place).map(q => ({ q, far: Math.min(...[234, 265, 203].map(d => off(d, side(q.middle)))) })).sort((a, b) => a.far - b.far)[0]; return p.far < 20 ? { ...v, look: { ...v.look, region: p.q.key }, shape: `${p.q.title.replace(/^The /, 'the ')} in a round window` } : null
  }
  // The one near thing of a view, for whoever draws: its place, how many meters around it belong to it, and what it is. one: { at: [u, v], up, r, says }, or { world: [x, z] }, or { wonder: key }, or { where: place => [x, z] }. up: meters above the ground, or y: above the water.
  const oneOf = (place, v) => { if (!v.one) return null; const p = v.one.where ? v.one.where(place) : v.one.wonder ? marks.find(q => q.key === v.one.wonder)?.at : spotIn(place)(v.one); return p ? { at: [p[0], (v.one.y ?? Math.max(0, bare(p[0], p[1])) + (v.one.up ?? 1)) - sea, p[1]], r: v.one.r ?? 2, says: v.one.says } : null }
  return plan.flatMap(place => (place.views ?? []).map(v => aimed(place, v)).filter(Boolean).map(v => found(place, v)).filter(v => (!(v.of ?? v.look.wonder) || marks.some(w => w.key === (v.of ?? v.look.wonder))) && (!v.look.region || of(v.look.region))).map(v => {
    // On another island one stands behind the wreck, wherever it has turned to, and looks through it.
    const w = plan.chart && v.behind && marks.find(q => q.key === v.behind[0]), back = w && (far => [0, 1].map(k => w.at[k] - far * [Math.sin, Math.cos][k](w.turn / 360 * TAU))); if (w) v = { ...v, from: { here: back(v.behind[1]) }, calm: { here: back(-32) } }
    const at = v.from.shell ? shellSpot(v.from.shell) : null, [x, z] = at ? [at[0], at[2]] : v.from.here ? v.from.here : v.from.before ? ahead(place.place(...v.from.before), v.from.back) : spotIn(place)(v.from), from = [x, at ? at[1] - sea : (v.from.y === undefined ? footing(x, z) : v.from.y - sea) + 1.6, z], c = v.calm.shell ? shellSpot(v.calm.shell) : v.calm.world?.length === 3 ? placed(place, v.calm.world) : (([a, b]) => [a, Math.max(0, bare(a, b)), b])(v.calm.here ?? spotIn(place)(v.calm))
    const seen = freed({ from, look: target(place, v.look) }); let way = 'ring', near = 6; for (const w of ways) if (w.kind === 'trodden') for (const [a, , b] of w.points) { const d = Math.hypot(a - seen.from[0], b - seen.from[2]); if (d < near - (w.key === way ? 0 : 1.5)) { near = d; way = w.key } }
    return { key: v.key, title: v.title, region: place.key, wonder: v.of ?? v.look.wonder ?? null, way, from: seen.from, look: seen.look, lens: v.lens, wide: v.wide ?? null, second: ring.when([seen.from[0], seen.from[1] - 1.6, seen.from[2]]), shape: v.shape, frame: v.frame, calm: [c[0], c[1] - sea, c[2]], one: oneOf(place, v), ...v.through && { through: true } }
  }))
}
// Where one can decide something: a fork is a question, and says what each of its branches promises. second: when one comes by on the ring, or null.
function forksOf({ trails, ring, sea }) {
  const { all, stairs } = trails, out = [], named = key => all.find(w => w.key === key)
  for (const w of all) for (const [k, e] of (w.ends ?? []).entries()) { if (!e || w.kind !== 'trodden' && w.kind !== 'ride') continue; const on = named(e.way), p = on.points[e.i]; out.push({ key: `${w.key} ${k ? 'end' : 'start'}`, at: [p.x, p.y - sea, p.z], region: w.region, on: on.key, second: on.ring ? ring.when([p.x, p.y - sea, p.z]) : null, branches: [{ way: on.key, says: w.stay ?? on.clue ?? on.title }, { way: w.key, says: w.clue }] }) }
  for (const { i, to, up } of stairs) { const p = all[0].points[i], at = [p.x, p.y - sea, p.z]; out.push({ key: `stair ${up ? 'up' : 'down'} ${out.length}`, at, region: 'whorl', on: 'ring', second: ring.when(at), branches: [{ way: 'ring', says: 'The way goes on around the Heap.' }, { way: 'ring', at: to, says: up ? 'A stair goes straight up to the next turn.' : 'A stair goes straight down.' }] }) }
  return out
}
// What one sees long before one can get there: for every hidden way that shows something of itself, the place on a trodden way from which one sees it first, at most 170 meters away: [{ way, at, from, far, second }].
function promisesOf({ ground, trails, ways, ring, where, sea }) {
  const f = ground.height.at, seen = ([ax, ay, az], [bx, by, bz]) => { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 1.5); for (let i = 1; i < n; i++) { const t = i / n; if (f(lerp(ax, bx, t), lerp(az, bz, t)) > lerp(ay, by, t) && t < 1 - 2.5 / d) return false } return true }, open = ways.filter(w => w.kind === 'trodden').flatMap(w => w.points.filter((_, i) => i % 4 === 0))
  return trails.all.filter(w => w.shows).map(w => { const [u, high] = w.shows, p = w.points[Math.min(w.points.length - 1, Math.round(u * (w.points.length - 1)))], at = [p.x, p.y - sea + high, p.z], most = where(p.x, p.z) === 'forest' ? 30 : 170; let best = null, far = 0; for (const [x, y, z] of open) { const d = Math.hypot(x - at[0], z - at[2]); if (d > far && d < most && seen([x, y + 1.6, z], at)) { far = d; best = [x, y, z] } } return { way: w.key, title: w.title, at, from: best, far, second: best && ring.when(best) } })
}
// What stands somewhere because a region has chosen the spot: [x, z, radius].
const fixedOf = plan => plan.flatMap(p => [...(p.stands ?? []).flatMap(([, , , , spots, more = {}]) => Array.isArray(spots) ? spots.map(([u, v, , scale = 1]) => [...p.place(u, v), (more.room ?? 4) * scale]) : (more.about ?? []).map(([u, v, r]) => [...p.place(u, v), r])), ...(p.glades ?? []).map(([u, v, r]) => [...p.place(u, v), r])])
// A table of the fine land as a field as well, for whoever works with fields.
const dressed = t => { for (const k of ['height', 'wet', 'trail']) { const g = t[k]; g.field = field.from({ f: g.at, made: { how: 'lambda', lambda: ({ at }) => g.at(at.x, at.z) } }) } return t }
// #endregion

// Around where, and how far, an island reaches.
const frameOf = chart => chart ? { at: chart.at, reach: chart.reach + 14 } : { at: [0, 0], reach: 240 }
// What has to stay free of anything that is as large as a house: [x, z, radius].
const roomsLeft = ({ wonders, finds, hideouts, relics, murmurs, streams, fixed }) => [...wonders.map(w => [...w.at, Math.max(w.free || 0, 7)]), ...[...finds, ...hideouts, ...relics].map(p => [...p.at, p.room ?? 3]), ...murmurs.map(m => [...m.at, 1.5]), ...streams.flatMap(s => s.points.map(p => [p[0], p[2], 3])), ...fixed]

// #region elsewhere
// What helpers can do on the other cores of the computer, while the page goes on (elsewhere.js), and how the answers travel. The rough land comes first and does not take long, so the page makes it itself and tells the others.
const risen = raise => raise.v.some(v => v) ? (x, z) => raise.at(x, z) : null, tables = ['height', 'wet', 'trail', 'region']
const roughly = { here: true, send: rough => roughTold(rough), take: ({ plan, seed, raise }, told) => roughHeard(plan, seed, risen(raise), told) }
// The rock is shared by its rows. There are more strips than helpers, so that nobody waits long for somebody who has got the hills.
const inStrips = { parts: ({ rough }, many) => stripsOf(rough, 4 * many), part: ({ rough }, rows) => all(bedrock(rough, rows)), join: ({ rough }, strips, rows) => oneOf(strips.map((s, i) => s ?? all(bedrock(rough, rows[i])))) }
const asTables = { send: ground => Object.fromEntries(tables.map(k => [k, (({ cell, v, middle }) => ({ cell, v, middle }))(ground[k])])), take: (_, told) => dressed(Object.fromEntries(tables.map(k => [k, tableOf(told[k].cell, told[k].v, told[k].middle)]))) }
// And what grows is shared by regions.
// Nothing grows into a composed view, and neither between a landmark and the place from which one is shown it.
const toGrow = ({ plan, ground, land, where, trails, wonders, views, finds, hideouts, relics, crossings, murmurs, pillars, growth, rhythm, years, sea, seed, grazed, thick }) => only({ places: plan, chart: plan.chart ?? null, tables: ground, land, region: where, trails, wonders, vistas: [...views, ...wonders.filter(w => !views.some(v => v.wonder === w.key)).map(w => ({ key: w.key, title: w.title, region: w.region, from: w.look.from, look: w.look.look, wide: 22 }))], finds, hideouts: [...hideouts, ...relics], crossings, murmurs, pillars, grazed, thick, seed, options: only({ growth, rhythm, years, water: sea, seed }) })
const inRegions = { parts: all => regionsOf(toGrow(all)), part: (all, region) => pieceFor(toGrow(all), region), meanwhile: all => besides(toGrow(all)), join: (all, pieces, regions, own) => growthSlowly(toGrow(all), null, Object.fromEntries(regions.flatMap(({ key }, i) => pieces[i] ? [[key, pieces[i]]] : [])), own) }
// #endregion

// ---------------------------------------------------------------- the page

// #region where
// To which region a point belongs: the one that counts most there. Far out, or on an island of another plan wherever its edge is, only what is above the water, or a little below it, belongs to one.
const whereOn = (land, plan, sea) => {
  const shell = (x, z) => x * x + z * z < 2600 && land.shell(x, z) !== null, deep = (x, z) => land.height.at(x, z) - sea < -.6, out = plan.chart ? (x, z) => plan.chart.edge(x, z) < 1 && deep(x, z) : (x, z) => deep(x, z) && Math.hypot(x, z) > 180
  return (x, z) => shell(x, z) ? 'whorl' : out(x, z) ? null : plan[land.first.near(x, z)].key
}
// #endregion

// #region built
// The floors and stairs that a district has built (decks), for whoever walks: decks(place, world), as solid. Nothing has grown yet when it is asked, so of the world it only knows the land, the ways and the options.
const builtIn = ({ plan, seed, ground, trails, sea }) => { const world = { options: { seed, water: sea }, places: plan, tables: ground, trails }; return plan.flatMap(p => p.decks?.(p, world) ?? []) }
// #endregion

// #region page
// How the island is made, line by line. The order in which they stand here is only for whoever reads them.
export const PAGE = page('The valley').size(440, 221)
  // What somebody has chosen.
  .param('sea', 0, chosen('water')).param('wind', 1, chosen('wind')).param('growth', 1, chosen('growth')).param('rhythm', .7, chosen('rhythm')).param('giants', 1, chosen('giants')).param('swarms', 1, chosen('swarms')).param('years', 160, chosen('years')).param('hour', 9, chosen('hour')).param('pillared', 1, { says: () => 'How many pillars there are. None, here is a sky.' })
  .param('shape', null, { says: () => 'How the valley is laid out: by hand, or by its grammar.' }).param('from', null, { says: () => 'From where the wind comes, in degrees of the compass, if somebody has chosen it.' }).param('layout', null, { says: () => 'The districts, the rules and the shape that somebody has written for this night.' })
  .param('exchanged', {}, { says: () => 'Which regions have changed places.' }).param('moved', {}, { says: () => 'Which wonders stand somewhere else, or nowhere.' }).param('planted', [], { says: () => 'Which trees somebody has planted.' })
  // Sockets. Here they say nothing, and a page that is laid over the island can say something in their place: so many meters more land, how much of the grass has been eaten, and how thick everything grows.
  .map('raise', () => 0, { says: () => 'How many meters somebody has added to the land.' }).map('grazed', () => 0, { says: () => 'How much of what grows on the ground has been eaten, from 0 to 1.' }).map('thick', () => 1, { says: () => 'How thick everything grows: 1 is usual.' })

  // The land.
  .once('plan', ({ seed, shape, from, layout, exchanged }) => layOut({ seed, regions: exchanged, chart: chartOf(seed, shape, from, layout?.plan) }), large(8, 'Which district lies where. Seven places lie around the Heap, and three districts lie where the water runs through them.'))
  .once('rough', function* ({ plan, seed, raise }) { return yield* roughLand(plan, seed, risen(raise)) }, { ...large(6, 'The land before anybody has walked on it: at every point a mixture of the regions around it.'), elsewhere: roughly })
  .once('marks', ({ plan, moved }) => wondersOf(plan, moved), large(12, 'Where the wonders stand. Every region has chosen the places of its own.'))
  .once('rooms', ({ rough, marks }) => withRooms(rough, marks), large(6, 'The same land with level ground for whatever is large.'))
  .once('where', ({ rooms, plan, sea }) => whereOn(rooms, plan, sea), large(6, 'To which region a point belongs: the one that counts most there.'))
  .once('springs', ({ rooms, seed, sea }) => waters(rooms, only({ seed, water: sea })), large(6, 'The water that comes out below the Heap, and where it runs: always down.'))
  .once('rock', function* ({ rough }) { return yield* bedrock(rough) }, { ...large(3, 'The same mixture, half a meter from corner to corner, before anybody has touched it.'), elsewhere: inStrips })
  .once('ground', function* ({ rock, rooms, springs, trails, seed, sea, marks, hiding, relics }) { const made = yield* fineLand({ rock, sketch: rooms, waters: springs, trails, options: only({ seed, water: sea }), wonders: marks, hideouts: [...hiding, ...relics] }); return dressed(made) }, { print: printOfGround, keep: 3, elsewhere: asTables, says: () => 'The land that one walks on. Rock has broken in beds, streams have cut into it, and ways are level.' })
  .once('holes', ({ ground, trails, sea, marks }) => holesOf(only({ tables: ground, trails, marks, options: only({ water: sea }) })), large(4, 'Where something comes out of the ground.'))

  // The ways, and what lies beside them.
  .once('trails', ({ rough, rock, rooms, seed, sea, where, marks, springs }) => journey(rooms, only({ seed, water: sea }), { region: where, wonders: marks, flows: springs, rock: rockAt(rough, rock) }), { print: printOfWays, keep: 6, elsewhere: true, says: () => 'All ways, and the small places between them. A way takes the cheapest line: not too steep, not through water, and around whatever is large.' })
  .once('stood', ({ trails, hiding, ground, ways }) => onGoodGround([trails.finds, hiding], ground, ways), large(6, 'Which small and hidden places stand well on the finished land. A way or a stream may have cut into it since.'))
  .once('finds', ({ stood }) => pointed(stood[0]), large(6, 'Small places that no way leads to, where the land suits them.'))
  .once('hideouts', ({ stood }) => stood[1], large(6, 'Places that nobody sees from any way.'))
  .once('ways', ({ trails, sea }) => trails.all.map(({ key, kind, ring = false, title, clue = null, gift = null, region = null, points }) => ({ key, kind, ring, title: title ?? null, clue, gift, region, width: kind === 'trail' ? .95 : kind === 'hidden' ? 1.3 : 2.4, points: down(points, sea).map(p => [p.x, p.y, p.z]), how: points.map(p => p.how) })), large(6, 'The ways as lines of points, for whoever walks.'))
  .once('ring', ({ ways }) => walk(ways[0].points.filter((_, i, all) => i % 2 === 0 || i === all.length - 1), { speed: PACE }), large(6, 'The way that goes through all regions and comes back.'))
  .once('start', ({ trails }) => { const { start: [x, z], ring, first } = trails, p = ring[first + 6]; return { at: [x, z], turn: Math.atan2(p.x - x, p.z - z) * 180 / Math.PI } }, large(6, 'Where one arrives: at the first dry place of the ring.'))
  .once('wonders', ({ marks, rooms, trails, sea, plan, views }) => { const bare = bareOf(rooms), outlook = outlookOf({ rooms, trails, sea }); return marks.map(w => ({ key: w.key, title: w.title, at: w.at, y: (w.y ?? Math.max(0, bare(...w.at))) - sea, turn: w.turn, high: w.high, near: w.near, free: w.free ?? (w.room ? w.room * .9 : 0), says: w.says, chapter: w.chapter, region: w.region, name: w.key, look: shown(views.find(v => v.wonder === w.key)) ?? outlook(w.at, w.high, { front: w.turn, home: w.region, shell: w.faces === 'shell', ...typeof w.y === 'number' && { foot: w.y } }) })) }, large(6, 'The wonders on the land, and from where one looks at them.'))
  .once('regions', ({ plan, rooms, trails, sea, views }) => { const outlook = outlookOf({ rooms, trails, sea }); return plan.map(p => ({ key: p.key, title: p.title, at: [...p.middle], radius: p.radius, says: p.says, shape: p.shape, palette: p.palette, night: p.night, color: p.paint[0], grows: p.grows ?? [], lives: p.lives ?? [], voices: p.voices ?? (() => []), look: shown(p.shell ? null : views.find(v => v.region === p.key)) ?? outlook(p.middle, 14, { want: p.radius * .7 }), place: p })) }, large(6, 'The regions, for maps and lists.'))
  .once('views', ({ plan, marks, rooms, trails, ways, ring, sea }) => viewsOf({ plan, marks, rooms, trails, ways, ring, sea }), large(6, 'The views that somebody has composed. Nothing grows into them.'))
  .once('forks', ({ trails, ring, sea }) => forksOf({ trails, ring, sea }), large(6, 'Where one can decide something.'))
  .once('promises', ({ ground, trails, ways, ring, where, sea }) => promisesOf({ ground, trails, ways, ring, where, sea }), large(4, 'What one sees long before one can get there.'))
  // Nobody tells what has happened here (whatwas.js).
  .once('past', () => NOTHING.past(), large(6, 'What has happened here. Nobody tells.'))
  // They keep away from whatever stands somewhere because somebody has chosen it.
  .once('hiding', () => NOTHING.hideouts(), large(6, 'Where hidden places could lie, before the land is finished. Nobody has made any for this valley yet.'))
  .once('relics', () => NOTHING.relics(), large(6, 'What is left of whoever has lived here.'))
  .once('secrets', () => [], large(4, 'What a visitor finds in hidden places. Nothing yet.'))
  .once('crossings', () => NOTHING.crossings(), large(4, 'Trunks and planks that lie over a ditch, away from the ways.'))
  .once('murmurs', () => NOTHING.murmurs(), large(4, 'Small signs where nothing else would call.'))
  .once('pillars', () => NOTHING.pillars(), large(4, 'Nothing holds up the sky.'))
  .once('overhead', () => NOTHING.overhead(), large(4, 'What goes overhead. Nothing.'))
  .once('corners', () => ({ niches: [], lamps: [] }), large(4, 'Dark places in which something could be, and lamps around which something could fly.'))
  .once('floors', ({ plan, seed, ground, trails, sea, crossings, finds, hideouts, relics, marks }) => [...edgeOf(marks), ...builtIn({ plan, seed, ground, trails, sea }), ...crossings.map(({ from, to }) => ({ from, to, wide: 1.1, on: 'wood', how: 'boards' })), ...floorsOf(trails.all.map(w => down(w.points, sea))), ...capFloor(only({ trails, tables: ground })), ...findDecks([...finds, ...hideouts, ...relics], (x, z) => ground.height.at(x, z))], large(4, 'Everything above the land on which one can stand.'))
  .once('land', ({ ground, floors }) => { const f = ground.height.at; return field.from({ f, land: f, decks: floors, made: { how: 'lambda', lambda: ({ at }) => f(at.x, at.z) } }) }, large(4, 'The land and what lies above it together, for feet.'))

  // What grows.
  .once('plants', function* ({ plan, ground, land, where, trails, wonders, views, finds, hideouts, relics, crossings, murmurs, pillars, growth, rhythm, years, sea, seed, grazed, thick }) {
    return yield* growthSlowly(toGrow({ plan, ground, land, where, trails, wonders, views, finds, hideouts, relics, crossings, murmurs, pillars, growth, rhythm, years, sea, seed, grazed, thick }))
  }, { ...large(3, 'Everything that grows. Each region lets its own biotope grow on its piece of the land.'), elsewhere: inRegions })
  // Whoever plants a tree feeds somebody (guests.js).
  .once('guests', ({ planted }) => planted ? [] : [], large(8, 'Who has moved in below the trees that somebody has planted.'))
  .once('layers', ({ plan }) => layersOf(only({ places: plan })), large(8, 'Which layers there are, and the rule of each.'))
// #endregion

// ---------------------------------------------------------------- the island as maps, for pages that are laid over it

// #region maps
// Maps that are asked of the fine land itself. In their table there are two meters from corner to corner, and whoever asks for one point gets the exact answer. Nobody makes one of them as long as nobody reads it.
class Over extends Table {
  constructor({ size, fine }, read, words) { super(size, fine, words ? [] : null); this.read = read; for (let q = 0; q < fine * fine; q++) this.put(q, read(...this.point(q))) }
  at(x, z) { return this.read(x, z) }
}
const onto = (reads, read, says, words = false) => ({ rule: { reads, make: (all, world) => new Over(world, read(all, world), words), why: () => reads.map(name => ({ name })) }, how: { says: () => says } })
// The drift knows at which strength of the wind clearly more or less would fall here, so a chain of reasons can go on to the wind.
const goes = plan => plan.chart?.wind ?? null          // where the wind of this island goes, or null for the usual one
const blown = made => ({ ...made, rule: { ...made.rule, why: (world, [x, z]) => {
  const { min, max } = ranges.wind, wind = world.get('wind'), to = goes(world.get('plan')), here = breathing({ wind, to }).drift(x, z); for (let d = .1; d <= max; d += .1) for (const side of ['below', 'above']) { const w = +(side === 'below' ? wind - d : wind + d).toFixed(1); if (w < min || w > max) continue; const instead = breathing({ wind: w, to }).drift(x, z); if (Math.abs(instead - here) >= .1) return [{ name: 'wind', limit: w, side, instead, far: d / (max - min), much: Math.abs(instead - here), rough: false, because: [] }] }
  return [{ name: 'wind' }]
} } })
// Which region lies at a place is no accident of this place. It follows from the plan, and from whoever has let two of them change places, so a chain of reasons can go on to there (because.js).
const planned = ({ rule, how }) => ({ rule: { ...rule, why: (lines, [x, z]) => lines.island ? [{ ...inWhole(regionHere(lines.island, lines.get('where')(x, z))), rough: false }] : [{ name: 'where' }] }, how: { says: at => at ? '' : how.says() } })
const inWhole = ({ says, small, because, ...node }) => ({ ...node, words: [says, small].filter(Boolean).join(' '), because: because.map(inWhole) })
const slopeAt = (h, x, z) => Math.hypot(h(x + .75, z) - h(x - .75, z), h(x, z + .75) - h(x, z - .75)) / 1.5
// Everybody of these sizes: [x, z, how thick, how far the crown reaches]. Trees that a visitor has planted count like all others.
const standing = (plants, sizes, planted = []) => [...plants.layers.filter(l => sizes.includes(l.size)).flatMap(l => { const out = []; for (let i = 0; i < l.rows.length; i += 10) { const s = l.rows[i + 6], k = l.rows[i + 7]; out.push([l.rows[i], l.rows[i + 2], l.solids[k] * s, l.looks[k].crown * s]) } return out }), ...planted.map(([n, x, z]) => [x, z, .2, .8 * treeOf(n).wide])]
const MAPS = Object.entries({
  height: onto(['ground'], ({ ground }) => ground.height.at, 'How many meters above the water. Below 0 it is wet.'),
  high: onto(['ground'], ({ ground }) => ground.height.at, 'The same as height, as biotopes call it.'),
  deep: onto(['ground'], ({ ground }) => (x, z) => -ground.height.at(x, z), 'How deep the water is. Below 0 is land.'),
  slope: onto(['ground'], ({ ground }) => (x, z) => slopeAt(ground.height.at, x, z), 'How many meters it goes up on one meter.'),
  wet: onto(['ground'], ({ ground }) => ground.wet.at, 'How wet the ground is, from 0 to 1.'),
  trodden: onto(['ground'], ({ ground }) => ground.trail.at, 'How much the ground has been trodden, from 0 to 1.'),
  region: planned(onto(['where'], ({ where }) => (x, z) => where(x, z) ?? 'sea', "The key of the district, or 'sea' for the black water.", true)),
  soil: onto(['plan', 'where', 'ground'], ({ plan, where, ground }) => { const of = Object.fromEntries(plan.map(p => [p.key, groundOf(p.ground).soil.kind ?? kindOfSoil(p.ground)])); return (x, z) => { const key = where(x, z); return !key || ground.height.at(x, z) < 0 ? 'sea' : slopeAt(ground.height.at, x, z) > ROCKY ? 'rock' : ground.trail.at(x, z) > .5 ? 'way' : of[key] } }, "What the ground is made of: 'litter', 'sand', 'rock', 'way' and so on.", true),
  way: onto(['trails'], ({ trails }) => nearestTo(trails.all.flatMap(w => w.kind === 'ride' ? [] : w.points.filter(p => !p.under && !p.high).map(p => [p.x, p.z]))), 'How many meters it is to the nearest way.'),
  shore: onto(['ground'], ({ ground }, { size, fine }) => { const at = [], step = 2; for (let x = -size / 2; x <= size / 2; x += step) for (let z = -size / 2; z <= size / 2; z += step) if (wetAt(ground, x, z) && ![[step, 0], [-step, 0], [0, step], [0, -step]].every(([a, b]) => wetAt(ground, x + a, z + b))) at.push([x, z]); const far = nearestTo(at); return (x, z) => wetAt(ground, x, z) ? 0 : far(x, z) }, 'How many meters it is to the nearest water.'),
  drift: blown(onto(['wind', 'plan'], ({ wind, plan }) => { const { drift } = breathing({ wind, to: goes(plan) }); return (x, z) => drift(x, z) }, 'How much comes down here of what blows off the Heap, from 0 to 1.')),
  lee: onto(['ground', 'plan'], ({ ground, plan }) => { const [wx, wz] = goes(plan) ?? [1, 0]; return (x, z) => { const h = ground.height.at, y = h(x, z); let up = 0; for (let k = 1; k <= 4; k++) up = Math.max(up, h(x - 4 * k * wx, z - 4 * k * wz) - y - k); return hold(up / 3) } }, 'How much the land keeps the wind away, from 0 to 1.'),
  trunk: onto(['plants', 'planted'], ({ plants, planted }) => nearestTo(standing(plants, ['giant', 'tree'], planted)), 'How many meters it is to the next trunk.'),
  shade: onto(['plants', 'planted'], ({ plants, planted }) => { const side = 16, cells = new Map(); for (const p of standing(plants, ['giant', 'tree'], planted)) for (let i = Math.floor((p[0] - p[3]) / side); i <= (p[0] + p[3]) / side; i++) for (let j = Math.floor((p[1] - p[3]) / side); j <= (p[1] + p[3]) / side; j++) { const k = i * 4096 + j; (cells.get(k) ?? cells.set(k, []).get(k)).push(p) } return (x, z) => { let light = 1; for (const [a, b, , crown] of cells.get(Math.floor(x / side) * 4096 + Math.floor(z / side)) ?? []) light *= 1 - .8 * soft(crown, crown * .5, Math.hypot(a - x, b - z)); return 1 - light } }, 'How dark it is below the crowns, from 0 to 1.'),
  brook: onto(['springs'], ({ springs }) => nearestTo(springs.streams.flatMap(({ points, wide }) => points.map(([x, , z]) => [x, z, wide / 2]))), 'How many meters it is to the nearest stream.'),
  // The words of the small pages (pages.js), so that they can be laid over the island as well.
  kind: onto(['where', 'ground', 'springs', 'plan'], ({ where, ground, springs, plan }) => { const h = ground.height.at, words = Object.fromEntries(plan.map(p => [p.key, KINDS[p.name ?? p.key] ?? p.kind ?? 'heath'])), wet = nearestTo(springs.streams.flatMap(({ points, wide }) => points.map(([x, , z]) => [x, z, wide / 2]))); return (x, z) => { const y = h(x, z), key = where(x, z); return y < 0 || !key ? 'sea' : slopeAt(h, x, z) > ROCKY ? 'rock' : wet(x, z) < 1.6 ? 'reeds' : y < .8 && key !== 'fen' ? 'sand' : words[key] } }, "In the words of the small pages: 'sea', 'sand', 'reeds', 'wood', 'heath' or 'rock'.", true),
}).reduce((all, [name, { rule, how }]) => all.map(name, rule, how), page('Maps of the valley')).map('water', downhill('height'), { says: () => 'How many square meters of ground send their water through here.' })
  .once('trees', ({ plants, planted }) => standing(plants, ['giant', 'tree'], planted).map(([x, z, thick], i) => ({ id: `${i}`, x, z, turn: 0, size: 1, thick })), large(4, 'Everybody who has a trunk, as a list.'))
const wetAt = (ground, x, z) => ground.height.at(x, z) < 0 || ground.wet.at(x, z) > .5, ROCKY = .8, KINDS = { forest: 'wood', hollow: 'wood', fen: 'reeds', sands: 'sand' }, kindOfSoil = given => typeof given === 'string' ? given : typeof given?.soil === 'string' ? given.soil : given?.soil?.kind ?? 'turf'
// Who lives there follows from these maps as well (islandlife.js), and it costs nothing as long as nobody asks.
export const WHOLE = PAGE.with(MAPS).with(dwellers()); share('island', WHOLE, import.meta.url)
const FOOD = { breath: 'How much blows off the Heap: 1 is usual.', dust: 'What falls out of the air', leaves: 'Leaves', grass: 'Grass', reeds: 'What grows in the water', nectar: 'Fruit', wrack: 'What the water leaves at its edge', afloat: 'How much of what blows off the Heap falls into the water: 1 is usual.', life: 'Who lives here, how many of each, and who eats whom.' }
const ofFood = name => name in FOOD ? ['breath', 'afloat', 'life'].includes(name) ? FOOD[name] : `${FOOD[name]}, in kilograms on a square meter in a year, without water.` : ''
// #endregion

// ---------------------------------------------------------------- pages that are laid over it

// #region laid
// What pages that are laid over the island add to the picture. few: single things, which may move and act, as [{ line, list }]. layers: whatever stands there in larger numbers, and whatever has grown by a line of theirs. air: what is in the air above them.
const FEW = 8
function laidBy(over, lines, plan, where) {
  const names = [...new Set(over.flatMap(p => p.lines.map(l => l.name)))], all = names.map(n => lines.lines[n]), H = lines.get('ground').height, things = all.filter(l => l.kind === 'things' && l.how.what).map(line => ({ line, list: lines.get(line.name) })).filter(q => q.list.length), single = q => q.list.length <= FEW && (q.line.how.best || Array.isArray(q.line.rule))
  const index = (x, z) => plan.find(p => p.key === where(x, z))?.index ?? 0, colored = l => { for (let i = 0; i < l.rows.length; i += 10) l.rows[i + 9] = index(l.rows[i], l.rows[i + 2]); return l }, values = all.filter(l => l.kind === 'once').map(l => lines.get(l.name)).filter(v => kindOf(v) === 'object')
  return {
    few: things.filter(single), paths: values.filter(v => v.kind === 'path'), air: values.filter(v => v.kind === 'wisps').flatMap(v => v.list),
    layers: [...things.filter(q => !single(q)).map(q => ({ ...colored(layerOf(q.line, q.list, H)), why: q.line.how.says ? sentence(q.line.how.says) : 'A page that somebody has laid over the valley has put it here.', laid: q.line.name })), ...values.filter(v => v.kind === 'grown').flatMap(v => v.layers.map(l => colored({ ...l, rows: l.rows.slice(), laid: true })))],
    feet: things.flatMap(({ line, list }) => list.map(p => [p.x, p.z, footOf(line, p)])),
  }
}
const sentence = says => typeof says === 'function' ? '' : says
// Under what somebody has put there, nothing small grows any more.
function trampled(layers, feet) {
  if (!feet.length) return layers; const side = 4, cells = new Map(), key = (x, z) => Math.floor(x / side) * 4096 + Math.floor(z / side); for (const f of feet) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = key(f[0] + a * side, f[1] + b * side); (cells.get(k) ?? cells.set(k, []).get(k)).push(f) }
  return layers.map(l => { if (!['bush', 'herb', 'cover'].includes(l.size)) return l; const { rows } = l, gone = new Set(); for (let i = 0; i < rows.length; i += 10) for (const [x, z, r] of cells.get(key(rows[i], rows[i + 2])) ?? []) if (Math.hypot(rows[i] - x, rows[i + 2] - z) < r) gone.add(i); if (!gone.size) return l; const keep = (list, n) => list.filter((_, k) => !gone.has(Math.floor(k / n) * 10)); return { ...l, from: undefined, rows: keep(rows, 10), off: l.off && keep(l.off, 1) } })
}
// The paths of a page are trodden into the ground as well.
function trodden(tables, paths) {
  if (!paths.length) return tables; const { trail } = tables, { n, cell } = trail, v = trail.v.slice()
  for (const { lines, wide } of paths) for (const { points: P } of lines) for (let k = 1; k < P.length; k++) { const [a, b] = P[k - 1], [c, d] = P[k], m = Math.ceil(Math.hypot(c - a, d - b) / .4) || 1; for (let q = 0; q <= m; q++) { const x = lerp(a, c, q / m), z = lerp(b, d, q / m), r = wide + cell; for (let j = Math.max(0, Math.floor(trail.row(z - r))); j <= Math.min(n - 1, trail.row(z + r)); j++) for (let i = Math.max(0, Math.floor(trail.col(x - r))); i <= Math.min(n - 1, trail.col(x + r)); i++) { const s = 1 - soft(wide * .45, wide, Math.hypot(trail.x(i) - x, trail.z(j) - z)); if (s > v[j * n + i]) v[j * n + i] = s } } }
  return dressed({ ...tables, trail: tableOf(cell, v, trail.middle) })
}
// #endregion

// ---------------------------------------------------------------- the page as a graph

// #region graph
// Which lines belong together, for whoever draws them.
const PARTS = { land: ['sea', 'exchanged', 'moved', 'raise', 'plan', 'rough', 'marks', 'rooms', 'where', 'springs', 'rock', 'ground', 'holes', 'floors', 'land', 'height', 'high', 'deep', 'slope', 'wet', 'region', 'soil', 'shore', 'water', 'lee', 'brook', 'kind'], ways: ['trails', 'ways', 'ring', 'start', 'forks', 'promises', 'views', 'trodden', 'way', 'crossings'], places: ['wonders', 'regions', 'hiding', 'stood', 'finds', 'hideouts', 'past', 'relics', 'secrets', 'murmurs', 'pillars', 'overhead', 'corners', 'pillared'], grows: ['growth', 'rhythm', 'years', 'planted', 'grazed', 'thick', 'plants', 'layers', 'guests', 'trees', 'trunk', 'shade'], lives: ['wind', 'giants', 'swarms', 'hour', 'drift', 'breath', 'dust', 'leaves', 'grass', 'reeds', 'nectar', 'wrack', 'life'] }
const partOf = Object.fromEntries(Object.entries(PARTS).flatMap(([part, names]) => names.map(n => [n, part]))), costs = {}, OPTIONS = Object.fromEntries(Object.entries(NAMES).map(([option, line]) => [line, option]))
// How much is there of what a line has made, for its caption?
const manyOf = v => Array.isArray(v) ? v.length : kindOf(v) !== 'object' ? null : v.kind === 'grown' ? v.layers.reduce((n, l) => n + l.rows.length / 10, 0) : (v.all ?? v.streams)?.length ?? null
// Every line: { name, kind, from: [what it reads], part, says, level, option: its name on the desk, value (of a param), asked: has it been worked out? made: for this island, or could it be kept? ms: how long it took the last time, many, page: the page that has brought it }.
function graphOf(world) {
  const { lines, over } = world, log = Object.fromEntries(lines.log.map(l => [l.name, l])), page = n => over.findLast(p => p.lines.some(l => l.name === n))?.title ?? null
  return lines.graph().map(l => {
    const { how, kind } = lines.lines[l.name], done = log[l.name], brought = page(l.name), value = lines.values.get(l.name); if (done?.made) costs[l.name] = done.ms
    return { ...l, part: brought ? 'yours' : partOf[l.name] ?? 'land', page: brought, says: typeof how.says === 'function' && !brought ? how.says() : typeof how.says === 'string' && brought ? how.says : ofFood(l.name), ...kind === 'param' && { option: brought ? l.name : OPTIONS[l.name] ?? l.name, value: value ?? lines.chosen[l.name] ?? lines.lines[l.name].rule }, asked: kind === 'param' || lines.values.has(l.name), made: !!done?.made, ms: costs[l.name] ?? null, many: manyOf(value), ...l.name === 'plants' && value?.made && { pieces: value.made } }
  })
}
// What may have to be made again if this option changes, and how long that took the last time.
function followsOf(world, name) { const line = NAMES[name] ?? name; if (!world.lines.lines[line]) fail('E705', `nothing on the page of the floor is called '${name}'`, `There are ${Object.keys(world.lines.lines).slice(0, 14).join(', ')}.`); graphOf(world); const names = world.lines.follows(line).filter(n => world.lines.values.has(n)); return { names, ms: names.reduce((n, k) => n + (costs[k] ?? 0), 0) } }
// #endregion

// ---------------------------------------------------------------- the world that everybody else gets

// #region world
// What the scenes, the walk and the desk ask a world for, and which line answers.
const ANSWERS = { places: 'plan', sketch: 'rooms', region: 'where', flows: 'springs', trails: 'trails', finds: 'finds', ways: 'ways', ring: 'ring', start: 'start', wonders: 'wonders', regions: 'regions', vistas: 'views', forks: 'forks', promises: 'promises', hideouts: 'hideouts', relics: 'relics', secrets: 'secrets', tables: 'ground', holes: 'holes', crossings: 'crossings', murmurs: 'murmurs', pillars: 'pillars', overhead: 'overhead', decks: 'floors', land: 'land', grown: 'plants', layers: 'layers', guests: 'guests', grazed: 'grazed', thick: 'thick' }
// What a line says if somebody has left it out.
const NOTHING = { past: nothingToTell, springs: () => ({ streams: [], falls: [] }), finds: () => [], hideouts: () => Object.assign([], { left: [] }), relics: () => Object.assign([], { left: [], same: new Map() }), crossings: () => [], guests: () => [], murmurs: () => Object.assign([], { silent: [] }), pillars: () => [], overhead: () => [], corners: () => ({ niches: [], lamps: [] }), plants: () => ({ kind: 'grown', layers: [], made: {}, count: () => 0 }) }
let last = null          // every island takes over what the one before it has worked out
const WALK = ['plants', 'floors', 'land', 'holes', 'life']
function worldOf(options, over = [], own = {}) {
  // On another island the shell does not stand in the middle, so the maps have to reach farther.
  const chart = chartOf(options.seed, options.shape, options.from, options.plan), all = chart ? 2 * Math.ceil((Math.max(...chart.at.map(Math.abs)) + chart.reach) / 2) : REACH, side = 2 * all
  const given = { ...chosenOf(options), ...own }, lines = new World(stateOf(over.reduce((a, b) => a.with(b), WHOLE).seed(options.seed).size(side, side / 2 + 1)), given, last); lines.chosen = given; if (last) last.before = null; last = lines
  const world = { kind: 'atlas', options, seed: options.seed, reach: 20 + all, chart, frame: frameOf(chart), sheet: chart && { at: chart.sheet.at, reach: chart.sheet.reach + 14, turn: chart.turn }, now: { hour: options.hour, breath: 0, dark: darkness() }, lines, over }; Object.defineProperty(lines, 'island', { value: world })
  const answer = (name, make) => Object.defineProperty(world, name, { enumerable: true, configurable: true, get() { const value = make(); Object.defineProperty(world, name, { enumerable: true, value }); return value } })
  for (const [name, line] of Object.entries(ANSWERS)) answer(name, () => lines.get(line))
  if (over.length) {
    answer('laid', () => laidBy(over, lines, world.places, world.region)); answer('tables', () => trodden(lines.get('ground'), world.laid.paths))
    answer('grown', () => { const plants = lines.get('plants'), { layers, feet } = world.laid; return { ...plants, layers: [...trampled(plants.layers, feet), ...layers] } })
  }
  answer('callers', () => [...callers(world), ...world.murmurs])
  answer('tresses', () => tressesOf(world)); answer('faces', () => facesOf(world))
  // Why each of the small places is here, in a sentence that is true on this island (reasons.js).
  answer('reasons', () => reasonsOf(world))
  // Where something could be in the dark, and where moths could fly: [{ at, out, wide, high, kind, region }], [[x, y, z]].
  answer('niches', () => lines.get('corners').niches); answer('lamps', () => lines.get('corners').lamps)
  // What feet cannot go through, besides what has grown: [x, z, radius]. Landmarks say it themselves (landmarks.js), and a district says it with solid(place, world).
  answer('trunks', () => [...world.wonders.flatMap(solidOf), ...world.places.flatMap(p => p.solid?.(p, world) ?? [])])
  // What hangs so low that one has to bend: (x, z, y) => how high it is there, or null.
  answer('roofs', () => world.places.some(p => (p.like ?? p.key) === 'hollow') ? gateRoof(world) : null)
  // The history, with the places at which its traces really lie.
  answer('past', () => lines.get('past'))
  Object.assign(world, {
    // What one line says: world.get('drift').at(20, 40).
    get: name => lines.get(name),
    // One picture of it, for show(): world.view('needle') is one of its composed views, and world.view({ from: [0, 20, 90], look: [0, 8, 0], lens: 50 }) one of your own. from and look can say '+2' for two meters above the land. Nothing is worked out before somebody shows it.
    view: (what = null) => viewIn(world, what),
    map: (canvas, how) => mapOn(canvas, world, how), drawn: how => drawnMap(world, how), scene: how => sceneOf(world, how), sceneSlowly: how => sceneSlowly(world, how),
    // The same as asking for everything, but the page goes on in between, and helpers do most of it if there are any (elsewhere.js). tell hears what is ready. pause gives the page a turn. wanted: does anybody still wait for this island?
    async prepare(tell = () => {}, pause = () => new Promise(done => setTimeout(done)), wanted = () => true) {
      awake('island'); Object.assign(lines, { pause, wanted }); await lines.ready('ground'); tell('land'); await pause(); tell('water'); await pause()
      await lines.ready(...WALK, ...over.flatMap(p => p.lines.map(l => l.name))); tell('plants'); await pause(); tell('animals'); await pause(); return world
    },
    // Another island: the same one with other values, and only what hangs on them is made again.
    change: more => { const mine = {}, theirs = { ...own }; for (const [k, v] of Object.entries(more)) (k in lines.lines && lines.lines[k].kind === 'param' && !(k in usual) && !Object.values(NAMES).includes(k) ? theirs : mine)[k] = v; return worldOf(named({ ...options, ...mine }), over, theirs) },
    // Why is it like this, here? world.why('plant', [x, z]), world.why('way', 'ring') … A chain of reasons, back to what somebody has chosen (because.js).
    why: (what, at) => whyHere(world, what, at),
    // The page itself: every line with what it reads, what it is for, and how long it took. And what hangs on one of its names: world.follows('water').
    graph: () => graphOf(world), follows: name => followsOf(world, name),
    // The same island with the lines of a small page over it: world.with(atlas().things('snowmen', part, ({ height }) => height > 40)).
    with: (...pages) => { for (const p of pages) if (kindOf(p) !== 'atlas') fail('E704', `.with() takes a page, not a ${kindOf(p)}`, 'For example .with(atlas().things(…)).'); return worldOf(options, [...over, ...pages], own) },
    // The same island without some of its lines: world.without('finds', 'springs'). Whoever reads one of them finds nothing there.
    without: (...names) => worldOf(options, [...over, names.reduce((p, n) => p.once(n, NOTHING[n] ?? fail('E733', `the floor cannot do without '${n}'`, `One can leave out ${Object.keys(NOTHING).join(', ')}.`)), page('Without'))], own),
  })
  lines.get('marks'); return world          // wrong names of regions and wonders are heard at once
}
// #region view
// Without a word, it is the first view of a region that somebody has written, and otherwise the one from the first dune.
function viewIn(world, what) {
  const own = kindOf(what) === 'object' ? what : null; if (own) { for (const k in own) if (!['from', 'look', 'lens'].includes(k)) fail('E609', `world.view() has no option called '${k}'`, 'It has from, look and lens.'); if (![own.from, own.look].every(p => Array.isArray(p) && p.length === 3)) fail('E609', 'world.view() needs two places, each as [x, y, z]', "world.view({ from: [0, '+1.7', 90], look: [0, 30, 0] })") }
  const find = () => { if (own) return own; const { vistas, places } = world, ours = new Set(places.filter(p => p.like !== undefined).map(p => p.key)), key = what ?? (vistas.find(v => ours.has(v.region)) ?? vistas.find(v => v.key === 'arrival') ?? vistas[0]).key; return vistas.find(v => v.key === key) ?? fail('E609', `there is no view called '${key}' in this night`, `There are ${vistas.map(v => v.key).join(', ')}.`) }
  const high = ([x, y, z]) => [x, typeof y === 'string' ? Math.max(0, world.tables.height.at(x, z)) + +y : y, z]
  return { kind: 'island view', world, on: other => viewIn(other, what), *steps() { for (const _ of world.lines.steps(...WALK, 'views', 'wonders', ...over(world))) yield }, scene(stand = null) { const { from, look, lens = 55 } = find(), eye = high(from), [x, , z] = stand ?? eye, [part, where] = world.scene({ about: [x, z] }); return [part, where.view({ from: eye, look: high(look), lens })] } }
}
const over = world => world.over.flatMap(p => p.lines.map(l => l.name))
// #endregion
const named = asks('island', usual, checked)          // only the names and the ranges
// island.forget(): from now on everything is worked out anew, and the memory is free.
export const island = Object.assign(asks('island', usual, o => worldOf(checked(o))), { ranges, forget: () => { last = null; forgetPieces() } })
// atlas({ … }) is its old name, and programs and codes still use it. atlas('Name') is a page of its own (systems.js).
export const atlas = Object.assign((what, ...more) => kindOf(what) === 'object' ? island(what, ...more) : page(...what === undefined ? [] : [what], ...more), { ranges, options: usual })
// #endregion
