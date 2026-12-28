// Secrets: places that nobody sees from any way, and that call nobody. There is only a small hint, and one has to be nearer than twelve meters to notice it. Whoever has found one looks at everything else in another way from then on.
// This file says what they are, where they lie in a land, what lies in them, and what a view has to know of them. Their scenes stand in hideouts.js, dens.js and lairs.js, and are made and placed like those of the finds (found.js).
import { asks, fail, reader, kindOf, random, hash } from './core.js'
import { SCENES } from './found.js'
import { TREE } from './hideouts.js'
import { PAIRS } from './lairs.js'
import { TAU, sin, cos } from './findkit.js'

// #region secrets
// title and says are for the journal: what one sees there, in one sentence. hint: what one can notice from outside, for whoever writes about it, and never for the reader.
// in: another secret in whose scene it lies. gives: one of the four things of gifts.js, which lies there. regions: the first one suits it best. room: how much it needs around its middle, in meters, and level: how much of that has to be level ground.
// way: how far away the next trodden way may be, from and to, in meters. apart: how far away from all other secrets, where it may be nearer than usual. minds: how much it minds lying in the second region and not in the first one, from 0 to 1. why: the reason that it is here, from the facts of the spot (reasons.js).
export const secrets = {
  hollow: { title: 'The Room in the Tree', says: 'A stair goes up inside the oldest tree, to a room with a bed, a cabinet full of small things, and a window from which one sees everybody who passes.', hint: 'Light in a crack of the bark, and small prints that go around the trunk.', chapter: 9, regions: ['forest'], room: 6.4, level: 6, way: [11.5, 17],
    why: ({ way }) => `The heart of an old tree rots away, and the tree goes on growing around it. So there was room, and a window from which one sees the way${way ? `, ${way} meters from here` : ''}.` },
  crown: { title: 'Above the Leaves', says: 'Where the oldest tree is broken off hang a hammock and a flag, and the crowns of the forest lie below like a second land.', hint: 'Above the room in the tree it is bright, and a round board hangs there on ropes.', chapter: 10, in: 'hollow', gives: 'leaf',
    why: () => 'This tree was the highest, so the lightning has hit it. What is left of it still looks over all others.' },
  curtain: { title: 'Behind the Moss', says: 'In a cave behind a curtain of moss, hundreds of small lights come out as soon as nobody moves, and go out at the first step.', hint: 'Of five curtains one moves, although there is no wind.', chapter: 16, regions: ['forest', 'throat'], room: 7.2, level: 6.6, way: [15, 46], gives: 'stone',
    why: () => 'Water runs down the rock and keeps the moss alive. What lives behind it goes out when something moves, because whatever moves in there is hungry.' },
  market: { title: 'The Night Market', says: 'In a wide stump they sell lights, seeds, scarves, used stones and soup, and when the sky gets pale, they are gone.', hint: 'By day a stump with rolled cloth in it. After dark, small fungi light up around a crack.', chapter: 24, regions: ['forest', 'fen'], room: 7, level: 6.4, way: [15, 48], gives: 'seed',
    why: ({ way }) => `They sell what daylight would spoil. And who looks into a stump that stands ${way ? `${way} meters` : 'far'} off the way?` },
  keel: { title: 'Letters in Bottles', says: 'Below a boat that lies upside down somebody has a hammock, a table, and two shelves of bottles with a letter in each.', hint: 'Light behind a missing plank, and somebody snores.', chapter: 25, regions: ['landing', 'sands'], room: 6.6, level: 6, way: [14, 50], gives: 'whistle',
    why: () => 'Everything that floats comes ashore here, bottles as well as boats. Somebody has begun to answer, and has moved in below one of the boats.' },
  boiler: { title: 'Six Small Carts', says: 'In an old boiler lie six very small carts in nests of wire and sleep, and a lamp on a long neck looks after them.', hint: 'Now and then somebody knocks from inside, and the light behind the hatch is red.', chapter: 15, regions: ['yard'], room: 6, level: 5.4, way: [14, 46],
    why: () => 'So much iron stays warm until morning, and carts as small as these must not get cold.' },
  upside: { title: 'Tea on the Ceiling', says: 'In a rock somebody lives on the ceiling, with a carpet, a stove and a cat, and pours the tea upwards.', hint: 'The mat lies above the door, and the boots on it stand on their heads.', chapter: 14, regions: ['throat', 'terraces', 'whorl'], room: 6, level: 5.4, way: [14, 46],
    why: () => 'So much of the drift has gathered in this rock that one falls upwards in it. Somebody has furnished it for that.' },
  rising: { title: 'While It Breathes', says: 'When the breath comes, eight stones and a flat one rise from the ground, and below the flat one stands a very small shell and breathes, too.', hint: 'A thin line of light around a flat stone.', chapter: 26, regions: ['moor', 'sands'], room: 6.4, level: 6, way: [16, 60],
    why: ({ delay }) => `The shell also breathes out below the ground. Here it comes up${delay ? `, ${delay} seconds later,` : ''} and lifts whatever nobody holds.` },
  model: { title: 'The Island on the Table', says: 'Below a stump the small ones with the lanterns have thirteen beds and a table. On it lies the whole island, with a light that goes where one goes.', hint: 'A small door made of slats between two roots, and beside it two pairs of very small boots.', chapter: 27, regions: ['forest'], room: 6.9, level: 6.3, way: [12, 56], apart: 22,
    why: () => 'Every night they go out, one behind the other. Somebody has to stay at home who knows where everybody is.' },
  later: { title: 'Ten Seconds Later', says: 'In a clearing with fine dust somebody walks where one has walked oneself, ten seconds later. Whoever waits in his own prints is given a flower.', hint: 'Two rows of prints lie side by side, and the second one has three toes.', chapter: 15, regions: ['forest', 'yard', 'moor'], room: 6.2, level: 5.8, way: [10.5, 56], apart: 22, minds: .7,
    why: ({ way }) => `Whoever lives here is as curious as he is shy. ${way ? `The way is ${way} meters from here, near enough to hear somebody, and` : 'It is so quiet that he hears everybody, and'} ten seconds are enough to hide.` },
  seen: { title: 'The Drawing in Nine Pieces', says: 'On nine dead trunks there are strokes of chalk. Seen from a single stone, they join to one drawing, and it says what the shell is.', hint: 'Strokes that end where a trunk ends, and a flat stone with two hollows for the feet.', chapter: 17, regions: ['forest', 'terraces', 'moor'], room: 6.8, level: 6.3, way: [12, 56], apart: 22, minds: .45,
    why: () => 'Somebody has understood what the shell is. He did not want to keep it to himself, and he did not want to say it aloud.' },
  burrow: { title: 'Windows into the Ground', says: 'A house lies below a dune, and behind its five round windows is the ground itself, with everybody who lives in it.', hint: 'A chimney with a weathercock looks out of the sand.', chapter: 3, regions: ['sands', 'moor'], room: 7.7, level: 6.8, way: [15, 60], apart: 28,
    why: ({ drift }) => `Every summer the dune has grown ${drift ? 'by what the breath brings with it' : 'by as much as a hand'}. When the windows were below the sand, somebody stayed, and began to look out all the same.` },
  wings: { title: 'Eleven Pairs of Wings', says: 'In a leaf that has rolled itself up somebody sews wings. Eleven pairs hang on a line, and each has carried him farther than the one before.', hint: 'Small flags stand in the grass in one line, beyond the end of a log.', chapter: 13, regions: ['forest', 'terraces'], room: 6.6, level: 6.2, way: [11, 56], apart: 22, minds: .6,
    why: () => `He has tried ${PAIRS.tries} pairs so far, and ${PAIRS.length - 1} times the new one was better than the last. He does not want to be watched the other times.` },
  school: { title: 'A School for Lights', says: 'In half a boat behind the reeds a large light blinks a word, and thirty small ones repeat it. One of them is always too late, and one is asleep.', hint: 'Behind the reeds something blinks, first one light and then thirty at once.', chapter: 15, regions: ['fen', 'landing', 'moor'], room: 6.5, level: 6, way: [13, 60], apart: 28,
    why: ({ way }) => `The lights of the fen have to learn somewhere when to shine. ${way ? `Here, ${way} meters off the way,` : 'Here'} nobody laughs at whoever is too late.` },
  sounds: { title: 'The Cellar of Sounds', says: 'In a cellar stand twelve jars, each with one sound of the island, in the order of the way around it. Whoever stands in front of one hears it.', hint: 'A horn of metal looks out of a gable in the grass, and below the ground something sounds like the sea.', chapter: 24, regions: ['terraces', 'throat', 'whorl', 'moor'], room: 7.4, level: 6.4, way: [13, 56], apart: 28,
    why: () => 'Thick walls and a roof of grass keep every noise out. Whoever collects sounds needs a place that has none of its own.' },
  ninth: { title: 'One of Nine Stones', says: 'Nine stones stand in a ring with a gap. One of them is warm, and whoever waits beside it sees it open its eyes, get up, and walk over to the gap.', hint: 'Lichen grows on eight stones, and flowers on the ninth, with small moths above them.', chapter: 11, regions: ['moor', 'sands', 'landing'], room: 6.6, level: 6, way: [13, 60], apart: 28,
    why: () => 'Whoever looks like a stone is left alone, and best of all among other stones. So it has looked for eight that suited it.' },
}
export const secretKeys = Object.keys(secrets)
// #endregion

