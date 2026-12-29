// The four drawings of chapter 24, computed: node test/fig24.mjs writes them into src/ch24.html, between {{drawing …}} and the line with ---.
import fs from 'node:fs'
const n = v => +v.toFixed(1), path = list => 'M' + list.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')
const text = (x, y, t, c = '') => `<text${c ? ` class="${c}"` : ''} x="${n(x)}" y="${n(y)}">${t}</text>`, line = (d, c = '', w = 0) => `<path${c ? ` class="${c}"` : ''} d="${d}"${w ? ` style="stroke-width:${w}"` : ''}/>`, dot = (x, y, r = 5, c = 'you') => `<circle class="${c}" cx="${n(x)}" cy="${n(y)}" r="${r}"/>`
const head = (x, y, from, s = 9) => { const a = Math.atan2(y - from[1], x - from[0]); return path([[x - s * Math.cos(a - .45), y - s * Math.sin(a - .45)], [x, y], [x - s * Math.cos(a + .45), y - s * Math.sin(a + .45)]]) }

// A string with one, two and three humps, on both sides of its way.
export function humps() {
  let s = '<svg viewBox="0 0 560 262">'; [1, 2, 3].forEach((m, i) => {
    const y = 46 + 84 * i, X = k => 24 + 380 * k, row = d => path(Array.from({ length: 61 }, (_, q) => [X(q / 60), y - d * 30 * Math.sin(m * Math.PI * q / 60)]))
    s += line(`M${X(0)} ${y}H${X(1)}`, 'soft') + line(row(1), 'red') + line(row(-1), 'dash') + dot(X(0), y, 5, 'dot') + dot(X(1), y, 5, 'dot') + text(424, y - 4, `${m === 1 ? 'one hump' : m === 2 ? 'two humps' : 'three humps'}`) + text(424, y + 16, `${m * 195} hertz`)
  }); return s + '</svg>'
}
// A head from above. The sound comes from the right, and has to go around it.
export function around() {
  const r = 78, cx = 236, cy = 128, X = 540; let s = '<svg viewBox="0 0 560 262">'
  s += `<circle class="tint" cx="${cx}" cy="${cy}" r="${r}"/>`; s += `<circle cx="${cx}" cy="${cy}" r="${r}"/>` + line(path([[cx - 11, cy - r + 1], [cx, cy - r - 17], [cx + 11, cy - r + 1]]))
  s += line(`M${X} ${cy}H${cx + r + 14}`, 'teal') + line(head(cx + r + 12, cy, [X, cy]), 'teal')
  const arc = path(Array.from({ length: 41 }, (_, q) => { const a = Math.PI / 2 * (1 + q / 40); return [cx + (r + 9) * Math.cos(a), cy + (r + 9) * Math.sin(a)] })); s += line(`M${X} ${cy + r + 9}H${cx + r + 9}`, 'soft') + line(`M${cx + r + 9} ${cy + r + 9}H${cx}`, 'red') + line(arc, 'red') + line(head(cx - r - 9, cy + 2, [cx - r - 9 - 6, cy + 40]), 'red')
  s += dot(cx + r, cy, 7) + dot(cx - r, cy, 7); s += line(`M${cx + r + 9} ${cy + 12}V${cy + r + 24}`, 'dash') + text(X - 4, cy - 12, 'from the right', 'end') + text(cx + (r + 9) / 2, cy + r + 32, '8.75 cm', 'mid') + text(cx - r - 16, cy + r - 2, '13.75 cm', 'end') + text(cx - r - 16, cy - 8, 'left ear', 'end') + text(cx, cy + 5, 'from above', 'mid')
  return s + '</svg>'
}
// A tube of 17 centimeters that is closed on the left. The lines say how far the air moves to and fro in each place.
export function tubes() {
  let s = '<svg viewBox="0 0 560 262">'; [1, 3, 5].forEach((m, i) => {
    const y = 46 + 84 * i, X = k => 24 + 380 * k, row = d => path(Array.from({ length: 61 }, (_, q) => [X(q / 60), y - d * 22 * Math.sin(m * Math.PI / 2 * q / 60)]))
    s += `<rect class="tint" x="${X(0)}" y="${y - 28}" width="${X(1) - X(0)}" height="56"/>` + line(`M${X(1)} ${y - 28}H${X(0)}V${y + 28}H${X(1)}`, '', 3) + line(`M${X(0)} ${y}H${X(1)}`, 'soft') + line(row(1), 'red') + line(row(-1), 'dash') + text(424, y - 4, ['a quarter', 'three quarters', 'five quarters'][i]) + text(424, y + 16, `${String(Math.round(m * 343 / 4 / .17)).replace(/\B(?=(\d{3})+$)/g, ',')} hertz`)
  }); return s + '</svg>'
}
// A wall that is three meters higher than the straight line, four meters away on both sides.
export function over() {
  const k = 46, y0 = 196, A = [70, y0], B = [70 + 8 * k, y0], T = [70 + 4 * k, y0 - 3 * k]; let s = '<svg viewBox="0 0 560 262">'
  s += `<rect class="tint" x="${T[0] - 9}" y="${T[1] + 5}" width="18" height="${232 - T[1] - 5}"/><rect x="${T[0] - 9}" y="${T[1] + 5}" width="18" height="${232 - T[1] - 5}"/>` + line('M20 232H540', 'soft', 2.4) + line(path([A, B]), 'dash') + line(path([A, T, B]), 'red')
  s += dot(...A, 8) + dot(...B, 8) + text(A[0], A[1] + 27 - 0, 'the ear', 'mid').replace(`y="${n(A[1] + 27)}"`, `y="${n(A[1] - 18)}"`) + text(B[0], B[1] - 18, 'the giant', 'mid') + text((A[0] + T[0]) / 2 - 16, (A[1] + T[1]) / 2 - 8, '5 m', 'end') + text((B[0] + T[0]) / 2 + 16, (B[1] + T[1]) / 2 - 8, '5 m') + text(T[0] + 60, y0 + 18, '8 m', 'mid')
  return s + '</svg>'
}
if (process.argv[1]?.endsWith('fig24.mjs')) { let t = fs.readFileSync('src/ch24.html', 'utf8'); for (const [name, svg] of [['humps', humps()], ['tubes', tubes()], ['around', around()], ['over', over()]]) { const i = t.indexOf(`{{drawing id="${name}"`), a = t.indexOf('\n', i) + 1, b = t.indexOf('\n---', a); if (i < 0) { console.log('no place for', name); continue } t = t.slice(0, a) + svg + t.slice(b) } fs.writeFileSync('src/ch24.html', t) }
