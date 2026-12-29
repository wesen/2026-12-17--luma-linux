// Pages of panels: what somebody has seen, laid out like a page of a drawn story, with gutters, captions, and a few words in boxes. The same page can be drawn into a picture and saved.
//   entries: { key, title, text, lamp, dark, where, src, sign, act, by, other }          src: a picture as a URL, sign: a black shape in its place, act: [words, what to do]
// text: words that are always there. lamp, dark: what one sees by lamp, and what one sees without one. Each of them stands in its half, and only if somebody has seen that half.
// by: how it was seen, by 'lamp', in the 'dark', or while the great lamp passed ('pass'). other: a second picture, of the other half: { src, by }. A thing has two halves, and a slanted gutter lies between them.
import { el } from './lab.js'
import { shapeOf } from './logbook.js'
import { random } from './core.js'
import { pen } from './inkpen.js'
import { JOURNAL } from './underwords.js'

// #region layout
// How the panels of a page lie: x, y, width and height on a page that is 6 wide and 8.4 high. The number of panels chooses, and then luck, always the same for the same page.
const TALL = 8.4, LAYOUTS = {
  1: [[[0, 0, 6, 8.4]]],
  2: [[[0, 0, 6, 4.9], [0, 4.9, 6, 3.5]], [[0, 0, 6, 3.1], [0, 3.1, 6, 5.3]]],
  3: [[[0, 0, 6, 4], [0, 4, 2.7, 4.4], [2.7, 4, 3.3, 4.4]], [[0, 0, 3.4, 3.7], [3.4, 0, 2.6, 3.7], [0, 3.7, 6, 4.7]], [[0, 0, 2.2, 8.4], [2.2, 0, 3.8, 3.8], [2.2, 3.8, 3.8, 4.6]]],
  4: [[[0, 0, 6, 3.2], [0, 3.2, 3.6, 2.6], [3.6, 3.2, 2.4, 2.6], [0, 5.8, 6, 2.6]], [[0, 0, 2.5, 3.6], [2.5, 0, 3.5, 3.6], [0, 3.6, 3.7, 4.8], [3.7, 3.6, 2.3, 4.8]]],
  5: [[[0, 0, 3.7, 2.8], [3.7, 0, 2.3, 2.8], [0, 2.8, 6, 3], [0, 5.8, 2.6, 2.6], [2.6, 5.8, 3.4, 2.6]], [[0, 0, 6, 2.9], [0, 2.9, 2.2, 5.5], [2.2, 2.9, 3.8, 2.6], [2.2, 5.5, 1.9, 2.9], [4.1, 5.5, 1.9, 2.9]]],
  6: [[[0, 0, 3.8, 2.7], [3.8, 0, 2.2, 2.7], [0, 2.7, 2.2, 2.9], [2.2, 2.7, 3.8, 2.9], [0, 5.6, 3.1, 2.8], [3.1, 5.6, 2.9, 2.8]], [[0, 0, 2.4, 3.3], [2.4, 0, 3.6, 3.3], [0, 3.3, 6, 2.3], [0, 5.6, 1.9, 2.8], [1.9, 5.6, 2.2, 2.8], [4.1, 5.6, 1.9, 2.8]]],
}
// A page never has more than six panels, and the last two pages share what is left, so that no page has a single small one.
export function pagesOf(entries, name = 'journal') {
  const out = []; let rest = [...entries]; while (rest.length) { const n = rest.length <= 6 ? rest.length : rest.length < 9 ? Math.ceil(rest.length / 2) : [6, 5, 6, 4][out.length % 4]; out.push(rest.slice(0, n)); rest = rest.slice(n) }
  return out.map((list, i) => { const ways = LAYOUTS[list.length], rng = random(`${name} ${i} ${list.length}`), lay = ways[Math.floor(rng() * ways.length)]; return { n: i + 1, panels: list.map((entry, k) => ({ entry, at: lay[k] })) } })
}
// #endregion

