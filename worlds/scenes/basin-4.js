// The weather: 80 days of rain, light until day 260, and then 100 days of darkness.
const rainOn = day => day % 360 < 80 ? 4 : 0
// The light of a day is enough for 4 sugar.
const lightOn = day => day % 360 < 260 ? 4 : 0
// Below 20, the pool draws back, and only a share of the shore is still wet.
const wet = pool => Math.min(1, pool.water / 20)
const breath = { 'sky.water': 1, 'sky.light': 2 }

const life = web()
  .who('sky', { water: 5000, light: 90000 })
  .who('pool', { water: 0 }, it => it
    .most('water', 100)
    .takes('sky.water', ({ day }) => rainOn(day))
    .gives('sky.water', ({ self }) => 0.02 * self.water))
  .who('tree', { water: 24, sugar: 5 }, it => it
    .most('water', 60).most('sugar', 10)
    .takes('pool.water', ({ pool }) => 0.02 * pool.water)
    .takes('moss.sugar', ({ moss }) => 0.01 * moss.sugar)
    .burns('sugar', breath, 0.12))
  .who('moss', { water: 2, sugar: 4 }, it => it
    .most('water', ({ self }) => self.sugar / 2)
    .takes('pool.water', ({ self, pool }) => 0.05 * self.sugar * wet(pool))
    .takes('tree.water', 0.2)
    .makes('sugar', { water: 1, 'sky.light': 2 },
      ({ self, day }) => Math.min(0.2 * self.sugar, lightOn(day)))
    // In the dark, light comes from the embers.
    .makes('sugar', { water: 1, 'embers.light': 2 }, ({ self }) => 0.2 * self.sugar)
    .burns('sugar', breath, ({ self }) => 0.1 + 0.025 * self.sugar))
  .who('midges', { sugar: 10 }, it => it
    // The last 10 sugar of the moss are out of reach for them.
    .takes('moss.sugar', ({ self, moss, pool }) =>
      0.01 * self.sugar * Math.max(0, moss.sugar - 10) * wet(pool))
    // While the pool is dry they rest as eggs, and hardly burn anything.
    .burns('sugar', breath, ({ self, pool }) => (0.005 + 0.1 * wet(pool)) * self.sugar))
  .who('embers', { sugar: 10, light: 0 }, it => it
    .most('sugar', 40)
    .takes('midges.sugar', ({ self, midges, pool }) =>
      0.004 * self.sugar * midges.sugar * wet(pool))
    // They burn only when it is dark, and keep the light of it for one day.
    .burns('sugar', { 'sky.water': 1, light: 2 }, ({ day }) => lightOn(day) ? 0 : 0.3)
    .gives('sky.light', ({ self }) => self.light))

const today = param('today', { min: 0, max: 720, value: 95, play: 70, step: 0.1 })
const gone = param('gone', { options: ['nobody', 'tree', 'moss', 'midges', 'embers'] })
// One table for each answer to the question who is missing. It is made once and kept.
const years = {}
const without = name => name === 'nobody' ? life : life.without(name)
const now = ({ p }) => (years[p.gone] ??= without(p.gone).run(720)).at(p.today)

// A bowl that holds a quarter of its water is still half as deep: the root of 0.25 is 0.5.
const level = c => 1.66 * Math.sqrt(now(c).pool.water / 100) - 1.7

// Who lives there, and what we can see of their amounts.
const onShore = ({ at }) => at.y > 0.02 && at.y < 1.1
const cushion = kit.cushion({
  cups: 10, detail: 2,
  water: c => 4 * now(c).moss.water / (now(c).moss.sugar + 0.01),
  sugar: c => ease(0, 1, now(c).moss.sugar / 20 - 0.6 * c.k),
}).where(onShore)
const tree = kit.cistern({
  height: 10.5,
  full: c => now(c).tree.water / 60,
  bloom: c => ease(4, 9, now(c).tree.sugar),
})
// An ember for every unit of sugar. In the dark they open.
const ember = part('pocket').size(live(c => ease(0, 1, now(c).embers.sugar - c.i))).where(onShore)
  .emit(kit.ember({ size: 2.1, light: c => 6 * now(c).embers.light }))
const midges = kit.midges({
  n: 130, radius: 5, high: 2.4, size: 0.1,
  many: c => wet(now(c).pool) * now(c).midges.sugar / 25,
})
// While the pool is dry, the midges are eggs in the mud.
const egg = part('egg').shape(orb({ size: 0.15, squash: 1.2, detail: 1 }))
  .tint('foam').shade('petal').glow(0.15)
  .size(live(c => ease(0, 1, now(c).midges.sugar * 4 * (1 - wet(now(c).pool)) - c.i)))

