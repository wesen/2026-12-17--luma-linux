// Nobody may see that something was left out: every scene is drawn with and without the sieve of the stage, from three sides, and the pictures have to be the same.
// node test/sieve.mjs [scene,scene]        without names: twelve scenes of different kinds
import { serve, open } from './shot.mjs'; import fs from 'node:fs'
const list = process.argv[2]?.split(',') ?? ['way-1', 'world-4', 'umbels', 'village-4', 'wild-forest', 'swarm-3', 'yawner-4', 'journey-4', 'lights-5', 'road-5', 'basin-4', 'watch']
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 640, height: 400 } }); let bad = 0
p.on('pageerror', e => { console.log('[error]', e.message.slice(0, 400)); bad++ }); await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
for (const name of list) {
  const code = fs.readFileSync(`src/demos/${name}.js`, 'utf8'); await p.evaluate(([c]) => shoot(c, 480, 300, 1.7), [code])
  const r = await p.evaluate(async () => {
    const { Stage } = await import('/site/lib/reverie.js'), st = window.last, c = document.querySelector('#c'), out = [], pixels = () => { st.dirtyShadow = true; st.draw(c, 480, 300); return c.getContext('2d').getImageData(0, 0, 480, 300).data }
    for (const turn of [0, 1.3, 3.3]) { st.orbit.turn = turn; Stage.sieves = false; const all = pixels(), whole = st.sent, orders = st.orders; Stage.sieves = true; const t = performance.now(), few = pixels(), drawn = st.sent, few_ = st.orders; let other = 0, most = 0; for (let i = 0; i < all.length; i++) if (all[i] !== few[i]) { other++; most = Math.max(most, Math.abs(all[i] - few[i])) } out.push({ turn, whole, drawn, other, most, orders, few: few_ }) }
    return out
  })
  for (const q of r) { if (q.other > 40) bad++; console.log(name.padEnd(12), 'turned by', q.turn, '| triangles', q.whole, 'drawn', q.drawn, (100 * q.drawn / q.whole).toFixed(0) + '%', '| orders', q.orders, q.few, '| other values', q.other, 'at most', q.most, q.other > 40 ? 'LOOK' : '') }
}
await b.close(); s.close(); console.log(bad ? bad + ' faults' : 'nobody can see a difference'); process.exit(bad ? 1 : 0)
