// The kit: ready-made parts, written with the library and nothing else.
// Each one is a plain function that returns a part, so it can be changed from outside.
import { part, asks, ring, tip, climb, scatter, points, aloft, variety, pick, random, live, kindOf, resolve, tileOf, fail } from './core.js'
import { stone, tube, turned, blade, orb, pad, slab, patch as patchOf, curve, coil } from './shapes.js'
import { trace } from './terrain.js'
export * from './ruins.js'
export * from './organs.js'

const between = (a, b) => ({ rng }) => rng(a, b)

export const monolith = asks('kit.monolith', { height: 3 }, ({ height }) => part('monolith')
  .shape(variety(6, i => stone({ seed: i, width: height * .36, height, depth: height * .26, taper: .3 })))
  .marks('stone').tint('stone')
  .size(between(.75, 1.2)).tilt(between(-5, 5)))

export const boulder = asks('kit.boulder', { size: 1 }, ({ size }) => part('boulder')
  .shape(variety(6, i => stone({ seed: 40 + i, width: 1.4 * size, height: .9 * size, cuts: 12, block: 3, soft: .1 })))
  .marks('stone').tint('stone').size(between(.45, 1.15)))

// Outside a grammar a leaf is .24 wide and bends by 1.2 radians. On a piece it is as wide and as bent as the piece.
const leaves = new Map()
export const leaf = asks('kit.leaf', { length: 1, width: null, curl: null }, ({ length, width, curl }) => part('leaf')
  .shape(({ piece }) => {
    const w = width ?? (piece ? Math.round(piece.width / piece.length * 25) / 25 : .24), c = curl ?? (piece ? Math.round(piece.bend / 6) * .105 : 1.2), small = !!piece && piece.width < .13, key = [length, w, c, small].join()
    if (!leaves.has(key)) leaves.set(key, small ? blade({ length, width: w, curl: c }).steps(5) : blade({ length, width: w, curl: c }))
    return leaves.get(key)
  }).turn(({ piece }) => curl === null && piece?.aim || 0).marks('leaf').tint('turf').fade('mint').sway(1))

export const grass = asks('kit.grass', { leaves: [5, 9], length: 1 }, ({ leaves, length }) => part('grass')
  .emit(leaf({ length }).size(between(.55, 1.15)).tilt(between(12, 48)), ring(({ rng }) => rng.int(...leaves), { radius: .05 })))

export const toadstool = asks('kit.toadstool', { height: .55 }, ({ height }) => part('toadstool')
  .emit(part('stem').shape(tube([[0, -.1, 0], [.03, height * .5, 0], [0, height, 0]], u => .085 - .035 * u)).tint('petal').shade('wood').tone('strokes'))
  .emit(part('cap').shape(turned([[.05, 0], [.40, -.07], [.5, .02], [.44, .2], [.24, .34], [0, .38]]).sides(22))
    .marks('cap').tint('flower').shade('red').fade('light').lift(height - .04))
  .size(between(.4, 1.1)).tilt(between(-9, 9)))

export const reed = asks('kit.reed', { height: 2.2 }, ({ height }) => part('reed')
  .shape(blade({ length: height, width: .07, curl: .4 })).tint('mint').shade('turf').sway(1.6)
  .tilt(between(0, 12)).size(between(.6, 1.15))
  .emit(part('head').shape(turned([[.02, 0], [.085, .1], [.095, .34], [.03, .5]])).tint('petal').shade('stain').fade('straw').tone('strokes'), tip()))

// Floats at the water level, wherever the ground is below it.
export const lily = asks('kit.lily', { level: 0 }, ({ level }) => part('lily')
  .shape(pad({ size: 1 })).tint('mint').shade('turf').size(between(.4, 1))
  .lift(({ at }) => level - at.y + .02).where(({ at }) => at.y < level - .12)
  .emit(part('bloom').emit(part('petal').shape(blade({ length: .34, width: .16, curl: .9, belly: .6 })).tint('petal').fade('red').shade('flower').tilt(({ i }) => i % 2 ? 34 : 62), ring(11, { radius: .02 }))
    .where(({ rng }) => rng.chance(.22)).lift(.03)))

