// Tune: a search for numbers. It tries some, compares the scores that a wish gives them, and keeps the best.
// It knows nothing about what the numbers mean: a gait, the angle of a leaf, or the place of a stone.
import { api, asks, random, clamp, fail, nearest, kindOf, field } from './core.js'
import { sampled } from './terrain.js'

const limitsOf = limits => {
  if (kindOf(limits) !== 'object' || !Object.keys(limits).length) fail('E233', 'tune() takes the numbers that it may change, each with its limits', 'For example tune({ rate: [0.3, 1], row: [0, 60] }).')
  for (const [name, pair] of Object.entries(limits)) {
    const [low, high, round] = Array.isArray(pair) ? pair : []
    if (!Number.isFinite(low) || !Number.isFinite(high) || low > high || pair.length > 3 || round !== undefined && round !== 'round') fail('E233', `the limits of ${name} are ${JSON.stringify(pair)}`, `Write ${name}: [lowest, highest], or [lowest, highest, 'round'] for a number that closes up, as the hours of a clock do.`)
  }
  return limits
}
// Numbers from anywhere between the limits.
const anywhere = (limits, rng) => Object.fromEntries(Object.entries(limits).map(([name, [low, high]]) => [name, rng(low, high)]))
// #region nudged
// The same number, moved a little: by a share of the way between its limits, and never beyond them. A round number has no limits.
// Whoever goes on after its highest value comes in again at the lowest one.
const nudged = ([low, high, round], value, step, rng) => {
  const wide = high - low, now = value + rng(-step, step) * wide
  return round ? now - Math.floor((now - low) / wide) * wide : clamp(now, low, high)
}
// #endregion
const better = (a, b) => b.score - a.score

// Three ways to choose what is tried next. Each of them makes one try after another, and test() gives it a score.

// #region chance
// Every try is thrown anew. No try knows of the others.
function* chance({ limits }, rng, test) {
  while (true) yield test(anywhere(limits, rng))
}
// #endregion

// #region climb
// Stand somewhere, and try a point nearby. If it is better, go there. After so many failures in a row, begin somewhere else.
function* climb({ limits, how: { step, patience } }, rng, test) {
  while (true) {
    let here = test(anywhere(limits, rng)), failed = 0
    yield here
    while (failed < patience) {
      const values = {}
      for (const name in limits) values[name] = nudged(limits[name], here.values[name], step, rng)
      const there = test(values, [here])
      yield there
      if (there.score > here.score) { here = there; failed = 0 } else failed++
    }
  }
}
// #endregion

// #region evolve
// Begin with a crowd from anywhere. The best of the crowd stay, and each of them has children. A child has the numbers of its parent,
// each moved a little. Parents and children are the next crowd, so the best are never lost. With mix, a child has two parents, and takes
// each number from one of them.
function* evolve({ limits, how: { parents, children, step, mix } }, rng, test) {
  let crowd = []
  for (let k = 0; k < parents * (1 + children); k++) yield crowd[k] = test(anywhere(limits, rng))
  while (true) {
    const best = crowd.sort(better).slice(0, parents)
    crowd = [...best]
    for (const parent of best) for (let k = 0; k < children; k++) {
      const other = mix ? rng.pick(best) : null, values = {}
      for (const name in limits) {
        const from = mix && rng.chance(0.5) ? other : parent
        values[name] = nudged(limits[name], from.values[name], step, rng)
      }
      const child = test(values, mix ? [parent, other] : [parent])
      crowd.push(child)
      yield child
    }
  }
}
// #endregion

