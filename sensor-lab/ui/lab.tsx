import '@fontsource-variable/bodoni-moda/opsz-italic.css'
import '@fontsource-variable/martian-mono/wdth.css'
import './lab.css'
import {Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode} from 'react'
import {createRoot} from 'react-dom/client'
import {Euler, MathUtils, Quaternion} from 'three'
import {call, connect, onChange, onImu, onPose, peek, send, short, span, spell, sweep, useLab, cameraUrl, type Arg, type Entry, type Fn, type Lab, type Pose, type Row} from './link'
import {createStage} from './stage'
import type {FromWorker, ToWorker} from './camera'

const stage = createStage(document.querySelector<HTMLCanvasElement>('#stage')!)
const D = 'xr_device_provider_'
const live = (lab:Lab) => lab.phase === 'running'
const ready = (lab:Lab) => ['running', 'stopped', 'failed'].includes(lab.phase)
const rowsOf = (lab:Lab, row:string) => lab.functions.filter(f => f.row === row)
const groupOf = (lab:Lab, fn:Fn) => lab.rows.find(r => r.key === fn.row)!.group
const three = (mode:number) => [0x32, 0x35, 0x42, 0x45].includes(mode)

/** An unexpected answer needs attention. "Not supported" is the right answer for other models. */
const trouble = (lab:Lab, fn:Fn, entry?:Entry) => !!entry && (['failed', 'crashed', 'stuck'].includes(entry.state)
  || entry.seen === false || (entry.state === 'unsupported' && groupOf(lab, fn) !== 'Other models'))

function Mark({lab, fns}:{lab:Lab, fns:Fn[]}) {
  const able = fns.filter(f => f.how !== 'never')
  const tried = able.filter(f => lab.coverage[f.name]).length
  const bad = able.some(f => trouble(lab, f, lab.coverage[f.name]))
  const share = able.length ? tried / able.length : 0
  const said = !able.length ? 'never called' : bad ? 'needs a look' : share === 1 ? 'all tried' : tried ? `${tried} of ${able.length} tried` : 'not tried'
  return <svg className={'mark' + (bad ? ' bad' : '')} viewBox="0 0 20 20" role="img" aria-label={said}>
    <title>{said}</title>
    <circle cx="10" cy="10" r="7.5" className="ring"/>
    {bad ? <path d="M6.8 6.8l6.4 6.4M13.2 6.8l-6.4 6.4"/> : share === 1 ? <circle cx="10" cy="10" r="4.4" className="full"/>
      : share > 0 && <circle cx="10" cy="10" r="7.5" className="part" pathLength={1} strokeDasharray={`${share} 1`} transform="rotate(-90 10 10)"/>}
  </svg>
}

function status(lab:Lab):[string, string] {
  const who = lab.source === 'fake' ? 'Fake glasses' : 'Luma Ultra'
  if (!lab.linked) return ['The lab is not running', 'Start it with ./lab.sh, and this page will connect by itself.']
  switch (lab.phase) {
    case 'running': return lab.steady ? [`${who}, tracking steadily`, ''] : [`${who}, finding your position`, 'Hold still and look at something with detail.']
    case 'starting': return [`${who}, starting`, '']
    case 'stopping': return [`${who}, stopping`, '']
    case 'crashed': return ['The SDK crashed', lab.detail]
    case 'stuck': return ['The SDK is stuck', lab.detail]
    case 'blocked': return ['Cannot reach the glasses', lab.detail]
    case 'failed': return ['The glasses did not start', lab.detail ? `The ${lab.detail.replace(/_/g, ' ')} step was refused. See the calls for the reason.` : '']
    default: return [`${who}, not started`, '']
  }
}