export const lantern = asks('kit.lantern', { drop: [.5, 2.2] }, ({ drop }) => part('lantern')
  .shape(variety(9, i => { const l = drop[0] + (drop[1] - drop[0]) * i / 8; return tube([[0, -.1, 0], [.03, l * .5, 0], [0, l, 0]], .016).sides(5) }))
  .tint('under').tone('black').size(between(.8, 1.2))
  .emit(part('bulb').shape(turned([[.03, 0], [.16, .06], [.24, .24], [.2, .42], [.08, .52], [.04, .6]]).ridges(8, .06)).tint('flower').fade('light').glow(.8).lift(-.1), tip())
  .emit(part('hood').shape(turned([[.27, .02], [.24, .16], [.1, .28], [.03, .36]]).ridges(5, .18)).tint('under').tone('black').lift(-.16), tip()))

// A bell hangs from the point where it is put. A click strikes it (tongues.js says how it sounds), and then it swings for a while, a large one more slowly.
// A strike happens on the clock of the world, and the swing is drawn on the clock of the picture. The two do not agree after a program has been changed, so the swing begins with the first picture after the strike.
const struck = new WeakMap(), sinceHit = (self, t) => { let was = struck.get(self); if (was?.hit !== self.hit) struck.set(self, was = { hit: self.hit, t: self.hit < 0 ? -99 : t }); return Math.max(0, t - was.t) }
const BELLS = { bronze: ['sun', 'stain', 'metal'], iron: ['slate', 'ink', 'iron'], glass: ['mint', 'water', 'glass'], stone: ['stone', 'ridge', 'stone'], wood: ['wood', 'stain', 'bark'] }
export const oldbell = asks('kit.oldbell', { size: .6, of: 'bronze' }, ({ size, of }) => {
  const [tint, shade, marks] = BELLS[of] ?? BELLS.bronze, fast = Math.sqrt(9.81 / (.45 * size)); return part('oldbell')
    .shape(turned([[.5, -.62], [.47, -.55], [.35, -.3], [.28, -.1], [.2, 0], [0, .05]].map(([x, y]) => [x * size, y * size])).ridges(9, .02).sides(40)).marks(marks).tint(tint).shade(shade)
    .state({ hit: -99, wide: size, of }).on('hit', ({ self, t }) => { self.hit = t }).tilt(live(({ self, t }) => { const s = sinceHit(self, t); return 14 * Math.sin(fast * s) * Math.exp(-.5 * s) }))
})

export const moss = asks('kit.moss', { size: .5, detail: 3 }, ({ size, detail }) => part('moss')
  .shape(variety(4, i => orb({ size, squash: .55, bumps: .28, seed: i, detail }))).marks('skin').tone('specks').tint('moss').shade('under').fade('mint').size(between(.4, 1.3)))

// A root that rises out of the ground and comes down again.
export const arch = asks('kit.arch', { span: 9, height: 5.2, thick: .6, deep: .8 }, ({ span, height, thick, deep }) => part('arch')
  .shape(variety(5, i => {
    const r = random('arch' + i), w = span / 2
    return tube([[-w, -deep, r(-.3, .3)], [-w * .9, height * .42, r(-.3, .3)], [-w * .45, height * .88, r(-.3, .3)], [r(.3, .9), height, r(-.3, .3)], [w * .65, height * .76, r(-.3, .3)], [w * .97, height * .3, r(-.3, .3)], [w * 1.08, -deep - .1, r(-.3, .3)]],
      u => thick * (1 - .48 * Math.sin(Math.PI * u))).ridges(5, .14, 5 + i).rough(.18, .6).sides(16).steps(56)
  })).marks('bark').tint('barkHi').shade('dark'))

export const vine = asks('kit.vine', { length: [.6, 2.4] }, ({ length }) => part('vine')
  .shape(variety(7, i => { const l = length[0] + (length[1] - length[0]) * i / 6, r = random('vine' + i); return tube([[0, -.1, 0], [r(-.1, .1), l * .35, r(-.1, .1)], [r(-.12, .12), l * .7, r(-.12, .12)], [0, l, 0]], u => .028 - .016 * u).sides(5) }))
  .tint('turf').shade('deep').tone('black').sway(.7)
  .emit(leaf({ length: .3, width: .13, curl: .8 }).tilt(between(50, 95)).size(between(.6, 1.2)), climb(7, { from: .25 })))

