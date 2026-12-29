// Does a history come out the same in the browser as in Node? One number must give one island everywhere (chapter 23 sends only the number).
import { serve, open } from './shot.mjs'
import { saga } from '../site/lib/saga.js'
import { land } from '../site/lib/land27.js'
const { s, url } = await serve(), b = await open(), brief = h => `${h.seed} ${h.truth} ${h.events.length} ${h.events.map(e => e.year).join(',')} ${h.events.at(-1).says.slice(0, 50)}`; let failed = 0
const ask = async (viewport, more = {}) => { const p = await b.newPage({ viewport, ...more }); await p.goto(url + '/test/shot.html').catch(() => {}); const out = await p.evaluate(async () => { const { saga } = await import('/site/lib/saga.js'), { land } = await import('/site/lib/land27.js'), n = l => { let c = 0; const seen = []; [...Array(l).keys()].sort((a, b) => { c++; seen.push(`${a}${b}`); return -1 }); return `${l}:${c}(${seen.join(' ')})` }; const h = [7, 7, 8, 3].map(seed => saga(land, { seed })); return { sort: [4, 8].map(n), brief: h.map(h => `${h.seed} ${h.truth} ${h.events.length} ${h.events.map(e => e.year).join(',')} ${h.events.at(-1).says.slice(0, 50)}`) } }); await p.close(); return out }
const node = [7, 7, 8, 3].map(seed => brief(saga(land, { seed }))), wide = await ask({ width: 1200, height: 800 }), phone = await ask({ width: 390, height: 800 }, { isMobile: true, hasTouch: true })
node.forEach((t, i) => { const same = t === wide.brief[i] && t === phone.brief[i]; if (!same) failed++; console.log(same ? 'ok  ' : 'FAIL', '\n  node ', t, '\n  wide ', wide.brief[i], '\n  phone', phone.brief[i]) }); console.log(wide.sort.join(' | '), await b.version?.())
await b.close(); s.close(); process.exit(failed ? 1 : 0)
