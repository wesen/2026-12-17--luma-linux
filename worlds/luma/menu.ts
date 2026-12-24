// What the board offers, and which row is chosen. Drawing it is a matter for board.ts.
import type {Act} from './input.ts'

export type Row = {label:string, value?:() => string, change?:(way:1 | -1) => void, use?:() => void}

export class Menu {
  open = false
  chosen = 0
  rows:Row[]
  private pointed = -1
  private resting:number | null = null                        // where the head pointed when the keys took over
  constructor(rows:Row[]) { this.rows = rows }
  toggle(open = !this.open) { this.open = open; this.chosen = 0; this.pointed = -1; this.resting = null }
  /** The row that the head points at, or -1. It counts only when it changes. A head is never quite still, so once the keys have chosen, it has to
      move two rows before it counts again. */
  point(row:number) {
    if (row === this.pointed) return
    this.pointed = row
    if (row < 0 || this.resting !== null && Math.abs(row - this.resting) < 2) return
    this.resting = null; this.chosen = row
  }
  /** True if the menu has dealt with it. */
  act(act:Act):boolean {
    if (act === 'menu') { this.toggle(); return true }
    if (!this.open) return false
    const row = this.rows[this.chosen]
    if (act === 'back') this.toggle(false)
    else if (act === 'up' || act === 'down') { this.chosen = (this.chosen + (act === 'up' ? -1 : 1) + this.rows.length) % this.rows.length; this.resting = this.pointed }
    else if (act === 'left' || act === 'right') row.change?.(act === 'left' ? -1 : 1)
    else if (act === 'use') { if (row.use) row.use(); else row.change?.(1) }
    else return false                                         // recenter and the like also work while the menu is open
    return true
  }
}
/** The next of several values, around the end. */
export const next = <V>(all:readonly V[], now:V, way:number) => all[(all.indexOf(now) + way + all.length) % all.length]
