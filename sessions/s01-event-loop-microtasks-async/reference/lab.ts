import { setImmediate as nextCheck } from 'node:timers/promises'
import { checkSize, empty, include, type Visit } from '../src/report.ts'

// A row budget is meaningful here because every synthetic row costs the same.
const batch = 128
export async function report(rows: number, visit: Visit = () => {}) {
  checkSize(rows)
  const result = empty()
  for (let i = 0; i < rows; i++) {
    include(result, i)
    visit(i + 1)
    if ((i + 1) % batch === 0 && i + 1 < rows) await nextCheck()
  }
  return result
}
