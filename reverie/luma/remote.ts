// The page on the laptop: chooses worlds, passes keys on, and says how it is going.
import {lands} from 'engine'
import {KEYS, channel, type Status, type ToWorld} from './talk.ts'
import {ROWS, type Key, type Values} from './tune.ts'
import './remote.css'

const $ = <E extends HTMLElement = HTMLElement>(s:string) => document.querySelector<E>(s)!
const air = channel(), say = (m:ToWorld) => air.postMessage(m)
let now:Status | undefined, heard = 0

lands.forEach(({name}, realm) => {
  const b = document.createElement('button'), img = new Image(), span = document.createElement('span')
  img.src = `build/w${realm}.webp`; img.alt = ''; span.textContent = name
  b.append(img, span); b.onclick = () => { say({do: 'visit', realm}); b.blur() }
  $('#worlds').append(b)
})
$('#invent').onclick = () => say({do: 'invent'})
$('#reseed').onclick = () => now && say({do: 'visit', realm: now.realm, seed: Math.floor(Math.random() * 1e5)})
$('#animals').onclick = () => say({do: 'animals'})
$('#recenter').onclick = () => say({do: 'recenter'})
$('#pause').onclick = () => say({do: 'pause'})

// One control for each setting. They always show what the page in the glasses reports.
const shows = new Map<Key, (v:Values[Key]) => void>()
let box:HTMLElement | undefined, group = ''
for (const row of ROWS) {
  if (row.group !== group) {
    box = document.createElement('section')
    const h = document.createElement('h2'); h.textContent = group = row.group
    box.append(h); $('#tune').append(box)
  }
  const label = document.createElement('label'), name = document.createElement('span')
  name.textContent = row.name; label.htmlFor = 'set-' + row.key
  if ('options' in row) {
    const pick = document.createElement('select'); pick.id = label.htmlFor
    row.options.forEach(([, text], i) => pick.add(new Option(text, String(i))))
    pick.onchange = () => { say({do: 'set', key: row.key, value: row.options[Number(pick.value)][0]}); pick.blur() }
    shows.set(row.key, v => { if (pick !== document.activeElement) pick.value = String(row.options.findIndex(([o]) => o === v)) })
    label.append(name, pick)
  } else {
    const slide = document.createElement('input'), out = document.createElement('output')
    Object.assign(slide, {id: label.htmlFor, type: 'range', min: String(row.low), max: String(row.high), step: 'any'})
    slide.oninput = () => { out.textContent = row.show(Number(slide.value)); say({do: 'set', key: row.key, value: Number(slide.value)}) }
    slide.onpointerup = () => slide.blur()                              // so the arrow keys go to the glasses again
    shows.set(row.key, v => { if (slide !== document.activeElement) { slide.value = String(v); out.textContent = row.show(Number(v)) } })
    label.append(name, out, slide)
  }
  box!.append(label)
}
$('#tune').append(Object.assign(document.createElement('button'), {textContent: 'Put everything back', onclick: () => say({do: 'reset'})}))

for (const type of ['keydown', 'keyup'] as const) addEventListener(type, e => {
  const key = e.key.toLowerCase()
  if (e.ctrlKey || e.altKey || e.metaKey || !KEYS.has(key)) return
  // A focused button or slider keeps the keys that operate it.
  const on = e.target as HTMLElement
  if (on instanceof HTMLButtonElement && (key === ' ' || key === 'enter')) return
  if ((on instanceof HTMLInputElement || on instanceof HTMLSelectElement) && (key.startsWith('arrow') || key === 'enter' || key === ' ')) return
  e.preventDefault()
  say({do: 'key', key: e.key, code: e.code, shift: e.shiftKey, down: type === 'keydown', repeat: e.repeat})
})
// Letting go of a key elsewhere must not leave the wearer walking.
addEventListener('blur', () => { for (const key of ['w', 'a', 's', 'd', 'e', 'q', 'Shift']) say({do: 'key', key, code: '', shift: false, down: false, repeat: false}) })

air.onmessage = ({data}:MessageEvent<Status>) => {
  if (data.at !== 'status') return
  now = data; heard = performance.now()
  const land = lands[data.realm]
  $('#name').textContent = data.name
  $('#about').textContent = data.seed === land.seed ? land.description : `Grown from seed ${data.seed}.`
  $('header').style.setProperty('--place', `url(${new URL(`build/w${data.realm}.webp`, location.href)})`)
  document.querySelectorAll('#worlds button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === data.realm)))
  $('#pause').setAttribute('aria-pressed', String(data.paused))
  for (const [key, show] of shows) show(data.values[key])
  const good = document.createElement('b'), rest = document.createTextNode('')
  good.textContent = {steady: 'Following your head', unsteady: 'Tracking is settling', missing: 'No head tracking'}[data.tracking]
  good.className = data.tracking === 'steady' ? '' : 'bad'
  rest.textContent = `. ${data.fps} pictures a second, the world redrawn ${data.worlds} times at ${Math.round(data.scale * 100)}% size${data.stereo ? '' : ', one picture only'}${data.loading ? `. Growing ${data.loading} more tiles` : ''}.`
  $('#state').replaceChildren(good, rest)
  const list = data.nearby.map(a => {
    const li = document.createElement('li'), doing = document.createElement('span')
    doing.textContent = `${a.task}, ${Math.round(a.away)} m`; li.append(a.name, doing); return li
  })
  if (!list.length) { const li = document.createElement('li'); li.textContent = 'No animals within 24 metres.'; list.push(li) }
  $('#nearby').replaceChildren(...list)
}
setInterval(() => { if (performance.now() - heard > 2500) $('#state').textContent = 'The page in the glasses is not open.' }, 1000)
