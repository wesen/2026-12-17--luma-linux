// Helpers for programs that run in Node, so that the work of site/lib/helpers.js can be tried without a browser: a Worker that is a thread of Node.
//   import { rest, jobs } from './hands.mjs'          then helpers.many = 2, and at the end await rest(), or the program goes on for ever
// jobs: what the helpers have done, [{ who, what, spent }]. spent: milliseconds of the processor, so it does not matter who else works on this computer. spentHere() says the same of the page itself.
import { readFileSync } from 'node:fs'
import { Worker as Thread } from 'node:worker_threads'
const START = `import { parentPort, workerData } from 'node:worker_threads'
import { readFileSync } from 'node:fs'
const spent = () => +readFileSync('/proc/thread-self/schedstat', 'utf8').split(' ')[0] / 1e6; let last = spent()
globalThis.onmessage = null; globalThis.postMessage = (m, list) => { const now = spent(); parentPort.postMessage({ ...m, spent: now - last }, list); last = spent() }; await import(workerData)
parentPort.on('message', data => globalThis.onmessage({ data }))`
export const threads = [], jobs = [], spentHere = () => { try { return +readFileSync(`/proc/self/task/${process.pid}/schedstat`, 'utf8').split(' ')[0] / 1e6 } catch { return performance.now() } }
globalThis.Worker ??= class {
  constructor(url) { const t = this.thread = new Thread(new URL('data:text/javascript,' + encodeURIComponent(START)), { workerData: String(url) }), who = threads.push(t), sent = this.sent = []; t.on('message', data => { jobs.push({ who, what: sent.shift(), spent: data.spent }); this.onmessage?.({ data }) }); t.on('error', e => { console.error('a helper has stopped:', e); this.onerror?.(e) }) }
  terminate() { const k = threads.indexOf(this.thread); if (k >= 0) threads.splice(k, 1); this.thread.terminate() }
  postMessage(m, list) { const [what, job] = Object.entries(m).find(([k]) => k !== 'id') ?? []; this.sent.push(what === 'line' ? job.name ? `${job.name}${job.part ? ` ${job.part.key ?? job.part}` : ''}` : 'load' : what); this.thread.postMessage(m, list) }
}
export const rest = () => Promise.all(threads.splice(0).map(t => t.terminate()))
