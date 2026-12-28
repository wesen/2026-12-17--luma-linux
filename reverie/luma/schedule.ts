// Decides what to draw next and how large. Drawing the world for both eyes takes
// longer than one refresh, so it is done a piece at a time.
export type Job = 'tile' | 'left' | 'right'

/** Left, then right, always of one moment. Between pairs there is room for one tile. */
export class Schedule {
  private half = false
  private built = false
  next(tileWaiting:boolean):Job {
    if (this.half) { this.half = this.built = false; return 'right' }
    if (tileWaiting && !this.built) { this.built = true; return 'tile' }
    this.half = true
    return 'left'
  }
  restart() { this.half = this.built = false }
}

export const SIZES = [.5, .55, .6, .65, .7, .75, .8, .9, 1]

/** Picks the size of the drawn world, and whether one refresh has time for both eyes. */
export class Budget {
  size = 2
  /** A size chosen by the wearer, or 0 to choose here. */
  pinned = 0
  jobs:1 | 2 = 1
  private calm = 0
  get scale() { return this.pinned || SIZES[this.size] }
  /**
   * Once a second. Milliseconds of the slower of processor and graphics chip, and of the graphics chip alone for the world.
   * A smaller picture helps only the chip. So a busy processor does not make it smaller.
   */
  judge(world:number, show:number, period:number, chip = world) {
    const both = 2 * world + show, one = chip + show
    if (this.jobs === 2) {
      if (both > .85 * period) { this.jobs = 1; this.calm = 0 }
      return
    }
    if (this.pinned) {
      if (both > .7 * period) this.calm = 0
      else if (++this.calm >= 4) { this.jobs = 2; this.calm = 0 }
      return
    }
    if (one > .8 * period) { this.size = Math.max(0, this.size - 1); this.calm = 0; return }
    const larger = SIZES[this.size + 1], grown = larger ? chip * (larger / this.scale) ** 2 + show : Infinity
    if (++this.calm < 4) return                                        // a few quiet seconds first, so it does not swing
    if (grown < .65 * period) { this.size++; this.calm = 0 }
    else if (both < .7 * period) { this.jobs = 2; this.calm = 0 }
  }
}
