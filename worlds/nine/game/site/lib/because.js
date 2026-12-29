// Why is it like this, here? Nobody has written these answers down. A plant is here because its rule has said yes, so its rule is asked again with one thing changed, until it says no. A way runs here because every other line was more expensive.
// The answer is a chain, as systems.js gives it for a small page: every reason has its own reason, until somebody has chosen something.
//   world.why('plant', [x, z])      { name, kind, says, small, where, because: [next, …], … }
// name and kind belong to a line of the page (island.js). says: one sentence. small: one more, about the border at which it would be different. where: a point [x, y, z] to look at.
// The rule for all of these sentences: nothing is said that one could not try out. A reason with change says how: these are the options of another island, and then(thatIsland) says whether it is really so there.
import { fail, nearest as nearestWord } from './core.js'
import { hold, lerp } from './earth.js'
import { readsOf } from './systems.js'
import { rulesOf } from './world-growth.js'
import { SOILS, groundOf } from './soils.js'
import { windIn } from './breath.js'

// ---------------------------------------------------------------- words

const round = v => Math.abs(v) < 9.95 ? +v.toFixed(1) : Math.round(v), meters = v => `${round(v)} ${round(v) === 1 ? 'meter' : 'meters'}`, degrees = slope => `${Math.round(Math.atan(slope) * 180 / Math.PI)} degrees`, percent = v => `${Math.round(100 * v)} percent`
const SIDES = { south: 'in the south', southeast: 'in the southeast', east: 'in the east', northeast: 'in the northeast', northwest: 'in the northwest', west: 'in the west', southwest: 'in the southwest' }
// What a layer is called within a sentence. Whoever is not in this list is called by its name.
const CALLED = {
  'sheaves of hair': 'a sheaf of hair', 'stubble of hair': 'a tuft of cut hair', 'tree of faces': 'a laughing tree', grandmother: 'Grandmother', 'her hair': 'a strand of her hair', 'her ears': 'one of her ears', 'who waits': 'somebody who waits', solid: 'something solid', signs: 'a small sign', signpost: 'a signpost',
  thatch: 'a house under thatch', tiles: 'a house under tiles', tall: 'a tall house', shed: 'a shed',
}
// 'door 3' is a door, 'sacks in a corner' are a sack in a corner, and two capital letters less make a sentence of a name.
const single = name => { const [first, ...rest] = name.replace(/ \d+$|, .*$/, '').split(/ (?=(?:in|of|at|on|with) )/); return [first.replace(/(ch|sh|x|ss)es$/, '$1').replace(/([^s])s$/, '$1'), ...rest].join(' ') }
// The Red Gates lie, and the Village lies.
const several = title => /s$/.test(title), lies = title => several(title) ? 'lie' : 'lies', has = title => several(title) ? 'have' : 'has'
const one = name => CALLED[name] ?? CALLED[name.replace(/ \d+$/, '')] ?? (s => `${/^[aeiou]/.test(s) ? 'an' : 'a'} ${s}`)(single(name)), that = name => one(name).replace(/^an? /, 'the '), Up = s => s[0].toUpperCase() + s.slice(1)
const reason = (name, kind, says, more = {}, ...because) => ({ name, kind, says, small: '', where: null, ...more, because: because.filter(Boolean) })
const ground = (world, x, z) => [x, Math.max(0, world.tables.height.at(x, z)), z], mid = title => title.replace(/^The /, 'the '), titleOf = (world, key) => mid(world.places.find(p => p.key === key)?.title ?? 'the black water')          // within a sentence

// ---------------------------------------------------------------- what somebody has chosen

// #region sea
// What would another sea do here? claim(world) says whether it has come true. up: so many meters more or less.
const sea = (world, up, small, then) => { const { water } = world.options, now = Math.abs(water) < .05 ? 'The water stands as high as usual.' : `The water stands ${meters(Math.abs(water))} ${water > 0 ? 'higher' : 'lower'} than usual. Somebody has chosen that.`; return reason('sea', 'param', now, up === null ? { value: water } : { value: water, small, change: { water: +(water + up).toFixed(1) }, then }) }
const LOW = -2, HIGH = 4          // so far the sea can go (island.js, ranges)
// #endregion

// #region region
// Why does a region lie where it lies? Seven places lie around the shell, and seven regions share them.
export function region(world, key, small = null, then = null, without = null) {
  const p = world.places.find(q => q.key === key); if (!p) return sea(world, null)
  const at = [p.middle[0], Math.max(0, world.tables.height.at(...p.middle)), p.middle[1]]; if (world.chart) return planned(world, p, at); if (!p.slot) return reason('plan', 'once', key === 'whorl' ? 'The Heap stands in the middle, and everything else has been arranged around it.' : `${p.title} ${lies(p.title)} where the water runs down from the Heap, so no other district can have its place.`, { where: at, value: key }, reason('plan', 'once', 'Here the chain ends. This is a number in a rule, and nobody has made a slider for it.'))
  const other = world.places.filter(q => q.slot && q.key !== key && !(without && q.grow && q.grow(q).names.includes(without))).sort((a, b) => Math.hypot(a.middle[0] - at[0], a.middle[1] - at[2]) - Math.hypot(b.middle[0] - at[0], b.middle[1] - at[2]))[0], moved = world.options.regions?.[key]
  return reason('plan', 'once', `${p.title} ${lies(p.title)} ${SIDES[p.slot]}, in one of seven places around the Heap.`, { where: at, value: key },
    reason('exchanged', 'param', moved ? `Somebody has put it there. Its usual place is ${SIDES[p.home]}.` : 'Districts can change places, and nobody has moved this one.', other ? { value: world.options.regions, small: small?.(other) ?? `If ${mid(other.title)} lay here, everything around you would be different.`, change: { regions: exchanged(world, key, other.key) }, then: then ?? (w => w.places.find(q => q.key === key).slot !== p.slot) } : {}))
}
// On any other island, a plan has put it there (layout.js). It says which wish this place fulfills, and behind it stands the wind, which carries the drift.
const WINDS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest']
function planned(world, p, at) {
  const { plan } = world.chart, own = plan.places.find(q => q.key === p.key), { from } = world.options, wind = `The wind comes from the ${WINDS[Math.round(plan.from / 45) % 8]}`
  return reason('plan', 'once', p.shell ? plan.shell.why : `This is ${mid(p.title)}. ${own?.why ?? ''}`.trim(), { where: at, value: p.key }, reason('from', 'param', from === null ? `${wind}. The number of this night has chosen it, and nobody has changed it.` : `${wind}. Somebody has chosen that.`, { value: plan.from }))
}
// The same arrangement, only that these two have changed places.
function exchanged(world, a, b) { const slotOf = Object.fromEntries(world.places.filter(p => p.slot).map(p => [p.key, p.slot])), home = Object.fromEntries(world.places.filter(p => p.home).map(p => [p.home, p.key])); [slotOf[a], slotOf[b]] = [slotOf[b], slotOf[a]]; return Object.fromEntries(Object.entries(slotOf).filter(([k, slot]) => home[slot] !== k).map(([k, slot]) => [k, home[slot]])) }
// #endregion

