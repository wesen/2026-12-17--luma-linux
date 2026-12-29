const land = terrain(hills({ size: 16, height: 5, seed: 4 })).area(34, 90).steps(80)

// No tree sprouts where water runs.
const woods = forest({ seeds: 300, later: 10, side: 30, seed: 2 }).in(land)
  .where(({ at }) => at.flow < 0.5)
  .years(45)

show(part('hills')
  .emit(longshade.toy, woods.trees)
  .emit(kit.traveler().turn(200), points([[7, 12]])),
  place('Spore Reach').ground(land)
    .from(8, 26, 46).look(0, 6, 0).lens(44).extent(30).mist(0.45))