// #region halves
// The half by lamp lies on the left, the half in the dark on the right. TOP and LOW: where the gutter between them begins and ends, as shares of the width. As long as one half is missing, it is only a narrow black piece.
const TOP = .59, LOW = .41, FEW = [.86, .77], halves = q => { const all = [{ src: q.src, by: q.by }, q.other].filter(Boolean), dark = all.find(h => h.by === 'dark'), lit = all.find(h => h.by !== 'dark'); return q.by ? { lit: lit ? lit.src ?? '' : null, dark: dark ? dark.src ?? '' : null } : null }          // null: nobody has seen it. '': somebody has, and there is no picture any more
const told = q => { const h = halves(q), dark = h && h.dark !== null && q.dark ? q.dark : ''; return { low: q.lamp && (!h || h.lit !== null) ? q.lamp : q.lamp ? '' : q.text ?? '', high: dark, missing: h && !q.other ? h.lit !== null ? JOURNAL.noDark : JOURNAL.noLamp : '' } }
const LAMP = { lit: '<path d="M7 2h4M9 2v3M5.500 5h7l1.500 8H4zM6 16h6M9 13v3"/>', dark: '<path d="M7 2h4M9 2v3M5.500 5h7l1.500 8H4zM6 16h6M2 16L16 2"/>' }
function split(h, title) {
  const both = h.lit !== null && h.dark !== null, [a, b] = both ? [TOP, LOW] : h.lit !== null ? FEW : [1 - FEW[1], 1 - FEW[0]], left = `polygon(0 0,${100 * a}% 0,${100 * b}% 100%,0 100%)`, right = `polygon(${100 * a}% 0,100% 0,100% 100%,${100 * b}% 100%)`, img = (src, clip) => el('img', { src, alt: '', loading: 'lazy', class: 'u-half', style: `clip-path:${clip}` })
  const box = el('div', { class: 'u-halves', role: 'img', 'aria-label': [title, both ? '' : h.lit !== null ? JOURNAL.noDark : JOURNAL.noLamp].filter(Boolean).join('. ') }, h.lit ? img(h.lit, left) : '', h.dark ? img(h.dark, right) : ''), over = el('i', { class: 'u-slash' }); over.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${100 * a} -2 L${100 * b} 102" stroke="#000" stroke-width="9"/><path d="M${100 * a} -2 L${100 * b} 102" stroke="#f1f4f3" stroke-width="1" transform="translate(-.55 0)"/><path d="M${100 * a} -2 L${100 * b} 102" stroke="#f1f4f3" stroke-width="1" transform="translate(.55 0)"/></svg>`; box.append(over)
  if (!both) { const s = el('i', { class: `u-missing ${h.lit !== null ? 'u-right_' : 'u-left_'}` }); s.innerHTML = `<svg viewBox="0 0 18 18" aria-hidden="true">${LAMP[h.lit !== null ? 'dark' : 'lit']}</svg>`; box.append(s) } return box
}
// #endregion

// #region view
// The page in the window. All sizes hang on its width, so on a phone it looks the same, only smaller.
export function pageView(page, { save = null } = {}) {
  const sheet = el('div', { class: 'u-sheet' }, ...page.panels.map(({ entry: q, at: [x, y, w, h] }) => {
    const small = w * h < 7.2, { low, high, missing } = told(q), act = q.act ? el('button', { type: 'button', class: 'u-act', onclick: q.act[1] }, q.act[0]) : ''
    return el('figure', { class: `u-panel${small ? ' small' : ''}`, tabindex: '0', style: `left:${100 * x / 6}%;top:${100 * y / TALL}%;width:${100 * w / 6}%;height:${100 * h / TALL}%` }, el('div', {}, q.src || q.other?.src ? q.film ? film(q.src) : halves(q) ? split(halves(q), q.title) : el('img', { src: q.src, alt: '', loading: 'lazy' }) : el('i', { class: 'u-sketch' }, shapeOf(q.sign, {}, true)), high ? el('figcaption', { class: 'u-dark' }, el('span', {}, high)) : '', el('figcaption', {}, el('b', {}, q.title), low ? el('span', {}, low) : '', missing ? el('em', {}, missing) : '', q.where ? el('small', {}, q.where) : '', act)))
  })), said = el('span', { role: 'status' }); return el('section', { class: 'u-page' }, sheet, el('footer', {}, el('i', {}, String(page.n).padStart(2, '0')), said, save ? el('button', { type: 'button', class: 'x-link', onclick: () => save(page, words => { said.textContent = words }) }, 'Save this page') : ''))
}
const film = src => { const v = el('video', { src, muted: '', loop: '', playsinline: '', autoplay: '' }); v.muted = true; return v }
// #endregion

