// Use the field guide as a reader would, and check what it does.
// node test/handsw.mjs                         everything
// node test/handsw.mjs notebook,habitat        only these parts: notebook, web, habitat, night, own, scenes, calm, paged
import { serve, open } from './shot.mjs'
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1300, height: 900 } })
const bad = []; p.on('console', m => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) bad.push(m.text().slice(0, 300)) }); p.on('pageerror', e => bad.push('PAGEERROR ' + e.message.slice(0, 300)))
await p.goto(url + '/site/index.html'); await p.evaluate(() => { window.__steady = 1 }); await p.waitForTimeout(2000)
let failed = 0
const wanted = process.argv[2]?.split(','), part = name => !wanted || wanted.includes(name)
const ok = (name, yes, more = '') => { if (!yes) failed++; console.log((yes ? 'ok   ' : 'FAIL ') + name, more) }
const go = async id => { await p.evaluate(q => document.getElementById(q).scrollIntoView({ block: 'center' }), id); for (let k = 0; k < 60 && !await p.evaluate(q => { const e = document.getElementById(q); return e.set || e.graph }, id); k++) await p.waitForTimeout(400); await p.evaluate(q => document.getElementById(q).scrollIntoView({ block: 'center' }), id); await p.waitForTimeout(1500) }
const text = sel => p.evaluate(q => document.querySelector(q)?.textContent, sel), G = '#fieldguide'
const slide = (sel, value) => p.evaluate(([q, v]) => { const i = document.querySelector(q); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })) }, [sel, value])
const type = (sel, change) => p.evaluate(([q, f]) => { const c = document.querySelector(q), t = new Function('t', 'return ' + f)(c.textContent.replace(/\n$/, '')); c.focus(); getSelection().selectAllChildren(c); document.execCommand('insertText', false, t) }, [sel, change])
// Many programs share this machine, so a scene may need long for a few steps. Wait until something is true, and give up after a minute.
const until = async (yes, seconds = 60) => { for (const end = Date.now() + seconds * 1000; Date.now() < end;) { if (await yes()) return true; await p.waitForTimeout(500) } return false }
const inView = name => p.evaluate(n => document.getElementById('fieldguide').scenes[0].graph.count(n), name)