// ---------------------------------------------------------------- the land

// #region land
// How high is it here, and who has made it so? First whoever has changed the land here, and then the regions.
function land(world, [x, z]) {
  const y = world.tables.height.at(x, z), { water } = world.options, { sketch: rooms, flows } = world, before = (rooms.shell(x, z) ?? rooms.base(x, z).y) - water, where = ground(world, x, z), says = y >= 0 ? `The ground lies ${meters(y)} above the water here.` : `The ground lies ${meters(-y)} below the water here.`
  if (rooms.shell(x, z) !== null) return reason('ground', 'once', says, { where, value: y, small: 'This is the Heap itself.' }, region(world, 'whorl'))
  const plain = () => { const b = rooms.base(x, z), one = world.places[b.first], two = world.places[b.second], share = b.share; return reason('rough', 'once', share < .04 ? `This is the ground of ${mid(one.title)}, as this district has asked for it.` : `Two districts meet here: ${percent(1 - share)} of the ground here is ${mid(one.title)}, and ${percent(share)} ${mid(two.title)}.`, { where, value: b.y - water }, region(world, one.key, other => `If ${mid(other.title)} lay ${SIDES[one.slot]}, there would be other ground here.`)) }
  for (const { x: a, z: b, r } of rooms.levels) if (Math.hypot(a - x, b - z) < r) { const w = world.wonders.find(q => Math.hypot(q.at[0] - a, q.at[1] - b) < .1); if (w) return reason('ground', 'once', says, { where, value: y, small: `The ground has been made level here, ${meters(r)} around the middle of “${w.title}”.` }, wonder(world, w.key)) }
  const stream = streamAt(flows, x, z); if (stream) return reason('ground', 'once', says, { where, value: y, small: before - y > .2 ? `Running water has cut its bed ${meters(before - y)} deep into the ground.` : 'This is the bed of a channel.' }, running(world, stream, [x, z]))
  const near = wayAt(world, x, z); if (near && near.far < near.wide / 2 + 2.5 && Math.abs(before - y) > .25) return reason('ground', 'once', says, { where, value: y, small: `Before the way was made, it was ${meters(Math.abs(before - y))} ${before > y ? 'higher' : 'lower'}. A way does not go up and down with every hump.` }, way(world, near.key, [x, z]))
  return reason('ground', 'once', says, { where, value: y, small: '' }, plain())
}
// #endregion

// #region soil
// What is the ground made of here? Where it is steep nothing holds, and rock shows. The number is the one with which the land is drawn (charted.js).
// SOIL: what the press lays on the ground of a district (ninetynine.js). All others are wet earth.
const STEEP = .8, SOIL = { hollow: 'tufts', moor: 'tufts', forest: 'tufts', sands: 'pebbles', throat: 'pebbles' }
export const slopeAt = (h, x, z) => Math.hypot(h(x + .75, z) - h(x - .75, z), h(x, z + .75) - h(x, z - .75)) / 1.5
function soil(world, [x, z]) {
  const { height, trail } = world.tables, y = height.at(x, z), slope = slopeAt(height.at, x, z), where = ground(world, x, z), key = world.region(x, z); if (!key || y < -.05) return water(world, [x, z])
  const own = groundOf({ soil: SOIL[world.places.find(p => p.key === key).name ?? key] ?? 'wetland', rock: 'bank' }), says = Object.values(SOILS).find(s => s.way === own.soil.way)?.says, soft = `${says[0].toUpperCase()}${says.slice(1)}`
  if (slope > STEEP) return reason('ground', 'once', `The bare wall shows here, because the ground goes up with ${degrees(slope)}.`, { where, value: slope, limit: STEEP, side: 'below', small: own.soil.way === SOILS.stone.way ? '' : `Where it goes up with less than ${degrees(STEEP)}, the ground of the district begins: ${says}.` }, land(world, [x, z]).because[0] ?? null)
  if (trail.at(x, z) > .5) { const near = wayAt(world, x, z); if (near) return reason('ground', 'once', 'Feet have worn the ground bare here.', { where, value: trail.at(x, z) }, way(world, near.key, [x, z])) }
  return reason('plan', 'once', `${soft}: this is the ground of ${titleOf(world, key)}.`, { where, value: key }, region(world, key))
}
// #endregion

// ---------------------------------------------------------------- water

// #region water
const streamAt = (flows, x, z) => { let best = null, far = Infinity; for (const s of flows.streams) for (const [i, [a, , b]] of s.points.entries()) { const d = Math.hypot(a - x, b - z) - s.wide / 2; if (d < far) { far = d; best = { stream: s, i } } } return far < .6 ? best : null }
const long = (points, to = points.length - 1) => { let sum = 0; for (let i = 1; i <= to; i++) sum += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1], points[i][2] - points[i - 1][2]); return sum }
// The streams one behind the other, from the shell to this one.
const UP = { spring: [], ridge: ['spring'], brink: ['spring', 'ridge'], arm: ['spring', 'ridge'], dark: ['spring', 'ridge', 'arm'] }
function running(world, { stream, i }, [x, z]) {
  const { flows, places } = world, before = (UP[stream.key] ?? []).map(k => flows.streams.find(s => s.key === k)).filter(Boolean), gone = before.reduce((n, s) => n + long(s.points), 0) + long(stream.points, i), first = flows.streams[0].points[0], end = stream.points.at(-1), goal = world.region(end[0], end[2]), slot = places.find(p => p.key === goal)?.slot
  return reason('springs', 'once', `This water comes out below the Heap, ${meters(first[1] - world.options.water)} above the black water, and has come ${meters(gone)} to get here.`, { where: [x, stream.points[i][1] - world.options.water, z], value: stream.key, small: stream.key === 'dark' ? 'From one place to the next it always takes the cheapest way down.' : '' }, region(world, slot ? goal : 'throat', other => `If ${mid(other.title)} lay ${SIDES[slot]}, it would run there.`))
}
function water(world, [x, z]) {
  const y = world.tables.height.at(x, z), now = world.options.water, stream = streamAt(world.flows, x, z), where = [x, Math.max(0, y), z]; if (stream && y > -.3) return running(world, stream, [x, z])
  const up = y < 0 ? Math.floor(10 * (y - .05)) / 10 : Math.ceil(10 * (y + .05)) / 10, can = now + up >= LOW && now + up <= HIGH, wet = y < 0
  return reason('ground', 'once', wet ? `The water is ${meters(-y)} deep here, because the ground lies lower than the black water.` : `It is dry here: the ground lies ${meters(y)} above the water.`, { where, value: y }, sea(world, can ? up : null, wet ? `With ${meters(-up)} less water, one could stand here with dry feet.` : `With ${meters(up)} more water, it would be wet here.`, wet ? w => w.tables.height.at(x, z) > 0 : w => w.tables.height.at(x, z) < 0))
}
// #endregion

