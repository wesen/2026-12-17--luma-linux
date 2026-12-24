// A program for the graphics card, made smaller for one scene. The program that follows light (paths.js) can do everything: wax, water, mist, forty lamps. A scene needs a part of it.
// This file reads the text of a program into a tree, finds out what each of its numbers can be, takes away whatever can never happen, and writes the rest down again.
// It knows the language of the card only as far as our own programs use it, and says so where it does not.
import { fail } from './core.js'

// ---------------------------------------------------------------- from text to a tree

const WORD = /[A-Za-z_]\w*/y, NUMBER = /0x[0-9a-fA-F]+u?|(?:\d+\.\d*|\.\d+)(?:[eE][+-]?\d+)?|\d+[eE][+-]?\d+|\d+u?/y, SIGN = /\+\+|--|<<=|>>=|&&|\|\||\^\^|<<|>>|[-+*/%&|^<>=!]=|[-+*/%&|^~!<>=?:;,.(){}[\]]/y, SPACE = /[ \t\r]+/y
const wrong = (line, what) => fail('E320', `the program for the card has a line that shrink.js does not know: ${what}`, `It is line ${line} of the text.`)
// The text as words, each with its line. A comment that begins with //@ stays: it says what is known about a number.
export function wordsOf(text) {
  const macros = new Map(); text = text.replace(/^#define (\w+)(?:\((\w+)\))?[ \t]+([^\n]*)$/gm, (_, name, param, body) => { macros.set(name, { param, body: body.replace(/\/\/.*/, '').trim() }); return '' })
  for (const [name, { param, body }] of macros) text = text.replace(param ? new RegExp(`\\b${name}\\((\\w+)\\)`, 'g') : new RegExp(`\\b${name}\\b`, 'g'), (_, given) => param ? body.replace(new RegExp(`\\b${param}\\b`, 'g'), given) : body)
  const out = []; let at = 0, line = 1
  const take = rule => { rule.lastIndex = at; const m = rule.exec(text); if (m) at = rule.lastIndex; return m?.[0] }
  while (at < text.length) {
    if (text[at] === '\n') { line++; at++; continue }
    if (take(SPACE)) continue
    if (text.startsWith('//', at)) { const end = text.indexOf('\n', at), all = text.slice(at, end < 0 ? text.length : end); at += all.length; if (all.startsWith('//@')) out.push({ k: 'note', s: all.slice(3).trim(), line }); continue }
    let s
    if (s = take(WORD)) out.push({ k: 'word', s, line }); else if (s = take(NUMBER)) out.push({ k: 'number', s, line }); else if (s = take(SIGN)) out.push({ k: 'sign', s, line }); else wrong(line, text.slice(at, at + 20))
  }
  out.push({ k: 'end', s: '', line }); return out
}

const LETTERS = { x: 0, y: 1, z: 2, w: 3, r: 0, g: 1, b: 2, a: 3 }, WIDE = { float: 1, int: 1, uint: 1, bool: 1, vec2: 2, vec3: 3, vec4: 4, ivec2: 2, ivec3: 3, ivec4: 4, uvec2: 2, uvec3: 3, uvec4: 4, mat2: 4, mat3: 9, mat4: 16 }
const BASE = { vec: 'float', ivec: 'int', uvec: 'uint' }, baseOf = t => BASE[t.replace(/\d$/, '')] ?? (t.startsWith('mat') ? 'float' : t), manyOf = (base, n) => n === 1 ? base : { float: 'vec', int: 'ivec', uint: 'uvec' }[base] + n
const PLAIN = new Set(['void', ...Object.keys(WIDE), 'sampler2D', 'usampler2D']), ORDER = [['||'], ['^^'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']]
// What a word of the card returns: the kind of its first argument, or of its last one, or always the same.
const FIRST = 'abs floor ceil fract trunc round sign sqrt inversesqrt exp exp2 log log2 sin cos tan asin acos atan radians degrees normalize reflect refract mod min max clamp mix pow dFdx dFdy fwidth'.split(' '), LAST = ['step', 'smoothstep']
const RETURNS = { dot: 'float', length: 'float', distance: 'float', cross: 'vec3', textureSize: 'ivec2', texture: 'vec4', floatBitsToUint: 'uint' }

export function treeOf(text) {
  const words = wordsOf(text), structs = new Map(), functions = new Map(), items = [], scopes = [new Map([['gl_FragCoord', { n: 'gl_FragCoord', t: 'vec4', many: 0, kind: 'in' }]])]; let at = 0, now = null
  const peek = (n = 0) => words[at + n], is = s => peek().s === s && peek().k !== 'note', next = () => words[at++], eat = s => is(s) ? next() : null, need = s => eat(s) ?? wrong(peek().line, `'${peek().s}' where '${s}' should be`)
  const isType = w => w.k === 'word' && (PLAIN.has(w.s) || structs.has(w.s)), find = n => { for (let i = scopes.length - 1; i >= 0; i--) if (scopes[i].has(n)) return scopes[i].get(n) }
  const declare = (n, t, more) => { const d = { n, t, many: 0, ...more }; scopes.at(-1).set(n, d); return d }
  // #region words of an expression
  const same = (a, b, o, line) => {                             // the kind of a result: a vector and a number make a vector
    if (['<', '>', '<=', '>=', '==', '!=', '&&', '||', '^^'].includes(o)) return 'bool'
    if (a === 'mat2' && b === 'vec2' || a === 'mat3' && b === 'vec3') return b
    return WIDE[a] > 1 ? a : WIDE[b] > 1 ? b : a
  }
  const primary = () => {
    const w = next()
    if (w.k === 'number') { const t = /^0x/i.test(w.s) ? /u$/.test(w.s) ? 'uint' : 'int' : /[.eE]/.test(w.s) ? 'float' : /u$/.test(w.s) ? 'uint' : 'int'; return { k: 'lit', t, v: t === 'float' ? Math.fround(+w.s) : +w.s.replace(/u$/, ''), s: w.s } }
    if (w.s === '(') { const e = expression(); need(')'); return e }
    if (w.s === 'true' || w.s === 'false') return { k: 'lit', t: 'bool', v: w.s === 'true', s: w.s }
    if (w.k !== 'word') wrong(w.line, w.s)
    if (is('(')) {
      next(); const a = []; if (!is(')')) do a.push(assignment()); while (eat(',')); need(')')
      if (WIDE[w.s]) return { k: 'call', t: w.s, f: w.s, a, make: true, line: w.line }
      const own = functions.get(w.s)?.filter(f => f.params.length === a.length), fn = own?.length > 1 ? own.find(f => f.params.every((p, i) => p.d.t === a[i].t)) : own?.[0]
      if (fn) return { k: 'call', t: fn.t, f: w.s, a, fn, line: w.line }
      const t = w.s === 'texelFetch' ? a[0].t === 'usampler2D' ? 'uvec4' : 'vec4' : RETURNS[w.s] ?? (FIRST.includes(w.s) ? w.s === 'mod' || w.s === 'min' || w.s === 'max' || WIDE[a[0].t] > 1 ? a[0].t : a[0].t : LAST.includes(w.s) ? a.at(-1).t : null)
      if (!t) wrong(w.line, `${w.s}()`); return { k: 'call', t, f: w.s, a, line: w.line }
    }
    const d = find(w.s); if (!d) wrong(w.line, `the name ${w.s}`); return { k: 'name', t: d.t, d, line: w.line }
  }
  const postfix = () => {
    let e = primary()
    for (;;) {
      if (eat('.')) { const f = next(), fields = structs.get(e.t); if (fields) { const q = fields.find(q => q.n === f.s) ?? wrong(f.line, `${e.t} has no ${f.s}`); e = { k: 'dot', t: q.t, a: e, f: f.s, field: q } } else { const w = [...f.s].map(c => LETTERS[c]); if (w.some(v => v === undefined)) wrong(f.line, `.${f.s}`); e = { k: 'dot', t: manyOf(baseOf(e.t), w.length), a: e, f: f.s, swizzle: w } } }
      else if (eat('[')) { const i = expression(); need(']'); e = { k: 'at', t: e.k === 'name' && e.d.many ? e.d.t : e.t === 'mat2' ? 'vec2' : e.t === 'mat3' ? 'vec3' : baseOf(e.t), a: e, i } }
      else if (is('++') || is('--')) e = { k: 'inc', t: e.t, o: next().s, a: e, post: true }
      else return e
    }
  }
  const unary = () => { const w = peek(); if (w.k === 'sign' && ['-', '!', '~', '+'].includes(w.s)) { next(); const a = unary(); if (w.s === '-' && a.k === 'lit' && a.t !== 'uint') return { k: 'lit', t: a.t, v: -a.v, s: '-' + a.s }; return { k: 'un', t: a.t, o: w.s, a } } if (is('++') || is('--')) { const o = next().s, a = unary(); return { k: 'inc', t: a.t, o, a } } return postfix() }
  const binary = level => { if (level === ORDER.length) return unary(); let a = binary(level + 1); for (;;) { const w = peek(); if (w.k !== 'sign' || !ORDER[level].includes(w.s)) return a; next(); const b = binary(level + 1); a = { k: 'bin', t: same(a.t, b.t, w.s), o: w.s, a, b, line: w.line } } }
  const choice = () => { const c = binary(0); if (!eat('?')) return c; const a = assignment(); need(':'); const b = assignment(); return { k: 'cond', t: a.t, c, a, b } }
  const assignment = () => { const a = choice(), w = peek(); if (w.k === 'sign' && /^([-+*/%&|^]|<<|>>)?=$/.test(w.s)) { next(); return { k: 'set', t: a.t, o: w.s, a, b: assignment(), line: w.line } } return a }
  const expression = assignment
  // #endregion
  // #region words of a statement
  const declaration = (more = {}) => { const line = peek().line; eat('const') && (more.fixed = true); eat('highp'); const t = next().s, list = []; do { const n = next().s; let many = 0, value = null; if (eat('[')) { many = +next().s; need(']') } if (eat('=')) value = assignment(); list.push({ d: declare(n, t, { many, ...more }), value }) } while (eat(',')); need(';'); return { k: 'var', t, list, line } }
  const statement = () => {
    const w = peek(), line = w.line
    if (w.k === 'note') { next(); const list = w.s.split(';').flatMap(part => { const [fact, ...paths] = part.trim().split(/\s+/); return paths.map(q => { const [n, f] = q.split('.'), d = find(n) ?? wrong(line, `the name ${n} in a note`); return { fact, d, part: f === undefined ? null : structs.has(d.t) ? f : LETTERS[f] } }) }); return { k: 'note', list, line } }
    if (is('{')) return { k: 'block', body: block(), line }
    if (is(';')) { next(); return { k: 'block', body: [], line } }
    if (is('const') || isType(w) && peek(1).k === 'word') return declaration({ fn: now })
    if (eat('if')) { need('('); const c = expression(); need(')'); const a = body(), b = eat('else') ? body() : null; return { k: 'if', c, a, b, line } }
    if (eat('for')) { need('('); scopes.push(new Map()); const init = is(';') ? (next(), null) : statement(), c = is(';') ? null : expression(); need(';'); const step = is(')') ? null : expression(); need(')'); const b = body(); scopes.pop(); return { k: 'for', init, c, step, body: b, line } }
    if (eat('while')) { need('('); const c = expression(); need(')'); return { k: 'for', init: null, c, step: null, body: body(), line } }
    if (eat('return')) { const e = is(';') ? null : expression(); need(';'); return { k: 'return', e, line } }
    if (w.s === 'break' || w.s === 'continue') { next(); need(';'); return { k: w.s, line } }
    const e = expression(); need(';'); return { k: 'do', e, line }
  }
  const block = () => { need('{'); scopes.push(new Map()); const list = []; while (!is('}')) list.push(statement()); next(); scopes.pop(); return list }, body = () => { if (is('{')) return block(); scopes.push(new Map()); const s = statement(); scopes.pop(); return [s] }
  // #endregion
  while (peek().k !== 'end') {
    const w = peek(); if (w.k === 'note') { next(); continue }
    if (eat('precision')) { const s = [next().s, next().s]; need(';'); items.push({ k: 'precision', s: s.join(' ') }); continue }
    if (eat(';')) continue
    if (eat('struct')) { const n = next().s, fields = []; need('{'); structs.set(n, fields); while (!eat('}')) { const t = next().s; do fields.push({ n: next().s, t, of: n }); while (eat(',')); need(';') } need(';'); items.push({ k: 'struct', n, fields }); continue }
    if (eat('layout')) { need('('); need('location'); need('='); const place = +next().s; need(')'); need('out'); eat('highp'); const t = next().s, n = next().s; need(';'); items.push({ k: 'out', t, place, d: declare(n, t, { kind: 'out' }) }); continue }
    if (is('uniform') || is('in') || is('flat')) { const kind = next().s === 'uniform' ? 'uniform' : 'in'; if (kind === 'in') eat('in'); const high = !!eat('highp'), t = next().s; do { const n = next().s; let many = 0; if (eat('[')) { many = +next().s; need(']') } items.push({ k: kind, t, high, d: declare(n, t, { kind, many }) }) } while (eat(',')); need(';'); continue }
    if (is('const') || isType(w) && peek(1).k === 'word' && peek(2).s !== '(') { items.push({ ...declaration({ kind: 'global' }), k: 'global', line: w.line }); continue }
    if (!isType(w)) wrong(w.line, w.s)
    const t = next().s, name = next().s, params = []; need('('); scopes.push(new Map())
    if (!is(')')) do { const mode = eat('inout') ? 'inout' : eat('out') ? 'out' : (eat('in'), 'in'); eat('highp'); const t = next().s, n = peek().k === 'word' ? next().s : ''; params.push({ mode, d: declare(n, t, { kind: 'param', mode }) }) } while (eat(',')); need(')')
    let list = functions.get(name) ?? []; functions.set(name, list); let fn = list.find(f => f.params.length === params.length && f.params.every((p, i) => p.d.t === params[i].d.t))
    if (!fn) { fn = { k: 'fn', t, n: name, params, body: null, line: w.line }; list.push(fn) } else fn.params = params
    if (eat(';')) { scopes.pop(); continue }                    // only announced. It comes later
    now = fn; for (const p of params) p.d.fn = fn; fn.body = block(); now = null; scopes.pop(); items.push(fn)
  }
  return { items, structs, functions }
}

// ---------------------------------------------------------------- from a tree to text

const LEVEL = new Map(ORDER.flatMap((list, i) => list.map(o => [o, i + 2])))
// A number of the card with as few digits as it needs, so that it is read back as the same number.
export const digits = (v, t) => {
  if (t === 'bool') return String(v); if (t === 'int') return String(v); if (t === 'uint') return v + 'u'
  let s = String(v); for (let n = 1; n < 10; n++) { const q = Number(v.toPrecision(n)); if (Math.fround(q) === v) { s = String(q); break } }
  s = s.replace('e+', 'e'); return /[.e]/.test(s) ? s.replace(/^(-?)0\./, '$1.') : s + '.'
}
export function written(e, around = 0) {
  const put = (s, level) => level < around ? `(${s})` : s
  switch (e.k) {
    case 'lit': return e.v < 0 || Object.is(e.v, -0) ? put(e.s ?? digits(e.v, e.t), around > 13 ? 0 : 13) : e.s ?? digits(e.v, e.t)
    case 'name': return e.d.n
    case 'un': return put(e.o + written(e.a, 13).replace(/^(?=[-+])/, ' '), 13)
    case 'bin': { const l = LEVEL.get(e.o); return put(`${written(e.a, l)}${e.o}${written(e.b, l + 1).replace(/^(?=[-+])/, e.o === '-' || e.o === '+' ? ' ' : '')}`, l) }
    case 'cond': return put(`${written(e.c, 2)}?${written(e.a, 1)}:${written(e.b, 1)}`, 1)
    case 'call': return `${e.f}(${e.a.map(a => written(a, 1)).join(',')})`
    case 'dot': return `${written(e.a, 14)}.${e.f}`
    case 'at': return `${written(e.a, 14)}[${written(e.i)}]`
    case 'set': return put(`${written(e.a, 14)}${e.o}${written(e.b, 0)}`, 0)
    case 'inc': return e.post ? `${written(e.a, 14)}${e.o}` : `${e.o}${written(e.a, 14)}`
  }
}
const named = ({ d, value }) => `${d.n}${d.many ? `[${d.many}]` : ''}${value ? '=' + written(value, 1) : ''}`
export function lines(list, deep = 1, out = []) {
  const pad = '  '.repeat(deep), inner = (head, body, tail = '') => { if (body.length === 1 && ['do', 'return', 'break', 'continue'].includes(body[0].k)) { out.push(`${pad}${head}${lines(body, 0, [])[0]}${tail}`); return } out.push(`${pad}${head}{`); lines(body, deep + 1, out); out.push(`${pad}}${tail}`) }
  for (const s of list) switch (s.k) {
    case 'note': break
    case 'var': out.push(`${pad}${s.list[0].d.fixed ? 'const ' : ''}${s.t} ${s.list.map(named).join(',')};`); break
    case 'do': out.push(`${pad}${written(s.e)};`); break
    case 'block': if (s.body.length) { out.push(`${pad}{`); lines(s.body, deep + 1, out); out.push(`${pad}}`) } break
    case 'return': out.push(`${pad}return${s.e ? ' ' + written(s.e) : ''};`); break
    case 'break': case 'continue': out.push(`${pad}${s.k};`); break
    case 'if': {
      if (s.b?.length && s.a.length === 1 && s.a[0].k === 'if') { out.push(`${pad}if(${written(s.c)}){`); lines(s.a, deep + 1, out); out.push(`${pad}}`) } else inner(`if(${written(s.c)})`, s.a)          // an else belongs to the nearest if
      if (s.b?.length) { if (s.b.length === 1 && s.b[0].k === 'if') { const at = out.length; lines(s.b, deep, out); out[at] = `${pad}else ${out[at].trim()}` } else inner('else ', s.b) } break
    }
    case 'for': { const init = s.init ? lines([s.init], 0, [])[0] : ';', step = s.step ? written(s.step) : ''; inner(s.init || s.step ? `for(${init}${s.c ? written(s.c) : ''};${step})` : `while(${s.c ? written(s.c) : 'true'})`, s.body); break }
  }
  return out
}
// Every expression below this one or in this list of statements, from the outside to the inside.
export function each(node, see) {
  if (!node) return
  if (Array.isArray(node)) { for (const n of node) each(n, see); return }
  see(node)
  switch (node.k) {
    case 'un': case 'inc': case 'dot': each(node.a, see); break
    case 'bin': case 'set': each(node.a, see); each(node.b, see); break
    case 'cond': each(node.c, see); each(node.a, see); each(node.b, see); break
    case 'call': each(node.a, see); break
    case 'at': each(node.a, see); each(node.i, see); break
    case 'var': for (const v of node.list) each(v.value, see); break
    case 'do': case 'return': each(node.e, see); break
    case 'block': each(node.body, see); break
    case 'if': each(node.c, see); each(node.a, see); each(node.b, see); break
    case 'for': each(node.init, see); each(node.c, see); each(node.step, see); each(node.body, see); break
  }
}
// The functions in the order in which they have to stand: whoever is called comes first. A function that calls itself has no place in this order.
export function inOrder(functions, first = functions) {          // first: only these, and whoever they need
  const done = [], open = new Set(), visit = fn => { if (done.includes(fn)) return; if (open.has(fn)) wrong(fn.line, `${fn.n}() calls itself`); open.add(fn); each(fn.body, e => { if (e.fn) visit(e.fn) }); done.push(fn) }
  first.forEach(visit); return done
}
export function textOf({ items }) {
  const out = []; let last = null
  for (const i of [...items.filter(i => i.k !== 'fn'), ...inOrder(items.filter(i => i.k === 'fn'))]) {
    const fields = i.k === 'struct' && i.fields.reduce((m, f) => { (m[f.t] ??= []).push(f.n); return m }, {}), named_ = i.d && `${i.d.n}${i.d.many ? `[${i.d.many}]` : ''}`, head = i.k === 'uniform' || i.k === 'in' ? `${i.k} ${i.high ? 'highp ' : ''}${i.t}` : null
    if (head && last === head) { out[out.length - 1] = out.at(-1).replace(/;$/, `,${named_};`); continue } last = head
    if (i.k === 'precision') out.push(`precision ${i.s};`)
    else if (i.k === 'struct') out.push(`struct ${i.n}{${Object.entries(fields).map(([t, n]) => `${t} ${n.join(',')};`).join('')}};`)
    else if (i.k === 'out') out.push(`layout(location=${i.place}) out ${i.t} ${i.d.n};`)
    else if (head) out.push(`${head} ${named_};`)
    else if (i.k === 'global') out.push(`${i.list[0].d.fixed ? 'const ' : ''}${i.t} ${i.list.map(named).join(',')};`)
    else { out.push(`${i.t} ${i.n}(${i.params.map(p => `${p.mode === 'in' ? '' : p.mode + ' '}${p.d.t} ${p.d.n}`).join(',')}){`); lines(i.body, 1, out); out.push('}') }
  }
  return out.join('\n') + '\n'
}

// ---------------------------------------------------------------- what a number can be

// #region facts
// What is known about a number: the stretches in which it lies, such as [[1, 1], [6, 6]] for a mark that is stone or land, and whether it can be no number at all (nan), or a zero with a minus (nz).
// A question is known by two answers: whether it can be true, and whether it can be false. A vector has one fact for each of its numbers, and a struct one for each of its fields.
const INF = Infinity, MOST = 64, f32 = Math.fround, one = new Float32Array(1), bits = new Int32Array(one.buffer)
const beyond = (v, up) => { one[0] = v; const q = one[0]; if (!Number.isFinite(q) || (up ? q > v : q < v)) return q; if (q === 0) return up ? 1.4e-45 : -1.4e-45; bits[0] += (q > 0) === up ? 1 : -1; return one[0] }          // the next number of the card, above or below
export const known = (s, nan = false, nz = false) => ({ s, nan, nz })
export const exactly = v => typeof v === 'boolean' ? { t: v, f: !v } : Number.isNaN(v) ? known([], true) : known([[v, v]], false, Object.is(v, -0)), between = (lo, hi) => known([[lo, hi]]), oneOf = list => tidy(known([...new Set(list)].map(v => [v, v])))
const ANY = known([[-INF, INF]], true, true), LIMITS = { float: ANY, int: known([[-2147483648, 2147483647]]), uint: known([[0, 4294967295]]), bool: { t: true, f: true } }
const low = a => a.s.length ? a.s[0][0] : INF, high = a => a.s.length ? a.s.at(-1)[1] : -INF, sure = a => a.s?.length === 1 && a.s[0][0] === a.s[0][1] && !a.nan
// Stretches in order, without overlaps, and not too many of them: where the gaps are smallest, two become one.
function tidy(a) {
  const s = a.s.filter(p => p[0] <= p[1]).sort((p, q) => p[0] - q[0]), out = []
  for (const p of s) { const last = out.at(-1); if (last && p[0] <= last[1]) { if (p[1] > last[1]) last[1] = p[1] } else out.push([p[0], p[1]]) }
  while (out.length > MOST) { let k = 1; for (let i = 2; i < out.length; i++) if (out[i][0] - out[i - 1][1] < out[k][0] - out[k - 1][1]) k = i; out[k - 1][1] = out[k][1]; out.splice(k, 1) }
  return known(out, a.nan, a.nz)
}
export const topOf = (t, many = 0, structs) => many ? { each: topOf(t, 0, structs) } : structs?.has(t) ? { of: Object.fromEntries(structs.get(t).map(f => [f.n, topOf(f.t, 0, structs)])) } : /sampler/.test(t) ? null : WIDE[t] > 1 ? Array(WIDE[t]).fill(LIMITS[baseOf(t)]) : LIMITS[t]
export function join(a, b) {
  if (a === b || !b) return a; if (!a) return b
  if (Array.isArray(a)) return a.map((q, i) => join(q, b[i]))
  if (a.of) return { of: Object.fromEntries(Object.keys(a.of).map(k => [k, join(a.of[k], b.of[k])])) }
  if (a.each) return { each: join(a.each, b.each) }
  if (a.s) return likely(a, b) ? a : tidy(known([...a.s, ...b.s], a.nan || b.nan, a.nz || b.nz))
  return { t: a.t || b.t, f: a.f || b.f }
}
const likely = (a, b) => a.nan === b.nan && a.nz === b.nz && a.s.length === b.s.length && a.s.every((p, i) => p[0] === b.s[i][0] && p[1] === b.s[i][1])
const alike = (a, b) => a === b || !!a && !!b && (Array.isArray(a) ? a.every((q, i) => alike(q, b[i])) : a.of ? Object.keys(a.of).every(k => alike(a.of[k], b.of[k])) : a.each ? alike(a.each, b.each) : a.s ? likely(a, b) : a.t === b.t && a.f === b.f)
// A number that keeps growing from round to round of a loop has no known end. But a few single values, such as the kinds of matter, get more time to come together.
function widened(a, b, round) {
  if (!a || !b || a === b) return b
  if (Array.isArray(b)) return b.map((q, i) => widened(a[i], q, round)); if (b.of) return { of: Object.fromEntries(Object.keys(b.of).map(k => [k, widened(a.of[k], b.of[k], round)])) }; if (b.each) return { each: widened(a.each, b.each, round) }
  if (!b.s || likely(a, b) || round < 12 && b.s.length < 17 && b.s.every(p => p[0] === p[1])) return b
  return known([[low(b) < low(a) ? -INF : low(b), high(b) > high(a) ? INF : high(b)]], b.nan, b.nz)
}
// The result of a sum, a product and so on, for two numbers of which only stretches are known: it lies between the results at the ends. points: the card works this out exactly.
const pairs = (a, b, f, { nan = false, nz = false, exact = true } = {}) => {
  let A = a.s, B = b.s; if (A.length * B.length > 300) { A = [[low(a), high(a)]]; B = [[low(b), high(b)]] }
  const out = []; let odd = nan || a.nan || b.nan
  for (const p of A) for (const q of B) {
    if (p[0] === p[1] && q[0] === q[1]) { const v = f(p[0], q[0]); if (Number.isNaN(v)) odd = true; else out.push(exact ? [f32(v), f32(v)] : [beyond(v, false), beyond(v, true)]); continue }
    const v = [f(p[0], q[0]), f(p[0], q[1]), f(p[1], q[0]), f(p[1], q[1])].map(x => Number.isNaN(x) ? 0 : x); out.push([beyond(Math.min(...v), false), beyond(Math.max(...v), true)])
  }
  return tidy(known(out, odd, nz))
}
const has = (a, v) => a.s.some(p => p[0] <= v && v <= p[1]), endless = a => low(a) === -INF || high(a) === INF, minus = a => low(a) < 0 || a.nz
const plus = (a, b) => pairs(a, b, (x, y) => x + y, { nan: low(a) === -INF && high(b) === INF || high(a) === INF && low(b) === -INF, nz: a.nz && b.nz }), flip = a => tidy(known(a.s.map(p => [-p[1], -p[0]]), a.nan, has(a, 0)))
const times = (a, b) => pairs(a, b, (x, y) => x * y, { nan: has(a, 0) && endless(b) || has(b, 0) && endless(a), nz: (minus(a) || minus(b)) })
const per = (a, b) => has(b, 0) ? known([[-INF, INF]], true, true) : pairs(a, b, (x, y) => x / y, { nan: endless(a) && endless(b), nz: minus(a) || minus(b), exact: true })
const SUMS = { '+': plus, '-': (a, b) => plus(a, { ...flip(b), nz: has(b, 0) && !b.nz ? true : has(b, 0) }), '*': times, '/': per }
const each1 = (a, f, more = {}) => tidy(known(a.s.map(p => { const x = f(p[0]), y = f(p[1]); return p[0] === p[1] ? [f32(x), f32(x)] : [beyond(Math.min(x, y), false), beyond(Math.max(x, y), true)] }), a.nan || !!more.nan, more.nz ?? a.nz))
const rough = (a, f, more) => { const r = each1(a, f, more); return a.s.length === 1 && a.s[0][0] === a.s[0][1] && a.s[0][0] === 0 ? r : known(r.s.map(p => [beyond(beyond(p[0], false), false), beyond(beyond(p[1], true), true)]), r.nan, r.nz) }      // sin, exp and so on: the last digit depends on the card
const least = (a, b) => pairs(a, b, Math.min, { nz: a.nz || b.nz }), larger = (a, b) => pairs(a, b, Math.max, { nz: a.nz || b.nz })
const KNOWS = {
  floor: a => tidy(known(a.s.map(p => [Math.floor(p[0]), Math.floor(p[1])]), a.nan, a.nz)), ceil: a => tidy(known(a.s.map(p => [Math.ceil(p[0]), Math.ceil(p[1])]), a.nan, true)), trunc: a => tidy(known(a.s.map(p => [Math.trunc(p[0]), Math.trunc(p[1])]), a.nan, true)),
  fract: a => tidy(known(a.s.map(p => Math.floor(p[0]) === Math.floor(p[1]) ? [f32(p[0] - Math.floor(p[0])), f32(p[1] - Math.floor(p[1]))] : [0, 1]), a.nan || endless(a))), abs: a => tidy(known(a.s.map(([p, q]) => p >= 0 ? [p, q] : q <= 0 ? [-q, -p] : [0, Math.max(-p, q)]), a.nan)),
  sign: a => tidy(known([...low(a) < 0 ? [[-1, -1]] : [], ...has(a, 0) ? [[0, 0]] : [], ...high(a) > 0 ? [[1, 1]] : []], a.nan, a.nz)), sqrt: a => rough(tidy(known(a.s.map(p => [Math.max(0, p[0]), Math.max(0, p[1])]), a.nan || low(a) < 0, a.nz)), Math.sqrt), inversesqrt: () => ANY,
  exp: a => rough(a, Math.exp, { nz: false }), exp2: a => rough(a, v => 2 ** v, { nz: false }), log: a => rough(tidy(known(a.s.map(p => [Math.max(0, p[0]), Math.max(0, p[1])]), a.nan || low(a) < 0)), Math.log), log2: a => rough(tidy(known(a.s.map(p => [Math.max(0, p[0]), Math.max(0, p[1])]), a.nan || low(a) < 0)), Math.log2),
  sin: a => sure(a) && a.s[0][0] === 0 ? a : known([[-1, 1]], a.nan || endless(a), true), cos: a => sure(a) && a.s[0][0] === 0 ? exactly(1) : known([[-1, 1]], a.nan || endless(a), true), tan: () => ANY, asin: a => known([[-1.5708, 1.5708]], a.nan || low(a) < -1 || high(a) > 1, true), acos: a => known([[0, 3.141593]], a.nan || low(a) < -1 || high(a) > 1), atan: a => known([[-3.141593, 3.141593]], a.nan, true),
  radians: a => rough(a, v => v * Math.PI / 180), degrees: a => rough(a, v => v * 180 / Math.PI), min: least, max: larger, clamp: (v, a, b) => least(larger(v, a), b),
  mod: (a, b) => { if (!sure(b) || low(b) <= 0) return known([[-INF, INF]], true, true); const m = low(b); return tidy(known(a.s.map(([p, q]) => Math.floor(p / m) === Math.floor(q / m) && Number.isFinite(p) && Number.isFinite(q) ? [f32(p - m * Math.floor(p / m)), f32(q - m * Math.floor(q / m))] : [-1e-3 * m, m]), a.nan || endless(a))) },
  mix: (a, b, t) => { if (low(t) < 0 || high(t) > 1 || endless(a) || endless(b)) return plus(times(a, SUMS['-'](exactly(1), t)), times(b, t)); if (sure(a) && sure(b) && low(a) === low(b)) { const v = low(a), e = Math.abs(v) * 1e-6; return e ? between(v - e, v + e) : exactly(0) } const m = 1e-6 * Math.max(...[low(a), high(a), low(b), high(b)].map(Math.abs)); return known([[Math.min(low(a), low(b)) - m, Math.max(high(a), high(b)) + m]], a.nan || b.nan || t.nan, true) },
  step: (e, v) => { const { t, f } = asks('<', v, e); return known([...t ? [[0, 0]] : [], ...f ? [[1, 1]] : []]) },
  smoothstep: (a, b, v) => { const up = high(a) < low(b), down = low(a) > high(b), nan = a.nan || b.nan || v.nan || !up && !down; return !nan && (up ? high(v) <= low(a) : low(v) >= high(a)) ? exactly(0) : known([[0, 1]], nan) },
  pow: (a, b) => low(a) < 0 ? ANY : sure(b) && low(b) > 0 ? rough(a, v => v ** low(b), { nz: false }) : known([[0, INF]], true),
}
// A comparison: can it be true, can it be false?
export function asks(o, a, b) {
  const odd = a.nan || b.nan
  switch (o) {
    case '<': return { t: low(a) < high(b), f: odd || high(a) >= low(b) }; case '>': return asks('<', b, a)
    case '<=': return { t: low(a) <= high(b), f: odd || high(a) > low(b) }; case '>=': return asks('<=', b, a)
    case '==': return { t: a.s.some(p => b.s.some(q => p[0] <= q[1] && q[0] <= p[1])), f: !(sure(a) && sure(b) && low(a) === low(b)) }
    case '!=': { const { t, f } = asks('==', a, b); return { t: f, f: t } }
  }
}
// #endregion
// Whole numbers of 32 bits. They run over at the end, and then nothing is known.
const wraps = (r, t) => { const [lo, hi] = LIMITS[t].s[0]; return low(r) < lo || high(r) > hi ? LIMITS[t] : known(r.s) }
const WHOLE = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => Math.trunc(a / b), '%': (a, b) => a % b, '<<': (a, b) => a * 2 ** b, '>>': (a, b) => Math.floor(a / 2 ** b) }
function whole(o, a, b, t) {
  if (sure(a) && sure(b) && ['&', '|', '^'].includes(o)) { const v = o === '&' ? low(a) & low(b) : o === '|' ? low(a) | low(b) : low(a) ^ low(b); return exactly(t === 'uint' ? v >>> 0 : v) }
  if (o === '&' && low(a) >= 0 && low(b) >= 0) return between(0, Math.min(high(a), high(b)))
  if (o === '%' && low(a) >= 0 && low(b) > 0) return high(a) < low(b) ? a : sure(a) && sure(b) ? exactly(low(a) % low(b)) : between(0, Math.min(high(a), high(b) - 1))
  if (['|', '^', '&', '%'].includes(o) || o === '/' && has(b, 0) || (o === '<<' || o === '>>') && !sure(b)) return LIMITS[t]
  const f = WHOLE[o]; let A = a.s, B = b.s; if (A.length * B.length > 300) { A = [[low(a), high(a)]]; B = [[low(b), high(b)]] }
  return wraps(tidy(known(A.flatMap(p => B.map(q => { const v = [f(p[0], q[0]), f(p[0], q[1]), f(p[1], q[0]), f(p[1], q[1])]; return [Math.min(...v), Math.max(...v)] })))), t)
}

// ---------------------------------------------------------------- what every part of a program can be

// Does this expression change something besides giving a value?
const acts = e => e.acts ??= (() => { let yes = false; each(e, q => { if (q.k === 'set' || q.k === 'inc' || q.fn?.params.some(p => p.mode !== 'in')) yes = true }); return yes })()
// #region study
// Go through a program as the card would, with facts in place of numbers. Where a question has only one answer, only one way is taken. A loop is gone through until nothing new comes out of it.
// Afterwards every expression e knows e.is, all that it can be, and a statement that nobody has reached has no .seen. given.uniforms and given.facts say what the scene knows (light: factsOf in trace.js).
export function study(tree, given = {}) {
  const { structs, functions, items } = tree, unknown = (t, many) => topOf(t, many, structs), fixed = new Map(), memo = new Map()
  const whole_ = t => t === 'int' || t === 'uint', list = v => Array.isArray(v) ? v : [v], broad = (v, n) => Array.isArray(v) ? v : Array(n).fill(v)
  for (const i of items) if (i.k === 'uniform') fixed.set(i.d, meet(unknown(i.t, i.d.many), given.uniforms?.[i.d.n])); else if (i.k === 'global' && i.list[0].d.fixed) for (const { d, value } of i.list) fixed.set(d, see(value, new Map()))
  const math = (o, a, b, t) => whole_(t) ? whole(o, a, b, t) : SUMS[o](a, b)
  function note(e, v) { e.is = join(e.is, v); return v }
  function see(e, S) { const v = look(e, S); if (v === undefined && e.t !== 'void') wrong(e.line, `nothing is known about ${written(e)}`); return note(e, v) }
  function look(e, S) {
    switch (e.k) {
      case 'lit': return exactly(e.v)
      case 'name': return fixed.get(e.d) ?? S.get(e.d) ?? unknown(e.t, e.d.many)
      case 'un': { const a = see(e.a, S), f = q => e.o === '-' ? whole_(baseOf(e.t)) ? wraps(flip(q), baseOf(e.t)) : flip(q) : e.o === '!' ? { t: q.f, f: q.t } : e.o === '~' ? LIMITS[e.t] : q; return Array.isArray(a) ? a.map(f) : f(a) }
      case 'bin': {
        if (e.o === '&&' || e.o === '||') { const a = see(e.a, S), and = e.o === '&&'; if (and ? !a.t : !a.f) return a; const T = new Map(S); if (refine(T, e.a, and) === false) return exactly(!and); const b = see(e.b, T); if (acts(e.b)) into(S, both(S, T)); return and ? { t: a.t && b.t, f: a.f || b.f } : { t: a.t || b.t, f: a.f && b.f } }
        const a = see(e.a, S), b = see(e.b, S)
        if (e.t === 'bool') { if (Array.isArray(a) || a.of || !a.s) return LIMITS.bool; return asks(e.o, a, b) }
        if (e.a.t.startsWith('mat')) return unknown(e.t)
        const n = WIDE[e.t], t = baseOf(e.t); return n === 1 ? math(e.o, a, b, t) : broad(a, n).map((q, i) => math(e.o, q, broad(b, n)[i], t))
      }
      case 'cond': { const c = see(e.c, S), T = new Map(S), U = new Map(S), a = c.t && refine(T, e.c, true) !== false ? see(e.a, T) : null, b = c.f && refine(U, e.c, false) !== false ? see(e.b, U) : null; if (acts(e)) into(S, both(a && T, b && U)); return join(a, b) ?? unknown(e.t) }
      case 'dot': { const a = see(e.a, S); return !e.swizzle ? a.of[e.f] : e.swizzle.length === 1 ? list(a)[e.swizzle[0]] : e.swizzle.map(i => a[i]) }
      case 'at': { const a = see(e.a, S); see(e.i, S); return a.each ?? (Array.isArray(a) && WIDE[e.t] === 1 ? a.reduce(join) : unknown(e.t)) }
      case 'set': { let v = see(e.b, S); if (e.o !== '=') { const a = see(e.a, S), o = e.o.slice(0, -1), n = WIDE[e.a.t], t = baseOf(e.a.t); v = n === 1 ? math(o, a, v, t) : a.map((q, i) => math(o, q, broad(v, n)[i], t)) } else if (WIDE[e.a.t] > 1) v = broad(v, WIDE[e.a.t]); put(e.a, v, S); return v }
      case 'inc': { const a = see(e.a, S), v = math(e.o[0], a, exactly(1), e.t); put(e.a, v, S); return e.post ? a : v }
      case 'call': return called(e, S)
    }
  }
  function put(to, v, S) {
    if (to.k === 'name') { if (to.d.kind !== 'global' && to.d.kind !== 'out') S.set(to.d, v); return }
    const a = look(to.a, S)
    if (to.k === 'dot') { if (!to.swizzle) return put(to.a, { of: { ...a.of, [to.f]: v } }, S); const q = [...a]; to.swizzle.forEach((i, k) => { q[i] = list(v)[k] }); return put(to.a, q, S) }
    put(to.a, a.each ? { each: join(a.each, v) } : a.map(q => join(q, v)), S)
  }
  function called(e, S) {
    if (e.fn) {
      const given_ = e.a.map((a, i) => e.fn.params[i].mode === 'out' ? null : see(a, S)), { back, outs } = enter(e.fn, given_)
      e.fn.params.forEach((p, i) => { if (p.mode !== 'in') put(e.a[i], outs[i] ?? unknown(p.d.t), S) }); return back ?? unknown(e.t)
    }
    const a = e.a.map(q => see(q, S)), n = WIDE[e.t], t = baseOf(e.t)
    if (e.make) {
      if (e.t.startsWith('mat')) { const all = a.flatMap(list); return all.length === n ? all : unknown(e.t) }
      const from = e.a.flatMap((q, i) => list(a[i]).map(v => [v, baseOf(q.t)])), turn = ([v, b]) => b === 'bool' ? tidy(known([...v.t ? [[1, 1]] : [], ...v.f ? [[0, 0]] : []])) : b === t ? v : t === 'float' ? each1(v, x => x) : v.nan || low(v) < LIMITS[t].s[0][0] || high(v) > LIMITS[t].s[0][1] ? LIMITS[t] : tidy(known(v.s.map(p => [Math.trunc(p[0]), Math.trunc(p[1])])))
      if (t === 'bool') return LIMITS.bool
      return n === 1 ? turn(from[0]) : from.length === 1 ? Array(n).fill(turn(from[0])) : from.slice(0, n).map(turn)
    }
    const sum = (x, y) => list(x).map((q, i) => times(q, list(y)[i])).reduce(plus), square = x => list(x).map(q => times(KNOWS.abs(q), KNOWS.abs(q))).reduce(plus)
    switch (e.f) {
      case 'dot': return sum(a[0], a[1])
      case 'length': return KNOWS.sqrt(square(a[0]))
      case 'distance': return KNOWS.sqrt(square(list(a[0]).map((q, i) => SUMS['-'](q, list(a[1])[i]))))
      case 'normalize': return a[0].map(q => known([[-1.000001, 1.000001]], true, true))
      case 'cross': { const [x, y] = a, m = (i, j) => SUMS['-'](times(x[i], y[j]), times(x[j], y[i])); return [m(1, 2), m(2, 0), m(0, 1)] }
      case 'reflect': { const d = times(exactly(2), sum(a[1], a[0])); return a[0].map((q, i) => SUMS['-'](q, times(a[1][i], d))) }
      case 'textureSize': return [between(1, 16384), between(1, 16384)]
    }
    const f = KNOWS[e.f]; if (!f || WIDE[e.t] && t !== 'float' && !['min', 'max', 'clamp', 'abs'].includes(e.f)) return unknown(e.t)
    return n === 1 ? f(...a) : Array.from({ length: n }, (_, i) => f(...a.map(q => broad(q, n)[i])))
  }
  // A function that is called with the same facts again gives the same answer.
  function enter(fn, args) {
    const key = JSON.stringify(args), own = memo.get(fn) ?? memo.set(fn, new Map()).get(fn), had = own.get(key); if (had) return had
    const S = new Map(), home = { back: null, outs: fn.params.map(() => null), leave(S) { fn.params.forEach((p, i) => { if (p.mode !== 'in') home.outs[i] = join(home.outs[i], S.get(p.d) ?? unknown(p.d.t)) }) } }
    fn.params.forEach((p, i) => S.set(p.d, args[i] ?? unknown(p.d.t))); if (!fn.body) wrong(fn.line, `${fn.n}() has no text`)
    const end = run(fn.body, S, home); if (end) home.leave(end); own.set(key, home); fn.seen = true; return home
  }
  const into = (S, T) => { S.clear(); for (const [d, v] of T) S.set(d, v) }
  const both = (A, B) => { if (!A || !B) return A ?? B; const C = new Map(); for (const [d, a] of A) if (B.has(d)) C.set(d, join(a, B.get(d))); return C }
  // Returns what is known after these statements, or null if nobody gets there.
  function run(list, S, home) {
    for (const s of list) {
      s.seen = true
      switch (s.k) {
        case 'note': for (const { fact, d, part } of s.list) { const v = given.facts?.[fact]; if (!v) continue; const old = S.get(d) ?? unknown(d.t, d.many); S.set(d, part === null ? meet(old, v) : old.of ? { of: { ...old.of, [part]: meet(old.of[part], v) } } : Array.isArray(old) ? old.map((q, i) => i === part ? meet(q, v) : q) : old) } break
        case 'var': for (const { d, value } of s.list) { let v = value ? see(value, S) : unknown(d.t, d.many); if (value && WIDE[d.t] > 1) v = broad(v, WIDE[d.t]); S.set(d, v) } break
        case 'do': see(s.e, S); break
        case 'block': S = run(s.body, S, home); break
        case 'return': { if (s.e) home.back = join(home.back, see(s.e, S)); home.leave(S); return null }
        case 'break': home.breaks = both(home.breaks, S); return null
        case 'continue': home.goes = both(home.goes, S); return null
        case 'if': {
          const c = see(s.c, S), T = c.t ? new Map(S) : null, U = c.f ? new Map(S) : null
          const a = T && refine(T, s.c, true) !== false ? run(s.a, T, home) : null, b = U && refine(U, s.c, false) !== false ? s.b ? run(s.b, U, home) : U : null; S = both(a, b); break
        }
        case 'for': {
          const outer = [home.breaks, home.goes]; if (s.init) S = run([s.init], S, home); let head = S, end = null
          for (let round = 0; ; round++) {
            home.breaks = home.goes = null; const T = new Map(head), c = s.c ? see(s.c, T) : exactly(true), U = c.f ? new Map(T) : null; end = U && refine(U, s.c, false) !== false ? U : null
            let next = c.t && (!s.c || refine(T, s.c, true) !== false) ? run(s.body, T, home) : null; next = both(next, home.goes); if (next) s.again = true; if (next && s.step) see(s.step, next)
            end = both(end, home.breaks); if (!next) break; let now = both(head, next)
            if (round > 3) now = new Map([...now].map(([d, v]) => [d, widened(head.get(d), v, round)])); if ([...now].every(([d, v]) => alike(v, head.get(d)))) break
            if (round > 40) wrong(s.line, 'a loop that does not come to rest'); head = now
          }
          [home.breaks, home.goes] = outer; S = end; break
        }
      }
      if (!S) return null
    }
    return S
  }
  // Whoever has come through a question knows its answer. false: nobody can come through.
  function refine(S, c, yes) {
    if (c.k === 'un' && c.o === '!') return refine(S, c.a, !yes)
    if (c.k === 'name' && c.t === 'bool') { if (!fixed.has(c.d)) S.set(c.d, exactly(yes)); return }
    if (c.k !== 'bin') return
    if (c.o === (yes ? '&&' : '||')) return refine(S, c.a, yes) === false || refine(S, c.b, yes) === false ? false : undefined
    const turned = { '<': '>', '>': '<', '<=': '>=', '>=': '<=', '==': '==', '!=': '!=' }, not = { '<': '>=', '>': '<=', '<=': '>', '>=': '<', '==': '!=', '!=': '==' }; if (!turned[c.o]) return
    for (const [x, y, o] of [[c.a, c.b, c.o], [c.b, c.a, turned[c.o]]]) {
      const root = x.k === 'dot' ? x.a : x; if (root.k !== 'name' || fixed.has(root.d) || root.d.kind === 'global' || x.k === 'dot' && x.swizzle?.length > 1 || WIDE[x.t] !== 1) continue
      const a = look(x, S), b = look(y, S); if (!a?.s || !b?.s) continue
      const q = yes ? o : not[o], step = x.t === 'float' ? beyond : (v, up) => v + (up ? 1 : -1), odd = a.nan && !yes          // no number at all is neither smaller nor larger, so it goes the way of the no
      let s = a.s; if (q === '<') s = cut(s, -INF, step(high(b), false)); else if (q === '<=') s = cut(s, -INF, high(b)); else if (q === '>') s = cut(s, step(low(b), true), INF); else if (q === '>=') s = cut(s, low(b), INF)
      else if (q === '==') s = s.flatMap(p => cut(b.s, p[0], p[1])); else if (sure(b)) s = s.filter(p => !(p[0] === low(b) && p[1] === low(b)))
      if (!s.length && !odd) return false; const r = known(s, odd || q === '!=' && a.nan, a.nz && s.some(p => p[0] <= 0 && p[1] >= 0)); if (!likely(r, a)) put(x, r, S)
    }
  }
  const cut = (s, lo, hi) => s.map(p => [Math.max(p[0], lo), Math.min(p[1], hi)]).filter(p => p[0] <= p[1])
  enter(functions.get('main')[0], []); return tree
}
// Two things are known about the same number, so both hold.
function meet(a, b) {
  if (!b || !a) return a; if (Array.isArray(a)) return a.map((q, i) => meet(q, Array.isArray(b) ? b[i] : b)); if (a.each) return { each: meet(a.each, b.each ?? b) }; if (!a.s) return b
  return tidy(known(a.s.flatMap(p => b.s.map(q => [Math.max(p[0], q[0]), Math.min(p[1], q[1])])), a.nan && b.nan, a.nz && b.nz))
}
// #endregion

// ---------------------------------------------------------------- taking away

const literal = (v, t) => ({ k: 'lit', t, v, s: digits(v, t), is: exactly(v) }), decided = e => e.is && e.is.t !== undefined && e.is.t !== e.is.f, pure = e => !acts(e), isLit = (e, v) => e.k === 'lit' && e.v === v && !Object.is(e.v, -0)
const flat = v => Array.isArray(v) ? v : [v], noMinus = e => !!e.is && flat(e.is).every(q => q.s && !q.nz), size = node => { let n = 0; each(node, () => n++); return n }
// #region less
// The only thing that an expression can be, written as a number, or null.
function constant(e) {
  if (!e.is || e.k === 'lit') return null
  if (e.t === 'bool') return decided(e) ? literal(e.is.t, 'bool') : null
  const fixed = q => q.s && sure(q) && !(q.s[0][0] === 0 && q.nz) && Number.isFinite(q.s[0][0]), n = WIDE[e.t]; if (!n || e.t.startsWith('mat')) return null
  if (n === 1) return fixed(e.is) ? literal(e.is.s[0][0], e.t) : null
  if (!Array.isArray(e.is) || !e.is.every(fixed) || e.k === 'call' && e.make && e.a.every(a => a.k === 'lit')) return null
  const all = e.is.map(q => literal(q.s[0][0], baseOf(e.t))); return { k: 'call', t: e.t, f: e.t, make: true, a: all.every(q => q.v === all[0].v) ? all.slice(0, 1) : all, is: e.is }
}
// The same expression with less in it. Every rule here is true for every number of the card, or the facts say that it is true for these.
function small(e) {
  switch (e.k) {
    case 'lit': case 'name': break
    case 'un': case 'dot': e.a = small(e.a); break
    case 'at': e.a = small(e.a); e.i = small(e.i); break
    case 'inc': return e
    case 'set': e.a = target(e.a); e.b = small(e.b); return e
    case 'call': e.a = e.a.map((a, i) => e.fn && e.fn.params[i].mode !== 'in' ? target(a) : small(a)); break
    case 'bin': e.a = small(e.a); e.b = small(e.b); break
    case 'cond': e.c = small(e.c); if (decided(e.c) && pure(e.c)) return small(e.c.is.t ? e.a : e.b); e.a = small(e.a); e.b = small(e.b); break
  }
  if (e.k !== 'lit' && pure(e)) { const c = constant(e); if (c) return c }
  const alike_ = (x, y) => x.t === y.t, inRange = (q, o, w) => { const b = flat(w.is); return flat(q.is).every((v, i) => { const r = b.length === 1 ? b[0] : b[i]; return v.s && r?.s && !v.nan && !r.nan && (o === '>' ? low(v) > high(r) || low(v) >= high(r) && !v.nz && !r.nz : high(v) < low(r) || high(v) <= low(r) && !v.nz && !r.nz) }) }
  if (e.k === 'un' && e.o === '!' && e.a.k === 'un' && e.a.o === '!') return e.a.a
  if (e.k === 'bin') {
    const { o, a, b } = e
    if (o === '&&') { if (decided(a) && pure(a) && a.is.t) return b; if (decided(b) && pure(b) && b.is.t) return a }
    if (o === '||') { if (decided(a) && pure(a) && !a.is.t) return b; if (decided(b) && pure(b) && !b.is.t) return a }
    if (o === '*') { if (isLit(b, 1) && alike_(a, e)) return a; if (isLit(a, 1) && alike_(b, e)) return b }
    if (o === '/' && isLit(b, 1) && alike_(a, e)) return a
    if (o === '+') { if (isLit(b, 0) && alike_(a, e) && noMinus(a)) return a; if (isLit(a, 0) && alike_(b, e) && noMinus(b)) return b }
    if (o === '-' && isLit(b, 0) && alike_(a, e)) return a
  }
  if (e.k === 'cond' && e.t === 'bool' && (e.a.k === 'lit' || e.b.k === 'lit')) {      // a choice between yes and a question is a question
    const make = (o, a, b) => small({ k: 'bin', t: 'bool', o, a, b, is: e.is }); if (e.b.k === 'lit') return e.b.v ? make('||', opposite(e.c), e.a) : make('&&', e.c, e.a); return e.a.v ? make('||', e.c, e.b) : make('&&', opposite(e.c), e.b)
  }
  if (e.k === 'call' && e.make && e.a.length === 1 && e.a[0].t === e.t) return e.a[0]
  if (e.k === 'call' && !e.fn && pure(e)) {                     // a limit that is never reached
    const [a, b, c] = e.a, fits = q => q.t === e.t && q.is
    if (e.f === 'max' && fits(a) && b.is) { if (inRange(a, '>', b)) return a; if (fits(b) && inRange(b, '>', a)) return b }
    if (e.f === 'min' && fits(a) && b.is) { if (inRange(a, '<', b)) return a; if (fits(b) && inRange(b, '<', a)) return b }
    if (e.f === 'clamp' && fits(a) && inRange(a, '>', b) && inRange(a, '<', c)) return a
    if (e.f === 'mix' && isLit(c, 0) && fits(a) && noMinus(a) && flat(b.is).every(q => q.s && !q.nan && !endless(q))) return a
  }
  return e
}
const target = e => { if (e.k === 'dot') e.a = target(e.a); if (e.k === 'at') { e.a = target(e.a); e.i = small(e.i) } return e }
// A copy of some statements. names: whose place is taken by a number, or by a new name.
function copyOf(node, names = new Map()) {
  if (Array.isArray(node)) return node.map(n => copyOf(n, names)); if (!node || typeof node !== 'object') return node
  if (node.k === 'name') { const to = names.get(node.d); return to?.k === 'lit' ? { ...to } : { ...node, d: to ?? node.d } }
  if (node.k === 'var') return { ...node, list: node.list.map(({ d, value }) => { const v = copyOf(value, names), q = { ...d }; names.set(d, q); return { d: q, value: v } }) }
  if (node.k === 'note') return { ...node, list: node.list.map(q => ({ ...q, d: names.get(q.d) ?? q.d })) }
  const out = { ...node }; for (const k of ['init', 'c', 'step', 'e', 'a', 'b', 'i', 'body']) if (node[k] && typeof node[k] === 'object') out[k] = copyOf(node[k], names); return out
}
// How often is this loop gone through, if one can know it? Only for(int i=0;i<3;i++), without a way out in the middle.
function rounds(s) {
  const d = s.init?.k === 'var' && s.init.list.length === 1 && s.init.list[0].d, from = d && s.init.list[0].value, c = s.c; if (!d || d.t !== 'int' || from?.k !== 'lit' || c?.k !== 'bin' || !['<', '<='].includes(c.o) || c.a.k !== 'name' || c.a.d !== d || c.b.k !== 'lit' || s.step?.k !== 'inc' || s.step.o !== '++' || s.step.a.d !== d) return null
  let free = true; const ways = list => { for (const q of list) { if (q.k === 'break' || q.k === 'continue') free = false; if (q.k === 'if') { ways(q.a); ways(q.b ?? []) } if (q.k === 'block') ways(q.body) } }; ways(s.body); each(s.body, e => { if ((e.k === 'set' || e.k === 'inc') && e.a.d === d || e.fn?.params.some((p, i) => p.mode !== 'in' && e.a[i].d === d)) free = false })
  return free ? { d, list: Array.from({ length: Math.max(0, c.b.v - from.v + (c.o === '<=' ? 1 : 0)) }, (_, i) => from.v + i) } : null
}
function fewer(list, names) {
  const out = [], put = s => out.push(s), lay = body => { const own = body.filter(s => s.k === 'var').flatMap(s => s.list.map(v => v.d.n)); if (own.every(n => names.get(n) === 1)) out.push(...body); else put({ k: 'block', body, seen: true }) }
  for (const s of list ?? []) {
    if (!s.seen) continue
    switch (s.k) {
      case 'var': for (const v of s.list) if (v.value) v.value = small(v.value); put(s); break
      case 'do': s.e = small(s.e); if (!pure(s.e) && !idle(s.e)) put(s); break
      case 'return': if (s.e) s.e = small(s.e); put(s); break
      case 'block': lay(fewer(s.body, names)); break
      case 'if': {
        s.c = small(s.c); if (decided(s.c) && pure(s.c)) { lay(fewer(s.c.is.t ? s.a : s.b, names)); break }
        s.a = fewer(s.a, names); s.b = fewer(s.b, names); if (!s.a.length && !s.b.length) { if (!pure(s.c)) put({ k: 'do', e: s.c, seen: true }); break }
        if (!s.a.length) { s.c = opposite(s.c); s.a = s.b; s.b = [] } put(s); break
      }
      case 'for': {
        if (s.init) s.init = fewer([s.init], names)[0]; if (s.c) s.c = small(s.c); if (s.step) s.step = small(s.step)
        const r = rounds(s); s.body = fewer(s.body, names); if (!s.again && s.c && decided(s.c) && s.c.is.t && !leaves(s.body)) { lay([...s.init ? [s.init] : [], ...s.body]); break }          // nobody comes round a second time
        if (r && (r.list.length < 2 || r.list.length < 5 && size(s.body) < 24)) { const own = s.body.filter(q => q.k === 'var').length; for (const i of r.list) { const body = copyOf(s.body, new Map([[r.d, literal(i, 'int')]])); if (r.list.length === 1 || !own) lay(body); else put({ k: 'block', body, seen: true }) } break }
        if (s.c && decided(s.c) && !s.c.is.t) { if (s.init && s.init.k !== 'var') put(s.init); break }
        put(s); break
      }
      default: put(s)
    }
  }
  return out
}
const leaves = list => list.some(s => s.k === 'break' || s.k === 'if' && (leaves(s.a) || leaves(s.b ?? [])) || s.k === 'block' && leaves(s.body))      // is there a way out of this loop?
const opposite = c => c.k === 'un' && c.o === '!' ? c.a : { k: 'un', t: 'bool', o: '!', a: c, is: c.is && { t: c.is.f, f: c.is.t } }
const idle = e => e.k === 'set' && e.b.k === 'lit' && (['*=', '/='].includes(e.o) && isLit(e.b, 1) || e.o === '-=' && isLit(e.b, 0))
export function less(tree) {
  for (const fn of tree.items) if (fn.k === 'fn' && fn.seen) { const names = new Map(), add = n => names.set(n, (names.get(n) ?? 0) + 1); fn.params.forEach(p => add(p.d.n)); for (const i of tree.items) if (i.k !== 'fn') for (const v of i.list ?? [i]) if (v.d) add(v.d.n); each(fn.body, s => { if (s.k === 'var') s.list.forEach(v => add(v.d.n)) }); fn.body = fewer(fn.body, names) }
  return tree
}
// #endregion
// #region dropped
// What nobody needs is not worked out. It begins at the end: main() writes two pictures. Whoever is written there is needed, and then everybody from whom it was made, and the questions that decided about it.
// Whatever has not been reached goes: assignments, variables, the fields of a struct, what a function is given, whole functions, uniforms.
export function dropped(tree) {
  const root = e => { while (e.k === 'dot' || e.k === 'at') e = e.a; return e.k === 'name' ? e.d : null }, main = tree.items.find(i => i.k === 'fn' && i.n === 'main'), fns = inOrder(null, [main])
  // Every assignment is one step: into what (a variable, and perhaps a field of it), out of what, and inside of which question.
  const into = new Map(), needed = new Set(), waiting = [], step = (d, fields, from, inside) => { const q = { d, fields, from, inside, live: false }; for (const t of [d, ...fields]) (into.get(t) ?? into.set(t, []).get(t)).push(q); return q }
  const need = t => { if (!needed.has(t)) { needed.add(t); waiting.push(t) } }, wake = q => { if (!q || q.live) return; q.live = true; q.from.forEach(need); wake(q.inside); q.ways?.forEach(wake) }
  let home = null, loop = null
  // The names and fields that an expression reads. Assignments that stand inside of it become steps of their own.
  const reads = (e, inside, out = []) => {
    if (!e) return out
    switch (e.k) {
      case 'name': out.push(e.d); break
      case 'dot': if (e.field) out.push(e.field); reads(e.a, inside, out); break
      case 'set': { const from = reads(e.b, inside, []); if (e.o !== '=') reads(e.a, inside, from); e.mark = assign(e.a, from, inside); out.push(...from); break }
      case 'inc': e.mark = assign(e.a, reads(e.a, inside, []), inside); reads(e.a, inside, out); break
      case 'call': {
        const own = e.a.map((a, i) => reads(e.fn?.params[i].mode === 'out' ? index(a) : a, inside, []))
        if (!e.fn) { own.forEach(q => out.push(...q)); break }
        e.marks = e.fn.params.map((p, i) => [p.mode === 'out' ? null : step(p.d, [], own[i], inside), p.mode === 'in' ? null : assign(e.a[i], [p.d], inside)]); out.push(e.fn); break
      }
      case 'un': reads(e.a, inside, out); break; case 'bin': reads(e.a, inside, out); reads(e.b, inside, out); break; case 'at': reads(e.a, inside, out); reads(e.i, inside, out); break
      case 'cond': reads(e.c, inside, out); reads(e.a, inside, out); reads(e.b, inside, out); break
    }
    return out
  }
  const index = e => e.k === 'at' ? e.i : e.k === 'dot' ? index(e.a) : null
  const assign = (e, from, inside) => { const fields = []; for (let q = e; q.k === 'dot' || q.k === 'at'; q = q.a) { if (q.field) fields.push(q.field); if (q.k === 'at') from.push(...reads(q.i, inside, [])) } const q = step(root(e), fields, from, inside); if (root(e).kind === 'out') waiting.push(q); return q }
  const question = (c, inside) => { const q = { from: [], inside, live: false, ways: null }; q.from = reads(c, inside, []); return q }
  const go = (list, inside) => {
    for (const s of list ?? []) switch (s.k) {
      case 'var': for (const v of s.list) if (v.value) v.mark = step(v.d, [], reads(v.value, inside, []), inside); break
      case 'do': s.from = reads(s.e, inside, []); break
      case 'return': s.mark = step(home.fn, [], reads(s.e, inside, []), inside); for (const p of home.fn.params) if (p.mode !== 'in') step(p.d, [], [], inside); home.ways.push(inside); if (loop) loop.ways.push(inside); break
      case 'break': case 'continue': loop.ways.push(inside); break
      case 'block': go(s.body, inside); break
      case 'if': s.ask = question(s.c, inside); go(s.a, s.ask); go(s.b, s.ask); break
      case 'for': { const outer = loop; if (s.init) go([s.init], inside); s.ask = question(s.c, inside); s.ask.ways = []; loop = s.ask; if (s.step) reads(s.step, s.ask, []); go(s.body, s.ask); loop = outer; if (loop) loop.ways.push(...s.ask.ways); break }
    }
  }
  for (const fn of fns) { home = { fn, live: false, from: [], inside: null, ways: [] }; go(fn.body, home); fn.home = home }
  for (const i of tree.items) if (i.k === 'global') for (const v of i.list) if (v.value) v.mark = step(v.d, [], reads(v.value, null, []), null)
  while (waiting.length) { const t = waiting.pop(); if (t.from) { wake(t); continue } for (const q of into.get(t) ?? []) if (!q.live && needed.has(q.d) && q.fields.every(f => needed.has(f))) wake(q) }
  // Now away with everything that has not been reached.
  const works = e => { let yes = false; each(e, q => { if (q.mark?.live || q.marks?.some(([, out]) => out?.live)) yes = true }); return yes }
  const tidyUp = e => {
    if (!e) return e; if (e.k === 'set') { e.b = tidyUp(e.b); return e.mark.live ? e : e.b } if (e.k === 'inc') return e
    for (const k of ['a', 'b', 'c', 'i']) if (Array.isArray(e[k])) e[k] = e[k].map(tidyUp); else if (e[k] && typeof e[k] === 'object') e[k] = tidyUp(e[k])
    return e
  }
  const sweep = list => (list ?? []).flatMap(s => {
    switch (s.k) {
      case 'var': { const rest = [], keep = []; for (const v of s.list) { if (needed.has(v.d)) { if (v.value) v.value = v.mark.live ? tidyUp(v.value) : null; keep.push(v) } else if (v.value && works(v.value)) rest.push({ k: 'do', e: tidyUp(v.value), seen: true }) } return keep.length ? [...rest, { ...s, list: keep }] : rest }
      case 'do': return works(s.e) ? [{ ...s, e: tidyUp(s.e) }] : []
      case 'return': s.e = tidyUp(s.e); return [s]
      case 'block': s.body = sweep(s.body); return s.body.length ? [s] : []
      case 'if': s.c = tidyUp(s.c); s.a = sweep(s.a); s.b = sweep(s.b); if (!s.a.length && !s.b.length) return works(s.c) ? [{ k: 'do', e: s.c, seen: true }] : []; if (!s.a.length) { s.c = opposite(s.c); s.a = s.b; s.b = [] } return [s]
      case 'for': if (!s.ask.live) return []; if (s.init) s.init = sweep([s.init])[0] ?? null; if (s.step && !works(s.step)) s.step = null; s.c = tidyUp(s.c); s.body = sweep(s.body); return [s]
      case 'note': s.list = s.list.filter(q => needed.has(q.d)); return s.list.length ? [s] : []
      default: return [s]
    }
  })
  const calls = []; for (const fn of fns) { fn.body = sweep(fn.body); each(fn.body, e => { if (e.k === 'call' && e.fn) calls.push(e) }) }
  for (const c of calls) c.a = c.a.filter((a, i) => needed.has(c.fn.params[i].d))
  for (const c of calls) for (const [i, p] of c.fn.params.entries()) if (p.mode === 'inout' && c.marks[i][1]?.live) p.back = true
  for (const fn of fns) { for (const p of fn.params) { if (p.mode === 'inout' && !p.back) p.mode = p.d.mode = 'in'; delete p.back } fn.params = fn.params.filter(p => needed.has(p.d)); delete fn.home }
  const alive = new Set(inOrder(null, [main])), types = new Set()
  for (const i of tree.items) { if (i.k === 'struct') { i.fields = i.fields.filter(f => needed.has(f)); tree.structs.set(i.n, i.fields) } if (i.k === 'global') i.list = i.list.filter(v => needed.has(v.d)) }
  for (const f of alive) { types.add(f.t); f.params.forEach(p => types.add(p.d.t)); each(f.body, s => { if (s.k === 'var') { types.add(s.t); for (const v of s.list) delete v.mark } delete s.mark; delete s.marks; delete s.ask; delete s.from; delete s.acts }) }
  tree.items = tree.items.filter(i => i.k === 'fn' ? alive.has(i) : i.k === 'uniform' ? needed.has(i.d) : i.k === 'struct' ? types.has(i.n) || [...types].some(t => tree.structs.get(t)?.some(f => f.t === i.n)) : i.k === 'global' ? i.list.length : true)
  tree.functions = new Map(); for (const f of tree.items) if (f.k === 'fn') tree.functions.set(f.n, [...tree.functions.get(f.n) ?? [], f]); return tree
}
// #endregion
// #region lifted
// Some of the work is the same for every pixel and every path: it is made of uniforms only, such as the color of a cloud, or how dark the night is. It is done once for the whole picture, in JavaScript, and
// the card gets the result as one more uniform. changes: uniforms that are not the same for the whole picture.
export function lifted(tree, changes = ['number', 'several']) {
  const once = [], known_ = new Map(), clean = new Map(), items = [...tree.items]
  const clear = fn => { if (!clean.has(fn)) { clean.set(fn, false); let yes = fn.params.every(p => p.mode === 'in'); each(fn.body, e => { if (e.k === 'name' && (e.d.kind === 'global' && !e.d.fixed || e.d.kind === 'in' || e.d.kind === 'out' || changes.includes(e.d.n)) || e.fn && !clear(e.fn)) yes = false }); clean.set(fn, yes) } return clean.get(fn) }
  const fixed = e => { switch (e.k) { case 'lit': return true; case 'name': return e.d.kind === 'uniform' && !changes.includes(e.d.n) || e.d.kind === 'global' && !!e.d.fixed; case 'un': case 'dot': return fixed(e.a); case 'bin': return fixed(e.a) && fixed(e.b); case 'cond': return fixed(e.c) && fixed(e.a) && fixed(e.b); case 'at': return fixed(e.a) && fixed(e.i); case 'call': return (!e.fn || clear(e.fn)) && e.a.every(fixed) } return false }
  const work = e => { let n = 0; each(e, q => { if (q.k === 'bin' || q.k === 'cond' || q.k === 'call' && !q.make || q.k === 'un' && q.a.k !== 'lit') n++ }); return n }, fits = t => ['float', 'int', 'vec2', 'vec3', 'vec4'].includes(t)
  const name = e => { const words = written(e), had = known_.get(words); if (had) return { k: 'name', t: e.t, d: had }; const d = { n: `once_${once.length + 1}`, t: e.t, many: 0, kind: 'uniform' }; once.push({ n: d.n, t: e.t, d, e, words }); known_.set(words, d); tree.items.unshift({ k: 'uniform', t: e.t, d }); return { k: 'name', t: e.t, d } }
  for (const fn of tree.items.filter(i => i.k === 'fn')) {
    const moved = new Set(), stands = new Map(); each(fn.body, e => { if (e.k === 'set' || e.k === 'inc') { let q = e.a; while (q.k !== 'name') q = q.a; moved.add(q.d) } if (e.fn) e.fn.params.forEach((p, i) => { if (p.mode !== 'in') { let q = e.a[i]; while (q.k !== 'name') q = q.a; moved.add(q.d) } }) })
    const seen = (e, to) => {
      if (!e) return e; if (e.k === 'name' && stands.has(e.d)) return copyOf(stands.get(e.d)); if (e.k === 'set') { e.a = place(e.a); e.b = seen(e.b); return e } if (e.k === 'inc') return e
      if (e.k === 'call') e.a = e.a.map((a, i) => e.fn && e.fn.params[i].mode !== 'in' ? place(a) : seen(a)); else for (const k of ['a', 'b', 'c', 'i']) if (e[k] && typeof e[k] === 'object') e[k] = seen(e[k])
      return e
    }, place = e => { if (e.k === 'at') { e.a = place(e.a); e.i = seen(e.i) } if (e.k === 'dot') e.a = place(e.a); return e }
    // From the outside to the inside: the largest piece that is the same for the whole picture gets a name.
    const lift = e => {
      if (!e || e.k === 'lit' || e.k === 'name') return e; if (fits(e.t) && fixed(e) && work(e)) return name(e)
      if (e.k === 'set') { if (e.a.k === 'at') e.a.i = lift(e.a.i); e.b = lift(e.b); return e } if (e.k === 'inc') return e
      if (e.k === 'call') e.a = e.a.map((a, i) => e.fn && e.fn.params[i].mode !== 'in' ? a : lift(a)); else for (const k of ['a', 'b', 'c', 'i']) if (e[k] && typeof e[k] === 'object') e[k] = lift(e[k])
      return e
    }, both = e => lift(seen(e))
    const go = list => (list ?? []).flatMap(s => {
      switch (s.k) {
        case 'var': { const keep = []; for (const v of s.list) { v.value = seen(v.value); if (v.value && !moved.has(v.d) && !v.d.many && fits(v.d.t) && fixed(v.value)) { stands.set(v.d, v.value.t === v.d.t && !work(v.value) ? v.value : name(v.value)); continue } v.value = lift(v.value); keep.push(v) } return keep.length ? [{ ...s, list: keep }] : [] }
        case 'do': case 'return': s.e = both(s.e); return [s]
        case 'block': s.body = go(s.body); return [s]
        case 'if': s.c = both(s.c); s.a = go(s.a); s.b = go(s.b); return [s]
        case 'for': if (s.init) s.init = go([s.init])[0] ?? null; s.c = both(s.c); s.step = both(s.step); s.body = go(s.body); return [s]
        default: return [s]
      }
    })
    fn.body = go(fn.body)
  }
  const values = once.length ? inScript({ items: items.filter(i => i.k !== 'out' && !(i.k === 'fn' && i.n === 'main') && !(i.k === 'fn' && !clear(i)) && !(i.k === 'global' && !i.list[0].d.fixed)), structs: tree.structs }, once) : null
  // values: the numbers of a picture by their names, as short as the card has them. Returns the new uniforms.
  const short = V => Object.fromEntries(Object.entries(V).map(([k, v]) => [k, Array.isArray(v) ? v.map(f32) : typeof v === 'number' ? f32(v) : v]))
  return { once, work: V => { if (!values) return {}; const all = values(short(V)).values(); return Object.fromEntries(once.map((o, i) => [o.n, all[i]])) } }
}
// #endregion
// A smaller program that does the same, for everything that given says. Every round finds something that the last one has made possible.
export function shrunk(text, given = {}, { once = false } = {}) {
  const tree = treeOf(text); let before = ''
  for (let n = 0; n < 8; n++) {
    study(tree, given); less(tree); dropped(tree)
    const now = textOf(tree); if (now === before) break; before = now
    for (const f of tree.items) if (f.k === 'fn') { delete f.seen; each(f.body, e => { delete e.is; delete e.seen; delete e.acts; delete e.again }) }
  }
  if (!once) return { tree, text: before, once: [], work: () => ({}) }
  const more = lifted(tree); dropped(tree); return { tree, text: textOf(tree), ...more }
}

// ---------------------------------------------------------------- the same program in JavaScript

// #region inScript
// A tree can be written down as JavaScript as well. It is slow, but it has nothing in common with a card or its translator. So the tests can ask three machines the same thing. And here is worked out what is the same for a whole picture.
// Numbers are kept as short as on the card (Math.fround). A vector is a list, and whoever changes a part of it gets a new list. What a function changes in its caller comes back behind its result.
const EACH = (f, n) => (...a) => { let many = 0; for (const q of a) if (Array.isArray(q)) many = q.length; return many ? Array.from({ length: many }, (_, i) => f(...a.map(q => Array.isArray(q) ? q[i] : q))) : f(...a) }
const clampTo = (v, a, b) => Math.min(Math.max(v, a), b), rootOf = v => f32(Math.sqrt(v)), dotOf = (a, b) => { if (!Array.isArray(a)) return f32(a * b); let s = f32(a[0] * b[0]); for (let i = 1; i < a.length; i++) s = f32(s + f32(a[i] * b[i])); return s }, minusOf = EACH((a, b) => f32(a - b)), timesOf = EACH((a, b) => f32(a * b))
const floats = Object.fromEntries(Object.entries({
  floor: Math.floor, ceil: Math.ceil, trunc: Math.trunc, abs: Math.abs, sqrt: Math.sqrt, exp: Math.exp, exp2: v => 2 ** v, log: Math.log, log2: Math.log2, sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, inversesqrt: v => 1 / Math.sqrt(v), radians: v => v * Math.PI / 180, degrees: v => v * 180 / Math.PI,
  atan: (y, x) => x === undefined ? Math.atan(y) : Math.atan2(y, x), min: Math.min, max: Math.max, pow: Math.pow, clamp: clampTo, sign: Math.sign, fract: v => v - Math.floor(v), mod: (a, b) => a - f32(b * Math.floor(f32(a / b))), step: (e, v) => v < e ? 0 : 1,
  mix: (a, b, t) => a + f32(f32(b - a) * t), smoothstep: (a, b, v) => { const t = f32(clampTo(f32(f32(v - a) / f32(b - a)), 0, 1)); return f32(t * t) * f32(3 - f32(2 * t)) },
}).map(([k, f]) => [k, EACH((...a) => f32(f(...a)))]))
const HELP = {
  ...floats, dot: dotOf, length: a => rootOf(dotOf(a, a)), distance: (a, b) => { const d = minusOf(a, b); return rootOf(dotOf(d, d)) }, normalize: a => timesOf(a, f32(1 / rootOf(dotOf(a, a)))), cross: (a, b) => [[1, 2], [2, 0], [0, 1]].map(([i, j]) => f32(f32(a[i] * b[j]) - f32(a[j] * b[i]))), reflect: (v, n) => { const d = f32(2 * dotOf(n, v)); return minusOf(v, timesOf(n, d)) },
  texelFetch: (m, p) => { m.reads = (m.reads | 0) + 1; const at = 4 * (p[1] * m.wide + p[0]); return [m.data[at], m.data[at + 1], m.data[at + 2], m.data[at + 3]] }, textureSize: m => [m.wide, m.data.length / 4 / m.wide],
  '+': EACH((a, b) => f32(a + b)), '-': minusOf, '*': timesOf, '/': EACH((a, b) => f32(a / b)), neg: EACH(a => -a), turn: (m, v) => v.map((_, i) => v.reduce((s, q, j) => f32(s + f32(m[j * v.length + i] * q)), 0)),
  i: { '+': (a, b) => a + b | 0, '-': (a, b) => a - b | 0, '*': Math.imul, '/': (a, b) => a / b | 0, '%': (a, b) => a % b | 0, '<<': (a, b) => a << b, '>>': (a, b) => a >> b, '&': (a, b) => a & b, '|': (a, b) => a | b, '^': (a, b) => a ^ b },
  u: { '+': (a, b) => a + b >>> 0, '-': (a, b) => a - b >>> 0, '*': (a, b) => Math.imul(a, b) >>> 0, '/': (a, b) => a / b >>> 0, '%': (a, b) => a % b >>> 0, '<<': (a, b) => a << b >>> 0, '>>': (a, b) => a >>> b, '&': (a, b) => (a & b) >>> 0, '|': (a, b) => (a | b) >>> 0, '^': (a, b) => (a ^ b) >>> 0 },
  make: (t, n, ...a) => { const all = a.flat().map(v => t === 'float' ? f32(+v) : t === 'uint' ? (v < 0 ? Math.trunc(v) : Math.floor(v)) >>> 0 : Math.trunc(+v) | 0); return n === 1 ? all[0] : all.length === 1 ? Array(n).fill(all[0]) : all.slice(0, n) }, pick: (a, ...i) => i.map(k => a[k]), put: (a, i, v) => { const q = [...a]; i.forEach((k, n) => { q[k] = Array.isArray(v) ? v[n] : v }); return q },
}
const nothing = (t, structs) => structs.has(t) ? `{${structs.get(t).map(f => `${f.n}:${nothing(f.t, structs)}`).join(',')}}` : WIDE[t] > 1 ? `Array(${WIDE[t]}).fill(0)` : t === 'bool' ? 'false' : '0'
export function inScript({ items, structs }, extra = []) {
  let count = 0, temps = null; const names = new Map(), nameOf = d => names.get(d) ?? names.set(d, `${d.n}_${count++}`).get(d), temp = () => { const n = `t_${count++}`; temps.push(n); return n }, outs = fn => fn.params.filter(p => p.mode !== 'in'), form = t => WIDE[t] === 1 ? { int: 'i', uint: 'u' }[t] : null
  const math = (o, t, a, b) => { const k = form(t); return k ? `H.${k}[${JSON.stringify(o)}](${a},${b})` : t === 'float' ? `f(${a}${o}${b})` : `H[${JSON.stringify(o)}](${a},${b})` }
  const put = (to, v) => to.k === 'name' ? `${nameOf(to.d)}=${structs.has(to.t) ? `{...${v}}` : v}` : to.k === 'at' ? `${say(to.a)}[${say(to.i)}]=${v}` : to.field ? `${say(to.a)}.${to.f}=${v}` : put(to.a, `H.put(${say(to.a)},[${to.swizzle}],${v})`)
  const say = e => {
    switch (e.k) {
      case 'lit': return typeof e.v === 'number' && (e.v < 0 || Object.is(e.v, -0)) ? `(${Object.is(e.v, -0) ? '-0' : e.v})` : String(e.v)
      case 'name': return nameOf(e.d)
      case 'un': return e.o === '!' ? `!${say(e.a)}` : e.o === '-' ? form(e.t) ? math('-', e.t, '0', say(e.a)) : e.t === 'float' ? `(-${say(e.a)})` : `H.neg(${say(e.a)})` : e.o === '~' ? `(~${say(e.a)}${e.t === 'uint' ? '>>>0' : ''})` : say(e.a)
      case 'bin': return e.o === '&&' || e.o === '||' ? `(${say(e.a)}${e.o}${say(e.b)})` : e.t === 'bool' ? `(${say(e.a)}${{ '==': '===', '!=': '!==' }[e.o] ?? e.o}${say(e.b)})` : e.a.t.startsWith('mat') && !e.b.t.startsWith('mat') && WIDE[e.b.t] > 1 ? `H.turn(${say(e.a)},${say(e.b)})` : math(e.o, e.t, say(e.a), say(e.b))
      case 'cond': return `(${say(e.c)}?${say(e.a)}:${say(e.b)})`
      case 'dot': return e.field ? `${say(e.a)}.${e.f}` : e.swizzle.length === 1 ? `${say(e.a)}[${e.swizzle[0]}]` : `H.pick(${say(e.a)},${e.swizzle})`
      case 'at': return `${say(e.a)}[${say(e.i)}]`
      case 'set': { const v = e.o === '=' ? say(e.b) : math(e.o.slice(0, -1), e.t, say(e.a), say(e.b)), t = temp(), wide = WIDE[e.t] > 1 && WIDE[e.b.t] === 1 && e.o === '=' ? `Array(${WIDE[e.t]}).fill(${v})` : v; return `(${t}=${wide},${put(e.a, t)},${t})` }
      case 'inc': { const t = temp(); return `(${t}=${say(e.a)},${put(e.a, math(e.o[0], e.t, t, '1'))},${e.post ? t : say(e.a)})` }
      case 'call': {
        if (e.make) return e.t.startsWith('mat') ? `H.make('float',${WIDE[e.t]},${e.a.map(say)})` : e.t === 'bool' ? `!!${say(e.a[0])}` : `H.make('${baseOf(e.t)}',${WIDE[e.t]},${e.a.map(say)})`
        if (!e.fn) return WIDE[e.t] === 1 && e.t !== 'float' && ['min', 'max', 'abs', 'clamp'].includes(e.f) ? `H.${e.f}(${e.a.map(say)})` : `H.${e.f}(${e.a.map(say)})`
        const given = e.a.map((a, i) => e.fn.params[i].mode === 'out' ? null : say(a)).filter(a => a !== null), back = e.a.filter((_, i) => e.fn.params[i].mode !== 'in'); if (!back.length) return `${nameOf(e.fn)}(${given})`
        const t = temp(); return `(${t}=${nameOf(e.fn)}(${given}),${back.map((a, i) => put(a, `${t}[${i + 1}]`))},${t}[0])`
      }
    }
  }
  const go = (list, fn) => list.map(s => {
    switch (s.k) {
      case 'var': return `let ${s.list.map(({ d, value }) => { const v = value && say(value); return `${nameOf(d)}=${d.many ? `Array(${d.many}).fill(0)` : !value ? nothing(d.t, structs) : structs.has(d.t) ? `{...${v}}` : WIDE[d.t] > 1 && WIDE[value.t] === 1 ? `Array(${WIDE[d.t]}).fill(${v})` : v}` })};`
      case 'do': return `${say(s.e)};`
      case 'return': return outs(fn).length ? `return [${s.e ? say(s.e) : 0},${outs(fn).map(p => nameOf(p.d))}];` : `return ${s.e ? say(s.e) : ''};`
      case 'break': case 'continue': return `${s.k};`
      case 'block': return `{${go(s.body, fn)}}`
      case 'if': return `if(${say(s.c)}){${go(s.a, fn)}}${s.b?.length ? `else{${go(s.b, fn)}}` : ''}`
      case 'for': return `for(${s.init ? go([s.init], fn).slice(0, -1) : ''};${s.c ? say(s.c) : ''};${s.step ? say(s.step) : ''}){${go(s.body, fn)}}`
      default: return ''
    }
  }).join('\n')
  const out = []; let main = null
  for (const i of items) if (i.k === 'uniform') out.push(`const ${nameOf(i.d)}=V.${i.d.n};`); else if (i.k === 'out' || i.k === 'global') for (const v of i.list ?? [{ d: i.d }]) { temps = []; const text = `let ${nameOf(v.d)}=${v.value ? say(v.value) : nothing(v.d.t, structs)};`; out.push(text) }
  for (const fn of inOrder(items.filter(i => i.k === 'fn'))) { temps = []; const body = go(fn.body, fn), first = fn.params.filter(p => p.mode === 'out').map(p => `let ${nameOf(p.d)}=${nothing(p.d.t, structs)};`), own = fn.params.filter(p => p.mode !== 'out' && structs.has(p.d.t)).map(p => `${nameOf(p.d)}={...${nameOf(p.d)}};`); out.push(`function ${nameOf(fn)}(${fn.params.filter(p => p.mode !== 'out').map(p => nameOf(p.d))}){${temps.length ? `let ${temps};` : ''}${first.join('')}${own.join('')}\n${body}\n${outs(fn).length ? `return [0,${outs(fn).map(p => nameOf(p.d))}];` : ''}}`); if (fn.n === 'main') main = fn }
  temps = []; const more = extra.map(({ d, e }) => { const v = say(e); return `const ${nameOf(d)}=${v};` }), pixel = names.get([...names.keys()].find(d => d.n === 'gl_FragCoord'))
  const number = items.find(i => i.k === 'uniform' && i.d.n === 'number')?.d, text = out.join('\n').replace(number ? `const ${nameOf(number)}=` : '\u0000', number ? `let ${nameOf(number)}=` : '')
  const made = `'use strict';${pixel ? `let ${pixel}=[0,0,0,1];` : ''}\n${text}\n${temps.length ? `let ${temps};` : ''}return {values(){${more.join('\n')}\nreturn [${extra.map(({ d }) => nameOf(d))}]}${main ? `,draw(x,y,n){${pixel ? `${pixel}=[x+.5,y+.5,0,1];` : ''}${number ? `${nameOf(number)}=n;` : ''}${nameOf(main)}();return [${items.filter(i => i.k === 'out').map(i => `...${nameOf(i.d)}`)}]}` : ''}}`
  return V => new Function('H', 'f', 'V', made)(HELP, Math.fround, V)
}
// #endregion
