// What grows on the large island. Every region has a biotope of its own (regions/*.js). This file lets each of them grow on its piece of the land, and joins the results into one list of layers.
import { all, askedAgain, bared, biotope, formed, growingSlowly, rulesIn, vista, whyOf } from './biotope.js'
import { walk } from './ways.js'
import { hash, stateOf } from './core.js'
import { hold, lerp, REACH, TAU } from './earth.js'
import { stamp } from './stamp.js'
import { roomsOf, aroundSlowly, viewsOf } from './finds.js'
import { SIGNS, signsAlong } from './wayside.js'
import { blownBy, windIn } from './breath.js'
import { underPillars } from './pillars.js'

const nothing = biotope('Nothing')

// #region stretches
// The pieces of all ways that lead through one region, as walks. A walk begins a little before the border and ends a little behind it.
function stretches(world, key) {
  const out = [], BELOW = ['ride', 'cave', 'log']
  for (const { points: P, kind } of world.trails.all) {
    const mine = P.map(p => !BELOW.includes(p.how) && !p.high && [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]].some(([a, b]) => world.region(p.x + a, p.z + b) === key)); let from = -1
    for (let i = 0; i <= P.length; i++) {
      if (i < P.length && mine[i]) { if (from < 0) from = i; continue }
      if (from < 0 || i < P.length && mine.slice(i, i + 6).some(Boolean)) continue
      const list = P.slice(Math.max(0, from - 8), Math.min(P.length, i + 8)).filter(p => !BELOW.includes(p.how) && !p.high); if (i - from > 5 && list.length > 5) out.push({ kind, walk: walk(list.filter((_, k) => k % (kind === 'trodden' ? 3 : 2) === 0 || k === list.length - 1).map(p => [p.x, p.z]), { speed: 2.2 }) }); from = -1
    }
  }
  return out.sort((a, b) => (b.kind === 'trodden') - (a.kind === 'trodden') || b.walk.seconds - a.walk.seconds)
}
const NARROW = { trodden: 0, trail: .75, hidden: .95 }          // how much closer to a trail everything may stand
// #endregion

// #region stands
// What stands where somebody has chosen to, and not by a rule: an arch over the way, a tree that carries a bridge. A region writes [name, who, size, how thick, spots, more], and a spot is [u, v, turn, scale].
// With 'way' as its turn a thing is put right on the way that passes there, and faces along it. more: triangles, room (how far everybody else stays away), why.
// Where it stands is worked out at once, because everything else keeps away from it. What it looks like is made when somebody asks for its layer: some machines take long, and a helper that lets the grass around them grow does not need them.
// how high it is: a word (thicket.js), or a number of meters
const sizeOf = v => typeof v !== 'number' ? v : v > 14 ? 'giant' : v > 4 ? 'tree' : v > 1.4 ? 'bush' : 'herb'
function standsOf(world, place) {
  const ring = world.trails.ring, facing = Math.atan2(...place.out)
  // On other nights a lake can lie where somebody has chosen a spot, or a way can lead through it. Then nothing stands there. wet: it may stand in shallow water.
  const others = place.usual ? world.trails.all.flatMap(w => w.points.filter(p => !p.under)) : null, spotted = (solid, room, wet) => others ? (x, y, z, scale) => y > (wet ? -.9 : .3) && !(solid > .6 && others.some(p => Math.hypot(p.x - x, p.z - z) < solid * scale + .9)) : () => true
  return (place.stands ?? []).map(([name, who, size, solid, spots, { triangles = 9000, room = 4, crown = room, why = 'Stands where somebody has chosen to put it.', reach = 400, aged = null, top = 20, first = false, wet = false, shadow = true } = {}]) => {
    const fits = spotted(+solid || 0, room, wet)
    // first: a rule finds the spots, and it does so before anything else grows, so that everybody keeps away from them.
    const free = typeof spots === 'function' && !first, put = free ? null : first ? spots(place, world).map(([x, y, z, turn, scale]) => [x, y - world.options.water, z, turn, scale]) : spots.map(([u, v, turn, scale = 1]) => {
      let [x, z] = place.place(u, v), a = facing + (turn === 'way' ? 0 : turn) / 360 * TAU
      if (turn === 'way') { let k = 0, far = Infinity; ring.forEach((p, i) => { const d = Math.hypot(p.x - x, p.z - z); if (d < far) { far = d; k = i } }); const p = ring[k], b = ring[Math.max(0, k - 3)], c = ring[Math.min(ring.length - 1, k + 3)]; x = p.x; z = p.z; a = Math.atan2(c.x - b.x, c.z - b.z) }
      return [x, world.tables.height.at(x, z), z, a, scale]
    }).filter(([x, y, z, , scale]) => fits(x, y, z, scale))
    return { name, at: free ? [] : put.map(([x, , z, , scale]) => [x, z, room * scale]), get layer() {
      const forms = [aged ? aged(world) : who].flat(), all = free ? spots(place, world).map(([x, y, z, turn, scale]) => [x, y - world.options.water, z, turn, scale]) : put          // places in the air, or on a wall, are measured from the sea. And what stands there can depend on the options of the world, such as the age of the machines
      return { name, size: sizeOf(size), forms, seeds: forms.map(() => 1), looks: forms.map(() => ({ top, crown, thick: solid, foot: solid, flat: [0, 0, 1] })), rows: Float32Array.from(all.flatMap(([x, y, z, a, scale], i) => [x, y, z, a, 0, 0, scale, free ? i % forms.length : 0, 0, place.index])), off: new Float32Array(all.length), solid, solids: forms.map(() => solid), sway: 0, shadow, reach, triangles, why, region: place.index, of: place.key }
    } }
  })
}
// #endregion