// ---------------------------------------------------------------- ways

// #region way
// The nearest way: { key, far, i, wide }.
function wayAt(world, x, z, most = 12) { let best = null, far = most; for (const w of world.trails.all) if (w.kind !== 'ride') w.points.forEach((p, i) => { const d = Math.hypot(p.x - x, p.z - z) + (p.under || p.high ? 6 : 0); if (d < far) { far = d; best = { key: w.key, i, wide: p.wide ?? 1.5 } } }); return best && { ...best, far } }
const called = w => w.ring ? 'the ring' : `“${w.title}”`
// Why does it not go straight on? Thirty meters before and thirty behind this point are joined by a straight line, and we look what lies on it.
function detour(world, w, i) {
  const P = w.points, { water: up } = world.options, bare = (x, z) => (world.sketch.shell(x, z) ?? world.sketch.base(x, z).y) - up, walk = step => { let k = i, gone = 0; while (P[k + step] && gone < 30) { gone += Math.hypot(P[k + step].x - P[k].x, P[k + step].z - P[k].z); k += step } return k }, a = walk(-1), b = walk(1), A = P[a], B = P[b], l = Math.hypot(B.x - A.x, B.z - A.z)
  if (l < 12 || P.slice(a, b + 1).some(p => p.on === 'shell' || p.deck && !['boards', 'stones'].includes(p.how) || p.under)) return null
  let off = 0; for (let k = a; k <= b; k++) off = Math.max(off, Math.abs((P[k].x - A.x) * (B.z - A.z) - (P[k].z - A.z) * (B.x - A.x)) / l); if (off < 3) return null
  const line = Array.from({ length: Math.ceil(l) + 1 }, (_, k, n = Math.ceil(l)) => [lerp(A.x, B.x, k / n), lerp(A.z, B.z, k / n)]), room = world.sketch.rooms.map(r => ({ ...r, far: Math.min(...line.map(([x, z]) => Math.hypot(x - r.at[0], z - r.at[1]))) })).filter(r => r.far < r.keep * .8).sort((p, q) => p.far / p.keep - q.far / q.keep)[0]
  if (room) { const it = world.wonders.find(q => q.at[0] === room.at[0] && q.at[1] === room.at[1]); if (it) return { off, wonder: it, small: `Here it goes around “${it.title}” and stays ${meters(Math.min(...P.slice(a, b + 1).map(p => Math.hypot(p.x - room.at[0], p.z - room.at[1]))))} away from its middle. A straight line would come as near as ${meters(room.far)}.` } }
  const deep = Math.min(...line.map(([x, z]) => bare(x, z))), wet = Math.min(...P.slice(a, b + 1).map(p => bare(p.x, p.z))); if (deep < -.25 && deep < wet - .25) return { off, deep, small: `Here it goes around water. A straight line would lead through a place that is ${meters(-deep)} deep.` }
  const steep = list => { let most = 0; for (let k = 3; k < list.length; k++) most = Math.max(most, Math.abs(bare(...list[k]) - bare(...list[k - 3])) / Math.max(.5, Math.hypot(list[k][0] - list[k - 3][0], list[k][1] - list[k - 3][1]))); return most }, straight = steep(line), own = Math.max(...P.slice(a + 1, b + 1).map((p, k) => Math.abs(p.y - P[a + k].y) / Math.max(.3, Math.hypot(p.x - P[a + k].x, p.z - P[a + k].z))))
  return straight > own + .12 ? { off, steep: straight, small: `Here it makes a bend because of the slope. A straight line would go up with ${degrees(straight)}, and the way never with more than ${degrees(own)}.` } : null
}
function way(world, key, at = null) {
  const w = world.trails.all.find(q => q.key === key); if (!w) return null
  let i = w.points.length >> 1; if (at) { let far = Infinity; w.points.forEach((p, k) => { const d = Math.hypot(p.x - at[0], p.z - at[1]); if (d < far) { far = d; i = k } }) } const p = w.points[i], where = [p.x, p.y - world.options.water, p.z], [from, to] = [w.points[0], w.points.at(-1)].map(q => titleOf(world, world.region(q.x, q.z))), [a, b] = w.ends ?? [], other = k => { const o = world.trails.all.find(q => q.key === k?.way); return o ? called(o) : null }
  const says = w.ring ? world.chart ? 'This is the ring. It goes through all districts and comes back to where one has arrived.' : 'This is the ring. It goes through all ten districts and comes back to the station where one has arrived.' : `This is ${called(w)}. ${other(a) ? `It leaves ${other(a)} in ${from}` : `It begins in ${from}`}${other(b) ? other(b) === other(a) ? ` and comes back to it${to === from ? ' farther on' : ` in ${to}`}` : ` and leads to ${other(b)}${to === from ? '' : ` in ${to}`}` : to === from ? ' and ends nowhere' : ` and ends in ${to}`}.`, turn = detour(world, w, i), here = world.region(p.x, p.z)
  return reason('trails', 'once', says, { where, value: key, small: turn?.small ?? '' }, turn?.wonder ? wonder(world, turn.wonder.key) : turn?.deep ? water(world, deepest(world, w, i)) : here ? region(world, here, q => `If ${mid(q.title)} lay ${SIDES[world.places.find(r => r.key === here).slot]}, the ways would run differently.`) : null)
}
// The deepest place on the straight line that a way has avoided.
function deepest(world, w, i) { const P = w.points, a = P[Math.max(0, i - 25)], b = P[Math.min(P.length - 1, i + 25)]; let best = [P[i].x, P[i].z], low = Infinity; for (let k = 0; k <= 40; k++) { const x = lerp(a.x, b.x, k / 40), z = lerp(a.z, b.z, k / 40), y = world.tables.height.at(x, z); if (y < low) { low = y; best = [x, z] } } return best }
// #endregion

