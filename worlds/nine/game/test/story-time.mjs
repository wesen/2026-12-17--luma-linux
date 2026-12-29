// How long does the page stand still when somebody opens the lens "Story" for the first time?
import { serve, open } from './shot.mjs'
const { s, url } = await serve(), b = await open(), home = process.env.PAGE ?? '/dist/index.html', lib = home.replace(/index\.html$/, 'lib/explore.js')
const p = await b.newPage({ viewport: { width: 1200, height: 760 } }); p.on('pageerror', e => console.log('PAGEERROR', e.message.slice(0, 300)))
await p.addInitScript(() => { window.__rest = 350; window.__size = .3; window.__steady = 1; window.__long = []; new PerformanceObserver(l => { for (const e of l.getEntries()) window.__long.push([Math.round(e.startTime), Math.round(e.duration)]) }).observe({ entryTypes: ['longtask'] }) })
await p.goto(url + home + '?paged' + (process.argv[2] ?? '#explore=1g.4')); const ask = (f, ...more) => p.evaluate(async ([f, more, lib]) => { const m = await import(lib); return (0, eval)(`(${f})`)(m.inside(), ...more) }, [f.toString(), more, lib])
const until = async (f, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if (await ask(f).catch(() => false)) return true; await p.waitForTimeout(250) } return false }
await p.waitForSelector('.explore', { timeout: 120000 }); await p.waitForTimeout(900); await p.click('.x-go'); console.log('inside', await until(v => v.at === 'walk' && !v.el.classList.contains('at-desk') && !v.making, 200000)); await p.waitForTimeout(3000)
const time = async (name, f) => { const r = await p.evaluate(async ([f]) => { const from = performance.now(), n = window.__long.length; await (0, eval)(`(${f})`)(); const did = performance.now() - from; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const two = performance.now() - from; await new Promise(r => setTimeout(r, 6000)); return { did: Math.round(did), two: Math.round(two), long: window.__long.slice(n).map(q => q[1]) } }, [f.toString()]); console.log(name, JSON.stringify(r)) }
await time('nothing', () => {})
await time('l', () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'l', code: 'KeyL', bubbles: true })); dispatchEvent(new KeyboardEvent('keydown', { key: 'l', code: 'KeyL', bubbles: true })) })
console.log(await p.locator('.x-lens').allTextContents())
await time('Story', () => { [...document.querySelectorAll('.x-lens')].find(q => q.textContent.includes('Story')).click() })
console.log('chosen', await p.locator('.x-lens[aria-pressed=true]').allTextContents())
await time('again', () => { [...document.querySelectorAll('.x-lens')].find(q => q.textContent.includes('Story')).click() })
await b.close(); s.close?.(); process.exit(0)
