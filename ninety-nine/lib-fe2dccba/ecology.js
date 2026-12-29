import { api, asks, fail, kindOf, stateOf, nearest, random } from './core.js'
import { readsOf, Table, neighbors } from './systems.js'

const near = (name, names, else_) => { const n = nearest(String(name), names); return n ? `Did you mean '${n}'?` : else_ ?? (names.length ? `There ${names.length === 1 ? 'is' : 'are'} ${names.slice(0, 14).join(', ')}.` : 'There is nobody yet.') }


export const need = (weighs, { cold = false } = {}) =>
  25 * weighs ** 0.75 / (cold ? 12 : 1)

export const young = (weighs, { cold = false, passes = 0.1 } = {}) =>
  passes * need(weighs, { cold }) / (weighs / 3)

export const found = (food, wanted) => food * wanted / (food + wanted || 1)


export const MOUTHS = {
  hunts: [1 / 100, 1 / 2],        // one at a time: from a hundredth of the own weight to half of it
  picks: [1 / 100000, 1 / 100],   // many small ones, one after the other
  strains: [0, 1 / 1000],         // whatever stays in a net, a comb or a beard
  clears: null,                   // nobody who is alive. It eats 'dead'
}
const HOURS = { dawn: [5, 8], day: [8, 17], dusk: [17, 21], night: [21, 5] }
const POOLS = ['dead', 'litter'], WORD = /^[A-Za-z_$][\w$]*$/
const given = asks('animal', { weighs: null, cold: false, mouth: 'hunts', passes: .1 }, o => o)
const rule = (s, verb, value) => typeof value === 'function' ? value : fail('E722', `.${verb}() of '${s.name}' takes a rule, not a ${kindOf(value)}`, `A lambda with what it reads in its brackets, such as .${verb}(({ wet, drift }) => wet * drift).`)
const share = (s, verb, v, hint) => v >= 0 && v <= 1 ? v : fail('E732', `.${verb}() of '${s.name}' takes a share from 0 to 1, not ${String(v)}`, hint)
const clock = words => {
  const on = new Array(24).fill(false); for (const w of words) {
    const span = Array.isArray(w) ? w : HOURS[w]; if (!span || span.length !== 2 || span.some(h => !(h >= 0 && h <= 24))) fail('E723', `.awake() does not know ${JSON.stringify(w)}`, typeof w === 'string' ? near(w, Object.keys(HOURS)) : 'From one hour to another: .awake([17, 21]).')
    for (let h = Math.floor(span[0]) % 24, k = 0; k < 24 && (h !== Math.floor(span[1]) % 24 || !k); h = (h + 1) % 24, k++) on[h] = true
  } return on
}

export const animal = api('animal', {
  start(name, more = {}) {
    if (typeof name !== 'string' || !WORD.test(name)) fail('E720', `animal() takes a name first, not ${JSON.stringify(name) ?? 'nothing'}`, "One word, such as animal('moorling', { weighs: 16 }).")
    if (POOLS.includes(name)) fail('E720', `no animal can be called '${name}'`, `This word is a food that is always there: ${name === 'dead' ? 'whoever has died and has not been eaten' : 'what has grown and has not been eaten'}.`)
    const { weighs, cold, mouth, passes } = given(more); if (!(weighs > 0 && weighs < Infinity)) fail('E721', `animal('${name}') has to know how much one of them weighs`, `In kilograms, for example animal('${name}', { weighs: 16 }).`)
    if (!(mouth in MOUTHS)) fail('E721', `animal('${name}') has a mouth that nobody knows: '${mouth}'`, near(mouth, Object.keys(MOUTHS))); if (!(passes > 0 && passes < 1)) fail('E721', `animal('${name}') passes on ${passes} of its food`, 'A share between 0 and 1. A tenth is the rule of thumb: { passes: 0.1 }.')
    return { name, weighs, cold: !!cold, mouth, passes, lives: null, sleeps: null, hides: 0, awake: new Array(24).fill(true), foods: mouth === 'clears' ? ['dead'] : null, roams: false, crosses: .1, fixed: null }
  },
  methods: {
    lives: (s, where) => ({ lives: rule(s, 'lives', where) }),
    sleeps: (s, where) => ({ sleeps: rule(s, 'sleeps', where) }),
    hides: (s, v) => ({ hides: typeof v === 'function' ? v : share(s, 'hides', v, 'At 0 everybody can be found, and at 1 nobody: .hides(0.2).') }),
    awake: (s, ...hours) => ({ awake: hours.length ? clock(hours) : fail('E723', `.awake() of '${s.name}' needs hours`, "For example .awake('dusk', 'night'), or .awake([17, 21]).") }),
    eats: (s, ...foods) => ({ foods: foods.length && foods.every(f => typeof f === 'string' && WORD.test(f)) ? [...new Set(foods)] : fail('E724', `.eats() of '${s.name}' takes names`, "Of other kinds, or of lines of the page: .eats('fibre', 'grazer').") }),
    roams: () => ({ roams: true }),
    crosses: (s, v) => ({ crosses: share(s, 'crosses', v, 'A tenth means: once in about ten years.') }),
    always: (s, n) => ({ fixed: typeof n === 'function' || n >= 0 ? n : fail('E732', `.always() of '${s.name}' takes a number, not ${String(n)}`, 'For example .always(3), or a rule that reads a param of the page: .always(({ giants }) => 3 * giants).'), roams: true }),
  },
  gives: { name: s => s.name, weighs: s => s.weighs, need: s => need(s.weighs, s), young: s => young(s.weighs, s) },
  docs: {
    $: 'A kind of animal, described by its body: animal(name, { weighs, cold, mouth, passes }). weighs is in kilograms, cold: it does not keep itself warm, mouth: hunts, picks, strains or clears, passes: which share of its food becomes body',
    lives: 'Where it looks for food, as a rule with what it reads in its brackets: from 0 to 1, or yes and no', sleeps: 'Where it is while it is not awake', hides: 'The share of them that nobody finds, from 0 to 1, or a rule for a place',
    awake: "When it eats: 'dawn', 'day', 'dusk', 'night', or hours such as [17, 21]", eats: 'What it eats, by name: other kinds, or lines of the page. Without this, its body decides', roams: 'One band for the whole land, instead of one for every area',
    crosses: 'How likely it is that somebody comes over from the next area within a year, if they are missing', always: 'So many of them in the whole land, whatever happens', name: 'Its name', weighs: 'What one of them weighs, in kilograms', need: 'What one of them eats in a year, in kilograms without water', young: 'How many young ones each of them has in a year',
  },
})


