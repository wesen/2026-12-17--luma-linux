// Does the thread for the sound start in the other engines? A real click, by WebDriver, on the button of a scene. The machine has no loudspeaker, so only the thread itself can say whether it plays.
// node test/engines24.mjs          the engine of Safari          WITH=firefox node test/engines24.mjs
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import { serve } from './shot.mjs'
const wait = ms => new Promise(r => setTimeout(r, ms)), env = { ...process.env, DISPLAY: ':97', LIBGL_ALWAYS_SOFTWARE: '1', WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', WEBKIT_DISABLE_DMABUF_RENDERER: '1', HTTPS_PROXY: '', HTTP_PROXY: '', https_proxy: '', http_proxy: '', NO_PROXY: '*', no_proxy: '*' }
const FOX = process.env.WITH === 'firefox', FF = process.env.FF ?? '/home/claude/ff/env/bin'; if (FOX) { Object.assign(env, { HOME: '/tmp/ffhome', MOZ_DISABLE_CONTENT_SANDBOX: '1' }); fs.mkdirSync('/tmp/ffhome', { recursive: true }) }
const x = spawn('Xvfb', [':97', '-screen', '0', '1300x950x24', '+extension', 'GLX'], { stdio: 'ignore' }), d = FOX ? spawn(FF + '/geckodriver', ['--port', '4456', '--binary', FF + '/FirefoxApp/firefox'], { env, stdio: 'ignore' }) : spawn('WebKitWebDriver', ['--port=4456', '--host=127.0.0.1'], { env, stdio: 'ignore' })
await wait(1500); const { s, url } = await serve(), ask = async (method, path, body) => { const r = await fetch('http://127.0.0.1:4456' + path, { method, headers: { 'Content-Type': 'application/json' }, body: method === 'POST' ? JSON.stringify(body ?? {}) : undefined }), j = await r.json(); if (j.value?.error) throw new Error(j.value.error + ': ' + j.value.message); return j.value }
let id, failed = 0
try {
  id = (await ask('POST', '/session', { capabilities: { alwaysMatch: FOX ? { browserName: 'firefox', 'moz:firefoxOptions': { args: ['-width', '1280', '-height', '900'], prefs: { 'webgl.force-enabled': true, 'network.proxy.type': 0 } } } : { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } })).sessionId
  const S = '/session/' + id, run = (script, ...args) => ask('POST', S + '/execute/sync', { script, args }), later = (script, ...args) => ask('POST', S + '/execute/async', { script, args })
  await ask('POST', S + '/timeouts', { script: 60000, pageLoad: 120000, implicit: 0 }); await ask('POST', S + '/url', { url: url + '/dist/index.html?paged#chapter-24' }); await wait(4000)
  await run(`window.trouble = []; addEventListener('error', e => trouble.push(e.message)); addEventListener('unhandledrejection', e => trouble.push(String(e.reason))); document.getElementById('harp-demo').scrollIntoView({ block: 'center' })`)
  for (let k = 0; k < 80 && !await run(`return document.getElementById('harp-demo').classList.contains('drawn')`); k++) await wait(500)
  const e = Object.values(await ask('POST', S + '/element', { using: 'css selector', value: '#harp-demo button[title^="Hear"]' }))[0]; await ask('POST', S + `/element/${e}/click`); await wait(1500)
  await run(`const d = document.getElementById('harp-demo'), n = d.graph.find('string')[5]; d.session.ear(n, 'hit', { x: n.matrix[12], y: 3, z: n.matrix[14] })`); await wait(2500)
  const r = JSON.parse(await run(`const { ear } = document.getElementById('harp-demo'), { facts } = ear; return JSON.stringify({ on: ear.on, state: facts.runs, voices: facts.voices, news: facts.news, room: facts.room?.long, trouble: window.trouble })`))
  console.log(await run('return navigator.userAgent')); console.log(JSON.stringify(r)); if (!/thread/.test(r.state ?? '')) failed++
} catch (e) { failed++; console.log('FAIL', e.message.slice(0, 600)) }
if (id) await ask('DELETE', '/session/' + id).catch(() => {}); d.kill(); x.kill(); s.close(); process.exit(failed ? 1 : 0)
