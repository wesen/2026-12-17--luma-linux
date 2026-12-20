// One connection to the bench, shared by the laptop page and the glasses page.
import {useSyncExternalStore} from 'react'
import type {Hand} from './camera'

export type Arg = {name:string, low:number, high:number, default:number, step:number, unit:string, choices:[number,string][], max_from:string, whole:boolean}
export type Fn = {name:string, row:string, does:string, sig:string, ret:string, args:Arg[], setting:string, reads:string, eye:string, note:string,
  how:'call'|'session'|'stream'|'never', quiet:boolean, picture:boolean}
export type Row = {key:string, group:string, title:string, about:string}
export type Entry = {state:'ok'|'failed'|'unsupported'|'crashed'|'stuck', rc:number|null, seen?:boolean}
export type Call = {type:'call', id:string|null, fn:string, args:(number|string)[], by:string, at:number, ms?:number, gap_ms?:number|null,
  ok:boolean, rc?:number|null, value?:any, refused?:string}
export type Pose = {p:[number,number,number], q:[number,number,number,number], s:number, n:number}
export type Rates = {pose:number, failed:number, imu:number, stereo:number, posecb:number, vsync:number, color:number, missed:number, gap_ms:number}
export type Line = {key:number, at:number, kind:'call'|'event'|'library'|'notice', tone:'good'|'bad'|'plain'|'quiet', text:string, detail?:string}
export type Lab = {
  linked:boolean, source:'fake'|'viture'|'', phase:string, detail:string, six:boolean, focus:string,
  rows:Row[], functions:Fn[], modes:Record<string,string>, results:Record<string,string>,
  settings:Record<string,number>, baseline:Record<string,number>, maxes:Record<string,number>, info:Record<string,any>,
  coverage:Record<string,Entry>, desktop:{output:string,size:string|null,hz:number|null}|null,
  rates:Partial<Rates>, steady:boolean, last:Record<string,Call>, busy:string, sweeping:boolean, settling:boolean, camera:boolean, lines:Line[],
  hands:0|1|2, finder:'off'|'loading'|'ready'|'failed', why:string, found:{hands:Hand[], ms:number},
}

let lab:Lab = {
  linked:false, source:'', phase:'offline', detail:'', six:true, focus:'brightness', rows:[], functions:[], modes:{}, results:{},
  settings:{}, baseline:{}, maxes:{}, info:{}, coverage:{}, desktop:null, rates:{}, steady:false, last:{}, busy:'', sweeping:false, settling:false, camera:false, lines:[],
  hands:0, finder:'off', why:'', found:{hands:[], ms:0},
}
const watchers = new Set<() => void>()
const poseWatchers = new Set<(pose:Pose) => void>()
const imuWatchers = new Set<(samples:number[][]) => void>()
let socket:WebSocket|undefined
let lineKey = 0, built = 0

function set(change:Partial<Lab>) {
  lab = {...lab, ...change}
  for (const tell of watchers) tell()
}
function note(line:Omit<Line,'key'|'at'> & {at?:number}) {
  set({lines: [{key: ++lineKey, at: Date.now() / 1000, ...line}, ...lab.lines].slice(0, 150)})
}

export const peek = () => lab
export const useLab = () => useSyncExternalStore(tell => { watchers.add(tell); return () => watchers.delete(tell) }, peek)
export const onChange = (tell:() => void) => { watchers.add(tell) }
export const onPose = (tell:(pose:Pose) => void) => { poseWatchers.add(tell) }
export const onImu = (tell:(samples:number[][]) => void) => { imuWatchers.add(tell) }
export const short = (name:string) => name.replace(/^xr_(device|camera)_provider_/, '')

export function send(message:Record<string,unknown>) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message))
  else note({kind:'notice', tone:'bad', text:'The lab is not running. Start it with ./lab.sh'})
}
export function call(fn:string, args:number[] = []) {
  set({busy: fn})
  send({cmd:'call', fn, args})
}

export const span = (ms?:number) => ms === undefined || ms < .1 ? '' : `${ms < 10 ? ms.toFixed(1) : Math.round(ms)} ms`
export function spell(lab:Lab, fn:Fn, value:any):string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'object') return value.p.map((v:number) => `${(v * 100).toFixed(1)}`).join(', ') + ' cm, ' + (value.s ? 'unsteady' : 'steady')
  if (fn.setting === 'mode') return lab.modes[value] ?? `0x${Number(value).toString(16)}`
  if (fn.setting === 'film') return lab.maxes.film === 1 ? (value > 0 ? 'on' : 'off') : `${Math.round(value * 100)}%`
  if (fn.setting === 'duty') return `${value}%`
  if (fn.setting === 'log') return ['silent', 'errors', 'info', 'debug'][value] ?? String(value)
  if (lab.maxes[fn.setting]) return `${value} of ${lab.maxes[fn.setting]}`
  if (fn.name.includes('camera')) return typeof value === 'number' ? value.toString(16).padStart(4, '0') : value
  return String(value)
}

