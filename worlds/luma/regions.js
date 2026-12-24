// The six regions. Each is about 90 meters wide, with land, light, plants, animals and a landmark of its own. All of a region is built before
// anybody sees it: growing the land while somebody walks would cost single steps of up to 100 ms. An arch leads to the region before, and one to the next.
import { part, points, scatter, over, live, field, hills, mound, wave, ground as mesh, place, makeRoom, distanceTo, kit, flora, wonders,
  tube, orb, graze, stay, shy, sitOn, sail, afloat, wander, match, away, roam, outOf } from '../lib/reverie.js'

export const EYES = 1.65                                      // height of the eyes, in meters: the library's traveler is as tall as a person
export const PINS = 12                                        // so many notes can be seen in one region: the newest ones
export const REACH = 45                                       // so far from the middle one can walk
const GATE = 38, EDGE = 54, TURN = Math.PI / 180
const ease = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
const some = (low, high) => ({ rng }) => rng(low, high)
const by = (x, z, list, more = 0) => list.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + more)

// What nobody can walk through. solid() finds the exact places.
const SOLIDS = 'elder oldtree treefern boulder monolith beacon capsule pacer mast dish canopy lamp trumpet nurselog cairn camp ribs hull husk pipes drowser rootspan door'.split(' ')

/**
 * land: the heights as a field. It sinks to 0 towards the edge, where the library's own land begins. water: its level, or null.
 * at: where the landmark stands. gates: the directions of the two arches, in degrees: to the region before, and to the next.
 */
/** The newest notes of the wearer: a stick with a light on it. told.pins says where. zero: the height of the ground at 0, 0. */
export function pinned(told, zero) {
  const pin = part('pin').emit(part('stick').shape(tube([[0, 0, 0], [.02, .5, 0], [0, .9, .02]], .014).sides(5)).tint('bark')).emit(part('light').shape(orb({ size: .09, detail: 1 })).tint('light').fade('flower').glow(1).lift(.95))
  return [pin.follow(live(({ i }) => { const p = told.pins[i]; return p ? [p[0], p[1] - zero, p[2]] : [0, -60, 0] })), points(Array.from({ length: PINS }, () => [0, 0]))]
}
function region(told, { title, saying, palette, land: raw, water = null, wonder, at, gates, light, life }) {
  const doors = gates.map(a => { const x = GATE * Math.sin(a * TURN), z = GATE * Math.cos(a * TURN); return { x, z, turn: a } })
  const flat = field(({ at: { x, z } }) => 1 - ease(REACH - 4, EDGE - 1, Math.hypot(x, z)))
  const roomy = makeRoom(raw.times(flat), wonder, at.slice(0, 2))
  const land = mesh(roomy).area(2 * EDGE, 2 * EDGE * 2), high = land.floor.at
  const paths = doors.map(d => distanceTo([[d.x, d.z], [d.x * .55 + at[1] * .12, d.z * .55 - at[0] * .12], [at[0] * .55, at[1] * .55]]))
  const path = field(({ at: { x, z } }) => Math.min(...paths.map(p => p.at(x, z))))
  // Where something may grow: not in the arches, not on the path, not in the landmark, not in deep water.
  const kept = [[...at.slice(0, 2), wonder.space.radius * .9], ...doors.map(d => [d.x, d.z, 4])]
  const dry = (x, z, more = .15) => water === null || high(x, z) > water + more
  const free = (more = 0, wide = 1.1) => ({ at: { x, z } }) => dry(x, z) && by(x, z, kept, more) && path.at(x, z) > wide + more * .5 && Math.hypot(x, z) < EDGE - 4
  const shore = ({ at: { x, z } }) => water !== null && high(x, z) > water - .45 && high(x, z) < water + .08
  const arch = kit.arch({ span: 5, height: 4.4, thick: .42 }).as('door').emit(kit.lantern({ drop: [.4, .5] }).size(1.2), points([[0, 0]]), l => l.lift(4.3))
  // A note that somebody left: a stick with a light. follow() is measured from the middle of the land, which stands on the ground.
  let where = place(palette).ground(land, { trail: path.band(1.5, .4) })
  if (water !== null) where = where.water(water, ({ aslant }) => aslant.power(5).mix('water', 'haze'))          // no mirror: that would be the whole region once more for each eye
  where = light(where.from(doors[0].x, 1, doors[0].z).look(...[at[0], 6, at[1]]).lens(50).extent(24).lamps('light', 'bell', 'lantern', 'bulb', 'bead'))
  const world = life({ part: part('region').emit(wonder, points([at])).emit(arch, points(doors.map(d => [d.x, d.z, d.turn]))), free, shore, high, dry, kept })
    .emit(...pinned(told, high(0, 0)))
    .emit(part('traveler').act(() => null), points([[0, 0]]))                       // the animals look out for a traveler. The page puts it where the wearer is
  return { title, saying, water, land, high, dry, doors, wonder: { at, title: wonder.title, radius: wonder.space.radius }, part: world, where }
}

