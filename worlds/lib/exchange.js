// Exchange: amounts that somebody holds, and rules that move them.
// A web is a list of members. Each one holds a few stocks, such as moss.water and moss.sugar, and its rules say how much
// moves in a day, from where and to where. No rule can add anything: whatever enters one stock has left another.
import { api, asks, fail, nearest, kindOf, stateOf, clamp } from './core.js'

const near = (name, names, else_) => { const n = nearest(name, names); return n ? `Did you mean '${n}'?` : else_ ?? `There ${names.length === 1 ? 'is' : 'are'} ${names.join(', ')}.` }

// #region pour
// Move something from one holder to another, but never more than there is. A holder is any object with amounts,
// such as the self of a copy. If amounts change only here, nothing can appear out of nothing.
export function pour(from, to, stuff, amount) {
  if (!(amount >= 0))
    fail('E262', `pour() was asked to move ${amount} of '${stuff}'`,
      'An amount is a number from 0 up. To send something the other way, exchange the two holders.')
  for (const who of [from, to]) if (typeof who?.[stuff] !== 'number')
    fail('E261', `pour() finds no '${stuff}' in ${who === from ? 'the first' : 'the second'} holder`,
      `Give it a start, for example .state({ ${stuff}: 0 }).`)
  const moved = Math.min(amount, from[stuff])
  from[stuff] -= moved
  to[stuff] += moved
  return moved
}
// #endregion

// ---------------------------------------------------------------- the rules of one member

const amount = (who, verb, value) => typeof value === 'number' || typeof value === 'function' ? value : fail('E262', `${who}.${verb}() needs an amount for each day`, `For example .${verb}('pool.water', 0.3), or a lambda such as ({ self }) => 0.1 * self.water.`)
const recipe = (s, verb, stuff, parts, value) => {
  if (kindOf(parts) !== 'object') fail('E263', `${s.name}.${verb}('${stuff}') needs a recipe`, `For example .${verb}('${stuff}', { water: 1, light: 2 }, 0.3): one part of water and two parts of light.`)
  const sum = Object.values(parts).reduce((a, b) => a + b, 0)
  if (!(sum > 0) || Object.values(parts).some(v => !(v >= 0))) fail('E263', `the recipe of ${s.name}.${verb}('${stuff}') has no parts`, 'Each part is a number above 0.')
  return { sides: [[[stuff, 1]], Object.entries(parts).map(([name, part]) => [name, part / sum])], amount: amount(s.name, verb, value) }
}
const add = (s, verb, from, to, value) => ({ rules: [...s.rules, { who: s.name, verb, from, to, amount: value }] })
const stuffOf = address => address.slice(address.indexOf('.') + 1)

const member = api('member', {
  start: (name, holds) => ({ name, holds, rules: [], most: {} }),
  methods: {
    takes: (s, address, value) => add(s, 'takes', [[address, 1]], [[stuffOf(address), 1]], amount(s.name, 'takes', value)),
    gives: (s, address, value) => add(s, 'gives', [[stuffOf(address), 1]], [[address, 1]], amount(s.name, 'gives', value)),
    makes: (s, stuff, parts, value) => { const r = recipe(s, 'makes', stuff, parts, value); return add(s, 'makes', r.sides[1], r.sides[0], r.amount) },
    burns: (s, stuff, parts, value) => { const r = recipe(s, 'burns', stuff, parts, value); return add(s, 'burns', r.sides[0], r.sides[1], r.amount) },
    most: (s, stuff, value) => ({ most: { ...s.most, [stuff]: amount(s.name, 'most', value) } }),
  },
  docs: {
    $: 'Somebody who holds stocks. The rules say what moves in a day. An amount is a number, or a lambda that receives self, day and every other member by name',
    takes: "Take something from the stock of somebody else into the own one: 'pool.water', then how much in a day", gives: "Give something from the own stock to somebody else: 'sky.water', then how much in a day",
    makes: 'Make one thing out of others: what, the parts, then how much of it in a day. As much comes out as goes in', burns: 'Break one thing up into others: what, the parts, then how much of it in a day',
    most: 'The most that a stock can hold. What does not fit stays where it is',
  },
})

// ---------------------------------------------------------------- everybody together

