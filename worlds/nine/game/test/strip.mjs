// Draw strips: several states of one scene as comic panels, and the cards of the sandbox shelf.
// node test/strip.mjs [name,name | kit]
import { serve, open } from './shot.mjs'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
const names = process.argv[2] ? process.argv[2].split(',') : fs.readdirSync('src/strips').map(f => f.replace('.mjs', ''))
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1000, height: 800 } }), sheet = await b.newPage({ viewport: { width: 1240, height: 900 }, deviceScaleFactor: 1.6 })
p.on('console', m => { if (!/GPU stall|Automatic fallback/.test(m.text())) console.log('[page]', m.text().slice(0, 500)) }); p.on('pageerror', e => console.log('[error]', e.message.slice(0, 500)))
await p.goto(url + '/test/shot.html'); await p.waitForFunction('window.ready')
await p.evaluate(async () => { window.atlas = (await import('/site/lib/atlas.js')).atlas })          // the large island, which is not among the names of the library
const draw = async (code, w, h) => { await p.evaluate(([c, w, h]) => shoot(c, w, h), [code, w, h]); return p.evaluate(() => document.querySelector('#c').toDataURL('image/png')) }
const webp = (png, out, q = 84) => { fs.writeFileSync('shots/strip.png', png); execFileSync('python3', ['-c', `from PIL import Image\nImage.open('shots/strip.png').save('${out}',quality=${q},method=6)`]) }
for (const name of names) {
  if (name === 'kit') {
    const at = { monolith: [4.6, 1.5], boulder: [2.2, .35], arch: [11, 2.4], canopy: [9.5, 3], pagoda: [6.6, 2], trumpet: [6.2, 2.1], fan: [3.4, 1.15], fiddlehead: [4.4, 1.3], medusa: [3.4, .9], pod: [2.6, .5], toadstool: [1.5, .35], reed: [4.2, 1.3], grass: [2.4, .5], lantern: [3.4, 1], traveler: [2.7, .75] }
    const tone = ['Spore Reach', 'Coral Sky', 'Opal Shallows', 'Pollen Noon', 'Glass Tundra', 'Vermilion Basin']
    let i = 0
    for (const [k, [far, up]] of Object.entries(at)) { const url = await draw(`show(part('card').emit(kit.${k}().size(1).tilt(0)${k === 'medusa' ? '.lift(1.6)' : ''}, points([[0,0]])), place('${tone[i++ % 6]}').from(${far * .35}, ${up + far * .22 + (k === 'medusa' ? 1 : 0)}, ${far}).look(0, ${up + (k === 'medusa' ? .7 : 0)}, 0).lens(40).planet(30, 60))`, 260, 260); webp(Buffer.from(url.split(',')[1], 'base64'), `site/posters/kit/${k}.webp`, 82) }
    // Parts that need something to grow on, or water.
    const hosted = {
      moss: [`part('card').emit(kit.arch({ span: 3.4, height: 2.2, thick: .5 })).emit(kit.moss({ size: .7 }), over('arch', 60))`, 4.6, 1.2], fungus: [`part('card').emit(kit.arch({ span: 3.4, height: 2.2, thick: .5 })).emit(kit.fungus(), over('arch', 22, { face: 'side', above: .4 }))`, 4.6, 1.2],
      vine: [`part('card').emit(kit.arch({ span: 4, height: 3, thick: .5 })).emit(kit.vine({ length: [1, 2.2] }), over('arch', 16, { face: 'down', above: 1.6 }))`, 6, 1.5], lily: [`part('card').emit(kit.lily(), scatter(9, { radius: 1.1, apart: .6 }))`, 2.6, 0, -.3], glider: [`part('card').emit(kit.glider().lift(1.2).turn(150).tilt(-14).edit('wing', w => w.tilt(64)))`, 3.4, 1.2],
    }
    for (const [k, [code, far, up, wet]] of Object.entries(hosted)) { const url = await draw(`show(${code}, place('${tone[i++ % 6]}')${wet ? `.ground(${wet}).water(0)` : ''}.from(${far * .35}, ${up + far * (wet ? .6 : .22)}, ${far}).look(0, ${up}, 0).lens(40).planet(30, 60))`, 260, 260); webp(Buffer.from(url.split(',')[1], 'base64'), `site/posters/kit/${k}.webp`, 82) }
    console.log('kit', Object.keys(at).length); continue
  }
  const { default: d } = await import(`../src/strips/${name}.mjs`), shots = []
  // below: true puts the labels below the pictures instead of over them.
  // tags: [[x, y, z, 'text', 'more text', 'color'], …] puts labels at points of the scene, in a panel that shows its whole picture.
  const tags = []
  // picture: a file, in place of code.
  for (const q of d.panels) { shots.push(q.picture ? 'data:image/png;base64,' + fs.readFileSync(q.picture).toString('base64') : await draw(q.code, d.w ?? 760, d.h ?? 560)); tags.push(!q.tags ? [] : await p.evaluate(list => list.map(([x, y, z, ...rest]) => { const v = last.camera.position.clone().set(x, y, z).project(last.camera); return [(v.x + 1) * 50, (1 - v.y) * 50, ...rest] }), q.tags)) }
  await sheet.goto(url + '/test/shot.html')
  await sheet.setContent(`<style>@font-face{font-family:Syne;src:url(${url}/site/fonts/syne.woff2);font-weight:400 800}body{margin:0;background:transparent}#s{display:grid;gap:9px;grid-template-columns:${d.cols ?? `repeat(${d.panels.length},1fr)`};width:1240px}div div{position:relative;border:3px solid #1d1838;background:#171233;overflow:hidden;aspect-ratio:${d.w ?? 760}/${d.h ?? 560}}img{width:100%;height:100%;object-fit:cover;display:block}span{position:absolute;left:0;top:0;background:#fffdf4;border-right:3px solid #1d1838;border-bottom:3px solid #1d1838;color:#1d1838;font:700 17px/1.25 Syne;padding:5px 12px 6px}b{position:absolute;transform:translate(-50%,-50%);background:#fffdf4;border:2.5px solid;border-radius:6px;color:#1d1838;font:700 16px/1.15 Syne;padding:3px 9px 4px;text-align:center;white-space:nowrap}small{display:block;font:600 13px/1.2 Syne}${d.below ? `div div{aspect-ratio:auto}img{height:auto;aspect-ratio:${d.w ?? 760}/${d.h ?? 560}}span{position:static;display:block;border:0;border-top:3px solid #1d1838;font-size:14.5px;padding:4px 10px 6px;white-space:nowrap}` : ''}</style><div id="s">${shots.map((u, i) => `<div style="${d.panels[i].style ?? ''}"><img src="${u}" style="object-position:${d.panels[i].at ?? '50% 50%'}">${d.panels[i].label ? `<span>${d.panels[i].label}</span>` : ''}${tags[i].map(([x, y, text, more = '', tone = '#1d1838']) => `<b style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;border-color:${tone}">${text}${more && `<small>${more}</small>`}</b>`).join('')}</div>`).join('')}</div>`)
  await sheet.evaluate(() => document.fonts.ready); await sheet.waitForTimeout(300)
  const png = await sheet.locator('#s').screenshot({ omitBackground: true }); webp(png, `site/figs/${name}.webp`)
  console.log(name, d.panels.length, 'panels', (fs.statSync(`site/figs/${name}.webp`).size / 1024).toFixed(0) + ' KB')
}
await b.close(); s.close()