// A tree is a branch that emits branches.
// detail is the fineness of its blossoms: lower it for trees that are small or far away.
export const canopy = asks('kit.canopy', { levels: 4, spread: 32, bloom: ['flower', 'red'], detail: 3 }, ({ levels, spread, bloom, detail }) => {
  const blossom = part('blossom').shape(variety(5, i => orb({ size: .7, squash: .62, bumps: .34, seed: i, detail }))).marks('skin').fade('petal').tint(pick(...bloom)).shade('wine').size(between(.55, 1.25)).sway(.3)
  return part('branch').limit(levels)
    .shape(variety(6, i => { const r = random('branch' + i); return tube([[0, -.05, 0], [r(-.14, .14), .5, r(-.14, .14)], [r(-.2, .2), 1, r(-.2, .2)], [0, 1.6, 0]], u => .2 - .075 * u).sides(9).rough(.2, .3) }))
    .marks('bark').tint('wood').shade('stain')
    .emit('branch', tip(({ level, rng }) => level < 1 ? 3 : rng.int(2, 3), { spread }), b => b.size(({ rng }) => rng(.66, .82)).tilt(between(-14, 16)).turn(between(-30, 30)))
    .emit(blossom, scatter(({ level }) => level >= levels - 1 ? 5 : 0, { radius: .9 }), b => b.lift(between(1.1, 1.8)))
})

export const pebbles = () => boulder({ size: .3 }).as('pebble')

// ---------------------------------------------------------------- stranger things

// A stem that opens into a bell, with glowing threads inside.
export const trumpet = asks('kit.trumpet', { height: 3.4, mouth: .62 }, ({ height, mouth }) => part('trumpet')
  .shape(variety(5, i => { const r = random('trumpet' + i), s = r(.3, .9); return tube([[0, -.2, 0], [r(-.1, .1), height * .35, -.12], [r(-.15, .15), height * .75, s * .35], [0, height, s]], u => .12 - .05 * u + .05 * Math.max(0, .15 - u)).sides(10).steps(26) }))
  .marks('agate').tint('moss').shade('deep').fade('petal').sway(.5).size(between(.6, 1.15)).turn(between(0, 360))
  .emit(part('bell').shape(turned([[.06, 0], [.10, .18], [.17, .45], [.36, .74], [mouth, .86], [mouth * .9, .84], [.26, .68], [.08, .3], [.02, .22]]).ridges(9, .07).sides(27)).marks('skin').tone('strokes').tint('flower').shade('wine').fade('petal'), tip())
  .emit(part('thread').shape(variety(4, i => tube([[0, .2, 0], [.05, .6, 0], [.16 + .05 * i, 1.02 + .08 * i, 0]], .012).sides(4))).tint('light')
    .emit(part('bead').shape(orb({ size: .1, detail: 1 })).tint('flower').fade('light').glow(1), tip()), tip(7)))

// A drifting dome. The dome beats, and the threads follow it.
export const medusa = asks('kit.medusa', { size: 1, threads: 11 }, ({ size, threads }) => part('medusa')
  .shape(turned([[0, .62], [.30, .56], [.52, .34], [.60, .04], [.56, -.02], [.46, .1], [.2, .36], [0, .4]]).ridges(12, .035).sides(36))
  .marks('film').tint('petal').shade('water').fade('foam').size(size)
  .emit(part('heart').shape(orb({ size: .30, squash: 1.1, bumps: .2 })).tint('flower').fade('light').glow(.95).lift(.06))
  .emit(part('thread').shape(variety(6, i => { const r = random('thread' + i), l = r(1, 2.4); return tube([[0, 0, 0], [r(-.1, .1), -l * .3, r(-.05, .15)], [r(-.2, .2), -l * .65, r(-.1, .2)], [r(-.25, .25), -l, r(-.1, .3)]], u => .026 * (1 - u) + .006).sides(5) })).tint('foam').shade('petal').tone('white').sway(1.6), ring(threads, { radius: .48 }))
  .emit(part('rim').shape(orb({ size: .07, detail: 1 })).tint('light').fade('sun').glow(1).lift(.0), ring(18, { radius: .585 })))

// A pod that watches. Its lids open when something comes near.
export const pod = asks('kit.pod', { lids: 6 }, ({ lids }) => part('pod')
  .shape(orb({ size: .8, squash: .92, bumps: .08 })).marks('opal').tint('foam').shade('slate').size(between(.6, 1.1))
  .emit(part('iris').shape(turned([[0, 0], [.2, .02], [.24, .06], [.13, .1], [0, .09]]).ridges(16, .06).sides(32)).marks('agate').tint('flower').fade('light').shade('wine').glow(.35).lift(.70))
  .emit(part('lid').shape(blade({ length: .74, width: .52, curl: 1.5, belly: .55, fold: .2 })).marks('leaf').tone('strokes').tint('petal').fade('red').shade('wine').tilt(-8), ring(lids, { radius: .33 }), l => l.lift(.32)))

