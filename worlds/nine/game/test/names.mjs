// A name that nobody has, and that is nearly right: does the scene say so, does it go on, and is the hint gone when the name is right again?   node test/names.mjs [out.png]
import { serve, open } from './shot.mjs'
const [, , out] = process.argv, { s, url } = await serve(), b = await open(), p = await b.newPage({ viewport: { width: 1200, height: 900 } }), bad = []; p.on('pageerror', e => bad.push(e.message.slice(0, 300)))
await p.goto(url + (process.env.PAGE ?? '/site/index.html') + '#guide'); await p.waitForTimeout(1500); await p.evaluate(() => document.getElementById('own-animal').scrollIntoView({ block: 'center' })); await p.waitForFunction(() => document.getElementById('own-animal').graph)
await p.evaluate(() => document.querySelectorAll('#own-animal .tabs button')[3].click()); await p.waitForTimeout(3000)
const look = () => p.evaluate(() => { const d = document.getElementById('own-animal'), q = d.problem; return { shown: !q.hidden, hint: q.classList.contains('hint'), says: q.textContent, runs: d.session.now } }), put = f => p.evaluate(f => { const d = document.getElementById('own-animal'), text = f === 'slip' ? d.text.replace("'traveler'", "'travler'") : d.text.replace("'travler'", "'traveler'"); d.editor.write(text); d.edited(text, 30) }, f)
let failed = 0; const ok = (name, yes, more = '') => { if (!yes) failed++; console.log(yes ? 'ok  ' : 'FAIL', name, more) }
const before = await look(); ok('nothing is said about a program without slips', !before.shown, before.says)
await put('slip'); await p.waitForTimeout(3500); const slip = await look(); ok('the slip is noticed', slip.shown && slip.hint && /called 'travler'/.test(slip.says) && /mean 'traveler'/.test(slip.says), slip.says); const t = slip.runs; await p.waitForTimeout(1500); ok('and the world goes on', (await look()).runs > t)
if (out) await p.screenshot({ path: out })
await put('right'); await p.waitForTimeout(3500); ok('the hint is gone when the name is right', !(await look()).shown)
if (bad.length) { failed++; console.log('ERRORS', bad.join(' | ')) } await b.close(); s.close(); process.exit(failed ? 1 : 0)
