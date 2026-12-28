// Lenses for the game view. Each of them makes one mechanism of the book visible in the world around the reader, who goes on walking meanwhile. A lens is a plain object:
//   key, title, chapter, icon      how it is called, where the book explains it, and a drawing for its button
//   says                           two or three sentences about what one sees
//   begin(k), end(k)               when it is put on, and when it is taken off. What it has changed in the world is put back
//   before(k, dt)                  before every picture, also while the world stands still
//   between(k, dt)                 after the world has gone on and before it is drawn
//   draw(k, g, dt)                 thin lines and small signs over the picture. g is a drawing in pixels of the page
//   controls(k)                    what stands in its card below the words
//   click(k), press(k, e)          somebody has clicked on the scene, or pressed a key that nobody else wants. True: it has been of use
// k knows the walk, and what a lens needs all the time: paper() says where a point of the world appears, things() who is in the picture, and tag() writes a word on a small plate.
import { el, icon, calm } from './lab.js'
import { walk as visit, reader } from './reverie.js'
import { shortWay } from './session.js'
import { mindsOf } from './circuit.js'
import { isLand, isWater, SKY } from './glance.js'
import { pageOf, signOf, markOf, shapeOf, thingOf, inBook, BUILT } from './logbook.js'
import { Kit, inked, round, hullOf, nameOf, ground, where, clamp, mix, plural, INK, PAPER, SUN, PINK, RED, TEAL } from './lenskit.js'
import { ways } from './lensways.js'
import { breath } from './lensbreath.js'
import { story } from './lensstory.js'
import { why } from './lenswhy.js'
import { eats } from './lenseats.js'
import { light } from './lenslight.js'
import { land } from './lensland.js'
import { drawn } from './lensdrawn.js'
import { sound } from './lenssound.js'
import { pointed, cross } from './aiming.js'

// The rule of a layer in words, as a piece of a sentence. How dense it is stands in a lambda, and nobody wants to read that here.
const rule = why => { const w = (why ?? 'grows where it likes').replace(/\s*How dense:.*$/s, '').replace(/\.\s*$/, ''); return `${w[0].toLowerCase()}${w.slice(1)}.` }

// ---------------------------------------------------------------- growth

