// The night island: a hill in still water, an old tree, six strayed lights and six dark lamps. All of it is built before the first picture,
// because growing the land while somebody walks costs single steps of up to 100 ms.
import { part, points, scatter, over, tip, live, mound, hills, place, orb, kit, flora } from '../lib/reverie.js'

export const EYES = 1.65                                      // height of the eyes, in meters: the library's traveler is as tall as a person
export const START = { x: 2.2, z: 10.8, turn: .3 }
const WATER = 0, SHORE = .16, TREE = [-3, -4.5]
export const LIGHTS = [[2.2, 6.4, 1.3], [-5.2, 7.4, 1.1], [9, .6, 1.5], [4.6, -8, 1.3], [-10, -2.2, 1.4], [3.2, -1.2, 1.7]]        // x, z, and height above the ground
const POSTS = [[-1.4, 5.4, 20], [6.4, 4.4, -60], [8.6, -4.6, -110], [.6, -10, 170], [-8.8, -7.4, 120], [-8.2, 3.2, 70]]                    // x, z, and which way the lamp leans

export const land = mound({ height: 2.1, radius: 14 }).plus(mound({ height: .6, radius: 5, at: TREE })).plus(hills({ size: 7, height: .35, layers: 3, seed: 3 })).minus(.95)
const high = land.at, some = (low, high) => ({ rng }) => rng(low, high)
const dry = (x, z) => high(x, z) > WATER + SHORE
const open = ({ at }) => dry(at.x, at.z) && Math.hypot(at.x - START.x, at.z - START.z) > 1.6 && Math.hypot(at.x - TREE[0], at.z - TREE[1]) > 2.4 && POSTS.every(([x, z]) => Math.hypot(at.x - x, at.z - z) > .7)
const roomy = c => open(c) && POSTS.every(([x, z]) => Math.hypot(c.at.x - x, c.at.z - z) > 1.9)          // large plants do not hide a lamp
const edge = ({ at }) => { const y = high(at.x, at.z); return y > -.35 && y < .12 }

/** Whoever walks stays on dry land and outside of the trunk and the posts, and slides along them. */
export const ground = {
  floorY: high,
  constrain(x, z) {
    for (const [px, pz, r] of [[...TREE, 1.9], ...POSTS.map(([a, b]) => [a, b, .35])]) { const d = Math.hypot(x - px, z - pz); if (d < r) { const k = r / (d || 1); x = px + (x - px) * k; z = pz + (z - pz) * k } }
    for (let i = 0; i < 60 && !dry(x, z); i++) { const a = high(x + .05, z) - high(x - .05, z), b = high(x, z + .05) - high(x, z - .05), l = Math.hypot(a, b) || 1; x += .05 * a / l; z += .05 * b / l }
    return [x, z]
  },
}

/** Whether the trunk does not stand between two points. */
export function sees([x, , z], [a, , b]) {
  const dx = a - x, dz = b - z, t = Math.max(0, Math.min(1, ((TREE[0] - x) * dx + (TREE[1] - z) * dz) / (dx * dx + dz * dz || 1)))
  return Math.hypot(x + t * dx - TREE[0], z + t * dz - TREE[1]) > 1.3
}
/** The part and the place. told() is asked at every picture: { glow(i), at(i) } of a light, { lit(i), seen(i) } of a lamp, and awake. */
export function island(told, look) {
  const zero = high(0, 0)                                     // follow() is measured from the middle of the island, which stands on the ground
  const old = flora.oldtree.seed(6).order('largest').budget(620).dress({ Crown: kit.crown({ leaves: 34 }) }).size(.5)
    .emit(kit.lantern({ drop: [1, 5] }).size(some(1.2, 1.7)).edit('bulb', b => b.tint(live(() => told().awake > .01 ? 'flower' : 'slate')).glow(live(({ t, i }) => .04 + told().awake * (.8 + .1 * Math.sin(t * 1.4 + i))))), over('Limb', 20, { face: 'down', below: 14 }))
    .emit(kit.fungus().size(some(.7, 1.6)), over('Trunk', 9, { face: 'side', below: 8 }))
    .emit(flora.fern.size(some(.4, .7)), over('Runner', 6, { grow: 'up' }))
  const lamp = kit.lamp({ height: 1.7 }).edit('bell', b => b.tint(live(({ up }) => told().lamps[up.i].lit > .02 ? 'flower' : 'slate')).glow(live(({ up }) => { const { lit, seen } = told().lamps[up.i]; return .03 + .92 * lit + .22 * seen * (1 - lit) })))
  const light = part('light').shape(orb({ size: .17, detail: 2 })).tint('flower').fade('light')
    .glow(live(({ i }) => told().glowOf(i))).size(live(({ i }) => told().glowOf(i) > 0 ? 1 : .001))
    .follow(live(({ i }) => { const [x, y, z] = told().lights[i].at; return [x, y - zero - .08, z] }))
  let where = place('Lantern Marsh').ground(land).water(WATER, ({ aslant }) => aslant.power(5).mix('water', 'haze'))          // no mirror: that would be the whole island once more for each eye
   
    .from(START.x, 1, START.z).look(-1, 3.2, 0).lens(50).sun(-64, 20).extent(24).mist(.55).motes(120).lamps('light', 'bell').skyline({ hills: .7 })
  if (look) where = where.print(look)
  return {
    where, part: part('island')
      .emit(old, points([TREE]))
      .emit(lamp, points(POSTS))
      .emit(light, points(LIGHTS.map(() => [0, 0])))
      .emit(kit.boulder({ size: .8 }).size(some(.5, 1.3)).where(roomy), scatter(9, { radius: 13, inner: 5, apart: 3 }))
      .emit(flora.fern.size(some(.5, .9)).where(roomy), scatter(11, { radius: 11, inner: 4, apart: 2 }))
      .emit(kit.grass({ length: 1.1 }).size(some(.3, .55)).where(open), scatter(170, { radius: 13, apart: .5 }))
      .emit(kit.reed({ height: 1.7 }).where(edge), scatter(120, { radius: 16, inner: 10, apart: .5 })),
  }
}
/** Where a light has to go to light the lamp with number i: the middle of its bell. */
export function bells(graph) {
  const all = graph.find('bell').map(({ matrix: m }) => [0, 1, 2].map(k => m[12 + k] + .2 * m[4 + k]))       // it hangs from the tip of its stalk, along its own upward axis
  if (all.length !== POSTS.length) throw new Error(`The island has ${all.length} lamps in place of ${POSTS.length}.`)
  return all
}
export const strayed = () => LIGHTS.map(([x, z, up]) => [x, high(x, z) + up, z])
