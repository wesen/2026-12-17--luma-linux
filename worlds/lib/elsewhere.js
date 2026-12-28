// Lines of a page that are worked out elsewhere: by helpers, which are programs on the other cores of the computer, while the page goes on.
// A helper has loaded the same page as we have. So nobody has to send him rules, which are functions and cannot be sent. He gets to know what somebody has chosen, which line he shall work out, and a few answers that are there already.
// Everything else that this line reads, directly or through others, he works out himself, from the same page.
//   .once('trails', rule, { elsewhere: true })                    a helper works out this line, and its answer can be sent as it is
//   .once('ground', rule, { elsewhere: { send, take } })          there are functions in the answer, and they cannot be sent. send(value) gives what can, and take(all, sent) makes the same answer again of it.
//                                                                 What take needs besides stands in its first brackets, as in any other rule.
//   .once('rock', rule, { elsewhere: { parts, part, join } })     several helpers share it. parts(all, many): what each of them does. part(all, which): one of these, done by a helper. join(all, answers, parts, own): the whole answer.
//                                                                 meanwhile(all) is what the page can do itself in this time. own is what came out of it.
//   .once('rough', rule, { elsewhere: { here: true, send, take } })    the page makes it itself, but it tells helpers what came out
// all: what stands in the brackets of the line. If a helper cannot do a part, its answer is null, and join does it here. join and meanwhile can be a function* and pause.
// Whoever is not told a line works it out himself. So elsewhere stands at lines that take long, and all others need nothing.
import { kindOf, stateOf } from './core.js'
import { help, helpers, wake } from './helpers.js'
import { World, Table, makers, readsOf, free } from './systems.js'

// #region shared
// The pages that a helper can load: their name, and the file that tells of them.
const shared = new Map()
export const share = (name, page, file) => { shared.set(name, { name, file, page: stateOf(page) }) }
// Does this line of a world stand like that on a page that helpers have? Another page may have been laid over it.
const homeOf = (world, name) => { const own = world.page.lines[name]; for (const s of shared.values()) if (own && s.page.lines[name] === own) return s; return null }
// #endregion

// #region told
// What has to be told to a helper before he can work out a line: the answers to all lines on the way back that take long, and to those that he does not have because another page has brought them. Behind them nobody has to look.
// null if something cannot be told.
function toldFor(world, name, { page }) {
  const told = [], seen = new Set(); let fine = Object.values(chosenIn(world, page)).every(sendable)          // a plan of one's own, for example, has lambdas in it
  const visit = names => { for (const r of names) {
    if (free(r) || seen.has(r)) continue; seen.add(r); const own = world.lines[r], known = page.lines[r]; if (own.kind === 'param') continue
    if (own === known && !own.how.elsewhere) { visit(own.reads); continue } if (!world.values.has(r) || !known || own !== known && !(world.values.get(r) instanceof Table)) { fine = false; continue }
    told.push(r); visit(readsOf(travels(known).take))          // what somebody needs to make the same answer of it again
  } }
  visit(world.lines[name].reads); return fine ? told : null
}
// Every param of this page with its value, also if nobody has changed it.
const chosenIn = (world, { lines }) => Object.fromEntries(Object.values(lines).filter(l => l.kind === 'param').map(({ name }) => [name, world.chosen[name] ?? world.lines[name].rule]))
// Numbers, words, and lists and records of them can be sent.
const sendable = v => v === null || !['function', 'object'].includes(typeof v) || ['list', 'object'].includes(kindOf(v)) && Object.values(v).every(sendable)
// How an answer travels, and how it is the same again on the other side. Most of them can be sent as they are.
const usual = { send: v => v, take: (_, sent) => sent }, tables = { send: ({ size, n, words, v }) => ({ size, n, words, v }), take: (_, { size, n, words, v }) => Object.assign(new Table(size, 2, words), { n, cell: size / (n - 1), v }) }
const travels = line => line.kind === 'map' ? tables : { ...usual, ...line.how.elsewhere }
// The message for one helper. What he knows already from the time before is only named. told: his map of these names.
function letterFor(world, { name: page, file, page: { lines } }, names, name, part, told) {
  const known = names.map(n => { const print = world.prints[n], old = told.get(`${page} ${n}`) === print; told.set(`${page} ${n}`, print); return old ? [n, print] : [n, print, travels(lines[n]).send(world.values.get(n))] })
  return { page, file, seed: world.seed, size: world.size, fine: world.fine, chosen: chosenIn(world, { lines }), known, name, part }
}
// #endregion

