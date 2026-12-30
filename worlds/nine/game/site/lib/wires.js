// Wires. A wire carries messages between all who share a world. There are four kinds, and all of them work alike:
//   const end = wire.join('anna')       one end of it, for one visitor
//   end.send({ … })                     to everybody else
//   end.hear = message => { … }         what arrives. It may arrive late, in another order, twice, or not at all
//   end.close()
// end.state is 'open', 'waiting', or a sentence that says why it does not work here.
import { asks, random, fail } from './core.js'

const LONG = 3600, PIECE = 2400          // a message with more letters than this is cut into pieces, because the room of a published page carries 4,096 bytes at most

// What all ends have in common: they count what goes through them, cut long messages into pieces, and put the pieces together again.
class End {
  constructor(id) { Object.assign(this, { id, hear: null, state: 'waiting', sent: 0, bytes: 0, got: 0, gotBytes: 0, parts: new Map(), long: new Map(), pieces: 0, bits: 0 }) }
  send(message) {
    if (typeof message?.k !== 'string') fail('E346', 'a message needs a k, a word that says what kind of message it is', "For example end.send({ k: 'say', text: 'Hello!' }).")
    const text = JSON.stringify(message); if (text.length <= LONG) return this.out(text)
    const n = Math.ceil(text.length / PIECE), key = `${this.id}.${this.pieces++}`, turned = turn(text), all = Array.from({ length: n }, (_, i) => JSON.stringify({ k: 'piece', id: this.id, to: message.to, key, i, n, text: turned.slice(i * PIECE, (i + 1) * PIECE) }))
    this.long.set(key, all); if (this.long.size > 12) this.long.delete(this.long.keys().next().value); all.forEach(t => this.out(t))
  }
  // Some pieces of a long message have not arrived. Ask for those, and not for everything once more.
  mend(now) { for (const [key, p] of this.parts) { if (p.seen !== p.have) { p.seen = p.have; p.at = now } else if (now - p.at > 500) { p.at = now; p.asked = (p.asked ?? 0) + 1; if (p.asked > 12) { this.parts.delete(key); continue } this.out(JSON.stringify({ k: 'lacks', id: this.id, key, list: Array.from({ length: p.n }, (_, i) => i).filter(i => p.list[i] === undefined).slice(0, 60) })) } } }
  out(text) { this.sent++; this.bytes += text.length; this.carry(text) }
  // Whatever arrives here comes from somebody else. If it is no message, it is dropped.
  in(text) {
    this.got++; this.gotBytes += text.length; let m; try { m = JSON.parse(text) } catch { return } if (!m || typeof m !== 'object' || typeof m.k !== 'string' || m.id === this.id || m.to && m.to !== this.id) return          // it is no message, or my own, or for somebody else
    if (m.k === 'lacks') { const all = this.long.get(m.key); if (all && Array.isArray(m.list)) for (const i of m.list.slice(0, 60)) if (all[i]) this.out(all[i]); return }
    if (m.k !== 'piece') return void this.hear?.(m)
    if (!(m.n > 0 && m.n < 2000 && m.i >= 0 && m.i < m.n) || typeof m.text !== 'string') return
    if (this.done === m.key) return; const p = this.parts.get(m.key) ?? { list: [], have: 0, n: m.n }; if (p.list[m.i] === undefined) { p.list[m.i] = m.text; p.have++ } this.parts.set(m.key, p); if (this.parts.size > 8) this.parts.delete(this.parts.keys().next().value)
    this.bits++; if (p.have === m.n) { this.parts.delete(m.key); this.done = m.key; this.whole(turn(p.list.join(''))) }
  }
  whole(text) { let m; try { m = JSON.parse(text) } catch { return } if (m && typeof m.k === 'string' && m.k !== 'piece' && m.id !== this.id) this.hear?.(m) }
  close() { this.state = 'closed' }
}
// A text inside of a text needs a \ before every quote. So the two kinds of quotes change places on the way, because messages have many of one kind and few of the other.
const turn = text => text.replace(/["']/g, c => c === '"' ? "'" : '"')

// #region wire
// A made-up wire inside of this page. It is as bad as you like: delay and vary are milliseconds, and lose is the share of messages that never arrive. While cut is true, nothing arrives.
// Its time stands still while nobody looks at the scene, and with it both worlds.
class Wire {
  constructor(how) { Object.assign(this, how, { ends: [], under: [], lost: 0, rng: random('wire'), time: 0, now: () => this.time }) }
  get clock() { return () => this.now() }
  // A slow computer draws few pictures. The time between two of them goes by all the same.
  pass(end, dt) { if (end !== this.ends[0]) return; const now = performance.now(); if (dt > 0) this.time += Math.max(1000 * dt, Math.min(400, now - (this.passed ?? now))); this.passed = now }
  join(id) {
    const wire = this, end = new End(id); end.state = 'open'; end.look = () => this.look(); end.pass = dt => this.pass(end, dt)
    end.carry = text => { for (const to of wire.ends) if (to !== end) wire.throw(end, to, text) }
    end.close = () => { end.state = 'closed'; wire.ends = wire.ends.filter(e => e !== end) }
    wire.ends.push(end); return end
  }
  // One message sets out. When it arrives is decided here.
  throw(from, to, text) {
    if (this.cut || this.rng() < this.lose) { this.lost++; return }
    this.under.push({ from, to, text, left: this.now(), at: this.now() + Math.max(0, this.delay + this.vary * this.rng(-1, 1)) })
  }
  // Whatever has arrived by now is handed over, in the order of arrival.
  look() {
    const now = this.now(), here = this.under.filter(m => m.at <= now).sort((a, b) => a.at - b.at); if (!here.length) return
    this.under = this.under.filter(m => m.at > now); for (const m of here) if (m.to.state === 'open') m.to.in(m.text)
  }
}
export const wire = asks('wire', { delay: 80, vary: 20, lose: 0, cut: false }, how => new Wire(how))
// #endregion

// #region several
// Several wires at once. Everything goes over all of them, and whatever arrives twice does no harm.
export const several = wires => ({
  name: wires.map(w => w.name ?? 'wire').join(' and '), wires, join(id) {
    for (const w of wires) if (w.pass) w.now = () => performance.now()          // among real wires, a made-up one has to keep to the real time
    const ends = wires.map(w => w.join(id)), sum = k => ends.reduce((n, e) => n + e[k], 0)
    const end = { id, hear: null, ends, send: m => ends.forEach(e => e.send(m)), look: () => ends.forEach(e => e.look?.()), mend: now => ends.forEach(e => e.mend(now)), close: () => ends.forEach(e => e.close()), get state() { return ends.some(e => e.state === 'open') ? 'open' : ends.some(e => e.state === 'waiting') ? 'waiting' : ends.at(-1).state }, get bytes() { return sum('bytes') }, get gotBytes() { return sum('gotBytes') }, get sent() { return sum('sent') }, get got() { return sum('got') }, get bits() { return sum('bits') } }
    ends.forEach(e => { e.hear = m => end.hear?.(m) }); return end
  },
})
// #endregion

// #region tabs
// All windows of this browser that have opened the same page. No message leaves the computer.
export const tabs = name => ({
  name, join(id) {
    const end = Object.assign(new End(id), { what: 'tabs' }); if (typeof BroadcastChannel === 'undefined') { end.state = 'this browser cannot connect its windows'; end.carry = () => {}; return end }
    const channel = new BroadcastChannel('worlds: ' + name); channel.onmessage = e => typeof e.data === 'string' && end.in(e.data)
    end.state = 'open'; end.carry = text => channel.postMessage(text); end.close = () => { end.state = 'closed'; channel.close() }; return end
  },
})
// #endregion

// #region room
// Everybody who has this page open on claude.ai and has been invited to it. The page asks its surroundings for the room. Where there is no such thing, the end says so.
export const room = name => ({
  name, join(id) {
    const end = Object.assign(new End(id), { what: 'room' }), queue = [], heard = new Map(), last = []; let live = null, quiet = false, n = 0, timer = null
    // The room says from whom a message has come, and nobody can forge that. So whoever has used a name first keeps it.
    const owner = new Map(), owns = (peer, id) => { if (typeof id !== 'string') return false; if (!owner.has(id) && owner.size < 500) owner.set(id, peer); return owner.get(id) === peer }
    const none = why => { end.state = why; queue.length = 0; clearInterval(timer) }, missing = 'only people who are invited to this page and signed in can meet here'
    // Whoever may look at the page, but not take part in it, can still say something about himself. So his last messages stand there, each with a number.
    const say = text => { if (quiet) { last.push([++n, turn(text)]); while (JSON.stringify(last).length > 3700) last.shift(); return live.presence({ world: last }).catch(() => {}) }
      live.emit('world', JSON.parse(text)).catch(e => { if (e?.code === 'not_permitted') { quiet = true; say(text) } else end.trouble = e?.code ?? String(e) }) }
    end.carry = text => { if (queue.length < 400) queue.push(text); if (live) flow() }; end.close = () => { end.state = 'closed'; clearInterval(timer); live?.leave() }
    let left = 30; const flow = () => { while (queue.length && left > 0) { left--; say(queue.shift()) } }                    // at most about thirty messages in a second. More would be dropped on the way
    if (typeof window === 'undefined' || !window.claude?.use) { none('this page is not open on claude.ai'); return end }
    window.claude.use('room').then(async all => {
      if (!all) return none(missing); const own = await all.join(String(name).toLowerCase().replace(/[^a-z0-9_.-]/g, '-').slice(0, 48)); if (end.state === 'closed') return own.leave()
      own.on('world', m => { if (!m.sameTab && m.data && owns(m.peer, m.data.id)) end.in(JSON.stringify(m.data)) }, e => none(e.code === 'not_granted' ? missing : `the room has closed (${e.code})`))
      own.onPeers(({ joined, updated, left }) => { for (const p of [...joined, ...updated]) if (!p.sameTab && Array.isArray(p.presence?.world)) for (const row of p.presence.world) if (Array.isArray(row) && row[0] > (heard.get(p.peer) ?? 0) && typeof row[1] === 'string') { heard.set(p.peer, row[0]); const text = turn(row[1]); let id; try { id = JSON.parse(text).id } catch {} if (owns(p.peer, id)) end.in(text) } for (const p of left) heard.delete(p.peer) }, () => {})
      live = own; end.state = 'open'; timer = setInterval(() => { left = Math.min(30, left + 3); flow() }, 100); flow()
    }).catch(e => none(`the room does not answer (${e?.code ?? e})`))
    return end
  },
})
// #endregion

// #region server
// A small program somewhere that hands every message on to all others (server/server.mjs). If the connection breaks, the end tries again.
export const server = address => {
  if (!/^wss?:\/\//.test(address)) fail('E340', `server() takes an address that begins with ws:// or wss://, not '${address}'`, "For example server('ws://localhost:8023/garden').")
  return {
    name: address, join(id) {
      const end = Object.assign(new End(id), { what: 'server' }); let socket = null, closed = false, wait = 500; const waiting = []
      const go = () => {
        if (closed) return; socket = new WebSocket(address); end.state = 'waiting'
        socket.onopen = () => { end.state = 'open'; wait = 500; waiting.splice(0).forEach(t => socket.send(t)) }; socket.onmessage = e => typeof e.data === 'string' && end.in(e.data)
        socket.onclose = () => { if (closed) return; end.state = 'the server does not answer'; setTimeout(go, wait); wait = Math.min(8000, wait * 2) }
      }
      end.carry = text => { if (socket?.readyState === 1) socket.send(text); else if (waiting.length < 20) waiting.push(text) }; end.close = () => { closed = true; end.state = 'closed'; socket?.close() }
      go(); return end
    },
  }
}
// #endregion