// #region growth
// The layers of what grows. Everything that belongs to one is written smaller, down to nothing, and grows out of its root again while the reader pulls. The growing runs away from the feet of the reader.
const LEVELS = [['the land', []], ['giants', ['giant']], ['trees and rocks', ['tree', 'rock']], ['bushes', ['bush']], ['herbs', ['herb', 'hanging']], ['cover', ['cover']]], WAVE = 60
const growth = {
  key: 'growth', title: 'Growth', chapter: 25, icon: 'M9 16V7M9 11C9 8 6 7 3 7c0 3 2 5 6 5M9 8c0-3 3-5 6-5 0 4-3 6-6 6',
  says: 'Nobody has put these plants down one by one. They grow in layers, from large to small. Large ones take their room first, and small ones fill what is left.',
  begin(k) {
    const { stage, world, graph } = k, level = l => LEVELS.findIndex(([, sizes]) => sizes.includes(l.size)), layers = new Map(); k.roots = []; k.beds = []
    // What has grown: every size has a number on the card, from 0 to 1, and the card writes everything of that size smaller (planted.js). Here only the rows are looked at, for counting and for the circles.
    for (const l of world.grown?.layers ?? []) { const name = thingOf({ grown: true, name: l.name, kind: l.forms[0]?.name ?? l.name }).name, q = layers.get(name) ?? layers.set(name, { name, size: l.size, level: level(l), count: 0, why: null, all: [] }).get(name), n = l.rows.length / 10; if (n > (q.most ?? 0)) { q.most = n; q.why = l.why } q.count += n; q.all.push(l) }
    k.grown = world.grown ? stage.grown : null
    // Usual copies, for a world that is made of them: their rows are written here.
    const old = new Map((world.grown ? [] : world.layers ?? []).map(l => [l.name, { ...l, level: level(l) }])), rows = new Map(); for (const [n, l] of old) layers.set(n, l)
    if (old.size) for (const line of graph.tree.lines) for (const kid of line.kids) {
      const layer = old.get(kid.name.replace(/ spot$/, '')); if (!layer) continue; const m = kid.matrix, root = { x: m[12], y: m[13], z: m[14], layer }; k.roots.push(root)
      visit(kid, n => { if (!n.slot) return; const mesh = stage.meshes.get(n.slot[0]); if (!mesh) return; if (!rows.has(mesh)) rows.set(mesh, []); rows.get(mesh).push([n, root]) })
    }
    k.beds = [...rows].map(([mesh, list]) => { const a = (mesh.whole ?? mesh.geometry).attributes, keep = name => { const from = a[name].array, out = new Float32Array(4 * list.length); list.forEach(([n], q) => out.set(from.subarray(4 * n.slot[1], 4 * n.slot[1] + 4), 4 * q)); return out }; return { mesh, list, A: keep('iA'), B: keep('iB'), C: keep('iC'), shown: new Float32Array(list.length).fill(1), live: list.map(([n]) => n.live.length > 0 || !!n.stirs) } })
    k.stirs = k.beds.some(b => b.live.some(Boolean)); k.layers = [...layers.values()]; k.value = 5; k.goal = calm ? 5 : 0; k.pace = 3.4; k.show = calm ? 0 : 1; this.tell(k)
  },
  // How large is something at this distance, if the slider stands at v within its layer? It shoots a little beyond its size and comes back.
  size: (v, far) => { const t = clamp((v - .55 * Math.min(far, WAVE) / WAVE) / .45), s = t * t * (3 - 2 * t); return s + .22 * Math.sin(Math.PI * s) * s * (1 - s) },
  // The slider goes on in the time of the reader, also while the world stands still.
  before(k, dt) {
    if (k.goal !== null && !k.held) { const step = k.pace * dt; k.value = Math.abs(k.goal - k.value) <= step ? k.goal : k.value + Math.sign(k.goal - k.value) * step; if (k.value === k.goal) { k.goal = null; if (k.show === 1) { k.show = 2; k.rests = .9 } } if (k.slider) k.slider.value = k.value; this.tell(k) }
    if (k.show === 2 && (k.rests -= dt) < 0) { k.show = 0; k.goal = 5; k.pace = .5 } if (k.applied !== k.value) k.walk.actor.touch()
  },
  between(k) {
    if (k.grown && k.applied !== k.value) { LEVELS.forEach(([, sizes], i) => { for (const n of sizes) k.grown[n] = clamp(k.value - i + 1) }); k.stage.dirtyShadow = true } if (!k.beds.length) { k.applied = k.value; return }
    const [ex, , ez] = k.eye, still = k.applied === k.value && (k.value >= 5 || Math.hypot(ex - k.from[0], ez - k.from[1]) < .5); k.applied = k.value; if (still && (k.value >= 5 || !k.stirs)) return; if (!still) k.from = [ex, ez]
    for (const bed of k.beds) {
      const { attributes: a } = bed.mesh.whole ?? bed.mesh.geometry, A = a.iA.array, B = a.iB.array, C = a.iC.array; let from = Infinity, to = -1
      bed.list.forEach(([n, r], q) => {
        const s = this.size(clamp(k.value - r.layer.level + 1), Math.hypot(r.x - ex, r.z - ez)); if (!n.slot || Math.abs(s - bed.shown[q]) < .003 && !(bed.live[q] && s < .999)) return; bed.shown[q] = s; const i = 4 * n.slot[1], o = 4 * q
        if (bed.live[q]) { const m = n.matrix; bed.A.set([m[0], m[4], m[8], m[12]], o); bed.B.set([m[1], m[5], m[9], m[13]], o); bed.C.set([m[2], m[6], m[10], m[14]], o) }
        for (let c = 0; c < 3; c++) { A[i + c] = s * bed.A[o + c]; B[i + c] = s * bed.B[o + c]; C[i + c] = s * bed.C[o + c] } A[i + 3] = r.x + s * (bed.A[o + 3] - r.x); B[i + 3] = r.y + s * (bed.B[o + 3] - r.y); C[i + 3] = r.z + s * (bed.C[o + 3] - r.z); from = Math.min(from, n.slot[1]); to = Math.max(to, n.slot[1])
      })
      if (to >= 0) { k.stage.changed(bed.mesh, from, to, ['iA', 'iB', 'iC']); k.stage.dirtyShadow = true }
    }
    k.stage.flush()
  },
  end(k) { if (k.grown) for (const n in k.grown) k.grown[n] = 1; k.stage.dirtyShadow = true; k.value = 5; k.goal = null; k.held = false; k.applied = null; for (const bed of k.beds) bed.shown.fill(-1); this.between.call({ ...this, size: () => 1 }, k, 0) },
  // Around everything that has just come: the room that it has taken.
  draw(k, g) {
    const level = Math.ceil(k.value - 1e-6), part = k.value - level + 1; if (level < 1 || level > 5) return; const [ex, , ez] = k.eye, fresh = k.goal !== null || k.held, reach = [0, 60, 42, 24, 12, 8][level], much = fresh ? 1 : Math.max(0, 1 - (performance.now() - (k.rested ?? 0)) / 2600); if (fresh) k.rested = performance.now(); if (much <= 0) return
    // Which rows stand near? That is asked three times a second.
    if (k.grown && (k.near?.level !== level || performance.now() - k.near.at > 330)) { const list = []; for (const q of k.layers) if (q.level === level) for (const l of q.all) for (let i = 0; i < l.rows.length; i += 10) { const x = l.rows[i], z = l.rows[i + 2], d = Math.hypot(x - ex, z - ez); if (d < reach) { const look = l.looks?.[l.rows[i + 7]]; list.push({ x, z, d, layer: { level, apart: look ? 2 * clamp(look.crown * l.rows[i + 6] * .8, .2, 6) : null } }) } } list.sort((a, b) => a.d - b.d); k.near = { level, at: performance.now(), list: list.slice(0, 140) } }
    for (const r of k.grown ? k.near.list : k.roots) { if (r.layer.level !== level) continue; const far = Math.hypot(r.x - ex, r.z - ez); if (far > reach) continue; const s = this.size(clamp(part), far); if (s < .03) continue; if (level < 4) { const p = k.paper([r.x, Math.max(k.ground(r.x, r.z), k.level) + .4, r.z]); if (p[2] < .5 || p[0] < 0 || p[0] > k.W || k.before(p, 2.5) !== null) continue } k.circle(g, [r.x, r.z], r.layer.apart ? Math.min(r.layer.apart / 2, [0, 3.6, 2.6, 1.3, .6, .32][level]) * Math.min(1, s) : .6, SUN, level < 4 ? 2 : 1.2, { alpha: much * (1 - far / reach * .7), halo: level < 4 ? 2.4 : 1.6 }) }
  },
  tell(k) {
    if (!k.words) return; const level = clamp(Math.ceil(k.value - 1e-6), 0, 5), key = `${level}`; k.names.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === level)); b.classList.toggle('past', i <= k.value + 1e-6) }); if (key === k.told) return; k.told = key
    const mine = k.layers.filter(l => l.level === level).sort((a, b) => b.count - a.count), all = mine.reduce((s, l) => s + l.count, 0)
    k.words.replaceChildren(el('p', {}, level ? el('b', {}, plural(all, 'thing')) : el('b', {}, 'The land alone.'), level ? ' in this layer, everywhere in this world.' : ' This is what everything else begins with. Pull the slider, and see what comes.'), ...mine.slice(0, 3).map(l => el('p', { class: 'x-rule' }, shapeOf(signOf(l.name) ?? signOf(l.as), {}, true), el('span', {}, el('b', {}, pageOf(l.name)?.title ?? pageOf(l.as)?.title ?? l.name), ` ${rule(l.why)}`))))
  },
  controls(k) {
    k.slider = el('input', { type: 'range', min: 0, max: 5, step: .01, 'aria-label': 'How many layers have grown', oninput: () => { k.goal = null; k.show = 0; k.held = true; k.value = +k.slider.value; this.tell(k) }, onchange: () => { k.held = false; k.rested = performance.now() } }); k.slider.value = k.value
    k.names = LEVELS.map(([name], i) => el('button', { type: 'button', onclick: () => { k.show = 0; k.goal = i; k.pace = calm ? 99 : Math.max(.6, Math.abs(i - k.value) / 2.4) } }, name)); k.words = el('div', { class: 'x-says' })
    const play = el('button', { type: 'button', class: 'x-play', 'aria-label': 'Let everything grow once more', title: 'Let everything grow once more', onclick: () => { k.value = 0; k.goal = 5; k.show = 0; k.pace = .5 } }, icon('M5 3l10 6-10 6z')); const box = el('div', { class: 'x-growth' }, el('div', { class: 'x-pull' }, play, k.slider), el('div', { class: 'x-levels' }, ...k.names), k.words); k.told = null; this.tell(k); return box
  },
  press(k, e) { const by = { '[': -1, ']': 1 }[e.key]; if (!by) return false; k.show = 0; k.goal = clamp(Math.round(k.value + by * .51), 0, 5); k.pace = calm ? 99 : .8; return true },
}
// #endregion

