// Projects, tasks and personas of the desk: what is to be done, who could do it, and what has happened to it. The page (POST) and the command line go through the same put(), so they keep the same rules.
// Every change leaves a line in the table event. What the user changes in the browser stays unseen there, until the art director asks for it with 'inbox'.
import {existsSync, readFileSync} from 'node:fs'
export const STATES = {project: ['open', 'done', 'dropped'], task: ['idea', 'ready', 'works', 'waits', 'done', 'dropped'], persona: ['active', 'retired']}
const LEVELS = ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max']
const FIELDS = {project: ['title', 'why', 'chapter', 'state'], task: ['title', 'project', 'why', 'text', 'state', 'persona', 'person', 'after', 'chapter'], persona: ['name', 'profession', 'text', 'looks', 'hates', 'unknown', 'model', 'thinking', 'state']}
const REFS = ['project', 'persona', 'person', 'chapter', 'after'], LABEL = {why: 'reason', person: 'assignment', after: 'task that has to be done first', looks: 'line about what they look for', hates: 'line about what they hate', unknown: 'line about what they do not know', thinking: 'thinking level'}
/** The state of a task follows from its assignment. */
const FOLLOWS = {works: 'works', waits: 'waits', taken: 'done', aside: 'dropped'}, HAPPENED = {works: p => `'${p}' is at work on it.`, waits: p => `'${p}' has handed in. It waits for the art director.`, done: p => `The art director has accepted the work of '${p}'.`, dropped: p => `The art director has set the work of '${p}' aside.`}
/** Something that somebody has typed wrongly. The message is for them. */
export class Wrong extends Error {}
/** p: a row of person. d: the newest decision about it. */
export const stateOf = (p, d) => p.id === 'director' ? 'director' : p.works ? 'works' : d && d.at > p.ended ? d.what : 'waits'
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).replace(/-$/, ''), short = s => s.length > 90 ? s.slice(0, 88) + '…' : s, date = t => new Date(t).toLocaleString('en-GB', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})

