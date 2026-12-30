// The page as a reader gets it: one chapter at a time. Follow links, go back, and look at the scroll position.
import { serve, open } from './shot.mjs'
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1300, height: 850 } })
const bad = []; p.on('console', m => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) bad.push(m.text().slice(0, 300)) }); p.on('pageerror', e => bad.push('PAGEERROR ' + e.message.slice(0, 300)))
let failed = 0; const ok = (name, yes, more = '') => { if (!yes) failed++; console.log((yes ? 'ok   ' : 'FAIL ') + name, more) }
const seen = () => p.evaluate(() => [...document.querySelectorAll('[data-page]')].filter(e => e.offsetHeight > 0).map(e => e.id).join(',')), top = id => p.evaluate(q => Math.round(document.getElementById(q).getBoundingClientRect().top), id)
p.setDefaultTimeout(150000)
await p.goto(url + '/site/index.html?paged'); await p.waitForTimeout(3000)
ok('the first page is the cover with the contents', await seen() === 'cover,contents', await seen())
await p.click('.toc .now a[href="#chapter-2"]'); await p.waitForTimeout(800); ok('a card opens its chapter', await seen() === 'chapter-2' && await p.evaluate(() => scrollY) === 0, await seen())
await p.click('#chapter-2 .sections a[href="#slides"]'); await p.waitForTimeout(800); ok('a section can be reached', Math.abs(await top('slides') - 64) < 40, 'at ' + await top('slides'))
await p.evaluate(() => scrollBy(0, 300)); const y = await top('slides')
await p.evaluate(() => document.querySelector('#menu a[href="#chapter-1"]').click()); await p.waitForTimeout(600); ok('the menu opens another chapter at its top', await seen() === 'chapter-1' && await p.evaluate(() => scrollY) === 0)
ok('the menu shows where we are', await p.evaluate(() => document.querySelector('.jump button').textContent) === '1 Parts that emit parts')
// the menu by hand: it opens, lists the sections of the open chapter, walks with the arrow keys, and closes again
await p.click('.jump button'); await p.waitForTimeout(200); ok('the dropdown opens', await p.isVisible('#menu a[href="#chapter-2"]')); ok('it lists the sections of this chapter', await p.isVisible('#menu > div:last-child a'), await p.evaluate(() => document.querySelectorAll('#menu > div:last-child a').length + ' sections'))
await p.screenshot({ path: 'shots/menu.png' }); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); ok('arrow keys walk through it', await p.evaluate(() => document.activeElement.textContent) === '1 Parts that emit parts', await p.evaluate(() => document.activeElement.textContent)); await p.keyboard.press('Escape'); ok('Escape closes it', !await p.isVisible('#menu') && await p.evaluate(() => document.activeElement.parentElement.className) === 'jump')
await p.click('.jump button'); await p.mouse.click(900, 700); ok('a press outside closes it', !await p.isVisible('#menu'))
await p.goBack(); await p.waitForTimeout(800); ok('back returns to the same place', await seen() === 'chapter-2' && Math.abs(await top('slides') - y) < 60, `${y} and ${await top('slides')}`)
await p.evaluate(() => document.querySelector('#chapter-2 .turn a:last-child').click()); await p.waitForTimeout(600); ok('the end of a chapter leads to the next one', /chapter-[34]/.test(await seen()), await seen())
await p.click('.jump button'); await p.click('#menu a[href="#index"]'); await p.waitForTimeout(500); ok('the index is a page', await seen() === 'index'); await p.evaluate(() => [...document.querySelectorAll('.terms dt a')].find(a => a.textContent === 'erosion').click()); await p.waitForTimeout(700); ok('a term opens its chapter where it is defined', await seen() === 'chapter-2' && await top('term-erosion') > 0 && await top('term-erosion') < 300, 'at ' + await top('term-erosion'))
await p.click('.top .name'); await p.waitForTimeout(500); ok('the title leads home', await seen() === 'cover,contents')
await p.goto(url + '/site/index.html?paged#valley'); await p.waitForTimeout(3500); ok('a link from outside opens the right place', await seen() === 'chapter-2' && Math.abs(await top('valley') - 64) < 60, 'at ' + await top('valley'))
await p.waitForTimeout(5000); ok('scenes are drawn there', await p.evaluate(() => document.getElementById('valley-demo').classList.contains('drawn')))
// prints and their slider
await p.click('[data-style=manga]'); await p.waitForTimeout(1500); ok('the slider belongs to the print', await p.evaluate(() => document.querySelector('.amount span').textContent) === 'Dots')
const dark = () => p.evaluate(() => { const c = document.querySelector('#valley-demo canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return Math.round(s / d.length * 4 / 3) }), set = async v => { await p.evaluate(v => { const k = document.querySelector('.amount input'); k.value = v; k.dispatchEvent(new Event('input', { bubbles: true })) }, v); await p.waitForTimeout(2500); return dark() }
await p.evaluate(() => document.getElementById('valley-demo').scrollIntoView({ block: 'center' })); await p.waitForTimeout(1500)
const [few, some, many] = [await set(.1), await set(.5), await set(.9)]; ok('more dots, a darker picture', few > some + 3 && some > many + 8, `${few} ${some} ${many} of 255`)
await p.screenshot({ path: 'shots/manga-page.png' }); await p.reload(); await p.waitForTimeout(2500); ok('the print and its slider are remembered', await p.evaluate(() => document.querySelector('.amount span').textContent + document.querySelector('.amount input').value) === 'Dots0.9')
await p.setViewportSize({ width: 390, height: 800 }); await p.waitForTimeout(800); await p.click('.jump button'); await p.waitForTimeout(300); await p.screenshot({ path: 'shots/menu-phone.png' }); ok('nothing hangs over the side of a phone', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.getElementById('menu').getBoundingClientRect().right <= innerWidth))
console.log(failed ? failed + ' failed' : 'all passed', '| page errors:', bad.length ? bad : 'none'); await b.close(); s.close()
