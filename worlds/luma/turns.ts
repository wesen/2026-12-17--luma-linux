// What to draw in this refresh. One moment of the world takes three refreshes: move everything, draw the left eye, draw the right eye.
// The right eye takes most of its picture from the left one. Where that leaves enough time, everything is moved for the next moment in the same refresh, and a moment takes two.
export type Job = 'step' | 'left' | 'right'
const ORDER:Job[] = ['step', 'left', 'right']
/**
 * For which moment is a pair drawn? The left picture fixes the direction of the head. The pair is on the display one, two and three refreshes later, and each
 * time it is turned to where the head is by then. Drawn for the middle, it is never wrong by more than one refresh, and its edge stays out of sight.
 */
export const AHEAD = 2
type Cost = {page:number, chip:number}

export class Turns {
  private at = 0
  private moments = 0
  /** Shadows move slowly. A new map of them is drawn for every second moment. */
  get shadows() { return this.moments % 2 === 0 }
  next():Job { const job = ORDER[this.at]; this.at = (this.at + 1) % 3; if (job === 'right') this.moments++; return job }
  restart() { this.at = this.moments = 0 }

  /** true: a moment takes two refreshes. */
  quick = false
  private calm = 0
  private wait = 3
  /** Everything for one refresh. */
  refresh():Job[] { const job = this.next(); return job === 'right' && this.quick ? [job, this.next()] : [job] }
  /** For how many refreshes from now is a pair drawn? A quick one is shown one and two refreshes later. */
  get ahead() { return this.quick ? 1.5 : AHEAD }
  /**
   * Once a second. What the right eye, a step and showing the pair took, in milliseconds, and how many of the refreshes came in time, from 0 to 1. The processor
   * and the graphics chip work side by side, so each of them needs to be done in time. Whoever was too slow at it has to be calm for longer before the next try.
   */
  judge(parts:Cost[], period:number, kept:number) {
    const load = Math.max(parts.reduce((n, c) => n + c.page, 0), parts.reduce((n, c) => n + c.chip, 0)) / period
    if (this.quick) { if (load > .95 || kept < .92) { this.quick = false; this.calm = 0; this.wait = Math.min(60, this.wait * 2) } return }
    if (load > .8 || kept < .96) this.calm = 0
    else if (++this.calm >= this.wait) { this.quick = true; this.calm = 0 }
  }
}
