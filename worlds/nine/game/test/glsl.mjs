// A checker for GLSL ES 3.00, good enough for our own programs: names, types, calls. It says what the card would refuse, without a browser.
const RESERVED = new Set('attribute varying coherent volatile restrict readonly writeonly resource atomic_uint noperspective patch sample subroutine common partition active asm class union enum typedef template this goto inline noinline public static extern external interface long short double half fixed unsigned superp input output hvec2 hvec3 hvec4 dvec2 dvec3 dvec4 fvec2 fvec3 fvec4 sampler3DRect filter image1D image2D image3D sizeof cast namespace using'.split(' '))
const BASE = { float: ['float', 1], int: ['int', 1], uint: ['uint', 1], bool: ['bool', 1] }; for (const [p, b] of [['', 'float'], ['i', 'int'], ['u', 'uint'], ['b', 'bool']]) for (const n of [2, 3, 4]) BASE[`${p}vec${n}`] = [b, n]
const vec = (b, n) => n === 1 ? b : `${{ float: '', int: 'i', uint: 'u', bool: 'b' }[b]}vec${n}`, MAT = { mat2: 2, mat3: 3, mat4: 4 }, SAMPLERS = { sampler2D: ['float', 2], sampler3D: ['float', 3], usampler2D: ['uint', 2], isampler2D: ['int', 2], samplerCube: ['float', 3], sampler2DArray: ['float', 3] }
const isType = t => t in BASE || t in MAT || t in SAMPLERS || t === 'void'

export function preprocess(src) {
  const lines = src.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).split('\n'), macros = new Map(), out = []
  lines.forEach((line, i) => {
    const l = line.replace(/\/\/.*$/, ''), d = l.match(/^\s*#\s*(\w+)\s*(.*)$/)
    if (d) { const [, word, rest] = d; if (word === 'define') { const m = rest.match(/^(\w+)(\(([^)]*)\))?\s*(.*)$/); macros.set(m[1], { args: m[2] ? m[3].split(',').map(s => s.trim()).filter(Boolean) : null, body: tokens(m[4], i + 1) }) } else if (word === 'undef') macros.delete(rest.trim()); return }
    const expand = (list, depth = 0, hide = new Set()) => { const res = []; for (let k = 0; k < list.length; k++) { const t = list[k], m = t.k === 'id' && !hide.has(t.v) && macros.get(t.v); if (!m || depth > 20) { res.push(t); continue } if (m.args) { if (list[k + 1]?.v !== '(') { res.push(t); continue } let lvl = 0, j = k + 1; const args = [[]]; for (; j < list.length; j++) { const v = list[j].v; if (v === '(') { if (lvl++) args.at(-1).push(list[j]) } else if (v === ')') { if (!--lvl) break; args.at(-1).push(list[j]) } else if (v === ',' && lvl === 1) args.push([]); else args.at(-1).push(list[j]) } k = j; const map = new Map(m.args.map((a, q) => [a, args[q] ?? []])); res.push(...expand(m.body.flatMap(b => map.has(b.v) ? map.get(b.v) : [b]).map(b => ({ ...b, line: t.line })), depth + 1, new Set([...hide, t.v]))) } else res.push(...expand(m.body.map(b => ({ ...b, line: t.line })), depth + 1, new Set([...hide, t.v]))) } return res }
    out.push(...expand(tokens(l, i + 1)))
  })
  return out
}
function tokens(text, line) {
  const re = /\s+|([A-Za-z_]\w*)|(0[xX][0-9a-fA-F]+[uU]?|(?:\d+\.\d*|\.\d+)(?:[eE][+-]?\d+)?[fF]?|\d+[eE][+-]?\d+[fF]?|\d+[uU]?)|(<<=|>>=|\+\+|--|<<|>>|<=|>=|==|!=|&&|\|\||\^\^|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|[-+*\/%<>=!&|^~?:;,.(){}\[\]])|(.)/gy, out = []; let m
  while (re.lastIndex < text.length && (m = re.exec(text))) { const col = m.index; if (m[1]) out.push({ k: 'id', v: m[1], line, col }); else if (m[2]) out.push({ k: 'num', v: m[2], line, col, t: /^0[xX]|^\d+[uU]?$/.test(m[2]) ? /[uU]$/.test(m[2]) ? 'uint' : 'int' : 'float' }); else if (m[3]) out.push({ k: 'op', v: m[3], line, col }); else if (m[4]) out.push({ k: 'bad', v: m[4], line, col }) }
  return out
}

