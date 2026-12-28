/** Times a piece of drawing on the processor and, some refreshes later, on the graphics chip. */
export class Stopwatch {
  private ext:any
  private open:{name:string, query:WebGLQuery}[][] = []
  private active:{name:string, query:WebGLQuery}[] | null = null
  // Only populated when the caller requests a breakdown. All times are milliseconds.
  parts:Record<string,number[]> = {}
  get available() { return !!this.ext }
  // The disjoint flag belongs to the context and is cleared on read.
  disjoint() { return !!this.ext && !!this.gl.getParameter(this.ext.GPU_DISJOINT_EXT) }
  private cpu:number[] = []
  private gpu:number[] = []
  /** What the graphics chip alone took, when it was last asked. 0: this browser does not tell. */
  chip = 0
  /** The same for one of the slow ones: a fifth of all took longer. page: on the processor. */
  slow = {page: 0, chip: 0}
  private gl:WebGL2RenderingContext
  constructor(gl:WebGL2RenderingContext) { this.gl = gl; this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') }
  run(work:() => void, first = '') {
    const {gl} = this
    const query = this.ext && this.open.length < 8 ? gl.createQuery() : null, began = performance.now()
    if (query) {
      this.active = [{name:first, query}]
      gl.beginQuery(this.ext.TIME_ELAPSED_EXT, query)
    }
    try { work() } finally {
      if (this.active) {
        gl.endQuery(this.ext.TIME_ELAPSED_EXT)
        this.open.push(this.active)
        this.active = null
      }
      this.cpu.push(performance.now() - began)
    }
  }
  /** WebGL permits one elapsed timer. Split the job into consecutive intervals. */
  lap(name:string) {
    if (!this.active || this.active.at(-1)!.name === name) return
    const query = this.gl.createQuery()
    if (!query) return
    this.gl.endQuery(this.ext.TIME_ELAPSED_EXT)
    this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT,query)
    this.active.push({name,query})
  }
  discard() {
    for (const job of this.open) for (const part of job) this.gl.deleteQuery(part.query)
    this.open = []
    this.parts = {}
  }
  /** The median of the slower of the two since the last time it was asked. */
  read(disjoint = this.disjoint()) {
    const {gl} = this
    this.parts = {}
    if (disjoint) this.discard()
    while (this.open.length && this.open[0].every(p => gl.getQueryParameter(p.query, gl.QUERY_RESULT_AVAILABLE))) {
      const job = this.open.shift()!, sums:Record<string,number> = {}
      let total = 0
      for (const {name,query} of job) {
        const ms = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6
        total += ms
        if (name) sums[name] = (sums[name] ?? 0) + ms
        gl.deleteQuery(query)
      }
      this.gpu.push(total)
      for (const [name,ms] of Object.entries(sums)) (this.parts[name] ??= []).push(ms)
    }
    const at = (v:number[], q:number) => v.sort((a, b) => a - b)[Math.floor(q * (v.length - 1))] ?? 0; this.slow = {page: at(this.cpu, .8), chip: at(this.gpu, .8)}
    const middle = (v:number[]) => v.sort((a, b) => a - b)[v.length >> 1] ?? 0, chip = this.chip = middle(this.gpu), cost = Math.max(middle(this.cpu), chip)
    this.cpu = []; this.gpu = []
    return cost
  }
}
