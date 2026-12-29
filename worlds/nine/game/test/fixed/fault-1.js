// A slope from a dry ridge on the left to wet ground on the right.
const land = field(({ at }) => 2.6 - 0.24 * at.x).over(0)
const damp = land.map(h => clamp(1 - h / 4))

const fern = rules('Stem', {
  Stem: it => it.grow(0.15 + 0.5 * it.at.damp, 0.09).rise(0.3)
    .make('Stem', it.level < 5 ? 1 : 0, { turn: 137.5, size: 0.92 })
    .make('Leaf', 2, { tilt: 64 }),
  Leaf: it => it.grow(1.3, 0.5).bend(52),
}).dress({ Stem: kit.stem(), Leaf: kit.leaf().fade('petal') })

show(part('bank').fields({ damp })
  .emit(fern, grid(9, 2, { gap: 1.7 }))
  .emit(kit.traveler().turn(200), points([[-1.4, 3]])),
  place('Moss Cathedral').ground(land)
    .from(-1, 3.6, 10.5).look(0, 2.5, 0))