const herd = (size = 1) => kit.coneback({ size }).as('coneback')

export const REGIONS = {
  // ---------------------------------------------------------------- morning on the pasture
  pasture: told => region(told, {
    title: 'The Open Pasture', saying: 'It stays open because somebody eats every young tree.', palette: 'Spore Reach',
    land: hills({ size: 26, height: 2.6, seed: 9 }).plus(wave({ length: 44, turn: 70, height: .8 })), wonder: wonders.village(), at: [-8, -20, 20], gates: [150, 15],
    light: w => w.sun(-52, 24).mist(.55).motes(90).skyline({ hills: 1 }),
    life: ({ part: p, free }) => p
      .emit(herd().act(graze({ range: 7, eat: [10, 24] }), away('coneback', 2, 6)), points([[7, 6, 52], [14, -4, 236], [-16, 12, 120], [22, 12, 10]]))
      .emit(kit.coneback({ size: .42, plates: 44, young: 1 }).as('calf').act(stay('coneback', { within: 4.6 })).keep(outOf('coneback', 2.8)), points([[9, 8.6, 40], [12, -1, 215]]))
      .emit(kit.picker().act(sitOn('plate', { rest: [4, 12] })), scatter(9, { radius: 12 }).move(10, 2, 2))
      .emit(kit.raincarrier().detail(.6).act(graze({ speed: .8, range: 12 })), points([[-26, -2, 60]]))
      .emit(kit.drowser({ trees: 5 }).detail(.4), points([[25, -22, 30]]))
      .emit(kit.garland({ floats: 15 }).turn(-14), points([[2, 24], [-24, 22, 60]]), g => g.lift(1.5))
      .emit(kit.dish({ reeds: 24 }), points([[-20, -26, 40]]))
      .emit(kit.nest(), points([[17, 17]]))
      .emit(kit.whirl({ size: .8 }).act(wander(2), match('whirl', 1.5, 3), away('whirl', 3, .8), roam([5, 2.6, 14], { radius: 5 })), scatter(12, { radius: 4 }).move(5, 2, 14))
      .emit(kit.parasol().where(free(1)), scatter(16, { radius: 44, inner: 8, apart: 6 }))
      .emit(kit.boulder().detail(.3).size(some(.6, 1.6)).where(free(1)), scatter(20, { radius: 46, inner: 8, apart: 5 }))
      .emit(kit.grass({ length: .8 }).where(free()), scatter(2300, { radius: 47, apart: .55 })),
  }),
  // ---------------------------------------------------------------- noon under the old trees
  forest: told => region(told, {
    title: 'The Moss Cathedral', saying: 'Warm, green, and older than the paths.', palette: 'Moss Cathedral',
    land: hills({ size: 20, height: 2.8, layers: 3, seed: 4 }), wonder: wonders.ship(), at: [4, -16, 10], gates: [-60, 80],
    light: w => w.sun(17, 40).mist(.9).motes(260).skyline({ hills: .6 }),
    life: ({ part: p, free }) => p
      .emit(kit.elder({ height: 21, leaves: 5 }).detail(.35).size(some(.8, 1.25)).where(free(2.5)), scatter(15, { radius: 47, inner: 9, apart: 11 }))
      .emit(kit.nurselog().detail(.6), points([[13, 9, -20], [-20, 6, 70], [24, -20, 130]]))
      .emit(kit.treefern().detail(.4).where(free(1.5)), scatter(26, { radius: 45, inner: 6, apart: 5 }))
      .emit(kit.parasol().where(free(.8)), scatter(26, { radius: 42, inner: 5, apart: 3 }))
      .emit(herd(1.1).act(graze({ range: 6 }), away('coneback', 2, 6)), points([[10, 22, 258], [-14, 20, 20]]))
      .emit(kit.lodger({ size: .9, home: 'shell' }).act(graze({ speed: .4, range: 2 }), shy('traveler', { within: 2.2 })), points([[15, 11.6, 80], [-17, 8, 150], [3, 9, 20]]))
      .emit(kit.whirl({ size: .9 }).act(wander(2), match('whirl', 1.5, 3), away('whirl', 3, .8), roam([-4, 3, 10], { radius: 4 })), scatter(12, { radius: 3.4 }).move(-4, 2, 10))
      .emit(kit.beam({ length: 20, width: 1.8, strength: .4 }), points([[-6, 12], [-2, 15], [16, 2], [-24, -12]]))
      .emit(kit.offering(), points([[-9, 27, 40]]))
      .emit(kit.ember({ size: .7, within: 3.2, glow: 9 }).where(free(0, .3)), scatter(110, { radius: 26, apart: 1 }))
      .emit(kit.fiddlehead().detail(.4).where(free()), scatter(110, { radius: 45, inner: 3, apart: 2 }))
      .emit(kit.boulder().detail(.3).size(some(.6, 1.5)).where(free(1)), scatter(22, { radius: 46, inner: 6, apart: 5 }))
      .emit(kit.grass().where(free()), scatter(1500, { radius: 47, apart: .6 })),
  }),
  // ---------------------------------------------------------------- afternoon in the shallows
  bay: told => region(told, {
    title: 'The Opal Shallows', saying: 'Knee-deep to the horizon. The large ones wade.', palette: 'Opal Shallows', water: 0,
    land: hills({ size: 15, height: 2.3, layers: 3, seed: 6 }).plus(mound({ at: [0, 4], height: 1.1, radius: 24 })).minus(.55), wonder: wonders.choir(), at: [6, -14, 0], gates: [-120, 40],
    light: w => w.sun(34, 16).planet(-30, 27, .15).mist(.6).motes(120).skyline({ hills: .5 }),
    life: ({ part: p, free, shore, dry }) => { const wet = ({ at: { x, z } }) => !dry(x, z, -.25); return p
      .emit(kit.raincarrier().detail(.6).act(graze({ speed: .7, range: 9 })), points([[-17, -13, 215], [24, 6, 30], [-6, 30, 120]]))
      .emit(kit.picker().act(sitOn('plate')), scatter(5, { radius: 10 }))
      .emit(kit.rootspan({ span: 20, height: 7.5 }).detail(.6), points([[-22, 8, 44]]))
      .emit(kit.dish({ size: .9, reeds: 24 }), points([[17, 16, 48]]))
      .emit(kit.pipes({ length: 12 }).lift(1.4).roll(5), points([[-12, 16, 24]]))
      .emit(kit.sailer({ size: 1.1 }).act(sail({ reach: 2.5 })).keep(afloat()).where(wet), scatter(60, { radius: 44, apart: 3 }))
      .emit(kit.lodger({ home: 'shell' }).act(graze({ speed: .4, range: 2 }), shy('traveler', { within: 2.2 })).where(free()), scatter(7, { radius: 24, inner: 5, apart: 5 }))
      .emit(kit.print({ size: 1.1 }).where(free(0, 0)), scatter(9, { radius: 24, apart: 3 }))
      .emit(kit.parasol({ height: 2 }).where(free(.6)), scatter(18, { radius: 40, inner: 5, apart: 4 }))
      .emit(kit.reed({ height: 1.7 }).where(shore), scatter(1500, { radius: 46, apart: .4 }))
      .emit(kit.lily().where(wet), scatter(110, { radius: 40, apart: 1.6 }))
      .emit(kit.grass({ length: .7 }).where(free()), scatter(1300, { radius: 46, apart: .55 })) },
  }),
  // ---------------------------------------------------------------- evening in the desert
  basin: told => region(told, {
    title: 'The Vermilion Basin', saying: 'What was large has lain down here.', palette: 'Vermilion Basin',
    land: hills({ size: 24, height: 3.4, layers: 2, seed: 23 }).plus(wave({ length: 9, turn: 30, height: .22 })), wonder: wonders.eye(), at: [10, -12, 30], gates: [-150, -20],
    light: w => w.sun(-34, 15).planet(24, 24, .2).mist(.5).motes(140).skyline({ hills: 1.3 }),
    life: ({ part: p, free }) => p
      .emit(kit.ribs({ length: 24, height: 8 }), points([[-16, 6, 28]]))
      .emit(kit.ribs({ length: 13, height: 4.4, skin: .2 }), points([[24, 18, 110]]))
      .emit(kit.capsule(), points([[-20, -20, 20]]))
      .emit(kit.pacer({ size: 1.5 }), points([[22, -4, -28]]))
      .emit(kit.pipes({ length: 18 }).lift(.3), points([[2, 26, 8]]))
      .emit(kit.husk({ length: 11 }), points([[-4, -30, 60]]))
      .emit(kit.camp(), points([[-13, 3, 24]]))
      .emit(kit.delver({ within: 5 }).where(free()), scatter(12, { radius: 3.6, apart: 1 }).move(6, 0, 12))
      .emit(kit.delver({ within: 5, height: .8 }).where(free()), scatter(9, { radius: 3, apart: .9 }).move(-26, 0, -8))
      .emit(kit.glider().lift(11), scatter(8, { radius: 24, apart: 5 }))
      .emit(kit.lodger({ home: 'shell' }).act(graze({ speed: .4, range: 3 }), shy('traveler', { within: 2.4 })).where(free()), scatter(6, { radius: 28, inner: 6, apart: 6 }))
      .emit(kit.trumpet().where(free(1)), scatter(22, { radius: 44, inner: 6, apart: 4 }))
      .emit(kit.boulder().detail(.3).size(some(.6, 2.2)).where(free(1.6)), scatter(38, { radius: 47, inner: 6, apart: 4 }))
      .emit(kit.grass({ length: .55 }).where(c => free()(c) && Math.sin(c.at.x * .21) * Math.cos(c.at.z * .17) > .25), scatter(1500, { radius: 46, apart: .5 })),
  }),
  // ---------------------------------------------------------------- night, with lights
  night: told => region(told, {
    title: 'The Night Bloom', saying: 'The ground remembers who walks here, and glows.', palette: 'Night Bloom', water: -.9,
    land: hills({ size: 17, height: 2.4, layers: 3, seed: 11 }), wonder: wonders.flower(), at: [-4, -14, 10], gates: [120, -70],
    light: w => w.sun(14, 17).mist(.45).motes(300).skyline({ hills: .8 }),
    life: ({ part: p, free, shore }) => p
      .emit(flora.oldtree.seed(6).order('largest').budget(620).dress({ Crown: kit.crown({ leaves: 34 }) }).size(.5)
        .emit(kit.lantern({ drop: [1, 5] }).size(some(1.2, 1.7)), over('Limb', 20, { face: 'down', below: 14 })), points([[17, 6]]))
      .emit(kit.drowser({ trees: 5 }).detail(.4), points([[-24, 10, 200]]))
      .emit(kit.beacon({ height: 2.6 }), points([[8, 24, 30], [-22, -24, 10]]))
      .emit(kit.lamp({ height: 1.7 }).where(free(0, .8)), scatter(14, { radius: 40, inner: 5, apart: 9 }))
      .emit(kit.ember({ size: .9, within: 3.4, glow: 9 }).where(free(0, 0)), scatter(520, { radius: 34, apart: .8 }))
      .emit(kit.delver().where(free()), scatter(9, { radius: 3, apart: .9 }).move(6, 0, 12))
      .emit(kit.husk({ length: 9, wide: 1.1 }), points([[20, -18, 58]]))
      .emit(kit.medusa({ size: .8 }).lift(live(({ t, i }) => 4 + i % 4 + .4 * Math.sin(.5 * t + 2 * i))), scatter(16, { radius: 38, inner: 6, apart: 7 }))
      .emit(kit.fiddlehead().detail(.4).where(free()), scatter(70, { radius: 44, inner: 5, apart: 3 }))
      .emit(kit.reed({ height: 1.7 }).where(shore), scatter(500, { radius: 46, apart: .5 }))
      .emit(kit.grass({ length: .6 }).where(free()), scatter(1200, { radius: 46, apart: .6 })),
  }),
  // ---------------------------------------------------------------- morning in the snow
  tundra: told => region(told, {
    title: 'The Glass Tundra', saying: 'Wind, and a horn that somebody has strung.', palette: 'Glass Tundra', water: -1.1,
    land: hills({ size: 28, height: 3.2, layers: 2, seed: 12 }), wonder: wonders.note(), at: [2, -18, -20], gates: [60, -160],
    light: w => w.sun(-48, 20).mist(.7).motes(320).skyline({ hills: 1.2 }),
    life: ({ part: p, free }) => p
      .emit(kit.hull({ plates: .38 }).detail(.7), points([[-20, 8, 24]]))
      .emit(kit.mast({ vines: 20 }).detail(.6), points([[22, -10, -12], [27, 4, 30]]))
      .emit(kit.ribs({ length: 19, skin: 0 }), points([[16, 20, 70]]))
      .emit(kit.garland({ floats: 13 }), points([[-10, 26, 20], [10, -34, 80], [-30, -12, 130]]), g => g.lift(2))
      .emit(kit.raincarrier({ garden: 0 }).detail(.6).act(graze({ speed: .8, range: 12 })), points([[-8, 12, 60]]))
      .emit(kit.elder({ height: 15, leaves: 0 }).detail(.35).where(free(2.5)), scatter(6, { radius: 46, inner: 16, apart: 14 }))
      .emit(kit.cairn(), points([[6, 10], [-16, -24], [30, 20]]))
      .emit(kit.lodger({ size: .8, home: 'shell' }).act(graze({ speed: .3, range: 2 }), shy('traveler', { within: 2.2 })).where(free()), scatter(5, { radius: 26, inner: 6, apart: 6 }))
      .emit(kit.boulder().detail(.3).size(some(.6, 2)).where(free(1.4)), scatter(44, { radius: 47, inner: 6, apart: 3.5 }))
      .emit(kit.grass({ length: .5 }).where(c => free()(c) && Math.sin(c.at.x * .19 + 1) * Math.cos(c.at.z * .23) > .2), scatter(1300, { radius: 46, apart: .5 })),
  }),
}
export const ORDER = Object.keys(REGIONS)

