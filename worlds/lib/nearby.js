// From numbers to animals, and back. A life (ecology.js) says how many there are on a square meter. Near the eye they have to be whole animals, far away a number is enough, and in between nobody may be lost.
//   const lodgers = everybody(life, 'lodger', { seed: 7 })
//   lodgers.near([x, z], 14, hour)          // [{ k, x, z, awake }]: who is within 14 meters now. Number 5 is number 5 again whenever one comes by
//   lodgers.left(5, [x, z], hour)           // he is out of sight, and this is where he was. He goes home by himself
//   lodgers.taken(5)                        // somebody has eaten him
// Everybody's place is a function of the hour, so nobody costs anything as long as nobody asks for him, and two visitors find the same animals. This file is pure data and draws nothing.
import { fail, random } from './core.js'
import { Table } from './systems.js'

// ---------------------------------------------------------------- a way over the land

// #region way
// A way that goes over all squares of a map and never jumps: Hilbert's curve (1891). side is 2, 4, 8, 16 …
// The square is cut into four, the way goes through one quarter after the other, and in each of them it is a smaller, turned copy of itself.
export function hilbert(d, side) {
  let x = 0, y = 0
  for (let s = 1; s < side; s *= 2, d = Math.floor(d / 4)) {
    const right = Math.floor(d / 2) & 1, up = (d ^ right) & 1
    if (!up) {
      if (right) { x = s - 1 - x; y = s - 1 - y }
      [x, y] = [y, x]
    }
    x += s * right
    y += s * up
  }
  return [x, y]
}
// #endregion
const ways = new Map()
// All corners of a map with n values in a row, in the order of that way.
function wayOver(n) {
  if (!ways.has(n)) { let side = 1; while (side < n) side *= 2; const out = new Int32Array(n * n); let k = 0; for (let d = 0; d < side * side; d++) { const [i, j] = hilbert(d, side); if (i < n && j < n) out[k++] = j * n + i } ways.set(n, out) } return ways.get(n)
}

// ---------------------------------------------------------------- counting along

// #region along
// The numbers of a map, added up along the way. sums[i] is how many there are before the square number i.
export function along(map) {
  const way = wayOver(map.n), sums = new Float64Array(way.length + 1), m2 = map.cell ** 2
  for (let i = 0; i < way.length; i++) sums[i + 1] = sums[i] + map.v[way[i]] * m2
  return { way, sums, all: sums[way.length] }
}
// On which square does the sum pass this number? We look in the middle, then in the middle of the right half, and so on.
function reached({ sums }, number) {
  let low = 0, high = sums.length - 1
  while (high - low > 1) {
    const mid = (low + high) >> 1
    if (sums[mid] <= number) low = mid; else high = mid
  }
  return low
}
// #endregion

// ---------------------------------------------------------------- everybody's place

const FEW = 6000          // up to so many, everybody is asked. Above, only the squares around the eye
const HOME = .25          // so many hours until half of the way home is done
const luck = (k, salt) => { let h = Math.imul(k + 1, 0x9e3779b1) ^ Math.imul(salt + 11, 0x85ebca6b); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296 }

// #region stand
export class Everybody {
  // day, sleep: how many there are on a square meter while they are awake, and while they are not. awake: a yes or no for each hour.
  // per: one mark for so many of them, for midges. seed: where on the way the count begins. With 0 it begins at the beginning, and they stand where the sum passes a half, one and a half, and so on.
  constructor({ day, sleep = day, awake = new Array(24).fill(true), roam = 2.5, per = 1, seed = 1, name = 'somebody' }) {
    this.name = name; this.awake = awake; this.roam = roam; this.day = day; this.sleep = sleep; this.up = along(day); this.down = sleep === day ? this.up : along(sleep)
    this.many = Math.round(this.up.all / per); const luck_ = random(`stand ${name} ${seed}`)(); this.shift = seed === 0 ? 0 : luck_; this.salt = Math.floor(luck_ * 1e6); this.away = new Map(); this.gone = new Set(); this.rooms = new Map()
  }
  get inShort() { return `${this.many} of '${this.name}', each with a number and a place` }
  // As a line of a page: is this the same as before? A few sums on the way tell it, and nobody has to compare all squares.
  toJSON() { const some = ({ sums, all }) => [all, ...Array.from({ length: 48 }, (_, k) => sums[Math.floor(k / 48 * sums.length)])].map(v => +v.toFixed(3)); return { name: this.name, many: this.many, per: this.per, shift: this.shift, up: some(this.up), down: this.down === this.up ? null : some(this.down) } }
  // How many of them are still there?
  get alive() { return this.many - this.gone.size }

  // Where the count wants number k: by day, or while they sleep. All of them stand at equal distances along the sum, and nobody shares a place.
  home(k, { way, sums, all }, map) {
    const share = ((k + .5) / this.many + this.shift) % 1, q = way[reached({ sums }, share * all)], [x, z] = map.point(q)
    return [x + (luck(k, this.salt) - .5) * map.cell, z + (luck(k, this.salt + 1) - .5) * map.cell]
  }
  // How far is the day begun for number k at this hour? 0: all of them sleep, 1: all are awake. In between they are on their way, some earlier and some later.
  begun(k, hour) { const h = (((hour + .5 * (luck(k, this.salt + 2) - .5) - .5) % 24) + 24) % 24, i = Math.floor(h), f = h - i, a = +this.awake[i], b = +this.awake[(i + 1) % 24], s = f * f * (3 - 2 * f); return a + (b - a) * s }

