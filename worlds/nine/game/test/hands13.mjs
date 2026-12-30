// Use the instruments and the scenes of chapter 13 as a reader would, and check what they do.   node test/hands13.mjs [id,id] [calm]     calm: as for readers who asked for less motion
import { serve, open } from './shot.mjs'
const words = process.argv.slice(2), calm = words.includes('calm'), only = words.find(w => w && w !== 'calm')?.split(','), { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1300, height: 1000 }, reducedMotion: calm ? 'reduce' : null })
const bad = []; p.on('console', m => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) bad.push(m.text().slice(0, 300)) }); p.on('pageerror', e => bad.push('PAGEERROR ' + e.message.slice(0, 300)))
await p.goto(url + '/site/index.html'); await p.evaluate(() => { window.__steady = 1 }); await p.waitForTimeout(2000)
let failed = 0
const ok = (name, yes, more = '') => { if (!yes) failed++; console.log((yes ? 'ok   ' : 'FAIL ') + name, more) }
const go = async id => { if (only && !only.includes(id)) return false; await p.evaluate(q => document.getElementById(q).scrollIntoView({ block: 'center' }), id); for (let k = 0; k < 60 && !await p.evaluate(q => document.getElementById(q).set, id); k++) await p.waitForTimeout(400); await p.evaluate(q => document.getElementById(q).scrollIntoView({ block: 'center' }), id); await p.waitForTimeout(1500); return true }
const text = sel => p.evaluate(q => document.querySelector(q)?.textContent ?? '', sel), says = async id => p.evaluate(q => [...document.querySelectorAll(`#${q} .say`)].map(e => e.textContent), id)
const button = async (id, name) => { const e = await p.evaluateHandle(([q, n]) => [...document.querySelectorAll(`#${q} button`)].find(b => b.textContent.trim() === n || b.getAttribute('aria-label') === n), [id, name]); const el = e.asElement(); if (!el) throw Error(`${id} has no button ${name}`); await el.scrollIntoViewIfNeeded(); await el.click(); await p.waitForTimeout(350) }
const slide = async (id, name, value) => { await p.evaluate(([q, n, v]) => { const i = [...document.querySelectorAll(`#${q} label, #${q} .timeline`)].find(l => l.textContent.trim().startsWith(n) || l.classList.contains('timeline') && n === 'timeline').querySelector('input'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })) }, [id, name, value]); await p.waitForTimeout(450) }
const tick = async (id, name) => { const e = await p.evaluateHandle(([q, n]) => [...document.querySelectorAll(`#${q} label.tick`)].find(l => l.textContent.includes(n)).querySelector('input'), [id, name]); await e.asElement().click(); await p.waitForTimeout(450) }
const done = id => p.evaluate(q => [...document.querySelectorAll(`#${q} .task`)].map(t => t.classList.contains('done')), id)
const flat = async (id, k = 0) => { const e = (await p.$$(`#${id} .flat-view canvas`))[k]; await e.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); return e.boundingBox() }
const rewrite = async (id, change) => { const src = await p.evaluate(q => document.querySelector(`#${q} .desk code`).textContent, id), next = change(src); if (next === src) throw Error('nothing was changed in ' + id); await p.evaluate(q => { const c = document.querySelector(`#${q} .desk code`); c.focus(); getSelection().selectAllChildren(c) }, id); await p.keyboard.insertText(next.trimEnd()); await p.waitForTimeout(1300) }

const drag = async (from, to) => { await p.mouse.move(...from); await p.mouse.down(); await p.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 4 }); await p.mouse.move(...to, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(350) }
const wait = async (test, seconds = 60) => { for (let k = 0; k < seconds * 2; k++) { if (await test()) return true; await p.waitForTimeout(500) } return false }


const said = async (id, k = 0) => (await says(id))[k] ?? '', dones = async id => (await done(id)).join()