const CELL = .3
/**
 * Where nobody can walk: every place that a corner of something solid touches between the knee and the head, in squares of 30 centimeters.
 * Gives solid(x, z): the circles around a place, as [x, z, radius]. Animals are asked where they are now.
 */
export function solids({ graph, high, title, positionsOf }) {
  const taken = new Set(), animals = [], wide = { coneback: 1.7, calf: .8, porter: 1.3, 'small porter': .6, tidewalker: .6, wanderer: .45, gleaner: .4, lodger: .5, gourdmother: 1.5 }
  graph.each(node => {
    if (wide[node.name] && node.self) { animals.push(node); return }
    let top = node; while (top.up?.up) top = top.up
    if (top.name !== title && !SOLIDS.includes(top.name)) return
    const at = positionsOf(node); if (!at) return
    const m = node.matrix
    for (let i = 0; i < at.length; i += 3) {
      const x = m[0] * at[i] + m[4] * at[i + 1] + m[8] * at[i + 2] + m[12], y = m[1] * at[i] + m[5] * at[i + 1] + m[9] * at[i + 2] + m[13], z = m[2] * at[i] + m[6] * at[i + 1] + m[10] * at[i + 2] + m[14]
      const up = y - high(x, z); if (up > .45 && up < 1.8) taken.add(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL))
    }
  })
  return function* (x, z) {
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL)
    for (let a = i - 2; a <= i + 2; a++) for (let b = j - 2; b <= j + 2; b++) if (taken.has(a * 4096 + b)) yield [(a + .5) * CELL, (b + .5) * CELL, .42]
    for (const { self, name } of animals) yield [self.at.x, self.at.z, wide[name]]
  }
}
