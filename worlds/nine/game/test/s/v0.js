// The rock: a long trough that falls towards us, between high walls.
const bend = z => 2.6 * Math.sin(z * 0.16) + 0.4
const rock = hills({ size: 11, height: 4.4, layers: 5, seed: 23 })
  .plus(({ at: { x, z } }) => 6.5 * Math.min(1, ((x - bend(z)) / 9) ** 2) - 0.16 * z)

// Rain, for a long time.
const land = terrain(rock).area(48, 168).carve(0.09).slide(1.5).steps(260)

// Where each kind of plant may grow. Nothing stands right in front of us.
const only = rule => plant => plant.where(({ at }) => at.z < 10 && rule(at))
const bank = only(at => at.flow > 0.4 && at.flow < 0.58)
const dry  = only(at => at.flow < 0.45 && at.slope < 0.7)
const wall = only(at => at.slope > 0.8)

show(part('valley')
  .emit(kit.arch({ span: 17, height: 9.5, thick: 1.2 }), points([[0.6, -9, 6], [1.4, -17, -8]]))
  .emit(kit.moss({ size: 0.8 }), over('arch', 140))
  .emit(kit.shelf(), over('arch', 40, { face: 'side', from: 2 }))
  .emit(kit.vine({ length: [1, 4] }), over('arch', 40, { face: 'down', from: 5 }))
  .emit(kit.lantern({ drop: [1, 3] }), over('arch', 18, { face: 'down', from: 5.5 }))
  .emit(kit.medusa().lift(live(({ t, i }) => 3 + i % 3 + 0.4 * Math.sin(t * 0.5 + i))),
    points([[1, -1], [3.6, -5], [-2.2, -6], [0.4, -12], [5, -13]]))
  .emit(kit.traveler().turn(186), points([[-1.15, 11.6]]))
  .emit(dry(kit.trumpet()), scatter(26, { radius: 16, inner: 5, apart: 2 }))
  .emit(dry(kit.canopy({ detail: 2 })), scatter(16, { radius: 19, inner: 8, apart: 3 }))
  .emit(dry(kit.tuft()), scatter(700, { radius: 17, inner: 1, apart: 0.4 }))
  .emit(bank(kit.reed()), scatter(900, { radius: 15 }))
  .emit(bank(kit.fiddle()), scatter(160, { radius: 14, apart: 0.7 }))
  .emit(wall(kit.pagoda()), scatter(60, { radius: 20, inner: 8, apart: 2.4 }))
  .emit(kit.boulder(), scatter(40, { radius: 14, apart: 1.2 })),
  place('Vermilion Basin').ground(land)
    .from(-1.6, 4.9, 17).look(0.5, 3.6, 0).lens(50)
    .sun(24, 20).motes(200).extent(22).planet(-16, 24, 0.2))
