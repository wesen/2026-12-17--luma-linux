// The published page (dist/), as a reader opens it: every chapter in turn, all its instruments, and nothing missing.
// node test/dist.mjs [chapter-7,guide]
import { serve, open } from './shot.mjs'
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1200, height: 900 } }), bad = []
p.setDefaultTimeout(120000); await p.addInitScript(() => { window.__size = .4; window.__rest = 3000; window.__steady = 1 })
p.on('pageerror', e => bad.push('PAGEERROR ' + e.message.slice(0, 200))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|GPU stall|^Hint: /.test(m.text())) bad.push(m.text().slice(0, 200)) }); p.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) bad.push(r.status() + ' ' + r.url()) })
await p.goto(url + '/dist/index.html?paged'); await p.waitForTimeout(1500)
const ids = process.argv[2]?.split(',') ?? await p.evaluate(() => [...document.querySelectorAll('article.chapter')].map(a => a.dataset.page))
let failed = 0
for (const id of ids) {
  const t = Date.now(), n = bad.length; await p.evaluate(q => { location.hash = '#' + q; dispatchEvent(new PopStateEvent('popstate')) }, id); await p.waitForTimeout(400)
  const list = await p.evaluate(q => [...document.querySelectorAll(`[data-page="${q}"] play-ground`)].map(e => e.id), id), dead = []
  for (const i of list) { await p.evaluate(q => document.getElementById(q).scrollIntoView({ block: 'center' }), i); let ok = false; for (let k = 0; k < 60 && !(ok = await p.evaluate(q => document.getElementById(q).set, i)); k++) await p.waitForTimeout(250); if (!ok) dead.push(i) }
  const shown = await p.evaluate(q => [...document.querySelectorAll('article.chapter')].filter(a => a.offsetParent).map(a => a.dataset.page).join() === q, id)
  // A scene says what is wrong with its program below it. Those that are to be repaired by the reader may do so.
  bad.push(...await p.evaluate(q => [...document.querySelectorAll(`[data-page="${q}"] demo-view:not([repair])`)].filter(e => e.problem && !e.problem.hidden).map(e => `${e.id}: ${e.problem.textContent}`), id))
  if (dead.length || !shown || bad.length > n) failed++
  console.log(dead.length || !shown || bad.length > n ? 'FAIL' : 'ok  ', id, list.length, 'instruments', dead.length ? 'not set up: ' + dead.join() : '', shown ? '' : 'NOT SHOWN', bad.slice(n).join(' | '), Math.round((Date.now() - t) / 1000) + ' s')
}
await b.close(); s.close(); process.exit(failed ? 1 : 0)
