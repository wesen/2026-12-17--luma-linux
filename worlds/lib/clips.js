// Clips: many pictures become a film, in the page itself. No server takes part.
//
// Browsers can compress pictures. They do not put the result into a file that a player understands, so the two writers below do that.
// Both kinds of file are boxes inside of boxes, and each box says its name and its length.
//
//   const film = await recorder({ width: 1280, height: 720, rate: 30 })
//   await film.add(canvas)                     // the next picture, as often as you like
//   const { blob, kind } = await film.end()    // kind is 'mp4' or 'webm'
//
// Every picture is given its own time: number 45 is shown after 1.5 seconds, however long it took to draw it. So a slow computer
// makes the same film as a fast one.

// ---------------------------------------------------------------- bytes

const u8 = v => [v & 255], u16 = v => [v >>> 8 & 255, v & 255], u32 = v => [v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255]
const letters = s => [...s].map(c => c.charCodeAt(0)), zeros = n => Array(n).fill(0)
const length = parts => parts.reduce((s, p) => s + (p.size ?? p.byteLength ?? p.length), 0)
const joined = parts => { const out = new Uint8Array(length(parts)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length } return out }

// ---------------------------------------------------------------- MP4

// A box: its length, its name, and what is in it.
const box = (name, ...parts) => joined([u32(8 + length(parts)), letters(name), ...parts])
const full = (name, version, flags, ...parts) => box(name, u8(version), u8(flags >> 16), u16(flags), ...parts)          // a box that also has a version
const MATRIX = [65536, 0, 0, 0, 65536, 0, 0, 0, 1 << 30].flatMap(u32)
const CLOCK = 90000                                            // so many ticks are one second
// How a player gets red, green and blue back out of the numbers in the film.
const COLORS = { primaries: { bt709: 1, smpte170m: 6, bt470bg: 5 }, transfer: { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13 }, matrix: { rgb: 0, bt709: 1, smpte170m: 6, bt470bg: 5 } }
const colorsOf = c => ({ primaries: COLORS.primaries[c?.primaries] ?? 1, transfer: COLORS.transfer[c?.transfer] ?? 1, matrix: COLORS.matrix[c?.matrix] ?? 1, full: !!c?.fullRange })

// chunks: { data, key, at }, in the order in which they have to be read. at: when to show it, in seconds. about: the codec's own description of the film.
export function mp4({ chunks, width, height, rate, about, colors }) {
  const n = chunks.length, step = Math.round(CLOCK / rate), last = n * step, c = colorsOf(colors)
  // Some encoders look ahead, and then a picture is read before another one that is shown earlier. late says how long each one waits.
  const late = chunks.map((q, i) => Math.round(q.at * CLOCK) - i * step), wait = Math.max(0, -Math.min(...late)), mixed = late.some(v => v !== late[0])
  const picture = box('avc1', zeros(6), u16(1), zeros(16), u16(width), u16(height), u32(0x480000), u32(0x480000), u32(0), u16(1), zeros(32), u16(24), u16(0xffff),
    box('avcC', new Uint8Array(about)), box('colr', letters('nclx'), u16(c.primaries), u16(c.transfer), u16(c.matrix), u8(c.full ? 128 : 0)))
  const table = at => box('stbl', full('stsd', 0, 0, u32(1), picture),
    full('stts', 0, 0, u32(1), u32(n), u32(step)),                                                  // every picture is shown equally long
    ...mixed ? [full('ctts', 0, 0, u32(n), ...late.map(v => [...u32(1), ...u32(v + wait)]))] : [],
    full('stss', 0, 0, u32(chunks.filter(q => q.key).length), ...chunks.map((q, i) => q.key ? u32(i + 1) : [])),          // the pictures that stand on their own: a player can begin there
    full('stsc', 0, 0, u32(1), u32(1), u32(n), u32(1)), full('stsz', 0, 0, u32(0), u32(n), ...chunks.map(q => u32(q.data.length))), full('stco', 0, 0, u32(1), u32(at)))
  const whole = at => box('moov', full('mvhd', 0, 0, zeros(8), u32(CLOCK), u32(last), u32(65536), u16(256), zeros(10), MATRIX, zeros(24), u32(2)),
    box('trak', full('tkhd', 0, 3, zeros(8), u32(1), u32(0), u32(last), zeros(8), zeros(8), MATRIX, u32(width * 65536), u32(height * 65536)),
      ...mixed ? [box('edts', full('elst', 0, 0, u32(1), u32(last), u32(wait), u32(65536)))] : [],
      box('mdia', full('mdhd', 0, 0, zeros(8), u32(CLOCK), u32(last), u16(0x55c4), u16(0)), full('hdlr', 0, 0, u32(0), letters('vide'), zeros(12), letters('Video'), u8(0)),
        box('minf', full('vmhd', 0, 1, zeros(8)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), table(at)))))
  const type = box('ftyp', letters('isom'), u32(512), letters('isomiso2avc1mp41'))
  const at = type.length + whole(0).length + 8                 // the first picture begins behind all this
  return new Blob([type, whole(at), Uint8Array.from([...u32(8 + length(chunks.map(q => q.data))), ...letters('mdat')]), ...chunks.map(q => q.data)], { type: 'video/mp4' })
}

