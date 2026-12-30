// Where somebody has been on an island: his steps, and which pieces of its ways he has walked. The map draws only what he knows, the journal tells of ways off the trodden ones, and whoever leads him takes branches that he has not seen.
// It is remembered for the next visit, for the last four islands. No drawing.
export const PIECE = 8          // a way is remembered in pieces of so many meters
const KEY = 'ninety-nine-been', KNOWN = .6, read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} } }, write = v => { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch {} }

// #region been
export class Been {
  // code: which island. net: the points of all ways in squares (Net in feet.js).
  constructor(world, net, code = null) {
    const was = code ? read()[code] ?? {} : {}; Object.assign(this, { world, net, code, steps: was.steps ?? [], places: new Set(was.places ?? []), news: false }); this.ways = new Map(); this.of = new Map()
    for (const way of world.ways) { const n = Math.max(1, Math.ceil((way.points.length - 1) / PIECE)), done = new Uint8Array(n), old = was.ways?.[way.key]; if (old?.length === n) for (let i = 0; i < n; i++) done[i] = +(old[i] === '1'); const entry = { way, n, done, led: 0 }; this.ways.set(way.key, entry); this.of.set(way.points, entry) }
  }
  // Somebody stands here. Gives the keys of those ways that he knows from now on.
  visit(x, y, z) {
    const fresh = []; for (const q of this.net.around(x, z)) {
      if (Math.abs(q.y - y) > 1.7 || Math.hypot(q.x - x, q.z - z) > 2.3) continue; const e = this.of.get(q.of), i = Math.min(e.n - 1, Math.floor(q.i / PIECE)); if (e.done[i]) continue
      const before = this.knows(e.way.key); e.done[i] = 1; this.news = true; if (!before && this.knows(e.way.key)) fresh.push(e.way.key)
    } return fresh
  }
  step(x, z, apart = 3) { const last = this.steps.at(-1); if (last && Math.hypot(last[0] - x, last[1] - z) < apart) return; this.steps.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10]); if (this.steps.length > 1500) this.steps.splice(0, 100); this.news = true }
  // How much of a way has been walked, from 0 to 1.
  share(key) { const e = this.ways.get(key); return e ? e.done.reduce((a, b) => a + b, 0) / e.n : 0 }
  // The trodden ones can be seen by everybody. All others one knows after having walked more than half of them, or from one end to the other.
  knows(key) { const e = this.ways.get(key); return !!e && (e.way.kind === 'trodden' || e.way.kind === 'ride' || this.share(key) >= KNOWN) }
  // The pieces of a way that have been walked, as [from, to] in the points of the way. What lies between two of them, no longer than one piece, counts as well.
  stretches(key) {
    const { done, n, way } = this.ways.get(key), last = way.points.length - 1, out = []; for (let i = 0; i < n; i++) { if (!done[i]) continue; const from = i * PIECE, to = Math.min(last, from + PIECE), o = out.at(-1); if (o && from - o[1] <= PIECE) o[1] = to; else out.push([from, to]) } return out
  }
  // Ways off the trodden ones that he knows, for the journal and for the map.
  get found() { return [...this.ways.values()].filter(e => (e.way.kind === 'trail' || e.way.kind === 'hidden') && this.knows(e.way.key)).map(e => e.way) }
  store() {
    if (!this.code || !this.news) return; this.news = false; const all = read(), ways = {}; for (const [k, { done }] of this.ways) if (done.some(Boolean)) ways[k] = [...done].join('')
    all[this.code] = { ways, steps: this.steps.slice(-1500), places: [...this.places], when: Date.now() }; for (const [k] of Object.entries(all).sort((a, b) => (b[1].when ?? 0) - (a[1].when ?? 0)).slice(4)) delete all[k]; write(all)
  }
  forget() { this.steps = []; this.places.clear(); for (const e of this.ways.values()) e.done.fill(0); this.news = true; this.store() }
}
// #endregion
