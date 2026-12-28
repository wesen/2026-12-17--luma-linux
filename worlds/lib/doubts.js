// What would part two worlds that have the same seed and the same diary? A rule that asks its computer, and not the world.
// The text of every rule is read, word by word. What is found is said, and not forbidden: whoever wants to see two worlds part may try it.

// #region doubts
const WORD = /\/\/[^\n]*|\/\*[^]*?\*\/|'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`|\d[\w.]*|\.\d\w*|[A-Za-z_$][\w$]*|\*\*=|\?\?=|\|\|=|&&=|===|!==|=>|==|!=|<=|>=|\+\+|--|\+=|-=|\*=|\/=|%=|\*\*|\?\.|\.\.\.|[^\s]/g
const PAGE = new Set(['window', 'document', 'navigator', 'location', 'screen', 'innerWidth', 'innerHeight', 'devicePixelRatio', 'localStorage', 'sessionStorage'])
const SETS = new Set(['=', '+=', '-=', '*=', '/=', '%=', '**=', '??=', '||=', '&&=', '++', '--']), GROWS = new Set(['push', 'pop', 'shift', 'unshift', 'splice'])
const WORDS = new Set(['const', 'let', 'var', 'if', 'else', 'for', 'while', 'return', 'of', 'in', 'new', 'do', 'typeof', 'void'])
const isName = w => /^[A-Za-z_$]/.test(w ?? ''), OPEN = '([{', SHUT = ')]}'
export function doubtsIn(text) {
  const all = (text.match(WORD) ?? []).filter(w => !/^\/[/*]/.test(w)), known = new Set(['this']), found = new Set(), dot = i => all[i - 1] === '.' || all[i - 1] === '?.'
  const back = i => { let deep = 0; for (; i >= 0; i--) { if (SHUT.includes(all[i])) deep++; if (OPEN.includes(all[i]) && !--deep) return i } return 0 }          // from a bracket that closes to the one that opens
  // Every name that is made in here: behind const, let and var, and between the brackets before an arrow.
  all.forEach((w, i) => {
    if (w === '=>') { const a = all[i - 1] === ')' ? back(i - 1) : i - 1; for (let k = a; k < i; k++) if (isName(all[k])) known.add(all[k]) }
    if (w === 'function') for (let k = i + 1; k < all.length && all[k] !== '{'; k++) if (isName(all[k])) known.add(all[k])
    if (w === 'const' || w === 'let' || w === 'var') { let deep = 0, name = true; for (let k = i + 1; k < all.length; k++) { const q = all[k]; if (OPEN.includes(q)) deep++; if (SHUT.includes(q) && --deep < 0) break; if (q === ';' && !deep) break; if (name && isName(q)) known.add(q); if (!deep) name = q === ',' || name && !['=', 'of', 'in'].includes(q); if (!deep && /^(if|for|return|while)$/.test(q)) break } }
  })
  // Whose value is changed? Go back from the sign to the first name: in who.self.fruit = 1 that is who. Before a list of names, as in const [who] = …, nobody stands.
  const root = i => { for (;;) { if (SHUT.includes(all[i])) { i = back(i) - 1; if (!isName(all[i]) && !SHUT.includes(all[i] ?? '') || WORDS.has(all[i])) return null } else if (dot(i)) i -= 2; else return all[i] } }
  all.forEach((w, i) => {
    if (dot(i)) { if (w === 'random' && all[i - 2] === 'Math') found.add('Math.random()'); if (GROWS.has(w) && all[i + 1] === '(') { const q = root(i - 2); if (isName(q) && !known.has(q)) found.add('=' + q) } return }
    if (w === 'Date' && !known.has(w)) found.add('the date'); if (w === 'performance' && !known.has(w)) found.add('performance.now()'); if (PAGE.has(w) && !known.has(w) && all[i + 1] !== ':') found.add(w); if (w === '**' || w === '**=') found.add('**')
    if (!SETS.has(w)) return; const left = isName(all[i - 1]) || ')]'.includes(all[i - 1]) ? root(i - 1) : (w === '++' || w === '--') && isName(all[i + 1]) ? all[i + 1] : null
    if (isName(left) && !known.has(left)) found.add('=' + left)
  })
  return [...found]
}
const says = (who, d) => d[0] === '=' ? `${who} changes ${d.slice(1)}, a variable outside of the world. Keep it in self` : d === '**' ? `${who} uses the sign **, which every browser rounds in its own way. Write Math.pow` : `${who} asks for ${d}, and every computer has another answer`
// All rules of a world, and everything that its visitors can do. No text is read twice.
const READ = new Map()
export function doubtsOf(graph, can = {}) {
  const all = new Set(), parts = new Set(), read = (who, f) => { if (typeof f !== 'function') return; const text = String(f); if (!READ.has(text)) READ.set(text, doubtsIn(text)); for (const d of READ.get(text)) all.add(says(who, d)) }
  graph.each(n => { if (parts.has(n.part)) return; parts.add(n.part); for (const f of [...n.part.acts ?? [], ...n.part.keeps ?? [], ...Object.values(n.part.ons ?? {})]) read(`'${n.name}'`, f) })
  for (const k in can) read(`'${k}'`, can[k]); return [...all]
}
// #endregion
