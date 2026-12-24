// Sizes and lines of the writing on a board. No graphics here, so it can be tested alone.
export const FINE = 1200                                      // drawn dots per meter: about one per pixel of the glasses at two meters
export const px = (meters:number) => meters * FINE
/** Breaks a text into lines that are at most so many meters wide, in the font that is set. A word that is wider than a line is cut. */
export function lines(c:Pick<CanvasRenderingContext2D, 'measureText'>, text:string, wide:number):string[] {
  const out:string[] = []; let line = ''
  const fits = (s:string) => c.measureText(s).width <= px(wide)
  for (let word of text.split(/\s+/)) {
    if (fits(line ? line + ' ' + word : word)) { line = line ? line + ' ' + word : word; continue }
    if (line) out.push(line)
    while (!fits(word)) { let n = word.length - 1; while (n > 1 && !fits(word.slice(0, n))) n--; out.push(word.slice(0, n)); word = word.slice(n) }
    line = word
  }
  return line ? [...out, line] : out
}
