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
export const letGo = (but = null) => { for (const list of lists) if (list !== but) list.last.clear() }