// ---------------------------------------------------------------- wonders and finds

// #region wonder
function wonder(world, key) {
  const w = world.wonders.find(q => q.key === key); if (!w) return null; const where = [w.at[0], w.y, w.at[1]], own = world.options.wonders?.[key], home = world.places.find(p => p.key === w.region), near = wayAt(world, ...w.at)
  if (Array.isArray(own)) return reason('marks', 'once', `“${w.title}” belongs to ${mid(home.title)}, but somebody has carried it here.`, { where, value: key }, reason('moved', 'param', 'Whoever has chosen this has moved it on the plan.', { value: own, small: 'If nobody had moved it, it would stand in its usual place.', change: { wonders: Object.fromEntries(Object.entries(world.options.wonders).filter(([k]) => k !== key)) }, then: v => Math.hypot(v.wonders.find(q => q.key === key).at[0] - w.at[0], v.wonders.find(q => q.key === key).at[1] - w.at[1]) > 1 }))
  return reason('marks', 'once', `${home.title} ${has(home.title)} chosen this place for “${w.title}”.`, { where, value: key, small: near && near.far < 60 ? `The next way passes ${meters(near.far)} from its middle.` : '' }, region(world, w.region, other => `If ${mid(home.title)} changed places with ${mid(other.title)}, “${w.title}” would stand there as well.`, home.slot ? v => Math.hypot(v.wonders.find(q => q.key === key).at[0] - w.at[0], v.wonders.find(q => q.key === key).at[1] - w.at[1]) > 20 : null))
}
// #endregion

// #region find
// The finds and the secrets have a sentence of their own (reasons.js). Behind it stands how their place was found.
function find(world, key) {
  const row = world.reasons.find(r => r.key === key), spot = [...world.finds, ...world.hideouts].find(f => f.key === key) ?? (row && { at: [row.at[0], row.at[2]] }); if (!row) return null; const [x, z] = spot.at, there = v => [...v.finds, ...v.hideouts].some(f => f.key === key && Math.hypot(f.at[0] - x, f.at[1] - z) < 4)
  if (spot.home) return reason(row.kind === 'find' ? 'finds' : 'hideouts', 'once', row.why ?? row.title, { where: row.at, value: key, small: 'It lies at the end of a way that no sign speaks of.' }, region(world, row.region, null))
  let far = Infinity; for (const w of world.trails.all) if (w.kind === 'trodden') for (const p of w.points) far = Math.min(far, Math.hypot(p.x - x, p.z - z))
  return reason(row.kind === 'find' ? 'finds' : 'hideouts', 'once', row.why ?? row.title, { where: row.at, value: key, small: `The next trodden way is ${meters(far)} away. Nobody comes here who only follows it.` }, reason('seed', 'param', `Of all places that suit it, chance has taken this one. Chance is a number here, and the number of this night is ${world.seed}.`, { value: world.seed, small: `In night ${world.seed + 1} it lies somewhere else.`, change: { seed: world.seed + 1 }, then: v => !there(v) }))
}
// #endregion

// ---------------------------------------------------------------- plants

// #region facts
// The facts of a spot, as sentences. says: how it is here. now: what would have to be different, for a border on the lower side and one on the upper side.
const FACTS = {
  high: { line: 'ground', says: v => Math.abs(v) < .05 ? 'The ground lies just as high as the water here.' : v > 0 ? `The ground lies ${meters(v)} above the water here.` : `The water is ${meters(-v)} deep here.`, below: l => l > -.05 ? `if the ground lay lower than ${meters(Math.max(0, l))}` : `in water deeper than ${meters(-l)}`, above: l => l > -.05 ? `if the ground lay higher than ${meters(Math.max(0, l))}` : `in water that is not even ${meters(-l)} deep` },
  water: { line: 'ground', says: v => v < .05 ? 'It stands in the water.' : `The black water is ${meters(v)} away.`, below: l => l < .06 ? 'in the water' : `if the water were nearer than ${meters(l)}`, above: l => `if the water were farther away than ${meters(l)}` },
  way: { line: 'trails', says: v => `The next way is ${meters(v)} away.`, below: l => `if a way came nearer than ${meters(l)}`, above: l => `if the way were farther off than ${meters(l)}` },
  foot: { line: 'ground', says: v => `It stands at the foot of a steep wall, ${meters(v)} from it.`, below: l => `nearer to the wall than ${meters(l)}`, above: l => `farther from the wall than ${meters(l)}` },
  rim: { line: 'ground', says: v => `The edge, where it goes down steeply, is ${meters(v)} away.`, below: l => `nearer to the edge than ${meters(l)}`, above: l => `farther from the edge than ${meters(l)}` },
  wall: { line: 'ground', says: v => `The next steep place is ${meters(v)} away.`, below: l => `nearer to it than ${meters(l)}`, above: l => `farther from it than ${meters(l)}` },
  slope: { line: 'ground', says: v => `The ground goes up with ${degrees(v)} here.`, below: l => `on ground flatter than ${degrees(l)}`, above: l => `on ground steeper than ${degrees(l)}` },
  lee: { line: 'ground', says: v => v > .05 ? `Higher ground on the side of the wind keeps ${percent(v)} of it away.` : 'Nothing keeps the wind away here.', below: l => `with less than ${percent(l)} of shelter`, above: l => `with more than ${percent(l)} of shelter` },
  drift: { line: 'drift', says: v => v > .05 ? `Of what blows off the Heap, ${percent(v)} of the largest amount comes down here.` : 'Nearly nothing of what blows off the Heap comes down here.', below: l => `with less than ${percent(l)}`, above: l => `with more than ${percent(l)}` },
  trunk: { line: 'plants', says: v => `The next trunk is ${meters(v)} away.`, below: l => `if a trunk stood nearer than ${meters(l)}`, above: l => `if no trunk stood nearer than ${meters(l)}` },
  shade: { line: 'plants', says: v => `The crowns above take ${percent(v)} of the light.`, below: l => `if they took less than ${percent(l)}`, above: l => `if they took more than ${percent(l)}` },
  thick: { line: 'views', says: v => v > .7 ? 'Along the ways, thick places and open ones take turns. This is a thick one.' : 'Along the ways, thick places and open ones take turns. This is an open one.', below: () => 'if the place were more open', above: () => 'if the place were thicker' },
}
const ALSO = { height: 'high', deep: 'high' }
// So that a fact is different, and everything that is only another word for it as well.
const put = (f, name, v) => { f[name] = v; if (name === 'high') { f.height = v; f.deep = -v; if (v < 0) f.water = 0 } }
// #endregion

