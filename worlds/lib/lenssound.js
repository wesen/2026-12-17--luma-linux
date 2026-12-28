// The lens "Sound": who sounds at this moment, and from where. The ear knows it already (listen.js), so the lens draws rings around every voice, and writes the last half minute as notes on lines.
import { el } from './lab.js'
import { thingOf } from './logbook.js'
import { shortWay } from './session.js'
import { inked, nameOf, clamp, INK, PINK, TEAL } from './lenskit.js'
import { wayTo } from './chain.js'

const SPAN = 26, LINES = 7
// A crowd has one mouth for all of it (cries.js), and some of those who sing in the evening are never seen.
const MOUTHS = { slips: 'Slips', midges: 'Midges', marchers: 'Marchers', coiler: 'Coiler', gliders: 'Gliders', surf: 'The sea', grazing: 'Moorlings', lowing: 'Moorlings', hooves: 'Moorlings', bell: 'A bell in the herd', lanterns: 'Lantern bearers', pools: 'Somebody in a pool', stems: 'Somebody in the grass', flutes: 'Somebody in the trees', folk: 'People of the wheel', echo: 'The one ahead', strangers: 'Strangers', scribe: 'Scribe', sailers: 'Sailers', breath: 'The shell', gust: 'The wind' }
const earOf = k => k.walk.actor.who.ear, nameFor = (id, a) => { if (/ around /.test(id)) return 'The place itself'; const mouth = MOUTHS[/^mouth (\w+)/.exec(a.node?.name)?.[1]]; if (mouth) return mouth; const t = a.node && thingOf(a.node); return t ? nameOf(t) : a.node ? 'Somebody' : 'You' }

// #region sound
export const sound = {
  key: 'sound', title: 'Sound', chapter: 24, icon: 'M2 7v4h3l4 3.500v-11L5 7zM11.500 6.500q1.800 2.500 0 5M13.800 4.500q3.400 4.500 0 9',
  says: 'Rings show who sounds, and from where. Every voice reaches only so far. Below, the last half minute is written down: a long line for whoever never stops, and a short one for a call.',
  begin(k) { k.log = new Map(); k.asked = -1e9 },
  draw(k, g) {
    const ear = earOf(k), { walk, W, H, eye: [ex, ey, ez] } = k, now = performance.now() / 1000, sides = [0, 0], heard = []; if (ear.on && ear.active) for (const [id, a] of ear.active) {
      const [x, y, z] = a.at, d = Math.hypot(x - ex, y - ey, z - ez), loud = clamp(1 - d / (1.3 * a.far)), name = nameFor(id, a), place = / around /.test(id); heard.push({ name, d, at: a.at, place }); const list = k.log.get(name) ?? k.log.set(name, []).get(name), last = list.at(-1); if (last && now - last[1] < .5 && !!last[2] === !!a.once) { last[1] = now; last[3] = Math.max(last[3], loud) } else list.push([now, now + (a.once ? .25 : 0), a.once, loud]); if (place || d < .8) continue
      const p = k.paper([x, y + .3, z]), color = a.once ? PINK : TEAL; if (p[2] > .5 && p[0] > 10 && p[0] < W - 10 && p[1] > 10 && p[1] < H - 10) { const n = 1 + Math.round(2 * loud), size = 12 + 44 * loud; for (let i = 0; i < n; i++) { const t = (i + now * (a.once ? 1.5 : .6) % 1) / n; inked(g, 2, color, g => g.arc(p[0], p[1], 6 + t * size, 0, 7), { alpha: (1 - t) * .95, halo: 2 }) } g.beginPath(); g.arc(p[0], p[1], 4.500, 0, 7); g.fillStyle = color; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); if (d < 45) k.tag(g, name, p[0], p[1] - 18 - size * .5, { size: 12.500, small: `${Math.max(1, Math.round(d))} m` }) }
      else if (loud > .25) { const left = shortWay(Math.atan2(x - ex, z - ez) - walk.at.turn) > 0, n = sides[+left]++; if (n < 3) k.tag(g, name, left ? 24 : W - 24, H * (.3 + .085 * n), { size: 12.500, small: `${Math.round(d)} m ${left ? '←' : '→'}`, align: left ? 'left' : 'right' }) }
    }
    for (const [name, list] of k.log) { while (list.length && list[0][1] < now - SPAN) list.shift(); if (!list.length) k.log.delete(name) } if (now * 1000 - k.asked > 220) { k.asked = now * 1000; this.tell(k, heard.sort((a, b) => a.d - b.d)); this.notes(k, now) }
  },
  tell(k, heard) {
    if (!k.words) return; const ear = earOf(k); k.push.hidden = ear.on; if (!ear.on) { k.words.replaceChildren(el('p', {}, 'The sound is off.')); return } const first = heard.find(q => !q.place && q.name !== 'You'); k.words.replaceChildren(el('p', {}, el('b', {}, heard.length === 1 ? 'One voice' : `${heard.length} voices`), heard.length === 1 ? ' sounds now.' : ' sound now.', first ? ` The nearest one is ${first.name.replace(/^(The|A|An) /, m => m.toLowerCase())}, ${wayTo(k.walk, [first.at[0], first.at[2]])}.` : ''))
  },
  // The last seconds, with one line for everybody who has been heard. Now is on the right.
  notes(k, now) {
    const c = k.paperOf; if (!c?.clientWidth) return; const q = Math.min(devicePixelRatio || 1, 2), W = c.clientWidth, H = c.clientHeight, g = c.getContext('2d'); if (c.width !== Math.round(W * q)) { c.width = Math.round(W * q); c.height = Math.round(H * q) } g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H); g.font = '500 12px Literata, serif'; g.textBaseline = 'middle'
    const rows = [...k.log].sort((a, b) => (b[1].at(-1)?.[1] ?? 0) - (a[1].at(-1)?.[1] ?? 0) || a[0].localeCompare(b[0])).slice(0, LINES).sort((a, b) => a[0].localeCompare(b[0])), left = 112, high = H / LINES, x = t => left + (W - left) * clamp(1 - (now - t) / SPAN); rows.forEach(([name, list], i) => {
      const y = high * (i + .5); g.strokeStyle = '#1d183833'; g.lineWidth = 1; g.beginPath(); g.moveTo(left, y); g.lineTo(W, y); g.stroke(); g.fillStyle = INK; g.textAlign = 'left'; g.fillText(name.length > 17 ? name.slice(0, 16) + '…' : name, 0, y + .5); g.lineCap = 'round'; for (const [a, b, once, loud] of list) for (const [w, s] of [[5 + 4 * loud, INK], [2 + 4 * loud, once ? PINK : TEAL]]) { g.lineWidth = w; g.strokeStyle = s; g.beginPath(); g.moveTo(x(a) + 3, y); g.lineTo(Math.max(x(a) + 3.500, x(b) - 3), y); g.stroke() }
    })
  },
  controls(k) { k.words = el('div', {}); k.paperOf = el('canvas', { class: 'x-notes', role: 'img', 'aria-label': 'Who has sounded in the last half minute' }); k.push = el('button', { type: 'button', class: 'x-push', onclick: () => { k.walk.use('sound'); k.walk.hold() } }, 'Let me hear it'); return el('div', { class: 'x-says' }, k.words, k.push, k.paperOf) },
}
// #endregion