  // How far can number k walk about around his place without leaving the land that his kind likes? So nobody ever has to jump back from a border.
  room(k, [x, z]) {
    if (this.rooms.has(k)) return this.rooms.get(k); const { day, roam } = this, likes = (u, v) => day.v[day.cellAt(u, v)] > 0; let r = roam
    for (; r > .1; r *= .7) if ([-1, -.5, 0, .5, 1].every(a => [-1, -.5, 0, .5, 1].every(b => likes(x + a * r, z + b * r)))) break
    if (r <= .1) r = 0; if (this.rooms.size > 20000) this.rooms.clear(); this.rooms.set(k, r); return r
  }

  // Where is number k at this hour? Hours go on after midnight: 25 is one o'clock of the next day.
  at(k, hour) {
    const w = this.begun(k, hour), a = this.home(k, this.up, this.day), b = this.down === this.up ? a : this.home(k, this.down, this.sleep); let x = b[0] + (a[0] - b[0]) * w, z = b[1] + (a[1] - b[1]) * w
    // Whoever is awake walks about a little, as far as his kind likes it there.
    if (w > 0 && this.roam) { const t = 2 * Math.PI * (hour + 24 * luck(k, this.salt + 3)), r = w * this.room(k, a); x += r * Math.sin(1.3 * t + 6 * luck(k, this.salt + 4)); z += r * Math.sin(.9 * t + 6 * luck(k, this.salt + 5)) }
    const was = this.away.get(k); if (was) { const still = .5 ** ((hour - was.hour) / HOME); if (still < .002) this.away.delete(k); else { x += was.dx * still; z += was.dz * still } }
    return [x, z]
  }

  // Who is within so many meters of the eye?
  near([x, z], meters, hour) {
    const out = [], ask = k => { if (this.gone.has(k)) return; const [u, v] = this.at(k, hour); if (Math.hypot(u - x, v - z) < meters) out.push({ k, x: u, z: v, awake: this.begun(k, hour) > .5 }) }
    if (this.many <= FEW) for (let k = 0; k < this.many; k++) ask(k); else for (const k of this.around([x, z], meters + this.roam + this.day.cell, hour)) ask(k)
    return out
  }
  // The numbers of all who have their place on one of the squares around the eye. For millions, of whom only some hundred are near.
  around([x, z], meters, hour) {
    const map = this.awake[Math.floor(((hour % 24) + 24) % 24)] ? this.day : this.sleep, sum = map === this.day ? this.up : this.down, { n, cell, size } = map, { way, sums, all } = sum; sum.when ??= way.reduce((w, q, i) => { w[q] = i; return w }, new Int32Array(way.length)); const out = [], i0 = Math.max(0, Math.floor((x - meters + size / 2) / cell)), i1 = Math.min(n - 1, Math.ceil((x + meters + size / 2) / cell)), j0 = Math.max(0, Math.floor((z - meters + size / 2) / cell)), j1 = Math.min(n - 1, Math.ceil((z + meters + size / 2) / cell))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const at = sum.when[j * n + i], a = sums[at] / all, b = sums[at + 1] / all; if (b > a) for (const turn of [0, 1]) for (let k = Math.max(0, Math.ceil((a + turn - this.shift) * this.many - .5)); k < this.many && (k + .5) / this.many + this.shift < b + turn; k++) out.push(k) }
    return out
  }

  // Number k is out of sight, and this is where he was. Only this is written down: how far he was from his place, and when. Every quarter of an hour, half of it is gone.
  left(k, [x, z], hour) { this.away.delete(k); const [u, v] = this.at(k, hour); if (Math.hypot(x - u, z - v) > .05) this.away.set(k, { dx: x - u, dz: z - v, hour }); return this }
  // Number k has been eaten, or has left the land.
  taken(k) { if (k < 0 || k >= this.many || !Number.isInteger(k)) fail('E740', `there is no number ${k} of '${this.name}'`, `They go from 0 to ${this.many - 1}.`); this.gone.add(k); this.away.delete(k); return this }
  // Everybody is somewhere: near the eye as an animal, far away as a number, or taken. Together it is always as many as the life has said.
  account(eye, meters, hour) { const near = this.near(eye, meters, hour).length, taken = this.gone.size; return { all: this.many, near, far: this.many - near - taken, taken } }
}
// The animals of one kind out of a life. seed: another one lets them stand elsewhere, and there are as many of them.
export function everybody(life, name, { seed = life.seed ?? 1, per = 1, roam } = {}) {
  const awake = life.awake?.(name) ?? new Array(24).fill(true), day = life.where(name, Math.max(0, awake.indexOf(true))), off = awake.indexOf(false), sleep = off < 0 ? day : life.where(name, off); if (!(day instanceof Table)) fail('E741', `the life of '${name}' has no map`, 'A life from .over([…]) knows only numbers for whole areas. One on a page has maps.')
  const same = sleep === day || day.v.every((v, q) => v === sleep.v[q]); return new Everybody({ day, sleep: same ? day : sleep, awake, seed, name, per, ...roam !== undefined && { roam } })
}
// #endregion
