import { kindOf, stateOf } from './core.js'
import { help, helpers, wake } from './helpers.js'
import { World, Table, makers, readsOf, free } from './systems.js'

const shared = new Map()
export const share = (name, page, file) => { shared.set(name, { name, file, page: stateOf(page) }) }
const homeOf = (world, name) => { const own = world.page.lines[name]; for (const s of shared.values()) if (own && s.page.lines[name] === own) return s; return null }

function toldFor(world, name, { page }) {
  const told = [], seen = new Set(); let fine = Object.values(chosenIn(world, page)).every(sendable)          // a plan of one's own, for example, has lambdas in it
  const visit = names => { for (const r of names) {
    if (free(r) || seen.has(r)) continue; seen.add(r); const own = world.lines[r], known = page.lines[r]; if (own.kind === 'param') continue
    if (own === known && !own.how.elsewhere) { visit(own.reads); continue } if (!world.values.has(r) || !known || own !== known && !(world.values.get(r) instanceof Table)) { fine = false; continue }
    told.push(r); visit(readsOf(travels(known).take))          // what somebody needs to make the same answer of it again
  } }
  visit(world.lines[name].reads); return fine ? told : null
}
const chosenIn = (world, { lines }) => Object.fromEntries(Object.values(lines).filter(l => l.kind === 'param').map(({ name }) => [name, world.chosen[name] ?? world.lines[name].rule]))
const sendable = v => v === null || !['function', 'object'].includes(typeof v) || ['list', 'object'].includes(kindOf(v)) && Object.values(v).every(sendable)
const usual = { send: v => v, take: (_, sent) => sent }, tables = { send: ({ size, n, words, v }) => ({ size, n, words, v }), take: (_, { size, n, words, v }) => Object.assign(new Table(size, 2, words), { n, cell: size / (n - 1), v }) }
const travels = line => line.kind === 'map' ? tables : { ...usual, ...line.how.elsewhere }
function letterFor(world, { name: page, file, page: { lines } }, names, name, part, told) {
  const known = names.map(n => { const print = world.prints[n], old = told.get(`${page} ${n}`) === print; told.set(`${page} ${n}`, print); return old ? [n, print] : [n, print, travels(lines[n]).send(world.values.get(n))] })
  return { page, file, seed: world.seed, size: world.size, fine: world.fine, chosen: chosenIn(world, { lines }), known, name, part }
}

makers.elsewhere = async (world, { name, reads, how: { elsewhere: how } }) => {
  if (!helpers.many || helpers.broken || how.here || world.year) return null; const home = homeOf(world, name), names = home && toldFor(world, name, home); if (!names) return null
  const ask = (part, soon = true) => new Promise(done => help(told => world.wanted() ? letterFor(world, home, names, name, part, told) : null, done, null, soon, null, 'line'))
  if (!how.parts) { const { take } = travels(home.page.lines[name]), sent = await ask(null, 'first'); return sent && { value: take(world.inside(readsOf(take)), sent.is), ms: sent.ms } }
  const all = world.inside(reads), parts = how.parts(all, helpers.many), asked = Promise.all(parts.map(p => ask(p))), own = how.meanwhile ? await slowly(world, how.meanwhile(all)) : null, answers = await asked; await (world.wanted() ? world.turn() : world.pause())
  return { value: await slowly(world, how.join(all, answers.map(a => a && a.is), parts, own)), ms: answers.reduce((ms, a) => ms + (a?.ms ?? 0), 0) }
}
async function slowly(world, work) { if (typeof work?.next !== 'function') return work; for (;;) { const step = work.next(); if (step.done) return step.value; await world.turn() } }
export const awake = name => { const s = shared.get(name); if (s && helpers.many && !helpers.broken) wake(told => told.has(name) ? null : (told.set(name, true), { page: s.name, file: s.file }), 'line') }

const heard = new Map(); let last = null
export async function saidElsewhere({ page: title, file, seed, size, fine, chosen, known = [], name, part }) {
  if (!shared.has(title)) await import(file); if (!name) return [null, []]; const { page } = shared.get(title), lines = { ...page.lines }
  for (const [n, print, sent] of known) {
    const key = `${title} ${n}`, old = page.lines[n], { take } = travels(old); if (heard.get(key)?.print !== print) heard.set(key, { print, line: { ...old, rule: { make: all => take(all, sent) }, reads: readsOf(take), how: { print: () => print, keep: 1 } } }); lines[n] = heard.get(key).line
  }
  const world = new World({ ...page, lines, seed, size, fine }, chosen, last, null, 'written'), { reads, how: { elsewhere: how } } = page.lines[name]; if (last) last.before = null; last = world
  const from = performance.now(), is = how.parts ? how.part(world.inside(reads), part) : travels(page.lines[name]).send(world.get(name)), ms = performance.now() - from, kept = new Set([...world.values].flatMap(([n, v]) => n === name ? [] : listsIn(v))); world.drop(name); return [{ is, ms }, listsIn(is).filter(b => !kept.has(b))]
}
function listsIn(made) { const out = new Set(), seen = new Set(), look = v => { if (!v || typeof v !== 'object' || seen.has(v)) return; seen.add(v); if (ArrayBuffer.isView(v)) { out.add(v.buffer); return } for (const k in v) look(v[k]) }; look(made); return [...out] }