// #region borders
// What would have to be different so that this one were not here? Each fact goes away from its present value in both directions, in steps that hold equally many places of the region each, until the rule says no. Then the last step is halved until the border is found.
// far: how many of all places lie between here and the border, from 0 to 1. The best reason has the nearest border.
function borders(rules, layer, i) {
  const { rule, wall } = rules.origin(layer, i), own = rules.asked.wild[rule.k], reads = typeof own.dense === 'function' ? readsOf(own.dense) : [], names = [...new Set([...reads.map(r => ALSO[r] ?? r), ...wall === undefined && !rule.around ? ['high', 'slope', 'way'] : [], ...rule.thick ? ['thick'] : []])].filter(r => FACTS[r]), lists = names.map(rules.spread), f = rules.facts(layer, i), found = []          // the spreads first: the facts are written into one object, again and again
  for (const [q, name] of names.entries()) {
    const now = f[name], water = f.water, list = lists[q], is = v => { put(f, name, v); const yes = rules.stays(layer, i, f); put(f, name, now); f.water = water; return yes }, rank = v => { let k = 0; while (k < 24 && list[k + 1] <= v) k++; const a = list[k], b = list[Math.min(24, k + 1)]; return (k + (b > a ? hold((v - a) / (b - a)) : 0)) / 24 }; let best = null
    if (typeof now !== 'number' || now >= 99) continue
    for (const side of [-1, 1]) { let last = now; for (const v of side < 0 ? list.filter(v => v < now).reverse() : list.filter(v => v > now)) { if (is(v)) { last = v; continue } let a = last, b = v; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; if (is(m)) a = m; else b = m } const far = Math.abs(rank(b) - rank(now)); if (!best || far < best.far) best = { name, value: now, limit: b, side: side < 0 ? 'below' : 'above', far }; break } }
    if (best) found.push({ ...best, own: reads.some(r => (ALSO[r] ?? r) === name) })
  }
  return found.sort((a, b) => b.own - a.own || a.far - b.far)          // what the rule itself asks for comes before what holds for everybody of this size
}
// #endregion

// #region choices
// And what could somebody choose so that this one were gone? The first step of a slider at which its rule says no, in both directions.
const stepsOf = (from, to, step) => Array.from({ length: Math.floor(Math.abs(to - from) / step + 1e-6) }, (_, k) => +(from + Math.sign(to - from) * step * (k + 1)).toFixed(4))
function growthOff(world, rules, layer, i) { const { rule } = rules.origin(layer, i), own = rules.asked.wild[rule.k], now = world.options.growth, f = rules.facts(layer, i); return stepsOf(now, .3, .05).find(g => !rules.stays(layer, i, f, rules.asked.denseAt(own, g * 1.08))) ?? null }
function rhythmOff(world, rules, layer, i) { const now = world.options.rhythm, f = rules.facts(layer, i), was = f.thick, off = r => { f.thick = rules.thickBy(rules.asked.beatsAt(r))(f); f.thick += .04 * Math.sign(was - f.thick); const no = !rules.stays(layer, i, f); f.thick = was; return no }; return [...stepsOf(now, 0, .05), ...stepsOf(now, 1, .05)].filter(off).sort((a, b) => Math.abs(a - now) - Math.abs(b - now))[0] ?? null }
// Another height of the sea changes three facts at once: how high it is here, how deep, and how far it is to the water. On another island the ground is measured at other points, so a border counts only if it holds for a hand more and a hand less.
// Near a way nobody can say it: a way always stays above the water, and it takes the ground beside it along.
function seaOff(world, rules, layer, i) {
  const o = rules.origin(layer, i), g = rules.ground(o.near), now = world.options.water; if (wayAt(world, o.x, o.z)?.far < 9) return null
  const f = rules.facts(layer, i), { high, water } = f, near = [], r = Math.ceil(60 / g.cell), a = Math.round((o.x - g.x0) / g.cell), b = Math.round((o.z - g.z0) / g.cell), at = (up, more, out) => { const h = high - up + more; put(f, 'high', h); f.water = h < 0 ? 0 : (near.find(([, h]) => h < up)?.[0] ?? 98) + out; const yes = rules.stays(layer, i, f); put(f, 'high', high); f.water = water; return yes }
  for (let j = Math.max(0, b - r); j <= Math.min(g.m - 1, b + r); j++) for (let k = Math.max(0, a - r); k <= Math.min(g.n - 1, a + r); k++) { const h = g.H[j * g.n + k]; if (h < HIGH - now) near.push([Math.hypot(k - a, j - b) * g.cell, h]) } near.sort((p, q) => p[0] - q[0])
  const off = up => ![[0, 0], [.2, 0], [-.2, 0], [0, .8], [0, -.8]].some(([more, out]) => at(up, more, out)); return [...stepsOf(now, LOW, .1), ...stepsOf(now, HIGH, .1)].filter(v => off(v - now)).sort((p, q) => Math.abs(p - now) - Math.abs(q - now))[0] ?? null
}
// #endregion