const FREE = ['x', 'z', 'noise', 'rng', 'seed', 'size', 'before', 'year']
function groundOf(all, world, places) {
  const c = world.spot, tables = [], older = [], first = Object.values(all).find(v => v instanceof Table), was = c.before = {}; let every = 1; while (first && (first.n - 1) % (2 * every) === 0 && (first.n - 1) / (2 * every) >= 100) every *= 2
  const wide = first?.n ?? 1, m = first ? (wide - 1) / every + 1 : 1, n = m * m, side = first ? first.cell * every : world.size, full = every === 1 ? q => q : q => (q / m | 0) * every * wide + q % m * every
  for (const [name, v] of Object.entries(all)) if (!FREE.includes(name)) { if (v instanceof Table) tables.push([name, v]); else c[name] = Array.isArray(v) ? neighbors(v, c) : v }
  for (const [name, v] of Object.entries(all.before ?? {})) if (v instanceof Table) older.push([name, v]); else was[name] = Array.isArray(v) ? neighbors(v, c) : v
  const see = k => { const q = full(k); if (first) { c.x = q % wide * first.cell - first.size / 2; c.z = (q / wide | 0) * first.cell - first.size / 2 } else c.x = c.z = 0; for (const [name, t] of tables) c[name] = t.words ? t.words[t.v[q]] : t.v[q]; for (const [name, t] of older) was[name] = t.value(q); return c }
  let home = new Int16Array(n), homes = [{ name: 'all', size: n * side * side, touches: [] }]; const by = places && all[places]
  if (by instanceof Table && by.words) { home = Int16Array.from(home, (_, q) => by.v[full(q)]); homes = by.words.map(name => ({ name, size: 0, touches: [] })) } else if (by?.ids) { const at = new Map(by.map((a, i) => [a.id, i])); home = Int16Array.from(home, (_, q) => at.get(by.ids[full(q)]) ?? -1); homes = by.map(a => ({ name: `${a.kind} ${a.id}`, word: a.kind, size: 0, touches: a.touches.map(t => at.get(t.id)).filter(i => i !== undefined) })) }
  else if (places) fail('E725', `community() is to live in the areas of '${places}', and that is a ${kindOf(by)}`, "It takes a map of words, or a line made by areas(): .once('places', areas('kind')).")
  if (places) { for (let q = 0; q < n; q++) if (home[q] >= 0) homes[home[q]].size += side * side; if (by instanceof Table) for (let q = 0; q < n; q++) for (const r of [q % m < m - 1 ? q + 1 : q, q + m < n ? q + m : q]) if (home[r] !== home[q]) { const a = homes[home[q]].touches, b = homes[home[r]].touches; if (!a.includes(home[r])) a.push(home[r]); if (!b.includes(home[q])) b.push(home[q]) } }
  return { n, see, full, home, homes, m2: () => side * side, size: world.size, fine: m, words: tables.filter(([, t]) => t.words), grid: !!first, asked: new Map() }
}
function groundIn(list, names) {
  if (!Array.isArray(list) || !list.length || list.some(a => typeof a?.name !== 'string' || !(a.size > 0))) fail('E725', '.over() takes a list of areas', "Each with a name, a size in square meters, and what the rules read: [{ name: 'moor', size: 14000, grass: 0.6, touches: ['forest'] }].")
  const at = new Map(list.map((a, i) => [a.name, i])), known = [...new Set(list.flatMap(Object.keys))]; for (const r of names) if (!FREE.includes(r) && !known.includes(r)) fail('E726', `a kind reads '${r}', and no area says anything about it`, near(r, known.filter(k => !['size', 'touches'].includes(k)), 'Give it to the areas as a number.'))
  const homes = list.map(a => ({ name: a.name, word: a.name, size: a.size, touches: [] })); list.forEach((a, i) => (a.touches ?? []).forEach(t => { const j = at.get(t); if (j === undefined) fail('E726', `the area '${a.name}' touches '${t}', and there is no such area`, near(t, [...at.keys()])); if (!homes[i].touches.includes(j)) homes[i].touches.push(j); if (!homes[j].touches.includes(i)) homes[j].touches.push(i) }))
  const rows = list.map(a => ({ ...Object.fromEntries(names.map(r => [r, 0])), x: a.at?.[0] ?? 0, z: a.at?.[1] ?? 0, ...a })); return { n: list.length, see: q => rows[q], home: Int16Array.from(list.keys()), homes, m2: q => list[q].size, words: [], grid: false, asked: new Map() }
}

function answers(ground, wanted) {
  const { n, see, asked } = ground, jobs = []; for (const [key, ask, who, most] of wanted) if (!asked.has(key)) { asked.set(key, new Float32Array(n)); jobs.push({ ask, who, most, into: asked.get(key) }) } if (!jobs.length) return
  for (let q = 0; q < n; q++) {
    const c = see(q); for (const { ask, who, most, into } of jobs) {
      let v = +ask(c); if (v < 0 && v > -1e-9) v = 0; if (!(v >= 0 && v <= most)) fail('E729', `${who} gives ${typeof ask(c) === 'string' ? `'${ask(c)}'` : v} at x ${c.x.toFixed(1)}, z ${c.z.toFixed(1)}`, most < 2 ? 'It has to be a number from 0, not at all, to 1, very well. Yes and no are fine, too.' : 'A food is a number: how many kilograms of it grow on a square meter in a year.')
      into[q] = v
    }
  }
}


const foodsOf = (k, kinds, absent) => k.foods ? k.foods.filter(f => !absent.includes(f) && f !== k.name) : kinds.filter(i => i !== k && i.weighs >= MOUTHS[k.mouth][0] * k.weighs * .999 && i.weighs <= MOUTHS[k.mouth][1] * k.weighs * 1.001).map(i => i.name)