// #region signs
// Beside the trails stands what somebody has left there: three stones on top of each other, a rag on a stick, a twig that points ahead.
function signsOf(world, mine, index) {
  const rows = []; for (const { key, kind, region, points } of world.trails.all) if (kind === 'trail' && mine({ region })) for (const [x, z, turn, which] of signsAlong(points, key)) { const y = world.tables.height.at(x, z); if (y > .15) rows.push(x, y - .02, z, turn, 0, 0, 1, which, 0, index(x, z)) }
  return rows.length ? [{ name: 'signs', size: 'herb', forms: SIGNS, seeds: SIGNS.map(() => 1), looks: SIGNS.map(() => ({ top: 1.2, crown: .3, thick: 0, foot: .2, flat: [0, 0, .2] })), rows: Float32Array.from(rows), off: new Float32Array(rows.length / 10), solid: 0, solids: SIGNS.map(() => 0), sway: 0, shadow: true, reach: 70, why: 'Somebody has marked a trail for others.' }] : []
}
// #endregion

// #region area
// The land is cut into squares of 8 meters. area: for every square, how far it is to the nearest one in which something of this region can grow, that is, which belongs to it and lies near one of its ways. Farther than FARTHEST counts as far away.
// The squares cover what the tables cover, so on some islands their middle lies somewhere else.
const SIDE = 8, BEYOND = 84, FARTHEST = 64
const squaring = world => { const { middle: [mx, mz], reach } = world.tables.height, SQUARES = Math.floor(2 * reach / SIDE) + 1, at = v => hold(Math.floor((v + reach) / SIDE), 0, SQUARES - 1); return { mx, mz, reach, SQUARES, square: (x, z) => at(z - mz) * SQUARES + at(x - mx), col: x => at(x - mx), row: z => at(z - mz) } }
const own = new WeakMap()          // region → which squares belong to whom
function belonging(world) {
  const { region } = world, { mx, mz, reach, SQUARES, square } = squaring(world); let all = own.get(region); if (all) return all; own.set(region, all = {})
  for (let x = mx - reach; x <= mx + reach; x += 2) for (let z = mz - reach; z <= mz + reach; z += 2) { const key = region(x, z); if (key) (all[key] ??= new Uint8Array(SQUARES * SQUARES))[square(x, z)] = 1 } return all
}
function areaOf(world, key, ways) {
  const mine = belonging(world)[key], { col, row, SQUARES } = squaring(world), far = new Float32Array(SQUARES * SQUARES).fill(Infinity), near = new Uint8Array(SQUARES * SQUARES), r = Math.ceil(FARTHEST / SIDE); if (!mine) return far
  for (const w of ways) { const { X, Z, n } = w.line, m = BEYOND + SIDE; for (let i = 0; i <= n; i += i < n && i + 9 > n ? n - i : 9) for (let b = row(Z[i] - m); b <= row(Z[i] + m); b++) for (let a = col(X[i] - m); a <= col(X[i] + m); a++) near[b * SQUARES + a] = 1 }
  for (let b = 0, k = 0; b < SQUARES; b++) for (let a = 0; a < SQUARES; a++, k++) if (mine[k] && near[k]) for (let j = Math.max(0, b - r); j <= Math.min(SQUARES - 1, b + r); j++) for (let i = Math.max(0, a - r); i <= Math.min(SQUARES - 1, a + r); i++) { const d = Math.hypot(i - a, j - b) * SIDE; if (d < far[j * SQUARES + i]) far[j * SQUARES + i] = d } return far
}
const HALF = SIDE * Math.SQRT1_2, CROWN = 14          // half of the diagonal of a square, and how far the widest crown reaches
// Can a circle touch something that grows in this area? And a view, as far as it goes?
const touches = (area, k, r) => area[k] < r + CROWN + 2 * HALF
function crosses(area, { from, to, wide, calm }, { mx, mz, reach, SQUARES }) {
  if (calm) return true; const x = from[0], z = from.at(-1), dx = to[0] - x, dz = to[2] - z, l = Math.hypot(dx, dz) || 1, u = dx / l, w = dz / l, open = Math.tan(wide / 360 * Math.PI)
  for (let b = 0, k = 0; b < SQUARES; b++) for (let a = 0; a < SQUARES; a++, k++) if (area[k] === 0) { const px = (a + .5) * SIDE - reach + mx - x, pz = (b + .5) * SIDE - reach + mz - z, d = px * u + pz * w; if (d > -HALF && Math.abs(px * w - pz * u) < open * (d + HALF) + HALF + CROWN) return true } return false
}
// #endregion

