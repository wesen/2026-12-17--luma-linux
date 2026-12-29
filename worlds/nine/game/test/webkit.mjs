// The page in another engine, the one of Safari (WebKitGTK, driven over WebDriver). Needs: apt-get install webkit2gtk-driver xvfb libgl1-mesa-dri libegl1 libgles2
// node test/webkit.mjs cover,chapter-7      pictures of these places: shots/webkit-….png
// node test/webkit.mjs all [chapter-7,guide]      every instrument and every scene of the chapters
// WITH=firefox takes Firefox in place of it (from conda-forge, see test/firefox.mjs).
import { spawn, execSync } from 'node:child_process'
import fs from 'node:fs'
import { serve } from './shot.mjs'
const all = process.argv[2] === 'all', places = all ? process.argv[3]?.split(',') : process.argv[2]?.split(',') ?? ['cover', 'chapter-1', 'chapter-17'], wait = ms => new Promise(r => setTimeout(r, ms)), env = { ...process.env, DISPLAY: ':98', LIBGL_ALWAYS_SOFTWARE: '1', WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', WEBKIT_DISABLE_DMABUF_RENDERER: process.env.DMABUF ?? '1', HTTPS_PROXY: '', HTTP_PROXY: '', https_proxy: '', http_proxy: '', NO_PROXY: '*', no_proxy: '*' }
const FOX = process.env.WITH === 'firefox', FF = process.env.FF ?? '/home/claude/ff/env/bin'; if (FOX) { Object.assign(env, { HOME: '/tmp/ffhome', MOZ_DISABLE_CONTENT_SANDBOX: '1' }); fs.mkdirSync('/tmp/ffhome', { recursive: true }) }
const x = spawn('Xvfb', [':98', '-screen', '0', '1300x950x24', '+extension', 'GLX'], { stdio: 'ignore' }), d = FOX ? spawn(FF + '/geckodriver', ['--port', '4455', '--binary', FF + '/FirefoxApp/firefox'], { env, stdio: 'ignore' }) : spawn('WebKitWebDriver', ['--port=4455', '--host=127.0.0.1'], { env, stdio: ['ignore', 'inherit', 'inherit'] })
await wait(1500); const { s, url } = await serve()
const ask = async (method, path, body) => { const r = await fetch('http://127.0.0.1:4455' + path, { method, headers: { 'Content-Type': 'application/json' }, body: method === 'POST' ? JSON.stringify(body ?? {}) : undefined }), j = await r.json(); if (j.value?.error) throw new Error(j.value.error + ': ' + j.value.message); return j.value }
// How much memory does the engine hold by now?
const memory = () => Math.round(execSync('ps -eo rss,args').toString().split('\n').filter(l => (FOX ? /firefox.*(contentproc|FirefoxApp\/firefox)/ : /WebKitWebProcess/).test(l)).reduce((n, l) => n + parseInt(l), 0) / 1024) + ' MB'
let id, failed = 0
try {
  id = (await ask('POST', '/session', { capabilities: { alwaysMatch: FOX ? { browserName: 'firefox', 'moz:firefoxOptions': { args: ['-width', '1280', '-height', '900'], prefs: { 'webgl.force-enabled': true, 'network.proxy.type': 0 } } } : { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } })).sessionId
  const S = '/session/' + id, run = (script, ...args) => ask('POST', S + '/execute/sync', { script, args }), shot = async f => fs.writeFileSync(`shots/${FOX ? 'firefox' : 'webkit'}-${f}.png`, Buffer.from(await ask('GET', S + '/screenshot'), 'base64'))
  await ask('POST', S + '/timeouts', { script: 400000, pageLoad: 120000, implicit: 0 }); await ask('POST', S + '/window/rect', { width: 1280, height: 900 }).catch(() => {})
  await ask('POST', S + '/url', { url: url + '/test/shot.html' })
  console.log('engine:', await run('return navigator.userAgent')); console.log('card:', await run(`const g = document.createElement('canvas').getContext('webgl2'); if (!g) return 'no WebGL2'; const e = n => n + ' ' + !!g.getExtension(n); return [g.getParameter(g.VERSION), e('EXT_color_buffer_float'), e('EXT_float_blend'), e('OES_texture_float_linear')].join(', ')`))
  await ask('POST', S + '/url', { url: url + '/dist/index.html?paged' })
  await run(`window.trouble = []; addEventListener('error', e => trouble.push(e.message)); addEventListener('unhandledrejection', e => trouble.push(String(e.reason))); const old = console.error; console.error = (...a) => { trouble.push(a.map(String).join(' ')); old(...a) }`)
  // Every instrument has to be set up, and every scene drawn, without a complaint. What the reader has to repair may complain.
  if (all) for (const q of places ?? await run(`return [...document.querySelectorAll('article.chapter')].map(a => a.dataset.page)`)) {
    await run(`window.__size = .35; location.hash = '#' + arguments[0]; dispatchEvent(new PopStateEvent('popstate'))`, q); await wait(500)
    const list = await run(`return [...document.querySelectorAll('[data-page="' + arguments[0] + '"] :is(play-ground, demo-view)')].map(e => e.id)`, q), bad = [], t0 = Date.now()
    for (const i of list) {
      await run(`const e = document.getElementById(arguments[0]); for (let d = e.parentElement.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; e.scrollIntoView({ block: 'center', behavior: 'instant' })`, i); let ok = false
      for (let k = 0; k < 120 && !ok; k++) { await wait(250); ok = await run(`const e = document.getElementById(arguments[0]); return !!(e.set || e.classList.contains('drawn') || e.problem && !e.problem.hidden)`, i) }
      const said = await run(`const e = document.getElementById(arguments[0]); return [...trouble.splice(0), ...e.problem && !e.problem.hidden && !e.hasAttribute('repair') ? [e.problem.textContent] : []]`, i)
      if (!ok) bad.push(i + ' is not ready'); if (said.length && i !== 'askmend-play' && !(await run(`return document.getElementById(arguments[0]).hasAttribute('repair')`, i))) bad.push(i + ': ' + [...new Set(said)].join(' | ').slice(0, 300))
    }
    if (bad.length) failed++; console.log(bad.length ? 'FAIL' : 'ok  ', q, list.length, 'instruments and scenes', Math.round((Date.now() - t0) / 1000) + ' s,', memory(), bad.join('\n      '))
  } else for (const q of places) {
    await run(`location.hash = '#' + arguments[0]; dispatchEvent(new PopStateEvent('popstate')); document.getElementById(arguments[0])?.scrollIntoView()`, q); let ready = false
    for (let k = 0; k < 40 && !ready; k++) { await wait(1000); ready = await run(`const b = document.querySelectorAll('demo-view, play-ground'), near = [...b].filter(e => e.offsetParent && e.getBoundingClientRect().top < innerHeight && e.getBoundingClientRect().bottom > 0); return near.every(e => e.classList.contains('drawn') || e.set)`) }
    await wait(1500); await shot(q.replace(/\W/g, '-')); const t = await run('return trouble.splice(0)'); if (t.length || !ready) failed++
    console.log(t.length || !ready ? 'FAIL' : 'ok  ', q, ready ? '' : 'not drawn', [...new Set(t)].join(' | ').slice(0, 500))
  }
} catch (e) { failed++; console.log('FAIL', e.message.slice(0, 600)) }
if (id) await ask('DELETE', '/session/' + id).catch(() => {}); d.kill(); x.kill(); s.close(); process.exit(failed ? 1 : 0)
