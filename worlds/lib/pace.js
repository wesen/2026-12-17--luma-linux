// How large may a picture be on this computer? A page cannot ask how fast a computer is, but it knows how long it has waited for each picture. No drawing.

// #region pace
// quality: how wide and how high a picture is, as a share of the full size.
export class Pace {
  constructor({ late = 42, early = 20, learns = true } = {}) {
    Object.assign(this, { late, early, learns, wait: 240, tried: -Infinity })
    Object.assign(this, { quality: 1, slow: 0, fast: 0 })
  }
  // took: so many milliseconds have passed since the picture before. now: the time.
  hear(took, now) {
    if (took > this.late) {
      this.fast = 0
      if (++this.slow <= 12) return              // a few slow pictures say nothing
      // Was a larger picture tried just before? Then it was too large. Wait longer now.
      if (this.learns && now - this.tried < 9000) this.wait = Math.min(7200, 3 * this.wait)
      this.quality = Math.max(0.45, 0.85 * this.quality); this.slow = 0
    } else if (took < this.early) {
      this.slow = 0
      if (++this.fast <= this.wait) return
      if (this.quality < 1) this.tried = now
      this.quality = Math.min(1, 1.1 * this.quality); this.fast = 0
    }
  }
}
// #endregion
