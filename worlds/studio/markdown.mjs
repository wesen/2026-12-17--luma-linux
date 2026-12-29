// Turns the papers of the studio (briefs, notes, reports, books) into HTML. It knows what these papers use, and nothing else. All text is escaped, because some of it is written by agents.
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const slug = h => h.toLowerCase().replace(/[^\w\- ]/g, '').replace(/ /g, '-')
/** link: {picture(url), page(url)} give the address of a picture and of another paper. */
function line(s, link) {
  const kept = [], keep = h => `\u0000${kept.push(h) - 1}\u0000`, put = t => t.replace(/\u0000(\d+)\u0000/g, (_, i) => put(kept[i])), strong = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^\w*])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<i>$2</i>').replace(/&lt;br ?\/?&gt;/g, '<br>')
  s = s.replace(/\u0000/g, '').replace(/`([^`]+)`/g, (_, c) => keep(`<code>${esc(c)}</code>`)).replace(/!\[([^\]]*)\]\(([^)]+?)(?:\s+"[^"]*")?\)/g, (_, a, u) => keep(`<img src="${esc(link.picture(u))}" alt="${esc(a)}" loading="lazy">`)).replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, a, u) => keep(`<a href="${esc(link.page(u))}">${strong(a)}</a>`))
  return put(strong(s))
}
const ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/, STARTS = l => /^(```|#{1,6} |>|\|)/.test(l) || /^(-{3,}|\*{3,})\s*$/.test(l) || ITEM.test(l)
export function html(md, link) {
  const L = md.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/<!--[\s\S]*?-->/g, '').replace(/\r/g, '').split('\n'), out = []; let i = 0, m
  while (i < L.length) {
    const l = L[i]
    if (!l.trim()) { i++; continue }
    if (l.startsWith('```')) { const b = []; i++; while (i < L.length && !L[i].startsWith('```')) b.push(L[i++]); i++; out.push(`<pre>${esc(b.join('\n'))}</pre>`); continue }
    if (m = l.match(/^(#{1,6})\s+(.*)$/)) { out.push(`<h${m[1].length} id="${slug(m[2])}">${line(m[2], link)}</h${m[1].length}>`); i++; continue }
    if (/^(-{3,}|\*{3,})\s*$/.test(l)) { out.push('<hr>'); i++; continue }
    if (l.startsWith('>')) { const b = []; while (i < L.length && L[i].startsWith('>')) b.push(L[i++].replace(/^> ?/, '').replace(/^\[!\w+\][+-]?\s*/, '')); out.push(`<blockquote>${html(b.join('\n'), link)}</blockquote>`); continue }
    if (l.startsWith('|') && /^\|[\s:|-]+\|\s*$/.test(L[i + 1] ?? '')) {
      const cells = r => r.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => line(c.trim().replace(/\\\|/g, '|'), link)), head = cells(l), rows = []; i += 2; while (i < L.length && L[i].startsWith('|')) rows.push(cells(L[i++]))
      out.push(`<div class="wide"><table>${head.some(Boolean) ? `<tr>${head.map(c => `<th>${c}</th>`).join('')}</tr>` : ''}${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`); continue
    }
    if (m = l.match(ITEM)) {
      const base = m[1].length, tag = /\d/.test(m[2]) ? 'ol' : 'ul', from = parseInt(m[2]) || 1, items = []
      while (i < L.length) {
        const n = L[i].match(ITEM), deep = L[i].match(/^\s*/)[0].length
        if (n && deep <= base + 1) { if (/\d/.test(n[2]) !== (tag === 'ol')) break; items.push([n[3]]); i++ }
        else if (!L[i].trim()) { let j = i; while (j < L.length && !L[j].trim()) j++; if (j < L.length && (L[j].match(/^\s*/)[0].length > base + 1 || ITEM.test(L[j]))) { items.at(-1).push(''); i = j } else break }
        else if (deep > base || !STARTS(L[i])) { items.at(-1).push(L[i].slice(Math.min(deep, base + (tag === 'ol' ? 3 : 2)))); i++ }
        else break
      }
      out.push(`<${tag}${tag === 'ol' && from > 1 ? ` start="${from}"` : ''}>${items.map(b => `<li>${html(b.join('\n').trim(), link).replace(/^<p>([\s\S]*?)<\/p>$/, (all, t) => t.includes('<p>') ? all : t)}</li>`).join('')}</${tag}>`); continue
    }
    const b = [l]; i++; while (i < L.length && L[i].trim() && !STARTS(L[i])) b.push(L[i++]); out.push(`<p>${line(b.join('\n'), link)}</p>`)
  }
  return out.join('\n')
}