function webOf(s, ground) {
  const { kinds, absent } = s, { asked, m2, see } = ground, homes = ground.homes, A = homes.length, names = kinds.map(k => k.name), eats = kinds.map(k => foodsOf(k, kinds, absent)), foods = [...new Set(eats.flat())].filter(f => !names.includes(f) && !POOLS.includes(f)), told = v => typeof v === 'function'
  answers(ground, [...kinds.flatMap(k => ['lives', 'sleeps', 'hides'].filter(v => told(k[v])).map(v => [k[v], k[v], `.${v}() of '${k.name}'`, 1.0001])), ...foods.map(f => ['food ' + f, c => c[f], `the food '${f}'`, 1e9])])
  const said = kinds.flatMap(k => [k.lives, k.sleeps].filter(told)).map(v => asked.get(v)), open = foods.filter(f => kinds.some((k, i) => !k.lives && eats[i].includes(f))).map(f => asked.get('food ' + f)), some = [...said, ...open], cells = []; for (let q = 0; q < ground.n; q++) if (ground.home[q] >= 0 && (!some.length || some.some(v => v[q] > 0))) cells.push(q)
  const n = cells.length, ones = new Float32Array(n).fill(1), brief = new Map(), of = key => { if (!brief.has(key)) { const v = asked.get(key), out = new Float32Array(n); for (let q = 0; q < n; q++) out[q] = v[cells[q]]; brief.set(key, out) } return brief.get(key) }, at = v => told(v) ? of(v) : ones
  const home = Int16Array.from(cells, q => ground.home[q]), size = Float32Array.from(cells, q => m2(q)), sumOf = t => { let k = 0; for (const v of t) k += v; return k }, sums = (into, where, f) => { const t = new Float64Array(into); for (let q = 0; q < n; q++) t[where[q]] += f(q); return t }
  const patchOf = new Map(), patchHome = [], patch = new Int32Array(n), lives = kinds.map(k => at(k.lives)); for (let q = 0; q < n; q++) { let id = home[q]; for (const L of lives) id = 2 * id + (L[q] > 0 ? 1 : 0); let r = patchOf.get(id); if (r === undefined) { patchOf.set(id, r = patchHome.length); patchHome.push(home[q]) } patch[q] = r }
  const grows = foods.map(f => of('food ' + f)), total = new Float32Array(n), worth = new Map(), asking = new Set(); for (const g of grows) for (let q = 0; q < n; q++) total[q] += g[q]
  const lies = name => foods.includes(name) ? grows[foods.indexOf(name)] : POOLS.includes(name) ? foods.length ? total : ones : whereOf(names.indexOf(name))
  const whereOf = i => {
    if (worth.has(i)) return worth.get(i); const L = lives[i], out = new Float32Array(n); if (asking.has(i)) return L; asking.add(i); let any = 0
    for (const f of eats[i]) { const v = lies(f), k = names.includes(f) ? kinds[i].passes : f === 'dead' ? .04 : f === 'litter' ? .4 : 1; for (let q = 0; q < n; q++) any += out[q] += L[q] * v[q] * k } if (!(any > 0)) out.set(L); asking.delete(i); worth.set(i, out); return out
  }
  const order = kinds.map((k, i) => i).sort((a, b) => kinds[b].weighs - kinds[a].weighs || eats[b].includes(names[a]) - eats[a].includes(names[b]) || a - b), bands = []; for (const i of order) { const w = whereOf(i), t = sums(A, home, q => w[q] * size[q]); if (kinds[i].roams) bands.push({ i, area: -1 }); else t.forEach((v, area) => { if (v > 0) bands.push({ i, area }) }) }
  const shares = kinds.map((k, i) => { const spread = v => { const t = sums(A, home, q => v[q] * size[q]), out = new Float32Array(n), every = sumOf(t); for (let q = 0; q < n; q++) { const b = k.roams ? every : t[home[q]]; if (b > 0) out[q] = v[q] * size[q] / b } return out }, up = spread(whereOf(i)); return { up, down: k.sleeps ? spread(at(k.sleeps)) : up } })
  const R = patchHome.length, F = foods.length, LITTER = F * R, DEAD = LITTER + R, stocks = DEAD + A, supply = new Float64Array(F * R), P = bands.length, first = new Int32Array(P + 1), from = [], reach = [], links = [], hours = []; grows.forEach((g, f) => supply.set(sums(R, patch, q => g[q] * size[q]), f * R))
  const long = k => k.awake.filter(Boolean).length / 24, hidden = bands.map(({ i, area }) => { const h = kinds[i].hides; if (!told(h)) return h; const H = at(h), { up, down } = shares[i], day = long(kinds[i]), t = sums(A, home, q => H[q] * (day * up[q] + (1 - day) * down[q])); return area < 0 ? sumOf(t) : t[area] })
  const part = (i, name, into, where) => { const v = lies(name), L = lives[i], a = sums(into, where, q => v[q] * size[q] * L[q]), b = sums(into, where, q => v[q] * size[q]); return a.map((x, h) => b[h] ? x / b[h] : 0) }, seen = new Map(), once = (key, make) => { if (!seen.has(key)) seen.set(key, make()); return seen.get(key) }
  const meets = (k, i) => {
    const L = lives[k], { up, down } = shares[i], K = kinds[k].awake, I = kinds[i].awake, w = K.filter((on, h) => on && I[h]).length / (K.filter(Boolean).length || 1), a = sums(A, home, q => up[q] * L[q]), b = down === up ? a : sums(A, home, q => down[q] * L[q]), x = sumOf(a), y = sumOf(b)
    return { share: a.map((v, h) => w * v + (1 - w) * b[h]), when: K.map((on, h) => on && (I[h] ? x : y) > .05 * Math.max(x, y)) }
  }
  bands.forEach(({ i, area }, p) => {
    first[p] = from.length; const here = a => area < 0 || a === area, put = (stock, r, name, a, when) => { if (r > 1e-4) { from.push(stock); reach.push(Math.min(1, r)); links.push({ p, name, a }); hours.push(when) } }
    for (const name of eats[i]) {
      const j = names.indexOf(name), f = foods.indexOf(name), all = kinds[i].awake
      if (name === 'dead') once(`${i} dead`, () => part(i, name, A, home)).forEach((r, a) => here(a) && put(DEAD + a, r, name, a, all))
      else if (j < 0) once(`${i} ${name}`, () => part(i, name, R, patch)).forEach((r, k) => here(patchHome[k]) && put((f < 0 ? LITTER : f * R) + k, r, name, patchHome[k], all))
      else { const { share: m, when } = once(`${i} ${name}`, () => meets(i, j)); bands.forEach((b, r) => { if (b.i !== j) return; if (b.area < 0) put(stocks + r, area < 0 ? sumOf(m) : m[area], name, area, when); else if (here(b.area)) put(stocks + r, m[b.area], name, b.area, when) }) }
    }
  }); first[P] = from.length
  const spread = bands.map(({ i, area }) => { if (area >= 0) return null; const { up, down } = shares[i], day = long(kinds[i]), t = sums(A, home, q => day * up[q] + (1 - day) * down[q]), all = sumOf(t); return t.map((v, a) => all ? v / all : a ? 0 : 1) })
  const each = f => Float64Array.from(bands, ({ i }) => f(kinds[i])), next = bands.map(b => b.area < 0 ? [] : bands.flatMap((c, r) => c.i === b.i && homes[b.area].touches.includes(c.area) ? [r] : [])), grown = Object.fromEntries(foods.map(f => { const v = asked.get('food ' + f), t = new Float64Array(A); for (let q = 0; q < ground.n; q++) if (ground.home[q] >= 0) t[ground.home[q]] += v[q] * m2(q); return [f, t] }))
  return { kinds, names, eats, foods, bands, homes, A, R, F, LITTER, DEAD, stocks, supply, grows: grown, patchHome, cells, home, size, many: P, first, from: Int32Array.from(from), reach: Float64Array.from(reach), links, hours, shares, hides: Float64Array.from(hidden), spread, next, body: each(k => k.weighs / 3), want: each(k => need(k.weighs, k)), births: each(k => k.fixed === null ? young(k.weighs, k) : 0), fixed: bands.map(({ i }) => told(kinds[i].fixed) ? +kinds[i].fixed(see(cells[0] ?? 0)) : kinds[i].fixed), safe: new Float64Array(P), fed: new Float64Array(P), left: new Float64Array(P), taken: new Float64Array(from.length), X: new Float64Array(stocks + P), grown: new Float64Array(stocks), was: new Float64Array(P) }
}


