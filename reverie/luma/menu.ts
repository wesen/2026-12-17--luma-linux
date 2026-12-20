// The menu in the glasses. Arrow keys work it, so the wearer can keep looking at the
// world while a setting changes. It is drawn once for each eye.
import {ROWS, filled, stepped, worded, type Key, type Row, type Values} from './tune.ts'

export class Menu {
  open = false
  private at = 0
  constructor(private root:HTMLElement, private read:(key:Key) => Values[Key], private write:(key:Key, value:Values[Key]) => void, private reset:() => void) {}

  toggle(open = !this.open) { this.open = open; this.root.classList.toggle('on', open) }
  /** Takes the key and says so, or leaves it to the world. */
  key(key:string):boolean {
    if (!this.open) return false
    const last = ROWS.length                                            // the row after the settings puts everything back
    if (key === 'arrowup') this.at = (this.at + last) % (last + 1)
    else if (key === 'arrowdown') this.at = (this.at + 1) % (last + 1)
    else if (key === 'arrowleft' || key === 'arrowright' || key === 'enter') {
      const row:Row | undefined = ROWS[this.at]
      if (row) this.write(row.key, stepped(row, this.read(row.key), key === 'arrowleft' ? -1 : 1))
      else if (key === 'enter') this.reset()
    } else if (key === 'escape') this.toggle(false)
    else return false
    return true
  }
  draw(eyes:number, status:string) {
    if (!this.open) return
    const el = (tag:string, cls = '', text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e }
    const card = el('section'), box = el('div', 'card'); let group = ''
    ROWS.forEach((row, i) => {
      if (row.group !== group) box.append(el('h2', '', group = row.group))
      const line = el('div', i === this.at ? 'line at' : 'line'), value = this.read(row.key), full = filled(row, value)
      const bar = el('span', full === undefined ? 'bar none' : 'bar'); bar.style.setProperty('--full', String(full ?? 0))
      line.append(el('span', '', row.name), bar, el('span', 'value', worded(row, value))); box.append(line)
    })
    box.append(el('div', this.at === ROWS.length ? 'line at put' : 'line put', 'Put everything back, Enter'), el('p', '', status))
    card.append(box)
    this.root.replaceChildren(card, ...eyes === 2 ? [card.cloneNode(true)] : [])
  }
}