// Branches that stay in one plane, like a sea fan.
export const fan = asks('kit.fan', { levels: 6 }, ({ levels }) => part('fan').limit(levels)
  .shape(variety(5, i => { const r = random('fan' + i); return tube([[0, -.03, 0], [r(-.05, .05), .22, 0], [0, .46, 0]], u => .055 - .02 * u).sides(6) }))
  .tint(({ level }) => ['wine', 'red', 'red', 'flower', 'flower', 'petal', 'light'][level]).shade('wine').tone('strokes')
  .emit('fan', tip(2), f => f.turn(0).roll(({ i, rng }) => (i ? 1 : -1) * rng(14, 34)).size(({ rng }) => rng(.80, .94)))
  .emit(part('polyp').shape(orb({ size: .13, detail: 1 })).tint('light').fade('sun').glow(.7).where(({ level }) => level >= levels - 1), tip()))

// A frond that has not unrolled yet.
export const fiddlehead = asks('kit.fiddlehead', { height: 2.2 }, ({ height }) => part('fiddlehead')
  .shape(variety(4, i => {
    const r = random('fiddlehead' + i), R = r(.26, .42), stem = height * r(.8, 1.1)
    const rise = Array.from({ length: 5 }, (_, k) => [0, stem * k / 5, -.18 * Math.sin(k / 5 * Math.PI)])
    const roll = Array.from({ length: 18 }, (_, k) => { const a = k / 17 * Math.PI * 4.2, q = R * (1 - k / 17 * .86); return [.05 * k / 17, stem + q * Math.sin(a), R - q * Math.cos(a)] })
    return tube([...rise, ...roll], u => .075 - .045 * u).sides(8).steps(90)
  })).marks('skin').tone('rings').tint('moss').shade('under').fade('petal').sway(.4).size(between(.6, 1.2)).turn(between(0, 360))
  .emit(part('hair').shape(blade({ length: .2, width: .05, curl: .7 })).tint('mint').tilt(70), climb(34, { from: .2, to: .97, turn: 180 })))

// Plates of fungus that grow out of a wall.
export const fungus = () => part('fungus')
  .shape(variety(4, i => turned([[0, .02], [.3, .0], [.52, .05], [.55, .1], [.38, .17], [0, .2]]).ridges(5 + i, .09).sides(30)))
  .marks('agate').tint('petal').fade('light').shade('red').size(({ rng }) => { const s = rng(.35, 1.2); return [s, s * .8, s] })

// Discs along a stem, smaller towards the top.
export const pagoda = asks('kit.pagoda', { height: 4, discs: 7 }, ({ height, discs }) => part('pagoda')
  .shape(variety(3, i => { const r = random('pagoda' + i); return tube([[0, -.2, 0], [r(-.2, .2), height * .5, r(-.2, .2)], [r(-.3, .3), height, r(-.3, .3)]], u => .16 - .1 * u).sides(9) }))
  .marks('bark').tint('barkHi').shade('bark').size(between(.6, 1.2))
  .emit(part('disc').shape(turned([[.04, -.05], [.5, -.1], [.95, .0], [1, .06], [.6, .16], [.05, .3]]).ridges(7, .05).sides(30)).marks('cap').tone('rings').tint('water').shade('deep').fade('foam')
    .size(({ k }) => .95 - .72 * k).tilt(between(-6, 6)), climb(discs, { from: .3, to: 1 })))

// A glider with two wings that beat.
export const glider = () => {
  const wing = side => part('wing').shape(blade({ length: 1.15, width: .62, curl: .35, belly: .3, fold: .1 })).marks('leaf').tone('strokes').tint('petal').fade('red').shade('wine').turn(side * 90)
  return part('glider')
    .shape(tube([[0, 0, .55], [0, .05, .2], [0, .04, -.3], [0, 0, -1], [0, .02, -1.9]], u => .13 * Math.sin(Math.PI * Math.min(1, u * 1.5 + .12)) + .015).sides(9)).marks('skin').tint('foam').shade('slate').fade('flower')
    .emit(wing(1).tilt(84)).emit(wing(-1).tilt(84))
}