// #region work
// Go on with the search for so many milliseconds, or until all tries are made. What was found is kept, so it is worked out only once.
function work(s, ms = Infinity) {
  const { memo } = s, end = performance.now() + ms
  if (!s.wish) fail('E234', 'tune() does not know yet what is good', 'Give it a wish: .wish(numbers => …). The highest score wins.')
  if (!memo.next) {
    const test = (values, from = []) => {
      const score = s.wish(values)
      if (typeof score !== 'number' || score !== score) fail('E235', `the wish gives ${score} for ${text(values)}`, 'It has to return a number. The highest one wins.')
      return { values, score, no: memo.list.length, from: from.map(t => t.no) }
    }
    memo.list = []; memo.next = s.method(s, random(`tune ${s.seed}`), test)
  }
  while (memo.list.length < s.tries) {
    const made = memo.next.next().value
    memo.list.push(made)
    if (!memo.best || made.score > memo.best.score) memo.best = made
    if (performance.now() > end) break
  }
  return { ...memo.best, tried: memo.list.length, done: memo.list.length >= s.tries, list: memo.list }
}
// #endregion
// #region land
// The scores of two numbers as land. The first number runs from left to right, the second one from the back to the front, and the ground
// is as high as the score is good. All other numbers stay as they were found. high is the height of the best score, in meters.
// Along a round number the land repeats itself, and beyond the limits of any other number it ends in the sea.
const landOf = s => asks('land', { size: 16, cells: 24, high: 4 }, (east, south, { size, cells, high }) => {
  for (const n of [east, south]) if (!(n in s.limits)) fail('E236', `.land('${n}'), but tune() has no number called ${n}`, `It has ${Object.keys(s.limits).join(', ')}.`)
  const at = (name, k) => { const [low, wide] = [s.limits[name][0], s.limits[name][1] - s.limits[name][0]]; return low + wide * k / cells }, others = Object.keys(s.limits).length > 2 ? work(s).values : {}
  let grid = null
  const all = () => {
    const n = cells + 1, scores = Float32Array.from({ length: n * n }, (_, q) => s.wish({ ...others, [east]: at(east, q % n), [south]: at(south, Math.floor(q / n)) })), best = scores.reduce((a, b) => Math.max(a, b), 0) || 1
    return sampled(scores.map(v => high * Math.max(0, v) / best), { side: size })
  }
  const inside = (v, round) => round ? v - Math.floor(v / size + .5) * size : clamp(v, -size / 2, size / 2)
  return field(({ at: { x, z } }) => {
    const u = inside(x, s.limits[east][2]), w = inside(z, s.limits[south][2]), off = Math.hypot(x - u, z - w)
    return (grid ??= all()).at(u, w) - (s.limits[east][2] && s.limits[south][2] ? 0 : Math.min(3, off))
  })
})
// #endregion
const short = v => +v.toPrecision(3)
const text = values => `{ ${Object.entries(values).map(([k, v]) => `${k}: ${short(v)}`).join(', ')} }`

const anew = change => (s, ...args) => ({ memo: {}, ...change(s, ...args) })
export const tune = api('tune', {
  start: limits => ({ limits: limitsOf(limits), wish: null, tries: 200, seed: 1, method: chance, how: {}, memo: {} }),
  methods: {
    wish: anew((s, wish) => { if (typeof wish !== 'function') fail('E234', `.wish() takes a lambda, not a ${kindOf(wish)}`, 'It receives the numbers, and returns a score: .wish(({ rate }) => …).'); return { wish } }),
    tries: anew((s, tries) => ({ tries: Math.max(1, Math.round(tries)) })),
    seed: anew((s, seed) => ({ seed })),
    chance: anew(() => ({ method: chance, how: {} })),
    climb: anew(asks('climb', { step: .15, patience: 20 }, (s, how) => ({ method: climb, how }))),
    evolve: anew(asks('evolve', { parents: 6, children: 3, step: .15, mix: false }, (s, how) => ({ method: evolve, how }))),
  },
  gives: {
    values: s => work(s).values, score: s => work(s).score,
    list: s => { work(s); return s.memo.list.map(({ values, score, from }) => ({ values, score, from })) },
    work: s => ms => work(s, ms),
    print: s => () => text(work(s).values),
    land: s => landOf(s),
    limits: s => s.limits,
  },
  docs: {
    $: 'A search for the best numbers between limits. It tries some, asks the wish for a score, and keeps the best',
    wish: 'What is good? A lambda that receives the numbers and returns a score. The highest one wins', tries: 'How many times it may ask the wish. 200, unless you say otherwise', seed: 'Another number, another search',
    chance: 'Throw every try anew. This is the usual way', climb: 'Go from where you are to a better point nearby. step is how far, as a share of the way between the limits, and after so many failures in a row (patience) it begins somewhere else',
    evolve: 'The best of a crowd stay, and each of them has children. parents says how many stay, children how many each of them has, and step how far a number moves. With mix: true a child takes each number from one of two parents',
    values: 'The best numbers that it has found', score: 'The score of the best try', list: 'All tries in their order, each with its values, its score, and the numbers of the tries that it came from', work: 'work(ms): go on for some milliseconds, for a page that has to stay alive. Gives the best try so far, how many there were (tried), whether it is done, and the list of all', print: 'The best numbers as text, ready to be copied into a program', limits: 'The limits', land: "land('next', 'late', { size, cells, high }): the scores of two of the numbers as a field. The best score is high meters high",
  },
})
