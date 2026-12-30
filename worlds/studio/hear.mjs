// Writes a walk on the long way into a sound file that one can listen to (walk.wav), and a picture of where its place sounds are heard (walk.png).
// Somebody walks at 1.4 meters a second, stops for a moment where a sound stands, and goes on. Time runs to the right, high tones are at the top.
// The walk without the place sounds is grey. Over it, each kind of place sound is painted in one warm colour, but only where it is within 3 dB of the
// rest in the same band of tones: that is roughly where an ear can still pick it out. Below stand the meters and, for each sound, from which to which
// meter it can be heard (a run of at least 8 columns and 3 bands counts). The wind and chords run for 6 seconds before the first meter,
// so the walk does not begin in a false silence. From worlds/:
//   node studio/hear.mjs <folder> <from> <to>          for Ninety-Nine there is studio/hear-nine.mjs
import './help.mjs'
import {mkdir, writeFile} from 'node:fs/promises'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const [out, fromArg, toArg] = process.argv.slice(2), from = +fromArg, to = +toArg
if (!out || !Number.isFinite(from) || !Number.isFinite(to) || to <= from) { console.error('usage: node studio/hear.mjs <folder> <from> <to>'); process.exit(1) }
await mkdir(out, {recursive: true})
const root = new URL('..', import.meta.url).pathname, load = f => import(pathToFileURL(resolve(f))), V = await load('luma/valley.js'), {places} = await load('luma/places/index.js')
const SPEED = 1.4, HOLD = 3, PRE = 6          // PRE: seconds before the walk begins, so that wind and chords are already there at the first meter
// Every sound that stands in this stretch, and one pause for sounds that stand close together.
const here = Object.entries(places).flatMap(([id, p]) => (p.sounds ?? []).map((s, i) => ({id, i, ...s}))).filter(s => s.at[0] >= from - .5 && s.at[0] <= to + .5).sort((a, b) => a.at[0] - b.at[0])
const holds = []
for (const s of here) { const last = holds.at(-1); if (last && s.at[0] - last.m < 4) { last.m = (last.m + s.at[0]) / 2; last.names.push(s.what) } else holds.push({m: s.at[0], hold: HOLD, names: [s.what]}) }
const segs = []
{ let m = from, t = 0, i = 0; for (;;) { if (i < holds.length && m >= holds[i].m - 1e-9) { const h = holds[i++]; segs.push({t0: t, t1: t + h.hold, m0: h.m, m1: h.m, speed: 0}); t += h.hold; continue } if (m >= to) break; const next = i < holds.length ? Math.min(to, Math.max(m, holds[i].m)) : to; if (next > m + 1e-9) { const dt = (next - m) / SPEED; segs.push({t0: t, t1: t + dt, m0: m, m1: next, speed: SPEED}); t += dt; m = next } else { const h = holds[i++]; segs.push({t0: t, t1: t + h.hold, m0: h.m, m1: h.m, speed: 0}); t += h.hold } } }
const duration = segs.length ? segs.at(-1).t1 + .8 : (to - from) / SPEED + .8
const marks = here.map(s => ({what: s.what, at: s.at, id: s.id})), kinds = [...new Set(here.map(s => s.what))]
const code = (await build({stdin: {contents: "export {Sound} from './luma/sound.ts'; export * as V from './luma/valley.js'", resolveDir: root}, bundle: true, write: false, format: 'iife', globalName: 'S', target: 'chrome120', logLevel: 'silent'})).outputFiles[0].text
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true}); let failed = true
try {
  const page = await browser.newPage(); await page.addScriptTag({content: code})
  const got = await page.evaluate(async ({segs, duration, from, to, marks, kinds, PRE}) => {
    const {Sound, V} = window.S, rate = 32000, step = .05, began = performance.now()
    const at = t => { let s = segs[segs.length - 1]; for (const q of segs) if (t >= q.t0 && t < q.t1) { s = q; break } const k = s.t1 > s.t0 ? Math.max(0, Math.min(1, (t - s.t0) / (s.t1 - s.t0))) : 0; return {m: s.m0 + (s.m1 - s.m0) * k, speed: s.speed} }
    const render = async opts => {
      const ctx = new OfflineAudioContext(2, Math.ceil((PRE + duration) * rate), rate), sound = new Sound(ctx, 5, opts), story = {phase: 'leads', wick: {x: 1e4, z: 1e4, hop: 0}}
      const tick = t => {
        const tw = t - PRE, {m, speed} = at(Math.max(0, tw)), w = V.wayAt(m), [x, z] = [w.x, w.z], y = V.planned(x, z) + 1.65, part = w.part, w2 = V.wayAt(Math.min(V.LENGTH, m + 2)), dx = w2.x - w.x, dz = w2.z - w.z, l = Math.hypot(dx, dz) || 1
        story.phase = part >= 8 && part < 9 ? 'out' : 'leads'
        const ear = {position: [x, y, z], ahead: [dx / l, 0, dz / l], where: () => null, moment: {meters: m, part, breath: .5 + .5 * Math.sin(tw * 2 * Math.PI / 11), speed, water: Math.max(0, -V.planned(x, z)), far: 0, story, swarm: 0}}
        sound.step(step, ear)
      }
      tick(0); for (let t = step; t < PRE + duration - .05; t += step) ctx.suspend(t).then(() => { tick(t); ctx.resume() })
      const b = await ctx.startRendering(); return [b.getChannelData(0), b.getChannelData(1)]
    }
    // The walk as one hears it, without the place sounds, and each kind of place sound alone.
    const full = await render({ambient: true, placed: true}), base = await render({ambient: true, placed: false}), alone = []
    for (const k of kinds) alone.push(await render({ambient: false, placed: true, only: k}))
    const [l, r] = full, all = l.length, skip = Math.round(PRE * rate), n = all - skip, pcm = new Int16Array(n * 2); let peak = 0, odd = 0
    for (let i = 0; i < n; i++) { for (const [c, d] of [[0, l], [1, r]]) { const v = d[skip + i]; if (!Number.isFinite(v)) odd++; peak = Math.max(peak, Math.abs(v)); pcm[2 * i + c] = Math.max(-1, Math.min(1, v)) * 32767 } }
    const bytes = new Uint8Array(pcm.buffer); let text = ''; for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
    // ---- the picture
    const W = 1600, L0 = 62, R0 = 18, T0 = 40, SH = 455, AH = 224, H = T0 + SH + AH, canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H
    const g = canvas.getContext('2d'), specW = W - L0 - R0
    g.fillStyle = '#0b0d12'; g.fillRect(0, 0, W, H)
    const N = 2048, half = N / 2, win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / (N - 1))
    const re = new Float32Array(N), im = new Float32Array(N), mA = new Float32Array(half), mS = kinds.map(() => new Float32Array(half)), re2 = new Float32Array(N), im2 = new Float32Array(N)
    const fft = (R, I) => { const n = N; for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let q = R[i]; R[i] = R[j]; R[j] = q; q = I[i]; I[i] = I[j]; I[j] = q } } for (let len = 2; len <= n; len <<= 1) { const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const ur = R[i + k], ui = I[i + k], vr = R[i + k + len / 2] * cr - I[i + k + len / 2] * ci, vi = R[i + k + len / 2] * ci + I[i + k + len / 2] * cr; R[i + k] = ur + vr; I[i + k] = ui + vi; R[i + k + len / 2] = ur - vr; I[i + k + len / 2] = ui - vi; const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr } } } }
    const spectrum = (pair, out, start) => {
      for (let i = 0; i < N; i++) { re[i] = pair[0][start + i] * win[i]; im[i] = 0 } fft(re, im)
      for (let k = 0; k < half; k++) out[k] = Math.hypot(re[k], im[k]) * 2 / N
      for (let i = 0; i < N; i++) { re2[i] = pair[1][start + i] * win[i]; im2[i] = 0 } fft(re2, im2)
      for (let k = 0; k < half; k++) out[k] = Math.sqrt(.5 * (out[k] ** 2 + (Math.hypot(re2[k], im2[k]) * 2 / N) ** 2))
    }
    const AUDIBLE = -75.5, fmin = 40, fmax = 11000, top = -26, floorDb = -78, cols = [40, 60, 0], WARM = {fire: [255, 105, 35], fall: [255, 175, 45], lap: [255, 135, 70], drops: [255, 95, 120], tea: [255, 225, 100], voices: [255, 75, 105]}
    const img = g.createImageData(specW, SH), pix = img.data, range = Object.fromEntries(kinds.map(k => [k, null])), heardCols = kinds.map(() => [])
    const bin = new Int32Array(SH), fAt = new Float32Array(SH); for (let y = 0; y < SH; y++) { const f = fmin * Math.pow(fmax / fmin, (SH - 1 - y) / (SH - 1)); fAt[y] = f; bin[y] = Math.round(f / (rate / 2) * half) }
    const maxAt = (m, k) => Math.max(m[Math.max(0, k - 1)], m[k] ?? 0, m[Math.min(half - 1, k + 1)])
    const bandAt = (m, k, f) => { const bw = rate / 2 / half, lo0 = Math.floor(f / 1.122 / bw), hi0 = Math.ceil(f * 1.122 / bw); let lo = Math.max(0, lo0), hi = Math.min(half - 1, hi0); if (hi - lo < 2) { lo = Math.max(0, k - 1); hi = Math.min(half - 1, k + 1) } let sum = 0; for (let b = lo; b <= hi; b++) sum += m[b] * m[b]; return Math.sqrt(sum / (hi - lo + 1)) }
    for (let x = 0; x < specW; x++) {
      const t = x / (specW - 1) * duration, start = Math.max(0, Math.min(all - N, Math.round((PRE + t) * rate) - half))
      spectrum(base, mA, start); for (let j = 0; j < kinds.length; j++) spectrum(alone[j], mS[j], start)
      const rows = kinds.map(() => 0)
      for (let y = 0; y < SH; y++) {
        const k = bin[y], aA = bandAt(mA, k, fAt[y]), dbA = 20 * Math.log10(aA + 1e-9), vA = Math.max(0, Math.min(1, (dbA - floorDb) / (top - floorDb))), q = 255 * Math.pow(vA, 1.0)
        let rr = q * .98, gg = q * .98, bb = q * .98
        for (let j = 0; j < kinds.length; j++) {
          const aS = bandAt(mS[j], k, fAt[y]); if (aS < Math.pow(10, AUDIBLE / 20) || aS < aA * .708) continue
          rows[j]++; const margin = 20 * Math.log10(aS / (aA + 1e-12)), op = Math.min(1, .12 + .88 * Math.max(0, (margin + 3) / 9)), dbS = 20 * Math.log10(aS + 1e-9), vS = Math.max(0, Math.min(1, (dbS - floorDb) / (top - floorDb))), lum = Math.max(.30, Math.min(1, Math.max(vA, Math.pow(vS, .75) * 1.15))), c = WARM[kinds[j]]
          rr = rr * (1 - op) + c[0] * lum * op; gg = gg * (1 - op) + c[1] * lum * op; bb = bb * (1 - op) + c[2] * lum * op
        }
        const o = (y * specW + x) * 4; pix[o] = rr; pix[o + 1] = gg; pix[o + 2] = bb; pix[o + 3] = 255
      }
      const mNow = at(t).m
      for (let j = 0; j < kinds.length; j++) if (rows[j] >= 3) heardCols[j].push([x, mNow])
    }
    g.putImageData(img, L0, T0)
    // Only a run of at least 8 columns (a quarter of a second) counts as heard: a single gap in the background for 30 ms is not a sound.
    for (let j = 0; j < kinds.length; j++) { const list = heardCols[j]; let lo = Infinity, hi = -Infinity, len = 0, was = -9, m0 = 0, m1 = 0; const close = () => { if (len >= 8) { lo = Math.min(lo, m0, m1); hi = Math.max(hi, m0, m1) } }; for (const [x, m] of list) { if (x !== was + 1) { close(); len = 0; m0 = m } m1 = m; len++; was = x } close(); if (lo <= hi) range[kinds[j]] = [Math.round(lo * 10) / 10, Math.round(hi * 10) / 10] }
    // frequency scale on the left
    g.font = '13px sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'right'; g.fillStyle = '#b9c0cc'; g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1
    for (const f of [100, 250, 500, 1000, 2000, 4000, 8000]) { const y = T0 + SH - 1 - Math.log(f / fmin) / Math.log(fmax / fmin) * (SH - 1); g.beginPath(); g.moveTo(L0 - 4, y); g.lineTo(W - R0, y); g.stroke(); g.fillText(f >= 1000 ? (f / 1000) + 'k' : String(f), L0 - 8, y) }
    // title
    const title = V.chapterAt(V.wayAt((from + to) / 2).part).title
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = '600 18px sans-serif'; g.fillStyle = '#f2f0e8'; g.fillText(`${title} · ${from}–${to} m`, L0, 25); g.font = '12px sans-serif'; g.fillStyle = '#aeb6c4'; g.fillText('grey: without place sounds · warm: heard over the rest (within 3 dB)', W - R0 - 380, 25)
    // the stops as a soft band at the foot of the spectrogram
    for (const s of segs) if (!s.speed) { const x0 = L0 + s.t0 / duration * (specW - 1), x1 = L0 + s.t1 / duration * (specW - 1); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x0, T0 + SH - 8, Math.max(2, x1 - x0), 8) }
    // meters and the names of the sounds, below the picture
    const cross = m => { for (const s of segs) if (m >= s.m0 - 1e-6 && m <= s.m1 + 1e-6 && (s.m1 - s.m0 > 1e-6 || Math.abs(m - s.m0) < 1e-6)) return s.m1 > s.m0 ? s.t0 + (m - s.m0) / (s.m1 - s.m0) * (s.t1 - s.t0) : s.t0; return 0 }
    const xOf = t => L0 + Math.max(0, Math.min(1, t / duration)) * (specW - 1), y0 = T0 + SH + 24
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(L0, T0 + SH + 12); g.lineTo(W - R0, T0 + SH + 12); g.stroke()
    const stepM = [1, 2, 5, 10, 20, 25, 50, 100].find(q => (to - from) / q <= 9) ?? 100, first = Math.ceil(from / stepM) * stepM
    g.font = '13px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillStyle = '#b9c0cc'
    for (let m = first; m <= to + 1e-6; m += stepM) { const x = xOf(cross(m)); g.strokeStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(x, T0 + SH + 12); g.lineTo(x, T0 + SH + 19); g.stroke(); g.fillText(String(Math.round(m * 10) / 10), x, y0) }
    const last = [0, 0, 0], lineY = y0 + 28
    for (const s of marks) {
      const x = xOf(cross(s.at[0])), rg = range[s.what], span = rg ? `${rg[0] === rg[1] ? `at ${rg[0]}` : `${rg[0]}–${rg[1]}`} m` : 'not heard', text = `${s.what} [${s.at[0]}, ${s.at[1]}] · heard ${span}`
      let row = 0; while (row < 4 && x - last[row] < 170) row++; last[row] = x; const y = lineY + row * 24, c = WARM[s.what]
      g.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},.65)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, T0); g.lineTo(x, T0 + SH + 12); g.stroke()
      g.font = '600 12px sans-serif'; g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; g.textAlign = 'center'; g.fillText(text, Math.max(L0 + 80, Math.min(W - R0 - 95, x)), y)
    }
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = '12px sans-serif'; g.fillStyle = '#7f8796'; g.fillText(`time →  (${duration.toFixed(1)} s, peak ${peak.toFixed(2)})`, L0, H - 6)
    return {peak: +peak.toFixed(3), odd, duration, took: Math.round(performance.now() - began), pcm: btoa(text), png: canvas.toDataURL('image/png'), range}
  }, {segs, duration, from, to, marks, kinds, PRE})
  const data = Buffer.from(got.pcm, 'base64'), head = Buffer.alloc(44); head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(32000, 24); head.writeUInt32LE(32000 * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(data.length, 40)
  await writeFile(out + '/walk.wav', Buffer.concat([head, data])); await writeFile(out + '/walk.png', Buffer.from(got.png.split(',')[1], 'base64'))
  console.log(`${from}–${to} m, ${got.duration.toFixed(1)} s, computed in ${(got.took / 1000).toFixed(1)} s. The loudest sample is ${got.peak}.` + (here.length ? ' ' + here.map(s => `${s.what} [${s.at[0]}, ${s.at[1]}] heard ${got.range[s.what] ? (got.range[s.what][0] === got.range[s.what][1] ? 'at ' + got.range[s.what][0] : got.range[s.what].join('–')) + ' m' : 'nowhere'}`).join('; ') : ' No sound stands here.'))
  if (got.odd) throw new Error('there are samples that are no numbers'); if (!(got.peak < .99)) throw new Error('too loud')
  failed = false
} finally { await browser.close() }
process.exit(failed ? 1 : 0)
