// Every scene of a chapter as the first one that a reader looks at: a fresh page for each, and straight to the scene. So nothing can have been loaded by another scene before it.
// It has to appear without an error, and everybody in it has to be somewhere.          node test/fresh.mjs [chapter-20] [demo-id,demo-id]
import { serve, open } from './shot.mjs'
const [, , chapter = 'chapter-20', only] = process.argv, { s, url } = await serve(), b = await open(); let failed = 0, ids = only?.split(',')
for (let k = 0; !ids || k < ids.length; k++) {
  const p = await b.newPage({ viewport: { width: 1200, height: 800 } }), bad = []; p.on('pageerror', e => bad.push((e.stack ?? e.message).slice(0, 300))); p.on('console', m => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) bad.push(m.text().slice(0, 300)) })
  await p.goto(url + (process.env.PAGE ?? '/site/index.html') + '#' + chapter); await p.waitForTimeout(900); await p.evaluate(() => { window.__size = .3 }); ids ??= await p.evaluate(c => [...document.querySelectorAll(`[data-page="${c}"] demo-view`)].map(d => d.id), chapter)
  const id = ids[k]; if (!id) break; await p.evaluate(q => document.getElementById(q).scrollIntoView({ block: 'center' }), id)
  await p.waitForFunction(q => { const d = document.getElementById(q); return d.graph && d.classList.contains('drawn') || d.problem && !d.problem.hidden && d.problem.textContent }, id, { timeout: 60000 }).catch(() => bad.push('it does not appear')); await p.waitForTimeout(1500)
  const lost = await p.evaluate(q => {          // who is nowhere? Rows of tables have their places in the rows of the card, and everybody else in a matrix
    const d = document.getElementById(q), out = new Map(), note = n => out.set(n, (out.get(n) ?? 0) + 1); d.graph?.each(n => { if (!n.shape) return; const mesh = n.slot && d.stage.meshes.get(n.slot[0]), a = mesh?.geometry.attributes.iA?.array, v = a ? a[4 * n.slot[1] + 3] : n.matrix[12]; if (!Number.isFinite(v)) note(n.name) }); return [...out].map(([n, k]) => `${k} × ${n}`)
  }, id)
  if (lost.length) bad.push('nowhere: ' + lost.join(', ')); const ok = !bad.length; if (!ok) failed++; console.log(`${ok ? 'ok   ' : 'FAIL '}${id} ${bad.slice(0, 3).join(' | ')}`); await p.close()
}
await b.close(); s.close(); console.log(failed ? `${failed} failed` : 'every scene stands by itself'); process.exit(failed ? 1 : 0)
