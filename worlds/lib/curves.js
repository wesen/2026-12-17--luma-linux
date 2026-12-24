// Curves over the days, for the instruments of chapter 14: a frame with numbers on two sides, and lines in it.
const NICE = [1, 2, 5]
// The distance between two lines of the frame: 1, 2 or 5, with as many zeros as it needs.
export const nice = (high, lines = 4) => { const rough = high / lines, zeros = 10 ** Math.floor(Math.log10(rough)); return zeros * (NICE.find(n => n * zeros >= rough) ?? 10) }

// days is how many fit into the frame, and high is the amount at its upper edge.
export function chart(g, { w, h, ink, soft }, { days, high, every = nice(days, w < 420 ? 4 : 6), left = 36, right = 14, top = 14, low = 26, name = 'day', lines = 4, from = 0 } = {}) {
  const X = day => left + (day - from) / days * (w - left - right), Y = v => h - low - Math.min(1.04, v / high) * (h - low - top), step = nice(high, lines)
  g.font = '600 12px Mono, monospace'; g.lineWidth = 1; g.strokeStyle = g.fillStyle = soft; g.textBaseline = 'middle'
  const line = (x, y, u, v) => { g.globalAlpha = .3; g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke(); g.globalAlpha = 1 }
  g.textAlign = 'right'; for (let v = 0; v <= high * 1.001; v += step) { line(left, Y(v), w - right, Y(v)); g.fillText(+v.toFixed(2), left - 6, Y(v)) }
  g.textAlign = 'center'; for (let d = from; d <= from + days; d += every) { line(X(d), top, X(d), h - low); if (d > from + days - every * .5 && name) continue; g.fillText(+d.toFixed(2), X(d), h - low + 13) }
  if (name) { g.textAlign = 'right'; g.fillText(name, w - right + 6, h - low + 13) }
  g.textAlign = 'left'
  return {
    X, Y, left, right, top, low, width: w - left - right,
    day: x => from + (x - left) / (w - left - right) * days, amount: y => (h - low - y) / (h - low - top) * high,
    curve(list, color, { wide = 3, dash = [], alpha = 1, start = 0 } = {}) { g.beginPath(); list.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](X(start + i), Y(v))); g.strokeStyle = color; g.lineWidth = wide; g.globalAlpha = alpha; g.setLineDash(dash); g.stroke(); g.setLineDash([]); g.globalAlpha = 1 },
    dot(day, v, color, r = 6) { g.beginPath(); g.arc(X(day), Y(v), r, 0, 7); g.fillStyle = color; g.fill(); g.strokeStyle = ink; g.lineWidth = 2; g.stroke() },
    now(day, color = ink) { g.beginPath(); g.moveTo(X(day), top - 4); g.lineTo(X(day), h - low); g.strokeStyle = color; g.lineWidth = 2; g.stroke() },
    level(v, color, dash = [7, 6]) { g.beginPath(); g.moveTo(left, Y(v)); g.lineTo(w - right, Y(v)); g.strokeStyle = color; g.lineWidth = 2; g.setLineDash(dash); g.stroke(); g.setLineDash([]) },
  }
}
