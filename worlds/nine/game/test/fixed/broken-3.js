const grazing = circuit()
  .feels('hunger', ({ self }) => 1 - self.full)
  .wants('food',
    toward('nightcup', { where: cup => cup.ripe, stop: 0.7 }),
    ({ hunger }) => hunger)
  .does('eat', eat('nightcup'))
const strolling = circuit().wants('walk', wander(), 0.4)

show(part('test')
  .emit(kit.fanneck().state({ full: 0.2 })
    .act(grazing.plus(strolling)), points([[-2, 0, 90]]))
  .emit(kit.nightcup(),
    points([[2.2, 0.2], [1.4, -1.4], [-0.4, -2]])),
  place('Opal Shallows').ground(0)
    .from(0, 1.8, 6).look(0, 0.7, 0).sun(-110, 30))
