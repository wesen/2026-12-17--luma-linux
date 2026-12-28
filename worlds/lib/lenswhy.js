// The lens "Why?": point at anything and ask. One reason comes after the other, until somebody has chosen something, or until only chance is left.
import { el } from './lab.js'
import { Chain } from './chain.js'
import { pointed, pointAt, landAt, crowdAt, cross } from './aiming.js'
import { WHO } from './foodweb.js'
import { signFor } from './websheet.js'
import { BUILT } from './logbook.js'
import { questionOf, answersTo, lineOf } from './asking.js'
import { inked, round, nameOf, clamp, SUN, PINK } from './lenskit.js'

// #region why
export const why = {
  key: 'why', title: 'Why?', chapter: 27, icon: 'M5.500 6a3.500 3.500 0 1 1 5 3.200c-1 .6-1.500 1.200-1.500 2.300M9 14.500h.01',
  says: 'Everything here has a reason, and every reason has one of its own. Point at something and click. Then ask on, until nobody knows an answer any more.',
  draw(k, g) {
    const { W, H } = k, hit = pointed(k), one = crowdAt(k); if (k.eager && (hit || one)) { k.eager = false; this.click(k) } if (one) { const p = k.paper(one.at); k.circle(g, [one.at[0], one.at[2]], 1.1, SUN, 2.4); if (k.meant !== one.who || !k.chain?.told.length) k.tag(g, WHO[one.who].one.replace(/^./, c => c.toUpperCase()), p[0], p[1] - clamp(300 / one.far, 24, 80), { size: 15, sign: signFor(one.who), small: 'Why is this here?' }) }
    else if (hit?.thing && hit.thing.node !== k.of && hit.thing.node.name !== 'traveler') { const line = k.outline(hit.thing.node, 10); if (line.length > 3) { inked(g, 2.4, SUN, g => round(g, line)); const top = line.reduce((a, b) => b[1] < a[1] ? b : a); k.tag(g, nameOf(hit.thing), clamp(top[0], 90, W - 90), clamp(top[1] - 20, 64, H - 40), { size: 15, small: 'Why is this here?' }) } }
    else if (k.of && hit?.thing?.node === k.of) { const line = k.outline(k.of, 10); if (line.length > 3) inked(g, 2.4, PINK, g => round(g, line)) }
    // The land has no outline. There a ring on the ground says what is meant.
    else if (hit && hit.kind !== 'sky' && hit.kind !== 'thing') { const at = performance.now() - (k.landed ?? -1e9) > 200 ? (k.landed = performance.now(), k.under = landAt(k)) : k.under; if (at && at[3] < 60) { k.circle(g, [at[0], at[2]], .9, SUN, 2.4); const p = k.paper([at[0], at[1] + .1, at[2]]); if (p[2] > .5) k.tag(g, hit.kind === 'water' ? 'Water' : 'The land', p[0], p[1] - 34, { size: 14, small: 'Why is it like this?' }) } }
    // On another island, a dashed ring stays at the place that somebody has asked about.
    if (k.trial?.at) { const { at: [x, , z], name } = k.trial, y = Math.max(k.ground(x, z), k.level); k.circle(g, [x, z], 1.5, PINK, 3, { dash: [9, 7] }); const p = k.paper([x, y + 1.1, z]); if (p[2] > .5) k.tag(g, name, p[0], p[1], { size: 15, small: k.trial.true ? 'It was here.' : 'It was about this place.' }) }
    if (k.chain?.told.length) k.chain.draw(k, g); cross(k, g)
  },
  // Somebody has clicked, or pressed the key.
  click(k) { const { walk } = k, hit = crowdAt(k) ?? k.hit ?? pointed(k); k.eager = !hit; if (!hit) return true;          // the first picture has not been read yet: the answer comes as soon as it has
    const spot = hit.who ? null : hit.thing ? hit.thing.name in BUILT ? pointAt(k, hit.far) : null : landAt(k), q = questionOf(walk, hit, spot); k.trial = null; k.of = hit.thing?.node ?? null; k.meant = hit.who ?? null; k.asked = q; k.name.textContent = q.name; k.hint.hidden = true; k.name.hidden = k.chain.el.hidden = false; k.chain.begin(answersTo(walk, q)); walk.actor.touch(); return true },
  press(k, e) { if (e.key.toLowerCase() === 'y' || e.key === 'Enter') { if (k.chain.told.length && (k.meant ? crowdAt(k)?.who === k.meant : !crowdAt(k) && k.hit?.thing?.node === k.of) && !k.chain.button.hidden) k.chain.more(); else this.click(k); return true } return false },
  // The chain has come to something that one can choose. The island is made again with this one change (otherwise.js), and the lens says whether it has come true.
  arrived(k, trial) { let so = null; try { so = trial.then?.(k.world) ?? null } catch (e) { console.warn(e.message) } k.trial = { ...trial, true: so === true && !['land', 'water'].includes(trial.kind) }; k.hint.textContent = `${trial.says} ${so === null ? 'This is that island.' : so ? 'This is that island, and it is so.' : 'This is that island, and here it is not so.'}`; k.name.textContent = trial.name; k.name.hidden = false },
  controls(k) {
    k.name = el('p', { class: 'x-asked', hidden: '' }); k.hint = el('p', {}, matchMedia('(pointer: coarse)').matches ? 'Tap on a tree, an animal, a stone, or the land.' : 'Click on a tree, an animal, a stone, or the land. The key Y asks as well.')
    // The same reasons as lines of the program that makes the island: on the desk, with the same numbers.
    k.lines = el('p', { hidden: '' }, el('button', { type: 'button', class: 'x-link', onclick: () => k.walk.explore.behind(k.chain.told.map(lineOf)) }, 'Show these reasons in the program'))
    const told = () => { k.lines.hidden = !k.world.lines?.graph || !k.chain?.told.some(lineOf) }
    k.chain = new Chain(k.walk, { told, ask: 'And why is that?', label: 'Where these reasons lie on the island', attempt: ({ change, then, small, says }) => k.walk.explore.attempt({ change, then, says: small || says, name: k.asked.name, kind: k.asked.kind, at: k.asked.at }) }); k.chain.el.hidden = true; return el('div', { class: 'x-says' }, k.name, k.hint, k.chain.el, k.lines)
  },
}
// #endregion
