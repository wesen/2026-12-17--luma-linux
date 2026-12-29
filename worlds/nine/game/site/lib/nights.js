// What a night is called, and what it is like. The number of the night is all that it needs: the moon, the calendar and the two or three operations that go around tonight follow from it, and so does the name.
//   nightOf(4)      { n, name, wrongs: ['sliced', 'nested'], moon: { day, full, rises }, parade, ox, vigil, awake }
//   nightName(4)    only the name
//   oldHour(2.5)    { key, name, sign }: which of the old hours it is. A round has 24 hours, as everywhere in the engine
// moon.day: 1 (no moon) to 15 (full) to 30. moon.full: 0 to 1. It stands over the ridge from moon.rises to moon.sets, hours of the engine from 14 on, so that 27 is three in the night; both are null when there is none.
// The first night has a full moon. In the nights after it one waits for it, every night a little longer: standing, sitting, lying down.
// parade: 1 in the nights in which, by the old calendar, one had to stay at home, .5 in the others. ox: every seventh night it lies in the way. vigil: the one night in sixty in which nobody sleeps.
import { random } from './core.js'

// #region words
// What people called a night afterwards. Each of the nine operations has its own names (wrongs.js), so a name says what goes around, for whoever knows it already.
const BY = {
  eyed: 'The Knots in the Wood|Somebody Looked Up|Without Blinking|Behind the Paper|One Button Too Many|Seen from the Stove|The Wall Looked Away First|Not Asleep|The Keyhole|What the Potatoes Saw|The Doors Were Awake|Both of Them Open',
  toothed: 'The Gate Smiled|Good Teeth|The Lowest Step|Between the Drawers|The Fence Grinned|Something Was Chewing|A Crooked Smile|The Piano Smiled|Under the Lid|Thirty-Two Stairs|Somebody Brushed Them|The Bread Was Gone',
  haired: 'Wet Hair|The Long Braid|A New Parting|Let Down|It Grew by the Door|Hair in the Kettle|The Ninth Comb|The Black Thatch|Before It Was Cut|Under the Door|Up to the Knees|Somebody Combed',
  melted: 'Warm Wax|It Would Not Stand|Two Became One|Drops without Rain|The Soft Stairs|Left by the Stove|It Ran Downhill|The Long Drop|The Corners Went First|The House Sat Down|Poured Out|The Candles Met',
  stretched: 'The Tall Hat|A Longer Corridor|The Shadow Came First|Too Long for the Bed|The Neck in the Lane|The Far End of the Sleeve|As Far as the Next House|It Was Still Coming|The Second Knee|Ten Meters of Cotton|Nobody Reached the Door|One Elbow More',
  nested: 'The Smaller Room|A Box in the Box|One More Inside|The Same House, Smaller|A Mouth in It|Seven Lids|Again, Inside|Somebody Small Lived There|The Inner Door|Behind the Second Door|The Doll Was Opened|The Last Drawer',
  sliced: 'Neatly Cut|The Open Side|A Hand to the Side|Laid Out by Size|The Third Slice|Not in One Piece|Put Back Wrong|One Drawer Too Many|It Did Not Fit Together|Between Two Slices|The Halves of the House|In Good Order',
  handed: 'A Hand Too Many|Feet below the Chest|It Walked Home|Somebody Held the Door|Fingers in the Rain|Both Hands Full|Hold On|On All Fours|The Fourth Hand|Nobody’s Gloves|Shake Hands|The Clock Got Up',
  faced: 'From the Bridge Only|The Hill Looked Back|A Face in the Field|The Roofs Frowned|One Step to the Left|It Was the House|Who the Hill Was|The Wood Had a Nose|Seen from Below|Like Nobody|In Profile|One Has to Go Back',
}
export const WRONGS = Object.keys(BY)
// Nights that have had their names for hundreds of years, by the day of the moon: one waits for it standing, the next day sitting, then lying down.
const MOON = { 1: 'No Moon', 3: 'The Thin Moon', 8: 'Half a Moon', 14: 'Waiting for Tomorrow', 15: 'Full, behind Clouds', 16: 'The Moon Hesitates', 17: 'Waiting, Standing', 18: 'Waiting, Sitting', 19: 'Waiting, Lying Down', 20: 'After Midnight', 23: 'The Twenty-Third', 26: 'Three Lights', 30: 'The Last of It' }
const PARADE = ['Stay at Home', 'Eleven to One', 'The Drum Went By', 'A Gap in the Row', 'Behind the Shutters', 'They Came Twice', 'Nobody Counted', 'Look at Your Feet', 'The Road Was Full']
const OX = ['The Ox in the Way', 'It Lay There Again', 'Step over It', 'The Warm Rock']
// The first nights are those that most people see. And some at the end.
const BY_HAND = { 1: 'Somebody Got Off', 7: 'The Ox in the Way', 8: 'One Cup Too Many', 10: 'One Has to Go Back', 57: 'Nobody Sleeps', 88: 'The Eighty-Eighth', 98: 'One More', 99: 'Ninety-Nine', 100: 'Nobody Tells It' }
const FIRST = { 1: ['eyed', 'haired'], 2: ['handed', 'toothed'], 3: ['stretched', 'eyed'], 4: ['sliced', 'nested'], 5: ['melted', 'haired'], 6: ['haired', 'handed'], 7: ['toothed', 'stretched'], 8: ['nested', 'eyed'], 9: ['handed', 'sliced'], 10: ['faced', 'melted'] }
// #endregion

