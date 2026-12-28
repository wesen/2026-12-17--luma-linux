// Where a rain carrier lay down. It was the largest of them, and it has been dead for many years. Its bowl has sunk into the mud of the fen and leans to one side. The garden that it carried did not notice: the small tree in the middle has become a large one, and its roots went over the rim, until they found the ground.
// One of its legs lies between the way and the rim, so one can walk over it, up into the garden. Two others still stand as arches, and one stands alone, with a nest on its foot.
// Somebody still carries away what is left of it. And whenever the living ones come by, they stand still for a while.
// A scene like those of the finds (oddities.js). Measures in meters: the middle is the middle of the bowl, one comes from +z, and the water stands WATER above the ground of the scene.
import { part, live, clamp, mix, noise, random } from './core.js'
import { shape, Sheet, tube, turned, orb, blade, curve } from './shapes.js'
import { times } from './forms.js'
import { weld } from './forge.js'
import { blend } from './palettes.js'
import * as kit from './kit.js'
import * as voices from './voices.js'
import { plants as P } from './regions/shared.js'
import { TAU, bundle, cos, kept, mats, sin, soft, spots } from './findkit.js'

export const WATER = .8
const S = 2.2, LEAN = 21, ROLL = -6, MID = 3.75          // how much larger than the usual one, how the bowl lies, and how high its middle is
const [ca, sa, cr, sr] = [cos(LEAN), sin(LEAN), cos(ROLL), sin(ROLL)]
// From the measures of the bowl to those of the scene: rolled to the side, then leaned to the front.
export const lying = ([x, y, z]) => { const u = x * cr - y * sr, v = x * sr + y * cr; return [u, MID + v * ca - z * sa, v * sa + z * ca] }

// #region bowl
// The profile of the bowl, from below to the rim and in again. In front the rim is broken out, so one can step over it.
const HULL = [[0, -1.75], [.36, -1.73], [.7, -1.66], [1.12, -1.46], [1.5, -1.2], [1.93, -.86], [2.3, -.45], [2.55, -.14], [2.72, .15], [2.72, .28], [2.62, .33], [2.5, .2], [2.42, -.06]].map(p => p.map(v => v * S))
const gap = a => { const d = Math.abs(((a + 180) % 360 + 360) % 360 - 180 - 4); return soft(21, 9, d + 5 * (noise(a * .21 + 40, 3) - .5)) }          // 1 in the middle of the broken place
const ribs = a => 1 + .034 * Math.cos(10 * a * TAU / 360)
export const hullAt = (a, y) => { let i = 0; while (i < 7 && HULL[i + 1][1] < y) i++; const [r0, y0] = HULL[i], [r1, y1] = HULL[i + 1]; return mix(r0, r1, clamp((y - y0) / (y1 - y0 || 1))) * ribs(a) }
const hull = shape('hull', () => {
  const s = new Sheet(), n = 72; HULL.forEach(([r, y], j) => { for (let i = 0; i <= n; i++) { const a = i % n / n * 360, g = gap(a), low = S * (-.20 + .16 * noise(a * .5, 9)), Y = y > low ? mix(y, low - .02 * (HULL.length - j), g) : y, R = (Y === y ? r : mix(r, hullAt(0, low), g)) * ribs(a) * (1 + .03 * (noise(3 * sin(a) + 5, 3 * cos(a) + .5 * y) - .5)); s.vertex(lying([R * sin(a), Y, R * cos(a)]), y / 2 + 3, i / n * 9) } }); s.weave(0, HULL.length, n + 1, false); return s
})
// The garden: a round hill that fills the bowl. lawn(x, z) is its height, in the measures of the bowl. It leans to the front, so there the moss is the wettest: the second number of a corner says how wet it is, and the first one that it is the upper side (marks 'land').
export const EDGE = 2.46 * S
const lawn = (x, z) => { const r = Math.hypot(x, z) / S; return S * (mix(-.10, .44, soft(2.6, .1, r)) + .05 * (noise(x * .6 + 3, z * .6) - .5)) }
const soil = shape('soil', () => { const s = new Sheet(), n = 40, rings = 9; for (let j = 0; j <= rings; j++) for (let i = 0; i <= n; i++) { const a = i % n / n * 360, r = EDGE * (j / rings) ** .8 * (j === rings ? 1.02 : 1), x = r * sin(a), z = r * cos(a); s.vertex(lying([x, lawn(x, z) - (j === rings ? .3 : 0), z]), 1, clamp(.40 + .024 * z + .2 * (noise(.5 * x + 2, .5 * z + 6) - .5), 0, .53)) } s.weave(0, rings + 1, n + 1, false); return s })
export const onLawn = (x, z, up = 0) => lying([x, lawn(x, z) + up, z])
// #endregion

