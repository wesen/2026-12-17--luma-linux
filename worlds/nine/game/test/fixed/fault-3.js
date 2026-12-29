// A palm that is as high as its life says.
const palm = rules('Trunk', {
  Trunk: it => it.grow(it.life.height / 4, 0.03 * it.life.height).bend(it.rng(-8, 8), it.rng(360))
    .make('Trunk', it.level < 3 ? 1 : 0, { size: 0.96 })
    .make('Leaf', it.level === 3 ? 11 : 0, { tilt: 70, turn: 137.5 }),
  Leaf: it => it.grow(0.7 * it.life.crown, 0.5).bend(60),
}).dress({ Trunk: kit.stem().tint('barkHi').shade('dark'), Leaf: kit.plume() })

show(part('row')
  .emit(palm.life({ height: 7, crown: 3.4 }), points([[-4, -2]]))
  .emit(palm.life({ height: 4.4, crown: 3 }), points([[0.6, -1]]))
  .emit(palm.life({ height: 2.4, crown: 2 }), points([[4, 0]]))
  .emit(kit.traveler().turn(200), points([[2.4, 1]])),
  place('Coral Sky').ground(hills({ size: 13, height: 0.8 }))
    .from(0, 2.4, 12).look(0, 3.2, 0))
