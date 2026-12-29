const monolith = kit.monolith({ height: 3.4 })
  .tint('petal')

show(part('row')
  .emit(monolith, line(5, { length: 8 })),
  place('Coral Sky').ground(hills({ size: 13 }))
    .from(-1, 2, 10).look(0, 1.6, 0))