// Someone small, to show how large everything else is.
export const traveler = () => part('traveler')
  .emit(part('cloak').shape(turned([[.05, 0], [.27, .02], [.25, .2], [.17, .52], [.13, .68], [.09, .76]]).ridges(7, .07).sides(28)).marks('skin').tone('strokes').tint('flower').shade('wine').fade('petal').sway(.12))
  .emit(part('head').shape(orb({ size: .2 })).tint('ink').tone('black').lift(.74))
  .emit(part('hat').shape(turned([[.42, .0], [.40, .03], [.2, .12], [.06, .25], [0, .3]]).ridges(9, .03).sides(27)).marks('agate').tint('straw').shade('stain').fade('light').lift(.86).tilt(-6))
  .emit(part('roll').shape(tube([[-.17, 0, 0], [.17, 0, 0]], .085)).marks('bark').tint('mint').shade('under').lift(.56).push(-.2))
  .emit(part('staff').shape(tube([[0, 0, 0], [.02, .8, 0], [0, 1.45, .02], [.0, 1.55, .14]], .017).sides(5)).tint('bark').tone('black').emit(part('lamp').shape(orb({ size: .13, detail: 2 })).tint('light').fade('light').glow(1).lift(-.15), tip()), points([[.34, 0]]))

// Three arrows that show a part's own directions: x is red, y (up) is green, z (forwards) is blue.
export const axes = asks('kit.axes', { size: .8, pale: false }, ({ size, pale }) => {
  const arrow = (name, tint) => part(name).shape(tube([[0, 0, 0], [0, size, 0]], .018).sides(5)).tint(tint).shade(tint).glow(.5)
    .emit(part('head').shape(turned([[.05, 0], [.0, .14]], { smooth: false }).sides(8)).tint(tint).shade(tint).glow(.5), tip())
  const [up, side, front] = pale ? ['#bfe3cc', '#f2c0ba', '#bcd4f0'] : ['#5fd38a', '#ff5a5a', '#5aa0ff']
  return part('axes').emit(arrow('up', up)).emit(arrow('side', side).roll(-90)).emit(arrow('front', front).tilt(90))
})

// A piece of land, cut out so that its inside shows. It takes a terrain or any field.
export const land = asks('kit.land', { side: 16, cells: 128, deep: 2.5, round: false, tint: 'lawn', shade: 'under', rock: 'stone', trail: 0 }, (ground, { side, cells, deep, round, tint, shade, rock, trail }) => {
  const wet = kindOf(ground) === 'terrain' ? ground.flow : 0, height = kindOf(ground) === 'terrain' ? ground.height : ground
  return part('land').shape(slab(height, { side, cells, deep, round, wet, trail })).marks('land').tint(tint).shade(shade).fade(rock)
})

// One tile of land. In a tile it is as large as the tile. cells is the number of squares along a side, and may be a lambda.
export const patch = asks('kit.patch', { side: null, cells: null, skirt: 1, cut: false, margin: 1, lines: false, tint: 'lawn', shade: 'under', rock: 'stone', wet: 0, trail: 0 }, (land, { side, cells, skirt, cut, margin, lines, tint, shade, rock, wet, trail }) => {
  const cell = kindOf(land) === 'ground' ? land.cell : .5
  return part('patch').shape(c => {
    const wide = side ?? tileOf(c)?.side ?? fail('E152', 'kit.patch() does not know how large it is', 'Emit it in a tile, or give it a side, such as { side: 16 }.')
    return patchOf(land, { side: wide, cells: resolve(cells, c) ?? Math.round(wide / cell), at: [c.at.x, c.at.z], base: c.at.y, skirt, cut, margin, lines, wet, trail })
  }).marks('land').tint(tint).shade(shade).fade(rock)
})

// A drop of rain, wherever it is emitted: its way downhill, a bead that runs along it, and a mark where it stops.
export const drop = asks('kit.drop', { tint: 'light', seconds: 6 }, (ground, { tint, seconds }) => {
  const known = new Map()
  const way = at => {
    const key = at.x.toFixed(3) + ' ' + at.z.toFixed(3)
    if (!known.has(key)) {
      const p = trace(ground, [at.x, at.z]).map(([x, y, z]) => [x - at.x, y - at.y + .05, z - at.z])
      if (p.length < 3) p.push([.01, p[0][1], 0], [.02, p[0][1], 0])
      known.set(key, { curve: curve(p), steps: p.length, end: p.at(-1) })
    }
    return known.get(key)
  }
  return part('drop')
    .shape(({ at }) => tube(way(at).curve, .04).steps(Math.min(240, way(at).steps)).sides(5)).tint(tint).shade(tint).glow(.7)
    .emit(part('end').shape(orb({ size: .2, detail: 1 })).tint('red').shade('red').fade('flower').glow(.5).follow(({ up }) => way(up.at).end))
    .emit(part('bead').shape(orb({ size: .15, detail: 1 })).tint(tint).fade(tint).glow(1).follow(live(({ t, up }) => way(up.at).curve((t / seconds + up.i * .37) % 1))))
})

