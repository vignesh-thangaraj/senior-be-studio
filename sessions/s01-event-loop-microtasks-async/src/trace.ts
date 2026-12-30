import { report } from './select.ts'

// Queue both markers from inside the first observed row, in registration order.
export async function trace(rows: number) {
  const events = ['start']
  const at: number[] = []
  let processed = 0
  const pending: Promise<void>[] = []
  await report(rows, count => {
    processed = count
    if (count === 1) {
      events.push('first')
      queueMicrotask(() => events.push('microtask'))
    }
    if (count === 1 || count === Math.floor(rows / 2)) {
      pending.push(new Promise<void>(resolve => {
        setImmediate(() => {
          at.push(processed)
          events.push('check@' + processed)
          resolve()
        })
      }))
    }
    if (count === rows) events.push('last')
  })
  events.push('done')
  await Promise.all(pending)
  return { events, at }
}
