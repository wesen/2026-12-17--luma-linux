const wet = hills({ size: 5, seed: 3 })

const trumpet = kit.trumpet({ height: 2.6 })
  .where(({ at }) => at.wet > 0)

show(part('patch').fields({ wet })
  .emit(trumpet, scatter(60, { radius: 7, apart: 0.9 })),
  place('Coral Sky').ground(hills({ size: 13 }))
    .from(-1, 3, 11).look(0, 1.4, 0))
