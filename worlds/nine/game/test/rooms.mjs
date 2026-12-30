// The two rooms of the page, tried by hand: the print settings and the theater.
// node test/rooms.mjs [prints|theater|both]          PAGE=/dist/index.html for the packed page
import { serve, open } from './shot.mjs'
import fs from 'node:fs'
import { execSync } from 'node:child_process'
const part = process.argv[2] ?? 'both', PAGE = process.env.PAGE ?? '/site/index.html', { s, url } = await serve(), b = await open(), context = await b.newContext({ viewport: { width: +(process.env.WIDE ?? 1300), height: 850 } }), p = await context.newPage()
const innerWide = () => +(process.env.WIDE ?? 1300) > 760; let bad = 0; const ok = (what, yes, more = '') => { console.log(yes ? 'ok  ' : 'FAIL', what, more); if (!yes) bad++ }
p.on('pageerror', e => ok('no error', false, e.message.slice(0, 500) + (e.stack ?? '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error' && !/404|ERR_|Failed to load/.test(m.text())) ok('no complaint', false, m.text().slice(0, 500)) })
await p.addInitScript(() => { window.__size = .5; window.__rest = 500 })
const lib = PAGE.replace('index.html', 'lib/'), go = async hash => { await p.goto(url + PAGE + '?paged#' + hash); await p.waitForTimeout(800) }
const near = async id => { await p.evaluate(id => { const d = document.getElementById(id); for (let q = d.parentElement?.closest('details'); q; q = q.parentElement.closest('details')) q.open = true; d.scrollIntoView({ block: 'center' }) }, id); await p.waitForFunction(id => document.getElementById(id).classList.contains('drawn') || document.getElementById(id).set, id, { timeout: 120000 }); await p.waitForTimeout(600) }
const printer = f => p.evaluate(`import('${lib}printer.js').then(m => (${f})(m))`), theater = f => p.evaluate(`import('${lib}theater.js').then(m => (${f})(m.inside(), m))`), text = () => p.evaluate(() => document.querySelector('.printer-panel .desk code').textContent.trim())
const style = () => p.evaluate(`import('${lib}stage.js').then(m => { const s = m.Stage.style; return typeof s === 'string' ? s : s ? { turns: s.state.turns, inks: s.state.plates.map(q => typeof q.ink === 'string' ? q.ink : null), tones: s.state.tones, slider: s.state.slider } : null })`)

