const rock = hills({ size: 9, height: 4, layers: 5, seed: 9 })
  .plus(({ at }) => 2.2 * Math.exp(-(at.x ** 2 + (at.z + 3) ** 2) / 22) - 0.1 * at.z)
const land = terrain(rock).carve(.1).steps(260)
show(part('x').emit(kit.land(land)), place('Vermilion Basin').from(9,10,16).look(0,-.6,0).lens(44).water(-3.4).mist(.5).planet(-20,22))
