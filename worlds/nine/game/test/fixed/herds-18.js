// An earlier version of the last scene of the book, kept for the story of the hungry herds in chapter 18: checks/ch18.mjs lets it run. Do not repair it.
// The twelve worlds that a judge has chosen. The first one is ours.
const twelve = [5, 127, 55, 85, 38, 234, 174, 135, 16, 292, 219, 255]
const chosen = 5

// What is decided. There are six decisions, and each of them is large.
const decide = seed => {
  const { pick } = random(`world ${seed}`)
  return {
    shape: pick(['peak', 'lagoon', 'steps', 'twins', 'crescent', 'marsh']),
    // The colors of its day, the colors of its night, and the hour at which we arrive.
    light: pick([['Spore Reach', 'Lantern Marsh', 9], ['Ultraviolet Dune', 'Night Bloom', 17.5],
      ['Ash Hollow', 'Lantern Marsh', 8], ['Moss Cathedral', 'Lantern Marsh', 10],
      ['Spore Reach', 'Lantern Marsh', 22], ['Glass Tundra', 'Night Bloom', 8],
      ['Coral Sky', 'Night Bloom', 17], ['Pollen Noon', 'Ash Hollow', 11],
      ['Opal Shallows', 'Night Bloom', 7.5], ['Vermilion Basin', 'Lantern Marsh', 16],
      ['Opal Shallows', 'Night Bloom', 23]]),
    wonder: pick(['note', 'village', 'garden', 'ship', 'doors', 'flower', 'eye', 'two', 'choir', 'down']),
    people: pick(['gourds', 'shells', 'tents']),
    tree: pick(['shade', 'bloom', 'ferns', 'umbels', 'bells', 'candles']),
    giant: pick(['raincarrier', 'gourdmother', 'coneback', 'garland']),
  }
}

// How high is the rock? x and z run from -1 to 1, and r is the distance from the middle.
const hump = (x, z) => Math.exp(-(x * x + z * z) / 0.09)
const SHAPES = {
  peak: (x, z, r) => (1 - r) ** 1.3 * ease(-0.12, 0.2, r),
  lagoon: (x, z, r) => (0.28 + 0.27 * ease(-0.7, 0.3, x)) * ease(0.95, 0.72, r) * ease(0.36, 0.62, r)
    - 0.14 * ease(0.62, 0.4, r),
  steps: (x, z, r) => 0.62 * ease(1, 0.3, r),
  twins: (x, z, r) => Math.max(0.85 * hump(x - 0.4, z + 0.1), 0.6 * hump(x + 0.42, z - 0.16))
    + 0.08 * ease(1, 0.8, r),
  crescent: (x, z, r) => 0.62 * ease(1, 0.72, r) * ease(0.3, 0.66, Math.hypot(x - 0.3, z - 0.3)) - 0.04,
  marsh: (x, z, r) => 0.075 * ease(1, 0.8, r),
}
// The rock is 132 meters wide, and its coast is not round. Then it rains.
const landOf = (seed, { shape }, cells = 160, rain = 90) => {
  const far = field(({ at }) => Math.hypot(at.x, at.z))
  const rock = field(({ at: { x, z } }) =>
    38 * SHAPES[shape](x / 66, z / 66, Math.min(1, Math.hypot(x, z) / 66)))
    .warp(hills({ size: 40, layers: 2, seed: seed + 50 }), 22)
    .plus(hills({ size: 26, height: 5, layers: 4, seed }))
    .minus(far.map(r => 9 * ease(48, 80, r) - 1.2))
  return terrain(shape === 'steps' ? rock.terrace(5, 0.3) : rock)
    .area(180, cells).carve(0.05).slide(1.3).steps(rain)
}

// From far away, a stem and a crown are enough for a tree.
const toy = (tall, thick, tint, crown) => part('toy').tint('bark')
  .shape(tube([[0, 0, 0], [0.3, tall / 2, 0.1], [0, tall, 0]], thick).sides(5).steps(4))
  .emit(part('crown').shape(crown).marks('skin').tint(tint).lift(tall))
