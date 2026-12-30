// The page of one's own from chapter 18, exactly as it is printed there, beside the library in one file. Does it run?   node test/own.mjs   (after node pack.mjs)
import fs from 'node:fs'
import http from 'node:http'
import { open } from './shot.mjs'
const text = fs.readFileSync('src/ch18.html', 'utf8'), found = text.match(/\{\{js id="own-page"\}\}\n([\s\S]*?<\/script>)\n\{\{\/js\}\}/)
if (!found) throw new Error('chapter 18 has no page of one\'s own any more')
const page = found[1] + '\n', file = page.match(/from '\.\/([\w./-]+)'/)[1], dir = '/tmp/own'; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir + '/lib', { recursive: true })
fs.writeFileSync(dir + '/index.html', page); fs.copyFileSync('site/worlds.js', dir + '/worlds.js')
if (file !== 'worlds.js') { fs.cpSync('site/lib', dir + '/lib', { recursive: true }); fs.cpSync('site/vendor', dir + '/vendor', { recursive: true }) }
const s = http.createServer((q, a) => { const f = dir + (q.url === '/' ? '/index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { a.writeHead(404); return a.end() } a.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); a.end(fs.readFileSync(f)) }).listen(0)
const b = await open(), p = await b.newPage({ viewport: { width: 1220, height: 780 } }), bad = []
p.on('pageerror', e => bad.push(e.message.slice(0, 300))); p.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text()) && bad.push(m.text().slice(0, 300)))
await p.goto(`http://localhost:${s.address().port}/`); let full = false
for (let k = 0; k < 60 && !full; k++) { await p.waitForTimeout(500); full = await p.evaluate(() => { const c = document.getElementById('picture'), g = c.getContext('2d'); if (!g) return false; const d = g.getImageData(0, 0, c.width, c.height).data; for (let i = 4; i < d.length; i += 4 * 997) if (d[i] !== d[0]) return true; return false }) }
await p.locator('#picture').screenshot({ path: 'shots/own.png' }); await b.close(); s.close()
console.log(found[1].split('\n').length, 'lines, from', file + ':', bad.length ? 'FAIL ' + bad.join(' | ') : full ? 'ok   it draws' : 'FAIL the picture stays empty'); process.exit(bad.length || !full ? 1 : 0)
