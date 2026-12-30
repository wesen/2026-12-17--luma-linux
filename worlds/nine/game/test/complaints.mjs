// Does anything in the book complain without being meant to? Every chapter in a fresh page, every scene, instrument and worksheet scrolled into view, and then whatever is said in red or in the console.
// node test/complaints.mjs [chapter-1,chapter-2,…]      PAGE=/dist/index.html (usual) or /site/index.html
import { serve, open } from './shot.mjs'
const { s, url } = await serve(), b = await open(), home = process.env.PAGE ?? '/dist/index.html', ids = process.argv[2]?.split(',') ?? [...Array.from({ length: 27 }, (_, i) => `chapter-${i + 1}`), 'guide']; let all = 0, seen = 0
for (const id of ids) {
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }), said = new Map(), note = (who, text) => { const t = text.replace(/\s+/g, ' ').slice(0, 220); said.set(`${who}: ${t}`, (said.get(`${who}: ${t}`) ?? 0) + 1) }; p.setDefaultTimeout(120000); let now = 'the page'
  p.on('pageerror', e => note(now, `ERROR ${e.message}`)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|GPU stall|favicon/.test(m.text())) note(now, m.text()) })
  await p.addInitScript(() => { window.__size = .25; window.__rest = 1200; window.__steady = 1 }); await p.goto(`${url}${home}?paged#${id}`); await p.waitForTimeout(1200)
  const list = await p.locator(`[data-page="${id}"] demo-view, [data-page="${id}"] play-ground, [data-page="${id}"] live-cell`).elementHandles(); seen += list.length
  for (const e of list) { now = await e.evaluate(q => q.id || q.tagName.toLowerCase()); await e.scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(600); for (const t of await e.evaluate(q => [...q.querySelectorAll('.problem, .fault, .wrong')].filter(x => !x.hidden && x.offsetParent && x.textContent.trim()).map(x => x.textContent))) note(now, `RED ${t}`) }
  await p.waitForTimeout(1500); for (const e of list) for (const t of await e.evaluate(q => [...q.querySelectorAll('.problem, .fault, .wrong')].filter(x => !x.hidden && x.offsetParent && x.textContent.trim()).map(x => (q.id || q.tagName) + ' RED ' + x.textContent))) note('later', t)
  console.log(id.padEnd(11), `${list.length} things`, said.size ? '' : 'nothing'); for (const [t, n] of said) { all++; console.log(`     ${n > 1 ? n + ' x ' : ''}${t}`) } await p.close()
}
console.log(`${seen} things, ${all} complaints`); await b.close(); s.close?.(); process.exit(0)