function receive(m:any) {
  switch (m.type) {
    case 'pose':
      if (lab.steady !== (m.s === 0)) set({steady: m.s === 0})
      for (const tell of poseWatchers) tell(m)
      return
    case 'imu': for (const tell of imuWatchers) tell(m.v); return
    case 'rates': return set({rates: m})
    case 'hello': {
      const {type, recent, build, ...rest} = m
      if (built && built !== build) return location.reload()   // the lab was updated
      built = build
      set({linked: true, busy: '', sweeping: false, settling: false, ...rest, lines: [], last: {}})
      for (const old of recent) receive(old)
      return
    }
    case 'phase':
      set({phase: m.phase, detail: m.detail, ...(m.phase === 'running' ? {} : {steady: false, rates: {}, busy: '', sweeping: false})})
      if (['crashed', 'stuck', 'failed'].includes(m.phase)) note({kind:'notice', tone:'bad', text: m.detail || 'The glasses did not start.'})
      return
    case 'coverage': return set({coverage: {...lab.coverage, [m.fn]: m.entry}})
    case 'setting': return set({settings: {...lab.settings, [m.name]: m.value}})
    case 'max': return set({maxes: {...lab.maxes, [m.name]: m.value}})
    case 'baseline': return set({baseline: m.settings})
    case 'info': return set({info: m.info})
    case 'desktop': return set({desktop: m.desktop})
    case 'focus': return set({focus: m.row})
    case 'camera': return set({camera: m.on})
    case 'finder': return set({finder: m.state, hands: m.hands, why: m.why, ...(m.state === 'ready' ? {} : {found: {hands: [], ms: 0}})})
    case 'hands': return set({found: {hands: m.hands, ms: m.ms}})
    case 'settling': return set({settling: m.on})
    case 'notice': set({busy: ''}); return note({kind:'notice', tone:'bad', text: m.text})
    case 'done':
      set({sweeping: false, busy: ''})
      return note({kind:'notice', tone:'good', text: {quiet:'Quiet checks finished.', others:'Asked every function meant for other models.', restore:'Your settings are back.'}[m.what as string] ?? 'Done.'})
    case 'state': {
      const fn = lab.functions.find(f => f.setting === m.name), title = lab.rows.find(r => r.key === fn?.row)?.title.toLowerCase() ?? m.name
      return note({kind:'event', tone:'plain', text:`Glasses report ${title} ${fn ? spell(lab, fn, m.value) : m.value}`})
    }
    case 'log': return note({kind:'library', tone: m.level === 1 ? 'bad' : 'quiet', text: m.text})
    case 'call': {
      const fn = lab.functions.find(f => f.name === m.fn)!
      const answer = m.refused ?? (m.ok ? spell(lab, fn, m.value) || 'done' : `${lab.results[m.rc] ?? 'no result'}${m.rc == null ? '' : ` (${m.rc})`}`)
      set({last: {...lab.last, [m.fn]: m}, busy: lab.busy === m.fn ? '' : lab.busy})
      const expected = m.rc === -4 && lab.rows.find(r => r.key === fn.row)?.group === 'Other models'
      return note({at: m.at, kind:'call', tone: m.ok ? 'good' : expected ? 'quiet' : 'bad',
        text: `${short(m.fn)}(${m.args.join(', ')})`, detail: [answer, span(m.ms)].filter(Boolean).join(', ')})
    }
  }
}

let port = ''
export async function connect() {
  try {
    port = await (await fetch('./port')).text()
    socket = new WebSocket(`ws://${location.hostname}:${port}`)
    socket.onmessage = event => receive(JSON.parse(event.data))
    socket.onclose = retry
  } catch { retry() }
}
function retry() {
  if (lab.linked) set({linked: false, phase: 'offline', detail: '', steady: false, rates: {}, busy: '', sweeping: false})
  setTimeout(connect, 1500)
}
export const cameraUrl = () => `ws://${location.hostname}:${port}/camera`
export function sweep(which:'sweep'|'others') {
  set({sweeping: true})
  send({cmd: which})
}
