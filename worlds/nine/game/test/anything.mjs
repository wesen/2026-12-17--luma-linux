// Random descriptions with everything that the language has: names that are used twice, guests on hosts, parts from lambdas, sliders, fields.
export const make = R => {
  const { part, ring, line, grid, scatter, spiral, points, climb, tip, over, param, wave, random, orb, tube } = R
  const ball = orb({ size: .2, detail: 1 }), stem = tube([[0, 0, 0], [.3, 1, 0], [0, 2, .4]], .1).steps(6).sides(5)
  return function anything(seed, { deep = 2, wide = 3, guests = true } = {}) {
    const r = random('any ' + seed), { pick, int, chance } = r, num = (a, b) => +r(a, b).toFixed(2), names = ['a', 'b', 'c', 'd', 'e']
    const params = [param('tall', { min: 0, max: 2, value: num(0, 2) }), param('many', { min: 0, max: 4, step: 1, value: int(0, 4) }), param('kind', { options: ['one', 'two'] })]
    const value = (lo, hi) => pick([
      () => num(lo, hi), () => num(lo, hi), () => { const a = num(lo, hi), b = num(lo, hi); return ({ rng }) => rng(a, b) }, () => { const a = num(-1, 1); return ({ at }) => a * at.x + .2 * at.z }, () => ({ i, k }) => i + k, () => ({ p }) => p.tall,
      () => params[0], () => wave({ length: num(2, 9), height: num(.2, 1) }), () => ({ at }) => at.wet, () => ({ up }) => up ? up.i : 1, () => ({ level }) => 1 + level / 4, () => ({ p, rng }) => p.tall * rng() + lo,
    ])()
    const spots = made => pick([() => ring(int(1, wide), { radius: num(.5, 4) }), () => line(int(1, wide), { length: num(1, 6) }), () => grid(int(1, 2), int(1, 2)), () => scatter(int(1, wide + 1), { radius: num(1, 4), apart: chance(.5) ? .8 : 0 }), () => points([[num(-3, 3), num(-3, 3), int(0, 360)], [num(-3, 3), num(-3, 3)]]),
      () => ring(params[1]), () => ring(({ p }) => p.many, { radius: ({ rng }) => rng(1, 3) }), () => climb(int(1, 3)), () => tip(int(1, 2), { spread: 30 }), () => ring(2).each(scatter(({ rng }) => rng.int(0, 2))), () => spiral(int(1, 3)).jitter(.3), () => line(5).thin(params[0]),
      ...guests && made.length ? [() => over(pick(made), int(1, 6)), () => over(pick(made), params[1], { face: 'any' }), () => over(pick(made), int(1, 4), { face: 'side' })] : []])()
    const part_ = (d, made) => {
      const name = pick(names); let q = part(name)
      if (chance(.8)) q = q.shape(chance(.5) ? ball : stem)
      for (const [k, lo, hi] of [['turn', -180, 180], ['tilt', -40, 40], ['roll', -40, 40], ['lift', -1, 2], ['push', -1, 2], ['size', .5, 1.3]].sort(() => r() - .5)) if (chance(.4)) q = q[k](value(lo, hi))
      if (chance(.2)) q = q.where(({ i, rng }) => i === 0 || rng() < .7)
      if (chance(.1)) q = q.where(({ i, p }) => i < p.many)
      if (chance(.3)) q = q.tint(({ rng }) => rng.pick(['moss', 'red', 'stone']))
      if (chance(.2)) q = q.fields({ wet: wave({ length: num(2, 8) }) })
      if (guests && chance(.1) && made.length) { const who = pick(made); q = q.grain(({ find }) => find(who).length) }
      if (chance(.2)) q = q.as(pick(names) + 'x')
      const own = [...made]
      if (d > 0) for (let k = int(0, 2); k > 0; k--) {
        const [kid, n] = part_(d - 1, own), where = spots(own)
        q = chance(.2) ? q.emit(() => kid, where) : chance(.15) ? q.emit(({ p }) => p.kind === 'one' ? kid : part('nobody'), where) : chance(.2) ? q.emit(kid, where, (c, { i }) => c.turn(i * 20)) : q.emit(kid, where); own.push(...n)
      }
      if (chance(.12)) q = q.emit(name, tip(2, { spread: 25 }), c => c.size(.7)).limit(int(1, 2))
      const s = R.stateOf(q); return [q, [name, s.alias ?? name]]
    }
    let root = part('w').fields({ wet: wave({ length: 5 }) }).params(...params)
    const made = []
    for (let k = int(2, 4); k > 0; k--) { const [kid, n] = part_(deep, made); root = root.emit(kid, spots(made)); made.push(...n) }
    return root
  }
}