// #region causes
// On what does a fact hang? bySea: what somebody could choose about the sea so that it were different enough, if there is something.
const causes = (world, [x, z], bySea = () => null) => ({ high: () => bySea() ?? land(world, [x, z]).because[0], water: () => bySea() ?? shore(world, x, z), way: () => { const near = wayAt(world, x, z, 60); return near && way(world, near.key, [x, z]) }, drift: () => drift(world, [x, z]) })
// The shore is where the land goes below the sea. With half a meter less water it runs somewhere else.
function shore(world, x, z) { const [a, b] = shoreAt(world, x, z), can = world.options.water - .5 >= LOW; return reason('ground', 'once', 'The edge runs where the ground goes below the water.', { where: [a, 0, b] }, sea(world, can ? -.5 : null, 'With half a meter less water, it would run somewhere else.', w => w.tables.height.at(a, b) > 0)) }
// How much of the drift falls here hangs on the wind, and on nothing else.
function drift(world, [x, z]) { const [wx, wz] = windIn(world), lee = x * wx + z * wz, beside = Math.abs(x * wz - z * wx); return reason('drift', 'map', lee > 30 && beside < lee ? 'Seen from the wind, this place lies behind the Heap, and what blows off the Heap comes down here.' : lee < -30 && beside < -lee ? 'This is the side from which the wind comes. What blows off the Heap goes the other way.' : 'This place lies beside the Heap.', { where: [0, 30, 0] }, reason('wind', 'param', world.options.wind === 1 ? 'The wind is as strong as usual.' : `The wind is ${world.options.wind > 1 ? 'stronger' : 'weaker'} than usual. Somebody has chosen that.`, { value: world.options.wind })) }
// #endregion

// #region laid
// A line of a page that somebody has laid over the island. systems.js asks its rule again, and as soon as the chain comes to something that the island knows, the island goes on.
const HERE = { height: 'high', high: 'high', deep: 'high', slope: 'slope', shore: 'water', way: 'way', trunk: 'trunk', shade: 'shade', lee: 'lee', drift: 'drift' }
function laid(world, name, spot) {
  const { lines } = world, line = lines.lines[name]; let [x, z] = spot
  if (line.kind === 'things') { const list = lines.get(name); let best = null, far = 30; for (const p of list) { const d = Math.hypot(p.x - x, p.z - z); if (d < far) { far = d; best = p } } if (!best) return null; [x, z] = [best.x, best.z] }
  const where = ground(world, x, z), known = causes(world, [x, z]), isStill = w => w.get(name).some(p => Math.hypot(p.x - x, p.z - z) < .01), dry = !(wayAt(world, x, z)?.far < 9), told = (b, own) => {
    const fact = HERE[b.name], F = FACTS[fact], v = b.name === 'deep' ? -b.value : b.value, l = b.name === 'deep' ? -b.limit : b.limit, side = b.name === 'deep' ? b.side === 'below' ? 'above' : 'below' : b.side
    // A height hangs on the sea, and the sea can be chosen.
    if (fact === 'high' && l !== undefined && line.kind === 'things' && dry) { const up = Math.sign(v - l) * Math.ceil(10 * (Math.abs(v - l) + .05)) / 10, to = world.options.water + up; if (to >= LOW && to <= HIGH) return reason(b.name, 'map', F.says(v), { where, value: b.value, limit: b.limit, side: b.side, small: `${Up(F[side](l))}, ${own}.` }, sea(world, up, `With ${meters(Math.abs(up))} ${up > 0 ? 'more' : 'less'} water, ${own}.`, w => !isStill(w))) }
    if (F && typeof v === 'number') return reason(b.name, 'map', F.says(v), { where, value: b.value, ...b.limit !== undefined && { limit: b.limit, side: b.side, small: `${Up(F[side](l))}, ${own}.` } }, (known[fact] ?? (() => land(world, [x, z]).because[0]))())
    if (b.name === 'region') return reason('region', 'map', `This is ${titleOf(world, b.value)}.`, { where, value: b.value, ...b.if !== undefined && { small: `In ${titleOf(world, b.if)}, ${own}.` } }, region(world, b.value))
    if (b.name === 'soil') return soil(world, [x, z]); if (b.kind === 'param') return reason(b.name, 'param', `'${b.name}' is ${said(b.value)}. Somebody has chosen that.`, { value: b.value, ...b.limit !== undefined && { limit: b.limit, small: `${Up(b.side)} ${said(b.limit)}, ${own}.` } })
    return reason(b.name, b.kind, `'${b.name}' is ${said(b.value)} here.`, { where, value: b.value, ...b.limit !== undefined ? { limit: b.limit, side: b.side, small: `${Up(b.side)} ${said(b.limit)}, ${own}.` } : b.if !== undefined ? { small: `With '${b.if}', ${own}.` } : {} }, ...(b.because ?? []).map(q => told(q, own)))
  }
  if (HERE[name]) { const fact = HERE[name], v = lines.exact(name, x, z); return reason(name, 'map', FACTS[fact].says(name === 'deep' ? -v : v), { where, value: v }, (known[fact] ?? (() => land(world, [x, z]).because[0]))()) }
  const node = lines.why(name, [x, z], 6), things = line.kind === 'things', many = things ? lines.get(name).length : 0, from = world.over.findLast(p => p.lines.some(l => l.name === name))?.title ?? 'The valley'
  return reason(name, line.kind, things ? line.how.best ? `Of all places in this valley, this one suits '${name}' best. The page “${from}” has asked for it.` : `This is one of ${many} that the page “${from}” calls '${name}'. Somebody has laid it over the valley.` : `'${name}' is ${said(node.value)} here.`, { where, value: node.value }, ...node.because.map(b => told(b, things ? line.how.best ? 'another place would be better' : 'it would not stand here' : `it would be ${said(b.instead)}`)))
}
const said = v => typeof v === 'number' ? String(round(v)) : v === true ? 'yes' : v === false ? 'no' : typeof v === 'string' ? `'${v}'` : 'known'
// #endregion