function Header({lab}:{lab:Lab}) {
  const [line, help] = status(lab)
  const ours = lab.functions.filter(f => !['Other models', 'Never called'].includes(groupOf(lab, f)))
  const tried = ours.filter(f => lab.coverage[f.name]).length
  const moved = Object.entries(lab.baseline).some(([k, v]) => k !== 'log' && lab.settings[k] !== v)
  return <header>
    <h1>Sensor Lab</h1>
    <div className="status" role="status">
      <p className={lab.phase === 'running' && lab.steady ? 'good' : ['crashed', 'stuck', 'blocked', 'failed'].includes(lab.phase) ? 'bad' : ''}>{line}</p>
      {help ? <p className="help">{help}</p> : ours.length > 0 && <p className="score"><b>{tried}</b> of {ours.length} Ultra functions tried</p>}
    </div>
    <div className="actions">
      {lab.camera && <p className="bad">Camera is on</p>}
      {live(lab) && moved && <button onClick={() => send({cmd:'restore'})}>Put my settings back</button>}
      {live(lab) && <button disabled={lab.sweeping} onClick={() => sweep('sweep')}>{lab.sweeping ? 'Checking' : 'Run the quiet checks'}</button>}
      {lab.linked && (live(lab) ? <button onClick={() => send({cmd:'stop'})}>Stop</button>
        : <button className="main" disabled={lab.phase === 'stopping'} onClick={() => send({cmd:'start'})}>{lab.phase === 'starting' ? 'Start over' : 'Start'}</button>)}
    </div>
  </header>
}

/** Lets long function names break after an underscore. */
function Name({text}:{text:string}) {
  return text.split('_').map((part, i) => <Fragment key={i}>{i > 0 && <>_<wbr/></>}{part}</Fragment>)
}
function choose(row:string) { send({cmd:'focus', row}) }

function Index({lab}:{lab:Lab}) {
  const groups = [...new Set(lab.rows.map(r => r.group))]
  return <nav aria-label="Functions">
    {groups.map(group => <section key={group}>
      <h2>{group}</h2>
      <ul>{lab.rows.filter(r => r.group === group).map(row => <li key={row.key}>
        <button aria-current={lab.focus === row.key || undefined} onClick={() => choose(row.key)}>
          <Mark lab={lab} fns={rowsOf(lab, row.key)}/><span>{row.title}</span>
        </button>
      </li>)}</ul>
    </section>)}
  </nav>
}

function Dial({lab, arg, value, change, commit}:{lab:Lab, arg:Arg, value:number, change:(v:number) => void, commit:() => void}) {
  if (arg.choices.length === 1) return null          // nothing to choose
  if (arg.choices.length) return <fieldset className={arg.choices.length > 6 ? 'choices many' : 'choices'}>
    <legend>{arg.name}</legend>
    {arg.choices.map(([v, label]) => <label key={v}>
      <input type="radio" name={arg.name} checked={value === v} onChange={() => change(v)}/><span>{label}</span>
    </label>)}
  </fieldset>
  const levels = lab.maxes[arg.max_from]
  const high = arg.whole ? levels ?? arg.high : arg.high
  const step = arg.whole ? arg.step : levels ? 1 / levels : arg.step
  const shown = arg.max_from === 'film' ? levels === 1 ? (value > 0 ? 'on' : 'off') : `${Math.round(value * 100)}%` : `${Number(value.toFixed(2))}${arg.unit}`
  return <label className="dial">
    <span>{arg.name}</span>
    <input type="range" min={arg.low} max={high} step={step} value={value} style={{'--at': (value - arg.low) / (high - arg.low)} as React.CSSProperties}
      aria-valuetext={shown} onChange={e => change(Number(e.target.value))} onKeyDown={e => { if (e.key === 'Enter') commit() }}/>
    <output>{shown}</output>
  </label>
}

