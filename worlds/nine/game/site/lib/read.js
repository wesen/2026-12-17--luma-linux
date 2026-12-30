// Reading JavaScript. A lambda can be asked for its text, and this file turns the text into a tree: what is added to what,
// what is asked, and what happens in which order. It knows the part of the language that computes with numbers.
// Nothing is run here. kernel.js walks through the tree and makes a program of it.
import { fail } from './core.js'

// ---------------------------------------------------------------- words

// #region words
// Cut the text into words: numbers, names, texts and signs. Every word knows its place, so that an error can point at it.
const WORD = /(?:\s|\/\/[^\n]*|\/\*[^]*?\*\/)*(?:(\d[\d_]*\.?\d*(?:e[-+]?\d+)?|\.\d+(?:e[-+]?\d+)?)|([A-Za-z_$][\w$]*)|('[^'\n]*'|"[^"\n]*"|`[^`]*`)|(=>|\*\*=|\.\.\.|===|!==|<=|>=|==|!=|&&|\|\||\?\?=|\?\.(?!\d)|\?\?|\+\+|--|\+=|-=|\*=|\/=|\*\*|[-+*/%<>=!?:;,.()[\]{}]))/gy
export function words(text) {
  const list = []
  WORD.lastIndex = 0
  for (let at = 0, m; (m = WORD.exec(text)); at = WORD.lastIndex) {
    const word = m[1] ?? m[2] ?? m[3] ?? m[4]
    list.push({ kind: m[1] ? 'number' : m[2] ? 'name' : m[3] ? 'text' : 'sign', word, from: WORD.lastIndex - word.length, to: WORD.lastIndex })
    WORD.lastIndex = WORD.lastIndex                          // the next word begins where this one ended
    if (WORD.lastIndex === at) break
  }
  const end = list.at(-1)?.to ?? 0, rest = text.slice(end).replace(/\s|\/\/[^\n]*|\/\*[^]*?\*\//g, '')
  if (rest) fail('E310', `a kernel cannot read '${rest[0]}'`, `It stands in: ${text.slice(end, end + 30).trim()}`)
  list.push({ kind: 'end', word: 'the end', from: text.length, to: text.length })
  return list
}
// #endregion

// ---------------------------------------------------------------- the tree

// #region binding
// How strongly a sign holds together what stands beside it. In 1 + 2 * 3, the 2 belongs to the *, because 8 is more than 7.
const HOLD = { '||': 3, '??': 3, '&&': 4, '===': 5, '!==': 5, '==': 5, '!=': 5, '<': 6, '>': 6, '<=': 6, '>=': 6, '+': 7, '-': 7, '*': 8, '/': 8, '%': 8, '**': 9 }
// #endregion
const SAME = { '==': '===', '!=': '!==' }, WHOLE = new Set(['while', 'do', 'switch', 'try', 'throw', 'class', 'new', 'function', 'async', 'await', 'yield', 'this', 'delete', 'typeof', 'in', 'instanceof', 'break', 'var'])

// The text of a lambda as a tree. A box of the tree says what it is (is), what it is made of, and where it stands in the text (from, to).
export function read(text) {
  const all = words(text); let at = 0
  const now = () => all[at], is = word => now().word === word && now().kind !== 'text', next = () => all[at++]
  const no = (w, what, hint) => fail('E311', what, hint ?? `Near: ${text.slice(Math.max(0, w.from - 12), w.to + 18).replace(/\s+/g, ' ').trim()}`)
  const take = word => is(word) ? next() : no(now(), `a kernel expected '${word}' and found '${now().word}'`)
  const maybe = word => is(word) && next()
  const box = (what, from, more) => ({ is: what, from: from.from, to: all[at - 1].to, ...more })

  // #region tree
  // Read one value. weak says how strongly the sign before it holds: a sign that holds less than that is left for the caller.
  function value(weak = 0) {
    const begin = now()
    let left = single()
    for (;;) {
      const sign = now().word, hold = now().kind === 'sign' ? HOLD[sign] : undefined
      if (hold > weak) { next(); left = box('two', begin, { sign: SAME[sign] ?? sign, a: left, b: value(sign === '**' ? hold - 1 : hold) }); continue }
      if (!weak && now().kind === 'sign' && ['=', '??=', '+=', '-=', '*=', '/='].includes(sign) && (left.is === 'part' || left.is === 'which' || left.is === 'name' && all[at - 2]?.word !== 'let' && all[at - 2]?.word !== 'const')) { next(); return box('assign', begin, { set: box('set', begin, { into: left, sign: sign.slice(0, -1), value: value() }) }) }
      if (weak < 2 && is('?')) { next(); const yes = value(); take(':'); left = box('choice', begin, { test: left, yes, no: value(1) }); continue }
      return left
    }
  }
  // #endregion
  function single() {
    const w = now()
    if (isLambda()) return lambda()
    if (w.kind === 'number') { next(); return after(box('number', w, { value: +w.word.replace(/_/g, '') })) }
    if (w.kind === 'text') { next(); return after(box('text', w, { value: w.word.slice(1, -1) })) }
    if (w.kind === 'name') { if (WHOLE.has(w.word)) no(w, `a kernel cannot do '${w.word}'`, w.word === 'while' || w.word === 'do' || w.word === 'break' ? 'It has to know before it runs how often a loop goes round. Write for (let k = 0; k < 8; k++).' : 'It computes with numbers, and knows let, const, if, for, return, lambdas and lists.'); next(); return after(w.word === 'true' || w.word === 'false' ? box('truth', w, { value: w.word === 'true' }) : box('name', w, { name: w.word })) }
    if (is('-') || is('+') || is('!')) { next(); return box('one', w, { sign: w.word, a: value(9) }) }
    if (maybe('(')) { const inside = value(); take(')'); return after({ ...inside, from: w.from, to: all[at - 1].to, closed: true }) }
    if (is('[')) return after(list())
    if (is('{')) return after(record())
    no(w, `a kernel does not expect '${w.word}' here`)
  }
  // What may follow a value: .name, [number] and (…).
  function after(left) {
    const begin = left
    for (;;) {
      const perhaps = is('?.'); if (maybe('.') || maybe('?.')) { const name = next(); if (name.kind !== 'name') no(name, `a name has to follow the dot, not '${name.word}'`); left = box('part', begin, { of: left, name: name.word, perhaps }) }
      else if (maybe('[')) { const which = value(); take(']'); left = box('which', begin, { of: left, which }) }
      else if (is('(')) left = box('call', begin, { what: left, given: given('(', ')') })
      else return left
    }
  }
  function given(open, close) { const list = []; take(open); while (!is(close)) { const w = now(); list.push(maybe('...') ? box('rest', w, { of: value() }) : value()); if (!is(close)) take(',') } take(close); return list }
  function list() { const w = now(), of = given('[', ']'); return box('list', w, { of }) }
  function record() {
    const w = take('{'), of = {}
    while (!is('}')) { const name = next(); if (name.word === '...') of['...' + at] = box('rest', name, { of: value() }); else { if (name.kind === 'end' || name.kind === 'sign') no(name, `a kernel cannot read '${name.word}' in an object`); of[name.kind === 'text' ? name.word.slice(1, -1) : name.word] = maybe(':') ? value() : box('name', name, { name: name.word }) } if (!is('}')) take(',') }
    take('}'); return box('record', w, { of })
  }

  // Is this the beginning of a lambda? Look for the arrow behind the closing bracket.
  function isLambda() {
    if (now().kind === 'name' && all[at + 1]?.word === '=>') return true
    if (!is('(')) return false
    for (let k = at, deep = 0; k < all.length; k++) { if (all[k].kind !== 'sign') continue; if ('([{'.includes(all[k].word)) deep++; if (')]}'.includes(all[k].word) && !--deep) return all[k + 1].word === '=>' }
    return false
  }
  function lambda() {
    const w = now(), takes = []
    if (w.kind === 'name') { next(); takes.push(box('name', w, { name: w.word })) }
    else { take('('); while (!is(')')) { takes.push(target()); if (!is(')')) take(',') } take(')') }
    take('=>')
    return box('lambda', w, { takes, body: is('{') ? block() : value() }) }
  // The left side of let, or what a lambda takes: a name, { at, noise }, { at: { x, z } }, [a, b], each with a value for what is missing.
  function target() {
    const w = now(); let to
    if (maybe('{')) { const of = []; while (!is('}')) { const name = next(); if (name.kind !== 'name') no(name, `a name was expected, not '${name.word}'`); const plain = box('name', name, { name: name.word }); let into = plain; if (maybe(':')) into = target(); else if (maybe('=')) into = box('usual', name, { into: plain, value: value() }); of.push([name.word, into]); if (!is('}')) take(',') } take('}'); to = box('takeapart', w, { of }) }
    else if (maybe('[')) { const of = []; while (!is(']')) { of.push(is(',') ? null : target()); if (!is(']')) take(',') } take(']'); to = box('takelist', w, { of }) }
    else { if (w.kind !== 'name' || WHOLE.has(w.word)) no(w, `a name was expected, not '${w.word}'`); next(); to = box('name', w, { name: w.word }) }
    return maybe('=') ? box('usual', w, { into: to, value: value() }) : to
  }

  // ---------------------------------------------------------------- what is done one after another
  function block() { const w = take('{'), of = []; while (!is('}')) { const s = order(); if (s) of.push(s) } take('}'); return box('block', w, { of }) }
  function order() {
    const w = now()
    if (maybe(';')) return null
    if (is('{')) return block()
    if (w.kind === 'name' && (w.word === 'let' || w.word === 'const')) { next(); const of = []; do { const into = target(); of.push(into.is === 'usual' ? { into: into.into, value: into.value } : { into, value: null }) } while (maybe(',')); maybe(';'); return box('let', w, { of, fixed: w.word === 'const' }) }
    if (w.kind === 'name' && w.word === 'return') { next(); const v = is(';') || is('}') || text.slice(w.to, now().from).includes('\n') ? null : value(); maybe(';'); return box('return', w, { value: v }) }
    if (w.kind === 'name' && w.word === 'if') { next(); take('('); const test = value(); take(')'); const yes = order(); maybe(';'); let other = null; if (now().word === 'else') { next(); other = order() } return box('if', w, { test, yes, no: other }) }
    if (w.kind === 'name' && w.word === 'for') {
      next(); take('('); const fixed = now().word === 'const'
      if (fixed || now().word === 'let') { next(); const into = target(); if (now().word === 'of' || now().word === 'in') { const keys = next().word === 'in', of = value(); take(')'); return box('each', w, { into, of, keys, body: order() }) }
        const of = into.is === 'usual' ? [{ into: into.into, value: into.value }] : no(now(), 'a loop needs a number to begin with', 'For example for (let k = 0; k < 8; k++).'); while (maybe(',')) { const more = target(); of.push({ into: more.into, value: more.value }) }
        take(';'); const test = value(); take(';'); const steps = []; while (!is(')')) { steps.push(change()); if (!is(')')) take(',') } take(')'); return box('for', w, { first: of, test, steps, body: order() }) }
      no(now(), `a loop begins with let or const, not with '${now().word}'`, 'For example for (let k = 0; k < 8; k++), or for (const [x, y] of list).')
    }
    if (w.kind === 'name' && w.word === 'continue') { next(); maybe(';'); return box('again', w, {}) }
    if (w.kind === 'name' && (w.word === 'else')) no(w, 'this else has no if')
    const c = change(); maybe(';'); return c
  }
  // a = …, a += …, a++
  function change() {
    const w = now()
    if (is('++') || is('--')) { const sign = next().word[0], into = value(9); return box('set', w, { into, sign, value: { is: 'number', value: 1, from: w.from, to: w.to } }) }
    const left = is('[') ? target() : value(), s = now().word; if (left.is === 'assign') return left.set
    if (s === '++' || s === '--') { next(); return box('set', w, { into: left, sign: s[0], value: { is: 'number', value: 1, from: w.from, to: w.to } }) }
    if (['=', '+=', '-=', '*=', '/=', '**=', '??='].includes(s) && now().kind === 'sign') { next(); return box('set', w, { into: left, sign: s.slice(0, -1), value: value() }) }
    return box('do', w, { value: left })
  }

  if (!isLambda()) no(now(), `a kernel is made from a lambda, and this begins with '${now().word}'`, 'For example kernel(({ at }) => 2 - Math.hypot(at.x, at.y, at.z)).')
  const tree = lambda(); maybe(';')
  if (now().kind !== 'end') no(now(), `the lambda has ended, and '${now().word}' follows`)
  return tree
}

// The tree as lines, for a person: what a box is, and below it, further to the right, what it is made of.
const NAMES = { two: t => t.sign, one: t => t.sign, number: t => String(t.value), text: t => `'${t.value}'`, truth: t => String(t.value), name: t => t.name, part: t => '.' + t.name, which: () => '[ ]', call: () => '( )', choice: () => '? :', lambda: () => '=>', list: () => 'list', record: () => 'object', rest: () => '...', block: () => '{ }', let: t => t.fixed ? 'const' : 'let', return: () => 'return', if: () => 'if', for: () => 'for', each: () => 'for of', set: t => t.sign + '=', do: () => 'do', takeapart: () => '{ }', takelist: () => '[ ]', usual: () => '=' }
export const nameOf = t => NAMES[t.is]?.(t) ?? t.is
export const kidsOf = t => ({
  two: () => [t.a, t.b], one: () => [t.a], part: () => [t.of], which: () => [t.of, t.which], call: () => [t.what, ...t.given], choice: () => [t.test, t.yes, t.no], lambda: () => [...t.takes, t.body], list: () => t.of, record: () => Object.values(t.of), rest: () => [t.of],
  block: () => t.of, let: () => t.of.flatMap(o => [o.into, o.value]), return: () => [t.value], if: () => [t.test, t.yes, t.no], for: () => [...t.first.flatMap(o => [o.into, o.value]), t.test, ...t.steps, t.body], each: () => [t.into, t.of, t.body], set: () => [t.into, t.value], do: () => [t.value], takeapart: () => t.of.map(o => o[1]), takelist: () => t.of, usual: () => [t.into, t.value],
})[t.is]?.().filter(Boolean) ?? []