// #region asked
// What a region asks for: which biotope, along which ways, how thick and how open, and what has to stay free. growth makes everything thicker or thinner, and rhythm says how much the thick and the open places along the ways differ.
// Whoever wants to know why something grows somewhere asks the same again (because.js).
export function askedBy(world, place) {
  const { options, wonders, grazed = null, thick = null } = world, own = stretches(world, place.key), ways = own.map(q => q.walk); if (!place.grow || !ways.length) return null
  const area = areaOf(world, place.key, ways), squares_ = squaring(world)
  // How dense a layer is: what its rule says, times growth. Pages that are laid over the island can say that somebody has eaten the grass, or that everything grows thicker somewhere (island.js, sockets).
  const eaten = said(grazed, 0), more = said(thick, 1), wild = place.grow(place), layers = stateOf(wild).layers
  const denseAt = ({ dense: f, size, name }, growth = options.growth) => {
    const low = eaten && (size === 'herb' || size === 'cover' || size === 'bush' && /grass|straw|oats/.test(name)), much = typeof f === 'function' ? f : () => f; if (!more && !low) return typeof f === 'function' ? s => hold(f(s) * growth) : hold(f * growth)
    return s => hold(much(s) * growth * (more ? more(s.at.x, s.at.z) : 1) * (low ? 1 - hold(eaten(s.at.x, s.at.z)) : 1))
  }
  // What has been written for a wind from the west bends with the wind of this island.
  const by = world.chart ? blownBy(windIn(world)) : 0, bent = ({ turn }) => by && turn?.blown ? { turn: (spot, luck) => turn(spot, luck) + by } : {}
  let wood = wild; for (const l of layers) wood = wood.change(l.name, { dense: denseAt(l), why: l.why ?? whyOf(l), ...bent(l) })
  const beat = place.rhythm ?? [.7], mean = beat.reduce((a, b) => a + b, 0) / beat.length, beatsAt = rhythm => { const list = beat.map(v => hold(lerp(mean, v, rhythm * 1.35))); return list.length > 1 ? list : list[0] }, stands = standsOf(world, place)
  // Every composed view stays open, also where it crosses another region: there the window is narrow. Only a closed forest gives way to nobody.
  const views = place.closed ? [] : world.vistas.filter(v => v.region === place.key || Math.hypot(v.from[0] - place.middle[0], v.from[2] - place.middle[1]) < 190).map(v => vista([v.from[0], v.from[2]], v.look, { wide: v.region === place.key ? v.wide ?? 36 : 13, title: v.title }))
  // The small places have views of their own, from where one comes, and so has the one where a rain carrier lay down.
  const near = world.finds.filter(f => Math.hypot(f.at[0] - place.middle[0], f.at[1] - place.middle[1]) < place.radius + 60); if (!place.closed) views.push(...viewsOf([...near, ...world.hideouts.filter(p => p.key === 'lastcarrier' && p.region === place.key)], (x, z) => world.tables.height.at(x, z)))
  // Nothing stands right in front of the eye. In a closed forest, a lane without trunks leads to what one is meant to see.
  const before = world.vistas.flatMap(({ region, title, from: [x, , z], look: [a, , b] }) => { const l = Math.hypot(a - x, b - z), lane = place.closed && region === place.key ? Array.from({ length: Math.max(0, Math.floor((l - 9) / 2)) }, (_, i) => [7 + 2 * i, 2]) : []; return [[0, 1.8], [2.4, 1.9], [4.8, 2.4], ...lane].map(([d, r]) => [x + (a - x) / l * d, z + (b - z) / l * d, r, 'view', title]) }).filter(([x, z]) => world.region(x, z) === place.key)
  // And nothing grows up to where somebody walks high above it.
  const spans = world.trails.all.flatMap(({ key, points: P }) => P.filter((p, i) => i % 3 === 0 && (p.how === 'bridge' || p.how === 'pipe' || p.how === 'log' || p.high)).map(p => [p.x, p.z, p.how === 'log' ? 2.9 : 2.4, 'way', key, ...key === 'canopy' && place.key === 'forest' ? [5.6] : []]))          // the bridge into the crowns leads through them, and no crown may hang into the face of whoever comes over it
  const over = world.crossings.filter(c => c.of === place.key).flatMap(({ from, to }) => [-.12, .1, .3, .5, .7, .9, 1.12].map(u => [lerp(from[0], to[0], u), lerp(from[2], to[2], u), 1.3, 'crossing']))
  // Each circle that stays free says at its end for whom: [x, z, radius, what, which], and how near the largest trees may come, if that is nearer. In a closed forest the way has to stay dark.
  const keep = [...before, ...spans, ...over, ...world.murmurs.filter(m => m.region === place.key).map(m => [...m.at, 2.4, 'sign']), ...underPillars(world.pillars ?? []).map(q => [...q, 'pillar']), ...stands.flatMap(s => s.at.map(q => [...q, 'stand', s.name])), ...wonders.filter(w => w.region === place.key && w.free > 0).map(w => [...w.at, w.free, 'wonder', w.key]), ...(place.glades ?? []).map(([u, v, r]) => [...place.place(u, v), r, 'glade']), ...roomsOf([...near, ...world.hideouts], 1).map(([x, z, r, trunks]) => [x, z, r, 'find', undefined, place.closed ? trunks : r])]
  // wild: the rules as the region has written them. If two of them have the same name, the density of the last one holds for both.
  // Only what can touch something here counts: whatever is far away takes time, and it changes with things that are none of this region's business.
  return { by, wood, wild: layers.map(l => ({ ...l, dense: layers.findLast(q => q.name === l.name).dense })), denseAt, beatsAt, stands, area, how: { ...by && { wind: windIn(world).map(v => -v) }, way: ways, narrow: own.map(q => NARROW[q.kind]), water: 0, side: 46, beyond: BEYOND, wide: 1.1, seed: options.seed * 31 + place.index, rhythm: beatsAt(options.rhythm), views: views.filter(v => crosses(area, v, squares_)), keep: keep.filter(([x, z, r]) => touches(area, squares_.square(x, z), r)), where: ({ at }) => world.region(at.x, at.z) === place.key ? 0 : 1 } }
}
// A table of an overlaid page as a lambda, or null if it says the same everywhere, namely nothing new.
const said = (table, usual) => table && table.v.some(v => v !== usual) ? (x, z) => table.at(x, z) : null
// #endregion

