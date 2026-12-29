import { random } from './core.js'

const TEXT = `
leaveit   | If something calls you once, do not answer. People call twice.
behind    | Steps behind you want to get past. Let them.
tall      | Look from the hat to the feet. Never the other way.
wall      | With a new wall, begin at the bottom.
dish      | Bow to whatever carries something on its head.
roost     | Do not laugh back.
thousand  | With a light, standing still, one is left alone.
wolf      | If you fall, say you wanted to sit down.
cups      | Count the cups before you pour.
persimmon | Leave the last fruit on the tree.
sandals   | Put your shoes side by side. Then they stay.
comb      | Do not pick up a comb.
faceless  | Look at the next person before you tell them.
flyers    | Whoever lies there without a head gets no blanket.
frogs     | When the frogs stop, be quiet, too.
lily      | Red lilies in a row: there was a way.
spider    | A thread around your ankle goes around a stump.
parade    | Between eleven and one be at home, or in the row.
ox        | Step over the ox. Do not go around it.
counter   | Hang a basket at the door. It has more eyes.
umbrella  | Do not ask whose umbrella it is.
conductor | The last train does not go back. The one after it does not stop.
neck      | Do not wake whoever is far from their pillow.
flute     | Music that gets softer is not for you.
fruit     | If it asks whether you have finished, you have.
          | One of these rules is wrong.
`
export const RULES = TEXT.trim().split('\n').map((line, i) => { const [of, text] = line.split('|').map(s => s.trim()); return { n: i + 1, of: of || null, text } })

const EACH = 7, LAST = RULES.length
export function pagesOf(night) {
  const n = Math.max(1, Math.round(night)) - 1, nights = Math.ceil((LAST - 1) / EACH), round = Math.floor(n / nights), rng = random(`rules ${round}`), order = RULES.slice(0, LAST - 1); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]] }
  const k = n % nights, list = order.slice(k * EACH, (k + 1) * EACH); return k === nights - 1 ? [...list, RULES[LAST - 1]] : list
}
