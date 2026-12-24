// The journal: photos, notes, and what was met for the first time. The tracking bridge keeps it as ordinary files, if it was started with --keep.
import type {Entry} from './wander.ts'

export class Journal {
  entries:Entry[] = []
  /** false: the bridge keeps no files, and everything is gone when the page closes. */
  kept = false
  private pictures = new Map<string, string>()                // file name → address, for photos of this session
  private writing:Promise<unknown> = Promise.resolve()
  private at:string
  constructor(at = 'kept/') { this.at = at }

  /** Reads what was kept. If there is a file that cannot be read, nothing is written over it. */
  async open() {
    try {
      const ask = await fetch(this.at + 'journal.json')
      if (ask.status === 404 && ask.headers.get('x-keeps') === 'yes') this.kept = true
      else if (ask.ok) { const all = await ask.json(); if (Array.isArray(all.entries)) { this.entries = all.entries; this.kept = true } }
    } catch { /* No bridge that keeps files. The journal still works until the page closes. */ }
    return this
  }
  private put(name:string, body:BodyInit) {
    if (!this.kept) return this.writing
    return this.writing = this.writing.then(async () => { const got = await fetch(this.at + name, {method: 'PUT', body}); if (!got.ok) throw new Error(`The bridge did not keep ${name}: ${got.status}`) }).catch(e => { this.kept = false; console.error(e) })
  }
  add(entry:Entry) { this.entries.push(entry); return this.save() }
  save() { return this.put('journal.json', JSON.stringify({version: 1, entries: this.entries}, null, 1)) }
  async photo(entry:Entry, picture:Blob) {
    const file = `photo-${entry.when.replace(/[-:]/g, '').replace('T', '-').slice(0, 15)}-${String(this.entries.length).padStart(3, '0')}.jpg`
    this.pictures.set(file, URL.createObjectURL(picture)); void this.put(file, picture); entry.file = file; return this.add(entry)
  }
  pictureOf(entry:Entry) { return entry.file ? this.pictures.get(entry.file) ?? this.at + entry.file : null }
  met(id:string) { return this.entries.some(e => e.kind === 'met' && e.text === id) }
  notes(region:string) { return this.entries.filter(e => e.kind === 'note' && e.region === region) }
  /** What one leafs through: the newest first. */
  get pages() { return this.entries.filter(e => e.kind !== 'met').reverse() }
}
/** The local time as 2026-12-23T21:04:05. */
export const now = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19)
