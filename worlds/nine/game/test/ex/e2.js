const monolith = part('monolith')
  .shape(variety(7, i => stone({
    width: 1.2, height: 3.4, depth: 0.85,
    taper: 0.35, seed: i,
  })))
  .look('stone')
  .tint(({ rng }) => blend('stone', 'petal', rng(0, 0.8)))
  .size(({ rng }) => rng(0.6, 1.35))
  .tilt(({ rng }) => rng(-9, 9))
  .turn(({ rng }) => rng(-25, 25))

const circle = part('circle')
  .emit(monolith, ring(6, { radius: 7 }).each(ring(5, { radius: 1.6 })))

show(circle, place('Vermilion Basin')
  .ground(hills({ size: 16, height: 0.9 }))
  .from(0, 4.2, 12.5).look(0, 1.2, 0)
  .planet(16, 20, 0.17))
