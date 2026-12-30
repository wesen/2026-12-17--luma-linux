const land = hills({ size: 13, height: 1.5, seed: 4 }).minus(.2)
const shell = part('shell').shape(coil({ size: 2.1, turns: 3.4, growth: 2.3, open: .5 }).ridges(9,.05)).look('agate').tint('stone').shade('slate').tip('petal')
const opal = part('opal').shape(orb({size:1.2,bumps:.12})).look('opal').tint('stone').shade('slate')
show(part('x').emit(shell.lift(1.5).turn(-55).tilt(8), points([[.5,-1.5]]))
 .emit(opal, points([[-3,1],[-4.1,.2],[3.6,1.5]]), o=>o.size(({rng})=>rng(.5,1.2)))
 .emit(kit.tuft(), scatter(150,{radius:12,apart:.5}), t=>t.where(({at})=>at.y>.02))
 .emit(kit.menhir({height:2}), points([[-6,-4],[6.4,-5]]))
 .emit(kit.lily(), scatter(60,{radius:12,apart:.6})),
 place('Vermilion Basin').print('manga').ground(land).water(0).from(-1.6,1.7,10).look(0,1.9,0).lens(44).planet(24,22,.17).sun(-46,30))
