// Does a program ask for the same as before? Whoever drags a number runs the whole program again, and it makes new lands, new walks and new rules. Most of them say the same as the ones before.
// keyOf() gives a short text for a value. If two values have the same text, they were made in the same way from the same numbers, and whatever was worked out for the first one also holds for the second.
// If we do not know how something was made, its text is one that never comes again, and the work is done once more. Nothing in here draws.
import { stateOf, origins, outsideOf } from './core.js'

const ids = new WeakMap(); let count = 0
const idOf = o => { if (!ids.has(o)) ids.set(o, ++count); return `#${ids.get(o)}` }          // whoever is the same object has the same number, and nobody else has it
const never = () => `?${++count}`
// A long text as a short one, of 64 bits.
const short = t => { let a = 0x811c9dc5, b = 0x9e3779b9; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 0x5bd1e995); b ^= b >>> 15 } return `${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}` }

// ---------------------------------------------------------------- reading a program

// #region tokens
// The words and signs of a text. What stands in quotes and in comments is left out, but not what stands in ${…}.
const WORD = /[\p{L}_$][\p{L}\p{N}_$]*/uy, AFTER = new Set(['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do', 'yield', 'await'])
function tokens(text) {
  const out = []; let i = 0, line = false; const put = (word, v, from) => { out.push({ word, v, line, from }); line = false }
  const read = end => {
    while (i < text.length) {
      const c = text[i], last = out.at(-1); if (c === end) return
      if (c === '\n') { line = true; i++ } else if (/\s/.test(c)) i++
      else if (c === '/' && text[i + 1] === '/') { while (i < text.length && text[i] !== '\n') i++ }
      else if (c === '/' && text[i + 1] === '*') { const to = text.indexOf('*/', i + 2); i = to < 0 ? text.length : to + 2 }
      else if (c === '"' || c === "'") { const from = i++; while (i < text.length && text[i] !== c) i += text[i] === '\\' ? 2 : 1; i++; put(false, '""', from) }
      else if (c === '`') { put(false, '""', i++); while (i < text.length && text[i] !== '`') if (text[i] === '\\') i += 2; else if (text[i] === '$' && text[i + 1] === '{') { i += 2; put(false, '(', i); read('}'); i++; put(false, ')', i) } else i++; i++ }
      else if (c === '/' && (!last || (last.word ? AFTER.has(last.v) : !/[)\]}"\d]$/.test(last.v)))) { const from = i++; let inside = false; while (i < text.length && (inside || text[i] !== '/')) { if (text[i] === '\\') i++; else if (text[i] === '[') inside = true; else if (text[i] === ']') inside = false; i++ } i++; while (/[a-z]/.test(text[i] ?? '')) i++; put(false, '""', from) }
      else if (WORD.lastIndex = i, WORD.test(text)) { const from = i; i = WORD.lastIndex; put(true, text.slice(from, i), from) }
      else if (/\d/.test(c) || c === '.' && /\d/.test(text[i + 1] ?? '')) { const from = i; while (/[\d._a-zA-Z]/.test(text[i] ?? '') || /[+-]/.test(text[i] ?? '') && /e/i.test(text[i - 1]) && !/^0x/i.test(text.slice(from, i))) i++; put(false, '0', from) }
      else { const sign = ['...', '=>', '?.', '==', '>=', '<=', '!='].find(s => text.startsWith(s, i)) ?? c; put(false, sign, i); i += sign.length }
      if (end && out.at(-1)?.v === '{') { read('}'); i++; put(false, '}', i) }
    }
  }
  read(null); return out
}
const OPEN = new Set(['(', '[', '{']), CLOSE = new Set([')', ']', '}'])
// Where does the bracket end that begins at token i? The token behind it.
const past = (T, i) => { let deep = 0; for (; i < T.length; i++) { if (OPEN.has(T[i].v)) deep++; else if (CLOSE.has(T[i].v) && --deep === 0) return i + 1 } return i }
// What comes after a = : everything up to the next comma, or to the end of the statement.
const beyond = (T, i, inside) => { while (i < T.length) { const t = T[i]; if (OPEN.has(t.v)) { i = past(T, i); continue } if (t.v === ',' || t.v === ';' || CLOSE.has(t.v)) return i; const last = T[i - 1]; if (!inside && t.line && t.word && (last.word && !AFTER.has(last.v) || /[)\]}"\d]$/.test(last.v))) return i; i++ } return i }
// The names in a pattern such as { at, wall: w = 3, ...rest } or [x, , z]. Gives the token behind the pattern.
function pattern(T, i, names) {
  const t = T[i]; if (!t) return i; if (t.word) { names.push(t.v); return i + 1 } if (t.v === '...') return pattern(T, i + 1, names); if (t.v !== '{' && t.v !== '[') return i + 1
  const end = past(T, i) - 1; for (i++; i < end;) { if (T[i].v === ',') { i++; continue } if (t.v === '{' && T[i + 1]?.v === ':') i += 2; else if (t.v === '{' && T[i].v === '[') { i = past(T, i) + 1 } i = pattern(T, i, names); if (T[i]?.v === '=') i = beyond(T, i + 1, true) } return end + 1
}
// Every const, let and var from token i on.
const declared = (T, i, names, inside) => { do { i = pattern(T, i + 1, names); if (T[i]?.v === '=') i = beyond(T, i + 1, inside) } while (T[i]?.v === ','); return i }
// #endregion

// #region names
// The names that a program has given at its top level.
export function namesIn(code) {
  const T = tokens(code), names = []; for (let i = 0; i < T.length;) { const { word, v } = T[i]; if (OPEN.has(v)) i = past(T, i); else if (word && ['const', 'let', 'var'].includes(v)) i = Math.max(i + 1, declared(T, i, names, false)); else { if (word && (v === 'function' || v === 'class')) { const k = T[i + 1]?.v === '*' ? i + 2 : i + 1; if (T[k]?.word) names.push(T[k].v) } i++ } } return [...new Set(names)]
}
// The names that a lambda takes from outside: all that it uses, and all of its own.
const words = new Map(), KEYS = new Set('const let var function class return if else for while do of in new typeof instanceof break continue switch case default try catch finally throw delete void yield async await null true false undefined'.split(' '))
function namesOf(text) {
  if (words.has(text)) return words.get(text); const T = tokens(text), used = new Set(), own = []
  T.forEach((t, i) => {
    if (t.v === '=>') { const before = T[i - 1]; if (before?.word) own.push(before.v); else { let deep = 0, k = i - 1; for (; k >= 0; k--) { if (CLOSE.has(T[k].v)) deep++; else if (OPEN.has(T[k].v) && --deep === 0) break } pattern([{ v: '[' }, ...T.slice(k + 1, i - 1), { v: ']' }], 0, own) } }
    if (!t.word) return; if (['const', 'let', 'var'].includes(t.v)) declared(T, i, own, true); if (t.v === 'function' || t.v === 'catch') { let k = i + 1; if (T[k]?.word) own.push(T[k++].v); if (T[k]?.v === '(') pattern([{ v: '[' }, ...T.slice(k + 1, past(T, k) - 1), { v: ']' }], 0, own) }
    if (KEYS.has(t.v) || T[i - 1]?.v === '.' || T[i - 1]?.v === '?.' || T[i + 1]?.v === ':' && ['{', ','].includes(T[i - 1]?.v)) return; used.add(t.v)
  })
  const got = { used: [...used], own: new Set(own) }; if (words.size > 2000) words.clear(); words.set(text, got); return got
}
// #endregion

// ---------------------------------------------------------------- the text of a value

// #region keyOf
const GLOBALS = new Set('Math Number Array Object String Boolean Infinity NaN JSON Set Map Symbol Error parseInt parseFloat isNaN isFinite Float32Array Float64Array Int32Array Uint8Array Uint16Array Uint32Array'.split(' '))
// said: { code, names, values }: the text of the program, the names that it has given, and what they stand for: a function, because at first nobody needs to know. library: what every program finds there.
export function keyOf(value, said = null, library = {}) {
  const known = new Map(), busy = new Set(); let values = null, whole = null
  const list = all => all.map(of).join(), plain = o => Object.keys(o).map(k => `${k}:${of(o[k])}`).join()
  const of = v => {
    if (v === null || typeof v !== 'object' && typeof v !== 'function') return typeof v === 'string' ? JSON.stringify(v) : Object.is(v, -0) ? '-0' : String(v)
    if (known.has(v)) return known.get(v); if (busy.has(v)) return typeof v === 'function' ? 'itself' : never(); busy.add(v); const key = short(made(v)); busy.delete(v); known.set(v, key); return key
  }
  const made = v => {
    // A function or a method of the library has made it while the program ran: its name, and what it was given. If nobody knows, it was there before, such as biotopes.forest, and there is only one of it.
    const state = stateOf(v), from = origins.of.get(state ?? v); if (from) return `${from[0]}(${list(from[1])})`; if (state) return idOf(state)
    if (typeof v === 'function') return lambda(v)
    if (Array.isArray(v)) return `[${list(v)}]`; if (ArrayBuffer.isView(v)) return `${v.constructor.name} ${v.join()}`
    const proto = Object.getPrototypeOf(v); return proto === Object.prototype || proto === null ? `{${plain(v)}}` : idOf(v)
  }
  // A lambda is its text, and whatever the names in it stand for. The library writes those down beside its own lambdas. For a lambda of the program we look at the end of the program.
  // If a name belongs to a function around it, such as list in across = list => field(… list …), nobody can look there any more. Then the whole program has to be the same.
  const lambda = f => {
    const outside = outsideOf(f); if (outside) return `${f} ${plain(outside)}`; const text = String(f); if (!said?.names || !said.code.includes(text)) return idOf(f)
    const { used, own } = namesOf(text); return `${text} ${used.map(n => said.names.includes(n) ? `${n}=${of((values ??= said.values())[n])}` : own.has(n) || n in library || GLOBALS.has(n) ? '' : `${n}=${whole ??= short(said.code)}`).join('')}`
  }
  return of(value)
}
// #endregion
