// "Why is it here?" Somebody points at something on the map and asks. The answer is a chain of reasons, and nobody has written it down as a chain: it is the graph of the world, walked backwards (systems.js).
// The sentences come from because.js. Here a question of the map page is turned into questions to the world, and its answers into the steps of a chain (chain.js).
const Up = s => s[0].toUpperCase() + s.slice(1), dot = s => /[.!?]$/.test(s) ? s : s + '.'

// #region steps
// What the world itself says: a sentence, a place, and because, the list of its reasons with the best one first. Every one of them becomes one step of a chain.
// turn, of: it is one of several reasons. change: with these options it would be different, and then(world) says whether it is.
const topOf = ({ layer, i, name }) => layer ? Math.min(5, .6 * (layer.looks?.[layer.rows[i + 7]]?.top ?? 2) * layer.rows[i + 6]) : name === 'plan' ? 8 : name === 'drift' ? 14 : 1.7
const stepOf = (all, turn, asks = false) => { if (typeof all[turn] === 'function') all[turn] = all[turn](); const node = all[turn]; return { says: dot((node.says || `${Up(node.name)} is ${node.value} here.`).replace(/^(Stand|Grow|Hang|Lie|Lean)s\b/, (_, w) => `It ${w.toLowerCase()}s`)), small: node.small || '', at: node.where ?? null, high: topOf(node), node, all, turn, of: all.length, asks, change: node.change ?? null, then: node.then ?? null } }
// Which line of the night stands behind such a step? Its name, as the graph on the map page knows it (deskgraph.js), or null for something that no line says.
export const lineOf = ({ node }) => node?.name ?? null
// next: the best reason for the last sentence. other: another one, in place of the last sentence.
const fromGraph = heads => ({
  next: told => { const last = told.at(-1); if (!last) return stepOf(heads, 0, true); return last.node.because?.length ? stepOf(last.node.because, 0) : null },
  other: told => { const last = told.at(-1); return last && last.of > 1 ? stepOf(last.all, (last.turn + 1) % last.of, last.asks) : null },
})
// #endregion

// #region answers
// q: { kind, key, at }. One question can be several: whoever points at the land may want to know what it is made of, or why it is so high.
function headsOf({ world }, { kind, key, at }) {
  const spot = at && [at[0], at[2]], ask = (what, where = spot) => where && world.why(what, where), said = new Set()
  return (kind === 'land' ? [ask('soil'), ask('land')] : [ask(kind, kind === 'water' ? spot : key)]).filter(n => n && !said.has(n.says) && said.add(n.says))
}
export function answersTo(walk, q) {
  try { const heads = headsOf(walk, q); if (heads.length) return fromGraph(heads) } catch (e) { console.warn('nobody knows why:', e.message) }
  const alone = { says: 'Nobody knows.', small: '', at: q.at, high: 2, of: 1, turn: 0, node: null, change: null }; return { next: told => told.length ? null : alone }
}
// #endregion