function year(web, N, grown) {
  const { X, stocks, many, body, births, hides, want, first, from, reach, safe, fed, left, taken } = web

  X.set(grown)
  for (let p = 0; p < many; p++) {
    const all = N[p] * (1 + births[p]) * body[p]
    safe[p] = hides[p] * all
    X[stocks + p] = all - safe[p]
  }

  for (let p = 0; p < many; p++) {
    let food = 0
    for (let l = first[p]; l < first[p + 1]; l++) food += reach[l] * X[from[l]]
    const eaten = found(food, (X[stocks + p] + safe[p]) / body[p] * want[p])
    for (let l = first[p]; l < first[p + 1]; l++) {
      taken[l] = food ? eaten * reach[l] * X[from[l]] / food : 0
      X[from[l]] -= taken[l]
    }
    fed[p] = eaten / want[p]
  }

  for (let p = 0; p < many; p++) {
    left[p] = (X[stocks + p] + safe[p]) / body[p]
    N[p] = Math.min(fed[p], left[p])
  }
}

function lay({ bands, spread, R, A }, pools, p, kg) { const { area } = bands[p]; if (area >= 0) pools[R + area] += kg; else for (let a = 0; a < A; a++) pools[R + a] += kg * spread[p][a] }
function passed(web, N, pools, supply, book) {
  const { X, many, body, births, fixed, R, LITTER, taken, first, grown, was, left } = web; grown.set(supply); grown.set(pools, LITTER)
  for (let p = 0; p < many; p++) { if (fixed[p] !== null) N[p] = fixed[p]; was[p] = N[p] } year(web, N, grown)
  let burnt = 0, rotted = 0, guests = 0, eaten = 0; for (let k = 0; k < pools.length; k++) { rotted += X[LITTER + k]; pools[k] = 0 } for (let k = 0; k < LITTER; k++) pools[k % R] += X[k]
  for (let p = 0; p < many; p++) {
    let e = 0; for (let l = first[p]; l < first[p + 1]; l++) e += taken[l]; eaten += e
    if (fixed[p] !== null) { guests += (was[p] - left[p]) * body[p]; burnt += e; N[p] = fixed[p]; continue }
    burnt += e - births[p] * body[p] * N[p]; lay(web, pools, p, (left[p] - N[p]) * body[p])
  }
  if (book) { let into = 0; for (const v of supply) into += v; book.grown = into + guests; book.burnt = burnt; book.rotted = rotted; book.eaten = eaten }
}
const held = (web, N, pools) => { let sum = 0; for (let p = 0; p < web.many; p++) sum += N[p] * web.body[p] * (1 + web.births[p]); for (const v of pools) sum += v; return sum }

const FEW = .5          // fewer than half an animal on average means that nobody lives there

