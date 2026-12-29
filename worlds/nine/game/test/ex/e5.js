const spore = part('spore')
  .shape(orb({ size: 0.24 }))
  .tint('flower').tip('light').glow(1)
  .lift(live(({ t }) => 0.35 + 0.08 * Math.sin(3 * t)))

const flap = live(({ t, up }) => 84 + 26 * Math.sin(5 * t + up.i))

const skimmer = kit.skimmer()
  .edit('wing', wing => wing.tilt(flap))
  .size(({ rng }) => rng(0.5, 0.8))
  .act(({ self, pointer }) => {
  const x = self.at.x - pointer.at.x, z = self.at.z - pointer.at.z, far = Math.hypot(x, z)
  return far < 4 && { x: 8 * x / far, z: 8 * z / far }
})
  .act(wander(2.2))
  .act(away('skimmer', 5, 1.4))
  .act(toward('spore', 3, 9))
  .act(({ self: { at } }) => ({      // stay near the lake
    x: -0.16 * at.x, z: -0.16 * at.z, y: 1.6 * (1.5 - at.y),
  }))
  .act(({ near, world }) => {        // eat
    const [found] = near('spore', 1.3)
    if (found) world.remove(found.node)
  })

show(part('lake')
  .emit(skimmer, scatter(22, { radius: 7, apart: 1 }))
  .emit(kit.lily(), scatter(90, { radius: 12, apart: 0.7 }))
  .emit(kit.pagoda({ height: 5 }),
    points([[-7, -4], [8, -6], [3.5, -10], [-3, -9]]))
  .on('click', ({ at, world }) => world.spawn(spore, { at })),
  place('Opal Shallows').water(0)
    .ground(hills({ size: 15, height: 1.3, seed: 8 }).minus(0.6))
    .from(0, 3.4, 12).look(0, 1.1, 0).lens(44)
    .planet(-18, 24, 0.17))
