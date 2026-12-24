// Writes a short version of the whole journey's sound into a file, and measures it: is there anything where there should be, is it silent where it should be,
// and does nothing ever get too loud? What it is like, only ears can say.
//   node test/sound.mjs folder [seconds for each part]      Needs Chrome.
import assert from 'node:assert/strict'
import {mkdir, writeFile} from 'node:fs/promises'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
const out = process.argv[2], each = Number(process.argv[3] ?? 7), root = new URL('..', import.meta.url).pathname; await mkdir(out, {recursive: true})
const code = (await build({stdin: {contents: "export {Sound} from './luma/sound.ts'; export * as V from './luma/valley.js'", resolveDir: root}, bundle: true, write: false, format: 'iife', globalName: 'S', target: 'chrome120', logLevel: 'silent'})).outputFiles[0].text
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true}); let failed = true
try {
  const page = await browser.newPage(); await page.addScriptTag({content: code})
  const got = await page.evaluate(async each => {
    const {Sound, V} = window.S, rate = 32000, total = V.CHAPTERS.length * each, ctx = new OfflineAudioContext(2, total * rate, rate), sound = new Sound(ctx), step = .05, began = performance.now()
    const story = {phase: 'asleep', wick: {x: 0, z: 0, hop: 0}}, events = [[2.5, 'wake', 'leads'], [2 * each + 1, 'chirp'], [6 * each + 3, 'ask'], [8 * each + 1, 'snuff', 'out'], [9 * each + .5, 'back', 'again'], [9 * each + 2.5, 'crowd'], [11 * each + .5, 'giant', 'morning'], ...V.CHAPTERS.map((_, i) => [i * each + .3, 'chapter']).filter((_, i) => i !== 0 && i !== 8)]
    const near = {2: 'herd', 6: 'note', 5: 'choir', 11: 'shore herd'}
    const tick = t => {
      const i = Math.min(V.CHAPTERS.length - 1, Math.floor(t / each)), z = -t * 1.4, ear = {position: [0, 1.65, z], ahead: [0, 0, -1], where: name => near[i] === name ? [9, 1, z - 6] : name === 'sleeper' && i === 11 ? [16, 2, z - 14] : null, moment: {meters: V.MIDDLES[i], part: i, breath: .5 + .5 * Math.sin(t * 2 * Math.PI / 11), speed: i === 3 ? 0 : 1.4, water: i === 5 ? .3 : 0, story, far: 0, swarm: 0}}
      Object.assign(story.wick, {x: 1.2, z: z - 2.5, hop: Math.max(0, .1 * Math.sin(t * 19))})
      while (events.length && events.some(e => e[0] <= t)) { const e = events.splice(events.findIndex(e => e[0] <= t), 1)[0]; if (e[2]) story.phase = e[2]; sound.play({tone: e[1], at: {x: 1.2, z: z - 2.5, heading: 0}}, ear) }
      sound.step(step, ear)
    }
    tick(0); for (let t = step; t < total - .1; t += step) ctx.suspend(t).then(() => { tick(t); ctx.resume() })
    const b = await ctx.startRendering(), l = b.getChannelData(0), r = b.getChannelData(1), pcm = new Int16Array(l.length * 2); let peak = 0, odd = 0
    for (let i = 0; i < l.length; i++) { for (const [c, d] of [[0, l], [1, r]]) { const v = d[i]; if (!Number.isFinite(v)) odd++; peak = Math.max(peak, Math.abs(v)); pcm[2 * i + c] = Math.max(-1, Math.min(1, v)) * 32767 } }
    const loud = V.CHAPTERS.map((c, i) => { let s = 0; const a = Math.floor((i * each + 3) * rate), e = Math.floor((i + 1) * each * rate); for (let k = a; k < e; k++) s += l[k] ** 2 + r[k] ** 2; return [c.id, +(10 * Math.log10(s / 2 / (e - a) + 1e-12)).toFixed(1)] })
    let text = ''; const bytes = new Uint8Array(pcm.buffer); for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
    return {loud, peak: +peak.toFixed(3), odd, log: sound.log.map(l => l[0]), took: Math.round(performance.now() - began), total, rate, pcm: btoa(text)}
  }, each)
  const data = Buffer.from(got.pcm, 'base64'), head = Buffer.alloc(44); head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(got.rate, 24); head.writeUInt32LE(got.rate * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(data.length, 40)
  await writeFile(out + '/journey.wav', Buffer.concat([head, data]))
  console.log(`${got.total} s of sound, computed in ${(got.took / 1000).toFixed(1)} s. The loudest sample is ${got.peak}.`); console.log(got.loud.map(([n, v]) => n.padEnd(10) + String(v).padStart(6) + ' dB').join('\n'))
  const at = Object.fromEntries(got.loud); assert.equal(got.odd, 0, 'there are samples that are no numbers'); assert.ok(got.peak < .98 && got.peak > .1, 'too loud, or nothing at all')
  assert.ok(at.dark < at.bloom - 9, 'the dark should be much quieter than the bloom'); assert.ok(at.white < at.gardens, 'the white should be quieter than the gardens'); for (const k of ['wake', 'snuff', 'back', 'crowd', 'giant', 'chapter']) assert.ok(got.log.includes(k), k)
  failed = false; console.log('The sound is as loud and as quiet as planned. Nobody has listened to it here.')
} finally { await browser.close() }
process.exit(failed ? 1 : 0)
