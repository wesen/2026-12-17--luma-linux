// The tree of the last scene is in the library, as flora.oldtree. This is what has settled on it.
const some = (low, high) => ({ rng }) => rng(low, high)
const old = flora.oldtree.seed(6)
  .emit(kit.beard().size(some(1, 3)), over('Limb', 40, { face: 'down' }))
  .emit(kit.lantern({ drop: [1, 6] }), over('Limb', 16, { face: 'down', below: 16 }))
  .emit(kit.fungus().size(some(0.7, 1.9)), over('Trunk', 16, { face: 'side', below: 9 }))
  .emit(flora.rosette.size(some(0.6, 1)), over('Limb', 9))
  .emit(flora.candles.size(some(0.25, 0.5)), over('Root', 9, { grow: 'up' }))
  .emit(flora.fern.size(some(0.4, 0.7)), over('Runner', 8, { grow: 'up' }))

// The hill that its roots hold together.
const land = mound({ height: 1.6, radius: 10, at: [-6, -5] }).plus(hills({ size: 9, height: 0.8 }))

// Trees in the distance. 400 pieces keep the outline of a tree, if the largest ones come first.
const far = flora.oldtree.seed(4).order('largest').budget(400).dress({ Crown: kit.crown({ leaves: 26 }) })

// Small plants for the beds. The first is a posy with one rule replaced, the second is a cross.
const daisy = flora.posy
  .rule('Stem', it => it.grow(0.5, 0.04).bend(20, it.rng(360)).make('Flower')
    .make('Leaf', 3, { at: [0, 0.6], turn: 137.5, tilt: 60, size: 0.6 }))
  .dress({ Flower: kit.blossom({ petals: 6, rings: 1 }) })
const jugtree = flora.candles.cross(flora.jugs, 'Flower')

// Where something may grow. In patches, and never in front of the traveler.
const beds = hills({ size: 5, height: 1, seed: 8 })
const inBeds = ({ at }) => at.beds > 0.02 && Math.hypot(at.x - 2.4, at.z - 6) > 1.2
const beside = ({ at }) => Math.hypot(at.x - 2.4, at.z - 6) > 2 && (at.z < 6 || Math.abs(at.x - 2) > 5)

// Seeds that fly.
const whirl = kit.whirl({ size: 0.8 })
  .lift(live(({ t, i }) => 0.8 + (0.35 * t + 0.9 * i) % 8))
  .push(live(({ t, i }) => 1.2 + 0.8 * Math.sin(0.3 * t + i)))

// New: the tall plants were sown a moment ago, not all on the same day. They grow by 1.2 days in every second.
// A live lambda gets the same random numbers for every picture, so each plant keeps its day of sowing.
const sprouting = live(({ since, rng }) => 1.2 * since - rng(4))

// New: a click sows one more plant.
const seeds = [flora.candles, flora.jugs, flora.posy, jugtree, flora.fern].map(plant => plant.age(sprouting))
let sown = 0

show(part('garden').fields({ beds })
  .on('click', ({ at, world }) => world.spawn(seeds[sown++ % seeds.length], { at }))
  .emit(old, points([[-6, -5]]))
  .emit(kit.traveler().turn(214), points([[2.4, 6]]))
  .emit(far, points([[14, -26, 40], [-26, -24], [3, -42, 200], [31, -46, 90]]))
  .emit(kit.lodger({ size: 0.8 }), points([[-0.6, 7.6, 100]]))
  .emit(flora.chimes.age(sprouting).size(1.4), points([[7, 9.4, 250], [-4.6, 12.2, 70]]))
  .emit(flora.candles.age(sprouting).size(some(0.8, 1.2)), points([[-8.5, 5], [-10.5, 2.6], [-12, 6]]))
  .emit(jugtree.age(sprouting).size(some(0.9, 1.3)), points([[8.6, 1], [10.8, -2]]))
  .emit(flora.umbel.age(sprouting).size(some(0.9, 1.4)),
    points([[9, -7], [12.4, -5], [14.6, -10], [16, -3.6], [11, -13]]))
  .emit(flora.jugs.age(sprouting), points([[-3.4, 5], [9.6, 5.4]]))
  .emit(flora.fern.size(some(0.5, 1)).where(beside), scatter(16, { radius: 14, inner: 4, apart: 2.4 }))
  .emit(kit.grass({ length: 0.6 }).where(beside), scatter(200, { radius: 15, apart: 0.6 }))
  .emit(daisy.size(some(0.6, 1)).where(inBeds), scatter(260, { radius: 13, apart: 0.3 }))
  .emit(whirl, scatter(22, { radius: 8, apart: 1 })),
  place('Lantern Marsh').ground(land)
    .from(1.6, 1, 18).look(-1, 5.1, 0).lens(50)
    .sun(-28, 14).extent(26).mist(0.6).motes(300))