function Answer({lab, fn}:{lab:Lab, fn:Fn}) {
  const last = lab.last[fn.name], entry = lab.coverage[fn.name]
  if (fn.how === 'never') return <p className="answer dim">Not called</p>
  if (!last) return <p className="answer dim">{entry ? entry.state === 'ok' ? 'Worked before' : entry.state === 'unsupported' ? 'Not supported' : `${entry.state[0].toUpperCase()}${entry.state.slice(1)} last time`
    : fn.how === 'session' ? `Runs when the ${fn.row === 'camera' ? 'camera opens or closes' : 'glasses start or stop'}` : 'Not tried yet'}</p>
  if (last.refused) return <p className="answer bad">{last.refused}</p>
  if (!last.ok) {
    const fine = last.rc === -4 && groupOf(lab, fn) === 'Other models'
    const why = lab.results[String(last.rc)] ?? 'no result'
    return <p className={'answer ' + (fine ? 'dim' : 'bad')}>{why[0].toUpperCase() + why.slice(1)}{last.rc == null ? '' : ` (${last.rc})`}</p>
  }
  if (fn.picture && lab.settling) return <p className="answer">Changing the picture<small>The glasses go dark for a few seconds</small></p>
  const back = fn.reads ? lab.last[fn.reads] : undefined
  const took = span(last.ms)
  if (back && back.at >= last.at && back.ok) {
    const asked = Number(last.args[0]), agrees = fn.name.endsWith('switch_dimension') ? three(back.value) === !!asked : Math.abs(back.value - asked) < .01
    return <p className={'answer ' + (agrees ? 'good' : 'bad')}>
      {agrees ? `The glasses confirm ${spell(lab, fn, back.value)}` : `Asked for ${spell(lab, fn, asked)}, but the glasses report ${spell(lab, fn, back.value)}`}
      <small>{took}{last.gap_ms != null && `, longest tracking pause ${Math.round(last.gap_ms)} ms`}</small>
    </p>
  }
  return <p className="answer good">{spell(lab, fn, last.value) || 'Done'}<small>{took}</small></p>
}

function Eye({lab, fn}:{lab:Lab, fn:Fn}) {
  const seen = lab.coverage[fn.name]?.seen, last = lab.last[fn.name]
  if (!fn.eye || (fn.how === 'call' && !last?.ok)) return null
  return <div className="eye">
    <p>{fn.eye}</p>
    <button aria-pressed={seen === true} onClick={() => send({cmd:'seen', fn: fn.name, ok: true})}>Yes</button>
    <button aria-pressed={seen === false} onClick={() => send({cmd:'seen', fn: fn.name, ok: false})}>No</button>
  </div>
}

function Control({lab, fn, lead}:{lab:Lab, fn:Fn, lead:boolean}) {
  const first = (arg:Arg) => {
    const now = lab.settings[fn.setting]
    if (now === undefined) return arg.choices.length && !arg.choices.some(([v]) => v === arg.default) ? arg.choices[0][0] : arg.default
    if (fn.name.endsWith('switch_dimension')) return Number(three(now))
    return arg.choices.length && !arg.choices.some(([v]) => v === now) ? arg.default : now
  }
  const [values, setValues] = useState(() => fn.args.map(first))
  // Follow changes made elsewhere, such as the buttons on the glasses.
  const now = lab.settings[fn.setting]
  useEffect(() => { if (fn.setting && now !== undefined) setValues(fn.args.map(first)) }, [now])
  const go = () => call(fn.name, values)
  return <div className={'fn' + (lead ? ' lead' : '') + (fn.args.some(a => a.choices.length > 6) ? ' wide' : '')}>
    <Mark lab={lab} fns={[fn]}/>
    <div className="what">
      {fn.args.length > 0 && fn.how === 'call' && <div className="dials">{fn.args.map((arg, i) =>
        <Dial key={arg.name} lab={lab} arg={arg} value={values[i]} commit={go} change={v => setValues(values.map((old, j) => i === j ? v : old))}/>)}</div>}
      {fn.how === 'call' ? <button className={lead ? 'main' : ''} disabled={!ready(lab) || lab.busy === fn.name || (fn.picture && lab.settling)} onClick={go}>{fn.does}</button>
        : <span className="name">{fn.does || 'Report usage'}</span>}
      <code title={fn.name}><Name text={short(fn.name)}/></code>
    </div>
    <Answer lab={lab} fn={fn}/>
    {fn.note && <p className="note">{fn.note}</p>}
    <Eye lab={lab} fn={fn}/>
  </div>
}

/** Pose numbers a person can read, refreshed five times a second. */
function PoseNumbers() {
  const [pose, setPose] = useState<Pose>()
  const latest = useRef<Pose>(undefined)
  useEffect(() => {
    onPose(p => { latest.current = p })
    const timer = setInterval(() => setPose(latest.current), 200)
    return () => clearInterval(timer)
  }, [])
  if (!pose) return null
  const [w, x, y, z] = pose.q, turn = new Euler().setFromQuaternion(new Quaternion(x, y, z, w), 'YXZ')
  const cm = (v:number) => `${(v * 100).toFixed(1)} cm`, deg = (v:number) => `${MathUtils.radToDeg(v).toFixed(0)}°`
  return <Facts facts={[['Right', cm(pose.p[0])], ['Up', cm(pose.p[1])], ['Back', cm(pose.p[2])], ['Turn left', deg(turn.y)], ['Look up', deg(turn.x)], ['Tilt left', deg(turn.z)]]}/>
}
function Facts({facts}:{facts:[string, ReactNode][]}) {
  return <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
}