if (part('notebook')) {
  await go('fieldguide')
  ok('it opens with a coneback', await inView('coneback') === 1 && /Coneback/.test(await text(G + ' h4')), await text(G + ' h4'))
  ok('its code ends with the line a reader would write', /draw\(coneback\(\{ size: 1, plates: 120, young: 0 \}\)\.act\(graze\(/.test(await text(G + ' .desk code')))
  { const before = await inView('plate'); await slide(G + ' .controls input[type=range]', .5); await p.waitForTimeout(900); ok('the slider for the size changes the last line', /draw\(coneback\(\{ size: 0\.5, plates: 120, young: 0 \}\)/.test(await text(G + ' .desk code')))
    await p.evaluate(() => { const i = document.querySelectorAll('#fieldguide .controls input[type=range]')[1]; i.value = 40; i.dispatchEvent(new Event('input', { bubbles: true })) }); await p.waitForTimeout(900); const after = await inView('plate'); ok('fewer plates', after < before / 2, `${before} → ${after}`) }
  { await type(G + ' .desk code', "t.replace(\".emit(body)\", \"\")"); await p.waitForTimeout(1200); ok('without its body the coneback has no plates', await inView('plate') === 0, `${await inView('plate')} plates`)
    await slide(G + ' .controls input[type=range]', .8); await p.waitForTimeout(900); ok('a slider keeps the edit', await inView('plate') === 0 && /size: 0\.8/.test(await text(G + ' .desk code')))
    await type(G + ' .desk code', "t.replace(\"part('feeler')\", \"part('feeler').tnit('red')\")"); await p.waitForTimeout(1200); ok('a mistake answers with a line and a hint', /Line \d+.*Did you mean \.tint/.test(await text(G + ' .problem')), await text(G + ' .problem'))
    await p.click(G + ' .controls .push:last-child'); await p.waitForTimeout(1200); ok('undo brings everything back', await inView('plate') > 60 && await p.evaluate(() => document.querySelector('#fieldguide .problem').hidden)) }
  { await p.click(G + ' .notebook button'); await p.waitForTimeout(1200); ok('a name in the notes leads to its page', /Seedling/.test(await text(G + ' h4')) && await inView('seedling') > 5, await text(G + ' h4')) }
  for (const group of ['Old growth', 'Giants', 'Small life', 'Remains', 'Old machines']) {
    await p.evaluate(g => [...document.querySelectorAll('#fieldguide .choice button')].find(b => b.textContent === g).click(), group); await p.waitForTimeout(500)
    const names = await p.evaluate(() => [...document.querySelectorAll('#fieldguide .cards button')].map(b => b.value)), wrong = []
    for (const n of names) { await p.evaluate(v => [...document.querySelectorAll('#fieldguide .cards button')].find(b => b.value === v).click(), n); await p.waitForTimeout(700); if (!await inView(n) || !await p.evaluate(() => document.querySelector('#fieldguide .problem').hidden)) wrong.push(n + ': ' + await text(G + ' .problem')) }
    ok(`${group}: ${names.length} pages open`, !wrong.length, wrong.join(' | '))
  }
  { await p.evaluate(() => [...document.querySelectorAll('#fieldguide .choice button')].find(b => b.textContent === 'Small life').click()); await p.waitForTimeout(400); await p.evaluate(() => [...document.querySelectorAll('#fieldguide .cards button')].find(b => b.value === 'lodger').click()); await p.waitForTimeout(700); await p.evaluate(() => [...document.querySelectorAll('#fieldguide .controls .choice button')].find(b => b.textContent === 'part').click()); await p.waitForTimeout(900); ok('a lodger moves into a part of a machine', /home: 'part'/.test(await text(G + ' .desk code'))) }
}

if (part('web')) {
  await go('foodweb'); const F = '#foodweb'
  ok('the web begins with the rain carrier', /Rain carrier lives on water, grass and fiddlehead/.test(await text(F + ' .say')), await text(F + ' .say'))
  { await p.click(F + ' .push'); await p.waitForTimeout(300); ok('without it, print and ember go as well', /These go as well: Print and ember/.test(await text(F + ' .say')), await text(F + ' .say')); await p.evaluate(() => [...document.querySelectorAll('#foodweb .push')][1].click())
    await p.selectOption(F + ' select', 'Elder'); await p.click(F + ' .push'); await p.waitForTimeout(300); ok('the elder takes four along', await p.evaluate(() => !!document.querySelector('#foodweb .task.done')), await text(F + ' .say'))
    await p.evaluate(() => [...document.querySelectorAll('#foodweb .push')][1].click()); const c = await (await p.$(F + ' .flat-view canvas')).boundingBox(); await p.mouse.click(c.x + c.width / 8, c.y + c.height * 5.45 / 6); await p.waitForTimeout(300); ok('a click on the picture chooses', /sunlight needs nobody/.test(await text(F + ' .say')), await text(F + ' .say')) }
}

if (part('habitat')) {
  await go('habitat'); { const H = '#habitat', said = () => text(H + ' .say'), card = v => p.evaluate(q => [...document.querySelectorAll('#habitat .cards button')].find(b => b.value === q).click(), v), group = g => p.evaluate(q => [...document.querySelectorAll('#habitat .choice button')].find(b => b.textContent === q).click(), g), press = w => p.evaluate(q => [...document.querySelectorAll('#habitat .push')].find(b => b.textContent === q).click(), w), code = () => text(H + ' .desk code'), count = n => p.evaluate(q => document.getElementById('habitat').scenes[0].graph.count(q), n)
    const tap = async (u, v) => { await p.evaluate(() => document.querySelector('#habitat .view').scrollIntoView({ block: 'center' })); await p.waitForTimeout(500); const c = await (await p.$(H + ' .view canvas')).boundingBox(); await p.mouse.move(c.x + c.width * u, c.y + c.height * v); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(1500) }
    ok('the land is empty at first', /One kind lives here/.test(await said()) && await p.evaluate(() => document.querySelector('#habitat .problem').hidden), await said())
    await group('Small life'); await card('picker'); await tap(.3, .7); ok('a click puts a picker there, and it goes hungry', await count('picker') === 3 && /Picker goes hungry: it lives on coneback or rain carrier/.test(await said()), await said())
    await group('Giants'); await card('coneback'); await tap(.32, .62); ok('with a coneback everybody finds food', await count('coneback') === 1 && /Everybody finds something/.test(await said()) && await p.evaluate(() => !!document.querySelector('#habitat .task.done')), await said())
    await tap(.75, .5); ok('a second one joins the line of the first', await count('coneback') === 2 && (await code()).match(/kit\.coneback/g).length === 1)
    await press('Take back'); await p.waitForTimeout(900); ok('taking back removes it', await count('coneback') === 1)
    await group('Old growth'); await card('shelf'); await tap(.5, .8); ok('a step fungus asks for a trunk', /needs something to grow on/.test(await said()) && await count('shelf') === 0, await said())
    await card('elder'); await tap(.45, .52); await card('shelf'); await tap(.45, .52); ok('on an elder it grows', await count('shelf') > 9, `${await count('shelf')}`)
    await group('Small life'); await card('whirl'); await press('Put it somewhere'); await p.waitForTimeout(1200); ok('the keyboard can place somebody too', await count('whirl') === 9 && /roam\(\[/.test(await code()))
    await press('Copy the scene'); await p.waitForTimeout(400); const scene = await p.evaluate(() => document.getElementById('habitat').scene); ok('the copied scene is a whole program', /^const land = hills/.test(scene) && /show\(habitat,/.test(scene) && !/draw\(/.test(scene))
    await go('own-animal'); const first = await p.evaluate(() => document.getElementById('own-animal').text); await p.evaluate(c => { const d = document.getElementById('own-animal'); d.editor.write(c); d.edited(c, 10) }, scene); await p.waitForTimeout(2500); ok('and it runs in a code panel', await p.evaluate(() => { const d = document.getElementById('own-animal'); return d.querySelector('.problem').hidden && d.graph.count('coneback') === 1 && d.graph.count('elder') === 1 }), await text('#own-animal .problem')); await p.evaluate(c => { const d = document.getElementById('own-animal'); d.editor.write(c); d.edited(c, 10) }, first)
    await go('habitat'); await press('Start again'); await p.waitForTimeout(900); ok('start again clears the land', await count('coneback') === 0) }
}

if (part('night')) {
  await go('night'); { const me = () => p.evaluate(() => { const s = document.getElementById('night').graph.find('traveler')[0].self; return [s.at.x, s.at.z] }), hot = () => p.evaluate(() => document.getElementById('night').graph.find('ember').filter(n => n.self.heat > .4).length), a = await me(), c = await (await p.$('#night .view canvas')).boundingBox()
    await p.mouse.click(c.x + c.width * .5, c.y + c.height * .78); const far = async () => { const q = await me(); return Math.hypot(a[0] - q[0], a[1] - q[1]) }; ok('the traveler goes where one clicks', await until(async () => await far() > .8), `${(await far()).toFixed(1)} m`); ok('embers glow', await hot() > 8, `${await hot()} glow`) }
}

if (part('own')) {
  await go('own-animal'); for (const k of [0, 1, 2, 3]) { await p.evaluate(i => document.querySelectorAll('#own-animal [role=tab]')[i].click(), k); await p.waitForTimeout(1500); ok(`step ${k + 1} of the own animal runs`, await p.evaluate(() => document.querySelector('#own-animal .problem').hidden && document.getElementById('own-animal').graph.count('dew') > 0)) }
}

if (part('scenes')) {
  for (const id of ['old-forest', 'pasture', 'hall', 'bay']) { await go(id); ok(`${id} runs`, await p.evaluate(q => document.querySelector(`#${q} .problem`).hidden && document.getElementById(q).graph.total > 1000, id)) }
}
// Readers who asked for less motion: the herd stands still, and a traveler who is sent somewhere still arrives.
if (part('calm')) {
  const q = await b.newPage({ viewport: { width: 1300, height: 900 }, reducedMotion: 'reduce' }); await q.goto(url + '/site/index.html'); await q.evaluate(() => { window.__steady = 1 }); await q.waitForTimeout(2000)
  const show = async id => { for (let k = 0; k < 2; k++) { await q.evaluate(v => document.getElementById(v).scrollIntoView({ block: 'center' }), id); for (let k = 0; k < 60 && !await q.evaluate(v => !!document.getElementById(v).graph, id); k++) await q.waitForTimeout(400) } await q.waitForTimeout(2500) }
  const where = (id, name) => q.evaluate(([v, n]) => document.getElementById(v).graph.find(n).map(c => [c.self.at.x, c.self.at.z]), [id, name])
  await show('pasture'); { const a = await where('pasture', 'mother'), t = await q.evaluate(() => document.getElementById('pasture').clock); await q.waitForTimeout(4000); ok('with less motion the herd stands still', JSON.stringify(a) === JSON.stringify(await where('pasture', 'mother')) && t === await q.evaluate(() => document.getElementById('pasture').clock)) }
  await show('night'); { const a = await where('night', 'traveler'), c = await (await q.$('#night .view canvas')).boundingBox(); await q.mouse.click(c.x + c.width * .5, c.y + c.height * .78); const far = async () => { const d = await where('night', 'traveler'); return Math.hypot(a[0][0] - d[0][0], a[0][1] - d[0][1]) }; ok('and the traveler still goes where one clicks', await until(async () => await far() > .3), `${(await far()).toFixed(1)} m`) }
  await q.close()
}

// As readers get it: one page at a time. The guide is the last page before the index.
if (part('paged')) {
  const q = await b.newPage({ viewport: { width: 1300, height: 900 } }); q.on('pageerror', e => bad.push('PAGEERROR ' + e.message.slice(0, 300)))
  const seen = () => q.evaluate(() => [...document.querySelectorAll('[data-page]')].filter(e => e.offsetHeight > 0).map(e => e.id).join(',')), top = id => q.evaluate(v => Math.round(document.getElementById(v).getBoundingClientRect().top), id)
  const press = sel => q.evaluate(v => document.querySelector(v).click(), sel)
  await q.goto(url + '/site/index.html?paged#habitat-by-hand'); await q.waitForTimeout(4000); ok('a link from outside opens a section of the guide', await seen() === 'guide' && Math.abs(await top('habitat-by-hand') - 64) < 60, `${await seen()} at ${await top('habitat-by-hand')}`)
  await press('.top .name'); await q.waitForTimeout(700); await press('.toc a[href="#guide"]'); await q.waitForTimeout(900); ok('its card opens it at the top', await seen() === 'guide' && await q.evaluate(() => scrollY) === 0, await seen())
  await press('.jump button'); await q.waitForTimeout(300); ok('the menu lists its sections', await q.isVisible('#menu a[href="#habitat-by-hand"]')); await press('#menu a[href="#web"]'); await q.waitForTimeout(900); ok('and leads to them', Math.abs(await top('web') - 64) < 60, `at ${await top('web')}`)
  await q.evaluate(() => document.getElementById('old-forest').scrollIntoView({ block: 'center' })); for (let k = 0; k < 40 && !await q.evaluate(() => document.getElementById('old-forest').classList.contains('drawn')); k++) await q.waitForTimeout(500); ok('its first scene is drawn there', await q.evaluate(() => document.getElementById('old-forest').classList.contains('drawn')))
  await q.close()
}

console.log(failed ? failed + ' failed' : 'all passed', '| page errors:', bad.length ? bad : 'none')
await b.close(); s.close(); process.exitCode = failed ? 1 : 0
