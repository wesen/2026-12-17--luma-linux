// Where the pictures of the journal lie. They are too large for the small store of a page, so they go into a database of the browser, and the small store keeps the words only. Where a page may have no database, they stay in the small store, as long as there is room.
//   put('wonders/hull/a', url)          all(): a Map of everything that lies there, or null if there is no database
const NAME = 'ninety-nine', STORE = 'pictures'; let base = null
const open = () => base ??= new Promise((done, no) => { try { const q = indexedDB.open(NAME, 1); q.onupgradeneeded = () => q.result.createObjectStore(STORE); q.onsuccess = () => done(q.result); q.onerror = () => no(q.error); setTimeout(() => no(new Error('the database does not answer')), 4000) } catch (e) { no(e) } })
const ask = (mode, act) => open().then(d => new Promise((done, no) => { const t = d.transaction(STORE, mode), out = act(t.objectStore(STORE)); t.oncomplete = () => done(out?.result); t.onerror = t.onabort = () => no(t.error) }))
export const shelf = {
  works: false,          // true as soon as something has been read from it
  async all() { try { const keys = await ask('readonly', s => s.getAllKeys()), list = await ask('readonly', s => s.getAll()); shelf.works = true; return new Map(keys.map((k, i) => [k, list[i]])) } catch { shelf.works = false; return null } },
  put(key, url) { if (shelf.works && url) ask('readwrite', s => s.put(url, key)).catch(e => { console.warn(`no picture was kept: ${e?.message}`) }) },
  clear() { if (shelf.works) ask('readwrite', s => s.clear()).catch(() => {}) },
}
