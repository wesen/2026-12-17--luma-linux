// What does a path cost on a graphics card? The text of the card is compiled as C++ (test/trace/card.cpp) and run for some pixels of a scene, and every read from the lists is counted. These numbers are the same on every card.
// node test/counts.mjs demo,demo [width] [step] [paths]        step: every so many pixels in each direction
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { load, moment, chase } from './peek.mjs'
import { write, settle, wishesOf, valuesOf } from './trace.mjs'
import { lists, factsOf } from '../site/lib/trace.js'
import { textOf } from '../site/lib/lightbox.js'
const here = path.dirname(new URL(import.meta.url).pathname), work = process.env.TRACE_WORK ?? path.join(os.tmpdir(), 'true-light')
const MAPS = { linesMap: [0, 0], copiesMap: [1, 1], trisMap: [2, 2], cornersMap: [3, 3], lampsMap: [4, 4], doorsMap: [5, 1], sidesMap: [6, 2] }          // which list, and with whom its reads are counted
// From the words of the card to those of C++.
export const inC = text => text.replace(/^\s*precision[^\n]*\n/gm, t => /\n$/.test(t) && !/;[^;]*\S/.test(t.replace(/precision[^;]*;/g, '')) ? '\n' : t).replace(/precision \w+ \w+;/g, '').replace(/#define (INOUT|OUT)\(T\)[^\n]*\n/g, '').replace(/layout\(location=\d\) out vec4/g, 'static thread_local vec4').replace(/^(vec2 here;)(?:\s*)(uint path(?:,address)?;|uint address;)?/m, (_, a, b) => `static thread_local ${a}${b ? `static thread_local ${b}` : ''}`).replace(/^(uint (?:path|address)(?:,address)?;)/m, 'static thread_local $1')
  .replace(/\b(?:inout|out) (\w+) (\w+)/g, '$1 &$2').replace(/(Hit nearest\([^)]*\)\s*\{)/, '$1called[0]++;').replace(/(Spot spotOf\([^)]*\)\s*\{)/, '$1called[1]++;').replace(/(uvec4 lineAt\([^)]*\)\s*\{)/, '$1called[2]++;').replace(/(\/\/MET)/g, 'called[3]++;')
export function compiled(text) {
  const card = fs.readFileSync(path.join(here, 'trace/card.cpp'), 'utf8'), glsl = fs.readFileSync(path.join(here, 'trace/glsl.h'), 'utf8'), body = inC(text), id = createHash('sha1').update(body + card + glsl).digest('hex').slice(0, 12), bin = path.join(work, 'card-' + id); if (fs.existsSync(bin)) return bin
  const dir = path.join(work, 'src-' + id), maps = [...body.matchAll(/uniform highp u?sampler2D ([^;]+);/g)].flatMap(m => m[1].split(',')), inc = maps.map(n => n in MAPS ? `${n}.data=(decltype(${n}.data))lists[${MAPS[n][0]}].data();${n}.which=${MAPS[n][1]};` : `${n}.data=zero.data();${n}.wide=W;`).join('\n')
  fs.mkdirSync(dir, { recursive: true }); for (const [n, t] of [['card.inc', body], ['values.inc', valuesOf(body)], ['maps.inc', inc], ['card.cpp', card], ['glsl.h', glsl]]) fs.writeFileSync(path.join(dir, n), t)
  execFileSync('g++', ['-O2', '-march=native', '-ffp-contract=off', '-fsingle-precision-constant', '-std=c++17', '-pthread', '-w', 'card.cpp', '-o', bin], { cwd: dir, stdio: ['ignore', 'inherit', 'inherit'] }); return bin
}
// A scene as the card sees it: its lists, and all numbers that are the same for the whole picture.
export function sceneOf(name, { W = 320, H = Math.round(W * .625), t = 1.7, code = fs.readFileSync(path.join(here, `../src/demos/${name}.js`), 'utf8'), bounces } = {}) {
  const sc = load(code); settle(sc, t); const s = moment(chase(sc), sc.graph.values, t), how = wishesOf({ ...sc, s }), file = path.join(work, `count-${process.pid}.in`); fs.mkdirSync(work, { recursive: true })
  const made = write(file, { ...how, ...bounces === undefined ? {} : { bounces }, s, graph: sc.graph, w: W, h: H, t }); fs.unlinkSync(file); return { name, s, how, W, H, sky: made.sky, values: made.values, L: lists(sc.graph, s, { made: how.made, lamps: how.how?.lamps ?? 1 }), get known() { return factsOf(this.L, { ...this.values, rivers: this.values.rivers ?? 0 }) } }
}
export function run(text, scene, { step = 8, paths = 4, values = {} } = {}) {
  const bin = compiled(text), v = { ...scene.values, ...values, gridFrom: scene.L.grid.from, gridTo: scene.L.grid.to, gridLines: scene.L.grid.lines, step, paths, number: 0, several: values.several ?? 1 }, L = scene.L, file = path.join(work, `count-${process.pid}.in`), out = file.replace('.in', '.out')
  const words = Buffer.from(Object.entries(v).map(([k, q]) => `${k} ${[q].flat().map(n => Object.is(n, -0) ? 0 : +n).join(' ')}`).join('\n')), sizes = Buffer.alloc(36), all = [L.lines, L.copies, L.tris, L.corners, L.lamps, L.doors, L.sides]; sizes.writeInt32LE(words.length, 0); all.forEach((a, i) => sizes.writeInt32LE(a.length, 4 * i + 4))
  const fd = fs.openSync(file, 'w'); for (const b of [sizes.subarray(0, 4), words, sizes.subarray(4), ...all.map(a => Buffer.from(a.buffer, a.byteOffset, a.byteLength))]) if (b.length) fs.writeSync(fd, b); fs.closeSync(fd)
  const said = JSON.parse(execFileSync('nice', ['-n', '10', bin, file, out], { encoding: 'utf8' })), b = fs.readFileSync(out); fs.unlinkSync(file); fs.unlinkSync(out)
  return { ...said, reads: ['boxes', 'copies', 'tris', 'corners', 'lamps'].reduce((n, k) => n + said[k], 0), out: new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) }
}
if (process.argv[1]?.endsWith('counts.mjs')) {
  const [, , names = 'deep-1', W = 320, step = 8, paths = 4] = process.argv; let sum = 0, n = 0
  for (const name of names.split(',')) { const sc = sceneOf(name, { W: +W }), t = Date.now(), r = run(textOf(sc.sky), sc, { step: +step, paths: +paths }), f = v => v.toFixed(v < 10 ? 1 : 0)
    console.log(name.padEnd(10), `${r.paths} paths: ${f(r.reads)} reads each (boxes ${f(r.boxes)}, copies ${f(r.copies)}, triangles ${f(r.tris)}, corners ${f(r.corners)}, lamps ${f(r.lamps)}), ${f(r.rays)} rays, ${f(r.asked)} boxes asked, ${f(r.looks)} looks at a surface, ${((Date.now() - t) / 1000).toFixed(1)} s`); sum += r.reads; n++ }
  if (n > 1) console.log('mean', (sum / n).toFixed(0), 'reads')
}