// #region calendar
// The twelve signs go around in days as they do in hours. Night 1 is a day of the rat, on which the parade is complete, and so it goes on: in the first two months on days of the rat, then of the horse, the snake, the dog, the sheep, the dragon.
const SIGNS = ['rat', 'ox', 'tiger', 'hare', 'dragon', 'snake', 'horse', 'sheep', 'monkey', 'rooster', 'dog', 'boar'], AT_HOME = [0, 0, 6, 6, 5, 5, 10, 10, 7, 7, 4, 4]
const dayOf = n => (n + 13) % 30 + 1, moonOf = n => { const day = dayOf(n), full = .5 - .5 * Math.cos((day - 1) / 29.5 * 2 * Math.PI), none = day < 3 || day > 28; return { day, full, rises: none ? null : day < 16 ? 14 : 14 + (day - 15) * .8, sets: none ? null : day < 15 ? 14 + day * .8 : 34.5 } }
// Two of the nine for a night, a third one in every fourth. Every nine nights each of them has had its turn twice, and never two nights in a row the same.
function wrongsOf(n) { if (FIRST[n]) return FIRST[n]; const b = Math.floor((n - 1) / 9), k = (n - 1) % 9, rng = random(`wrongs ${b}`), order = [...WRONGS]; for (let i = 8; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]] } const step = 2 + b % 3; return [order[k], order[(k + step) % 9], ...n % 4 ? [] : [order[(k + step + 1) % 9]]] }
// #endregion

// #region nightOf
const TURN = 100, turns = new Map()
function names(b) {
  if (turns.has(b)) return turns.get(b); const rng = random(`names of nights ${b}`), used = new Set(), list = [], left = l => l.filter(q => !used.has(q)), pick = l => l[Math.floor(rng() * l.length)]
  if (!b) for (const q of Object.values(BY_HAND)) used.add(q)
  for (let k = 1; k <= TURN; k++) {
    const n = b * TURN + k, day = dayOf(n), home = isParade(n); let name = b ? null : BY_HAND[k]
    if (!name && n % 60 === 57) name = 'Nobody Sleeps'; if (!name && MOON[day] && !used.has(MOON[day])) name = MOON[day]; if (!name && home) name = pick(left(PARADE)); if (!name && n % 7 === 0) name = pick(left(OX))
    if (!name) { const own = wrongsOf(n).flatMap(w => left(BY[w].split('|'))); name = pick(own.length ? own : left(Object.values(BY).flatMap(t => t.split('|')))) } used.add(name); list.push(name)
  }
  turns.set(b, list); return list
}
const isParade = n => (n - 1) % 12 === AT_HOME[Math.floor((n - 1) / 30) % 12], whole = n => Math.max(1, Math.round(+n) || 1)
export const nightName = n => { const k = whole(n); return names(Math.floor((k - 1) / TURN))[(k - 1) % TURN] }
export function nightOf(number) {
  const n = whole(number), vigil = n % 60 === 57
  return { n, name: nightName(n), wrongs: wrongsOf(n), moon: moonOf(n), day: SIGNS[(n - 1) % 12], parade: isParade(n) || n === 99 ? 1 : .5, ox: n % 7 === 0, vigil, awake: vigil ? 1 : Math.min(1, .35 + .65 * (n - 1) / 98) }
}
// #endregion

// #region hours
// The old hours, as the band at the edge of the picture shows them. until: hour of the engine at which it ends.
const HOURS = [['ox', '丑', 5], ['tiger', '寅', 10.5], ['hare', '卯', 14], ['rooster', '酉', 16], ['dog', '戌', 19], ['boar', '亥', 22]], NAMES = { rooster: 'the hour of meeting', dog: 'the hour of the dog', boar: 'the hour of the boar', rat: 'the hour of the rat', ox: 'the hour of the ox', tiger: 'the hour of the tiger', hare: 'morning' }
export function oldHour(hour) { const h = (hour % 24 + 24) % 24, [key, sign] = h < 3 || h >= 22 ? ['rat', '子'] : HOURS.find(q => h < q[2]); return { key, sign, name: NAMES[key] } }
// The hour of the engine as a clock would show it, from 17 to 31: after midnight one counts on, as the timetable does (26:10), so a night is one piece. The hour of the ox is from 25 to 27, and at 31 it is morning.
const CLOCK = [[14, 17], [16, 19], [19, 21], [22, 23], [27, 25], [29, 27], [34.5, 29], [38, 31]]
export function clockAt(hour) { let h = (hour % 24 + 24) % 24; if (h < 14) h += 24; const i = CLOCK.findIndex(q => h < q[0]), [a, u] = CLOCK[i - 1], [b, v] = CLOCK[i]; return u + (h - a) / (b - a) * (v - u) }
export const OLD_HOURS = ['rooster', 'dog', 'boar', 'rat', 'ox', 'tiger', 'hare'].map(key => ({ key, name: NAMES[key], sign: key === 'rat' ? '子' : HOURS.find(q => q[0] === key)[1] }))
// #endregion