// ---------------------------------------------------------------- things that somebody lives in, walks on or finds the way by

const glow = (name, size) => part(name).shape(turned([[0, .0], [size, .0], [size * 1.12, .04], [size * .9, .09], [0, .07]]).sides(24)).tint('flower').fade('light').glow(.9)

// A house grown from a gourd: ribs, a round door, lit windows and a curled stem.
export const gourd = asks('kit.gourd', { size: 1 }, ({ size }) => part('gourd')
  .shape(turned([[.10, -.12], [.62, -.02], [1.02, .34], [1.10, .80], [.92, 1.26], [.56, 1.58], [.44, 1.82], [.52, 2.08], [.42, 2.36], [.18, 2.54], [0, 2.56]]).ridges(9, .07).sides(63))
  .marks('agate').grain(.45).tint('petal').shade('wine').fade('flower').size(between(size * .8, size * 1.15))
  .emit(glow('door', .34).push(1.14).lift(.50).tilt(88))
  .emit(part('frame').shape(tube(Array.from({ length: 13 }, (_, k) => [.42 * Math.sin(k / 12 * 2 * Math.PI), .42 * Math.cos(k / 12 * 2 * Math.PI), 0]), .07).sides(8).steps(40)).marks('bark').tint('barkHi').shade('dark').push(1.12).lift(.50))
  .emit(part('step').shape(stone({ width: .8, height: .16, depth: .5, cuts: 8, block: 3, seed: 5 })).marks('stone').tint('stone').push(1.35).lift(-.02))
  .emit(glow('window', .13), points([[0, 0, 62], [0, 0, -58], [0, 0, 148]]), w => w.push(1.03).lift(1.08).tilt(70))
  .emit(glow('attic', .10).push(.535).lift(2.06).tilt(88))
  .emit(part('stem').shape(tube([[0, 2.48, 0], [.02, 2.78, .02], [.16, 3.0, .04], [.36, 2.98, .02], [.42, 2.84, 0]], u => .085 - .05 * u).sides(9)).marks('bark').tint('moss').shade('deep')
    .emit(leaf({ length: .8, width: .42, curl: 1.1 }).turn(60).tilt(70).lift(2.6))))

// A house in an empty shell. The light comes out of its mouth.
export const shell = asks('kit.shell', { size: 1 }, ({ size }) => part('shell')
  .shape(coil({ turns: 3.2, growth: 2.2, size: 1.15, open: .52 }).ridges(11, .05)).marks('agate').grain(1.9).tint('stone').fade('petal').shade('bark').lift(.95 * size).size(between(size * .85, size * 1.15))
  .emit(part('hearth').shape(orb({ size: .86, squash: .9, detail: 2 })).tint('flower').fade('light').glow(.85).lift(-.66), tip())
  .emit(glow('door', .27).push(.50).lift(-.72).tilt(86))
  .emit(glow('window', .09), points([[0, 0], [0, 0], [0, 0]]), w => w.push(({ i }) => .46 - .05 * i).roll(0).lift(({ i }) => [-.42, -.02, .36][i]).follow(({ i }) => [[-.74, 0, 0], [-.86, 0, 0], [-.70, 0, 0]][i]).tilt(86)))

// The empty shell of the island of chapter 26, as a small one: turns that get smaller as they rise, a mouth that looks to the right, dark openings, and moss on its ledges. wide: how many meters from side to side.
export const whorl = asks('kit.whorl', { wide: 24, light: 0 }, ({ wide, light }) => {
  const size = wide / 2.75, growth = 1.74, open = .52, rise = 1.3, foot = size * 1.44, spot = (a, up, out = 1) => { const r = size * growth ** (a / 360), w = open * r * out, q = a * Math.PI / 180, b = up * Math.PI / 180, far = r + w * Math.cos(b); return [far * Math.sin(q), foot - rise * r + w * Math.sin(b), far * Math.cos(q), a] }, some = (n, from, step, up, out) => aloft(Array.from({ length: n }, (_, i) => spot(from - step * i, up, out)))
  const k = ({ i }, step, from) => growth ** ((from - step * i) / 360)
  return part('whorl')
    .emit(part('turns').shape(coil({ turns: 3.6, growth, size, open, rise }).ridges(26, .035)).marks('stone').grain(1.3).tint('light').fade('stone').shade('range').tilt(90).lift(foot))
    .emit(part('lip').shape(tube(Array.from({ length: 25 }, (_, i) => { const a = i / 24 * 2 * Math.PI; return [size * .05 * Math.sin(2 * a), foot - rise * size + size * .55 * Math.sin(a), size + size * .55 * Math.cos(a)] }), size * .075).steps(48).sides(8)).marks('stone').tint('light').fade('petal').shade('range'))
    .emit(part('mouth').shape(orb({ size: size * .1, squash: .34, detail: 2 })).tint('ink').fade('stain').tilt(90).glow(light).size(c => k(c, 31, -24)), some(26, -24, 31, 14, .99))
    .emit(part('ledge').shape(orb({ size: size * .3, squash: .42, bumps: .3, detail: 2 })).marks('mossy').tint('moss').fade('mint').size(c => k(c, 67, -40) * (.75 + .5 * c.rng())), some(11, -40, 67, 78, .93))
})