const TOYS = {
  shade: toy(9, 0.5, 'turf', turned([[0, -3], [3.2, -2.4], [1.6, -1], [2.4, -0.4], [0, 1.6]]).sides(12)),
  bloom: toy(4.4, 0.3, 'red', orb({ size: 2.9, squash: 0.55, bumps: 0.3, detail: 2 })),
  ferns: toy(6.4, 0.3, 'turf', turned([[0, 0.3], [2.4, 0.4], [4, -1.2], [2.2, 0.7], [0, 0.8]]).sides(18)),
  umbels: toy(9, 0.1, 'red', turned([[0, -0.6], [1.5, 0], [1.2, 0.5], [0, 0.8]]).sides(12)),
  bells: toy(5.6, 0.16, 'flower', orb({ size: 1.3, squash: 0.8, detail: 1 })),
  candles: toy(1, 0.3, 'petal', turned([[0, 0], [1.9, 0.6], [1.3, 4], [0, 6]]).ridges(7, 0.2).sides(14)),
}
const HOUSES = {
  gourds: kit.gourd({ size: 1.1 }), shells: kit.shell({ size: 1.2 }), tents: kit.camp().size(1.1),
}

// A whole world as it looks from far away: coarse land, its landmark at the top, some trees, and five houses.
const model = seed => {
  const plan = decide(seed), land = landOf(seed, plan, 60, 30).height, rng = random(`model ${seed}`)
  const spots = Array.from({ length: 90 }, () => [rng(-54, 54), rng(-54, 54)])
    .filter(at => land.at(...at) > 1).sort((a, b) => land.at(...b) - land.at(...a))
  const [top] = spots, [a, b] = spots.at(-1), trees = spots.slice(8, 48)
  const circle = [0, 72, 144, 216, 288].map(turn => {
    const [x, , z] = polar(turn, 6)
    return [a + x, b + z, turn]
  })
  const on = list => ({ i }) => land.at(list[i][0], list[i][1])
  return part('model').emit(kit.land(land, { side: 170, round: true, cells: 44, deep: 9 }))
    .emit(wonders[plan.wonder]().detail(0.08).lift(land.at(...top)), points([top]))
    .emit(TOYS[plan.tree].detail(0.5).lift(on(trees)), points(trees))
    .emit(HOUSES[plan.people].detail(0.08).lift(on(circle)), points(circle))
}

const world = decide(chosen), [day, night, hour] = world.light, rained = landOf(chosen, world)

// Places on dry ground that is not steep, and roads that go around hills and water.
const homes = sites({ spacing: 34, seed: chosen, loose: 0.7 }).in(rained)
  .where(({ at }) => at.y > 1.4 && at.slope < 0.55 && Math.hypot(at.x, at.z) < 60)
  .prefer(({ at }) => -at.slope).apart(28)
  .link(2, { cell: 3, gate: 9, cost: ({ at, rise }) => 1 + 12 * rise ** 2 + (at.y < 0.7 ? 60 : 0) })
const road = homes.path

// The landmark gets the highest place, a village the next one, a machine the third. People live at the rest.
const places = homes.near([0, 0], 80).map(p => ({ ...p, y: rained.height.at(p.x, p.z) }))
const [top, first, second, ...others] = places.sort((a, b) => b.y - a.y)
const wonder = wonders[world.wonder]()
const floor = ground(makeRoom(makeRoom(rained.height, { radius: 5, soft: 6 }, homes),
  wonder, [top.x, top.z])).endless(1)

// We arrive on a road, where we can see the landmark, and where its top stands 20 degrees above us.
const TURN = Math.PI / 180
const seen = sight(floor, [top.x, top.z], { high: wonder.high })
const fine = ([x, z]) => {
  const y = floor.floor.at(x, z), far = Math.hypot(top.x - x, top.z - z) + 11
  const up = Math.atan2(top.y + wonder.high - y, far) / TURN
  return y < 1 ? -99 : seen.at(x, z) - Math.abs(up - 20) / 8
}
const [x, z] = homes.paths([0, 0], 90).flatMap(({ list }) => list)
  .reduce((best, next) => fine(next) > fine(best) ? next : best)
