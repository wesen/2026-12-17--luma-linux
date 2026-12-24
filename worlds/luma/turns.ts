// What to draw in this refresh. One moment of the world takes three refreshes: move everything, draw the left eye, draw the right eye.
export type Job = 'step' | 'left' | 'right'
const ORDER:Job[] = ['step', 'left', 'right']

export class Turns {
  private at = 0
  private moments = 0
  /** Shadows move slowly. A new map of them is drawn for every second moment. */
  get shadows() { return this.moments % 2 === 0 }
  next():Job { const job = ORDER[this.at]; this.at = (this.at + 1) % 3; if (job === 'right') this.moments++; return job }
  restart() { this.at = this.moments = 0 }
}