const G = 'sin cos tan asin acos sinh cosh tanh exp log exp2 log2 sqrt inversesqrt floor ceil trunc round roundEven fract radians degrees normalize dFdx dFdy fwidth'.split(' ')
function builtin(name, a) {
  const b = a.map(t => BASE[t]), f = i => b[i]?.[0] === 'float', n = i => b[i]?.[1]
  if (G.includes(name)) return a.length === 1 && f(0) ? a[0] : null
  if (name === 'atan') return a.length === 1 && f(0) ? a[0] : a.length === 2 && f(0) && a[0] === a[1] ? a[0] : null
  if (name === 'pow' || name === 'reflect') return a.length === 2 && f(0) && a[0] === a[1] ? a[0] : null
  if (name === 'abs' || name === 'sign') return a.length === 1 && b[0] && b[0][0] !== 'bool' && b[0][0] !== 'uint' ? a[0] : null
  if (name === 'mod') return a.length === 2 && f(0) && (a[0] === a[1] || a[1] === 'float') ? a[0] : null
  if (name === 'min' || name === 'max') return a.length === 2 && b[0] && b[1] && b[0][0] !== 'bool' && b[0][0] === b[1][0] && (n(0) === n(1) || n(1) === 1) ? a[0] : null
  if (name === 'clamp') return a.length === 3 && b[0] && b[0][0] !== 'bool' && b[1]?.[0] === b[0][0] && a[1] === a[2] && (n(0) === n(1) || n(1) === 1) ? a[0] : null
  if (name === 'mix') return a.length === 3 && f(0) && a[0] === a[1] && (a[2] === a[0] || a[2] === 'float' || b[2]?.[0] === 'bool' && n(2) === n(0)) ? a[0] : null
  if (name === 'step') return a.length === 2 && f(0) && f(1) && (a[0] === a[1] || a[0] === 'float') ? a[1] : null
  if (name === 'smoothstep') return a.length === 3 && f(0) && a[0] === a[1] && f(2) && (a[0] === a[2] || a[0] === 'float') ? a[2] : null
  if (name === 'length') return a.length === 1 && f(0) ? 'float' : null
  if (name === 'distance' || name === 'dot') return a.length === 2 && f(0) && a[0] === a[1] ? 'float' : null
  if (name === 'cross') return a.length === 2 && a[0] === 'vec3' && a[1] === 'vec3' ? 'vec3' : null
  if (name === 'refract') return a.length === 3 && f(0) && a[0] === a[1] && a[2] === 'float' ? a[0] : null
  if (name === 'transpose' || name === 'inverse') return a.length === 1 && a[0] in MAT ? a[0] : null
  if (name === 'determinant') return a.length === 1 && a[0] in MAT ? 'float' : null
  if (['lessThan', 'greaterThan', 'lessThanEqual', 'greaterThanEqual', 'equal', 'notEqual'].includes(name)) return a.length === 2 && b[0] && a[0] === a[1] && n(0) > 1 ? vec('bool', n(0)) : null
  if (name === 'any' || name === 'all') return a.length === 1 && b[0]?.[0] === 'bool' && n(0) > 1 ? 'bool' : null
  if (name === 'not') return a.length === 1 && b[0]?.[0] === 'bool' && n(0) > 1 ? a[0] : null
  const s = SAMPLERS[a[0]]
  if (name === 'texture') return s && a[1] === vec('float', s[1]) && (a.length === 2 || a.length === 3 && a[2] === 'float') ? vec(s[0], 4) : null
  if (name === 'textureLod') return s && a.length === 3 && a[1] === vec('float', s[1]) && a[2] === 'float' ? vec(s[0], 4) : null
  if (name === 'textureGrad') return s && a.length === 4 ? vec(s[0], 4) : null
  if (name === 'texelFetch') return s && a.length === 3 && a[1] === vec('int', s[1]) && a[2] === 'int' ? vec(s[0], 4) : null
  if (name === 'textureSize') return s && a.length === 2 && a[1] === 'int' ? vec('int', s[1]) : null
  if (name === 'floatBitsToInt') return f(0) ? vec('int', n(0)) : null; if (name === 'floatBitsToUint') return f(0) ? vec('uint', n(0)) : null
  if (name === 'intBitsToFloat' || name === 'uintBitsToFloat') return b[0] ? vec('float', n(0)) : null
  return undefined
}