// ---------------------------------------------------------------- minds

// #region minds
// What does somebody want at this moment? Whoever lives by a circuit can be asked. All others say it with what stands on them: a goal, a stomach, a seat.
const HOPES = { eats: 'to eat', goes: 'to go on', rests: 'to rest', sits: 'to sit here', flies: 'to a seat', flees: 'away from you', drifts: 'with the wind', greets: 'to greet you', blinks: 'to blink' }
export function mindOf(node) {
  const { self } = node, minds = mindsOf(node), v = self.velocity ?? { x: 0, z: 0 }
  if (minds.length) { const feels = minds.flatMap(({ circuit: s, mind: m }) => s.senses.map(q => [q.name, m.now[q.name] ?? 0])), wants = minds.flatMap(({ mind: m }) => m.urges.map(u => [u.name, Math.abs(u.size), u])).sort((a, b) => b[1] - a[1]), sum = minds.reduce((a, { mind: m }) => ({ x: a.x + m.sum.x, z: a.z + m.sum.z }), { x: 0, z: 0 }), does = minds.flatMap(({ circuit: s, mind: m }) => s.deeds.filter(q => m.does[q.name]).map(q => q.name)); return { circuit: true, word: wants[0]?.[1] > .04 ? wants[0][0] : does[0] ?? 'nothing', much: clamp(wants[0]?.[1] ?? 0), way: sum, feels, wants: wants.map(([n, s]) => [n, s]), fear: feels.find(([n]) => n === 'fear')?.[1] ?? 0 } }
  const goal = self.goal && { x: self.goal.x - self.at.x, z: self.goal.z - self.at.z }, fear = self.fear ?? 0, feels = Object.entries({ fear, 'a full stomach': self.full, trust: self.trust }).filter(([, q]) => q !== undefined && (q > 0 || self.full !== undefined)), word = fear > .25 ? 'flees' : self.sitting ? 'rests' : self.seat ? 'flies' : self.greets > .4 ? 'greets' : self.sits > .4 ? 'sits' : self.sailing !== undefined || self.wind !== undefined ? 'drifts' : goal ? 'goes' : self.eating > .4 ? 'eats' : Math.hypot(v.x, v.z) > .15 ? 'goes' : null
  return word && { circuit: false, word: HOPES[word], much: fear > .25 ? fear : goal ? .6 : .35, way: goal ?? { x: v.x, z: v.z }, feels, wants: [[HOPES[word], fear > .25 ? fear : goal ? .6 : .35]], fear }
}
const minds = {
  key: 'minds', title: 'Minds', chapter: 15, icon: 'M9 2C5 2 2 4.6 2 8c0 2 1 3.6 2.6 4.6L4 16l3.6-2.2c.5 0 .9.1 1.4.1 4 0 7-2.6 7-6S13 2 9 2zM6 8h.01M9 8h.01M12 8h.01',
  says: 'Every animal feels a few things and has a few urges, each as an arrow with a length. It goes where the sum of all arrows points. Come near one of them, and see what changes.',
  begin(k) { k.tall = new Map() },
  draw(k, g) {
    const { session, eye, world } = k, near = []; if (!session) return
    for (const n of session.agents) { if (!n.self || n === k.walk.guest_) continue; const { x, y, z } = n.self.at, far = Math.hypot(x - eye[0], z - eye[2]); if (far > 46 || y < -500) continue; const thing = thingOf(n); if (!thing || thing.node !== n) continue; near.push({ n, far, x, y, z, thing }) } near.sort((a, b) => a.far - b.far)
    // The marks that they leave on the ground, as far as somebody reads them.
    for (const field of world.scents ?? []) { const f = reader(field), R = 13; for (let i = -R; i <= R; i += .75) for (let j = -R; j <= R; j += .75) { const X = Math.round((eye[0] + i) / .75) * .75, Z = Math.round((eye[2] + j) / .75) * .75, s = f(X, Z); if (s < .04) continue; const p = k.paper([X, k.ground(X, Z) + .05, Z]); if (p[2] < .4 || k.before(p, .8)) continue; g.globalAlpha = clamp(s) * .8; g.beginPath(); g.ellipse(p[0], p[1], clamp(90 * s / p[2], 1, 9), clamp(40 * s / p[2], .6, 5), 0, 0, 7); g.fillStyle = PINK; g.fill() } } g.globalAlpha = 1
    this.tell(k, near); const shown = []; for (const q of near) { const m = mindOf(q.n); if (!m) continue; const high = k.tall.get(q.thing.name) ?? k.tall.set(q.thing.name, highOf(k, q.n)).get(q.thing.name), head = k.paper([q.x, q.y + high + .25, q.z]), foot = k.paper([q.x, q.y + .06, q.z]); if (head[2] < .5 || head[0] < -60 || head[0] > k.W + 60 || head[1] > k.H + 40) continue; const hidden = k.before(k.paper([q.x, q.y + high * .5, q.z]), 1.4 + .5 * high) !== null; shown.push({ ...q, m, head, foot, high, hidden }) }
    // Whom does the reader look at? The one that is nearest to the middle of the picture, or to the pointer.
    const [ax, ay] = k.aim; let focus = null, least = Math.min(k.W, k.H) * .34; for (const q of shown) { if (q.hidden || q.far > 30) continue; const d = Math.hypot(q.head[0] - ax, (q.head[1] + q.foot[1]) / 2 - ay) + q.far * 3; if (d < least) { least = d; focus = q } }
    for (const q of [...shown].reverse()) {
      const { m, foot, head } = q, long = Math.hypot(m.way.x, m.way.z), a = q.hidden ? .3 : 1; g.globalAlpha = a
      if (long > .05 && foot[2] > .4) { const reach = (.8 + 1.7 * clamp(m.much)) * clamp(q.high, .5, 2.4) / long, tip = k.paper([q.x + m.way.x * reach, Math.max(k.ground(q.x + m.way.x * reach, q.z + m.way.z * reach), q.y > k.ground(q.x, q.z) + 1 ? q.y : -99) + .08, q.z + m.way.z * reach]); if (tip[2] > .3) dart(g, foot, tip, m.fear > .25 ? PINK : SUN, clamp(26 / q.far, 1.8, 4)) }
      if (q !== focus && (q.far > 24 || q.hidden || shown.indexOf(q) > 8)) { g.beginPath(); g.arc(head[0], head[1], 4, 0, 7); g.fillStyle = m.fear > .25 ? PINK : SUN; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); continue }
      if (q === focus) continue; const [x, y, w, h] = k.tag(g, m.word, head[0], head[1] - 16, { size: 13 }); g.fillStyle = m.fear > .25 ? PINK : SUN; g.fillRect(x + 1, y + h - 4, (w - 2) * clamp(m.much), 3)
    }
    g.globalAlpha = 1; if (focus) panel(k, g, focus)
    // Nobody in the picture: a small plate at the edge says where the nearest one is.
    if (!shown.length && near.length) { const q = near[0], a = shortWay(Math.atan2(q.x - eye[0], q.z - eye[2]) - k.walk.at.turn), left = a > 0, y = k.H * .42, [x, , w] = k.tag(g, nameOf(q.thing), left ? 34 : k.W - 34, y, { size: 13, align: left ? 'left' : 'right', small: `${Math.round(q.far)} m`, sign: signOf(q.thing.name) }), t = left ? x - 8 : x + w + 8, s = left ? -1 : 1; g.beginPath(); g.moveTo(t + 13 * s, y); g.lineTo(t, y - 9); g.lineTo(t, y + 9); g.closePath(); g.fillStyle = SUN; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke() }
  },
  tell(k, near) {
    const now = performance.now(); if (!k.words || now - (k.wrote ?? -1e9) < 700) return; k.wrote = now; const all = k.session.agents.filter(n => n.self && thingOf(n)?.node === n && n.self.at.y > -500), kinds = new Set(all.map(n => thingOf(n).name)).size, q = near.find(n => mindOf(n.n)), text = q ? [nameOf(q.thing), ` is the nearest one, ${Math.max(1, Math.round(q.far))} m ${where(shortWay(Math.atan2(q.x - k.eye[0], q.z - k.eye[2]) - k.walk.at.turn))}. What it wants most is ${withoutThe(mindOf(q.n).word)}.`] : ['Nobody', ' is near.']
    k.words.replaceChildren(el('p', {}, el('b', {}, text[0]), text[1]), el('p', { class: 'x-by' }, `${plural(all.length, 'animal')} of ${plural(kinds, 'kind')} live in this world at the moment. Behind a hill they go on as well.`))
  },
  controls(k) { k.words = el('div', { class: 'x-says' }); return k.words },
}
const withoutThe = word => /^(to|away|with|nothing)\b/.test(word) ? word : `“${word}”`
// #endregion
function highOf(k, node) { let top = 0; const y = node.matrix[13]; visit(node, n => { if (!n.shape) return; const m = n.matrix, p = n.shape.mesh().position; for (let i = 0; i < p.length; i += 30) top = Math.max(top, m[1] * p[i] + m[5] * p[i + 1] + m[9] * p[i + 2] + m[13] - y) }); return clamp(top, .2, 14) }
function dart(g, [x, y], [u, v], color, wide) { const a = Math.atan2(v - y, u - x), r = 4 + wide * 1.7, far = Math.hypot(u - x, v - y); if (far < 5) return; inked(g, wide, color, g => { g.moveTo(x, y); g.lineTo(u, v); g.moveTo(u - r * Math.cos(a - .5), v - r * Math.sin(a - .5)); g.lineTo(u, v); g.lineTo(u - r * Math.cos(a + .5), v - r * Math.sin(a + .5)) }) }
// Everything that one of them feels and wants, beside it.
function panel(k, g, { m, head, foot, thing, high }) {
  const rows = [...m.feels.length ? [['It feels']] : [], ...m.feels.slice(0, 4), ['It wants'], ...m.wants.filter(([, s], i) => i < 5 || s > .05).slice(0, 5)], W = 208, H = 34 + rows.length * 19, tall = Math.abs(foot[1] - head[1]), side = head[0] < k.W * .56 ? 1 : -1, x = clamp(head[0] + side * (26 + tall * .45) + (side < 0 ? -W : 0), 8, k.W - W - 8), y = clamp((head[1] + foot[1]) / 2 - H / 2, 54, k.H - H - 84)
  inked(g, 1.6, PAPER, g => { g.moveTo(head[0] + side * 6, (head[1] + foot[1]) / 2); g.lineTo(side > 0 ? x : x + W, y + 16) }); g.fillStyle = PAPER; g.fillRect(x, y, W, H); g.lineWidth = 2.5; g.strokeStyle = INK; g.strokeRect(x, y, W, H); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = INK; g.font = '800 16px Syne, sans-serif'; g.fillText(nameOf(thing), x + 10, y + 17); k.boxes.push([x, y, W, H])
  let q = y + 40, wants = false; for (const [name, v] of rows) { if (v === undefined) { g.font = '600 12px Syne, sans-serif'; g.fillStyle = '#5b5478'; g.fillText(name, x + 10, q); wants = name === 'It wants' } else { g.font = '500 13px Literata, serif'; g.fillStyle = INK; g.fillText(name, x + 10, q); g.fillStyle = '#e9e2cf'; g.fillRect(x + W - 82, q - 5, 72, 9); g.fillStyle = wants ? SUN : name === 'fear' ? PINK : '#59b8d8'; g.fillRect(x + W - 82, q - 5, 72 * clamp(v), 9); g.lineWidth = 1.2; g.strokeStyle = INK; g.strokeRect(x + W - 82, q - 5, 72, 9) } q += 19 }
}

