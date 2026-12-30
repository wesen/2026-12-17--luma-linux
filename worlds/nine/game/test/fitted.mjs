// Every scene gets a program of its own for true light, made from the general one by leaving out what can never happen there (shrink.js, lightbox.js). Has anything been left out that was needed?
// Four programs follow the same paths, and three machines run them:
//   1. the general program, compiled as C++                                          what it writes is the measure
//   2. the program of the scene, compiled as C++                                     the same bits, because only branches and dead lines are gone
//   3. the program of the scene, with everything worked out once that is the same for a whole picture      within a thousandth
//   4. the same tree written down as JavaScript, which shares no compiler with the others                  within a thousandth
//   5. both programs on the graphics card of the browser (here: a processor that plays one)               within a thousandth
// node test/fitted.mjs [demo,demo] [paths]      CARD=demo,demo for the scenes of step 5, CARD= for none
import fs from 'node:fs'
import { shrunk, treeOf, inScript } from '../site/lib/shrink.js'
import { textOf } from '../site/lib/lightbox.js'
import { sceneOf, run } from './counts.mjs'
const SCENES = 'dyers-2,deep-1,flock-1,snow-1,eggs-1,beacon-1,drowned-1,dew-1,dew-2,vault-2,idol,crane,hall-1,ink-2,heaven-2,globe-1'
const [, , names = SCENES, paths = 4] = process.argv, card = process.env.CARD ?? 'dyers-2,drowned-1,heaven-2', f32 = v => Array.isArray(v) ? v.map(f32) : typeof v === 'number' ? Math.fround(v) : v
// How many of the paths brought the same bits, and how many the same light within a thousandth? Eight numbers for a path. The last one is a square, and is left out where it is only nearly the same.
const alike = (a, b) => { let same = 0, near = 0, n = 0; for (let i = 0; i < a.length; i += 8, n++) { let bits = true, off = 0, most = 0; for (let j = 0; j < 8; j++) { bits &&= Object.is(Math.fround(a[i + j]), Math.fround(b[i + j])); if (j < 7) { off = Math.max(off, Math.abs(a[i + j] - b[i + j])); most = Math.max(most, Math.abs(a[i + j])) } } same += bits; near += off <= 1e-3 * most + 1e-6 } return [same / n, near / n] }
const map = data => ({ data, wide: 4096 }), share = v => v === 1 ? 'all' : `${(100 * v).toFixed(2)}%`; let failed = 0
export function machine(text, sc) {          // the third machine, with the lists and the numbers of a scene
  const L = sc.L, none = { data: new Float32Array(4 * sc.W * sc.H), wide: sc.W }
  return inScript(treeOf(text))({ ...f32(Object.fromEntries(Object.entries(sc.values).map(([k, v]) => [k, f32(v)]))), ...mapsOf(L), was0: none, was1: none, number: 0, several: 1 })
}
export const mapsOf = L => ({ gridFrom: f32(L.grid.from), gridTo: f32(L.grid.to), gridLines: L.grid.lines, trisMap: map(L.tris), cornersMap: map(L.corners), copiesMap: map(L.copies), lampsMap: map(L.lamps), sidesMap: map(L.sides), doorsMap: map(L.doors), linesMap: map(L.lines) })
if (process.argv[1]?.endsWith('fitted.mjs')) {
  for (const name of names.split(',')) {
    const sc = sceneOf(name), general = textOf(sc.sky), given = sc.known.given, own = shrunk(general, given), once = shrunk(general, given, { once: true }), step = 8, size = t => `${t.split('\n').length} lines`
    const a = run(general, sc, { step, paths: +paths }), b = run(own.text, sc, { step, paths: +paths }), c = run(once.text, sc, { step, paths: +paths, values: once.work({ ...sc.values, ...mapsOf(sc.L) }) }), js = machine(own.text, sc), few = run(own.text, sc, { step: 40, paths: 2 }), d = []
    for (let p = 0; p < 2; p++) for (let y = 20; y < sc.H; y += 40) for (let x = 20; x < sc.W; x += 40) d.push(...js.draw(x, y, p))
    const [bits] = alike(a.out, b.out), [, once_] = alike(a.out, c.out), [, third] = alike(few.out, d), ok = bits === 1 && once_ > .999 && third === 1 && b.reads <= a.reads && c.reads <= a.reads; if (!ok) failed++
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(10)} ${a.paths} paths, the same bits: ${share(bits)} | with ${once.once.length} numbers worked out once, within a thousandth: ${share(once_)} | in JavaScript, ${d.length / 8} paths: ${share(third)} | ${size(own.text)} | ${a.reads.toFixed(0)} → ${c.reads.toFixed(0)} reads`)
  }
  if (card) {
    const { serve, open } = await import('./shot.mjs'), { s, url } = await serve(), b = await open()
    for (const name of card.split(',')) {
      const p = await b.newPage({ viewport: { width: 900, height: 600 } }), bad = []; p.on('pageerror', e => bad.push(e.message.slice(0, 600))); await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
      const r = await p.evaluate(async code => {
        const R = await import('/site/lib/reverie.js'), { Lightbox, fitting } = await import('/site/lib/lightbox.js'), { partAndPlace } = await import('/site/lib/judge.js'), out = []
        for (const general of [true, false]) {
          fitting.general = general; let shown; new Function(...Object.keys(R), 'show', `{${code}\n}`)(...Object.values(R), (a, c) => { shown = partAndPlace(a, c) })
          const st = shown.where.state, stage = new R.Stage(shown.where); stage.show(R.compile(shown.part, { seed: st.seed, ground: st.ground ?? st.base, habitat: st.habitat })); stage.tick(1.7, 0, { at: { x: 99, y: 0, z: 99 }, on: false }); stage.draw(document.createElement('canvas'), 320, 200)
          const box = new Lightbox(stage, { ...(shown.exposure ?? R.expose(shown.part, shown.where).state), paths: 8 }); await box.ready; box.begin(320, 200, 160, 100); while (!box.done) box.piece(1e6)
          out.push({ general: !!box.words.general, all: Object.fromEntries(['light', 'tint', 'shape', 'hint', 'looks'].map(k => [k, Array.from(box.numbers(k))])) }); box.dispose()
        }
        const [a, c] = out; return { kinds: [a.general, c.general], most: Object.fromEntries(Object.keys(a.all).map(k => { let off = 0, far = 0; for (let i = 0; i < a.all[k].length; i++) { const d = Math.abs(a.all[k][i] - c.all[k][i]); off = Math.max(off, d); if (d > 1e-3 * Math.abs(a.all[k][i]) + 1e-5) far++ } return [k, [off, far / a.all[k].length]] })) }
      }, fs.readFileSync(`src/demos/${name}.js`, 'utf8'))
      const ok = !bad.length && r.kinds[0] && !r.kinds[1] && Object.values(r.most).every(([, far]) => far < 1e-3); if (!ok) failed++
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(10)} on the card, 8 paths for each of 16,000 pixels: largest difference ${Object.entries(r.most).map(([k, [off]]) => `${k} ${off.toPrecision(2)}`).join(', ')} ${bad.join(' ')}`); await p.close()
    }
    await b.close(); s.close()
  }
  console.log(failed ? `${failed} failed` : 'every program does what the general one does'); process.exit(failed ? 1 : 0)
}
