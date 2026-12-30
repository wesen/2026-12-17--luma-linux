// The page for two from chapter 23, exactly as it is printed there, beside the library in one file, with the small server. Do two windows share a world?
// node test/own23.mjs   (after node pack.mjs)
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { open } from './shot.mjs'
// node test/own23.mjs garden   the page with the garden, which build.mjs has put together
const garden = process.argv[2] === 'garden', text = fs.readFileSync(garden ? 'site/index.html' : 'src/ch23.html', 'utf8'), found = garden ? text.match(/<pre id="own-garden" hidden>([\s\S]*?)<\/pre>/) : text.match(/\{\{js id="own-shared"\}\}\n([\s\S]*?<\/script>)\n\{\{\/js\}\}/); if (!found) throw new Error('chapter 23 has no page for two any more')
if (garden) found[1] = found[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
const dir = '/tmp/own23', port = 8133; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir); fs.writeFileSync(dir + '/index.html', found[1] + '\n'); fs.copyFileSync('site/worlds.js', dir + '/worlds.js'); fs.copyFileSync('site/server.mjs', dir + '/server.mjs')
const server = spawn('node', ['server.mjs', '.', port], { cwd: dir, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise(r => server.stdout.once('data', r))
const b = await open(), bad = [], pages = []; for (const name of ['one', 'two']) { const p = await b.newPage({ viewport: { width: 1220, height: 820 } }); p.on('pageerror', e => bad.push(name + ': ' + e.message.slice(0, 300))); p.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text()) && bad.push(name + ': ' + m.text().slice(0, 300))); await p.goto(`http://localhost:${port}/`); pages.push(p) }
const news = () => Promise.all(pages.map(p => p.evaluate(() => document.getElementById('news').textContent))), wait = ms => new Promise(r => setTimeout(r, ms)); let now
for (let k = 0; k < 80; k++) { await pages[k % 2].bringToFront(); await wait(700); now = await news(); if (now.every(t => t === '2 visitors, the same world')) break }
await pages[0].bringToFront(); await pages[0].locator('#view').click({ position: { x: 380, y: 560 }, modifiers: ['Shift'] }); await wait(1500); await pages[0].locator('#view').click({ position: { x: 700, y: 520 } }); for (let k = 0; k < 8; k++) { await pages[(k + 1) % 2].bringToFront(); await wait(900) }
now = await news(); for (const [i, p] of pages.entries()) { await p.bringToFront(); await wait(600); await p.locator('#view').screenshot({ path: `shots/own23-${garden ? 'garden-' : ''}${i + 1}.png` }) } await b.close(); server.kill()
const good = !bad.length && now.every(t => t === '2 visitors, the same world'); console.log(found[1].split('\n').length, 'lines:', good ? 'ok   ' + now.join(' | ') : 'FAIL ' + now.join(' | ') + ' ' + [...new Set(bad)].join(' | ')); process.exit(good ? 0 : 1)