export function check(source, { vertex = false, name = '' } = {}) {
  const pre = vertex ? 'uniform mat4 modelMatrix;uniform mat4 modelViewMatrix;uniform mat4 projectionMatrix;uniform mat4 viewMatrix;uniform mat3 normalMatrix;uniform vec3 cameraPosition;in vec3 position;in vec3 normal;in vec2 uv;' : 'uniform mat4 viewMatrix;uniform vec3 cameraPosition;'
  const T = [...tokens(pre, 0), ...preprocess(source)], errors = [], lines = source.split('\n'); let i = 0, fn = null
  const scopes = [new Map()], funcs = new Map(), structs = new Map(), at = () => T[Math.min(i, T.length - 1)] ?? { line: 0, col: 0, v: 'end' }
  const say = (text, t = at()) => { if (errors.length < 25) { const l = lines[t.line - 1] ?? '', q = l.replace(/\/\/.*$/, ''); errors.push(`${name}:${t.line}: ${text}\n      ${q.slice(Math.max(0, t.col - 70), t.col)}>>>${q.slice(t.col, t.col + 60)}`) } }
  class Stop extends Error {}
  const next = () => T[i++] ?? (() => { throw new Stop('end of the program') })(), peek = (k = 0) => T[i + k]?.v, eat = v => { if (peek() === v) { i++; return true } return false }, need = v => { if (!eat(v)) { say(`'${v}' expected, not '${peek()}'`); throw new Stop() } }
  const find = n => { for (let k = scopes.length - 1; k >= 0; k--) if (scopes[k].has(n)) return scopes[k].get(n) }
  const declare = (n, info, t) => { if (RESERVED.has(n) || n.includes('__')) say(`'${n}' is a reserved word`, t); const top = scopes.at(-1); if (top.has(n)) say(`'${n}' is declared twice`, t); else if (scopes.length === 1 && funcs.has(n)) say(`'${n}' is also a function`, t); top.set(n, info) }
  const typeAt = k => { const v = T[i + k]?.v; return T[i + k]?.k === 'id' && (isType(v) || structs.has(v)) }
  const QUAL = new Set(['const', 'in', 'out', 'inout', 'uniform', 'flat', 'smooth', 'centroid', 'highp', 'mediump', 'lowp', 'invariant', 'layout'])
  const quals = () => { const q = new Set(); while (QUAL.has(peek())) { const v = next().v; q.add(v); if (v === 'layout') { need('('); while (!eat(')')) next() } } return q }
  const array = t => { while (eat('[')) { if (eat(']')) t += '[]'; else { const e = expr(); if (e !== 'int' && e !== 'uint') say(`the length of a list is ${e}`); need(']'); t += '[n]' } } return t }
  const type = () => { const t = next(); if (!(isType(t.v) || structs.has(t.v))) { say(`'${t.v}' is no type`, t); throw new Stop() } return array(t.v) }

  // expressions give their type
  const expr = () => { let t = assign(); while (eat(',')) t = assign(); return t }
  const fits = (a, b) => a === b || a === '?' || b === '?' || a?.endsWith('[n]') && b?.endsWith('[n]') && a.replace(/\[n\]$/, '') === b.replace(/\[n\]$/, '')
  let place = null          // the variable at the root of the last postfix expression
  const assign = () => {
    const t0 = at(), a = ternary(), root = place, op = peek()
    if (['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>='].includes(op)) { const o = next(); if (!root) say('nothing that can be written to', t0); else if (root.fixed) say(`'${root.name}' cannot be written to`, t0); const b = assign(); place = null; if (op === '=') { if (!fits(a, b)) say(`${b} does not fit into ${a}`, o) } else { const r = binary(op.slice(0, -1), a, b, o); if (r && !fits(a, r)) say(`${a} ${op} ${b} gives ${r}`, o) } return a }
    return a
  }
  const ternary = () => { const a = level(0); if (peek() === '?') { const o = next(); if (a !== 'bool' && a !== '?') say(`the question before ? is ${a}`, o); const b = expr(); need(':'); const c = assign(); place = null; if (!fits(b, c)) say(`${b} : ${c} are different types`, o); return b } return a }
  const OPS = [['||'], ['^^'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']]
  const binary = (op, a, b, o) => {
    if (a === '?' || b === '?') return '?'; const p = BASE[a], q = BASE[b], bad = () => { say(`${a} ${op} ${b} is not possible`, o); return '?' }
    if (['||', '^^', '&&'].includes(op)) return a === 'bool' && b === 'bool' ? 'bool' : bad()
    if (op === '==' || op === '!=') return a === b ? 'bool' : bad()
    if (['<', '>', '<=', '>='].includes(op)) return p && q && p[1] === 1 && q[1] === 1 && p[0] === q[0] && p[0] !== 'bool' ? 'bool' : bad()
    if (['|', '^', '&', '%'].includes(op)) return p && q && p[0] === q[0] && (p[0] === 'int' || p[0] === 'uint') && (p[1] === q[1] || q[1] === 1 || p[1] === 1) ? p[1] >= q[1] ? a : b : bad()
    if (op === '<<' || op === '>>') return p && q && ['int', 'uint'].includes(p[0]) && ['int', 'uint'].includes(q[0]) && (p[1] === q[1] || q[1] === 1) ? a : bad()
    if (a in MAT || b in MAT) { if (a in MAT && b in MAT) return a === b ? a : bad(); if (a in MAT) return b === 'float' ? a : b === `vec${MAT[a]}` && op === '*' ? b : bad(); return a === 'float' ? b : a === `vec${MAT[b]}` && op === '*' ? a : bad() }
    if (!p || !q || p[0] !== q[0] || p[0] === 'bool' || !(p[1] === q[1] || p[1] === 1 || q[1] === 1)) return bad(); return p[1] >= q[1] ? a : b
  }
  const level = k => { if (k === OPS.length) return unary(); let a = level(k + 1); while (T[i]?.k === 'op' && OPS[k].includes(peek())) { const o = next(), b = level(k + 1); a = binary(o.v, a, b, o); place = null } return a }
  const unary = () => { const t = at(); if (['+', '-', '!', '~', '++', '--'].includes(t.v)) { next(); const a = unary(); if (t.v === '++' || t.v === '--') { if (!place || place.fixed) say(`${t.v} needs a variable`, t) } else place = null; if (t.v === '!') { if (a !== 'bool' && a !== '?') say(`! before ${a}`, t); return a } if (a !== '?' && !(a in MAT) && (!BASE[a] || BASE[a][0] === 'bool')) say(`${t.v} before ${a}`, t); return a } return postfix() }
  const call = (n, args, t) => {
    if (scopes.slice(1).some(m => m.has(n))) say(`'${n}' is a variable here, and hides the function`, t)
    if (n in BASE || n in MAT) { let many = 0; for (const a of args) { if (a === '?') return n; if (a in MAT) many += MAT[a] ** 2; else if (BASE[a]) many += BASE[a][1]; else { say(`${n}() of ${a}`, t); return n } } const size = n in MAT ? MAT[n] ** 2 : BASE[n][1]; if (!args.length) say(`${n}() without anything`, t); else if (args.length === 1 && (BASE[args[0]]?.[1] === 1 || args[0] in MAT && n in MAT)) return n; else if (many < size || args.length > 1 && many - (BASE[args.at(-1)]?.[1] ?? 0) >= size) say(`${n}(${args}) has ${many} numbers`, t); return n }
    if (structs.has(n)) { const f = [...structs.get(n).values()]; if (f.length !== args.length || f.some((q, k) => !fits(q, args[k]))) say(`${n}(${args}) does not fit ${n}(${f})`, t); return n }
    const list = funcs.get(n); if (list) { const hit = list.find(f => f.args.length === args.length && f.args.every((q, k) => fits(q, args[k]))); if (hit) return hit.type; if (builtin(n, args)) return builtin(n, args); say(`${n}(${args}) does not fit ${list.map(f => `${n}(${f.args})`).join(' or ')}`, t); return list[0].type }
    if (args.includes('?')) return '?'; const r = builtin(n, args); if (r === undefined) { say(`there is no function '${n}'`, t); return '?' } if (r === null) { say(`${n}(${args}) is not possible`, t); return '?' } return r
  }
  const postfix = () => {
    const t = next(); let a, root = null
    if (t.k === 'num') a = t.t; else if (t.v === 'true' || t.v === 'false') a = 'bool'; else if (t.v === '(') { a = expr(); root = place; need(')') }
    else if (t.k === 'id') {
      if ((isType(t.v) || structs.has(t.v)) && (peek() === '(' || peek() === '[')) { let list = null; if (peek() === '[') list = array(t.v); need('('); const args = []; if (!eat(')')) { do args.push(assign()); while (eat(',')); need(')') } if (list) { if (args.some(q => !fits(q, t.v))) say(`a list of ${t.v} with ${args}`, t); a = list.replace(/\[\]/, '[n]') } else a = call(t.v, args, t) }
      else if (peek() === '(') { next(); const args = []; if (!eat(')')) { do args.push(assign()); while (eat(',')); need(')') } a = call(t.v, args, t) }
      else { const v = find(t.v); if (!v) { if (t.v in GLOBAL) { a = GLOBAL[t.v]; root = { name: t.v, fixed: !/^gl_(Position|PointSize|FragDepth)$/.test(t.v) } } else { say(`nobody has declared '${t.v}'`, t); a = '?'; root = { name: t.v } } } else { a = v.type; root = { name: t.v, fixed: v.fixed } } }
    } else { say(`'${t.v}' does not belong here`, t); throw new Stop() }
    for (;;) {
      if (peek() === '[') { const o = next(), k = expr(); need(']'); if (k !== 'int' && k !== 'uint' && k !== '?') say(`the number in [] is ${k}`, o); a = a === '?' ? '?' : /\[n?\]$/.test(a) ? a.replace(/\[n?\]$/, '') : a in MAT ? `vec${MAT[a]}` : BASE[a]?.[1] > 1 ? BASE[a][0] : (say(`${a}[]`, o), '?') }
      else if (peek() === '.') { next(); const f = next(); if (a === '?') continue; if (/\[n?\]$/.test(a) && f.v === 'length') { need('('); need(')'); a = 'int'; continue } if (structs.has(a)) { const q = structs.get(a).get(f.v); if (!q) say(`${a} has no '${f.v}'`, f); a = q ?? '?' } else if (BASE[a] && BASE[a][1] > 1 && /^([xyzw]+|[rgba]+|[stpq]+)$/.test(f.v) && f.v.length <= 4 && [...f.v].every(c => ('xyzw'.indexOf(c) + 1 || 'rgba'.indexOf(c) + 1 || 'stpq'.indexOf(c) + 1) <= BASE[a][1])) { a = vec(BASE[a][0], f.v.length); if (new Set(f.v).size < f.v.length && root) root = { ...root, fixed: true } } else { say(`${a} has no '.${f.v}'`, f); a = '?' } }
      else if (peek() === '++' || peek() === '--') { const o = next(); if (!root || root.fixed) say(`${o.v} needs a variable`, o); root = null }
      else break
    }
    place = root; return a
  }
  // statements
  const declaration = (q, t) => { do { const n = next(); if (n.k !== 'id') { say(`a name expected, not '${n.v}'`, n); throw new Stop() } let own = array(t); if (eat('=')) { const o = at(), e = assign(); if (own.endsWith('[]')) own = own.replace('[]', '[n]'); if (!fits(own, e)) say(`${e} does not fit into ${own} ${n.v}`, o) } declare(n.v, { type: own, fixed: q.has('const') || q.has('uniform') || q.has('in') && scopes.length === 1 }, n) } while (eat(',')); need(';') }
  const statement = () => {
    const v = peek(); if (v === '{') return block(); if (eat(';')) return
    if (v === 'if') { next(); need('('); const o = at(), c = expr(); if (c !== 'bool' && c !== '?') say(`if(${c})`, o); need(')'); inner(); if (eat('else')) inner(); return }
    if (v === 'for') { next(); need('('); scopes.push(new Map()); if (!eat(';')) { if (typeAt(0) && T[i + 1]?.k === 'id') declaration(new Set(), type()); else { expr(); need(';') } } if (!eat(';')) { const o = at(), c = expr(); if (c !== 'bool' && c !== '?') say(`for(; ${c} ;)`, o); need(';') } if (!eat(')')) { expr(); need(')') } inner(); scopes.pop(); return }
    if (v === 'while') { next(); need('('); expr(); need(')'); inner(); return }
    if (v === 'do') { next(); inner(); need('while'); need('('); expr(); need(')'); need(';'); return }
    if (v === 'return') { const o = next(); if (eat(';')) { if (fn !== 'void') say(`return without ${fn}`, o); return } const e = expr(); if (!fits(e, fn)) say(`return gives ${e}, not ${fn}`, o); need(';'); return }
    if (v === 'break' || v === 'continue' || v === 'discard') { next(); need(';'); return }
    if (QUAL.has(v) || typeAt(0) && (T[i + 1]?.k === 'id' || T[i + 1]?.v === '[' && T[i + 3]?.v === ']' && T[i + 4]?.k === 'id')) { const q = quals(); return declaration(q, type()) }
    expr(); need(';')
  }
  const inner = () => { scopes.push(new Map()); statement(); scopes.pop() }, block = () => { need('{'); scopes.push(new Map()); while (peek() !== '}') { if (i >= T.length) { say('a } is missing'); throw new Stop() } statement() } next(); scopes.pop() }
  try {
    while (i < T.length) {
      if (eat(';')) continue; if (peek() === 'precision') { while (next().v !== ';'); continue }
      if (peek() === 'struct') { next(); const n = next().v, f = new Map(); need('{'); while (!eat('}')) { quals(); const t = type(); do { const k = next().v; f.set(k, array(t)) } while (eat(',')); need(';') } structs.set(n, f); need(';'); continue }
      const q = quals(), t = type(); if (eat(';')) continue
      if (T[i + 1]?.v === '(') { const n = next(); next(); const args = [], own = []; if (peek() === 'void' && peek(1) === ')') next(); if (!eat(')')) { do { const k = quals(), a = type(), m = T[i]?.k === 'id' ? next() : null, full = array(a); args.push(full); own.push([m, full, k.has('const')]) } while (eat(',')); need(')') }
        if (RESERVED.has(n.v)) say(`'${n.v}' is a reserved word`, n); if (scopes[0].has(n.v)) say(`'${n.v}' is also a variable`, n); const list = funcs.get(n.v) ?? funcs.set(n.v, []).get(n.v), same = list.find(f => f.args.join() === args.join()); if (peek() === ';') { next(); if (!same) list.push({ args, type: t, body: false }); continue } if (same?.body) say(`the function ${n.v}(${args}) is there twice`, n); if (same) same.body = true; else list.push({ args, type: t, body: true })
        fn = t; scopes.push(new Map()); for (const [m, a, c] of own) if (m) declare(m.v, { type: a, fixed: c }, m); block(); scopes.pop(); fn = null; continue }
      declaration(q, t)
    }
    if (!funcs.has('main')) say('there is no main()')
  } catch (e) { if (!(e instanceof Stop)) errors.push(`${name}: the checker itself: ${e.stack.slice(0, 300)}`) }
  return errors
}
const GLOBAL = { gl_FragCoord: 'vec4', gl_FrontFacing: 'bool', gl_PointCoord: 'vec2', gl_Position: 'vec4', gl_PointSize: 'float', gl_InstanceID: 'int', gl_VertexID: 'int', gl_FragDepth: 'float' }
