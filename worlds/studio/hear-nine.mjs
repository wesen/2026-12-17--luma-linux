// Listens to the page of Ninety-Nine as a player hears it: walks a few seconds at every place, and records all that would come out of the loudspeakers. From worlds/:
//   node studio/hear-nine.mjs <folder> <night> <seconds at each place> x,z:turn[=name] ...     writes sound.wav (one channel, 24 kHz) and places.json: when he was where. studio/heard.py draws it and measures how loud it is
//   --hour <n>  --now <name>=<value>[;<name>=<value>]                                     as in play.mjs, and again at every place: tells=1 asks for the one wrong sound of the district (onewrong.js) at once
//   --stands                                                                              he stands still at every place, except where the name ends with +. Otherwise he walks straight on
// Nobody hears anything meanwhile: the browser has no loudspeaker there. For the long way there is studio/hear.mjs.
import './help.mjs'
import {chromium} from 'playwright-core'
import {mkdirSync, writeFileSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import {extname, resolve} from 'node:path'
const args = process.argv.slice(2), option = n => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1] }, flag = n => { const i = args.indexOf(n); if (i < 0) return false; args.splice(i, 1); return true }, hour = option('--hour'), state = option('--now')?.split(';').map(s => s.split('=')) ?? [], stands = flag('--stands'), [folder, night, seconds, ...wanted] = args
if (!wanted.length || !(+night >= 1) || !(+seconds > 0)) { console.log('usage: node studio/hear-nine.mjs <folder> <night> <seconds> x,z:turn[=name] ...'); process.exit(1) }
const root = resolve('nine/game/site'), types = {'.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg'}, began = Date.now(), says = (...a) => console.log(((Date.now() - began) / 1000).toFixed(1).padStart(5), 's ', ...a)
// The files come from a server, as they do for a player: a thread for the sound cannot be started from files that Playwright hands over
const server = createServer(async (q, r) => { const f = resolve(root, decodeURIComponent(new URL(q.url, 'http://x').pathname.slice(1))); try { if (!f.startsWith(root + '/')) throw 0; const body = await readFile(f); r.writeHead(200, {'content-type': types[extname(f)] ?? 'application/octet-stream'}); r.end(body) } catch { r.writeHead(404); r.end() } }); await new Promise(done => server.listen(0, '127.0.0.1', done))
const browser = await chromium.launch({channel: 'chrome', chromiumSandbox: true, args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-audio-output', '--autoplay-policy=no-user-gesture-required']}); mkdirSync(folder, {recursive: true})
try {
  const page = await browser.newPage({viewport: {width: 640, height: 400}}); page.on('pageerror', e => says('MISTAKE', String(e.stack ?? e).slice(0, 400)))
  // Whatever is joined to the loudspeakers is joined to a second node, too, on the thread of the sound, and that one writes everything down.
  await page.addInitScript(() => {
    const heard = window.heard_ = {chunks: [], rate: 0, all: 0}, join = AudioNode.prototype.connect, made = new WeakMap(), code = `registerProcessor('writes', class extends AudioWorkletProcessor { constructor() { super(); this.b = new Float32Array(9600); this.n = 0 } process([i]) { const c = i[0]; for (let k = 0; k < 128; k++) { let s = 0; for (const q of i) for (const x of [q[k] ?? 0]) s += x; this.b[this.n++] = c ? s / i.length : 0; if (this.n === this.b.length) { this.port.postMessage(this.b.slice()); this.n = 0 } } return true } })`
    AudioNode.prototype.connect = function (to, ...rest) {
      if (to instanceof AudioDestinationNode) { const c = this.context; if (!made.has(c)) made.set(c, c.audioWorklet.addModule(URL.createObjectURL(new Blob([code], {type: 'text/javascript'}))).then(() => { const w = new AudioWorkletNode(c, 'writes'); heard.rate = c.sampleRate; w.port.onmessage = ({data}) => { heard.chunks.push(data); heard.all += data.length }; join.call(w, c.destination); return w })); made.get(c).then(w => join.call(this, w)) }
      return join.call(this, to, ...rest)
    }
  })
  await page.goto(`http://localhost:${server.address().port}/nine.html#night-${night}`); await page.waitForSelector('.n-go'); await page.waitForTimeout(1500); await page.click('.n-go')
  await page.waitForFunction(() => { const v = window.ninetynine?.view; return v?.walk && !v.making && !v.lift }, null, {timeout: 120000, polling: 200}); says('one has arrived. The sound has', await page.evaluate(async () => { const {state, why} = (await import(new URL('lib/listen.js', location.href).href)).sounding(); return why ? `${state}, because: ${why}` : state })); await page.waitForTimeout(1500)
  const now = () => page.evaluate(() => heard_.all / (heard_.rate || 1)), places = [{name: 'the way there', from: 0}]
  for (const w of wanted) {
    const [where, title = where] = w.split('='), walks = title.endsWith('+') || !stands, name = title.replace(/\+$/, ''), [place, turn = '0'] = where.split(':'), [x, z] = place.split(',').map(Number)
    await page.evaluate(([x, z, turn, hour]) => { const {walk} = ninetynine.view; Object.assign(walk.at, {x, z}); walk.at.y = walk.floor(x, z, walk.height(x, z) + 2.5) + walk.wish.high; walk.at.turn = turn; if (hour !== null) walk.world.now.hour = +hour }, [x, z, turn * Math.PI / 180 + Math.PI, hour]); places.push({name, from: await now()})
    await page.waitForTimeout(700); await page.evaluate(list => { for (const [name, v] of list) ninetynine.view.walk.world.now[name] = Number.isNaN(+v) ? v : +v }, state); if (walks) await page.keyboard.down('KeyW'); await page.waitForTimeout(1000 * seconds); if (walks) await page.keyboard.up('KeyW'); says(name)
  }
  const {rate, count} = await page.evaluate(() => ({rate: heard_.rate, count: heard_.chunks.length})); places.push({name: 'end', from: await now()}); if (!count) { says('nothing was heard: the sound never began'); process.exit(1) }
  // Half as many samples, as whole numbers, in pieces that a page can hand over
  const pieces = []; for (let i = 0; i < count; i += 200) pieces.push(Buffer.from(await page.evaluate(i => { const all = heard_.chunks.slice(i, i + 200), n = all.reduce((a, c) => a + c.length, 0) >> 1, out = new Int16Array(n); let k = 0; for (const c of all) for (let j = 0; j + 1 < c.length; j += 2) out[k++] = Math.max(-32768, Math.min(32767, Math.round(16384 * (c[j] + c[j + 1]) / 2))); let s = ''; const b = new Uint8Array(out.buffer); for (let q = 0; q < b.length; q += 32768) s += String.fromCharCode(...b.subarray(q, q + 32768)); return btoa(s) }, i), 'base64'))
  const data = Buffer.concat(pieces), head = Buffer.alloc(44), half = rate / 2; head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22); head.writeUInt32LE(half, 24); head.writeUInt32LE(2 * half, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(data.length, 40)
  writeFileSync(`${folder}/sound.wav`, Buffer.concat([head, data])); writeFileSync(`${folder}/places.json`, JSON.stringify({rate: half, full: 16384, places})); says(`${(data.length / 2 / half).toFixed(0)} seconds of sound`)
} finally { await browser.close(); server.close() }