// ---------------------------------------------------------------- WebM

// Here a name is a number of one to four bytes, and the length comes in eight.
const id = v => v > 0xffffff ? u32(v) : v > 0xffff ? [v >>> 16, ...u16(v)] : v > 255 ? u16(v) : [v]
const item = (name, ...parts) => { const size = length(parts); return joined([id(name), [1, 0, 0, Math.floor(size / 2 ** 32), ...u32(size % 2 ** 32)], ...parts]) }
const number = (name, v) => item(name, u32(v)), words = (name, s) => item(name, letters(s))
const float = (name, v) => { const b = new Uint8Array(8); new DataView(b.buffer).setFloat64(0, v); return item(name, b) }

export function webm({ chunks, width, height, rate, codec, colors }) {
  const ms = q => Math.round(q.at * 1000), c = colorsOf(colors), groups = []
  for (const q of chunks) { if (q.key || !groups.length) groups.push([]); groups.at(-1).push(q) }
  const clusters = groups.map(g => item(0x1f43b675, number(0xe7, ms(g[0])), ...g.map(q => item(0xa3, [0x81], u16(ms(q) - ms(g[0])), u8(q.key ? 128 : 0), q.data))))
  const info = item(0x1549a966, number(0x2ad7b1, 1e6), words(0x4d80, 'Programs that write worlds'), words(0x5741, 'Programs that write worlds'), float(0x4489, chunks.length / rate * 1000))
  const track = item(0x1654ae6b, item(0xae, number(0xd7, 1), number(0x73c5, 1), number(0x9c, 0), words(0x86, codec.startsWith('vp8') ? 'V_VP8' : 'V_VP9'), number(0x83, 1), number(0x23e383, Math.round(1e9 / rate)),
    item(0xe0, number(0xb0, width), number(0xba, height), item(0x55b0, number(0x55b1, c.matrix), number(0x55b9, c.full ? 2 : 1), number(0x55ba, c.transfer), number(0x55bb, c.primaries)))))
  // Where each cluster begins, so that a player can jump. The table stands before the clusters, and its size does not depend on what is in it.
  const table = first => { let at = first; return item(0x1c53bb6b, ...groups.map((g, i) => { const e = item(0xbb, number(0xb3, ms(g[0])), item(0xb7, number(0xf7, 1), number(0xf1, at))); at += clusters[i].length; return e })) }
  const cues = table(info.length + track.length + table(0).length)
  const head = item(0x1a45dfa3, number(0x4286, 1), number(0x42f7, 1), number(0x42f2, 4), number(0x42f3, 8), words(0x4282, 'webm'), number(0x4287, 4), number(0x4285, 2)), all = [info, track, cues, ...clusters], size = length(all)
  return new Blob([head, Uint8Array.from([...id(0x18538067), 1, 0, 0, Math.floor(size / 2 ** 32), ...u32(size % 2 ** 32)]), ...all], { type: 'video/webm' })
}

