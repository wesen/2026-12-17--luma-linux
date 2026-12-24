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
  /** 1: a window has only one picture, drawn as the left one. It is on the display at once and in the next refresh. */
  readonly eyes:1 | 2
  constructor(eyes:1 | 2 = 2) { this.eyes = eyes }
  private at = 0
  private moments = 0
  /** Shadows move slowly. A new map of them is drawn for every second moment. */
  get shadows() { return this.moments % 2 === 0 }
  next():Job { const job = ORDER[this.at]; this.at = (this.at + 1) % (this.eyes + 1); if (!this.at) this.moments++; return job }
  restart() { this.at = this.moments = 0 }

  /** How often everything is moved in the same refresh as the right eye. 0: never, 1: when no shadows are drawn for the next moment, 2: always. */
  level:0 | 1 | 2 = 0
  private calm = 0
  private wait = 3
  private joins(shadows:boolean) { return this.level === 2 || this.level === 1 && !shadows }
  /** Everything for one refresh. */
  refresh():Job[] { const job = this.next(); return job === 'right' && this.joins(this.shadows) ? [job, this.next()] : [job] }
  /** For how many refreshes from now is a pair drawn? If the next moment comes quickly, a pair is only shown one and two refreshes later. */
  get ahead() { return this.eyes === 1 ? .5 : this.joins(this.moments % 2 === 1) ? 1.5 : AHEAD }
  /**
   * Once a second. What the right eye with everything that is always there, a step, and a step with shadows took, in milliseconds, and how many of the refreshes came
   * in time, from 0 to 1. The processor and the graphics chip work side by side, so each of them needs to be done in time. Whoever was too slow has to be calm for
   * longer before the next try.
   */
  judge(right:Cost[], step:Cost, dark:Cost, period:number, kept:number) {
    const load = (level:number) => { const parts = [...right, level === 2 ? dark : step]; return Math.max(parts.reduce((n, c) => n + c.page, 0), parts.reduce((n, c) => n + c.chip, 0)) / period }
    if (this.level && (load(this.level) > .95 || kept < .92)) { this.level--; this.calm = 0; this.wait = Math.min(60, this.wait * 2); return }
    if (this.level === 2 || load(this.level + 1) > .8 || kept < .96) this.calm = 0
    else if (++this.calm >= this.wait) { this.level++; this.calm = 0 }
  }
}

/**
 * Some browsers do not tell how long the graphics chip took. Then late refreshes are all one can see. This gives a time for the world, in milliseconds, that makes
 * the budget draw smaller pictures when many refreshes are late, and larger ones after a while when none are. A size that was too large is tried again later and later.
 */
export class Guess {
  private limit = Infinity
  private left = 0
  private wait = 20
  /** Once a second. next: the size that would come after the present one. kept: how many refreshes came in time, from 0 to 1. */
  cost(size:number, next:number, kept:number, period:number) {
    if (this.left && !--this.left) this.limit = Infinity
    if (kept < .88) { if (size <= this.limit) { this.limit = size; this.left = this.wait; this.wait = Math.min(600, this.wait * 2) } return period }
    return next >= this.limit ? .6 * period : .25 * period
  }
}
