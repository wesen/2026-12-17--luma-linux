// A slip of the keyboard in a program of the book: what does the language say? slips(dir, want) tries so many of them with the library in this folder.
// It looks at the programs of chapters 1 to 18 that are quick to build, takes one word of one program, and changes one letter of it.
import fs from 'node:fs'
export async function slips(dir, want, names, seed = 'typos') {
const R = await import(`${dir}/reverie.js`), { partAndPlace } = await import(`${dir}/judge.js`), { palettes } = await import(`${dir}/palettes.js`)
const { inside, random, stateOf, kindOf, Stage, Session, reader } = R, { inScript } = await import(`${dir}/light.js`), { engrave } = await import(`${dir}/press.js`), explained = (e, code, names) => { if (R.meant && (!e.code || e.code === 'JS')) { const h = R.meant(e, code, names); if (h) { e.hint = h; e.meant = true } } return e }, rng = random(seed)
const lib = new Set(Object.keys(R))
let moment = ''
const run = code => {
  let s; moment = 'reading'; new Function(...Object.keys(R), 'show', `{${code}\n}`)(...Object.values(R), (t, w) => { s = partAndPlace(t, w) }); if (!s) throw Object.assign(new Error('nothing was shown'), { code: 'E170', hint: '' })
  moment = 'building'; const w = s.where.state, g = R.compile(s.part, { seed: w.seed, ground: w.ground ?? w.base, habitat: w.habitat }), pal = palettes[w.palette] ?? palettes['Spore Reach']; let text = JSON.stringify({ ...w, habitat: Object.keys(w.habitat) }, (k, v) => typeof v === 'function' ? 'f' : kindOf(v) !== typeof v && v && typeof v === 'object' && !Array.isArray(v) && stateOf(v) ? kindOf(v) : v)
  if (g.tree) g.each(n => { if (n.shape) { n.bend = 0; n.paintSway = 0; Stage.prototype.dress.call({ palette: pal }, n) } text += n.path + n.matrix.map(v => v.toFixed(4)).join() + JSON.stringify(n.paint, (k, v) => typeof v === 'object' && v && !Array.isArray(v) && stateOf(v) ? kindOf(v) : v) + (n.shape ? n.shape.mesh().index.length : 0) + n.live.join() })
  moment = 'running'          // what only happens in the page: prints and light are recorded, and the world runs for a second
  if (kindOf(w.style) === 'press') text += engrave(w.style).shown
  for (const k of ['light', 'air', 'haze', 'water', 'sky']) if (w.own[k] && kindOf(w.own[k]) === 'function') { const q = w.own[k]; text += String(inScript(k, q, { palette: pal, values: g.values, t: 0, more: { mirror: { here: () => [0, 0, 0] }, bottom: { here: () => [0, 0, 0] } } })({ far: 5, sunward: .2, 'at.x': 1, 'at.y': 1, 'at.z': 1, t: 1, share: .3, beyond: [.1, .2, .3], usual: [.1, .2, .3], tint: [.4, .3, .2], shade: [.1, .1, .2], facing: .4, sunlit: 1, right: .1, top: .8, front: .2, aslant: .3, lamps: [0, 0, 0], grain: 0, deep: 1, way: [0, .5, .5], turn: 20, height: 30, fromSun: 50 })) }
  if (g.tree) { const ses = new Session(g, { height: reader(w.ground ?? w.base ?? 0), water: w.water ?? -Infinity }); if (ses.agents.length) { ses.warm(1); text += ses.agents.map(a => JSON.stringify(a.self, (k, v) => k === 'node' ? undefined : v)).join() }
    const c = { on: true, at: { x: 1, y: 0, z: 1 } }; g.each(n => { for (const name of n.live) { const q = n.context; q.t = 1.3; q.setting = name; q.near ??= () => []; q.pointer = c; if (n.self) q.self = n.self; text += JSON.stringify(R.resolve(n.part.set[name], q)) } }) }
  return R.hash(text)
}
// The words of a program, and what each of them is.
const words = code => {
  const found = [], plain = code.replace(/\/\/[^\n]*/g, m => ' '.repeat(m.length))
  const add = (kind, at, word) => { if (word.length > 2) found.push({ kind, at, word }) }
  for (const m of plain.matchAll(/\.([a-z]\w+)\(/gi)) if (!/^(map|filter|reduce|flatMap|slice|at|sin|cos|max|min|abs|floor|round|hypot|exp|PI|sqrt|sort|join|keys|values|entries|fromEntries|assign|push|length|concat|includes|some|every|find|indexOf|split|sign|atan2|trunc|from|set|get|has|fill|toFixed|pow|random)$/.test(m[1]) || !/Math|Array|Object|\]$/.test(plain.slice(Math.max(0, m.index - 8), m.index))) add('a method', m.index + 1, m[1])
  for (const m of plain.matchAll(/(?<![.\w'])([a-zA-Z]\w+)\(/g)) if (lib.has(m[1]) && !new RegExp(`const ${m[1]}\\b`).test(plain)) add('a function', m.index, m[1])
  for (const m of plain.matchAll(/(?:\(|,|=>\s*)\s*\{([^{}]*?)\}/g)) { if (/=>/.test(plain.slice(m.index + m[0].length, m.index + m[0].length + 8))) continue; for (const q of m[1].matchAll(/(?:^|,)\s*([a-zA-Z]\w*)\s*:/g)) add('an option', m.index + m[0].indexOf('{') + 1 + q.index + q[0].indexOf(q[1]), q[1]) }
  for (const m of plain.matchAll(/\(\{([^{}()]*)\}[^)]*\)\s*=>/g)) for (const q of m[1].matchAll(/([a-zA-Z]\w*)/g)) if (q[1] in inside || lib.has(q[1])) add('a name in the braces of a lambda', m.index + 2 + q.index, q[1])
  for (const m of plain.matchAll(/\b(at|up|self|tile|p)\.([a-zA-Z]\w*)/g)) add(`a name after ${m[1]}.`, m.index + m[1].length + 1, m[2])
  for (const m of plain.matchAll(/(?<=(?:over|toward|away|match|edit|emit|near|outOf|stay|sitOn)\()'([a-zA-Z]+)'/g)) add('the name of a part', m.index + 1, m[1])
  for (const m of plain.matchAll(/\.(tint|shade|fade|marks|tone)\('([a-zA-Z]+)'\)/g)) add('a color or a mark', m.index + m[0].indexOf("'") + 1, m[2])
  return found
}
const slip = w => { const k = rng.int(1, w.length - 1), a = 'abcdefghijklmnopqrstuvwxyz'; const kind = rng.int(0, 3); const r = kind === 0 ? w.slice(0, k) + w.slice(k + 1) : kind === 1 ? w.slice(0, k) + w[k] + w.slice(k) : kind === 2 ? w.slice(0, k) + a[rng.int(0, 25)] + w.slice(k + 1) : k < w.length - 1 ? w.slice(0, k) + w[k + 1] + w[k] + w.slice(k + 2) : w.slice(0, k) + a[rng.int(0, 25)]; return r === w ? slip(w) : r }
const count = { right: 0, library: 0, script: 0, silent: 0, when: { reading: 0, building: 0, running: 0 } }, marks = {}; let n = 0
while (n < want) {
  const name = rng.pick(names), code = fs.readFileSync(`src/demos/${name}.js`, 'utf8'), all = words(code); if (!all.length) continue
  const w = rng.pick(all), wrong = slip(w.word); if (marks[name] === undefined) try { marks[name] = run(code) } catch { marks[name] = null } if (marks[name] === null) continue
  const text = code.slice(0, w.at) + wrong + code.slice(w.at + w.word.length); n++
  try { run(text); count.silent++ } catch (e) { count.when[moment]++; e = explained(e, text, Object.keys(R)); const says = `${e.message} ${e.hint ?? ''}`; if (!(e.code && e.code !== 'JS' || e.meant)) count.script++; else if (new RegExp(`\\b${w.word}\\b`).test(e.hint ?? '') || new RegExp(`Did you mean.*\\b${w.word}\\b`).test(says)) count.right++; else count.library++ }
}
return count
}