// ---------------------------------------------------------------- the recorder

// The ways to compress a film, the best one first. MP4 plays everywhere, also on phones and in chats. The two digits at the end say how large and how fast the film may be.
const level = (w, h, rate) => { const blocks = Math.ceil(w / 16) * Math.ceil(h / 16), s = blocks * rate; return blocks <= 8192 && s <= 245760 ? '28' : blocks <= 8704 && s <= 522240 ? '2a' : s <= 983040 ? '33' : '34' }
const waysFor = (w, h, rate) => [...['6400', '4d00', '42e0'].map(p => ({ kind: 'mp4', codec: `avc1.${p}${level(w, h, rate)}`, avc: { format: 'avc' } })), { kind: 'webm', codec: 'vp09.00.51.08' }, { kind: 'webm', codec: 'vp8' }]

// wanted: 'mp4' or 'webm' asks for this kind first. Gives null if the browser cannot make films at all.
export async function recorder({ width, height, rate = 30, bits = width * height * rate * .2, wanted = null }) {
  const usual = { width, height, framerate: rate, bitrate: Math.round(Math.min(bits, 6e7)), latencyMode: 'quality' }
  if (typeof VideoEncoder === 'function') for (const { kind, ...how } of waysFor(width, height, rate).sort((a, b) => (b.kind === wanted) - (a.kind === wanted))) {
    const plan = { ...usual, ...how }
    try { if (!(await VideoEncoder.isConfigSupported(plan)).supported) continue } catch { continue }
    const chunks = []; let n = 0, about = null, colors = null, fault = null
    const encoder = new VideoEncoder({
      output(chunk, more) { const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data); chunks.push({ data, key: chunk.type === 'key', at: chunk.timestamp / 1e6 }); if (more?.decoderConfig) { about ??= more.decoderConfig.description; colors ??= more.decoderConfig.colorSpace } },
      error(e) { fault = e },
    })
    encoder.configure(plan)
    return {
      kind, live: false, get seconds() { return n / rate },
      async add(canvas) {
        const picture = new VideoFrame(canvas, { timestamp: Math.round(n * 1e6 / rate), duration: Math.round(1e6 / rate) })
        encoder.encode(picture, { keyFrame: n % (2 * rate) === 0 }); picture.close(); n++
        while (encoder.encodeQueueSize > 5 && !fault) await new Promise(r => setTimeout(r, 1))          // not faster than it can work
        if (fault) throw fault
      },
      async end() { await encoder.flush(); encoder.close(); if (fault) throw fault; return { kind, seconds: n / rate, blob: { mp4, webm }[kind]({ chunks, width, height, rate, codec: how.codec, colors, about: about instanceof ArrayBuffer || !about ? about : about.buffer.slice(about.byteOffset, about.byteOffset + about.byteLength) }) } },
      cancel() { try { encoder.close() } catch {} },
    }
  }
  // An older browser films only what it sees, while it happens. live: the world has to keep the time of the clock on the wall.
  if (typeof MediaRecorder === 'function') {
    const mime = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm', 'video/mp4'].find(m => MediaRecorder.isTypeSupported(m)); if (!mime) return null
    let machine = null, parts = [], began = 0
    return {
      kind: mime.slice(6, 10) === 'webm' ? 'webm' : 'mp4', live: true, get seconds() { return began ? (performance.now() - began) / 1000 : 0 },
      async add(canvas) { if (machine) return; machine = new MediaRecorder(canvas.captureStream(rate), { mimeType: mime, videoBitsPerSecond: usual.bitrate }); machine.ondataavailable = e => e.data.size && parts.push(e.data); machine.start(1000); began = performance.now() },
      end() { const kind = this.kind, seconds = this.seconds; return new Promise((done, no) => { if (!machine) return no(new Error('nothing was filmed')); machine.onstop = () => done({ kind, seconds, blob: new Blob(parts, { type: mime.split(';')[0] }) }); machine.stop() }) },
      cancel() { try { machine?.stop() } catch {} },
    }
  }
  return null
}
