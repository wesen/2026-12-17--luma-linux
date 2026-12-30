// How loud is a scene? Nobody who works on this book by program can hear, so its sound is written to files and measured: node test/mix24.mjs out-folder brook-demo evening-demo:4 …
// The world runs without being drawn, with the ears where the camera is, and a second pair of ears writes down what they get. SECONDS=40. Then: python3 test/mix24.py out-folder
import fs from 'node:fs'
import { serve, open } from './shot.mjs'
import { wav } from './hear.mjs'
const [, , out = '/tmp/mix', ...names] = process.argv, seconds = +(process.env.SECONDS ?? 40), { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1200, height: 800 } }); fs.mkdirSync(out, { recursive: true }); p.setDefaultTimeout(240000)
p.on('pageerror', e => console.log('PAGEERROR ' + e.message.slice(0, 300))); await p.goto(url + '/site/index.html'); await p.waitForTimeout(1500)
for (const name of names) {
  const [id, tab] = name.split(':'); await p.evaluate(q => document.getElementById(q).scrollIntoView({ block: 'center' }), id); for (let k = 0; k < 120 && !await p.evaluate(q => document.getElementById(q).graph, id); k++) await p.waitForTimeout(400); await p.waitForTimeout(1500)
  if (tab) { await p.evaluate(([q, n]) => document.querySelector(`#${q} .tabs button:nth-child(${n})`).click(), [id, tab]); await p.waitForTimeout(4500) }
  await p.evaluate(q => document.getElementById(q).ear.start(), id); await p.waitForTimeout(3500)
  const got = await p.evaluate(async ([id, seconds]) => {
    const { taped } = await import(document.baseURI.replace(/index\.html.*/, '') + 'lib/listen.js'), d = document.getElementById(id), log = [], once = d.ear.once; let t = 0; d.ear.once = function (q, head) { log.push([+t.toFixed(2), q.word ?? 'now', q.node?.name ?? 'visitor', +Math.hypot(q.at.x - head.at[0], q.at.y - head.at[1], q.at.z - head.at[2]).toFixed(1)]); return once.call(this, q, head) }
    const tape = taped(d.ear), L = [], R = []; for (let k = 0; k < seconds * 30; k++) { t = k / 30; d.silently(1 / 30); const [a, b] = tape.more(1 / 30); L.push(a); R.push(b); if (k % 60 === 59) await new Promise(r => setTimeout(r, 0)) } tape.end(); d.ear.once = once; d.ear.stop()
    const pack = list => { const n = list.reduce((q, a) => q + a.length, 0), all = new Int16Array(n); let i = 0; for (const a of list) for (const v of a) all[i++] = Math.max(-32767, Math.min(32767, Math.round(v * 32767))); const u = new Uint8Array(all.buffer); let s = ''; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode(...u.subarray(k, k + 32768)); return btoa(s) }
    return { L: pack(L), R: pack(R), log, facts: d.ear.facts }
  }, [id, seconds])
  const list = t => { const b = Buffer.from(t, 'base64'); return Float32Array.from(new Int16Array(b.buffer, b.byteOffset, b.length / 2), v => v / 32767) }; const file = `${out}/${name.replace(':', '-')}`; wav(file + '.wav', list(got.L), list(got.R)); fs.writeFileSync(file + '.json', JSON.stringify(got.log)); console.log(name, got.log.length, 'single sounds')
}
await b.close(); s.close(); process.exit(0)