// #region legs
// Every leg has two bones, 9.7 and 18.5 meters long: from the hip to the knee, and from there to the foot. The first one lies in front, as a bridge.
const thigh = u => S * (.4 - .24 * u + .1 * u ** 9), shin = u => S * (.15 - .04 * u + .2 * Math.exp(-160 * u * u) + .05 * Math.exp(-260 * (u - .55) ** 2))
const BRIDGE = [[.2, 1.05, 4.7], [.5, .95, 7.8], [.9, .66, 11.2], [1.3, .34, 14.4]]          // the middle of the leg that lies there. One walks on its upper side
const LEGS = {
  bridge: [BRIDGE, [[1.3, .30, 14.5], [4.6, .30, 16.2], [9.6, .1, 16.4], [14.6, -.15, 14.4], [18, -.5, 12]]],
  gate: [[[4.6, 3.0, .9], [6.6, 6.2, 1.5], [8.6, 9.2, 2.2], [9.9, 10.9, 2.8]], [[9.9, 10.95, 2.8], [12.6, 9.9, 5.2], [15.2, 6.4, 8.2], [17.4, 1.4, 11.2], [17.9, -.6, 11.9]]],
  back: [[[-3.9, 4.4, -1.0], [-5.6, 7.6, -1.2], [-7.7, 10.8, -1.4], [-8.9, 12.4, -1.5]], [[-8.9, 12.5, -1.5], [-12.0, 11.6, -1.7], [-15.6, 7.4, -1.9], [-18.6, .8, -2.1], [-19.2, -.7, -2.2]]],
  stump: [[[4.2, 4.0, -2.3], [6.6, 5.2, -3.2], [8.3, 5.5, -3.8]], [[13.4, -1.2, -5.4], [13.7, 3, -5.7], [14.4, 8, -6.1], [14.8, 12.6, -6.3], [14.7, 14.4, -6.4]]],          // broken in two. Its shin stands on its head, and its foot is up there
  drowned: [[[-4.4, 2.7, 1.0], [-7.4, 2.2, 2.6], [-10.6, 1.2, 4.0], [-12.8, .75, 4.6]], [[-12.8, .75, 4.6], [-16.2, .70, 5.0], [-19.6, .55, 4.4], [-22.6, .2, 2.4], [-24.4, -.5, -.8]]],
}
const limb = ([a, b]) => { const [x, y, z] = b[0]; return weld(tube(a, u => thigh(u)).sides(11).steps(16), tube(b, u => 1.12 * shin(u)).sides(9).steps(24), [orb({ size: 1.9, squash: .82, bumps: .07, detail: 1 }), { at: [x, y - .74, z] }]) }
const splinters = (at, [dx, dy, dz], r, seed) => { const rng = random('splinter' + seed), l = Math.hypot(dx, dy, dz); return Array.from({ length: 9 }, (_, i) => { const a = 40 * i, long = rng(.5, 1.7), x = at[0] + .72 * r * cos(a), y = at[1] + .5 * r * sin(a), z = at[2] + .6 * r * sin(a); return tube([[x, y, z], [x + dx / l * long + rng(-.1, .1), y + dy / l * long + rng(-.1, .15), z + dz / l * long]], u => .13 * (1 - u) + .01).sides(3).steps(1) }) }
// Moss that hangs down from a leg: strips, the longest where the leg is highest.
const hanging = (points, n, seed, most) => { const rng = random('moss' + seed), at = curve(points); return Array.from({ length: n }, (_, i) => { const [x, y, z] = at((i + rng(.2, .8)) / n), long = Math.min(y - 1.6, most * rng(.25, 1)); if (long < .4) return null; const a = rng(TAU); return tube([[x + .1 * Math.sin(a), y, z + .1 * Math.cos(a)], [x + .14 * Math.sin(a), y - long * .55, z + .14 * Math.cos(a)], [x + .05, y - long, z]], u => .11 * (1 - u) ** .7 + .012).sides(3).steps(3) }).filter(Boolean) }
// #endregion