// ---------------------------------------------------------------- where they lie

// #region placeSecrets
const asked = v => typeof v === 'function' && kindOf(v) === 'function' && v.length > 1 ? v : reader(v), pointsOf = w => (w.points ?? w).map(p => Array.isArray(p) ? [p[0], p.at(-1)] : [p.x, p.z])
// What a rule for places has to ask a land. nearest(which, x, z, far): the nearest point of a trodden way (0), of any other one (1), or of a stream (2), not farther away than far. uneven(x, z, r): meters up for every meter, within r meters, and Infinity where it is wet. inView(x, z, r): does it lie where one is meant to look?
// ways: lists of points, with kind (trodden, trail, hidden, ride). streams: [{ points: [[x, y, z]], wide }]. views: [x, z, x, z], from where to where.
export const surroundings = ({ height, wet = 0, streams = [], ways = [], views = [], reach = 204, sea = 0 }) => {
  const f = asked(height), damp = asked(wet), CELL = 8, n = Math.ceil(2 * reach / CELL) + 2, cells = [new Map(), new Map(), new Map()], put = (which, p) => { const k = Math.floor((p[0] + reach) / CELL) * n + Math.floor((p[1] + reach) / CELL); cells[which].has(k) ? cells[which].get(k).push(p) : cells[which].set(k, [p]) }
  for (const w of ways) { const list = pointsOf(w), which = ['trail', 'hidden', 'ride'].includes(w.kind) ? 1 : 0; for (let i = 0; i < list.length; i += 2) put(which, list[i]) }
  for (const { points, wide = 1 } of streams) { const list = pointsOf(points); for (let i = 1; i < list.length; i++) { const [a, b] = [list[i - 1], list[i]], m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5) || 1; for (let k = 0; k <= m; k++) put(2, [a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m, wide / 2]) } }
  const nearest = (which, x, z, far) => { let best = null, least = far * far; const a = Math.floor((x + reach) / CELL), b = Math.floor((z + reach) / CELL), r = Math.ceil(far / CELL); for (let i = a - r; i <= a + r; i++) for (let j = b - r; j <= b + r; j++) for (const p of cells[which].get(i * n + j) ?? []) { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < least) { least = d; best = p } } return best && { at: best, far: Math.sqrt(least) } }
  const uneven = (x, z, r) => { const y = f(x, z); let most = 0; for (let k = 0; k < 20; k++) { const a = k / 20 * TAU, q = k % 2 ? r : r * .55, X = x + q * Math.sin(a), Z = z + q * Math.cos(a), h = f(X, Z); if (h < sea + .45 || damp(X, Z) > .5) return Infinity; most = Math.max(most, Math.abs(h - y) / q) } return most }
  const inView = (x, z, r) => views.some(([a, b, c, d]) => { const l = Math.hypot(c - a, d - b) || 1, u = (c - a) / l, w = (d - b) / l, t = (x - a) * u + (z - b) * w; return t > -4 && t < Math.min(l, 60) && Math.abs((x - a) * w - (z - b) * u) < r + 1 + .12 * t })
  return { high: f, nearest, uneven, inView }
}
// placeSecrets({ seed, height, region, wet, streams, ways, finds, wonders, fixed, views }) gives [{ key, at: [x, z], turn, room, level, region, seed, front }].
// streams: [{ points: [[x, y, z]], wide }], and no room has one in it. ways: lists of points, with kind (trodden, trail, hidden, ride). truth: what the shell is, for the one who has written it down (past.truth and the sign of whoever has understood it). fixed: [x, z, radius], what stands there already. views: [x, z, x, z], from where to where one is meant to look. The same seed gives the same places.
// Everybody lies with its door away from the nearest way, so that one passes behind it. Whoever has found no place is in left.
export const placeSecrets = asks('placeSecrets', { seed: 1, height: null, region: null, wet: 0, streams: [], ways: [], finds: [], wonders: [], fixed: [], views: [], reach: 204, sea: 0, apart: 34, only: null, truth: null }, ({ seed, height, region, wet, streams, ways, finds, wonders, fixed, views, reach, sea, apart, only, truth }) => {
  if (height === null || typeof region !== 'function') fail('E620', 'placeSecrets() needs a land: height and region', 'For example placeSecrets({ seed: 7, height: (x, z) => 2, region: () => \'forest\' }).')
  const { high: f, nearest, uneven, inView } = surroundings({ height, wet, streams, ways, views, reach, sea }), spots = {}, rng = random('secrets ' + seed)
  for (let i = -Math.floor(reach / 5); i <= reach / 5; i++) for (let j = -Math.floor(reach / 5); j <= reach / 5; j++) { const x = (i + rng(-.45, .45)) * 5, z = (j + rng(-.45, .45)) * 5, luck = rng(), key = region(x, z); if (key && f(x, z) > sea + .5) (spots[key] ??= []).push({ x, z, luck }) }
  const out = [], left = []
  for (const key of secretKeys) {
    const d = secrets[key]; if (d.in || only && !only.includes(key)) continue; let best = null, most = 0
    d.regions.forEach((name, k) => { for (const { x, z, luck } of spots[name] ?? []) {
      let score = Math.max(.05, 1 - (d.minds ?? .3) * k) * (.6 + .4 * luck); if (score <= most) continue; const way = nearest(0, x, z, d.way[1]); if (!way || way.far < d.way[0] || nearest(1, x, z, d.room + 3.5)) continue; const brook = nearest(2, x, z, d.room + 5); if (brook && brook.far - brook.at[2] < d.room + 1) continue
      score *= 1 - .35 * (way.far - d.way[0]) / (d.way[1] - d.way[0]); if (score <= most) continue
      if (out.some(o => Math.hypot(o.at[0] - x, o.at[1] - z) < (d.apart ?? apart)) || finds.some(o => Math.hypot(o.at[0] - x, o.at[1] - z) < o.room + d.room + 7) || wonders.some(o => { const [a, b] = o.at ?? o; return Math.hypot(a - x, b - z) < Math.max(o.free ?? 0, o.room ?? 0, 8) + d.room + 4 }) || fixed.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + d.room) || inView(x, z, d.room)) continue
      const slope = uneven(x, z, d.room); score *= 1 - slope / .42; if (score <= most) continue
      // Its front looks away from the way, a little to the left or to the right, wherever one can get there best.
      const away = Math.atan2(x - way.at[0], z - way.at[1]); let turn = null, worst = .62; for (const t of key === 'hollow' ? [0, .2, -.2] : [0, .5, -.5, 1, -1]) { const a = away + t, y = f(x, z); let steep = 0; for (const q of [d.room + 2, d.room + 5, d.room + 8]) { const h = f(x + q * Math.sin(a), z + q * Math.cos(a)); steep = Math.max(steep, h < sea + .2 ? 9 : Math.abs(h - y) / q) } if (steep < worst - .04) { worst = steep; turn = a } }
      if (turn === null) continue; most = score; best = { x, z, turn, name }
    } })
    if (!best) { left.push(key); continue } const { x, z, turn, name } = best, l = d.room + 4; out.push({ key, at: [x, z], turn: turn * 360 / TAU, room: d.room, level: d.level, region: name, seed: hash(`${seed} ${key}`) % 1000, front: [x + l * Math.sin(turn), z + l * Math.cos(turn)], ...key === 'seen' && truth && { trace: { ...truth } } })
  }
  return Object.assign(out, { left })
})
// #endregion