// #region plant
// Whoever stands nearest to a point: { layer, i, far }. name: only of this layer.
export function plantAt(world, [x, z], name = null, most = 3) {
  let best = null, far = most; for (const layer of world.grown.layers) { if (name && layer.name !== name) continue; const { rows, solids } = layer; for (let i = 0; i < rows.length; i += 10) { const dx = rows[i] - x, dz = rows[i + 2] - z; if (Math.abs(dx) > 9 || Math.abs(dz) > 9) continue; const d = Math.hypot(dx, dz), to = d < .02 ? -1 : Math.max(0, d - (solids?.[rows[i + 7]] ?? 0) * rows[i + 6]); if (to < far) { far = to; best = { layer, i, far: d } } } } return best
}
const isThere = (layer, x, z) => w => w.grown.layers.some(l => { if (l.name !== layer.name) return false; for (let i = 0; i < l.rows.length; i += 10) if (Math.abs(l.rows[i] - x) < .004 && Math.abs(l.rows[i + 2] - z) < .004) return true; return false })
function plant(world, at, name = null, deep = 2) {
  const hit = Array.isArray(at) ? plantAt(world, at, name) : at; if (!hit) return null
  if (typeof hit.layer.laid === 'string') return laid(world, hit.layer.laid, [hit.layer.rows[hit.i], hit.layer.rows[hit.i + 2]])
  const { layer, i } = hit, [x, y, z] = layer.rows.subarray(i, i + 3), where = [x, y, z], here = layer.of ?? world.region(x, z), gone = w => !isThere(layer, x, z)(w), more = { where, value: layer.name, layer, i }
  const rules = layer.from && rulesOf(world, layer.of), o = rules?.origin(layer, i)
  if (!o) return reason('plants', 'things', layer.why ?? 'Somebody has put it here.', more, region(world, here, null))
  const own = rules.asked.wild[o.rule.k], { rule } = o, list = borders(rules, layer, i), growth = growthOff(world, rules, layer, i), rhythm = rule.thick ? rhythmOff(world, rules, layer, i) : null
  // What one can choose: each of these ends a chain.
  const byGrowth = reason('growth', 'param', Math.abs(world.options.growth - 1) < .01 ? 'Growth stands at its usual value.' : `Growth stands at ${round(world.options.growth)}. Somebody has chosen that.`, growth === null ? { value: world.options.growth, small: 'Even if somebody turned it down as far as it goes, the rule would still say yes.' } : { value: world.options.growth, limit: growth, small: `With growth at ${+growth.toFixed(2)}, it would be gone.`, change: { growth }, then: gone })
  const byRegion = region(world, here, other => `If ${mid(other.title)} lay here, there would be none of these.`, gone, layer.name)
  const bySea = () => { const to = seaOff(world, rules, layer, i); return to === null ? null : sea(world, to - world.options.water, `With ${meters(Math.abs(to - world.options.water))} ${to > world.options.water ? 'more' : 'less'} water, it would be gone.`, gone) }
  const byRhythm = () => rhythm === null ? null : reason('rhythm', 'param', `How much thick and open places differ, somebody has chosen: ${percent(world.options.rhythm)}.`, { value: world.options.rhythm, limit: rhythm, small: `With ${percent(rhythm)}, it would be gone.`, change: { rhythm }, then: gone })
  const behind = { ...causes(world, [x, z], bySea), thick: byRhythm, trunk: () => host(world, rules, layer, i, false, deep), shade: () => host(world, rules, layer, i, true, deep) }, steep = () => land(world, [x, z]).because[0]
  const facts = list.map(({ name, value, limit, side, far, own }) => { const fact = FACTS[name], next = (behind[name] ?? steep)(); return reason(fact.line, 'map', fact.says(value), { where: name === 'way' && next?.where ? next.where : where, fact: name, own, value, limit, side, far, small: `${Up(fact[side](limit))}, this one would not be here.` }, next ?? byRegion) })
  // Where the patches lie is chance, and chance has a number.
  const patch = rule.patches ? reason('plants', 'map', `They grow in patches about ${meters(rule.patches)} wide, and this is one of them.`, { where, fact: 'patch', value: rule.patches }, reason('seed', 'param', `Where the patches lie is chance, and the number behind it is ${world.seed}.`, { value: world.seed, small: `In night ${world.seed + 1}, this one would not be here.`, change: { seed: world.seed + 1 }, then: gone })) : null
  const glade = fromGlade(world, rules, layer, i), many = rules.layers.reduce((n, l) => n + (l.name === layer.name ? l.rows.length / 10 : 0), 0), h = o.host, first = h && deep > 0 ? plant(world, h, null, deep - 1) : null
  const says = own.why ?? (h ? `It grows around ${one(h.layer.name)}, and never alone.` : `${many === 1 ? 'It is the only one' : `It is one of ${many}`} in ${titleOf(world, here)}. ${rule.on === 'wall' ? 'They hold on where the wall is steep.' : rule.on === 'rim' ? 'They hang down where the ground breaks off.' : rule.on === 'water' ? 'They lie on the water.' : `They keep ${meters(rule.apart)} apart from each other.`}`)
  const base = first && reason('plants', 'things', `This is ${that(h.layer.name)}, ${meters(Math.hypot(h.layer.rows[h.i] - x, h.layer.rows[h.i + 2] - z))} away. ${without(first.says)}`, { where: first.where, value: h.layer.name }, ...first.because)
  return reason('plants', 'things', says, { ...more, luck: o.luck }, base, ...facts.filter(f => f.own), glade, patch, ...facts.filter(f => !f.own), byGrowth, byRegion)
}
const without = says => says.replace(/^It is (?:one of \d+|the only one) in [^.]*\. /, '')          // the second time, nobody has to say how many there are
// Some rules know a glade of their region, and what grows in it is something else than around it.
function fromGlade(world, rules, layer, i) {
  const { rule, x, z } = rules.origin(layer, i), own = rules.asked.wild[rule.k], { place } = rules; if (typeof own.dense !== 'function' || !readsOf(own.dense).includes('at') || !(place.clearings ?? place.glades)?.length) return null
  const [[a, b], r] = (place.clearings ?? place.glades).map(([u, v, r]) => [place.place(u, v), r]).sort((p, q) => Math.hypot(p[0][0] - x, p[0][1] - z) - Math.hypot(q[0][0] - x, q[0][1] - z))[0], f = rules.facts(layer, i), d = Math.hypot(a - x, b - z), { x: x0, z: z0 } = f.at, ask = (u, v) => { f.at.x = u; f.at.z = v; const yes = rules.stays(layer, i, f); f.at.x = x0; f.at.z = z0; return yes }
  const [u, v] = place.place(place.radius * .55, -place.radius * .55), inside = d < r; if (inside ? ask(u, v) : ask(a, b)) return null
  return reason('plan', 'once', inside ? 'This is a clearing.' : `The middle of the clearing is ${meters(d)} away.`, { where: ground(world, a, b), fact: 'at', small: inside ? 'Between the trunks, this one would not be here.' : 'In the clearing, this one would not be here.' }, region(world, place.key))
}
// The one that gives the shade, or the next trunk.
function host(world, rules, layer, i, shade, deep) {
  const { x, z, rule } = rules.origin(layer, i); let best = null, most = -Infinity
  for (const l of rules.layers) if (['giant', 'tree', 'rock'].includes(l.size) && l.from[0].rule.order < rule.order) for (let q = 0; q < l.rows.length; q += 10) { const d = Math.hypot(l.rows[q] - x, l.rows[q + 2] - z), s = l.rows[q + 6], k = l.rows[q + 7], v = shade ? l.size === 'rock' ? -Infinity : l.looks[k].crown * s - d : l.solids[k] * s - d; if (v > most) { most = v; best = { layer: l, i: q } } }
  if (!best || deep <= 0) return null; const next = plant(world, best, null, deep - 1), n = best.layer.name; return reason('plants', 'things', `${shade ? 'The nearest crown' : 'This trunk'} belongs to ${one(n)}. ${without(next.says)}`, { where: next.where, value: n }, ...next.because)
}
// The next point at which the sea begins.
function shoreAt(world, x, z) { const h = world.tables.height.at; for (let r = 0; r < 60; r += .5) for (let k = 0, n = Math.max(1, Math.ceil(TAU * r)); k < n; k++) { const a = k / n * TAU, u = x + r * Math.sin(a), v = z + r * Math.cos(a); if (h(u, v) < 0) return [u, v] } return [x, z] }
const TAU = 2 * Math.PI
// #endregion

