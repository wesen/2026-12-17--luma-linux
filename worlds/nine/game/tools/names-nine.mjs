// The names of the valley as a file to read: node tools/names-nine.mjs > /home/claude/work/nine/names.md
// They stand in site/lib/register.js and site/lib/nights.js, and there they are changed.
import { everyCalled } from '../site/lib/register.js'
import { nightOf, OLD_HOURS } from '../site/lib/nights.js'

const out = [], say = (...l) => out.push(...l), row = l => `| ${l.map(s => s ?? '').join(' | ')} |`, table = (head, rows) => say('', row(head), row(head.map(() => '---')), ...rows.map(row), '')
say('# What everything is called', '', 'Shorter since 14:50 (law 0): a name has one to three words, a page of the register at most 40, a sign one line.', '', 'Made from `site/lib/register.js` and `site/lib/nights.js` (branch `n-a`): please take the names from there, `called(key, group).name`, and do not copy them. Whoever has another key, or a thing that is missing here, tells A on the board. A name is what a visitor reads. The Japanese word is only for the page of the register, small, and only where it stands here.')
say('', '## The ten districts'); table(['key', 'name', 'below it', 'old word'], everyCalled('districts').map(e => [`\`${e.key}\``, `**${e.name}**`, e.told, e.word]))
say('## The landmarks'); table(['key', 'name', 'below it', 'old word'], everyCalled('marks').map(e => [`\`${e.key}\``, `**${e.name}**`, e.told, e.word]))
say('## The nine operations', '', 'The name is for a switch in the storeroom. The last column stands on the page of a thing that was met like this.'); table(['key', 'name', 'what it is', 'on the page'], everyCalled('wrongs').map(e => [`\`${e.key}\``, `**${e.name}**`, e.told, e.dark]))
say('## Who lives here'); table(['key', 'name', 'old word', 'what one does'], ['lives', 'birds', 'heard'].flatMap(g => everyCalled(g)).map(e => [`\`${e.key}\``, `**${e.name}**`, e.word, e.does]))
say('## The things'); table(['key', 'name', 'the sentence'], everyCalled('things').map(e => [`\`${e.key}\``, `**${e.name}**`, e.lamp]))
say('## What grows'); table(['key', 'name', 'by lamp', 'in the dark'], everyCalled('grows').map(e => [`\`${e.key}\``, `**${e.name}**`, e.told, e.dark]))
say('## The nights', '', '`nightOf(n)` gives the name, the two or three operations that go around tonight, the moon and when it rises, whether the parade is complete, whether the ox lies in the way (every seventh night), and how many are awake. All of it follows from the number. The first night has a full moon; in the nights after it one waits for it a little longer every time.')
table(['night', 'name', 'operations', 'moon', ''], [...Array.from({ length: 31 }, (_, i) => i + 1), 57, 99, 100].map(n => { const q = nightOf(n); return [n, `**${q.name}**`, q.wrongs.join(', '), q.moon.rises === null ? 'none' : `${Math.round(100 * q.moon.full)} % from ${q.moon.rises.toFixed(1)}`, [q.parade === 1 && 'the whole parade', q.ox && 'the ox', q.vigil && 'all are awake'].filter(Boolean).join(', ')] }))
say(`The hours, \`oldHour(hour)\`: ${OLD_HOURS.map(h => `${h.sign} ${h.name}`).join(', ')}.`)
console.log(out.join('\n'))
