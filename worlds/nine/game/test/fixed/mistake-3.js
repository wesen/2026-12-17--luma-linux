show(part('gate')
  .emit(kit.arch({ span: 8, height: 4.6 }))
  .emit(kit.lantern({ drop: [0.4, 1.6] }),
    over('arch', 14, { face: 'down', above: 2 })),
  place('Coral Sky').ground(hills({ size: 13 }))
    .from(-1, 2, 11).look(0, 2.2, 0))