// The same numbers in the browser and in Node, to the last digit: 40 seconds of a gait, and a whole search.
if (!only || only.includes('exact')) {
  const R = await import('../site/lib/reverie.js'), work = R => { const b = R.kit.foundling({ seed: 17 }), m = R.measure(b, { rate: .7, row: 41.3, lift: 33.1, lag: .04, next: .31, late: .62 }, { seconds: 40 }), t = R.tune(R.swing.limits).tries(120).wish(R.walking(b)).evolve(); return [...m.path.at(-1), m.effort, t.score, ...Object.values(t.values)] }
  const here = work(R), there = await p.evaluate(async code => (0, eval)(`(${code})`)(await import('/site/lib/reverie.js')), work.toString()); ok('the browser finds the same gait', here.every((v, i) => v === there[i]), here.map((v, i) => v === there[i] ? '=' : `${v} ${there[i]}`).join(' '))
}
if (await go('stroke-play')) {
  await button('stroke-play', 'Five strokes'); await p.waitForTimeout(7500); ok('4 kilograms: the tip slides', /0\.0 meters from the start/.test(await said('stroke-play')), await said('stroke-play')); await button('stroke-play', 'Back to the start')
  await slide('stroke-play', 'on the tip while the arm goes back', 7); await slide('stroke-play', 'while it comes', 2); await button('stroke-play', 'Five strokes'); ok('the stone', await wait(async () => /5 strokes, and the body is 4\.0 meters/.test(await said('stroke-play')), 12) && (await done('stroke-play'))[0], await said('stroke-play'))
  await button('stroke-play', 'Back to the start'); await slide('stroke-play', 'on the tip while the arm goes back', 3); await slide('stroke-play', 'while it comes', 7); await button('stroke-play', 'Five strokes'); ok('backwards, as in exercise 1', await wait(async () => /5 strokes, and the body is −4\.0 meters/.test(await said('stroke-play')), 12) && (await done('stroke-play'))[1], await said('stroke-play'))
}
if (await go('gaitdesk-play')) {
  ok('the usual numbers', /gets 2\.71 meters farther/.test(await said('gaitdesk-play')), await said('gaitdesk-play')); await slide('gaitdesk-play', 'late:', .25); ok('it presses the other way', /gets 2\.06 meters/.test(await said('gaitdesk-play')), await said('gaitdesk-play')); await slide('gaitdesk-play', 'late:', .5); ok('it presses for half of both ways', /gets 0\.12 meters/.test(await said('gaitdesk-play')), await said('gaitdesk-play'))
  for (const [n, v] of [['late', .75], ['rate', .8], ['row', 60], ['lift', 15]]) await slide('gaitdesk-play', n + ':', v); ok('five meters by hand', (await done('gaitdesk-play'))[0], await said('gaitdesk-play')); for (let k = 0; k < 3; k++) await button('gaitdesk-play', 'Throw all six'); await button('gaitdesk-play', 'three arms'); await button('gaitdesk-play', 'As at the start'); ok('another body', /meters farther/.test(await said('gaitdesk-play')), await said('gaitdesk-play'))
}
if (await go('wishbench-play')) {
  // The recipe of the text: four repairs, one after another, and the last one reaches the goal.
  const search = async () => { await button('wishbench-play', 'Search'); await p.waitForTimeout(600); await wait(async () => /After 40 seconds/.test(await said('wishbench-play')), 60) }, state = async () => [(await done('wishbench-play'))[0], await said('wishbench-play')]
  await wait(async () => /After 40 seconds/.test(await said('wishbench-play')), 60); ok('it lies on its back', /on its back/.test(await said('wishbench-play')), await said('wishbench-play')); await tick('wishbench-play', 'times upright'); await search(); ok('upright', !/on its back/.test(await said('wishbench-play')) && !(await state())[0], await said('wishbench-play'))
  await slide('wishbench-play', 'price of effort', 2); await search(); ok('a price for effort', !(await state())[0], await said('wishbench-play')); await button('wishbench-play', '30° cost 1 m'); await search(); ok('a price for turning reaches the goal', (await state())[0] && /It walks\./.test(await said('wishbench-play')), await said('wishbench-play')); ok('the table', (await says('wishbench-play')).some(q => /far \* upright - 2 \* effort - turned \/ 30/.test(q)))
}
if (await go('aftertest-play')) {
  const ready = () => wait(async () => /^With a test/.test(await said('aftertest-play')), 160); await ready(); ok('five seconds', /5 of twelve/.test(await said('aftertest-play')), await said('aftertest-play')); await button('aftertest-play', '30° cost 1 m'); await p.waitForTimeout(500); await ready(); ok('a price for turning', /a price for turning, 9 of twelve/.test(await said('aftertest-play')) && !(await done('aftertest-play'))[0], await said('aftertest-play'))
  await button('aftertest-play', 'is free'); await button('aftertest-play', '20 seconds'); await p.waitForTimeout(500); await ready(); ok('twenty seconds', /11 of twelve/.test(await said('aftertest-play')) && (await done('aftertest-play'))[0], await said('aftertest-play'))
}
if (await go('fogmap-play')) {
  const c = await flat('fogmap-play'), hit = async (x, y) => { await p.mouse.click(c.x + x * c.width, c.y + y * c.height); await p.waitForTimeout(500) }; await hit(.5, .5); ok('a try', /Try 1 of 24: next 0\.50, late 0\.50/.test(await said('fogmap-play')), await said('fogmap-play')); await hit(.917, .29); ok('the summit', /^Try 2/.test(await said('fogmap-play')) && (await done('fogmap-play'))[0], await said('fogmap-play'))
  await button('fogmap-play', 'New fog'); await hit(.36, .35); await button('fogmap-play', 'Let a climber go on'); ok('a climber uses the other tries', await wait(async () => /Try 24/.test(await said('fogmap-play')), 30), await said('fogmap-play')); await button('fogmap-play', 'Lift the fog'); await p.waitForTimeout(4000)
}
if (await go('climbers-play')) { await wait(async () => /^Search 1/.test(await said('climbers-play', 1)), 60); ok('small steps get stuck', !(await done('climbers-play'))[0], await said('climbers-play', 1)); await slide('climbers-play', 'step', .06); await slide('climbers-play', 'patience', 12); ok('all ten searches', (await done('climbers-play'))[0], await said('climbers-play', 1)) }
if (await go('families-play')) {
  await wait(async () => /^Generation 1/.test(await said('families-play')), 60); ok('the first generation', /belong to 6 families\. The best of them has 62%/.test(await said('families-play')), await said('families-play')); for (let k = 0; k < 5; k++) await button('families-play', 'Next'); ok('one family after five steps', /^Generation 6: the six that stay belong to 1 family/.test(await said('families-play')), await said('families-play'))
  await button('families-play', 'Last'); ok('on the best hill', /9\d%/.test(await said('families-play')) && !(await done('families-play'))[0], await said('families-play')); for (let k = 0; k < 4; k++) await button('families-play', 'Another search'); ok('the wrong hill', (await done('families-play'))[0] && /66%/.test(await said('families-play')), await said('families-play')); await button('families-play', 'First'); await button('families-play', 'Play'); ok('it plays by itself', await wait(async () => /^Generation [4-9]/.test(await said('families-play')), 20), await said('families-play'))
}
if (await go('tinysearch-play')) {
  ok('240 tries', /^240 tries in 10 generations\. The best score is 3\.29/.test(await said('tinysearch-play')), await said('tinysearch-play')); await button('tinysearch-play', 'Nothing is moved'); await p.waitForTimeout(1500); ok('nothing is moved', /score is 1\.88, and in the first generation it was 1\.88/.test(await said('tinysearch-play')), await said('tinysearch-play')); await button('tinysearch-play', 'Mixed children'); await p.waitForTimeout(1200); ok('mixed children', /^240/.test(await said('tinysearch-play')), await said('tinysearch-play')); await button('tinysearch-play', 'The whole search'); await p.waitForTimeout(1200)
  await rewrite('tinysearch-play', q => q.replace('rng(-0.15, 0.15)', 'rng(-0.1, 0.1)').replace("'pebble'", "'dawn'")); ok('the goal', await wait(async () => (await done('tinysearch-play'))[0], 12), await said('tinysearch-play'))
  await button('tinysearch-play', 'The whole search'); await p.waitForTimeout(1200); await rewrite('tinysearch-play', q => q.replace('[parent, child(parent), child(parent), child(parent)]', '[child(parent), child(parent), child(parent), child(parent)]')); await p.waitForTimeout(1500); ok('exercise 6', /score is 1\.6/.test(await said('tinysearch-play')), await said('tinysearch-play'))
}
if (await go('heats-play')) { ok('the known results', /throwing 3\.55, climb 6\.03, evolve 6\.44\. In 20 of 20/.test(await said('heats-play')), await said('heats-play')); await button('heats-play', '30'); await button('heats-play', 'Start'); ok('twenty rounds', await wait(async () => /In 20 of 20/.test(await said('heats-play')), 120) && (await done('heats-play'))[0], await said('heats-play')) }
if (await go('whosegait-play')) { ok('the table is full', /Body 1 with the gait that was found for it: a score of 8\.7/.test(await said('whosegait-play')), await said('whosegait-play')); const c = await flat('whosegait-play'), L = 78, w = (c.width - L - 4) / 6, h = (c.height - 44) / 6; await p.mouse.click(c.x + L + .5 * w, c.y + 40 + 2.5 * h); await p.waitForTimeout(600); ok('body 3 with the gait of body 1', /Body 3 with the gait of body 1: a score of 3\.0\. Its own gait has 1\.8/.test(await said('whosegait-play')) && (await done('whosegait-play'))[0], await said('whosegait-play')) }
if (await go('overhang-play')) {
  const calm = () => p.waitForTimeout(2500); await button('overhang-play', 'Let the search build'); await calm(); ok('the search', /reach 2\.2\d meters/.test(await said('overhang-play')) && (await done('overhang-play'))[0], await said('overhang-play')); await button('overhang-play', 'A bird lands'); await calm(); ok('the bird is too much', /fell/.test(await said('overhang-play')), await said('overhang-play')); await button('overhang-play', 'Build it again')
  await slide('overhang-play', 'margin', 5); await calm(); await button('overhang-play', 'A bird lands'); await p.waitForTimeout(3500); ok('with a margin the bird may stay', (await done('overhang-play'))[1], await said('overhang-play')); const c = await flat('overhang-play'); await drag([c.x + c.width * .5 + 60, c.y + 80], [c.x + c.width * .5 + 200, c.y + 80])
}
if (await go('gym-play')) {
  const over = () => wait(async () => /The search is done/.test(await said('gym-play')), 90); await over(); ok('five arms', /240 of 240/.test(await said('gym-play')) && !(await done('gym-play'))[0], await said('gym-play')); await button('gym-play', 'One arm'); await p.waitForTimeout(1500); await over(); ok('one arm lies still', /gets 0\.[0-2] meters/.test(await said('gym-play')) && !(await done('gym-play'))[0], await said('gym-play'))
  await rewrite('gym-play', q => q.replace('return far * upright', 'return far < 1 ? far - 100 : far * upright')); await p.waitForTimeout(1500); await over(); ok('one arm walks, as the third tab of the village shows', (await done('gym-play'))[0], await said('gym-play')); await button('gym-play', 'It dances'); await p.waitForTimeout(1500); await over(); ok('it dances', /done/.test(await said('gym-play')), await said('gym-play'))
}
// The scenes: every tab runs in the page, and does what the text and its caption say. run() lets the world of a scene go on without drawing it, so that a minute does not take a minute.
const look = (id, f, ...a) => p.evaluate(([q, f, a]) => new Function('d', 'a', 'return ' + f)(document.getElementById(q), a), [id, f, a])
const run = async (id, seconds) => { for (let left = seconds; left > 0; left -= 5) await p.evaluate(([q, n]) => { const d = document.getElementById(q), far = { at: { x: 99, y: 0, z: 99 }, on: false }; for (let k = 0; k < n * 30; k++) d.session.tick(1 / 30, far); d.stale = true }, [id, Math.min(5, left)]) }
const see = async (id, tab = 0) => {
  if (only && !only.includes(id)) return false
  await p.evaluate(q => document.getElementById(q).scrollIntoView({ block: 'center' }), id); await wait(() => look(id, "!!d.graph && d.classList.contains('drawn')"), 90)
  await look(id, 'd.tabs.length > 1 ? d.open(a[0]) : d.restart()', tab); await p.waitForTimeout(400); await wait(() => look(id, "!d.problem.hidden || !!d.graph && d.classList.contains('drawn') && !d.stale || !!d.session?.now"), 60)
  const broken = await look(id, 'd.problem.hidden ? "" : d.problem.textContent'); ok(`${id}, tab ${tab + 1}`, !broken, broken || await look(id, 'd.status.textContent')); return !broken
}
// Where every mover is, how upright it stands (1, 0 on its side, −1 on its back), how long it has been under way, and whether it sleeps.
const movers = id => look(id, "d.session.agents.filter(a => a.self.run).map(a => ({ x: a.self.at.x, z: a.self.at.z, up: a.self.run.x[4], t: a.self.run.t, asleep: a.self.asleep, from: a.self.home.there([0, 0, 0]) }))"), way = m => Math.hypot(m.x - m.from[0], m.z - m.from[2]), one = v => v.map(q => q.toFixed(1)).join(' ')
// One round of a mover that begins again and again: from its start to t seconds after it.
const until = async (id, t) => { for (let k = 0; k < 400; k++) { const [m] = await movers(id); if (m.t < .1) break; await run(id, .05) } await run(id, t); return movers(id) }
const text_ = async (id, change) => { const next = change(await look(id, 'd.text')); await look(id, 'd.editor.write(a[0]), d.edited(a[0], 10)', next); await p.waitForTimeout(700); await wait(() => look(id, '!!d.session?.now'), 30) }

