// A number as people in Japan write it: 九十九. From a thousand on it is written as everywhere else.
const DIGITS = '一二三四五六七八九', part = (k, sign) => k ? (k > 1 ? DIGITS[k - 1] : '') + sign : ''
export const kanji = n => n > 0 && n < 1000 ? part(Math.floor(n / 100), '百') + part(Math.floor(n / 10) % 10, '十') + (n % 10 ? DIGITS[n % 10 - 1] : '') : String(n)