// ---------------------------------------------------------------- views

// #region views
// What does this picture consist of? The glance says for every cell who is there and how far away. From that follow the three things that a composed view has: a large shape, a dark and near frame, and a calm place.
export function composed(seen, { who, wonders }) {
  const { wide, high, far } = seen, n = wide * high, kind = new Uint8Array(n), count = new Map()
  for (let k = 0; k < n; k++) { const d = far[k], id = seen.who[k]; kind[k] = d > SKY ? 1 : isLand(id) || isWater(id) ? 2 : d < 7.5 ? 3 : 4; if (kind[k] === 4) { const node = who.get(id); if (node) { let a = thingOf(node.node ?? node)?.node; if (a) count.set(a, (count.get(a) ?? 0) + 1) } } }
  // The large shape: a wonder counts three times, because it is what one goes for.
  let shape = null, most = 40; for (const [node, c] of count) { const worth = c * (wonders.has(node) ? 3 : 1); if (worth > most) { most = worth; shape = node } }
  // The calm place: the largest rectangle of cells in which nothing stands, for whoever looks at sky, land or water.
  const rise = new Int16Array(wide); let calmest = null; for (let j = 1; j < high - 1; j++) for (let i = 0, stack = []; i <= wide; i++) { const h = i < wide ? (rise[i] = kind[j * wide + i] === 1 || kind[j * wide + i] === 2 ? rise[i] + 1 : 0) : 0; let from = i; while (stack.length && stack.at(-1)[1] >= h) { const [a, b] = stack.pop(), size = Math.min(b, 1.2 * (i - a)) * (i - a); if (b > 3 && i - a > 6 && (!calmest || size > calmest.size)) calmest = { size, x: a, y: j - b + 1, w: i - a, h: b }; from = a } stack.push([from, h]) }
  const near = kind.reduce((s, q) => s + (q === 3), 0) / n; return { kind, shape, calm: calmest, near, open: kind.reduce((s, q) => s + (q < 3), 0) / n }
}
const views = {
  key: 'views', title: 'Views', chapter: 8, icon: 'M1 9s3-5.5 8-5.5S17 9 17 9s-3 5.5-8 5.5S1 9 1 9zM9 6.6a2.4 2.4 0 1 0 .01 0',
  says: 'A thread leads to every wonder of this world. Where a thread is broken, something stands in between. The picture itself is measured, too: what is large in it, what frames it, and where the eye can rest.',
  draw(k, g) {
    const { world, walk, eye } = k, { W, H } = k, from = [W / 2, H + 6], book = walk.book, seen = k.sees?.seen, now = performance.now(), nodes = k.nodes && now - k.noded < 1500 ? k.nodes : (k.noded = now, k.nodes = new Map(world.wonders.map(w => [walk.nodeOf(w), w]).filter(([n]) => n)))
    if (seen && k.of !== seen) { k.of = seen; const c = composed(seen, { who: k.sees.who, wonders: nodes }); k.now = c; k.stays = k.last?.shape === c.shape ? (k.stays ?? 0) + 1 : 0; k.last = c } const c = k.now, X = W / (seen?.wide ?? 1), Y = H / (seen?.high ?? 1), fresh = seen && now - seen.at < 1200; let loop = null
    if (c && fresh) {
      // The frame: whatever is dark and near, with strokes over it.
      if (c.near > .02 && c.near < .7) { g.save(); g.beginPath(); for (let j = 0; j < seen.high; j++) for (let i = 0; i < seen.wide;) { if (c.kind[j * seen.wide + i] !== 3) { i++; continue } let e = i; while (e < seen.wide && c.kind[j * seen.wide + e] === 3) e++; g.rect(i * X, j * Y, (e - i) * X, Y + .5); i = e } g.clip(); g.strokeStyle = TEAL; g.globalAlpha = .75; g.lineWidth = 1.4; g.beginPath(); for (let q = -H; q < W; q += 13) { g.moveTo(q, H); g.lineTo(q + H, 0) } g.stroke(); g.restore() }
      if (c.calm) { const { x, y, w, h } = c.calm, q = k.rest ??= [x, y, w, h]; [x, y, w, h].forEach((v, i) => { q[i] += (v - q[i]) * .12 }); const a = [q[0] * X + 9, q[1] * Y + 9, q[2] * X - 18, q[3] * Y - 18]; if (a[2] > 60 && a[3] > 40) { inked(g, 1.4, PAPER, g => g.roundRect(...a, 14), { dash: [2, 9], alpha: .9 }); word(g, 'calm', a[0] + a[2] / 2, a[1] + a[3] / 2, 15, .85) } }
      if (c.shape && k.stays > 0 && (c.shape.grown || k.graph.find(c.shape.name).length)) { const line = k.outline(c.shape, 14); if (line.length > 3) { inked(g, 2.4, SUN, g => round(g, line)); loop = [c.shape, line] } }
      g.globalAlpha = 1
    }
    // The threads. They begin at the feet of the reader and end at the top of what they lead to: at most six, first those that can be seen. Whatever has not been found yet shows only its shape.
    const all = []; for (const w of world.wonders) {
      const x = w.at[0], z = w.at[1], y = Math.max(k.ground(x, z), k.level), top = k.paper([x, y + w.high * .92, z]), far = Math.hypot(x - eye[0], z - eye[2]), ahead = Math.abs(shortWay(Math.atan2(x - eye[0], z - eye[2]) - Math.atan2(k.stage.eyes.look[0] - eye[0], k.stage.eyes.look[2] - eye[2]))); if (top[2] < .5 || ahead > 1.3 || top[0] < 10 || top[0] > W - 10 || far < 4) continue
      const heights = [.92, .6, .3].map(q => k.paper([x, y + w.high * q, z])), open = heights.filter(p => k.before(p, w.high * .6 + 1.5) === null), by = open.length ? null : k.before(heights[1], w.high * .6 + 1.5); all.push({ w, far, open: open.length > 0, by, end: open[0] ?? heights[0] })
    }
    all.sort((a, b) => b.open - a.open || a.far - b.far); for (const { w, far, open, by, end } of all.slice(0, 6).sort((a, b) => b.far - a.far)) {
      const ty = clamp(end[1], 92, H - 120), bend = [mix(from[0], end[0], .5), Math.max(ty + 60, mix(H, ty, .42))]; inked(g, open ? 1.8 : 1.3, open ? PAPER : '#cfc7e8', g => { g.moveTo(...from); g.quadraticCurveTo(...bend, end[0], ty) }, { dash: open ? null : [7, 9], alpha: open ? 1 : .8, fade: [H, mix(H, ty, .5)] })
    }
    for (const { w, far, open, by, end } of all.slice(0, 6)) {
      const ty = clamp(end[1], 92, H - 120); g.beginPath(); g.arc(end[0], ty, 4.5, 0, 7); g.fillStyle = open ? SUN : PAPER; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); k.tag(g, book.has('wonders', w.key) ? w.title : '', end[0], ty - 26, { size: 13, sign: markOf(w), small: open ? `${Math.round(far)} m, ${share(w.high, far, k)}` : `${Math.round(far)} m, behind ${by === null ? 'the land' : withThe(k.who(by))}` })
    }
    if (loop) { const [node, line] = loop, inside = line.filter(q => q[0] > 90 && q[0] < W - 90 && q[1] > 100 && q[1] < H - 60), at = inside.sort((a, b) => b[1] - a[1])[0]; if (at) k.tag(g, nameOf(thingOf(node)), at[0], at[1] + 4, { size: 13, ground: SUN, small: 'the large shape' }) }
    // Does somebody stand at one of the composed views?
    const v = (world.vistas ?? []).map(q => ({ q, d: Math.hypot(q.from[0] - eye[0], q.from[2] - eye[2]) })).sort((a, b) => a.d - b.d)[0]; if (v && v.d < 26) { const p = k.paper([v.q.from[0], k.ground(v.q.from[0], v.q.from[2]) + .05, v.q.from[2]]); if (v.d > 2.2 && p[2] > .5) { k.circle(g, [v.q.from[0], v.q.from[2]], .8, RED, 2.4); if (p[0] > 0 && p[0] < W) k.tag(g, 'A composed view', p[0], p[1] - 22, { size: 13, small: 'Stand here' }) } }
    const view = v && v.d < 3 ? v.q : null; if (view?.key !== k.view) { k.view = view?.key; if (k.words) k.words.replaceChildren(el('p', {}, ...view ? [el('b', {}, `${view.title}. `), `The large shape is ${withThe(world.wonders.find(w => w.key === view.shape)?.title ?? view.shape)}. The frame: ${view.frame}. The eye rests on ${view.calm}.`] : ['Yellow is the large shape, green strokes are the frame, and dots go around the calmest place. Some spots of this world were composed. They have a red ring.'])) }
  },
  controls(k) { k.words = el('div', { class: 'x-says' }); k.view = ''; return k.words },
}
// #endregion
const withThe = name => /^(the|a|an|something)\b/i.test(name) ? name[0].toLowerCase() + name.slice(1) : /^[A-Z][a-z]+ [A-Z]/.test(name) ? name : `the ${name}`, share = (high, far, k) => { const tall = high / (2 * far * Math.tan(k.stage.camera.fov * Math.PI / 360)); return tall > .5 ? 'more than half as high as the picture' : tall > .22 ? 'a third of the picture' : tall > .1 ? 'as high as a hand' : 'as high as a thumb' }
const word = (g, text, x, y, size, alpha = 1) => { g.save(); g.globalAlpha *= alpha; g.font = `italic 500 ${size}px Literata, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = INK; g.strokeText(text, x, y); g.fillStyle = PAPER; g.fillText(text, x, y); g.restore() }

// ---------------------------------------------------------------- names

// #region names
// Point at something, and it says what it is: its name, its place in the description, and who has put it there. Three by three points of the picture are read back, around the pointer.
const names = {
  key: 'names', title: 'Names', chapter: 21, icon: 'M2 3h7l7 7-6.5 6L2 9zM6 6.4a.8.8 0 1 0 .01 0',
  says: 'Point at something. It says what it is called, where it stands in the description of this world, and which rule has put it there.',
  begin(k) { k.last = null },
  draw(k, g) {
    const { W, H } = k, { key } = pointed(k) ?? {}; if (k.hit && key !== k.key) { k.key = key; this.tell(k) }
    const { hit } = k; if (hit?.thing) { const line = k.outline(hit.thing.node, 11); if (line.length > 3) { inked(g, 2.6, SUN, g => round(g, line)); const piece = hit.node; if (piece !== hit.thing.node && piece?.shape) { const own = hullOf(k.corners(piece, 60), 4); if (own.length > 3) inked(g, 1.6, PINK, g => round(g, own)) } const top = line.reduce((a, b) => b[1] < a[1] ? b : a), page = pageOf(hit.thing.name); k.tag(g, nameOf(hit.thing), clamp(top[0], 90, W - 90), clamp(top[1] - 20, 64, H - 40), { size: 16, small: `${hit.far < 10 ? hit.far.toFixed(1) : Math.round(hit.far)} m away${page?.group === 'lives' ? ', alive' : ''}` }) } }
    cross(k, g)
  },
  tell(k) {
    const { hit, world, walk } = k; if (!k.words) return; const chip = t => el('span', { class: 'x-chip' }, t), at = walk.at
    if (!hit.thing) { const r = world.regions.find(q => q.key === world.region(at.x, at.z)), what = hit.far > SKY ? ['The sky', 'It is not a thing. Every point of it is worked out from the direction in which one looks: the hour, the sun, the far hills.'] : isWater(hit.id) ? ['Water', 'One flat surface at the height of the sea. The mirror image in it is the world once more, upside down.'] : ['The land', `One function that gives a height for every point. Here it is ${(k.ground(at.x, at.z) - Math.max(-9, k.level)).toFixed(1)} m above the water${r ? `, in the region ${r.title}` : ''}.`]; k.words.replaceChildren(el('p', {}, el('b', {}, `${what[0]}. `), what[1])); return }
    const { thing, node } = hit, page = pageOf(thing.name), layer = thing.node.layer ?? (world.layers ?? []).find(l => l.name === thing.node.name.replace(/ spot$/, '') || l.name === thing.node.up?.name.replace(/ spot$/, '')), wonder = world.wonders.find(w => walk.nodeOf(w) === thing.node), steps = thing.node.grown ? [world.regions.find(r => r.key === thing.node.region)?.title ?? 'world', thing.node.name, `row ${thing.node.row + 1}`] : node.path.split('/').slice(1).map(s => { const [n, i] = s.split('#'); return i === undefined ? n : `${n.replace(/~\d+$/, '').replace(/ spot$/, '')} ${/^\d+$/.test(i) ? +i + 1 : i}` }).filter((s, i, all) => i === 0 || s.split(' ')[0] !== all[i - 1].split(' ')[0]).slice(0, 7)
    k.words.replaceChildren(el('p', {}, el('b', {}, `${nameOf(thing)}. `), wonder?.says ?? page?.text ?? BUILT[thing.name]?.text ?? 'Nobody has written about it yet.'), el('p', { class: 'x-path' }, ...steps.flatMap((s, i) => i ? [' › ', chip(s)] : [chip(s)])), el('p', { class: 'x-by' }, layer ? el('span', {}, el('b', {}, `Layer “${layer.size}”. `), rule(layer.why).replace(/^./, c => c.toUpperCase())) : wonder ? 'It stands here because the atlas says so. On the desk you can carry it elsewhere.' : page?.group === 'lives' ? 'It was born here, and has gone on by itself since then.' : 'A line of the description has put it here.'))
  },
  controls(k) { k.words = el('div', { class: 'x-says' }); if (k.hit) this.tell(k); return k.words },
}
// #endregion

// ---------------------------------------------------------------- the row of lenses

export const LENSES = [why, breath, story, growth, minds, eats, ways, land, light, sound, names, views, drawn]
export class Lenses {
  constructor(walk) {
    this.walk = walk; this.on = false; this.active = null; this.kit = null
    this.buttons = LENSES.map(l => el('button', { type: 'button', class: 'x-lens', 'aria-pressed': 'false', onclick: () => { this.choose(this.active === l ? null : l); walk.hold() } }, icon(l.icon), el('span', {}, l.short ?? l.title)))
    this.card = el('div', { class: 'x-card', hidden: '', role: 'region', 'aria-label': 'About this lens' }); this.row = el('div', { class: 'x-row', role: 'group', 'aria-label': 'Lenses' }, ...this.buttons); this.el = el('div', { class: 'x-lenses', hidden: '' }, this.card, this.row)
  }
  open(on) { this.on = on; this.el.hidden = !on; this.walk.tools.lens.setAttribute('aria-pressed', on); this.walk.el.classList.toggle('x-studies', on); if (!on) this.choose(null); else if (!this.active) this.choose(LENSES.find(l => l.key === this.latest) ?? LENSES[0]) }
  // The question "Why?" has a key of its own.
  ask() { this.on || this.open(true); if (this.active !== why) this.choose(why) }
  choose(lens) {
    if (this.active) { try { this.active.end?.(this.kit) } catch (e) { console.error(e) } this.kit.stage.dirtyShadow = true } this.active = lens; this.kit = lens ? new Kit(this.walk) : null; this.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(LENSES[i] === lens))); this.card.hidden = !lens; this.walk.el.classList.toggle('x-looks', !!lens); this.walk.actor.who.between = lens?.between ? dt => lens.between(this.kit, dt) : null; this.walk.actor.touch(); if (!lens) return
    this.card.classList.remove('x-telling'); this.latest = lens.key; lens.begin?.(this.kit); const { chapter } = lens
    this.card.replaceChildren(el('header', {}, icon(lens.icon), el('h2', {}, lens.title), inBook(chapter) ? el('a', { href: `#chapter-${chapter}`, onclick: e => { e.preventDefault(); this.walk.explore.chapter(chapter) } }, `Chapter ${chapter}`) : ''), el('p', { class: 'x-about' }, lens.says), ...lens.controls ? [lens.controls(this.kit)] : [])
  }
  before(dt) { this.active?.before?.(this.kit, dt) }
  draw(g, W, H, dt) { const { kit, active } = this; if (!active || !kit.stage.eyes) return; Object.assign(kit, { W, H }); kit.boxes = [...kit.taken]; g.save(); try { active.draw?.(kit, g, dt) } catch (e) { if (this.fault !== e.message) console.error(e); this.fault = e.message } g.restore() }
  key(e) { if (!this.on) return false; const n = +e.key; if (e.key !== ' ' && n >= 5 && n - 5 < LENSES.length) { this.choose(LENSES[n - 5]); return true } return this.active?.press?.(this.kit, e) ?? false }
  end() { if (this.active) this.choose(null) }
}
