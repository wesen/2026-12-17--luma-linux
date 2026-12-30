// Shows the finished pictures next to today's version, in a browser on this computer: node show.mjs [port] [lan]
// With lan, other devices on the same network can open it as well. It gives out the three pages (/, /live and /gallery) and the pictures in out/ and scenes/. All that it takes in is how a visitor of the live view looks and walks.
// The live view (live.cpp) runs only while somebody looks at it. All who look share one visitor.
import { createServer } from 'node:http'
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
const HERE = fileURLToPath(new URL('.', import.meta.url)), port = Number(process.argv[2] ?? 8950), PLACES = JSON.parse(readFileSync(join(HERE, 'places.json')))
const TYPES = { png: 'image/png', jpg: 'image/jpeg', html: 'text/html; charset=utf-8', mp4: 'video/mp4' }
const answer = (q, a) => {
  if (q.method !== 'GET' && q.method !== 'HEAD') return a.writeHead(405).end()
  const path = normalize(new URL(q.url, 'http://x').pathname)
  if (path === '/list.json') return a.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(PLACES.map(p => { const f = join(HERE, 'out', p.name + '.png'), c = join(HERE, 'out', p.name + '-comic.png'), b = join(HERE, 'scenes', p.scene, 'before.png'); return existsSync(f) && existsSync(b) && existsSync(c) ? { name: p.name, scene: p.scene, title: p.title, made: +statSync(c).mtime, before: +statSync(b).mtime } : null }).filter(Boolean)))
  if (path === '/gallery.json') return a.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(JSON.parse(readFileSync(join(HERE, 'gallery.json'))).map(p => { const f = join(HERE, 'out/gallery', p.name + '-ink.jpg'); return existsSync(f) ? { name: p.name, title: p.title, chapter: p.chapter, hour: p.hour, sky: p.sky, made: +statSync(f).mtime } : null }).filter(Boolean)))
  const file = path === '/gallery' ? join(HERE, 'web/gallery.html') : path === '/' ? join(HERE, 'web/index.html') : path === '/live' ? join(HERE, 'web/live.html') : /^\/(out|scenes)\/[\w./-]+\.(png|jpg)$/.test(path) ? join(HERE, path) : null
  if (!file || !existsSync(file)) return a.writeHead(404).end(); a.writeHead(200, { 'content-type': TYPES[file.split('.').pop()] }).end(readFileSync(file))
}
// #region live
let walk = null, leaving = null; const watchers = new Set(), LIVE = PLACES.find(p => p.live)
const begin = () => {
  clearTimeout(leaving); if (walk) return
  const me = walk = spawn(join(HERE, 'live'), [join('scenes', LIVE.scene), ...LIVE.live], { cwd: HERE, stdio: ['pipe', 'pipe', 'inherit'] }); let held = [], size = 0
  me.stdin.on('error', () => {}); me.on('error', e => console.error('live:', e.message))
  me.stdout.on('data', d => {                               // every picture: how long it is, and then itself
    held.push(d); size += d.length; if (size < 4) return; let all = held.length > 1 ? Buffer.concat(held) : held[0]
    while (all.length >= 4 && all.length >= 4 + all.readUInt32LE(0)) { const n = all.readUInt32LE(0), picture = all.subarray(4, 4 + n); for (const w of watchers) if (w.owed < 2) { w.owed++; w.send(picture) } all = all.subarray(4 + n) }      // whoever is slow gets fewer pictures, and not older ones
    held = [all]; size = all.length
  })
  me.on('exit', code => { if (walk === me) walk = null; if (code) console.error('live ended with', code); for (const w of watchers) w.end() })
}
const tell = line => walk?.stdin.write(line + '\n')
// A socket of the web, only as much of it as is needed here: short words come in, pictures go out.
const greet = (q, s) => {
  const key = q.headers['sec-websocket-key']; let from = ''; try { from = new URL(q.headers.origin).host } catch {}
  if (q.url !== '/live' || !key || from !== q.headers.host || !LIVE || watchers.size > 7) return s.end('HTTP/1.1 403 Forbidden\r\n\r\n')          // other pages in the browser of a visitor have no business here
  s.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`); s.setNoDelay(true)
  const me = { owed: 0, end: () => s.end(), send: d => { const h = Buffer.alloc(10); h[0] = 0x82; h[1] = 127; h.writeBigUInt64BE(BigInt(d.length), 2); s.write(h); s.write(d) } }; watchers.add(me); begin(); let had = Buffer.alloc(0)
  const gone = () => { if (!watchers.delete(me)) return; tell('go 0 0 0'); if (!watchers.size) leaving = setTimeout(() => { walk?.stdin.end(); }, 8000) }
  s.on('close', gone); s.on('error', gone)
  s.on('data', d => {
    had = Buffer.concat([had, d]); if (had.length > 65536) return s.destroy()
    while (had.length >= 6) {
      const kind = had[0] & 15, n = had[1] & 127; if (!(had[1] & 128) || n > 125) return s.destroy(); if (had.length < 6 + n) return
      const text = Buffer.from(had.subarray(6, 6 + n)).map((b, i) => b ^ had[2 + i % 4]).toString(); had = had.subarray(6 + n); if (kind === 8) return s.end(); if (kind !== 1) continue
      if (text === 'seen') me.owed = Math.max(0, me.owed - 1); else if (/^(look( -?\d+(\.\d+)?){2}|go( -?\d+(\.\d+)?){3}|style [01]|home)$/.test(text)) tell(text)
    }
  })
}
// #endregion
// The address that this computer has on the network it is connected to. Other connections, such as those of containers or a VPN, stay closed.
const lan = () => execFileSync('ip', ['-4', 'route', 'get', '192.0.2.1'], { encoding: 'utf8' }).match(/ src (\S+)/)?.[1]
for (const host of ['127.0.0.1', ...process.argv.includes('lan') ? [lan()].filter(Boolean) : []]) createServer(answer).on('upgrade', greet).listen(port, host, () => console.log(`http://${host}:${port}/`))
process.on('SIGTERM', () => { walk?.kill(); process.exit() }).on('SIGINT', () => { walk?.kill(); process.exit() })
