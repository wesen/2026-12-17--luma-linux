// A melted program, written down for people. melt.js puts the rules of a page into each other and gets a graph of boxes. A machine needs nothing else.
// Here the graph becomes text again, and in fact an ordinary rule: it could stand on the page in place of all the lines that were melted into it. Its parts have the names that the rules gave to them, and every piece says from which line it comes.
import { boxesOf, resultOf, SIGNS, CALLED } from './kernel.js'
import { typeIn } from './melt.js'
import { tells } from './systems.js'

// How tightly a sign binds what stands beside it. Whatever binds less tightly needs brackets there.
const TIGHT = { choose: 1, or: 2, and: 3, same: 4, less: 5, most: 5, plus: 6, minus: 6, times: 7, per: 7, flip: 8, not: 8, power: 9 }, CALL = 10, LEAF = new Set(['number', 'truth', 'input'])

// #region ruleof
// ruleOf(world, 'trees'): { text, takes, rows, melts }. rows: one for every line of the text, as pieces [words, line of the page].
export function ruleOf(world, name) {
  const own = world.asked[name], { graph } = world.plan.program(own, 'shown', typeIn(world)), all = boxesOf(graph), [end] = resultOf(graph), reads = new Map(), called = new Map(), used = new Set(['x', 'z', 'noise', 'ease', 'size'])
  for (const v of all) for (const a of v.args) reads.set(a, (reads.get(a) ?? 0) + 1)
  // A box gets a line of its own if a rule has given it a name, or if it is needed more than once and is not very small.
  const small = v => v.args.every(a => LEAF.has(a.kind) || called.has(a)), nameFor = v => { let n = v.named ?? 'part', k = 2; while (used.has(n)) n = (v.named ?? 'part') + k++; used.add(n); return n }
  for (const v of all) if (v.kind === 'input') used.add(v.called.split(/[.(]/)[0])
  for (const v of all) if (v !== end && !LEAF.has(v.kind) && (v.named || reads.get(v) > 1 && !small(v))) called.set(v, nameFor(v))

  const number = v => v.word !== undefined ? `'${v.word}'` : v.value === Math.PI ? 'Math.PI' : String(v.value)
  // The pieces of a box. whose: the line that asks for it, because a number or an x belongs to whoever uses it.
  const said = (v, whose, open = false) => {
    if (!open && called.has(v)) return [CALL, [[called.get(v), v.whose]]]; const me = LEAF.has(v.kind) ? whose : v.whose ?? whose
    if (v.kind === 'number') return [v.value < 0 ? TIGHT.flip : CALL, [[number(v), me]]]; if (LEAF.has(v.kind)) return [CALL, [[v.kind === 'truth' ? String(v.value) : v.called, me]]]
    const inner = (a, least, w = me) => { const [t, p] = said(a, w); return t < least ? [['(', w], ...p, [')', w]] : p }, side = (a, sign, b, t, w = me, right = t + 1) => [t, [...inner(a, t, w), [` ${sign} `, w], ...inner(b, right, w)]], [a, b, c] = v.args, sure = q => q.kind === 'number'
    if (v.kind === 'choose') return [TIGHT.choose, [...inner(a, 2), [' ? ', me], ...inner(b, 2), [' : ', me], ...inner(c, 1)]]
    if (v.kind === 'less') return sure(a) ? side(b, '>', a, TIGHT.less) : side(a, '<', b, TIGHT.less)
    if (v.kind === 'not' && !called.has(a) && (a.kind === 'less' || a.kind === 'same')) { const [p, q] = a.args, w = a.whose, back = sure(p); return a.kind === 'same' ? side(back ? q : p, '!==', back ? p : q, TIGHT.same, w) : back ? side(q, '<=', p, TIGHT.less, w) : side(p, '>=', q, TIGHT.less, w) }
    if (v.kind === 'not') return [TIGHT.not, [['!', me], ...inner(a, TIGHT.not)]]
    if (v.kind === 'flip') return [TIGHT.flip, [['-', me], ...inner(a, TIGHT.flip + 1)]]
    if (v.kind === 'and' || v.kind === 'or') return side(a, SIGNS[v.kind], b, TIGHT[v.kind], me, TIGHT[v.kind])          // with these, brackets on the right make no difference
    if (SIGNS[v.kind]) return side(a, SIGNS[v.kind], b, TIGHT[v.kind])
    const args = v.kind === 'hypot' && sure(c) && c.value === 0 ? [a, b] : v.args; return [CALL, [[`${CALLED[v.kind] ?? v.kind}(`, me], ...args.flatMap((q, i) => [...i ? [[', ', me]] : [], ...said(q, me)[1]]), [')', me]]]
  }
  const joined = pieces => pieces.reduce((out, [t, w]) => { const last = out.at(-1); last && last[1] === w ? last[0] += t : out.push([t, w]); return out }, [])
  const rows = [...called].map(([v, n]) => ({ name: n, whose: v.whose, pieces: joined([[`const ${n} = `, v.whose], ...said(v, v.whose, true)[1]]) }))
  const yesNo = end.kind === 'choose' && end.args[1].value === 1 && end.args[2].value === 0          // whoever asks takes a yes as 1 and a no as 0
  rows.push({ name: null, whose: name, pieces: joined([['return ', name], ...said(yesNo ? end.args[0] : end, name, true)[1]]) })
  const takes = [...new Set(all.filter(v => v.kind === 'input').map(v => v.called.split(/[.(]/)[0]))], text = `({ ${takes.join(', ')} }) => {\n${rows.map(r => `  ${r.pieces.map(p => p[0]).join('')}\n`).join('')}}`
  return { name, takes, rows, text, melts: own.melts ?? [], boxes: all.length }
}
// #endregion

// The rule of a line as it stands on the page. The lines of a rule that is written over several of them are moved to the left together.
export function writtenOf(own) {
  const { rule, kind } = own; if (kind === 'param') return JSON.stringify(rule); if (tells(rule, 'old')) return `${writtenOf({ ...own, rule: rule.old })}\n// and changed: here, ${own.name} is what the rule above says\n${writtenOf({ ...own, rule: rule.last })}`; const about = tells(rule, 'text'), text = typeof rule === 'function' ? String(rule) : typeof about === 'function' ? about() : about ?? (Array.isArray(rule) ? JSON.stringify(rule) : null); if (!text) return `made from the whole map of ${own.reads.join(', ')}`
  const [first, ...rest] = text.split('\n'); if (!rest.length) return first; const deep = Math.min(...rest.filter(l => l.trim()).map(l => l.match(/^ */)[0].length)), left = Math.max(0, rest.at(-1).trim()[0] === '}' ? deep : deep - 2)
  return [first, ...rest.map(l => l.slice(left))].join('\n')
}
