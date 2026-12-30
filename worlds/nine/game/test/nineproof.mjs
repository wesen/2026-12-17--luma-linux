// The proof of the look of Ninety-Nine on its small stage, with the real renderer: node test/nineproof.mjs OUTDIR [states] [views] [W H]          states: night,lantern,red,morning,dread   scenes: all or house,gates,tree,face,eyes
import fs from 'node:fs'
import { open, serve } from './shot.mjs'
const [,, out = '/tmp/nine', states = 'night,lantern,red,morning,dread', views = 'all', w = '1280', h = '800'] = process.argv, { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: +w, height: +h } }), T0 = Date.now(), say = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0) + ' s', ...a); fs.mkdirSync(out, { recursive: true })
p.on('console', m => { if (!/GPU stall|Automatic fallback|Failed to load|parallel_shader/.test(m.text())) say('[page]', m.text().slice(0, 1500)) }); p.on('pageerror', e => say('[error]', (e.stack ?? e.message).slice(0, 900)))
await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
await p.evaluate(async () => {
  const R = await import('/site/lib/reverie.js'), { partAndPlace } = await import('/site/lib/judge.js'), { proof } = await import('/site/lib/ninestage.js'), c = document.getElementById('c'), far = { at: { x: 99, y: 0, z: 99 }, on: false }; let t = 2, st = null, dark = null, view = null
  window.make = async (scene, lantern) => { st?.dispose(); const q = await proof({ scene, lantern }), got = partAndPlace(q.thing, q.where), s = got.where.state, g = R.compile(got.part, { seed: s.seed, ground: s.ground ?? s.base, habitat: s.habitat }); st = window.last = new R.Stage(got.where); st.show(g); dark = q.dark; view = q.view }
  window.look = (state, w, h) => {
    const v = view, lantern = state === 'lantern', to = v.look.map((q, i) => q - v.from[i]), l = Math.hypot(...to); Object.assign(dark, { hour: { red: 4, morning: 12 }[state] ?? 2, oxen: state === 'red' ? 1 : 0, dread: state === 'dread' ? .85 : 0, rain: state === 'morning' ? 0 : 1, eyes: 1 }); Object.assign(dark.lamp, { on: lantern, power: lantern ? 1 : 0, at: v.lamp, to: to.map(q => q / l) })
    st.eyes = { from: v.from, look: v.look, lens: v.lens ?? 58, exact: true }; for (let i = 0; i < 4; i++) { t += .1; st.tick(t, .1, far); dark.eyes = 1; st.draw(c, w, h) } return { sent: st.told.sent, orders: st.told.orders }
  }
}); say('ready')
for (const v of (views === 'all' ? 'house,gates,tree,face,eyes' : views).split(',')) for (const lantern of [false, true]) { const list = states.split(',').filter(k => (k === 'lantern') === lantern); if (!list.length) continue; try { await p.evaluate(([v, l]) => make(v, l), [v, lantern]) } catch (e) { say(v, 'FAILED', e.message.slice(0, 900)); continue } for (const k of list) { try { const r = await p.evaluate(([k, w, h]) => look(k, w, h), [k, +w, +h]); await p.locator('#c').screenshot({ path: `${out}/${v}-${k}.png` }); say(v, k, JSON.stringify(r)) } catch (e) { say(v, k, 'FAILED', e.message.slice(0, 900)) } } }
await b.close(); s.close(); process.exit(0)