export function studio(db, {run, all, one}) {
  db.exec(`CREATE TABLE IF NOT EXISTS project(id TEXT PRIMARY KEY, title TEXT, why TEXT, chapter TEXT, state TEXT DEFAULT 'open', position INTEGER);
CREATE TABLE IF NOT EXISTS task(id INTEGER PRIMARY KEY AUTOINCREMENT, project TEXT, title TEXT, text TEXT, why TEXT, state TEXT DEFAULT 'idea', persona TEXT, person TEXT, chapter TEXT, after INTEGER, made_by TEXT, position INTEGER, created INTEGER, changed INTEGER);
CREATE TABLE IF NOT EXISTS persona(id TEXT PRIMARY KEY, name TEXT, profession TEXT, text TEXT, looks TEXT, hates TEXT, unknown TEXT, model TEXT, thinking TEXT, state TEXT DEFAULT 'active', created INTEGER);
CREATE TABLE IF NOT EXISTS event(id INTEGER PRIMARY KEY, at INTEGER, task INTEGER, thing TEXT, what TEXT, text TEXT, made_by TEXT, seen INTEGER DEFAULT 1);`)
  // persona_id: one persona, or several with commas between them for a group such as visitors. task_id: the task that the brief has named. It is only used once, so a task can be given to somebody else afterwards. thinking: the level that was really used.
  for (const [c, type] of [['persona_id', 'TEXT'], ['task_id', 'INTEGER'], ['thinking', 'TEXT']]) if (!db.prepare('SELECT 1 FROM pragma_table_info(\'person\') WHERE name = ?').get(c)) try { db.exec(`ALTER TABLE person ADD COLUMN ${c} ${type}`) } catch (e) { if (!/duplicate/.test(e.message)) throw e }

  const get = (table, id) => id === null || id === undefined || id === '' ? undefined : one(`SELECT * FROM ${table} WHERE id = ?`, id), ids = table => all(`SELECT id FROM ${table} ORDER BY rowid`).map(r => r.id)
  const need = (table, id) => { const r = get(table, id); if (r) return r; const have = ids(table), name = table === 'person' ? 'assignment' : table; throw new Wrong(id === undefined ? `Say which ${name}.${have.length ? ` There are: ${have.join(', ')}.` : ''}` : `There is no ${name} '${id}'. ${have.length ? `There are: ${have.join(', ')}.` : `There is no ${name} at all yet.`}`) }
  const personState = id => { const p = get('person', id); return p && stateOf(p, one('SELECT what, at FROM decision WHERE person = ? ORDER BY at DESC, id DESC LIMIT 1', id)) }, derived = person => FOLLOWS[personState(person)] ?? null
  const event = (kind, id, what, text, by) => run('INSERT INTO event(at, task, thing, what, text, made_by, seen) VALUES(?, ?, ?, ?, ?, ?, ?)', Date.now(), kind === 'task' ? id : null, `${kind} ${id}`, what, text, by, +(by !== 'user'))
  const together = f => { db.exec('BEGIN IMMEDIATE'); try { const r = f(); db.exec('COMMIT'); return r } catch (e) { db.exec('ROLLBACK'); throw e } }

  /** Looks at everything that somebody wants to write, before a single word is written. */
  function check(kind, old, given) {
    const v = {}
    for (let [k, x] of Object.entries(given)) {
      if (!FIELDS[kind].includes(k)) throw new Wrong(`A ${kind} has no '${k}'. It has: ${FIELDS[kind].join(', ')}.`)
      if (x !== null && !['string', 'number'].includes(typeof x)) throw new Wrong(`'${k}' has to be text.`)
      x = String(x ?? '').replace(/\r/g, '').trim() || null; if (REFS.includes(k) && x === 'none') x = null
      if (k === 'after' && x) { x = Number(x); if (!Number.isInteger(x)) throw new Wrong(`'after' is the number of a task, or none.`) }
      if ((old?.[k] ?? null) === x) continue
      if (['title', 'name', 'project', 'state'].includes(k) && !x) throw new Wrong(`A ${kind} needs a ${k}.`)
      if (k === 'state' && !STATES[kind].includes(x)) throw new Wrong(`A ${kind} cannot be '${x}'. It can be: ${STATES[kind].join(', ')}.`)
      if (k === 'thinking' && x === 'none') x = null; if (k === 'thinking' && x && !LEVELS.includes(x)) throw new Wrong(`Nobody can think '${x}'. Possible is: ${LEVELS.join(', ')}.`)
      if (x && REFS.includes(k)) { const r = need(k === 'after' ? 'task' : k, x); if (k === 'persona' && r.state === 'retired') throw new Wrong(`'${x}' is retired. Active are: ${all(`SELECT id FROM persona WHERE state = 'active'`).map(p => p.id).join(', ')}.`) }
      v[k] = x
    }
    for (const k of {project: ['title'], task: ['title', 'project'], persona: ['name']}[kind]) if (!old && !v[k]) throw new Wrong(k === 'project' ? `A task needs a project. There are: ${ids('project').join(', ') || 'none yet, so add one first'}.` : `A ${kind} needs a ${k}.`)
    if (kind === 'task') {
      const person = 'person' in v ? v.person : old?.person
      if (v.state && person && derived(person)) throw new Wrong(`This task is carried out by '${person}', and its state follows from that. The art director decides with: decide ${person} taken|aside "why".`)
      for (let a = v.after; old && a; a = get('task', a)?.after) if (a === old.id) throw new Wrong(v.after === old.id ? 'A task cannot come after itself.' : `Task ${v.after} itself has to wait for task ${old.id}, so it cannot come first.`)
    }
    return v
  }
  const told = (k, x) => k === 'text' ? 'The text is new.' : k === 'title' || k === 'name' ? `It is called "${x}" now.` : k === 'state' ? `It is now: ${{works: 'at work', waits: 'waiting for the art director', idea: 'an idea'}[x] ?? x}.` : x === null ? `It has no ${LABEL[k] ?? k} any more.` : `The ${LABEL[k] ?? k} is now: ${short(String(x))}${/[.!?…]$/.test(short(String(x))) ? '' : '.'}`
  /** Adds something (id is null, or the wanted name of a project or a persona with add: true) or changes it. by: 'user' or 'art director'. note: what has happened, in words. Gives its id. */
  const put = (kind, id, given, by, {add = id === null, note} = {}) => together(() => {
    const now = Date.now()
    if (add) {
      const v = check(kind, null, given), wish = id ?? slug(v.title ?? v.name) ?? ''
      if (kind !== 'task') {
        if (id === null) { id = wish || kind; for (let n = 2; get(kind, id); n++) id = `${wish || kind}-${n}` }
        else if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) throw new Wrong(`'${id}' cannot be an id. Use small letters, numbers and hyphens, such as lighting-artist.`); else if (get(kind, id)) throw new Wrong(`There is already a ${kind} '${id}'. Change it with: ${kind} set ${id}.`)
      }
      if (kind === 'task') v.state = derived(v.person) ?? v.state ?? 'idea'
      const row = {...v, ...(kind === 'persona' ? {id, created: now} : {position: one(`SELECT coalesce(max(position), 0) + 1 n FROM ${kind}`).n}), ...(kind === 'project' ? {id} : {}), ...(kind === 'task' ? {made_by: by, created: now, changed: now} : {})}, keys = Object.keys(row)
      const r = run(`INSERT INTO ${kind}(${keys.join(', ')}) VALUES(${keys.map(() => '?').join(', ')})`, ...Object.values(row)); if (kind === 'task') id = Number(r.lastInsertRowid)
      event(kind, id, 'added', `${by === 'user' ? 'The user' : 'The art director'} has added it.`, by)
    } else {
      const old = need(kind, id), v = check(kind, old, given); id = old.id; if (kind === 'task' && v.person && derived(v.person)) v.state = derived(v.person)
      for (const [k, x] of Object.entries(v)) run(`UPDATE ${kind} SET ${k} = ? WHERE id = ?`, x, id)
      const said = Object.entries(v).map(([k, x]) => told(k, x)).join(' '); if (said) event(kind, id, 'changed', said, by); if (kind === 'task' && (said || note)) run('UPDATE task SET changed = ? WHERE id = ?', now, id)
    }
    if (note) event(kind, id, 'note', note, by); return id
  })
  /** One place up or down: a task among those of its project with the same state, a project among all. */
  const move = (kind, id, way, by) => together(() => {
    if (!['task', 'project'].includes(kind) || !['up', 'down'].includes(way)) throw new Wrong('A task or a project can move up or down.')
    const it = need(kind, id), row = kind === 'task' ? all('SELECT id, position FROM task WHERE project = ? AND state = ? ORDER BY position, id', it.project, it.state) : all('SELECT id, position FROM project WHERE state = ? ORDER BY position, id', it.state), i = row.findIndex(r => r.id === it.id), o = row[i + (way === 'up' ? -1 : 1)]; if (!o) return it.id
    run(`UPDATE ${kind} SET position = ? WHERE id = ?`, o.position, it.id); run(`UPDATE ${kind} SET position = ? WHERE id = ?`, row[i].position, o.id)
    const last = one('SELECT id, what, seen FROM event WHERE thing = ? ORDER BY id DESC LIMIT 1', `${kind} ${it.id}`); if (last?.what === 'moved' && !last.seen) run('DELETE FROM event WHERE id = ?', last.id)          // ten steps are one move
    event(kind, it.id, 'moved', `It is now number ${i + (way === 'up' ? 0 : 2)} of ${row.length} in its list.`, by); return it.id
  })
  /** Gives every task the state of its assignment, and writes down when it changes. */
  function follow() {
    for (const t of all('SELECT id, state, person FROM task WHERE person IS NOT NULL')) { const s = derived(t.person); if (s && s !== t.state && run('UPDATE task SET state = ?, changed = ? WHERE id = ? AND state = ?', s, Date.now(), t.id, t.state).changes) event('task', t.id, 'state', HAPPENED[s](t.person), 'the desk') }
  }
  /** What a brief says about its task and its persona. If they do not exist yet, it is tried again at the next look. */
  function link(id, task, persona) {
    const p = one('SELECT persona_id, task_id FROM person WHERE id = ?', id)
    if (!p.persona_id && get('persona', persona)) run('UPDATE person SET persona_id = ? WHERE id = ?', persona, id)
    if (!p.task_id && /^\d+$/.test(task ?? '') && get('task', +task)) { run('UPDATE person SET task_id = ? WHERE id = ?', +task, id); put('task', +task, {person: id}, 'art director') }
  }
  const personas = p => p?.persona_id ? p.persona_id.split(',') : []
  const setPersonas = (id, list) => { const l = list === 'none' ? [] : String(list).split(',').map(s => need('persona', s.trim()).id); run('UPDATE person SET persona_id = ? WHERE id = ?', l.join(',') || null, id) }
  /** What stops a task: the one that has to be done first. */
  const blocked = t => { const a = !['done', 'dropped'].includes(t.state) && get('task', t.after); return a && a.state !== 'done' ? a : null }
  function state(html) {
    const events = Map.groupBy(all('SELECT id, at, task, what, text, made_by FROM event WHERE task IS NOT NULL ORDER BY id DESC'), e => e.task)
    return {projects: all('SELECT * FROM project ORDER BY position, id'), personas: all('SELECT * FROM persona ORDER BY created, rowid'), tasks: all('SELECT * FROM task ORDER BY position, id').map(t => ({...t, html: html(t.text ?? ''), blocked: blocked(t)?.id ?? null, derived: !!derived(t.person), events: events.get(t.id) ?? []}))}
  }

  // ---------------------------------------------------------------- the verbs
  const say = (...l) => console.log(l.filter(x => x !== null && x !== undefined && x !== false).join('\n')), indent = s => s.split('\n').map(l => '    ' + l).join('\n')
  const line = t => { const b = blocked(t); return `  ${String(t.id).padStart(3)}  ${t.state.padEnd(7)}  ${t.title}${t.persona ? `  | for ${t.persona}` : ''}${t.person ? `  | carried out by ${t.person}` : ''}${b ? `  | blocked: first task ${b.id} (${b.state})` : ''}${t.made_by === 'user' ? '  | from the user' : ''}` }
  const whole = t => { const b = blocked(t), a = get('task', t.after); return [`Task ${t.id}: ${t.title}`, `  ${t.state}, project ${t.project}${t.chapter ? `, chapter ${t.chapter}` : ''}${t.persona ? `, for ${t.persona}` : ''}, made by ${t.made_by === 'user' ? 'the user' : 'the art director'}`, t.person && `  carried out by ${t.person} (${personState(t.person)})`, a && `  comes after task ${a.id}: ${a.title} (${a.state})${b ? '. It is blocked until that is done' : ''}`, t.why && `  why: ${t.why}`, t.text && indent(t.text)] }
  /** The options that a verb knows. Everything else is a mistake, and nothing is written. */
  function options(opt, ...known) {
    for (const [k, v] of Object.entries(opt)) { if (!known.includes(k)) throw new Wrong(`There is no --${k} here. Possible is: ${known.map(k => '--' + k).join(', ') || 'nothing'}.`); if (v === undefined || (typeof v === 'string' && v.startsWith('--') && known.includes(v.slice(2)))) throw new Wrong(`--${k} needs a value.`) }
    const {file, note, ...given} = opt; if (file !== undefined) { if (!existsSync(file)) throw new Wrong(`There is no file '${file}'.`); given.text = readFileSync(file, 'utf8') } return {given, note}
  }
  const act = {
    project: {
      add([id, title], opt) { const {given} = options(opt, 'why', 'chapter'); if (!id || !title) throw new Wrong('Say it like this: project add <id> "title" [--why --chapter].'); say(`Project '${put('project', id, {...given, title}, 'art director', {add: true})}' is there.`) },
      set([id], opt) { const {given} = options(opt, ...FIELDS.project); need('project', id); if (!Object.keys(given).length) throw new Wrong(`Say what should change: ${FIELDS.project.map(k => '--' + k).join(', ')}.`); say(`Project '${put('project', id, given, 'art director')}' is changed.`) },
      list(_, opt) { options(opt); const l = all('SELECT * FROM project ORDER BY position, id'); say(...(l.length ? l.map(p => { const n = all('SELECT state, count(*) n FROM task WHERE project = ? GROUP BY state', p.id).sort((a, b) => STATES.task.indexOf(a.state) - STATES.task.indexOf(b.state)); return `${p.id}: ${p.title} (${p.state}${p.chapter ? `, chapter ${p.chapter}` : ''}). Tasks: ${n.map(s => `${s.n} ${s.state}`).join(', ') || 'none'}${p.why ? `\n    ${p.why}` : ''}` }) : ['There is no project yet.'])) },
    },
    task: {
      add([title], opt) { const {given} = options(opt, 'project', 'why', 'text', 'file', 'chapter', 'persona', 'after', 'state'); if (!title) throw new Wrong('Say it like this: task add "title" --project <id> [--why --text|--file --chapter --persona --after --state].'); const id = put('task', null, {...given, title}, 'art director'); say('Added:', line(get('task', id))) },
      set([id], opt) { const {given, note} = options(opt, ...FIELDS.task, 'file', 'note'); need('task', id); if (!Object.keys(given).length && !note) throw new Wrong(`Say what should change: ${[...FIELDS.task, 'file', 'note'].map(k => '--' + k).join(', ')}.`); put('task', +id, given, 'art director', {note}); say('Changed:', line(get('task', id))) },
      list(_, opt) {
        const {given} = options(opt, 'project', 'state'); if (given.project) need('project', given.project); if (given.state && !STATES.task.includes(given.state)) throw new Wrong(`A task cannot be '${given.state}'. It can be: ${STATES.task.join(', ')}.`); let n = 0
        for (const p of all('SELECT * FROM project ORDER BY position, id')) { if (given.project && p.id !== given.project) continue; const l = all('SELECT * FROM task WHERE project = ? ORDER BY position, id', p.id).filter(t => !given.state || t.state === given.state).sort((a, b) => STATES.task.indexOf(a.state) - STATES.task.indexOf(b.state)); if (l.length) say(`${p.title} (${p.id})`, ...l.map(line), ''); n += l.length }
        if (!n) say('There is no such task.')
      },
      show([id], opt) { options(opt); const t = need('task', id); say(...whole(t), '  what has happened:', ...all('SELECT * FROM event WHERE task = ? ORDER BY id', t.id).map(e => `    ${date(e.at)}, ${e.made_by}: ${e.text}`)) },
    },
    persona: {
      add([id], opt) { const {given} = options(opt, ...FIELDS.persona, 'file'); if (!id) throw new Wrong('Say it like this: persona add <id> --name "Lighting artist" [--profession --text|--file --looks --hates --unknown --model --thinking].'); say(`Persona '${put('persona', id, given, 'art director', {add: true})}' is there.`) },
      set([id], opt) { const {given} = options(opt, ...FIELDS.persona, 'file'); need('persona', id); if (!Object.keys(given).length) throw new Wrong(`Say what should change: ${FIELDS.persona.map(k => '--' + k).join(', ')}.`); say(`Persona '${put('persona', id, given, 'art director')}' is changed.`) },
      list(_, opt) { options(opt); const people = all('SELECT id, persona_id FROM person ORDER BY started, rowid'), l = all('SELECT * FROM persona ORDER BY state, created, rowid'); say(...(l.length ? l.map(p => `${p.id}: ${p.name}${p.state === 'retired' ? ' (retired)' : ''}${p.profession ? `, ${p.profession}` : ''}${p.model ? `, ${p.model}` : ''}${p.thinking ? `, thinking: ${p.thinking}` : ''}\n    assignments: ${people.filter(q => personas(q).includes(p.id)).map(q => `${q.id} (${personState(q.id)})`).join(', ') || 'none yet'}`) : ['There is no persona yet.'])) },
      show([id], opt) { options(opt); const p = need('persona', id); say(`<!-- persona: ${p.id} -->`, p.profession && `<!-- who: ${p.profession} -->`, '', p.text ? `**Who you are.** ${p.text}` : '') },
    },
  }
  function inbox(opt) {
    options(opt, 'peek'); const news = all('SELECT * FROM event WHERE seen = 0 ORDER BY id'), things = Map.groupBy(news, e => e.thing); if (!news.length) return say('Nothing new from the user.')
    for (const [thing, l] of things) { const [kind, ...id] = thing.split(' '), it = get(kind, id.join(' ')); say(...(kind === 'task' ? whole(it) : [`${kind === 'project' ? 'Project' : 'Persona'} ${it.id}: ${it.title ?? it.name}`, ...FIELDS[kind].slice(1).filter(k => it[k]).map(k => `  ${k}: ${it[k]}`)]), '  new:', ...l.map(e => `    ${date(e.at)}: ${e.text}`), '') }
    if (opt.peek) say('These stay unseen, because you have only peeked.'); else { for (const e of news) run('UPDATE event SET seen = 1 WHERE id = ?', e.id); say('All of this counts as seen now.') }
  }
  /** Gives false if it does not know the verb. */
  function verb(what, args, opt) {
    if (what === 'inbox') { inbox(opt); return true } if (!act[what]) return false
    const f = Object.hasOwn(act[what], args[0] ?? '') && act[what][args[0]]; if (!f) throw new Wrong(`'${what}' needs one of these words after it: ${Object.keys(act[what]).join(', ')}.`); f(args.slice(1), opt); return true
  }
  return {put, move, follow, link, state, verb, personas, setPersonas}
}
