// 3. The Old Dark: a forest that is older than anybody. The ground is never level: roots under moss, hollows with black water, knolls where an elder stands.
// Its crowns are closed. One is always inside of it, the mist ends every view, and there is exactly one glade, which is as bright as it is only because everything around it is dark.
import { biotope } from '../biotope.js'
import { rootgate } from '../large.js'
import { by, plants as P, edged, kit } from './shared.js'
import { bump, luck, rough, soft, spread, wavy, TAU } from '../earth.js'
import { bent } from '../relief.js'

const GLADE = [9, 14], WELL = 15          // where the glade is, and how far its middle is from the first trunks
const nurse = kit.nurselog({ length: 15, thick: 1.15, seedlings: 12 }), old = kit.greattree({ height: 33, wide: 5.4, roots: 8, limbs: 7 }), high = kit.greattree({ height: 28, wide: 3.7, roots: 7 }), slim = kit.greattree({ height: 23, wide: 2.5 })
// Beside every platform (net.js, crowns: the points with a width) stands a trunk, on the side where no way passes below.
const crownTrees = world => {
  const w = world.trails.all.find(w => w.key === 'crowns'); if (!w) return []; const P = w.points, below = world.trails.all.flatMap(q => q.points.filter(p => !p.high)), out = []
  for (let i = 1; i < P.length - 1; i++) {
    if (!(P[i].wide >= 3) || P[i - 1].wide >= 3) continue; let j = i; while (j < P.length - 1 && P[j].wide >= 3) j++
    const m = P[(i + j) >> 1]; let best = null, most = -1
    for (let k = 0; k < 96; k++) { const a = k / 24 * TAU, r = 2.8 + .3 * Math.floor(k / 24), x = m.x + r * Math.sin(a), z = m.z + r * Math.cos(a), over = Math.min(...P.filter(p => p.high).map(p => Math.hypot(p.x - x, p.z - z))), free = Math.min(...below.map(p => Math.hypot(p.x - x, p.z - z)), 9), good = Math.min(free / 3.8, over / 2.8, 1) - .02 * r; if (good > most) { most = good; best = [x, z] } }
    out.push([best[0], world.tables.height.at(...best) + world.options.water - .1, best[1], out.length * 2.1, 1])
  }
  return out
}
// Between a secret and the way stands a tree, as large as the others. So nobody sees the secret from there, and the crowns stay closed above the way.
const watchTrees = world => {
  const ways = world.trails.all.filter(w => w.kind !== 'ride').flatMap(w => w.points.filter(p => !p.high && !p.under)), ring = world.trails.all.filter(w => w.kind === 'trodden').flatMap(w => w.points), all = [...world.finds, ...world.hideouts], out = [], to = (list, x, z) => Math.min(...list.map(p => Math.hypot(p.x - x, p.z - z)))
  for (const { key, at: [a, b], room, region } of world.hideouts) {
    if (region !== 'forest' || room < 5.5) continue; const near = ring.reduce((q, p) => { const d = Math.hypot(p.x - a, p.z - b); return d < q.d ? { d, p } : q }, { d: 26 }); if (!near.p) continue
    const straight = Math.atan2(near.p.x - a, near.p.z - b); let best = null, most = 0
    for (const turn of [0, .2, -.2, .4, -.4, .62, -.62]) for (const r of [room + 1.3, room + 2.2, room + 3.4]) { const x = a + r * Math.sin(straight + turn), z = b + r * Math.cos(straight + turn), y = world.tables.height.at(x, z); if (y < .4 || world.region(x, z) !== 'forest' || to(ways, x, z) < 4 || all.some(q => q.key !== key && Math.hypot(q.at[0] - x, q.at[1] - z) < q.room + 2.2) || out.some(q => Math.hypot(q[0] - x, q[2] - z) < 8)) continue; const good = 1 - .5 * Math.abs(turn) - .04 * r; if (good > most) { most = good; best = [x, y + world.options.water - .2, z, 2.1 * out.length + turn, 1] } }
    if (best) out.push(best)
  }
  return out
}
export const forest = {
  key: 'forest', title: 'The Old Dark', radius: 72, slot: 'east',
  says: 'A forest that is older than anybody. The way leads from one shaft of light to the next.',
  shape: 'a dark mass of crowns with one dead elder above it', palette: 'Old Dark', night: 'Night Bloom', paint: ['#2f5b46', '#467a52'],
  ground: { soil: 'litter', patch: 'moss', share: .5, size: 8, way: 'wood' }, mist: 1.15, air: { spores: 1.4, leaves: .5 }, closed: true,
  rock: .7, shore: 9, wild: 1,
  grows: ['elder', 'nurselog', 'treefern', 'parasol', 'shelf', 'curtain', 'toadstool', 'cushion', 'fiddlehead'], lives: ['coneback', 'gleaner', 'wick', 'snuffer', 'watcher', 'fanneck', 'moth', 'picker'],
  wonders: [
    { key: 'elders', title: 'The Glade of the Elders', at: [10, 30], turn: 200, high: 38, near: 28, keep: 0, chapter: 9, says: 'The oldest one is hollow, and lights are in it. Four others stand around, and between them the sky is a well.' },
    { key: 'flower', title: 'The Nine-Minute Flower', at: [13, 17], turn: 0, high: 14, near: 15, room: 5, keep: 7, chapter: 8, says: 'It is dry, it is as high as a house, and it opens and closes in nine minutes.' },
  ],
  views: [
    { key: 'gate', title: 'The root gate', from: { before: [-39, 6], back: 12.5 }, look: { at: [-39, 6], up: 5 }, lens: 66, shape: 'an arch of roots, black against green light', frame: 'the arch itself', calm: [-45, 1] },
    { key: 'shaft', title: 'A shaft of light', from: [-27.5, 4.5], look: { at: [-16, 13], up: 2.6 }, lens: 56, shape: 'a nurse log in the light, with somebody small on it', frame: 'two trunks', calm: [-22, 9] },
    { key: 'glade', title: 'The glade of the elders', from: [-3, 1.5], look: { at: [13, 18], up: 9 }, lens: 72, shape: 'a flower as high as a house in a well of light', frame: 'the dark trunks around it', calm: [6, 10] },
  ],
  levels: [[-39, 6, 9, 5]], brook: [[22, -27], [-10, -24], [-38, -19], [-57, -27]],
  route: [[-67, -14], [-60, -11.5], [-53, -5], [-46, .4], [-39, 6], [-33, 8.4], [-26, 3], [-20, -3], [-14, -4], [-3, 1.5], [8, 3.5], [18, 4], [28, 1], [38, -6], [52, -2], [64, -12]],
  // What stands where somebody has chosen to: the gate over the way, the trees around the glade, the one that carries the bridge, roots that span the way, and fallen trunks on which the next trees stand.
  // [name, who, size, how thick, spots as [u, v, turn, scale], more]. 'way' as a turn: across the way that passes there.
  stands: [
    ['root gate', rootgate(), 'giant', 0, [[-39, 6, 'way', 1.1]], { triangles: 16000, room: 10 }],
    ['elders', kit.elder({ height: 27, wide: 2.2, reach: 12 }).size(1.4).detail(.35), 'giant', 3.6, [[10, 31, 200, 1]], { triangles: 16000, room: 9, crown: 15, why: 'The oldest of all. It has grown around another tree, and that one is gone.' }],
    ['bridge tree', kit.greattree({ height: 34, wide: 4.4, roots: 6, limbs: 7 }), 'giant', 2.4, [[3, -53, 40, 1]], { room: 7, crown: 12, triangles: 9000 }],
    // Three trees carry the way that goes from crown to crown. Each stands beside a platform, on the outer side of its bend.
    ['crown trees', kit.greattree({ height: 29, wide: 3.4, roots: 6, limbs: 7 }), 'giant', 1.7, (place, world) => crownTrees(world), { room: 5, crown: 10, triangles: 7000 }],
    ['watch trees', high, 'giant', 1.9, (place, world) => watchTrees(world), { room: 4.4, crown: 13, triangles: 5000, first: true, why: 'Somebody lives behind it, and does not want to be seen from the way.' }],
    ['oldest tree', old, 'giant', 3, [[27, 26, 10, 1.05], [-7, 27, 80, 1], [-7, -13, 200, 1], [25, -15, 300, .96]], { room: 5, triangles: 9000 }],
    ['root arch', kit.rootspan({ span: 13, height: 5.2, strands: 6 }), 'tree', 0, [[-22, -1, 'way', 1], [43, -4.4, 'way', 1.1]], { triangles: 6500, room: 2 }],
    ['nurse log', nurse, 'rock', 1.3, [[-16, 13, 52, 1.1], [33, 11, 20, 1]], { triangles: 5000, room: 5 }],
  ],
  // Shafts of light, as one comes to them: [u, v, scale]. Between two of them it is dark.
  shafts: [[-16, 12.5, 1.25], [-19.5, 15, .8], [-34.5, 8, 1.7], [-31, 11.5, 2], [-33, 3.5, 1.3], [-13, 1, .8], [5, 15, 1.3], [18, 21, 1.1], [31, 7, .9], [46, -9, .9], [57, -2, .8]],
  // The glade that the rules below know, for whoever asks why something grows here or does not (because.js).
  clearings: [[...GLADE, WELL]],
  // Old trees as thick as houses all over the region, and between them everything that can live without the sun.
  rhythm: [1],
  grow: here => {
    const [gx, gz] = here.place(...GLADE), [lx, lz] = here.place(-30.5, 10.5), far = at => Math.hypot(at.x - gx, at.z - gz), wood = at => soft(WELL - 1, WELL + 2.5, far(at)), open = at => 1 - wood(at)
    return edged(biotope('Old Dark')
      .floor({ moss: ({ trunk }) => .9 * by(trunk, 6), stain: ({ shade, noise }) => .85 * soft(.5, .62, noise(7)) * soft(.3, .8, shade), straw: ({ shade, noise }) => .7 * soft(.5, .62, noise(9, 2)) * (1 - shade) }))
      .giants(old, { apart: 25, dense: ({ at }) => .9 * (far(at) > WELL + 8), name: 'oldest tree', clear: 1.6, triangles: 9000 })
      .giants([high, slim], { apart: 9.2, dense: ({ at }) => far(at) > WELL + 1.5 && Math.hypot(at.x - lx, at.z - lz) > 8.5 ? 1 : 0, clear: .9, size: [.85, 1.15], name: 'greattree', triangles: 5000 })
      .rocks([P.mossrockBig, P.crag], { apart: 7, dense: ({ foot, trunk, at }) => wood(at) * Math.max(.2, by(foot, 9), .5 * by(trunk, 3)) })
      .rocks(nurse, { apart: 26, dense: ({ at }) => .75 * wood(at), size: [.7, 1.05], triangles: 3000, name: 'nurse log', clear: 1.4 })
      .rocks(P.stump, { apart: 12, dense: ({ at }) => .5 * wood(at) })
      .trees(P.fernpalm, { apart: 3.1, dense: ({ at }) => .95 * wood(at), patches: 13, share: .5, size: [.8, 1.5], triangles: 900 })
      .trees(P.umbrella, { apart: 8, dense: ({ at }) => .5 * wood(at), size: [.7, 1.1], triangles: 2400 })
      .bushes(P.thicket, { apart: 3, dense: ({ way, trunk, at }) => wood(at) * soft(2.2, 5, way) * (.5 + .5 * by(trunk, 4)) })
      .bushes(P.broadleafs, { apart: 1.6, patches: 7, share: .5, dense: ({ trunk, at }) => wood(at) * (.4 + .6 * by(trunk, 4)), reach: 48, name: 'tall leaves' })
      .bushes(P.fernlet, { apart: 1.05, patches: 5, share: .6, reach: 40 })
      .herbs(P.root, { around: ['greattree', 'oldest tree'], within: 2.2, apart: 2.6 })
      .herbs(P.toadring, { around: ['greattree', 'oldest tree', 'stump', 'nurse log'], within: 1.3, apart: .95, dense: .8, reach: 40 })
      .herbs(P.blooms, { apart: .62, patches: 6, share: .5, dense: ({ at }) => .06 + .94 * open(at), reach: 44 })
      .herbs(P.branch, { apart: 6, dense: ({ at }) => .6 * wood(at) })
      .herbs(P.cushion, { apart: 1.4, dense: ({ trunk }) => .1 + .85 * by(trunk, 2.6) })
      .cover(P.tussock, { apart: .66, patches: 4, share: .55, reach: 18 })
      .cover(P.litter, { apart: .95, dense: ({ shade }) => .35 + .6 * shade, reach: 18 })
  },
  land({ seed }) {
    return (u, v, x, z) => {
      let knoll = 0, hollow = 0
      spread(x, z, 25, 300 + seed, (far, i, j) => { const r = luck(i, j, 70 + seed); knoll += (1.2 + 1.8 * r) * bump(far, 9 + 4 * r) })
      spread(x, z, 19, 320 + seed, (far, i, j) => { const r = luck(i, j, 71 + seed); if (r < .45) hollow += (1.1 + 1.2 * r) * bump(far, 5 + 5 * r) })
      const [a, b] = bent(x, z, seed), roots = .55 * Math.max(0, .42 - Math.abs(wavy(a, b, 7, seed + 6))) / .42                       // long low ridges where something thick runs below the moss
      const glades = bump(Math.hypot(u - GLADE[0], v - GLADE[1]), 24)
      const rolls = 1.9 * wavy(a, b, 31, seed + 1) + 1 * wavy(a, b, 14, seed + 2)
      return 8.6 + 4.2 * soft(-70, 68, u) + 2.4 * soft(10, -60, v) - 1.2 + (rolls + knoll - hollow + roots) * (1 - .8 * soft(.05, .5, glades)) + .12 * rough(x, z, 3, seed)
    }
  },
}
