// The few lines of a program that make one thing, and what one can read out of them. In the storeroom the program is the only truth: whoever turns a number turns it in the text, and whoever writes into the text finds the numbers turned.
//   read("haired(sliced(chest({ seed: 3 }), { many: 5 }))", known)     { thing: { name: 'chest', options: Map }, wrongs: [{ name: 'sliced', … }, { name: 'haired', … }] }, the innermost first. null: somebody has written something of his own
//   write(recipe)                                                      the text again, with one line for every step if it gets long
//   strengthOf(options), withStrength(options, .6)                      how strong an operation is: 1 if nobody says anything. always: also in the light
// known: { things: name => true, wrongs: name => true }. Values stay as they have been written, so a lambda is a value like any other. No page, and no drawing.

// #region pieces
// Where does a bracket close? Strings, templates and comments are jumped over. at: the place of the opening one. Gives the place of the closing one, or -1.
const OPEN = '([{', CLOSE = ')]}'
export function closes(text, at) {
  let deep = 0; for (let i = at; i < text.length; i++) {
    const c = text[i]; if (c === '\'' || c === '"' || c === '`') { const end = skipped(text, i, c); if (end < 0) return -1; i = end; continue }
    if (c === '/' && text[i + 1] === '/') { while (i < text.length && text[i] !== '\n') i++; continue } if (c === '/' && text[i + 1] === '*') { i = text.indexOf('*/', i + 2) + 1; if (i < 1) return -1; continue }
    if (OPEN.includes(c)) deep++; else if (CLOSE.includes(c) && --deep === 0) return i
  } return -1
}
const skipped = (text, i, c) => { for (let k = i + 1; k < text.length; k++) { if (text[k] === '\\') { k++; continue } if (text[k] === c) return k } return -1 }
// What stands between commas, outside of all brackets.
export function parted(text) {
  const out = []; let from = 0; for (let i = 0; i < text.length; i++) { const c = text[i]; if (c === '\'' || c === '"' || c === '`') { i = skipped(text, i, c); if (i < 0) return null; continue } if (OPEN.includes(c)) { i = closes(text, i); if (i < 0) return null; continue } if (c === ',') { out.push(text.slice(from, i)); from = i + 1 } }
  out.push(text.slice(from)); if (!out.at(-1).trim()) out.pop(); return out.map(s => s.trim())
}
// { many: 5, open: ({ dark }) => dark } as a Map from name to text. null: this is no such list.
export function optionsIn(text) {
  const t = text.trim(); if (t[0] !== '{' || closes(t, 0) !== t.length - 1) return null; const out = new Map(), list = parted(t.slice(1, -1)); if (!list) return null
  for (const q of list) { const m = q.match(/^(?:([A-Za-z_$][\w$]*)|'([^']*)'|"([^"]*)")\s*:\s*([\s\S]+)$/); if (!m) return null; out.set(m[1] ?? m[2] ?? m[3], m[4].trim()) } return out
}
// #endregion

// #region read
export function read(text, { things, wrongs }) {
  const t = text.trim().replace(/;$/, '').trim(), m = t.match(/^([A-Za-z_$][\w$]*)\s*\(/); if (!m) return null; const name = m[1], at = m[0].length - 1; if (closes(t, at) !== t.length - 1) return null; const list = parted(t.slice(at + 1, -1)); if (!list) return null
  if (wrongs(name)) { const inner = list[0] && read(list[0], { things, wrongs }), options = list.length > 1 ? optionsIn(list[1]) : new Map(); if (!inner || !options || list.length > 2) return null; return { ...inner, wrongs: [...inner.wrongs, { name, options }] } }
  if (!things(name) || list.length > 1) return null; const options = list.length ? optionsIn(list[0]) : new Map(); return options && { thing: { name, options }, wrongs: [] }
}
// #endregion

// #region write
const said = options => options.size ? `{ ${[...options].map(([k, v]) => `${/^[A-Za-z_$][\w$]*$/.test(k) ? k : `'${k}'`}: ${v}`).join(', ')} }` : ''
export function write({ thing, wrongs }, wide = 64) {
  const first = `${thing.name}(${said(thing.options)})`, short = wrongs.reduce((s, w) => `${w.name}(${s}${w.options.size ? ', ' + said(w.options) : ''})`, first); if (short.length <= wide) return short
  // One line for every step: the last operation stands on the first line, and its numbers on the last one.
  const n = wrongs.length, pad = k => '  '.repeat(k); return [...wrongs].reverse().map((w, k) => pad(k) + w.name + '(').join('\n') + (n ? '\n' : '') + pad(n) + first + wrongs.map((w, k) => (w.options.size ? `,\n${pad(n - k)}${said(w.options)}` : '') + ')').join('')
}
// #endregion

// #region numbers
export const number = v => { const s = String(Math.round(v * 1000) / 1000); return s.replace(/^(-?)0\./, '$1.') }
export const numberIn = (options, key, usual) => { const v = options.get(key); if (v === undefined) return usual; if (/^-?(?:\d+\.?\d*|\.\d+)$/.test(v)) return +v; if (v === 'true' || v === 'false') return v === 'true'; const s = v.match(/^'([^']*)'$/); return s ? s[1] : null }          // null: a lambda, or something else that has no number
export const withNumber = (options, key, v, usual) => { const out = new Map(options); if (v === usual) out.delete(key); else out.set(key, typeof v === 'number' ? number(v) : typeof v === 'string' ? `'${v}'` : String(v)); return out }
// How strong? Without a word it follows the dark, and is 1 there.
const DARK = /^\(\{ dark \}\) => (-?(?:\d+\.?\d*|\.\d+)) \* dark$/
export const strengthOf = options => { const v = options.get('strength'); if (v === undefined) return { much: 1, always: false }; const m = v.match(DARK); if (m) return { much: +m[1], always: false }; const n = numberIn(options, 'strength', null); return typeof n === 'number' ? { much: n, always: true } : { much: null, always: false } }
export const withStrength = (options, much, always = false) => { const out = new Map(options); out.delete('strength'); if (always) return new Map([['strength', number(much)], ...out]); return much === 1 ? out : new Map([['strength', `({ dark }) => ${number(much)} * dark`], ...out]) }
// #endregion
