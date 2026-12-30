// Opens the game once, takes the last train, and then answers questions about the page, as often as one likes. For faults that one only sees after a while, or only in WebKit, where a new start costs half a minute each time. From worlds/, in the background:
//   studio/far.sh nine/game/checks/talk.mjs ../tmp/talk iphone          iphone is WebKit, chrome is Chrome with its graphics card
// A question is the body of a function, and ask.sh puts it. The number is a new one for every question:
//   echo 'return ninetynine.view.walk.at' | nine/game/checks/ask.sh 1
// The answer may be anything that JSON can write. { shot: 'name' } takes a photograph as well, and { size: { width, height } } gives the window another size. A question may take up to 60 seconds. What a question puts on window is still there for the next one. The page closes after 40 minutes, or with a file named stop in the folder.
// How WebKit's white valley was found (December 2026): ask each station from the hidden pictures to the canvas for its pixels, and change one thing at a time in the broken page.
import { chromium, webkit } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import '../../../studio/help.mjs'
const [folder, which = 'iphone', dpr = '1'] = process.argv.slice(2), HOME = '/ninety-nine/', TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.webp': 'image/webp', '.txt': 'text/plain' }, site = fs.mkdtempSync(path.join(os.tmpdir(), 'nine-try-')), t0 = Date.now(), at = () => ((Date.now() - t0) / 1000).toFixed(1)
fs.rmSync(folder, { recursive: true, force: true }); fs.mkdirSync(folder, { recursive: true }); execFileSync(path.resolve('nine/ship.sh'), [site]); const server = createServer((q, r) => { const f = path.join(site, decodeURIComponent(new URL(q.url, 'http://x').pathname.slice(HOME.length)) || 'index.html'); if (!fs.existsSync(f)) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r) }); await new Promise(d => server.listen(0, 'localhost', d))
const browser = which === 'iphone' ? await webkit.launch() : await chromium.launch({ channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 664 }, deviceScaleFactor: +dpr, isMobile: true, hasTouch: true }), page = await context.newPage(); let said = []; page.on('console', m => { if (!/preload/.test(m.text())) { said.push(m.text().slice(0, 900)); console.log(at(), m.text().slice(0, 300)) } }); page.on('pageerror', e => { said.push('mistake ' + String(e.stack).slice(0, 600)); console.log(at(), String(e).slice(0, 300)) })
  await page.goto(`http://localhost:${server.address().port}${HOME}`); await page.waitForSelector('.n-go'); await page.waitForTimeout(500); await page.tap('.n-go'); await page.waitForFunction(() => { const v = window.ninetynine?.view; return v?.walk && !v.making && !v.lift }, null, { timeout: 200000 }); console.log(at(), 'arrived'); fs.writeFileSync(`${folder}/ready`, at())
  const done = new Set(); while (Date.now() - t0 < 40 * 60000 && !fs.existsSync(`${folder}/stop`)) {
    const f = fs.readdirSync(folder).filter(f => /^ask-\d+\.js$/.test(f) && !done.has(f)).sort((a, b) => parseInt(a.slice(4)) - parseInt(b.slice(4)))[0]; if (!f) { await new Promise(d => setTimeout(d, 150)); continue } done.add(f); said = []; let out
    try { out = await Promise.race([page.evaluate(`(async () => { ${fs.readFileSync(`${folder}/${f}`, 'utf8')} })()`), new Promise((_, no) => setTimeout(() => no(new Error('no answer after 60 seconds')), 60000))]) } catch (e) { out = 'FAILS: ' + String(e.message).slice(0, 900) }
    if (out?.size?.width) await page.setViewportSize(out.size); if (out?.shot) await page.screenshot({ path: `${folder}/${out.shot}.png`, timeout: 60000 }).catch(e => { out.shot = String(e.message).slice(0, 200) }); fs.writeFileSync(`${folder}/${f}.tmp`, [typeof out === 'string' ? out : JSON.stringify(out, null, 1), ...said.map(s => 'console: ' + s)].join('\n')); fs.renameSync(`${folder}/${f}.tmp`, `${folder}/${f.replace('.js', '.txt')}`)
  }
} catch (e) { console.log(at(), 'it stops', String(e.message).slice(0, 300)) } finally { await Promise.race([browser.close(), new Promise(d => setTimeout(d, 5000))]); server.close(); server.closeAllConnections(); fs.rmSync(site, { recursive: true, force: true }); process.exit() }