const turn = Math.atan2(top.x - x, top.z - z) / TURN

const village = part('village').detail(0.4)
  .emit(kit.ringstone({ height: 3 }))
  .emit(HOUSES[world.people].as('house').where(({ at }) => at.road > 1.5 && at.y > 0.5),
    ring(6, { radius: 6.4 }))
const works = machine(['shelter', 'hearing', 'light'], { seed: chosen, legs: 3 })

// Nothing grows on the roads, near the houses, and between us and the landmark.
const inView = at => {
  const a = Math.cos(turn * TURN), b = Math.sin(turn * TURN)
  const ahead = (at.x - x) * b + (at.z - z) * a, aside = Math.abs((at.x - x) * a - (at.z - z) * b)
  return ahead > -14 && aside < 4 + 0.24 * Math.max(0, ahead)
}
const free = at => at.y > 0.9 && at.road > 2.4 && at.home > 11 && !inView(at)

// Near us, a tree has all of its pieces. Farther away it is melted into one piece, and at last it is a toy.
const plant = {
  bloom: kit.canopy({ levels: 3, detail: 2 }).size(1.7), ferns: kit.treefern().size(1.4),
  umbels: flora.umbel.size(1.6), bells: flora.chimes.size(2.4), candles: flora.candles.size(1.9),
}[world.tree]
const whole = part('tree').emit(plant ?? longshade.toy)
const melted = part('tree').tint('moss').shape(variety(3, seed => melt(whole, { seed, colors: true })))
const trees = plant ? [whole, melted, TOYS[world.tree]]
  .map(tree => tree.size(({ life }) => life.height > 9 ? 1 : 0.12 * life.height))
  : [longshade.near, longshade.far, longshade.toy]
const lower = plant ? trees[1] : longshade.young

// A forest of 110 years grows in some regions. grove says where.
const woods = forest({ seeds: 700, later: 14, side: 132, seed: chosen }).in(rained)
  .fields({ road, home: homes.distance, grove: hills({ size: 46, seed: chosen + 9 }) })
  .where(({ at }) => free(at) && at.slope < 0.9 && at.grove > -0.15).storm(0.006).years(110)
const wood = part('wood').detail(({ tile }) => [0.5, 0.15, 0.4][tile.zone])
  .emit(({ tile }) => trees[tile.zone].where(({ life }) => life.height > 9), woods.trees)
  .emit(lower.where(({ life, tile }) => life.height > 3 && life.height <= 9 && tile.zone < 2), woods.trees)

// Of three species that a program has written, the one with the fewest pieces.
const own = [0, 1, 2].map(k => species(3 * chosen + k))
  .reduce((a, b) => scene(b).copies < scene(a).copies ? b : a)
const carpet = part('carpet').detail(0.4)
  .emit(kit.grass().where(({ at }) => at.y > 0.7 && at.road > 1.4), scatter(26, { side: 16 }))
  .emit(own.where(({ at }) => free(at)), scatter(3, { side: 16 }))
  .emit(kit.reed().where(({ at }) => Math.abs(at.y) < 0.5), scatter(50, { side: 16 }))

// A giant wades through the nearest shallow water in front of us.
const giant = {
  raincarrier: kit.raincarrier({ size: 1.6 }), gourdmother: kit.gourdmother({ size: 1.3 }),
  coneback: kit.coneback({ size: 2.2 }), garland: kit.garland().size(1.5).lift(5),
}[world.giant].detail(0.4)
const ahead = far => [x + far * Math.sin(turn * TURN), z + far * Math.cos(turn * TURN)]
const [bay] = sites({ spacing: 14, seed: chosen }).in(floor)
  .where(({ at }) => at.y < -0.5 && at.y > -5).near(ahead(40), 120)

