// Use the scenes of chapter 26 as a reader would: let the wood follow the wind, wait for the wave, make the island with the Nursery. And the sections about plants and land: pull a tree away, let its leaves stay as they are, turn a traveler, and change who is drawn.
// node test/hands26b.mjs [lee,breath,own,far,turned,choose]      PICS=folder keeps pictures of the scenes
import fs from 'node:fs'
import { serve, open } from './shot.mjs'
const only = process.argv[2]?.split(','), PICS = process.env.PICS, { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1300, height: 1000 } })
const bad = []; p.on('console', m => { if (m.type() === 'error' && !/404|favicon|^Hint/.test(m.text())) bad.push(m.text().slice(0, 300)) }); p.on('pageerror', e => bad.push('PAGEERROR ' + e.message.slice(0, 300)))
await p.goto(url + (process.env.PAGE ?? '/site/index.html')); await p.evaluate(() => { window.__steady = 1 }); await p.waitForTimeout(2000)
let failed = 0
const ok = (name, yes, more = '') => { if (!yes) failed++; console.log((yes ? 'ok   ' : 'FAIL ') + name, more) }
const wait = ms => p.waitForTimeout(ms), center = q => p.evaluate(q => document.querySelector(q).scrollIntoView({ block: 'center' }), q)
const go = async id => { await center('#' + id); for (let k = 0; k < 90 && !await p.evaluate(q => { const e = document.getElementById(q); return e.set || e.graph?.values }, id); k++) await wait(400); await center('#' + id); await wait(900) }
const said = id => p.evaluate(q => [...document.querySelectorAll(`#${q} .say`)].map(e => e.textContent).join(' '), id), tasks = id => p.evaluate(q => [...document.querySelectorAll(`#${q} .task`)].map(e => e.classList.contains('done')), id)
const tab = async (id, n) => { await center(`#${id} .tabs`); await wait(300); await p.evaluate(([id, n]) => document.querySelector(`#${id} .tabs button:nth-child(${n})`).click(), [id, n]); for (let k = 0; k < 90 && await p.evaluate(([id, n]) => { const d = document.getElementById(id); return d.at !== n - 1 || !d.graph }, [id, n]); k++) await wait(400); await wait(900) }
const problem = id => p.evaluate(q => { const e = document.querySelector(`#${q} .problem`); return e && !e.hidden ? e.textContent : '' }, id)
const corner = async id => { const t = await p.evaluate(q => document.querySelector(`#${q} .status`).textContent, id), m = t.match(/triangles ([\d,]+), orders (\d+)/); return m ? [+m[1].replace(/,/g, ''), +m[2]] : [0, 0, t] }
// The corner of a scene tells the truth as soon as all forms are there: helpers make them, one after the other.
const steady = async id => { let was = -1, same = 0, now = [0, 0]; for (let k = 0; k < 120 && same < 4; k++) { await wait(700); now = await corner(id); same = now[0] === was && was > 0 ? same + 1 : 0; was = now[0] } return now }
const edit = async (id, change) => { const q = `#${id} .desk pre code`; await center(q); const old = await p.evaluate(q => document.querySelector(q).textContent, q), now = change(old); if (old === now) throw new Error('nothing to change in ' + id); await p.evaluate(q => { const c = document.querySelector(q); c.focus(); getSelection().selectAllChildren(c) }, q); await p.keyboard.insertText(now.trimEnd()); await wait(2600); return old }
const part = async (name, f) => { if (only && !only.some(q => name.includes(q))) return; const n = bad.length; try { await f() } catch (e) { ok(name, false, e.message.slice(0, 200)) } if (bad.length > n) ok(name + ': no errors on the page', false, bad.slice(n).join(' | ')) }

// The picture of a scene, from its own canvas.
const keep = async (id, name) => { if (!PICS) return; fs.mkdirSync(PICS, { recursive: true }); const d = await p.evaluate(q => { const v = document.getElementById(q), c = v.canvas, e = document.createElement('canvas'); e.width = c.width; e.height = c.height; const g = e.getContext('2d'); for (const l of [c, v.sheet]) if (l) g.drawImage(l, 0, 0, e.width, e.height); return e.toDataURL('image/png') }, id); fs.writeFileSync(`${PICS}/${name}.png`, Buffer.from(d.split(',')[1], 'base64')) }
const drag = async (id, v) => { await p.evaluate(([id, v]) => { const i = [...document.querySelectorAll('input[type=range]')].find(i => i.id.startsWith(id)); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })) }, [id, v]); await wait(2500) }

