// When do two browsers part? The same swarm in the engine of Chrome and in that of Safari: node test/part23.mjs [seconds]     → checks/part23.json
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import { serve, open } from './shot.mjs'
const seconds = +(process.argv[2] ?? 120), wait = ms => new Promise(r => setTimeout(r, ms)), env = { ...process.env, DISPLAY: ':95', LIBGL_ALWAYS_SOFTWARE: '1' }, { s, url } = await serve(), b = await open(), p = await b.newPage(); p.on('pageerror', e => console.log('[error]', e.message)); await p.goto(url + '/test/trial.html'); await p.waitForFunction(() => window.ready)
const x = spawn('Xvfb', [':95', '-screen', '0', '800x600x24'], { stdio: 'ignore' }), d = spawn('WebKitWebDriver', ['--port=4458', '--host=127.0.0.1'], { env, stdio: 'ignore' }); await wait(1500); let id
const ask = async (method, path, body) => { const r = await fetch('http://127.0.0.1:4458' + path, { method, body: body && JSON.stringify(body) }), j = await r.json(); if (j.value?.error) throw new Error(j.value.error + ': ' + j.value.message); return j.value }
const out = { date: new Date().toISOString().slice(0, 10), seconds, chrome: b.version() }; try {
  id = (await ask('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } })).sessionId; const S = '/session/' + id, run = (script, ...args) => ask('POST', S + '/execute/sync', { script, args }); await ask('POST', S + '/timeouts', { script: 300000, pageLoad: 120000, implicit: 0 }); await ask('POST', S + '/url', { url: url + '/test/trial.html' }); for (let k = 0; k < 60 && !await run('return !!window.ready'); k++) await wait(500)
  for (const [name, own, tabled] of [['objects, arithmetic of the browser', false, false], ['objects, our own arithmetic', true, false], ['tables, arithmetic of the browser', false, true], ['tables, our own arithmetic', true, true]]) {
    const A = JSON.parse(await p.evaluate(([a, o, t]) => trial(a, o, t), [seconds, own, tabled])), B = JSON.parse(await run('return trial(arguments[0], arguments[1], arguments[2])', seconds, own, tabled)), far = []; for (let t = 0; t <= seconds; t++) { let most = 0; for (let i = 0; i < A.n; i++) { const k = 3 * (t * A.n + i); most = Math.max(most, Math.hypot(A.out[k] - B.out[k], A.out[k + 1] - B.out[k + 1], A.out[k + 2] - B.out[k + 2])) } far.push(most) }
    out[name] = { same: A.print === B.print, prints: [A.print, B.print], firstDifference: far.findIndex(v => v > 0), meter: far.findIndex(v => v > 1), far: far.map(v => +v.toPrecision(3)) }; console.log(name.padEnd(36), 'fingerprints', A.print === B.print ? 'the same' : 'different', '| first difference after', out[name].firstDifference, 's, more than a meter after', out[name].meter, 's | after 10, 20, 30 … s:', far.filter((_, t) => t && t % 10 === 0).map(v => v.toExponential(0)).join(' '))
  }
  fs.writeFileSync('checks/part23.json', JSON.stringify(out))
} catch (e) { console.log(e.message.slice(0, 600)) }
if (id) await ask('DELETE', '/session/' + id).catch(() => {}); await b.close(); d.kill(); x.kill(); s.close()