// The scenery. In the middle of the valley lies a bowl, 1.7 meters deep and 7.2 meters wide to each side.
const far = field(({ at: { x, z } }) => Math.hypot(x, 1.1 * z))
const basin = far.map(r => Math.min(0.1, 1.7 * (r / 7.2) ** 2 - 1.7) + 0.3 * ease(7.4, 11, r))
const walls = field(({ at: { x, z }, noise }) => {
  const side = Math.abs(x + 1.5 - 2.5 * Math.sin(0.12 * z)) + 5 * noise(0.1 * x + 5, 0.1 * z) - 2.5
  return 8 * ease(11, 21, side + 0.5 * Math.max(0, -z - 16)) + 6 * ease(21, 38, side)
})
const bumps = hills({ size: 5, height: 0.45, seed: 4 }).times(far.band(7.4, 13))
const land = basin.plus(walls).plus(bumps)
// Rain: lines that fall and begin again at the top. The first ones are near. The last ones are far away,
// and a little thicker, so that they can be seen.
const streak = part('streak').shape(tube([[0, 0, 0], [0, 3, 0]], 0.01).sides(3).steps(1))
  .tint('range').shade('range').roll(-12)
  .size(({ k }) => [1 + 4 * k, 1, 1 + 4 * k])
  .follow(live(({ t, k, rng }) => {
    const x = rng(-20, 16), y = 16 - (24 * t + rng(18)) % 18
    return [x + 0.21 * y, y, 13 - 31 * k]
  }))
const shower = part('shower').size(live(({ p }) => rainOn(p.today) ? 1 : 0)).emit(streak, times(240))
// In the good season, a garland flies over the valley: a chain of floats, and each of them is an animal.
const visit = c => ease(75, 95, c.p.today % 360) - ease(125, 150, c.p.today % 360)

const valley = part('valley').params(today, gone)
  .emit(kit.depthpost({ height: 3.2, lean: 6 }).lift(0.1), points([[2.4, -1.6]]))
  .emit(shower)
  .emit(kit.traveler().turn(200), points([[4.4, 6.7]]))
  .emit(kit.boulder({ size: 1.5 }), points([[-9.4, 5.4], [-8, 6.9], [8.9, 5.6]]))
  .emit(tree.size(live(({ p }) => p.gone === 'tree' ? 0 : 1)), points([[-7.4, -4.4, 20]]))
  .emit(cushion, scatter(74, { radius: 10.4, inner: 6.9, apart: 0.75 }))
  .emit(cushion, scatter(22, { radius: 2.9, inner: 1, apart: 0.62 }).move(-7.4, 0, -4.1))
  .emit(cushion, scatter(20, { radius: 2.4, inner: 0.3, apart: 0.6 }).move(7.2, 0, -0.6))
  .emit(ember, scatter(40, { radius: 8.8, inner: 6.8, apart: 0.8 }))
  .emit(midges.lift(1.7), points([[0, 0]]))
  .emit(egg, scatter(90, { radius: 3.4, apart: 0.2 }))
  .emit(kit.jar({ height: 6.8, broken: 0.24, lid: false, soil: 0.7 }).tilt(8).lift(-0.7),
    points([[9.3, -2.4, 100]]))
  .emit(kit.mast({ height: 11, vines: 20 }), points([[15.5, -17, 40]]))
  .emit(kit.garland({ floats: 13 }).lift(1.5).size(live(visit)), points([[1.5, -38, -12]]))

// These amounts stand in the corner of the picture.
const says = c => ({
  pool: now(c).pool.water, trunk: now(c).tree.water, moss: now(c).moss.sugar,
  midges: now(c).midges.sugar, embers: now(c).embers.sugar,
})

// Each time of the year has a place of its own. turns(a, b) goes from 0 on day a to 1 on day b.
const turns = (a, b) => ({ p }) => ease(a, b, p.today % 360)
const rains = place('Opal Shallows').sun(-52, 38).mist(1.3).motes(40)
const good = place('Spore Reach').sun(-46, 44).mist(0.9).motes(160)
const parched = place('Vermilion Basin').sun(-60, 30).mist(0.7)
const dark = place('Night Bloom').sun(-70, 24).mist(1.1).motes(120).planet(17, 10, 0.13)
show(valley, rains.ground(land).water(level)
  .from(0.6, 5.4, 20.5).look(-0.5, 3.7, -2).lens(43).extent(18)
  .mix(good, turns(68, 92))
  .mix(parched, turns(120, 165))
  .mix(dark, turns(250, 275))
  .mix(rains, turns(340, 358)), says)