function Hands({lab}:{lab:Lab}) {
  if (lab.finder === 'off') return null
  if (lab.finder === 'loading') return <p>Starting the hand finder</p>
  if (lab.finder === 'failed') return <p className="bad">{lab.why}</p>
  const one = (side:string) => {
    const hand = lab.found.hands.find(h => h.side === side)
    return hand ? <>{hand.pinch ? <b className="pinch">pinching</b> : 'open'}, fingertips {hand.gap.toFixed(1)} cm apart</> : 'not in view'
  }
  return <Facts facts={[['Left hand', one('left')], ['Right hand', one('right')], ['Finding takes', `${Math.round(lab.found.ms)} ms`]]}/>
}

function Live({lab, row}:{lab:Lab, row:string}) {
  const r = lab.rates
  if (row === 'mode') {
    const d = lab.desktop, said = lab.modes[lab.settings.mode]
    const match = d?.size && said?.includes(d.size) && said.includes(`${d.hz} Hz`)
    return <Facts facts={[['Glasses say', said ?? 'not read yet'],
      ['Desktop sends', d ? d.size ? `${d.size}, ${d.hz} Hz on ${d.output}` : `${d.output} is plugged in but switched off` : 'no glasses display'],
      ...(d?.size && said && !match && !lab.settling ? [['', <span className="bad">These differ, so the picture may be dark. Press Switch mode to set both.</span>] as [string, ReactNode]] : [])]}/>
  }
  if (row === 'camera') return <div className="open">
    <button className="main" disabled={!live(lab)} onClick={() => send({cmd:'camera', on: !lab.camera})}>{lab.camera ? 'Close camera' : 'Open camera'}</button>
    {lab.camera && <fieldset className="choices"><legend>Find</legend>
      {([[0, 'nothing'], [1, 'one hand'], [2, 'both hands']] as const).map(([many, label]) => <label key={many}>
        <input type="radio" name="hands" checked={lab.hands === many} onChange={() => send({cmd:'hands', count: many})}/><span>{label}</span></label>)}
    </fieldset>}
    {lab.camera && <Hands lab={lab}/>}
    {lab.camera && <Facts facts={[['Camera sends', `${Math.round(r.color ?? 0)} pictures a second`], ['Missed', r.missed ? `${Math.round(r.missed)} a second` : 'none'],
      ['Tracking', `${Math.round(r.pose ?? 0)} poses a second`], ['Longest pause', `${Math.round(r.gap_ms ?? 0)} ms`]]}/>}
  </div>
  if (!live(lab)) return null
  if (row === 'pose') return <><PoseNumbers/><Facts facts={[['Poses', `${Math.round(r.pose ?? 0)} a second`], ['Longest pause', `${Math.round(r.gap_ms ?? 0)} ms`]]}/></>
  if (row === 'feeds') {
    const rate = (v?:number) => v ? `${Math.round(v)} a second` : 'connected, nothing yet'
    return <Facts facts={[['Motion sensor', rate(r.imu)], ['Tracking cameras', rate(r.stereo)], ['Pose updates', rate(r.posecb)], ['Display sync', rate(r.vsync)]]}/>
  }
  if (row === 'session') return <fieldset className="choices"><legend>Tracking</legend>
    {[[true, 'Turning and moving (6DoF)'], [false, 'Turning only (3DoF)']].map(([six, label]) => <label key={String(six)}>
      <input type="radio" name="six" checked={lab.six === six} onChange={() => send({cmd:'start', six})}/><span>{label}</span></label>)}
  </fieldset>
  return null
}