// Give every address its two names, and say what is wrong if somebody or something does not exist.
function settle(s) {
  const names = Object.keys(s.members)
  const full = (address, who, verb) => {
    const at = address.indexOf('.'), [owner, stuff] = at < 0 ? [who, address] : [address.slice(0, at), address.slice(at + 1)]
    if (!s.members[owner]) fail('E260', `${who}.${verb}('${address}') names '${owner}', but nobody in this web has that name`, near(owner, names))
    const holds = Object.keys(s.members[owner].holds)
    if (!holds.includes(stuff)) fail('E261', `${who}.${verb}('${address}'), but '${owner}' holds no '${stuff}'`, `${near(stuff, holds, `It holds ${holds.join(', ') || 'nothing'}.`)} To let it hold some, give it a start: .who('${owner}', { ${stuff}: 0 }).`)
    return { address: `${owner}.${stuff}`, owner, stuff }
  }
  const rules = names.flatMap(who => s.members[who].rules).map(r => ({ ...r, from: r.from.map(([a, part]) => ({ ...full(a, r.who, r.verb), part })), to: r.to.map(([a, part]) => ({ ...full(a, r.who, r.verb), part })) }))
    .filter(r => ![...r.from, ...r.to].some(q => s.absent.includes(q.owner)))
  for (const who of names) for (const stuff in s.members[who].most) full(stuff, who, 'most')
  return { names, rules }
}

// What the lambda of an amount receives: self, day, and everybody by name. now is set again every morning.
function readers(names) {
  const now = { row: null }, guard = who => new Proxy({}, { get(_, stuff) { const held = now.row[who]; if (stuff in held || typeof stuff === 'symbol') return held[stuff]; fail('E261', `a rule reads ${who}.${stuff}, but '${who}' holds no '${stuff}'`, near(stuff, Object.keys(held))) } })
  const each = Object.fromEntries(names.map(who => [who, guard(who)]))
  const context = who => new Proxy({ self: each[who], day: 0 }, { get(own, name) { if (name === 'day') return now.day; if (name in own) return own[name]; if (name in each || typeof name === 'symbol') return each[name]; fail('E260', `a rule of '${who}' reads ${name}, but nobody in this web has that name`, near(name, ['self', 'day', ...names])) } })
  return { now, of: Object.fromEntries(names.map(who => [who, context(who)])) }
}

// The amount of a rule on this day, as a number.
function numberOf({ reading }, who, value, what) {
  const n = typeof value === 'function' ? value(reading.of[who]) : value
  if (!(n >= 0)) fail('E262', `the amount of ${what} is ${n} on day ${reading.now.day}`, 'An amount is a number from 0 up. Is a stock in the lambda misspelled, or can the result fall below zero?')
  return n
}

// #region day
// One day. Everybody reads the amounts of the morning, and nobody sees what the others do today.
function dayOf(plan, was, day) {
  const { names, rules, members, reading } = plan
  const held = address => { const [who, stuff] = address.split('.'); return was[who][stuff] }
  reading.now.row = was; reading.now.day = day

  // 1. Every rule says how much it wants to move.
  const wishes = rules.map(rule => ({
    rule, wish: numberOf(plan, rule.who, rule.amount, `${rule.who}.${rule.verb}()`),
  }))

  // 2. Add up what is wanted from each stock, and what wants to come in.
  const wanted = {}, coming = {}
  for (const { rule, wish } of wishes) {
    for (const { address, part } of rule.from) wanted[address] = (wanted[address] ?? 0) + part * wish
    for (const { address, part } of rule.to) coming[address] = (coming[address] ?? 0) + part * wish
  }

  // 3. If more is wanted than there is, everybody gets the same share.
  const share = {}
  for (const address in wanted)
    share[address] = wanted[address] > held(address) ? held(address) / wanted[address] : 1
  // The same for a stock that can be full (.most): if more wants to come in than there is room for, a share comes in.
  for (const address in coming) {
    const [who, stuff] = address.split('.'), most = members[who].most[stuff]
    if (most === undefined) continue
    const room = Math.max(0, numberOf(plan, who, most, `.most('${stuff}') of '${who}'`) - held(address))
    share['into ' + address] = coming[address] > room ? room / coming[address] : 1
  }
  // A rule that needs several things goes by the shortest of them.
  for (const w of wishes)
    w.share = Math.min(...w.rule.from.map(q => share[q.address]),
      ...w.rule.to.map(q => share['into ' + q.address] ?? 1))

  // 4. Move. What leaves one stock enters another.
  const next = Object.fromEntries(names.map(who => [who, { ...was[who] }]))
  for (const { rule, wish, share } of wishes) {
    const moved = wish * share
    for (const { owner, stuff, part } of rule.from)
      next[owner][stuff] = Math.max(0, next[owner][stuff] - part * moved)
    for (const { owner, stuff, part } of rule.to) next[owner][stuff] += part * moved
  }
  return { next, wishes }
}
// #endregion

const planOf = s => s.cache.plan ??= (() => { const { names, rules } = settle(s); return { names, rules, members: s.members, reading: readers(names) } })()
const startOf = s => Object.fromEntries(Object.entries(s.members).map(([who, m]) => [who, { ...m.holds }]))
const RESERVED = ['self', 'day']

