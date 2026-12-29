// The small server: files, messages, long ones, too many, rude ones. node test/server23.mjs
import { spawn } from 'node:child_process'
import net from 'node:net'
const port = 8123, p = spawn('node', ['site/server.mjs', 'site', port], { stdio: ['ignore', 'pipe', 'inherit'] }), wait = ms => new Promise(r => setTimeout(r, ms)); await new Promise(r => p.stdout.once('data', r))
let bad = 0; const is = (what, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, more) }
try {
  const at = `http://localhost:${port}`, page = await fetch(at + '/'); is('gives a page', page.status === 200 && /^text\/html/.test(page.headers.get('content-type')))
  is('gives a module', (await fetch(at + '/lib/wires.js')).headers.get('content-type').startsWith('text/javascript'))
  const raw = path => new Promise(r => { const s = net.connect(port, 'localhost', () => s.write(`GET ${path} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n`)); let t = ''; s.on('data', d => t += d).on('close', () => r(t)).on('error', () => r('')) })
  for (const path of ['/../package.json', '/%2e%2e/build.mjs', '/..%2fbuild.mjs', '/lib/../../build.mjs', '//etc/passwd', '/.git/config', '/%00', '/%']) is('nobody leaves the folder: ' + path, /^HTTP\/1.1 (404|400)/.test(await raw(path)))
  const enter = async name => { const s = new WebSocket(`ws://localhost:${port}/${name}`); s.got = []; s.onmessage = e => s.got.push(e.data); await new Promise((r, no) => { s.onopen = r; s.onerror = () => no(new Error('no entry')) }); return s }
  const [a, b, c, other] = [await enter('garden'), await enter('garden'), await enter('garden'), await enter('elsewhere')]
  const m = (id, text) => JSON.stringify({ id, text }), one = m('a', 'hello'), two = m('a', 'ä€🌱'); a.send(one); a.send(two); await wait(100); is('all others hear it', b.got.join('|') === one + '|' + two && c.got.join('|') === one + '|' + two); is('not oneself, and not another world', !a.got.length && !other.got.length)
  b.got = []; a.send(m('b', 'I am somebody else')); a.send('no message'); a.send(m('a', 'still me')); await wait(100); is('nobody speaks under two names', b.got.join() === m('a', 'still me'))
  const long = m('b', 'x'.repeat(200)), longer = m('b', 'y'.repeat(50000)); b.send(long); b.send(longer); await wait(200); is('long messages', a.got[0] === long && a.got[1] === longer)
  a.got = []; await wait(1100); for (let i = 0; i < 1000; i++) b.send(m('b', i)); await wait(400); is('at most 200 in a second', a.got.length <= 200 && a.got.length > 100, a.got.length)
  c.send('z'.repeat(70000)); await wait(200); is('whoever sends too long a message has to go', c.readyState === 3); a.got = []; b.close(); await wait(100)
  const all = []; for (let i = 0; i < 20; i++) all.push(await enter('full').catch(() => null)); is('sixteen visitors in a world', all.filter(Boolean).length === 16, all.filter(Boolean).length)
  const s = net.connect(port, 'localhost'); s.on('error', () => {}); s.write('GET /garden HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: abc\r\n\r\n'); await wait(100); s.write(Buffer.from(Array.from({ length: 5000 }, (_, i) => i * 37 & 255))); await wait(100); s.destroy()
  const d = await enter('garden'); d.send(m('d', 'still there')); await wait(100); is('nonsense does no harm', a.got.includes(m('d', 'still there')))
} catch (e) { is(e.message, false) }
p.kill(); process.exit(bad ? 1 : 0)
