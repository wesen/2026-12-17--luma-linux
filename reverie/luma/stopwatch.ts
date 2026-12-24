/** Times a piece of drawing on the processor and, some refreshes later, on the graphics chip. */
export class Stopwatch {
  private ext:any
  private open:WebGLQuery[] = []
  private cpu:number[] = []
  private gpu:number[] = []
  /** What the graphics chip alone took, when it was last asked. 0: this browser does not tell. */
  chip = 0
  /** The same for one of the slow ones: a fifth of all took longer. page: on the processor. */
  slow = {page: 0, chip: 0}
  private gl:WebGL2RenderingContext
  constructor(gl:WebGL2RenderingContext) { this.gl = gl; this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') }
  run(work:() => void) {
    const {gl} = this
    const query = this.ext && this.open.length < 8 ? gl.createQuery() : null, began = performance.now()
    if (query) gl.beginQuery(this.ext!.TIME_ELAPSED_EXT, query)
    work()
    if (query) { gl.endQuery(this.ext!.TIME_ELAPSED_EXT); this.open.push(query) }
    this.cpu.push(performance.now() - began)
  }
  /** The median of the slower of the two since the last time it was asked. */
  read() {
    const {gl} = this
    while (this.open.length && gl.getQueryParameter(this.open[0], gl.QUERY_RESULT_AVAILABLE)) {
      const query = this.open.shift()!
      if (!gl.getParameter(this.ext!.GPU_DISJOINT_EXT)) this.gpu.push(gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6)
      gl.deleteQuery(query)
    }
    const at = (v:number[], q:number) => v.sort((a, b) => a - b)[Math.floor(q * (v.length - 1))] ?? 0; this.slow = {page: at(this.cpu, .8), chip: at(this.gpu, .8)}
    const middle = (v:number[]) => v.sort((a, b) => a - b)[v.length >> 1] ?? 0, chip = this.chip = middle(this.gpu), cost = Math.max(middle(this.cpu), chip)
    this.cpu = []; this.gpu = []
    return cost
  }
}
