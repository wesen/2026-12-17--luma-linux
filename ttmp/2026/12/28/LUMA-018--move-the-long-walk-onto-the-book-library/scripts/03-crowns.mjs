// Book models drawn by the walk's renderer on the merged library, with reduced or full distant forms.
import {writeFile} from 'node:fs/promises'
const [probe, out, full] = process.argv.slice(2), {open} = await import(probe + '/test/browser.mjs')      // node 03-crowns.mjs PROBE/worlds OUTDIR [full]
const b = await open({width: 1920, height: 600})
try {
  const got = await b.page.evaluate(async full => {
    const root = '/lib/'; await import('/lib/even.js')
    const B = await import(root + 'reverie.js'); await B.compiler(); const {understorey} = await import(root + 'understorey.js')
    const R = await import('/lib/reverie.js'); await R.compiler()
    const T = await import('/vendor/three.module.min.js'), {Vast} = await import('/luma/vast.js'), V = await import('/luma/valley.js'), {KINDS} = await import('/luma/cast.js'), {LOOKS} = await import('/luma/looks.js')
    const place = B.bare.valley({seed: 7}), tin = place.in(B.tin.or(B.reed)).who, und = place.in(understorey).who
    const pick = (who, role, name) => who.find(q => !q.fill && q.role === role && (!name || q.name === name)).asset(), fine = (t, d) => t.detail ? t.detail(d) : t
    const donors = {tinlamp: pick(tin, 'lamp'), lamppost: pick(und, 'lamp'), boiler: pick(tin, 'dwelling'), tank: pick(und, 'dwelling'), cablegate: pick(und, 'gate'), legtree: pick(und, 'landmark')}
    const kinds = {own: {...KINDS.lamp}}; for (const [n, p] of Object.entries(donors)) kinds[n] = {layer: 'large', variants: 1, make: (i, d) => full ? p : fine(p, d)}
    const m = V.MIDDLES[V.CHAPTERS.findIndex(c => c.id === 'pasture')], w = V.wayAt(m), a = V.wayAt(m + 14), turn = Math.atan2(w.x - a.x, w.z - a.z), f = [-Math.sin(turn), -Math.cos(turn)], s = [Math.cos(turn), -Math.sin(turn)]
    const at = (ahead, side, t = 0) => [w.x + f[0] * ahead + s[0] * side, w.z + f[1] * ahead + s[1] * side, turn * 180 / Math.PI + t], palette = V.CHAPTERS.find(c => c.id === 'pasture').palette
    const fixed = [['own', at(6, -3.6)], ['tinlamp', at(6, -1.9)], ['lamppost', at(8, .6)], ['boiler', at(15, -9)], ['tank', at(17, 8)], ['cablegate', at(38, -3)], ['legtree', at(85, 20)]].map(([kind, at]) => ({kind, at, size: 1, palette}))
    const view = {width: 960, height: 600, ipd: .063, x: 0, y: 0}, away = {at: {x: 9999, y: 0, z: 9999}, on: false}
    const stage = new Vast(R.place('Spore Reach').water(0, ({aslant}) => aslant.power(5).mix('water', 'haze')).lens(50).extent(24).motes(200).skyline({hills: .55}), {kinds, table: {}, fixed, clear: () => 1e9}); stage.settings.style = LOOKS.ink
    for (const _ of stage.scenery.prepare()); stage.scenery.settle(); while (!stage.grow(50, w.x, w.z));
    const head = {position: new T.Vector3(w.x, stage.heights.at(w.x, w.z) + 1.65, w.z), quaternion: new T.Quaternion().setFromEuler(new T.Euler(.1, turn, 0, 'YXZ'))}; stage.sky = V.skyAt(w.part)
    for (let k = 0; k < 8; k++) { stage.hold(head, view, 1); stage.tick(2 + k / 60, 1 / 60, away) } stage.hold(head, view, 1); stage.sun(); stage.world(0); stage.world(1); stage.present(head, view)
    const c = document.createElement('canvas'); c.width = 960; c.height = 600; c.getContext('2d').drawImage(R.Stage.card.domElement, 0, 0); const walk = c.toDataURL('image/png')
    // The same six models, drawn by the book's own renderer on flat ground.
    const flat = {tinlamp: [-1.9, -6], lamppost: [.6, -8], boiler: [-9, -15], tank: [8, -17], cablegate: [-3, -38], legtree: [20, -85]}
    let row = B.part('row'); for (const [n, p] of Object.entries(donors)) row = row.emit(p, B.points([flat[n]]))
    let book; try { const where = B.place(palette).ground(0).from(0, 1.65, 0).look(0, 3.2, -15).lens(50), st = where.state, graph = B.compile(row, {seed: 7, ground: 0}), S = new B.Stage(where); S.session = B.sessionFor({part: row, where}, graph, {height: B.reader(0), land: 0, water: -Infinity}); S.show(graph); S.tick(2, 1 / 60, away); const k = document.createElement('canvas'); k.width = 960; k.height = 600; S.dirtyShadow = true; S.draw(k, 960, 600); book = k.toDataURL('image/png') } catch (e) { book = 'FAILS ' + e.message + ' ' + (e.stack ?? '').split('\n').slice(1, 4).join(' ') }
    return {walk, book, palette}
  }, !!full)
  await writeFile(`${out}/crowns-${full ? 'full' : 'reduced'}.png`, Buffer.from(got.walk.split(',')[1], 'base64'))
  if (got.book.startsWith('data:')) await writeFile(out + '/crowns-book.png', Buffer.from(got.book.split(',')[1], 'base64')); else console.log('book picture:', got.book.slice(0, 600))
  console.log('palette', got.palette, 'page errors', b.wrong.slice(0, 5))
} catch (e) { console.log('FAILED', String(e.message).slice(0, 1500)) } finally { await b.close() }
process.exit()
