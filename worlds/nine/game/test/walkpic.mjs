// Go into a world and take pictures there: node test/walkpic.mjs OUT CODE [n]   (n places along its longest way, and the start)
import { serve, open } from './shot.mjs'
const [out, code, n = '3'] = process.argv.slice(2), { s, url } = await serve(), b = await open(), home = process.env.PAGE ?? '/dist/index.html', lib = home.replace(/index\.html$/, 'lib/explore.js')
const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.on('pageerror', e => console.log('PAGEERROR', e.message.slice(0, 300))); p.on('console', m => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) console.log('SAYS', m.text().slice(0, 300)) })
await p.addInitScript(() => { window.__rest = 350; window.__size = 1; window.__steady = 1 }); await p.goto(url + home + '?paged#explore=' + code)
const ask = (f, ...more) => p.evaluate(async ([f, more, lib]) => { const m = await import(lib); return (0, eval)(`(${f})`)(m.inside(), ...more) }, [f.toString(), more, lib])
const until = async (f, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if (await ask(f).catch(() => false)) return true; await p.waitForTimeout(400) } return false }
await p.waitForSelector('.explore', { timeout: 120000 }); await p.waitForTimeout(1500); await p.click('.x-go'); console.log('inside', await until(v => v.at === 'walk' && !v.el.classList.contains('at-desk') && !v.making, 240000)); await p.waitForTimeout(9000)
await p.screenshot({ path: `${out}-0.png` }); await p.keyboard.press('h'); await p.waitForTimeout(1500)
const ways = await ask(v => v.walk.world.ways.map(w => ({ key: w.key, n: w.points.length }))); console.log(JSON.stringify(ways).slice(0, 600))
const put = (x, y, z, turn) => ask((v, x, y, z, turn) => { const w = v.walk; Object.assign(w.at, { x, z, turn, tilt: 0, y: y + w.wish.high }); w.feet.put(x, z, y + .4); w.actor.touch() }, x, y, z, turn)
for (let k = 1; k <= +n; k++) { const at = await ask((v, k, n) => { const w = v.walk.world.ways[0].points, i = Math.floor(w.length * k / (n + 1)), a = w[i], c = w[(i + 6) % w.length]; return [...a, Math.atan2(c[0] - a[0], c[2] - a[2])] }, k, +n); await put(...at); await p.waitForTimeout(8000); await p.screenshot({ path: `${out}-${k}.png` }); console.log(k, at.map(q => +q.toFixed(1)).join(' ')) }
await b.close(); s.close?.(); process.exit(0)