if (part !== 'theater') {
  await go('chapter-1'); await near('stone-place')
  const top0 = await p.evaluate(() => document.getElementById('stone-place').getBoundingClientRect().top); await p.evaluate(() => document.querySelector('.printer').click()); await p.waitForSelector('.printer-panel:not([hidden])'); await p.waitForTimeout(1500)
  const top1 = await p.evaluate(() => document.getElementById('stone-place').getBoundingClientRect().top); ok('the scene stays where it was', innerWide() ? Math.abs(top1 - top0) < 3 : Math.abs(top1 - 66) < 6, `${top0} ${top1}`)
  ok('there are more than twenty prints', await p.locator('.print-card').count() > 20, await p.locator('.print-card').count())
  if (innerWide()) ok('the still life is drawn', await p.evaluate(() => { const c = document.querySelector('.printer-panel>canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; return new Set(Array.from({ length: 400 }, (_, i) => d[i * 997 % d.length])).size > 20 }))
  await p.click('[data-print="etching"]'); await p.waitForTimeout(400)
  ok('a click prints the page with it', await style() === 'etching' && await p.textContent('.printer b') === 'Etching')
  // settings write the script
  await p.click('#room-settings')
  const slide = (label, v) => p.evaluate(([label, v]) => { const i = [...document.querySelectorAll('.printer-panel .dial-row')].find(l => l.textContent.startsWith(label)).querySelector('input'); i.value = v; i.dispatchEvent(new Event('input')) }, [label, v])
  await slide('Light', .5); ok('a slider changes the press', Math.abs((await style()).turns.light - .5) < .03, JSON.stringify((await style()).turns)); ok('and writes the script', /\n  \.set\(\{ light: 0\.5\d* \}\)\)$/.test(await text()), (await text()).slice(-40))
  await slide('Width of the lines', 2); ok('two changes stand in one line', /\.set\(\{ light: 0\.5\d*, lines: 2 \}\)\)$/.test(await text()), (await text()).slice(-60))
  await slide('Shadows', .8); ok('the slider of the print itself as well', /\.slider\('Shadows', 0\.8\d*\)/.test(await text()))
  await p.evaluate(() => { const i = document.querySelectorAll('.well input')[2]; i.value = '#3366cc'; i.dispatchEvent(new Event('input')) }); ok('another ink', (await style()).inks.includes('#3366cc') && /\.ink\(2, '#3366cc'\)/.test(await text()))
  await p.evaluate(() => { const i = document.querySelectorAll('.well input')[0]; i.value = '#eeddff'; i.dispatchEvent(new Event('input')) }); ok('another paper keeps its grain', /\.paper\('#eeddff', \{ tooth: 0\.05, corners: 0\.12, screen: 0, rich: 1 \}\)/.test(await text()), (await text()).match(/\.paper\('#eedd.*/)?.[0])
  await p.locator('.tones label', { hasText: 'stone' }).locator('select').selectOption('dots'); ok('another pattern for stone', (await style()).tones.stone === 'dots')
  await slide('Light', 0); await slide('Width of the lines', 1); ok('back at the usual values, the words go away', !/\.set\(/.test(await text()), (await text()).slice(-60))
  await p.click('.printer-panel header .push:nth-of-type(1)'); ok('as it was', await style() === 'etching' && !/3366cc/.test(await text()))
  // the script
  await p.click('#room-script'); const put = t => p.evaluate(t => { const c = document.querySelector('.printer-panel .desk code'); c.textContent = t; c.dispatchEvent(new Event('input')) }, t)
  await put(`draw(prints.manga.gap(5).nonsense())`); await p.waitForTimeout(700); ok('a mistake is explained', await p.isVisible('.printer-panel .problem') && /nonsense/.test(await p.textContent('.printer-panel .problem')), await p.textContent('.printer-panel .problem'))
  await put(`const mine = press('Test').plate('#224466', ({ dark, dots }) => dots(dark))\ndraw(mine)`); await p.waitForTimeout(700); ok('a press of my own prints', (await style()).inks[0] === '#224466' && !await p.isVisible('.printer-panel .problem'))
  await p.fill('.keep-it .field', 'Blue dots'); await p.click('.keep-it .push'); await p.waitForTimeout(500)
  ok('it is kept', await p.locator('.mine .print-card').count() === 1 && /Blue dots/.test(await p.evaluate(() => localStorage.getItem('press-room'))), await p.textContent('.printer b')); ok('with a small picture', await p.evaluate(() => document.querySelector('.mine img')?.src.startsWith('data:image/')))
  await p.reload(); await p.waitForFunction(() => document.querySelector('.printer b').textContent === 'Blue dots', null, { timeout: 20000 }).then(() => ok('and it is there again tomorrow', true), () => ok('and it is there again tomorrow', false))
  await p.click('.printer'); await p.waitForTimeout(800); await p.click('#room-prints'); await p.click('.drop'); ok('thrown away', await p.locator('.mine').count() === 0 && await style() === 'ink')
  await p.click('.page-prints .controls .push'); await p.waitForTimeout(600); ok('the dice give a print', await p.locator('.mine').count() === 1, await p.textContent('.printer b'))
  const thrown = await p.evaluate(async lib => { const { dice } = await import(lib + 'printer.js'), { pressOf } = await import(lib + 'lab.js'), { engrave } = await import(lib + 'press.js'), { Stage } = await import(lib + 'stage.js'), bad = []; for (let k = 0; k < 400; k++) { try { const made = engrave(pressOf(dice(k))); if (k % 25 === 0) { const f = Stage.fault(made.text); if (f) bad.push([k, f.slice(0, 200)]) } } catch (e) { bad.push([k, e.message, e.hint, dice(k)]) } } return bad }, lib); ok('400 throws give 400 presses', !thrown.length, JSON.stringify(thrown[0] ?? ''))
  const texts = await p.evaluate(async lib => { const { prints } = await import(lib + 'reverie.js'), { pressOf } = await import(lib + 'lab.js'), { engrave } = await import(lib + 'press.js'), { memory } = await import(lib + 'printer.js'), all = []; memory.own.length = 0; for (const n in prints) { document.querySelector('#room-prints').click(); document.querySelector(`[data-print="${n}"]`).click(); const t = document.querySelector('.printer-panel .desk code').textContent; try { if (t.length < 60 || engrave(pressOf(t)).text !== engrave(prints[n]).text) all.push(n) } catch (e) { all.push(n + ': ' + e.message) } } return all }, lib); ok('the text of every print makes that print', !texts.length, texts.join())
  // from chapter 17
  await p.evaluate(() => dispatchEvent(new CustomEvent('own-print', { detail: `const mine = press('From 17').plate('ink', ({ dark, tone }) => tone(dark))\ndraw(mine)` }))); await p.waitForTimeout(500); ok('chapter 17 can send a press', await p.textContent('.printer b') === 'From 17')
  ok('always', await p.evaluate(async lib => { const { Stage } = await import(lib + 'stage.js'); document.querySelector('.page-prints .tick input').click(); const yes = Stage.always; document.querySelector('.page-prints .tick input').click(); return yes && !Stage.always }, lib))
  await p.click('[data-print="ink"]'); await p.keyboard.press('Escape'); ok('Esc closes the panel', !await p.isVisible('.printer-panel'))
}

if (part !== 'prints') {
  await go('chapter-15'); const id = process.env.DEMO ?? await p.evaluate(() => [...document.querySelectorAll('[data-page="chapter-15"] demo-view')][0].id); await near(id); const y0 = await p.evaluate(() => scrollY)
  await p.click(`#${id} .large`); await p.waitForSelector('.theater'); await p.waitForTimeout(1500)
  ok('the scene stands in the theater', await p.evaluate(id => !!document.querySelector('.theater .view canvas') && !document.querySelector(`#${id} .view`), id)); ok('the page behind it is asleep', await p.evaluate(() => [...document.body.children].filter(k => !k.matches('.theater,.tip,.printer-panel,script,style')).every(k => k.inert)))
  const sharp = await p.evaluate(() => { const c = document.querySelector('.theater canvas'), b = c.getBoundingClientRect(); return [c.width, c.height, b.width, b.height] }); ok('it fills the window', sharp[2] === (await p.evaluate(() => innerWidth)), sharp.join())
  ok('what is seen is the scene, and not its still', await p.evaluate(() => { const v = document.querySelector('.theater .view'), i = v.querySelector(':scope>img'); return getComputedStyle(v.querySelector('canvas')).opacity === '1' && (!i || getComputedStyle(i).display === 'none') }))
  await p.keyboard.press('2'); await p.waitForTimeout(900); const eyes = () => theater('v => ({ mode: v.mode, at: v.at, eyes: v.stage.eyes?.from, floor: v.at && v.stage.footing(v.at.x, v.at.z), water: v.stage.settings.water })'), a = await eyes()
  await p.keyboard.down('w'); await p.waitForTimeout(2200); await p.keyboard.up('w'); await p.waitForTimeout(900); const c = await eyes(), way = Math.hypot(c.at.x - a.at.x, c.at.z - a.at.z); ok('W walks', c.mode === 'walk' && way > 1, way.toFixed(2) + ' m'); ok('with the eyes above the ground', Math.abs(c.at.y - Math.max(c.floor, (c.water ?? -99) - .5) - 1.6) < .2, (c.at.y - c.floor).toFixed(2))
  const box = await p.locator('.theater canvas').first().boundingBox(); await p.mouse.move(box.x + 400, box.y + 300); await p.mouse.down(); await p.mouse.move(box.x + 520, box.y + 330, { steps: 4 }); await p.mouse.up(); const d = await eyes(); ok('dragging looks around', Math.abs(d.at.turn - c.at.turn) > .2 && Math.abs(d.at.tilt - c.at.tilt) > .05)
  await p.keyboard.press('3'); await p.keyboard.down('e'); await p.waitForTimeout(1200); await p.keyboard.up('e'); const e = await eyes(); ok('E flies up', e.at.y > d.at.y + .4, (e.at.y - d.at.y).toFixed(2))
  const followed = await p.isVisible('.modes button:nth-child(4)'); if (followed) { await p.keyboard.press('4'); await p.waitForTimeout(1500); const f = await theater('v => ({ who: v.led?.alias, look: v.stage.eyes.look, at: [v.led.self.at.x, v.led.self.at.z], reach: v.reach })'); ok('the camera follows a creature', Math.hypot(f.look[0] - f.at[0], f.look[2] - f.at[1]) < 2, `${f.who}, ${f.reach.toFixed(2)} m`) } else ok('somebody can be followed', false, id)
  // a picture
  await theater('v => { v.wish.picture = 800; v.picture() }'); await p.waitForSelector('.tray figure', { timeout: 60000 }); const shot = await theater('async v => { const i = v.items.at(-1), m = await createImageBitmap(i.blob); return { w: m.width, h: m.height, kind: i.blob.type, file: i.file } }'); ok('a picture is taken', shot.w === 800 && shot.kind === 'image/png', JSON.stringify(shot))
  // clips
  for (const [move, seconds, wanted] of [['one whole turn', .5], ['by hand', .4]]) {
    const n = await p.locator('.tray figure').count(); await theater(`v => { Object.assign(v.wish, { clip: 320, rate: 30, move: '${move}', seconds: ${seconds} }); v.record() }`)
    if (move === 'by hand') { for (let k = 0; k < 400 && !(await theater('v => v.film?.seconds ?? 0') >= seconds); k++) await p.waitForTimeout(200); await p.keyboard.press('r') }
    await p.waitForFunction(n => document.querySelectorAll('.tray figure').length > n, n, { timeout: 180000 }).catch(() => {})
    const clip = await theater('async v => { const i = v.items.at(-1), b = new Uint8Array(await i.blob.arrayBuffer()); let s = ""; for (const q of b) s += String.fromCharCode(q); return { kind: i.kind, seconds: i.seconds, w: i.w, h: i.h, data: btoa(s) } }'); fs.writeFileSync(`/tmp/clip.${clip.kind}`, Buffer.from(clip.data, 'base64'))
    const probe = JSON.parse(execSync(`ffprobe -v error -count_frames -show_streams -show_format -of json /tmp/clip.${clip.kind}`)), v = probe.streams[0], said = execSync(`ffmpeg -v warning -i /tmp/clip.${clip.kind} -f null - 2>&1`).toString().trim()
    ok(`a clip, ${move}`, v.width === clip.w && +v.nb_read_frames >= Math.round(30 * seconds) && Math.abs(+probe.format.duration - clip.seconds) < .1 && !said, `${clip.kind} ${v.codec_name} ${v.width}x${v.height}, ${v.nb_read_frames} pictures, ${probe.format.duration} s, ${fs.statSync(`/tmp/clip.${clip.kind}`).size} bytes ${said}`)
  }
  // the program
  await p.keyboard.press('1'); await p.click('.desk-bar >> text=Program'); await p.waitForTimeout(500); ok('the program can be read beside it', await p.isVisible('.drawer .desk')); await p.click('.desk-bar >> text=Settings'); ok('the settings open', await p.isVisible('.choices')); await p.selectOption('.choices select', 'square'); await p.waitForTimeout(600); ok('a square frame', await p.evaluate(() => { const b = document.querySelector('.theater .view').getBoundingClientRect(); return Math.abs(b.width - b.height) < 2 })); await p.selectOption('.choices select', 'the whole window')
  await p.click('.desk-bar >> text=Print'); await p.waitForSelector('.printer-panel:not([hidden])'); ok('the print settings open above it', true); await p.click('.printer-panel header .push:last-child')
  await p.click('.desk-bar .close'); await p.waitForTimeout(800)
  ok('everything is back in its place', await p.evaluate(id => !document.querySelector('.theater') && !!document.querySelector(`#${id}>.view canvas`) && !!document.querySelector(`#${id}>.desk`) && ![...document.body.children].some(k => k.inert), id)); ok('at the same place of the page', Math.abs(await p.evaluate(() => scrollY) - y0) < 3); ok('and it goes on', await p.evaluate(async id => { const d = document.getElementById(id), a = d.clock; await new Promise(r => setTimeout(r, 1500)); return d.clock > a && !d.stage.eyes }, id))
  // the view of an instrument
  await go('chapter-17'); await near('pressroom-play'); await p.waitForFunction(() => document.querySelector('#pressroom-play .view .large'), null, { timeout: 60000 }); await p.click('#pressroom-play .view .large'); await p.waitForSelector('.theater'); await p.waitForTimeout(1500); ok('the view of an instrument, too', await p.evaluate(() => !!document.querySelector('.theater .view canvas') && !document.querySelector('.desk-bar [aria-expanded]:not(.push)'))); await p.keyboard.press('Escape'); await p.waitForTimeout(500); ok('Esc goes back', await p.evaluate(() => !document.querySelector('.theater') && !!document.querySelector('#pressroom-play .view canvas')))
}
await b.close(); s.close(); console.log(bad ? `${bad} FAILED` : 'both rooms work'); process.exit(bad ? 1 : 0)
