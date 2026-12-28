// The lens "Light": the way of the sun over this island, and how long a shadow is. The sun is a function of the hour, so the lens can draw all hours at once.
import { el } from './lab.js'
import { sunAt } from './world-scene.js'
import { sheetOf } from './drawnmap.js'
import { pointed, cross } from './aiming.js'
import { BUILT } from './logbook.js'
import { inked, round, nameOf, INK, PAPER, SUN } from './lenskit.js'

const DEGREE = Math.PI / 180, RISE = 5.6, SET = 19.2, WINDS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest']
// From where does the light come at this hour? As a direction of length one, and how high it stands, in degrees.
const lightAt = (hour, turned = 0) => { const [turn, height] = sunAt(hour, turned), a = turn * DEGREE, h = height * DEGREE; return { to: [Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)], height } }
// Where does the shadow of a point fall? Along the light, down to the ground.
const shadowOf = (k, [x, y, z], to) => { for (let t = .2; t < 260; t += Math.max(.2, t * .03)) { const X = x - to[0] * t, Y = y - to[1] * t, Z = z - to[2] * t, h = Math.max(k.walk.height(X, Z), k.level); if (Y <= h) return [X, h, Z] } return null }

// #region light
export const light = {
  key: 'light', title: 'Light', chapter: 16, icon: 'M9 5.500a3.500 3.500 0 1 0 .01 0M9 1v1.500M9 15.500V17M1 9h1.500M15.500 9H17M3.300 3.300l1.100 1.100M13.600 13.600l1.100 1.100M3.300 14.700l1.100-1.100M13.600 4.400l1.100-1.100',
  says: 'The sun goes the same way every day, and the hour says where it stands. The yellow line is its whole way. Point at something, and you see how high it is, and how far its shadow reaches.',
  begin(k) { k.asked = -1e9 },
  draw(k, g) {
    const { walk, W, H, eye: [ex, ey, ez] } = k, { hour } = walk, { turn } = sheetOf(k.world), night = hour < RISE - .4 || hour > SET + .4, sky = to => k.paper([ex + to[0] * 700, ey + to[1] * 700, ez + to[2] * 700]), now = lightAt(hour, turn), seen = p => p[2] > 1 && p[0] > -40 && p[0] < W + 40 && p[1] > -40 && p[1] < H + 40
    // The way of the sun, or at night that of the moon, with a number at every full hour.
    const [from, to] = night ? [SET + .6, RISE + 24 - .6] : [RISE, SET], color = night ? PAPER : SUN, line = []; for (let t = from; t <= to + .01; t += .2) line.push(sky(lightAt(t, turn).to))
    for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]]; if (a[2] > 1 && b[2] > 1 && Math.hypot(a[0] - b[0], a[1] - b[1]) < W) inked(g, k.before(a, 60) !== null ? 1 : 2.4, color, g => { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]) }, { alpha: k.before(a, 60) !== null ? .3 : 1 }) }
    for (let h = Math.ceil(from); h <= to; h++) { const p = sky(lightAt(h, turn).to); if (!seen(p) || k.before(p, 60) !== null) continue; g.beginPath(); g.arc(p[0], p[1], 11, 0, 7); g.fillStyle = PAPER; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); g.fillStyle = INK; g.font = '700 11px Syne, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(h % 24, p[0], p[1] + .5) }
    { const p = sky(now.to); if (seen(p)) { inked(g, 3, color, g => g.arc(p[0], p[1], 19, 0, 7)); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; inked(g, 2.4, color, g => { g.moveTo(p[0] + 24 * Math.cos(a), p[1] + 24 * Math.sin(a)); g.lineTo(p[0] + 32 * Math.cos(a), p[1] + 32 * Math.sin(a)) }) } } }
    // What somebody points at: from its top along the light down to the ground.
    const hit = pointed(k); if (hit?.thing && hit.thing.node.name !== 'traveler' && !(hit.thing.name in BUILT)) {
      const n = hit.thing.node, ball = walk.ballOf(n), foot = n.grown ? [n.matrix[12], n.matrix[13] + (n.low ?? 0), n.matrix[14]] : [ball.at[0], Math.max(walk.height(ball.at[0], ball.at[2]), ball.at[1] - ball.r), ball.at[2]], top = n.grown ? [foot[0], n.matrix[13] + n.high, foot[2]] : [ball.at[0], ball.at[1] + ball.r * .8, ball.at[2]], high = top[1] - foot[1], tip = high > .15 && shadowOf(k, top, now.to), outline = k.outline(n, 9); if (outline.length > 3) inked(g, 2, SUN, g => round(g, outline))
      if (tip) { const [a, b, c] = [top, tip, foot].map(k.paper.bind(k)); if (a[2] > .5 && b[2] > .5) inked(g, 1.8, SUN, g => { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]) }, { dash: [7, 6] }); if (b[2] > .5 && c[2] > .5) inked(g, 3.4, PAPER, g => { g.moveTo(c[0], c[1]); g.lineTo(b[0], b[1]) }); const long = Math.hypot(tip[0] - foot[0], tip[2] - foot[2]); k.shade = { name: nameOf(hit.thing), high, long }; if (b[2] > .5) k.tag(g, `${long.toFixed(long < 10 ? 1 : 0)} m`, b[0], b[1] + 6, { size: 13, small: 'its shadow' }); if (a[2] > .5) k.tag(g, `${high.toFixed(high < 10 ? 1 : 0)} m`, a[0], a[1] - 22, { size: 13, small: nameOf(hit.thing) }) } else k.shade = null
    } else k.shade = null
    cross(k, g); if (performance.now() - k.asked > 300) { k.asked = performance.now(); this.tell(k, now, night) }
  },
  tell(k, { to, height }, night) {
    if (!k.words) return; const wind = WINDS[Math.round(((Math.atan2(to[0], -to[2]) / DEGREE + sheetOf(k.world).turn + 720) % 360) / 45) % 8], times = 1 / Math.tan(Math.max(2, height) * DEGREE); k.words.replaceChildren(el('p', {}, el('b', {}, night ? 'The moon' : 'The sun'), ` stands in the ${wind}, ${Math.round(height)}° above the sea. `, times > 1.15 ? `Shadows are ${times.toFixed(1)} times as long as the things that cast them.` : times < .87 ? 'Shadows are shorter than the things that cast them.' : 'Shadows are about as long as the things that cast them.', k.shade ? ` This one reaches ${k.shade.long.toFixed(k.shade.long < 10 ? 1 : 0)}\u00a0m.` : ''))
  },
  controls(k) { k.words = el('div', { class: 'x-says' }); return k.words },
}
// #endregion
