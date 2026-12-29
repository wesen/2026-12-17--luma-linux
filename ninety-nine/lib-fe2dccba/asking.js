const Up = s => s[0].toUpperCase() + s.slice(1), dot = s => /[.!?]$/.test(s) ? s : s + '.'

const topOf = ({ layer, i, name }) => layer ? Math.min(5, .6 * (layer.looks?.[layer.rows[i + 7]]?.top ?? 2) * layer.rows[i + 6]) : name === 'plan' ? 8 : name === 'drift' ? 14 : 1.7
const stepOf = (all, turn, asks = false) => { if (typeof all[turn] === 'function') all[turn] = all[turn](); const node = all[turn]; return { says: dot((node.says || `${Up(node.name)} is ${node.value} here.`).replace(/^(Stand|Grow|Hang|Lie|Lean)s\b/, (_, w) => `It ${w.toLowerCase()}s`)), small: node.small || '', at: node.where ?? null, high: topOf(node), node, all, turn, of: all.length, asks, change: node.change ?? null, then: node.then ?? null } }
export const lineOf = ({ node }) => node?.name ?? null
const fromGraph = heads => ({
  next: told => { const last = told.at(-1); if (!last) return stepOf(heads, 0, true); return last.node.because?.length ? stepOf(last.node.because, 0) : null },
  other: told => { const last = told.at(-1); return last && last.of > 1 ? stepOf(last.all, (last.turn + 1) % last.of, last.asks) : null },
})

function headsOf({ world }, { kind, key, at }) {
  const spot = at && [at[0], at[2]], ask = (what, where = spot) => where && world.why(what, where), said = new Set()
  return (kind === 'land' ? [ask('soil'), ask('land')] : [ask(kind, kind === 'water' ? spot : key)]).filter(n => n && !said.has(n.says) && said.add(n.says))
}
export function answersTo(walk, q) {
  try { const heads = headsOf(walk, q); if (heads.length) return fromGraph(heads) } catch (e) { console.warn('nobody knows why:', e.message) }
  const alone = { says: 'Nobody knows.', small: '', at: q.at, high: 2, of: 1, turn: 0, node: null, change: null }; return { next: told => told.length ? null : alone }
}