function allowed(web) {
  const { X, stocks, first, from, reach, body, want, births, many, supply, LITTER, fixed, R, A } = web, N = new Float64Array(many), all = supply.reduce((a, b) => a + b, 0)
  for (let turn = 0; turn < 12; turn++) { X.fill(0); X.set(supply); X.fill(.1 * all / (R + A), LITTER, stocks); for (let p = 0; p < many; p++) X[stocks + p] = N[p] * births[p] * body[p]; for (let p = 0; p < many; p++) { let food = 0; for (let l = first[p]; l < first[p + 1]; l++) food += reach[l] * X[from[l]]; const part = fixed[p] === null ? births[p] / (1 + births[p]) : 0; for (let l = first[p]; l < first[p + 1]; l++) X[from[l]] *= 1 - part * reach[l]; N[p] = fixed[p] ?? food * part / want[p] } }
  return N
}
function calm(web) {
  const { many, fixed, bands, supply, patchHome, A, R, first, from, stocks, births, reach, body, want, LITTER } = web, most = allowed(web), room = new Float64Array(many), over = new Uint8Array(many), out = new Uint8Array(many), pools = new Float64Array(R + A), before = new Float64Array(many), N = new Float64Array(many)
  const begin = () => { pools.fill(0); supply.forEach((v, k) => { pools[k % R] += .4 * v; pools[R + patchHome[k % R]] += .04 * v }); for (let p = 0; p < many; p++) N[p] = out[p] ? 0 : fixed[p] ?? most[p] / 2 }
  const rest = small => { for (let y = 0, move = 1; y < 3000 && move > small; y++) { before.set(N); passed(web, N, pools, supply); move = 0; for (let p = 0; p < many; p++) { if (N[p] < 1e-4) N[p] = 0; move = Math.max(move, Math.abs(N[p] - before[p]) / (before[p] + 1e-6)) } } }
  const enough = p => { let food = 0; for (let l = first[p]; l < first[p + 1]; l++) { const k = from[l]; food += reach[l] * (k < LITTER ? supply[k] : k < stocks ? pools[k - LITTER] : N[k - stocks] * births[k - stocks] * body[k - stocks]) } return food * births[p] / (1 + births[p]) / want[p] >= FEW }
  begin(); for (let round = 0; round <= 2 * many; round++) {
    rest(1e-5); let who = -1; const eaten = []; for (let p = 0; p < many; p++) if (!N[p] && !out[p] && enough(p)) eaten.push(p)
    const blame = p => { if (!out[p] && fixed[p] === null && (who < 0 || births[p] > births[who])) who = p }, bites = (p, is) => { for (let l = first[p]; l < first[p + 1]; l++) if (is(from[l])) return true; return false }
    for (const lost of eaten) { for (let p = 0; p < many; p++) if (bites(p, k => k === stocks + lost)) blame(p); if (bites(lost, k => k >= stocks)) blame(lost) }
    if (who >= 0) { out[who] = over[who] = 1; room[who] = most[who]; begin(); continue }
    const few = [], meet = (p, q) => bands[p].area === bands[q].area || bands[p].area < 0 || bands[q].area < 0; for (let p = 0; p < many; p++) if (N[p] > 0) { room[p] = N[p]; if (fixed[p] === null && N[p] < FEW) few.push(p) } if (!few.length) break
    for (const p of few.filter(p => !few.some(q => meet(p, q) && (N[q] < N[p] || N[q] === N[p] && q < p)))) { N[p] = 0; out[p] = 1 }
  }
  rest(1e-10); for (let p = 0; p < many; p++) if (N[p] > 0) room[p] = N[p]; return { N, room, over, pools }
}


const tidy = v => v === 0 ? 0 : +v.toPrecision(3)
const hoursIn = on => { const n = on.filter(Boolean).length; if (!n || n === 24) return n ? [0, 24] : null; let best = [0, 0]; for (let h = 0; h < 24; h++) if (on[h] && !on[(h + 23) % 24]) { let k = 0; while (on[(h + k) % 24]) k++; if (k > best[1]) best = [h, k] } return [best[0], (best[0] + best[1]) % 24 || 24] }