await part('lee', async () => {
  const id = 'lee-demo', wood = () => p.evaluate(q => { const l = []; document.getElementById(q).graph.each(c => { if (c.name === 'umbrella' || c.name === 'fernpalm') l.push([c.matrix[12], c.matrix[14]]) }); return [l.length, ...[0, 1].map(k => +(l.reduce((n, a) => n + a[k], 0) / l.length).toFixed(1))] }, id)
  await go(id); let w = await wood(); ok('the same everywhere', w[0] > 15 && Math.hypot(w[1], w[2]) < 8 && !await problem(id), w.join(' ')); await wait(3000); await keep(id, 'lee1')
  await tab(id, 2); w = await wood(); ok('behind the shell', w[1] > 10 && !await problem(id), w.join(' ')); await wait(3000); await keep(id, 'lee2'); await tab(id, 3); w = await wood(); ok('the wind from the northeast', w[1] < -5 && w[2] > 5 && !await problem(id), w.join(' ')); await wait(3000); await keep(id, 'lee3')
  await drag(id, 180); w = await wood(); ok('from the south, the wood stands in the north', w[2] < -10 && Math.abs(w[1]) < 6 && !await problem(id), w.join(' ')); await wait(2000); await keep(id, 'lee4')
})
await part('breath', async () => { const id = 'breath-demo'; await go(id); ok('the island breathes', !await problem(id), await problem(id)); await wait(6000); await keep(id, 'breath1'); await wait(5000); await keep(id, 'breath2'); ok('and goes on', !await problem(id)) })
await part('own', async () => {
  const id = 'own-demo', rest = await p.evaluate(() => { const r = window.__rest; window.__rest = 0; return r }); await center('#' + id); await wait(2500);          // the tests let every scene begin by itself (shot.mjs), a reader is asked first
   ok('it waits until somebody asks for the island', await p.evaluate(q => document.querySelector(`#${q} .offer`)?.textContent, id) === 'Make this island'); await p.evaluate(q => document.querySelector(`#${q} .offer`).click(), id); await p.evaluate(r => { window.__rest = r }, rest); const t0 = Date.now(); for (let k = 0; k < 400 && !await p.evaluate(q => { const e = document.getElementById(q); return e.graph?.values || (e.querySelector('.problem') && !e.querySelector('.problem').hidden) }, id); k++) await wait(500); ok('the island is there', !await problem(id), await problem(id) || `${Math.round((Date.now() - t0) / 1000)} s`); await steady(id); await keep(id, 'own1')
})
await part('far', async () => {
  await go('far'); const q = '#far input[type=range]', first = await said('far'); ok('the tree says how many of its triangles are left', /Of 320,256 triangles, [\d,]+ are left/.test(first), first); ok('no goal is reached before anybody has done anything', !(await tasks('far')).some(Boolean))
  await p.focus(q); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await wait(1200); const second = await said('far'); ok('the arrow keys pull it away', +second.match(/At (\d+) m/)[1] > +first.match(/At (\d+) m/)[1], second)
  await p.evaluate(q => { const i = document.querySelector(q); i.value = 100; i.dispatchEvent(new Event('input', { bubbles: true })) }, q); for (let k = 0; k < 40 && !/At 320 m/.test(await said('far')); k++) await wait(300); const last = await said('far'); ok('at the end it stands 320 meters away', /At 320 m/.test(last), last); ok('fewer than 1 in 100 triangles', (await tasks('far'))[0], last)
  ok('the second goal waits for the switch', !(await tasks('far'))[1]); await p.evaluate(() => [...document.querySelectorAll('#far input')].find(i => i.type === 'checkbox' || i.getAttribute('role') === 'switch').click()); await wait(900); ok('leaves that stay as they are', (await tasks('far'))[1]); ok('both pictures know it', await p.evaluate(() => document.getElementById('far').scenes.every(v => v.stage.U.wider.value === 0)))
})
await part('turned', async () => {
  await go('turned-demo'); const [a, orders] = await steady('turned-demo'); ok('the wood from the ground', a > 60000 && a < 450000 && orders < 220, `${a} triangles, ${orders} orders`); ok('no problem', !await problem('turned-demo'))
  await tab('turned-demo', 2); const [c, d] = await steady('turned-demo'); ok('the same wood from above', c > 40000 && d < 220 && !await problem('turned-demo'), `${c} triangles, ${d} orders`)
  const i = await p.evaluate(() => [...document.querySelectorAll('input[type=range]')].find(i => i.id.startsWith('turned-demo'))?.id); ok('there is a slider', !!i); await p.evaluate(i => { const e = document.getElementById(i); e.value = 200; e.dispatchEvent(new Event('input', { bubbles: true })) }, i); await wait(1500); const [e2] = await steady('turned-demo'); ok('somebody else is seen when the traveler turns', e2 !== c && e2 > 20000, `${e2} triangles`)
})
await part('choose', async () => {
  await go('choose-demo'); const [a, orders] = await steady('choose-demo'); ok('three forms', a > 200000 && a < 360000 && orders < 16, `${a} triangles, ${orders} orders`)
  const old = await edit('choose-demo', t => t.replace('if (!sees(middle, side)) continue', '')); const [c] = await steady('choose-demo'); ok('without the question everybody is drawn', c > 2 * a && !await problem('choose-demo'), `${c} triangles`)
  await edit('choose-demo', () => old.replace('return lists', 'return [[0, 99999]]')); await wait(1500); const told = await problem('choose-demo'); ok('a chooser that asks for somebody who is not there gets a hint', /99999/.test(told), told.slice(0, 160)); await edit('choose-demo', () => old); await wait(1500); ok('and it goes on', !await problem('choose-demo'))
})
console.log(failed ? `${failed} failed` : 'all fine'); await b.close(); s.close(); process.exitCode = failed ? 1 : 0
