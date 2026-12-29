// Is the page ready to be published? It is made by nine/ship.sh and served in a folder of its own, as it will be later: http://…/ninety-nine/. Chrome and Firefox open it one after the other, take the last train, and walk for five seconds.
// It fails if a page reports a mistake, if a file is missing, if something is asked for outside of that folder, if one does not get anywhere, or if there is nothing black on the paper. It takes about a minute. From worlds/:
//   studio/far.sh nine/game/checks/page.mjs ../tmp/page                    both browsers. In the folder are the pictures: title, arrival, and after the walk
//   studio/far.sh nine/game/checks/page.mjs ../tmp/page firefox            only one of them
//   studio/far.sh nine/game/checks/page.mjs ../tmp/page firefox https://…/ninety-nine/       the page that is online, instead of one that is made here
import '../../../studio/help.mjs'
import { chromium, firefox } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const [folder, only, live] = process.argv.slice(2), HOME = '/ninety-nine/', TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.webp': 'image/webp', '.txt': 'text/plain' }, FAR = 5          // FAR: so many meters one has to get in five seconds
fs.mkdirSync(folder, { recursive: true }); const site = fs.mkdtempSync(path.join(os.tmpdir(), 'nine-page-')); let faults = 0, bad = () => {}

// A server that knows nothing but files, and lets a browser keep them for ten minutes, as GitHub Pages does. Whatever is missing is a fault.
const server = createServer((q, r) => {
  const { pathname } = new URL(q.url, 'http://x'), f = path.join(site, decodeURIComponent(pathname.slice(HOME.length)) || 'index.html'); if (pathname === '/favicon.ico') { r.writeHead(404); return r.end() }
  if (!pathname.startsWith(HOME) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { bad(`this file is missing: ${q.url}`); r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' }); fs.createReadStream(f).pipe(r)
})
async function walks(name, starts) {
  const browser = await starts(), said = new Set(), shot = async (page, n) => { const b = await page.screenshot({ type: 'jpeg', quality: 90 }); fs.writeFileSync(`${folder}/${name.toLowerCase()}-${n}.jpg`, b); return b }; bad = text => { if (said.has(text)) return; said.add(text); faults++; console.log(`${name}: ${text}`) }
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }), at = live ? live.slice(0, -HOME.length) : `http://localhost:${server.address().port}`; page.on('response', r => { if (live && r.status() >= 400 && !r.url().endsWith('/favicon.ico')) bad(`this file is missing: ${r.url()}`) }); page.on('pageerror', e => bad(`a mistake: ${String(e.stack || e).slice(0, 600)}`)); page.on('console', m => { if (m.type() === 'error') bad(`the page says: ${m.text().slice(0, 400)}`) }); page.on('request', q => { if (/^https?:/.test(q.url()) && !q.url().startsWith(at + HOME)) bad(`it asks for something outside of its folder: ${q.url()}`) })
    await page.goto(at + HOME); await page.waitForSelector('.n-go'); await page.waitForTimeout(1500); await shot(page, '1-title'); await page.click('.n-go'); const pressed = Date.now()
    await page.waitForFunction(() => { const v = window.ninetynine?.view; return v?.walk && !v.making && !v.lift }, null, { timeout: 90000, polling: 50 }); const long = (Date.now() - pressed) / 1000; await page.waitForTimeout(1000); await shot(page, '2-arrival')
    const place = () => page.evaluate(() => { const { x, z } = ninetynine.view.walk.at; return [x, z] }), a = await place(); await page.keyboard.down('KeyW'); await page.waitForTimeout(5000); await page.keyboard.up('KeyW'); const b = await place(), far = Math.hypot(b[0] - a[0], b[1] - a[1]), picture = await shot(page, '3-walked')
    // How much of the picture is black, and how much is white? The browser can say that itself.
    const [black, white] = await page.evaluate(async data => { const i = await createImageBitmap(await (await fetch(data)).blob()), g = new OffscreenCanvas(144, 90).getContext('2d'); g.drawImage(i, 0, 0, 144, 90); const p = g.getImageData(0, 0, 144, 90).data; let black = 0, white = 0; for (let k = 0; k < p.length; k += 4) { black += p[k] < 50; white += p[k] > 240 } return [black, white].map(n => Math.round(400 * n / p.length)) }, `data:image/jpeg;base64,${picture.toString('base64')}`)
    if (far < FAR) bad(`one gets only ${far.toFixed(1)} m in five seconds`); if (black < 1 || white < 10) bad(`the picture is ${black} % black and ${white} % white`)
    console.log(`${name} ${browser.version()}: ${long.toFixed(1)} s from the button to the first step, ${far.toFixed(1)} m in five seconds, ${said.size ? `${said.size} faults` : 'no faults'}`)
  } catch (e) { bad(`it does not get to the end: ${String(e.message).slice(0, 600)}`) } finally { await browser.close() }
}
if (live && !live.endsWith(HOME)) throw new Error(`The address has to end in ${HOME}`)
try {
  if (!live) { console.log(execFileSync(path.resolve(import.meta.dirname, '../../ship.sh'), [site], { encoding: 'utf8' }).split('\n')[0]); await new Promise(done => server.listen(0, 'localhost', done)) }
  if (only !== 'firefox') await walks('Chrome', () => chromium.launch({ channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] })); if (only !== 'chrome') await walks('Firefox', () => firefox.launch())
} finally { server.close(); server.closeAllConnections(); fs.rmSync(site, { recursive: true, force: true }) }
console.log(faults ? `${faults} faults` : 'The page is ready.'); process.exitCode = faults ? 1 : 0
