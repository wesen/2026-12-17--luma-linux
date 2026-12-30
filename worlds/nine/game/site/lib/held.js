// Things that have been made once, by name. Whoever asks for the same thing gets the same one, as long as anybody still holds it. When the last scene that needs it is let go, the thing goes as well.
// most: so many stay in any case, the ones that somebody has asked for last. Whoever changes a program wants most of its things again a moment later.
// all: a WeakMap for things that belong to another object in place of a name.
const lists = []
export class Held {
  constructor(most = 0, all = new Map()) { this.all = all; this.last = new Set(); this.most = most; this.full = 200; lists.push(this) }
  get(name, make) {
    let thing = this.all.get(name)?.deref()
    if (!thing) { this.all.set(name, new WeakRef(thing = make())); if (this.all.size > this.full) { for (const [n, there] of this.all) if (!there.deref()) this.all.delete(n); this.full = 2 * this.all.size + 200 } }
    if (this.most) { this.last.delete(thing); this.last.add(thing); if (this.last.size > this.most) this.last.delete(this.last.values().next().value) }
    return thing
  }
}
// Somebody has left a chapter (lab.js). From now on, only what a scene still holds is there. but: a list that stays as it is.
export const letGo = (but = null) => { for (const list of lists) if (list !== but) list.last.clear() }
