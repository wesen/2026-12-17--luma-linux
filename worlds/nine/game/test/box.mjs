// The card's version of the tracer against the processor's: the same scene, the same paths, both as raw light.
// node test/box.mjs name width paths [out.png]      raw light of the processor first: EVERY=2 T=3 RAW=folder node test/trace.mjs out.png width paths 1 name.js      Light is followed for one of 2 by 2 pixels. PHONE=1: a card without the extras that phones lack, PHONE=16: also with numbers of 16 bits
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { serve, open } from './shot.mjs'
const [, , name = 'caps', w0 = 96, paths = 8, out] = process.argv, W = +w0, H = Math.round(W * .625), w = Math.round(W / 2), h = Math.round(H / 2), { s, url } = await serve(), phone = '--disable-gl-extensions=GL_EXT_float_blend EXT_float_blend GL_OES_texture_float_linear OES_texture_float_linear', b = await open(...process.env.PHONE ? [phone] : []), p = await b.newPage({ viewport: { width: 800, height: 600 } })
p.on('pageerror', e => console.log('[error]', e.message.slice(0, 1500))); p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) console.log('[page]', m.text().slice(0, 3000)) })
await p.addInitScript(few => { if (few) window.__half = 1; window.most = {}; const G = WebGL2RenderingContext.prototype, link = G.linkProgram, up = (k, v) => window.most[k] = Math.max(window.most[k] ?? 0, v); G.linkProgram = function (q) { link.call(this, q); let numbers = 0, pictures = 0; for (let i = 0; i < this.getProgramParameter(q, this.ACTIVE_UNIFORMS); i++) { const { type, size } = this.getActiveUniform(q, i); if ([this.SAMPLER_2D, this.SAMPLER_2D_SHADOW].includes(type)) pictures += size; else numbers += size * ({ [this.FLOAT_MAT4]: 4, [this.FLOAT_MAT3]: 3 }[type] ?? 1) } up('rows of numbers of 224', numbers); up('pictures of 16', pictures) } }, process.env.PHONE === '16'); await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
const f = [`src/demos/${name}.js`, `test/trace/room/${name}.js`].find(q => fs.existsSync(q)), code = fs.readFileSync(f, 'utf8'), { light = {}, made = {}, bounces = 6 } = (await import('./peek.mjs')).load(code).exposure ?? {}
const got = await p.evaluate(async ({ code, w, h, W, H, paths, how }) => {
  const R = await import('/site/lib/reverie.js'), { Lightbox } = await import('/site/lib/lightbox.js'), { renderer } = await import('/site/lib/stage.js'), c = document.getElementById('c'), t0 = performance.now()
  await window.shoot(code, W, H, 3); const stage = window.last, box = new Lightbox(stage, { paths, lens: { open: 0 }, filter: 1, ...how })
  await box.ready; const t1 = performance.now(); if (!box.on) return { fault: 'not ready' }
  box.begin(W, H, w, h); box.pixels = w * 8; let rounds = 0; const t2 = performance.now()
  while (box.number < paths && performance.now() - t2 < 240000) { box.step(400); await new Promise(r => setTimeout(r, 0)); rounds++ }
  const gl = renderer(), read = (texture, w, h) => { const a = new Float32Array(4 * w * h), g = gl.getContext(), fb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, gl.properties.get(texture).__webglTexture, 0); g.readPixels(0, 0, w, h, g.RGBA, g.FLOAT, a); g.deleteFramebuffer(fb); gl.resetState(); return Array.from(a) }
  const light = read(box.now.texture[0], w, h), shape = read(box.hidden.texture[0], W, H), looks = read(box.looks.texture, W, H); box.develop(c, 1)
  return { light, shape, looks, number: box.number, compile: t1 - t0, trace: performance.now() - t2, counts: box.lists.count, gain: box.gain, picture: c.toDataURL('image/png') }
}, { code, w, h, W, H, paths: +paths, how: { light, made, bounces } })
if (got.fault) console.log(got.fault)
else {
  if (out) fs.writeFileSync(out, Buffer.from(got.picture.split(',')[1], 'base64'))
  console.log(name, `${W}x${H} with light for ${w}x${h}, ${got.number} paths, program and lists ${(got.compile / 1000).toFixed(1)} s, light ${(got.trace / 1000).toFixed(1)} s, gain ${got.gain.toFixed(2)}`, JSON.stringify(got.counts))
  const file = path.join(process.env.RAW ?? path.join(os.tmpdir(), 'true-light/raw'), name + '.out')
  if (process.env.PHONE) console.log('the most that a program needs', JSON.stringify(await p.evaluate(() => window.most)))
  if (fs.existsSync(file)) {
    const { read } = await import('./trace.mjs'), c = read(file); if (c.w !== w) console.log('the other picture has another size', c.w)
    else { let sum = 0, off = 0, same = 0, n = w * h, ma = 0, mb = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = 4 * (y * w + x), j = 4 * ((h - 1 - y) * w + x), a = [0, 1, 2].map(k => c.light[i + k]), q = [0, 1, 2].map(k => got.light[j + k]), d = Math.max(...a.map((v, k) => Math.abs(v - q[k]))); ma += (a[0] + a[1] + a[2]) / 3 / n; mb += (q[0] + q[1] + q[2]) / 3 / n; if (d < .01 + .02 * Math.max(...a)) same++ }
      let sh = 0, lo = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = 4 * (y * W + x), j = 4 * ((H - 1 - y) * W + x); if (Math.abs(c.shape[i + 3] - got.shape[j + 3]) < .01 + .002 * c.shape[i + 3]) sh++; if ([0, 1, 2].every(k => Math.abs(c.looks[i + k] - got.looks[j + k]) < .06)) lo++ }
      console.log(`mean light: processor ${ma.toFixed(4)}, card ${mb.toFixed(4)}. ${(100 * same / n).toFixed(1)}% of the pixels are the same number for number, ${(100 * sh / W / H).toFixed(1)}% of the distances, ${(100 * lo / W / H).toFixed(1)}% of the colors`) }
  }
}
await b.close(); s.close()
