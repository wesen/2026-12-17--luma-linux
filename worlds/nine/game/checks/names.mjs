// Does a file use a name that nobody has declared, or declare one twice? After a join of two branches both happen easily. The page may even hide the first one: a browser takes any element with this id for the unknown name.
// node checks/names.mjs [file.js …]          All files of the library and all plays take two seconds.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { parseAst } from 'rollup/parseAst'

// What a page, a worker and the sound have without an import. Whoever needs another one adds it here.
const GIVEN = new Set(`undefined NaN Infinity globalThis window self document location history navigator screen console performance event onmessage process
  Object Function String Number Boolean Symbol Array Map Set WeakMap WeakSet WeakRef FinalizationRegistry Promise Proxy Reflect JSON Math Date RegExp Intl WebAssembly Atomics BigInt
  Error TypeError RangeError SyntaxError ReferenceError parseInt parseFloat isNaN isFinite encodeURIComponent decodeURIComponent encodeURI decodeURI btoa atob structuredClone queueMicrotask
  ArrayBuffer SharedArrayBuffer DataView Float32Array Float64Array Int8Array Uint8Array Uint8ClampedArray Int16Array Uint16Array Int32Array Uint32Array BigInt64Array BigUint64Array
  setTimeout clearTimeout setInterval clearInterval requestAnimationFrame cancelAnimationFrame requestIdleCallback cancelIdleCallback addEventListener removeEventListener dispatchEvent postMessage close importScripts
  matchMedia getComputedStyle getSelection scrollTo scrollBy scrollX scrollY innerWidth innerHeight devicePixelRatio open CSS
  Event CustomEvent PointerEvent KeyboardEvent MouseEvent WheelEvent PopStateEvent MessageChannel BroadcastChannel Worker WebSocket RTCPeerConnection IntersectionObserver ResizeObserver MutationObserver PerformanceObserver
  HTMLElement HTMLCanvasElement HTMLImageElement SVGElement Element Node NodeFilter DOMParser XMLSerializer DOMMatrix DOMRect DOMPoint Path2D ImageData ImageBitmap OffscreenCanvas createImageBitmap customElements Image FontFace
  fetch URL URLSearchParams Blob File FileReader TextEncoder TextDecoder CompressionStream DecompressionStream ReadableStream WritableStream TransformStream Response Request Headers AbortController ClipboardItem
  localStorage sessionStorage indexedDB crypto caches isSecureContext visualViewport WebGL2RenderingContext WebGLRenderingContext GPUBufferUsage GPUTextureUsage GPUMapMode
  Audio AudioContext OfflineAudioContext webkitAudioContext AudioWorkletNode AudioWorkletProcessor registerProcessor sampleRate currentTime MediaRecorder MediaStream VideoEncoder VideoFrame AudioEncoder AudioData`.split(/\s+/))

// Every name that a pattern such as { a, b: [c, ...d] } declares.
const namesIn = (p, add) => {
  if (!p) return; if (p.type === 'Identifier') add(p.name); else if (p.type === 'ObjectPattern') p.properties.forEach(q => namesIn(q.type === 'RestElement' ? q.argument : q.value, add)); else if (p.type === 'ArrayPattern') p.elements.forEach(q => namesIn(q, add))
  else if (p.type === 'AssignmentPattern') namesIn(p.left, add); else if (p.type === 'RestElement') namesIn(p.argument, add)
}
const block = up => ({ up, names: new Set() }), knows = (s, name) => { for (; s; s = s.up) if (s.names.has(name)) return true; return false }

