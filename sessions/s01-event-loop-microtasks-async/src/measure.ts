import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { monitorEventLoopDelay } from 'node:perf_hooks'
import { once } from 'node:events'
import { strict as assert } from 'node:assert'
import { api } from './server.ts'
import { checkSize } from './report.ts'
import { choice } from './select.ts'

const rounds = 8
const burst = 16
const ms = (value: number) => Number(value.toFixed(2))
function p99(samples: number[]) {
  return ms([...samples].sort((a,b) => a-b)[Math.ceil(samples.length * .99) - 1])
}
const log = (entry: object) => console.log(JSON.stringify(entry))

if (!isMainThread) {
  const port = parentPort!
  const lag = monitorEventLoopDelay({ resolution: 1 })
  const server = api(workerData.rows, {
    start: requestId => port.postMessage({ requestId }),
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  if (!address || typeof address === 'string') throw Error('Missing TCP port')
  port.on('message', command => {
    if (command === 'begin') {
      lag.enable()
      // Wait for the first histogram sample, independent of CPU speed.
      function ready() {
        if (lag.count) port.postMessage('armed')
        else setImmediate(ready)
      }
      ready()
    } else if (command === 'end') {
      lag.disable()
      port.postMessage({ loopSamples: lag.count, loopP99Ms: ms(lag.percentile(99) / 1e6),
        loopMaxMs: ms(lag.max / 1e6) })
    }
  })
  port.postMessage(address.port)
} else {
  const rows = Number(process.argv[2] ?? 12000)
  checkSize(rows)
  // Keep the load generator independent of the server's scheduling delays.
  const worker = new Worker(new URL(import.meta.url), { workerData: { rows } })
  const receive = async () => (await once(worker, 'message', { signal: AbortSignal.timeout(15000) }))[0]
  try {
    const url = 'http://127.0.0.1:' + await receive()
    async function get(path: string) {
      const start = performance.now()
      const res = await fetch(url + path, { signal: AbortSignal.timeout(15000) })
      assert.equal(res.status, 200)
      const data = await res.json()
      return { id: res.headers.get('x-request-id'), data, duration: performance.now() - start }
    }
    async function probe() {
      const result = await get('/health')
      assert.equal(result.data.ok, true)
      return result.duration
    }
    const probes = () => Promise.all(Array.from({ length: burst }, probe))
    await probes()
    const idle = []
    for (let i = 0; i < rounds; i++) idle.push(...await probes())
    const armed = receive()
    worker.postMessage('begin')
    assert.equal(await armed, 'armed')
    const health: number[] = [], reports: number[] = []
    let summary
    for (let i = 0; i < rounds; i++) {
      const started = receive()
      const [result, times] = await Promise.all([get('/report'), started.then(() => probes())])
      assert.equal(result.id, (await started).requestId)
      if (i) assert.deepEqual(result.data, summary)
      summary = result.data
      health.push(...times)
      reports.push(result.duration)
      log({ event: 'round', round: i + 1, requestId: result.id,
        reportMs: ms(result.duration), healthMaxMs: ms(Math.max(...times)) })
    }
    const stats = receive()
    worker.postMessage('end')
    log({ event: 'summary', choice, rows, rounds, burst, probes: health.length,
      idleHealthP99Ms: p99(idle), healthP99Ms: p99(health), reportP99Ms: p99(reports),
      ...await stats, summary })
  } finally {
    await worker.terminate()
  }
}