// ---------------------------------------------------------------- what a view has to know

// #region secretsOf
// A point of a scene, [x, y, z], as a point in the world. y counts from the ground in its middle.
const into = ({ at: [X, Z], turn }, y0) => ([x, y, z]) => { const s = sin(turn), c = cos(turn); return [X + x * c + z * s, y0 + y, Z + z * c - x * s] }
// What the game view asks for (gifts.js): [{ key, title, says, at: [x, y, z], room, gift, thing: [x, y, z, turn], low }]. Whoever comes nearer to at than room has found it. thing is the place of what lies there, and low says where one has to stoop: [x, y, z, radius, height].
export const secretsOf = world => secretKeys.flatMap(key => {
  const d = secrets[key], p = world.hideouts.find(q => q.key === (d.in ?? key)); if (!p) return []
  const s = SCENES[p.key], to = into(p, world.tables.height.at(...p.at)), [x, y, z, near] = key === 'crown' ? CROWN.spot : s.spot, gift = key === 'crown' ? CROWN.gift : s.gift
  return [{ key, title: d.title, says: d.says, region: p.region, at: to([x, y, z]), room: near, ...d.gives && { gift: d.gives, thing: [...to(gift), p.turn + (gift[3] ?? 0)] }, low: key === 'crown' ? [] : (s.low ?? []).map(([x, y, z, r, high]) => [...to([x, y, z]), r, high]) }]
})
const CROWN = { spot: [0, TREE.top + 1, 0, 4], gift: [-.5, TREE.top + .06, .9, 214] }
// How much room is there above the feet at [x, y, z]? Infinity under the sky.
export const headroom = (world, x, y, z) => { let least = Infinity; for (const { low } of world.secrets) for (const [a, b, c, r, high] of low) if (Math.abs(b - y) < 1 && Math.hypot(a - x, c - z) < r) least = Math.min(least, high); return least }
// #endregion
