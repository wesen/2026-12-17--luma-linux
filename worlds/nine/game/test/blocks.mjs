// Blocks (site/lib/blocks.js): a place with .blocks() looks like one without, also after somebody has left it or come into it, and it takes fewer triangles and orders.
// node test/blocks.mjs [folder for pictures]
import { serve, open } from './shot.mjs'
import fs from 'node:fs'
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 640, height: 400 } }), bad = []
p.on('console', m => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) bad.push(m.text().slice(0, 300)) }); p.on('pageerror', e => bad.push('PAGEERROR ' + e.message.slice(0, 300)))
await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
let failed = 0; const ok = (name, yes, more = '') => { if (!yes) failed++; console.log((yes ? 'ok   ' : 'FAIL ') + name, more) }
// Stones, a wall with a color of its own on some corners, boards, mushrooms that glow, and a lamp that swings.
const code = `const wall = tube([[-9, 0, -9], [0, 2.4, -12], [9, 0, -9]], 0.7).sides(10)
show(part('yard')
  .emit(part('stone').shape(({ i }) => stone({ width: 1.6, height: 1.2, depth: 1.2, seed: i % 5 })).marks('stone').tint('stone').fade('petal').turn(({ i }) => 67 * i), scatter(24, { radius: 16, apart: 1 }))
  .emit(part('wall').shape(wall).marks('mossy').tint('wood'), one())
  .emit(part('board').shape(box({ width: 2, height: 0.12, depth: 0.4 })).marks('bark').tint('barkHi').turn(90), points(Array.from({ length: 16 }, (_, i) => [0, 9 - 0.8 * i])))
  .emit(kit.toadstool(), scatter(14, { radius: 12 }))
  .emit(kit.boulder(), points([[-7, -3], [30, -40], [-34, -52], [60, -90]]))
  .emit(part('post').shape(tube([[0, 0, 0], [0, 3, 0]], 0.1)).tint('ink').emit(part('lamp').shape(orb({ size: 0.5 })).tint('light').glow(1).lift(live(({ t }) => 0.2 * Math.sin(t))), tip()), points([[5, 2]])),
  place('Moss Cathedral').ground(0).from(10, 7, 16).look(0, 1, -4).lens(50).sun(-50, 40).mist(0.3)WHERE)`
const show = async where => p.evaluate(async code => { await shoot(code, 640, 400) }, code.replace('WHERE', where))
const draw = name => p.evaluate(() => { const st = last; st.dirtyShadow = true; st.tick(2, 0, { at: { x: 99, y: 0, z: 99 } }); st.draw(document.getElementById('c'), 640, 400); st.draw(document.getElementById('c'), 640, 400); const c = document.createElement('canvas'); c.width = 640; c.height = 400; const g = c.getContext('2d'); g.drawImage(document.getElementById('c'), 0, 0); return { px: Array.from(g.getImageData(0, 0, 640, 400).data), sent: st.told.sent, orders: st.told.orders, blocks: st.blocks ? st.blocks.small.size : 0, waiting: st.blocks?.waiting ?? 0 } }).then(async r => { if (process.argv[2]) await p.locator('#c').screenshot({ path: `${process.argv[2]}/${name}.png` }); return r })
const apart = (a, b) => { let sum = 0, far = 0; for (let i = 0; i < a.px.length; i += 4) { const d = Math.max(...[0, 1, 2].map(k => Math.abs(a.px[i + k] - b.px[i + k]))); sum += d; far += d > 60 } return [sum / (a.px.length / 4), far / (a.px.length / 4)] }
const settle = async () => { for (let k = 0; k < 200 && await p.evaluate(() => last.blocks?.waiting ?? 0); k++) await p.waitForTimeout(150) }
await show(''); const plain = await draw('plain')
await p.evaluate(async () => { (await import('/site/lib/helpers.js')).helpers.many = 1 }); await show('.blocks(12)'); const before = await draw('before'); await settle(); const poured = await draw('poured')
ok('while the blocks are made, everything is drawn as usual', apart(plain, before)[0] < .5, apart(plain, before).map(v => v.toFixed(4)).join(' ')); ok('there are blocks', poured.blocks > 8 && !poured.waiting, `${poured.blocks} blocks`)
{ const [mean, share] = apart(plain, poured); ok('the picture is nearly the same', mean < 7 && share < .03, `mean difference ${mean.toFixed(2)} of 255, ${(100 * share).toFixed(2)} % of the pixels are clearly different`) } ok('it is cheaper', poured.sent < .8 * plain.sent && poured.orders <= plain.orders, `${plain.sent} triangles in ${plain.orders} orders, then ${poured.sent} in ${poured.orders}`)
// Somebody leaves, one after the other, and comes back.
const gone = await p.evaluate(() => { const st = last, b = [...st.blocks.small.values()].find(b => b.nodes.some(n => n.name === 'stone') && b.nodes.length > 2), n = b.nodes.find(n => n.name === 'stone'); window.kid = n; const rest = b.nodes.filter(q => q !== n); st.leave([n]); st.flush(); return [!st.blocks.small.has(b.key), rest.every(q => q.slot && st.meshes.get(q.slot[0]).nodes[q.slot[1]] === q), !n.slot] }); ok('whoever leaves opens his block, and the others stand for themselves again', gone.every(Boolean), gone.join())
const less = await draw('left'); await p.evaluate(() => { last.enter([kid]); last.flush() }); const again = await draw('again'); ok('and when he is back, the picture is as before', apart(poured, again)[0] < 2 && apart(poured, less)[0] > 0, apart(poured, again).map(v => v.toFixed(4)).join(' '))
await p.evaluate(() => { last.show(last.graph) }); await settle(); const whole = await draw('whole'); ok('the next time everything is shown, there are blocks everywhere', whole.blocks === poured.blocks && !whole.waiting && apart(poured, whole)[0] < .5, `${whole.blocks} blocks`)
const named = await p.evaluate(() => { const st = last; let all = 0, right = 0; for (const b of st.blocks.small.values()) b.nodes.forEach((n, k) => { all++; const v = Number((BigInt((b.first + k) * 32 + 31) * 5184445n) & 8388607n) / 8388608; right += st.whose(Math.fround(v))?.node === n }); return [right, all] }); ok('every number leads to its thing', named[0] === named[1], named.join(' of '))
ok('no errors', !bad.length, bad.join(' | ')); await b.close(); s.close(); console.log(failed ? `${failed} failed` : 'blocks: all fine'); process.exitCode = failed ? 1 : 0