// #region roots
// The roots of the tree: over the garden to the rim, down on the outside of the bowl, and into the mud. Each of them has a direction of its own.
const TREE = [-.9, -1.3], ROOTS = [58, 84, 112, 141, 166, 192, 221, 247, 276, 304, 331]
const root = (a, k) => {
  const rng = random('root' + k), far = EDGE * 1.09, wob = i => 9 * Math.sin(1.7 * i + 3 * k), line = [[TREE[0] + .2 * sin(a), lawn(...TREE) + 1.05, TREE[1] + .2 * cos(a)], [TREE[0] + .75 * sin(a), lawn(...TREE) + .28, TREE[1] + .75 * cos(a)]]; for (let i = 1; i <= 4; i++) { const u = i / 4.4, x = mix(TREE[0], far * sin(a), u) + .1 * wob(i) * u * cos(a), z = mix(TREE[1], far * cos(a), u) - .1 * wob(i) * u * sin(a); line.push([x, lawn(x, z) + (i % 2 ? .02 : .20), z]) }
  for (const [y, out] of [[.34, .02], [.12, .12], [-.35, .10], [-.8, .10], [-1.2, .12]]) { const b = a + wob(5 - 3 * y) * .7, r = hullAt(b, Math.min(.15, y) * S) + out + (y > .3 ? -.25 : 0); line.push([r * sin(b), y * S, r * cos(b)]) }
  const ways = line.map(lying), [x, , z] = ways.at(-1), l = Math.hypot(x, z) || 1; ways.push([x * 1.12, .5, z * 1.12], [x + x / l * rng(1.6, 3.4), -.4, z + z / l * rng(1.6, 3.4)]); return tube(ways, u => mix(.27, .10, u) * (1 + .25 * Math.sin(17 * u + k))).sides(6).steps(30)
}
// #endregion

// #region head
// The head lies on the mud beside the bridge, with closed eyes. Mushrooms stand in a ring around it.
const FACE = [-6.2, 8.4, 34]          // where it lies, and which way it looks
const headline = [[0, 1.45, -2.6], [0, 1.78, -1], [0, 1.58, 1.3], [0, 1.02, 3.6]], skull = u => [S * (.24 + .30 * Math.sin(Math.PI * (.1 + .75 * u))), S * (.2 + .23 * Math.sin(Math.PI * (.1 + .75 * u)))]
const face = ([x, y, z]) => [FACE[0] + x * cos(FACE[2]) + z * sin(FACE[2]), y, FACE[1] + z * cos(FACE[2]) - x * sin(FACE[2])]
const nape = [lying([-2.2, -1.2 * S, 2.4]), [-4.4, 1.9, 4.2], [-6.6, 1.35, 5.0], face([0, 1.42, -2.4])]
// A closed eye: a lid, and a line that hangs down in the middle.
const LID = [.84, 2.02, .55], lash = k => tube(Array.from({ length: 9 }, (_, i) => { const f = -76 + 19 * i, e = 12 - 38 * cos(f); return face([k * (LID[0] + .56 * cos(e) * cos(f)), LID[1] + .47 * sin(e), LID[2] + .60 * cos(e) * sin(f)]) }), u => .016 + .042 * Math.sin(Math.PI * u)).sides(4).steps(12)
// One mushroom of the ring that stands around the head.
const toad = () => weld(tube([[0, -.1, 0], [.02, .2, 0], [0, .46, .02]], u => .062 - .02 * Math.sin(Math.PI * u)).sides(6).steps(3)), toadcap = () => turned([[0, .62], [.15, .585], [.27, .48], [.305, .385], [.26, .38], [.09, .45], [.04, .46]]).sides(13).steps(7)
// #endregion