// Stones that somebody piled up, each smaller than the one below. detail is the fineness of the stones: lower it for a long row.
export const cairn = asks('kit.cairn', { stones: 6, size: 1, detail: 4 }, ({ stones, size, detail }) => part('cairn')
  .emit(part('rock').shape(variety(6, i => stone({ width: .74, height: .30, depth: .60, cuts: 9, block: 3, soft: .1, seed: 60 + i }).steps(detail))).marks('stone').tint('stone').turn(({ rng }) => rng(360)).tilt(({ rng }) => rng(-7, 7)).roll(({ rng }) => rng(-7, 7)).size(({ k }) => 1 - .62 * k), points(Array.from({ length: stones }, () => [0, 0])), r => r.lift(({ i }) => { let y = 0; for (let q = 0; q < i; q++) y += .25 * (1 - .62 * q / Math.max(1, stones - 1)); return y }))
  .emit(part('seedlight').shape(orb({ size: .16, detail: 1 })).tint('light').fade('sun').glow(1).lift(stones * .175 + .06))
  .size(between(size * .8, size * 1.2)))

// A stone with a ring on its head, and a light in the ring.
export const ringstone = asks('kit.ringstone', { height: 2.2 }, ({ height }) => part('ringstone')
  .shape(variety(4, i => stone({ width: height * .24, height, depth: height * .17, taper: .35, cuts: 14, seed: 80 + i }))).marks('stone').tint('stone').tilt(between(-5, 5)).size(between(.85, 1.15))
  .emit(part('ring').shape(tube(Array.from({ length: 13 }, (_, k) => [.36 * Math.sin(k / 12 * 2 * Math.PI), height * .80 + .34 - .36 * Math.cos(k / 12 * 2 * Math.PI), 0]), .075).sides(10).steps(48)).marks('stone').tint('slate').shade('ridge')
    .emit(part('eye').shape(orb({ size: .20, detail: 2 })).tint('flower').fade('light').glow(1).lift(height * .80 + .24))))

// A stalk with a lit bell, to stand beside a path. It leans over the way it faces.
export const lamp = asks('kit.lamp', { height: 1.7 }, ({ height }) => part('lamp')
  .shape(variety(5, i => { const r = random('lamp' + i); return tube([[0, -.1, 0], [r(-.05, .05), height * .5, -.10], [r(-.05, .05), height * .92, .02], [0, height, .26], [0, height * .90, .46]], u => .055 - .03 * u).sides(7).steps(26) })).marks('bark').tint('moss').shade('deep').size(between(.85, 1.15))
  .emit(part('bell').shape(turned([[.05, 0], [.17, .05], [.23, .20], [.20, .34], [.10, .40], [0, .40]]).ridges(7, .08).sides(28)).tint('flower').fade('light').glow(.95), tip()))

// A flat stone to step on.
export const slate = asks('kit.slate', { size: 1 }, ({ size }) => part('slate')
  .shape(variety(6, i => stone({ width: .62 * size, height: .13, depth: .48 * size, cuts: 10, block: 3.4, soft: .05, seed: 90 + i }))).marks('stone').tint('stone').size(between(.8, 1.15)).turn(between(-40, 40)))