// #region pieces
// Growing takes longest of all. So every region is a piece of its own, and the last few pieces of every region are kept. A piece has a stamp: everything that can change what grows there, as a short text. Whoever has the same stamp has grown already.
// Of the land counts what lies in the region, and as much around it as a rule can notice: no rule asks for a wall or for water that is farther away than 48 meters.
const NOTICED = 48, squares = new WeakMap()
function squaresOf(world) {
  const { tables, region, grazed = null, thick = null } = world, was = squares.get(tables); if (was?.region === region && was.grazed === grazed && was.thick === thick) return was.sums
  const { mx, mz, reach, SQUARES, square } = squaring(world), { v, n, cell } = tables.height, words = new Uint32Array(v.buffer, v.byteOffset, v.length), many = Math.round(SIDE / cell), sums = new Uint32Array(SQUARES * SQUARES), put = (k, w) => { let h = Math.imul(sums[k] ^ w, 0x5bd1e995); h ^= h >>> 13; sums[k] = Math.imul(h, 0x85ebca6b) ^ h >>> 15 }
  for (let j = 0, q = 0; j < n; j++) for (let i = 0, row = (j / many | 0) * SQUARES; i < n; i++, q++) put(row + (i / many | 0), words[q])
  const keys = {}; for (let x = mx - reach; x <= mx + reach; x += 2) for (let z = mz - reach; z <= mz + reach; z += 2) { const key = region(x, z) ?? 'sea'; put(square(x, z), keys[key] ??= Object.keys(keys).length + 1 + 97 * hash(key)) }
  // What other pages say about the grass counts only where they say something new.
  for (const [t, usual] of [[grazed, 0], [thick, 1]]) if (t) { const w = new Uint32Array(t.v.buffer, t.v.byteOffset, t.v.length); for (let q = 0; q < w.length; q++) if (t.v[q] !== usual) { const [x, z] = t.point(q); put(square(x, z), w[q] + usual) } }
  squares.set(tables, { region, grazed, thick, sums }); return sums
}
function stampOf(world, place, { area, how, by }) {
  const { options: { growth, rhythm }, tables: { height } } = world, s = stamp().text(place.key).text(place.slot ?? '').number(place.size).list(place.middle).list(place.out).number(growth).number(rhythm).number(how.seed), sums = squaresOf(world); if (by) s.number(by)
  how.way.forEach((w, k) => { const { X, Z, n } = w.line; s.number(how.narrow[k]).number(w.seconds).number(n); for (let i = 0; i <= n; i++) s.number(X[i]).number(Z[i]) })
  for (let k = 0; k < area.length; k++) if (area[k] < NOTICED + 2 * HALF) s.word(k).word(sums[k])
  for (const { from, to, wide, calm, eyes } of how.views) s.list(from).list(to).number(wide).number(calm).number(eyes).number(height.at(from[0], from.at(-1))).number(height.at(to[0], to[2]))
  for (const [x, z, r, , , trunks = r] of how.keep) s.number(x).number(z).number(r).number(trunks); return s.get()
}
const shelves = new Map(), KEPT = 6
export const forgetPieces = () => shelves.clear()
const shelfOf = key => shelves.get(key) ?? shelves.set(key, new Map()).get(key), keptOn = (shelf, stamp) => { const kept = shelf.get(stamp); if (kept) { shelf.delete(stamp); shelf.set(stamp, kept) } return kept }
const keep = (shelf, stamp, layers) => { shelf.set(stamp, layers); if (shelf.size > KEPT) shelf.delete(shelf.keys().next().value); return layers }
function* pieceOf(world, place, asked) {
  const shelf = shelfOf(place.key), stamp = stampOf(world, place, asked), kept = keptOn(shelf, stamp); if (kept) return { layers: kept, made: false }
  yield; const grown = yield* growingSlowly([asked.wood, nothing], world.land, asked.how); return { layers: keep(shelf, stamp, grown.layers.filter(l => l.rows.length).map(l => ({ ...l, region: place.index, of: place.key }))), made: true }
}
// #endregion

