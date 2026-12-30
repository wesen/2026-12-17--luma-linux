// The desk of the art director: everything that happens in the studio, in one SQLite file (../.studio/studio.db) and on one page in the browser. It only listens on this computer. From worlds/:
//   node studio/desk.mjs serve [port] [--plan <plan.md>] http://localhost:8299. --plan: the chapters of another world than the long walk
//        --guests <key>: whoever comes from outside (through ngrok http <port>) may look, but write nothing. They need the key once, in the link: https://.../?guest=<key>
//   node studio/desk.mjs import <file.json>                                personas, projects and tasks for a new studio, such as nine/studio.json. What is there already stays as it is
//   node studio/desk.mjs export <file.json>                                the personas of this studio, for another one
//   node studio/desk.mjs show <name> <picture> "what it shows, and why it was taken" --verdict "how good it is, and why" --next "what follows from it" [--about <person>] [--who "..."] [--model "..."] [--sound <file.wav> "what one hears"] ...
//   node studio/desk.mjs say <person> <round> [--note "what it shows"] [--verdict "how good it is, and why"] [--next "what follows from it"]        the art director about a round of somebody else
//   node studio/desk.mjs decide <person> taken|aside "what becomes of the work, and why"
//   node studio/desk.mjs person <id> [--title ..] [--who ..] [--why ..] [--model ..] [--thinking ..] [--chapter ..]            somebody who does not come from crew.sh, such as visitors. [--persona-id <id>[,<id>]] links it to personas
//   node studio/desk.mjs paper <person> <brief|notes|report|answer> <file.md> [title]
//   node studio/desk.mjs project add <id> "title" [--why ..] [--chapter ..]                 something larger that consists of tasks. Also: project list, project set <id> [--title --why --chapter --state open|done|dropped]
//   node studio/desk.mjs task add "title" --project <id> [--why ..] [--text ..|--file x.md] [--chapter ..] [--persona ..] [--after <number>] [--state idea|ready|works|waits|done|dropped]
//   node studio/desk.mjs task set <number> [--title --why --text|--file --state --persona --after --project --person --chapter] [--note "what has happened"]      --person: the assignment that carries it out. From then on the state follows from it. 'none' takes something away
//   node studio/desk.mjs task list [--project ..] [--state ..]             also: task show <number>, with everything that has happened to it
//   node studio/desk.mjs persona add|set <id> [--name --profession --text|--file --looks --hates --unknown --model --thinking --state active|retired]      somebody who can get many briefs. --text is the paragraph "Who you are"
//   node studio/desk.mjs persona show <id>                                 the text, ready to paste into a brief. Also: persona list
//   node studio/desk.mjs inbox [--peek]                                    what the user has added or changed in the browser since the last time. --peek leaves it unseen
//   node studio/desk.mjs ask "SELECT ..."                                  any question to the database. The tables stand below, and in desk-tasks.mjs
// A brief with the lines '<!-- task: 12 -->' and '<!-- persona: lighting-artist -->' links the assignment to both.
// Artists live in a sandbox (crew.sh) and cannot write here. So while the page is served, the desk collects what they do every few seconds: their pictures with r<round>.txt and r<round>.next.txt, their brief, the notes, their reports.
// Every picture is copied to ../.studio/gallery, so it stays when the copy of an artist is thrown away. No picture hangs on the page without a text.
import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {closeSync, constants, copyFileSync, existsSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, realpathSync, statSync, writeFileSync} from 'node:fs'
import {basename, dirname, extname, join, relative, resolve} from 'node:path'
import {html} from './markdown.mjs'
import {studio, stateOf, Wrong} from './desk-tasks.mjs'
const root = resolve(import.meta.dirname, '../..'), S = join(root, '.studio'), CREW = join(S, 'crew'), GALLERY = join(S, 'gallery'), BRIEFS = join(root, 'docs/briefs'), VAULT = process.env.VAULT ?? join(process.env.HOME, 'code/wesen/go-go-golems/go-go-parc'), BOOK = join(VAULT, 'Projects/2026/12/28/BOOK-First-Light')
mkdirSync(GALLERY, {recursive: true}); const db = new DatabaseSync(process.env.STUDIO_DB ?? join(S, 'studio.db'))
db.exec(`PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;
CREATE TABLE IF NOT EXISTS person(id TEXT PRIMARY KEY, title TEXT, who TEXT, persona TEXT, model TEXT, chapter TEXT, why TEXT, works INTEGER DEFAULT 0, seconds INTEGER DEFAULT 0, steps INTEGER DEFAULT 0, started INTEGER, ended INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS paper(person TEXT, kind TEXT, n INTEGER, title TEXT, body TEXT, pictures TEXT DEFAULT '[]', at INTEGER, PRIMARY KEY(person, kind, n));
CREATE TABLE IF NOT EXISTS round(person TEXT, key TEXT, n INTEGER, at INTEGER, note TEXT, next TEXT, said_note TEXT, said_next TEXT, about TEXT, PRIMARY KEY(person, key));
CREATE TABLE IF NOT EXISTS picture(id INTEGER PRIMARY KEY, person TEXT, key TEXT, name TEXT, sheet INTEGER, file TEXT, w INTEGER, h INTEGER, at INTEGER, UNIQUE(person, name, at));
CREATE TABLE IF NOT EXISTS sound(id INTEGER PRIMARY KEY, person TEXT, key TEXT, file TEXT, label TEXT);
CREATE TABLE IF NOT EXISTS decision(id INTEGER PRIMARY KEY, person TEXT, at INTEGER, what TEXT, text TEXT);
CREATE TABLE IF NOT EXISTS chapter(id TEXT PRIMARY KEY, n INTEGER, name TEXT, hour TEXT, meters TEXT, sentence TEXT, stays TEXT, land TEXT, state TEXT, picture TEXT);
`)
if (!db.prepare("SELECT 1 FROM pragma_table_info('round') WHERE name = 'verdict'").get()) db.exec('ALTER TABLE round ADD COLUMN verdict TEXT')
db.exec(`INSERT OR IGNORE INTO person(id, title, who, model, why) VALUES('director', 'Art director', 'art director', 'Claude Opus 5.6', 'Drafts, drawings for the briefs, comparisons and tests.');`)
/** Who is really at work. If the computer is switched off, nobody writes down that somebody has stopped. */
const busy = () => { try { return new Set([...execFileSync('pgrep', ['-af', 'crew.sh inside'], {encoding: 'utf8'}).matchAll(/crew\.sh inside (\S+) /g)].map(m => m[1])) } catch { return new Set() } }
let atWork = new Set()
const known = new Map(), sql = q => { if (!known.has(q)) known.set(q, db.prepare(q)); return known.get(q) }, run = (q, ...v) => sql(q).run(...v), all = (q, ...v) => sql(q).all(...v), one = (q, ...v) => sql(q).get(...v), desk = studio(db, {run, all, one})
run(`UPDATE person SET thinking = 'max' WHERE id = 'director' AND thinking IS NULL`)
const text = f => { try { return readFileSync(f, 'utf8') } catch { return '' } }, list = (d, how) => { try { return readdirSync(d, how) } catch { return [] } }, when = f => { try { return Math.round(statSync(f).mtimeMs) } catch { return 0 } }, isPicture = f => /\.(jpe?g|png)$/i.test(f)