// Walks once through a file, with a list of names for every block. What is declared in a block holds for all of it, so the declarations come first.
export function unknownIn(text) {
  const found = new Map(), twice = found.twice = new Map(), use = (n, s) => { if (!knows(s, n.name) && !GIVEN.has(n.name) && !found.has(n.name)) found.set(n.name, text.slice(0, n.start).split('\n').length) }
  const declare = (list, s) => list.forEach(n => {
    const d = n?.type.startsWith('Export') ? n.declaration : n; if (!d) return; const old = d.kind === 'var' || d.type === 'FunctionDeclaration', add = name => { if (!old && s.names.has(name) && !twice.has(name)) twice.set(name, text.slice(0, d.start).split('\n').length); s.names.add(name) }
    if (d.type === 'VariableDeclaration') d.declarations.forEach(q => namesIn(q.id, add)); else if ((d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') && d.id) add(d.id.name); else if (d.type === 'ImportDeclaration') d.specifiers.forEach(q => add(q.local.name))
  })
  // var belongs to the whole function, wherever it stands.
  const olds = (n, s) => { if (!n || typeof n !== 'object' || /Function/.test(n.type ?? '')) return; if (n.type === 'VariableDeclaration' && n.kind === 'var') declare([n], s); for (const k in n) if (typeof n[k] === 'object') olds(n[k], s) }
  const inside = (list, s) => { declare(list, s); list.forEach(n => walk(n, s)) }
  // The defaults and the computed keys of a pattern are used, its names are not.
  const pattern = (p, s) => {
    if (!p) return; if (p.type === 'ObjectPattern') p.properties.forEach(q => { if (q.computed) walk(q.key, s); pattern(q.type === 'RestElement' ? q.argument : q.value, s) }); else if (p.type === 'ArrayPattern') p.elements.forEach(q => pattern(q, s))
    else if (p.type === 'AssignmentPattern') { pattern(p.left, s); walk(p.right, s) } else if (p.type === 'RestElement') pattern(p.argument, s); else if (p.type === 'MemberExpression') walk(p, s)
  }
  const call = (n, up) => {
    const s = block(up); if (n.type === 'FunctionExpression' && n.id) s.names.add(n.id.name); if (n.type !== 'ArrowFunctionExpression') s.names.add('arguments')
    n.params.forEach(p => namesIn(p, name => s.names.add(name))); n.params.forEach(p => pattern(p, s)); if (n.body.type !== 'BlockStatement') return walk(n.body, s); olds(n.body.body, s); inside(n.body.body, s)
  }
  // Two methods of one class with the same name: the second one wins, and nobody says so.
  const members = ({ body: { body: list } }) => { const had = new Set(); for (const m of list) { if (m.computed || !m.key) continue; const name = `${m.static ? 'static ' : ''}${/^[gs]et$/.test(m.kind) ? m.kind + ' ' : ''}${m.key.name ?? m.key.value}`; if (had.has(name) && !twice.has(name)) twice.set(name, text.slice(0, m.start).split('\n').length); had.add(name) } }
  const KINDS = {
    Identifier: use, FunctionDeclaration: call, FunctionExpression: call, ArrowFunctionExpression: call, BlockStatement: (n, s) => inside(n.body, block(s)), StaticBlock: (n, s) => inside(n.body, block(s)),
    ClassDeclaration: (n, up) => { members(n); const s = block(up); if (n.id) s.names.add(n.id.name); walk(n.superClass, up); for (const m of n.body.body) { if (m.type === 'StaticBlock') { walk(m, s); continue } if (m.computed) walk(m.key, s); walk(m.value, s) } }, ClassExpression: (n, s) => KINDS.ClassDeclaration(n, s),
    SwitchStatement: (n, up) => { walk(n.discriminant, up); const s = block(up); n.cases.forEach(c => declare(c.consequent, s)); n.cases.forEach(c => { walk(c.test, s); walk(c.consequent, s) }) },
    ForStatement: (n, up) => { const s = block(up); if (n.init) declare([n.init], s); for (const q of [n.init, n.test, n.update, n.body]) walk(q, s) }, ForOfStatement: (n, up) => { const s = block(up); declare([n.left], s); for (const q of [n.left, n.right, n.body]) walk(q, s) }, ForInStatement: (n, s) => KINDS.ForOfStatement(n, s),
    CatchClause: (n, up) => { const s = block(up); namesIn(n.param, name => s.names.add(name)); walk(n.body, s) }, VariableDeclaration: (n, s) => n.declarations.forEach(d => { pattern(d.id, s); walk(d.init, s) }),
    MemberExpression: (n, s) => { walk(n.object, s); if (n.computed) walk(n.property, s) }, Property: (n, s) => { if (n.computed) walk(n.key, s); walk(n.value, s) }, LabeledStatement: (n, s) => walk(n.body, s),
    ExportNamedDeclaration: (n, s) => { walk(n.declaration, s); if (!n.source) n.specifiers.forEach(q => use(q.local, s)) }, ExportDefaultDeclaration: (n, s) => walk(n.declaration, s), BreakStatement() {}, ContinueStatement() {}, ImportDeclaration() {}, ExportAllDeclaration() {}, MetaProperty() {},
  }
  const walk = (n, s) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(q => walk(q, s)); const by = KINDS[n.type]; if (by) return by(n, s); for (const k in n) if (typeof n[k] === 'object') walk(n[k], s) }
  const top = block(null), { body } = parseAst(text); olds(body, top); inside(body, top); return found
}

// First whether the check itself sees what it has to see.
assert.deepEqual([...unknownIn('import { a } from "a"; const f = ({ b, c: [d = e] }, ...g) => { h(a, b, d, g.i); for (const j of g) j(k); { var l } return l }').keys()], ['e', 'h', 'k'])
assert.deepEqual([...unknownIn('class A { b = C; static { D() } get e() { return A } } switch (1) { case 2: { let f } default: f }; try {} catch ({ g }) { g } label: for (;;) break label; ({ h: 1, i, [j]: 2 })').keys()], ['C', 'D', 'f', 'i', 'j'])
assert.deepEqual([...unknownIn('import { a } from "a"; import { b, a } from "b"; const c = 1; { const c = 2; let d; class d {} } var e; var e').twice.keys()], ['d', 'a'].sort())
assert.deepEqual([...unknownIn('class A { b() {} c() {} static b() {} get d() { return 1 } set d(v) {} b() {} }').twice.keys()], ['b'])
// A line of code that has slipped into the comment before it, because an edit has lost the end of a line. Nothing else notices that.
const swallowed = text => text.split('\n').flatMap((line, i) => { const c = line.match(/(?:^|[;{}\s])\/\/ (.*)$/)?.[1]; return c && !c.includes('\\n') && !/^\s*\/\//.test(line) && /\bthis\.\w+ = |[;)}] (?:const|let|await|return) \S|\b(?:const|let) \w+ = /.test(c.replace(/`[^`]*`/g, '')) ? [[i + 1, c]] : [] })
const asked = process.argv.slice(2), files = asked.length ? asked : ['site/lib', 'site/plays'].flatMap(d => readdirSync(d).filter(f => f.endsWith('.js')).map(f => `${d}/${f}`)); let bad = 0
for (const f of files) { const found = unknownIn(readFileSync(f, 'utf8')); for (const [name, line] of found) { bad++; console.log(`${f}:${line}: nobody has declared ${name}`) } for (const [name, line] of found.twice) { bad++; console.log(`${f}:${line}: ${name} is declared twice`) } for (const [line, c] of swallowed(readFileSync(f, 'utf8'))) { bad++; console.log(`${f}:${line}: is this code in a comment? ${c.slice(-140)}`) } }
console.log(`${files.length} files, ${bad || 'no'} name${bad === 1 ? '' : 's'} that nobody has declared, or that are declared twice`); process.exit(bad ? 1 : 0)
