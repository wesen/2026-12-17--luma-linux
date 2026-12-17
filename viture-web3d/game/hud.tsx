import React from 'react'
import {createRoot} from 'react-dom/client'
import {configureStore, createSlice, type PayloadAction} from '@reduxjs/toolkit'
import {Provider, useSelector} from 'react-redux'

export type Phase = 'ready' | 'active' | 'paused' | 'lost' | 'clear'
const initial = {
  phase: 'ready' as Phase, score: 0, best: Number(localStorage.getItem('starfall')) || 0,
  wave: 1, hull: 3, combo: 0, stereo: false, control: 'MOUSE', warning: '', hit: false
}
type Hud = typeof initial
const hud = createSlice({
  name: 'hud', initialState: initial,
  reducers: {
    update: (state, action: PayloadAction<Partial<Hud>>) => Object.assign(state, action.payload)
  }
})
const store = configureStore({reducer: hud.reducer})
export const read = store.getState
export const update = (changes: Partial<Hud>) => store.dispatch(hud.actions.update(changes))
const points = (n: number) => String(n).padStart(6, '0')
function Display() {
  const h = useSelector((state: Hud) => state)
  const title = {ready:'STARFALL', active:'', paused:'PAUSED', lost:'HULL LOST', clear:'SECTOR CLEAR'}[h.phase]
  return <>{Array.from({length:h.stereo ? 2 : 1}, (_,i) =>
    <section key={i} className={h.hit ? 'hit' : ''}>
      <header>
        <div>SCORE<strong>{points(h.score)}</strong></div>
        <div className="center">WAVE 0{h.wave} / 05 <span>{h.combo >= 2 && ' ×'+h.combo}</span></div>
        <div>HULL<strong className="hull">{'▰'.repeat(h.hull)}<em>{'▰'.repeat(3-h.hull)}</em></strong></div>
      </header>
      {title && <article>
        <small>✦　 ORBITAL DEFENSE　 ✦</small>
        <h1>{title}</h1>
        <b>{h.phase === 'paused' ? 'P  /  RESUME' : 'SPACE  /  '+(h.phase === 'ready' ? 'LAUNCH' : 'RETRY')}</b>
        <p>Look to aim　·　Auto-fire on lock　·　Lean or A / D to dodge</p>
      </article>}
      {h.warning && <aside>{h.warning}</aside>}
      <footer><div>{h.control}　 /　 {h.stereo ? 'STEREO' : 'MONO'}</div>
        <div>R CENTER　 M INPUT　 P PAUSE　 V VIEW　 C OPTICS</div>
        <div>BEST {points(h.best)}</div></footer>
    </section>)}</>
}
createRoot(document.getElementById('hud')!).render(<Provider store={store}><Display/></Provider>)
