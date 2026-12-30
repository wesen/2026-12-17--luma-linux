const land = hills({ size: 13, height: 1.8, seed: 6 }).plus(0.25)
const damp = land.map(h => 1 - h / 1.3)     // low is wet

const fiddle = kit.fiddle()
  .where(({ at }) => at.damp > 0.75)
const trumpet = kit.trumpet({ height: 3 })
  .where(({ at }) => at.damp > 0.35 && at.damp < 0.7)
const pod = kit.pod()
  .where(({ at }) => at.damp < 0.35)
const grass = kit.tuft()
  .size(({ at }) => 0.4 + 1.2 * Math.exp(-Math.hypot(at.x + 1.2, at.z - 3.4) / 2))
  .edit('leaf', leaf => leaf
    .tint(({ at }) => blend('straw', 'turf', at.damp)))

show(part('meadow').fields({ damp })
  .emit(fiddle, scatter(130, { radius: 13, apart: 0.8 }))
  .emit(trumpet, scatter(70, { radius: 13, apart: 1.2 }))
  .emit(pod, scatter(60, { radius: 13, apart: 1.1 }))
  .emit(grass, scatter(420, { radius: 14, apart: 0.4 }))
  .emit(kit.traveler().turn(170), points([[-1.2, 3.4]])),
  place('Spore Reach').ground(land).water(-0.25)
    .from(-2, 4.4, 12.5).look(0, 1, 0).lens(44)
    .sun(-44, 32))
