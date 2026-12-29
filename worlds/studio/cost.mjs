// What does a picture for the glasses cost on the graphics chip? Milliseconds for each eye, the median of several, with the longest passes. From worlds/:
//   node studio/cost.mjs [--try <file> <old text> <new text>] pose ...          pose: meters[:turn[:tilt]], as for look.mjs. Do not run it beside anything else that draws.
import './help.mjs'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const args = process.argv.slice(2), tries = []; for (let i; (i = args.indexOf('--try')) >= 0;) tries.push(args.splice(i, 4).slice(1))
const {open} = await import(resolve('test/browser.mjs')), b = await open({width: 1920, height: 1200})
for (const file of new Set(tries.map(q => q[0]))) await b.page.route('**/' + file, async r => { let text = await readFile(file, 'utf8'); for (const [f, was, now] of tries) if (f === file) { if (text.split(was).length !== 2) throw new Error('not exactly once in ' + f + ': ' + was); text = text.replace(was, () => now) } await r.fulfill({contentType: 'text/javascript', body: text}) })
try {
  await b.page.evaluate(async stops => { window.S = await (await import('/test/spot.js')).spot('', stops) }, [...new Set(args.map(p => +p.split(':')[0]))])
  for (const pose of args) console.log(pose.padEnd(12), await b.page.evaluate(async ([m, turn = 0, tilt = -3]) => {
    const s = window.S, {stage} = s, view = {width: 1920, height: 1200, ipd: .063, x: 0, y: 0}, far = {at: {x: 9999, y: 0, z: 9999}, on: false}, middle = l => [...l].sort((a, b) => a - b)[l.length >> 1]; stage.single = false
    if (window.at !== m) { s.go(m, view, 1); window.at = m }
    const head = s.head(m, {turn: -turn * Math.PI / 180, tilt: tilt * Math.PI / 180}), rows = [[], [], []], took = []
    for (let k = 0; k < 14; k++) { stage.hold(head, view, 1); stage.tick(3 + k / 60, 1 / 60, far); const t = performance.now(), asks = [s.time(() => stage.sun()), s.time(() => stage.world(0)), s.time(() => stage.world(1))]; took.push(performance.now() - t); for (const [i, a] of asks.entries()) rows[i].push(await a()) }
    const of = rows.map(l => middle(l.slice(4).map(r => r.all))), left = {}; for (const r of rows[1].slice(4)) for (const [k, v] of Object.entries(r)) if (k !== 'all') (left[k] ??= []).push(v)
    return `sun ${of[0].toFixed(2)}  left ${of[1].toFixed(2)}  right ${of[2].toFixed(2)}  together ${(of[0] + of[1] + of[2]).toFixed(2)} ms   processor ${middle(took).toFixed(1)} ms   left: ` + Object.entries(left).map(([k, l]) => [k, middle(l)]).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => k + ' ' + v.toFixed(2)).join(', ')
  }, pose.split(':').map(Number)))
} catch (e) { console.log('FAILED', e.message.slice(0, 700), b.wrong) } finally { await b.close() }
process.exit()