// #region picture
const load = src => new Promise(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src })
const lines = (g, text, wide, most) => { const out = []; let row = ''; for (const w of text.split(/\s+/)) { const more = row ? `${row} ${w}` : w; if (g.measureText(more).width > wide && row) { out.push(row); row = w } else row = more } if (row) out.push(row); if (out.length > most) { out.length = most; out[most - 1] = out[most - 1].replace(/[\s,.;:]*\S*$/, ' …') } return out }
// The same page as a picture of so many pixels: black paper, white lines, and in the corner of each panel its words.
export async function pagePicture(page, { width = 1500, title = 'UNDERSTOREY', floor = '' } = {}) {
  await document.fonts?.ready; const m = Math.round(width * .034), gap = Math.round(width * .0085), W = width - 2 * m, H = Math.round(W * TALL / 6), c = el('canvas', { width, height: H + 2 * m + Math.round(width * .026) }), g = c.getContext('2d'), rng = random(`page ${page.n}`), line = pen(g, rng), u = width / 1000; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height)
  for (const { entry: q, at: [px, py, pw, ph] } of page.panels) {
    const x = m + px / 6 * W + (px ? gap / 2 : 0), y = m + py / TALL * H + (py ? gap / 2 : 0), w = pw / 6 * W - (px ? gap / 2 : 0) - (px + pw < 5.99 ? gap / 2 : 0), h = ph / TALL * H - (py ? gap / 2 : 0) - (py + ph < TALL - .01 ? gap / 2 : 0); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#050607'; g.fillRect(x, y, w, h)
    const two = halves(q), both = two?.lit && two?.dark, put = img => { const k = Math.max(w / img.width, h / img.height); g.imageSmoothingQuality = 'high'; g.drawImage(img, x + (w - img.width * k) / 2, y + (h - img.height * k) / 2, img.width * k, img.height * k) }, img = q.src && !q.film ? await load(both ? two.lit : q.src) : null; if (img) {
      put(img); const night = both ? await load(two.dark) : null; if (night) { g.save(); g.beginPath(); g.moveTo(x + TOP * w, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h); g.lineTo(x + LOW * w, y + h); g.clip(); put(night); g.restore(); for (const [d, wide, color] of [[0, 9 * u, '#000'], [-4.500 * u, 1.500 * u, '#f1f4f3'], [4.500 * u, 1.500 * u, '#f1f4f3']]) { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); g.moveTo(x + TOP * w + d, y - 2); g.lineTo(x + LOW * w + d, y + h + 2); g.stroke() } }
    } else { for (let v = x - h; v < x + w; v += 9 * u) line(v, y + h, v + h * .4, y, 1, '#2a2f30'); if (q.sign) { const s = Math.min(w, h) * .62 / 48; g.save(); g.translate(x + w / 2 - 24 * s, y + h * .46 - 24 * s); g.scale(s, s); g.fillStyle = '#dfe5e4'; g.fill(new Path2D(q.sign), 'evenodd'); g.restore() } }
    const small = pw * ph < 7.2, size = (small ? 15 : 19) * u, pad = 8 * u, { low, high: above } = told(q), wide = Math.min(w - 2 * pad, (small ? 300 : 400) * u), F = (heavy, k = 1) => { g.font = `${heavy} ${size * k}px Narrow, sans-serif` }
    // A box with words in a corner of the panel: the title and the words by lamp below on the left, the words in the dark above on the right.
    const box = (name, words, right, most_) => {
      F(700); const head = name ? lines(g, name.toUpperCase(), most_, 2) : []; let most = Math.max(0, ...head.map(t => g.measureText(t).width)); F(400, .86); const body = words ? lines(g, words, most_, small ? 3 : 5) : [], tall = head.length * size * 1.12 + body.length * size * 1.08 + 2 * pad; most = Math.max(most, ...body.map(t => g.measureText(t).width)) + 2 * pad
      const bx = right ? x + w - most : x, by = right ? y : y + h - tall; g.fillStyle = '#000'; g.fillRect(bx, by, most, tall); g.strokeStyle = '#f1f4f3'; g.lineWidth = 1.4 * u; g.strokeRect(bx, by, most, tall); g.fillStyle = '#f1f4f3'; g.textBaseline = 'top'; let t = by + pad * .8; F(700); for (const r of head) { g.fillText(r, bx + pad, t); t += size * 1.12 } F(400, .86); for (const r of body) { g.fillText(r, bx + pad, t); t += size * 1.08 }
    }
    if (above && !small) box('', above, true, Math.min(.52 * w, 340 * u)); box(q.title, low, false, wide); g.restore(); g.strokeStyle = '#f1f4f3'; g.lineWidth = 2 * u; g.strokeRect(x, y, w, h)
  }
  g.fillStyle = '#f1f4f3'; g.textBaseline = 'alphabetic'; g.font = `400 ${19 * u}px Stencil, Impact, sans-serif`; g.fillText(title, m, c.height - m * .62); g.textAlign = 'right'; g.fillText([floor, String(page.n).padStart(2, '0')].filter(Boolean).join('   '), width - m, c.height - m * .62); return c
}
// #endregion