export const web = api('web', {
  start: () => ({ members: {}, absent: [], cache: {} }),
  methods: {
    who: (s, name, holds = {}, rules = it => it) => {
      if (typeof name !== 'string' || !name || /[.\s]/.test(name) || RESERVED.includes(name)) fail('E264', `.who() needs a name, not ${JSON.stringify(name)}`, "One word, such as 'moss'. The words self and day are taken.")
      if (kindOf(holds) !== 'object' || Object.values(holds).some(v => typeof v !== 'number' || !(v >= 0))) fail('E264', `.who('${name}') needs what it holds at the start`, 'For example { water: 1, sugar: 4 }. What it does not have yet, but can hold, is 0.')
      if (typeof rules !== 'function') fail('E264', `the rules of '${name}' are a ${kindOf(rules)}, not a lambda`, "Write it => it.takes('pool.water', 0.3).")
      const made = rules(member(name, holds))
      if (kindOf(made) !== 'member') fail('E264', `the rules of '${name}' return ${made === undefined ? 'nothing' : `a ${kindOf(made)}`}`, 'Write it => it.takes(…).makes(…), without braces around it, or with return.')
      return { members: { ...s.members, [name]: stateOf(made) }, absent: s.absent.filter(n => n !== name), cache: {} }
    },
    // Somebody is taken away, with everything they hold and everything that goes to them.
    without: (s, ...names) => {
      for (const n of names) if (!s.members[n]) fail('E260', `.without('${n}'), but nobody in this web has that name`, near(n, Object.keys(s.members)))
      const members = Object.fromEntries(Object.entries(s.members).map(([who, m]) => [who, names.includes(who) ? { ...m, rules: [], holds: Object.fromEntries(Object.keys(m.holds).map(k => [k, 0])) } : m]))
      return { members, absent: [...new Set([...s.absent, ...names])], cache: {} }
    },
  },
  gives: {
    members: s => Object.keys(s.members).filter(n => !s.absent.includes(n)),
    morning: startOf,                                        // the amounts of day 0
    // Who gets what from whom: one line for every way that leads from one member to another.
    links: s => { const seen = new Map(); for (const r of planOf(s).rules) for (const a of r.from) for (const b of r.to) if (a.owner !== b.owner) seen.set(`${a.address}>${b.owner}`, { from: a.owner, to: b.owner, stuff: a.stuff }); return [...seen.values()] },
    // One day from these amounts: what every rule wanted, the share that it got, and the next morning.
    day: s => (row, day = 0) => { const { next, wishes } = dayOf(planOf(s), row, day); return { next, moved: wishes.map(({ rule, wish, share }) => ({ who: rule.who, verb: rule.verb, wish, share, from: rule.from.map(q => [q.address, q.part * wish * share]), to: rule.to.map(q => [q.address, q.part * wish * share]) })) } },
    run: s => (days = 100) => {
      if (!(days >= 1) || days > 20000) fail('E265', `.run() takes a number of days, not ${days}`, 'For example .run(200).')
      const plan = planOf(s), rows = [startOf(s)]
      for (let d = 0; d < Math.round(days); d++) rows.push(dayOf(plan, rows[d], d).next)
      return table(rows, s)
    },
  },
  docs: {
    $: 'Members that hold stocks, and the rules by which something moves between them', who: "Add somebody: a name, what it holds at the start, and its rules. A second .who() with the same name replaces it",
    without: 'The same web without somebody, and without everything that went to them', members: 'The names of all members', morning: 'What everybody holds on the first morning', links: 'Who gets what from whom, as a list',
    day: 'One day, by hand: from the amounts of a morning to those of the next one', run: 'Let so many days pass. The result has one row for every morning',
  },
})

// ---------------------------------------------------------------- a web out of a list

// #region foodweb
// A web out of a list of who eats whom, such as { grass: ['sun', 'water'], coneback: ['grass'] }.
// 'sun' is light, and 'water' is wet ground. rain says how many liters fall on a day.
// Three rules are enough: one for plants, one for mouths, and one for everybody.
export function foodWeb(eats, rain = () => 8, sugar = () => 10) {
  const damp = ground => Math.min(1, ground.water / 20)
  let made = web()
    .who('sky', { water: 1e6, light: 1e6 })
    .who('ground', { water: 90 }, it => it
      .most('water', 100)
      .takes('sky.water', ({ day }) => rain(day))
      .gives('sky.water', ({ self }) => 0.05 * self.water))
  for (const name in eats) made = made.who(name, { sugar: sugar(name) }, it => {
    // Whoever lives on light makes sugar, and needs wet ground for it if water is on the list.
    if (eats[name].includes('sun')) {
      const rooted = eats[name].includes('water'), drink = rooted ? 'ground.water' : 'sky.water'
      it = it.most('sugar', 20).makes('sugar', { [drink]: 1, 'sky.light': 2 },
        ({ self, ground }) => 0.2 * self.sugar * (rooted ? damp(ground) : 1))
    }
    // A mouth finds the more, the more there is of its food: the product of both, as in the jar.
    for (const food of eats[name]) if (food in eats)
      it = it.takes(food + '.sugar', all => 0.005 * all.self.sugar * all[food].sugar)
    // Everybody burns, and a crowd burns more, because each of them has to look farther for its food.
    return it.burns('sugar', { 'sky.water': 1, 'sky.light': 2 },
      ({ self }) => 0.02 * self.sugar + 0.005 * self.sugar ** 2)
  })
  return made
}
// #endregion

