// Does a scene sound in a browser? node test/sound24.mjs harp-demo [seconds]   PAGE=… for another page
// An analyser listens to what goes to the loudspeaker. It says how loud it is, and which tone is the strongest.
import { serve, open } from './shot.mjs'
const [, , id = 'harp-demo', seconds = 4] = process.argv, { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1300, height: 900 } }), bad = []
p.on('console', m => { if (/error|warning/.test(m.type()) && !/404|favicon|GPU stall|WebGL|GL Driver/.test(m.text())) bad.push(m.text().slice(0, 300)) }); p.on('pageerror', e => bad.push('PAGEERROR ' + e.message.slice(0, 400)))
await p.goto(url + (process.env.PAGE ?? '/site/index.html')); await p.evaluate(q => document.getElementById(q).scrollIntoView({ block: 'center' }), id)
for (let k = 0; k < 90 && !await p.evaluate(q => document.getElementById(q).graph, id); k++) await p.waitForTimeout(400); await p.waitForTimeout(1500)
const base = process.env.PAGE ? '/dist' : '/site'
const ear = () => p.evaluate(async base => { const { sounding, Listening } = await import(base + '/lib/listen.js'), sp = sounding(); if (!sp.context) return { state: 'silent' }; if (!sp.tap) { sp.tap = sp.context.createAnalyser(); sp.tap.fftSize = 8192; sp.node?.connect(sp.tap) } const f = new Float32Array(4096), t = new Float32Array(8192); sp.tap.getFloatFrequencyData(f); sp.tap.getFloatTimeDomainData(t); let best = 0; for (let i = 3; i < 4096; i++) if (f[i] > f[best]) best = i; return { state: sp.state, why: sp.why, time: +sp.context.currentTime.toFixed(2), running: sp.context.state, level: +Math.sqrt(t.reduce((a, v) => a + v * v, 0) / t.length).toFixed(4), tone: Math.round(best * sp.context.sampleRate / 8192), news: sp.news, facts: Listening.current?.facts } }, base)
const box = await p.evaluate(q => { const r = document.querySelector(`#${q} .view canvas`).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height } }, id)
await p.click(`#${id} button[title^="Hear"]`); await p.waitForTimeout(1500); await ear(); await p.waitForTimeout(+(process.env.WAIT ?? 1500)); const short = r => JSON.stringify({ ...r, facts: r.facts && { ...r.facts, room: r.facts.room && { long: r.facts.room.long, open: r.facts.room.open }, news: undefined } })
console.log('before', short(await ear())); if (process.env.HIT) { const [x, y] = process.env.HIT.split(',').map(Number); await p.mouse.click(box.x + x * box.w, box.y + y * box.h) }
for (let k = 0; k < +seconds; k++) { await p.waitForTimeout(500); console.log(short(await ear()).slice(0, 420)) }
console.log(bad.length ? bad.slice(0, 6).join('\n') : 'no errors'); await p.screenshot({ path: 'shots/sound24.png' }); await b.close(); s.close()