// Three roots, braided into a bridge along z. rise is how high it bends.
// At a crossing it reads the width of the water, and spans it.
export const rootbridge = asks('kit.rootbridge', { span: 6, rise: 1.1, thick: .2 }, ({ span, rise, thick }) => {
  const strand = (k, wide, t, up) => { const long = Math.max(1.2, up?.wide ?? span), high = rise * Math.min(1, long / span); return Array.from({ length: 13 }, (_, q) => { const u = q / 12, a = 2 * Math.PI * (u * Math.max(1, Math.round(long / 4)) + k / 3); return [wide * Math.sin(a), -.35 + (high + .35) * Math.sin(Math.PI * u) ** .8 + t * .55 * Math.cos(a), (u - .5) * (long + 1.6)] }) }
  return part('rootbridge')
    .emit(part('root').shape(({ i, up }) => tube(strand(i, .42, thick, up), u => thick * (1.25 - .5 * Math.sin(Math.PI * u))).ridges(5, .12, 7).rough(.12, .7).sides(12).steps(64)).marks('bark').tint('wood').shade('stain'), points([[0, 0], [0, 0], [0, 0]]))
    .emit(part('rail').shape(({ i, up }) => tube(strand(i, .1, .05, up).map(([x, y, z], q) => [(i ? 1 : -1) * (.62 + x), y + .55 * Math.sin(Math.PI * q / 12) + .02, z]), .05).rough(.1, .8).sides(7).steps(48)).marks('bark').tint('wood').shade('stain'), points([[0, 0], [0, 0]]))
    .emit(part('knot').shape(({ i }) => tube([[-.62, 0, 0], [0, .05, 0], [.62, 0, 0]], .045).sides(6)).marks('bark').tint('wood').shade('stain').follow(({ i, up }) => { const u = (i + 1) / 8, long = Math.max(1.2, up?.wide ?? span), high = rise * Math.min(1, long / span); return [0, -.02 + (high + .35) * Math.sin(Math.PI * u) ** .8 - .2, (u - .5) * (long + 1.6)] }), points(Array.from({ length: 7 }, () => [0, 0])))
})

// Old growth, giants, small life, remains and old machines have a file of their own.
export * from './wilds.js'

// Chapter 4: a creeper, and what is left of some machines.
export * from './walkers.js'

// Those who walk through the chapter on joints: a pack animal, a ferry that wakes up, and the mother of the gourds.
export * from './wayfarers.js'
export * from './dwellers.js'

// Chapter 10: a long animal that lies wound around something.
export * from './coils.js'

// Chapter 13: the parts of bodies that the sea has left on the beach.
export * from './foundlings.js'

// Those who are soft: one skin around a body that is made of many pieces.
export * from './soft.js'

// Chapter 14: a tree that stores water, moss, midges, jars, and whatever else shows how much it holds.
export * from './keepers.js'

// Chapter 16: a needle whose shadow tells the hour.
export * from './needle.js'

// Chapter 25: what small people have made, used and left behind, and the harp, the bridge and the lift of the last walk.
export { hat, furrow, cup, bench, fireplace, ropecoil, ladder, pegs, boat, seedflower, feathergrass, glowthread, waymark, neighbor, terraces, harp, halfbridge, lift, ropecorner, nightcamp, lamptail } from './belongings.js'

// Chapter 18: the small islands that are judged.
export { islet } from './islets.js'
// Water that comes down from a rock: kit.fall([x, y, z], [x, y, z], { wide }).
export { fall } from './torrent.js'
// What stands on the islet of chapter 27.
export { chimney, hut, spring, jetty, stilthouse, mill, capling } from './homestead.js'
export { tussock, broadleaf, fernlet, bramble, blooms, oats, reedbed, mosscushion, litter, shingle, toadring, stump, fallenbranch, creeproot, climber, hangroot, vinespan, crag, crack, mossrock, umbrella, greattree, stilttree, fernpalm, thicket, tubes, bottletree, spire } from './undergrowth.js'
// What grows in the building that nobody ever told to stop (growths.js).
export { cabletree, cablestump, knot, fusefruit, tagbush, aerial, valve, ribbonfern, dish, fibre, mat, crust, podsac, capstack, hosevine, threads, deadling, scrap, rebar, legtree, leantree } from './growths.js'
export { cablegate, switchboard, ninedish, cablespan, cablelog, piperoof, woodlight } from './cablewood.js'
export { pumps, sunkmast, raft, sticklamp } from './sumpworks.js'

// What grows in the valley of Ninety-Nine.
export { combtree, eldest, wettree, partedway, headhair } from './combedwood.js'
export { redlily, redlilies } from './lilies.js'
export { hairrow, hairstubble, hairrack, hairstack } from './fieldhair.js'
export { arm } from './arms.js'
export { facetree, persimmon } from './blacktrees.js'
export { fingergrove, proppedpine, gourdrow, handivy, lidcaps, lotusleaf, fernshoots, crossroots, namemoss } from './oddgreen.js'