/** How large a JPEG or a PNG is. It stands in its first lines. */
function sizeOf(file) {
  const f = openSync(file), b = Buffer.alloc(65536); readSync(f, b, 0, b.length, 0); closeSync(f); if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)]
  for (let i = 2; i < b.length - 9;) { if (b[i] !== 0xff) { i++; continue } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2) }
  return [16, 10]
}
/** Copies a picture into the gallery and gives its new place. at: when it was made. */
function keep(file, person, name = basename(file)) { const at = when(file), to = join(GALLERY, person, `${at}-${name.replaceAll('/', '__')}`); if (!existsSync(to)) { mkdirSync(dirname(to), {recursive: true}); copyFileSync(file, to, constants.COPYFILE_FICLONE) } const [w, h] = sizeOf(to); return {file: relative(S, to), w, h, at} }
const putPicture = (person, key, name, sheet, file) => { if (one('SELECT 1 FROM picture WHERE person = ? AND name = ? AND at = ?', person, name, when(file))) return; const p = keep(file, person, name); run('INSERT OR IGNORE INTO picture(person, key, name, sheet, file, w, h, at) VALUES(?, ?, ?, ?, ?, ?, ?, ?)', person, String(key), name, +sheet, p.file, p.w, p.h, p.at) }
const putPaper = (person, kind, n, title, body, at, folder) => {
  if (one('SELECT at FROM paper WHERE person = ? AND kind = ? AND n = ?', person, kind, n)?.at === at) return
  const drawings = list(folder ?? '').filter(isPicture).map(f => ({...keep(join(folder, f), person, `${kind}-${n}-${f}`), text: text(join(folder, f.replace(/\.\w+$/, '.txt'))).trim()}))
  run('INSERT INTO paper(person, kind, n, title, body, pictures, at) VALUES(?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET title = excluded.title, body = excluded.body, pictures = excluded.pictures, at = excluded.at', person, kind, n, title, body, JSON.stringify(drawings), at)
}

