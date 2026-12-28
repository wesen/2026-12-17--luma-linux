// Probe: does the walk's stereo stage (TwoEyes) draw scenery that the book grows by itself? Uses the merged library.
import {readFile, writeFile} from 'node:fs/promises'
const [probe, scene, out] = process.argv.slice(2), {open} = await import(probe + '/test/browser.mjs')      // node 02-grown.mjs PROBE/worlds SCENE OUTDIR, from the repository root
const code = await readFile('worlds/web/build/visits/book/scenes/' + scene + '.js', 'utf8'), b = await open({width: 1920, height: 600})
try {
  const got = await b.page.evaluate(async code => {
    const T = await import('/vendor/three.module.min.js'), R = await import('/lib/reverie.js'), one = await (async () => { globalThis.understorey = (await import('/lib/understorey.js')).understorey; return window.bench.build(code, {two: true}) })(), s = one.stage, view = {width: 960, height: 600, ipd: .063, x: 0, y: 0}
    const cam = new T.PerspectiveCamera(); cam.position.set(...s.settings.from); cam.lookAt(...s.settings.look); const head = {position: cam.position.clone(), quaternion: cam.quaternion.clone()}
    const gl = R.Stage.card, shot = (lends, ordered) => { s.lends = lends; R.Stage.ordered = ordered; s.left = null; s.dirtyShadow = true; s.hold(head, view, 1); s.sun(); s.world(0); s.world(1); s.present(head, view); const c = document.createElement('canvas'); c.width = 1920; c.height = 600; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(gl.domElement, 0, 0); return {d: x.getImageData(0, 0, 1920, 600).data, u: c.toDataURL('image/jpeg', .85)} }
    for (let i = 0; i < 40 && s.waiting; i++) await new Promise(r => setTimeout(r, 100))
    shot(false, true); const plain = shot(false, false), pre = shot(false, true), lent = shot(true, true), again = shot(false, false)
    const diff = (a, c, side) => { let n = 0, m = 0; for (let y = 0; y < 600; y++) for (let x = side * 960; x < side * 960 + 960; x++) { const i = 4 * (y * 1920 + x), d = Math.max(Math.abs(a[i] - c[i]), Math.abs(a[i+1] - c[i+1]), Math.abs(a[i+2] - c[i+2])); if (d > 8) n++; m += d } return {'% off by >8': +(n / 5760).toFixed(2), mean: +(m / 576000).toFixed(2)} }
    return {planted: !!s.planted, beds: s.layers.map(l => l.name + ':' + l.count), poured: !!s.poured, charted: !!s.charted, repeat: [diff(plain.d, again.d, 0), diff(plain.d, again.d, 1)], depthFirst: [diff(plain.d, pre.d, 0), diff(plain.d, pre.d, 1)], lentRight: [diff(plain.d, lent.d, 0), diff(plain.d, lent.d, 1)], glError: gl.getContext().getError(), url: {plain: plain.u, pre: pre.u, lent: lent.u}}
  }, code)
  for (const [k, u] of Object.entries(got.url)) await writeFile(out + '/grown-' + scene + '-' + k + '.jpg', Buffer.from(u.split(',')[1], 'base64')); delete got.url
  console.log(scene, JSON.stringify(got), 'page errors', JSON.stringify(b.wrong.slice(0, 3)))
} catch (e) { console.log(scene, 'FAILED', String(e.message).slice(0, 900), b.wrong.slice(0, 3)) } finally { await b.close() }
process.exit()
