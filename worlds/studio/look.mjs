// Photographs the walk at eye height. From worlds/:  node studio/look.mjs <folder> [--glasses] [--time <seconds>] [--try <file> <old text> <new text>] ... pose ...
// --try: what if this text of a program were another one? The browser gets the changed text, and the file stays as it is. So one can try several values at the same time.
// --time: what the world looks like so many seconds later. For everything that moves: clouds, mist, animals. 3 if you do not say it.
// pose: meters[:turn[:tilt[:aside[:up]]]]   turn: degrees to the right of the way, as for the sun and for rooms. Below 0 is to the left. tilt: degrees up. aside: meters to the right. up: meters above the eyes.
// 85 degrees is the picture of the window, 52 the one of the glasses. One browser for all poses, so that a walk of 12 pictures takes some seconds.
import {mkdir, readFile, writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const args = process.argv.slice(2), tries = []; for (let i; (i = args.indexOf('--try')) >= 0;) tries.push(args.splice(i, 4).slice(1))
const take = n => { const i = args.indexOf(n); if (i < 0) return false; args.splice(i, 1); return true }
const time = args.includes('--time') ? +args.splice(args.indexOf('--time'), 2)[1] : 3, glasses = take('--glasses'), [out, ...poses] = args, {open} = await import(resolve('test/browser.mjs')), b = await open({width: 1280, height: 800})
for (const file of new Set(tries.map(q => q[0]))) await b.page.route('**/' + file, async r => { let text = await readFile(file, 'utf8'); for (const [f, was, now] of tries) if (f === file) { const often = text.split(was).length - 1; if (often !== 1) throw new Error(`this text stands ${often} times in ${f}, and not once: ${was}`); text = text.replace(was, () => now) } await r.fulfill({contentType: 'text/javascript', body: text}) })
await mkdir(out, {recursive: true}); const t0 = Date.now(); let ready = 0, grown = 0
try {
  const stops = [...new Set(poses.map(p => +p.split(':')[0]))]
  await b.page.evaluate(async stops => { window.S = await (await import('/test/spot.js')).spot('', stops, 'ink', { quick: true }) }, stops)
  ready = Date.now() - t0
  for (const pose of poses) {
    const [m, turn = 0, tilt = -3, aside = 0, up = 0] = pose.split(':').map(Number)
    const r = await b.page.evaluate(async ([m, turn, tilt, aside, up, diagonal, time]) => {
      const s = window.S, {stage, R} = s, view = {width: 1280, height: 800, ipd: 0, x: 0, y: 0, diagonal}; stage.single = true
      const began = performance.now(); if (window.at !== m) { s.go(m, view, 1); window.at = m } const grown = performance.now() - began
      const head = s.head(m, {turn: -turn * Math.PI / 180, tilt: tilt * Math.PI / 180, aside, up})
      for (let k = 0; k < 3; k++) { stage.hold(head, view, 1); stage.tick(time + k / 60, 1 / 60, {at: {x: 9999, y: 0, z: 9999}, on: false}); stage.sun(); stage.world(0) }
      const {w, h} = stage.held_, d = new Uint8Array(4 * w * h), c = document.createElement('canvas'); c.width = w; c.height = h
      R.Stage.card.readRenderTargetPixels(stage.pairs[0].sides[0].page, 0, 0, w, h, d)
      const x = c.getContext('2d'), p = x.createImageData(w, h); for (let y = 0; y < h; y++) p.data.set(d.subarray(4 * w * (h - 1 - y), 4 * w * (h - y)), 4 * w * y); for (let q = 3; q < p.data.length; q += 4) p.data[q] = 255; x.putImageData(p, 0, 0)
      const {see, line} = await import('/studio/see.js'); return [c.toDataURL('image/jpeg', .9), line(see(stage, p.data, w, h)), grown]
    }, [m, turn, tilt, aside, up, (glasses ? 52 : 85) * Math.PI / 180, time])
    await writeFile(`${out}/${pose.replaceAll(':', '_')}.jpg`, Buffer.from(r[0].split(',')[1], 'base64')); console.log(pose.padEnd(12), r[1]); grown += r[2]
  }
  const all = Date.now() - t0, s = v => (v / 1000).toFixed(1); console.log(`${poses.length} pictures after ${s(all)} s: ${s(ready)} for loading, ${s(grown)} for growing, ${s(all - ready - grown)} for drawing`, b.wrong)
} catch (e) { console.log('FAILED', e.message.slice(0, 900), b.wrong) } finally { await b.close() }
process.exit()
