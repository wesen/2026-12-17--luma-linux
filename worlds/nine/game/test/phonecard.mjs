// Do the scenes run on the graphics card of a phone? Chrome gets a card that cannot mix into pictures with 32-bit numbers and cannot blend between them, as most phones,
// and every program is measured: how many inputs, numbers and pictures does it need, and how many does the standard guarantee?
// node test/phonecard.mjs [names]       without names: the last tab of every scene of the book, except for those that the reader has to repair
import fs from 'node:fs'
import { serve, open } from './shot.mjs'
const html = fs.readFileSync('src/index.html', 'utf8') + Array.from({ length: 30 }, (_, i) => `src/ch${i + 1}.html`).filter(f => fs.existsSync(f)).map(f => fs.readFileSync(f, 'utf8')).join('\n')
const names = process.argv[2]?.split(',') ?? [...new Set([...html.matchAll(/\{\{demo [^}]*\}\}/g)].filter(m => !/ repair/.test(m[0])).map(m => m[0].match(/files="([^"]+)"/)[1].split(',').at(-1).split(':')[1]))].filter(n => fs.existsSync(`src/demos/${n}.js`))
const { s, url } = await serve(), flag = '--disable-gl-extensions=GL_EXT_float_blend EXT_float_blend GL_OES_texture_float_linear OES_texture_float_linear'
let b, p, said = [], bad = 0; const most = {}
const fresh = async () => {
  await b?.close(); b = await open(flag); p = await b.newPage({ viewport: { width: 480, height: 300 } })
  p.on('console', m => { const t = m.text(); if (/GL_|error/i.test(t) && !/Failed to load|not supported|GPU stall/.test(t)) said.push(t.slice(0, 200)) }); p.on('pageerror', e => said.push(e.message.slice(0, 200)))
  await p.addInitScript(() => {
    window.most = {}; const G = WebGL2RenderingContext.prototype, link = G.linkProgram, up = (k, v) => window.most[k] = Math.max(window.most[k] ?? 0, v)
    G.linkProgram = function (q) {
      link.call(this, q); const vertex = this.getAttachedShaders(q).map(x => this.getShaderSource(x)).find(t => /gl_Position/.test(t)) ?? ''
      let numbers = 0, pictures = 0
      for (let i = 0; i < this.getProgramParameter(q, this.ACTIVE_UNIFORMS); i++) { const { type, size } = this.getActiveUniform(q, i), n = { [this.FLOAT_MAT4]: 4, [this.FLOAT_MAT3]: 3 }[type] ?? 1; if ([this.SAMPLER_2D, this.SAMPLER_2D_SHADOW, this.SAMPLER_CUBE].includes(type)) pictures += size; else numbers += n * size }
      up('inputs of 16', this.getProgramParameter(q, this.ACTIVE_ATTRIBUTES)); up('rows of numbers of 224', numbers); up('pictures of 16', pictures)
      up('rows handed on of 15', [...vertex.matchAll(/^\s*(?:flat )?out (?:highp )?(\w+) ([^;]+);|;(?:flat )?out (?:highp )?(\w+) ([^;]+);/gm)].reduce((n, m) => n + (m[2] ?? m[4]).split(',').length, 0))
    }
  })
  await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
}
await fresh()
for (const [i, n] of names.entries()) {
  if (i && i % 12 === 0) await fresh()
  said = []; const code = fs.readFileSync(`src/demos/${n}.js`, 'utf8')
  try { await Promise.race([p.evaluate(([c]) => shoot(c, 480, 300), [code]), new Promise((_, no) => setTimeout(() => no(new Error('takes too long')), 90000))]) } catch (e) { said.push(e.message.slice(0, 200)) }
  await p.waitForTimeout(60); const now = await p.evaluate(() => window.most).catch(() => ({})); for (const k in now) most[k] = Math.max(most[k] ?? 0, now[k])
  if (said.length) { bad++; console.log('FAIL', n, [...new Set(said)].join(' | ')) }
}
await b.close(); s.close(); console.log(names.length, 'scenes,', bad, 'with trouble. The most that a program needs:', JSON.stringify(most)); process.exit(bad ? 1 : 0)
