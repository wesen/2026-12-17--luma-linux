const star = rules('Hub', {
  Hub: it => it.make('Arm', 18, {
    turn: 137.5, tilt: ({ k }) => 100 * Math.sqrt(k),
    size: ({ level }) => 1 - 0.1 * level,
  }),
  Arm: it => it.grow(1.4, 0.05).rise(0.2).make('Head'),
  Head: it => it.grow(0.4),
}).dress({
  Hub: null, Arm: kit.stem(), Head: kit.blossom(),
})

show(part('bed')
  .emit(star.lift(0.6), line(3, { length: 6 }))
  .emit(kit.traveler().turn(190), points([[1.7, 2.2]])),
  place('Coral Sky').ground(hills({ size: 13 }))
    .from(-1, 2, 10).look(0, 1.6, 0))