const skin = p => p.marks('mossy').tint(blend('stone', 'stain', .22)).shade('ridge').fade('foam'), bark = p => p.marks('mossy').tint('wood').shade('stain')
const RING_ = Array.from({ length: 21 }, (_, i) => { const a = 360 / 21 * i + 6 * Math.sin(3 * i), [x, , z] = face([(2.15 + .15 * Math.sin(5 * i)) * sin(a), 0, .4 + (3.75 + .2 * Math.cos(4 * i)) * cos(a)]); return [x, z, 40 * i, -.03] })
// What grows in the garden now, besides the tree. Nobody has walked here for a long time, but where one comes in, nothing is higher than a knee.
const BEDS = (() => { const rng = random('beds'), out = []; for (let i = 0; i < 400 && out.length < 64; i++) { const a = rng(360), r = EDGE * Math.sqrt(rng()) * .94, x = r * sin(a), z = r * cos(a), way = Math.abs(x - .25 * (1 - z / 5) * TREE[0]); if (Math.hypot(x - TREE[0], z - TREE[1]) < 1.5 || z > -1 && way < .75 || out.some(p => Math.hypot(p[0] - x, p[1] - z) < .72)) continue; out.push([x, z, rng(360), z > -1 && way < 2 ? 0 : rng.pick([0, 1, 1, 2, 2, 3])]) } return out })(), bed = k => spots(...BEDS.filter(b => b[3] === k).map(([x, z, turn]) => [...onLawn(x, z, -.03), turn]))
// How high one stands on the bridge, and where it ends.
export const bridgeTop = BRIDGE.map(([x, y, z], i) => [x, y + .93 * thigh(i / 3), z])
export const lastcarrier = {
  home: 'fen', most: 9800, wide: 3, guest: [2.6, 17.4, 196], water: WATER, spot: [...onLawn(1, 1).map((v, i) => i === 1 ? v + .5 : v), 3.4],
  land: (x, z) => 1.25 * soft(11.5, 17.5, z + .8 * Math.sin(.4 * x)) + .98 * soft(5.4, 2.8, Math.hypot(x - FACE[0], z - FACE[1])) - .15 * soft(9, 2, Math.hypot(x, z)) + .10 * noise(.5 * x + 9, .5 * z),
  // In the world, the head needs a bank of its own to lie on.
  hills: [{ at: [FACE[0], FACE[1]], r: 2.9, soft: 2.6, lift: 1.0 }],
  // Over the leg, through the gap, and up through the garden. Beside the tree there is room on both sides.
  decks: [...bridgeTop.slice(1).map((b, i) => [b, bridgeTop[i], 1.15]).reverse(), [bridgeTop[0], onLawn(.1, 4.7, .04), 1.5], ...[-4.4, -3.3, -2.2, -1.1, 0, 1.1, 2.2, 3.3, 4.4].flatMap(x => { const most = Math.sqrt(EDGE * EDGE - x * x) - .35, n = 6; return Array.from({ length: n }, (_, k) => [onLawn(x, most - 2 * most * k / n, .04), onLawn(x, most - 2 * most * (k + 1) / n, .04), 1.2]) })],
  solid: [[...((p) => [p[0], p[2]])(onLawn(...TREE)), .75, 13], [FACE[0], FACE[1], 1.2, 2.6], [...((p) => [p[0], p[2]])(face([0, 0, 2])), .8, 2.1], [13.4, -5.4, .7, 15]],          // the last number: how high it is, for the feet, and for whoever flies over it
  still: ({ on, rng }) => {
    const tree = onLawn(...TREE), nest = [14.7, 14.2, -6.4]
    return part('lastcarrier')
      .emit(skin(part('hull')).shape(hull), spots([0, 0, 0])).emit(part('soil').marks('land').tint('lawn').shade('under').fade('stone').shape(soil), spots([0, 0, 0]))
      .emit(skin(part('limbs')).shape(weld(...Object.values(LEGS).map(limb), ...splinters([8.3, 5.5, -3.8], [1.7, .4, -.6], .9, 1), ...splinters([13.5, .6, -5.5], [-.5, 1, .4], .8, 2))), spots([0, 0, 0]))
      .emit(skin(part('sole')).shape(turned([[0, -.22], [.62, -.2], [.72, -.08], [.4, .12], [.16, .6], [0, .62]].map(p => p.map(v => 1.05 * S * v))).ridges(5, .26).sides(25)), spots([14.7, 14.3, -6.4])).emit(skin(part('neck')).shape(weld(tube(nape, u => S * (.40 - .12 * u)).sides(10).steps(14), tube(headline.map(face), skull).sides(14).steps(18))), spots([0, 0, 0]))
      // The lids are closed. A dark line is all that one sees of the eyes.
      .emit(skin(part('lid')).shape(orb({ size: 1.02, squash: .84, detail: 2 })), spots(...[1, -1].map(k => { const [x, y, z] = face([k * LID[0], LID[1], LID[2]]); return [x, y - .43, z] }))).emit(part('slit').tint('ink').shade('ink').tone('black').shape(weld(lash(1), lash(-1))), spots([0, 0, 0]))
      .emit(part('feeler').marks('skin').tint('petal').shade('stain').fade('flower').shape(weld(...[1, -1].map(k => tube([face([.32 * k, 1.0, 3.4]), face([.9 * k, 1.25, 4.4]), face([1.7 * k, .95, 5.6]), face([1.3 * k, .70, 7])], u => .085 - .055 * u).sides(5).steps(10)))), spots([0, 0, 0]))
      .emit(bark(part('roots')).shape(bundle(...ROOTS.map(root))), spots([0, 0, 0])).emit(kit.umbrella({ height: 9.5, clouds: 7 }), spots([tree[0], tree[1] - .2, tree[2], 40]))
      .emit(part('moss').marks('leaf').tint('moss').shade('under').sway(.4).shape(bundle(...hanging([...LEGS.gate[0].slice(1), ...LEGS.gate[1].slice(1, -1)], 26, 1, 4.6), ...hanging([...LEGS.back[0].slice(1), ...LEGS.back[1].slice(1, -1)], 24, 2, 5.4), ...hanging(LEGS.stump[1].slice(2), 5, 3, 2.2))), spots([0, 0, 0]))
      // Shelves of fungus on whatever stands upright, and small mushrooms where the wood is wet.
      .emit(part('shelf').marks('cap').tint('flower').shade('stain').fade('petal').shape(turned([[.04, -.09], [.3, -.02], [.36, .03], [.3, .09], [.12, .12], [0, .12]]).rough(.08, .2).sides(9).steps(6)).size(({ i }) => [1.9, 1.3, 1.6, 1.1, 2.3, 1.5, 1.2, 2, 1.4][i % 9]), spots(...Array.from({ length: 9 }, (_, i) => { const u = i / 9, a = 70 * i + 20, [x, y, z] = curve(LEGS.stump[1])(.2 + .62 * u); return [x + .42 * sin(a), y, z + .42 * cos(a), a] }), ...Array.from({ length: 6 }, (_, i) => { const a = 118 + 13 * i, y = S * (-.5 - .1 * (i % 3)), r = hullAt(a, y) + .1; return [...lying([r * sin(a), y, r * cos(a)]), a] })))
      .emit(part('nest').marks('leaf').tint('straw').shade('stain').shape(turned([[.9, 0], [1.3, .3], [1.15, .55], [.8, .3], [0, .2]]).rough(.3, .12).sides(16).steps(7)), spots([nest[0], nest[1] + 1.2, nest[2]]))
      .emit(kit.fiddlehead({ height: 1.5 }), spots(...[[3.6, .6], [2.8, -3.4], [-3.9, 2], [-4.2, -2], [.8, -4.4]].map(([x, z]) => onLawn(x, z)))).emit(kit.spray({ size: 1.9 }), spots(...[[-2.7, 3.4], [4.3, -1.7], [-2.4, -4.1], [4.0, 2.7], [-4.7, .4], [2.4, 1.9]].map(([x, z], i) => [...onLawn(x, z), 70 * i])))
      .emit(part('toad').marks('bark').tint('foam').shade('haze').shape(toad()).size(({ i }) => .8 + .75 * noise(i * 1.7, 4)).emit(part('toadcap').marks('cap').tint('petal').shade('flower').fade('light').shape(toadcap()), spots([0, 0, 0])), on(...RING_)).emit(P.toadring, on([4.4, 15.6, 40, 0], [-1.6, 15.4, 200, 0])).emit(kit.lampflower({ height: 2.2 }), on([2.9, 13.8, 30, -.1], [-1.4, 12.6, 200, -.2]))
  },
  floor: ({ high, seed, way }) => mats([{ line: [[1.3, 14.2], [1.8, 16.4], [2.6, 19]], wide: 1.1, tint: way }, { at: [FACE[0] + .4, FACE[1] + .6], radius: 3.6, tint: 'moss', worn: .1 }], high, seed),
  // Those who clear away go over the leg that lies in the water, one behind the other, each with a crumb, and without one they come back on its other side.
  moves: () => {
    const at = curve([[-22.2, .75, 2.8], ...LEGS.drowned[1].slice(0, 3).reverse().map(([x, y, z]) => [x, y + .42, z]), ...LEGS.drowned[0].slice(1, 3).reverse().map(([x, y, z], i) => [x, y + .62 + .12 * i, z]), [-5.6, 3.3, 1.7]]), n = 46, small = kept('carry 1', () => weld([turned([[0, -.17], [.062, -.13], [.08, -.05], [.074, .04], [.05, .1], [0, .13]]).sides(6).steps(4), { tilt: 90, size: 1.5, at: [0, .09, 0] }])), crumb = kept('carry 2', () => orb({ size: .2, bumps: .3, detail: 0 }))
    const walk = ({ i, t }) => { const back = i % 2, u = ((i / n + (back ? -1 : 1) * t * .0085) % 1 + 1) % 1, [x, y, z] = at(back ? u : 1 - u); return [x + (back ? .16 : -.16), y + .015 * Math.abs(Math.sin(9 * t + i)), z + (back ? .10 : -.10)] }, heads = ({ i, t }) => { const back = i % 2, u = ((i / n + (back ? -1 : 1) * t * .0085) % 1 + 1) % 1, a = at(clamp((back ? u : 1 - u) + .01)), b = at(clamp((back ? u : 1 - u) - .01)); return Math.atan2(a[0] - b[0], a[2] - b[2]) * 360 / TAU + 180 }
    return part('line').emit(part('clearer').tint('ink').shade('ink').tone('strokes').shape(small).follow(live(walk)).turn(live(heads)).emit(part('crumb').marks('stone').tint('straw').shade('stain').shape(crumb).size(({ up }) => up?.i % 2 ? .001 : 1), spots([0, .25, .02])), times(n))
  },
  // At night the ring around the head gives a little light, from below the caps.
  lives: ({ hour, high }) => part('garden').emit(part('gills').tint('light').shade('sun').fade('light').shape(turned([[.255, .384], [.09, .44], [.045, .45]]).sides(13).steps(2)).size(({ i }) => .8 + .75 * noise(i * 1.7, 4)).glow(live(() => { const h = hour(); return h === null ? .1 : .95 * Math.max(soft(18.8, 20.3, h), soft(6, 4.6, h)) })), spots(...RING_.map(([x, z, turn, up]) => [x, high(x, z) + up, z, turn]))).emit(P.fernlet, bed(1)).emit(P.pale, bed(0)).emit(P.blooms, bed(2)).emit(kit.lampflower({ height: 1.7 }), bed(3)).emit(P.fernlow, spots([...face([.1, 2.34, -1.1]), 0], [...face([-.25, 2.28, .3]), 120], [...face([.12, 2.0, 1.6]), 220])),
  around: [[P.reedhigh, { from: 8.5, to: 21, apart: 1.1, dense: ({ z, patch }) => z < 0 ? .75 * patch(6) : 0, size: [.8, 1.25] }], [P.broadleafs, { from: 6.5, to: 17, apart: 1.7, dense: ({ x, z, patch }) => z > 9.5 && Math.abs(x + 2) > 7 ? .7 * patch(4, 1) : 0, size: [.7, 1.2] }], [P.fernlet, { from: 9, to: 18, apart: .9, dense: ({ z }) => z > 12.5 ? .7 : 0, size: [.8, 1.2] }]], open: [150],
  heard: [[voices.drip({ every: 2.3, large: 6 }).far(30), {}, [2, 1, 5.4]], [voices.airs({ tone: 98 }).far(40), {}, [9.3, 9, 6.2]]], wisps: [{ midges: [5.5, 2.2, 9], size: 1.2 }, { specks: [-.5, 7, -.5], size: 2.4, tint: 'light' }, { glint: [-5.7, 1.5, 8.8], size: .7, tint: 'mint' }],
  views: { portrait: { from: [-11.5, 3.1, 21.5], look: [.6, 4.4, 0], lens: 52, guest: [1.0, 11.4, 200] }, close: { from: [1.6, 4.4, 9.8], look: [-1, 4.3, -1], lens: 58 }, far: { from: [20, 3, 44], look: [0, 5, 0], lens: 34 } },
}

