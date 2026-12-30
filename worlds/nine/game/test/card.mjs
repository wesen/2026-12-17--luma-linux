// The same lambdas on the graphics card: values and slopes have to agree with JavaScript.   node test/card.mjs
import { serve, open } from './shot.mjs'
const { s, url } = await serve(), b = await open(), p = await b.newPage(); let bad = 0
p.on('pageerror', e => { console.log('[error]', e.message.slice(0, 600)); bad++ }); p.on('console', m => { if (/THREE|ERROR/.test(m.text())) console.log('[page]', m.text().slice(0, 900)) }); await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
const rows = await p.evaluate(async () => {
  const { LAMBDAS, points } = await import('/test/lambdas.mjs'), { kernel, Stage } = await import('/site/lib/reverie.js'), pts = points(600), flat = new Float32Array(pts.flat()), out = []
  for (const [name, [lambda, outside]] of Object.entries(LAMBDAS)) { if (name === 'plain') continue
    const k = kernel(lambda, outside), got = Stage.compute(k, flat); let worst = 0, slope = 0; pts.forEach((q, i) => { const at = [flat[3 * i], flat[3 * i + 1], flat[3 * i + 2]]; worst = Math.max(worst, Math.abs(got[4 * i] - k(...at)) / (1 + Math.abs(k(...at)))); const g = k.slope(...at); for (const [j, n] of ['x', 'y', 'z'].entries()) slope = Math.max(slope, Math.abs(got[4 * i + 1 + j] - g[n]) / (1 + Math.abs(g[n]))) }); out.push([name, worst, slope]) }
  return out
})
for (const [name, v, d] of rows) { const ok = v < 2e-5 && d < 2e-4; if (!ok) bad++; console.log(name.padEnd(9), 'values', v.toExponential(1), 'slopes', d.toExponential(1), ok ? '' : 'LOOK') }
await b.close(); s.close(); console.log(bad ? bad + ' faults' : 'the card agrees'); process.exit(bad ? 1 : 0)
