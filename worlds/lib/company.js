// The bar below a scene for several people: who is here, what a click does, and whether all computers have the same world.

const SAYS = ['red', 'yellow', 'turquoise', 'blue', 'violet', 'orange', 'green', 'white']
export class Company {
  // host has a session, a graph and a stage. el makes elements of the page.
  constructor(host, el) {
    this.host = host; this.tool = 'click'
    this.seats = el('ul', { class: 'seats' }); this.tools = el('div', { class: 'tools', role: 'group', 'aria-label': 'What a click does' }); this.news = el('p', { class: 'news' })
    this.name = el('input', { type: 'text', maxlength: '16', value: name(), 'aria-label': 'Your name', oninput: () => { try { localStorage.setItem('name', this.name.value) } catch {} const s = this.session; if (s) s.name = this.name.value } })
    this.board = el('div', { class: 'signs', 'aria-hidden': 'true' })
    this.el = el('div', { class: 'company', hidden: '' }, this.seats, el('label', { class: 'who' }, 'Your name ', this.name), this.tools, this.news); this.make = el
  }
  get session() { const s = this.host.session; return s?.do ? s : null }
  // A new scene: does it want company?
  begin() {
    const s = this.session; this.el.hidden = !s; this.since = -1e9; this.board.replaceChildren(); this.signed = new Map(); if (!s) return; const { make } = this; s.name = this.name.value
    const can = Object.keys(s.given.can), all = [['click', 'go there'], ...Object.keys(s.given.things).map(k => [`put ${k}`, `put down: ${k}`])]; if (!all.some(a => a[0] === this.tool)) this.tool = 'click'
    this.tools.replaceChildren(...all.length > 1 ? all.map(([key, words]) => make('button', { type: 'button', 'aria-pressed': String(key === this.tool), onclick: e => { this.tool = key; [...this.tools.children].forEach(b => b.hasAttribute('aria-pressed') && b.setAttribute('aria-pressed', b === e.currentTarget)) } }, words)) : [], ...can.map(k => make('button', { type: 'button', class: 'does', onclick: () => this.session?.do(k) }, k)))
    this.look(0)
  }
  // A click on the ground of the scene.
  act(at) { const s = this.session, spot = { x: +at.x.toFixed(2), z: +at.z.toFixed(2) }; this.tool === 'click' ? s.do('click', { at: { ...spot, y: +at.y.toFixed(2) } }) : s.do('put', { thing: this.tool.slice(4), at: spot, turn: Math.floor(Math.random() * 360) }) }
  // A small sign over every traveler: who is it? The own one goes after a few seconds.
  signs(stage) {
    const s = this.session; if (!s) return; const now = performance.now(), names = new Map([...s.people.values()].map(p => [p.id, p.name])), seen = new Set()
    for (const n of s.here) {
      const id = n.self.taken, mine = id === s.id; let q = this.signed.get(id); if (!q) { this.signed.set(id, q = { since: now, el: this.make('span', { style: `--hue:${s.given.hue[s.seats.indexOf(n) % s.given.hue.length]}` }) }); this.board.append(q.el) } seen.add(id)
      const words = mine ? 'you' : names.get(id) || 'somebody', m = n.matrix, high = 1.32 * Math.hypot(m[4], m[5], m[6]), [u, v, far] = stage.onPaper([m[12], m[13] + high, m[14]]), away = far < .2 || u < .02 || u > .98 || v < .04 || v > .98 || mine && now - q.since > 7000
      if (q.words !== words) q.el.textContent = q.words = words; q.el.hidden = away; if (!away) q.el.style.transform = `translate(calc(${(u * this.board.clientWidth).toFixed(1)}px - 50%), calc(${(v * this.board.clientHeight).toFixed(1)}px - 100%))`
    }
    for (const [id, q] of this.signed) if (!seen.has(id)) { q.el.remove(); this.signed.delete(id) }
  }
  // Twice in a second is often enough.
  look(now = performance.now()) {
    if (now - this.since < 450) return; this.since = now; const s = this.session; if (!s) return; const { make } = this, n = s.news, names = new Map(n.people.map(p => [p.id, p.name]))
    this.seats.replaceChildren(...s.seats.map((q, i) => { const who = q.self.taken, hue = s.given.hue[i % s.given.hue.length]; return make('li', { class: who ? '' : 'free', style: `--hue:${hue}`, title: SAYS[i % SAYS.length] }, who === s.id ? this.name.value ? `${this.name.value} (you)` : 'You' : who ? names.get(who) || 'somebody' : 'free') }))
    const line = s.line, state = line?.state ?? 'waiting', others = n.people.length, bytes = Math.round((n.bytes + n.gotBytes - (this.was?.b ?? 0)) / Math.max(.4, (now - (this.was?.t ?? now - 500)) / 1000)); this.was = { t: now, b: n.bytes + n.gotBytes }; this.rate = this.rate === undefined ? bytes : this.rate * .8 + bytes * .2
    this.news.textContent = [s.doubtful?.[0] ?? null, s.behind > 30 ? `catching up, ${s.behind} steps to go` : null, others ? n.checked ? n.same ? 'All computers have the same world' : 'The worlds differ' : 'Comparing the worlds' : state === 'open' ? 'Nobody else is here yet' : state === 'waiting' ? 'Looking for others' : state, others ? `${Math.round(this.rate)} bytes in a second` : null, others && n.round ? `${Math.round(n.round)} ms there and back` : null, s.stranger !== undefined ? `${s.stranger || 'Somebody'} has another version of this program` : null, ...(line?.ends ?? []).filter(e => e.state !== 'open' && e.state !== 'waiting').map(e => `${e.what}: ${e.state}`)].filter(Boolean).join(' · ')
  }
}
const name = () => { try { return localStorage.getItem('name') ?? '' } catch { return '' } }