// #region layDown
// Where did it lie down? In still water that is as deep as it needs (WATER, more or less), with nothing of ours within the reach of its legs, and with its front to the nearest dry point of a way, as far away as its bridge is long. The living ones wade by, but not over it.
// height(x, z): meters above the sea. ways: [{ kind, points }]. round: the way of the living ones, as points [x, z]. The answer has the form of a hiding place (secrets.js), so land, floors, plants and the scene read it like one. On an island without such water it is an empty list.
export const REACH = 15.4
export function layDown({ height, region, ways, wonders = [], finds = [], round = [], seed = 1, home = 'fen', middle = [0, 0], radius = 58 }) {
  const points = ways.flatMap(w => w.points.map(p => Array.isArray(p) ? [p[0], p.at(-1)] : [p.x, p.z])).filter(p => Math.hypot(p[0] - middle[0], p[1] - middle[1]) < radius + 34), dry = points.filter(([x, z]) => height(x, z) > .05), rng = random('laydown' + seed), good = []
  const line = round.flatMap(([a, b], i) => { const [c, d] = round[(i + 1) % round.length], n = Math.ceil(Math.hypot(c - a, d - b) / 2); return Array.from({ length: n }, (_, k) => [a + (c - a) * k / n, b + (d - b) * k / n]) }), least = (list, x, z) => { let d = 1e6; for (const p of list) { const q = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (q < d) d = q } return Math.sqrt(d) }
  for (let j = -radius; j <= radius; j += 2.5) for (let i = -radius; i <= radius; i += 2.5) {
    const x = middle[0] + i + rng(-1, 1), z = middle[1] + j + rng(-1, 1), y = height(x, z); if (Math.hypot(i, j) > radius || y > -.35 || y < -1.5 || least(points, x, z) < 13.4) continue; const by = line.length ? least(line, x, z) : 15; if (by < 12.5) continue
    if (wonders.some(w => Math.hypot(w.at[0] - x, w.at[1] - z) < Math.max(w.free ?? 0, w.room ?? 0, 5) + 13) || finds.some(q => Math.hypot(q.at[0] - x, q.at[1] - z) < (q.room ?? 4) + 6.5)) continue
    let front = null, off = 1.6; for (const [a, b] of dry) { const d = Math.abs(Math.hypot(a - x, b - z) - REACH); if (d < off) { off = d; front = [a, b] } } if (!front) continue
    // The water around it: how deep is it, and how even? Behind it, the legs want open water, too.
    const to = Math.atan2(front[0] - x, front[1] - z); let price = 1.2 * off + 1.5 * Math.abs(y + WATER) + .1 * Math.max(0, by - 20); if (line.length) { let a = 0, d = 1e9; for (const p of line) { const q = Math.hypot(p[0] - x, p[1] - z); if (q < d) { d = q; a = Math.atan2(p[0] - x, p[1] - z) } } price += 8 * Math.max(0, Math.cos(a - to) + .9) } for (let k = 0; k < 24; k++) { const a = k * .7, r = [4, 8, 13][k % 3], h = height(x + r * Math.sin(a), z + r * Math.cos(a)); if (r > 8 && Math.cos(a - to) > .7) continue; price += h > -.1 ? r < 9 ? 2.2 : 1.1 : .25 * Math.max(0, -1.7 - h) } good.push({ x, z, front, to, price })
  }
  // The cheapest one that lies in this region with all its legs.
  const best = good.sort((p, q) => p.price - q.price).slice(0, 60).find(({ x, z, price }) => price < 14 && [0, 1, 2, 3, 4, 5].every(k => region(x + 9 * Math.sin(k), z + 9 * Math.cos(k)) === home))
  return best ? [{ key: 'lastcarrier', at: [best.x, best.z], turn: best.to * 360 / TAU, room: 12.6, level: 8.5, lift: -WATER - height(best.x, best.z), region: home, seed, front: best.front, price: best.price }] : []
}
// #endregion

// For the journal, and for whoever asks why it lies here.
export const LAST = { key: 'lastcarrier', title: 'Where a Carrier Lay Down', says: 'The largest of the rain carriers lies in the shallow water, with closed eyes. The garden on its back has put its roots around it, and over one of its legs one can walk up there.', why: 'All of them wade through this water on their round, as they always did. This one was the oldest. Whoever comes by still stops behind it.' }