// #region elsewhere
// The regions are shared by several helpers (elsewhere.js), and each of them lets some of them grow. Whatever takes longest begins first: took says how long each region needed the last time, and before that it is a guess.
const took = { landing: 700, throat: 600, forest: 600, fen: 480, terraces: 350, yard: 330, whorl: 220 }
export const regionsOf = world => world.places.filter(p => p.grow).map(p => ({ key: p.key, kept: [...shelfOf(p.key).keys()] })).sort((a, b) => (took[b.key] ?? 200) - (took[a.key] ?? 200))
// What a helper does. kept: the stamps of the pieces of this region that the page has on its shelf. If one of them still fits, its stamp is the whole answer.
export function pieceFor(world, { key, kept }) {
  const from = performance.now(), place = world.places.find(p => p.key === key), asked = askedBy(world, place); if (!asked) return { stamp: null }
  const stamp = stampOf(world, place, asked); if (kept.includes(stamp)) return { stamp }; const { layers } = all(growingSlowly([asked.wood, nothing], world.land, asked.how)); return { stamp, layers: layers.filter(l => l.rows.length).map(bared), ms: performance.now() - from }
}
// And what the page does with it: the layers get their parts again, and lie on the shelf like all others.
function pieceFrom(place, { stamp, layers, ms = 0 }) {
  const shelf = shelfOf(place.key), kept = keptOn(shelf, stamp); if (kept) return { layers: kept, ms: 0 }; if (!layers) return null
  const rules = rulesIn([place.grow(place), nothing]); took[place.key] = ms; return { layers: keep(shelf, stamp, layers.map(l => ({ ...formed(l, rules), region: place.index, of: place.key }))), ms }
}
// #endregion

