// The helpers make first whatever is nearest: plants, and everything else that stands in a picture. In the large island, 327 forms of plants are asked for as soon as a walk begins, most of them for places that are far away.
// If they all came first, whoever goes straight to a small find would see half of it for a minute. node checks/nearest.mjs
import '../site/lib/even.js'
import assert from 'node:assert/strict'
import * as T from '../site/vendor/three.module.min.js'
import { scene, source, R } from './run.mjs'
import { Thicket, sidesOf } from '../site/lib/thicket.js'
import { madeElsewhere, parcelOf, isMade, cast } from '../site/lib/cast.js'
import { helpers, help } from '../site/lib/helpers.js'

// One helper, who does his work when he is told to.
const desk = []; globalThis.Worker = class { constructor() { this.jobs = desk; desk.push = Array.prototype.push } postMessage({ cast }) { desk.push({ to: this, cast }) } terminate() {} }
const work = () => { const { to, cast } = desk.shift(); to.onmessage({ data: { id: 0, made: madeElsewhere(cast) } }) }
helpers.many = 1; helpers.rest = 1e9

const shown = scene(source('dense26')), { grown, ground } = shown.where.state, floor = R.reader(ground), t = new Thicket(grown), here = [2.4, 33.5], done = [], total = t.beds.reduce((n, b) => n + b.layer.forms.length, 0)
// Who is asked for, and how far away is the nearest of his kind? The two that go to the helper at once cannot be overtaken any more.
const away = (bed, k) => { let d = Infinity; for (let r = 0; r < bed.n; r++) if (bed.form[r] === k) d = Math.min(d, Math.hypot(bed.rows[12 * r] - here[0], bed.rows[12 * r + 2] - here[1])); return d }
for (const bed of t.beds) { const cast_ = bed.cast.bind(bed); bed.cast = k => { if (!bed.made[k]) done.push(away(bed, k)); return cast_(k) } }
t.foresee(here); assert(t.beds.every(b => b.afar.every(Number.isFinite)), 'a distance that is no number'); assert(t.waiting > 15, `${t.waiting} forms are waiting, of ${total}`); const all = t.waiting
const find = cast(R.kit.boat(), { triangles: 900 }); help(() => isMade(find) ? null : parcelOf(find), () => done.push('find'), find, true, () => 4)
let guard = 0; while (desk.length && guard++ < 999) work(); assert.equal(t.waiting, 0); assert.equal(done.length, all + 1)
const before = done.slice(0, done.indexOf('find')); assert(before.slice(2).every(d => d <= 4), `before the find at 4 m came ${before.map(d => d.toFixed(1)).join(', ')}`)
const rest = done.filter(d => d !== 'find').slice(2); for (let i = 1; i < rest.length; i++) assert(rest[i] >= rest[i - 1] - 1e-3, `${rest[i - 1]} came before ${rest[i]}`)

// Somebody has walked on, and what he sees now is asked for once more: it overtakes whatever was near to where he began.
const other = scene(source('empty25-4')).where.state, u = new Thicket(other.grown), { from, look } = other, begun = [from[0] + 60, from[2] + 60], c = new T.PerspectiveCamera(55, 1.6, .08, 460); c.position.set(...from); c.lookAt(...look); c.updateMatrixWorld(); c.updateProjectionMatrix(); const v = { planes: sidesOf(new T.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).elements), eye: from }
u.foresee(begun); const far = u.beds.map(b => [...b.afar ?? []]); u.choose(v); let nearer = 0; u.beds.forEach((b, i) => b.afar?.forEach((d, k) => { if (d < far[i][k]) nearer++ })); assert(nearer > 3, `${nearer} forms are nearer now`); u.choose({ ...v, pass: 'mirror' }); while (desk.length) work(); assert.equal(u.waiting, 0)
console.log(`nearest: ${all} forms of plants and a find 4 m away, which came as number ${before.length + 1}; after a walk, ${nearer} forms are needed sooner than before`); process.exit(0)