// #region asked
// A line, asked elsewhere. Gives its answer and how long the helpers have worked for it, as a promise, or nothing, and then the page works it out itself. How long the page has waited is something else: a helper may have had other things to do.
makers.elsewhere = async (world, { name, reads, how: { elsewhere: how } }) => {
  if (!helpers.many || helpers.broken || how.here || world.year) return null; const home = homeOf(world, name), names = home && toldFor(world, name, home); if (!names) return null
  const ask = (part, soon = true) => new Promise(done => help(told => world.wanted() ? letterFor(world, home, names, name, part, told) : null, done, null, soon, null, 'line'))
  if (!how.parts) { const { take } = travels(home.page.lines[name]), sent = await ask(null, 'first'); return sent && { value: take(world.inside(readsOf(take)), sent.is), ms: sent.ms } }
  const all = world.inside(reads), parts = how.parts(all, helpers.many), asked = Promise.all(parts.map(p => ask(p))), own = how.meanwhile ? await slowly(world, how.meanwhile(all)) : null, answers = await asked; await (world.wanted() ? world.turn() : world.pause())
  return { value: await slowly(world, how.join(all, answers.map(a => a && a.is), parts, own)), ms: answers.reduce((ms, a) => ms + (a?.ms ?? 0), 0) }
}
// Something that is done in steps: the page gets a turn in between.
async function slowly(world, work) { if (typeof work?.next !== 'function') return work; for (;;) { const step = work.next(); if (step.done) return step.value; await world.turn() } }
// Helpers load the page before somebody needs them.
export const awake = name => { const s = shared.get(name); if (s && helpers.many && !helpers.broken) wake(told => told.has(name) ? null : (told.set(name, true), { page: s.name, file: s.file }), 'line') }
// #endregion

// #region said
// The other side: what a helper does with such a message (worker.js). It gives the answer, and the lists in it that can change their owner. A line that he has been told is a line like all others. Its rule says what he has heard.
const heard = new Map(); let last = null
export async function saidElsewhere({ page: title, file, seed, size, fine, chosen, known = [], name, part }) {
  if (!shared.has(title)) await import(file); if (!name) return [null, []]; const { page } = shared.get(title), lines = { ...page.lines }
  for (const [n, print, sent] of known) {
    const key = `${title} ${n}`, old = page.lines[n], { take } = travels(old); if (heard.get(key)?.print !== print) heard.set(key, { print, line: { ...old, rule: { make: all => take(all, sent) }, reads: readsOf(take), how: { print: () => print, keep: 1 } } }); lines[n] = heard.get(key).line
  }
  const world = new World({ ...page, lines, seed, size, fine }, chosen, last, null, 'written'), { reads, how: { elsewhere: how } } = page.lines[name]; if (last) last.before = null; last = world
  const from = performance.now(), is = how.parts ? how.part(world.inside(reads), part) : travels(page.lines[name]).send(world.get(name)), ms = performance.now() - from, kept = new Set([...world.values].flatMap(([n, v]) => n === name ? [] : listsIn(v))); world.drop(name); return [{ is, ms }, listsIn(is).filter(b => !kept.has(b))]
}
// All lists of numbers in an answer. They change their owner when they are sent, so that nothing is copied, and then the helper does not have them any more. So he lets go of the answer (drop).
// But two answers can have the same list in them: the land has the regions of the rock. What he still needs for something else is copied.
function listsIn(made) { const out = new Set(), seen = new Set(), look = v => { if (!v || typeof v !== 'object' || seen.has(v)) return; seen.add(v); if (ArrayBuffer.isView(v)) { out.add(v.buffer); return } for (const k in v) look(v[k]) }; look(made); return [...out] }
// #endregion