// #region again
// The rules of a region, to be asked again: what has grown there, and askedAgain() of biotope.js with the same ground and the same rules. Two regions are kept, for whoever asks about several plants of the same wood.
const again = new WeakMap()
export function rulesOf(world, key) {
  let kept = again.get(world); if (!kept) again.set(world, kept = new Map()); if (kept.has(key)) return kept.get(key); const place = world.places.find(p => p.key === key), asked = askedBy(world, place); if (!asked) return null
  const layers = world.grown.layers.filter(l => l.of === key && l.from), made = { place, asked, layers, ...askedAgain([asked.wood, nothing], world.land, asked.how)(layers) }; kept.set(key, made); if (kept.size > 2) kept.delete(kept.keys().next().value); return made
}
// #endregion

// #region grown
// All regions together, in the form that a place lets grow. only: the keys of some regions, for whoever looks at a corner of the world.
export const growthOf = (world, only = null) => all(growthSlowly(world, only))
// What does not grow by the rules of a region: things that stand where somebody has chosen to, what grows around the small places that no way leads to, and the signs of those who have been there.
// Nobody has to wait for the regions with it. So the page makes it itself while helpers let the regions grow.
export function* besides(world, only = null) {
  const mine = f => !only || only.includes(f.region), stands = {}; for (const p of world.places) if (!only || only.includes(p.key)) { stands[p.key] = []; for (const s of standsOf(world, p)) { yield; stands[p.key].push(s.layer) } }
  const index = (x, z) => (world.places.find(p => p.key === (world.region(x, z) ?? 'landing')) ?? world.places[0]).index
  return { stands, last: [...yield* aroundSlowly([...world.finds, ...world.hideouts].filter(mine), (x, z) => world.tables.height.at(x, z), { region: index, seed: world.seed }), ...signsOf(world, mine, index)] }
}
// The same in small steps, with pauses in between. made: which regions have grown anew, and which could be kept. sent: what helpers have let grow, by the keys of the regions. own: what has been made besides.
export function* growthSlowly(world, only = null, sent = {}, own = null) {
  const layers = [], made = {}; own ??= yield* besides(world, only)
  for (const p of world.places) if (!only || only.includes(p.key)) {
    let piece = sent[p.key] && pieceFrom(p, sent[p.key]); if (sent[p.key]?.stamp === null) continue
    if (piece) made[p.key] = piece.ms; else { const asked = askedBy(world, p); if (!asked) continue; const from = performance.now(); piece = yield* pieceOf(world, p, asked); made[p.key] = piece.made ? performance.now() - from : 0 }
    layers.push(...own.stands[p.key], ...piece.layers)
  }
  layers.push(...own.last); return { kind: 'grown', layers, made, count: name => layers.reduce((n, l) => n + (l.name === name ? l.rows.length / 10 : 0), 0) }
}
// #endregion
// Which layers are there, without letting anything grow: [{ name, size, why, regions: [keys] }].
export function layersOf(world) {
  const all = new Map(); for (const p of world.places) if (p.grow) for (const l of [...stateOf(p.grow(p)).layers, ...(p.stands ?? []).map(([name, , size, , , more]) => ({ name, size: sizeOf(size), why: more?.why ?? 'Stands where somebody has chosen to put it.' }))]) { const old = all.get(l.name); if (old) old.regions.push(p.key); else all.set(l.name, { name: l.name, size: l.size, why: l.why ?? whyOf(l), regions: [p.key] }) }
  return [...all.values()]
}
