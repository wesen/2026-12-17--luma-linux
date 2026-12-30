// How many tiles does an endless scene have, and how many wait, after the walk of its still? node test/tilecheck.mjs scene [seconds]
import { serve, open } from './shot.mjs'; import fs from 'node:fs'
const [name, seconds = 9] = process.argv.slice(2), { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 640, height: 400 } })
p.on('pageerror', e => console.log('[error]', e.message.slice(0, 400))); await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
const code = fs.readFileSync(`src/demos/${name}.js`, 'utf8'), r = await p.evaluate(([c, sec]) => shoot(c, 480, 300, 1.7, {}, { seconds: sec }), [code, +seconds])
console.log(r, await p.evaluate(() => { const t = window.last.session.tiler, lines = [...window.last.graph.roaming].map(l => l.tiles.size); return { waiting: t.waiting, made: t.made, forgotten: t.forgotten, spent: t.spent, lines, late: t.late } }))
const t = await p.evaluate(() => { const T = window.last.session.tiler, list = []; for (let k = 0; k < 200 && T.waiting; k++) { const t0 = performance.now(), m = T.made; T.step(4); list.push([T.made - m, performance.now() - t0]) } return { steps: list.length, ms: list.reduce((a, q) => a + q[1], 0), made: T.made, waiting: T.waiting } })
console.log(t); await b.close(); s.close()
