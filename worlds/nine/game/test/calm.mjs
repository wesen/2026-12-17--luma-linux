// A reader who has asked for less motion: does every instrument still finish the work that it does in steps, and is no picture left empty?
// node test/calm.mjs [worlds,angle-play]      Without names: all instruments of the book.
import { serve, open } from './shot.mjs'
const only = process.argv[2]?.split(','), { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1200, height: 900 }, reducedMotion: 'reduce' }), bad = []
p.setDefaultTimeout(120000); await p.addInitScript(() => { window.__size = .4 })
p.on('pageerror', e => bad.push('PAGEERROR ' + e.message.slice(0, 200))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|GPU stall|^Hint: /.test(m.text())) bad.push(m.text().slice(0, 200)) })
await p.goto(url + '/site/index.html?paged'); await p.waitForTimeout(1500)
const list = await p.evaluate(() => [...document.querySelectorAll('play-ground')].map(e => ({ id: e.id, page: e.closest('[data-page]')?.dataset.page })))
let page = '', failed = 0
for (const { id, page: at } of list.filter(q => !only || only.includes(q.id))) {
  const n = bad.length, t = Date.now()
  if (at !== page) { page = at; await p.evaluate(q => { location.hash = '#' + q; dispatchEvent(new PopStateEvent('popstate')) }, at); await p.waitForTimeout(400) }
  await p.evaluate(q => document.getElementById(q).scrollIntoView({ block: 'center', behavior: 'instant' }), id)
  for (let k = 0; k < 80 && !await p.evaluate(q => document.getElementById(q).set, id); k++) await p.waitForTimeout(250)
  await p.evaluate(q => document.getElementById(q).board.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), id); await p.waitForTimeout(600)
  let quiet = 0, k = 0; for (; k < 160 && quiet < 3; k++) { quiet = await p.evaluate(q => document.getElementById(q).busy, id) ? 0 : quiet + 1; await p.waitForTimeout(250) }
  const empty = await p.evaluate(q => [...document.querySelectorAll(`#${q} canvas:not(.sheet)`)].filter(c => { const g = c.offsetParent && c.width > 4 && c.getContext('2d'); if (!g) return false; const d = g.getImageData(0, 0, c.width, c.height).data; for (let i = 4; i < d.length; i += 28) if (d[i] !== d[0] || d[i + 3] !== d[3]) return false; return true }).length, id)
  const no = !await p.evaluate(q => document.getElementById(q).set, id), wrong = no || quiet < 3 || empty || bad.length > n; if (wrong) failed++
  console.log(wrong ? 'FAIL' : 'ok  ', at, id, no ? 'NOT SET UP' : '', quiet < 3 ? 'STILL AT WORK' : '', empty ? empty + ' EMPTY' : '', bad.slice(n).join(' | '), Math.round((Date.now() - t) / 1000) + ' s')
}
await b.close(); s.close(); console.log(failed ? failed + ' instruments do not finish' : 'every instrument finishes its work'); process.exit(failed ? 1 : 0)
