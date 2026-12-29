// The order of ideas: no term may be used before the paragraph that defines it.
// A use may point forwards, as in "(section 1.10)". Code, headings, playground texts and the lead are not checked.
import fs from 'node:fs'
import { spellings, free } from '../src/glossary.mjs'
const terms = JSON.parse(fs.readFileSync('test/terms.json')), html = fs.readFileSync('site/index.html', 'utf8')
const from = html.indexOf('<article'), to = html.lastIndexOf('</article>'), body = html.slice(from, to)
  .replace(/<(script|style|pre|nav|header)\b[\s\S]*?<\/\1>/g, ' ').replace(/<p class="lead">[\s\S]*?<\/p>/g, ' ').replace(/<div class="how">[\s\S]*?<\/div>/g, ' ').replace(/<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>/g, m => `\n§${(m.match(/<small>([\d.]+)/) ?? [])[1] ?? ''}\n`)
const paras = []; let section = ''
for (const m of body.matchAll(/§([\d.]*)|<(p|li|td|figcaption|dd)\b[^>]*>([\s\S]*?)<\/\2>/g)) { if (m[1] !== undefined) { if (m[1]) section = m[1]; continue } paras.push({ section, html: m[3], text: m[3].replace(/<code>[\s\S]*?<\/code>/g, ' ').replace(/<[^>]+>/g, '').replace(/&\w+;/g, ' ') }) }
let bad = 0
for (const t of terms) {
  const at = paras.findIndex(p => p.html.includes(`id="${t.id}"`)), use = new RegExp(`\\b(${spellings[t.term] ?? t.term + 's?'})\\b`, 'i')
  if (at < 0) { console.log('not found', t.term); bad++; continue }
  for (let i = 0; i < at; i++) {
    const m = paras[i].text.match(use)
    if (!m || /^[^.]{0,40}\((section|chapter) [\d.]+\)/i.test(paras[i].text.slice(m.index + m[0].length))) continue
    if ((free[t.term] ?? []).some(f => paras[i].text.includes(f))) continue
    console.log(`${paras[i].section}: "${m[0]}" is used before "${t.term}" is defined (${t.section}): …${paras[i].text.slice(Math.max(0, m.index - 40), m.index + 40).trim()}…`); bad++; break
  }
}
const twice = terms.filter((t, i) => terms.findIndex(o => o.term === t.term) !== i); twice.forEach(t => { console.log('defined twice', t.term); bad++ })
console.log(bad ? `${bad} problems` : `${terms.length} terms, every one defined before it is used`); process.exitCode = bad ? 1 : 0
