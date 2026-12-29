// Photographs the walk at eye height. From worlds/:  node studio/look.mjs <folder> [--glasses] [--time <seconds>] [--try <file> <old text> <new text>] [--find <name>] [--own <chapter>] [--friend] ... pose ...
// --try: what if this text of a program were another one? The browser gets the changed text, and the file stays as it is. So one can try several values at the same time.
// --find: how well does one see this thing from each pose? <name> is a kind of FIXED or a name of PLACES. It takes the picture again without it, and says how large it is, where it lies, how bright and what color it is beside what is around it.
// --own: the same for everything that stands in `things` and `living` of a chapter, as one table: how much of each picture it covers, in percent. What covers less than half a percent everywhere is not seen by anybody, unless it glows. The main thing of a picture covers 3 or more.
// --friend: the small one with the lamp is there as well, where the story has it: it runs ahead, stops beside the trail five meters before you, and looks back. In the dark it is gone (story.ts). A visitor never sees a place without it.
// --walked: you have not fallen from the sky, but have walked here. Your footprints are in the snow, and there are rings on the water around your last steps.
// --time: what the world looks like so many seconds later. For everything that moves: clouds, mist, animals. 3 if you do not say it.
// pose: meters[:turn[:tilt[:aside[:up]]]]   turn: degrees to the right of the way, as for the sun and for rooms. Below 0 is to the left. tilt: degrees up. aside: meters to the right. up: meters above the eyes.
// 85 degrees is the picture of the window, 52 the one of the glasses. One browser for all poses, so that a walk of 12 pictures takes some seconds.
import './help.mjs'
import {mkdir, readFile, writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const args = process.argv.slice(2), tries = []; for (let i; (i = args.indexOf('--try')) >= 0;) tries.push(args.splice(i, 4).slice(1))
const take = n => { const i = args.indexOf(n); if (i < 0) return false; args.splice(i, 1); return true }
const fi = args.indexOf('--find'), find = fi < 0 ? null : args.splice(fi, 2)[1]
const oi = args.indexOf('--own'), own = oi < 0 ? null : args.splice(oi, 2)[1], covers = []
const time = args.includes('--time') ? +args.splice(args.indexOf('--time'), 2)[1] : 3, glasses = take('--glasses'), friend = take('--friend'), walked = take('--walked'), [out, ...poses] = args, {open} = await import(resolve('test/browser.mjs')), b = await open({width: 1280, height: 800})
for (const file of new Set(tries.map(q => q[0]))) await b.page.route('**/' + file, async r => { let text = await readFile(file, 'utf8'); for (const [f, was, now] of tries) if (f === file) { const often = text.split(was).length - 1; if (often !== 1) throw new Error(`this text stands ${often} times in ${f}, and not once: ${was}`); text = text.replace(was, () => now) } await r.fulfill({contentType: 'text/javascript', body: text}) })
await mkdir(out, {recursive: true}); const t0 = Date.now(); let ready = 0, grown = 0
try {
  const stops = [...new Set(poses.map(p => +p.split(':')[0]))]
  await b.page.evaluate(async stops => { window.S = await (await import('/test/spot.js')).spot('', stops, 'ink', { quick: true }) }, stops)
  if (friend) await b.page.evaluate(async () => {
    const [{ part, points }, { friend }] = await Promise.all(['/lib/core.js', '/luma/cast.js'].map(p => import(p))), place = window.S.stage.add('companion', part('companion place').emit(friend(), points([[0, 0]])), { at: [0, 0], radius: 5, palette: 'Lantern Marsh', always: true }); window.friend = place.graph.find('wick')[0]
  })
  // The nine hundred who rise when the small one comes back. In the walk they wake up when somebody comes near, so whoever stands here has woken all of them on the way.
  if (friend) await b.page.evaluate(async stops => {
    const { V, stage } = window.S, from = V.MIDDLES[V.CHAPTERS.findIndex(c => c.id === 'bloom')] - 66; if (!stops.some(m => m > from - 24)) return
    const [{ Swarm, lampsOf }, { clear }] = await Promise.all(['/luma/vast.js', '/luma/cast.js'].map(p => import(p))); stage.scenery.formsOf('spark')
    const swarm = new Swarm(stage.scenery, 'spark', lampsOf(from, clear)); window.crowd = (m, time) => {
      swarm.reset(); for (let q = from - 8; q <= m; q += 6) { const w = V.wayAt(q); for (const s of swarm.all) if (Math.hypot(s.x - w.x, s.z - w.z) < 24) { s.called = true; s.late = 0; s.up = 1 } }
      const w = V.wayAt(m); swarm.step(time, 0, w.x, w.z, m > from - 8, V.LENGTH - m < 52 ? .5 : 0)
    }
  }, stops)
  ready = Date.now() - t0
  for (const pose of poses) {
    const [m, turn = 0, tilt = -3, aside = 0, up = 0] = pose.split(':').map(Number)
    const r = await b.page.evaluate(async ([m, turn, tilt, aside, up, diagonal, time, find, own, walked]) => {
      const s = window.S, {stage, R} = s, view = {width: 1280, height: 800, ipd: 0, x: 0, y: 0, diagonal}; stage.single = true
      const began = performance.now(); if (window.at !== m) { s.go(m, view, 1); window.at = m } const grown = performance.now() - began
      const head = s.head(m, {turn: -turn * Math.PI / 180, tilt: tilt * Math.PI / 180, aside, up})
      if (window.friend) {
        const { V } = s, middle = id => V.MIDDLES[V.CHAPTERS.findIndex(c => c.id === id)], gone = m > middle('dark') - 38 && m < middle('bloom') - 74, asleep = m < 6, shows = asleep || gone ? null : V.showsAt(m), quiet = Math.min(V.quietAt(m + 5.5), shows?.light ?? 1), [x, z] = shows ? [shows.x, shows.z] : asleep ? V.spotOf(8, 2.6) : gone ? V.spotOf(middle('dark') - 35, 1.1) : V.spotOf(Math.min(V.LENGTH, m + 5.5), 1.35), p = head.position
        Object.assign(window.friend.self, { heading: shows ? shows.heading : Math.atan2(p.x - x, p.z - z), light: asleep || gone ? 0 : .77 * quiet, ready: asleep || gone ? 0 : .3 + .7 * quiet }); Object.assign(window.friend.self.at, { x, y: Math.max(stage.heights.at(x, z), -.05), z })
      }
      window.crowd?.(m, time + 60)
      if (walked) { stage.trail_ = []; stage.rings_ = []; for (let k = 22; k >= 0; k--) { const [x, z] = s.V.spotOf(m - .74 * k - .3, aside), at = time - .53 * k - .25; stage.heights.at(x, z) > -.05 ? stage.step(x, z, at) : stage.wade(x, z, at) } }
      for (let k = 0; k < 3; k++) { stage.hold(head, view, 1); stage.lampsAt = -1e9; stage.tick(time + k / 60, 1 / 60, {at: {x: 9999, y: 0, z: 9999}, on: false}); stage.sun(); stage.world(0) }
      const grab = () => {
        const {w, h} = stage.held_, d = new Uint8Array(4 * w * h), c = document.createElement('canvas'); c.width = w; c.height = h
        R.Stage.card.readRenderTargetPixels(stage.pairs[0].sides[0].page, 0, 0, w, h, d)
        const x = c.getContext('2d'), p = x.createImageData(w, h); for (let y = 0; y < h; y++) p.data.set(d.subarray(4 * w * (h - 1 - y), 4 * w * (h - y)), 4 * w * y); for (let q = 3; q < p.data.length; q += 4) p.data[q] = 255; x.putImageData(p, 0, 0)
        return {p, w, h, url: c.toDataURL('image/jpeg', .9)}
      }
      const one = grab(); let said = ''
      if (find) {
        const place = stage.places.get(find), ones = place ? [] : (stage.scenery.single ?? []).filter(o => o.fixed.kind === find), seen = ones.map(o => o.seen)
        if (place) { place.hidden = true; stage.setSeen(place, false); stage.scenery.news++ }
        else for (const o of ones) o.seen = -1
        if (!place) stage.scenery.news++
        if (place || ones.length) { stage.sun(); stage.world(0); const two = grab(), a = one.p.data, b = two.p.data, w = one.w, h = one.h; let n = 0, sx = 0, sy = 0, r1 = 0, g1 = 0, b1 = 0, r2 = 0, g2 = 0, b2 = 0
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = 4 * (y * w + x), dr = Math.abs(a[i] - b[i]), dg = Math.abs(a[i + 1] - b[i + 1]), db = Math.abs(a[i + 2] - b[i + 2]); if (Math.max(dr, dg, db) > 8) { n++; sx += x; sy += y; r1 += a[i]; g1 += a[i + 1]; b1 += a[i + 2]; r2 += b[i]; g2 += b[i + 1]; b2 += b[i + 2] } }
          const share = 100 * n / w / h
          if (n && share >= .01) {
            const l1 = (.299 * r1 + .587 * g1 + .114 * b1) / n, l2 = (.299 * r2 + .587 * g2 + .114 * b2) / n, delta = l1 - l2, bright = delta > 10 ? 'much brighter' : delta > 2.5 ? 'a little brighter' : delta < -10 ? 'much darker' : delta < -2.5 ? 'a little darker' : null
            const s1 = r1 + g1 + b1, s2 = r2 + g2 + b2, cd = s1 > 1 && s2 > 1 ? (Math.abs(r1 / s1 - r2 / s2) + Math.abs(g1 / s1 - g2 / s2) + Math.abs(b1 / s1 - b2 / s2)) : 0, color = cd < .06 ? 'of nearly the same color' : cd < .17 ? 'of a slightly different color' : 'of another color'
            const light = bright ? `${bright} than what is around it` : 'nearly as bright as what is around it'
            said = `${find}: ${share.toFixed(1)}% of the picture, ${Math.round(100 * sx / n / w)}% from the left and ${Math.round(100 * sy / n / h)}% from the top. ${light[0].toUpperCase() + light.slice(1)}, and ${color}.`
          } else said = `${find}: one does not see it from here.`
          if (place) { place.hidden = false; stage.setSeen(place, true); stage.scenery.news++ } else { ones.forEach((o, i) => o.seen = seen[i]); stage.scenery.news++ }
        } else said = `${find}: one does not see it from here.`
      }
      // Takes one kind of thing away, draws again, and counts what has changed.
      const cover = {}
      if (own) {
        const p = (await import('/luma/places/index.js')).places[own] ?? {}, names = [...new Set([...(p.things ?? []).map(t => t[0]), ...Object.keys(p.living ?? {})])], a = one.p.data
        for (const name of names) {
          const place = stage.places.get(name), ones = place ? [] : (stage.scenery.single ?? []).filter(o => o.fixed.kind === name), seen = ones.map(o => o.seen); if (!place && !ones.length) { cover[name] = 0; continue }
          if (place) { place.hidden = true; stage.setSeen(place, false) } else for (const o of ones) o.seen = -1
          stage.scenery.news++; stage.world(0); const b = grab().p.data; let n = 0; for (let i = 0; i < a.length; i += 8) if (Math.abs(a[i] - b[i]) > 8 || Math.abs(a[i + 1] - b[i + 1]) > 8 || Math.abs(a[i + 2] - b[i + 2]) > 8) n++
          cover[name] = 800 * n / a.length; if (place) { place.hidden = false; stage.setSeen(place, true) } else ones.forEach((o, i) => o.seen = seen[i]); stage.scenery.news++
        }
        stage.world(0)
      }
      const {see, line} = await import('/studio/see.js')
      return [one.url, find ? said : line(see(stage, one.p.data, one.w, one.h)), grown, cover]
    }, [m, turn, tilt, aside, up, (glasses ? 52 : 85) * Math.PI / 180, time, find, own, walked])
    await writeFile(`${out}/${pose.replaceAll(':', '_')}.jpg`, Buffer.from(r[0].split(',')[1], 'base64')); console.log(pose.padEnd(12), r[1]); grown += r[2]; covers.push(r[3])
  }
  if (own && covers.length) {
    const names = Object.keys(covers[0]), wide = Math.max(8, ...names.map(n => n.length)), num = v => v < .05 ? '.' : v < 10 ? v.toFixed(1) : v.toFixed(0), most = n => Math.max(...covers.map(c => c[n])), none = names.filter(n => most(n) < .5)
    if (names.length) { console.log(`\nHow much of each picture do your things cover, in percent?\n${''.padEnd(wide)} ${poses.map(p => p.split(':').slice(0, 2).join(':').padStart(9)).join('')}`); for (const n of names.sort((a, b) => most(b) - most(a))) console.log(n.padEnd(wide), covers.map(c => num(c[n]).padStart(9)).join('')) }
    if (none.length) console.log(`-> Nobody sees these in any of the pictures, whatever you think that you see there: ${none.join(', ')}. Make them larger, bring them closer, or leave them out.`)
  }
  const all = Date.now() - t0, s = v => (v / 1000).toFixed(1); console.log(`${poses.length} pictures after ${s(all)} s: ${s(ready)} for loading, ${s(grown)} for growing, ${s(all - ready - grown)} for drawing`, b.wrong)
} catch (e) { console.log('FAILED', e.message.slice(0, 900), b.wrong) } finally { await b.close() }
process.exit()
