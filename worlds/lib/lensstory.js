// The lens "Story": what people have left on this island, and how it hangs together. It draws with chalk where something lies, or where it has been. Whoever goes there has seen it, and can ask what that was, and why.
import { el } from './lab.js'
import { shortWay } from './session.js'
import { pastOf, reasons, knows, asksItself } from './whatwas.js'
import { band, rockOf } from './pastpage.js'
import { chalk, chalkName, tintOf } from './chalkmarks.js'
import { Chain, wayTo } from './chain.js'
import { clamp, PAPER } from './lenskit.js'

const FAR = 130, NEAR = 7, HIGH = 1.9
// #region story
export const story = {
  key: 'story', title: 'Story', chapter: 27, icon: 'M3 3.5h8.500a3 3 0 0 1 3 3v8M3 3.500v8.500h8a3.300 3.300 0 0 1 3.500 2.500M6 6.500h4.500M6 9h3.500',
  says: 'Before you, others have been here, and they have left things. The lens draws with chalk where something lies, or where it once was. Go to one of them, and then ask.',
  begin(k) { k.past = pastOf(k.world); k.seen = k.walk.book.traces(k.walk.explore.place); k.asked = -1e9 },
  draw(k, g) {
    const { past: h, seen, walk, W, H, eye: [ex, ey, ez] } = k, now = performance.now(), { feet: F, at: v } = walk, near = []; let first = null, least = NEAR
    h.traces.forEach((t, i) => { const [x, z] = t.at, d = Math.hypot(x - ex, z - ez); if (d < FAR) near.push({ t, i, x, z, d }); if (d < least && Math.abs(Math.max(walk.height(x, z), k.level) - (F?.y ?? ey)) < 4 && (seen.has(i) || d < 3 || Math.abs(shortWay(Math.atan2(x - ex, z - ez) - v.turn)) < .7)) { least = d; first = i } })
    if (first !== null && first !== k.here) { k.here = first; const t = h.traces[first]; if (!seen.has(first)) { seen.add(first); walk.book.store() } k.chain?.begin(reasons(h, seen, t)); k.mark = t.event; k.asked = -1e9; if (k.chain) k.chain.el.hidden = false; if (k.rock) { const d = rockOf(t); k.rock.hidden = !d; k.rock.replaceChildren(...d ? [d] : []) } }
    for (const { t, i, x, z, d } of near.sort((a, b) => b.d - a.d)) {
      const y = Math.max(walk.height(x, z), k.level), p = k.paper([x, y, z]), top = k.paper([x, y + HIGH, z]); if (p[2] < .8 || p[0] < -60 || p[0] > W + 60 || p[1] < -10) continue; const high = clamp(p[1] - top[1], 13, H * .22), hidden = k.before([top[0], (p[1] + top[1]) / 2, p[2]], 2.2) !== null, yes = seen.has(i); if (hidden && d > 70) continue
      chalk(g, t.key, p[0], p[1], high, { alpha: hidden ? .32 : clamp(1.35 - d / FAR), color: yes ? tintOf(h.peoples.find(q => q.sign === t.sign)) : PAPER }); if (yes && d < 45 && !hidden) k.tag(g, chalkName(t.key), p[0], p[1] - high - 14, { size: 13 })
    }
    k.chain?.told.length && k.chain.draw(k, g); if (now - k.asked > 420) { k.asked = now; this.tell(k) }
  },
  // What the card says: where the nearest thing lies that one has not seen yet, and what stays open.
  tell(k) {
    if (!k.words) return; const { past: h, seen, walk } = k, open = h.traces.map((t, i) => ({ t, i, d: Math.hypot(t.at[0] - walk.at.x, t.at[1] - walk.at.z) })).filter(q => !seen.has(q.i)).sort((a, b) => a.d - b.d)[0]
    k.words.replaceChildren(...open ? [el('b', {}, k.here === undefined ? 'The nearest thing' : 'The next thing'), ` is ${wayTo(walk, open.t.at)}. `, el('button', { type: 'button', class: 'x-link', onclick: () => { walk.leadTo(open.t.at); walk.hold() } }, 'Lead me there')] : ['You have seen everything that is left of it.']); k.open.hidden = !asksItself(h, seen); if (!k.open.hidden) k.open.replaceChildren(el('b', {}, h.question.words), ' ', h.question.says ?? '')
    k.dots = band(k.years, h, seen, k.mark)
  },
  controls(k) {
    k.rock = el('div', { hidden: '' }); k.words = el('p', {}); k.open = el('p', { class: 'x-question', hidden: '' }); k.chain = new Chain(k.walk, { ask: 'What was that?', label: 'Where all of this has happened' }); k.chain.el.hidden = true; k.years = el('canvas', { class: 'x-years', role: 'img', 'aria-label': 'The years of this island, with everything of which you know' }); const more = k.chain.more.bind(k.chain); k.chain.more = () => { more(); k.chain.button.textContent = k.chain.told.length > 1 ? 'Why?' : 'What was that?'; const e = k.chain.last?.event; if (e !== undefined) k.mark = e; k.asked = -1e9 }
    k.years.addEventListener('click', e => { const b = k.years.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, hit = (k.dots ?? []).map(q => [Math.hypot(q.x - x, q.y - y), q.e]).sort((a, b) => a[0] - b[0])[0]; if (!hit || hit[0] > 16) return; if (!knows(k.past, k.seen, hit[1])) { k.walk.say(hit[1].secret ? 'Nobody has ever found this out.' : 'You have not seen anything of that yet.', 4); return } k.chain.el.hidden = false; k.mark = hit[1].id; k.chain.begin(reasons(k.past, k.seen, hit[1])) })
    return el('div', { class: 'x-says' }, k.rock, k.chain.el, k.years, k.words, k.open)
  },
}
// #endregion