// Three herds, on the meadows nearest to points 17 and 45 meters in front of us, and 25 meters behind us.
// They want food when they are hungry, company and room when they are not, and to be away from us.
const grazing = circuit({ speed: 1.2 })
  .feels('hunger', ({ self }) => 1 - self.full, { from: 0.5, until: 0.1 })
  .feels('fear', ({ near }) => near('traveler', 5).length, { memory: 3 })
  .wants('food', toward('nightcup', { where: cup => cup.ripe, until: 0.7 }), ({ hunger }) => hunger)
  .wants('company', middleOf('fanneck', { within: 14 }), ({ hunger }) => 0.6 * (1 - hunger))
  .wants('room', away('fanneck', { within: 2.4 }), ({ hunger }) => 1.4 - 1.2 * hunger)
  .wants('distance', away('traveler', { within: 9 }), ({ fear }) => 2 * fear)
  .does('eat', eat('nightcup', { lasts: 120 }))
const herd = part('herd').detail(0.4)
  .emit(kit.nightcup().where(({ at }) => at.y > 0.7 && at.road > 1.6), scatter(10, { radius: 7 }))
  .emit(kit.fanneck().state({ full: 0.4 }).act(grazing).keep(outOf('house', 2)),
    scatter(5, { radius: 5, apart: 2 }))
const grassland = sites({ spacing: 9, seed: chosen }).in(floor)
  .where(({ at }) => at.y > 1 && at.slope < 0.4 && homes.distance.at(at.x, at.z) > 9)
const meadows = [17, 45, -25].map(far => grassland.near(ahead(far), 60)[0]).filter(Boolean)
const medusas = part('medusas').emit(kit.medusa({ size: 1.6 }).detail(0.4).lift(({ rng }) => 6 + rng(8)),
  scatter(2, { side: 48 }))

// Somebody who looks around for a while, and then walks from place to place. A click leads them elsewhere.
const traveler = kit.traveler().state({ rests: 14 }).act(pilgrim(homes), seek({ speed: 2.6 }))
  .keep(onFloor(floor, { steepest: 1.5, water: 0, deepest: 0.5 }))
  .on('click', ({ at, self }) => { self.goal = at })
// The worlds that we did not choose lie around ours, in the mist.
const distant = twelve.filter(seed => seed !== chosen)
const mist = part('mist').tint('turf')
  .shape(({ i }) => melt(model(distant[i]).detail(0.4), { colors: true }))

show(part('world').fields({ road, home: homes.distance })
  .params(param('hour', { min: 0, max: 24, value: hour }))
  .emit(traveler, points([[x, z, turn + 12]]))
  .emit(kit.patch(floor, { trail: road.band(1.7, 0.5), wet: rained.flow })
    .detail(({ tile }) => [1, 1 / 4, 1 / 16][tile.zone]), tiles({ side: 32, near: 170, zones: [40, 100] }))
  .emit(wonder.detail(0.6).turn(turn + 180), points([[top.x, top.z]]))
  .emit(village, points([first, ...others]))
  .emit(works.detail(0.5).turn(turn + 150), points(second ? [[second.x, second.z]] : []))
  .emit(wood, tiles({ side: 16, near: 140, zones: [16, 50] }))
  .emit(carpet, tiles({ side: 16, near: 34, emerge: 4 }))
  .emit(giant, points(bay ? [[bay.x, bay.z, turn + 90]] : []))
  .emit(herd, points(meadows))
  .emit(medusas, tiles({ side: 48, near: 60 }))
  .emit(mist, ring(11, { radius: 270, from: 12 }))
  .emit(kit.lamp({ height: 2.2 }).detail(0.4).where(({ at }) => at.y > 0.5),
    homes.along(8, { radius: 90, beside: 1.7 })),
  place().stand(floor).water(0).skyline(false, { hills: 0 })
    .day(({ p }) => p.hour, { mist: () => 0.1,
      colors: timetable({ 0: night, 4.5: night, 7: day, 17.5: day, 20: night }) })
    .follow('traveler', { behind: 11, above: 2.4, height: 4.4 }).lens(52).motes(160).extent(40))
