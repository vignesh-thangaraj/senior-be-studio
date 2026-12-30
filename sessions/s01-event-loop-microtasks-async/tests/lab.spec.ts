import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { report } from '../src/select.ts'
import { empty, include } from '../src/report.ts'
import { api } from '../src/server.ts'
import { trace } from '../src/trace.ts'

test('every revision contributes exactly once, including uneven tails', async () => {
  for (const rows of [0, 1, 127, 128, 129, 1027]) {
    const expected = empty()
    const visited: number[] = []
    for (let i = 0; i < rows; i++) include(expected, i)
    assert.deepEqual(await report(rows, n => visited.push(n)), expected)
    assert.deepEqual(visited, Array.from({length: rows}, (_,i) => i+1))
  }
  assert.deepEqual(await report(12000), {
    pending: 3000, approved: 3000, rejected: 3000, revision_requested: 3000, score: 1103214960
  })
})

test('overlapping reports have independent state', async () => {
  const [a,b] = await Promise.all([report(513), report(259)])
  assert.equal(a.pending, 129)
  assert.equal(b.pending, 65)
  assert.equal(b.revision_requested, 64)
  assert.notEqual(a,b)
})

test('invalid workload is rejected before any work', async () => {
  for (const n of [-1, 2.5, Infinity, NaN, 50001])
    await assert.rejects(report(n, () => assert.fail('visited an invalid row')), RangeError)
})

test('HTTP routes are read-only and errors never echo arbitrary input', async t => {
  const server = api(5)
  server.listen(0, '127.0.0.1')
  t.after(() => { server.close() })
  await once(server, 'listening')
  const addr = server.address()
  assert.ok(addr && typeof addr !== 'string')
  const base = 'http://127.0.0.1:' + addr.port
  const health = await fetch(base + '/health')
  assert.deepEqual(await health.json(), {ok:true})
  const response = await fetch(base + '/report')
  assert.deepEqual(await response.json(), await report(5))
  assert.ok(response.headers.get('x-request-id'))
  assert.notEqual(response.headers.get('x-request-id'), health.headers.get('x-request-id'))
  for (const [path,method,status] of [['/report','POST',405],['/report?private=secret','GET',404]] as const) {
    const denied = await fetch(base + path, {method})
    assert.equal(denied.status, status)
    assert.equal(denied.headers.get('content-type'), 'application/problem+json')
    assert.doesNotMatch(await denied.text(), /secret/)
  }
})

test('ready callbacks run during both halves of the report', async () => {
  const {events, at} = await trace(1024)
  console.log(JSON.stringify({event:'order', events}))
  assert.equal(at.length, 2)
  assert.ok(events.indexOf('microtask') < events.indexOf('check@' + at[0]))
  assert.ok(at[0] >= 1 && at[0] < 512 && at[1] >= 512 && at[1] < 1024,
    'Expected a check in each half before completion. Observed rows: ' + at.join(', '))
})
