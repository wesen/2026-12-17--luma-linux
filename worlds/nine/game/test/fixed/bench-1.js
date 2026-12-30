const bush = rules('Stem', {
  Stem: it => it.grow(0.8, 0.07)
    .make('Stem', it.level < 4 ? 2 : 0,
      { tilt: 28, turn: 110 })
    .make('Leaf', 3, { tilt: 60 }),
  Leaf: it => it.grow(0.6, 0.2).bend(40),
}).dress({ Stem: kit.stem(), Leaf: kit.leaf() })

show(part('bed')
  .emit(bush, line(3, { length: 6 }))
  .emit(kit.traveler().turn(200), points([[1.6, 2.4]])),
  place('Coral Sky').ground(hills({ size: 13 }))
    .from(-1, 2, 10).look(0, 1.8, 0))
