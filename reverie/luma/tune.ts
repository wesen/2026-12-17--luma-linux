// Every setting the wearer can change, described once. The menu in the glasses and
// the controls on the laptop are both made from this list.
export type Values = {
  style:'ink' | 'soft', line:number, trip:number, fireflies:number, room:number, depth:number
  wind:number, tempo:number, travel:number, growth:number, relief:number, tide:number
  pace:number, turn:number, size:number
}
export type Key = keyof Values
type Choice = {key:Key, name:string, group:string, options:readonly (readonly [Values[Key], string])[]}
type Slide = {key:Key, name:string, group:string, low:number, high:number, step:number, show:(v:number) => string}
/** lasting: the wearer's taste, kept from world to world. Otherwise it belongs to the world. regrow: the land is built again. */
export type Row = (Choice | Slide) & {lasting?:true, regrow?:true}

const percent = (v:number) => Math.round(v * 100) + '%'
export const ROWS:readonly Row[] = [
  {key: 'style', name: 'Drawing', group: 'Look', lasting: true, options: [['ink', 'Ink'], ['soft', 'Soft']]},
  {key: 'line', name: 'Line weight', group: 'Look', lasting: true, options: [[1, 'Fine'], [2, 'Medium'], [3, 'Bold']]},
  {key: 'trip', name: 'Color drift', group: 'Look', lasting: true, low: 0, high: 1, step: .05, show: percent},
  {key: 'fireflies', name: 'Fireflies', group: 'Look', lasting: true, low: 0, high: 800, step: 50, show: String},
  {key: 'room', name: 'Your room', group: 'Look', lasting: true, low: 0, high: 1, step: .1, show: v => v ? percent(v) : 'hidden'},
  {key: 'depth', name: 'Depth', group: 'Look', low: 0, high: 100, step: 5, show: v => v + '%'},
  {key: 'wind', name: 'Wind', group: 'World', low: 0, high: 1, step: .05, show: percent},
  {key: 'tempo', name: 'Animal movement', group: 'World', lasting: true, low: .06, high: 1.1, step: .05, show: v => percent(v / .31)},
  {key: 'travel', name: 'Animal roaming', group: 'World', lasting: true, low: 0, high: 1.8, step: .1, show: percent},
  {key: 'growth', name: 'Plants', group: 'World', regrow: true, low: 0, high: 1, step: .1, show: percent},
  {key: 'relief', name: 'Hills', group: 'World', regrow: true, low: .25, high: 1.85, step: .1, show: percent},
  {key: 'tide', name: 'Water level', group: 'World', regrow: true, low: -.6, high: 1.3, step: .1, show: v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + ' m'},
  {key: 'pace', name: 'Walking speed', group: 'You', lasting: true, low: .4, high: 2, step: .1, show: percent},
  {key: 'turn', name: 'Arrow key turn', group: 'You', lasting: true, options: [[15, '15°'], [30, '30°'], [45, '45°'], [90, '90°']]},
  {key: 'size', name: 'Picture size', group: 'You', lasting: true, options: [[0, 'Automatic'], [.5, '50%'], [.7, '70%'], [.85, '85%'], [1, '100%']]},
]
export const LOOKS = {line: 1, room: 0, pace: 1, turn: 30, size: 0} as const

export const rowOf = (key:Key) => ROWS.find(r => r.key === key)!
const tidy = (v:number) => Math.round(v * 1000) / 1000

/** The nearest value this row allows, or undefined for something it does not know. */
export function allowed(row:Row, value:unknown):Values[Key] | undefined {
  if ('options' in row) return row.options.find(([v]) => v === value)?.[0]
  return typeof value === 'number' && Number.isFinite(value) ? tidy(Math.max(row.low, Math.min(row.high, value))) : undefined
}
/** One step to the left or right. Choices go around, amounts stop at their ends. */
export function stepped(row:Row, value:Values[Key], by:1 | -1):Values[Key] {
  if ('options' in row) {
    const at = row.options.findIndex(([v]) => v === value), n = row.options.length
    return row.options[((at < 0 ? 0 : at) + by + n) % n][0]
  }
  // Land on round steps, also when the world came with a value in between.
  const places = (Number(value) - row.low) / row.step, next = by > 0 ? Math.floor(places + 1e-6) + 1 : Math.ceil(places - 1e-6) - 1
  return tidy(Math.max(row.low, Math.min(row.high, row.low + next * row.step)))
}
export const worded = (row:Row, value:Values[Key]) => 'options' in row ? row.options.find(([v]) => v === value)?.[1] ?? String(value) : row.show(Number(value))
/** How full the bar is, from 0 to 1. Choices have no bar. */
export const filled = (row:Row, value:Values[Key]) => 'options' in row ? undefined : (Number(value) - row.low) / (row.high - row.low)