if (await see('stranded-demo')) { await run('stranded-demo', 5); const m = await movers('stranded-demo'); ok('nobody is two meters away after ten seconds', m.length === 3 && m.every(q => way(q) < 2), one(m.map(way))) }
if (await see('six-demo')) {
  const [m] = await until('six-demo', 7); ok('it walks to the right', m.x - m.from[0] > 2 && m.up > .9, `${(m.x - m.from[0]).toFixed(2)} m`)
  await text_('six-demo', q => q.replace('late: 0.75', 'late: 0.25')); const [n] = await until('six-demo', 7); ok('with late at 0.25 to the left', n.x - n.from[0] < -1 && way(n) > 1.5, `${(n.x - n.from[0]).toFixed(2)} m`)
  await text_('six-demo', q => q.replace('late: 0.25', 'late: 0.5')); const [o] = await until('six-demo', 7); ok('with late at 0.5 nowhere', way(o) < .6, `${way(o).toFixed(2)} m`); await look('six-demo', 'd.tabs[0].code = d.tabs[0].start, d.open(0)')
}
if (await see('cheat-demo', 0)) { const [m] = await until('cheat-demo', 5); ok('it has fallen over', m.up < .5, `up ${m.up.toFixed(2)}`) }
if (await see('cheat-demo', 1)) { const [m] = await until('cheat-demo', 6); ok('it is on its back', m.up < -.1 && way(m) > 3, `up ${m.up.toFixed(2)}, ${way(m).toFixed(1)} m`) }
if (await see('cheat-demo', 2)) { const [m] = await until('cheat-demo', 6); ok('it is upright, and far', m.up > .7 && way(m) > 3, `up ${m.up.toFixed(2)}, ${way(m).toFixed(1)} m`) }
if (await see('cheat-demo', 3)) {
  const [m] = await until('cheat-demo', 6); ok('it walks', m.up > .7 && way(m) > 3.5, `up ${m.up.toFixed(2)}, ${way(m).toFixed(1)} m`)
  await text_('cheat-demo', q => q.replace(', { again: 7 }', '')); await run('cheat-demo', 35); const [n] = await movers('cheat-demo'); ok('in circles, when it is left alone for 40 seconds', Math.abs(way(n) - 7.5) < 1, `${way(n).toFixed(1)} m`)
}
if (await see('islands-demo', 0)) { const m = await until('islands-demo', 3.8); ok('16 copies on their feet', m.length === 16 && m.every(q => q.up > .8), one(m.map(q => q.up))) }
if (await see('islands-demo', 1)) ok('a light wherever a climber has stood', await look('islands-demo', "d.graph.find('light').length") > 40, await look('islands-demo', "d.graph.find('light').length + ' lights'"))
if (await see('lanes-demo')) { const m = await until('lanes-demo', 5.8), far = m.sort((a, b) => a.from[2] - b.from[2]).map(q => q.x - q.from[0]); ok('the lanes in front get farther', m.length === 10 && far.every((v, i) => !i || v > .65 * Math.max(...far.slice(0, i))) && far[9] > 2.5 * far[0], one(far)) }
const rings = id => look(id, "d.graph.find('ring').length")
for (const [k, name] of [[0, 'the loud one'], [1, 'the one that lies still'], [2, 'the quiet one']]) if (await see('quiet-demo', k)) { const [m] = await until('quiet-demo', 6); const n = await rings('quiet-demo'); ok(name, k === 1 ? way(m) < .5 : way(m) > 2 && n > 1, `${way(m).toFixed(1)} m, ${n} rings in the second round`) }
if (await see('stack-demo')) {
  const out = () => look('stack-demo', "Math.max(...d.graph.find('flat').map(n => n.matrix[12])) + 1"), a = await out(); await p.evaluate(() => { const i = document.querySelector('#stack-demo .sliders input'); i.value = 0; i.dispatchEvent(new Event('input', { bubbles: true })) }); await p.waitForTimeout(2500)
  const c = await out(); ok('without a margin the stack reaches farther', Math.abs(a - 2.34) < .02 && Math.abs(c - 2.57) < .02, `${a.toFixed(2)} and ${c.toFixed(2)} m`)
}
if (await see('landing-demo', 0)) { await run('landing-demo', 5); const m = await movers('landing-demo'); ok('twelve sleep', m.length === 12 && m.every(q => q.asleep && way(q) < .3), one(m.map(way))) }
for (const k of [1, 2, 3]) if (await see('landing-demo', k)) {
  const before = (await movers('landing-demo')).filter(q => !q.asleep).length; let t = 5; for (; t < 150 && (await movers('landing-demo')).some(q => q.asleep); t += 5) await run('landing-demo', 5)
  const m = await movers('landing-demo'); ok('they get up one by one', before < 6 && m.length === 12 && m.every(q => !q.asleep), `${before} are awake at first, all of them after ${t} s`)
  await run('landing-demo', 25); const n = await movers('landing-demo'); if (k > 1) ok('and come ashore', n.filter(q => q.z > -1.5).length >= 9 && n.filter(q => q.up > .5).length >= 10, `${n.filter(q => q.z > -1.5).length} are on the beach, ${n.filter(q => q.up > .5).length} on their feet`)
}
// For readers who asked for less motion, the finale comes to rest when everybody has found a gait and gone to one place.
if (calm && await see('landing-demo', 3)) { let t = 5; const works = () => look('landing-demo', 'd.session.agents.some(a => a.self.goal && !a.self.goal.own || a.self.busy)'); for (; t < 240 && await works(); t += 5) await run('landing-demo', 5); await p.waitForTimeout(2500); const now = () => look('landing-demo', 'd.session.now'), a = await now(); await p.waitForTimeout(2500); ok('it comes to rest', await now() === a && (await movers('landing-demo')).every(q => !q.asleep), `after ${t} s`) }
console.log(bad.length ? 'errors: ' + bad.join(' | ') : 'no errors on the page', failed ? `${failed} FAILED` : 'all hands ok'); await b.close(); s.close(); process.exit(failed || bad.length ? 1 : 0)