function settled(web, { N, pools }) {
  const { bands, links, taken, first, home, shares, A } = web; if (!bands.some(b => b.area < 0)) return; passed(web, Float64Array.from(N), Float64Array.from(pools), web.supply)
  bands.forEach(({ i, area }, p) => { if (area >= 0) return; const kg = new Float64Array(A), now = new Float64Array(A), up = shares[i].up; for (let l = first[p]; l < first[p + 1]; l++) if (links[l].a >= 0) kg[links[l].a] += taken[l]; const all = kg.reduce((a, b) => a + b, 0); if (!(all > 0)) return; for (let q = 0; q < up.length; q++) now[home[q]] += up[q]; const out = up.map((v, q) => now[home[q]] ? v / now[home[q]] * kg[home[q]] / all : 0); shares[i] = { up: out, down: shares[i].down === up ? out : shares[i].down } })
}
export class Life {
  #web; #calm; #start; #years; #arrows; #others = {}
  constructor(s, ground, seed = 1, start = null) { this.state = s; this.ground = ground; this.seed = seed; this.#web = webOf(s, ground); this.#calm = calm(this.#web); this.#start = start; settled(this.#web, this.#calm) }
  get kinds() { return this.#web.names }
  get inShort() { const n = this.count(); return `a life: ${Object.entries(n).slice(0, 5).map(([k, v]) => `${v >= 1000 ? Math.round(v).toLocaleString('en-US') : v} of '${k}'`).join(', ')}${Object.keys(n).length > 5 ? ' …' : ''}` }
  get areas() { return this.ground.homes.map(h => h.name) }
  get bodies() { return Object.fromEntries(this.#web.kinds.map(k => [k.name, { weighs: k.weighs, cold: k.cold, need: need(k.weighs, k), young: young(k.weighs, k) }])) }

  #kind(name) { const i = this.#web.names.indexOf(name); return i >= 0 ? i : fail('E728', `nobody in this community is called '${name}'`, near(name, this.#web.names)) }
  #area(name) { const a = this.areas.indexOf(name); return a >= 0 ? a : fail('E727', `there is no area called '${name}'`, near(name, this.areas)) }
  #cells(where, within = null) {
    const { ground: g } = this, { home, homes, words } = g; if (where === undefined || where === null || where === 'all') return null
    if (Array.isArray(where) && g.grid && within > 0) { const c = g.size / (g.fine - 1), [x, z] = where; return q => Math.hypot(q % g.fine * c - g.size / 2 - x, (q / g.fine | 0) * c - g.size / 2 - z) < within }
    if (Array.isArray(where) && g.grid) { const c = g.size / (g.fine - 1), k = v => Math.max(0, Math.min(g.fine - 1, Math.round((v + g.size / 2) / c))), h = home[k(where[1]) * g.fine + k(where[0])]; return q => home[q] === h }
    const a = homes.findIndex(h => h.name === where); if (a >= 0) return q => home[q] === a; const map = words.find(([, t]) => t.words.includes(where)); if (map) { const k = map[1].words.indexOf(where); return q => map[1].v[this.ground.full(q)] === k } if (homes.some(h => h.word === where)) return q => homes[home[q]]?.word === where
    return fail('E727', `there is no area called '${where}'`, near(where, [...homes.map(h => h.name), ...words.flatMap(([, t]) => t.words)]))
  }
  count(where, { hour = null, within = null } = {}) {
    const { bands, shares, kinds, cells, home } = this.#web, { N } = this.#calm, is = this.#cells(where, within), out = Object.fromEntries(kinds.map(k => [k.name, 0]))
    bands.forEach(({ i, area }, p) => {
      let part = 1; if (is) { const { up, down } = shares[i], day = hour === null ? kinds[i].awake.filter(Boolean).length / 24 : +kinds[i].awake[Math.floor(hour) % 24]; part = 0; for (let q = 0; q < cells.length; q++) if ((area < 0 || home[q] === area) && is(cells[q])) part += day * up[q] + (1 - day) * down[q] }
      out[kinds[i].name] += N[p] * part
    }); for (const k in out) out[k] = tidy(out[k]); return out
  }
  where(name, hour = 12) {
    const { ground: g } = this, i = this.#kind(name), { bands, shares, kinds, cells, home, size } = this.#web, v = shares[i][kinds[i].awake[Math.floor(hour) % 24] ? 'up' : 'down'], out = g.grid ? new Table(g.size, g.fine) : { v: new Float32Array(g.n) }
    bands.forEach((b, p) => { if (b.i === i) for (let q = 0; q < cells.length; q++) if (b.area < 0 || home[q] === b.area) out.v[cells[q]] = this.#calm.N[p] * v[q] / size[q] }); return out
  }
  awake(name) { return [...this.#web.kinds[this.#kind(name)].awake] }
  best(name) { const { ground: g } = this; if (!g.grid) return null; const { shares, cells } = this.#web, { up } = shares[this.#kind(name)]; let k = -1; for (let q = 0; q < up.length; q++) if (k < 0 || up[q] > up[k]) k = q; if (k < 0) return null; const c = g.size / (g.fine - 1), q = cells[k]; return [q % g.fine * c - g.size / 2, (q / g.fine | 0) * c - g.size / 2] }
  room(name) { const i = this.#kind(name); return tidy(this.#web.bands.reduce((s, b, p) => s + (b.i === i ? this.#calm.room[p] : 0), 0)) }
  grown(area = null) { const { foods, grows } = this.#web, a = area === null ? -1 : this.#area(area); return Object.fromEntries(foods.map(f => [f, tidy(a < 0 ? grows[f].reduce((x, y) => x + y, 0) : grows[f][a])])) }

  get greedy() { return [...new Set(this.#web.bands.flatMap((b, p) => this.#calm.over[p] ? [this.kinds[b.i]] : []))] }

  get arrows() {
    return this.#arrows ??= (() => {
      const web = this.#web, { bands, kinds, homes, links, hours, taken } = web, all = new Map(); passed(web, Float64Array.from(this.#calm.N), Float64Array.from(this.#calm.pools), web.supply)
      links.forEach(({ p, name, a }, l) => { if (!(taken[l] > 1e-9)) return; const to = kinds[bands[p].i].name, at = a < 0 ? 'all' : homes[a].name, id = `${name}>${to}@${at}`, old = all.get(id); if (old) old.kg += taken[l]; else all.set(id, { from: name, to, kg: taken[l], at, hours: hoursIn(hours[l]) }) })
      return [...all.values()].map(a => ({ ...a, kg: tidy(a.kg) })).sort((a, b) => b.kg - a.kg)
    })()
  }

  #run() {
    if (this.#years) return this.#years; const web = this.#web, { bands, homes, foods, many, next, births, body, kinds, left, fixed, R, patchHome } = web, { years, weather } = this.state, N = Float64Array.from(this.#calm.N), pools = Float64Array.from(this.#calm.pools)
    for (let p = 0; p < many; p++) if (this.#calm.over[p]) N[p] = this.#calm.room[p]; if (this.#start) bands.forEach((b, p) => { const v = this.#start(kinds[b.i].name, homes[b.area]?.name ?? 'all'); if (v !== undefined && fixed[p] === null) N[p] = v })
    const luck = foods.map(f => [random(`weather ${this.seed} ${f}`), homes.map(h => random(`weather ${this.seed} ${f} ${h.name}`))]), roads = bands.map((b, p) => next[p].length ? random(`way ${this.seed} ${kinds[b.i].name} ${homes[b.area].name}`) : null), supply = Float64Array.from(web.supply), now = new Float64Array(many)
    const n = new Float32Array((years + 1) * many), book = {}, books = { grown: [0], eaten: [0], burnt: [0], rotted: [0], held: [held(web, N, pools)] }; n.set(N)
    for (let y = 1; y <= years; y++) {
      luck.forEach(([all, own], f) => { const w = 2 * all() - 1, here = own.map(o => 1 + weather * (w + 2 * o() - 1) / 2); for (let r = 0; r < R; r++) supply[f * R + r] = web.supply[f * R + r] * here[patchHome[r]] }); passed(web, N, pools, supply, book)
      for (let p = 0; p < many; p++) if (fixed[p] === null && N[p] > 0 && N[p] < FEW) { lay(web, pools, p, N[p] * body[p] * (1 + births[p])); N[p] = 0 } now.set(N)
      for (let p = 0; p < many; p++) if (roads[p] && roads[p]() < kinds[bands[p].i].crosses && !now[p]) for (const r of next[p]) { const b = R + bands[r].area, takes = body[p] * (1 + births[p]); if (now[r] && left[r] - now[r] >= 1 + births[r] && pools[b] >= takes) { pools[b] -= takes; N[p] = 1; break } }
      n.set(N, y * many); for (const k of ['grown', 'eaten', 'burnt', 'rotted']) books[k].push(book[k]); books.held.push(held(web, N, pools))
    } return this.#years = { n, books }
  }
  get years() { const { n } = this.#run(), { many, bands, names } = this.#web; return Array.from({ length: this.state.years + 1 }, (_, y) => { const row = { year: y }; for (const k of names) row[k] = 0; for (let p = 0; p < many; p++) row[names[bands[p].i]] += n[y * many + p]; for (const k of names) row[k] = tidy(row[k]); return row }) }
  of(name, area = null) { const i = this.#kind(name), a = area === null ? -1 : this.#area(area), { n } = this.#run(), { many, bands } = this.#web; return Array.from({ length: this.state.years + 1 }, (_, y) => { let s = 0; for (let p = 0; p < many; p++) if (bands[p].i === i && (a < 0 || bands[p].area === a || bands[p].area < 0)) s += n[y * many + p]; return s }) }
  get books() { return this.#run().books }
  get balance() { const { grown, burnt, rotted, held: h } = this.books, s = l => l.reduce((x, y) => x + y, 0); return s(grown) - s(burnt) - s(rotted) - (h.at(-1) - h[0]) }
  get gone() { return this.kinds.map(kind => { const l = this.of(kind); return { kind, year: l[0] && !l.at(-1) ? l.findLastIndex(v => v > 0) + 1 : -1 } }).filter(g => g.year > 0).sort((a, b) => a.year - b.year) }
  get lasts() { return this.gone.length === 0 }

  leavers(pool, by = null) {
    const web = this.#web, { bands, links, first, from, reach, kinds, foods, R, A, LITTER, DEAD, body, fixed, left, X, spread } = web, dead = pool === 'dead', [start, many] = dead ? [DEAD, A] : [LITTER, R], finds = new Float64Array(many), me = by === null ? -1 : this.#kind(by), N = Float64Array.from(this.#calm.N), kg = new Map(), add = (name, v) => { if (v > 1e-9) kg.set(name, (kg.get(name) ?? 0) + v) }
    if (me < 0) finds.fill(1); else bands.forEach((b, p) => { if (b.i === me) for (let l = first[p]; l < first[p + 1]; l++) { const k = from[l] - start; if (k >= 0 && k < many) finds[k] = Math.max(finds[k], reach[l]) } }); void links
    passed(web, N, Float64Array.from(this.#calm.pools), web.supply)
    if (dead) bands.forEach((b, p) => { if (fixed[p] !== null) return; let part = 0; if (b.area >= 0) part = finds[b.area]; else for (let a = 0; a < A; a++) part += spread[p][a] * finds[a]; add(kinds[b.i].name, (left[p] - N[p]) * body[p] * part) }); else foods.forEach((name, f) => { for (let r = 0; r < R; r++) add(name, X[f * R + r] * finds[r]) })
    return [...kg].map(([from, v]) => ({ from, kg: tidy(v) })).sort((a, b) => b.kg - a.kg)
  }

  why(name, deep = 6) {
    const n = this.count()[name] ?? this.#kind(name), room = this.room(name), eaten = this.arrows.filter(a => a.to === name), add = (l, key) => { const m = new Map(); for (const a of l) m.set(a[key], (m.get(a[key]) ?? 0) + a.kg); return [...m].sort((a, b) => b[1] - a[1]) }, all = eaten.reduce((s, a) => s + a.kg, 0), node = { name, kind: 'life', value: n, because: [] }
    if (!n) { node.room = room; if (this.greedy.includes(name)) node.greedy = true; else node.times = room ? tidy(FEW / room) : Infinity } if (!deep) return node
    for (const [who] of add(this.arrows.filter(a => a.from === name), 'to')) { const instead = (this.#others[who] ??= this.without(who).count())[name]; if (n && instead > 1.1 * n) node.because.push({ name: who, kind: 'life', value: this.count()[who], if: 'nobody', instead, much: instead / n, because: [] }) }
    const foods = n ? add(eaten, 'from') : this.#web.eats[this.#kind(name)].map(f => [f, 0]); for (const [food, kg] of foods) node.because.push({ ...this.kinds.includes(food) ? this.why(food, deep - 1) : { name: food, kind: 'food', value: this.grown()[food], because: [] }, kg, share: all ? tidy(kg / all) : 0 })
    return node
  }
  says(name) {
    const n = this.count()[name] ?? this.#kind(name), w = this.why(name, 1), kg = v => v >= 1000 ? `${tidy(v / 1000)} tons` : `${tidy(v)} kg`, many = v => v >= 10 ? Math.round(v).toLocaleString('en-US') : tidy(v), out = [], hunters = w.because.filter(b => b.if), foods = w.because.filter(b => !b.if), list = l => l.length < 2 ? l[0] : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`
    if (!n && w.greedy) return [`None of them live here. There would be food for ${many(w.room)}, but they would eat more than grows back.`, `Each of them has ${tidy(this.bodies[name].young)} young a year, and ${list(foods.map(b => b.name).filter(f => this.bodies[f]).map(f => `each ${f} ${tidy(this.bodies[f].young)}`))}.`]
    if (!n) { out.push(w.room ? `None of them live here. There would be food for ${w.room} of them.` : 'None of them live here, because there is nothing for them to eat.'); if (foods.length) out.push(`They eat ${list(foods.map(b => b.name))}.`); if (w.room) out.push(`${w.times} times as much would have to grow, and one could stay.`); return out }
    out.push(`There are ${many(n)}.`); if (foods.length) out.push(`In a year they eat ${list(foods.map(b => `${kg(b.kg)} of ${b.name}`))}.`); for (const b of hunters) out.push(`Without the ${b.name} there would be ${many(b.instead)}.`); if (!hunters.length) out.push(this.arrows.some(a => a.from === name) ? 'Whoever hunts them makes little difference to their number.' : 'Nobody hunts them.'); return out
  }

  without(name, { at = null } = {}) {
    this.#kind(name); if (at !== null) this.#area(at); const now = this.#today(), start = (k, a) => k === name && (at === null || a === at) ? 0 : now(k, a), { state: s } = this
    return new Life(at === null ? { ...s, kinds: s.kinds.filter(k => k.name !== name), absent: [...s.absent, name] } : s, this.ground, this.seed, start)
  }
  with(...more) { const now = this.#today(), fresh = more.map(m => stateOf(m)?.name); return new Life(joined(this.state, more), this.ground, this.seed, (k, a) => fresh.includes(k) ? undefined : now(k, a)) }
  begin(start) { const old = this.#start; return new Life(this.state, this.ground, this.seed, (k, a) => start(k, a) ?? old?.(k, a)) }
  under(more) { return new Life({ ...this.state, ...Object.fromEntries(Object.entries(settings({ ...pick(this.state), ...more })).filter(([k]) => k !== 'places')) }, this.ground, this.seed, this.#start) }
  #today() { const { bands, homes, kinds } = this.#web, m = new Map(bands.map((b, p) => [`${kinds[b.i].name}@${homes[b.area]?.name ?? 'all'}`, this.#calm.N[p]])); return (k, a) => m.get(`${k}@${a}`) }
  toJSON() { return { kinds: this.kinds, areas: this.areas, n: [...this.#calm.N].map(tidy), seed: this.seed } }
}


const joined = (s, more) => { const kinds = [...s.kinds]; for (const m of more.flat()) { if (kindOf(m) !== 'animal') fail('E726', `community() takes animals, not a ${kindOf(m)}`, "For example community([animal('moorling', { weighs: 16 }).eats('grass')])."); const k = stateOf(m), at = kinds.findIndex(q => q.name === k.name); if (at < 0) kinds.push(k); else kinds[at] = k } return { ...s, kinds, absent: s.absent.filter(n => !kinds.some(k => k.name === n)) } }
const settings = asks('community', { places: null, weather: .3, years: 200, last: [] }, o => { if (!(o.weather >= 0 && o.weather < 1)) fail('E732', `the weather of community() is ${o.weather}`, 'How much better or worse than usual a year can be, from 0 to 1: { weather: 0.3 }.'); if (!(o.years >= 1 && o.years <= 5000)) fail('E732', `community() cannot look ${o.years} years ahead`, 'From 1 to 5,000.'); return { places: o.places, last: o.last, weather: o.weather, years: Math.round(o.years) } })
const pick = ({ places, weather, years, last }) => ({ places, weather, years, last })
const readBy = s => { const names = s.kinds.map(k => k.name), out = new Set(['seed']); if (s.places) out.add(s.places); for (const k of s.kinds) { for (const r of [k.lives, k.sleeps, k.hides, k.fixed]) if (typeof r === 'function') for (const n of readsOf(r, `a rule of '${k.name}'`)) out.add(n); for (const f of k.foods ?? []) if (!names.includes(f) && !POOLS.includes(f) && !s.absent.includes(f)) out.add(f) } return [...out] }

export const community = api('community', {
  start(kinds = [], more = {}) {
    if (!Array.isArray(kinds)) fail('E726', `community() takes a list of kinds, not a ${kindOf(kinds)}`, 'In square brackets: community([moth, slip]).')
    const twice = kinds.map(k => stateOf(k)?.name).find((n, i, l) => n && l.indexOf(n) !== i); if (twice) fail('E726', `two animals are called '${twice}'`, 'Every animal needs a name of its own, because others eat it by its name.'); return joined({ kinds: [], absent: [], ...settings(more) }, kinds)
  },
  methods: { with: (s, ...more) => joined(s, more), without: (s, ...names) => { for (const n of names) if (!s.kinds.some(k => k.name === n)) fail('E728', `nobody in this community is called '${n}'`, near(n, s.kinds.map(k => k.name))); return { kinds: s.kinds.filter(k => !names.includes(k.name)), absent: [...s.absent, ...names] } } },
  gives: {
    kinds: s => s.kinds.map(k => k.name),
    reads: readBy, make: s => (all, world) => new Life(s, groundOf(all, world, s.places), world.seed), print: () => undefined, keep: () => undefined,
    why: s => (world, at, asked) => {
      const life = [...world.values.values()].find(v => v instanceof Life && v.state === s), of = asked?.of; if (!of) return readBy(s).filter(r => world.lines[r]).map(name => ({ name }))
      const many = v => v >= 10 ? Math.round(v).toLocaleString('en-US') : String(tidy(v)), known = new Map(), about = name => { if (!known.has(name)) known.set(name, life.why(name, 1)); return known.get(name) }
      const lives = name => { const n = about(name); return n.value ? `There are ${many(n.value)} of '${name}'.` : n.greedy ? `Nobody of '${name}' lives here: they would eat more than grows back.` : `Nobody of '${name}' lives here: there would be food for ${n.room} of them.` }
      const rank = node => { let q = node; while (q.because?.[0]) q = q.because[0]; return s.last.includes(node.name) || s.last.includes(q.name) ? 2 : q.kind === 'param' ? 0 : 1 }, sorted = list => [...list].sort((a, b) => rank(a) - rank(b) || (a.far ?? 9) - (b.far ?? 9))
      const spot = (who, f) => { const w = life.where(who, Math.max(0, life.awake(who).indexOf(true))), t = world.get(f); let best = null, most = 0; for (let q = 0; q < w.v.length; q++) if (w.v[q] > 0) { const p = w.point(q), v = w.v[q] * t.v[t.cellAt(...p)]; if (v > most) { most = v; best = p } } return best ?? life.best(who) ?? at }
      const food = (name, who, words, more) => { const own = world.why(name, spot(who, name), 5); return { ...own, ...more, all: life.grown()[name], words: typeof own.value === 'number' ? `${words}, and where most of it is eaten, ${+own.value.toPrecision(2)} kg on a square meter.` : words + '.', because: sorted(own.because) } }
      const kindly = (name, words, seen, deep) => {
        const node = about(name), eat = node.value ? 'They eat' : 'They would eat', way = [...seen, name], out = [], next = () => out.length ? Math.min(deep - 1, 1) : deep - 1
        if (deep > 0) for (const { name: f, kg, share, if: hunts } of node.because) {
          const more = { kg, share }; if (hunts) continue; if (POOLS.includes(f)) {
            const from = life.leavers(f, name).find(l => !way.includes(l.from)); if (!from) continue; if (f === 'litter') out.push(food(from.from, name, `${eat} what has fallen to the ground, most of it from '${from.from}': ${many(from.kg)} kg in a year`, { ...more, through: f }))
            else out.push({ ...kindly(from.from, `${eat} what has died, and most of it is left by '${from.from}'. ${lives(from.from)}`, way, next()), ...more, through: f })
          } else if (life.kinds.includes(f)) { if (!way.includes(f)) out.push({ ...kindly(f, `${eat} '${f}'. ${lives(f)}`, way, next()), ...more }) } else out.push(food(f, name, `${eat} '${f}': there are ${many(life.grown()[f])} kg of it in a year`, more))
        }
        if (deep > 0) for (const h of node.because) if (h.if && !way.includes(h.name)) out.push({ ...kindly(h.name, `Without '${h.name}' there would be ${many(h.instead)}. ${lives(h.name)}`, way, next()), if: h.if, instead: h.instead, much: h.much })
        return { ...node, words, because: out }
      }
      return [kindly(of, lives(of), [], 7)]
    },
    over: s => (areas, { seed = 1 } = {}) => new Life(s, groundIn(areas, readBy(s)), seed),
  },
  docs: {
    $: "Kinds that share a land. It is a rule for a page: .once('life', community([midge, moorling])). places: the name of a map of words or of a list of areas(), if each area has a life of its own. weather: how much better or worse than usual a year can be. years: how far it looks ahead",
    with: 'Add kinds. One with the same name takes the place of the old one', without: 'The same community without somebody', kinds: 'Their names', reads: 'What its rules read', make: 'Used by the page', print: 'Used by the page', keep: 'Used by the page', why: 'Used by the page',
    over: "Count over a list of areas: .over([{ name: 'moor', size: 14000, grass: 0.6, touches: ['forest'] }])",
  },
})
