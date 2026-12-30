// A short text for a long answer: whoever has the same text is the same answer, as far as anybody will ever notice. Two sums of 32 bits each run over all numbers. No drawing.
const f64 = new Float64Array(1), u32 = new Uint32Array(f64.buffer)
const wordsOf = v => new Uint32Array(v.buffer, v.byteOffset, v.byteLength >> 2)

// #region stamp
// stamp().text('forest').number(3.5).list(table.v).get()   every call gives the same object back, so they can be written one behind the other
export const stamp = () => {
  let a = 0x2f0b4c47 | 0, b = 0x9e3779b9 | 0
  const word = k => { a = Math.imul(a ^ k, 0x5bd1e995); a ^= a >>> 15; b = Math.imul(b + k ^ a, 0x85ebca6b); b ^= b >>> 13 }
  const me = {
    word: k => { word(k); return me },
    number: v => { f64[0] = v; word(u32[0]); word(u32[1]); return me },
    text: t => { for (let i = 0; i < t.length; i++) word(t.charCodeAt(i)); word(t.length); return me },
    // Numbers in a row, also a whole table. A table of bytes is read four at a time, as far as that goes.
    list: v => {
      if (ArrayBuffer.isView(v) && v.byteOffset % 4 === 0) { for (const k of wordsOf(v)) word(k); if (v.BYTES_PER_ELEMENT === 1) for (let i = v.length & ~3; i < v.length; i++) word(v[i]) } else for (const q of v) me.number(q)
      word(v.length); return me
    },
    get: () => `${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}`,
  }
  return me
}
// #endregion
