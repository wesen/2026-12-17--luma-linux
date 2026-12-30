// The page in Firefox (from conda-forge, driven over WebDriver by geckodriver). Needs: FF=/folder/bin with FirefoxApp/firefox and geckodriver in it, and xvfb.
// node test/firefox.mjs light dyers-demo [seconds] [tab]     true light of a scene: how fast are its paths, and how large are the portions that the card gets?
// Every instrument and every scene of the chapters: WITH=firefox node test/webkit.mjs all [chapter-7,guide]
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import { serve } from './shot.mjs'
const FF = process.env.FF ?? '/home/claude/ff/env/bin', wait = ms => new Promise(r => setTimeout(r, ms)), env = { ...process.env, DISPLAY: ':96', LIBGL_ALWAYS_SOFTWARE: '1', MOZ_DISABLE_CONTENT_SANDBOX: '1', MOZ_DISABLE_GMP_SANDBOX: '1', MOZ_WEBRENDER: '1', HTTPS_PROXY: '', HTTP_PROXY: '', https_proxy: '', http_proxy: '', NO_PROXY: '*', no_proxy: '*', HOME: '/tmp/ffhome' }; fs.mkdirSync('/tmp/ffhome', { recursive: true })
const x = spawn('Xvfb', [':96', '-screen', '0', '1500x1100x24', '+extension', 'GLX'], { stdio: 'ignore' }), d = spawn(FF + '/geckodriver', ['--port', '4457', '--binary', FF + '/FirefoxApp/firefox'], { env, stdio: ['ignore', process.env.LOUD ? 'inherit' : 'ignore', process.env.LOUD ? 'inherit' : 'ignore'] }); await wait(1200)
const { s, url } = await serve(), ask = async (method, path, body) => { const r = await fetch('http://127.0.0.1:4457' + path, { method, headers: { 'Content-Type': 'application/json' }, body: method === 'POST' ? JSON.stringify(body ?? {}) : undefined }), j = await r.json(); if (j.value?.error) throw new Error(j.value.error + ': ' + j.value.message.slice(0, 400)); return j.value }
let id = null; const end = async code => { try { if (id) await ask('DELETE', '/session/' + id) } catch {} d.kill(); x.kill(); s.close(); process.exit(code) }
export const open = async (path = process.env.PAGE ?? '/site/index.html') => {
  id = (await ask('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'firefox', 'moz:firefoxOptions': { args: ['-width', '1460', '-height', '1000'], prefs: { 'webgl.force-enabled': true, 'webgl.disabled': false, 'network.proxy.type': 0, 'dom.max_script_run_time': 0, 'datareporting.policy.dataSubmissionEnabled': false, 'app.update.enabled': false, 'layers.acceleration.force-enabled': true, ...JSON.parse(process.env.PREFS ?? '{}') } } } } })).sessionId
  await ask('POST', `/session/${id}/timeouts`, { script: 600000, pageLoad: 120000 }); await ask('POST', `/session/${id}/url`, { url: url + path })
}
// Run a function in the page. It may be async.
export const run = (f, ...given) => ask('POST', `/session/${id}/execute/async`, { script: `const done = arguments[arguments.length - 1], given = [...arguments].slice(0, -1); Promise.resolve((${f})(...given)).then(v => done({ v }), e => done({ e: String(e?.stack ?? e) }))`, args: given }).then(r => { if (r.e) throw new Error(r.e); return r.v })
export const picture = async file => fs.writeFileSync(file, Buffer.from(await ask('GET', `/session/${id}/screenshot`), 'base64'))
const LIGHT = async (id, seconds, tab) => {
  const wait = ms => new Promise(r => setTimeout(r, ms)), e = document.getElementById(id); e.scrollIntoView({ block: 'center' }); for (let k = 0; k < 200 && !e.stage; k++) await wait(200); if (tab) { [...e.picker?.children ?? []].find(b => b.textContent.includes(tab))?.click(); await wait(2000) }
  if (!e.follows) e.querySelector('.truelight').click(); for (let k = 0; k < 600 && !(e.dark?.box?.on && e.dark.box.number > 0); k++) await wait(200)
  const b = e.dark.box, from = { followed: b.followed, lit: b.lit, portions: b.portions, tally: 0, at: performance.now(), number: b.number, place: b.at }; let frames = 0, busy = true; const count = () => { frames++; busy && requestAnimationFrame(count) }; requestAnimationFrame(count)
  await wait(seconds * 1000); busy = false; const now = performance.now(), n = (b.number - from.number) * b.w * b.h + (b.looking ? 0 : b.at * b.several) - from.place * 1, passed = (now - from.at) / 1000
  return { paths: Math.round(n), 'by its own clock': Math.round(b.about().speed), 'by the clock on the wall': Math.round(n / passed), portions: b.portions - from.portions, piece: Math.round(b.pixels), news: +(b.news ?? 0).toFixed(1), pictures: Math.round(frames / passed), size: [b.w, b.h] }
}
const [, , what = 'light', which = 'dyers-demo', seconds = 12, tab = ''] = process.argv
if (process.env.CHROME) { const { open } = await import('./shot.mjs'), b = await open(), p = await b.newPage({ viewport: { width: 1460, height: 1000 } }); await p.goto(url + (process.env.PAGE ?? '/site/index.html')); await p.waitForTimeout(1500); for (const q of which.split(',')) console.log('chrome', q, JSON.stringify(await p.evaluate(`(${LIGHT})(${JSON.stringify(q)}, ${+seconds}, ${JSON.stringify(tab)})`))); await b.close(); await end(0) }
if (process.argv[1].endsWith('firefox.mjs')) try {
  await open()
  if (what === 'light') { console.log(await run(() => { const c = document.createElement('canvas').getContext('webgl2'); return [navigator.userAgent, c && c.getParameter(c.RENDERER)] })); for (const q of which.split(',')) { console.log(q, JSON.stringify(await run(LIGHT, q, +seconds, tab))) } }
  await end(0)
} catch (e) { console.log(e.message.slice(0, 600)); await end(1) }
