const reed = rules('Stem', {
  Stem: it =>
    it.grow(1, 0.09).bend(6, it.rng(360))
      .make(it.level < 4 ? 'Stem' : 'Head', 1, { size: 0.9 }),
  Head: it => it.grow(0.6),
}).dress({ Stem: kit.stem(), Head: kit.bulb() })

show(part('bed')
  .emit(reed,
    scatter(18, { radius: 6, apart: 1.4 }).move(0, 0, -4))
  .emit(kit.traveler().turn(170), points([[1.4, 3.4]])),
  place('Coral Sky').ground(hills({ size: 13 }))
    .from(-1, 2, 10).look(0, 1.8, 0))
