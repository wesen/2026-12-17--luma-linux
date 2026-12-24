// The journal: photos, notes, and what was met for the first time.
import type {Entry} from './wander.ts'

/** What was found where the journal is kept: its text, and the photos if they have no address of their own. null: nothing can be kept there. */
type Found = {text:string | null, pictures?:Map<string, Blob>}
export interface Shelf {
  /** Photos are found under this address. */
  readonly at?:string
  open():Promise<Found | null>
  put(name:string, body:Blob | string):Promise<void>
}
/** The tracking bridge keeps ordinary files, if it was started with --keep. */
export class Files implements Shelf {
  readonly at:string
  constructor(at = 'kept/') { this.at = at }
  async open() {
    const ask = await fetch(this.at + 'journal.json')
    if (ask.status === 404 && ask.headers.get('x-keeps') === 'yes') return {text: null}
    return ask.ok ? {text: await ask.text()} : null
  }
  async put(name:string, body:Blob | string) { const got = await fetch(this.at + name, {method: 'PUT', body}); if (!got.ok) throw new Error(`The bridge did not keep ${name}: ${got.status}`) }
}
/** Without the bridge, the browser keeps everything in its own store, on this computer only. */
export class Browser implements Shelf {
  private base:IDBDatabase | null = null
  private done<R>(ask:IDBRequest<R>) { return new Promise<R>((yes, no) => { ask.onsuccess = () => yes(ask.result); ask.onerror = () => no(ask.error) }) }
  private files(mode:IDBTransactionMode) { return this.base!.transaction('files', mode).objectStore('files') }
  async open() {
    const ask = indexedDB.open('worlds.journal', 1); ask.onupgradeneeded = () => ask.result.createObjectStore('files'); this.base = await this.done(ask)
    const [names, all] = await Promise.all([this.done(this.files('readonly').getAllKeys()), this.done(this.files('readonly').getAll())]), found = new Map(names.map((n, i) => [String(n), all[i] as Blob | string])), text = found.get('journal.json')
    return {text: typeof text === 'string' ? text : null, pictures: new Map([...found].filter((f):f is [string, Blob] => f[1] instanceof Blob))}
  }
  async put(name:string, body:Blob | string) { await this.done(this.files('readwrite').put(body, name)) }
}

export class Journal {
  entries:Entry[] = []
  /** false: nothing can be kept, and everything is gone when the page closes. */
  kept = false
  private pictures = new Map<string, string>()                // file name → address, for photos that have none otherwise
  private writing:Promise<unknown> = Promise.resolve()
  private shelf:Shelf
  constructor(shelf:Shelf = new Files()) { this.shelf = shelf }

  /** Reads what was kept. If there is something that cannot be read, nothing is written over it. */
  async open() {
    try {
      const found = await this.shelf.open(); if (!found) return this
      if (found.text !== null) { const all = JSON.parse(found.text); if (!Array.isArray(all.entries)) return this; this.entries = all.entries }
      for (const [name, picture] of found.pictures ?? []) this.pictures.set(name, URL.createObjectURL(picture))
      this.kept = true
    } catch { /* Nowhere to keep anything. The journal still works until the page closes. */ }
    return this
  }
  private put(name:string, body:Blob | string) {
    if (!this.kept) return this.writing
    return this.writing = this.writing.then(() => this.shelf.put(name, body)).catch(e => { this.kept = false; console.error(e) })
  }
  add(entry:Entry) { this.entries.push(entry); return this.save() }
  save() { return this.put('journal.json', JSON.stringify({version: 1, entries: this.entries}, null, 1)) }
  async photo(entry:Entry, picture:Blob) {
    const file = `photo-${entry.when.replace(/[-:]/g, '').replace('T', '-').slice(0, 15)}-${String(this.entries.length).padStart(3, '0')}.jpg`
    this.pictures.set(file, URL.createObjectURL(picture)); void this.put(file, picture); entry.file = file; return this.add(entry)
  }
  pictureOf(entry:Entry) { return entry.file ? this.pictures.get(entry.file) ?? (this.shelf.at ? this.shelf.at + entry.file : null) : null }
  met(id:string) { return this.entries.some(e => e.kind === 'met' && e.text === id) }
  notes(region:string) { return this.entries.filter(e => e.kind === 'note' && e.region === region) }
  /** What one leafs through: the newest first. */
  get pages() { return this.entries.filter(e => e.kind !== 'met').reverse() }
}
/** The local time as 2026-12-23T21:04:05. */
export const now = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19)
