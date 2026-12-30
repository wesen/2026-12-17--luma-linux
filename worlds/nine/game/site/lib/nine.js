// The page of Ninety-Nine. Its title stands there at once: some people wait for the last train, and one place is free. Everything else is loaded behind it, and one button leads to the train.
//   #night-7       another night, with another valley
//   #map           the desk, on which one can change the valley, and #storeroom the kit of all things. Both are for whoever builds here, and no button leads to them
import './samemath.js'
import { COVER, TROUBLE } from './underwords.js'
import { LOOK, cut } from './ninelook.js'

const FIRST = 1, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, sleep = ms => new Promise(done => setTimeout(done, ms))
const kept = () => { try { return JSON.parse(localStorage.getItem('ninety-nine')) ?? {} } catch { return {} } }, keep = more => { try { localStorage.setItem('ninety-nine', JSON.stringify({ ...kept(), ...more })) } catch {} }
const el = (tag, how = {}, ...inside) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(how)) k.startsWith('on') ? n.addEventListener(k.slice(2), v) : n.setAttribute(k, v); n.append(...inside); return n }

// ---------------------------------------------------------------- those who wait

// #region row
// They look at whoever has his hand on the button, and now and then for a moment, all at the same time. Whoever has been in the valley for some minutes finds somebody in the place that was free.
const STAYS = 180
class Row {
  constructor(cover) { this.cover = cover; for (const i of cover.querySelectorAll('.n-row img')) i.decode?.().catch(() => {}); if (kept().stands) this.wait = setTimeout(() => this.full(), calm ? 0 : 2600); this.glances() }
  full() { this.cover.classList.add('full') }
  looks(on) { this.held = on; this.cover.classList.toggle('looks', on) }
  glances() { if (calm) return; clearTimeout(this.next); this.next = setTimeout(async () => { if (!this.held && !document.hidden) { this.cover.classList.add('looks'); await sleep(170); if (!this.held) this.cover.classList.remove('looks') } this.glances() }, 9000 + 14000 * Math.random()) }
  rests() { clearTimeout(this.next); clearTimeout(this.wait) }
}
// #endregion

// ---------------------------------------------------------------- the page

class Page {
  constructor() {
    document.head.append(el('style', {}, LOOK)); this.cover = document.getElementById('cover'); this.given = this.asked() ?? { seed: FIRST }; this.row = new Row(this.cover)
    this.go = el('button', { type: 'button', class: 'n-go', 'aria-label': COVER.go, onclick: () => this.goIn() }, cut(COVER.go)); this.cover.querySelector('.n-words').append(this.go)
    for (const [n, on] of [['pointerenter', true], ['pointerleave', false], ['focus', true], ['blur', false]]) this.go.addEventListener(n, () => { if (!this.busy && (n !== 'focus' || this.go.matches(':focus-visible'))) this.row.looks(on) })
    addEventListener('hashchange', () => { const given = this.asked(); if (given && JSON.stringify(given) !== JSON.stringify(this.given)) this.other(given) }); const [, way, key] = location.hash.match(/^#(storeroom|map)(?:-(\w+))?$/) ?? []; setTimeout(() => (way === 'storeroom' ? this.storeroom(key ?? null) : way ? this.drawing() : this.ahead()).catch(e => { console.error(e); this.fails(e) }), 300)
  }
  // The address says which night it is. The rest of a code can be read as soon as the library is there.
  asked() { const m = location.hash.match(/^#(?:night|floor)-0*(\d{1,4})/); return m ? { seed: Math.max(1, +m[1]) } : null }
  // The program of the walk is loaded while somebody looks at the title, and helpers load theirs. Then the valley is begun.
  ahead() {
    return this.coming ??= (async () => {
      await import('./reverie.js'); const [lab, code, listen, explore] = await Promise.all([import('./lab.js'), import('./floorcode.js'), import('./listen.js'), import('./explore.js')]); Object.assign(this, { lab, code, listen }); lab.start(); explore.soon(); const all = code.readFloor(location.hash); if (all) this.given = all
      this.view ??= explore.floorView({ leave: seconds => this.back(seconds), changed: given => { this.given = given; this.name() } }); this.view.soon(this.given); return this.view
    })()
  }
  // The first night needs no address. Every other one has it, so that it can be sent to somebody.
  name() { const code = this.code ? this.code.floorCode(this.given) : `night-${this.given.seed ?? FIRST}`; if (location.hash || code !== `night-${FIRST}`) try { history.replaceState(history.state, '', '#' + code) } catch {} }
  // All of them look at him who gets on. Then the page is white, and he is on the train.
  async goIn() { if (this.busy) return; this.busy = true; this.go.disabled = true; this.name(); this.row.looks(true); try { this.listen?.wake() } catch {} try { const seen = sleep(calm ? 0 : 420), view = await this.ahead(); await seen; this.away(); await view.enter(this.given) } catch (e) { console.error(e); this.back(); this.fails(e) } finally { this.busy = false; this.go.disabled = false } }
  async storeroom(key = null) { if (this.busy) return; this.busy = true; try { const view = await this.ahead(), { Storeroom } = await import('./storeroom.js'); view.quiet(); this.away(); this.store ??= new Storeroom({ leave: () => { this.name(); this.back() } }); await this.store.enter(key) } catch (e) { console.error(e); this.back(); this.fails(e) } finally { this.busy = false } }
  async drawing() { if (this.busy) return; this.busy = true; try { const view = await this.ahead(); this.away(); view.drawing(this.given) } finally { this.busy = false } }
  away() { this.cover.classList.add('gone'); this.lab?.perform(null); this.row.rests(); setTimeout(() => { if (this.cover.classList.contains('gone')) this.cover.hidden = true }, 700) }
  // seconds: so long he has walked in the valley.
  back(seconds = 0) { if (seconds > STAYS) { keep({ stands: true }); this.row.full() } this.cover.hidden = false; void this.cover.offsetWidth; this.cover.classList.remove('gone'); this.lab?.perform(null); this.row.looks(false); this.row.glances(); this.go.focus({ preventScroll: true }) }
  other(given) { this.given = given; if (this.view?.on) this.view.enter(given); else this.view?.soon(given) }
  fails(e) { this.note ??= this.cover.appendChild(el('p', { class: 'n-note', role: 'alert' })); this.note.textContent = /webgl|context/i.test(e.message) ? TROUBLE.webgl : `${TROUBLE.made} (${e.message})` }
}
window.ninetynine = new Page()
