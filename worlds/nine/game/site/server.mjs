// A wire of your own. This program gives the files of a folder to everybody who asks for them, and hands every message of a world on to all the others in it.
// It needs Node 18 or newer, and nothing else:   node server.mjs [folder] [port]
// In your page:                                  share(…).over(server(`ws://${location.host}/garden`))
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join, normalize, extname, resolve } from 'node:path'

const [, , folder = '.', port = 8023] = process.argv, root = resolve(folder), worlds = new Map()          // the name of a world → the sockets of all who are in it
const LONGEST = 65536, PEOPLE = 16, OFTEN = 200                                                          // letters in a message, visitors in a world, messages in a second
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.wasm': 'application/wasm' }

// #region files
const http = createServer(async (ask, answer) => {
  let path = '/.'; try { path = decodeURIComponent(new URL(ask.url, 'http://x').pathname) } catch {}
  const file = join(root, normalize('/' + (path.endsWith('/') ? path + 'index.html' : path)))               // normalize takes every .. away, so nobody leaves the folder
  try { if (/\/\./.test(path)) throw 0; const data = await readFile(file); answer.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(data) } catch { answer.writeHead(404).end('There is no such file.') }
})
// #endregion

// #region handson
// Somebody comes. The browser sends a key, and the right answer to it shows that this server knows the language of web sockets.
http.on('upgrade', (ask, socket) => {
  const key = ask.headers['sec-websocket-key'], name = ask.url.slice(0, 80), here = worlds.get(name) ?? new Set()
  if (!key || here.size >= PEOPLE) return socket.end('HTTP/1.1 503 Service Unavailable\r\n\r\n')
  const answer = createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${answer}\r\n\r\n`); socket.setNoDelay(true); worlds.set(name, here.add(socket))
  const gone = () => { here.delete(socket); if (!here.size) worlds.delete(name); socket.destroy() }
  let rest = Buffer.alloc(0), parts = [], left = OFTEN, since = Date.now(), who = null
  socket.on('data', data => {
    rest = Buffer.concat([rest, data])
    for (let m; m = frameIn(rest);) {
      if (m === 'too long' || m.kind === 8) return gone(); rest = rest.subarray(m.whole)
      if (m.kind === 9) { socket.write(frameOf(m.data, 10)); continue } if (m.kind === 10) continue          // are you still there? Yes
      parts.push(m.data); if (!m.last) { if (parts.length > 64) return gone(); continue } const all = Buffer.concat(parts); parts = []
      if (Date.now() - since > 1000) { since = Date.now(); left = OFTEN } if (left-- <= 0) continue               // whoever sends too much is not heard for a while
      let id; try { id = JSON.parse(all).id } catch {} who ??= id; if (id !== who || typeof id !== 'string') continue          // nobody speaks under two names
      const frame = frameOf(all, 1); for (const other of here) if (other !== socket && other.writableLength < 1e6) other.write(frame)
    }
  }); socket.on('close', gone); socket.on('error', gone)
})
// #endregion
// #region frames
// A message travels in a frame: one byte for its kind, one, three or nine bytes for its length, four bytes that hide what the browser sends, and the text.
function frameIn(b) {
  if (b.length < 2) return null; let n = b[1] & 127, at = 2; if (n === 126) { if (b.length < 4) return null; n = b.readUInt16BE(2); at = 4 } else if (n === 127) { if (b.length < 10) return null; n = Number(b.readBigUInt64BE(2)); at = 10 }
  if (n > LONGEST || !(b[1] & 128)) return 'too long'; if (b.length < at + 4 + n) return null
  const mask = b.subarray(at, at + 4), data = Buffer.from(b.subarray(at + 4, at + 4 + n)); for (let i = 0; i < n; i++) data[i] ^= mask[i & 3]
  return { kind: b[0] & 15, last: !!(b[0] & 128), data, whole: at + 4 + n }
}
function frameOf(data, kind) { const n = data.length, head = n < 126 ? Buffer.from([128 | kind, n]) : Buffer.from([128 | kind, 126, n >> 8 & 255, n & 255]); return n < 65536 ? Buffer.concat([head, data]) : Buffer.alloc(0) }
// #endregion

http.listen(+port, () => console.log(`Open http://localhost:${http.address().port}/ in two windows, or on two computers of the same network.`))