// ---------------------------------------------------------------- what has happened

const sumOf = row => Object.values(row).reduce((t, held) => t + Object.values(held).reduce((a, b) => a + b, 0), 0)
// A row that answers when a name is misspelled.
const guarded = row => new Proxy(row, { get(row, who) {
  if (typeof who === 'symbol' || who === 'toJSON') return row[who]
  if (!(who in row)) fail('E260', `nobody in this web is called '${who}'`, near(who, Object.keys(row)))
  return new Proxy(row[who], { get(held, stuff) { if (stuff in held || typeof stuff === 'symbol' || stuff === 'toJSON') return held[stuff]; fail('E261', `'${who}' holds no '${stuff}'`, near(stuff, Object.keys(held))) } })
} })
const read = (row, address) => { const at = String(address).indexOf('.'); if (at < 0) fail('E261', `'${address}' is no stock`, "A stock has two names, such as 'moss.sugar'."); return guarded(row)[address.slice(0, at)][address.slice(at + 1)] }

const table = api('table', {
  start: (rows, web) => ({ rows, web, last: { day: NaN, row: null } }),
  gives: {
    days: s => s.rows.length - 1,
    rows: s => s.rows,
    // The amounts at any moment: between two mornings, everything is on its way from one row to the next.
    at: s => day => {
      if (s.last.day === day) return s.last.row
      if (typeof day !== 'number' || Number.isNaN(day)) fail('E265', `.at() takes a day, not ${day}`, `This record has the days 0 to ${s.rows.length - 1}.`)
      const d = clamp(day, 0, s.rows.length - 1), i = Math.floor(d), k = d - i, a = s.rows[i], b = s.rows[i + 1]
      const row = k ? Object.fromEntries(Object.keys(a).map(who => [who, Object.fromEntries(Object.keys(a[who]).map(stuff => [stuff, a[who][stuff] + (b[who][stuff] - a[who][stuff]) * k]))])) : a
      s.last.day = day
      return s.last.row = guarded(row)
    },
    of: s => address => s.rows.map(row => read(row, address)),
    balance: s => sumOf(s.rows.at(-1)) - sumOf(s.rows[0]),
    // How much has gone from a stock to somebody, in all days together. The days are gone through once more for it.
    moved: s => (address, who) => {
      const plan = planOf(s.web); read(s.rows[0], address)
      if (!(who in s.rows[0])) fail('E260', `nobody in this web is called '${who}'`, near(who, Object.keys(s.rows[0])))
      let sum = 0
      for (let d = 0; d < s.rows.length - 1; d++) for (const { rule, wish, share } of dayOf(plan, s.rows[d], d).wishes) if (rule.to.some(q => q.owner === who)) for (const q of rule.from) if (q.address === address) sum += q.part * wish * share
      return sum
    },
    print: s => asks('print', { every: 1, digits: 1 }, (addresses, { every, digits }) => {
      const head = ['day', ...addresses], lines = s.rows.map((row, d) => [String(d), ...addresses.map(a => read(row, a).toFixed(digits))]).filter((_, d) => d % every === 0), wide = head.map((h, c) => Math.max(h.length, ...lines.map(l => l[c].length)))
      return [head, ...lines].map(l => l.map((w, c) => w.padStart(wide[c])).join('  ')).join('\n')
    }),
  },
  docs: {
    $: 'What a web has gone through: one row for every morning', days: 'How many days it covers', rows: 'All rows, as a list', at: 'What everybody holds on this day. Between two mornings it is a mixture of both: year.at(12.5).moss.sugar',
    of: "One stock as a list of numbers, one for every morning: year.of('moss.sugar')", balance: 'The sum of all amounts at the end minus the sum at the start. It should be zero', moved: "How much has gone from a stock to somebody in all these days: year.moved('sky.light', 'moss')", print: "Some stocks as a table of text: ['moss.sugar', 'pool.water'], { every: 10 }",
  },
})