// ---------------------------------------------------------------- what the artists do
const heard = new Map()
/** How many steps somebody has made, and how hard they were told to think: what the record says, and not what somebody wanted. Their record grows while they work, so only its new end is read. */
function hear(file) {
  const h = heard.get(file) ?? {from: 0, rest: '', steps: 0, level: null}, size = statSync(file).size; heard.set(file, h); if (size <= h.from) return h
  const f = openSync(file), b = Buffer.alloc(size - h.from); readSync(f, b, 0, b.length, h.from); closeSync(f); h.from = size; const lines = (h.rest + b.toString('utf8')).split('\n'); h.rest = lines.pop()
  for (const l of lines) try { const o = JSON.parse(l), m = o.message; if (o.type === 'thinking_level_change') h.level = {at: Date.parse(o.timestamp) || 0, is: o.thinkingLevel}; if (m?.role === 'assistant' && Array.isArray(m.content)) h.steps += m.content.filter(c => c.type === 'toolCall').length } catch {}
  return h
}
function collectPerson(id) {
  const c = join(CREW, id), task = text(join(c, 'tmp/task.md')); if (!task) return
  const lines = `${text(join(c, 'tmp/about'))}\n${text(join(BRIEFS, id + '.md'))}`, about = w => lines.match(new RegExp(`^(?:<!-- )?${w}: (.+?)(?: -->)?$`, 'm'))?.[1] ?? null
  const times = text(join(c, 'tmp/times')).split(/\s+/).filter(Boolean).map(Number); if (times.length % 2 && !atWork.has(id) && Date.now() / 1000 - times.at(-1) > 20) times.push(Math.round(Math.max(times.at(-1) * 1000, ...list(join(c, 'sessions'), {recursive: true}).filter(f => f.endsWith('.jsonl')).map(f => when(join(c, 'sessions', f)))) / 1000)); let seconds = 0; for (let i = 0; i < times.length; i += 2) seconds += (times[i + 1] ?? Date.now() / 1000) - times[i]
  const [brief, rules] = task.split(/\n(?=## How we work)/), records = list(join(c, 'sessions'), {recursive: true}).filter(f => f.endsWith('.jsonl')).map(f => hear(join(c, 'sessions', f))), steps = records.reduce((s, h) => s + h.steps, 0), thinking = records.map(h => h.level).filter(Boolean).sort((a, b) => b.at - a.at)[0]?.is ?? null
  run(`INSERT INTO person(id, title, who, persona, model, chapter, why, works, seconds, steps, started, ended) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET title = excluded.title, who = excluded.who, persona = excluded.persona, model = excluded.model, chapter = excluded.chapter, why = excluded.why, works = excluded.works, seconds = excluded.seconds, steps = excluded.steps, started = excluded.started, ended = excluded.ended`,
    id, task.match(/^# (.+)$/m)?.[1] ?? id, about('who') ?? 'persona', task.match(/\*\*Who you are\.\*\*\s*(.+)/)?.[1] ?? '', about('model')?.replace(/:(off|minimal|low|medium|high|xhigh|max)$/, '') ?? 'deepseek-4.1-flash', about('chapter'), about('why'), times.length % 2, Math.round(seconds), steps, (times[0] ?? 0) * 1000, times.length % 2 ? 0 : (times.at(-1) ?? 0) * 1000)
  if (thinking) run('UPDATE person SET thinking = ? WHERE id = ? AND thinking IS NOT ?', thinking, id, thinking); desk.link(id, about('task'), about('persona'))
  putPaper(id, 'brief', 1, 'Brief', brief, when(join(c, 'tmp/task.md')), join(c, 'tmp/brief')); if (rules) putPaper(id, 'rules', 1, 'Rules of the studio', rules, when(join(c, 'tmp/task.md')))
  for (const f of list(join(c, 'persona')).filter(f => f.endsWith('.md'))) { const [, kind, n] = f.match(/^(notes|report)(?:-(\d+))?\.md$/) ?? []; if (kind) putPaper(id, kind, +(n ?? 1), kind === 'notes' ? `Directions ${+n - 1}` : n ? `Report ${n}` : 'Report', text(join(c, 'persona', f)), when(join(c, 'persona', f)), join(c, 'persona', `${kind}-${n}`)) }
  // Everybody sorts their pictures in their own way: r3-190.jpg and sheet-r3.jpg, or round3/190.jpg and round3/sheet.png. What has no number belongs together if it was made at the same time.
  const dir = join(c, 'persona/pictures'), rounds = new Map(), now = Date.now(); let loose = null
  for (const {f, at} of list(dir, {recursive: true}).filter(isPicture).map(f => ({f, at: when(join(dir, f))})).filter(p => now - p.at > 1500).sort((a, b) => a.at - b.at)) {
    const n = f.match(/(?:^|\/|-)r(?:ound)?-?(\d+)(?=[-_.\/])/i)?.[1]; if (!n && (!loose || at - loose.last > 90000)) loose = {key: `loose-${at}`, last: at}; if (!n) loose.last = at
    const key = n ?? loose.key; rounds.set(key, {n: n ? +n : null, at: Math.max(at, rounds.get(key)?.at ?? 0)}); putPicture(id, key, f, /(^|\/)sheet/i.test(f), join(dir, f))
  }
  for (const [key, {n, at}] of rounds) run('INSERT INTO round(person, key, n, at, note, next) VALUES(?, ?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET at = excluded.at, note = excluded.note, next = excluded.next', id, key, n, at, text(join(dir, `r${key}.txt`)).trim() || null, text(join(dir, `r${key}.next.txt`)).trim() || null)
}
let plan = 0, PLAN = join(root, 'docs/world-plan.md'), lead = '', name = ''; const ours = () => PLAN === join(root, 'docs/world-plan.md')
/** The chapters of the world, from docs/world-plan.md or from the plan of another world: one line in the table and one part "### 1. Name" for each. A line <!-- lead: ... --> stands on top of the page, and <!-- name: ... --> tells this studio from another one. */
function collectWorld() {
  const f = PLAN, at = when(f); if (at === plan) return; plan = at; const t = text(f), base = relative(root, dirname(f)); lead = t.match(/^<!-- lead: (.+) -->$/m)?.[1] ?? ''; name = t.match(/^<!-- name: (.+) -->$/m)?.[1] ?? ''; run('DELETE FROM chapter')
  for (const [, n, name, meters, hour, state] of t.matchAll(/^\| (\d+) \| \[(.+?)\]\(.*?\) \| (.+?) \| (.+?) \| (.+?) \|$/gm)) {
    const part = t.split(new RegExp(`^### ${n}\\. .*$`, 'm'))[1]?.split(/^##/m)[0] ?? '', picture = part.match(/!\[.*?\]\((.+?)\)/)?.[1] ?? '', get = r => part.match(r)?.[1]?.trim() ?? ''
    run('INSERT OR REPLACE INTO chapter(id, n, name, hour, meters, sentence, stays, land, state, picture) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', basename(picture, '.jpg') || String(n), +n, name, hour, meters, get(/^> (.+)$/m), get(/\*\*What stays with you:\*\* (.+)/), get(/\*\*Land and light\.\*\* (.+)/), state, join(base, picture))
  }
}
const collect = () => { atWork = busy(); for (const id of list(CREW)) try { collectPerson(id) } catch (e) { console.log(`${id}: ${e.message}`) } try { collectWorld(); desk.follow() } catch (e) { console.log(e.message) } }

// ---------------------------------------------------------------- what the page asks for
const places = names => { const at = [...new Set(names.map(f => f.replace(/^.*\//, '').replace(/^r\d+-/, '').match(/^(\d+)/)?.[1]).filter(Boolean))].map(Number).sort((a, b) => a - b); return at.length > 1 ? `the places at ${at.slice(0, -1).join(', ')} and ${at.at(-1)} meters along the way` : at.length ? `the place at ${at[0]} meters along the way` : 'work in progress' }
/** Who has said what about a round: the artist, the art director, or nobody. */
const words = (r, then, mine) => { const mark = r.person === 'director' ? 'director' : 'artist', both = (a, b) => [a && {by: mark, text: a}, b && {by: 'director', text: b}].filter(Boolean), told = both(r.note, r.said_note), next = both(r.next, r.said_next)
  return {told: told.length ? told : [{by: 'nobody', text: `This shows ${places(mine.map(q => q.name))}.`}], next: next.length ? next : then ? [{by: 'later', text: then}] : []} }
function state() {
  const people = all('SELECT id, title, who, persona, model, chapter, why, works, seconds, steps, started, ended, persona_id, thinking FROM person'), decisions = new Map(all('SELECT person, at, what, text FROM decision ORDER BY at').map(d => [d.person, d])), papers = Map.groupBy(all('SELECT person, kind, n, title, at FROM paper ORDER BY at'), p => p.person), titles = new Map()
  for (const p of people) { const d = decisions.get(p.id); p.decision = d ?? null; p.papers = (papers.get(p.id) ?? []).map(({kind, n, title, at}) => ({kind, n, title, at})); p.state = stateOf(p, d); p.personas = desk.personas(p); titles.set(p.title, (titles.get(p.title) ?? 0) + 1) }
  for (const p of people) if (titles.get(p.title) > 1) p.title += ` (${p.id})`
  const pictures = Map.groupBy(all('SELECT id, person, key, name, sheet, w, h, max(at) at FROM picture GROUP BY person, name'), p => p.person + '\n' + p.key), byId = new Map(people.map(p => [p.id, p])), rounds = all('SELECT * FROM round ORDER BY at DESC'), noteOf = new Map(rounds.map(r => [r.person + '\n' + r.key, r.note ?? r.said_note])), own = new Map(rounds.map(r => [r.person + '\n' + r.key, r.note])), sounds = Map.groupBy(all('SELECT id, person, key, label FROM sound ORDER BY id'), s => s.person + '\n' + s.key), items = []
  for (const r of rounds) {
    const p = byId.get(r.person), mine = (pictures.get(r.person + '\n' + r.key) ?? []).sort((a, b) => a.name.localeCompare(b.name, 'en', {numeric: true})), sheets = mine.filter(q => q.sheet), shown = sheets.length ? [sheets.sort((a, b) => b.at - a.at)[0]] : mine.slice(0, 9); if (!p || !shown.length) continue
    const then = r.n ? noteOf.get(r.person + '\n' + (r.n + 1)) : null; p.round = Math.max(p.round ?? 0, r.n ?? 0)
    items.push({id: `${r.person}/${r.key}`, who: r.person, round: r.n, at: r.at, about: r.about, own: !!r.note, what: (r.note ?? r.said_note ?? `This shows ${places(mine.map(q => q.name))}.`) + (sheets.length && r.n > 1 && r.person !== 'director' ? ' The round before is always above the new one.' : ''), follows: r.said_next ?? r.next ?? (then ? `Then this was changed: ${then}` : ''), ...words(r, r.n ? own.get(r.person + '\n' + (r.n + 1)) : null, mine), above: !!(sheets.length && r.n > 1 && r.person !== 'director'), verdict: r.verdict ?? '', images: shown.map(q => ({url: `/picture/${q.id}`, w: q.w, h: q.h})), sounds: (sounds.get(r.person + '\n' + r.key) ?? []).map(s => ({url: `/sound/${s.id}`, label: s.label}))})
  }
  return {people, items, ...desk.state(t => html(t, links(root))), chapters: all('SELECT * FROM chapter ORDER BY n'), lead, name, composed: !ours() ? null : list(join(root, 'worlds/luma/places')).filter(f => f.endsWith('.js') && /^  land: \{/m.test(text(join(root, 'worlds/luma/places', f)))).map(f => basename(f, '.js'))}
}
const PAPERS = [['docs/ninety-nine-guidebook.md', 'The art guidebook of Ninety-Nine', 'Twenty-six rules for the horror world, each with a picture, a reason, a way to do it and a way to check it.'], ['docs/handoff-ninety-nine.md', 'Handoff: Ninety-Nine', 'The horror world, for the agent who takes it over: how it has to look, what is there, and how to begin.'], ['worlds/nine/VALLEY.md', 'How to build in the valley', 'For whoever changes something in the finished valley: how to look at it, which rules one breaks without noticing, and what to run before one says done.'], ['worlds/nine/README.md', 'How to draw in Ninety-Nine', 'What every ink artist reads first: the laws, and all the words.'], ['worlds/nine/game/NINE.md', 'The first brief of Ninety-Nine', 'What the makers of the first night were told.'], ['docs/world-plan.md', 'The plan of the world', 'What each of the twelve chapters is about, and what one should remember of it.'], ['docs/art-directors-guidebook.md', 'The guidebook for artists', 'Every artist gets it. Rules, recipes, tools, and what others have learned.'], ['docs/art-director-playbook.md', 'The playbook for the director', 'How to give tasks to persona agents, how to judge their work, and what our experiments have shown.'], ['worlds/luma/places/README.md', 'All words on one page', 'What an artist can write about a place, with values that work.'], ...list(BOOK).filter(f => f.endsWith('.md')).sort().map(f => [join(BOOK, f), basename(f, '.md'), 'The long story, in the vault.']), ['docs/briefs/visitor.md', 'The questions for visitors', 'They look at pictures without any explanation, and say what they see.']]
const OPEN = [join(root, 'docs'), join(root, 'worlds/luma/places'), join(root, 'worlds/nine'), GALLERY, BOOK].filter(existsSync)
/** A file that may be shown: a paper or a picture in one of the open folders. */
function openFile(p, guest = false) { const f = resolve(root, p); if (!existsSync(f)) return null; if (guest && (realpathSync(f).startsWith(VAULT) || !isPicture(f) && !PAPERS.some(p => resolve(root, p[0]) === f))) return null; const r = realpathSync(f); return OPEN.some(o => r.startsWith(realpathSync(o) + '/')) && /\.(md|txt|jpe?g|png)$/i.test(r) ? r : null }
const short = f => f.startsWith(root + '/') ? relative(root, f) : f          // no page has to know where on this computer something lies
const links = dir => ({picture: u => /^https?:/.test(u) ? u : `/file?p=${encodeURIComponent(short(resolve(dir, decodeURI(u))))}`, page: u => { if (/^https?:/.test(u)) return u; if (u.startsWith('#')) return u; const [f, part] = u.split('#'), to = resolve(dir, decodeURI(f)); return to.endsWith('.md') && openFile(to) ? `#/paper/${encodeURIComponent(short(to))}${part ? '/' + part : ''}` : '#/papers' }})
function paper(q, guest) {
  const f = q.get('file'); if (f) { const r = openFile(f, guest); return r && {title: PAPERS.find(p => resolve(root, p[0]) === r)?.[1] ?? basename(r, '.md'), html: html(text(r), links(dirname(r))), at: when(r)} }
  const p = one('SELECT * FROM paper WHERE person = ? AND kind = ? AND n = ?', q.get('who'), q.get('kind'), +(q.get('n') ?? 1)); if (!p) return null
  // A message from the art director, which the artist has answered in the meantime (round.sh --heard writes below it)
  const home = join(CREW, basename(p.person), 'persona'), answered = p.kind === 'notes' && list(home).filter(f => /^message-\d+\.md$/.test(f)).map(f => text(join(home, f))).find(s => s.includes('**The answer, at') && s.startsWith(p.body.trim()))
  return {title: p.title, at: p.at, html: html(answered || p.body, links(root)), pictures: JSON.parse(p.pictures).map(d => ({url: `/file?p=${encodeURIComponent(join('.studio', d.file))}`, w: d.w, h: d.h, text: d.text}))}
}
function changes(id) { const c = join(CREW, basename(id)); if (!existsSync(join(c, '.git'))) return ''; const git = (...a) => execFileSync('git', ['-C', c, ...a], {encoding: 'utf8', maxBuffer: 2e7}); return git('diff', 'HEAD', '--', 'worlds', 'docs') + git('ls-files', '--others', '--exclude-standard', '--', 'worlds', 'docs').split('\n').filter(Boolean).map(f => `\nnew file: ${f}\n`).join('') }
/** Only the page itself may write: from this computer, from its own address, and as JSON, which no other page can send without being asked first. */
function write(q, path, json) {
  if (q.headers.origin !== `http://${q.headers.host}`) return json({error: 'Only the page of the desk itself may write.'}, 403); if (!/^application\/json\b/.test(q.headers['content-type'] ?? '')) return json({error: 'This has to be application/json.'}, 415)
  const kind = path.slice(1), parts = []; let size = 0; if (!['project', 'task', 'persona'].includes(kind)) return json({error: 'There is nothing to write here.'}, 404)
  q.on('data', d => { size += d.length; if (size <= 1e6) parts.push(d) }).on('end', () => {
    try {
      if (size > 1e6) throw new Wrong('This text is too long.'); let given; try { given = JSON.parse(Buffer.concat(parts)) } catch {} if (!given || typeof given !== 'object' || Array.isArray(given)) throw new Wrong('This is no JSON object.')
      const {id = null, move, ...rest} = given; if (id !== null && !['string', 'number'].includes(typeof id)) throw new Wrong('The id is wrong.'); json({id: move ? desk.move(kind, id, move, 'user') : desk.put(kind, id, rest, 'user')})
    } catch (e) { json({error: e.message}, e instanceof Wrong ? 400 : 500) }
  })
}
function serve(port, key = null) {
  collect(); setInterval(collect, 3000)
  createServer((q, r) => {
    const send = (code, type, body, more = {}) => { r.writeHead(code, {'content-type': type, 'cache-control': 'no-store', ...more}); r.end(body) }, json = (o, code = 200) => o ? (guest ? light(o, code) : send(code, 'application/json', JSON.stringify(o))) : send(404, 'application/json', '{}')
    // For guests: packed, without a path of this computer, and only if more has changed than somebody's minutes. A tunnel counts every byte.
    const light = (o, code) => { const tag = `"${createHash('sha1').update(JSON.stringify(o, (k, v) => k === 'steps' || k === 'seconds' ? undefined : v)).digest('hex')}"`; if (q.headers['if-none-match']?.includes(tag)) { r.writeHead(304, {etag: tag}); return r.end() } const zip = /\bgzip\b/.test(q.headers['accept-encoding'] ?? ''), body = JSON.stringify(o).replaceAll(process.env.HOME, '~'); send(code, 'application/json', zip ? gzipSync(body) : body, {'cache-control': 'private, no-cache', etag: tag, vary: 'accept-encoding, cookie', ...(zip ? {'content-encoding': 'gzip'} : {})}) }
    let guest = true
    try {
      const u = new URL(q.url, 'http://localhost'), type = f => extname(f).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg'; guest = !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(q.headers.host ?? '') || ['x-forwarded-for', 'x-forwarded-host', 'forwarded'].some(h => q.headers[h] !== undefined)
      // Whoever comes from outside is a guest. What is written on this page is an order to the art director, so guests only look.
      if (guest) {
        if (!key) return send(403, 'text/plain', 'only from this computer'); const given = u.searchParams.get('guest'); if ((given ?? q.headers.cookie?.match(/(?:^|; *)guest=([\w-]+)/)?.[1]) !== key) return send(403, 'text/plain', 'This page needs the whole link that you were given.')
        if (q.method !== 'GET') return json({error: 'Guests can look at everything, but change nothing.'}, 403); if (given) return send(302, 'text/plain', '', {location: '/', 'set-cookie': `guest=${key}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800`}); if (u.pathname === '/changes') return json({text: ''})
      }
      if (q.method === 'POST') return write(q, u.pathname, json)
      if (u.pathname === '/') return send(200, 'text/html; charset=utf-8', readFileSync(join(import.meta.dirname, 'desk.html')))
      if (u.pathname === '/state') return json({...state(), guest, papers: PAPERS.filter(p => openFile(p[0], guest)).map(([file, title, about]) => ({file: short(resolve(root, file)), title, about, at: when(resolve(root, file))}))})
      if (u.pathname === '/paper') return json(paper(u.searchParams, guest))
      if (u.pathname === '/changes') return json({text: changes(u.searchParams.get('who') ?? '')})
      if (u.pathname.startsWith('/picture/')) { const p = one('SELECT file FROM picture WHERE id = ?', +u.pathname.slice(9)); return p ? send(200, type(p.file), readFileSync(join(S, p.file)), {'cache-control': 'max-age=604800'}) : send(404, 'text/plain', '') }
      if (u.pathname.startsWith('/sound/')) { const s = one('SELECT file FROM sound WHERE id = ?', +u.pathname.slice(7)); if (!s) return send(404, 'text/plain', ''); const b = readFileSync(join(S, s.file)), m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range ?? ''), from = m ? +m[1] : 0, to = m && m[2] ? Math.min(+m[2], b.length - 1) : b.length - 1; return send(m ? 206 : 200, 'audio/mpeg', b.subarray(from, to + 1), {'accept-ranges': 'bytes', ...(m ? {'content-range': `bytes ${from}-${to}/${b.length}`} : {})}) }
      if (u.pathname === '/file') { const f = openFile(u.searchParams.get('p') ?? '', guest); return f && isPicture(f) ? send(200, type(f), readFileSync(f)) : send(404, 'text/plain', '') }
      send(404, 'text/plain', '')
    } catch (e) { console.log(e.message); send(500, 'text/plain', 'Something went wrong.') }
  }).listen(port, '127.0.0.1', () => console.log(`The desk stands at http://localhost:${port}`))
}

// ---------------------------------------------------------------- what the art director says
const [what, ...rest] = process.argv.slice(2), args = [], opt = {}, heard_ = []; for (let i = 0; i < rest.length; i++) rest[i] === '--peek' ? opt.peek = true : rest[i] === '--sound' ? heard_.push([rest[++i], rest[++i]]) : rest[i].startsWith('--') ? opt[rest[i].slice(2)] = rest[++i] : args.push(rest[i])
const sentence = (s, n, ask) => { if ((s ?? '').trim().split(/\s+/).filter(Boolean).length < n) { console.error(ask); process.exit(1) } return s.trim() }, person = id => { if (!one('SELECT 1 FROM person WHERE id = ?', id)) { console.error(`There is nobody called '${id}'. There are: ${all('SELECT id FROM person').map(p => p.id).join(', ')}`); process.exit(1) } return id }
const usage = () => { console.log(text(import.meta.filename).split(/\n(?!\/\/)/)[0].split('\n').map(l => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(1) }
try { if (what === 'serve') { if (opt.plan) { PLAN = resolve(opt.plan); if (!existsSync(PLAN)) usage() } serve(+(args[0] ?? 8299), /^[\w-]{12,}$/.test(opt.guests ?? '') ? opt.guests : opt.guests === undefined ? null : usage()) }
else if (what === 'show') {
  const [name, file, shows] = args, follows = opt.next; if (!existsSync(file ?? '')) usage()
  sentence(shows, 15, 'Write a little paragraph: what does this picture show, in which context was it taken, and what is it for?'); sentence(opt.verdict, 5, 'And what is your verdict? Say how good it is, and why: --verdict "..."'); sentence(follows, 5, 'And what follows from it? Say what will be done because of it: --next "..."'); if (opt.about) person(opt.about)
  const by = opt.who ? `Made by ${opt.who}${opt.model ? `, ${opt.model}` : ''}. ` : ''; run('DELETE FROM picture WHERE person = ? AND key = ?', 'director', name); putPicture('director', name, `${name}${extname(file)}`, 0, file)
  run('INSERT INTO round(person, key, at, note, verdict, next, about) VALUES(?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET at = excluded.at, note = excluded.note, verdict = excluded.verdict, next = excluded.next, about = excluded.about', 'director', name, when(file), by + shows.trim(), opt.verdict.trim(), follows.trim(), opt.about ?? null)
  // Sounds below a picture: everybody who has ears can judge them there
  for (const [f, label] of heard_) { if (!existsSync(f ?? '')) usage(); sentence(label, 3, 'Say in a few words what one hears.') } run('DELETE FROM sound WHERE person = ? AND key = ?', 'director', name)
  for (const [k, [f, label]] of heard_.entries()) { const to = join(GALLERY, 'director', `${Date.now()}-${name}-${k}.mp3`); mkdirSync(dirname(to), {recursive: true}); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', f, '-b:a', '160k', to]); run('INSERT INTO sound(person, key, file, label) VALUES(?, ?, ?, ?)', 'director', name, relative(S, to), label.trim()) }
  console.log(`'${name}' hangs on the wall${heard_.length ? `, with ${heard_.length} sounds` : ''}`)
} else if (what === 'say') {
  const [id, key] = args; person(id); if (!one('SELECT 1 FROM round WHERE person = ? AND key = ?', id, key ?? '')) { console.error(`'${id}' has no round '${key}'. There are: ${all('SELECT key FROM round WHERE person = ? ORDER BY at', id).map(r => r.key).join(', ')}`); process.exit(1) }
  if (opt.verdict) run('UPDATE round SET verdict = ? WHERE person = ? AND key = ?', sentence(opt.verdict, 5, 'Say it in a whole sentence.'), id, key)
  if (opt.note) run('UPDATE round SET said_note = ? WHERE person = ? AND key = ?', sentence(opt.note, 8, 'Say it in a whole sentence.'), id, key); if (opt.next) run('UPDATE round SET said_next = ? WHERE person = ? AND key = ?', sentence(opt.next, 8, 'Say it in a whole sentence.'), id, key); console.log('written down')
} else if (what === 'decide') { const [id, d, why] = args; person(id); if (!['taken', 'aside'].includes(d)) usage(); run('INSERT INTO decision(person, at, what, text) VALUES(?, ?, ?, ?)', id, +(opt.at ?? Date.now()), d, sentence(why, 8, 'Say what becomes of the work, and why.')); desk.follow(); console.log('decided') }
else if (what === 'person') { const [id] = args; if (!id) usage(); run('INSERT OR IGNORE INTO person(id, title, ended) VALUES(?, ?, ?)', id, id, Date.now()); for (const k of ['title', 'who', 'why', 'model', 'chapter', 'persona', 'seconds', 'thinking']) if (opt[k] !== undefined) db.prepare(`UPDATE person SET ${k} = ? WHERE id = ?`).run(opt[k], id); if (opt['persona-id'] !== undefined) desk.setPersonas(id, opt['persona-id']); console.log(id) }
else if (what === 'paper') { const [id, kind, file, title] = args; person(id); if (!existsSync(file ?? '')) usage(); const n = one('SELECT n FROM paper WHERE person = ? AND kind = ? AND title = ?', id, kind, title ?? '')?.n ?? (one('SELECT max(n) m FROM paper WHERE person = ? AND kind = ?', id, kind).m ?? 0) + 1; putPaper(id, kind, n, title ?? kind, text(file), when(file)); console.log(`${kind} ${n}`) }
else if (what === 'import') { if (!existsSync(args[0] ?? '')) usage(); const {personas = [], projects = [], tasks = []} = JSON.parse(text(args[0])), n = {personas: 0, projects: 0, tasks: 0}, there = (table, id) => one(`SELECT 1 FROM ${table} WHERE id = ?`, id)
  for (const {id, ...q} of personas) if (!there('persona', id)) { desk.put('persona', id, q, 'art director', {add: true}); n.personas++ } for (const {id, ...q} of projects) if (!there('project', id)) { desk.put('project', id, q, 'art director', {add: true}); n.projects++ }
  for (const q of tasks) if (!one('SELECT 1 FROM task WHERE title = ?', q.title)) { desk.put('task', null, q, 'art director'); n.tasks++ } console.log(`${n.personas} personas, ${n.projects} projects and ${n.tasks} tasks are new`) }
else if (what === 'export') { if (!args[0]) usage(); const personas = all(`SELECT id, name, profession, text, looks, hates, unknown FROM persona WHERE state = 'active' ORDER BY created, rowid`).map(p => Object.fromEntries(Object.entries(p).filter(([, v]) => v))); writeFileSync(args[0], JSON.stringify({personas}, null, 1) + '\n'); console.log(`${personas.length} personas are in ${args[0]}`) }
else if (what === 'ask') { for (const r of db.prepare(args[0]).all()) console.log(Object.values(r).map(v => String(v ?? '').replace(/\s+/g, ' ').slice(0, 160)).join(' | ')) }
else if (!desk.verb(what, args, opt)) usage() } catch (e) { if (!(e instanceof Wrong)) throw e; console.error(e.message); process.exit(1) }
