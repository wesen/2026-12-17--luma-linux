// Whoever leaves a chapter and comes back finds what he has written there, and in between nobody holds what has been worked out from it.
// node test/left.mjs [chapter-1,chapter-5]        PAGE=/dist/index.html        MOST=3: only so many instruments and scenes of each chapter
import { serve, open } from './shot.mjs'
const { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1200, height: 900 } }), bad = [], home = process.env.PAGE ?? '/site/index.html', most = +(process.env.MOST ?? 99); p.setDefaultTimeout(180000)
const ok = (what, yes, more = '') => { console.log(yes ? '  ok  ' : '  BAD ', what, more); if (!yes) bad.push(what) }
p.on('pageerror', e => { console.log('PAGEERROR', e.message.slice(0, 300)); bad.push('an error') }); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|GPU stall/.test(m.text())) console.log('ERROR', m.text().slice(0, 300)) })
await p.addInitScript(() => { window.__size = .2; window.__rest = 4000; window.__steady = 1 }); await p.goto(url + home + '?paged'); await p.waitForTimeout(1500); const lab = home.replace(/index\.html$/, 'lib/lab.js')
const pages = await p.evaluate(() => [...document.querySelectorAll('[data-page]')].map(a => a.dataset.page)), chapters = process.argv[2]?.split(',') ?? ['chapter-2', 'chapter-5', 'chapter-13'], go = async id => { await p.evaluate(q => { location.hash = '#' + q; dispatchEvent(new PopStateEvent('popstate')) }, id); await p.waitForTimeout(500) }
// In the page: what can somebody change, and what does it say now?
await p.evaluate(async lab => {
  const { drawn } = await import(lab), wait = ms => new Promise(done => setTimeout(done, ms)), of = id => drawn.filter(d => d.closest('[data-page]')?.dataset.page === id), rangeOf = e => e.querySelector('input[type=range]')
  const turns = { compile27: ['wind from'] }          // whatever an instrument changes by itself: this one turns the wind to measure how long that takes
  const value = e => { const r = e.querySelector('input[type=range], select'), t = e.querySelector('input[type=checkbox]'), c = e.querySelector('code[contenteditable]'), b = [...e.querySelectorAll('button[aria-pressed=true]')]; return c ? c.textContent.trim() : t ? t.checked : r ? r.value : b.map(q => q.value || q.dataset.color || q.textContent).join() }
  window.hands = {
    ids: (id, most) => of(id).map(d => [d.id, d.tagName === 'PLAY-GROUND']).filter((q, i, all) => all.filter((o, k) => k < i && o[1] === q[1]).length < most),
    async awake(id) { const d = document.getElementById(id); for (let e = d.parentElement?.closest('details'); e; e = e.parentElement?.closest('details')) e.open = true; d.scrollIntoView({ block: 'center' }); for (let i = 0; i < 600; i++) { if (d.tagName === 'PLAY-GROUND' ? d.set && !d.board.inert : d.stage || !d.problem.hidden || d.gate?.isConnected) return true; await wait(100) } return false },
    says: id => { const d = document.getElementById(id); return d.tagName === 'PLAY-GROUND' ? { is: d.controls.filter(c => c.el.isConnected && !c.name.startsWith('drawing') && !turns[id]?.includes(c.name)).map(c => `${c.name}: ${value(c.el)}`), points: d.log.filter(q => q.name.startsWith('drawing')).length, done: [...d.board.querySelectorAll('.task.done')].length, own: !!d.own, log: d.log.length, words: d.board.innerText.replace(/\s+/g, ' ').slice(0, 1500) } : { is: [d.text, d.at, JSON.stringify(d.graph?.values ?? null), ...[...d.sliders.querySelectorAll('input, select')].map(q => q.value)], wrong: !d.problem.hidden && !d.problem.classList.contains('hint') } },
    // Change everything once, as a reader would do it.
    async change(id) {
      const d = document.getElementById(id); let n = 0
      if (d.tagName !== 'PLAY-GROUND') { const i = rangeOf(d.sliders); if (i) { i.value = +i.min + .3 * (i.max - i.min); i.dispatchEvent(new Event('input', { bubbles: true })); n++ } const text = d.text + '\n// mine'; d.editor.write(text); d.edited(text, 30); await wait(120); for (let i = 0; i < 200 && d.sprout; i++) await wait(100); return n + 1 }          // a new world grows in small steps
      const did = new Set(); for (let round = 0; round < 7; round++) {
        const c = d.controls.find(c => c.el.isConnected && !did.has(c.name) && !c.el.closest('[hidden]')); if (!c) break; did.add(c.name); const e = c.el, r = e.querySelector('input[type=range]'), t = e.querySelector('input[type=checkbox]'), m = e.querySelector('select'), code = e.querySelector('code[contenteditable]')
        if (c.name.startsWith('drawing')) { for (let k = 0; k < 3; k++) e.querySelector('canvas').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })) }
        else if (code) { code.append('\n// mine'); code.dispatchEvent(new InputEvent('input', { bubbles: true })) }
        else if (r) { r.value = +r.min + .35 * (r.max - r.min); r.dispatchEvent(new Event('input', { bubbles: true })) } else if (t) t.click(); else if (m) { m.selectedIndex = (m.selectedIndex + 1) % m.options.length; m.dispatchEvent(new Event('change', { bubbles: true })) }
        else { const all = [...e.querySelectorAll('button')], now = all.findIndex(q => q.getAttribute('aria-pressed') === 'true'); all[(now + 1) % all.length]?.click() } n++; await wait(code ? 420 : 60)
      } return n
    },
    // What is still held of this chapter?
    held: id => { const all = of(id), pixels = all.flatMap(d => [...d.querySelectorAll('canvas')]).reduce((n, c) => n + c.width * c.height, 0); return { awake: all.filter(d => d.tagName !== 'PLAY-GROUND' && (d.stage || d.graph || d.shown)).length, set: all.filter(d => d.set).map(d => [d.id, !!d.own]), pixels } },
  }
}, lab)
for (const id of chapters) {
  console.log(id); await go(id); const ids = await p.evaluate(([q, n]) => hands.ids(q, n), [id, most]), before = {}; let n = 0
  for (const [q] of ids) { if (!await p.evaluate(i => hands.awake(i), q)) { ok(`${q} wakes up`, false); continue } n += await p.evaluate(i => hands.change(i), q); await p.waitForTimeout(150); before[q] = await p.evaluate(i => hands.says(i), q) }
  const next = pages[(pages.indexOf(id) + 1) % pages.length], after = pages[(pages.indexOf(id) + 2) % pages.length]; await go(next); const still = await p.evaluate(q => hands.held(q), id); await go(after); const held = await p.evaluate(q => hands.held(q), id), stay = held.set.filter(q => !q[1])
  ok(`${n} things changed in ${ids.length} scenes and instruments; the chapter before stays awake, and the one before that lets go`, still.awake + still.set.length > 0 && !held.awake && !stay.length && held.set.length <= 16, JSON.stringify({ next: { awake: still.awake, set: still.set.length }, held: { ...held, set: held.set.length, stay: stay.map(q => q[0]) } }).slice(0, 600))
  await go(id); let same = 0, points = 0; for (const [q, play] of ids) {
    const was = before[q]; if (!was) continue; if (!await p.evaluate(i => hands.awake(i), q)) { ok(`${q} wakes up again`, false); continue } await p.waitForTimeout(100); const now = await p.evaluate(i => hands.says(i), q), a = JSON.stringify(was.is), z = JSON.stringify(now.is)
    if (a === z && (was.done ?? 0) <= (now.done ?? 0) && !(now.wrong && !was.wrong)) same++; else ok(`${q} is as it was`, false, `\n      before ${a.slice(0, 700)}\n      after  ${z.slice(0, 700)}${now.wrong ? ' and it is broken' : ''} ${was.done ?? ''} ${now.done ?? ''}`); points += now.points ?? 0
    if (play && process.env.WORDS && was.words !== now.words) console.log('      other words:', q, '\n        ', was.words.slice(0, 240), '\n        ', now.words.slice(0, 240))
  }
  ok(`${same} of ${Object.keys(before).length} are as their reader has left them, with ${points} points of drawings`, same === Object.keys(before).length)
}
console.log(bad.length ? `${bad.length} FAULTS` : 'left: whoever comes back finds what he has written'); await b.close(); s.close?.(); process.exit(bad.length ? 1 : 0)