// #region bare
// Nothing grows here. Who keeps the place free?
const KEPT = { view: 'Nothing grows here, so that one can see from the way what is meant to be seen.', way: 'High above, a way passes here, and nothing grows up to it.', crossing: 'Something lies over the cut here, and nothing grows up to it.', sign: 'A small sign stands here.', stand: 'Whatever stands here needs this place for itself.', wonder: 'This place is kept free for something large.', glade: 'This is a clearing. The district has asked for it.', find: 'Somebody has kept this place free.' }
function bare(world, [x, z]) {
  const key = world.region(x, z), rules = key && rulesOf(world, key), y = world.tables.height.at(x, z), near = wayAt(world, x, z), where = ground(world, x, z); if (y < -.3 || !rules) return water(world, [x, z])
  if (near && near.far < near.wide / 2 + .3) return reason('trails', 'once', 'Nothing grows on a way.', { where, value: near.key }, way(world, near.key, [x, z]))
  const circle = rules.asked.how.keep.filter(([a, b, r]) => Math.hypot(a - x, b - z) < r).sort((a, b) => a[2] - b[2])[0]; if (circle) { const [, , r, what, which] = circle, w = what === 'wonder' && world.wonders.find(q => q.key === which); return reason('plants', 'things', w ? `Within ${meters(r)} around “${w.title}” nothing grows, so that one sees it.` : KEPT[what] ?? 'This place is kept free.', { where, value: what }, w ? wonder(world, which) : region(world, key)) }
  if (slopeAt(world.tables.height.at, x, z) > 1.05) return soil(world, [x, z]); return reason('plants', 'things', 'Every rule could have put something here. But each of them has thrown a die for this spot, and the die has said no.', { where }, region(world, key))
}
// #endregion

// ---------------------------------------------------------------- the question

// #region why
const ASKED = { land: ['ground', 'height', 'high', 'slope'], water: ['sea', 'springs', 'stream', 'shore'], soil: [], plant: ['plants', 'grown', 'things'], way: ['ways', 'trails', 'trail', 'ring'], wonder: ['wonders', 'marks'], find: ['finds', 'secret', 'secrets', 'hideouts'], region: ['regions', 'plan', 'where'] }, WORDS = Object.fromEntries(Object.entries(ASKED).flatMap(([k, more]) => [k, ...more].map(w => [w, k])))
// what: one of these words, or the name of a layer or of a line of a page that is laid over the island. at: a point [x, z], or the key of a way, a wonder, a find or a region. Only a point: whatever is there.
export function whyHere(world, what, at = null) {
  if (Array.isArray(what)) { const p = what, w = world.wonders.find(q => Math.hypot(q.at[0] - p[0], q.at[1] - p[1]) < Math.max(3, q.free * .6)), f = world.reasons.find(r => Math.hypot(r.at[0] - p[0], r.at[2] - p[1]) < 3), near = wayAt(world, ...p); return w ? wonder(world, w.key) : f ? find(world, f.key) : near && near.far < near.wide / 2 ? way(world, near.key, p) : plant(world, p, null, 2) ?? (world.tables.height.at(...p) < 0 ? water(world, p) : land(world, p)) }
  if (['animal', 'built', 'thing', 'sky'].includes(what)) return null          // others know more about these
  const kind = WORDS[what], layers = () => world.grown.layers.some(l => l.name === what), line = world.lines.lines[what], own = world.over.some(p => p.lines.some(l => l.name === what)) || !kind && line?.kind === 'map', key = typeof at === 'string' ? at : null, spot = Array.isArray(at) ? [at[0], at.length > 2 ? at[2] : at[1]] : null
  // Whoever asks for a line of the page that has no words of its own here, or for no place at all, gets the answer of the page itself (systems.js): world.why('life', { of: 'flock' }), world.why('plan').
  if (line && !(own && spot) && (!kind || !key && !spot)) return world.lines.why(what, at ?? undefined)
  if (!kind && !own && !layers()) { const all = [...Object.keys(ASKED), ...new Set(world.grown.layers.map(l => l.name))], n = nearestWord(String(what), all); fail('E731', `nobody in this valley knows why there is '${what}'`, n ? `Did you mean '${n}'?` : `One can ask for ${Object.keys(ASKED).join(', ')}, for a layer such as '${world.grown.layers[0].name}', or for a line of the page such as 'life'.`) }
  if (own) return spot && laid(world, what, spot); if (!kind) return spot && plant(world, spot, what)
  if (kind === 'way') return way(world, key ?? (what === 'ring' ? 'ring' : spot && wayAt(world, ...spot)?.key), spot); if (kind === 'wonder') return wonder(world, key ?? nearestOf(world.wonders, spot)); if (kind === 'find') return find(world, key ?? nearestOf(world.reasons.map(r => ({ key: r.key, at: [r.at[0], r.at[2]] })), spot)); if (kind === 'region') return region(world, key ?? world.region(...spot))
  if (!spot) return null; return { land, water, soil, plant: (w, p) => plant(w, p) ?? bare(w, p) }[kind](world, spot)
}
const nearestOf = (list, at) => { let best = null, far = Infinity; for (const q of list) { const d = Math.hypot(q.at[0] - at[0], q.at[1] - at[1]); if (d < far) { far = d; best = q.key } } return best }
// The chain of the best reasons in words: a list of sentences.
export const chainOf = node => { const out = []; for (let n = node; n; n = n.because[0]) out.push([n.says, n.small].filter(Boolean).join(' ')); return out }
// #endregion
