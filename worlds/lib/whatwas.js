// What a visitor knows of the history of an island. The history itself is made by a program (saga.js). Here stands how one finds out about it: somebody sees what lies there, asks what that was, and then asks why. No drawing (pastpage.js).
import { saga } from './saga.js'
import { chalkName } from './chalkmarks.js'

const pasts = new WeakMap(), PLACES = { landing: 'on the beach', fen: 'in the fen', forest: 'in the forest', terraces: 'on the terraces', throat: 'in the gorge', hollow: 'in the hollow', whorl: 'at the shell', yard: 'among the old machines', moor: 'on the moor', sands: 'in the sands' }
// The history of a world. It is made when somebody asks for the first time.
export const pastOf = world => { if (!pasts.has(world)) pasts.set(world, world.past ?? saga(world, { ways: [] })); return pasts.get(world) }
export const placeOf = key => PLACES[key] ?? 'somewhere'
export const ago = (h, e) => e.year < 0 ? 'before anybody was here' : `${Math.max(1, h.years - e.year)} years ago`

// #region known
// seen: the numbers of the traces that somebody has seen. An event is known as soon as one of its traces has been seen, or if it has left none, for then nobody could look for it.
export const knows = (h, seen, e) => !e.secret && h.traces.some((t, i) => t.event === e.id && seen.has(i))
const bare = (h, e) => !h.traces.some(t => t.event === e.id)
// What stays open is asked as soon as somebody has seen two things that belong to it.
export const asksItself = (h, seen) => !!h.question && h.traces.filter((t, i) => seen.has(i) && (t.hint || t.event === h.question.event)).length >= Math.min(2, h.traces.filter(t => t.hint || t.event === h.question.event).length || 2)
// #endregion

// #region reasons
// One sentence after the other: what one sees, what that was, and why it has come to it. For every event a cause is taken that has not been told yet: a large one, and the latest of them. first: a trace, or an event.
export const reasons = (h, seen, first) => {
  const picks = new Map()          // what comes after so many sentences is decided once
  return told => {
    const n = told.length; if (picks.has(n)) return picks.get(n); let step = null; const done = told.map(s => s.event).filter(v => v !== undefined), tell = e => {
      const left = h.traces.findIndex((t, i) => t.event === e.id && !seen.has(i)), known = knows(h, seen, e) || bare(h, e)
      if (e.secret) return { event: e.id, at: e.at, says: `Nobody has ever found this out. ${h.question?.words ?? ''}`, end: true }
      return known ? { event: e.id, at: e.at, says: e.says, small: ago(h, e) } : { event: e.id, at: h.traces[left]?.at ?? e.at, open: true, says: `Something has happened ${e.year < 0 ? 'before anybody was here' : ago(h, e)}, ${placeOf(h.traces[left]?.region ?? e.region)}. You have not seen anything of it yet.` }
    }
    if (!n) step = first.event !== undefined ? { trace: h.traces.indexOf(first), at: first.at, high: 2.6, says: first.says ?? chalkName(first.key) } : tell(first)
    else if (told[0].trace !== undefined && n === 1) { const e = h.events[first.event]; step = { ...tell(e), at: null } }
    else { const last = told.at(-1); if (!last.end && !last.open) { const e = h.events[last.event], list = (e?.because ?? []).filter(c => !done.includes(c)).map(c => h.events[c]).sort((a, b) => (b.large !== false) - (a.large !== false) || b.year - a.year); if (list[0]) step = tell(list[0]) } }
    picks.set(n, step); return step
  }
}
// #endregion