/** The camera picture. While it is open, the glasses on the stage look up at it. */
function CameraView({busy}:{busy:boolean}) {
  const canvas = useRef<HTMLCanvasElement>(null), [caption, setCaption] = useState('Waiting for the first picture')
  useEffect(() => {
    const worker = new Worker('./build/camera.js', {type: 'module'})
    worker.onmessage = ({data}:MessageEvent<FromWorker>) => setCaption(`${data.shape}, showing ${data.shown} a second, ${data.kb} KB each`)
    const surface = canvas.current!.transferControlToOffscreen()
    worker.postMessage({canvas: surface, url: cameraUrl()} satisfies ToWorker, [surface])
    return () => worker.terminate()
  }, [])
  useEffect(() => { stage.rest(busy) }, [busy])
  useLayoutEffect(() => {
    const place = () => stage.watch(canvas.current!.getBoundingClientRect(), document.querySelector('main')!.getBoundingClientRect().top)
    const eyes = new ResizeObserver(place)
    eyes.observe(canvas.current!)
    eyes.observe(document.querySelector('main')!)
    addEventListener('resize', place)
    place()
    return () => { eyes.disconnect(); removeEventListener('resize', place); stage.watch() }
  }, [])
  return <figure><canvas ref={canvas} width={1920} height={1080} aria-label="Live view from the glasses' camera"/><figcaption>{caption}</figcaption></figure>
}

function Bench({lab}:{lab:Lab}) {
  const row = lab.rows.find(r => r.key === lab.focus)
  if (!row) return null
  const fns = rowsOf(lab, row.key)
  return <main key={row.key} className={row.key === 'camera' && lab.camera ? 'low' : ''}>
    <div className="title">
      <h2>{row.title}</h2>
      <p>{row.about}</p>
      {row.group === 'Other models' && <button disabled={!live(lab) || lab.sweeping} onClick={() => sweep('others')}>Ask all 21 at once</button>}
    </div>
    <Live lab={lab} row={row.key}/>
    <div className={'fns' + (fns.length > 4 ? ' many' : '')}>{fns.map((fn, i) => <Control key={fn.name} lab={lab} fn={fn} lead={i === 0 && fn.how === 'call' && fns.length < 5}/>)}</div>
  </main>
}

function Log({lab}:{lab:Lab}) {
  return <aside aria-label="Calls">
    <h2>Calls</h2>
    {!lab.lines.length && <p className="dim">Every call and its result appears here.</p>}
    <ol>{lab.lines.map(line => <li key={line.key} className={`${line.kind} ${line.tone}`}>
      <time>{new Date(line.at * 1000).toLocaleTimeString('en-GB')}</time>
      <span><Name text={line.text}/></span>{line.detail && <b>{line.detail}</b>}
    </li>)}</ol>
  </aside>
}

function App() {
  const lab = useLab(), [behind, setBehind] = useState(false)
  useEffect(() => {
    const press = (e:KeyboardEvent) => {
      const at = e.target as HTMLElement
      if (e.ctrlKey || e.metaKey || e.altKey || at.matches?.('input')) return
      const {rows, focus} = peek(), step = {ArrowDown: 1, ArrowUp: -1}[e.key]
      if (step) {
        e.preventDefault()
        choose(rows[(rows.findIndex(r => r.key === focus) + step + rows.length) % rows.length].key)
      } else if (e.key.toLowerCase() === 'r' && peek().phase === 'running') call(D + 'reset_origin_carina')
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  }, [])
  return <>
    <Header lab={lab}/>
    <Index lab={lab}/>
    {lab.focus === 'camera' && lab.camera ? <CameraView busy={lab.hands > 0}/> : <button className="turn" onClick={() => setBehind(stage.flip())}>{behind ? 'See it face to face' : 'See it from behind'}</button>}
    <Bench lab={lab}/>
    <Log lab={lab}/>
  </>
}

onPose(p => stage.pose(p))
onImu(samples => stage.imu(samples))
onChange(() => {
  const {settings, maxes, phase, steady} = peek()
  stage.set({brightness: (settings.brightness ?? 0) / (maxes.brightness || 8), duty: (settings.duty ?? 42) / 100, film: settings.film ?? 0,
    volume: settings.volume ?? 0, three: three(settings.mode), live: phase === 'running'}, steady)
})
void connect()
createRoot(document.querySelector('#lab')!).render(<App/>)
