// Are all styles of the page whole? node checks/styles.mjs [another copy]
// A brace too many makes a browser leave out the next rule without a word. So every rule has to begin with a selector, and all braces have to be closed.
import fs from 'node:fs'
const L = `${process.argv[2] ?? process.cwd()}/site/lib/`, N = await import(L + 'ninelook.js'), S = await import(L + 'storelook.js').catch(() => ({})), own = f => (fs.readFileSync(L + f, 'utf8').match(/const LOOK = `([\s\S]*?)`\n/) ?? [])[1] ?? '', all = { title: N.COVER, train: N.LOOK, walk: N.WORN, 'explore.js': N.dressed(own('explore.js')), storeroom: S.STORELOOK ?? '' }; let bad = 0
const wrong = (name, what, css) => { bad++; console.log(`${name}: ${what}: …${css.replace(/\s+/g, ' ')}`) }
for (const [name, css] of Object.entries(all)) {
  let deep = 0, from = 0; for (let i = 0; i < css.length; i++) {
    if (css[i] === '{') { const head = css.slice(from, i).trim(); if (!deep || deep === 1 && /[.#a-z]/.test(head)) if (!head || /;/.test(head) && !head.startsWith('@')) wrong(name, 'this is not a selector', head.slice(-80)); deep++; from = i + 1 }
    else if (css[i] === '}') { if (--deep < 0) { wrong(name, 'one brace too many', css.slice(Math.max(0, i - 70), i + 1)); deep = 0 } from = i + 1 }
  } if (deep) wrong(name, `${deep} braces are open`, css.slice(-60))
}
console.log(`${Object.values(all).reduce((s, c) => s + (c.match(/\{/g) ?? []).length, 0)} rules, ${bad ? `${bad} wrong` : 'all of them whole'}`); process.exit(bad ? 1 : 0)
