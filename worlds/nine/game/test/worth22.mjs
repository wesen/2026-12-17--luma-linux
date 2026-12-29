// What is a program for one scene worth, beside one for all scenes? Both follow the same paths of the same picture, by turns, and the work of the card is counted.
// Here a processor plays the card, so its working time is counted (all threads of the process of the card), which other programs on this computer hardly change. On a computer with a real card, the clock on the wall is what counts.
// node test/worth22.mjs [demo,demo] [paths] [rounds]
import fs from 'node:fs'
import { serve, open } from './shot.mjs'
const [, , names = 'dyers-2,snow-1,eggs-1,flock-1', paths = 32, rounds = 3] = process.argv, { s, url } = await serve(), b = await open()
// The process of the card belongs to the browser that this program has opened, not to another one.
const all = () => fs.readdirSync('/proc').filter(d => /^\d+$/.test(d)).flatMap(d => { try { const st = fs.readFileSync(`/proc/${d}/stat`, 'utf8'), f = st.slice(st.lastIndexOf(')') + 2).split(' '); return [{ pid: +d, parent: +f[1], ticks: +f[11] + +f[12], line: fs.readFileSync(`/proc/${d}/cmdline`, 'utf8') }] } catch { return [] } })
const mine = () => { const list = all(), ours = new Set([process.pid]); for (let more = true; more;) { more = false; for (const p of list) if (!ours.has(p.pid) && ours.has(p.parent)) { ours.add(p.pid); more = true } } return list.filter(p => ours.has(p.pid) && p.line.includes('--type=gpu-process')) }
const middle = a => [...a].sort((x, y) => x - y)[a.length >> 1]
for (const name of names.split(',')) {
  const p = await b.newPage({ viewport: { width: 900, height: 600 } }), bad = []; p.setDefaultTimeout(900000); p.on('pageerror', e => bad.push(e.message.slice(0, 300))); await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
  await p.evaluate(async code => {
    const R = await import('/site/lib/reverie.js'), { Lightbox, fitting } = await import('/site/lib/lightbox.js'), { partAndPlace } = await import('/site/lib/judge.js'); let shown
    new Function(...Object.keys(R), 'show', `{${code}\n}`)(...Object.values(R), (a, c) => { shown = partAndPlace(a, c) })
    const st = shown.where.state, stage = new R.Stage(shown.where); stage.show(R.compile(shown.part, { seed: st.seed, ground: st.ground ?? st.base, habitat: st.habitat })); stage.tick(1.7, 0, { at: { x: 99, y: 0, z: 99 }, on: false }); stage.draw(document.createElement('canvas'), 480, 300)
    window.light = async (general, paths) => {
      fitting.general = general; const box = new Lightbox(stage, { ...(shown.exposure ?? R.expose(shown.part, shown.where).state), paths: paths + 1 }); await box.ready; box.begin(480, 300, 240, 150); while (box.number < 1) box.piece(1e6); box.numbers('light'); window.box = box; return !!box.words.general
    }
    window.follow = () => { const from = box.number, t = performance.now(); while (!box.done) box.piece(1e6); const sum = box.numbers('light').reduce((a, v) => a + v, 0), n = box.number - from; box.dispose(); return { paths: 240 * 150 * n, wall: performance.now() - t, sum } }
  }, fs.readFileSync(`src/demos/${name}.js`, 'utf8'))
  const runs = { own: [], all: [] }, sums = new Set()
  for (let k = 0; k < 2 * rounds; k++) {
    const general = (k + (k >> 1)) % 2 === 1; await p.evaluate(([g, n]) => light(g, n), [general, +paths]); const from = mine().reduce((n, q) => n + q.ticks, 0), r = await p.evaluate(() => follow()), ticks = mine().reduce((n, q) => n + q.ticks, 0) - from
    runs[general ? 'all' : 'own'].push(r.paths / (ticks / 100)); sums.add(r.sum.toPrecision(5))
  }
  const own = middle(runs.own), general = middle(runs.all), k = v => (v / 1000).toFixed(1); console.log(name.padEnd(10), `paths for a second of work, for this scene: ${runs.own.map(k).join(' ')} thousand, for all scenes: ${runs.all.map(k).join(' ')} thousand | ${(100 * (own / general - 1)).toFixed(0)}% | light ${[...sums].join(' ')}`, bad.join(' ')); await p.close()
}
await b.close(); s.close()
