// The right eye takes most of its colors from the left one (lends in luma/eyes.js). Is it still the right picture, and what does it save? Compares with a truly drawn right eye.
//   node test/lend.mjs [--pictures folder] [--looks ink,paint] meters [meters…]      Needs Chrome. Do not run it beside anything else that draws.
import {mkdir, writeFile} from 'node:fs/promises'
import {open} from './browser.mjs'
const args = process.argv.slice(2), take = name => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1] }, out = take('--pictures'), looks = (take('--looks') ?? 'ink').split(','), stops = args.map(Number)
const bench = await open({width: 1920, height: 600})
let failed = false
try {
  for (const m of stops) {
    const {rows, pictures, bad} = await bench.page.evaluate(async ([m, looks, wants]) => {
      const {spot} = await import('/test/spot.js'), S = window.S ??= {}, s = S[m] ??= await spot('', [m]), {stage, gl, R, LOOKS} = s, card = R.Stage.card, view = {width: 1920, height: 1200, ipd: .063, x: 0, y: 0}, rows = [], pictures = {}, bad = []
      s.go(m, view, .6); const {w, h} = stage.held_, f = (x, n = 2) => x.toFixed(n), mid = v => [...v].sort((a, b) => a - b)[Math.floor(v.length / 4)]
      const page = i => { const d = new Uint8Array(4 * w * h); card.readRenderTargetPixels(stage.pairs[0].sides[i].page, 0, 0, w, h, d); return d }, both = on => { stage.lends = on; stage.world(0); stage.world(1); return [page(0), page(1)] }
      const differs = (a, b) => { let sum = 0, some = 0, off = 0, n = w * h; const by = new Uint8Array(n); for (let i = 0; i < n; i++) { const e = (Math.abs(a[4 * i] - b[4 * i]) + Math.abs(a[4 * i + 1] - b[4 * i + 1]) + Math.abs(a[4 * i + 2] - b[4 * i + 2])) / 3; by[i] = Math.min(255, e * 4); sum += e; if (e) some++; if (e > 12) off++ } return {mean: sum / n, some: 100 * some / n, off: 100 * off / n, by} }
      const url = (d, one = false) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), p = x.createImageData(w, h); for (let y = 0; y < h; y++) for (let k = 0; k < w; k++) { const a = 4 * (y * w + k), o = (h - 1 - y) * w + k; for (let j = 0; j < 3; j++) p.data[a + j] = one ? d[o] : d[4 * o + j]; p.data[a + 3] = 255 } x.putImageData(p, 0, 0); return c.toDataURL('image/png') }
      for (const look of looks) {
        stage.settings.style = LOOKS[look]; both(false); const [L, Q] = both(false), [L2, Q2] = both(true), left = differs(L, L2), right = differs(Q, Q2), swap = differs(L, Q)
        rows.push(`${m} m, ${look}, ${w} x ${h}: left eye differs in ${f(left.some, 3)} % (at most must be 0). Right eye: ${f(right.mean)} of 255, ${f(right.off)} % clearly (control, the left picture instead: ${f(swap.mean)}, ${f(swap.off)} %)`)
        if (left.some > 0) bad.push(`${m} m, ${look}: the left eye has changed`); if (right.off > swap.off / 2) bad.push(`${m} m, ${look}: the right eye is hardly better than a copy of the left one`)
        if (wants) Object.assign(pictures, {[`${m}-${look}-true`]: url(Q), [`${m}-${look}-lent`]: url(Q2), [`${m}-${look}-difference`]: url(right.by, true)})
      }
      // Milliseconds on the graphics chip: with and without, in turns, both eyes and pass by pass.
      stage.settings.style = LOOKS[looks[0]]; const sum = {}, waiting = [], add = (k, v) => (sum[k] ??= []).push(v), next = () => new Promise(requestAnimationFrame)
      for (let k = 0; k < 24; k++) for (const on of k % 2 ? [true, false] : [false, true]) { stage.lends = on; const a = s.time(() => stage.world(0)), b = s.time(() => stage.world(1)); waiting.push([on, a, b, k > 3]); await next(); if (waiting.length > 3) { const [on, a, b, counts] = waiting.shift(), x = await a(), y = await b(); if (counts) { for (const [e, t] of [['left', x], ['right', y]]) for (const [n, v] of Object.entries(t)) add(`${e} ${on ? 'lent' : 'true'} ${n}`, v) } } }
      for (const e of ['left', 'right']) for (const on of ['true', 'lent']) rows.push(`  ${e} eye, ${on}: ${f(mid(sum[`${e} ${on} all`]))} ms  (${Object.entries(sum).filter(([k]) => k.startsWith(`${e} ${on} `) && !k.endsWith(' all')).map(([k, v]) => [k.split(' ').slice(2).join(' '), mid(v)]).filter(([, v]) => v > .05).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${f(v)}`).join(', ')})`)
      stage.lends = true; return {rows, pictures, bad}
    }, [m, looks, !!out])
    console.log(rows.join('\n')); if (bad.length) { failed = true; console.log('FAILED:', bad.join('; ')) }
    if (out) { await mkdir(out, {recursive: true}); for (const [n, u] of Object.entries(pictures)) await writeFile(`${out}/${n}.png`, Buffer.from(u.split(',')[1], 'base64')) }
  }
} catch (e) { failed = true; console.log('FAILED', String(e.stack ?? e.message).slice(0, 1500)) } finally { if (bench.wrong.length) { failed = true; console.log([...new Set(bench.wrong)].slice(0, 5).map(x => String(x).slice(0, 900))) } await bench.close() }
process.exit(failed ? 1 : 0)
