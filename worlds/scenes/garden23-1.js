// A garden for two, on an island in shallow water.
const land = hills({ size: 11, height: 0.7, seed: 5 })
  .plus(({ at }) => clamp(1.3 - Math.hypot(at.x, at.z + 1) / 7, -0.9, 0.7))

// Whatever is planted begins small and grows for twenty seconds.
const bed = plant => part('bed').state({ grown: 0.12 })
  .act(({ self, dt }) => { self.grown = Math.min(1, self.grown + dt / 20) })
  .emit(plant.size(live(({ up }) => up.self.grown)))

// Moths love lanterns.
const moth = kit.moth()
  .act(({ self, rng }) => {
    self.home ??= { x: 0, y: 1.6, z: -3 }
    self.high ??= rng(0.8, 2.4)
  })
  .act(circuit({ speed: 2.6, firm: 3, flies: true })
    .wants('ahead', onward(), 0.6)
    .wants('home', home({ range: 8 }))
    .wants('height', hover(({ self }) => self.high), 0.9)
    .wants('light', toward('lantern', { within: 12 }), 0.7)
    .wants('room', away('moth', { within: 1 }), 2.4))

// They graze, make way, and come when somebody whistles.
const fanneck = kit.fanneck()
  .act(({ self, near, heard, rng }) => {
    const [who] = near('traveler', 30), called = heard('whistle', 30)
    const go = far => {
      self.goal = { x: self.at.x + far * who.to.x, z: self.at.z + far * who.to.z }
    }
    if (who && called) go(who.far - 1.6)
    else if (who?.far < 1.4) go(-2)
    else if (!self.goal && rng() < 0.006)
      self.goal = { x: rng(-6, 6), z: rng(-7, 2) }
  }, seek({ speed: 1.4 }))
  .keep(onLand())

// The old mast opens for two.
const mast = kit.vigil({ height: 8 })
  .act(({ self, near }) => {
    self.awake = near('traveler', 4).length > 1 ? 1 : 0
  })

// A giant wades from one side to the other and back again.
const giant = kit.tidewalker({ size: 2.6 }).as('giant')
  .state({ goal: null, there: 1 })
  .act(({ self }) => {
    if (self.goal) return
    self.there = -self.there
    self.goal = { x: 11 * self.there, z: -13 }
  }, seek({ speed: 1.1 }))

const garden = part('garden')
  .emit(giant, points([[11, -13, 270]]))
  .emit(mast, points([[-6.5, -8]]))
  .emit(fanneck, scatter(4, { radius: 5, apart: 2 }).move(0, 0, -3))
  .emit(moth, scatter(14, { radius: 6 }).move(0, 1.4, -3))
  .emit(kit.treefern(), points([[6.4, -4.4], [-7.6, -2.4]]))
  .emit(kit.lily().where(({ at }) => at.y < -0.2), scatter(60, { radius: 16 }).move(0, 0, -8))
  .emit(kit.reed({ height: 1.4 }).where(({ at }) => at.y < 0.05), scatter(80, { radius: 15 }).move(0, 0, -6))
  .emit(kit.nightcup().where(({ at }) => at.y > 0.3), scatter(24, { radius: 7 }).move(0, 0, -2))

const where = place('Opal Shallows').ground(land).water(0)
  .from(0, 3.1, 10.8).look(0, 1.9, -2).lens(48)
  .sun(-38, 18).mist(0.9).motes(160).planet(20, 26, 0.14)

show(share(garden, where)
  .visitors(4)
  .things({
    flower: bed(flora.posy), candles: bed(flora.candles),
    lamp: kit.lantern(), stones: kit.cairn(),
  })
  .can('whistle', ({ who, world }) => world.send(who, 'whistle'))
  .over(wire({ delay: 120, vary: 40, lose: 0.02 }))
  .with(friend({ name: 'Mira', near: 3 })))
